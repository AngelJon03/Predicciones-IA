import {montarCuentaRegresiva} from './cuenta-regresiva.js';
import {logoLiga} from './logos-ligas.js';
import {buscarCruce,consultarFicha,crearFuenteJornada,esDirecto,hora} from './jornada.js';
import {nombre} from './partidos.js';
import {fechaEncuentro,mostrarFichaPartido} from './ficha-partido.js';
export {normalizarPartido,fechasConsulta} from './jornada.js';

const normalizar=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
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
const fechaAgenda=new Intl.DateTimeFormat('es-MX',{weekday:'long',day:'numeric',month:'long'});
const nombreEquipo=t=>t.catalogo?nombre(t.catalogo):t.nombre;
function marcador(p){
  if(p.estado==='pre'||(p.h.marcador==null&&p.a.marcador==null))return 'vs.';
  return (p.h.marcador??'—')+' – '+(p.a.marcador??'—');
}
const medidas=[['wonCorners','Córners'],['yellowCards','Amarillas'],['redCards','Rojas'],['totalShots','Tiros'],['shotsOnTarget','A puerta'],['possessionPct','Posesión (%)']];

export function crearDirecto(ligas,{abrirAnalisis,irAlDirecto,crest,alActualizarAnalisis}){
  const selector=$('liveLeague'),filtro=$('liveFilter'),busqueda=$('liveSearch'),lista=$('liveList');
  const leer=crearFuenteJornada(),fichas=new Map();
  const grupos=new Map(), pendientes=new WeakMap(), oncesAbiertos=new Set();
  const observador=typeof IntersectionObserver==='function'?new IntersectionObserver(entradas=>{
    for(const {target,isIntersecting} of entradas)if(isIntersecting){
      observador.unobserve(target);
      const partido=pendientes.get(target);
      if(partido && target.isConnected)mostrarFichaPartido(target,partido);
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
  function cancelarDetalle(){detalleReq?.abort();detalleReq=null;}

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
    bloque.append(escudo,rotulo);return bloque;
  }
  function pintarEstado(chip,p){
    chip.replaceChildren();
    chip.classList.remove('estado-juego','estado-descanso','estado-previo');
    if(p.vigente && ['juego','descanso','previo'].includes(p.fase))chip.classList.add('estado-'+p.fase);
    if(p.fase==='juego'&&p.reloj){
      chip.append('En juego · ',elemento('span',p.vigente&&p.corre?'reloj-palpitante':'reloj-minuto',p.reloj));
    }else if(p.fase==='descanso'){
      chip.textContent='MT · Medio tiempo';
    }else if(p.fase==='previo'){
      chip.textContent='Por iniciar · '+fechaEncuentro(p.fecha,p.horaConfirmada);
    }else chip.textContent=p.etiqueta;
    if(!p.vigente)chip.append(' · dato anterior');
    return chip;
  }
  function pintarAviso(){
    if(modo!=='analisis'||!seleccion)return;
    const {liga,local,visita}=seleccion;
    cruce=buscarCruce(datos,liga,local,visita,preferido?.id);
    const panel=$('fixtureBanner'),accion=$('fixtureAction'),reintentar=$('fixtureRetry');
    const detalle=$('fixtureInfo'),titulo=$('fixtureTitle'),marca=$('fixtureLabel');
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
    pintarEstado(marca,p);
    titulo.textContent=nombreEquipo(p.h)+'  '+marcador(p)+'  '+nombreEquipo(p.a);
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

  function tablaEstadisticas(p,contenedor,ficha,nota){
    contenedor.replaceChildren();
    if(ficha?.filas.length){
      const tabla=elemento('table','live-stats'),cab=tabla.createTHead().insertRow();
      tabla.setAttribute('aria-label','Estadísticas del partido');
      for(const etiqueta of [nombreEquipo(p.h),'Estadística',nombreEquipo(p.a)])cab.append(elemento('th',null,etiqueta));
      const body=tabla.createTBody();
      for(const fila of ficha.filas){const row=body.insertRow();for(const valor of fila)row.insertCell().textContent=valor;}
      contenedor.append(tabla);
    }
    if(nota)contenedor.append(elemento('p','sub',nota));
  }
  async function detalle(p,contenedor,forzar){
    const previa=fichas.get(p.id);
    if(previa)tablaEstadisticas(p,contenedor,previa,previa.filas.length?'ESPN · Consulta '+hora.format(previa.hora):'ESPN aún no publicó las estadísticas.');
    if(previa&&!forzar&&Date.now()-previa.hora<35000)return;
    const ctl=new AbortController();detalleReq=ctl;
    const timer=setTimeout(()=>ctl.abort(),10000);
    if(!previa)contenedor.textContent='Consultando estadísticas…';
    try{
      const data=await consultarFicha(p,ctl.signal);
      if(modo!=='directo'||detalleReq!==ctl)return;
      const equipos=data.boxscore?.teams||[];
      const stats=id=>new Map((equipos.find(t=>String(t.team?.id)===id)?.statistics||[]).map(s=>[s.name,s.displayValue]));
      const h=stats(p.h.id),a=stats(p.a.id),filas=[];
      for(const [k,etiqueta] of medidas){
        const l=h.get(k),v=a.get(k);
        if((l==null||l==='')&&(v==null||v===''))continue;
        filas.push([l==null||l===''?'—':l,etiqueta,v==null||v===''?'—':v]);
      }
      const ficha={filas,hora:new Date()};fichas.set(p.id,ficha);
      tablaEstadisticas(p,contenedor,ficha,filas.length?'ESPN · Consulta '+hora.format(ficha.hora):'ESPN aún no publicó las estadísticas de este partido.');
    }catch{
      if(detalleReq===ctl&&modo==='directo')tablaEstadisticas(p,contenedor,previa,previa?'Actualización pendiente · última consulta '+hora.format(previa.hora):'No se pudieron consultar las estadísticas. Pulsa Actualizar.');
    }finally{clearTimeout(timer);}
  }
  function pintarLista(forzarDetalle=false){
    if(modo!=='directo')return;
    const consulta=normalizar(busqueda.value.trim());
    const visibles=enfocado?datos.filter(p=>p.id===enfocado.id&&p.liga.id===enfocado.liga.id):datos.filter(p=>
      (!selector.value||selector.value===p.liga.id) && (proximos()?p.fase==='previo':filtro.value==='all'?p.fecha.toDateString()===new Date().toDateString()||esDirecto(p):esDirecto(p)) && normalizar([p.h.nombre,p.a.nombre,p.h.catalogo,p.a.catalogo,nombreEquipo(p.h),nombreEquipo(p.a),p.liga.nombre].join(' ')).includes(consulta));
    const orden=p=>esDirecto(p)?0:p.fase==='previo'?1:2;
    visibles.sort((a,b)=>orden(a)-orden(b)||a.fecha-b.fecha);
    const claveFoco=lista.contains(document.activeElement)?document.activeElement?.dataset?.control:null;
    observador?.disconnect();lista.replaceChildren();cancelarDetalle();
    $('liveFocus').hidden=!enfocado;$('liveFilters').hidden=Boolean(enfocado);
    if(enfocado)$('liveFocusTitle').textContent=nombreEquipo(enfocado.h)+' vs. '+nombreEquipo(enfocado.a);
    if(!visibles.length){
      if(cargando && !ultima)return;
      const vacio=elemento('article','panel empty-live');
      let texto;
      if(enfocado)texto=fallos.length?'No pudimos confirmar este partido con ESPN.':'Este encuentro ya no aparece en la jornada de ESPN.';
      else if(fallos.length)texto=ultima?'Sin coincidencias en los datos disponibles.':'No hay una consulta disponible. Pulsa Actualizar para reintentar.';
      else if(consulta)texto='Ningún partido coincide con tu búsqueda.';
      else if(proximos())texto='Sin partidos programados en los próximos cuatro días para esta selección.';
      else texto=filtro.value==='in'?'En este momento no hay partidos en juego en estas ligas.':'No hay partidos en la jornada seleccionada.';
      vacio.append(elemento('p',null,texto));
      if(!enfocado&&filtro.value!=='all')vacio.append(boton('Ver toda la jornada',()=>{filtro.value='all';reiniciar();}));
      lista.append(vacio);return;
    }
    let diaAnterior;
    for(const p of visibles){
      const dia=p.fecha.toDateString();
      if(proximos()&&!enfocado&&dia!==diaAnterior){
        lista.append(elemento('h2','jornada-dia',fechaAgenda.format(p.fecha)));
        diaAnterior=dia;
      }
      const card=elemento('article','panel live-card'+(enfocado?' focused':''));
      card.setAttribute('aria-label',nombreEquipo(p.h)+' contra '+nombreEquipo(p.a));
      const cabeza=elemento('div','live-meta'),torneo=elemento('span','live-league',p.liga.nombre);
      torneo.insertAdjacentHTML('afterbegin',logoLiga(p.liga.id));
      cabeza.append(torneo,pintarEstado(elemento('strong','match-status'),p));card.append(cabeza);
      const match=elemento('div','live-match');
      const tanteo=elemento('div','score-box');tanteo.append(elemento('b','live-score',marcador(p)));
      if(p.h.penales!=null&&p.a.penales!=null)tanteo.append(elemento('small','shootout','Penales '+p.h.penales+' – '+p.a.penales));
      match.append(equipoVisual(p.h,p.liga,true),tanteo,equipoVisual(p.a,p.liga,false));card.append(match);
      if(p.fase==='previo'&&p.horaConfirmada){
        const franja=elemento('div','franja-inicio'),cuenta=elemento('strong','cuenta-regresiva');
        franja.append(cuenta);card.append(franja);montarCuentaRegresiva(cuenta,p.inicio);
      }
      const ubicacion=elemento('section','ficha-compacta');
      const claveOnce=p.liga.id+':'+p.id;
      const ficha={...p,inicio:p.fecha,cuentaEnTarjeta:true,ids:[p.h.id,p.a.id],onceAbierto:oncesAbiertos.has(claveOnce),
        alAlternarOnce:abierto=>abierto?oncesAbiertos.add(claveOnce):oncesAbiertos.delete(claveOnce)};
      ubicacion.setAttribute('aria-label','Sede, clima y alineaciones');
      card.append(ubicacion);
      if(observador){pendientes.set(ubicacion,ficha);observador.observe(ubicacion);}
      else mostrarFichaPartido(ubicacion,ficha);
      const actions=elemento('div','live-actions');
      if(p.fase!=='previo'&&p.fase!=='incidencia'){
        const btn=boton(abierto===p.id?'Ocultar estadísticas':'Estadísticas del partido',()=>{abierto=abierto===p.id?null:p.id;pintarLista();});
        btn.dataset.control='stats-'+p.id;btn.setAttribute('aria-expanded',String(abierto===p.id));btn.setAttribute('aria-controls','detalle-'+p.id);actions.append(btn);
      }
      if(p.fase!=='final' && p.h.catalogo && p.a.catalogo){
        const btn=boton('Pronóstico prepartido',()=>{preferido=p;abrirAnalisis(p);});
        btn.dataset.control='previa-'+p.id;actions.append(btn);
      }
      card.append(actions);lista.append(card);
      if(abierto===p.id&&p.fase!=='previo'&&p.fase!=='incidencia'){
        const box=elemento('div','live-detail');box.id='detalle-'+p.id;card.append(box);detalle(p,box,forzarDetalle);
      }
    }
    if(claveFoco)Array.from(lista.querySelectorAll('[data-control]')).find(b=>b.dataset.control===claveFoco)?.focus({preventScroll:true});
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
      $('liveRefresh').disabled=true;$('liveStatus').textContent='Consultando la jornada de ESPN…';if(!ultima||cambioVista||caducados)pintarLista();
    }else pintarAviso();
    const limite=setTimeout(()=>ctl.abort(),13000);
    const partido=modo==='directo'?enfocado:preferido;
    const scope=modo==='analisis'?seleccion.liga.id:enfocado?.liga.id||selector.value;
    try{
      const res=await leer(ligas.filter(l=>!scope||l.id===scope),new Date(),ctl.signal,{forzar,partido,diasFuturos:modo==='directo'&&proximos()&&!enfocado?4:0});
      if(turno!==generacion||!vigente())return;
      ({datos,ultima,fallos}=res);cargando=false;
      if(modo==='analisis'){pintarAviso();alActualizarAnalisis?.(cruce?.vigente?cruce:null);return;}
      $('liveStatus').textContent=ultima?'Última consulta con datos · '+hora.format(ultima):'Sin actualización confirmada.';
      $('liveError').textContent=fallos.length?'Cobertura incompleta: '+fallos.join(', ')+'. Los marcadores anteriores pueden estar desactualizados.':'';
      $('liveRefresh').disabled=false;pintarLista(forzar);
    }finally{clearTimeout(limite);}
  }
  function reiniciar(vaciar=true){
    clearInterval(temporizador);generacion++;peticion?.abort();cancelarDetalle();
    if(vaciar){datos=[];fallos=[];ultima=null;}
    if(vigente()){consultar(false,true);temporizador=setInterval(()=>{
      const enCurso=modo==='analisis'?cruce?.vigente&&esDirecto(cruce):datos.some(p=>p.vigente&&esDirecto(p));
      if(enCurso||Date.now()-ultimaConsulta>=60000)consultar(!(modo==='directo'&&proximos()&&!enfocado));
    },20000);}
  }
  function verJornada(vistaFiltro){
    if(vistaFiltro)filtro.value=vistaFiltro;
    enfocado=null;abierto=null;
    if(modo==='directo')reiniciar();
  }
  $('liveBack').onclick=()=>{verJornada();selector.focus();};
  selector.onchange=()=>{abierto=null;reiniciar();};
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
    if(modo!=='directo'){enfocado=null;abierto=null;}
    // El emparejamiento se vuelve a validar al pintar, aun con una respuesta en curso.
    reiniciar(!mismoTorneo);
  }
  return {mostrar,verJornada};
}
