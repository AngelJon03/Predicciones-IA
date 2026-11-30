export const codigos={premier:'eng.1',laliga:'esp.1',bundesliga:'ger.1',seriea:'ita.1',ligue1:'fra.1',brasil:'bra.1',argentina:'arg.1',eredivisie:'ned.1',primeira:'por.1','liga-mx':'mex.1',mls:'usa.1'};
const base='https://site.api.espn.com/apis/site/v2/sports/soccer/';
const formatoDia=new Intl.DateTimeFormat('en-CA',{year:'numeric',month:'2-digit',day:'2-digit',timeZone:'America/New_York'});
export const hora=new Intl.DateTimeFormat('es-MX',{hour:'2-digit',minute:'2-digit'});
const incidencias={STATUS_POSTPONED:'Aplazado',STATUS_CANCELED:'Cancelado',STATUS_CANCELLED:'Cancelado',STATUS_SUSPENDED:'Suspendido',STATUS_DELAYED:'Demorado',STATUS_ABANDONED:'Abandonado'};
export const esDirecto=p=>p.fase==='juego'||p.fase==='descanso';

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
  return {id,nombre:t.team.displayName||t.team.name||catalogo||'Equipo',catalogo,marcador:marcador==null||marcador===''?null:String(marcador),penales:t.shootoutScore==null?null:String(t.shootoutScore)};
}
export function normalizarPartido(e,liga,ahora,conservarId=null){
  const c=e?.competitions?.[0],st=c?.status||e?.status;
  if(!c||!st?.type||!e.id)return null;
  if(liga.id==='liga-mx'&&!/apertura/i.test([e.season?.slug,e.seasonType?.name,e.season?.name].join(' ')))return null;
  const fecha=new Date(e.date),estado=st.type.state,id=String(e.id);
  if(!Number.isFinite(fecha.getTime()))return null;
  const enCurso=estado==='in' && ahora>=fecha && ahora-fecha<8*3600000;
  if(fecha.toDateString()!==ahora.toDateString() && !enCurso && id!==conservarId)return null;
  const h=lado(c.competitors?.find(t=>t.homeAway==='home'),liga);
  const a=lado(c.competitors?.find(t=>t.homeAway==='away'),liga);
  if(!h||!a)return null;
  const tipo=st.type.name;
  let fase='sin-confirmar',etiqueta='Estado por confirmar';
  if(incidencias[tipo]){fase='incidencia';etiqueta=incidencias[tipo];}
  else if(estado==='in'){
    fase=tipo==='STATUS_HALFTIME'?'descanso':'juego';
    etiqueta=fase==='descanso'?'Descanso':('En juego'+(st.displayClock?' · '+st.displayClock:''));
  }else if(estado==='post'&&st.type.completed!==false){fase='final';etiqueta='Finalizado';}
  else if(estado==='pre'){fase='previo';etiqueta='Programado · '+hora.format(fecha);}
  return {id,liga,fecha,estado,fase,etiqueta,h,a};
}

export function buscarCruce(datos,liga,local,visita,idPreferido=null){
  const prioridad=p=>esDirecto(p)?0:p.fase==='previo'?1:p.fase==='final'?2:3;
  const posibles=datos.filter(p=>p.liga.id===liga.id &&
    ((p.h.catalogo===local && p.a.catalogo===visita)||(p.h.catalogo===visita && p.a.catalogo===local)));
  posibles.sort((a,b)=>Number(b.vigente)-Number(a.vigente)||prioridad(a)-prioridad(b)||
    Number(b.id===idPreferido)-Number(a.id===idPreferido)||Number(b.h.catalogo===local)-Number(a.h.catalogo===local)||a.fecha-b.fecha);
  return posibles[0]||null;
}

export function crearFuenteJornada(){
  const cache=new Map();
  return async function leer(grupos,ahora,signal,{forzar=false,partido=null}={}){
    const hoy=fechasConsulta(ahora);
    const tareas=grupos.flatMap(liga=>{
      const dias=new Set(hoy);
      if(partido?.liga.id===liga.id)dias.add(diaProveedor(partido.fecha));
      return [...dias].map(async dia=>{
        const clave=liga.id+':'+dia,prev=cache.get(clave);
        if(!forzar && prev && !prev.revalidar && ahora-prev.instante<35000)return {...prev,liga,ok:true};
        try{
          const j=await solicitar(base+(liga.codigo||codigos[liga.id])+'/scoreboard?dates='+dia,signal);
          if(!Array.isArray(j.events))throw Error('Jornada inválida');
          const valor={eventos:j.events,instante:new Date()};
          if(!signal.aborted)cache.set(clave,valor);
          return {...valor,liga,ok:true};
        }catch{
          if(prev && cache.get(clave)===prev)prev.revalidar=true;
          return {liga,eventos:prev?.eventos||[],instante:prev?.instante,ok:false};
        }
      });
    });
    const respuestas=await Promise.all(tareas),unicos=new Map();
    let ultima=null;
    for(const r of respuestas){
      if(r.instante&&(!ultima||ultima<r.instante))ultima=r.instante;
      for(const e of r.eventos){
        const p=normalizarPartido(e,r.liga,ahora,partido?.liga.id===r.liga.id?partido.id:null);
        if(!p)continue;
        const previo=unicos.get(p.id);
        if(!previo || (r.ok&&!previo.vigente) || (r.ok===previo.vigente && r.instante>=previo.consultado)){
          unicos.set(p.id,{...p,vigente:r.ok,consultado:r.instante});
        }
      }
    }
    for(const [k,v] of cache)if(ahora-v.instante>36*3600000)cache.delete(k);
    return {datos:[...unicos.values()],ultima,fallos:[...new Set(respuestas.filter(r=>!r.ok).map(r=>r.liga.nombre))]};
  };
}
