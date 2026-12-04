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

export function cambiosESPN(ficha,competicion){
  const equipos=new Map(competicion.competitors.map(t=>[String(t.team?.id??t.id),t.team?.displayName]));
  const unicos=new Set(), cambios=[];
  for(const e of (ficha.keyEvents||[])){
    if(e.type?.type!=='substitution' && e.type?.text!=='Substitution')continue;
    const idEquipo=String(e.team?.id), [entra,sale]=(e.participants||[]).map(p=>p.athlete?.displayName);
    const llave=e.id||JSON.stringify([idEquipo,e.clock?.value,entra,sale]);
    if(!equipos.has(idEquipo)||!entra||!sale||unicos.has(llave))continue;
    unicos.add(llave);
    cambios.push({equipo:e.team?.displayName||equipos.get(idEquipo),entra,sale,minuto:e.clock?.displayValue,
      lesion:/because of (?:an? |his |her )?injury|due to (?:an? |his |her )?injury/i.test(e.text||''),segundos:e.clock?.value??0});
  }
  return cambios.sort((a,b)=>b.segundos-a.segundos);
}

function nodo(tag,texto,clase){
  const el=document.createElement(tag);
  if(texto)el.textContent=texto;
  if(clase)el.className=clase;
  return el;
}

export function retrato(nombreId,foto){
  const archivo=/^(?:\d+|dt-(?:almeyda|milito))$/.test(nombreId||'')?retratos[nombreId]:null;
  if(archivo)return 'assets/retratos/'+archivo;
  return typeof foto==='string' && /^https:\/\/a\.espncdn\.com\//.test(foto)?foto:null;
}

// IDs comprobados con los planteles oficiales y los dorsales del cruce.
import {retratos} from './retratos.js';

export function fichaJugador(j){
  const celda=nodo('div',null,'ficha-jugador');
  const dorsal=nodo('span',j.numero||'·','dorsal-jugador');
  const url=retrato(j.id,j.foto);
  if(url){
    const imagen=nodo('img');imagen.src=url;imagen.alt='';imagen.width=34;imagen.height=34;
    imagen.loading='lazy';imagen.decoding='async';
    imagen.addEventListener('error',()=>imagen.replaceWith(dorsal),{once:true});celda.append(imagen);
  }else celda.append(dorsal);
  const nombre=nodo('span',j.nombreCorto||j.nombre,'nombre-jugador');
  nombre.setAttribute('aria-label',j.nombre);celda.append(nombre);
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
