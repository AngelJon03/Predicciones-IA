import test from 'node:test';
import assert from 'node:assert/strict';
import {leerMomento} from '../dist/momento.js';

const rival=(id,displayName,homeAway)=>({team:{id,displayName},homeAway});
const partido={competitors:[rival('2','Visita','away'),rival('1','Casa','home')]};
const tiro={id:'9',type:{type:'shot-on-target'},team:{displayName:'Visita'},
  fieldPositionX:90,fieldPositionY:40,clock:{value:180,displayValue:"3'"}};
test('orienta el tiro visitante y evita duplicar el relato con los eventos clave',()=>{
  const m=leerMomento({keyEvents:[tiro],commentary:[{play:tiro}]},partido);
  assert.equal(m.acciones.length,1);
  assert.deepEqual(m.acciones[0].posicion,[10,60]);
  assert.equal(m.acciones[0].peligro,true);
  assert.deepEqual(m.bloques[0],[0,1]);
});
test('sin posición válida o equipo reconocido no dibuja un punto',()=>{
  for(const dato of [{team:{}},{fieldPositionY:101},{fieldPositionX:null}]){
    const m=leerMomento({keyEvents:[{...tiro,...dato}]},partido);
    assert.equal(m.acciones[0].posicion,null);
    assert.equal(m.acciones[0].peligro,false);
  }
});
test('la segunda parte tiene prioridad sobre el descuento anterior y una falta cuenta una vez',()=>{
  const falta={...tiro,id:'10',type:{type:'foul'},period:{number:2},clock:{value:2711,displayValue:"46'"}};
  const corner={...tiro,period:{number:1},clock:{value:2990,displayValue:"45'+5'"},type:{type:'corner-awarded'}};
  const m=leerMomento({commentary:[{play:falta},{play:corner},{play:falta}]},partido);
  assert.deepEqual(m.acciones.map(a=>a.nombre),['Falta','Tiro de esquina']);
  assert.deepEqual(m.bloques[8],[0,1]);
});
test('no inventa posesión y conserva el orden local / visita',()=>{
  const equipo=(id,n)=>({team:{id},statistics:[{name:'possessionPct',displayValue:n}]});
  assert.equal(leerMomento({},partido).posesion,null);
  assert.deepEqual(leerMomento({boxscore:{teams:[equipo('2','40.4%'),equipo('1','59,6')]}},partido).posesion,[59.6,40.4]);
});
