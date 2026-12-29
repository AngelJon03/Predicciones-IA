// Contexto descriptivo. Ninguna señal modifica las probabilidades del modelo.
import {normalizarSede} from './sede.js';
import {localizar,punto} from './clima.js';
const hora=3600000, dia=24*hora;
const finalizados=new Set(['STATUS_FULL_TIME','STATUS_FINAL','STATUS_FINAL_PEN','STATUS_FINAL_AET','STATUS_END_OF_EXTRATIME','STATUS_END_OF_PENALTYSHOOTOUT']);

// Distancia geodésica en km. Se usan los recintos (o las ciudades identificadas)
// y no se supone que el equipo saliera de su sede habitual.
export function distancia(a,b){
  if(!a||!b)return null;
  const rad=Math.PI/180;
  const h=Math.sin((a.lat-b.lat)*rad/2)**2+
    Math.cos(a.lat*rad)*Math.cos(b.lat*rad)*Math.sin((a.lon-b.lon)*rad/2)**2;
  return Math.round(12742*Math.asin(Math.sqrt(Math.min(1,h))));
}

// Solo finales del equipo solicitado, anteriores al corte, sin repetir IDs.
// La agenda del torneo suele aportar el ID del estadio que omite el calendario.
export function historialCarga(eventos,id,inicio,actual,ahora=Date.now()){
  const corte=Math.min(+new Date(inicio),ahora), unicos=new Map();
  for(const e of eventos){
    const c=e?.competitions?.[0], estado=(c?.status||e?.status)?.type;
    const fecha=Date.parse(e?.date), clave=String(e?.id??'');
    if(!clave||clave===String(actual)||!(fecha<corte)||fecha<corte-60*dia)continue;
    if(!c||!estado?.completed||!finalizados.has(estado.name)||c.timeValid===false)continue;
    if(!c.competitors?.some(t=>String(t.team?.id)===String(id)))continue;
    const sede=normalizarSede(c.venue);
    const anterior=unicos.get(clave);
    if(!anterior||sede.lat!=null||!anterior.sede.ciudad)unicos.set(clave,{fecha,sede});
  }
  return [...unicos.values()].sort((a,b)=>b.fecha-a.fecha);
}

// Una caché compartida por pantalla evita descargar una temporada en cada refresco.
// Se retienen solo los campos del calendario que se necesitan para la comparación.
export function crearCarga(solicitar=fetch,reloj=Date.now){
  const cache=new Map();
  function pedir(url,ttl,extraer){
    const ahora=reloj();
    for(const [k,v] of cache)if(v.hasta<=ahora)cache.delete(k);
    if(cache.has(url))return cache.get(url).promesa;
    const item={hasta:ahora+ttl};
    item.promesa=(async()=>{
      const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),4800);
      try{
        const r=await solicitar(url,{signal:ctl.signal,credentials:'omit'});
        if(!r.ok)throw Error('Fuente no disponible');
        return extraer(await r.json());
      }catch{item.hasta=reloj()+60000;return null;}
      finally{clearTimeout(timer);}
    })();
    if(cache.size>=96)cache.delete(cache.keys().next().value);
    cache.set(url,item);
    return item.promesa;
  }
  async function situar(sede){
    const coordenadas=punto(sede?.lat,sede?.lon);
    if(coordenadas)return coordenadas;
    if(!sede?.ciudad||!sede.codigoPais)return null;
    const pais=sede.codigoPais.split('-')[0];
    const q=new URLSearchParams({name:sede.ciudad.trim(),countryCode:pais,count:'100',language:'en'});
    const resultados=await pedir('https://geocoding-api.open-meteo.com/v1/search?'+q,dia,d=>d.results);
    const ciudad=localizar(sede,resultados,pais);
    return ciudad?{...ciudad,aproximada:true}:null;
  }
  return async function consultar({ids,inicio,id,sede,eventos=[]}){
    if(!inicio||!Number.isFinite(+new Date(inicio))||ids?.length!==2)return [null,null];
    const destino=situar(sede), fecha=+new Date(inicio);
    return Promise.all(ids.map(async equipo=>{
      if(!/^\d+$/.test(String(equipo)))return null;
      const url='https://site.api.espn.com/apis/site/v2/sports/soccer/all/teams/'+equipo+'/schedule';
      const leerEquipo=d=>{
        if(String(d.team?.id)!==String(equipo)||!Array.isArray(d.events))throw Error('Equipo sin verificar');
        return d.events.map(e=>{
          const c=e.competitions?.[0];
          return {id:e.id,date:e.date,competitions:[{status:c?.status,timeValid:c?.timeValid,venue:c?.venue,
            competitors:c?.competitors?.map(t=>({team:{id:t.team?.id}}))}]};
        });
      };
      // Si faltan más de 24 h, la siguiente fecha puede incluir una copa intermedia.
      // Se informa aparte y nunca se suma al recuento de encuentros ya disputados.
      const ahora=reloj(), futuro=fecha-ahora>dia;
      const [calendario,agenda]=await Promise.all([pedir(url,10*60000,leerEquipo),
        futuro?pedir(url+'?fixture=true',10*60000,leerEquipo):[]]);
      const partidos=historialCarga([...(calendario||[]),...eventos],equipo,inicio,id,reloj());
      if(!partidos.length)return null;
      const intermedio=[...(agenda||[]),...eventos].some(e=>{
        const c=e?.competitions?.[0],estado=(c?.status||e?.status)?.type;
        return String(e?.id)!==String(id)&&Date.parse(e?.date)>ahora&&Date.parse(e.date)<fecha&&
          estado?.name==='STATUS_SCHEDULED'&&c?.competitors?.some(t=>String(t.team?.id)===String(equipo));
      });
      const ultimo=partidos[0], horas=(fecha-ultimo.fecha)/hora;
      const [a,b]=await Promise.all([situar(ultimo.sede),destino]);
      const mismo=ultimo.sede.id&&ultimo.sede.id===sede?.id;
      const km=mismo?0:distancia(a,b);
      return {intermedio,horas:Math.floor(horas),corto:!intermedio&&horas<72,
        siete:partidos.filter(p=>fecha-p.fecha<=7*dia).length,
        catorce:partidos.filter(p=>fecha-p.fecha<=14*dia).length,
        ciudad:ultimo.sede.ciudad,km,aprox:!mismo&&Boolean(a?.aproximada||b?.aproximada),
        parcial:!agenda||!calendario?.length||fecha-14*dia<Math.min(...calendario.map(e=>Date.parse(e.date)))};
    }));
  };
}

// Misma lectura en la APK, la web y Windows. Un cero real se muestra como cero.
export function filasCarga(datos){
  const valor=fn=>datos.map(x=>x?fn(x):'Sin datos');
  return [
    ['Entre inicios',...valor(x=>x.intermedio?'Juega antes':x.horas+' h')],
    ['Últimos 7 días',...valor(x=>String(x.siete))],
    ['Últimos 14 días',...valor(x=>String(x.catorce))],
    ['Sede anterior',...valor(x=>x.intermedio?'Pendiente':x.ciudad||'Sin datos')],
    ['Distancia',...valor(x=>x.intermedio?'Pendiente':x.km==null?'Sin datos':x.aprox&&x.km===0?'Misma ciudad':(x.aprox?'≈ ':'')+x.km+' km')]
  ];
}
export const notaCarga='Partidos finalizados en ESPN antes de esta cita. El calendario puede cambiar. Menos de 72 h entre inicios indica un intervalo corto. Distancia en línea recta entre sedes (≈ por ciudad). No mide el itinerario ni la fatiga individual.';

// Umbrales descriptivos para comparar el calendario. No se infiere fatiga
// física de un jugador ni se atribuyen trayectos a una escala de avión.
export function contextoCarga(datos,tiempo={}){
  const notas=[];
  for(const [i,d] of datos.entries()){
    if(!d||d.intermedio)continue;
    const avisos=[];
    if(d.horas<72)avisos.push('menos de 72 h entre inicios');
    if(d.catorce>=4)avisos.push(d.catorce+' partidos en 14 días');
    if(d.km>=1000)avisos.push('sedes a '+(d.aprox?'≈ ':'')+d.km+' km');
    if(avisos.length)notas.push((i?'Visita':'Local')+' · '+avisos.join(' · '));
  }
  const [a,b]=datos;
  if(a&&b&&!a.intermedio&&!b.intermedio&&!a.parcial&&!b.parcial&&Math.abs(a.horas-b.horas)>=24)
    notas.push((a.horas>b.horas?'Local':'Visita')+' · '+Math.abs(a.horas-b.horas)+' h más entre partidos');
  const calor=Number.isFinite(tiempo.sensacion)?tiempo.sensacion:tiempo.temperatura;
  const alertas=[];
  if(Number.isFinite(calor)&&(calor>=32||calor<=5))alertas.push((calor>=32?'calor':'frío')+' ('+calor+' °C)');
  if(tiempo.altitud>=1500)alertas.push('altitud ≈ '+Math.round(tiempo.altitud)+' m');
  if(tiempo.viento>=30)alertas.push('viento '+tiempo.viento+' km/h');
  if(tiempo.precipitacion>=1)alertas.push('precipitación '+tiempo.precipitacion+' mm');
  else if(tiempo.lluvia>=60)alertas.push('lluvia '+tiempo.lluvia+' %');
  if(alertas.length)notas.push('Entorno · '+alertas.join(' · '));
  return notas;
}
