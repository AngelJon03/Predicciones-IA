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
for i in (0,1,2,3,4):
    w.geometry('820x540' if i%2 else '1140x740')
    v.modo(i)
    w.after(800,w.quit)
    w.mainloop()
    assert not errores,errores
    if i in (0,1,4):
        assert 'Ambos anotan' in v.txt.get('1.0','end'),v.txt.get('1.0','end')
w.destroy()
