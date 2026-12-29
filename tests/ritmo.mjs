import test from 'node:test';
import assert from 'node:assert/strict';
import {curvas,simbolo} from '../dist/ritmo.js';
import {leerMomento} from '../dist/momento.js';

test('Ritmo en vivo sin extrapolación ni picos artificiales',()=>{
  const bloques=[[2,1],[0,1],[99,99]];
  const [local,visita]=curvas(bloques,8);
  assert.ok(local.every(([x,y])=>x<=100*8/15+1e-9&&y>=5&&y<=50));
  assert.equal(local[10][1],5);
  assert.equal(visita[10][1],72.5);
  assert.ok(local[1][1]>45.5);
  assert.deepEqual(curvas([[0,0]],5),[]);
  assert.deepEqual(curvas(bloques,NaN),[]);
});

test('El relato distingue lesión de pausa y falta de tiro',()=>{
  const competitors=['home','away'].map((homeAway,i)=>({homeAway,team:{id:String(i+1)}}));
  const accion=text=>leerMomento({keyEvents:[{text,type:{type:'start-delay'},clock:{value:60,displayValue:"1'"}}]},{competitors}).acciones[0];
  assert.equal(accion('Delay in match').icono,'juego');
  assert.equal(accion('Delay due to injury').icono,'lesion');
  assert.equal(simbolo('foul'),'silbato');
  assert.equal(simbolo('shot-on-target'),'tiro');
});
