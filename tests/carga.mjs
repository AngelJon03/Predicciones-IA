// Calendarios sintéticos para verificar la separación entre previsiones y finales.
import test from 'node:test';
import assert from 'node:assert/strict';
import {crearCarga,distancia,filasCarga,historialCarga} from '../dist/carga.js';
import {entorno,crearConsultaClima} from '../dist/clima.js';
const inicio='2026-12-26T12:00Z', reloj=()=>Date.parse(inicio)-3600000;
const sede={lat:51.39833,lon:-.08556};
function partido(id,date,pre=false){
  return {id,date,competitions:[{status:{type:{name:pre?'STATUS_SCHEDULED':'STATUS_FULL_TIME',completed:!pre}},
    venue:{id:'2267',address:{city:'London'}},competitors:[{team:{id:'359'}}]}]};
}
const ultimo=partido('10','2026-12-24T08:00Z'), semana=partido('11','2026-12-19T12:00Z');
const input={ids:['359','363'],inicio,sede,id:'22'};
const ok=datos=>({ok:true,json:async()=>datos});
test('Solo finales del equipo, sin duplicados ni partidos posteriores al corte',()=>{
  const filas=historialCarga([ultimo,ultimo,semana,partido('22','2026-12-23T15:00Z'),partido('x',inicio),partido('y','2026-12-24T12:00Z',true)],359,inicio,22,reloj());
  assert.equal(filas.length,2);
  assert.equal(historialCarga([ultimo],363,inicio,22,reloj()).length,0);
});
test('Intervalo corto, límite inclusivo de siete días, sedes de Londres y caché compartida',async()=>{
  let n=0;
  const cargar=crearCarga(async()=>{n++;return ok({team:{id:359},events:[ultimo,semana]});},reloj);
  const [[a,b]]=await Promise.all([cargar(input),cargar(input)]);
  assert.equal(n,2);assert.equal(b,null);
  assert.deepEqual([a.horas,a.corto,a.siete,a.catorce,a.km],[52,true,2,2,17]);
  assert.equal(distancia(null,sede),null);assert.equal(distancia(sede,sede),0);
});
test('Calendario no disponible conserva los finales de la competición y muestra cobertura parcial',async()=>{
  const cargar=crearCarga(async()=>{throw Error('sin red');},reloj);
  const [a,b]=await cargar({...input,eventos:[partido('p','2026-12-13T12:00Z')]});
  assert.ok(a.parcial);assert.equal(a.siete,0);assert.equal(a.catorce,1);assert.equal(b,null);
  assert.deepEqual(filasCarga([a,b])[1],['Últimos 7 días','0','Sin datos']);
});
test('Un encuentro intermedio aún sin jugar impide asumir descanso o viaje',async()=>{
  const cargar=crearCarga(async url=>ok({team:{id:359},events:url.endsWith('true')?[partido('p','2026-12-25T12:00Z',true)]:[ultimo]}),()=>Date.parse('2026-12-24T10:00Z'));
  const datos=await cargar(input);
  assert.equal(datos[0].siete,1);
  assert.equal(filasCarga(datos)[0][1],'Juega antes');
  assert.equal(filasCarga(datos)[4][1],'Pendiente');
});
test('Clima al inicio conserva altitud bajo nivel del mar y valores cero',async()=>{
  const leer=crearConsultaClima(async()=>ok({elevation:-2,utc_offset_seconds:0,hourly:{time:[Date.parse(inicio)/1000],temperature_2m:[0],relative_humidity_2m:[0],apparent_temperature:[0]}}),reloj);
  assert.deepEqual(entorno(await leer(sede,inicio)),['Altitud aprox. -2 m','Sensación 0 °C','Humedad 0 %']);
  assert.deepEqual(entorno({}),[]);
});
