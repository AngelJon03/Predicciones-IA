"""Recupera los amistosos finalizados que ESPN identifica con los clubes del catálogo."""
import json
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime
from zoneinfo import ZoneInfo

def cargar_amistosos(archivos, cache, corte, descargar, escribir):
    paises={'USA':'America/New_York','United States':'America/New_York','Mexico':'America/Mexico_City','Argentina':'America/Argentina/Buenos_Aires','Brazil':'America/Sao_Paulo','Canada':'America/Toronto'}
    indice={i:a for a in archivos.values() for i in a.nombres}
    def leer(anio):
        marca='-'+str(corte) if anio>=corte.year-1 else ''
        ruta=cache/'amistosos-anuales'/f'{anio}{marca}.json'
        if ruta.exists():return json.loads(ruta.read_bytes())
        def periodo(clave):
            url=f'https://site.api.espn.com/apis/site/v2/sports/soccer/club.friendly/scoreboard?dates={clave}&limit=1000'
            return json.loads(descargar(url))['events']
        eventos=periodo(anio)
        if len(eventos)>=1000:
            eventos=[]
            for mes in range(1,13):
                mensual=periodo(f'{anio}{mes:02d}')
                if len(mensual)>=1000:raise ValueError('Mes incompleto de amistosos')
                eventos.extend(mensual)
        filas=[]
        for e in eventos:
            c=e['competitions'][0]
            if c['status']['type']['name'] not in {'STATUS_FULL_TIME','STATUS_FINAL','STATUS_FINAL_PEN','STATUS_FINAL_AET'}:continue
            lados={p['homeAway']:p for p in c['competitors']}
            if not {'home','away'}<=lados.keys():continue
            h,v=lados['home'],lados['away']
            if not all(str(p.get('score','')).isdigit() for p in (h,v)):continue
            zona=paises.get(c.get('venue',{}).get('address',{}).get('country'),'UTC')
            dia=datetime.fromisoformat(e['date'].replace('Z','+00:00')).astimezone(ZoneInfo(zona)).date()
            filas.append([str(dia),str(h['team']['id']),str(v['team']['id']),int(h['score']),int(v['score']),'Amistoso',str(e['id']),''])
        escribir(ruta,json.dumps(filas,separators=(',',':')).encode())
        return filas
    with ThreadPoolExecutor(max_workers=4) as pool:
        for filas in pool.map(leer,range(1999,corte.year+1)):
            for row in filas:
                h,v=row[1:3]
                if h in indice and indice.get(v) is indice[h]:indice[h].agregar(row)
