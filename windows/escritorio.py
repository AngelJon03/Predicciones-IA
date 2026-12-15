"""Cliente nativo. Red y cálculo fuera del hilo de Tk."""
import json
from datetime import datetime, timedelta, timezone
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from queue import Queue
import subprocess
import sys
from threading import Thread
import tkinter as tk
from tkinter import ttk, messagebox
from urllib.request import urlopen

from PIL import Image, ImageTk

ROOT = Path(getattr(sys, '_MEIPASS', Path(__file__).resolve().parents[1]))
sys.path.insert(0, str(ROOT))
from windows.actualizador import permitir_inicio
from cuotas_locales import CODIGOS, consultar

DATA = ROOT / 'dist' / 'data'
LIGAS = {l['id']: l for f in ('ligas', 'ligas-nuevas', 'competiciones')
         for l in json.loads((DATA / (f + '.json')).read_text('utf8'))}
FAVORITOS = Path.home() / 'CanchaLab' / 'favoritos.json'
BG, PANEL, CARD, WHITE, GREY = '#101119', '#191d29', '#252b3b', '#fafaff', '#bbc4d7'
COLORES = ['#ff6679', '#69bdff', '#51e0b0']
MODOS = ['Pronósticos', 'En vivo', 'Resultados', 'Guardados', 'Simulador']


def motor(**entrada):
    cmd = ROOT / 'node.exe' if getattr(sys, 'frozen', False) else 'node'
    r = subprocess.run([cmd, ROOT / 'windows/motor.mjs'], input=json.dumps(entrada).encode(),
                       capture_output=True, timeout=22, check=True,
                       creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0))
    return json.loads(r.stdout)


def agenda():
    hoy = datetime.now()
    meses = sorted({(hoy+timedelta(days=d)).strftime('%Y%m') for d in (-8,0,6)})
    def buscar(k):
        filas = []
        for mes in meses:
            try:
                eventos = consultar(f'{CODIGOS[k]}/scoreboard?dates={mes}&limit=1000')['events']
                filas.extend({n:e[n] for n in ('id','date','competitions','season','status','seasonType') if n in e}
                             for e in eventos)
            except Exception:
                return None
        return filas
    with ThreadPoolExecutor(6) as pool:
        eventos = dict(zip(LIGAS, pool.map(buscar, LIGAS)))
    if all(v is None for v in eventos.values()):
        raise ConnectionError()
    return eventos, motor(eventos=eventos)


def analizar(p, eventos, neutral):
    registro = None
    if p['fase'] == 'final':
        try:
            with urlopen('https://raw.githubusercontent.com/AngelJon03/Predicciones-IA/pronosticos-publicos/previas.json', timeout=6) as r:
                registro = json.load(r).get(p['clave'])
        except Exception:
            pass
    return motor(partido=p, eventos=eventos or [], registro=registro, neutral=neutral)


def fecha(p):
    if not p.get('fecha'):
        return 'Simulación'
    d = datetime.fromisoformat(p['fecha'].replace('Z', '+00:00')).astimezone()
    return d.strftime('%d/%m/%Y  ·  %H:%M' if p.get('horaConfirmada') else '%d/%m/%Y  ·  Hora por confirmar')


def boton(parent, texto, fn, color=CARD):
    return tk.Button(parent, text=texto, command=fn, bg=color, fg=WHITE, font=('Segoe UI', 10, 'bold'),
                     relief='flat', activebackground=GREY, activeforeground=BG, padx=10, pady=7, cursor='hand2')


def resumen(p):
    try:
        datos = consultar(f"{CODIGOS[p['liga']]}/summary?event={p['id']}")
    except Exception:
        datos = {}
    sede = p.get('sede') or {}
    if sede.get('lat') is None or p['fase']=='final' or not p.get('horaConfirmada'):
        return datos
    try:
        url = (f"https://api.open-meteo.com/v1/forecast?latitude={sede['lat']}&longitude={sede['lon']}"
               "&hourly=temperature_2m,precipitation_probability&timezone=GMT&forecast_days=8")
        with urlopen(url,timeout=4) as r:
            horas = json.load(r)['hourly']
        momento = datetime.now(timezone.utc) if p['vivo'] else datetime.fromisoformat(p['fecha'])
        i = horas['time'].index(momento.strftime('%Y-%m-%dT%H:00'))
        datos['clima'] = (f"Open-Meteo   ·   {horas['temperature_2m'][i]:.0f} °C"
                          f"   ·   Lluvia {horas['precipitation_probability'][i]:.0f}%")
    except Exception:
        pass
    return datos


class Vista:
    def __init__(self, w, conectar=True):
        self.w, self.online = w, conectar
        w.title('Cancha Lab  |  Fútbol')
        w.configure(bg=BG)
        w.geometry('1140x740')
        w.minsize(820, 540)
        if sys.platform == 'win32':
            w.iconbitmap(str(ROOT / 'windows/CanchaLab.ico'))
        self.cola, self.datos, self.eventos = Queue(), [], {}
        self.color, self.activo, self.cargando = 0, None, False
        self.turno = 0
        try:
            self.favs = set(json.loads(FAVORITOS.read_text('utf8')))
        except (OSError, ValueError):
            self.favs = set()
        nav = tk.Frame(w, bg=BG, padx=14, pady=12)
        nav.pack(fill='x')
        self.logo = tk.Label(nav, text='CANCHA LAB', font=('Segoe UI', 15, 'bold italic'), bg=BG)
        self.logo.pack(side='left', padx=(0, 14))
        self.tabs = [boton(nav, t, lambda i=i: self.modo(i)) for i,t in enumerate(MODOS)]
        for b in self.tabs:
            b.pack(side='left', padx=2)
        boton(nav, 'Tema', self.tema).pack(side='right')
        pie = tk.Frame(w, bg=BG, padx=12, pady=6)
        pie.pack(side='bottom', fill='x')
        self.estado = tk.Label(pie, bg=BG, fg=GREY, text='Conectando con ESPN…')
        self.estado.pack(side='left')
        boton(pie, 'Actualizar', self.cargar).pack(side='right')
        izq = tk.Frame(w, bg=PANEL, padx=10, pady=10)
        izq.pack(side='left', fill='y', padx=(14, 6))
        self.ligas = ttk.Combobox(izq, state='readonly', width=30,
            values=['Todas las competiciones']+[l['nombre'] for l in LIGAS.values()])
        self.ligas.pack(fill='x', pady=6)
        self.ligas.current(0)
        self.ligas.bind('<<ComboboxSelected>>', lambda _: self.filtrar())
        self.busca = tk.Entry(izq, bg=CARD, fg=WHITE, insertbackground=WHITE, relief='flat', font=('Segoe UI',11))
        self.buscar_label = tk.Label(izq,text='Buscar equipo',fg=GREY,bg=PANEL)
        self.busca.bind('<KeyRelease>', lambda _: self.filtrar())
        self.sim = tk.Frame(izq, bg=PANEL)
        self.equipos = []
        for t in ['Local', 'Visitante']:
            tk.Label(self.sim, text=t, bg=PANEL, fg=GREY).pack(anchor='w', pady=6)
            c = ttk.Combobox(self.sim, state='readonly')
            c.pack(fill='x')
            self.equipos.append(c)
        self.ajustes = {}
        for lado,etiqueta in [('h','Local'),('v','Visita')]:
            tk.Label(self.sim,text=etiqueta+' · Plantilla y táctica',bg=PANEL,fg=GREY).pack(anchor='w',pady=3)
            for pref,valores in [('l',['Sin ajuste','Titulares','Rotación parcial','Suplentes']),
                                 ('t',['Equilibrado','Atacar','Defender'])]:
                combo = ttk.Combobox(self.sim, state='readonly',values=valores)
                combo.pack(fill='x',pady=1)
                combo.current(0)
                self.ajustes[pref+lado] = combo
        self.neutral = tk.BooleanVar()
        tk.Checkbutton(self.sim, variable=self.neutral, text='Sede neutral', bg=PANEL, fg=WHITE,
                       selectcolor=CARD).pack(pady=8)
        boton(self.sim, 'Calcular pronóstico', self.simular).pack(fill='x')
        self.lista = tk.Listbox(izq, width=32, bg=PANEL, fg=WHITE, relief='flat', highlightthickness=0,
            font=('Segoe UI', 11), activestyle='none', exportselection=False, selectforeground=BG)
        self.lista.bind('<<ListboxSelect>>', self.elegir)
        self.panel = tk.Frame(w, bg=PANEL, padx=14, pady=10)
        self.panel.pack(fill='both', expand=True, padx=(6,14))
        self.save = boton(self.panel, '', self.guardar)
        self.save.pack(anchor='e')
        scroll = ttk.Scrollbar(self.panel)
        scroll.pack(side='right', fill='y')
        self.txt = t = tk.Text(self.panel, bg=PANEL, fg=WHITE, wrap='word', relief='flat', highlightthickness=0,
            font=('Segoe UI',11), padx=10, spacing1=4, spacing3=4, yscrollcommand=scroll.set, cursor='arrow')
        t.pack(fill='both', expand=True)
        scroll.config(command=t.yview)
        for tag,size,col in [('hero',19,WHITE), ('sub',10,GREY), ('ok',11,COLORES[2]), ('mal',11,COLORES[0]),
                             ('line',12,WHITE), ('head',11,WHITE)]:
            t.tag_configure(tag, foreground=col, font=('Segoe UI',size,'bold' if tag!='sub' else 'normal'),
                            spacing1=12 if tag=='head' else 5)
        self.cargando = conectar
        self.modo(0)
        self.cargando = False
        w.after(60,self.procesar)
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

    def cargar(self):
        if self.cargando:
            return
        self.cargando = True
        self.estado.config(text='Actualizando la jornada…')
        def terminar(res):
            self.cargando = False
            if isinstance(res,Exception):
                self.estado.config(text='Sin actualización · Comprueba Internet y vuelve a intentarlo')
            else:
                self.eventos,self.datos = res
                n = sum(v is not None for v in self.eventos.values())
                self.estado.config(text=f'ESPN   ·   {n}/{len(LIGAS)} competiciones   ·   Hora local {datetime.now():%H:%M:%S}')
                if self.tab!=4:
                    self.filtrar(True)
            if self.online:
                if hasattr(self,'timer'):
                    self.w.after_cancel(self.timer)
                self.timer = self.w.after(20000 if self.tab==1 else 90000,self.cargar)
        self.tarea(agenda,terminar)

    def tema(self):
        self.color = (self.color+1)%3
        accent = COLORES[self.color]
        self.logo.config(fg=accent)
        self.lista.config(selectbackground=accent)
        self.txt.tag_configure('head',foreground=accent)
        for i,b in enumerate(self.tabs):
            b.config(bg=accent if i==self.tab else CARD,fg=BG if i==self.tab else WHITE)

    def modo(self,i):
        self.tab = i
        self.color -= 1
        self.tema()
        self.sim.pack_forget()
        self.lista.pack_forget()
        if i==4:
            self.buscar_label.pack_forget()
            self.busca.pack_forget()
            self.sim.pack(fill='x')
            if not self.ligas.current():
                self.ligas.current(1)
        else:
            self.busca.pack_forget()
            self.buscar_label.pack(anchor='w')
            self.busca.pack(fill='x',ipady=6,pady=5)
            self.lista.pack(fill='both',expand=True)
        self.filtrar()
        if i==1 and self.online:
            self.cargar()

    def filtrar(self, mantener=False):
        k = ([None]+list(LIGAS))[self.ligas.current()]
        if self.tab==4:
            if not k:
                self.ligas.current(1)
                k = next(iter(LIGAS))
            for i,c in enumerate(self.equipos):
                c.config(values=LIGAS[k]['equipos'])
                c.current(i)
            self.simular()
            return
        q = self.busca.get().casefold().strip()
        self.filas = [p for p in self.datos if (not k or k==p['liga']) and
            q in (p['h']['nombre']+' '+p['a']['nombre']).casefold() and
            [p['fase']=='previo' or p['vivo'],p['vivo'],p['fase']=='final',p['clave'] in self.favs][self.tab]]
        if self.tab==2:
            self.filas.reverse()
        self.lista.delete(0,'end')
        pos = 0
        for j,p in enumerate(self.filas):
            if mantener and p['clave']==self.activo:
                pos = j
            medio = ' · ' if p['fase']=='previo' else f" {p['h']['marcador'] or '–'}:{p['a']['marcador'] or '–'} "
            self.lista.insert('end',fecha(p)[:5]+'   '+p['h']['nombre'][:11]+medio+p['a']['nombre'][:11])
        if self.filas:
            self.lista.selection_set(pos)
            self.lista.see(pos)
            self.elegir()
        else:
            self.turno += 1
            self.activo = None
            self.save.config(state='disabled',text='Guardar')
            self.iniciar()
            self.linea(MODOS[self.tab],'hero')
            self.linea('Consultando partidos…' if self.cargando else 'Sin partidos disponibles para esta selección.','sub')
            self.linea('Puedes elegir otra competición o comparar equipos en el simulador.')
            self.txt.config(state='disabled')

    def guardar(self):
        nuevos = self.favs ^ {self.activo}
        try:
            FAVORITOS.parent.mkdir(exist_ok=True)
            FAVORITOS.write_text(json.dumps(sorted(nuevos)),encoding='utf8')
        except OSError:
            return messagebox.showerror('Cancha Lab','No se pudo guardar en tu perfil.')
        self.favs = nuevos
        self.filtrar(True)

    def elegir(self,event=None):
        sel = self.lista.curselection()
        if sel:
            self.mostrar(self.filas[sel[0]])

    def simular(self):
        a,b = [c.get() for c in self.equipos]
        if a==b:
            return messagebox.showinfo('Simulador','Selecciona dos equipos distintos.')
        self.mostrar(dict(liga=list(LIGAS)[self.ligas.current()-1], fase='sim',clave=None,
            ajustes={k:c.current() for k,c in self.ajustes.items()},
            h=dict(nombre=a,catalogo=a),a=dict(nombre=b,catalogo=b),etiqueta='Simulación'))

    def iniciar(self):
        self.txt.config(state='normal')
        self.txt.delete('1.0','end')
        self.imagenes = []

    def linea(self,s,tag=''):
        self.txt.insert('end',str(s)+'\n',tag)

    def mostrar(self,p):
        self.turno += 1
        turno = self.turno
        refresco = self.online and self.activo and self.activo==p['clave'] and self.tab==getattr(self,'ultima',None)
        self.ultima = self.tab
        self.activo = p['clave']
        self.save.config(state='normal' if self.activo else 'disabled',
                         text='Quitar de guardados' if self.activo in self.favs else 'Guardar')
        def cabecera():
            self.iniciar()
            l = LIGAS[p['liga']]
            self.linea(l['nombre'].upper()+'    /    '+fecha(p),'head')
            for lado in ['h','a']:
                team = p[lado]
                escudo = l.get('escudos',{}).get(team.get('catalogo'))
                if escudo:
                    try:
                        with Image.open(ROOT/'dist/assets/escudos/mini'/escudo) as im:
                            im.thumbnail((42,42))
                            self.imagenes.append(ImageTk.PhotoImage(im))
                            self.txt.image_create('end', image=self.imagenes[-1],padx=6)
                    except OSError:
                        pass
                puntos = team.get('marcador') if p['fase'] not in ('sim','previo') else None
                self.linea(team['nombre']+('   '+str(puntos) if puntos is not None else ''),'hero')
            self.linea(p['etiqueta']+'    '+(' · '.join(filter(None,[(p.get('sede') or {}).get(k) for k in ('estadio','ciudad')]))),'sub')
            self.linea('Calculando…','sub')
            self.txt.config(state='disabled')
        if not refresco:
            cabecera()
        neutral = self.tab==4 and self.neutral.get()
        def resultado(r,detalle=None):
            if turno!=self.turno:
                return
            if refresco and detalle is None:
                self.tarea(lambda: resumen(p),lambda d: resultado(r,d or {}))
                return
            posicion = self.txt.index('@0,0') if refresco else '1.0'
            if refresco:
                cabecera()
            self.txt.config(state='normal')
            self.txt.delete('end-2l','end-1c')
            if isinstance(r,Exception):
                self.linea('No se pudo completar el cálculo. Intenta actualizar.')
            elif p['fase']=='final':
                self.linea('BALANCE DEL PRONÓSTICO','head')
                if not r.get('veredicto'):
                    self.linea('Sin pronóstico verificable previo al inicio.','sub')
                for v in r.get('veredicto',[]):
                    estado,tag = {True:('Acierto','ok'),False:('Fallo','mal'),None:('Pendiente','sub')}[v['acierto']]
                    self.linea(f"{estado}   ·   {v['tipo']}   /   {v['opcion']}",tag)
            elif r.get('pred'):
                self.pronostico(r)
            else:
                self.linea('Sin muestra para estos equipos.','sub')
            if isinstance(r,dict) and r.get('cuotas'):
                self.linea('MOMIOS DISPONIBLES','head')
                for m in r['cuotas'][:9]:
                    self.linea(f"{m['casa']}   ·   {m['nombre']}   {m['cuota']:.2f}")
            self.txt.config(state='disabled')
            if refresco:
                self.ficha(detalle,turno)
            self.txt.yview(posicion)
            if not refresco and self.online and p.get('id'):
                self.tarea(lambda: resumen(p),
                           lambda d: self.ficha(d,turno))
        self.tarea(lambda: analizar(p,self.eventos.get(p['liga']),neutral),resultado)

    def pronostico(self,r):
        a,e,b = r['porcentajes']
        v = r['pred']
        self.linea('PRONÓSTICO PREPARTIDO    /    90 MIN','head')
        self.linea(f'Local  {a}%      Empate  {e}%      Visita  {b}%','line')
        barra = tk.Canvas(self.txt,width=320,height=9,bg=CARD,highlightthickness=0)
        for x,n,color in [(0,a,COLORES[self.color]),(a,e,GREY),(a+e,b,'#8171fc')]:
            barra.create_rectangle(x*3.2,0,(x+n)*3.2,9,fill=color,outline='')
        self.txt.window_create('end',window=barra)
        self.linea('')
        self.linea(f'Marcador probable   {v[5]} – {v[6]}      ·      Goles esperados   {v[3]:.2f} / {v[4]:.2f}')
        self.linea(f'Más de 2.5 goles   {v[7]:.0%}      ·      Ambos anotan   {v[8]:.0%}')
        for k,x in zip(['8+ córners','3+ amarillas','1+ roja'],r['extras']):
            if x is not None:
                self.linea(f'{k}     {x:.0%}')
        self.linea('FORMA RECIENTE    /    LOCAL Y VISITA','head')
        self.linea('     /     '.join(r['forma'])+'      ·      V victoria, E empate, D derrota')
        self.linea('CARA A CARA','head')
        for d,a,b,x,y in r['historial']:
            self.linea(f'{d}     {a}   {x} – {y}   {b}')
        if not r['historial']:
            self.linea('Sin datos de este cruce.')
        self.linea('Base histórica hasta '+str(r['hasta'] or 'fecha desconocida')+'  ·  Estimaciones, sin garantía de resultado.','sub')

    def ficha(self,d,turno):
        if turno!=self.turno or isinstance(d,Exception):
            return
        self.txt.config(state='normal')
        if d.get('clima'):
            self.linea(d['clima'],'line')
        for arbitro in (d.get('gameInfo') or {}).get('officials',[]):
            if arbitro.get('displayName'):
                self.linea('Arbitraje   ·   '+arbitro['displayName'])
        teams = (d.get('boxscore') or {}).get('teams',[])
        if len(teams)==2:
            self.linea('ESTADÍSTICAS    /    LOCAL Y VISITA','head')
            stats = [{s['name']:s.get('displayValue') for s in t.get('statistics',[])}
                     for t in sorted(teams,key=lambda t:t.get('homeAway')!='home')]
            for k,n in [('possessionPct','Posesión'),('totalShots','Tiros'),('shotsOnTarget','A puerta'),
                        ('wonCorners','Córners'),('yellowCards','Amarillas'),('redCards','Rojas')]:
                if all(k in s for s in stats):
                    self.linea(f'{n}     {stats[0][k]}   /   {stats[1][k]}')
        for t in d.get('rosters') or []:
            self.linea(t['team']['displayName']+'   ·   '+str(t.get('formation') or ''),'head')
            for inicio in (True,False):
                nombres = [j['athlete']['displayName'] for j in t.get('roster',[]) if j.get('starter')==inicio and (j.get('athlete') or {}).get('displayName')]
                if nombres:
                    self.linea(('Titulares' if inicio else 'Banca')+'   /   '+', '.join(nombres))
        for e in d.get('keyEvents') or []:
            if e.get('text'):
                self.linea(e.get('clock',{}).get('displayValue','')+'  '+e['text'],'sub')
        self.txt.config(state='disabled')


if __name__=='__main__':
    if not getattr(sys,'frozen',False) or permitir_inicio((ROOT/'version.txt').read_text().strip(),lambda:None):
        ventana = tk.Tk()
        Vista(ventana)
        ventana.mainloop()
