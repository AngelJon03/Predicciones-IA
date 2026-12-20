"""Seguimiento local de cuotas prepartido, independiente de la ventana del navegador."""
import json
import logging
import sqlite3
import math
from concurrent.futures import ThreadPoolExecutor
from contextlib import closing
from datetime import datetime, timedelta, timezone
from pathlib import Path
from threading import Event, Thread
from time import time
from urllib.request import Request, urlopen

BASE = 'https://site.api.espn.com/apis/site/v2/sports/soccer/'
CODIGOS = dict(zip(
    'premier laliga bundesliga seriea ligue1 brasil argentina eredivisie primeira liga-mx mls'.split(),
    'eng.1 esp.1 ger.1 ita.1 fra.1 bra.1 arg.1 ned.1 por.1 mex.1 usa.1'.split()
))
for fichero in ('competiciones', 'ligas-nuevas'):
    ruta = Path(__file__).parent / 'dist' / 'data' / (fichero + '.json')
    for liga in json.loads(ruta.read_text(encoding='utf-8')):
        CODIGOS[liga['id']] = liga['codigo']


def consultar(ruta):
    with urlopen(Request(BASE + ruta, headers={'Accept': 'application/json'}), timeout=12) as respuesta:
        return json.load(respuesta)


def compactar(datos):
    """Descarta enlaces, logos y publicidad antes de almacenar cada lectura."""
    campos = {'provider', 'name', 'moneyline', 'home', 'away', 'draw', 'open', 'close',
              'odds', 'line', 'total', 'over', 'under', 'overUnder', 'homeTeamOdds',
              'awayTeamOdds', 'drawOdds', 'moneyLine', 'overOdds', 'underOdds'}
    def filtrar(obj):
        if isinstance(obj, dict):
            return {k: filtrar(v) for k, v in obj.items() if k in campos}
        # Evita JSON no interoperable y estructuras inesperadas en la caché local.
        if isinstance(obj, str) or type(obj) is int or (type(obj) is float and math.isfinite(obj)):
            return obj
        return None
    if not isinstance(datos, list):
        return []
    return [filtrar(o) for o in datos if isinstance(o, dict) and isinstance(o.get('provider'), dict)
            and isinstance(o['provider'].get('name'), str) and o['provider']['name'].strip()]


class Historial:
    def __init__(self, ruta):
        self.ruta = ruta
        with closing(sqlite3.connect(ruta)) as db:
            db.execute('''CREATE TABLE IF NOT EXISTS lecturas (
                liga TEXT, evento TEXT, instante INTEGER, cuotas TEXT, confirmado INTEGER,
                PRIMARY KEY (liga,evento,instante))''')

    def registrar(self, liga, evento, instante, cuotas, confirmado):
        datos = json.dumps(cuotas, sort_keys=True, separators=(',', ':'))
        with closing(sqlite3.connect(self.ruta)) as db, db:
            db.execute('BEGIN IMMEDIATE')
            anterior = db.execute('''SELECT instante, cuotas, confirmado FROM lecturas
                WHERE liga=? AND evento=? ORDER BY instante DESC LIMIT 1''', (liga, evento)).fetchone()
            if anterior:
                confirmado = confirmado or anterior[2]
                if instante <= anterior[0] or (datos == anterior[1] and confirmado == anterior[2]):
                    return
            db.execute('INSERT INTO lecturas VALUES (?,?,?,?,?)',
                       (liga, evento, instante, datos, int(confirmado)))

    def leer(self, liga, evento):
        with closing(sqlite3.connect(self.ruta)) as db:
            consultas = db.execute('''SELECT instante, cuotas, confirmado FROM lecturas
                WHERE liga=? AND evento=? ORDER BY instante''', (liga, evento))
            return [{'hora': t, 'cuotas': json.loads(datos), 'confirmado': bool(c)}
                    for t, datos, c in consultas]


class Recolector(Thread):
    def __init__(self, historial):
        super().__init__(daemon=True)
        self.historial = historial
        self.parar = Event()

    def jornada(self, liga):
        codigo = CODIGOS[liga]
        ahora = datetime.now(timezone.utc)
        limite = ahora + timedelta(days=5)
        meses = {(ahora - timedelta(days=1)).strftime('%Y%m'), ahora.strftime('%Y%m'), limite.strftime('%Y%m')}
        for mes in sorted(meses):
            if self.parar.is_set():
                return
            datos = consultar(f'{codigo}/scoreboard?dates={mes}&limit=1000')
            for e in datos['events']:
                if self.parar.is_set():
                    return
                try:
                    self.observar(liga, e)
                except (ValueError, KeyError, TypeError, IndexError, sqlite3.Error) as error:
                    logging.warning('Evento omitido en %s: %s', liga, error)

    def observar(self, liga, e):
        c = e['competitions'][0]
        if c['status']['type']['state'] != 'pre' or c.get('timeValid') is False:
            return
        if liga == 'liga-mx' and not any(t in e.get('season', {}).get('slug', '').lower() for t in ('apertura','clausura')):
            return
        inicio = datetime.fromisoformat(e['date'].replace('Z', '+00:00')).timestamp()
        faltan = inicio - time()
        if not 0 < faltan <= 5 * 86400:
            return
        evento = str(e['id'])
        cuotas = compactar(c.get('odds') or [])
        if not cuotas or not evento.isdigit():
            return
        confirmado = False
        if faltan <= 7200:
            try:
                ficha = consultar(f'{CODIGOS[liga]}/summary?event={evento}')
                equipos = {str(t['team']['id']) for t in c['competitors']}
                onces = {str(g['team']['id']) for g in ficha.get('rosters') or []
                         if (g.get('confirmed') is True or g.get('lineupConfirmed') is True)
                         and len({j['athlete']['id'] for j in g['roster'] if j.get('starter') is True}) == 11}
                confirmado = str(ficha['header']['id']) == evento and len(equipos) == 2 and onces == equipos
            except (OSError, ValueError, KeyError, TypeError):
                logging.warning('Alineaciones no disponibles para %s', evento)
        instante = time()
        if instante < inicio:
            self.historial.registrar(liga, evento, int(instante * 1000), cuotas, confirmado)

    def run(self):
        while not self.parar.is_set():
            with ThreadPoolExecutor(max_workers=4) as pool:
                trabajos = {liga: pool.submit(self.jornada, liga) for liga in CODIGOS}
                for liga, trabajo in trabajos.items():
                    try:
                        trabajo.result()
                    except Exception as error:
                        logging.warning('Se reintentará %s en la siguiente ronda: %s', liga, error)
            self.parar.wait(300)
