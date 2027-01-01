import {eventoMX,torneoMX,vigenteMX} from './temporada.js';
import {final90,totales} from './veredicto.js';
import {golesPartido} from './goles.js';
import {normalizarSede,horaDeInicio} from './sede.js';
export const codigos={premier:'eng.1',laliga:'esp.1',bundesliga:'ger.1',seriea:'ita.1',ligue1:'fra.1',brasil:'bra.1',argentina:'arg.1',eredivisie:'ned.1',primeira:'por.1','liga-mx':'mex.1',mls:'usa.1'};
const base='https://site.api.espn.com/apis/site/v2/sports/soccer/';
const formatoDia=new Intl.DateTimeFormat('en-CA',{year:'numeric',month:'2-digit',day:'2-digit',timeZone:'America/New_York'});
export const hora=new Intl.DateTimeFormat('es-MX',{hour:'2-digit',minute:'2-digit'});
const incidencias={STATUS_POSTPONED:'Aplazado',STATUS_CANCELED:'Cancelado',STATUS_CANCELLED:'Cancelado',STATUS_SUSPENDED:'Suspendido',STATUS_DELAYED:'Demorado',STATUS_ABANDONED:'Abandonado'};
export const esDirecto=p=>p.fase==='juego'||p.fase==='descanso';

function finVentana(ahora,dias){
  const fin=new Date(ahora);fin.setHours(0,0,0,0);fin.setDate(fin.getDate()+dias+1);return fin;
}
function diaProveedor(d){
  const p=Object.fromEntries(formatoDia.formatToParts(d).map(x=>[x.type,x.value]));
  return p.year+p.month+p.day;
}
export function fechasConsulta(ahora){
  const inicio=new Date(ahora);inicio.setHours(0,0,0,0);
  const fin=new Date(inicio);fin.setDate(fin.getDate()+1);
  const desde=new Date(Math.min(inicio.getTime(),ahora.getTime()-8*3600000));
  return [...new Set([desde,inicio,ahora,new Date(fin.getTime()-1)].map(diaProveedor))];
}
async function solicitar(url,signal){
  const r=await fetch(url,{signal,credentials:'omit',cache:'no-store'});
  if(!r.ok)throw Error('ESPN '+r.status);
  return r.json();
}
export function consultarFicha(p,signal){
  return solicitar(base+(p.liga.codigo||codigos[p.liga.id])+'/summary?event='+encodeURIComponent(p.id),signal);
}
function lado(t,liga){
  if(!t?.team?.id)return null;
  const id=String(t.team.id);
  const catalogo=liga.equipos.find(n=>(liga.ids?.[n]||liga.escudos?.[n]?.split('.')[0])===id);
  const marcador=typeof t.score==='object'?t.score?.displayValue??t.score?.value:t.score;
  return {id,color:t.team.color,alterno:t.team.alternateColor,nombre:t.team.displayName||t.team.name||catalogo||'Equipo',catalogo,marcador:marcador==null||marcador===''?null:String(marcador),penales:t.shootoutScore==null?null:String(t.shootoutScore)};
}
export function normalizarPartido(e,liga,ahora,conservarId=null,diasFuturos=0){
  const c=e?.competitions?.[0],st=c?.status||e?.status;
  if(!c||!st?.type||!e.id)return null;
  if(liga.id==='liga-mx'&&!eventoMX(e))return null;
  const fecha=new Date(e.date),estado=st.type.state,id=String(e.id);
  if(!Number.isFinite(fecha.getTime()))return null;
  const enCurso=estado==='in' && ahora>=fecha && ahora-fecha<8*3600000;
  if(diasFuturos>0){
    if(estado!=='pre'||incidencias[st.type.name]||fecha<ahora||fecha>=finVentana(ahora,diasFuturos))return null;
  }else if(fecha.toDateString()!==ahora.toDateString() && !enCurso && id!==conservarId)return null;
  const h=lado(c.competitors?.find(t=>t.homeAway==='home'),liga);
  const a=lado(c.competitors?.find(t=>t.homeAway==='away'),liga);
  if(!h||!a)return null;
  const tipo=st.type.name, horario=horaDeInicio(c,e);
  if(liga.id==='liga-mx')liga={...liga,nombre:'Liga MX · '+torneoMX(fecha)};
  let fase='sin-confirmar',etiqueta='Estado por confirmar';
  if(incidencias[tipo]){fase='incidencia';etiqueta=incidencias[tipo];}
  else if(estado==='in'){
    fase=tipo==='STATUS_HALFTIME'?'descanso':'juego';
    etiqueta=fase==='descanso'?'Descanso':('En juego'+(st.displayClock?' · '+st.displayClock:''));
  }else if(estado==='post'&&st.type.completed!==false){fase='final';etiqueta='Finalizado';}
  else if(estado==='pre'){fase='previo';etiqueta=horario.horaConfirmada?'Programado · '+hora.format(fecha):'Programado · horario por confirmar';}
  const reloj=fase==='juego' && /^\d{1,3}(?:[+:]\d{1,2})?['’′]?$/.test(st.displayClock||'')?st.displayClock:null;
  const corre=Boolean(reloj && tipo!=='STATUS_PENALTIES' && !/SHOOTOUT|BREAK|PENALTIES/.test(tipo));
  return {id,liga,fecha,estado,fase,etiqueta,h,a,reloj,corre,final90:final90(c),totales:totales(c.competitors,[h.id,a.id]),cuotas:c.odds,
    expulsiones:(c.details||[]).filter(d=>d.redCard||/^(?:red-card|yellow-red-card|second-yellow-card)$/i.test(d.type?.type)).map(d=>({
      equipo:String(d.team?.id),minuto:d.clock?.displayValue,autor:d.athletesInvolved?.[0]?.displayName
    })),goles:golesPartido(c.details),sede:normalizarSede(c.venue),...horario};
}

export function buscarCruce(datos,liga,local,visita,idPreferido=null){
  const prioridad=p=>esDirecto(p)?0:p.fase==='previo'?1:p.fase==='final'?2:3;
  const posibles=datos.filter(p=>p.liga.id===liga.id &&
    ((p.h.catalogo===local && p.a.catalogo===visita)||(p.h.catalogo===visita && p.a.catalogo===local)));
  posibles.sort((a,b)=>Number(b.vigente)-Number(a.vigente)||prioridad(a)-prioridad(b)||
    Number(b.id===idPreferido)-Number(a.id===idPreferido)||Number(b.h.catalogo===local)-Number(a.h.catalogo===local)||a.fecha-b.fecha);
  return posibles[0]||null;
}

export function crearFuenteJornada(alRecibir){
  const cache=new Map();
  return async function leer(grupos,ahora,signal,{forzar=false,partido=null,diasFuturos=0,agenda=false,historial=false,diasArchivo=7}={}){
    const hoy=diasFuturos>0?[diaProveedor(ahora).slice(0,6),diaProveedor(new Date(finVentana(ahora,diasFuturos)-1)).slice(0,6)]:fechasConsulta(ahora);
    if(agenda)hoy.push(diaProveedor(new Date(+ahora-8*3600000)).slice(0,6));
    if(historial)for(let i=0;i<=diasArchivo+1;i+=7)hoy.push(diaProveedor(new Date(+ahora-i*86400000)).slice(0,6));
    if(historial)hoy.push(diaProveedor(new Date(+ahora-(diasArchivo+1)*86400000)).slice(0,6));
    const tareas=grupos.flatMap(liga=>{
      const dias=new Set(hoy);
      if(!diasFuturos && partido?.liga.id===liga.id)dias.add(diaProveedor(partido.fecha));
      return [...dias].map(dia=>async()=>{
        const clave=liga.id+':'+dia,prev=cache.get(clave);
        const activa=prev?.eventos.some(e=>((e.competitions?.[0]?.status||e.status)?.type?.state==='in'));
        const proxima=prev&&!activa&&!diasFuturos&&prev.eventos.some(e=>{
          const delta=Date.parse(e.date)-ahora;
          return (e.competitions?.[0]?.status||e.status)?.type?.state==='pre'&&delta<=60000&&delta>=-900000;
        });
        const ttl=agenda?55000:diasFuturos?300000:activa?4000:proxima?10000:prev?.eventos.length?60000:180000;
        if(!forzar && prev && !prev.revalidar && ahora-prev.instante<ttl)return {...prev,liga,ok:true};
        try{
          const j=await solicitar(base+(liga.codigo||codigos[liga.id])+'/scoreboard?dates='+dia+(diasFuturos?'&limit=1000':''),signal);
          if(!Array.isArray(j.events) || (diasFuturos && j.events.length>=1000))throw Error('Jornada inválida');
          const valor={eventos:j.events,instante:new Date()};
          // Una liga lenta no debe retener los avisos de las demás. Las consultas
          // mensuales pueden solaparse con la jornada y no alimentan este canal.
          if(!signal.aborted){
            if(cache.get(clave)?.inicio>+ahora)return {...cache.get(clave),liga,ok:true};
            valor.inicio=+ahora;
            cache.set(clave,valor);
            if(alRecibir&&!diasFuturos&&!historial){
              const partidos=j.events.map(e=>normalizarPartido(e,liga,ahora))
                .filter(Boolean).map(p=>({...p,vigente:true,consultado:valor.instante}));
              alRecibir(partidos);
            }
          }
          return {...valor,liga,ok:true};
        }catch{
          if(prev && cache.get(clave)===prev)prev.revalidar=true;
          return {liga,eventos:prev?.eventos||[],instante:prev?.instante,ok:false};
        }
      });
    });
    const respuestas=new Array(tareas.length);
    let siguiente=0;
    await Promise.all(Array.from({length:Math.min(6,tareas.length)},async()=>{
      while(siguiente<tareas.length && !signal.aborted){
        const i=siguiente++;
        respuestas[i]=await tareas[i]();
      }
    }));
    const unicos=new Map();
    let ultima=null;
    for(const r of respuestas){
      if(!r)continue;
      if(r.instante&&(!ultima||ultima<r.instante))ultima=r.instante;
      for(const e of r.eventos){
        const enCurso=agenda&&(e.competitions?.[0]?.status||e.status)?.type?.state==='in';
        const pasado=historial&&(e.competitions?.[0]?.status||e.status)?.type?.state==='post';
        if(pasado&&(Date.parse(e.date)>+ahora||+ahora-Date.parse(e.date)>diasArchivo*86400000))continue;
        const conservar=pasado?String(e.id):partido?.liga.id===r.liga.id?partido.id:null;
        const p=normalizarPartido(e,r.liga,ahora,conservar,enCurso||pasado?0:diasFuturos);
        if(pasado&&p?.fase!=='final')continue;
        if(enCurso&&(!p||!esDirecto(p)||p.fecha>ahora||ahora-p.fecha>=8*3600000))continue;
        if(!p)continue;
        const previo=unicos.get(p.id);
        if(!previo || (r.ok&&!previo.vigente) || (r.ok===previo.vigente && r.instante>=previo.consultado)){
          unicos.set(p.id,{...p,vigente:r.ok,consultado:r.instante});
        }
      }
    }
    for(const [k,v] of cache)if(ahora-v.instante>36*3600000)cache.delete(k);
    // Reutilizar el calendario descargado para detectar el cierre sin otra petición.
    const torneo=vigenteMX(ahora,respuestas.flatMap(r=>r?.liga.id==='liga-mx'?r.eventos:[]));
    return {torneo,datos:[...unicos.values()],ultima,fallos:[...new Set(respuestas.filter(r=>r&&!r.ok).map(r=>r.liga.nombre))]};
  };
}
