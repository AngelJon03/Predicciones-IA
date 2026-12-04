import test from 'node:test';
import assert from 'node:assert/strict';
import {clavePronostico,normalizarPronostico} from '../dist/pronostico-personal.js';
import {recomendacionesLigas} from '../dist/recomendaciones.js';

test('conserva el cero, los medios goles y un pronóstico de un equipo',()=>{
  assert.deepEqual(normalizarPronostico({local:'0',visita:'2',linea:'1.5',sentido:'mas',alcance:'visita',nota:'  Un gol antes del descanso.  '}),
    {local:0,visita:2,linea:1.5,sentido:'mas',alcance:'visita',nota:'Un gol antes del descanso.'});
  assert.throws(()=>normalizarPronostico({local:'2'}));
  assert.throws(()=>normalizarPronostico({linea:'1.6'}));
  assert.throws(()=>normalizarPronostico({local:' ',visita:'0'}));
  assert.equal(normalizarPronostico({nota:'x'.repeat(540)}).nota.length,500);
});

test('aísla escenarios y partidos de fechas o competiciones distintas',()=>{
  const claves=[clavePronostico('laliga','A','B',123),clavePronostico('laliga','A','B',124),
    clavePronostico('laliga','A','B'),clavePronostico('liga-f','A','B',123)];
  assert.equal(new Set(claves).size,4);
});

test('sugiere competiciones con muestra suficiente y sin repetir ligas',()=>{
  const liga=(id,h,v,n=120)=>({id,nombre:id,partidos:Array.from({length:n},()=>['2026-12-01','A','B',h,v])});
  const list=recomendacionesLigas([liga('liga-mx',1,2),liga('goles',5,1),liga('empates',2,2),liga('muestra-corta',30,30,2)]);
  assert.deepEqual(list.map(r=>r.id),['liga-mx','goles','empates']);
  assert.match(list[2].dato,/100 %/);
});
