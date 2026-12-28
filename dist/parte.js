import {leerMomento} from './momento.js';
import {revisionesVAR} from './var.js';
import {golesPartido} from './goles.js';
import {jugadorFicha,jugadasESPN} from './alineaciones.js';
import {consultarFicha} from './jornada.js';
import {normalizarSede} from './sede.js';

const sinParte = 'Bajas: no verificado.';
const sinFicha = () => ({alineaciones:'Alineaciones: no verificado.', bajas:[sinParte,sinParte]});

export function resumenEquipoPrevia(base,equipo,tabla,ida,id) {
  const partidos=(base?.partidos||[]).filter(p=>
    (!base.fechaPronostico||p[0]<base.fechaPronostico) && (p[1]===equipo||p[2]===equipo) &&
    Number.isInteger(p[3])&&p[3]>=0&&Number.isInteger(p[4])&&p[4]>=0).slice(-5);
  let victorias=0, empates=0, favor=0, contra=0;
  for(const [,local,,a,b] of partidos){
    const [gf,gc]=local===equipo?[a,b]:[b,a];
    victorias+=Number(gf>gc);empates+=Number(gf===gc);favor+=gf;contra+=gc;
  }
  const n=partidos.length;
  const forma=n?'Últimos '+n+' en esta competición: '+victorias+' V, '+empates+' E, '+
    (n-victorias-empates)+' D; '+favor+' goles a favor y '+contra+' en contra.':
    'Forma reciente en esta competición: no verificado.';
  const lado=ida?.equipos?.findIndex(x=>String(x)===String(id))??-1;
  if(lado>=0 && ida.goles?.length===2 && ida.goles.every(x=>Number.isInteger(x)&&x>=0)){
    const saldo=ida.goles[lado]-ida.goles[1-lado];
    if(saldo>0)return forma+' Un empate en la vuelta conservaría su ventaja en el global.';
    if(saldo<0)return forma+' Necesita ganar por '+(-saldo)+ ' para igualar el global.';
    return forma+' El global está igualado tras la ida.';
  }
  const fila=Array.isArray(tabla)?tabla.find(f=>String(f?.id)===String(id)):tabla;
  if(fila && String(fila.id)===String(id)){
    const objetivo=fila.objetivo;
    if(Number.isInteger(objetivo?.diferencia) && objetivo.diferencia>0)
      return forma+' Está a '+objetivo.diferencia+' puntos del '+objetivo.pos+'.º, en la zona superior.';
    if(objetivo?.diferencia===0)return forma+' Está igualado en puntos con el '+objetivo.pos+'.º, en la zona superior.';
    if(fila.pos===1)return forma+' Llega como líder de su grupo o competición.';
  }
  return forma;
}

export function equipoTitular(grupo,estado){
  const titulares=(grupo?.roster||[]).filter(j=>j.starter===true);
  const unicos=new Set(titulares.map(j=>j.athlete?.id).filter(Boolean).map(String));
  const estimado=grupo?.projected===true || grupo?.isProjected===true ||
    /projected|predicted|probable|expected/i.test(grupo?.lineupStatus||'');
  if(estimado || titulares.length!==11 || unicos.size!==11)return 'pendiente';
  if(grupo.confirmed===false || grupo.lineupConfirmed===false)return 'publicado';
  return grupo.confirmed===true || grupo.lineupConfirmed===true || ['in','post'].includes(estado)?'confirmado':'publicado';
}

function leerBajas(ficha,id,titulares,partes){
  const fuera=new Set(), dudas=new Set(),sanciones=new Set(),lesiones=new Set();
  for(const grupo of ficha.injuries||[]){
    if(String(grupo.team?.id)!==id)continue;
    const entradas=Array.isArray(grupo.injuries)?grupo.injuries:[grupo];
    for(const j of entradas){
      const jugador=j.athlete;
      if(!jugador?.displayName || titulares.has(String(jugador.id)))continue;
      const estado=String(j.status?.name||j.status?.description||j.status||'').trim().toLowerCase();
      // Un estado Out por sí solo no demuestra que se trate de una lesión.
      const motivo=String(j.type?.name||j.type?.description||j.type||j.details?.type||'');
      const grupoEstado=['suspended','suspension'].includes(estado)?sanciones:
        ['injured','out injured'].includes(estado)||(['out','ruled out'].includes(estado)&&/injury|lesión/i.test(motivo))?lesiones:
        ['out','ruled out'].includes(estado)?fuera:
        ['doubtful','questionable','day-to-day','day to day','game time decision'].includes(estado)?dudas:null;
      if(!grupoEstado)continue;
      grupoEstado.add(jugador.displayName);
      // Los identificadores vinculan la baja con su rendimiento sin confundir homónimos.
      const codigo=String(jugador.id||'');
      const motivoActual=partes.get(codigo);
      if(codigo&&(!motivoActual||motivoActual==='En duda'||(motivoActual==='Baja reportada'&&grupoEstado!==dudas))){
        partes.set(codigo,grupoEstado===lesiones?'Lesión reportada':grupoEstado===sanciones?'Sanción':grupoEstado===dudas?'En duda':'Baja reportada');
      }
    }
  }
  for(const nombre of [...sanciones,...lesiones])fuera.delete(nombre);
  for(const confirmado of [...fuera,...sanciones,...lesiones])dudas.delete(confirmado);
  const etiquetas=[];
  if(lesiones.size)etiquetas.push('Lesiones reportadas: '+[...lesiones].join(', ')+'.');
  if(sanciones.size)etiquetas.push('Sanciones: '+[...sanciones].join(', ')+'.');
  if(fuera.size)etiquetas.push('Bajas reportadas: '+[...fuera].join(', ')+'.');
  if(dudas.size)etiquetas.push('En duda: '+[...dudas].join(', ')+'.');
  return etiquetas.join(' ')||sinParte;
}

export function extraerParte(ficha,id){
  const competicion=ficha?.header?.competitions?.find(c=>String(c.id)===id);
  if(String(ficha?.header?.id)!==id || competicion?.competitors?.length!==2)return null;
  const porEquipo=new Map();
  for(const rival of competicion.competitors){
    const equipo=String(rival.team?.id??rival.id??'');
    if(!equipo||porEquipo.has(equipo))return null;
    const grupo=ficha.rosters?.find(r=>String(r.team?.id)===equipo);
    const once=equipoTitular(grupo,competicion.status?.type?.state);
    const titulares=new Set(once==='pendiente'?[]:(grupo?.roster||[]).filter(j=>j.starter===true).map(j=>String(j.athlete?.id)));
    const entrenador=grupo?.coach||rival.coach||grupo?.headCoach||rival.headCoach;
    const partes=new Map();
    porEquipo.set(equipo,{nombre:rival.team?.displayName||grupo?.team?.displayName,
      once,bajas:leerBajas(ficha,equipo,titulares,partes),partes:[...partes],
      id:equipo,formacion:/^[2-6](?:-[1-6]){2,4}$/.test(grupo?.formation||'')?grupo.formation:null,
      tecnico:entrenador?.displayName||entrenador?.fullName, fotoTecnico:entrenador?.headshot?.href,
      suplentes:(grupo?.roster||[]).filter(j=>j.starter===false).map(jugadorFicha).filter(j=>j.nombre),
      jugadores:(grupo?.roster||[]).filter(j=>j.starter===true).map(jugadorFicha).filter(j=>j.nombre)});
  }
  const oficiales=[...(ficha.gameInfo?.officials||[]),...(competicion.officials||[])];
  const principal=oficiales.find(o=>[o.position?.name,o.role?.name,o.position?.displayName,o.role?.displayName,o.position,o.role]
    .some(rol=>typeof rol==='string'&&/^(head referee|referee|main referee|central referee|referee central|árbitro central)$/i.test(rol.trim())));
  const juez=principal||ficha.gameInfo?.referee;
  const arbitro=juez?.fullName||juez?.displayName;
  return {porEquipo,estadisticas:ficha.boxscore?.teams||[],momento:competicion.status?.type?.state==='in'?leerMomento(ficha,competicion):null,varPartido:revisionesVAR(ficha),goles:golesPartido(competicion.details?.length?competicion.details:ficha.keyEvents),arbitro,jugadas:jugadasESPN(ficha,competicion),sede:normalizarSede(ficha.gameInfo?.venue||competicion.venue)};
}

export function crearConsultaParte(pedir=consultarFicha,reloj=Date.now){
  const cache=new Map();
  return async function consultar(liga,eventId,ids,reciente=false,golReciente=false){
    const id=String(eventId??'');
    if(!/^\d+$/.test(id)||ids?.length!==2||String(ids[0])===String(ids[1]))return sinFicha();
    const clave=liga.id+':'+id, ahora=reloj();
    for(const [k,p] of cache)if(p.hasta<=ahora)cache.delete(k);
    const anterior=cache.get(clave);
    if(!anterior || (reciente && anterior.completa && ahora-anterior.inicio>=(golReciente?4000:18000))){
      const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),8000);
      const entrada={hasta:ahora+60000,inicio:ahora};
      entrada.promesa=Promise.resolve().then(()=>pedir({liga,id},ctl.signal))
        .then(ficha=>extraerParte(ficha,id)).catch(()=>null).finally(()=>{clearTimeout(timer);entrada.completa=true;});
      cache.set(clave,entrada);
    }
    const datos=await cache.get(clave).promesa;
    const equipos=ids.map(i=>datos?.porEquipo.get(String(i)));
    if(!equipos.every(Boolean))return sinFicha();
    const publicados=equipos.filter(t=>t.once!=='pendiente');
    let alineaciones='Alineaciones pendientes de publicación.';
    if(publicados.length===2){
      alineaciones=publicados.every(t=>t.once==='confirmado')?'Ambas alineaciones confirmadas por ESPN.':'Ambos onces publicados por ESPN.';
    }else if(publicados.length===1){
      alineaciones='Once publicado'+(publicados[0].nombre?' de '+publicados[0].nombre:' de un equipo')+'. Falta el rival.';
    }
    const onces=publicados.filter(t=>t.jugadores.length===11).map(t=>({id:t.id,nombre:t.nombre,estado:t.once,formacion:t.formacion,jugadores:t.jugadores}));
    return {alineaciones,onces,estadisticas:datos.estadisticas,momento:datos.momento,varPartido:datos.varPartido,goles:datos.goles,arbitro:datos.arbitro,jugadas:datos.jugadas,equipos,sede:datos.sede,bajas:equipos.map(t=>t.bajas)};
  };
}
