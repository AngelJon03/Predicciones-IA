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
  return {nombre:a.displayName||a.fullName||a.shortName,nombreCorto:a.shortName,numero:p.jersey||a.jersey,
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

function balonJugador(j){
  const celda=nodo('div',null,'ficha-jugador');
  const dorsal=nodo('span',j.numero||'·','dorsal-jugador');
  if(typeof j.foto==='string' && /^https:\/\/a\.espncdn\.com\//.test(j.foto)){
    const imagen=nodo('img');imagen.src=j.foto;imagen.alt='';imagen.width=34;imagen.height=34;
    imagen.loading='lazy';imagen.decoding='async';
    imagen.addEventListener('error',()=>imagen.replaceWith(dorsal),{once:true});celda.append(imagen);
  }else celda.append(dorsal);
  const nombre=nodo('span',j.nombreCorto||j.nombre,'nombre-jugador');
  nombre.setAttribute('aria-label',j.nombre);celda.append(nombre);
  return celda;
}

export function pintarCancha(once){
  const equipo=nodo('section',null,'tactica-equipo');
  const nombre=once.nombre||'Equipo';
  equipo.append(nodo('h4',nombre),nodo('p',[
    once.formacion||'Formación no publicada',once.estado==='confirmado'?'Confirmada':'Publicada'
  ].join(' · '),'detalle-formacion'));
  const {ubicacion,lineas}=lineasTitulares(once.formacion,once.jugadores);
  if(ubicacion==='sin-posiciones'){
    equipo.append(nodo('p','ESPN publicó los nombres. Las posiciones siguen pendientes.','sub'));
    const plantilla=nodo('div',null,'plantilla-sin-posiciones');
    plantilla.append(...once.jugadores.map(balonJugador));equipo.append(plantilla);
    return equipo;
  }
  const campo=nodo('div',null,'campo-tactico');
  campo.setAttribute('aria-label','Once inicial de '+nombre);
  for(const linea of lineas){
    const grupo=nodo('div',null,'linea-tactica');
    grupo.setAttribute('role','group');grupo.setAttribute('aria-label',linea.rol);
    grupo.append(...linea.jugadores.map(balonJugador));campo.append(grupo);
  }
  equipo.append(campo);
  if(ubicacion==='posiciones')equipo.append(nodo('p','Jugadores agrupados por posición publicada.','sub'));
  return equipo;
}
