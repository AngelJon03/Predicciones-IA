// Open-Meteo publica previsiones horarias en UTC y permite consultar sin clave.
const HORA = 3600000;
const DIA = 24 * HORA;
const WMO = new Map([
  [0,'Despejado'], [1,'Mayormente despejado'], [2,'Parcialmente nublado'], [3,'Nublado'],
  [45,'Niebla'], [48,'Niebla con escarcha'],
  [51,'Llovizna ligera'], [53,'Llovizna'], [55,'Llovizna intensa'],
  [56,'Llovizna helada ligera'], [57,'Llovizna helada intensa'],
  [61,'Lluvia ligera'], [63,'Lluvia'], [65,'Lluvia intensa'],
  [66,'Lluvia helada ligera'], [67,'Lluvia helada intensa'],
  [71,'Nieve ligera'], [73,'Nieve'], [75,'Nevada intensa'], [77,'Granos de nieve'],
  [80,'Chubascos ligeros'], [81,'Chubascos'], [82,'Chubascos fuertes'],
  [85,'Chubascos de nieve'], [86,'Chubascos fuertes de nieve'],
  [95,'Tormentas'], [96,'Tormentas con granizo'], [99,'Tormentas con granizo fuerte']
]);
const numero = new Intl.NumberFormat('es-MX', {maximumFractionDigits:1});
const sinDatos = () => ({estado:'no-disponible', texto:'Pronóstico del tiempo no disponible.'});

function coordenada(valor, limite) {
  if (typeof valor !== 'number' && (typeof valor !== 'string' || !valor.trim())) return null;
  const n = Number(valor);
  return Number.isFinite(n) && Math.abs(n) <= limite ? n : null;
}

export function punto(lat, lon) {
  lat = coordenada(lat,90);
  lon = coordenada(lon,180);
  return lat !== null && lon !== null && (lat !== 0 || lon !== 0) ? {lat,lon} : null;
}

const normalizar = s => String(s ?? '').normalize('NFD').replace(/\p{M}/gu,'')
  .toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();

export function localizar(sede, resultados, pais) {
  const ciudad = normalizar(sede.ciudad);
  const candidatos = (resultados ?? []).filter(r => r.country_code === pais &&
    /^PPL/.test(r.feature_code) && normalizar(r.name) === ciudad && punto(r.latitude,r.longitude));
  if (!candidatos.length) return null;
  // Dos ciudades homónimas en el mismo país pueden tener climas distintos.
  const region = normalizar(sede.region);
  const lugares = candidatos.length > 1 && region
    ? candidatos.filter(r => [r.admin1,r.admin2].some(a => normalizar(a) === region))
    : candidatos;
  if(lugares.length===1)return punto(lugares[0].latitude,lugares[0].longitude);
  // La ciudad principal puede compartir nombre con un barrio o un poblado pequeño.
  const ciudades=lugares.filter(r=>r.feature_code!=='PPLX').sort((a,b)=>(b.population||0)-(a.population||0));
  const [principal,segunda]=ciudades;
  if(principal?.population>=20000 && principal.population>=8*(segunda?.population||1)){
    return punto(principal.latitude,principal.longitude);
  }
  return null;
}

function leerHora(respuesta, inicio, ubicacion, pasado) {
  const h = respuesta.hourly;
  const i = h?.time?.indexOf(inicio / 1000) ?? -1;
  if (i < 0 || respuesta.utc_offset_seconds !== 0) return sinDatos();
  const temperatura = h.temperature_2m?.[i], lluvia = h.precipitation_probability?.[i];
  const precipitacion = h.precipitation?.[i];
  const viento = h.wind_speed_10m?.[i], datos = [];
  const condicion = WMO.get(h.weather_code?.[i]);
  if (condicion) datos.push(condicion);
  if (Number.isFinite(temperatura)) datos.push(numero.format(temperatura)+' °C');
  if (Number.isFinite(precipitacion) && precipitacion >= 0) datos.push(numero.format(precipitacion)+' mm de precipitación');
  if (Number.isFinite(lluvia) && lluvia >= 0 && lluvia <= 100) datos.push(lluvia+' % de precipitación');
  if (Number.isFinite(viento) && viento >= 0) datos.push('Viento de '+numero.format(viento)+' km/h');
  if (!datos.length) return sinDatos();
  const horaUTC = ms => new Date(ms).toISOString().slice(11,16);
  return {...ambiente(respuesta,h,i),estado:'disponible', condicion, temperatura, lluvia, precipitacion, viento, codigoTiempo:condicion?h.weather_code[i]:null, esDeDia:h.is_day?.[i]!==0, texto:datos.join(' · '),
    detalle:ubicacion+' · '+horaUTC(inicio)+'–'+horaUTC(inicio+HORA)+' UTC · '+(pasado?'Estimación histórica del modelo':'Pronóstico')+' · Open-Meteo'};
}

function leerActual(respuesta, ubicacion, ahora) {
  const c=respuesta.current;
  if(!c||respuesta.utc_offset_seconds!==0||!Number.isFinite(c.time)||!Number.isFinite(c.temperature_2m))return null;
  if(c.time*1000>ahora+15*60000||ahora-c.time*1000>45*60000)return null;
  const horario=new Intl.DateTimeFormat('es-MX',{hour:'2-digit',minute:'2-digit'}).format(new Date(c.time*1000));
  const condicion=WMO.get(c.weather_code);
  return {...ambiente(respuesta,c),estado:'disponible',condicion,codigoTiempo:condicion?c.weather_code:null,temperatura:c.temperature_2m,
    precipitacion:c.precipitation,viento:c.wind_speed_10m,esDeDia:c.is_day!==0,
    detalle:ubicacion+' · Estimación de las '+horario+' (tu hora local) · Open-Meteo'};
}

export function crearConsultaClima(solicitar = fetch, reloj = Date.now) {
  const cache = new Map(), cola = [], ultimoActual=new Map();
  let activas = 0;
  function atender() {
    while (activas < 4 && cola.length) {
      activas++;
      const siguiente = cola.shift();
      siguiente().finally(() => { activas--; atender(); });
    }
  }
  function pedir(url, vigencia) {
    const ahora = +reloj();
    for (const [k,v] of cache) if (v.vence <= ahora) cache.delete(k);
    const previo = cache.get(url);
    if (previo) return previo.promesa;
    const registro = {vence:Infinity};
    registro.promesa = new Promise((resolve,reject) => {
      cola.push(async () => {
        const ctl = new AbortController(), limite = setTimeout(() => ctl.abort(),8000);
        try {
          const r = await solicitar(url,{signal:ctl.signal,credentials:'omit'});
          if (!r.ok) throw Error('Datos meteorológicos no disponibles');
          const datos = await r.json();
          if (!datos || datos.error) throw Error('Datos meteorológicos no válidos');
          registro.vence = +reloj() + vigencia;
          resolve(datos);
        } catch (e) {
          registro.vence = +reloj() + 30000;
          reject(e);
        } finally { clearTimeout(limite); }
      });
      atender();
    });
    cache.set(url,registro);
    return registro.promesa;
  }
  return async function consultar(sede, fecha, {enVivo=false,finalizado=false}={}) {
    const instante = fecha instanceof Date ? +fecha :
      typeof fecha === 'string' && /T.*(?:Z|[+-]\d\d:\d\d)$/i.test(fecha) ? Date.parse(fecha) : NaN;
    if (!enVivo && !Number.isFinite(instante)) return {estado:'sin-hora', texto:'Hora de inicio por confirmar.'};
    const ahora = +reloj();
    const pasado=!enVivo && instante<ahora;
    if (pasado && (!finalizado || ahora-instante>7*DIA)) return {estado:'pasado',texto:'El partido ya comenzó. Previsión previa no disponible.'};
    const inicio = Math.floor(instante/HORA)*HORA;
    if (!enVivo && Math.floor(inicio/DIA)-Math.floor(ahora/DIA) >= 16)
      return {estado:'fuera-de-plazo',texto:'La previsión aún no alcanza la fecha del partido.'};
    let lugar = punto(sede?.lat,sede?.lon), ubicacion = 'Zona del estadio';
    try {
      if (!lugar) {
        const pais = String(sede?.codigoPais || '').toUpperCase().replace(/^GB-(?:ENG|SCT|WLS|NIR)$/,'GB');
        if (!sede?.ciudad?.trim() || !/^[A-Z]{2}$/.test(pais))
          return {estado:'sin-sede',texto:'Ubicación sin verificar para consultar el clima.'};
        const q = new URLSearchParams({name:sede.ciudad.trim(),countryCode:pais,count:'100',language:'en'});
        const datos = await pedir('https://geocoding-api.open-meteo.com/v1/search?'+q,7*DIA);
        lugar = localizar(sede,datos.results,pais);
        if (!lugar) return {estado:'sin-sede',texto:'Ubicación de la ciudad no verificada.'};
        ubicacion = 'Zona de '+sede.ciudad;
      }
      if(enVivo){
        const q=new URLSearchParams({latitude:lugar.lat,longitude:lugar.lon,
          current:'temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,weather_code,wind_speed_10m,is_day',
          timezone:'GMT',timeformat:'unixtime',temperature_unit:'celsius',wind_speed_unit:'kmh'});
        const url='https://api.open-meteo.com/v1/forecast?'+q;
        const expiracion=20*60000;
        for(const [k,v] of ultimoActual)if(ahora-v.hora>=expiracion)ultimoActual.delete(k);
        const anterior=ultimoActual.get(url);
        try{
          const dato=leerActual(await pedir(url,5*60000),ubicacion,ahora);
          if(dato){ultimoActual.set(url,{dato,hora:ahora});return dato;}
        }catch{/* Recurre a la última estimación si sigue siendo reciente. */}
        if(anterior)return {...anterior.dato,detalle:anterior.dato.detalle+' · último dato disponible'};
        return {estado:'no-disponible',texto:'Clima actual no disponible.'};
      }
      const diaUTC = new Date(inicio).toISOString().slice(0,10);
      const q = new URLSearchParams({latitude:lugar.lat,longitude:lugar.lon,
        hourly:pasado?'temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,weather_code,wind_speed_10m,is_day':'temperature_2m,apparent_temperature,relative_humidity_2m,precipitation_probability,weather_code,wind_speed_10m,is_day',
        timezone:'GMT',timeformat:'unixtime',temperature_unit:'celsius',wind_speed_unit:'kmh',
        start_date:diaUTC,end_date:diaUTC});
      return leerHora(await pedir('https://api.open-meteo.com/v1/forecast?'+q,pasado?6*HORA:30*60000),inicio,ubicacion,pasado);
    } catch { return enVivo?{estado:'no-disponible',texto:'Clima actual no disponible.'}:sinDatos(); }
  };
}

// Campos opcionales de la misma petición. La elevación es del terreno estimado.
function ambiente(datos,bloque,i){
  const tomar=v=>i===undefined?v:v?.[i];
  const humedad=tomar(bloque.relative_humidity_2m);
  return {altitud:datos.elevation,sensacion:tomar(bloque.apparent_temperature),
    humedad:Number.isFinite(humedad)&&humedad>=0&&humedad<=100?humedad:null};
}
export function entorno(r){
  return [[r.altitud,'Altitud aprox.','m'],[r.sensacion,'Sensación','°C'],[r.humedad,'Humedad','%']]
    .filter(([n])=>Number.isFinite(n)).map(([n,t,u])=>t+' '+numero.format(n)+' '+u);
}
