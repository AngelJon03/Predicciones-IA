// Regresión compartida con el motor de Windows. Ejecutar con node --test tests/margenes.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import {margenes} from '../dist/partidos.js';
import {desde_tasas} from '../dist/modelo/predicciones.js';
for(const tasas of [[0,0],[0,2],[3.7,.5],[.6,4],[1.1,1.1]]){
  test('Margen y 1X2 coinciden para '+tasas,()=>{
    const pred=desde_tasas(...tasas), grupos=margenes(pred);
    const [a,b,c,d,e]=grupos.map(g=>g.p);
    [a+b,c,d+e].forEach((p,i)=>assert.ok(Math.abs(p-pred[i])<1e-9));
    grupos.forEach(({ejemplos,p},i)=>{
      assert.equal(ejemplos.length>0,p>0);
      assert.ok(ejemplos.length<=3);
      ejemplos.forEach((m,j)=>{
        const [h,v]=m.resultado.split('–').map(Number);
        assert.equal(Math.min(4,Math.max(0,2+v-h)),i);
        assert.ok(m.p<=p && (!j||ejemplos[j-1].p>=m.p));
      });
    });
  });
}
