import test from 'node:test';
import assert from 'node:assert/strict';
import {centro} from '../dist/centro.js';
import {desde_tasas} from '../dist/modelo/predicciones.js';
import {rotacion} from '../dist/rotaciones.js';

const pred=Object.freeze(desde_tasas(2,1)),inicio='2027-01-01T01:00:00Z',ahora=Date.parse(inicio)-1000;
// Historias sintéticas con titulares identificados por ID, no por nombre.
function informe(cambios,once='confirmado',n=5){
  const jugadores=Array.from({length:11},(_,i)=>({id:String(i+1),nombre:'J'+i}));
  const actuales=jugadores.map((j,i)=>i<cambios?{...j,id:String(100+i)}:j);
  return rotacion({jugadores:actuales,once},Array(n).fill(jugadores));
}
const leer=(a,b)=>centro(pred,[a,b],inicio,ahora);
test('Faltan confirmaciones, historial o titulares habituales',()=>{
  for(const caso of [informe(4,'publicado'),informe(5,'pendiente'),informe(6,'confirmado',2),{...informe(8),habituales:7}]){
    assert.equal(leer(caso,informe(7)).cambia,false);
  }
});
test('Los umbrales de rotación reutilizan las tasas y conservan la previa',()=>{
  const r=leer(informe(3),informe(6)),q=desde_tasas(1.86,.83);
  assert.equal(r.cambia,true);
  assert.deepEqual(r.filas.map(f=>f.p),[q[0],q[1],q[2],q[7],q[8]]);
  assert.deepEqual(leer(informe(3),informe(6)),r);
  assert.equal(leer(informe(2),informe(0)).cambia,false);
  assert.equal(pred[3],2);
});
test('Se cierra al inicio y una fecha desconocida nunca habilita el ajuste',()=>{
  for(const fecha of [inicio,''])assert.equal(centro(pred,[informe(7),informe(5)],fecha,Date.parse(inicio)).cambia,false);
});
test('Invertir equipos conserva la dirección del ajuste',()=>{
  const r=leer(informe(0),informe(5));
  assert.equal(r.goles,'2.00 / 0.93');
  assert.ok(r.filas[0].p>pred[0]&&r.filas[2].p<pred[2]);
  assert.ok(Math.abs(r.filas.slice(0,3).reduce((s,f)=>s+f.p,0)-1)<1e-9);
});
