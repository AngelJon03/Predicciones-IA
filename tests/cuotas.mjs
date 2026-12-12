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
