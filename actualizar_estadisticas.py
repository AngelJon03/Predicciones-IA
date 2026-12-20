"""Prepara muestras observadas de córners y tarjetas para los pronósticos."""
import argparse
import csv
import hashlib
import io
import json
import time
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime
from pathlib import Path
from tempfile import NamedTemporaryFile
from urllib.request import urlopen

from actualizar_datos import LIGAS, BASE
from escudos import COMPETICIONES

ROOT = Path(__file__).resolve().parent
ESPN = 'https://site.api.espn.com/apis/site/v2/sports/soccer'
EXTRAS = {'brasil', 'argentina', 'mls', 'liga-mx'}


def descargar(url, cache):
    archivo = cache / hashlib.sha256(url.encode()).hexdigest() if cache else None
    if archivo and archivo.exists():
        return archivo.read_bytes()
    for intento in range(3):
        try:
            with urlopen(url, timeout=20) as r:
                datos = r.read()
            break
        except OSError:
            if intento == 2:
                raise
            time.sleep(1 + intento)
    if archivo:
        archivo.write_bytes(datos)
    return datos


def entero(valor):
    texto = str(valor)
    return int(texto) if texto.isdecimal() else None


def total(a, b):
    return None if a is None or b is None else a + b


def europa(liga, codigo, cache):
    corte = date.fromisoformat(liga['hasta'])
    inicio = corte.year if corte.month >= 8 else corte.year - 1
    filas = []
    for anio in (inicio - 1, inicio):
        datos = descargar(f'{BASE}/mmz4281/{anio % 100:02}{(anio + 1) % 100:02}/{codigo}.csv', cache)
        for r in csv.DictReader(io.StringIO(datos.decode('utf-8-sig', errors='replace'))):
            if entero(r.get('FTHG')) is None or entero(r.get('FTAG')) is None:
                continue
            fecha = datetime.strptime(r['Date'], '%d/%m/%Y').date().isoformat()
            if fecha > liga['hasta']:
                continue
            cuentas = [total(entero(r.get('H'+k)), entero(r.get('A'+k))) for k in ('C','Y','R')]
            if any(v is not None for v in cuentas):
                filas.append([fecha,r['HomeTeam'],r['AwayTeam'],*cuentas])
    return filas


def america(liga, cache):
    codigo = COMPETICIONES[liga['id']]
    nombres = {Path(liga['escudos'][n]).stem:n for n in liga['equipos']}
    anio = int(liga['hasta'][:4])
    def calendario(ident):
        s = json.loads(descargar(f'{ESPN}/{codigo}/teams/{ident}/schedule?season={anio}', cache))
        elegidos = []
        por_sede = {'home':0, 'away':0}
        for e in sorted(s['events'], key=lambda e:e['date'], reverse=True):
            c = e['competitions'][0]
            if e['date'][:10] > liga['hasta'] or e['league']['slug'] != codigo:
                continue
            if c['status']['type']['name'] != 'STATUS_FULL_TIME':
                continue
            if liga['id']=='liga-mx' and not any(t in e['seasonType']['name'].lower() for t in ('apertura','clausura')):
                continue
            lados = {t['homeAway']:str(t['team']['id']) for t in c['competitors']}
            if not all(x in nombres for x in lados.values()) or ident not in lados.values():
                continue
            sede = 'home' if lados['home']==ident else 'away'
            if por_sede[sede]<6:
                por_sede[sede]+=1
                elegidos.append((str(e['id']),e['date'][:10],lados['home'],lados['away']))
        return elegidos
    with ThreadPoolExecutor(max_workers=4) as pool:
        eventos = sorted(set(e for calendario_equipo in pool.map(calendario,nombres) for e in calendario_equipo))
    def detalle(evento):
        ident,fecha,h,a = evento
        j = json.loads(descargar(f'{ESPN}/{codigo}/summary?event={ident}',cache))
        equipos = {str(t['team']['id']):{s['name']:entero(s.get('displayValue')) for s in t.get('statistics',[])}
                   for t in j.get('boxscore',{}).get('teams',[])}
        if h not in equipos or a not in equipos:
            return None
        # Algunas fichas vacías se publican con contadores en cero.
        if not any((t.get(k) or 0)>0 for t in equipos.values() for k in ('totalShots','foulsCommitted','wonCorners','yellowCards')):
            return None
        cuentas = [total(equipos[h].get(k), equipos[a].get(k)) for k in ('wonCorners','yellowCards','redCards')]
        if any(v is not None for v in cuentas):
            return [fecha,nombres[h],nombres[a],*cuentas]
        return None
    with ThreadPoolExecutor(max_workers=6) as pool:
        return [f for f in pool.map(detalle,eventos) if f is not None]


def actualizar(cache=None):
    if cache:
        cache.mkdir(parents=True, exist_ok=True)
    data = ROOT/'dist/data'
    ligas = json.loads((data/'ligas.json').read_text())
    codigos = {l[0]:l[4] for l in LIGAS}
    salida = {}
    for liga in ligas:
        filas = america(liga, cache) if liga['id'] in EXTRAS else europa(liga,codigos[liga['id']],cache)
        salida[liga['id']] = {'fuente':'ESPN' if liga['id'] in EXTRAS else 'Football-Data.co.uk',
                              'partidos':sorted(filas,key=lambda f:f[:3])}
        print(liga['nombre'],len(filas),flush=True)
    with NamedTemporaryFile(mode='w',encoding='utf8',dir=data,delete=False) as f:
        json.dump(salida,f,ensure_ascii=False,separators=(',',':'))
    Path(f.name).replace(data/'estadisticas.json')


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--cache',type=Path,help='Directorio temporal para reutilizar descargas de esta actualización.')
    actualizar(p.parse_args().cache)
