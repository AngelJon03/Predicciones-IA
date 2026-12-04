"""Descarga marcadores finalizados y prepara estadísticas para Cancha Lab."""
import argparse
import csv
import io
import json
import os
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timedelta
from pathlib import Path
from urllib.request import urlopen

from escudos import actualizar_escudos
from ocasiones import clave as clave_partido, football_data

BASE = 'https://www.football-data.co.uk'
LIGAS = [
    ('premier', 'Premier League', 'Inglaterra', 'gb-eng', 'E0', 'england/premier-league/17#id:96668'),
    ('laliga', 'LaLiga', 'España', 'es', 'SP1', 'spain/laliga/8#id:97268'),
    ('bundesliga', 'Bundesliga', 'Alemania', 'de', 'D1', 'germany/bundesliga/35'),
    ('seriea', 'Serie A', 'Italia', 'it', 'I1', 'italy/serie-a/23'),
    ('ligue1', 'Ligue 1', 'Francia', 'fr', 'F1', 'france/ligue-1/34'),
    ('brasil', 'Brasileirão', 'Brasil', 'br', 'BRA', 'brazil/brasileirao-serie-a/325'),
    ('argentina', 'Liga Profesional de Fútbol', 'Argentina', 'ar', 'ARG', 'argentina/liga-profesional-de-futbol/155'),
    ('eredivisie', 'Eredivisie', 'Países Bajos', 'nl', 'N1', 'netherlands/eredivisie/37'),
    ('primeira', 'Primeira Liga', 'Portugal', 'pt', 'P1', 'portugal/liga-portugal-betclic/238'),
    ('liga-mx', 'Liga MX · Apertura', 'México', 'mx', 'MEX', 'mexico/liga-mx-apertura/11621#id:96191'),
    ('mls', 'MLS', 'Estados Unidos', 'us', 'USA', 'usa/mls/242'),
]


def descargar(url):
    with urlopen(url, timeout=30) as respuesta:
        return csv.DictReader(io.StringIO(respuesta.read().decode('utf-8-sig', errors='replace')))


def leer_liga(config, hasta):
    clave, nombre, pais, bandera, codigo, sofa = config
    americano = codigo in {'BRA', 'ARG', 'USA', 'MEX'}
    inicio = hasta.year if hasta.month >= 8 else hasta.year - 1
    urls = [f'{BASE}/new/{codigo}.csv'] if americano else [
        f'{BASE}/mmz4281/{a % 100:02}{(a + 1) % 100:02}/{codigo}.csv' for a in range(inicio - 2, inicio + 1)]
    resultados, planteles, ocasiones = set(), {}, {}
    for url in urls:
        for fila in descargar(url):
            local, visita = (fila.get(k, '').strip() for k in (('Home', 'Away') if americano else ('HomeTeam', 'AwayTeam')))
            gf, gc = (fila.get(k, '') for k in (('HG', 'AG') if americano else ('FTHG', 'FTAG')))
            if not local or not visita or not gf.isdigit() or not gc.isdigit():
                continue
            fecha = datetime.strptime(fila['Date'], '%d/%m/%Y').date()
            if not hasta - timedelta(days=950) <= fecha <= hasta:
                continue
            temporada = fila['Season'] if americano else url.split('/')[-2]
            # En MEX.csv, AAAA/AAAA+1 agrupa Apertura y Clausura.
            if codigo == 'MEX' and fecha.year != int(temporada.split('/')[0]):
                continue
            planteles.setdefault(temporada, set()).update((local, visita))
            if (medidas := football_data(fila)) is not None:
                ocasiones[clave_partido(fecha.isoformat(), local, visita)] = medidas
            resultados.add((fecha.isoformat(), local, visita, int(gf), int(gc)))
    if not resultados:
        raise ValueError(f'Sin resultados para {nombre}. Se conserva el catálogo anterior.')
    partidos = sorted(resultados)
    equipos = sorted(planteles[max(planteles)])
    return dict(id=clave, nombre=nombre, pais=pais, bandera=bandera, sofa='https://www.sofascore.com/es/football/tournament/'+sofa,
                hasta=partidos[-1][0], equipos=equipos, partidos=partidos, ocasiones=ocasiones)


def actualizar(hasta):
    with ThreadPoolExecutor(max_workers=5) as pool:
        ligas = list(pool.map(lambda liga: leer_liga(liga, hasta), LIGAS))
    destino = Path(__file__).resolve().parent / 'dist/data/ligas.json'
    anterior = json.loads(destino.read_text(encoding='utf-8')) if destino.exists() else []
    por_liga = {liga['id']: liga.get('escudos', {}) for liga in anterior}
    for liga in ligas:
        actualizar_escudos(liga, por_liga.get(liga['id'], {}), destino.parent.parent / 'assets/escudos')
    temporal = destino.with_suffix('.tmp')
    temporal.write_text(json.dumps(ligas, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    os.replace(temporal, destino)
    for liga in ligas:
        print(liga['nombre'], len(liga['equipos']), len(liga['partidos']), liga['hasta'])


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--hasta', type=date.fromisoformat, default=date.today()-timedelta(days=1))
    actualizar(parser.parse_args().hasta)
