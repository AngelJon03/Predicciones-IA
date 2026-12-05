import test from 'node:test';
import assert from 'node:assert/strict';
import {medirTendencia} from '../dist/tendencias.js';

test('limita por resultados de liga y cuenta ausentes, ceros y registros duplicados correctamente',()=>{
  const partidos=Array.from({length:121},(_,i)=>['2026-01-01','L'+i,'V',1,i===0?1:2]);
  const liga={partidos};
  assert.equal(medirTendencia(liga,'empate').hay,0);
  assert.equal(medirTendencia(liga,'goles').hay,120);
  assert.equal(medirTendencia(liga,'ambos').total,120);
  const dato=(i,n)=>[...partidos[i].slice(0,3),n,null,null];
  const extra={partidos:[dato(0,10),dato(2,0),dato(3,10),dato(3,10),dato(4,2),dato(4,11)]};
  const {hay,total}=medirTendencia(liga,'corners',extra);
  assert.deepEqual([hay,total],[1,2]);
  assert.equal(medirTendencia(liga,'rojas',extra).fraccion,null);
});
