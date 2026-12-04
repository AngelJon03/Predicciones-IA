import test from 'node:test';
import assert from 'node:assert/strict';
import {jugadorFicha,lineasTitulares,cambiosESPN} from '../dist/alineaciones.js';
import {textoCuentaRegresiva} from '../dist/cuenta-regresiva.js';

test('ordena los onces con numeración publicada y agrupa los puestos con formación desconocida',()=>{
  const jugadores=Array.from({length:11},(_,i)=>jugadorFicha({athlete:{displayName:'Jugador '+(i+1)},
    formationPlace:String(i+1),position:{name:i===0?'Goalkeeper':'Defender'}})).reverse();
  const casa=lineasTitulares('4-2-3-1',jugadores);
  assert.deepEqual(casa.lineas.map(l=>l.jugadores.length),[1,4,2,3,1]);
  assert.deepEqual(casa.lineas[1].jugadores.map(j=>j.puesto),[3,6,5,2]);
  assert.deepEqual(lineasTitulares('3-4-2-1',jugadores).lineas.map(l=>l.jugadores.length),[1,3,4,2,1]);
  assert.deepEqual(lineasTitulares('3-4-3',jugadores).lineas.map(l=>l.jugadores.length),[1,3,4,3]);
  assert.equal(lineasTitulares('5-3-2',jugadores).ubicacion,'posiciones');
  assert.equal(lineasTitulares(null,jugadores.map(j=>({...j,rol:null}))).ubicacion,'sin-posiciones');
});

test('traduce sustituciones con minuto y conserva únicamente el motivo explícito de lesión',()=>{
  const evento={id:'a',type:{type:'substitution'},team:{id:'1',displayName:'Local'},clock:{displayValue:"72'",value:4320},
    text:'Alex replaces Pat because of an injury.',participants:[{athlete:{displayName:'Alex'}},{athlete:{displayName:'Pat'}}]};
  const c=cambiosESPN({keyEvents:[evento,evento,{...evento,id:'b',team:{id:'99'}}]},
    {competitors:[{id:'1'},{id:'2'}]});
  assert.deepEqual(c,[{equipo:'Local',entra:'Alex',sale:'Pat',minuto:"72'",lesion:true,segundos:4320}]);
});

test('la cuenta conserva los días y llega a cero sin afirmar que empezó',()=>{
  assert.equal(textoCuentaRegresiva(90061000,0),'Faltan 1 d 01:01:01');
  assert.equal(textoCuentaRegresiva(1,1),'Hora programada alcanzada · esperando estado oficial');
  assert.equal(textoCuentaRegresiva(NaN),'');
});
