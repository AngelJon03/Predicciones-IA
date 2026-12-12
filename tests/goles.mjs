import {test} from 'node:test';
import assert from 'node:assert/strict';
import {golesPartido} from '../dist/goles.js';

const base={scoringPlay:true,team:{id:'10'},clock:{displayValue:"45+2'",value:2810},
  athletesInvolved:[{displayName:'Ana'},{displayName:'Eva'}]};

test('conserva el añadido y la asistencia, excluye la tanda y los duplicados',()=>{
  const goles=golesPartido([base,base,{...base,shootout:true,clock:{value:8000}}]);
  assert.deepEqual(goles,[{autor:'Ana',asistencia:'Eva',equipo:'10',clase:'Gol normal',minuto:"45+2'"}]);
});

test('atribuye el autogol al beneficiario de ESPN y distingue el penal',()=>{
  const [gol]=golesPartido([{...base,ownGoal:true,athletesInvolved:[{displayName:'Ana',team:{id:'20'}}]}]);
  assert.equal(gol.equipo,'10');
  assert.equal(gol.clase,'Autogol');
  assert.equal(gol.asistencia,null);
  assert.equal(golesPartido([{...base,penaltyKick:true}])[0].clase,'Penal');
});

test('lee los participantes de la ficha cuando falta el detalle en la jornada',()=>{
  const [gol]=golesPartido([{...base,athletesInvolved:undefined,participants:base.athletesInvolved.map(athlete=>({athlete}))}]);
  assert.equal(gol.asistencia,'Eva');
});
