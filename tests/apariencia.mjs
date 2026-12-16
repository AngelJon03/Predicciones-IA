import {test} from 'node:test';
import assert from 'node:assert/strict';
import {desglose} from '../dist/escenarios.js';
import {desde_tasas} from '../dist/modelo/predicciones.js';
for(const [a,b] of [[0.08,.18],[1,2.3],[8,8]]){
  test('Distribución de goles '+a+' / '+b,()=>{
    const pred=desde_tasas(a,b);
    const {totales}=desglose(pred,[],'A','B');
    assert.equal(totales.length,6);
    const suma=filas=>filas.reduce((s,[,p])=>s+p,0);
    assert.ok(Math.abs(suma(totales)-1)<1e-10);
    assert.ok(Math.abs(suma(totales.slice(3))-pred[7])<1e-10);
  });
}
