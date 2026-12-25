// Fixtures sintéticas para verificar IDs, cortes de fecha y bajas de la ficha.
import test from 'node:test';
import assert from 'node:assert/strict';
import {crearHistorialOnce,rotacion} from '../dist/rotaciones.js';
import {extraerParte} from '../dist/parte.js';
const once=Array.from({length:11},(_,i)=>({id:String(i+1),nombre:'Jugador '+(i+1)}));
const equipo={nombre:'Equipo',once:'confirmado',jugadores:once,suplentes:[]};
const inicio='2026-12-20T18:00Z';
const final={type:{completed:true,name:'STATUS_FULL_TIME',state:'post'}};
const rivales=[{team:{id:'1'}},{team:{id:'2'}}];
const evento=(id,date)=>({id,date,competitions:[{status:final,competitors:rivales}]});
const grupo={team:{id:'1'},roster:once.map(j=>({starter:true,athlete:{id:j.id,displayName:j.nombre}}))};
const resumen=id=>({header:{id,competitions:[{id,status:final,competitors:rivales}]},rosters:[grupo]});

test('Cuenta cambios y distingue suplencia de una ausencia sin diagnosticarla',()=>{
  const r=rotacion({...equipo,jugadores:[...once.slice(1),{id:'20',nombre:'Nuevo'}],suplentes:[once[0]]},[once,once,once]);
  assert.equal(r.cambios,1);
  assert.match(r.lineas.join(' '),/Nuevo.*Jugador 1 · 3\/3 · en banca/);
  assert.match(r.bajas,/no verificado/);
  assert.equal(rotacion(equipo,[once]).cambios,0);
});
test('Faltan el último once o las confirmaciones. No se calculan cambios ficticios',()=>{
  assert.equal(rotacion(equipo,[null,once,once]).cambios,null);
  assert.equal(rotacion({...equipo,once:'pendiente'},[once]).cambios,null);
  assert.equal(rotacion({...equipo,jugadores:[...once.slice(1),once[1]]},[once]).cambios,null);
  assert.equal(rotacion({...equipo,once:'publicado'},[once]).estado,'Publicado');
});
test('Titularidades solo sobre onces verificados, con mínimo de tres',()=>{
  const r=rotacion({...equipo,once:'pendiente'},[once,null,once,once]);
  assert.equal(r.total,3);
  assert.match(r.lineas[0],/3\/3/);
  assert.match(rotacion(equipo,[once,once]).lineas.join(' '),/insuficiente/);
});
test('Sin duplicar consultas, sin filtrar datos del futuro y sin aceptar onces proyectados',async()=>{
  let llamadas=0;
  const leer=crearHistorialOnce(async url=>{
    if(url.endsWith('schedule'))return {ok:true,json:async()=>({team:{id:'1'},events:[]})};
    llamadas++;
    const id=url.split('=').pop(), d=resumen(id);
    if(id==='11')d.rosters=[{...grupo,isProjected:true}];
    return {ok:true,json:async()=>d};
  },()=>Date.parse(inicio));
  const datos=[evento('10','2026-12-10'),evento('10','2026-12-10'),evento('11','2026-12-12'),evento('12','2026-12-22'),evento('13','2026-12-19')];
  const consultar=()=>leer({id:'premier'},[1,2],inicio,'13',datos);
  const [[a,b]]=await Promise.all([consultar(),consultar()]);
  assert.equal(llamadas,2);assert.equal(a.length,2);assert.equal(a[0],null);
  assert.equal(a[1].length,11);assert.deepEqual(b,[null,null]);
});
test('Las bajas no contradicen titulares confirmados y se separan las causas explícitas',()=>{
  const d=resumen('10');
  d.injuries=[{team:{id:'1'},injuries:['Out','Suspended','Questionable','Injured'].map((status,i)=>(
    {status,athlete:{id:i?String(i+20):'1',displayName:'Caso'+i}}))}];
  const bajas=extraerParte(d,'10').porEquipo.get('1').bajas;
  assert.doesNotMatch(bajas,/Caso0/);
  assert.match(bajas,/Lesiones reportadas: Caso3/);
  assert.match(bajas,/Sanciones: Caso1/);assert.match(bajas,/En duda: Caso2/);
});
