"""Actualiza Saudi Pro League y Süper Lig a partir de resultados finalizados."""
import argparse
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timedelta
from itertools import combinations
from pathlib import Path
from zoneinfo import ZoneInfo

from actualizar_competiciones import catalogo_actual, datos_mercado, guardar_json, sedes
from actualizar_enfrentamientos import DATA, id_par
from actualizar_estadisticas import europa
from fuentes_competiciones import anual
from ocasiones import clave as clave_partido, espn as ocasiones_espn

TORNEOS = [
    ('saudi-pro', 'Saudi Pro League', 'ksa.1', 'Arabia Saudita', 'sa', 'Asia/Riyadh', 2022,
     'saudi-arabia/saudi-pro-league/955'),
    ('super-lig', 'Süper Lig', 'tur.1', 'Turquía', 'tr', 'Europe/Istanbul', 2004,
     'turkey/trendyol-super-lig/52'),
]

# Nombres de los CSV T1, cotejados con las identidades del calendario ESPN.
ALIAS_T1 = {
    'Amedspor': 'Amed SFK', 'Buyuksehyr': 'Istanbul Basaksehir', 'Corum': 'Çorum FK',
    'Erzurumspor': 'Erzurum BB', 'Gaziantep': 'Gaziantep FK', 'Goztep': 'Goztepe',
    'Rizespor': 'Caykur Rizespor', 'Karagumruk': 'Fatih Karagümrük',
}


def construir(config, cache, corte):
    clave, nombre, codigo, pais, bandera, zona, inicio, sofa = config
    with ThreadPoolExecutor(5) as pool:
        temporadas = pool.map(lambda anio: anual(codigo, anio, cache, corte),
                              range(inicio, corte.year + 1))
        eventos = {e['id']: e for temporada in temporadas for e in temporada}
    ordenados = sorted(eventos.values(), key=lambda e: (e['date'], e['id']))
    zona = ZoneInfo(zona)
    def dia(e):
        return datetime.fromisoformat(e['date'].replace('Z', '+00:00')).astimezone(zona).date()
    jugados = [e for e in ordenados if dia(e) <= corte and e['status'].get('completed')
               and e['status']['name'] in ('STATUS_FINAL', 'STATUS_FULL_TIME')]
    # Los clubes con su estreno aún pendiente también aparecen en el calendario de esa temporada.
    temporada_actual = max(e['season']['year'] for e in jugados)
    equipos = catalogo_actual([e for e in ordenados if e['season']['year'] == temporada_actual], clave)
    nombres = {ident: t['name'] for ident, t in equipos.items()}
    if len(set(nombres.values())) != len(nombres):
        raise ValueError(f'Equipos con identidad ambigua en {nombre}')
    filas, ocasiones = {}, {}
    historico = defaultdict(list)
    desde = corte - timedelta(days=1461)
    for e in jugados:
        local, visita = sedes(e)
        if not local or not all(str(t.get('score', '')).isdigit() for t in (local, visita)):
            continue
        h, v = local['id'], visita['id']
        fecha = dia(e)
        gh, gv = int(local['score']), int(visita['score'])
        if h in nombres and v in nombres:
            historico[id_par(h, v)].append([str(fecha), h, v, gh, gv, nombre, e['id'], ''])
        if fecha < desde:
            continue
        indice = (str(fecha), nombres.get(h, local['name']), nombres.get(v, visita['name']))
        if indice in filas:
            raise ValueError(f'Dos eventos finalizados para {indice}')
        filas[indice] = (gh, gv, e)
        medidas = ocasiones_espn(local, visita)
        if medidas is not None:
            ocasiones[clave_partido(*indice)] = medidas
    pares, revision = {}, {}
    for h, v in combinations(nombres, 2):
        k = id_par(h, v)
        pares[k] = list(reversed(historico[k][-5:]))
        if len(pares[k]) < 5:
            revision[k] = {'estado': 'parcial' if pares[k] else 'sin_datos'}
    partidos = [[*indice, *marcador[:2]] for indice, marcador in sorted(filas.items())]
    alcance = f'Primera división varonil de {pais}. Resultados finalizados registrados por ESPN desde {inicio}.'
    liga = dict(id=clave, nombre=nombre, codigo=codigo, pais=pais, bandera=bandera, hasta=partidos[-1][0],
                sofa='https://www.sofascore.com/es/football/tournament/'+sofa, fuente='ESPN', alcance=alcance,
                equipos=sorted(nombres.values()), ids={n:i for i,n in nombres.items()}, ocasiones=ocasiones,
                escudos={n:i+'.webp' for i,n in nombres.items() if (DATA.parent/'assets/escudos'/(i+'.webp')).exists()},
                logosRemotos={t['name']:t['logo'] for t in equipos.values() if (t.get('logo') or '').startswith('https://a.espncdn.com/')},
                partidos=partidos)
    if clave == 'super-lig':
        # Se conserva la fila de T1 sólo cuando fecha e identidad de ambos clubes coinciden.
        fuente = 'Football-Data.co.uk'
        estadisticas = []
        cache_csv = cache / str(corte)
        cache_csv.mkdir(parents=True, exist_ok=True)
        for fecha, h, v, *valores in europa(liga, 'T1', cache_csv):
            indice = (fecha, ALIAS_T1.get(h,h), ALIAS_T1.get(v,v))
            if indice in filas:
                estadisticas.append([*indice, *valores])
    else:
        fuente = 'ESPN'
        muestra = sorted(filas.items())[-200:]
        with ThreadPoolExecutor(5) as pool:
            resultados = pool.map(lambda par: datos_mercado(par[1][2], codigo, cache, False), muestra)
            estadisticas = [[*indice,*valores] for (indice,_),valores in zip(muestra,resultados)
                            if valores and any(v is not None for v in valores)]
    if not estadisticas:
        raise ValueError(f'No se obtuvieron estadísticas de {fuente} para {nombre}')
    if len({tuple(r[:3]) for r in estadisticas}) != len(estadisticas):
        raise ValueError(f'Estadísticas duplicadas en {nombre}')
    return liga, {'hasta':str(corte),'pares':pares,'revision':revision,'oficiales':{}}, {
        'fuente':fuente,'partidos':sorted(estadisticas)}


def actualizar(cache, corte):
    resultados = [construir(t, cache, corte) for t in TORNEOS]
    for liga, historial, stats in resultados:
        guardar_json(DATA/'h2h'/(liga['id']+'.json'), historial)
        print(liga['nombre'],len(liga['equipos']),'equipos,',len(liga['partidos']),
              'resultados y',len(stats['partidos']),'partidos con estadísticas.')
    guardar_json(DATA/'ligas-nuevas.json', [liga for liga,_,_ in resultados])
    guardar_json(DATA/'estadisticas-nuevas.json', {liga['id']:s for liga,_,s in resultados})


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--cache', type=Path, required=True)
    parser.add_argument('--hasta', type=date.fromisoformat, default=date.today()-timedelta(days=1))
    args = parser.parse_args()
    actualizar(args.cache, args.hasta)
