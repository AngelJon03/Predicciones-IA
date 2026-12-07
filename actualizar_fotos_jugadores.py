"""Coteja las convocatorias ESPN y las fichas FotMob emparejadas por encuentro."""
import argparse
import csv
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path
import re
import unicodedata
from urllib.error import HTTPError
from urllib.request import Request, urlopen

from PIL import Image

DIST = Path(__file__).resolve().parent / 'dist'


def descargar(url):
    with urlopen(Request(url, headers={'User-Agent':'Mozilla/5.0'}), timeout=9) as resp:
        return resp.read()


def guardar(ruta, datos):
    ruta.parent.mkdir(parents=True, exist_ok=True)
    temporal = ruta.with_suffix('.tmp')
    temporal.write_text(json.dumps(datos, ensure_ascii=False))
    temporal.replace(ruta)


def normalizar(texto):
    return ' '.join(re.findall(r'[a-z0-9]+', unicodedata.normalize('NFKD', str(texto or '').lower().replace('ı','i')).encode('ascii','ignore').decode()))


def identidad(jugador, plantel):
    a = jugador['athlete']
    claves = {normalizar(a.get(k)) for k in ('displayName','fullName','shortName')} - {''}
    dorsal = str(jugador.get('jersey') or a.get('jersey') or '')
    exactos, parciales = set(), set()
    for f in plantel:
        if not str(f.get('id','')).isdigit():
            continue
        nombres = {normalizar(f.get('name')),normalizar(f.get('firstName','')+' '+f.get('lastName',''))} - {''}
        if claves & nombres:
            exactos.add(str(f['id']))
        elif dorsal and dorsal == str(f.get('shirtNumber')):
            if any(x.split()[-1]==y.split()[-1] and x[0]==y[0] and len(x.split())>1 and len(y.split())>1 for x in claves for y in nombres):
                parciales.add(str(f['id']))
    candidatos = exactos or parciales
    return candidatos.pop() if len(candidatos)==1 else None


def plantilla(ident, cache):
    ruta = cache/'plantillas'/(ident+'.json')
    if ruta.exists(): return json.loads(ruta.read_text())
    html = descargar('https://www.fotmob.com/teams/'+ident+'/squad')
    bloque = re.search(br'<script id="__NEXT_DATA__"[^>]*>(.*?)</script>',html,re.S)
    if not bloque: return []
    equipo = json.loads(bloque[1])['props']['pageProps']['fallback'].get('team-'+ident,{})
    if str(equipo.get('details',{}).get('id'))!=ident: return []
    miembros = [p for g in (equipo.get('squad') or {}).get('squad') or [] if g.get('title')!='coach' for p in g.get('members') or []]
    guardar(ruta, miembros)
    return miembros


def identificar_por_nacimiento(jugador, equipo, liga, cache):
    """Mismo club y dorsal, más fecha de nacimiento completa e inequívoca."""
    dorsal = str(jugador.get('jersey') or jugador['athlete'].get('jersey') or '')
    candidatos = [p for p in equipo if dorsal and str(p.get('shirtNumber'))==dorsal and p.get('dateOfBirth')]
    if len(candidatos)!=1:
        return None
    ident = str(jugador['athlete']['id'])
    ruta = cache/'identidades'/(ident+'.json')
    try:
        if ruta.exists():
            fecha = json.loads(ruta.read_text())
        else:
            datos = json.loads(descargar(f'https://sports.core.api.espn.com/v2/sports/soccer/leagues/{liga}/athletes/{ident}'))
            if str(datos.get('id'))!=ident:
                return None
            fecha = str(datos.get('dateOfBirth') or '')[:10]
            guardar(ruta,fecha)
    except (OSError, ValueError):
        return None
    candidato=candidatos[0]
    return str(candidato['id']) if fecha and fecha==candidato['dateOfBirth'][:10] else None


def firma(url, cache):
    ruta = cache/'firmas'/(sha256(url.encode()).hexdigest()+'.json')
    if ruta.exists(): return json.loads(ruta.read_text())
    try:
        with Image.open(BytesIO(descargar(url))) as foto:
            foto.load()
            if min(foto.size)<40: return None
            mini=foto.convert('RGBA').resize((48,48))
            valor = None if mini.convert('RGB').getcolors(50) is not None else sha256(mini.tobytes()).hexdigest()
    except HTTPError as e:
        if e.code not in (404,410): return None
        valor=None
    except (OSError,ValueError):
        return None
    guardar(ruta,valor)
    return valor


def ejecutar(agenda, carpeta_fotmob, cache):
    eventos=json.loads(agenda.read_text())
    def consultar(e):
        ruta=cache/'espn'/(e['id']+'.json')
        if not ruta.exists():
            j=json.loads(descargar('https://site.api.espn.com/apis/site/v2/sports/soccer/'+e['codigo']+'/summary?event='+e['id']))
            guardar(ruta,{k:j.get(k) for k in ('header','rosters')})
        d=json.loads(ruta.read_text())
        if str(d['header']['id'])!=e['id']:raise ValueError('ID de partido incorrecto')
        f=carpeta_fotmob/(e['id']+'.json')
        fm=json.loads(f.read_text()) if f.exists() else {}
        indices={};roles=[]
        for t in d.get('rosters') or []:
            lado=next((lado for lado in ('local','visita') if e[lado]['id']==str(t['team']['id'])),None)
            if not lado:continue
            clave='homeTeam' if lado=='local' else 'awayTeam'
            once=(fm.get('content',{}).get('lineup') or {}).get(clave,{})
            titular=list(once.get('starters') or [])+list(once.get('subs') or [])
            equipo=str((fm.get('general',{}).get(clave) or {}).get('id') or '')
            banco=[]
            for j in t.get('roster') or []:
                a=j.get('athlete') or {};idj=str(a.get('id') or '')
                if not idj.isdigit() or not isinstance(j.get('starter'),bool):continue
                fm_id=identidad(j,titular)
                if not fm_id and equipo:
                    if not banco:
                        try:banco=plantilla(equipo,cache)
                        except (OSError,KeyError,ValueError):banco=[]
                    fm_id=identidad(j,banco) or identificar_por_nacimiento(j,banco,e['codigo'],cache)
                indices[idj]=fm_id
                roles.append((idj,j['starter'],a.get('displayName')))
        return e['id'],indices,roles
    with ThreadPoolExecutor(6) as pool:
        juegos=list(pool.map(consultar,eventos))
    opciones=defaultdict(set)
    for _,dic,_ in juegos:
        for jugador,fm in dic.items():
            if fm:opciones[jugador].add(fm)
            else:opciones[jugador]
    ids=sorted(opciones)
    print('Jugadores únicos:', len(ids),flush=True)
    def candidatas(i):
        yield 'https://a.espncdn.com/i/headshots/soccer/players/full/'+i+'.png'
        if len(opciones[i])==1:
            yield 'https://images.fotmob.com/image_resources/playerimages/'+next(iter(opciones[i]))+'.png'
    fotos={};usados={}
    for nivel in (0,1):
        solicitudes=[(i,urls[nivel]) for i in ids if i not in fotos and len(urls:=list(candidatas(i)))>nivel]
        with ThreadPoolExecutor(20) as pool:
            resultados=list(pool.map(lambda par:firma(par[1],cache),solicitudes))
        conteos=Counter(x for x in resultados if x)
        for (i,url),valor in zip(solicitudes,resultados):
            if valor and conteos[valor]==1 and valor not in usados:
                fotos[i]=url
                usados[valor]=i
        print('Nivel',nivel,'cubiertos',len(fotos),flush=True)
    if not fotos:raise ValueError('Ninguna imagen verificada')
    salida=DIST/'fotos-jugadores.js'
    anteriores={}
    if salida.exists():
        anteriores=json.loads(salida.read_text().split('export const fotosJugadores=',1)[1].rstrip(';\n '))
    anteriores.update(fotos)
    salida.write_text('// Retratos cotejados por ID de ESPN.\nexport const fotosJugadores='+json.dumps(dict(sorted(anteriores.items())),indent=1)+';\n')
    faltantes=[]
    for evento,_,r in juegos:
        for idj,titular,nombre in r:
            if idj not in fotos and not (DIST/'assets/retratos'/(idj+'.webp')).exists():faltantes.append([evento,idj,titular,nombre])
    guardar(cache/'pendientes.json',faltantes)
    partidos={e['id']:e for e in eventos}
    with (DIST/'data'/'fotos-jugadores-pendientes.csv').open('w',encoding='utf-8-sig',newline='') as archivo:
        tabla=csv.writer(archivo,lineterminator='\n')
        tabla.writerow(['Fecha','Competición','Local','Visitante','Jugador','Convocatoria','Foto','Ficha'])
        for evento,idj,titular,nombre in faltantes:
            e=partidos[evento]
            tabla.writerow([e['dia'],e['liga'],e['local']['nombre'],e['visita']['nombre'],nombre,
                            'Titular' if titular else 'Suplente','No verificada',
                            'https://www.espn.com/soccer/match/_/gameId/'+evento])
    print('Juegos con jugadores:',sum(bool(r) for _,_,r in juegos),'Plazas:',sum(len(r) for _,_,r in juegos),'Pendientes:',len(faltantes))


if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    for k in ('agenda','fichas-fotmob','cache'):p.add_argument('--'+k,type=Path,required=True)
    a=p.parse_args();ejecutar(a.agenda,a.fichas_fotmob,a.cache)
