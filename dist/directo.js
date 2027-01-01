import {iniciarAvisos,pintarProyeccion} from './avisos.js';
import {pintarAciertos} from './aciertos.js';
import {filtroPartido} from './explorar.js';
import {favoritos,guardarFavoritos,calendario} from './seguimiento.js';
import {pintarMomento} from './momento.js';
import {crearTV,cerrarVideo} from './television.js';
import {mostrarVAR} from './var.js';
import {pintarGoles} from './goles.js';
import {completarHorario} from './horario-historico.js';
import {montarCuentaRegresiva} from './cuenta-regresiva.js';
import {logoLiga} from './logos-ligas.js';
import {buscarCruce,crearFuenteJornada,esDirecto,hora} from './jornada.js';
import {nombre} from './partidos.js';
import {conservarPosicion} from './posicion-vivo.js';
import {consultarParte,fechaEncuentro,mostrarFichaPartido} from './ficha-partido.js';
export {normalizarPartido,fechasConsulta} from './jornada.js';

const $=id=>document.getElementById(id);
function elemento(tag,clase,texto){
  const el=document.createElement(tag);
  if(clase)el.className=clase;
  if(texto!=null)el.textContent=texto;
  return el;
}
function boton(texto,accion,clase='btn secondary'){
  const btn=elemento('button',clase,texto);btn.type='button';btn.onclick=accion;return btn;
}
const horaConsulta=new Intl.DateTimeFormat('es-MX',{hour:'2-digit',minute:'2-digit',second:'2-digit'});
const fechaAgenda=new Intl.DateTimeFormat('es-MX',{weekday:'long',day:'numeric',month:'long'});
const nombreEquipo=t=>t.catalogo?nombre(t.catalogo):t.nombre;
function marcador(p){
  if(p.estado==='pre'||(p.h.marcador==null&&p.a.marcador==null))return 'vs.';
  return (p.h.marcador??'—')+' – '+(p.a.marcador??'—');
}
// El mayor recuento no implica una ventaja (por ejemplo, en tarjetas).
export function ladoMayor(local,visita){
  const numero=valor=>{
    const texto=String(valor).trim().replace(/\s*%$/,'').replace(',','.');
    return /^\d+(?:\.\d+)?$/.test(texto)?Number(texto):NaN;
  };
  const a=numero(local), b=numero(visita);
  return a>b?'local':b>a?'visita':null;
}

export function agregarEstadistica(body,[local,etiqueta,visita]){
  const fila=body.insertRow(), mayor=ladoMayor(local,visita);
  function dato(valor,lado){
    const celda=fila.insertCell();
    celda.textContent=valor;
    if(mayor===lado){
      celda.className='dato-mayor';
      celda.append(elemento('span','solo-lector',' (valor más alto)'));
    }
  }
  dato(local,'local');
  const titulo=elemento('th',null,etiqueta);
  titulo.scope='row';fila.append(titulo);
  dato(visita,'visita');
}

const medidas=[['wonCorners','Córners'],['yellowCards','Amarillas'],['redCards','Rojas'],['totalShots','Tiros'],['shotsOnTarget','A puerta'],['possessionPct','Posesión (%)']];

export function crearDirecto(ligas,{abrirAnalisis,irAlDirecto,crest,alActualizarAnalisis}){
  const selector=$('liveLeague'),filtro=$('liveFilter'),busqueda=$('liveSearch'),lista=$('liveList');
  const avisos=iniciarAvisos(crest);
  const leer=crearFuenteJornada(avisos.detectar),fichas=new Map();
  // Reutiliza las respuestas diarias del directo aunque el usuario cambie de pestaña.
  let radar;
  async function vigilar(){
    if(document.hidden||radar||!avisos.globales())return;
    const ctl=radar=new AbortController();
    const limite=setTimeout(()=>ctl.abort(),4800);
    try{
      const res=await leer(ligas,new Date(),ctl.signal);
      if(!ctl.signal.aborted)avisos.detectar(res.datos);
    }finally{
      clearTimeout(limite);
      if(radar===ctl)radar=null;
    }
  }
  setInterval(vigilar,5000);
  setTimeout(vigilar,900);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){radar?.abort();radar=null;}
    else vigilar();
  });
  const grupos=new Map(), tarjetas=new Map(), fechas=new Map(), pendientes=new WeakMap(), oncesAbiertos=new Set();
  const observador=typeof IntersectionObserver==='function'?new IntersectionObserver(entradas=>{
    for(const {target,isIntersecting} of entradas)if(isIntersecting){
      observador.unobserve(target);
      const partido=pendientes.get(target);
      if(partido && target.isConnected){
        pendientes.delete(target);
        mostrarFichaPartido(target,partido,partido.alRecibirParte);
      }
    }
  },{rootMargin:'120px'}):null;
  const proximos=()=>filtro.value==='proximos';
  for(const liga of ligas){
    const grupo=liga.grupo||'Ligas varoniles';
    if(!grupos.has(grupo)){const bloque=document.createElement('optgroup');bloque.label=grupo;grupos.set(grupo,bloque);selector.append(bloque);}
    const op=elemento('option',null,liga.nombre);op.value=liga.id;grupos.get(grupo).append(op);
  }
  let modo='guardados',seleccion=null,enfocado=null,preferido=null,abierto=null,cruce=null;
  let ultimaConsulta=0;
  let datos=[],fallos=[],ultima=null,cargando=false,temporizador,peticion,detalleReq,generacion=0;
  const vigente=()=>modo==='directo'||modo==='analisis';
  function cancelarDetalle(){detalleReq?.ctl.abort();detalleReq=null;}

  const clubes=favoritos(),solo=$('soloFavoritos');
  let filtrar=false;
  function pintarFavoritos(){
    if(!clubes.size)filtrar=false;
    $('seguimiento').hidden=Boolean(enfocado)||!clubes.size;
    solo.setAttribute('aria-pressed',String(filtrar));
    solo.textContent=filtrar?'★ Solo favoritos':'☆ Solo favoritos';
    $('misClubes').replaceChildren(...Array.from(clubes,([id,n])=>{
      const quitar=boton(n+' ×',()=>alternar(id,n),'club-chip');
      quitar.setAttribute('aria-label','Dejar de seguir a '+n);
      return quitar;
    }));
  }
  function alternar(id,n){
    if(clubes.has(id))clubes.delete(id);else clubes.set(id,n);
    $('avisoFavoritos').textContent=guardarFavoritos(clubes)?'':'Tus favoritos solo estarán disponibles en esta sesión.';
    pintarFavoritos();
    pintarLista();
  }
  solo.onclick=()=>{filtrar=!filtrar;pintarFavoritos();pintarLista();};
  pintarFavoritos();

  function equipoVisual(t,liga,local){
    const bloque=elemento('div','side-club '+(local?'home-side':'away-side'));
    const escudo=elemento('div','live-crest');
    if(t.catalogo)escudo.innerHTML=crest(t.catalogo,liga);
    else if(/^\d+$/.test(t.id)){
      const img=document.createElement('img');img.width=64;img.height=64;img.alt='';img.decoding='async';img.referrerPolicy='no-referrer';
      img.dataset.club=t.nombre;img.src='https://a.espncdn.com/i/teamlogos/soccer/500-dark/'+t.id+'.png';escudo.append(img);
    }else escudo.append(elemento('small','missing-crest','Sin escudo'));
    const rotulo=elemento('div','side-name');
    rotulo.append(elemento('small',null,local?'LOCAL':'VISITANTE'),elemento('strong',null,nombreEquipo(t)));
    const estrella=boton('',()=>alternar(t.id,nombreEquipo(t)),'seguir-club');
    estrella.dataset.equipo=t.id;
    estrella.setAttribute('aria-label','Seguir a '+nombreEquipo(t));
    rotulo.append(estrella);
    bloque.append(escudo,rotulo);return bloque;
  }
  function resaltarCambio(nodo,clase){
    nodo.classList.remove(clase);
    // Sólo se reinicia la animación al recibir un valor diferente.
    void nodo.offsetWidth;
    nodo.classList.add(clase);
  }
  function cambioMarcador(anterior,p){
    return anterior?.id===p.id && anterior.liga.id===p.liga.id && anterior.estado!=='pre' &&
      p.vigente && [anterior,p].every(j=>j.h.marcador!=null && j.a.marcador!=null) &&
      marcador(anterior)!==marcador(p);
  }
  function pintarEstado(chip,p,anterior){
    chip.replaceChildren();
    chip.classList.remove('estado-juego','estado-descanso','estado-previo');
    if(p.vigente && ['juego','descanso','previo'].includes(p.fase))chip.classList.add('estado-'+p.fase);
    if(p.fase==='juego'&&p.reloj){
      chip.append('En juego · ',elemento('span',p.vigente&&p.corre?'reloj-palpitante':'reloj-minuto',p.reloj));
    }else if(p.fase==='descanso'){
      chip.textContent='MT · Medio tiempo';
    }else if(p.fase==='previo'){
      chip.textContent='Por iniciar · '+fechaEncuentro(p.fecha,p.horaConfirmada);
    }else if(p.fase==='final'){
      const inicio=elemento('time','inicio-final');
      completarHorario(inicio,p.liga,[p.fecha.toISOString().slice(0,10),null,null,null,null,null,p.id],true,p.horaConfirmada?p.inicio:null);
      chip.append('Finalizado · ',inicio);
    }else chip.textContent=p.etiqueta;
    if(!p.vigente)chip.append(' · dato anterior');
    if(p.vigente && anterior?.id===p.id && (anterior.fase!==p.fase || anterior.reloj!==p.reloj)){
      resaltarCambio(chip,'cambio-tiempo');
    }
    return chip;
  }
  const consultasVAR=new WeakMap();
  async function revisarVAR(root,p,panel){
    const clave=p?.liga.id+':'+p?.id;
    let estado=consultasVAR.get(root);
    if(estado?.clave!==clave){
      estado={clave,hora:0};
      consultasVAR.set(root,estado);
      mostrarVAR(root,null,false);
    }
    const activo=p?.fase==='juego'&&p.vigente;
    estado.activo=activo;
    estado.partido=p;
    pintarMomento(panel,p,estado.momento,estado.recibido,estado.fallo);
    mostrarVAR(root,estado.datos,activo&&Date.now()-estado.recibido<30000);
    if(!p||!['juego','descanso','final'].includes(p.fase)||!p.vigente||estado.cargando||document.hidden)return;
    if(!activo&&estado.fase===p.fase&&estado.datos&&!(p.fase==='descanso'&&estado.fallo))return;
    if(estado.fase===p.fase&&Date.now()-estado.hora<9000)return;
    estado.hora=Date.now();estado.fase=p.fase;estado.cargando=true;
    try{
      const parte=await consultarParte(p.liga,p.id,[p.h.id,p.a.id],true,true);
      if(consultasVAR.get(root)!==estado||!root.isConnected||estado.partido.fase!==p.fase)return;
      estado.fallo=!parte.momento;
      if(parte.momento)estado.momento=parte.momento;
      pintarMomento(panel,estado.partido,estado.momento,estado.fallo?estado.recibido:Date.now(),estado.fallo);
      if(!parte.varPartido)return;
      if(modo==='directo'&&estado.activo)avisos.revision(p,parte.varPartido);
      estado.datos=parte.varPartido;estado.recibido=Date.now();
      mostrarVAR(root,estado.datos,estado.activo&&!document.hidden);
    }finally{estado.cargando=false;}
  }
  function pintarAviso(){
    if(modo!=='analisis'||!seleccion)return;
    const {liga,local,visita}=seleccion;
    const anterior=cruce;
    cruce=preferido?datos.find(p=>p.id===preferido.id&&p.liga.id===liga.id)||
      {...preferido,vigente:false}:buscarCruce(datos,liga,local,visita);
    const panel=$('fixtureBanner'),accion=$('fixtureAction'),reintentar=$('fixtureRetry');
    const detalle=$('fixtureInfo'),titulo=$('fixtureTitle'),marca=$('fixtureLabel');
    revisarVAR($('fixtureVAR'),cruce);
    const goles=$('fixtureGoals');
    if(cruce)pintarGoles(goles,cruce);
    goles.hidden=!cruce||!goles.childElementCount;
    accion.hidden=!cruce;reintentar.hidden=!fallos.length||cargando;
    panel.classList.toggle('is-playing',Boolean(cruce?.vigente&&cruce.fase==='juego'));
    if(!cruce){
      marca.classList.remove('estado-juego','estado-descanso','estado-previo');
      marca.textContent='Jornada de hoy';
      titulo.textContent=cargando?'Consultando el cruce…':fallos.length?'Estado del partido sin confirmar':'Sin cruce en la jornada de hoy';
      detalle.textContent=fallos.length?'ESPN no pudo confirmar esta jornada.':cargando?'ESPN · '+liga.nombre:'Puedes analizar este enfrentamiento como escenario.';
      return;
    }
    const p=cruce;
    if(p.vigente)preferido=p;
    pintarEstado(marca,p,anterior);
    const tantos=elemento('span','tantos-aviso',marcador(p));
    titulo.replaceChildren(nombreEquipo(p.h)+'  ',tantos,'  '+nombreEquipo(p.a));
    if(cambioMarcador(anterior,p))resaltarCambio(tantos,'cambio-marcador');
    detalle.textContent=(p.h.catalogo!==local?'Sede real invertida respecto al escenario. ':'')+
      (p.vigente?'ESPN · Consulta ':'ESPN · Última confirmación ')+hora.format(p.consultado);
    accion.textContent=!p.vigente?'Ver último dato':esDirecto(p)?'Ver en vivo':p.fase==='final'?'Ver resultado':'Ver partido';
  }
  $('fixtureAction').onclick=()=>{
    if(!cruce)return;
    enfocado=cruce;abierto=cruce.fase==='previo'?null:cruce.id;
    irAlDirecto();
    $('liveFocusTitle').focus();
  };
  $('fixtureRetry').onclick=()=>consultar(true);

  function tablaEstadisticas(p,contenedor,ficha,nota,anterior){
    contenedor.replaceChildren();
    if(ficha?.filas.length){
      const tabla=elemento('table','live-stats'),cab=tabla.createTHead().insertRow();
      tabla.setAttribute('aria-label','Estadísticas del partido');
      for(const etiqueta of [nombreEquipo(p.h),'Estadística',nombreEquipo(p.a)])cab.append(elemento('th',null,etiqueta));
      const body=tabla.createTBody();
      for(const fila of ficha.filas){
        agregarEstadistica(body,fila);
        const antes=anterior?.filas.find(f=>f[1]===fila[1]);
        if(antes)for(const i of [0,2]){
          if(antes[i]!==fila[i]&&fila[i]!=='—')body.lastElementChild.cells[i].classList.add('dato-nuevo');
        }
      }
      contenedor.append(tabla);
    }
    if(nota)contenedor.append(elemento('p','sub',nota));
  }
  async function detalle(p,contenedor,forzar){
    const clave=p.liga.id+":"+p.id;
    const previa=fichas.get(clave);
    if(previa&&!contenedor.firstChild)tablaEstadisticas(p,contenedor,previa,previa.filas.length?'ESPN · Consulta '+hora.format(previa.hora):'ESPN aún no publicó las estadísticas.');
    if(previa&&!forzar&&previa.fase===p.fase&&Date.now()-previa.hora<(esDirecto(p)?9000:35000))return;
    if(detalleReq?.contenedor===contenedor)return;
    cancelarDetalle();
    const ctl=new AbortController();detalleReq={ctl,contenedor};
    const timer=setTimeout(()=>ctl.abort(),10000);
    if(!previa)contenedor.textContent='Consultando estadísticas…';
    try{
      const data=await consultarParte(p.liga,p.id,[p.h.id,p.a.id],true,true);
      if(modo!=='directo'||detalleReq?.ctl!==ctl)return;
      const equipos=data.estadisticas;
      if(!equipos||(!equipos.length&&previa?.filas.length))throw Error('Sin estadísticas nuevas');
      const stats=id=>new Map((equipos.find(t=>String(t.team?.id)===id)?.statistics||[]).map(s=>[s.name,s.displayValue]));
      const h=stats(p.h.id),a=stats(p.a.id),filas=[];
      for(const [k,etiqueta] of medidas){
        const l=h.get(k),v=a.get(k);
        if((l==null||l==='')&&(v==null||v===''))continue;
        filas.push([l==null||l===''?'—':l,etiqueta,v==null||v===''?'—':v]);
      }
      const ficha={filas,hora:new Date(),fase:p.fase};fichas.set(clave,ficha);
      conservarPosicion(()=>tablaEstadisticas(p,contenedor,ficha,filas.length?'ESPN · Consulta '+horaConsulta.format(ficha.hora):'ESPN aún no publicó las estadísticas de este partido.',previa));
    }catch{
      if(detalleReq?.ctl===ctl&&modo==='directo')conservarPosicion(()=>tablaEstadisticas(p,contenedor,previa,previa?'Actualización pendiente · última consulta '+hora.format(previa.hora):'No se pudieron consultar las estadísticas. Pulsa Actualizar.'));
    }finally{
      clearTimeout(timer);
      if(detalleReq?.ctl===ctl)detalleReq=null;
    }
  }
  function actualizarTarjeta(p,clave,forzarDetalle){
    let vista=tarjetas.get(clave);
    if(!vista){
      const card=elemento('article','panel live-card');
      card.setAttribute('aria-label',nombreEquipo(p.h)+' contra '+nombreEquipo(p.a));
      const cabeza=elemento('div','live-meta'),torneo=elemento('span','live-league',p.liga.nombre);
      torneo.insertAdjacentHTML('afterbegin',logoLiga(p.liga.id));
      const estado=elemento('strong','match-status');
      cabeza.append(torneo,estado);
      const match=elemento('div','live-match'),tanteo=elemento('div','score-box');
      const score=elemento('b','live-score'),penales=elemento('small','shootout');
      tanteo.append(score,penales);
      match.append(equipoVisual(p.h,p.liga,true),tanteo,equipoVisual(p.a,p.liga,false));
      const franja=elemento('div','franja-inicio'),cuenta=elemento('strong','cuenta-regresiva');
      const agenda=elemento('a','club-chip','＋ Calendario');
      agenda.download='CanchaLab-'+p.id+'.ics';
      agenda.title='Descargar horario (.ics) · Duración estimada de 2 horas';
      franja.append(cuenta,agenda);
      const ubicacion=elemento('section','ficha-compacta'),actions=elemento('div','live-actions');
      ubicacion.setAttribute('aria-label','Sede, clima y alineaciones');
      const stats=boton('Estadísticas del partido',()=>{abierto=abierto===p.id?null:p.id;pintarLista();});
      stats.dataset.control='stats-'+p.id;stats.setAttribute('aria-controls','detalle-'+p.id);
      const previa=boton('Pronóstico prepartido',()=>{preferido=vista.partido;abrirAnalisis(vista.partido);});
      previa.dataset.control='previa-'+p.id;actions.append(stats,previa);
      const box=elemento('div','live-detail');box.id='detalle-'+p.id;
      const goles=elemento('div','goles-vivo');
      goles.setAttribute('aria-live','polite');
      const revision=elemento('div','aviso-var');
      revision.hidden=true;
      revision.setAttribute('role','status');
      const momento=elemento('section','momento-vivo');
      momento.hidden=true;
      momento.setAttribute('aria-label','Momento del partido');
      const balance=elemento('section','balance-pr');
      balance.hidden=true;
      const proyeccion=elemento('section','proyeccion-vivo');
      // Los controles viven tanto como su tarjeta, incluso si cambia el marcador.
      function apartado(titulo,contenido){
        const panel=elemento('details','apartado-vivo');
        panel.append(elemento('summary',null,titulo),contenido);
        return panel;
      }
      card.append(cabeza,match,revision,goles,franja,momento,
        apartado('Proyección a 90 minutos',proyeccion),apartado('Balance del pronóstico',balance),
        apartado('Ficha, clima y alineaciones',ubicacion),actions,box);
      vista={card,proyeccion,balance,agenda,momento,revision,goles,estado,score,penales,franja,cuenta,ubicacion,actions,stats,previa,box};
      tarjetas.set(clave,vista);
    }
    const {card,estado,score,penales,franja,cuenta,ubicacion,actions,stats,previa,box}=vista;
    const anterior=vista.partido;
    vista.partido=p;
    pintarProyeccion(vista.proyeccion,p);
    vista.proyeccion.parentElement.hidden=vista.proyeccion.hidden;
    vista.balance.hidden=p.fase!=='final';
    vista.balance.parentElement.hidden=vista.balance.hidden;
    if(!vista.balance.hidden&&(!anterior||anterior.fase!==p.fase||forzarDetalle||
      anterior.vigente!==p.vigente||String(anterior.final90)!==String(p.final90)||String(anterior.totales)!==String(p.totales)))
      pintarAciertos(vista.balance,p);
    for(const b of card.querySelectorAll('.seguir-club')){
      const activo=clubes.has(b.dataset.equipo);
      if(b.getAttribute('aria-pressed')!==String(activo)){
        b.setAttribute('aria-pressed',String(activo));
        b.textContent=activo?'★ Siguiendo':'☆ Seguir';
      }
    }
    vista.agenda.hidden=!(p.fecha>new Date());
    if(!anterior||+anterior.fecha!==+p.fecha||anterior.fase!==p.fase||anterior.horaConfirmada!==p.horaConfirmada){
      const ics=calendario(p);
      if(ics)vista.agenda.href='data:text/calendar;charset=utf-8,'+encodeURIComponent(ics);
      else vista.agenda.removeAttribute('href');
    }
    card.classList.toggle('focused',Boolean(enfocado));
    card.dataset.fase=p.fase;
    if(!esDirecto(p))vista.momento.hidden=true;
    if(!anterior||anterior.fase!==p.fase||anterior.reloj!==p.reloj||anterior.corre!==p.corre||
       anterior.vigente!==p.vigente||anterior.etiqueta!==p.etiqueta||+anterior.fecha!==+p.fecha||
       anterior.horaConfirmada!==p.horaConfirmada)pintarEstado(estado,p,anterior);
    if(score.textContent!==marcador(p))score.textContent=marcador(p);
    if(anterior && marcador(anterior)!==marcador(p))vista.extra=[];
    pintarGoles(vista.goles,p,vista.extra);
    if(cambioMarcador(anterior,p))resaltarCambio(score,'cambio-marcador');
    penales.hidden=p.h.penales==null||p.a.penales==null;
    if(!penales.hidden)penales.textContent='Penales '+p.h.penales+' – '+p.a.penales;
    if(p.vigente && !penales.hidden && anterior?.h.penales!=null && anterior?.a.penales!=null &&
      (anterior.h.penales!==p.h.penales || anterior.a.penales!==p.a.penales))resaltarCambio(penales,'cambio-marcador');
    franja.hidden=p.fase!=='previo'||!p.horaConfirmada;
    if(!franja.hidden&&(anterior?.fase!=='previo'||+anterior.fecha!==+p.fecha||!anterior.horaConfirmada))montarCuentaRegresiva(cuenta,p.fecha);
    if(!anterior||cambioMarcador(anterior,p)||anterior.fase!==p.fase||+anterior.fecha!==+p.fecha||
       anterior.horaConfirmada!==p.horaConfirmada||forzarDetalle||Date.now()-vista.ultimaFicha>=19000){
      vista.ultimaFicha=Date.now();
      const ficha={...p,inicio:p.fecha,golReciente:cambioMarcador(anterior,p),cuentaEnTarjeta:true,ids:[p.h.id,p.a.id],onceAbierto:oncesAbiertos.has(clave),
        alRecibirParte:r=>{
          if(!r.goles?.length||marcador(vista.partido)!==marcador(p))return;
          vista.extra=r.goles;
          conservarPosicion(()=>pintarGoles(vista.goles,vista.partido,r.goles));
        },
        alAlternarOnce:abierto=>abierto?oncesAbiertos.add(clave):oncesAbiertos.delete(clave)};
      if(observador&&(!anterior||pendientes.has(ubicacion))){
        pendientes.set(ubicacion,ficha);
        observador.observe(ubicacion);
      }else mostrarFichaPartido(ubicacion,ficha,ficha.alRecibirParte);
    }
    if(p.fase==='previo'||esDirecto(p)){
      if(!vista.tv||anterior?.fecha?.getTime()!==p.fecha.getTime()){
        if(vista.tv){cerrarVideo(vista.tv);vista.tv.remove();}
        vista.tv=crearTV(p);
        card.insertBefore(vista.tv,ubicacion.parentElement);
      }
    }else if(vista.tv){cerrarVideo(vista.tv);vista.tv.remove();vista.tv=null;}
    stats.hidden=p.fase==='previo'||p.fase==='incidencia';
    previa.hidden=p.fase==='final'||!p.h.catalogo||!p.a.catalogo;
    actions.hidden=stats.hidden&&previa.hidden;
    const expandido=!stats.hidden&&abierto===p.id;
    stats.textContent=expandido?'Ocultar estadísticas':'Estadísticas del partido';
    stats.setAttribute('aria-expanded',String(expandido));
    box.hidden=!expandido;
    if(expandido)detalle(p,box,forzarDetalle);
    else if(detalleReq?.contenedor===box)cancelarDetalle();
    return card;
  }

  function pintarLista(forzarDetalle=false){
    conservarPosicion(()=>actualizarLista(forzarDetalle));
  }
  function actualizarLista(forzarDetalle){
    if(modo!=='directo')return;
    const consulta=filtroPartido(busqueda.value);
    const visibles=enfocado?datos.filter(p=>p.id===enfocado.id&&p.liga.id===enfocado.liga.id):datos.filter(p=>
      (!filtrar||clubes.has(p.h.id)||clubes.has(p.a.id)) && (!selector.value||selector.value===p.liga.id) && (proximos()?p.fase==='previo':filtro.value==='all'?p.fecha.toDateString()===new Date().toDateString()||esDirecto(p):esDirecto(p)) && consulta(p));
    const orden=p=>esDirecto(p)?0:p.fase==='previo'?1:2;
    visibles.sort((a,b)=>orden(a)-orden(b)||a.fecha-b.fecha);
    const claves=new Set(visibles.map(p=>p.liga.id+':'+p.id));
    for(const [clave,{card,ubicacion,box}] of tarjetas)if(!claves.has(clave)){
      if(detalleReq?.contenedor===box)cancelarDetalle();
      observador?.unobserve(ubicacion);
      cerrarVideo(card);card.remove();tarjetas.delete(clave);
    }
    $('seguimiento').hidden=Boolean(enfocado)||!clubes.size;
    $('filtroRapido').hidden=Boolean(enfocado);
    for(const b of $('filtroRapido').children)b.setAttribute('aria-pressed',String(b.dataset.filtro===filtro.value));
    $('cantidadVivo').textContent=visibles.length+(visibles.length===1?' partido':' partidos');
    $('liveFocus').hidden=!enfocado;$('liveFilters').hidden=Boolean(enfocado);
    if(enfocado)$('liveFocusTitle').textContent=nombreEquipo(enfocado.h)+' vs. '+nombreEquipo(enfocado.a);
    if(!visibles.length){
      lista.replaceChildren();fechas.clear();
      if(cargando && !ultima)return;
      const vacio=elemento('article','panel empty-live');
      let texto;
      if(enfocado)texto=fallos.length?'No pudimos confirmar este partido con ESPN.':'Este encuentro ya no aparece en la jornada de ESPN.';
      else if(fallos.length)texto=ultima?'Sin coincidencias en los datos disponibles.':'No hay una consulta disponible. Pulsa Actualizar para reintentar.';
      else if(filtrar)texto='Tus favoritos no tienen partidos con estos filtros.';
      else if(busqueda.value.trim())texto='Ningún partido coincide con tu búsqueda.';
      else if(proximos())texto='Sin partidos programados en los próximos cinco días para esta selección.';
      else texto=filtro.value==='in'?'En este momento no hay partidos en juego en estas ligas.':'No hay partidos en la jornada seleccionada.';
      vacio.append(elemento('p',null,texto));
      if(!enfocado&&filtro.value!=='all')vacio.append(boton('Ver toda la jornada',()=>elegirFiltro('all')));
      lista.append(vacio);return;
    }
    const nodos=[], dias=new Set();
    for(const p of visibles){
      const dia=p.fecha.toDateString();
      if(proximos()&&!enfocado&&!dias.has(dia)){
        if(!fechas.has(dia))fechas.set(dia,elemento('h2','jornada-dia',fechaAgenda.format(p.fecha)));
        nodos.push(fechas.get(dia));
        dias.add(dia);
      }
      nodos.push(actualizarTarjeta(p,p.liga.id+':'+p.id,forzarDetalle));
    }
    for(const dia of fechas.keys())if(!dias.has(dia))fechas.delete(dia);
    const esperados=new Set(nodos);
    for(const nodo of Array.from(lista.children))if(!esperados.has(nodo))nodo.remove();
    const foco=document.activeElement;
    let siguiente=lista.firstElementChild;
    for(const nodo of nodos){
      if(nodo!==siguiente){
        if(nodo.parentNode===lista&&lista.moveBefore)lista.moveBefore(nodo,siguiente);
        else lista.insertBefore(nodo,siguiente);
      }
      siguiente=nodo.nextElementSibling;
    }
    for(const vista of tarjetas.values()){
      const rect=vista.card.getBoundingClientRect();
      if(rect.bottom<0||rect.top>document.defaultView.innerHeight)continue;
      revisarVAR(vista.revision,vista.partido,vista.momento);
    }
    if(lista.contains(foco)&&foco!==document.activeElement)foco.focus({preventScroll:true});
  }
  async function consultar(forzar=false,cambioVista=false){
    if(!vigente()||document.hidden)return;
    ultimaConsulta=Date.now();
    peticion?.abort();const ctl=new AbortController();peticion=ctl;
    const turno=++generacion;
    cargando=true;
    const caducados=datos.some(p=>p.vigente&&Date.now()-p.consultado>90000);
    if(caducados)datos=datos.map(p=>Date.now()-p.consultado>90000?{...p,vigente:false}:p);
    if(modo==='directo'){
      conservarPosicion(()=>{
        $('liveRefresh').disabled=true;
        if(!ultima||forzar)$('liveStatus').textContent='Consultando la jornada de ESPN…';
        if(!ultima||cambioVista||caducados)actualizarLista(false);
      });
    }else pintarAviso();
    const limite=setTimeout(()=>ctl.abort(),13000);
    const partido=modo==='directo'?enfocado:preferido;
    const scope=modo==='analisis'?seleccion.liga.id:enfocado?.liga.id||selector.value;
    try{
      const res=await leer(ligas.filter(l=>!scope||l.id===scope),new Date(),ctl.signal,{forzar,partido,diasFuturos:modo==='directo'&&proximos()&&!enfocado?5:0});
      if(turno!==generacion||!vigente())return;
      ({datos,ultima,fallos}=res);cargando=false;
      if(modo==='directo'&&(!proximos()||enfocado)&&!document.hidden){
        const q=filtroPartido(busqueda.value);
        avisos.actualizar(datos,p=>enfocado?p.id===enfocado.id&&p.liga.id===enfocado.liga.id:
          (!filtrar||clubes.has(p.h.id)||clubes.has(p.a.id))&&(!selector.value||selector.value===p.liga.id)&&
          q(p));
      }
      if(modo==='analisis'){pintarAviso();alActualizarAnalisis?.(cruce?.vigente?cruce:null);return;}
      conservarPosicion(()=>{
        $('liveStatus').textContent=ultima?'Última consulta con datos · '+horaConsulta.format(ultima):'Sin actualización confirmada.';
        $('liveError').textContent=fallos.length?'Cobertura incompleta: '+fallos.join(', ')+'. Los marcadores anteriores pueden estar desactualizados.':'';
        $('liveRefresh').disabled=false;actualizarLista(forzar);
      });
    }finally{clearTimeout(limite);}
  }
  function reiniciar(vaciar=true){
    avisos.pausa();
    clearInterval(temporizador);generacion++;peticion?.abort();cancelarDetalle();
    if(vaciar){datos=[];fallos=[];ultima=null;}
    if(vigente()){consultar(false,true);temporizador=setInterval(()=>{
      const enCurso=modo==='analisis'?cruce?.vigente&&esDirecto(cruce):datos.some(p=>p.vigente&&esDirecto(p));
      const cerca=datos.some(p=>p.fase==='previo'&&Math.abs(p.fecha-Date.now())<=60000);
      if(!cargando && (enCurso||Date.now()-ultimaConsulta>=(cerca?10000:60000)))consultar(false);
    },5000);}
  }
  function verJornada(vistaFiltro){
    if(vistaFiltro){filtro.value=vistaFiltro;filtrar=false;selector.value='';busqueda.value='';pintarFavoritos();}
    enfocado=null;abierto=null;
    if(modo==='directo')reiniciar();
  }
  $('liveBack').onclick=()=>{verJornada();selector.focus();};
  selector.onchange=()=>{abierto=null;reiniciar();};
  function elegirFiltro(valor){
    filtro.value=valor;
    filtro.dispatchEvent(new document.defaultView.Event('change',{bubbles:true}));
  }
  for(const b of $('filtroRapido').children)b.onclick=()=>elegirFiltro(b.dataset.filtro);
  filtro.onchange=()=>{abierto=null;reiniciar();};
  busqueda.oninput=()=>{abierto=null;pintarLista();};
  $('liveRefresh').onclick=()=>consultar(true);
  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden&&vigente())consultar(true);
  });
  function mostrar(vista,liga,local,visita){
    const igual=seleccion?.liga.id===liga.id&&seleccion.local===local&&seleccion.visita===visita;
    if(modo===vista&&(vista!=='analisis'||igual))return;
    const mismoTorneo=seleccion?.liga.id===liga.id;
    if(!igual&&preferido&& !buscarCruce([preferido],liga,local,visita))preferido=null;
    modo=vista;seleccion={liga,local,visita};
    if(modo!=='directo'){cerrarVideo();enfocado=null;abierto=null;}
    // El emparejamiento se vuelve a validar al pintar, aun con una respuesta en curso.
    reiniciar(!mismoTorneo);
  }
  return {mostrar,verJornada,seleccionar(p){preferido=p;},
    enfocar(p){enfocado=p;abierto=esDirecto(p)?p.id:null;irAlDirecto();}};
}
