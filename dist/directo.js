const codigos={premier:'eng.1',laliga:'esp.1',bundesliga:'ger.1',seriea:'ita.1',ligue1:'fra.1',brasil:'bra.1',argentina:'arg.1',eredivisie:'ned.1',primeira:'por.1','liga-mx':'mex.1',mls:'usa.1'};
const base='https://site.api.espn.com/apis/site/v2/sports/soccer/';
const formatoDia=new Intl.DateTimeFormat('en-CA',{year:'numeric',month:'2-digit',day:'2-digit',timeZone:'America/New_York'});
const hora=new Intl.DateTimeFormat('es-MX',{hour:'2-digit',minute:'2-digit'});
const normalizar=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const $=id=>document.getElementById(id);
function elemento(tag,clase,texto){
  const el=document.createElement(tag);if(clase)el.className=clase;if(texto!=null)el.textContent=texto;return el;
}
function diaProveedor(d){
  const p=Object.fromEntries(formatoDia.formatToParts(d).map(x=>[x.type,x.value]));
  return p.year+p.month+p.day;
}
export function fechasConsulta(ahora){
  const inicio=new Date(ahora);inicio.setHours(0,0,0,0);
  const fin=new Date(inicio);fin.setDate(fin.getDate()+1);
  return [...new Set([new Date(inicio.getTime()-3*3600000),ahora,new Date(fin.getTime()-1)].map(diaProveedor))];
}
async function solicitar(url,signal){
  const r=await fetch(url,{signal,credentials:'omit',cache:'no-store'});
  if(!r.ok)throw Error('ESPN '+r.status);return r.json();
}
export function normalizarPartido(e,liga,ahora){
  const c=e.competitions?.[0],st=c?.status||e.status;
  if(!c||!st?.type||!e.id)return null;
  if(liga.id==='liga-mx'&&!/apertura/i.test([e.season?.slug,e.seasonType?.name,e.season?.name].join(' ')))return null;
  const fecha=new Date(e.date),estado=st.type.state;
  if(!Number.isFinite(fecha.getTime()))return null;
  if(fecha.toDateString()!==ahora.toDateString() && !(estado==='in' && Math.abs(ahora-fecha)<8*3600000))return null;
  const equipo=lado=>{
    const t=c.competitors?.find(x=>x.homeAway===lado);
    if(!t?.team)return null;
    const id=String(t.team.id),nombre=t.team.displayName||t.team.name;
    const catalogo=liga.equipos.find(n=>liga.escudos?.[n]?.split('.')[0]===id);
    return {id,nombre,catalogo,marcador:t.score?.displayValue??(typeof t.score==='object'?null:t.score)};
  };
  const h=equipo('home'),a=equipo('away');if(!h||!a)return null;
  const textos={STATUS_HALFTIME:'Descanso',STATUS_POSTPONED:'Aplazado',STATUS_CANCELED:'Cancelado',STATUS_SUSPENDED:'Suspendido',STATUS_DELAYED:'Demorado',STATUS_ABANDONED:'Abandonado'};
  const etiqueta=textos[st.type.name]||(estado==='in'?'En juego · '+(st.displayClock||st.type.shortDetail||''):estado==='post'?'Finalizado':hora.format(fecha));
  return {id:String(e.id),liga,fecha,estado,etiqueta,h,a};
}

export function crearDirecto(ligas,abrirAnalisis){
  const selector=$('liveLeague'),filtro=$('liveFilter'),busqueda=$('liveSearch'),lista=$('liveList');
  for(const liga of ligas){const op=elemento('option',null,liga.nombre);op.value=liga.id;selector.append(op);}
  let activo=false,temporizador,peticion,detalleReq,abierto=null,generacion=0,cargando=false,datos=[],fallos=[],ultima=null;
  const cache=new Map();
  function cancelarDetalle(){detalleReq?.abort();detalleReq=null;}
  async function detalle(partido,contenedor){
    cancelarDetalle();const ctl=new AbortController();detalleReq=ctl;
    const timer=setTimeout(()=>ctl.abort(),10000);
    contenedor.textContent='Consultando estadísticas…';
    try{
      const data=await solicitar(base+codigos[partido.liga.id]+'/summary?event='+encodeURIComponent(partido.id),ctl.signal);
      if(!activo||detalleReq!==ctl)return;
      const getTeam=id=>data.boxscore?.teams?.find(t=>String(t.team?.id)===id)?.statistics||[];
      const h=getTeam(partido.h.id),a=getTeam(partido.a.id);
      contenedor.replaceChildren();
      const tabla=elemento('table','live-stats'),cab=tabla.createTHead().insertRow();
      for(const s of [partido.h.nombre,'Estadística',partido.a.nombre])cab.append(elemento('th',null,s));
      const body=tabla.createTBody();
      for(const [k,t] of [['wonCorners','Córners'],['yellowCards','Amarillas'],['redCards','Rojas'],['totalShots','Tiros'],['shotsOnTarget','A puerta'],['possessionPct','Posesión (%)']]){
        const val=arr=>{const v=arr.find(x=>x.name===k)?.displayValue;return v==null||v===''?null:v;};
        const l=val(h),v=val(a);if(l===null && v===null)continue;
        const row=body.insertRow();for(const texto of [l??'—',t,v??'—'])row.insertCell().textContent=texto;
      }
      if(body.rows.length)contenedor.append(tabla);else contenedor.textContent='ESPN aún no publicó las estadísticas de este partido.';
    }catch{if(detalleReq===ctl&&activo)contenedor.textContent='No se pudieron consultar las estadísticas. Intenta actualizar.';}
    finally{clearTimeout(timer);}
  }
  function pintar(){
    if(!activo)return;
    const consulta=normalizar(busqueda.value.trim());
    const visibles=datos.filter(p=>(filtro.value==='all'||p.estado==='in') && normalizar([p.h.nombre,p.a.nombre,p.h.catalogo,p.a.catalogo,p.liga.nombre].join(' ')).includes(consulta));
    const orden={in:0,pre:1,post:2};
    visibles.sort((a,b)=>(orden[a.estado]??3)-(orden[b.estado]??3)||a.fecha-b.fecha);
    lista.replaceChildren();cancelarDetalle();
    if(!visibles.length){
      if(cargando && !ultima)return;
      const vacio=elemento('article','panel empty-live');
      const texto=fallos.length&&!ultima?'No hay una consulta disponible. Pulsa Actualizar para reintentar.':fallos.length?'Sin coincidencias en los datos disponibles.':consulta?'Ningún partido coincide con tu búsqueda.':filtro.value==='in'?'En este momento no hay partidos en juego en estas ligas.':'No hay partidos en la jornada seleccionada.';
      vacio.append(elemento('p',null,texto));
      if(filtro.value!=='all'){const btn=elemento('button','btn secondary','Ver toda la jornada');btn.onclick=()=>{filtro.value='all';pintar();};vacio.append(btn);}
      lista.append(vacio);return;
    }
    for(const p of visibles){
      const card=elemento('article','panel live-card');const cabeza=elemento('div','live-meta');
      cabeza.append(elemento('span',null,p.liga.nombre),elemento('strong',p.estado==='in'?'onair':'',p.etiqueta+(p.vigente?'':' · dato anterior')));card.append(cabeza);
      const match=elemento('div','live-match');
      const score=p.estado==='pre'?'vs.':(p.h.marcador??'—')+' – '+(p.a.marcador??'—');
      match.append(elemento('span',null,p.h.nombre),elemento('b',null,score),elemento('span',null,p.a.nombre));card.append(match);
      const actions=elemento('div','live-actions');
      if(p.estado!=='pre'){
        const btn=elemento('button','btn secondary',abierto===p.id?'Ocultar estadísticas':'Estadísticas del partido');
        btn.setAttribute('aria-expanded',String(abierto===p.id));btn.onclick=()=>{abierto=abierto===p.id?null:p.id;pintar();};actions.append(btn);
      }
      if(p.estado!=='post' && p.h.catalogo && p.a.catalogo){
        const btn=elemento('button','btn secondary','Pronóstico prepartido');btn.onclick=()=>abrirAnalisis(p.liga,p.h.catalogo,p.a.catalogo);actions.append(btn);
      }
      card.append(actions);lista.append(card);
      if(abierto===p.id){const box=elemento('div','live-detail');card.append(box);detalle(p,box);}
    }
  }
  async function consultar(){
    if(!activo||document.hidden)return;
    peticion?.abort();const ctl=new AbortController();peticion=ctl;
    const turno=++generacion,ahora=new Date(),dias=fechasConsulta(ahora);
    cargando=true;$('liveRefresh').disabled=true;$('liveStatus').textContent='Consultando marcadores de ESPN…';
    if(!ultima)pintar();
    const limite=setTimeout(()=>ctl.abort(),13000);
    const grupos=ligas.filter(l=>!selector.value||l.id===selector.value);
    const consultas=grupos.flatMap(liga=>dias.map(async dia=>{
      const clave=liga.id+':'+dia;
      try{
        const j=await solicitar(base+codigos[liga.id]+'/scoreboard?dates='+dia,ctl.signal);
        if(!Array.isArray(j.events))throw Error();
        return {liga,clave,eventos:j.events,ok:true};
      }catch{return {liga,clave,eventos:cache.get(clave)||[],ok:false};}
    }));
    const respuestas=await Promise.all(consultas);clearTimeout(limite);
    if(!activo||turno!==generacion)return;
    const vigentes=new Set(respuestas.map(r=>r.clave));
    for(const k of cache.keys())if(!vigentes.has(k))cache.delete(k);
    const unicos=new Map();fallos=[...new Set(respuestas.filter(r=>!r.ok).map(r=>r.liga.nombre))];
    for(const r of respuestas){
      if(r.ok)cache.set(r.clave,r.eventos);
      for(const raw of r.eventos){
        const p=normalizarPartido(raw,r.liga,ahora);
        if(p && (r.ok||!unicos.has(p.id)))unicos.set(p.id,{...p,vigente:r.ok});
      }
    }
    datos=[...unicos.values()];cargando=false;
    if(respuestas.some(r=>r.ok))ultima=new Date();
    $('liveStatus').textContent=ultima?'Última consulta con datos · '+hora.format(ultima):'Sin actualización confirmada.';
    $('liveError').textContent=fallos.length?'Cobertura incompleta: '+fallos.join(', ')+'. Los marcadores anteriores pueden estar desactualizados.':'';
    $('liveRefresh').disabled=false;pintar();
  }
  selector.onchange=()=>{abierto=null;datos=[];ultima=null;fallos=[];consultar();};filtro.onchange=()=>{abierto=null;pintar();};busqueda.oninput=()=>{abierto=null;pintar();};
  $('liveRefresh').onclick=consultar;
  document.addEventListener('visibilitychange',()=>{if(activo&&!document.hidden)consultar();});
  return function mostrar(visible){
    if(activo===visible)return;
    activo=visible;clearInterval(temporizador);peticion?.abort();cancelarDetalle();generacion++;
    if(activo){consultar();temporizador=setInterval(consultar,60000);}
  };
}
