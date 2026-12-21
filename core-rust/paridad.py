"""Compara Python con el artefacto que realmente carga el navegador."""
import json, subprocess, sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import predicciones as p
casos=[('reparto',[x]) for x in [0,.08,1,2.9,8]]
casos += [('desde_tasas',[x,y]) for x,y in [(1,1),(.08,8),(3.6,.25)]]
casos += [('analizar',[[8,23,4,.8,1,1.09],[7,8,18,-.6,.83,.92],[4,1,0],n]) for n in (True,False)]
casos += [('analizar',[[0,0,0,0,1,1]]*2+[[0,0,0]] )]
js="""import * as m from './dist/modelo/predicciones.js';import fs from 'node:fs';
if(m.motor!=='rust')throw Error(m.motor);
console.log(JSON.stringify(JSON.parse(fs.readFileSync(0)).map(([k,a])=>m[k](...a))))"""
r=json.loads(subprocess.check_output(['node','--input-type=module','-e',js],input=json.dumps(casos).encode()))
for (k,a),fila in zip(casos,r,strict=True):
    for x,y in zip(getattr(p,k)(*a),fila,strict=True):
        assert abs(x-y)<=1e-9,(k,x,y)
print(len(r),'casos WASM correctos')
