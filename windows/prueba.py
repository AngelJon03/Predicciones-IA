from escritorio import Vista, tk, motor, LIGAS
from datetime import datetime, timezone

for k,l in LIGAS.items():
    a,b = l['equipos'][:2]
    r = motor(partido=dict(liga=k,h=dict(catalogo=a),a=dict(catalogo=b)))
    assert sum(r['porcentajes'])==100, k
    print(k,r['porcentajes'])
w=tk.Tk()
errores=[]
w.report_callback_exception=lambda *args: errores.append(args)
v=Vista(w,False)
now=datetime.now(timezone.utc).isoformat()
equipos=[dict(team=dict(id=i),homeAway=s,score='1') for i,s in [(359,'home'),(363,'away')]]
def evento(i,state):
    return dict(id=i,date=now,competitions=[dict(competitors=equipos,status=dict(type=dict(state=state)))])
v.datos=motor(eventos={'premier':[evento(1,'pre'),evento(2,'in'),evento(3,'post')]})
assert len(v.datos)==3
# La navegación por clave debe pausar la rotación incluso con un marcador de cero.
assert v.marcador({'h':{'marcador':0},'a':{'marcador':None}})=='0 - –'
v.portada='premier'
final=v.recientes()[0]
v.elegir_final(final['clave'])
assert not v.rotando and v.recientes()[v.indice]['clave']==final['clave']

def esperar(ms=320):
    w.after(ms,w.quit)
    w.mainloop()
    assert not errores,errores

# Los eventos globales llegan también a Pronósticos y se cierran de uno en uno.
v.modo(0)
partido=next(p for p in v.datos if p['vivo'])
antes={partido['clave']:partido['lectura']}
equipos[0]['score']='2'
jugada=evento(2,'in')
jugada['competitions'][0]['details']=[dict(redCard=True,team=dict(id=363),clock=dict(displayValue="51'"))]
avisos=motor(eventos={'premier':[jugada]},anteriores=antes)[0]['avisos']
v.notificar([dict(e,partido=partido) for e in avisos])
esperar()
assert v.actual_aviso['tipo']=='gol'
v.ocultar_aviso()
esperar()
assert v.actual_aviso['tipo']=='roja'
v.ocultar_aviso()
equipos[0]['score']='1'

for ancho,alto in [(820,540),(1210,800)]:
    w.geometry(f'{ancho}x{alto}')
    v.modo(-1)
    v.portada='premier'
    esperar()
    assert v.acciones
    for i in range(5):
        v.modo(i)
        esperar()
        if i==4:
            v.simular()
        elif i==3:
            continue
        else:
            v.abrir(v.datos[[0,1,2][i]])
        for _ in range(15):
            esperar(160)
            if v.resultado is not None:
                break
        assert v.resultado is not None
        if i!=2:
            assert len(v.resultado['pred'])==9
            assert len(v.resultado['escenarios']['marcadores'])==6
            v.scroll(820)
            esperar(120)
        if i==0:
            # Abrir los tres paneles sobre el mismo partido previo y validar el JSON del motor.
            informe=v.resultado['informe']
            assert len(informe['sedes'])==2
            assert all(sum(fila['valores'])==100 for fila in informe['rangos'])
            assert bool(informe['explicacion'])==(informe['conjunta'] is not None)
            for clave in ('ver_sede','ver_rangos','ver_ejemplos'):
                v.cambiar(clave,True)
            esperar()
        for j in (0,1,2):
            v.cambiar('seccion',j)
            v.scroll(250)
            esperar(100)
        v.volver()
        esperar(100)
for indice in range(8):
    v.cambiar('color',indice)
    v.cambiar('compacta',indice%2==1)
    v.modo(0)
    esperar(150)
    assert v.acciones
v.modo(4)
v.simular()
esperar(950)
v.scroll(1150)
v.cambiar('grafica',1)
esperar(500)
assert len(v.resultado['escenarios']['totales'])==6
w.destroy()

# La agenda debe usar la misma referencia prepartido que la web incluso en vivo.
fichas=motor(lote=v.datos[:2])
for p in v.datos[:2]:
    fila=fichas[p['clave']]
    assert len(fila['forma'])==2 and len(fila['mercados'])==2
    assert sum(fila['porcentajes'])==100
    assert ('No' in fila['mercados'][1]['texto'])==(fila['pred'][8]<.4995)

# La misma consulta debe coincidir en la agenda y en los avisos del cliente.
from escritorio import filtro_partido
ejemplo=dict(liga='liga-mx-femenil',h=dict(nombre='Guadalajara'),a=dict(nombre='Monterrey'))
assert filtro_partido('Ráyados vs. Chivas femenil')(ejemplo)
assert not filtro_partido('Chivas Pachuca')(ejemplo)
