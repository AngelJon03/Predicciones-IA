import test from 'node:test';
import assert from 'node:assert/strict';
import {registrar,evaluar,final90,totales,clave,valido} from '../dist/veredicto.js';
const p={liga:{id:'mx',hasta:'2026-11-10',partidos:[]},id:'7',fecha:new Date('2026-12-14T20:00Z'),
  fase:'final',vigente:true,horaConfirmada:true,final90:[2,0],
  h:{id:'1',nombre:'Local',catalogo:'A'},a:{id:'2',nombre:'Visita',catalogo:'B'}};
const r={clave:clave(p),creado:+p.fecha-60000,inicio:+p.fecha,pred:[.55,.25,.2,1.7,1.2,2,0,.61,.58],mercados:[.7,.66,.2]};
test('gana el favorito, pero no se cumplen el over ni ambos anotan',()=>{
  const filas=evaluar(p,r,[8,null,0]);
  assert.deepEqual(filas.map(x=>x.acierto),[true,false,false,true,true,false,true,null,true]);
  assert.equal(filas[1].opcion,'Más de 2.5');
  assert.equal(evaluar({...p,final90:[1,2]},r)[1].acierto,true);
});
test('empate, menos de 2.5 y opciones sin favorito',()=>{
  const filas=evaluar({...p,final90:[1,1]},{...r,pred:[.3,.4,.3,1,1,1,1,.4,.5]});
  assert.equal(filas[0].opcion,'Empate');
  assert.equal(filas[1].opcion,'Menos de 2.5');
  assert.ok(filas[0].acierto&&filas[1].acierto);
  assert.ok(!filas.some(f=>f.tipo==='Ambos anotan'));
});
test('no puntúa en vivo, sin registro fiable, tras cambio de sede local o cambio de horario',()=>{
  for(const cambio of [{vigente:false},{fase:'juego'},{fase:'descanso'},{final90:null},{h:p.a,a:p.h},{fecha:new Date(+p.fecha+1)}])
    assert.deepEqual(evaluar({...p,...cambio},r),[]);
  for(const registro of [undefined,{...r,creado:+p.fecha},{...r,pred:[]}]){
    assert.deepEqual(evaluar(p,registro),[]);
  }
});
test('solo puede registrar una previsión antes del saque inicial',()=>{
  const previo={...p,fase:'previo'};
  assert.ok(valido(registrar(previo,+p.fecha-1000),p));
  assert.equal(registrar(previo,+p.fecha),null);
  assert.equal(registrar({...previo,horaConfirmada:false},+p.fecha-1),null);
  assert.equal(registrar(p,+p.fecha-1),null);
});
test('respeta el 0, no presume cero por omisión y descarta prórrogas y penales',()=>{
  const c={status:{type:{state:'post',completed:true,name:'STATUS_FULL_TIME'},period:2},
    competitors:['away','home'].map((homeAway,i)=>({homeAway,score:String(i),team:{id:i},statistics:[{name:'redCards',displayValue:'0'}]}))};
  assert.deepEqual(final90(c),[1,0]);
  assert.deepEqual(totales(c.competitors,['0','1']),[null,null,0]);
  assert.equal(final90({...c,status:{...c.status,period:4}}),null);
  c.competitors[0].shootoutScore=3;
  assert.equal(final90(c),null);
  delete c.competitors[0].shootoutScore;
  c.competitors[1].score=null;
  assert.equal(final90(c),null);
});
