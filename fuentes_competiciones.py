"""Fuentes de resultados para los torneos adicionales de Cancha Lab."""
import calendar
import csv
import html
import io
import json
import re
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime
from pathlib import Path
from urllib.error import HTTPError

from actualizar_enfrentamientos import descargar, escribir

API = 'https://site.api.espn.com/apis/site/v2/sports/soccer/'
INTERNACIONALES = 'https://github.com/martj42/international_results/blob/master/results.csv'
RSSSF = 'https://www.rsssf.org/tablesm/mex-wom{}.html'
FINALES = {'STATUS_FULL_TIME','STATUS_FINAL','STATUS_FINAL_PEN','STATUS_FINAL_AET','STATUS_FULL_PEN','STATUS_FULL_AET'}
JUVENIL = re.compile(r'under[- ]?\d+|youth|juvenil|\bu[-.]?\d{2}\b|reserve|next pro',re.I)
FEMENIL = re.compile(r'women|fémin|femen|femmin|frauen|vrouwen|\bwsl\b|\.w[.a-z]|nwsl|liga f\b',re.I)

def json_cache(cache, clave, construir):
    ruta=cache/(clave+'.json')
    if not ruta.is_file():
        escribir(ruta,json.dumps(construir(),ensure_ascii=False,separators=(',',':')).encode())
    return json.loads(ruta.read_bytes())

def anual(codigo,anio,cache,corte):
    def leer():
        def periodo(valor):
            data=json.loads(descargar(f'{API}{codigo}/scoreboard?dates={valor}&limit=1000'))
            if not any(l.get('slug')==codigo for l in data.get('leagues',[])) and data.get('events'):
                raise ValueError('Competición incorrecta: '+codigo)
            return data['events']
        es=periodo(anio)
        if len(es)>=1000:
            es=[]
            for mes in range(1,13):
                parcial=periodo(f'{anio}{mes:02d}')
                if len(parcial)>=1000:raise ValueError('Periodo truncado')
                es.extend(parcial)
        rows=[]
        for e in es:
            c=e['competitions'][0]
            rows.append(dict(id=str(e['id']),date=e['date'],season=e['season'],status=c['status']['type'],
                co=[{'side':p['homeAway'],'id':str(p['team']['id']),'name':p['team']['displayName'],'logo':p['team'].get('logo'),'score':p.get('score'),'stats':p.get('statistics',[])} for p in c['competitors'] if 'team' in p]))
        return rows
    prefijo=str(corte)+'/' if anio>=corte.year-1 else ''
    return json_cache(cache,'anual/'+prefijo+f'{codigo}-{anio}',leer)

def calendario_club(club,anio,femenil,cache,corte):
    def leer():
        data=json.loads(descargar(f'{API}all/teams/{club}/schedule?season={anio}'))
        if str(data['team']['id'])!=club:raise ValueError('Identidad de club incorrecta')
        rows=[]
        for e in data['events']:
            co=e['competitions'][0];st=co['status']['type'];torneo=e['league']
            categoria=torneo['slug']+' '+torneo['name']
            if st['name'] not in FINALES or not st.get('completed') or JUVENIL.search(categoria):continue
            if bool(FEMENIL.search(categoria))!=femenil:continue
            lados={p['homeAway']:p for p in co['competitors']}
            if set(lados)!={'home','away'}:continue
            h,v=[lados[k] for k in ('home','away')]
            ids=[str(p['team']['id']) for p in (h,v)]
            goles=[p.get('score',{}).get('displayValue','') for p in (h,v)]
            if club not in ids or not all(g.isdigit() for g in goles):continue
            torneo_nombre='Amistoso' if re.search('friendly|amistos|joan.gamper|emirates.cup|audi.cup|international.champions.cup|summer.series',categoria,re.I) else torneo['name']
            rows.append([e['date'][:10],*ids,*map(int,goles),torneo_nombre,str(e['id']),periodo_final(st['name']),h['team']['displayName'],v['team']['displayName']])
        return rows
    prefijo=str(corte)+'/' if anio>=corte.year-1 else ''
    return json_cache(cache,'club/'+prefijo+f'{club}-{anio}',leer)

def periodo_final(tipo):
    return 'penaltis' if 'PEN' in tipo else 'prórroga' if 'AET' in tipo else ''

def seleccionados(identidades,cache,corte):
    alias={'Bosnia-Herzegovina':'Bosnia and Herzegovina','Türkiye':'Turkey','Czechia':'Czech Republic'}
    paises={alias.get(nombre,nombre):i for i,nombre in identidades.items()}
    ruta=cache/f'selecciones-{corte}.csv'
    if not ruta.exists():escribir(ruta,descargar('https://raw.githubusercontent.com/martj42/international_results/master/results.csv'))
    conocidos=set();filas=[]
    with ruta.open(encoding='utf-8-sig') as f:
        for r in csv.DictReader(f):
            h,v=r['home_team'],r['away_team'];conocidos.update((h,v))
            if r['date']>str(corte) or not (r['home_score'].isdigit() and r['away_score'].isdigit()):continue
            if h not in paises and v not in paises:continue
            filas.append([r['date'],paises.get(h,''),paises.get(v,''),int(r['home_score']),int(r['away_score']),
                          'Amistoso' if r['tournament']=='Friendly' else r['tournament'],INTERNACIONALES,'',h,v])
    if not paises.keys()<=conocidos:raise ValueError('Selección sin correspondencia en el archivo histórico')
    return filas

def mexico_femenil(identidades,cache,corte,solo_cache=False):
    nombres={nombre:i for i,nombre in identidades.items()}
    if 'Pumas UNAM' in nombres:nombres['Pumas']=nombres['Pumas UNAM']
    filas=[]
    for fin in range(2018,corte.year+1):
        url=RSSSF.format(fin);ruta=cache/'rsssf'/f'{fin}.html'
        if not ruta.exists():
            if solo_cache:continue
            try:escribir(ruta,descargar(url))
            except HTTPError as e:
                if e.code==404:continue
                raise
        raw=ruta.read_bytes()
        if raw.startswith((b'\xff\xfe',b'\xfe\xff')):texto=raw.decode('utf-16')
        else:
            try:texto=raw.decode('utf-8-sig')
            except UnicodeDecodeError:texto=raw.decode('cp1252',errors='replace')
        texto=html.unescape(re.sub('<[^>]*>','',texto))
        dia=None
        for line in texto.splitlines():
            line=line.strip()
            dt=re.fullmatch(r'\[([A-Za-z]{3})\s+(\d{1,2})(?:,?\s+(\d{4}))?\]',line)
            if dt:
                mes=list(calendar.month_abbr).index(dt[1]) if dt[1] in calendar.month_abbr else 0
                dia=date(int(dt[3]) if dt[3] else fin-(mes>=7),mes,int(dt[2])) if mes else None
            elif line.startswith('[') or re.match(r'Round|Apertura|Clausura|Final Table|Quarterfinal|Semifinal|First Leg|Second Leg',line,re.I):
                dia=None
            elif dia and dia<=corte:
                m=re.fullmatch(r'([^\d]+?)\s+(\d{1,2})\s*-\s*(\d{1,2})\s+([^\d\[\]]+?)(?:\s+\[.*\])?',line)
                if m and m[1].strip() in nombres and m[4].strip() in nombres:
                    h,v=m[1].strip(),m[4].strip()
                    filas.append([str(dia),nombres[h],nombres[v],int(m[2]),int(m[3]),'Liga MX Femenil',url,'',h,v])
    return filas
