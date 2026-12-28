// Node 24. Muestras sintéticas con identificadores estables.
import assert from 'node:assert/strict';
import test from 'node:test';
import {aporte,rendimiento} from '../dist/aporte.js';
import {extraerParte} from '../dist/parte.js';
const jugador=(id,g)=>({id,nombre:'Alex',valores:[g,1,2,0]});
const once=[jugador('8',1),jugador('9',0)];
const equipo={jugadores:[once[1]],suplentes:[once[0]]};
test('No usa apellidos, no duplica asistencias y distingue banca de baja',()=>{
  const r=aporte(equipo,[once,once,once],true);
  assert.equal(r.filas.length,2);
  assert.equal(r.filas[0].estado,'Banca');
  assert.equal(r.filas[1].estado,'Titular');
  assert.ok(r.resumen.at(-1).includes('3 de 3'));
  assert.equal(r.filas[0].baja,false);
});
test('No estima ausencias con once pendiente o incompleto',()=>{
  const r=aporte(equipo,[once,once,once],false);
  assert.deepEqual(r.resumen,[]);
  assert.ok(r.filas.every(f=>f.estado==='Pendiente'));
  assert.deepEqual(aporte(equipo,[once],true).resumen,[]);
});
test('Lesión, duda y sanción se vinculan por ID del mismo club',()=>{
  const c={id:'1',competitors:[{team:{id:'5'}},{team:{id:'6'}}]};
  const ficha={header:{id:'1',competitions:[c]},injuries:[{team:{id:'5'},injuries:
    ['Injured','Doubtful','Suspended','Out'].map((status,i)=>({athlete:{id:String(8+i),displayName:'J'+i},status}))}]};
  const equipos=extraerParte(ficha,'1').porEquipo;
  assert.deepEqual(equipos.get('6').partes,[]);
  const r=aporte(equipos.get('5'),[once,once,once],false);
  assert.equal(r.filas[0].estado,'Lesión reportada');
  assert.equal(r.filas[1].estado,'En duda');
  assert.equal(r.filas[1].baja,false);
  assert.equal(new Map(equipos.get('5').partes).get('10'),'Sanción');
  assert.equal(new Map(equipos.get('5').partes).get('11'),'Baja reportada');
});
test('Un dato ausente no se convierte en cero ni permite calcular porcentajes parciales',()=>{
  const r=aporte(equipo,[once,once,[jugador('8',null),once[1]]],true);
  assert.equal(r.filas.find(f=>f.id==='8').stats[0],null);
  assert.ok(!r.resumen.some(t=>t.includes('%')));
  const j=rendimiento({stats:[{name:'saves',value:0},{name:'totalGoals',value:-1}],position:{abbreviation:'G'}});
  assert.deepEqual(j.valores,[null,null,null,0]);
  assert.equal(aporte({},[[{...j,id:'1',nombre:'Ana'}]],false).filas[0].detalle,'paradas 0');
});
