import {fotosLocales,idsFotMob} from './catalogo-retratos.js';
import {retratosFemenil} from './femenil.js';
// Las posiciones numeradas siguen el orden publicado por ESPN para estas formaciones.
const posicionesESPN={
  '4-2-3-1':[[1],[3,6,5,2],[4,8],[11,10,7],[9]],
  '3-4-2-1':[[1],[4,5,6],[3,8,7,2],[11,10],[9]],
  '4-4-2':[[1],[3,6,5,2],[11,8,4,7],[9,10]],
  '4-3-3':[[1],[3,6,5,2],[8,4,7],[11,9,10]],
  '3-4-3':[[1],[4,5,6],[3,8,7,2],[11,9,10]]
};
const etiquetas=['Portería','Defensa','Medio campo','Ataque'];
const roles=[
  [/goalkeeper|^G$/i,0], [/defender|full.?back|^D$/i,1],
  [/midfield|wing.?back|^M$/i,2], [/forward|striker|winger|^F$/i,3]
];

export function jugadorFicha(p){
  const a=p.athlete||{};
  return {id:String(a.id??''),nombre:a.displayName||a.fullName||a.shortName,nombreCorto:a.shortName,numero:p.jersey||a.jersey,
    puesto:Number(p.formationPlace),rol:p.position?.abbreviation==='SUB'?a.position?.name:p.position?.name||a.position?.name,
    foto:a.headshot?.href};
}

export function lineasTitulares(formacion,jugadores){
  const orden=posicionesESPN[formacion], porPuesto=new Map(jugadores.map(j=>[j.puesto,j]));
  if(orden && orden.flat().every(p=>porPuesto.has(p))){
    return {ubicacion:'esquema',lineas:orden.map((t,i)=>({
      rol:i===0?'Portería':i===1?'Defensa':i===orden.length-1?'Ataque':'Medio campo',jugadores:t.map(p=>porPuesto.get(p))
    }))};
  }
  const porLinea=Array.from({length:5},()=>[]);
  for(const j of jugadores){
    const indice=roles.find(([patron])=>patron.test(j.rol||''))?.[1]??4;
    porLinea[indice].push(j);
  }
  if(porLinea[4].length===jugadores.length)return {ubicacion:'sin-posiciones',lineas:[]};
  return {ubicacion:'posiciones',lineas:porLinea.flatMap((grupo,i)=>grupo.length?[{rol:etiquetas[i]||'Posición sin verificar',jugadores:grupo}]:[])};
}

const tiposESPN = new Map([
  ['substitution','cambio'],['yellow-card','amarilla'],['red-card','roja'],
  ['yellow-red-card','doble-amarilla'],['second-yellow-card','doble-amarilla'],
  ['second yellow card','doble-amarilla'],['yellow card','amarilla'],['red card','roja']
]);

export function jugadasESPN(ficha,competicion){
  const equipos=new Map(competicion.competitors.map(t=>[String(t.team?.id??t.id),t.team?.displayName]));
  const unicos=new Set();
  const jugadas=[];
  for(const e of ficha.keyEvents||[]){
    const tipo=tiposESPN.get(e.type?.type?.toLowerCase())||tiposESPN.get(e.type?.text?.toLowerCase());
    const idEquipo=String(e.team?.id);
    const [primero,segundo]=(e.participants||[]).map(p=>p.athlete);
    if(!tipo||!equipos.has(idEquipo)||!primero?.displayName||(tipo==='cambio'&&!segundo?.displayName))continue;
    const llave=e.id||JSON.stringify([idEquipo,tipo,e.clock?.value,primero.id||primero.displayName,segundo?.id||segundo?.displayName]);
    if(unicos.has(llave))continue;
    unicos.add(llave);
    const datos={tipo,idEquipo,equipo:e.team?.displayName||equipos.get(idEquipo),
      minuto:e.clock?.displayValue,segundos:e.clock?.value??0};
    if(tipo==='cambio'){
      const lesion=/because of (?:an? |his |her )?injury|due to (?:an? |his |her )?injury/i.test(e.text||'');
      jugadas.push({...datos,entra:primero.displayName,sale:segundo.displayName,idEntra:String(primero.id??''),idSale:String(segundo.id??''),lesion});
    }else{
      jugadas.push({...datos,jugador:primero.displayName,idJugador:String(primero.id??'')});
    }
  }
  return jugadas.sort((a,b)=>a.segundos-b.segundos);
}

export function cambiosESPN(ficha,competicion){
  return jugadasESPN(ficha,competicion).filter(j=>j.tipo==='cambio').reverse().map(j=>({
    equipo:j.equipo,entra:j.entra,sale:j.sale,minuto:j.minuto,lesion:j.lesion,segundos:j.segundos
  }));
}

export function onceEnJuego(once,jugadas,suplentes=[]){
  const jugadores=once.jugadores.map(j=>({...j}));
  const tarjetas=new Map(),banca=new Map(suplentes.map(j=>[j.id,j]));
  for(const j of jugadas){
    if(j.idEquipo!==once.id)continue;
    if(j.tipo==='cambio'){
      if(!j.idEntra||!j.idSale||jugadores.some(p=>p.id===j.idEntra))continue;
      const i=jugadores.findIndex(p=>p.id===j.idSale);
      if(i<0)continue;
      const suplente=banca.get(j.idEntra), {puesto,rol}=jugadores[i];
      jugadores[i]={...suplente,id:j.idEntra,nombre:suplente?.nombre||j.entra,puesto,rol,entrada:j.minuto||'Ingresó'};
    }else if(j.idJugador){
      const lista=tarjetas.get(j.idJugador)||[];
      lista.push({tipo:j.tipo,minuto:j.minuto});
      tarjetas.set(j.idJugador,lista);
    }
  }
  return {...once,jugadores:jugadores.map(j=>({...j,tarjetas:tarjetas.get(j.id)||[]}))};
}

function nodo(tag,texto,clase){
  const el=document.createElement(tag);
  if(texto)el.textContent=texto;
  if(clase)el.className=clase;
  return el;
}

export function retrato(nombreId,foto){
  const archivo=/^(?:\d+|dt-(?:almeyda|milito))$/.test(nombreId||'')?(retratosFemenil[nombreId]||retratos[nombreId]):null;
  if(archivo)return 'assets/retratos/'+archivo;
  return typeof foto==='string' && /^https:\/\/a\.espncdn\.com\//.test(foto)?foto:null;
}

// IDs comprobados con los planteles oficiales y los dorsales del cruce.
import {retratos} from './retratos.js';
import {fotosJugadores} from './fotos-jugadores.js';

const fotosFallidas=new Map();
function mostrarFotoJugador(celda,dorsal,j){
  const id=/^\d+$/.test(j.id)?j.id:null;
  const opciones=[...new Set([
    id&&fotosLocales[id],retrato(id),id&&fotosJugadores[id],retrato(null,j.foto),
    id&&idsFotMob[id]&&'https://images.fotmob.com/image_resources/playerimages/'+idsFotMob[id]+'.png',
    id&&'https://a.espncdn.com/i/headshots/soccer/players/full/'+id+'.png'
  ].filter(Boolean))];
  const imagen=nodo('img');imagen.alt='';imagen.width=34;imagen.height=34;
  imagen.loading='lazy';imagen.decoding='async';imagen.referrerPolicy='no-referrer';
  function siguiente(){
    const url=opciones.find(u=>(fotosFallidas.get(u)||0)<=Date.now());
    if(!url){
      dorsal.title='Foto no disponible · '+(j.nombre||'Jugador');
      celda.replaceChildren(dorsal);return;
    }
    opciones.splice(opciones.indexOf(url),1);
    imagen.onerror=()=>{fotosFallidas.set(url,Date.now()+300000);siguiente();};
    imagen.src=url;
    if(!imagen.parentNode)celda.append(imagen);
  }
  siguiente();
}

export function fichaJugador(j){
  const celda=nodo('div',null,'ficha-jugador');
  const dorsal=nodo('span',j.numero||'·','dorsal-jugador');
  const retratoJugador=nodo('span',null,'foto-jugador');
  celda.append(retratoJugador);
  mostrarFotoJugador(retratoJugador,dorsal,j);
  const nombre=nodo('span',j.nombreCorto||j.nombre,'nombre-jugador');
  nombre.title=j.nombre;nombre.setAttribute('aria-label',j.nombre);celda.append(nombre);
  const distintivos=nodo('div',null,'distintivos-jugador');
  for(const tarjeta of j.tarjetas||[]){
    const expulsado=tarjeta.tipo!=='amarilla';
    const titulo=(tarjeta.tipo==='doble-amarilla'?'Expulsión por doble amarilla':expulsado?'Tarjeta roja':'Tarjeta amarilla')+(tarjeta.minuto?' · '+tarjeta.minuto:'');
    const marca=nodo('span',expulsado?'🟥':'🟨','tarjeta-jugador');
    marca.title=titulo;marca.setAttribute('aria-label',titulo);distintivos.append(marca);
    if(expulsado)celda.classList.add('jugador-expulsado');
  }
  if(j.entrada){
    const marca=nodo('span','↗'+(j.entrada==='Ingresó'?'':' '+j.entrada),'entrada-jugador');
    marca.title='Entró como suplente';marca.setAttribute('aria-label',marca.title+' '+j.entrada);
    distintivos.append(marca);
  }
  if(distintivos.childNodes.length)celda.append(distintivos);
  return celda;
}

function pintarEquipo(once,visita){
  const equipo=nodo('section',null,'mitad-tactica'+(visita?' mitad-visita':' mitad-local'));
  const {ubicacion,lineas}=lineasTitulares(once.formacion,once.jugadores);
  if(ubicacion==='sin-posiciones'){
    const plantilla=nodo('div',null,'plantilla-sin-posiciones');
    plantilla.append(...once.jugadores.map(fichaJugador));equipo.append(plantilla);
    return {equipo,ubicacion};
  }
  equipo.setAttribute('aria-label','Once inicial de '+(once.nombre||'Equipo'));
  for(const linea of lineas){
    const grupo=nodo('div',null,'linea-tactica');
    grupo.setAttribute('role','group');grupo.setAttribute('aria-label',linea.rol);
    grupo.append(...linea.jugadores.map(fichaJugador));equipo.append(grupo);
  }
  return {equipo,ubicacion};
}

export function pintarCancha(onces){
  const panel=nodo('div',null,'tablero-alineacion');
  const cabezas=nodo('div',null,'cabecera-tactica');
  const campo=nodo('div',null,'campo-compartido');
  const ubicaciones=[];
  onces.forEach((once,i)=>{
    const nombre=once.nombre||'Equipo';
    const cabecera=nodo('div');
    cabecera.append(nodo('strong',nombre),nodo('span',once.formacion||'Formación pendiente','formacion-tactica'),
      nodo('small',once.estado==='confirmado'?'Confirmada':'Publicada'));
    cabezas.append(cabecera);
    const {equipo,ubicacion}=pintarEquipo(once,i===1);
    ubicaciones.push(ubicacion);campo.append(equipo);
  });
  if(onces.length===1)campo.classList.add('una-alineacion');
  panel.append(cabezas,campo);
  if(ubicaciones.some(u=>u!=='esquema'))panel.append(nodo('p','Ubicación por línea según las posiciones disponibles.','sub'));
  return panel;
}
