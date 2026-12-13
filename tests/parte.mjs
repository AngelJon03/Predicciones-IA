import test from 'node:test';
import assert from 'node:assert/strict';
import {crearConsultaParte,resumenEquipoPrevia} from '../dist/parte.js';

const liga={id:'premier'};
function ficha(){
  return {header:{id:'10',competitions:[{id:'10',competitors:[
    {team:{id:'1',displayName:'Casa'}},{team:{id:'2',displayName:'Visitante'}}]}]},
    rosters:['1','2'].map(id=>({team:{id},roster:Array.from({length:11},(_,i)=>
      ({starter:true,athlete:{id:id+'-'+i}}))})),
    injuries:[{team:{id:'2'},injuries:[{status:'Out',athlete:{id:'20',displayName:'A'}},
      {status:'Questionable',athlete:{id:'21',displayName:'B'}},
      {status:'Out',athlete:{id:'2-1',displayName:'Titular'}}]}]};
}

test('la lectura respeta el corte, la sede real y el resultado de ida',()=>{
  const base={fechaPronostico:'2026-12-02',partidos:[['2026-11-30','A','B',3,1],['2026-12-01','B','A',0,0],['2026-12-02','B','A',4,0]]};
  assert.match(resumenEquipoPrevia(base,'A',null,{equipos:['2','1'],goles:[2,0]},'1'),/1 V, 1 E, 0 D; 3 goles a favor y 1 en contra.*ganar por 2/);
  assert.match(resumenEquipoPrevia(base,'B',null,{equipos:['2','1'],goles:[2,0]},'2'),/empate en la vuelta/);
  assert.match(resumenEquipoPrevia(base,'C',null,null,'3'),/no verificado/);
});

test('los once únicos publicados y las bajas quedan asociados a su equipo y fecha',async()=>{
  let n=0;
  const consultar=crearConsultaParte(async()=>{n++;return ficha();});
  const [normal,inversa]=await Promise.all([consultar(liga,10,[1,2]),consultar(liga,'10',['2','1'])]);
  assert.equal(n,1);
  assert.match(normal.alineaciones,/Ambos onces publicados/);
  assert.deepEqual(normal.bajas,['Bajas: no verificado.','Bajas reportadas: A. En duda: B.']);
  assert.deepEqual(inversa.bajas,[...normal.bajas].reverse());
  assert.match((await consultar(liga,10,[1,3])).alineaciones,/no verificado/);
});

test('una lista proyectada, incompleta o duplicada no cuenta como once publicado',async()=>{
  const f=ficha();f.rosters[0].isProjected=true;
  f.rosters[1].roster[0].athlete.id=f.rosters[1].roster[1].athlete.id;
  assert.match((await crearConsultaParte(async()=>f)(liga,10,[1,2])).alineaciones,/pendientes/);
  f.rosters[0].isProjected=false;
  assert.match((await crearConsultaParte(async()=>f)(liga,10,[1,2])).alineaciones,/Casa.*Falta/);
  assert.match((await crearConsultaParte(async()=>f)(liga,11,[1,2])).alineaciones,/no verificado/);
});

test('los titulares completos pueden consultarse y el once disputado queda confirmado',async()=>{
  const f=ficha();
  f.header.competitions[0].status={type:{state:'in'}};
  f.gameInfo={venue:{id:'6351',fullName:'Estadio BBVA',address:{city:'Guadalupe',country:'Mexico'}}};
  for(const r of f.rosters)for(const [i,j] of r.roster.entries())j.athlete.displayName='Jugador '+(i+1);
  const r=await crearConsultaParte(async()=>f)(liga,'10',['2','1']);
  assert.match(r.alineaciones,/confirmadas/);
  assert.ok(r.onces.every(o=>o.estado==='confirmado'&&o.jugadores.length===11));
  assert.equal(r.sede.ciudad,'Guadalupe');
});

test('estadísticas y relato comparten petición y refrescan en vivo',async()=>{
  const datos=ficha();
  datos.boxscore={teams:[{team:{id:'1'},statistics:[{name:'wonCorners',displayValue:'3'}]}]};
  let n=0,ahora=0;
  const pedir=crearConsultaParte(async()=>{n++;return datos},()=>ahora);
  const consulta=()=>pedir(liga,'10',[1,2],true,true);
  const [a]=await Promise.all([consulta(),consulta()]);
  assert.equal(n,1);
  assert.deepEqual(a.estadisticas,datos.boxscore.teams);
  ahora=10000;
  await consulta();
  assert.equal(n,2);
});
