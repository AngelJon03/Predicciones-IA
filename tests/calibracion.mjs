import test from 'node:test';
import assert from 'node:assert/strict';
import {balance} from '../dist/archivo-oficial.js';
const final={liga:'a',clave:'a:1:2:3',inicio:2000,confirmado:3000,final:true,final90:[0,0],pred:[.6,.3,.1,1,1,1,0,.3,.2]};
test('Un 0–0 conserva las selecciones negativas y el fallo del favorito',()=>{
  const b=balance([final]);
  assert.deepEqual(b.lista[0].decisiones.map(d=>d.estado),['Fallo','Acierto','Acierto']);
  assert.deepEqual(b.calibracion.map(g=>g.filas[0].media),[.6,.7,.8]);
  assert.deepEqual(b.calibracion.map(g=>g.filas[0].intervalo),['0–79 %','21–100 %','21–100 %']);
});
test('Sin ventaja se excluye la decisión, incluso si hay un marcador exacto',()=>{
  const b=balance([{...final,pred:[.4,.4,.2,1,1,0,0,.5,.5]}]);
  assert.ok(b.calibracion.every(g=>!g.filas.length));
  assert.equal(b.tasas[3].ok,1);
});
test('Respeta torneo, ventana y momento de verificación',()=>{
  const b=balance([final,{...final,liga:'b'},{...final,confirmado:5000},{...final,final:false}],'a',1,4000);
  assert.equal(b.calibracion[0].filas[0].n,1);
  assert.equal(balance([final],'a',1,90000000).calibracion[0].filas.length,0);
});
test('Ordena tramos y calcula aciertos sobre decisiones reales',()=>{
  const b=balance([final,{...final,final90:[1,0]},{...final,pred:[.5,.3,.2,1,1,1,0,.3,.2]}]);
  assert.deepEqual(b.calibracion[0].filas.map(f=>[f.n,f.tasa]),[[1,0],[2,.5]]);
});
