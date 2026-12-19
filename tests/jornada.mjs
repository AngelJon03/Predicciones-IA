import test from 'node:test';
import assert from 'node:assert/strict';
import {buscarCruce,crearFuenteJornada,normalizarPartido,esDirecto,fechasConsulta} from '../dist/jornada.js';

const liga={id:'premier',nombre:'Premier League',equipos:['A','B','C'],escudos:{A:'1.webp',B:'2.svg',C:'3.webp'}};
const ahora=new Date();
function evento(id='75',estado='in',tipo='STATUS_IN_PROGRESS'){
  return {id,date:ahora.toISOString(),competitions:[{status:{displayClock:"53'",type:{state:estado,name:tipo}},competitors:[
    {homeAway:'away',team:{id:'2',displayName:'Visitante'},score:'0'},
    {homeAway:'home',team:{id:'1',displayName:'Local'},score:'2'}]}]};
}
const crear=(e,l=liga)=>({...normalizarPartido(e,l,ahora),vigente:true});

test('el cruce se reconoce por ambos IDs de la misma liga aunque se inviertan las sedes',()=>{
  const p=crear(evento()),otra=crear(evento('76'),{...liga,id:'otra'});
  assert.equal(buscarCruce([otra,p],liga,'B','A'),p);
  assert.equal(buscarCruce([otra,p],liga,'A','C'),null);
  assert.equal(p.h.marcador,'2');assert.equal(p.a.marcador,'0');
  assert.equal(buscarCruce([otra],liga,'A','B'),null);
});
test('un encuentro en curso manda sobre la previa o un partido finalizado',()=>{
  const fin=crear(evento('8','post','STATUS_FULL_TIME')),activo=crear(evento('9'));
  assert.equal(buscarCruce([fin,activo],liga,'A','B','8'),activo);
  assert.equal(buscarCruce([{...activo,vigente:false},fin],liga,'A','B'),fin);
  assert.ok(esDirecto(crear(evento('6','in','STATUS_HALFTIME'))));
  assert.equal(esDirecto(crear(evento('7','in','STATUS_SUSPENDED'))),false);
});
test('un final que cruza medianoche puede conservarse en su ficha por ID',()=>{
  const e=evento('5','post','STATUS_FULL_TIME');
  e.date=new Date(ahora.getTime()-36*3600000).toISOString();
  assert.equal(normalizarPartido(e,liga,ahora),null);
  assert.equal(normalizarPartido(e,liga,ahora,'5').fase,'final');
  assert.equal(normalizarPartido(e,liga,ahora,'6'),null);
});
test('la misma jornada reutiliza la respuesta, y un fallo conserva su hora y marca el dato anterior',async t=>{
  let fallo=false,recuento=0;
  t.mock.method(globalThis,'fetch',async()=>{
    recuento++;if(fallo)throw Error('offline');
    return {ok:true,json:async()=>({events:[evento()]})};
  });
  const leer=crearFuenteJornada(),sig=new AbortController().signal;
  const a=await leer([liga],ahora,sig);
  const b=await leer([liga],ahora,sig);
  assert.equal(recuento,fechasConsulta(ahora).length);
  assert.equal(a.datos.length,1);assert.ok(b.datos[0].vigente);
  fallo=true;
  const c=await leer([liga],ahora,sig,{forzar:true});
  assert.equal(c.datos[0].vigente,false);assert.equal(c.datos[0].consultado.getTime(),a.datos[0].consultado.getTime());
  assert.deepEqual(c.fallos,[liga.nombre]);
  const regreso=await leer([liga],ahora,sig);assert.equal(regreso.datos[0].vigente,false);
  fallo=false;assert.equal((await leer([liga],ahora,sig)).datos[0].vigente,true);
});

test('próximos incluye el cuarto día local y respeta sede y hora pendiente',async t=>{
  const hoy=new Date(2026,10,29,10);
  const partido=(id,dias)=>{
    const e=evento(id,'pre','STATUS_SCHEDULED');
    e.date=new Date(2026,10,29+dias,15).toISOString();
    Object.assign(e.competitions[0],{timeValid:id==='31',venue:{fullName:'Mendizorrotza',address:{city:'Vitoria-Gasteiz',country:'Spain'}}});
    return e;
  };
  const eventos=[partido('31',3),partido('32',4),partido('33',5)];
  assert.equal(normalizarPartido(eventos[0],liga,hoy),null);
  t.mock.method(globalThis,'fetch',async()=>Response.json({events:eventos}));
  const r=await crearFuenteJornada()([liga],hoy,new AbortController().signal,{diasFuturos:4});
  assert.deepEqual(r.datos.map(e=>[e.id,e.sede.estadio,e.sede.codigoPais,e.horaConfirmada]),[
    ['31','Mendizorrotza','ES',true],['32','Mendizorrotza','ES',false]]);
});

test('el reloj palpita en juego con un minuto verificable, se queda fijo al descanso y en tandas',()=>{
  assert.equal(crear(evento()).reloj,"53'");
  assert.equal(crear(evento()).corre,true);
  assert.equal(crear(evento('5','in','STATUS_HALFTIME')).corre,false);
  assert.equal(crear(evento('7','in','STATUS_PENALTIES')).corre,false);
  assert.equal(crear(evento('8','pre','STATUS_SCHEDULED')).corre,false);
  const e=evento();e.competitions[0].status.displayClock='Pendiente';
  assert.equal(crear(e).corre,false);
});

test('Francia conserva su ISO actual y Mónaco usa el país real de la sede',()=>{
  const e=evento();
  e.competitions[0].venue={address:{country:'France',city:'Toulouse'}};
  assert.equal(crear(e).sede.codigoPais,'FR');
  e.competitions[0].venue.address.country='Germany';
  assert.equal(crear(e).sede.codigoPais,'DE');
  e.competitions[0].venue={id:'339',address:{country:'France',city:'Monaco'}};
  assert.equal(crear(e).sede.codigoPais,'MC');
});

test('consultar todas las ligas limita las solicitudes simultáneas',async t=>{
  let activas=0,maximo=0;
  t.mock.method(globalThis,'fetch',async()=>{
    activas++;
    maximo=Math.max(maximo,activas);
    await new Promise(r=>setTimeout(r,1));
    activas--;
    return Response.json({events:[]});
  });
  const ligas=Array.from({length:16},(_,i)=>({...liga,id:'torneo-'+i,codigo:'eng.1'}));
  const datos=await crearFuenteJornada()(ligas,ahora,new AbortController().signal);
  assert.equal(maximo,6);
  assert.deepEqual(datos.fallos,[]);
});

test('agenda reúne en juego y cinco días locales sin duplicar ni ofrecer finales o aplazados',async t=>{
  const hoy=new Date(2026,10,29,0,15);
  const eventos=['in','pre','pre','pre','post','pre','in'].map((estado,i)=>{
    const e=evento(String(i+1),estado,i===5?'STATUS_POSTPONED':'STATUS_SCHEDULED');
    e.date=new Date(2026,10,29+[0,0,5,6,0,1,0][i],[-1,12,23,0,0,13,-10][i]).toISOString();
    return e;
  });
  t.mock.method(globalThis,'fetch',async()=>Response.json({events:eventos}));
  const r=await crearFuenteJornada()([liga],hoy,new AbortController().signal,{diasFuturos:5,agenda:true});
  assert.deepEqual(r.datos.map(p=>p.id),['1','2','3']);
});

test('Refresca una liga activa sin descargar de nuevo las jornadas vacías',async t=>{
  const ligas=[liga,{...liga,id:'laliga'}], llamadas=[];
  t.mock.method(globalThis,'fetch',async url=>{
    llamadas.push(url);
    return {ok:true,json:async()=>({events:url.includes('eng.1/')?[evento()]:[]})};
  });
  const leer=crearFuenteJornada(),signal=new AbortController().signal;
  await leer(ligas,ahora,signal);
  llamadas.length=0;
  await leer(ligas,new Date(+ahora+65000),signal);
  assert.ok(llamadas.length);
  assert.ok(llamadas.every(url=>url.includes('eng.1/')||!fechasConsulta(ahora).includes(url.split('=')[1])));
  await leer(ligas,new Date(+ahora+66000),signal,{forzar:true});
  assert.ok(llamadas.some(url=>url.includes('esp.1/')));
});
