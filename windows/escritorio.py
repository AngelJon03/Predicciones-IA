"""Cliente nativo. Red y cálculo fuera del hilo de Tk."""
import textwrap
import unicodedata
import json
from datetime import datetime, timedelta, timezone
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from queue import Queue
from time import monotonic
import subprocess
import sys
from threading import Thread
import tkinter as tk
from tkinter import messagebox, simpledialog
from urllib.request import urlopen

from functools import lru_cache, partial
from PIL import Image, ImageTk, ImageFont, ImageDraw, ImageOps, ImageColor

ROOT = Path(getattr(sys, '_MEIPASS', Path(__file__).resolve().parents[1]))
sys.path.insert(0, str(ROOT))
from windows.actualizador import permitir_inicio
from cuotas_locales import CODIGOS, consultar

DATA = ROOT / 'dist' / 'data'
LIGAS = {l['id']: l for f in ('ligas', 'ligas-nuevas', 'competiciones')
         for l in json.loads((DATA / (f + '.json')).read_text('utf8'))}
FAVORITOS = Path.home() / 'CanchaLab' / 'favoritos.json'
BG, PANEL, CARD, WHITE, GREY = '#100f13', '#1c1a20', '#29252c', '#f6f7f9', '#a6b3bf'
COLORES = ['#ff5263','#83bdff','#66e4a7','#cf9aff','#ff995e','#ffda70','#62f5de','#254fc1']
TEMAS = ['Rojo','Azul','Verde','Cyberpunk','Sunset','Gold','AMOLED','Claro']
AJUSTES = FAVORITOS.with_name('apariencia.json')
FONDOS = [BG,'#0e1520','#0e1513','#100c1c','#15100f','#11100e','#000000','#edf1f8']
PANELES = [PANEL,'#172436','#17251f','#211a32','#251b18','#211f19','#090909','#ffffff']
MODOS = ['Pronósticos', 'En vivo', 'Resultados', 'Guardados', 'Simulador']


def motor(**entrada):
    cmd = ROOT / 'node.exe' if getattr(sys, 'frozen', False) else 'node'
    r = subprocess.run([cmd, ROOT / 'windows/motor.mjs'], input=json.dumps(entrada).encode(),
                       capture_output=True, timeout=22, check=True,
                       creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0))
    return json.loads(r.stdout)


def vigencia_mes(eventos, ahora):
    """Segundos de reutilización. Las jornadas activas siempre consultan la red."""
    for e in eventos:
        c=(e.get('competitions') or [{}])[0]
        tipo=(c.get('status') or e.get('status') or {}).get('type') or {}
        if tipo.get('state')=='in':
            return 0
        if tipo.get('state')=='pre':
            try:
                inicio=datetime.fromisoformat(e['date'].replace('Z','+00:00')).timestamp()
            except (ValueError,KeyError,AttributeError):
                return 0
            if -900 <= inicio-ahora <= 90:
                return 0
    return 60 if eventos else 180


def agenda(anteriores=None, cache=None, forzar=False):
    hoy = datetime.now()
    meses = sorted({(hoy+timedelta(days=d)).strftime('%Y%m') for d in (-8,0,6)})
    if cache is None:
        cache={}
    for clave in list(cache):
        if clave[1] not in meses:
            del cache[clave]
    def buscar(k):
        filas = []
        for mes in meses:
            try:
                clave=(k,mes)
                vence,eventos=cache.get(clave,(0,None))
                if forzar or monotonic()>=vence:
                    eventos=consultar(f'{CODIGOS[k]}/scoreboard?dates={mes}&limit=1000')['events']
                    if not isinstance(eventos,list) or len(eventos)>=1000:
                        raise ValueError('Agenda incompleta')
                    cache[clave]=(monotonic()+vigencia_mes(eventos,datetime.now().timestamp()),eventos)
                filas.extend({n:e[n] for n in ('id','date','competitions','season','status','seasonType') if n in e}
                             for e in eventos)
            except Exception:
                cache.pop((k,mes),None)
                return None
        return filas
    with ThreadPoolExecutor(6) as pool:
        eventos = dict(zip(LIGAS, pool.map(buscar, LIGAS)))
    if all(v is None for v in eventos.values()):
        raise ConnectionError()
    return eventos, motor(eventos=eventos,anteriores=anteriores,portada=True)


def analizar(p, eventos, neutral):
    registro = None
    if p['fase'] == 'final':
        try:
            with urlopen('https://raw.githubusercontent.com/AngelJon03/Predicciones-IA/pronosticos-publicos/previas.json', timeout=6) as r:
                registro = json.load(r).get(p['clave'])
        except Exception:
            pass
    # Solo el detalle previo necesita la tabla. Una caída de ESPN no impide el pronóstico.
    tabla=None
    if p['fase']=='previo':
        try:
            with urlopen('https://site.api.espn.com/apis/v2/sports/soccer/'+CODIGOS[p['liga']]+'/standings',timeout=3) as r:
                tabla=json.load(r)
        except (OSError,ValueError,KeyError):
            pass
    return motor(partido=p, eventos=eventos or [], registro=registro, neutral=neutral,tabla=tabla)


def fecha(p):
    if not p.get('fecha'):
        return 'Simulación'
    d = datetime.fromisoformat(p['fecha'].replace('Z', '+00:00')).astimezone()
    return d.strftime('%d/%m/%Y  ·  %H:%M' if p.get('horaConfirmada') else '%d/%m/%Y  ·  Hora por confirmar')


@lru_cache(maxsize=20)
def historial_once(liga,ids,inicio,event_id,ventana):
    """Reutiliza los onces anteriores durante diez minutos entre refrescos de ESPN."""
    return motor(historiaOnce=dict(liga=liga,ids=ids,inicio=inicio,id=event_id))


def analizar_once(p,datos):
    """Combina la ficha nueva con el historial fuera de Tk, sin retrasar el marcador."""
    ids=(str(p['h']['id']),str(p['a']['id']))
    historia=historial_once(p['liga'],ids,p.get('inicio') or p['fecha'],p['id'],int(monotonic()//600))
    campos={k:datos[k] for k in ('header','rosters','injuries') if k in datos}
    return motor(rotaciones=dict(datos=campos,id=p['id'],ids=ids,historia=historia))


@lru_cache(maxsize=120)
def arbitraje(liga,evento,inicio,ficha):
    # Comparte el historial mientras no cambie la designación del evento.
    return motor(disciplina=dict(liga=liga,id=evento,inicio=inicio,datos=json.loads(ficha)))


def resumen(p):
    try:
        datos = consultar(f"{CODIGOS[p['liga']]}/summary?event={p['id']}")
    except Exception:
        datos = {}
    try:
        # Pasar solo la identidad del encuentro y el cuerpo arbitral.
        c=next((v for v in datos.get('header',{}).get('competitions',[]) if str(v.get('id'))==str(p['id'])),{})
        ficha=dict(header=dict(id=p['id'],competitions=[dict(id=c.get('id'),competitors=[
            dict(team=dict(id=t.get('team',{}).get('id'))) for t in c.get('competitors',[])])]),
            gameInfo={k:datos.get('gameInfo',{}).get(k) for k in ('officials','referee')})
        datos['disciplina']=arbitraje(p['liga'],p['id'],p.get('inicio') or p['fecha'],json.dumps(ficha))
    except (ValueError,OSError,subprocess.SubprocessError,TypeError,AttributeError):
        pass
    if p.get('vivo') and datos:
        try:
            # Una sola llamada al motor procesa el VAR y los eventos ofensivos.
            relato={k:datos[k] for k in ('keyEvents','commentary','header') if k in datos}
            datos.update(motor(relato=relato,id=p['id'],reloj=p.get('reloj'),descanso=p['fase']=='descanso'))
        except (ValueError,OSError,subprocess.SubprocessError):
            pass
    return datos


ASSETS = ROOT/'dist/assets'
LINE = '#39333c'
MESES = 'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split()
DIAS = 'lunes martes miércoles jueves viernes sábado domingo'.split()


def local(p):
    return datetime.fromisoformat(p['fecha'].replace('Z','+00:00')).astimezone()


def normalizar_busqueda(texto):
    """Devuelve palabras sin tildes ni puntuación para comparar el filtro con la ficha."""
    caracteres=unicodedata.normalize('NFD',texto.casefold())
    return ''.join(c if c.isalnum() else ' ' for c in caracteres if not unicodedata.category(c).startswith('M')).split()


def filtro_partido(texto):
    """Comparte un predicado entre la agenda y sus avisos. Sin filtro evita normalizar las fichas."""
    palabras=[t for t in normalizar_busqueda(texto) if t!='vs']
    if not palabras:
        return lambda p: True
    alias={'Guadalajara':'chivas','Guadalajara Chivas':'chivas','Monterrey':'rayados'}
    def coincide(p):
        liga=LIGAS[p['liga']]
        campos=[liga.get(k) for k in ('nombre','pais','grupo')]
        for lado in (p['h'],p['a']):
            club=lado.get('catalogo') or lado.get('nombre')
            campos.extend((club,lado.get('nombre'),alias.get(club)))
        clave=' '.join(normalizar_busqueda(' '.join(filter(None,campos))))
        return all(t in clave for t in palabras)
    return coincide


def dia(d):
    return f'{DIAS[d.weekday()][:3]} {d.day} de {MESES[d.month-1][:3]}'


def mezcla(a,b,t):
    return tuple(round(x*(1-t)+y*t) for x,y in zip(ImageColor.getrgb(a),ImageColor.getrgb(b)))


@lru_cache(100)
def fuente(size,style):
    archivo=['barlow-400','barlow-600','barlow-condensed-700','barlow-condensed-800'][style]
    return ImageFont.truetype(str(ASSETS/(archivo+'.ttf')),size)


@lru_cache(256)
def logo(path,n):
    try:
        with Image.open(ASSETS/path) as img:
            return ImageOps.contain(img.convert('RGBA'),(n,n),Image.Resampling.LANCZOS)
    except OSError:
        return None


@lru_cache(6)
def estadio(w,h,color,luz=False):
    """Prepara la portada por tamaño, acento y tema. Reutiliza la mezcla en cada repintado."""
    with Image.open(ASSETS/'estadio.webp') as fondo:
        base=ImageOps.fit(fondo.convert('L'),(w,h))
    base=ImageOps.colorize(base,mezcla(BG,color,.045),mezcla(WHITE,color,.16))
    sombra=Image.new('L',(w,h))
    for i in range(h):
        sombra.paste(int(140*(1-(i/h)**2)),(0,i,w,i+1))
    mask=Image.new('L',(w,h))
    ImageDraw.Draw(mask).rounded_rectangle((0,0,w-1,h-1),16,fill=255)
    base=Image.composite(base,Image.new('RGB',(w,h),mezcla(BG,color,.05)),sombra)
    if luz:
        base=Image.blend(base,Image.new('RGB',base.size,'#ffffff'),.83)
    base.putalpha(mask)
    return base


@lru_cache(12)
def marca(size,color,tinta=WHITE):
    f=fuente(size,3)
    im=Image.new('RGBA',(int(size*4.6),size+6))
    d=ImageDraw.Draw(im)
    d.text((0,1),'CANCHA',font=f,fill=tinta,anchor='lt')
    d.text((int(f.getlength('CANCHA'))+size//8,1),'LAB',font=f,fill=color,anchor='lt')
    giro=im.transform(im.size,Image.Transform.AFFINE,(1,.26,-size*.23,0,1,0),Image.Resampling.BICUBIC)
    return giro.crop(giro.getbbox())


class Vista:
    def __init__(self,w,conectar=True):
        self.w,self.online=w,conectar
        self.op_avisos=dict(gol=True,fase=True,roja=True,var=True,sonido=True)
        self.hist_avisos=[]
        self.revisiones={}
        self.aviso=''
        self.aviso_timer=None
        self.cola_avisos=[]
        self.actual_aviso=None
        self.centro=None
        self.compacta=False
        self.grafica=0
        self.animacion=0
        self.movimiento=True
        if sys.platform=='win32':
            import ctypes
            habilitada=ctypes.c_int()
            if ctypes.windll.user32.SystemParametersInfoW(0x1042,0,ctypes.byref(habilitada),0):
                self.movimiento=bool(habilitada.value)
        self.color=0
        if conectar:
            try:
                config=json.loads(AJUSTES.read_text('utf8'))
                if isinstance(config,dict):
                    if isinstance(config.get('avisos'),dict):
                        self.op_avisos.update({k:v for k,v in config['avisos'].items() if k in self.op_avisos and isinstance(v,bool)})
                    self.compacta=config.get('compacta') is True
                    self.color=TEMAS.index(config.get('tema'))
            except (OSError,ValueError):
                pass
        self.paleta()
        w.title('Cancha Lab  |  Fútbol')
        w.geometry(f'{min(1210,w.winfo_screenwidth()-30)}x{min(810,w.winfo_screenheight()-90)}')
        w.minsize(810,540)
        if sys.platform=='win32':
            w.iconbitmap(str(ROOT/'windows/CanchaLab.ico'))
        self.canvas=tk.Canvas(w,bg=self.bg,highlightthickness=0)
        self.canvas.pack(fill='both',expand=True)
        self.layer=self.canvas.create_image(0,0,anchor='nw')
        self.buscar=tk.Entry(w,bg=self.card,fg=self.ink,insertbackground=self.ink,relief='flat',font=('Segoe UI',11))
        self.buscar.bind('<KeyRelease>',self.busqueda)
        self.buscar.bind('<FocusOut>',self.repintar)
        self.canvas.bind('<Configure>',self.repintar)
        self.canvas.bind('<Button-1>',self.click)
        self.canvas.bind('<Motion>',self.cursor)
        self.resalte=None
        self.pulso_timer=None
        self.canvas.bind('<Leave>',self.quitar_resalte)
        w.bind('<MouseWheel>',lambda e:self.scroll(-int(e.delta*.82)))
        for tecla,mov in [('Next',500),('Prior',-500),('Down',60),('Up',-60),('Home',-100000)]:
            w.bind('<'+tecla+'>',lambda e,d=mov:self.scroll(d))
        w.bind('<Escape>',lambda e:self.volver())
        w.bind('<Key-slash>',lambda e:self.buscador() if e.widget!=self.buscar else None)
        self.cache_meses={}
        self.cola,self.datos,self.eventos=Queue(),[],{}
        self.cargando,self.turno=False,0
        self.tab,self.detalle,self.seccion=-1,None,0
        self.pos,self.maximo,self.pendiente=0,0,False
        self.liga,self.portada,self.indice=None,None,0
        self.rotando,self.orden=self.movimiento,[]
        w.after(5000,self.rotar_portada)
        self.dia,self.acciones,self.cache,self.lote=None,[],{},False
        self.archivo_publico=None
        self.mercado_lab=0
        self.archivo_dias=self.archivo_pagina=0
        self.archivo_estado=''
        self.archivo_id=0
        self.simliga='premier'
        self.club=[0,1]
        self.opciones=dict(lh=0,lv=0,th=0,tv=0)
        self.neutral=False
        self.estado='ESPN'
        self.generacion=0
        try:
            self.favs=set(json.loads(FAVORITOS.read_text('utf8')))
        except (OSError,ValueError):
            self.favs=set()
        w.after(50,self.procesar)
        if conectar:
            self.cargar()

    def tarea(self, fn, callback):
        def ejecutar():
            try:
                dato = fn()
            except Exception as exc:
                dato = exc
            self.cola.put((callback,dato))
        Thread(target=ejecutar,daemon=True).start()

    def procesar(self):
        self.w.after(80,self.procesar)
        while not self.cola.empty():
            fn,d = self.cola.get()
            fn(d)

    def cargar(self,forzar=True):
        if self.cargando:
            return
        self.cargando=True
        self.repintar()
        def terminar(res):
            self.cargando=False
            if isinstance(res,Exception):
                self.estado='Sin actualización · Comprueba tu conexión'
            else:
                self.eventos,lote=res
                previos=self.recientes() if not self.rotando else []
                self.datos,self.orden=lote['datos'],lote['orden']
                if previos:
                    self.elegir_final(previos[self.indice%len(previos)]['clave'])
                LIGAS['liga-mx']['nombre']='Liga MX · '+lote['torneo']
                if self.w.state()!='iconic':
                    self.notificar([dict(a,partido=p) for p in self.datos for a in p.get('avisos',[])
                                    if a['tipo'] in ('gol','roja') or self.seguido(p)])
                self.cache.clear()
                self.generacion+=1
                n=sum(v is not None for v in self.eventos.values())
                self.estado=f'Tu hora local · ESPN · {datetime.now():%H:%M} · {n}/{len(LIGAS)} ligas'
                if self.detalle and self.detalle['clave']:
                    match=next((p for p in self.datos if p['clave']==self.detalle['clave']),None)
                    if match:
                        self.abrir(match,True)
            self.repintar()
            if self.online:
                if hasattr(self,'timer'):
                    self.w.after_cancel(self.timer)
                activa=any(p.get('vivo') for p in self.datos)
                self.timer=self.w.after(5000 if activa else 12000 if self.tab==1 else 60000,partial(self.cargar,False))
        anteriores={p['clave']:p.get('lectura') for p in self.datos if self.w.state()!='iconic' and (p.get('vivo') or self.seguido(p))}
        self.tarea(lambda:agenda(anteriores,self.cache_meses,forzar),terminar)

    def tarjetas(self):
        if self.lote or not self.visibles:
            return
        self.lote=True
        lista=self.visibles[:10]
        gen=self.generacion
        def fin(r):
            self.lote=False
            if gen==self.generacion:
                self.cache.update(r if isinstance(r,dict) else {p['clave']:{} for p in lista})
            self.repintar()
        self.tarea(lambda:motor(lote=lista),fin)

    def abrir(self,p,refresco=False):
        if not refresco:
            self.margen_elegido=None
            self.mapa_signo=self.mapa_goles=0
            self.mapa_abierto=False
            self.mc_abierto=False
            self.ver_ejemplos=self.ver_rangos=self.ver_sede=self.ver_ficha=self.ver_proyeccion=self.ver_previa=self.ver_relato=False
            self.mc_opcion=0
            self.entorno={}
            self.rotaciones=[]
            self.firma_once=None
            self.centro_actual=self.clave_centro=None
            self.revisiones.clear()
            self.origen=self.pos
            self.pos=self.seccion=0
            self.resultado=self.info=None
        if refresco and (p.get('inicio'),p.get('fase'))!=((self.detalle or {}).get('inicio'),(self.detalle or {}).get('fase')):
            self.centro_actual=self.clave_centro=self.firma_once=None
            self.rotaciones=[]
        self.detalle=p
        self.turno+=1
        turno=self.turno
        def actualizar_centro():
            # Espera el modelo y el once sin bloquear Tk. Ignora respuestas de otro encuentro.
            if turno!=self.turno or p.get('fase')!='previo' or not (self.resultado or {}).get('pred'):
                return
            inicio=p.get('inicio') or p.get('fecha')
            pred=self.resultado['pred']
            datos=dict(pred=pred,inicio=inicio,informes=self.rotaciones)
            firma=(p['clave'],inicio,str(pred),str(self.rotaciones))
            if firma==self.clave_centro:
                return
            self.clave_centro=firma
            self.centro_actual=None
            def listo(valor):
                if self.clave_centro==firma and isinstance(valor,dict):
                    self.centro_actual=valor
                    self.repintar()
            self.tarea(lambda:motor(centro=datos),listo)
        def recibir(campo,d):
            if turno==self.turno:
                if campo=='info' and isinstance(d,dict) and 'revision' in d and self.seguido(p):
                    rev=d['revision']
                    k=p['clave']
                    if rev and k in self.revisiones and self.revisiones[k]!=rev['clave']:
                        self.notificar([dict(rev,tipo='var',titulo=p['h']['nombre']+' – '+p['a']['nombre'])])
                    self.revisiones[k]=rev['clave'] if rev else None
                if campo=='info' and not (isinstance(d,dict) and d.get('header') and p.get('horaConfirmada')):
                    self.firma_once=None
                    self.rotaciones=[]
                if campo=='info' and isinstance(d,dict) and d.get('header') and p.get('horaConfirmada'):
                    # Una actualización de goles sin cambio de plantillas no relanza el análisis.
                    firma=(p['clave'],p.get('fase'),p.get('inicio'),str(d.get('injuries')),
                           [(r.get('confirmed'),r.get('lineupConfirmed'),r.get('projected'),r.get('isProjected'),r.get('lineupStatus'),
                             [((j.get('athlete') or {}).get('id'),j.get('starter')) for j in r.get('roster') or []])
                            for r in d.get('rosters') or []],int(monotonic()//600))
                    if firma!=self.firma_once and p.get('fase')!='final':
                        self.firma_once=firma
                        self.rotaciones=[]
                        def mostrar_once(valor):
                            if self.firma_once==firma:
                                self.rotaciones=valor if isinstance(valor,list) else []
                                actualizar_centro()
                                self.repintar()
                        self.tarea(lambda:analizar_once(p,d),mostrar_once)
                setattr(self,campo,{} if isinstance(d,Exception) else d)
                actualizar_centro()
                self.repintar()
        self.tarea(lambda:analizar(p,self.eventos.get(p['liga']),self.neutral and p['fase']=='sim'),
                   partial(recibir,'resultado'))
        if self.online and p.get('id'):
            self.tarea(lambda:resumen(p),partial(recibir,'info'))
            # La vista conserva el último dato durante cinco minutos. Un resultado
            # tardío solo pertenece al encuentro que originó la consulta.
            clave=(p['clave'],p.get('inicio'),p.get('fase'),str(p.get('sede')))
            if p.get('horaConfirmada') and p['fase']!='final' and (
                getattr(self,'clave_entorno',None)!=clave or monotonic()>=self.vence_entorno or not refresco):
                self.clave_entorno=clave
                self.vence_entorno=monotonic()+300
                def entorno_listo(valor):
                    if self.clave_entorno==clave and self.detalle and self.detalle.get('clave')==clave[0]:
                        self.entorno=valor if isinstance(valor,dict) else {}
                        if not self.entorno:
                            self.vence_entorno=monotonic()+60
                        self.repintar()
                eventos=self.eventos.get(p['liga']) or []
                self.tarea(lambda:motor(entorno=p,eventos=eventos),entorno_listo)
        self.repintar()

    def guardar(self):
        nuevos=self.favs ^ {self.detalle['clave']}
        try:
            FAVORITOS.parent.mkdir(exist_ok=True)
            FAVORITOS.write_text(json.dumps(sorted(nuevos)),encoding='utf8')
        except OSError:
            return messagebox.showerror('Cancha Lab','No se pudo guardar en tu perfil.')
        self.favs=nuevos
        self.repintar()

    def consultar_archivo(self,dias=None):
        """Carga y filtra el histórico fuera de Tk. Descarta respuestas de filtros previos."""
        if dias is not None:
            self.archivo_dias=dias
        self.archivo_pagina=0
        self.archivo_id+=1
        token,liga,periodo=self.archivo_id,self.liga,self.archivo_dias
        self.archivo_estado='Consultando el historial…'
        self.archivo_publico=None
        def leer():
            with urlopen('https://raw.githubusercontent.com/AngelJon03/Predicciones-IA/pronosticos-publicos/previas.json',timeout=12) as r:
                return motor(archivo=json.load(r),liga=liga,dias=periodo)
        def terminar(dato):
            if token!=self.archivo_id:
                return
            self.archivo_estado='Archivo no disponible' if isinstance(dato,Exception) else ''
            self.archivo_publico=dato if isinstance(dato,dict) else None
            self.repintar()
        self.tarea(leer,terminar)
        self.repintar()

    def historial_oficial(self,x,y,w):
        """Muestra los aciertos públicos y ocho finales por página sin alterar favoritos."""
        paso=(w-12)//4
        for i,n in enumerate([0,7,30,90]):
            self.boton(x+i*paso,y,paso-4,str(n)+' días' if n else 'Historial total',partial(self.consultar_archivo,n),self.archivo_dias==n)
        y+=54
        b=self.archivo_publico
        if not b:
            self.texto(x,y+20,self.archivo_estado,16,self.grey)
            return y+60
        lista=b['lista']
        filas=[(f"{len(lista)} finales · {b['pendientes']} por jugar · {b['sinVerificar']} sin final verificado",'')]
        filas.extend((t['nombre'],t['valor']) for t in b['tasas'])
        filas.append((b['comparacion'],''))
        # La decisión prospectiva usa todos los cierres, incluso al filtrar por fecha.
        filas.append(('Ajuste de nuevas previas · mínimo 60 finales con ensayo en 10 días distintos',''))
        for v in b['validacion']:
            filas.append((v['nombre']+' · '+v['motivo']+' · '+str(v['pendientes'])+' por verificar',v['progreso']))
            filas.append(('Reducción del error · resultado / goles / ambos anotan · '+v['detalle'],''))
        for p in b['proximas']:
            fecha=datetime.fromtimestamp(p['inicio']/1000).strftime('%d/%m %H:%M')
            filas.append((fecha+' · '+p['equipos'],p['ajuste']))
            filas.append(('Local / Empate / Visita · '+p['valores'],''))
        # Cambiar de mercado reutiliza los grupos del motor web ya cargados.
        y=self.panel(x,y,w,'Historial oficial · 90 minutos',filas)+8
        paso=w//3
        for i,grupo in enumerate(b['calibracion']):
            self.boton(x+i*paso,y,paso-4,grupo['nombre'],partial(self.cambiar,'mercado_lab',i),self.mercado_lab==i)
        filas=[]
        for f in b['calibracion'][self.mercado_lab]['filas']:
            filas.append((f"{f['tramo']} · {f['ok']}/{f['n']} aciertos",f"Previsto {f['media']:.1%}"))
            filas.append(('Intervalo 95 % · '+f['intervalo']+(' · Muestra pequeña' if f['n']<30 else ''),f"Aciertos {f['tasa']:.1%}"))
        y=self.panel(x,y+54,w,'Confianza y aciertos',filas or [('Sin selecciones evaluables','')])+8
        filas=[]
        inicio=self.archivo_pagina*8
        for f in lista[inicio:inicio+8]:
            fecha_local=datetime.fromtimestamp(f['inicio']/1000).strftime('%d/%m/%Y %H:%M')
            filas.append((f"{fecha_local} · {f['equipos']} · {f['real']}",f['estado']))
            creado=datetime.fromtimestamp(f['creado']/1000).strftime('%d/%m/%Y %H:%M')
            filas.append((f"Previa {creado} · {f['version']}",f['eleccion']))
            filas.append(('Oficial 1X2 · '+f['oficial'],f['marcador']))
            for d in f['decisiones']:
                if d['i']:
                    filas.append((f"{d['nombre']} · {d['prob']:.1%}",d['estado']))
            if f['alternativa']:
                filas.append(('Ensayo 1X2 · '+f['alternativa'],f['muestra']))
        y=self.panel(x,y,w,'Partidos evaluados',filas)+8
        if inicio:
            self.boton(x,y,135,'Anterior',partial(self.cambiar,'archivo_pagina',self.archivo_pagina-1))
        if inicio+8<len(lista):
            self.boton(x+w-135,y,135,'Siguiente',partial(self.cambiar,'archivo_pagina',self.archivo_pagina+1))
        return y+65

    def modo(self,i):
        self.turno+=1
        self.detalle=self.liga=self.dia=None
        self.tab,self.pos=i,0
        if i==3:
            self.consultar_archivo()
        self.buscar.delete(0,'end')
        self.repintar()
        if i==1 and self.online:
            self.cargar()

    def volver(self):
        if self.detalle:
            self.turno+=1
            self.detalle=None
            self.pos=self.origen
            self.repintar()
        else:
            self.modo(-1)

    def paleta(self):
        self.a=COLORES[self.color]
        self.bg=FONDOS[self.color]
        self.panel_bg=PANELES[self.color]
        self.luz=self.color==7
        self.ink,self.grey=('#142039','#465671') if self.luz else (WHITE,GREY)
        self.card='#f5f8ff' if self.luz else '#1b232b'
        self.side='#f9fbff' if self.luz else self.panel_bg
        self.line='#cbd4e3' if self.luz else LINE

    def cambiar(self,k,v):
        setattr(self,k,v)
        if k=="liga" and self.tab==3:
            self.consultar_archivo()
        if k=='grafica' and self.movimiento:
            self.animacion=monotonic()
        if k in ('color','compacta','op_avisos'):
            self.paleta()
            self.buscar.configure(bg=self.card,fg=self.ink,insertbackground=self.ink)
            self.canvas.configure(bg=self.bg)
            if self.online:
                try:
                    AJUSTES.parent.mkdir(exist_ok=True,parents=True)
                    AJUSTES.write_text(json.dumps(dict(tema=TEMAS[self.color],compacta=self.compacta,avisos=self.op_avisos)),encoding='utf8')
                except OSError:
                    messagebox.showwarning('Ajustes','El cambio solo se aplicará durante esta sesión.')
        if k in ('dia','liga','seccion','compacta'):
            self.pos=0
        if k=='indice':
            self.rotando=False
        if k=='portada':
            self.indice=0
        if k=='simliga':
            self.club=[0,1]
        self.repintar()

    def busqueda(self,e):
        self.pos=0
        self.repintar()

    def buscador(self):
        self.modo(0)
        self.w.after(80,self.enfocar)

    def enfocar(self):
        self.buscar.place(x=0,y=0,width=1,height=1)
        self.buscar.focus_set()
        self.repintar()

    def menu(self,opciones):
        m=tk.Menu(self.w,tearoff=False,bg=self.panel_bg,fg=self.ink,activebackground=self.a,
                  activeforeground=self.bg,font=('Segoe UI',11))
        for texto,fn in opciones:
            if texto:
                m.add_command(label='  '+texto+'   ',command=fn)
            else:
                m.add_separator()
        try:
            m.tk_popup(self.w.winfo_pointerx(),self.w.winfo_pointery())
        finally:
            m.grab_release()

    def seguido(self,p):
        if self.w.state()=='iconic':
            return False
        if self.detalle:
            return self.detalle['clave']==p['clave']
        if self.tab!=1 or self.liga and self.liga!=p['liga']:
            return False
        return filtro_partido(self.buscar.get())(p)

    def notificar(self,eventos):
        nuevos=[e for e in eventos if self.op_avisos.get(e['tipo'])]
        if not nuevos:
            return
        for e in nuevos:
            e['resumen']='   ·   '.join(filter(None,[e['texto'],e['titulo'],e.get('minuto')]))
            self.hist_avisos.insert(0,e['resumen'])
        self.hist_avisos=self.hist_avisos[:20]
        self.cola_avisos.extend(nuevos)
        if not self.actual_aviso:
            self.ocultar_aviso()
        if self.centro and self.centro.winfo_exists():
            self.llenar_avisos()

    def ocultar_aviso(self):
        """Avanza una sola tarjeta sin bloquear el hilo de Tk ni perder eventos simultáneos."""
        if self.aviso_timer:
            self.w.after_cancel(self.aviso_timer)
        self.aviso_timer=self.actual_aviso=None
        self.aviso=''
        while self.cola_avisos:
            e=self.cola_avisos.pop(0)
            if not self.op_avisos.get(e['tipo']) or self.w.state()=='iconic':
                continue
            self.actual_aviso=e
            self.aviso=e['resumen']
            self.inicio_aviso=monotonic()
            self.aviso_timer=self.w.after(3500 if self.cola_avisos else 6500,self.ocultar_aviso)
            if self.op_avisos['sonido']:
                self.w.bell()
            break
        self.repintar()

    def pintar_jugada(self,x,y,w):
        """Dibuja sobre la vista actual con los colores validados por pulso.js."""
        e=self.actual_aviso
        t=min(1,(monotonic()-self.inicio_aviso)*4) if self.movimiento else 1
        if t<1:
            y+=round(32*(1-t)**2)
            self.w.after(24,self.repintar)
        color,base=e.get('colores',['#ff465b','#65152d'])
        self.caja(x,y,w,104,mezcla(base,'#0c1222',.78),color,15)
        self.caja(x+14,y+24,56,56,'#ffffff',color,28)
        if e.get('catalogo') in LIGAS[e['partido']['liga']].get('escudos',{}):
            self.escudo(e['partido'],e['lado'],x+42,y+52,44)
        else:
            self.texto(x+42,y+52,(e.get('club') or 'TR')[:2],17,'#101426',1,'m')
        self.texto(x+84,y+22,e.get('evento','Tarjeta roja').upper()+'  ·  '+(e.get('minuto') or ''),14,'white',1,lim=w-124)
        self.texto(x+84,y+50,e.get('autor') or e.get('club') or e['texto'],21,'white',1,lim=w-124)
        self.texto(x+84,y+79,e['titulo'],15,'#e4eafa',lim=w-110)
        self.texto(x+w-22,y+25,'×',24,'white',1,'m')
        self.zona(x,y,w,104,self.ocultar_aviso)

    def llenar_avisos(self):
        self.registro.config(state='normal')
        self.registro.delete('1.0','end')
        self.registro.insert('end','\n\n'.join(self.hist_avisos) or 'Sin avisos nuevos.')
        self.registro.config(state='disabled')

    def centro_avisos(self):
        if self.centro and self.centro.winfo_exists():
            self.centro.lift()
            return
        self.centro=win=tk.Toplevel(self.w)
        win.title('Cancha Lab | Avisos en vivo')
        win.config(bg=self.bg,padx=16,pady=14)
        win.transient(self.w)
        tk.Label(win,text='Avisos en vivo',bg=self.bg,fg=self.a,font=('Segoe UI',17,'bold')).pack(anchor='w')
        tk.Label(win,text='Goles y rojas en cualquier vista. Para el VAR abre la ficha.\nLa cobertura depende de ESPN. Se conservan los últimos 20 avisos de la sesión.',
                 justify='left',bg=self.bg,fg=self.grey).pack(anchor='w',pady=8)
        def alternar(k):
            self.cambiar('op_avisos',{**self.op_avisos,k:not self.op_avisos[k]})
        for k,n in [('gol','Goles y correcciones'),('fase','Inicio, descanso y final'),('roja','Expulsiones'),('var','Revisiones VAR'),('sonido','Sonido')]:
            b=tk.Checkbutton(win,text=n,bg=self.bg,fg=self.ink,selectcolor=self.panel_bg,
                             command=partial(alternar,k),activebackground=self.card,activeforeground=self.ink)
            if self.op_avisos[k]:
                b.select()
            b.pack(anchor='w')
        self.registro=tk.Text(win,width=56,height=10,wrap='word',bg=self.panel_bg,fg=self.ink,relief='flat',padx=8,pady=8,font=('Segoe UI',10))
        self.registro.pack(fill='both',expand=True,pady=10)
        self.llenar_avisos()
        def limpiar():
            self.hist_avisos.clear()
            self.cola_avisos.clear()
            self.llenar_avisos()
            self.ocultar_aviso()
        tk.Button(win,text='Limpiar avisos',command=limpiar,bg=self.card,fg=self.ink,pady=6).pack(anchor='e')

    def navegacion(self):
        self.menu([(t,partial(self.modo,i-1)) for i,t in enumerate(['Inicio']+MODOS)]+[('',None)]+
                  [('Avisos en vivo',self.centro_avisos),('Vista '+('detallada' if self.compacta else 'compacta'),partial(self.cambiar,'compacta',not self.compacta)),('',None)]+
                  [('Tema · '+t+('   ✓' if i==self.color else ''),partial(self.cambiar,'color',i)) for i,t in enumerate(TEMAS)])

    def accion(self,e):
        return next((f for x,y,r,b,f in reversed(self.acciones) if x<=e.x<=r and y<=e.y<=b),None)

    def quitar_resalte(self,*_):
        """Retira el borde anterior al salir, desplazar o reconstruir la vista."""
        self.canvas.delete('resalte')
        self.resalte=None

    def cursor(self,e):
        """Ilumina el control superior una sola vez por entrada, sin recomponer la imagen."""
        zona=next((z[:4] for z in reversed(self.acciones) if z[0]<=e.x<=z[2] and z[1]<=e.y<=z[3]),None)
        if zona==self.resalte:
            return
        self.canvas.config(cursor='hand2' if zona else '')
        self.quitar_resalte()
        self.resalte=zona
        if zona:
            x,y,r,b=zona
            self.canvas.create_line(x+5,b-2,r-5,b-2,width=3,capstyle='round',fill=self.a,tags='resalte')

    def pulso_click(self,x,y):
        """Anima un único aro de Tk en el punto pulsado. Otro clic cancela el anterior."""
        if not self.movimiento:
            return
        if self.pulso_timer is not None:
            self.canvas.after_cancel(self.pulso_timer)
        self.canvas.delete('onda')
        aro=self.canvas.create_oval(x,y,x,y,outline=self.a,tags='onda')
        inicio=monotonic()

        def paso():
            """Actualiza solo el radio y el trazo. No mantiene un temporizador en reposo."""
            t=(monotonic()-inicio)/.32
            if t>=1:
                self.canvas.delete(aro)
                self.pulso_timer=None
                return
            radio=4+25*(1-(1-t)**3)
            self.canvas.coords(aro,x-radio,y-radio,x+radio,y+radio)
            self.canvas.itemconfig(aro,width=max(1,round(4*(1-t))))
            self.pulso_timer=self.canvas.after(20,paso)
        paso()

    def click(self,e):
        """Da respuesta visual a una acción disponible sin retrasar su ejecución."""
        self.canvas.focus_set()
        fn=self.accion(e)
        if fn:
            self.pulso_click(e.x,e.y)
            fn()

    def scroll(self,d):
        nueva=max(0,min(self.maximo,self.pos+d))
        if nueva==self.pos:
            return
        self.pos=nueva
        self.repintar()

    def repintar(self,*_):
        if not self.pendiente:
            self.pendiente=True
            self.w.after(15,self.pintar)

    def zona(self,x,y,w,h,fn):
        self.acciones.append((x,y,x+w,y+h,fn))

    def caja(self,x,y,w,h,bg="panel",borde="line",r=10):
        if bg=="panel": bg=self.panel_bg
        if borde=="line": borde=self.line
        self.d.rounded_rectangle((x,y,x+w-1,y+h-1),r,fill=bg,outline=borde)

    def texto(self,x,y,t,n=15,c=None,s=0,ancla='l',lim=None):
        if c is None: c=self.ink
        t=str(t)
        f=fuente(n,s)
        if lim and f.getlength(t)>lim:
            while t and f.getlength(t+'…')>lim:
                t=t[:-1]
            t+='…'
        self.d.text((x,y),t,font=f,anchor=ancla+'m',fill=c)

    def boton(self,x,y,w,t,fn,fuerte=False,h=44):
        self.caja(x,y,w,h,self.a if fuerte else self.card,self.a if fuerte else self.line,6)
        self.texto(x+w//2,y+h//2,t,16,self.bg if fuerte else self.ink,1,'m',w-12)
        self.zona(x,y,w,h,fn)

    def icono(self,x,y,i,c=None):
        c=c or (COLORES[2] if i==1 else self.a)
        trazos=[
            [(-8,6),(-2,0),(2,3),(8,-6),(8,-1),(8,-6),(3,-6)],
            [(-9,0),(-5,0),(-2,-7),(2,7),(5,0),(9,0)],
            [(-7,-5),(7,-5),(7,7),(-7,7),(-7,-5),(-7,-1),(7,-1)],
            [(-6,8),(-6,-7),(6,-7),(6,8),(0,3),(-6,8)]]
        self.d.line([(x+a,y+b) for a,b in trazos[i]],c,2)
        if i==2:
            for off in (-4,4):
                self.d.line((x+off,y-8,x+off,y-4),c,2)

    def selector(self,x,y,w,t,opciones):
        self.caja(x,y,w,44,self.card,'#46525c',5)
        self.texto(x+12,y+22,t,16,lim=w-46)
        self.d.line([(x+w-28,y+20),(x+w-23,y+24),(x+w-18,y+20)],self.grey,2)
        self.zona(x,y,w,44,partial(self.menu,opciones))

    def sello(self,ruta,x,y,n):
        if ruta:
            im=logo(ruta,n)
            if im:
                if self.luz:
                    radio=n//2+2
                    self.caja(x-radio,y-radio,radio*2,radio*2,"#25324a",None,radio//2)
                self.im.paste(im,(x-im.width//2,y-im.height//2),im)

    def insignia(self,k,x,y,n):
        """Dibuja el logo y su bandera local o la identificación multinacional."""
        self.sello('ligas/'+k+'.webp',x,y,n)
        pais=LIGAS[k].get('bandera')
        if pais:
            self.caja(x+1,y+2,20,15,'#171821',None,3)
            self.sello('flags/'+pais+'.png',x+11,y+9,16)
        else:
            self.caja(x-11,y+5,32,13,'#20346a',None,3)
            self.texto(x+5,y+11,'UEFA',10,'#ffffff',1,'m')

    def escudo(self,p,k,x,y,n):
        archivo=LIGAS[p['liga']].get('escudos',{}).get(p[k].get('catalogo'))
        if archivo:
            self.sello('escudos/mini/'+archivo,x,y,n)

    def fondo(self,x,y,w,h):
        img=estadio(w,h,self.a,self.luz)
        self.im.paste(img,(x,y),img)
        self.caja(x,y,w,h,None,mezcla(self.line,self.a,.32),16)

    def pintar(self):
        self.pendiente=False
        W,H=self.canvas.winfo_width(),self.canvas.winfo_height()
        if W<300 or H<100:
            return
        self.im=Image.new('RGB',(W,H),self.bg)
        self.d=ImageDraw.Draw(self.im)
        self.a=COLORES[self.color]
        self.tono=mezcla(self.panel_bg,self.a,.14)
        self.claro=mezcla(self.ink,self.a,.4)
        self.visibles,self.acciones,self.campo=[],[],None
        self.H=H
        w=min(1320,W-2*round(W*.032))
        x=(W-w)//2
        y=58-self.pos
        titulo='Análisis de partido' if self.detalle else ('Inicio' if self.tab==-1 else MODOS[self.tab])
        hoy=datetime.now()
        self.caja(x,y+24,18,13,None,self.grey,2)
        self.d.line((x+9,y+24,x+9,y+36),self.grey)
        self.d.ellipse((x+6,y+27,x+12,y+33),outline=self.grey)
        self.texto(x+28,y+30,'Fútbol    /    '+titulo,15,self.grey)
        self.texto(x+w,y+30,f'{DIAS[hoy.weekday()].capitalize()}, {hoy.day} de {MESES[hoy.month-1]}',16,self.grey,0,'r')
        self.d.line((x,y+61,x+w,y+61),self.line)
        if self.tab==-1 and not self.detalle:
            end=self.inicio(x,y+98,w)
        else:
            self.d.line((x,y+95,x+17,y+95),self.a,2)
            self.texto(x+24,y+96,('J O R N A D A' if self.tab==1 else 'P R E P A R T I D O' if self.tab in (0,4) else 'F Ú T B O L'),12,self.a,1)
            self.texto(x,y+130,titulo,44,self.a,3)
            if self.detalle:
                self.boton(x+w-160,y+98,160,'Volver',self.volver,True)
            render=self.analisis if self.detalle else self.simulador if self.tab==4 else self.agenda
            end=render(x,y+174,w)
        self.maximo=max(0,end+55+self.pos-H)
        if self.pos>self.maximo:
            self.pos=self.maximo
            self.repintar()
        if self.campo:
            self.buscar.place(**self.campo)
        else:
            self.buscar.place_forget()
        self.d.rectangle((0,0,W,57),self.side)
        self.d.line((0,57,W,57),self.line)
        self.zona(0,0,W,58,lambda:None)
        self.caja(x,6,94,45,self.panel_bg,'#72545d',8)
        for yy in (22,28,34):
            self.d.line((x+14,yy,x+31,yy),self.ink,2)
        self.texto(x+42,28,'Menú',16,self.ink,1)
        self.zona(x,6,94,45,self.navegacion)
        self.sello('marca.png',x+127,28,36)
        im=marca(25,self.a,self.ink)
        self.im.paste(im,(x+155,19),im)
        self.zona(x+100,0,180,56,partial(self.modo,-1))
        self.caja(x+w-230,6,230,44)
        self.d.ellipse((x+w-214,21,x+w-203,32),outline=self.grey)
        self.d.line((x+w-204,31,x+w-200,36),self.grey,2)
        self.texto(x+w-190,28,'Buscar equipo o liga      /',16,self.grey)
        self.zona(x+w-230,6,230,44,self.buscador)
        if self.maximo:
            alto=max(38,int((H-58)**2/(H-58+self.maximo)))
            top=58+int((H-58-alto)*self.pos/self.maximo)
            self.caja(W-8,top,6,alto,'#615a64',None,3)
            self.zona(W-14,58,14,H-58,lambda:self.scroll(int((self.w.winfo_pointery()-self.w.winfo_rooty()-58)/(H-58)*self.maximo)-self.pos))
        if self.tab==1 or (self.detalle or {}).get('vivo'):
            self.boton(x+w-370,8,128,'Avisos en vivo',self.centro_avisos,False,41)
        if self.actual_aviso and (self.actual_aviso.get('club') or self.actual_aviso['tipo']=='roja'):
            ancho=min(462,w)
            self.pintar_jugada(x+w-ancho,H-122,ancho)
        elif self.aviso:
            self.caja(x,H-73,w,57,self.panel_bg,self.a,12)
            self.texto(x+18,H-45,self.aviso,16,self.claro,1,lim=w-55)
            self.texto(x+w-20,H-45,'×',22,self.ink,1,'m')
            self.zona(x,H-73,w,57,self.ocultar_aviso)
        self.photo=ImageTk.PhotoImage(self.im)
        if self.resalte is not None and not any(z[:4]==self.resalte for z in self.acciones):
            self.quitar_resalte()
            self.canvas.config(cursor='')
        self.canvas.itemconfig(self.layer,image=self.photo)
        self.tarjetas()

    def ligas(self,campo):
        return [(l['nombre'],partial(self.cambiar,campo,k)) for k,l in LIGAS.items()]

    def recientes(self):
        """Usa el orden compartido del motor y conserva la selección manual por liga."""
        ahora=datetime.now(timezone.utc)
        def vigente(p):
            return timedelta()<=ahora-local(p)<=timedelta(days=7)
        if self.portada:
            return [p for p in reversed(self.datos) if p['liga']==self.portada and p['fase']=='final'
                    and vigente(p) and all(str(p[t].get('marcador')).isdigit() for t in ('h','a'))][:13]
        por_clave={p['clave']:p for p in self.datos}
        return [por_clave[k] for k in self.orden if k in por_clave and vigente(por_clave[k])][:13]

    def elegir_final(self,clave):
        """Localiza la clave en el lote actual y deja su marcador en pausa."""
        indice=next((i for i,p in enumerate(self.recientes()) if p['clave']==clave),None)
        if indice is not None:
            self.cambiar('indice',indice)

    def ver_finales(self):
        """Abre el menú nativo con la misma muestra del carrusel sin consultar la red."""
        filas=[]
        for p in self.recientes():
            titulo=f"{fecha(p)}   {p['h']['nombre']}   {self.marcador(p)}   {p['a']['nombre']}   ·   {LIGAS[p['liga']]['nombre']}"
            filas.append((titulo,partial(self.elegir_final,p['clave'])))
        if filas:
            self.menu(filas)

    def rotar_portada(self):
        """Avanza cada cinco segundos en inicio sin nuevas solicitudes ni cambios de scroll."""
        if self.tab==-1 and self.pos<432 and not self.detalle and self.rotando and self.w.winfo_viewable() and len(self.recientes())>1:
            self.indice+=1
            self.repintar()
        self.w.after(5000,self.rotar_portada)

    def inicio(self,x,y,w):
        self.fondo(x,y,w,424)
        pad=48 if w>=990 else 24
        left=x+pad
        ancho=min(450,int(w*.43))
        bx=x+w-pad-ancho
        self.texto(left,y+88,'F Ú T B O L   ·   C E N T R O   D E   A N Á L I S I S',12,self.claro,1)
        m=marca(96,self.a,self.ink)
        if m.width>bx-left-18:
            m=ImageOps.contain(m,(bx-left-18,90),Image.Resampling.LANCZOS)
        self.im.paste(m,(left,y+161-m.height//2),m)
        self.texto(left,y+233,'Compara equipos, simula el marcador y',20 if w<940 else 22)
        self.texto(left,y+264,'sigue la jugada en vivo.',22)
        self.boton(left,y+300,160,'Ver pronósticos',partial(self.modo,0),True)
        self.boton(left+169,y+300,158,'Partidos de hoy',self.hoy)
        self.caja(bx,y+71,ancho,303,self.panel_bg,mezcla(self.line,self.a,.4),14)
        self.d.line((bx+12,y+72,bx+ancho-12,y+72),self.a,3)
        self.texto(bx+20,y+102,'Resultados recientes',23,self.ink,2)
        opciones=[('Todas las ligas',partial(self.cambiar,'portada',None))]+self.ligas('portada')
        self.selector(bx+20,y+124,ancho-40,LIGAS[self.portada]['nombre'] if self.portada else 'Todas las ligas',opciones)
        finals=self.recientes()
        if len(finals)>1:
            self.boton(bx+ancho-106,y+82,90,'Pausar' if self.rotando else 'Reanudar',partial(self.cambiar,'rotando',not self.rotando),False,36)
        centro=bx+ancho//2
        if finals:
            posicion=self.indice%len(finals)
            p=finals[posicion]
            # La barra mide la posición en el carrusel, nunca la probabilidad.
            self.d.line((bx+20,y+182,bx+ancho-20,y+182),self.line,3)
            self.d.line((bx+20,y+182,bx+20+(ancho-40)*(posicion+1)//len(finals),y+182),self.a,3)
            self.texto(centro,y+263,f'{posicion+1} de {len(finals)}',13,self.grey,1,'m')
            for k,cx in [('h',bx+ancho//6),('a',bx+ancho-ancho//6)]:
                self.escudo(p,k,cx,y+228,50)
                self.texto(cx,y+272,p[k]['nombre'],18,self.ink,2,'m',ancho//3-6)
            self.texto(centro,y+223,self.marcador(p),39,self.ink,3,'m')
            torneo=LIGAS[p['liga']]['nombre'] if p['liga']!='liga-mx' else 'Liga MX'
            leyenda=torneo+' · '+fecha(p)
            pais=LIGAS[p['liga']].get('bandera')
            if pais:
                inicio=centro-min(ancho-44,fuente(14,0).getlength(leyenda))//2
                self.sello('flags/'+pais+'.png',int(inicio)-6,y+299,18)
            self.texto(centro+10 if pais else centro,y+299,leyenda,14,self.grey,0,'m',ancho-44)
            self.zona(bx+50,y+180,ancho-100,139,partial(self.abrir,p))
            mitad=(ancho-110)//2
            self.boton(bx+53,y+325,mitad,'Ver todos',self.ver_finales,False,42)
            self.boton(centro+2,y+325,mitad,'Ver partido',partial(self.abrir,p),False,42)
            for i,cx in [(-1,bx+31),(1,bx+ancho-31)]:
                self.texto(cx,y+347,'‹' if i<0 else '›',28,self.claro,1,'m')
                self.zona(cx-21,y+321,42,50,partial(self.cambiar,'indice',self.indice+i))
        else:
            self.texto(centro,y+236,'Cargando…' if self.cargando else 'Sin resultados recientes',18,self.grey,1,'m')
            self.boton(centro-85,y+325,170,'Actualizar',self.cargar)
        self.d.line((bx,y+319,bx+ancho,y+319),self.line)
        self.texto(x,y+467,'Resultados por liga',23,self.ink,2)
        keys=list(LIGAS)
        idx=keys.index(self.portada) if self.portada else 0
        for i,cx in [(-1,x+w-92),(1,x+w-43)]:
            self.boton(cx,y+444,43,'‹' if i<0 else '›',partial(self.cambiar,'portada',keys[(idx+i)%len(keys)]))
        cols=min(7,w//155)
        size=w//cols
        for j in range(cols):
            k=keys[(idx+j-cols//2)%len(keys)]
            xx=x+j*size
            self.caja(xx,y+500,size-6,46,self.tono if k==self.portada else self.panel_bg,self.a if k==self.portada else self.line)
            self.insignia(k,xx+20,y+523,25)
            self.texto(xx+41,y+523,LIGAS[k]['nombre'],15,self.ink,1,lim=size-54)
            self.zona(xx,y+500,size-6,46,partial(self.cambiar,'portada',k))
        for i,t in enumerate(['Pronósticos','En vivo','Simulador','Guardados']):
            xx=x+i*((w+12)//4)
            size=(w+12)//4-12
            self.caja(xx,y+571,size,125,mezcla(self.panel_bg,self.a,.075))
            self.caja(xx+20,y+590,42,42,self.panel_bg)
            self.icono(xx+41,y+611,i)
            self.texto(xx+size-24,y+601,'›',26,self.claro)
            self.texto(xx+20,y+662,t,24,self.ink,2)
            self.zona(xx,y+571,size,125,partial(self.modo,[0,1,4,3][i]))
        return y+696

    def hoy(self):
        self.modo(0)
        self.dia=0

    @staticmethod
    def marcador(p):
        return ' - '.join(str(p[k]['marcador']) if p[k].get('marcador') not in (None,'') else '–' for k in ('h','a'))

    def agenda(self,x,y,w):
        self.caja(x,y,w,184)
        hoy=datetime.now().date()
        coincide=filtro_partido(self.buscar.get())
        partidos=[p for p in self.datos if (not self.liga or self.liga==p['liga']) and coincide(p)]
        if self.tab==3:
            partidos=[p for p in partidos if p['clave'] in self.favs]
            self.texto(x+20,y+46,'Mis análisis',22,self.ink,2)
        else:
            previos=[p for p in partidos if p['fase']=='previo' or p['vivo']]
            grupos=[('Todos',0,None,previos),('Finalizados',2,None,[p for p in reversed(partidos) if p['fase']=='final']),
                    ('En juego',1,None,[p for p in partidos if p['vivo']])]
            for j in range(6):
                d=hoy+timedelta(days=j)
                grupos.append((['Hoy','Mañana'][j] if j<2 else dia(d),0,j,[p for p in previos if local(p).date()==d]))
            xx=x+16
            for t,i,d,lista in grupos:
                sel=i==self.tab and self.dia==d
                if sel:
                    partidos=lista
                label=t+'  '+str(len(lista))
                size=int(fuente(15,1).getlength(label))+30
                if xx+size>x+w-(70 if d!=5 else 10):
                    opciones=[(n+'  '+str(len(arr)),partial(self.filtro,a,b)) for n,a,b,arr in grupos]
                    self.boton(x+w-63,y+24,48,'…',partial(self.menu,opciones))
                    break
                self.caja(xx,y+24,size,42,self.tono if sel else self.panel_bg,self.a if sel else self.line,21)
                self.texto(xx+size//2,y+45,label,15,self.claro if sel else self.ink,1,'m')
                self.zona(xx,y+24,size,42,partial(self.filtro,i,d))
                xx+=size+7
            partidos=next(arr for _,i,d,arr in grupos if i==self.tab and d==self.dia)
        ancho=(w-162)//2
        self.selector(x+20,y+79,ancho,LIGAS[self.liga]['nombre'] if self.liga else 'Todas las competiciones',
                      [('Todas las competiciones',partial(self.cambiar,'liga',None))]+self.ligas('liga'))
        xx=x+30+ancho
        self.caja(xx,y+79,ancho,44,self.card,'#46525c',5)
        if y+80>=58 and y+80<self.H:
            if self.buscar.get() or self.w.focus_get()==self.buscar:
                self.campo=dict(x=xx+12,y=y+84,width=ancho-22,height=34)
            else:
                self.texto(xx+12,y+101,'Buscar equipo…',16,self.grey)
                self.zona(xx,y+79,ancho,44,self.enfocar)
        self.boton(x+w-120,y+79,102,'Actualizar',self.cargar)
        self.texto(x+20,y+153,f'{len(partidos)} partidos · '+('Actualizando…' if self.cargando else self.estado),14,self.grey)
        self.texto(x+w-20,y+153,'Simular partido',16,self.claro,0,'r')
        self.zona(x+w-160,y+133,150,40,partial(self.modo,4))
        yy=y+210
        if self.tab==3:
            yy=self.historial_oficial(x,yy,w)
        if self.tab==0 and partidos:
            self.texto(x,yy,'Pronóstico previo a 90 minutos. El análisis completo puede sumar resultados recientes.',15,self.grey)
            yy+=18
        if not partidos:
            self.texto(x,yy,'Cargando…' if self.cargando else 'Sin partidos disponibles para esta selección.',16,self.grey)
            return yy+50
        cols=3 if w>=1000 else 2
        size=(w+16)//cols-16
        anterior=None
        j=0
        for p in partidos:
            d=local(p).date()
            if anterior!=d:
                if j:
                    yy+=alto+15
                self.texto(x,yy+27,dia(d),23,self.ink,2)
                self.d.line((x+125,yy+27,x+w,yy+27),self.line)
                yy+=54
                anterior=d
                j=0
            alto=(390 if self.compacta else 528) if self.tab==0 else 256
            if yy+alto>58 and yy<self.H:
                self.tarjeta(x+(size+16)*j,yy,size,alto,p)
            j=(j+1)%cols
            if not j:
                yy+=alto+15
        return yy+(alto if j else 0)

    def filtro(self,i,d):
        self.tab,self.dia,self.pos=i,d,0
        self.repintar()
        if i==1 and self.online:
            self.cargar()

    def tarjeta(self,x,y,w,h,p):
        self.caja(x,y,w,h,mezcla(self.panel_bg,self.a,.035),self.line,16)
        self.d.line((x+22,y+1,x+w-22,y+1),self.a,2)
        self.insignia(p['liga'],x+29,y+32,24)
        self.texto(x+55,y+32,LIGAS[p['liga']]['nombre'],14,self.ink,1,lim=w-150)
        hora=local(p).strftime('%H:%M') if p['horaConfirmada'] else 'Por definir'
        if p['vivo']:
            hora=p.get('reloj') or p['etiqueta']
        self.texto(x+w-20,y+32,hora,15,('#09654b' if self.luz else COLORES[2]) if p['vivo'] else self.claro,1,'r',86)
        self.d.line((x+20,y+56,x+w-20,y+56),self.line)
        for j,k in enumerate('ha'):
            yy=y+89+j*43
            self.escudo(p,k,x+36,yy,32)
            self.texto(x+62,yy,p[k]['nombre'],22,self.ink,2,lim=w-166)
            valor=['LOCAL','VISITA'][j] if p['fase']=='previo' else str(p[k]['marcador'] or '–')
            self.texto(x+w-20,yy,valor,13 if p['fase']=='previo' else 24,self.grey,1,'r')
        if self.tab==0:
            r=self.cache.get(p['clave'])
            if r is None:
                self.visibles.append(p)
            if r and r.get('pred'):
                self.probas(x+18,y+161,w-36,r)
                v=r['pred']
                if not self.compacta:
                    for i,(t,num) in enumerate([('Marcador proyectado',' – '.join(map(str,r['central']))),('Goles esperados',f'{v[3]+v[4]:.2f}')]):
                        cx=x+w*(1+2*i)//4
                        self.texto(cx,y+271,t,14,self.grey,0,'m')
                        self.texto(cx,y+295,num,21,self.ink,2,'m')
                for j,m in enumerate(r['mercados']):
                    row=y+(266 if self.compacta else 330)+j*27
                    self.texto(x+20,row,m['texto'],15,self.ink)
                    self.texto(x+w-20,row,m['valor'],16,self.claro,1,'r')
                if not self.compacta:
                    self.d.line((x+20,y+378,x+w-20,y+378),self.line)
                    self.texto(x+20,y+396,'Últimos 5 · más reciente a la derecha',14,self.grey)
                    paleta={'V':('#113f34','#91ffd2'),'D':('#55222f','#ffc1cc'),'E':('#373748','#ececfd')}
                    for j,serie in enumerate(r['forma']):
                        xx=x+18+j*(w-36)//2
                        self.texto(xx,y+428,['Local','Visita'][j],13,self.ink,1)
                        for z,letra in enumerate(serie.rjust(5,'–')):
                            fondo,color=paleta.get(letra,(self.card,self.grey))
                            cx=xx+35+z*20
                            self.caja(cx,y+416,18,24,fondo,None,5)
                            self.texto(cx+9,y+428,letra,13,color,1,'m')
                if r['limitado'] or p['vivo']:
                    aviso=' · '.join(t for t,ver in [('Pronóstico previo',p['vivo']),('Historial limitado',r['limitado'])] if ver)
                    self.texto(x+w//2,y+h-70,aviso,13,self.claro,1,'m')
            else:
                self.texto(x+w//2,y+233,'Calculando…' if r is None else 'Sin muestra suficiente',16,self.grey,0,'m')
        else:
            self.texto(x+20,y+174,p['etiqueta'],16,('#09654b' if self.luz else COLORES[2]) if p['vivo'] else self.grey,1)
        fn=partial(self.abrir,p)
        self.boton(x+18,y+h-55,w-36,'Ver pronóstico' if self.tab==0 else 'Ver partido',fn,True,39)
        self.zona(x,y,w,h,fn)

    def probas(self,x,y,w,r,etiquetas=('Local','Empate','Visita')):
        size=(w+6)//3-6
        for i,n in enumerate(r['porcentajes']):
            xx=x+i*(size+6)
            top=n==max(r['porcentajes'])
            c=self.claro if top else self.ink
            self.caja(xx,y,size,85,self.tono if top else self.panel_bg,mezcla(self.line,self.a,.33) if top else self.line)
            self.texto(xx+size//2,y+21,etiquetas[i],15,self.claro if top else self.grey,0,'m')
            self.texto(xx+size//2,y+50,str(n)+'%',24,c,2,'m')
            self.caja(xx+10,y+71,size-20,5,self.line,None,2)
            if n:
                self.caja(xx+10,y+71,max(4,int((size-20)*n/100)),5,self.a if top else self.grey,None,2)
    def simulador(self,x,y,w):
        self.caja(x,y,w,400)
        self.selector(x+24,y+22,w-48,LIGAS[self.simliga]['nombre'],self.ligas('simliga'))
        equipos=LIGAS[self.simliga]['equipos']
        ancho=(w-72)//2
        def setear(obj,clave,j):
            obj[clave]=j
            self.repintar()
        for i,k in enumerate('hv'):
            xx=x+24+(ancho+24)*i
            self.texto(xx,y+98,['LOCAL','VISITA'][i],14,self.claro,1)
            self.selector(xx,y+120,ancho,equipos[self.club[i]],[(t,partial(setear,self.club,i,j)) for j,t in enumerate(equipos)])
            for j,(pref,opts) in enumerate([('l',['Sin ajuste','Titulares habituales','Rotación parcial','Mayoría suplentes']),
                                            ('t',['Equilibrado','Necesita proponer','Proteger el resultado'])]):
                self.selector(xx,y+184+j*57,ancho,opts[self.opciones[pref+k]],
                              [(t,partial(setear,self.opciones,pref+k,z)) for z,t in enumerate(opts)])
        self.boton(x+24,y+328,210,'Sede neutral · '+('Sí' if self.neutral else 'No'),partial(self.cambiar,'neutral',not self.neutral))
        self.boton(x+w-224,y+328,200,'Analizar partido',self.simular,True)
        return y+400

    def simular(self):
        a,b=[LIGAS[self.simliga]['equipos'][i] for i in self.club]
        if a==b:
            return messagebox.showinfo('Simulador','Selecciona dos equipos distintos.')
        self.abrir(dict(liga=self.simliga,fase='sim',clave=None,ajustes=self.opciones.copy(),
            h=dict(nombre=a,catalogo=a),a=dict(nombre=b,catalogo=b),etiqueta='Simulación'))

    def desplegable(self,x,y,w,clave,titulo):
        abierto=getattr(self,clave,False)
        self.boton(x,y,w,('−  ' if abierto else '+  ')+titulo,partial(self.cambiar,clave,not abierto))
        return y+54

    def campo_vivo(self,x,y,w,p,d):
        # Las coordenadas de las curvas son las mismas que en la web y Android.
        datos=d.get('momento',{})
        jugadas=datos.get('acciones',[])
        a=min(w,480)
        h=round(a*.62)
        l=x+(w-a)//2
        cx=l+a//2
        cy=y+h//2
        tinta='#91c4ad'
        self.d.rounded_rectangle((l,y,l+a,y+h),12,'#124932')
        self.d.rectangle((l+14,y+12,l+a-14,y+h-12),outline=tinta)
        self.d.line((cx,y+12,cx,y+h-12),tinta)
        self.d.ellipse((cx-36,cy-36,cx+36,cy+36),outline=tinta)
        for borde in (l+14,l+a-14-a//7):
            self.d.rectangle((borde,cy-h//4,borde+a//7,cy+h//4),outline=tinta)
        pausa=p['fase']=='descanso'
        ultima=jugadas[0] if jugadas and not pausa else {}
        titulo='Medio tiempo' if pausa else ' · '.join(filter(None,[ultima.get('minuto'),ultima.get('nombre','Sin jugadas publicadas')]))
        self.d.rounded_rectangle((cx-123,cy-36,cx+123,cy+36),10,'#07291e')
        tipo=ultima.get('icono')
        if tipo=='lesion':
            self.d.line((cx-10,cy-13,cx+10,cy-13),'#ff4658',7)
            self.d.line((cx,cy-23,cx,cy-3),'#ff4658',7)
        elif tipo=='silbato':
            self.d.ellipse((cx-11,cy-20,cx+3,cy-6),outline='white',width=2)
            self.d.line((cx-3,cy-20,cx+11,cy-20,cx+11,cy-15,cx+3,cy-12),'white',2)
        elif tipo in ('gol','tiro'):
            self.d.rectangle((cx-6,cy-23,cx+12,cy-9),outline='white',width=2)
            self.d.ellipse((cx-13,cy-16,cx,cy-3),'white')
        else:
            self.d.ellipse((cx-5,cy-18,cx+5,cy-8),{'amarilla':'#ffd747','roja':'#ff4658'}.get(tipo,'white'))
        self.texto(cx,cy+13,titulo,16,'#ffffff',1,'m',lim=234)
        y+=h+10
        if datos.get('curvas'):
            self.d.line((x,y+33,x+w,y+33),self.line)
            for serie,color in zip(datos['curvas'],[self.a,'#bd9aff']):
                self.d.line([(x+v*w/100,y+u*.65) for v,u in serie],color,3)
            y+=74
        if jugadas:
            y=self.desplegable(x,y,w,'ver_relato','Últimas jugadas y ritmo')
            if self.ver_relato:
                filas=[(j['nombre']+' · '+(j.get('jugador') or ''),j['minuto']) for j in jugadas]
                y=self.panel(x,y,w,'Tiros y córners · Local arriba, visita abajo',filas)+12
        return y

    def analisis(self,x,y,w):
        p=self.detalle
        r=self.resultado or {}
        d=self.info or {}
        self.fondo(x,y,w,219)
        self.insignia(p['liga'],x+40,y+37,26)
        self.texto(x+66,y+37,LIGAS[p['liga']]['nombre'].upper(),14,self.ink,1)
        if p['clave']:
            self.boton(x+w-143,y+16,120,'Guardado' if p['clave'] in self.favs else 'Guardar',self.guardar)
        for i,k in enumerate('ha'):
            signo=1 if not i else -1
            base=x+(0 if not i else w)+signo*(w//8)
            self.escudo(p,k,base,y+113,76)
            ancla='r' if i else 'l'
            self.texto(base+signo*55,y+95,['L O C A L','V I S I T A'][i],12,self.ink,1,ancla)
            self.texto(base+signo*55,y+129,p[k]['nombre'],min(38,w//28),self.ink,3,ancla,w*3//8-120)
        self.texto(x+w//2,y+116,'VS' if p['fase'] in ('sim','previo') else self.marcador(p),37,self.ink,3,'m')
        self.texto(x+22,y+197,fecha(p),14,self.ink)
        self.texto(x+w-22,y+197,'Datos al '+str(r['hasta']) if r.get('hasta') else '',14,self.ink,0,'r')
        self.caja(x,y+231,w,103)
        self.texto(x+20,y+255,p['etiqueta'].upper(),13,('#09654b' if self.luz else COLORES[2]) if p.get('vivo') else self.claro,1)
        sede=' · '.join(filter(None,[(p.get('sede') or {}).get(k) for k in ('estadio','ciudad')]))
        self.texto(x+20,y+281,sede or p['h']['nombre']+' vs. '+p['a']['nombre'],22,self.ink,2,lim=w-215)
        self.texto(x+20,y+310,getattr(self,'entorno',{}).get('clima') or self.estado,14,self.grey,lim=w-210)
        self.boton(x+w-170,y+262,150,'Otros partidos' if p['clave'] else 'Ajustar',self.volver,True)
        self.d.line((x,y+392,x+w,y+392),self.line)
        for i,t in enumerate(['Resumen','Estadísticas','Cara a cara']):
            xx=x+i*150
            self.texto(xx+4,y+366,t,17,self.a if self.seccion==i else self.grey,1)
            if self.seccion==i:
                self.d.line((xx,y+390,xx+105,y+390),self.a,4)
            self.zona(xx,y+344,140,46,partial(self.cambiar,'seccion',i))
        yy=y+412
        if self.resultado is None:
            self.texto(x,yy+30,'Calculando…',18,self.grey)
            return yy+75
        if self.seccion==1:
            return self.ficha(x,yy,w,d)
        if self.seccion==2:
            filas=[(a+'    '+str(h)+' – '+str(v)+'    '+b,dia) for dia,a,b,h,v in r.get('historial',[]) if a and b]
            return self.panel(x,yy,w,'Enfrentamientos directos',filas or [('Sin datos de este cruce','')])
        if p['fase']=='final':
            filas=[(v['tipo']+' · '+str(v['opcion']),{True:'Acierto',False:'Fallo',None:'Pendiente'}[v['acierto']]) for v in r.get('veredicto',[])]
            return self.panel(x,yy,w,'Balance del pronóstico',filas or [('Sin pronóstico verificable previo al inicio','')])
        vivo=p.get('vivo')
        if vivo:
            yy=self.campo_vivo(x,yy,w,p,d)
            if self.rotaciones or getattr(self,'entorno',{}):
                yy=self.desplegable(x,yy,w,'ver_ficha','Plantilla y contexto')
        for equipo in (getattr(self,'rotaciones',[]) if not vivo or self.ver_ficha else []):
            filas=[(equipo['estado'],str(equipo['total'])+' de 5 onces')]
            for linea in [*equipo['lineas'],equipo['bajas']]:
                filas.extend((parte,'') for parte in textwrap.wrap(linea,max(24,(w-56)//10)))
            filas.append(('Habitual · 60 % de titularidades con al menos tres onces de ESPN.',''))
            yy=self.panel(x,yy,w,'Continuidad · '+(equipo['nombre'] or 'Equipo'),filas)+16
            # Los dos clientes presentan la misma muestra de partidos como titular.
            aporte=equipo.get('aporte') or {}
            if aporte.get('filas'):
                if aporte['resumen']:
                    filas_aporte=[(parte,'') for texto in aporte['resumen']
                                  for parte in textwrap.wrap(texto,max(24,(w-56)//10))]
                    yy=self.panel(x,yy,w,'Aporte reciente',filas_aporte)+12
                clave='aporte_'+str(equipo.get('nombre'))
                abierto=getattr(self,clave,False)
                self.boton(x,yy,w,('Ocultar' if abierto else 'Ver')+' rendimiento individual · '+(equipo['nombre'] or 'Equipo'),partial(self.cambiar,clave,not abierto))
                yy+=56
                if abierto:
                    individuales=[]
                    if equipo.get('individuales') and p['fase']=='previo' and local(p).timestamp()>datetime.now().timestamp():
                        individuales.append(('Probabilidad estimada · Gol / Asistencia / Tarjeta',''))
                        individuales.append(('Casos por titularidades · mínimo tres · — sin datos',''))
                        for j in equipo['individuales']:
                            individuales.append((j['nombre']+' · '+j['texto'],''))
                    for f in aporte['filas']:
                        individuales.append((f['nombre'],f['estado']))
                        individuales.append((str(f['n'])+'/'+str(equipo['total'])+' de inicio · '+f['detalle'],''))
                    individuales.append(('— indica datos incompletos. Sin ajuste al pronóstico.',''))
                    yy=self.panel(x,yy,w,'Partidos como titular',individuales)+12
        datos=getattr(self,'entorno',{})
        if datos and p.get('id') and (not vivo or self.ver_ficha):
            filas=[('Local / Visita','')]
            for i,(k,a,b) in enumerate(datos['filas']):
                if i==0:
                    a+= ' *' if datos['corto'][0] else ''
                    b+= ' *' if datos['corto'][1] else ''
                filas.append((k,a+' / '+b))
            if any(datos['corto']):
                filas.append(('* Intervalo corto entre inicios (menos de 72 h).',''))
            for nota in datos.get('exigencia',[]):
                filas.extend((t,'') for t in textwrap.wrap(nota,max(24,(w-56)//10)))
            if datos['ambiente']:
                filas.append((' · '.join(datos['ambiente']),''))
            filas.append(('ESPN · Open-Meteo · Línea recta entre sedes (≈ ciudad).',''))
            if datos['parcial']:
                filas.append(('Cobertura parcial del calendario.',''))
            yy=self.panel(x,yy,w,'Descanso y desplazamiento',filas)+16
        if vivo and p.get('proyeccion'):
            yy=self.desplegable(x,yy,w,'ver_proyeccion','Proyección a 90 min')
        if p.get('proyeccion') and (not vivo or self.ver_proyeccion):
            proy=p['proyeccion']
            extra=90+34*len(proy['tramos'])
            self.caja(x,yy,w,666+extra)
            self.texto(x+20,yy+26,f"Proyección a 90 min · {proy['minuto']}′",22,self.claro,2)
            self.probas(x+20,yy+48,w-40,dict(porcentajes=proy['actual']))
            a,b,c=proy['previo']
            self.texto(x+20,yy+151,f'Antes del partido · Local {a}%    Empate {b}%    Visita {c}%',15,self.ink)
            self.texto(x+20,yy+185,'Próximo gol hasta el 90′',20,self.claro,2)
            self.probas(x+20,yy+206,w-40,dict(porcentajes=proy['siguiente']),('Local','Sin más goles','Visita'))
            self.texto(x+w-20,yy+185,f"Dos o más goles adicionales · {proy['dosMas']}%",15,self.ink,1,'r')
            # Reutiliza el orden y las etiquetas de pulso.js sin recalcular probabilidades.
            cierre=proy['cierre']
            self.texto(x+20,yy+318,'Marcadores probables al 90′',20,self.claro,2)
            ancho=(w-52)//3
            for indice,final in enumerate(cierre['marcadores']):
                izq=x+20+indice*(ancho+6)
                self.caja(izq,yy+340,ancho,60,self.tono if not indice else self.panel_bg,self.a if not indice else self.line)
                self.texto(izq+14,yy+370,final['resultado'],23,self.claro,2)
                self.texto(izq+ancho-14,yy+370,final['probabilidad'],16,self.ink,1,'r')
            self.texto(x+20,yy+426,'Ambos anotan · '+cierre['ambos'],16,self.ink,1)
            self.texto(x+w-20,yy+426,'Más de 2.5 goles · '+cierre['mas'],16,self.ink,1,'r')
            # Comparación de escenarios recibidos por JSON, sin tocar el marcador real.
            self.texto(x+20,yy+464,'¿Qué pasa si marca ahora?',20,self.claro,2)
            self.texto(x+w-20,yy+464,'Simulación al mismo minuto · Resultado al 90′',14,self.grey,0,'r')
            paso=(w-260)//3
            for i,nombre in enumerate(('Local','Empate','Visita')):
                self.texto(x+240+i*paso+paso//2,yy+493,nombre,14,self.grey,1,'m')
            for j,caso in enumerate(proy['impacto']):
                alto=yy+522+j*37
                self.texto(x+20,alto,caso['lado'],15,self.ink,1)
                self.texto(x+205,alto,caso['marcador'],17,self.claro,2,'r')
                for i,valor in enumerate(caso['valores']):
                    izq=x+240+i*paso
                    lider=valor==max(caso['valores'])
                    self.caja(izq,alto-16,paso-4,32,self.tono if lider else self.card,None,6)
                    self.texto(izq+paso//2,alto,str(valor)+' %',16,self.claro if lider else self.ink,1,'m')
            # El motor omite la ventana corta cuando ya coincide con el tiempo restante.
            self.texto(x+20,yy+638,'¿Habrá otro gol?',20,self.claro,2)
            for i,nombre in enumerate(('Local','Visita','Alguno')):
                self.texto(x+240+i*paso+paso//2,yy+638,nombre,14,self.grey,1,'m')
            for j,tramo in enumerate(proy['tramos']):
                alto=yy+674+j*34
                self.texto(x+20,alto,tramo['titulo'],15,self.ink,1)
                for i,valor in enumerate(tramo['valores']):
                    izq=x+240+i*paso
                    self.caja(izq,alto-15,paso-4,30,self.tono if i==2 else self.card,None,6)
                    self.texto(izq+paso//2,alto,valor,16,self.claro if i==2 else self.ink,1,'m')
            self.texto(x+20,yy+610+extra,'Al menos un gol más. Ambos pueden marcar, así que los porcentajes no se suman.',14,self.grey)
            self.texto(x+20,yy+638+extra,'Ritmo previo, marcador y tiempo restante. Sin expulsiones ni añadido.',14,self.grey)
            yy+=682+extra
            balance=proy['desenlace']
            yy=self.panel(x,yy,w,balance['titulo'],balance['filas'])+16
            historial=(p.get('lectura') or {}).get('historial')
            if historial:
                filas=[('Minuto y marcador · sesión','Local / X / Visita')]
                for punto in historial['puntos']:
                    filas.append((str(punto['minuto'])+'′ · '+punto['marcador'],
                                  ' / '.join(str(v)+'%' for v in punto['valores'])))
                yy=self.panel(x,yy,w,historial['titulo'],filas)+16
        if vivo and self.ver_relato and d.get('iniciativa'):
            presion=d['iniciativa']
            yy=self.panel(x,yy,w,presion['titulo'],[('Acciones publicadas','Local / Visita'),*presion['filas']])+16
        if d.get('revision'):
            rev=d['revision']
            self.texto(x+12,yy+15,rev['texto']+'   '+rev['minuto'],18,self.claro,1)
            yy+=42
        if vivo:
            yy=self.desplegable(x,yy,w,'ver_previa','Pronóstico prepartido')
            if not self.ver_previa:
                return yy
        if not r.get('pred'):
            return self.panel(x,yy,w,'Pronóstico',[('Sin muestra suficiente para estos equipos','')])
        v=r['pred']
        size=(w-16)//2
        for i,(t,sub) in enumerate([('Probabilidad de resultado','Estimación a 90 minutos'),('Forma reciente','Últimos 5 partidos · más reciente a la derecha')]):
            xx=x+i*(size+16)
            self.caja(xx,yy,size,208)
            self.caja(xx+21,yy+19,32,32,self.tono,None,9)
            self.icono(xx+37,yy+35,1-i,self.a)
            self.texto(xx+64,yy+35,'Probabilidad previa' if i==0 and p.get('vivo') else t,24,self.ink,2)
            self.texto(xx+22,yy+68,sub,15,self.grey)
        self.probas(x+20,yy+94,size-40,r)
        for i,k in enumerate('ha'):
            row=yy+114+i*45
            self.escudo(p,k,xx+34,row,26)
            self.texto(xx+54,row,p[k]['nombre'],16,self.ink,1,lim=size-230)
            for j,l in enumerate(r['forma'][i][-5:]):
                cx=xx+size-166+j*30
                color={'V':COLORES[2],'D':COLORES[0]}.get(l,self.grey)
                self.caja(cx,row-14,26,28,mezcla(self.panel_bg,color,.21),None,5)
                self.texto(cx+13,row,l,14,color,1,'m')
        informe=r['informe']
        filas=[('Marcador proyectado',' – '.join(map(str,informe['central']))),
               ('Probabilidad de ese marcador',f"{informe['exacta']:.1%}"),('Goles esperados',f'{v[3]:.2f} / {v[4]:.2f}'),
               ('Más de 2.5 goles',f'{v[7]:.0%}'),('Ambos anotan',f'{v[8]:.0%}')]
        filas.extend((t,f'{n:.0%}') for t,n in zip(['8+ córners','3+ amarillas','1+ roja'],r['extras']) if n is not None)
        # Usa la clasificación redondeada del motor sin mezclarla con el resultado en vivo.
        lectura=r['lecturaPrevia']
        self.caja(x,yy+224,w,94,self.tono,self.line)
        self.texto(x+20,yy+248,lectura['lider']+' · '+str(lectura['margen'])+' pp',19,self.claro,2)
        self.texto(x+w-20,yy+248,lectura['comparacion'],15,self.ink,1,'r')
        self.texto(x+20,yy+278,lectura['base'],15,self.ink)
        self.texto(x+20,yy+301,'Margen entre las dos primeras opciones en puntos porcentuales.',14,self.grey)
        # Comparación opcional del motor compartido. La fila base sigue alimentando los picks.
        margen_y=yy+334
        c=getattr(self,'centro_actual',None)
        if c and p.get('fase')=='previo' and local(p).timestamp()>datetime.now().timestamp():
            lectura=[(c['estado'],c['marcador']),('Goles esperados',c['goles'])]
            for f in c['filas']:
                lectura.append((f['nombre'],f"{f['p']:.1%}"+(' · '+f['cambio'] if c['cambia'] else '')))
            for lado,motivo in zip('ha',c['motivos']):
                lectura.append((p[lado]['nombre']+' · '+motivo,''))
            if c['cambia']:
                lectura.append(('Simulación por rotación · Se conserva la previa original',c['original']))
            margen_y=self.panel(x,margen_y,w,'Centro de inteligencia · 90 min',lectura)+16
        if r.get('contraste'):
            c=r['contraste']
            comparacion=[('Elo · local y visita',' / '.join(map(str,c['ratings'])))]
            comparacion.extend((nombre,' / '.join(f'{n:.1%}' for n in probabilidades))
                               for nombre,probabilidades in c['filas'])
            if c.get('ml'):
                comparacion.append((c['ml']['detalle'],''))
                comparacion.append(('Desde julio 2026 · '+c['ml']['prueba'],''))
            comparacion.append(('Pronóstico oficial · Base. Las otras filas son experimentales.',''))
            margen_y=self.panel(x,margen_y,w,'Comparar modelos · Local / Empate / Visita',comparacion)+16
            # La primera columna de cifras resume el torneo. La segunda pareja
            # pertenece al partido abierto y nunca se guarda como pronóstico oficial.
            if c.get('diagnostico'):
                d=c['diagnostico']
                filas_diag=[(f"{d['n']} partidos desde julio de 2026",''),
                            (d['detalle'],''),('Historial · previsto / observado','')]
                for titulo,a,b in [('', 'previsto','real'),('Este partido · oficial / ensayo','partido','ensayo')]:
                    if titulo:
                        filas_diag.append((titulo,''))
                    filas_diag.extend((f['nombre'],f[a]+' / '+f[b]) for f in d['filas'])
                filas_diag.append(('Jul–sep 2026 y desde octubre · mínimo 30 por periodo',''))
                filas_diag.extend(zip(['1X2','3+ goles','Ambos anotan'],d['balance']))
                filas_diag.append(('El ensayo no cambia el pronóstico oficial.',''))
                margen_y=self.panel(x,margen_y,w,'¿Dónde falla el modelo?',filas_diag)+16
        if r.get("simulacion"):
            margen_y=self.monte_carlo(x,margen_y,w,r['simulacion'])+16
        if r.get("mapa"):
            margen_y=self.mapa_partido(x,margen_y,w,r["mapa"])+16
        yy=self.explorar_margen(x,margen_y,w,r['margenes'])
        yy=self.panel(x,yy+16,w,'Pronóstico prepartido',filas)
        filas=[]
        for n,pick in enumerate(informe['picks'],1):
            filas.append((str(n)+' · '+pick['titulo'],f"{pick['p']:.1%}"))
            filas.extend([(pick['motivo'],''),(pick['muestra'],'')])
        if informe['conjunta'] is not None:
            filas.append((informe['combinacion']+' · sin garantía de acierto',f"{informe['conjunta']:.1%}"))
        filas.extend((t,'') for t in informe['amplitud']+informe['notas'])
        # Ajustar las razones antes de medir el alto para que no se corten en pantallas estrechas.
        lineas=[(linea,b) for a,b in filas for linea in ([a] if b else textwrap.wrap(a,max(28,(w-58)//10)))]
        yy=self.panel(x,yy+16,w,'Tres picks previos · 90 minutos',lineas)
        if informe['explicacion']:
            yy=self.desplegable(x,yy+12,w,'ver_ejemplos','¿Qué marcadores cumplen los picks?')
            if self.ver_ejemplos:
                ejemplos=[(t,'') for t in informe['explicacion']]
                yy=self.panel(x,yy,w,'Simulación a 90 minutos · '+informe['combinacion'],ejemplos)
        # Mostrar la misma serie individual que en el navegador, sin recargar la ficha.
        if informe['sedes']:
            yy=self.desplegable(x,yy+12,w,'ver_sede','Forma por sede')
            if self.ver_sede:
                filas=[]
                for sede in informe['sedes']:
                    filas.append((sede['titulo'],' · '.join(sede['serie'])))
                    filas.append((sede['detalle'],''))
                yy=self.panel(x,yy,w,'Reciente primero · G ganó, E empató, P perdió',filas)
        # Cada fila de rangos es independiente. Mantener números visibles sin depender del color.
        yy=self.desplegable(x,yy+12,w,'ver_rangos','Goles por equipo y en total')
        if self.ver_rangos:
            for grupo in informe['rangos']:
                filas=[(limite+' goles',str(valor)+' %') for limite,valor in zip(grupo['lineas'],grupo['valores'])]
                yy=self.panel(x,yy,w,grupo['nombre'],filas)+12
        yy=self.escenarios(x,yy+16,w,r['escenarios'],p)
        if p['fase']=='sim' or 'radar' in r:
            for lectura in r.get('radar',[]):
                filas=[(lectura['detalle'],lectura['estado'])]
                filas.extend((f["nombre"],f"{f['casa']:.1f}% / {f['modelo']:.1f}%") for f in lectura['filas'])
                for precio in lectura.get('precios',[]):
                    texto=('Posible valor · ' if precio['valor'] else '')+precio['texto']
                    filas.extend((t,'') for t in textwrap.wrap(texto,max(24,(w-56)//10)))
                if lectura.get('precios'):
                    filas.append(('Señal experimental · retorno teórico desde 5 % y diferencia de 3 pp',''))
                yy=self.panel(x,yy+16,w,lectura['titulo']+' · Casa / modelo',filas)
            self.boton(x,yy+14,w,'Comparar momios decimales · 1X2',partial(self.comparar_momios,r['pred']))
            yy+=64
        if r.get('cuotas'):
            yy=self.panel(x,yy+16,w,'Momios disponibles',[(m['casa']+' · '+m['nombre'],f"{m['cuota']:.2f}") for m in r['cuotas'][:9]])
        return yy

    def comparar_momios(self,pred):
        """Solicita tres precios de un solo corte y presenta el diagnóstico sin persistirlos."""
        texto=simpledialog.askstring('Radar de momios','Local, empate y visita de la misma casa y hora.\nSepara con espacios. Ejemplo 2.10 3.20 3.50')
        if texto is None:
            return
        try:
            precios=[float(s.replace(',','.')) for s in texto.split()]
            if len(precios)!=3 or not all(1<q<=10000 for q in precios):
                raise ValueError
        except ValueError:
            return messagebox.showwarning('Radar de momios','Se requieren tres cuotas decimales mayores que 1 y hasta 10000.')
        def mostrar(r):
            """Presenta la respuesta del motor sin bloquear el cálculo de la pantalla."""
            lineas=[r['detalle'],'Casa sin margen / Modelo']
            lineas.extend(f"{f['nombre']}   {f['casa']:.1f}% / {f['modelo']:.1f}%" for f in r['filas'])
            lineas.append('Una alerta no confirma un error ni garantiza ganancias.')
            messagebox.showinfo(r['estado'],'\n'.join(lineas))
        self.tarea(lambda:motor(precios=precios,pred=pred[:3]),mostrar)

    def escenarios(self,x,y,w,datos,p):
        self.texto(x,y+20,'Escenarios de partido',25,self.ink,2)
        self.texto(x,y+50,'A 90 minutos · Local a la izquierda. Las opciones de doble oportunidad se superponen.',15,self.grey)
        ancho=(w-16)//2
        fase=min(1,(monotonic()-self.animacion)/.32)
        if fase<1:
            self.repintar()
        def bloque(xx,yy,titulo,filas):
            alto=62+len(filas)*42
            if yy<self.H and yy+alto>=58:
                self.caja(xx,yy,ancho,alto)
                self.texto(xx+18,yy+28,titulo,20,self.ink,2)
                for i,(etiqueta,valor) in enumerate(filas):
                    cy=yy+66+i*42
                    self.texto(xx+18,cy,etiqueta,15,self.ink,1)
                    self.texto(xx+ancho-18,cy,f'{valor*100:.1f} %',16,self.ink,1,'r')
                    inicio=xx+165
                    largo=ancho-249
                    self.caja(inicio,cy-3,largo,6,self.line,None,3)
                    if valor>0:
                        self.caja(inicio,cy-3,max(5,round(largo*valor*(1-(1-fase)**3 if xx==x else 1))),6,self.a,None,3)
            return yy+alto
        derecha=x+ancho+16
        for i,t in enumerate(['Marcadores','Goles totales']):
            self.boton(x+150*i,y+73,142,t,partial(self.cambiar,'grafica',i),self.grafica==i)
        y+=62
        titulo,clave=('Goles totales','totales') if self.grafica else ('Cinco marcadores más probables','marcadores')
        izq=bloque(x,y+72,titulo,datos[clave])
        der=bloque(derecha,y+72,'Doble oportunidad',datos['doble'])
        der=bloque(derecha,der+12,'Portería a cero',datos['cero'])
        y=max(izq,der)+16
        # Mismas masas y muestras que en web y Android, sin recalcular el modelo.
        filas=[(t,f'{valor:.1%}') for t,valor in datos['resumen']]
        y=self.panel(x,y,w,'Marcadores · mediana y probabilidad exacta',filas)+12
        fin=y
        for i,detalle in enumerate(datos['ataque']):
            r=detalle['rango']
            filas=[(f"Rango {r['inicio']}–{r['fin']} goles",f"{r['masa']:.1%}")]
            filas.extend((t,f'{valor:.1%}') for t,valor in detalle['filas'])
            ejemplo=detalle['ejemplo']
            if ejemplo:
                filas.append(('Goleada '+ejemplo['texto'],f"{ejemplo['p']:.1%}"))
            filas.extend(detalle['historia'])
            fin=max(fin,self.panel([x,derecha][i],y,ancho,p['ha'[i]]['nombre'],filas))
        self.texto(x,fin+18,'Goleada por 3 o más de diferencia · Últimas dos filas sobre hasta diez partidos.',15,self.grey,lim=w-20)
        y=fin+48
        self.texto(x,y+18,'Evolución de la forma',24,self.ink,2)
        self.texto(x,y+48,'Últimos 5, 10 y 20 partidos disponibles · Goles a favor y en contra y puntos por partido (3/1/0).',15,self.grey)
        fin=y+72
        for i,serie in enumerate(datos['forma']):
            filas=[(f"{r['n']} PJ · {r['v']} V · {r['e']} E · {r['d']} D",
                    f"{r['gf']}–{r['gc']} goles · {r['puntos']:.2f} pts/PJ") for r in serie]
            fin=max(fin,self.panel([x,derecha][i],y+72,ancho,p['ha'[i]]['nombre'],filas or [('Sin historial','')]))
        return fin

    def monte_carlo(self,x,y,w,datos):
        """Alterna tres escenarios locales ya calculados por el motor compartido."""
        abierto=getattr(self,'mc_abierto',False)
        self.boton(x,y,w,'Simular 20,000 partidos · '+('Cerrar −' if abierto else 'Explorar +'),partial(self.cambiar,'mc_abierto',not abierto))
        if not abierto:
            return y+44
        indice=getattr(self,'mc_opcion',0)
        e=datos['escenarios'][indice]
        paso=w//3
        for i,op in enumerate(datos['escenarios']):
            self.boton(x+i*paso,y+52,paso-4,op['nombre'],partial(self.cambiar,'mc_opcion',i),i==indice)
        filas=[(e['lectura'],'')]
        for i,n in enumerate(e['totales']):
            filas.append((('5+' if i==5 else str(i))+(' gol' if i==1 else ' goles'),format(n/datos['n'],'.1%')))
        filas.extend(e['filas'])
        filas.append(('Ataque · +9 % en la tasa de gol, máximo 8. Solo simulación.',''))
        return self.panel(x,y+106,w,'Monte Carlo · 90 minutos',filas)

    def mapa_partido(self,x,y,w,mapa):
        """Pinta el mapa compartido y sus filtros sin volver a llamar al motor."""
        abierto=getattr(self,'mapa_abierto',False)
        signo=getattr(self,'mapa_signo',0)
        linea=getattr(self,'mapa_goles',0)
        grupo=mapa['grupos'][signo][linea]
        alto=622+len(grupo['historia'])*24 if abierto else 52
        self.caja(x,y,w,alto,self.panel_bg,self.line)
        self.texto(x+16,y+26,'Mapa de marcadores · 90 min',18,self.ink,2)
        self.texto(x+w-16,y+26,'Cerrar −' if abierto else 'Explorar +',15,self.claro,1,'r')
        self.zona(x,y,w,52,partial(self.cambiar,'mapa_abierto',not abierto))
        if not abierto:
            return y+alto
        for fila,(campo,opciones,activo) in enumerate([
            ('mapa_signo',mapa['resultados'],signo),('mapa_goles',mapa['goles'],linea)]):
            paso=(w-24)//len(opciones)
            for i,titulo in enumerate(opciones):
                xx,yy=x+12+i*paso,y+54+fila*46
                self.caja(xx,yy,paso-4,40,self.tono if activo==i else self.card,self.a if activo==i else self.line)
                self.texto(xx+paso//2-2,yy+20,titulo,13,self.ink,1,'m',paso-8)
                self.zona(xx,yy,paso-4,40,partial(self.cambiar,campo,i))
        self.texto(x+16,y+168,'Probabilidad de la selección',16,self.ink,1)
        self.texto(x+w-16,y+168,grupo['valor'],23,self.claro,2,'r')
        paso=(w-24)//7
        pico=max(grupo['celdas']) or 1
        for i,n in enumerate(mapa['eje']):
            self.texto(x+12+paso//2,y+230+38*i,n,14,self.grey,1,'m')
            self.texto(x+12+paso//2+paso*(i+1),y+199,n,14,self.grey,1,'m')
        for pos,p in enumerate(grupo['celdas']):
            fila,col=divmod(pos,6)
            xx,yy=x+12+(col+1)*paso,y+213+38*fila
            color=mezcla(self.panel_bg,self.a,.06+.3*p/pico) if p else self.panel_bg
            self.caja(xx,yy,paso-3,35,color,self.a if p==pico else self.line)
            valor=('<0,1%' if p<.0005 else format(p,'.1%').replace('.',',')) if p else '–'
            self.texto(xx+paso//2,yy+17,valor,14,self.ink,1,'m')
        self.texto(x+16,y+462,'Filas del local · Columnas de visita · 5+ agrupa cinco o más',14,self.grey,0,lim=w-32)
        self.texto(x+16,y+493,'Marcadores más probables',15,self.ink,1)
        self.texto(x+16,y+519,grupo['texto'],16,self.claro,1,lim=w-32)
        lados=['Local','Visita'] if mapa['neutral'] else ['En casa','De visita']
        forma=[lados[i]+' · '+(str(grupo['forma'][i])+' de '+str(n) if n else 'Sin datos') for i,n in enumerate(mapa['muestras'])]
        self.texto(x+16,y+552,'Últimos cinco por equipo',15,self.ink,1)
        self.texto(x+16,y+582,'     /     '.join(forma),15,self.claro,1)
        for i,t in enumerate(grupo['historia']):
            self.texto(x+16,y+612+i*24,t,14,self.ink,0,lim=w-32)
        return y+alto

    def explorar_margen(self,x,y,w,grupos):
        """Dibuja los cinco márgenes del motor, registra sus zonas y devuelve el borde inferior."""
        pico=max(g['p'] for g in grupos)
        activo=getattr(self,'margen_elegido',None)
        if activo is None or not grupos[activo]['p']:
            activo=next(i for i,g in enumerate(grupos) if g['p']==pico)
        self.caja(x,y,w,246,self.panel_bg,self.line)
        self.texto(x+16,y+23,'¿Por cuántos goles?  ·  90 minutos',19,self.ink,2)
        paso=(w-24)//5
        for i,g in enumerate(grupos):
            cx=x+12+i*paso
            color=self.claro if i==activo else self.grey
            alto=max(1,round(53*g['p']/pico))
            self.caja(cx+3,y+43,paso-6,108,self.tono if i==activo else self.card,self.line)
            self.caja(cx+paso//4,y+116-alto,paso//2,alto,color)
            self.texto(cx+paso//2,y+103-alto,format(g['p'],'.1%'),15,self.ink,1,'m')
            self.texto(cx+paso//2,y+133,g['nombre'],15,color,1,'m')
            if g['p']:
                self.zona(cx,y+43,paso,108,partial(self.cambiar,'margen_elegido',i))
        self.texto(x+16,y+174,grupos[activo]['etiqueta']+' · probabilidad por marcador',16,self.ink,1)
        for j,e in enumerate(grupos[activo]['ejemplos']):
            self.texto(x+(2*j+1)*w//6,y+211,e['resultado']+'   '+format(e['p'],'.1%'),18,self.claro,2,'m')
        return y+246

    def panel(self,x,y,w,t,filas):
        alto=76+len(filas)*39
        self.caja(x,y,w,alto)
        self.texto(x+22,y+34,t,24,self.ink,2,lim=w-44)
        for j,(a,b) in enumerate(filas):
            yy=y+60+j*39
            if yy+40<58 or yy>self.H:
                continue
            self.d.line((x+22,yy,x+w-22,yy),self.line)
            self.texto(x+22,yy+19,a,14 if w<500 else 16,self.ink,0,lim=w-(202 if b else 44))
            self.texto(x+w-22,yy+19,b,14 if w<500 else 16,{'Acierto':COLORES[2],'Fallo':COLORES[0]}.get(b,self.claro),1,'r',180)
        return y+alto

    def ficha(self,x,y,w,d):
        filas=[]
        informe=d.get('disciplina') or {}
        if informe.get('nombre'):
            filas.append(('Árbitro central · '+informe['nombre'],''))
        filas.extend((t,'') for t in informe.get('filas',[]))
        for arbitro in (d.get('gameInfo') or {}).get('officials') or []:
            if arbitro.get('displayName'):
                filas.append(('Arbitraje',arbitro['displayName']))
        teams=(d.get('boxscore') or {}).get('teams') or []
        if len(teams)==2:
            stats=[{s['name']:s.get('displayValue') for s in t.get('statistics') or []}
                   for t in sorted(teams,key=lambda t:t.get('homeAway')!='home')]
            for k,n in [('possessionPct','Posesión'),('totalShots','Tiros'),('shotsOnTarget','A puerta'),
                        ('wonCorners','Córners'),('yellowCards','Amarillas'),('redCards','Rojas')]:
                if all(k in s for s in stats):
                    filas.append((n,f'{stats[0][k]}   /   {stats[1][k]}'))
        yy=self.panel(x,y,w,'Estadísticas · Local y visita',filas or [('Sin estadísticas publicadas','')])
        for t in d.get('rosters') or []:
            nombres=[(j['athlete']['displayName'],'Titular' if j.get('starter') else 'Banca') for j in t.get('roster') or [] if (j.get('athlete') or {}).get('displayName')]
            if nombres:
                yy=self.panel(x,yy+16,w,t['team']['displayName']+'   '+str(t.get('formation') or ''),nombres)
        eventos=[(e['text'],(e.get('clock') or {}).get('displayValue','')) for e in d.get('keyEvents') or [] if e.get('text')]
        return self.panel(x,yy+16,w,'Jugadas',eventos) if eventos else yy

if __name__=='__main__':
    if not getattr(sys,'frozen',False) or permitir_inicio((ROOT/'version.txt').read_text().strip(),lambda:None):
        ventana = tk.Tk()
        Vista(ventana)
        ventana.mainloop()
