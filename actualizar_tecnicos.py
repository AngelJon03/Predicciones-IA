"""Compila entrenadores desde las fichas públicas de FotMob cotejadas con ESPN.

Recibe la misma agenda y directorio de fichas que actualizar_arbitros.py.
El contenido de cada URL de foto se comprueba antes de incluirlo.
"""
import argparse
import json
import re
import time
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone, timedelta
from functools import lru_cache
from io import BytesIO
from pathlib import Path
from urllib.request import Request, urlopen

from PIL import Image

RAIZ = Path(__file__).resolve().parent
AGENTE = 'CanchaLab open-source dashboard (github.com/AngelJon03/Predicciones-IA)'
FOTMOB = 'https://www.fotmob.com'


def descargar(url):
    solicitud = Request(url, headers={'User-Agent': AGENTE})
    with urlopen(solicitud, timeout=15) as respuesta:
        return respuesta.read()


@lru_cache(maxsize=512)
def foto(entrenador):
    url = f'https://images.fotmob.com/image_resources/playerimages/{entrenador}.png'
    try:
        with Image.open(BytesIO(descargar(url))) as imagen:
            if imagen.format != 'PNG' or min(imagen.size) < 48:
                return {}
            imagen.load()
            if imagen.convert('RGBA').convert('RGB').resize((48, 48)).getcolors(50) is not None:
                return {}
        return {'retrato': url, 'fuenteFoto': f'{FOTMOB}/players/{entrenador}'}
    except (ValueError, OSError):
        return {}


def plantilla(ident, cache):
    ruta = cache / 'plantillas' / f'{ident}.json'
    url = f'{FOTMOB}/teams/{ident}/squad'
    if ruta.exists() and time.time() - ruta.stat().st_mtime < 21600:
        return json.loads(ruta.read_text())
    html = descargar(url).decode()
    encontrado = re.search(r'<script id="__NEXT_DATA__"[^>]*>(.*?)</script>', html, re.S)
    if not encontrado:
        return None
    props = json.loads(encontrado[1])['props']['pageProps']
    equipo = props.get('fallback', {}).get('team-' + ident, {})
    if str(equipo.get('details', {}).get('id')) != ident:
        return None
    miembros = [m for grupo in ((equipo.get('squad') or {}).get('squad') or [])
                if grupo.get('title') == 'coach' for m in grupo.get('members', [])
                if m.get('role', {}).get('key') == 'coach']
    if len(miembros) != 1:
        return None
    ruta.parent.mkdir(parents=True, exist_ok=True)
    ruta.write_text(json.dumps(miembros[0], ensure_ascii=False))
    return miembros[0]


def extraer(evento, ficha, cache):
    general = ficha.get('general', {})
    alineacion = ficha.get('content', {}).get('lineup') or {}
    identificador = str(general.get('matchId', ''))
    if not identificador.isdigit():
        return {}
    inicio = datetime.fromisoformat(evento['fecha'].replace('Z', '+00:00'))
    instante = general.get('matchTimeUTCDate')
    if not instante or abs(datetime.fromisoformat(instante.replace('Z', '+00:00')) - inicio) > timedelta(hours=3):
        return {}
    # La plantilla actual solo aporta contexto para partidos de la jornada actual.
    cercana = abs(datetime.now(timezone.utc) - inicio) <= timedelta(days=5)
    salida = {}
    for lado, clave in [('local', 'homeTeam'), ('visita', 'awayTeam')]:
        equipo = general.get(clave, {})
        ident = str(equipo.get('id', ''))
        if not ident.isdigit():
            continue
        bloque = alineacion.get(clave) or {}
        tecnico = bloque.get('coach') if str(bloque.get('id')) == ident else None
        if alineacion.get('lineupType') in ('lastStarting11','unavailable'):
            tecnico = None
        fuente = f'{FOTMOB}/match/{identificador}'
        procedencia = 'partido' if alineacion.get('lineupType') in ('standard', 'confirmed') else 'previa'
        if not tecnico or not tecnico.get('id') or not tecnico.get('name'):
            if not cercana:
                continue
            try:
                tecnico = plantilla(ident, cache)
            except (KeyError, OSError, ValueError):
                continue
            fuente = f'{FOTMOB}/teams/{ident}/squad'
            procedencia = 'plantilla'
        if not tecnico or not tecnico.get('name') or not str(tecnico.get('id', '')).isdigit():
            continue
        registro = {'nombre': tecnico['name'], 'fuente': fuente, 'procedencia': procedencia}
        registro.update(foto(tecnico['id']))
        salida[str(evento[lado]['id'])] = registro
    return salida


def actualizar(agenda, cache, destino):
    eventos = json.loads(agenda.read_text())
    oficiales = json.loads((RAIZ/'fuentes/tecnicos-verificados.json').read_text())
    def partido(evento):
        clave = evento['liga'] + ':' + evento['id']
        ruta = cache / 'fotmob' / (evento['id'] + '.json')
        datos = extraer(evento, json.loads(ruta.read_text()), cache) if ruta.exists() else {}
        for lado in ('local', 'visita'):
            ident = str(evento[lado]['id'])
            manual = oficiales.get(clave, {}).get(ident)
            if manual and (ident not in datos or datos[ident]['procedencia'] != 'partido'):
                datos[ident] = manual
        return clave, datos
    with ThreadPoolExecutor(6) as pool:
        valores = dict(pool.map(partido, eventos))
    if not any(valores.values()):
        raise SystemExit('No hay fichas cotejadas con técnicos. Se conserva el archivo anterior.')
    temporal = destino.with_suffix('.tmp')
    temporal.write_text(json.dumps(valores, ensure_ascii=False, separators=(',', ':')))
    temporal.replace(destino)
    registros = [t for equipos in valores.values() for t in equipos.values()]
    print(len(registros), 'técnicos;', sum('retrato' in t for t in registros), 'retratos.',
          dict(Counter(t['procedencia'] for t in registros)))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--agenda', type=Path, required=True)
    parser.add_argument('--cache', type=Path, required=True)
    parser.add_argument('--destino', type=Path, default=RAIZ / 'dist/data/tecnicos-jornada.json')
    args = parser.parse_args()
    actualizar(args.agenda, args.cache, args.destino)
