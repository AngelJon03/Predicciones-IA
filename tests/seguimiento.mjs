import test from 'node:test';
import assert from 'node:assert/strict';
import {calendario,favoritos,guardarFavoritos} from '../dist/seguimiento.js';

const ahora=new Date('2026-12-14T03:00:00Z');
const partido={id:'123',horaConfirmada:true,fecha:new Date('2026-12-15T21:30:00-06:00'),
  fase:'previo',liga:{nombre:'Liga MX Femenil'},h:{nombre:'América'},a:{nombre:'Pumas, UNAM; A\nB'}};
test('la agenda respeta el cambio de día en UTC, escapa texto y pliega UTF-8',()=>{
  const ics=calendario(partido,ahora);
  assert.match(ics,/DTSTART:20261216T033000Z/);
  assert.ok(ics.includes('América vs. Pumas\\, UNAM\\; A\\nB'));
  assert.ok(ics.split('\r\n').every(line=>Buffer.byteLength(line)<=75));
});
test('se omiten horarios provisionales, pasados y encuentros fuera de la previa',()=>{
  for(const cambios of [{horaConfirmada:false},{fase:'juego'},{fecha:ahora}]){
    assert.equal(calendario({...partido,...cambios},ahora),null);
  }
});
test('los favoritos se recuperan por ID y toleran almacenamiento dañado o bloqueado',t=>{
  let dato='invalido';
  const anterior=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  t.after(()=>{if(anterior)Object.defineProperty(globalThis,'localStorage',anterior);else delete globalThis.localStorage;});
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:()=>dato,setItem:(_,v)=>{dato=v;}
  }});
  assert.equal(favoritos().size,0);
  const equipos=new Map([['10','América'],['20','América']]);
  assert.ok(guardarFavoritos(equipos));
  assert.deepEqual(favoritos(),equipos);
  globalThis.localStorage.setItem=()=>{throw Error()};
  assert.equal(guardarFavoritos(equipos),false);
});
