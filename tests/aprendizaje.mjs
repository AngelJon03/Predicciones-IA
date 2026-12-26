import test from 'node:test';
import assert from 'node:assert/strict';
import {variables,estimar} from '../dist/aprendizaje.js';
import {contraste,crearContraste} from '../dist/contraste.js';
import {desde_tasas} from '../dist/modelo/predicciones.js';
const p=desde_tasas(2,1),fecha='2026-07-01';
test('Coeficientes nulos reproducen la base',()=>{
  const x=variables(p,crearContraste().comparar('A','B',fecha,p));
  estimar(x,x[0].map(()=>0)).forEach((v,i)=>assert.ok(Math.abs(v-p[i])<1e-9));
});
test('Forma cerrada por fecha y limitada a cinco partidos',()=>{
  const e=crearContraste(),leer=()=>e.comparar('A','B',fecha,p).forma;
  e.registrar([fecha,'A','B',6,0],p);
  assert.deepEqual(leer(),[0,0]);
  e.cerrar();
  assert.deepEqual(leer(),[.4,.4]);
  for(let i=0;i<5;i++){e.registrar([fecha,'A','B',0,0],p);e.cerrar();}
  assert.deepEqual(leer(),[0,0]);
});
test('Aprendizaje solo después del entrenamiento y con localía',()=>{
  const l={partidos:[['2026-01-01','A','B',1,0]]};
  const ver=(f,n=false)=>contraste(l,'A','B',f,p,n);
  assert.equal(ver('2026-06-30').ml,null);
  assert.equal(ver(fecha,true).ml,null);
  const datos=ver(fecha);
  assert.equal(datos.filas.length,5);
  assert.ok(Math.abs(datos.filas[4][1].reduce((a,b)=>a+b)-1)<1e-9);
});
