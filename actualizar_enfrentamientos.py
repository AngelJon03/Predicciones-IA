"""Construye el cara a cara de los clubes seleccionables a partir de marcadores finalizados."""
import argparse
import csv
import io
import json
import re
import time
import zipfile
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, timedelta, timezone
from itertools import combinations
from pathlib import Path
from tempfile import NamedTemporaryFile
from urllib.request import Request, urlopen
from zoneinfo import ZoneInfo

from actualizar_datos import BASE
from amistosos import cargar_amistosos
from cobertura import FUENTES, cargar_referencias, verificar_carreras, auditar, informe as informe_pendientes

DATA = Path(__file__).resolve().parent / 'dist/data'
DIVISIONES = {
    'premier': {'E0': 'Premier League', 'E1': 'Championship', 'E2': 'League One', 'E3': 'League Two', 'EC': 'National League'},
    'laliga': {'SP1': 'LaLiga', 'SP2': 'Segunda División'},
    'bundesliga': {'D1': 'Bundesliga', 'D2': '2. Bundesliga'},
    'seriea': {'I1': 'Serie A', 'I2': 'Serie B'},
    'ligue1': {'F1': 'Ligue 1', 'F2': 'Ligue 2'},
    'eredivisie': {'N1': 'Eredivisie'}, 'primeira': {'P1': 'Primeira Liga'},
}
AMERICA = {'brasil': 'BRA', 'argentina': 'ARG', 'mls': 'USA', 'liga-mx': 'MEX'}
ZONAS = {'USA': 'America/New_York', 'CAN': 'America/Toronto', 'MEX': 'America/Mexico_City',
         'BRA': 'America/Sao_Paulo', 'ARG': 'America/Argentina/Buenos_Aires'}
ZONAS_PAIS = {'United States': 'USA', 'Canada': 'CAN', 'Mexico': 'MEX', 'Brazil': 'BRA', 'Argentina': 'ARG'}
# Excluye amistosos y torneos de exhibición aun cuando ambos rivales sean del catálogo.
EXHIBICION = re.compile(r'friendly|amistos|gamper|emirates.cup|audi.cup|champions_cup|premier.league.summer|florida.cup|tournoi|colonia|joan|international.champions|amsterdam.tournament|world.challenge|world.football.challenge', re.I)
API = 'https://site.api.espn.com/apis/site/v2/sports/soccer/all/teams/{}/schedule?season={}'

def escribir(ruta, contenido):
    ruta.parent.mkdir(parents=True, exist_ok=True)
    with NamedTemporaryFile(dir=ruta.parent, delete=False) as temporal:
        temporal.write(contenido)
    Path(temporal.name).replace(ruta)

def descargar(url):
    for intento in range(3):
        try:
            with urlopen(Request(url, headers={'User-Agent': 'CanchaLab/1.0'}), timeout=30) as respuesta:
                return respuesta.read()
        except OSError:
            if intento == 2:
                raise
            time.sleep(1 + intento)

def compactar_evento(e):
    liga = e['league']
    if EXHIBICION.search(liga['slug'] + ' ' + liga['name']):
        return
    c = e['competitions'][0]
    estado = c['status']['type']
    if not estado.get('completed') or estado['name'] not in {'STATUS_FULL_TIME','STATUS_FINAL','STATUS_FINAL_AET','STATUS_FINAL_PEN','STATUS_FULL_PEN','STATUS_FULL_AET'}:
        return
    lados = {p['homeAway']: p for p in c['competitors']}
    if not {'home', 'away'} <= lados.keys():
        return
    datos = [lados[k] for k in ('home', 'away')]
    goles = [p.get('score', {}).get('displayValue','') for p in datos]
    if not all(str(g).isdigit() for g in goles):
        return
    pais = c.get('venue', {}).get('address', {}).get('country')
    zona = ZONAS.get(ZONAS_PAIS.get(pais) or liga['slug'].split('.')[0].upper(), 'UTC')
    fecha = datetime.fromisoformat(e['date'].replace('Z','+00:00')).astimezone(ZoneInfo(zona)).date()
    # AET/PEN son el marcador de partido, sin sumar tanda ni resultado global.
    fase = c['status']['type']['name']
    etiqueta = liga.get('abbreviation') or liga['name']
    if liga['slug'] == 'mex.1':
        tipo = e.get('seasonType', {}).get('name', '')
        etiqueta = next(('Liga MX · '+f for f in ('Apertura','Clausura') if f in tipo), 'Liga MX')
    return [fecha.isoformat(), *(str(p['team']['id']) for p in datos), *map(int,goles),
            etiqueta, liga['slug'], e['id'], fase]

def calendario(cache, identificador, temporada, corte):
    # Las temporadas abiertas se renuevan en cuanto cambia el día de corte.
    sufijo = '-'+corte.isoformat() if temporada >= corte.year-1 else ''
    ruta = cache/'espn'/f'{identificador}-{temporada}{sufijo}.json'
    if ruta.exists():
        return json.loads(ruta.read_bytes())
    data = json.loads(descargar(API.format(identificador, temporada)))
    if not isinstance(data.get('events'), list) or str(data.get('team', {}).get('id')) != identificador:
        raise ValueError(f'Calendario inválido de ESPN para {identificador}, temporada {temporada}')
    filas = [f for e in data['events'] if (f := compactar_evento(e))]
    escribir(ruta, json.dumps(filas, ensure_ascii=False, separators=(',',':')).encode())
    return filas

def csv_filas(datos):
    try:
        texto = datos.decode('utf-8-sig')
    except UnicodeDecodeError:
        texto = datos.decode('cp1252', errors='replace')
    return csv.DictReader(io.StringIO(texto))

def fecha_fd(texto):
    d,m,a = texto.strip().split('/')
    if len(a) == 2:
        a = ('19' if int(a) >= 90 else '20') + a
    return date(int(a), int(m), int(d))

def id_par(a,b):
    return '-'.join(sorted((a,b), key=int))

class Archivo:
    def __init__(self, liga, corte):
        self.liga = liga
        self.nombres = {Path(liga['escudos'][t]).stem:t for t in liga['equipos']}
        if len(self.nombres) != len(liga['equipos']):
            raise ValueError('Identidades repetidas en '+liga['id'])
        self.ids = {v:k for k,v in self.nombres.items()}
        self.pares = {id_par(a,b):[] for a,b in combinations(self.nombres,2)}
        self.corte = corte.isoformat()
        self.incompletos = defaultdict(list)

    def agregar(self, fila):
        dia,h,v,gh,gv,competicion,evento,periodo = fila
        if h not in self.nombres or v not in self.nombres or h == v or dia > self.corte:
            return
        filas = self.pares[id_par(h,v)]
        fecha = date.fromisoformat(dia)
        for i,otra in enumerate(filas):
            if evento.isdigit() and evento == otra[6]:
                return
            # Football-Data usa el día británico y ESPN la fecha de sede.
            if abs((fecha-date.fromisoformat(otra[0])).days) <= 1 and not (evento.isdigit() and otra[6].isdigit()):
                if evento.isdigit():
                    filas[i] = fila
                return
        filas.append(fila)

    def cargar_csv(self, datos, division, americana=False):
        for r in csv_filas(datos):
            campos = ('Home','Away','HG','AG') if americana else ('HomeTeam','AwayTeam','FTHG','FTAG')
            h,v,gh,gv = ((r.get(k) or '').strip() for k in campos)
            if h not in self.ids or v not in self.ids or not (gh.isdigit() and gv.isdigit()):
                continue
            dia = fecha_fd(r['Date'])
            etiqueta = division
            if self.liga['id'] == 'liga-mx':
                etiqueta = 'Liga MX · '+('Apertura' if dia.year == int(r['Season'][:4]) else 'Clausura')
            self.agregar([dia.isoformat(),self.ids[h],self.ids[v],int(gh),int(gv),etiqueta,'',''])

def cache_fd(cache, nombre, url, activo, corte):
    ruta = cache/(corte.isoformat() if activo else 'archivo')/nombre
    if not ruta.exists():
        escribir(ruta, descargar(url))
    return ruta.read_bytes()

def datos_fd(archivos, cache, corte):
    inicio = corte.year if corte.month >= 7 else corte.year-1
    for anio in range(1993, inicio+1):
        temporada = f'{anio%100:02}{(anio+1)%100:02}'
        paquete = cache_fd(cache, temporada+'.zip', f'{BASE}/mmz4281/{temporada}/data.zip', anio>=inicio-1, corte)
        with zipfile.ZipFile(io.BytesIO(paquete)) as z:
            for clave,divisiones in DIVISIONES.items():
                for nombre in z.namelist():
                    div = Path(nombre).stem.upper()
                    if div in divisiones and not nombre.startswith('__MACOSX'):
                        archivos[clave].cargar_csv(z.read(nombre), divisiones[div])
    for clave,codigo in AMERICA.items():
        paquete = cache_fd(cache,codigo+'.csv',f'{BASE}/new/{codigo}.csv',True,corte)
        archivos[clave].cargar_csv(paquete,archivos[clave].liga['nombre'],True)

def clubes_pendientes(archivo, hasta_temporada):
    # Una sola ficha de club cubre ambos lados de un cruce. Algunas temporadas
    # americanas y europeas se solapan hasta el diciembre del año siguiente.
    pendientes = set()
    for par,filas in archivo.pares.items():
        mas_nuevos = sorted((f[0] for f in filas), reverse=True)
        if len(mas_nuevos)<5 or mas_nuevos[4] <= hasta_temporada:
            pendientes.add(tuple(par.split('-')))
    elegidos = []
    while pendientes:
        frecuencias = defaultdict(int)
        for a,b in pendientes:
            frecuencias[a]+=1
            frecuencias[b]+=1
        club = max(frecuencias,key=lambda x:(frecuencias[x],int(x)))
        elegidos.append(club)
        pendientes = {p for p in pendientes if club not in p}
    return elegidos

def completar_espn(archivos,cache,corte):
    with ThreadPoolExecutor(max_workers=7) as pool:
        for temporada in range(corte.year,1998,-1):
            trabajos = [(archivo,club) for archivo in archivos.values()
                        for club in clubes_pendientes(archivo,f'{temporada+1}-12-31')]
            leidos = set()
            fallidos = set()
            def leer(item):
                archivo,club = item
                try:
                    return archivo,club,calendario(cache,club,temporada,corte)
                except (OSError, ValueError) as error:
                    print(f'Calendario no disponible: {club}/{temporada} ({error})',flush=True)
                    return archivo,club,None
            def incorporar(trabajos):
                for archivo,club,filas in pool.map(leer, trabajos):
                    if filas is None:
                        fallidos.add(club)
                        continue
                    leidos.add(club)
                    for dia,h,v,gh,gv,competicion,slug,evento,fase in filas:
                        periodo = 'prórroga' if fase.endswith('AET') else 'penaltis' if 'PEN' in fase else ''
                        archivo.agregar([dia,h,v,gh,gv,competicion,evento,periodo])
            incorporar(trabajos)
            if fallidos:
                # Consulta el calendario del rival cuando el primero está indisponible.
                otros = {(archivo,b) for archivo in archivos.values() for par in archivo.pares
                         for a,b in (par.split('-'),par.split('-')[::-1]) if a in fallidos and b not in leidos|fallidos}
                incorporar(sorted(otros,key=lambda x:int(x[1])))
                for archivo in archivos.values():
                    for par in archivo.pares:
                        if set(par.split('-')) <= fallidos:
                            archivo.incompletos[par].append(temporada)
                if not leidos and temporada >= corte.year-1:
                    raise RuntimeError('ESPN no entregó ningún calendario reciente.')
            print(f'{temporada}: {len(trabajos)} calendarios',flush=True)

def exportar(archivos,carreras):
    referencias=json.loads((FUENTES/"sofascore.json").read_bytes())
    pendientes=[]
    informe = io.StringIO()
    csv_out = csv.writer(informe)
    csv_out.writerow(['liga','equipo_1','equipo_2','partidos_mostrados','mas_reciente','mas_antiguo_mostrado','corte'])
    salidas = {}
    for clave,archivo in archivos.items():
        cruce = {}
        metadata = {}
        oficiales = {}
        cuentas = [0]*6
        for par,historico in archivo.pares.items():
            ultimos = sorted(historico,key=lambda x:x[0],reverse=True)[:5]
            cruce[par] = ultimos
            solo=sorted((r for r in historico if r[5]!='Amistoso'),key=lambda x:x[0],reverse=True)[:5]
            if solo!=ultimos:oficiales[par]=solo
            m=auditar(archivo,par,ultimos,referencias,carreras if clave=="mls" else {})
            if solo!=ultimos:m["soloOficiales"]=auditar(archivo,par,solo,referencias,carreras if clave=="mls" else {})
            if solo!=ultimos or m["estado"]!="cinco" or m["ficha"] or any(m["sofa"]):metadata[par]=m
            if len(ultimos)<5:pendientes.append((archivo,par,ultimos,m))
            a,b = par.split('-')
            csv_out.writerow([archivo.liga['nombre'],archivo.nombres[a],archivo.nombres[b],len(ultimos),
                              ultimos[0][0] if ultimos else '',ultimos[-1][0] if ultimos else '',archivo.corte])
            cuentas[len(ultimos)]+=1
        print(clave,cuentas,flush=True)
        salidas[DATA/'h2h'/f'{clave}.json'] = json.dumps({'hasta':archivo.corte,'pares':cruce,'sinCalendario':archivo.incompletos,'revision':metadata,'oficiales':oficiales},ensure_ascii=False,separators=(',',':')).encode()
    salidas[DATA/'h2h'/'cobertura.csv'] = informe.getvalue().encode('utf-8-sig')
    salidas.update({DATA.parent/k:v for k,v in informe_pendientes(pendientes,next(iter(archivos.values())).corte).items()})
    for ruta,contenido in salidas.items():
        escribir(ruta,contenido)

def actualizar_h2h(cache,corte):
    catalogo = json.loads((DATA/'ligas.json').read_bytes())
    archivos = {l['id']:Archivo(l,corte) for l in catalogo}
    datos_fd(archivos,cache,corte)
    completar_espn(archivos,cache,corte)
    cargar_amistosos(archivos,cache,corte,descargar,escribir)
    cargar_referencias(archivos)
    carreras=verificar_carreras(archivos["mls"],lambda club,anio:calendario(cache,club,anio,corte))
    exportar(archivos,carreras)

if __name__=='__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--cache',type=Path,required=True,help='Directorio reutilizable de descargas')
    parser.add_argument('--hasta',type=date.fromisoformat,default=datetime.now(timezone.utc).date()-timedelta(days=1))
    args = parser.parse_args()
    if args.hasta >= datetime.now(timezone.utc).date():
        parser.error('Elige un día ya concluido.')
    actualizar_h2h(args.cache,args.hasta)
