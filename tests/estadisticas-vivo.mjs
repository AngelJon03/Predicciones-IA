import test from 'node:test';
import assert from 'node:assert/strict';
import {ladoMayor} from '../dist/directo.js';

test('Levante–Alavés: compara cada fila por separado, incluidas tarjetas y posesión',()=>{
  const filas=[[2,2],[3,1],[0,1],[14,8],[4,3],[43,57]];
  assert.deepEqual(filas.map(([a,b])=>ladoMayor(a,b)),[null,'local','visita','local','local','visita']);
});
test('acepta decimales y porcentajes, nunca convierte ausencias en cero',()=>{
  assert.equal(ladoMayor(' 50,2 %','49.8%'),'local');
  assert.equal(ladoMayor('9','10'),'visita');
  assert.equal(ladoMayor('50%','50,0'),null);
  for(const dato of ['—','',null,undefined,'N/D','1/2',' ']){
    assert.equal(ladoMayor(dato,5),null);
    assert.equal(ladoMayor(5,dato),null);
  }
});
