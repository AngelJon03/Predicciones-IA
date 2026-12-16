import {test} from 'node:test';
import assert from 'node:assert/strict';
import {desglose} from '../dist/escenarios.js';
import {desde_tasas} from '../dist/modelo/predicciones.js';
for(const [a,b] of [[.08,.08],[1,1],[1.4,2.3],[8,8],[0.4,5]]){
  test('Probabilidades a 90 minutos '+a+' / '+b,()=>{
    const pred=desde_tasas(a,b),r=desglose(pred,[],'H','A');
    assert.equal(r.marcadores[0][0],pred[5]+' – '+pred[6]);
    assert.ok(Math.abs(r.marcadores.reduce((s,f)=>s+f[1],0)-1)<1e-10);
    assert.equal(new Set(r.marcadores.map(f=>f[0])).size,6);
    for(const [i,j] of [2,0,1].entries())assert.ok(Math.abs(r.doble[i][1]+pred[j]-1)<1e-10);
    assert.ok(Math.abs(r.cero[0][1]-Math.exp(-b))<1e-9);
    assert.ok(Math.abs(r.cero[1][1]-Math.exp(-a))<1e-9);
    assert.deepEqual(r.forma,[[],[]]);
  });
}
test('Forma por equipo, sin rellenar partidos ni repetir muestras',()=>{
  const filas=Array.from({length:21},(_,i)=>[i,'H','B',1,0]);
  filas.push([22,'A','H',2,1],[23,'H','A',1,1]);
  const [local,visita]=desglose(desde_tasas(1,1),filas,'H','A').forma;
  assert.deepEqual(local.map(r=>r.n),[5,10,20]);
  assert.deepEqual(visita,[{n:2,v:1,e:1,d:0,gf:3,gc:2,puntos:2}]);
  assert.equal(local[0].puntos,2);
});
