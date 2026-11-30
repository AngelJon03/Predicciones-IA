import assert from 'node:assert/strict';
import test from 'node:test';
import {crearFuerzas} from '../dist/fuerzas.js';
import {datosPrevios,emparejar,margenVuelta,tablaEquipos} from '../dist/contexto.js';
import {desde_tasas} from '../dist/modelo/predicciones.js';

const liga={id:'liga-mx-femenil',hasta:'2026-11-01',equipos:['Guadalajara','FC Juárez'],ids:{Guadalajara:'22416','FC Juárez':'133984'},partidos:[]};
const ids=Object.values(liga.ids),previo=new Date('2026-11-14T14:00:00Z');
function evento(id,leg,fecha,local,visita,goles,terminado=true) {
  return {id,date:fecha,season:{year:2026,slug:'apertura---quarterfinals'},competitions:[{
    leg:{value:leg},status:{type:{name:terminado?'STATUS_FULL_TIME':'STATUS_SCHEDULED',state:terminado?'post':'pre',completed:terminado}},
    competitors:[local,visita].map((id,i)=>({team:{id},homeAway:i?'away':'home',score:String(goles[i])}))}]};
}
const ida=evento('10',1,'2026-11-11T02:00Z',ids[1],ids[0],[2,0]);
const vuelta=evento('11',2,'2026-11-15T03:06Z',...ids,[0,0],false);

test('solo una ida final de la misma edición y fase establece el global previo',()=>{
  const eventos=[ida,vuelta,ida];
  const cruce=emparejar(eventos,ids,liga.id,previo);
  assert.equal(cruce.fecha,'2026-11-14');assert.equal(cruce.ida.fecha,'2026-11-10');
  assert.deepEqual(cruce.ida.goles,[2,0]);assert.equal(cruce.local,ids[0]);
  for(const malos of [[],[{...ida,season:{...ida.season,year:2025}}],[ida,{...ida,id:'99'}]]){
    assert.equal(emparejar([...malos,vuelta],ids,liga.id,previo).ida,null);
  }
  assert.equal(emparejar([ida],ids,liga.id,previo),null);
});

test('el corte de entrenamiento descarta el propio partido, duplicados, otra categoría y prórroga',()=>{
  const jugado=evento('11',2,vuelta.date,...ids,[1,1]);
  const prorroga=evento('12',1,'2026-11-12T20:00Z',...ids,[4,0]);prorroga.competitions[0].status.period=4;
  const otra=evento('13',1,'2026-11-10T20:00Z','83','90',[6,0]);
  const despues=new Date('2026-11-16T14:00Z');
  const base=datosPrevios(liga,'2026-11-14',[ida,ida,jugado,otra,prorroga],despues);
  assert.deepEqual(base.partidos,[['2026-11-10','FC Juárez','Guadalajara',2,0]]);
  assert.equal(base.incorporados,1);
  assert.equal(liga.partidos.length,0);
});

test('un déficit mayor reduce la probabilidad de superar el global y no implica clasificación',()=>{
  const [gl,gv]=[1.8,1.1];
  const p=desde_tasas(gl,gv);
  assert.ok(Math.abs(margenVuelta(gl,gv,0).superar-p[0])<1e-10);
  assert.ok(Math.abs(margenVuelta(gl,gv,0).igualar-p[1])<1e-10);
  assert.ok(margenVuelta(gl,gv,2).superar<margenVuelta(gl,gv,1).superar);
});

test('las fortalezas dependen del rival y las ocasiones, y se moderan tras la inactividad',()=>{
  const sin=crearFuerzas(),con=crearFuerzas();
  for(let i=1;i<=9;i++){
    const d='2026-10-0'+i;
    sin.actualizar([d,'A','B',1,1]);con.actualizar([d,'A','B',1,1],[8,1,2.8,0.3]);
  }
  const goles=(m,h,v,d)=>m.estimar(h,v,d,true).goles;
  const d='2026-11-01';
  assert.ok(goles(con,'A','B',d)[0]>goles(sin,'A','B',d)[0]);
  assert.ok(goles(con,'A','B',d)[0]>goles(con,'A','Equipo nuevo',d)[0]);
  assert.ok(goles(con,'A','B','2035-01-01')[0]<goles(con,'A','B',d)[0]);
  assert.deepEqual(goles(con,'A','B',d),goles(con,'B','A',d).reverse());
});

test('la tabla conserva el grupo real y omite puntos sin verificar y temporadas vencidas',()=>{
  const row=(id,pos,pts,zona)=>({team:{id},note:{description:zona},stats:[['rank',pos],['points',pts],['gamesPlayed',10]].map(([name,value])=>({name,value}))});
  const g={season:{startDate:'2026-07-01',endDate:'2026-12-31'},children:[{name:'Apertura',standings:{entries:[row(ids[0],2,15,'Playoffs'),row(ids[1],5,12,'')]}}]};
  const [h,v]=tablaEquipos(g,ids,'liga-mx',previo);
  assert.equal(h.objetivo,null);assert.equal(v.objetivo.diferencia,3);
  assert.deepEqual(tablaEquipos(g,ids,'liga-mx',new Date('2027-01-01')),[]);
  g.children[0].name='Clausura';assert.deepEqual(tablaEquipos(g,ids,'liga-mx',previo),[null,null]);
});
