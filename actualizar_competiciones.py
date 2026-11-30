"""Actualiza exclusivamente las cinco competiciones adicionales del catálogo."""
import argparse
import collections
import itertools
import json
from concurrent.futures import ThreadPoolExecutor
from datetime import date,timedelta,datetime,timezone
from io import BytesIO
from pathlib import Path
from urllib.parse import urlsplit
from zoneinfo import ZoneInfo

from PIL import Image
from ocasiones import clave as clave_partido, espn as ocasiones_espn
from actualizar_enfrentamientos import DATA, descargar, escribir, id_par
from fuentes_competiciones import (API, FINALES, INTERNACIONALES, anual, calendario_club,
                                   json_cache, mexico_femenil, periodo_final, seleccionados)

# La fase liga determina los participantes de las Champions; la Nations incluye las ligas A–D.
TORNEOS=[
 ('champions','UEFA Champions League','uefa.champions','Varonil · UEFA','Europa',1993,'https://es.uefa.com/uefachampionsleague/fixtures-results/'),
 ('nations','UEFA Nations League','uefa.nations','Varonil · UEFA','Europa',2018,'https://es.uefa.com/uefanationsleague/fixtures-results/'),
 ('liga-mx-femenil','Liga MX Femenil','mex.w.1','Femenil','México',2017,'https://www.ligafemenil.mx/'),
 ('champions-femenil',"UEFA Women’s Champions League",'uefa.wchampions','Femenil','Europa',2001,'https://es.uefa.com/womenschampionsleague/fixtures-results/'),
 ('liga-f','Liga F','esp.w.1','Femenil','España',2022,'https://ligaf.es/')]
ALCANCE={
 'champions':'Champions League y calendarios de primeros equipos desde 2010, con ligas nacionales, copas, eliminatorias continentales y amistosos registrados por ESPN.',
 'champions-femenil':'Champions femenina y calendarios de primeros equipos femeniles desde 2010, con ligas, copas, eliminatorias y amistosos identificados como femeniles.',
 'nations':'Partidos internacionales absolutos varoniles del archivo de Mart Jürisoo y resultados de Nations League de ESPN. Incluye eliminatorias, torneos y amistosos. Las identidades históricas siguen la nomenclatura del archivo.',
 'liga-mx-femenil':'Apertura, Clausura y liguilla de Liga MX Femenil documentados por ESPN y RSSSF.',
 'liga-f':'Resultados de la primera división femenil de España registrados por ESPN.'}

def guardar_json(ruta,datos):
    escribir(ruta,json.dumps(datos,ensure_ascii=False,separators=(',',':')).encode())

def dia_partido(e,codigo):
    zona={'mex.w.1':'America/Mexico_City','esp.w.1':'Europe/Madrid'}.get(codigo,'UTC')
    return datetime.fromisoformat(e['date'].replace('Z','+00:00')).astimezone(ZoneInfo(zona)).date().isoformat()

def sedes(evento):
    lados={t['side']:t for t in evento['co']}
    return (lados['home'],lados['away']) if set(lados)=={'home','away'} else (None,None)

def catalogo_actual(eventos,clave):
    if clave in ('champions','champions-femenil','nations'):
        eventos=[e for e in eventos if e['season'].get('slug')=='league-phase']
    temporada=max(e['season']['year'] for e in eventos)
    equipos={}
    for e in eventos:
        if e['season']['year']!=temporada:continue
        for t in e['co']:
            if t['id'].isdigit() and int(t['id'])>0 and t['name'] not in ('TBD','To Be Determined'):
                equipos[t['id']]=t
    if len(equipos)<2:raise ValueError('Sin plantel verificado en '+clave)
    return equipos

def escudo(t,solo_cache):
    club=t['id'];base=DATA.parent/'assets/escudos'
    for ext in ('webp','svg','png'):
        nombre=club+'.'+ext
        if (base/nombre).is_file():return nombre
    url=t.get('logo') or ''
    if solo_cache or urlsplit(url).hostname!='a.espncdn.com':return None
    try:im=Image.open(BytesIO(descargar(url))).convert('RGBA')
    except (OSError,ValueError):return None
    caja=im.getbbox()
    if not caja:return None
    recorte=im.crop(caja);recorte.thumbnail((476,476),Image.Resampling.LANCZOS)
    fondo=Image.new('RGBA',(500,500));fondo.alpha_composite(recorte,((500-recorte.width)//2,(500-recorte.height)//2))
    for tam,ruta in [(192,base/'mini'),(500,base)]:
        buffer=BytesIO();fondo.resize((tam,tam),Image.Resampling.LANCZOS).save(buffer,'WEBP',lossless=True,method=3)
        escribir(ruta/(club+'.webp'),buffer.getvalue())
    return club+'.webp'

def datos_mercado(evento,codigo,cache,solo_cache):
    h,v=sedes(evento)
    def resumen():
        url=f"{API}{codigo}/summary?event={evento['id']}"
        data=json.loads(descargar(url))
        return {str(t['team']['id']):{s['name']:s.get('displayValue') for s in t.get('statistics',[])} for t in data.get('boxscore',{}).get('teams',[])}
    try:stats={} if solo_cache and not (cache/'estadisticas'/(evento['id']+'.json')).exists() else json_cache(cache,'estadisticas/'+evento['id'],resumen)
    except (OSError,ValueError):stats={}
    ambos=[stats.get(t['id']) or {s['name']:s.get('displayValue') for s in t['stats']} for t in (h,v)]
    if not any(str(t.get(k,'')).isdigit() and int(t[k])>0 for t in ambos for k in ('wonCorners','totalShots','foulsCommitted','yellowCards')):return None
    return [sum(int(t[k]) for t in ambos) if all(str(t.get(k,'')).isdigit() for t in ambos) else None for k in ('wonCorners','yellowCards','redCards')]

def anuales_liga_f(cache,corte):
    return (anual('esp.w.1',y,cache,corte) for y in range(2022,corte.year+1))

def construir(config,cache,corte,solo_cache=False):
    clave,nombre,codigo,grupo,pais,inicio,fuente=config
    with ThreadPoolExecutor(6) as pool:
        anuales=list(pool.map(lambda y:anual(codigo,y,cache,corte),range(inicio,corte.year+1)))
    eventos={e['id']:e for temporada in anuales for e in temporada}
    # Sólo ediciones ya iniciadas al corte entran en el catálogo.
    equipos=catalogo_actual([e for e in eventos.values() if e['date'][:10]<=str(corte)],clave)
    nombres={i:t['name'] for i,t in equipos.items()}
    if len(set(nombres.values()))!=len(nombres):raise ValueError('Nombre duplicado en '+clave)
    with ThreadPoolExecutor(5) as pool:imagenes=dict(zip(nombres,pool.map(lambda t:escudo(t,solo_cache),equipos.values())))
    pares={id_par(a,b):[] for a,b in itertools.combinations(nombres,2)}
    forma=collections.defaultdict(dict);partidos={};candidatos=[];ocasiones={}
    def agregar(row,del_torneo=False,modelar=True):
        d,h,v,gh,gv,torneo,ref,fase,nh,nv=row
        if d>str(corte) or (h not in nombres and v not in nombres):return
        nh=nombres.get(h,nh);nv=nombres.get(v,nv)
        # Cada relación se identifica por rival, fecha y orientación. Las fuentes secundarias
        # pueden fechar un partido al día UTC siguiente.
        if h in nombres and v in nombres:
            filas=pares[id_par(h,v)]
            # En sede neutral dos fuentes pueden invertir el orden del mismo encuentro.
            if any((f[1:3]==[h,v] and abs((date.fromisoformat(f[0])-date.fromisoformat(d)).days)<=1)
                   or (f[0]==d and f[1:5]==[v,h,gv,gh]) for f in filas):
                return
            filas.append(row[:8])
        item=[d,nh,nv,gh,gv,torneo,ref,fase]
        for i in (h,v):
            if i in nombres:forma[i].setdefault((d,nh,nv),item)
        if del_torneo and modelar:partidos.setdefault((d,nh,nv),item[:5])
    for e in eventos.values():
        st=e['status'];h,v=sedes(e)
        if not h or not st.get('completed') or st['name'] not in FINALES or not all(str(t.get('score','')).isdigit() for t in (h,v)):continue
        d=dia_partido(e,codigo)
        row=[d,h['id'],v['id'],int(h['score']),int(v['score']),nombre,e['id'],periodo_final(st['name']),h['name'],v['name']]
        agregar(row,True,not row[7])
        if not row[7] and (medidas := ocasiones_espn(h,v)) is not None:
            ocasiones[clave_partido(d,nombres.get(h['id'],h['name']),nombres.get(v['id'],v['name']))]=medidas
        if d<=str(corte) and not row[7] and h['id'] in nombres and v['id'] in nombres:candidatos.append(e)
    if clave in ('champions','champions-femenil'):
        trabajos=list(itertools.product(nombres,range(2010,corte.year+1)))
        if solo_cache:
            trabajos=[(i,y) for i,y in trabajos if (cache/'club'/(str(corte) if y>=corte.year-1 else '')/f'{i}-{y}.json').exists()]
        with ThreadPoolExecutor(7) as pool:
            for filas in pool.map(lambda par:calendario_club(*par,clave=='champions-femenil',cache,corte),trabajos):
                for r in filas:agregar(r)
    elif clave=='nations':
        for r in seleccionados(nombres,cache,corte):
            r[6]='archivo-A'
            agregar(r)
    elif clave=='liga-mx-femenil':
        for r in mexico_femenil(nombres,cache,corte,solo_cache):agregar(r,True)
    if clave=='champions-femenil':
        for extra in anuales_liga_f(cache,corte):
            for e in extra:
                h,v=sedes(e);st=e['status']
                if not h or not st.get('completed') or st['name'] not in FINALES or not all(str(t.get('score','')).isdigit() for t in (h,v)):continue
                agregar([e['date'][:10],h['id'],v['id'],int(h['score']),int(v['score']),'Liga F',e['id'],periodo_final(st['name']),h['name'],v['name']])
    hist={'hasta':str(corte),'pares':{},'oficiales':{},'revision':{}}
    for k,filas in pares.items():
        ult=sorted(filas,key=lambda x:x[0],reverse=True)
        all5=ult[:5];of=[r for r in ult if r[5]!='Amistoso'][:5]
        hist['pares'][k]=all5
        if of!=all5:hist['oficiales'][k]=of
        if len(all5)<5:
            hist['revision'][k]={'estado':('archivo_selecciones' if clave=='nations' else 'parcial' if all5 else 'sin_datos')}
    recientes={nombres[i]:sorted(rs.values(),key=lambda x:x[0],reverse=True)[:5] for i,rs in forma.items()}
    # Para rendimiento y predicción basta una ventana reciente. El H2H se guarda aparte.
    desde=str(corte-timedelta(days=1461))
    lista=sorted(v for v in partidos.values() if v[0]>=desde)
    por_club=collections.Counter();muestra=[]
    for e in sorted(candidatos,key=lambda x:x['date'],reverse=True):
        h,v=sedes(e)
        if por_club[h['id'],'h']>=6 and por_club[v['id'],'v']>=6:continue
        por_club[h['id'],'h']+=1;por_club[v['id'],'v']+=1;muestra.append(e)
    estad=[]
    with ThreadPoolExecutor(6) as pool:
        for e,cuentas in zip(muestra,pool.map(lambda x:datos_mercado(x,codigo,cache,solo_cache),muestra)):
            if cuentas and any(v is not None for v in cuentas):
                h,v=sedes(e);estad.append([dia_partido(e,codigo),nombres[h['id']],nombres[v['id']],*cuentas])
    liga=dict(id=clave,nombre=nombre,codigo=codigo,grupo=grupo,pais=pais,bandera={'México':'mx','España':'es'}.get(pais),referencia=fuente,
        hasta=str(corte),equipos=sorted(nombres.values()),ids={n:i for i,n in nombres.items()},escudos={n:imagenes[i] for i,n in nombres.items() if imagenes[i]},
        logosRemotos={n:t['logo'] for i,t in equipos.items() if (n:=nombres[i]) and not imagenes[i] and urlsplit(t.get('logo') or '').hostname=='a.espncdn.com'},
        partidos=lista,ocasiones={k:ocasiones[k] for r in lista if (k:=clave_partido(*r[:3])) in ocasiones},formaReciente=recientes,alcance=ALCANCE[clave],fuente='ESPN'+(' y RSSSF' if clave=='liga-mx-femenil' else ' y Mart Jürisoo' if clave=='nations' else ''))
    if not lista or any(len(recientes.get(n,[]))<1 for n in nombres.values()):raise ValueError('Datos incompletos en '+clave)
    return liga,hist,{'fuente':'ESPN','partidos':sorted(estad)}

def actualizar(cache,corte,solo_cache=False):
    resultados=[construir(t,cache,corte,solo_cache) for t in TORNEOS]
    for l,h,e in resultados:
        guardar_json(DATA/'h2h'/(l['id']+'.json'),h)
        print(l['nombre'],len(l['equipos']),len(l['partidos']),len(h['pares']),len(e['partidos']),flush=True)
    guardar_json(DATA/'estadisticas-competiciones.json',{l['id']:e for l,_,e in resultados})
    guardar_json(DATA/'competiciones.json',[l for l,_,_ in resultados])

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--cache',type=Path,required=True)
    p.add_argument('--hasta',type=date.fromisoformat,default=datetime.now(timezone.utc).date()-timedelta(days=1))
    p.add_argument('--solo-cache-secundaria',action='store_true',help='Usa las fichas secundarias disponibles en caché y los escudos publicados por ESPN.')
    a=p.parse_args();actualizar(a.cache,a.hasta,a.solo_cache_secundaria)
