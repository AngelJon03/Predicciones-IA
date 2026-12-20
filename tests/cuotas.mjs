import test from 'node:test';
import assert from 'node:assert/strict';
import {convertirMomio,mercadosESPN} from '../dist/cuotas.js';

test('pasa momios americanos a decimal y descarta precios inválidos',()=>{
  assert.equal(convertirMomio('+215'),3.15);
  assert.equal(convertirMomio('-125'),1.8);
  for(const valor of [undefined,null,'-',0,1.5])assert.equal(convertirMomio(valor),null);
});
test('conserva cada resultado y evita comparar totales de líneas diferentes',()=>{
  const datos=[{provider:{name:'DraftKings'},moneyline:{home:{open:{odds:'+150'},close:{odds:'+215'}}},
    total:{over:{open:{line:'o2.5',odds:'-150'},close:{line:'o3.5',odds:'+130'}}}}];
  const [local,total]=mercadosESPN(datos,'Fulham','Brentford');
  assert.equal(local.nombre,'Gana Fulham');
  assert.equal(local.apertura,2.5);
  assert.equal(total.nombre,'Más de 3.5 goles');
  assert.equal(total.apertura,null);
  assert.deepEqual(mercadosESPN(null,'Fulham','Brentford'),[]);
});

import {revisarMercado,revisarESPN} from '../dist/cuotas.js';
test('radar separa margen anómalo, discrepancia y falta de datos',()=>{
  const nombres=['Local','Empate','Visita'];
  const revisar=q=>revisarMercado(q,[.7,.2,.1],nombres);
  assert.equal(revisar([2,4,4]).estado,'Diferencia alta');
  assert.equal(revisar([4,4,4]).estado,'Margen inusual');
  assert.equal(revisar([2,2,2]).estado,'Margen inusual');
  assert.equal(revisar([2,4,4]).filas[0].casa,50);
  for(const x of [undefined,NaN,-1,1,null,'2',Infinity])assert.equal(revisar([x,2,3]).filas.length,0);
  for(const x of [[120],'0x100','3e2',101.2])assert.equal(convertirMomio(x),null);
  assert.equal(revisarMercado([2,2],null,['Sí','No']).estado,'Solo mercado');
});
test('ESPN no completa una terna con otra casa ni cruza líneas de goles',()=>{
  const a={provider:{name:'A'},homeTeamOdds:{moneyLine:120},drawOdds:{moneyLine:220}};
  const b={provider:{name:'B'},awayTeamOdds:{moneyLine:150}};
  assert.deepEqual(revisarESPN([a,b],[]).map(r=>r.filas.length),[0,0]);
  const total={over:{close:{line:'o2.5',odds:-115}},under:{close:{line:'u3.5',odds:-110}}};
  assert.equal(revisarESPN([{...a,...b,total}],[])[1].filas.length,0);
  total.under.close.line='u2.5';
  assert.deepEqual(revisarESPN([{...a,...b,total}],[.4,.3,.3,0,0,0,0,.6]).map(r=>r.filas.length),[3,2]);
});
