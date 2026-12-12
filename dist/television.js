// Solo fichas públicas de la cartelera, nunca direcciones internas del vídeo.
const cartelera='https://vix.com/es-es/deportes';
const ligasMX=new Set(['liga-mx','liga-mx-femenil']);
const limpio=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
function club(s){
  const nombre=limpio(s.replace(/\s*\(f\)$/i,''));
  return ({chivas:'guadalajara',rayadas:'monterrey',pumas:'pumas unam','chivas de guadalajara':'guadalajara'})[nombre]||nombre;
}
export function programacion(html){
  const datos=html.match(/<script\b[^>]*\bid=["']__NEXT_DATA__["'][^>]*>([\s\S]*?)<\/script>/i);
  if(!datos)throw Error('Cartelera no disponible');
  const pendientes=[JSON.parse(datos[1])], eventos=[];
  while(pendientes.length){
    const nodo=pendientes.pop();
    if(!nodo||typeof nodo!=='object')continue;
    if(nodo.__typename!=='SportsEvent'){
      for(const x of Object.values(nodo))if(x&&typeof x==='object')pendientes.push(x);
      continue;
    }
    const id=/^transmission:matchid:(\d+_MX)$/.exec(nodo.id)?.[1];
    const torneo=nodo.tournament?.__ref;
    const inicio=Date.parse(nodo.playbackData?.kickoffDate);
    if(!id||!Number.isFinite(inicio)||typeof nodo.name!=='string')continue;
    const equipos=nodo.name.split(/\s+vs\.?\s+/i);
    if(equipos.length!==2)continue;
    const liga=torneo==='SportsTournament:MXF01'?'liga-mx-femenil':
      torneo==='SportsTournament:MX01'?'liga-mx':null;
    if(!liga||!html.includes('href="/live/transmission-matchid-'+id+'"'))continue;
    eventos.push({liga,inicio,equipos:equipos.map(club),gratis:Array.isArray(nodo.badges)&&
      nodo.badges.includes('FREE')&&!nodo.badges.includes('PREMIUM'),
      url:'https://vix.com/es-es/live/transmission-matchid-'+id});
  }
  return eventos;
}
export function buscarSenal(p,eventos){
  const local=club(p.h.catalogo||p.h.nombre),visita=club(p.a.catalogo||p.a.nombre);
  const lista=eventos.filter(e=>e.liga===p.liga.id&&Math.abs(e.inicio-p.fecha)<=15*60000&&
    e.equipos[0]===local&&e.equipos[1]===visita);
  return lista.length===1?lista[0]:null;
}
export function idYouTube(texto){
  try{
    const u=new URL(texto);
    if(u.protocol!=='https:'||u.username||u.password||u.port)return null;
    let id;
    if(u.hostname==='youtu.be')id=u.pathname.slice(1);
    else if(['www.youtube.com','youtube.com','m.youtube.com'].includes(u.hostname)){
      id=u.pathname==='/watch'?u.searchParams.get('v'):u.pathname.match(/^\/(?:live|embed)\/([^/]+)\/?$/)?.[1];
    }
    return /^[\w-]{11}$/.test(id||'')?id:null;
  }catch{return null;}
}
let siguiente=0,consulta;
function consultar(){
  if(Date.now()>=siguiente){
    siguiente=Date.now()+10*60000;
    const ctl=new AbortController(),timeout=setTimeout(()=>ctl.abort(),8000);
    consulta=fetch(cartelera,{credentials:'omit',signal:ctl.signal}).then(r=>{
      if(!r.ok)throw Error();
      return r.text();
    }).then(programacion).catch(()=>{siguiente=Date.now()+60000;return null;}).finally(()=>clearTimeout(timeout));
  }
  return consulta;
}
function enlace(texto,url){
  const a=document.createElement('a');
  a.textContent=texto+' ↗';a.href=url;a.target='_blank';a.rel='noopener noreferrer';
  return a;
}
const canales=[
  ['TV Azteca en vivo','https://envivo.tvazteca.com/'],
  ['Azteca Deportes Network','https://www.tvazteca.com/aztecadeportes/azteca-deportes-network-en-vivo/']
];
let activo;
export function cerrarVideo(contenedor){
  if(!activo||(contenedor&&!contenedor.contains(activo)))return;
  activo.classList.remove('tv-flotante');
  activo.replaceChildren();
  activo=null;
}

function boton(texto,accion){
  const b=document.createElement('button');
  b.type='button';b.className='btn secondary';b.textContent=texto;b.onclick=accion;
  return b;
}

function reproducir(video,origen,nombre,url){
  cerrarVideo();
  activo=video;
  const frame=document.createElement('iframe');
  frame.title=nombre;
  frame.allow='fullscreen; picture-in-picture; encrypted-media';
  frame.allowFullscreen=true;
  frame.referrerPolicy='strict-origin-when-cross-origin';
  // La página del canal se mantiene dentro del recuadro, sin navegar la pestaña.
  if(origen.tagName==='BUTTON'){
    frame.setAttribute('sandbox','allow-scripts allow-same-origin allow-forms allow-presentation');
    frame.className='tv-canal';
  }
  frame.src=url;
  const barra=document.createElement('div');
  barra.className='tv-barra';
  const titulo=document.createElement('strong');
  titulo.textContent=nombre;
  const fijar=boton('Fijar video',()=>{
    const fijo=video.classList.toggle('tv-flotante');
    fijar.textContent=fijo?'Volver':'Fijar video';
    fijar.setAttribute('aria-pressed',String(fijo));
    if(!fijo)video.scrollIntoView({block:'nearest'});
  });
  fijar.setAttribute('aria-pressed','false');
  const cerrar=boton('Cerrar',()=>{cerrarVideo();origen.focus({preventScroll:true});});
  barra.append(titulo,fijar,cerrar);
  video.append(barra,frame);
  video.scrollIntoView?.({block:'nearest'});
}

export function crearTV(p){
  const tv=document.createElement('details');
  tv.className='guia-tv';
  tv.innerHTML=`<summary>Ver partido · TV y video</summary>
    <div class="tv-cuerpo">
      <p class="sub">Canales de México · Señal general. Comprueba si están pasando este partido.</p>
      <div class="tv-canales"></div>
      <div class="tv-video"></div>
      <form><label>Directo oficial de YouTube<input type="url" required placeholder="https://www.youtube.com/live/…" autocomplete="off"></label><button class="btn secondary" type="submit">Ver aquí</button></form>
      <p class="sub">Si el canal restringe el video por región o por dispositivo, consulta su sitio oficial.</p>
      <details class="tv-externos"><summary>Consultar otras opciones fuera de Cancha Lab ↗</summary>
        <div class="tv-senal" role="status"></div><nav aria-label="Carteleras oficiales"></nav>
      </details>
    </div>`;
  const nav=tv.querySelector('nav'),estado=tv.querySelector('.tv-senal'),video=tv.querySelector('.tv-video');
  const form=tv.querySelector('form'),input=form.querySelector('input');
  const liga=p.liga.id;
  for(const [nombre,url] of canales){
    const b=boton(nombre,()=>reproducir(video,b,nombre,url));
    tv.querySelector('.tv-canales').append(b);
    nav.append(enlace(nombre,url));
  }
  if(liga==='liga-mx-femenil')nav.append(enlace('Canal de Liga MX Femenil','https://www.youtube.com/@ligabbvamxfemenil/streams'));
  if(ligasMX.has(liga))nav.append(enlace('Cartelera de ViX',cartelera));
  nav.append(enlace('Guía de TUDN','https://www.tudn.com/mx/futbol/partidos-de-futbol-para-hoy-en-vivo'));
  tv.ontoggle=()=>{if(!tv.open)cerrarVideo(tv);};
  const externos=tv.querySelector('.tv-externos');
  externos.ontoggle=async()=>{
    if(!externos.open||!ligasMX.has(liga))return;
    estado.textContent='Consultando ViX México…';
    const eventos=await consultar();
    if(!externos.open)return;
    const emision=eventos&&buscarSenal(p,eventos);
    if(emision)estado.replaceChildren(enlace(emision.gratis?'Ver en ViX · Anunciado gratis en México':'Ver en ViX · Consulta el acceso',emision.url));
    else estado.textContent=eventos?'Sin transmisión confirmada en ViX México.':'No se pudo consultar ViX. Revisa la cartelera oficial.';
  };
  input.oninput=()=>input.setCustomValidity('');
  form.onsubmit=e=>{
    e.preventDefault();
    const id=idYouTube(input.value.trim());
    if(!id){input.setCustomValidity('Usa el enlace de un video o directo de YouTube.');input.reportValidity();return;}
    reproducir(video,input,'YouTube · '+p.h.nombre+' vs. '+p.a.nombre,'https://www.youtube-nocookie.com/embed/'+id+'?playsinline=1');
    nav.querySelector('[data-youtube]')?.remove();
    const alterno=enlace('Abrir en YouTube','https://www.youtube.com/watch?v='+id);
    alterno.dataset.youtube=id;nav.prepend(alterno);
  };
  return tv;
}
