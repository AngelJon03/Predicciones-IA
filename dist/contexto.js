import {eventoMX,torneoMX} from './temporada.js';
import {normalizarSede,horaDeInicio} from './sede.js';
import {codigos} from './jornada.js';
import {reparto} from './modelo/predicciones.js';
import {idClub} from './historial.js';
import {clavePartido} from './fuerzas.js';

const dia = 86400000;
const estadosFinales = new Set(['STATUS_FULL_TIME','STATUS_FINAL']);
const iso = d => d.toISOString().slice(0,10);
const mes = d => iso(d).slice(0,7).replace('-','');

const zonas = {'super-lig':'Europe/Istanbul','saudi-pro':'Asia/Riyadh','liga-mx':'America/Mexico_City','liga-mx-femenil':'America/Mexico_City','liga-f':'Europe/Madrid',
  mls:'America/New_York',brasil:'America/Sao_Paulo',argentina:'America/Argentina/Buenos_Aires',
  premier:'Europe/London',laliga:'Europe/Madrid',ligue1:'Europe/Paris',primeira:'Europe/Lisbon',
  bundesliga:'Europe/Berlin',seriea:'Europe/Rome',eredivisie:'Europe/Amsterdam'};
const formatos=new Map();
function fechaLiga(d,liga){
  const zona=zonas[liga]||'UTC';
  if(!formatos.has(zona))formatos.set(zona,new Intl.DateTimeFormat('sv-SE',{timeZone:zona}));
  return formatos.get(zona).format(d);
}

export function datosPrevios(liga, fecha, eventos=[], ahora=new Date()) {
  const limite=fecha||fechaLiga(ahora,liga.id);
  const partidos=liga.partidos.filter(p=>p[0]<limite);
  const ocasiones={...liga.ocasiones}, nombres=new Map(liga.equipos.map(n=>[idClub(liga,n),n]));
  const agregados=[];
  for(const e of eventos){
    const c=e.competitions?.[0], st=c?.status?.type;
    if(!st?.completed||!estadosFinales.has(st.name)||!e.date||c.status.period>2)continue;
    if(liga.id==='liga-mx'&&!eventoMX(e))continue;
    const inicio=new Date(e.date);
    if(!Number.isFinite(+inicio)||inicio>=ahora)continue;
    const d=fechaLiga(inicio,liga.id);
    if(d<=liga.hasta||d>=limite)continue;
    const lados=['home','away'].map(k=>c.competitors?.find(t=>t.homeAway===k));
    if(!lados.every(t=>t?.team && nombres.has(String(t.team.id)) && t.score!=null && /^\d+$/.test(String(t.score)) && t.shootoutScore==null))continue;
    const [h,v]=lados.map(t=>nombres.get(String(t.team.id)));
    const row=[d,h,v,...lados.map(t=>Number(t.score))];
    if([...partidos.slice(-50),...agregados].some(p=>p[1]===h&&p[2]===v&&Math.abs(Date.parse(p[0])-Date.parse(d))<=dia))continue;
    agregados.push(row);
    const tiros=lados.map(t=>{
      const stat=k=>t.statistics?.find(s=>s.name===k)?.displayValue;
      return [stat('shotsOnTarget'),stat('totalShots')];
    });
    if(tiros.every(([a,t])=>/^\d+$/.test(a)&&/^\d+$/.test(t)&&Number(a)<=Number(t)) && tiros.some(([,t])=>Number(t)>0)){
      ocasiones[clavePartido(row)]=tiros.map(([a])=>Number(a));
    }
  }
  partidos.push(...agregados);
  partidos.sort((a,b)=>a[0].localeCompare(b[0]));
  return {...liga,partidos,ocasiones,hasta:partidos.at(-1)?.[0]||null,fechaPronostico:limite,incorporados:agregados.length};
}

export function tablaEquipos(datos, ids, liga, ahora) {
  const inicio=Date.parse(datos?.season?.startDate), fin=Date.parse(datos?.season?.endDate);
  if (!(inicio <= ahora && ahora <= fin)) return [];
  const grupos=(datos.children || []).flatMap(g=>[g,...(g.children || [])]);
  return ids.map(id=>{
    const gruposValidos=grupos.filter(g=>g.standings?.entries?.some(e=>String(e.team?.id)===id)
      && (liga!=='liga-mx' || g.name?.toLowerCase().includes(torneoMX(ahora).toLowerCase())));
    if(gruposValidos.length!==1) return null;
    const grupo=gruposValidos[0];
    const filas=grupo.standings.entries.map(e=>{
      const valor=k=>e.stats?.find(s=>s.name===k)?.value;
      return {id:String(e.team.id),pos:valor('rank'),pts:valor('points'),pj:valor('gamesPlayed'),zona:e.note?.description || ''};
    }).filter(r=>Number.isInteger(r.pos)&&r.pos>0&&Number.isFinite(r.pts)&&r.pj>0).sort((a,b)=>a.pos-b.pos);
    const propio=filas.find(f=>f.id===id);
    if(!propio) return null;
    const superior=filas.filter(f=>f.pos<propio.pos && f.zona!==propio.zona).at(-1);
    return {...propio,grupo:grupo.name,temporada:datos.season.displayName,
      objetivo:superior && superior.pts>=propio.pts ? {pos:superior.pos,diferencia:superior.pts-propio.pts,zona:superior.zona} : null};
  });
}

export function emparejar(eventos, ids, liga, ahora, idPreferido=null) {
  const validos=[];
  for(const e of new Map(eventos.map(e=>[e.id,e])).values()){
    const c=e.competitions?.[0], st=c?.status?.type;
    if(!st || !e.season || !e.id || (liga==='liga-mx'&&!eventoMX(e)))continue;
    const lados=['home','away'].map(s=>c.competitors?.find(t=>t.homeAway===s));
    if(!lados.every(t=>t?.team?.id))continue;
    const equipos=lados.map(t=>String(t.team.id));
    if(!ids.every(i=>equipos.includes(i)))continue;
    validos.push({id:String(e.id),fecha:new Date(e.date),equipos,cuotas:c.odds,estado:st,marcadores:lados.map(t=>t.score),
      sede:normalizarSede(c.venue),...horaDeInicio(c,e),pierna:c.leg?.value,fase:e.season.slug,temporada:e.season.year});
  }
  const inicio=new Date(ahora);inicio.setHours(0,0,0,0);
  const orden=e=>e.estado.state==='in'?0:e.fecha.toDateString()===ahora.toDateString()?1:2;
  const cruce=validos.filter(e=>e.fecha>=inicio && e.fecha<=+ahora+21*dia &&
    (e.estado.name==='STATUS_SCHEDULED'||e.estado.state==='in'||(e.estado.completed && e.fecha.toDateString()===ahora.toDateString())))
    .sort((a,b)=>Number(b.id===idPreferido)-Number(a.id===idPreferido)||orden(a)-orden(b)||a.fecha-b.fecha)[0];
  if(!cruce)return null;
  const fechaModelo=fechaLiga(cruce.fecha,liga);
  const info={ronda:cruce.fase,pierna:cruce.pierna,id:cruce.id, cuotas:cruce.cuotas,consultado:ahora, inicio:cruce.inicio, horaConfirmada:cruce.horaConfirmada, sede:cruce.sede, estado:cruce.estado.state, fecha:fechaModelo, local:cruce.equipos[0], vuelta:cruce.pierna===2, ida:null};
  if(!info.vuelta||!cruce.fase||!cruce.temporada)return info;
  const idas=validos.filter(e=>e.pierna===1&&e.temporada===cruce.temporada&&e.fase===cruce.fase&&
    e.fecha<cruce.fecha&&cruce.fecha-e.fecha<=42*dia&&e.estado.completed&&estadosFinales.has(e.estado.name)&&
    e.marcadores.every(x=>x!=null && /^\d+$/.test(String(x))));
  if(idas.length===1){
    const e=idas[0];
    info.ida={id:e.id,fecha:fechaLiga(e.fecha,liga),equipos:e.equipos,goles:e.marcadores.map(Number)};
  }
  return info;
}

export function margenVuelta(gl,gv,desventaja) {
  const h=reparto(gl),v=reparto(gv);
  let igualar=0,superar=0;
  for(let i=0;i<h.length;i++)for(let j=0;j<v.length;j++){
    if(i-j===desventaja)igualar+=h[i]*v[j];
    if(i-j>desventaja)superar+=h[i]*v[j];
  }
  return {igualar,superar};
}

export function crearConsultaContexto(solicitar=fetch) {
  const cache=new Map();
  function pedir(url,ahora){
    const previo=cache.get(url);
    if(previo && ahora-previo.hora<300000)return previo.promesa;
    const promesa=(async()=>{
      const controller=new AbortController(),limite=setTimeout(()=>controller.abort(),9000);
      try{
        const r=await solicitar(url,{signal:controller.signal,credentials:'omit'});
        if(!r.ok)throw Error('ESPN '+r.status);
        return await r.json();
      }finally{clearTimeout(limite);}
    })().catch(e=>{if(cache.get(url)?.promesa===promesa)cache.delete(url);throw e;});
    cache.set(url,{hora:+ahora,promesa});
    return promesa;
  }
  return async function consultar(liga,ids,ahora=new Date(),idPreferido=null){
    const codigo=liga.codigo||codigos[liga.id];
    const desde=new Date(+ahora-42*dia),hasta=new Date(+ahora+21*dia),meses=[];
    for(let d=new Date(Date.UTC(desde.getUTCFullYear(),desde.getUTCMonth(),1));d<=hasta;d.setUTCMonth(d.getUTCMonth()+1))meses.push(mes(d));
    const [tabla,...calendarios]=await Promise.allSettled([
      pedir('https://site.api.espn.com/apis/v2/sports/soccer/'+codigo+'/standings',ahora),
      ...meses.map(m=>pedir('https://site.api.espn.com/apis/site/v2/sports/soccer/'+codigo+'/scoreboard?dates='+m+'&limit=1000',ahora))
    ]);
    const validos=calendarios.filter(r=>r.status==='fulfilled'&&r.value.leagues?.some(l=>l.slug===codigo)&&Array.isArray(r.value.events)&&r.value.events.length<1000);
    const eventos=validos.flatMap(r=>r.value.events);
    const encuentro=emparejar(eventos,ids,liga.id,ahora,idPreferido);
    return {tabla:tabla.status==='fulfilled'?tablaEquipos(tabla.value,ids,liga.id,ahora):[],
      encuentro,eventos,base:datosPrevios(liga,encuentro?.fecha,eventos,ahora),completo:validos.length===meses.length,hora:ahora};
  };
}
