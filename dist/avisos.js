import {evolucion} from './lectura-vivo.js';
import {lectura,cambios,estadoVAR,opcionesAvisos,predeterminados,proyeccionPartido} from './pulso.js';
const clave=p=>[p.liga.id,p.id,p.h.id,p.a.id].join('/');
function nodo(tag,texto=''){
  const n=document.createElement(tag);n.textContent=texto;return n;
}
export function iniciarAvisos(){
  const previos=new Map(),revisiones=new Map(),prefs={...predeterminados};
  const panel=document.getElementById('avisosPartido'),lista=document.getElementById('registroAvisos');
  const toast=document.getElementById('avisoFlotante'),estado=document.getElementById('estadoAvisos');
  let audio,timer,contador=0;
  try{Object.assign(prefs,JSON.parse(localStorage.getItem('avisos-v1')));}catch{}
  function sonar(){
    if(!prefs.sonido||audio?.state!=='running')return;
    const osc=audio.createOscillator(),vol=audio.createGain(),t=audio.currentTime;
    osc.frequency.value=660;osc.frequency.setValueAtTime(880,t+.1);
    vol.gain.setValueAtTime(.07,t);vol.gain.exponentialRampToValueAtTime(.001,t+.3);
    osc.connect(vol).connect(audio.destination);osc.start();osc.stop(t+.31);
  }
  function activar(){
    if(!prefs.sonido)return;
    try{audio??=new AudioContext();audio.resume().catch(()=>{});}catch{}
  }
  document.addEventListener('pointerdown',activar);
  for(const [k,nombre] of Object.entries(opcionesAvisos)){
    const l=nodo('label'),c=nodo('input');c.type='checkbox';c.checked=prefs[k];
    c.onchange=()=>{
      prefs[k]=c.checked;
      try{localStorage.setItem('avisos-v1',JSON.stringify(prefs));}catch{}
      if(k==='sonido'&&c.checked){activar();audio?.resume().then(sonar).catch(()=>{});}
    };
    l.append(c,nombre);panel.append(l);
  }
  function emitir(eventos){
    if(document.hidden)return;
    const nuevos=eventos.filter(e=>prefs[e.tipo]);
    if(!nuevos.length)return;
    for(const e of nuevos){
      const item=nodo('li');
      item.append(nodo('strong',e.texto),nodo('span',e.titulo),nodo('small',e.minuto||''));
      lista.prepend(item);
      if(lista.children.length>20)lista.lastChild.remove();
    }
    const ultimo=nuevos.at(-1);
    contador+=nuevos.length;
    estado.textContent='Avisos en vivo · '+contador;
    toast.textContent=[ultimo.texto,ultimo.titulo,ultimo.minuto,nuevos.length>1?'+'+(nuevos.length-1)+' avisos':''].filter(Boolean).join(' · ');
    toast.hidden=false;clearTimeout(timer);timer=setTimeout(()=>toast.hidden=true,6500);
    sonar();
  }
  toast.onclick=()=>{toast.hidden=true;};
  document.getElementById('limpiarAvisos').onclick=()=>{
    contador=0;lista.replaceChildren();estado.textContent='Avisos en vivo';toast.hidden=true;
  };
  function pausa(){previos.clear();revisiones.clear();toast.hidden=true;}
  document.addEventListener('visibilitychange',pausa);
  return {pausa,actualizar(datos,acepta){
    const eventos=[],vigentes=new Set();
    for(const p of datos){
      if(!p.vigente||!acepta(p))continue;
      const k=clave(p);vigentes.add(k);
      const antes=previos.get(k);
      if(antes&&p.consultado<=antes.instante)continue;
      eventos.push(...cambios(antes,p,p.consultado));
      previos.set(k,lectura(p,p.consultado));
    }
    for(const k of previos.keys())if(!vigentes.has(k)){previos.delete(k);revisiones.delete(k);}
    emitir(eventos);
  },revision(p,datos){
    const k=clave(p);
    if(!previos.has(k))return;
    const v=estadoVAR(datos);
    if(v&&revisiones.has(k)&&v.clave!==revisiones.get(k)){
      emitir([{tipo:'var',titulo:p.h.nombre+' – '+p.a.nombre,...v}]);
    }
    revisiones.set(k,v?.clave);
  }};
}

export function pintarProyeccion(box,p){
  const r=proyeccionPartido(p,p.liga);
  box.hidden=!r;
  if(!r){box.removeAttribute('data-firma');return;}
  const firma=JSON.stringify(r);
  if(box.dataset.firma===firma)return;
  box.dataset.firma=firma;
  box.historia=evolucion(box.historia,p,r);
  const panel=nodo('section');
  panel.className='lectura-vivo';
  panel.append(nodo('strong',r.desenlace.titulo));
  for(const [nombre,valor] of r.desenlace.filas){
    const linea=nodo('div');
    linea.append(nodo('span',nombre),nodo('strong',valor));
    panel.append(linea);
  }
  panel.append(nodo('small','Las opciones de remontada se solapan. El primer gol corresponde a la ventana indicada.'));
  const historial=nodo('table');
  historial.className='impacto-gol';
  historial.append(nodo('caption',box.historia.titulo));
  const encabezado=historial.createTHead().insertRow();
  for(const texto of ['Min · Gol','Local','Empate','Visita']){
    const th=nodo('th',texto);th.scope='col';encabezado.append(th);
  }
  const lecturas=historial.createTBody();
  for(const punto of box.historia.puntos){
    const tr=lecturas.insertRow(),th=nodo('th',punto.minuto+'′ · '+punto.marcador);
    th.scope='row';tr.append(th);
    for(const v of punto.valores){
      const td=tr.insertCell();td.textContent=v+' %';
      if(v===Math.max(...punto.valores))td.className='destacado';
    }
  }
  const fila=nodo('div');
  for(const [i,t] of ['Local','Empate','Visita'].entries()){
    const col=nodo('div'),barra=nodo('i');
    barra.style.setProperty('--p',r.actual[i]+'%');
    col.append(nodo('span',t),nodo('b',r.actual[i]+' %'),barra,nodo('small','Antes '+r.previo[i]+' %'));
    fila.append(col);
  }
  const gol=nodo('div');
  gol.className='gol-restante';
  for(const [i,t] of ['Local','Sin más goles','Visita'].entries()){
    const col=nodo('div'),barra=nodo('i');
    barra.style.setProperty('--p',r.siguiente[i]+'%');
    col.append(nodo('span',t),nodo('b',r.siguiente[i]+' %'),barra);
    gol.append(col);
  }
  // El motor entrega los mismos textos a Windows, Android y web.
  const cierre=nodo('div');
  cierre.className='finales-vivo';
  for(const f of r.cierre.marcadores){
    const tarjeta=nodo('div');
    tarjeta.append(nodo('b',f.resultado),nodo('span',f.probabilidad));
    cierre.append(tarjeta);
  }
  const mercados=nodo('div');
  mercados.className='mercados-vivo';
  for(const [nombre,dato] of [['Ambos anotan',r.cierre.ambos],['Más de 2.5 goles',r.cierre.mas]]){
    const fila=nodo('div');
    fila.append(nodo('span',nombre),nodo('strong',dato));
    mercados.append(fila);
  }
  // Tabla semántica para comparar el mismo minuto sin generar eventos ficticios.
  const tabla=nodo('table');
  tabla.className='impacto-gol';
  tabla.append(nodo('caption','¿Qué pasa si marca ahora?'));
  const cabecera=tabla.createTHead().insertRow();
  for(const titulo of ['Escenario','Local','Empate','Visita']){
    const celda=nodo('th',titulo);
    celda.scope='col';cabecera.append(celda);
  }
  const cuerpo=tabla.createTBody();
  for(const caso of r.impacto){
    const fila=cuerpo.insertRow(),titulo=nodo('th',caso.lado);
    titulo.scope='row';titulo.append(nodo('span',caso.marcador));fila.append(titulo);
    for(const valor of caso.valores){
      const celda=fila.insertCell();
      celda.textContent=valor+' %';
      if(valor===Math.max(...caso.valores))celda.className='destacado';
    }
  }
  // Ventanas acumuladas del motor. Las columnas no son alternativas excluyentes.
  const ventanas=nodo('table');
  ventanas.className='impacto-gol tramos-gol';
  ventanas.append(nodo('caption','¿Habrá otro gol?'));
  const titulos=ventanas.createTHead().insertRow();
  for(const texto of ['Tiempo de juego','Local','Visita','Alguno']){
    const th=nodo('th',texto);th.scope='col';titulos.append(th);
  }
  const filas=ventanas.createTBody();
  for(const tramo of r.tramos){
    const fila=filas.insertRow(),th=nodo('th',tramo.titulo);
    th.scope='row';fila.append(th);
    for(const valor of tramo.valores)fila.insertCell().textContent=valor;
  }
  for(const [i,seccion] of [fila,panel,historial,gol,cierre,mercados,tabla,ventanas].entries())seccion.dataset.anclaVivo=String(i);
  box.replaceChildren(nodo('strong','Proyección a 90 min · '+r.minuto+'′'),fila,
    panel,historial,nodo('small','Últimas lecturas observadas en esta sesión · resultado al 90′'),
    nodo('strong','Próximo gol hasta el 90′'),gol,
    nodo('small','Dos o más goles adicionales · '+r.dosMas+' %'),
    nodo('strong','Marcadores probables al 90′'),cierre,mercados,
    tabla,nodo('small','Simulación al mismo minuto. Cada fila estima el resultado al 90′.'),
    ventanas,nodo('small','Al menos un gol más. Ambos equipos pueden marcar, así que los porcentajes no se suman.'),
    nodo('small','Usa el marcador y el tiempo restante con el ritmo previo. No incluye expulsiones ni tiempo añadido.'));
}
