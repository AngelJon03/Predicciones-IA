import test from 'node:test';
import assert from 'node:assert/strict';
import {aprender,balance,completar,registros} from '../dist/archivo-oficial.js';
import {desde_tasas} from '../dist/modelo/predicciones.js';
const clave='liga:1:2:3',partido={liga:{id:'liga'},id:'1',h:{id:'2',nombre:'A'},a:{id:'3',nombre:'B'},
  vigente:true,fase:'final',fecha:new Date(2000),final90:[0,0]};
const nuevo=()=>({[clave]:{clave,creado:1000,inicio:2000,pred:desde_tasas(1,1)}});
test('El cierre es único e inmutable, incluso en cero',()=>{
  const libro=nuevo();
  assert.ok(completar(libro,partido,3000));
  assert.equal(completar(libro,{...partido,final90:[2,1]},4000),false);
  const b=balance(registros(libro));
  assert.equal(b.lista.length,1);
  assert.equal(b.lista[0].real,'0–0');
  assert.equal(b.tasas[1].ok,1);
  assert.equal(b.tasas[2].ok,1);
  assert.equal(balance(registros(libro),'otra').lista.length,0);
  assert.equal(balance(registros(libro),'',7).lista.length,0);
});
test('Excluye prórroga sin final90, horarios distintos, datos caducados y equipos invertidos',()=>{
  for(const cambio of [{fecha:new Date(2100)},{final90:null},{vigente:false},{fase:'juego'},{h:partido.a,a:partido.h},{final90:[-1,2]}]){
    const libro=nuevo();
    assert.equal(completar(libro,{...partido,...cambio},3000),false);
    assert.equal(balance(registros(libro)).sinVerificar,1);
  }
  const libro=nuevo();
  libro[clave].creado=2000;
  assert.equal(registros(libro).length,0);
});
test('Los ensayos aprenden solo de finales ya conocidos y pasan de global a liga',()=>{
  const r=nuevo()[clave];
  const cierre={...r,final:true,liga:'liga',final90:[1,1],confirmado:3000};
  const previa={...r,creado:4000,inicio:5000};
  const datos=Array(29).fill(cierre);
  assert.equal(aprender([...datos,{...cierre,confirmado:4000}],previa),null);
  assert.equal(aprender([...datos,{...cierre,liga:'otra'}],previa).origen,'Global');
  const q=aprender([...datos,cierre,{...cierre,liga:'otra'}],previa);
  assert.equal(q.n,30);
  assert.equal(q.origen,'Liga');
  assert.ok(q.p[1]>r.pred[1]);
  assert.ok(Math.abs(q.p[0]+q.p[1]+q.p[2]-1)<1e-9);
});
test('La comparación no inventa ensayos para las capturas anteriores',()=>{
  const libro=nuevo();
  completar(libro,partido,3000);
  assert.match(balance(registros(libro)).comparacion,/Sin finales/);
  libro[clave].ensayo={p:[.1,.8,.1,.1,.1],n:30,origen:'Liga'};
  assert.match(balance(registros(libro)).comparacion,/Brier 1X2 · 1 partido/);
});
