import test from 'node:test';
import assert from 'node:assert/strict';
import {crearConsultaClima} from '../dist/clima.js';

const ahora = Date.parse('2026-12-02T08:00:00Z');
const inicio = '2026-12-04T19:45:00-06:00'; // 5 de diciembre 01:45 UTC
const segundo = Date.parse('2026-12-05T01:00:00Z') / 1000;
const sede = {estadio:'Estadio',ciudad:'Ciudad',codigoPais:'MX',lat:19.3,lon:-99.15};
const tiempo = {utc_offset_seconds:0,hourly:{time:[segundo],temperature_2m:[18.1],
  weather_code:[2],precipitation_probability:[0],wind_speed_10m:[5]}};
const ok = x => ({ok:true,json:async()=>x});
const lugar = (pais,lat=19.3) => ({country_code:pais,name:'Ciudad',feature_code:'PPLA',
  latitude:lat,longitude:-99.15});

test('consulta en UTC la hora de inicio incluso al cambiar de día, conserva el cero real y comparte peticiones', async () => {
  const peticiones=[];
  const consulta=crearConsultaClima(async u=>{peticiones.push(new URL(u));return ok(tiempo);},()=>ahora);
  const [a,b]=await Promise.all([consulta(sede,inicio),consulta(sede,new Date(inicio))]);
  assert.equal(peticiones.length,1);
  assert.equal(peticiones[0].searchParams.get('start_date'),'2026-12-05');
  assert.equal(peticiones[0].searchParams.get('timezone'),'GMT');
  assert.match(a.texto,/Parcialmente nublado.*18.1 °C.*0 % de precipitación.*5 km\/h/);
  assert.match(a.detalle,/Zona del estadio.*01:00–02:00 UTC/);
  assert.deepEqual(a,b);
});

test('acepta solo una ciudad homónima inequívoca del país de la sede', async () => {
  const sinCoords={...sede,lat:'',lon:null};
  const cons=resultado=>crearConsultaClima(async u=>ok(u.includes('geocoding')?{results:resultado}:tiempo),()=>ahora);
  assert.equal((await cons([lugar('US')])(sinCoords,inicio)).estado,'sin-sede');
  assert.equal((await cons([lugar('MX'),lugar('MX',23)])(sinCoords,inicio)).estado,'sin-sede');
  assert.match((await cons([lugar('MX'),lugar('US')])(sinCoords,inicio)).detalle,/Zona de Ciudad/);
});

test('distingue hora desconocida, pasada, fuera de cobertura y sede desconocida sin hacer peticiones', async () => {
  let solicitudes=0;
  const cons=crearConsultaClima(async()=>{solicitudes++;return ok(tiempo);},()=>ahora);
  assert.equal((await cons(sede,'2026-12-04')).estado,'sin-hora');
  assert.equal((await cons(sede,'2026-12-02T01:00:00Z')).estado,'pasado');
  assert.equal((await cons(sede,'2026-12-18T01:00:00Z')).estado,'fuera-de-plazo');
  assert.equal((await cons({lat:null,lon:null},inicio)).estado,'sin-sede');
  assert.equal(solicitudes,0);
});

test('omite valores ausentes y evita sustituir por otra hora o por cero', async () => {
  const cons=d=>crearConsultaClima(async()=>ok(d),()=>ahora)(sede,inicio);
  assert.equal((await cons({utc_offset_seconds:0,hourly:{time:[segundo],temperature_2m:[null]}})).estado,'no-disponible');
  assert.equal((await cons({...tiempo,hourly:{...tiempo.hourly,time:[segundo-3600]}})).estado,'no-disponible');
  assert.equal((await cons({utc_offset_seconds:0,hourly:{time:[segundo],temperature_2m:[0]}})).texto,'0 °C');
});

test('limita la concurrencia y reintenta tras un fallo temporal', async () => {
  let reloj=ahora,peticiones=0,activas=0,maximo=0,fallar=true;
  const cons=crearConsultaClima(async()=>{
    peticiones++;activas++;maximo=Math.max(maximo,activas);
    await new Promise(r=>setTimeout(r,2));activas--;
    if(fallar)throw Error('offline');
    return ok(tiempo);
  },()=>reloj);
  assert.equal((await cons(sede,inicio)).estado,'no-disponible');
  fallar=false;
  assert.equal((await cons(sede,inicio)).estado,'no-disponible');
  assert.equal(peticiones,1);
  reloj+=31000;
  const respuestas=await Promise.all(Array.from({length:12},(_,i)=>cons({...sede,lat:19+i/100},inicio)));
  assert.ok(respuestas.every(r=>r.estado==='disponible'));
  assert.equal(maximo,4);
});

test('distingue una ciudad principal de un barrio del mismo nombre',async()=>{
  const cons=crearConsultaClima(async u=>ok(u.includes('geocoding')?
    {results:[{...lugar('MX'),population:400000},{...lugar('MX',23),feature_code:'PPLX'}]}:tiempo),()=>ahora);
  assert.equal((await cons({...sede,lat:null,lon:null},inicio)).estado,'disponible');
});

test('durante el partido consulta condiciones actuales por estadio y actualiza al vencer la caché',async()=>{
  let momento=ahora, llamadas=0, fallar=false;
  const consulta=crearConsultaClima(async raw=>{
    llamadas++;
    const u=new URL(raw);
    assert.ok(u.searchParams.get('current').includes('temperature_2m'));
    assert.equal(u.searchParams.has('hourly'),false);
    if(fallar)throw Error('offline');
    return ok({utc_offset_seconds:0,current:{time:momento/1000,temperature_2m:20+llamadas,precipitation:.5,weather_code:61}});
  },()=>momento);
  const partidoYaIniciado='2026-12-02T07:30Z';
  const pedir=()=>consulta(sede,partidoYaIniciado,{enVivo:true});
  assert.equal((await pedir()).temperatura,21);
  assert.equal((await pedir()).temperatura,21);
  momento+=5*60000+1000;
  assert.equal((await pedir()).temperatura,22);
  momento+=5*60000+1000;fallar=true;
  const anterior=await pedir();
  assert.equal(anterior.temperatura,22);
  assert.match(anterior.detalle,/último dato disponible/);
});
