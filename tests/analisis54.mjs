import test from 'node:test';
import assert from 'node:assert/strict';
import {rendimiento} from '../dist/aporte.js';
import {individuales} from '../dist/individual.js';
import {disciplina} from '../dist/disciplina.js';
import {revisarESPN} from '../dist/cuotas.js';
import {contextoCarga} from '../dist/carga.js';
const once=Array.from({length:11},(_,i)=>({id:String(i),nombre:'J'+i,valores:[i===0?1:0,null],tarjeta:0}));
const equipo={once:'confirmado',jugadores:once};
test('Suavizado, datos faltantes y restricción a onces confirmados',()=>{
  const datos=individuales(equipo,[once,once,once]);
  assert.equal(datos.length,11);
  assert.equal(datos[0].cifras[0].ok,3);
  assert.ok(datos[0].cifras[0].p<1);
  assert.equal(datos[0].cifras[1],null);
  assert.equal(datos[0].cifras[2].ok,0);
  assert.equal(individuales({...equipo,once:'publicado'},[once,once,once]).length,0);
  assert.equal(individuales(equipo,[once])[0].cifras[0],null);
});
test('Una tarjeta no observada no se transforma en cero',()=>{
  const leer=value=>rendimiento({stats:[{name:'redCards',value}]}).tarjeta;
  assert.equal(leer(0),null);assert.equal(leer(1),1);
});
test('No cruza árbitros, competiciones ni eventos del mismo día o posteriores',()=>{
  const datos=[['premier','2026-01-01','S Hooper',4,0,'E0'],['premier','2026-01-02','Simon Hooper',10,2,'5'],
    ['otra','2026-01-01','Simon Hooper',7,1,'3'],['premier','2026-01-01','Simon Hooper',9,0,'4']];
  const r=disciplina(datos,'premier','2026-01-02','4','Simon Hooper');
  assert.match(r[0],/1 PJ · 4.00/);
  assert.ok(disciplina(datos,'premier','2026-01-02','4',null).includes('Sin historial personal verificado'));
});
test('Momios comparables y retorno neto sin mezclar casas o líneas',()=>{
  const par=(a,b)=>({open:{odds:a},close:{odds:b}});
  const dato={provider:{name:'A'},moneyline:{home:par(120,100),draw:par(240,220),away:par(300,310)}};
  const r=revisarESPN([dato],[.6,.2,.2])[0].precios[0];
  assert.ok(r.valor&&r.cambio<0&&Math.abs(r.ev-20)<1e-8);
  delete dato.moneyline.away;
  assert.deepEqual(revisarESPN([dato],[.6,.2,.2])[0].precios,[]);
});
test('Viaje, calor y altura con cobertura parcial y partido intermedio',()=>{
  const a={horas:60,catorce:4,km:1200},b={horas:120,catorce:2,km:0};
  const r=contextoCarga([a,b],{altitud:2100,sensacion:33,viento:30});
  assert.match(r[0],/1200 km/);assert.match(r[1],/Visita · 60/);assert.match(r[2],/calor.*altitud.*viento/);
  assert.deepEqual(contextoCarga([{...a,intermedio:true},b]),[]);
  assert.deepEqual(contextoCarga([null,null]),[]);
});
