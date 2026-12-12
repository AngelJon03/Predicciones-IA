import {conservarPosicion} from './posicion-vivo.js';

function resultado(texto){
  if(/no goal|goal overturned|goal disallowed|gol anulado/i.test(texto))return 'Gol anulado';
  if(/no penalty|penalty overturned|no penal/i.test(texto))return 'Sin penal';
  if(/no red card|red card overturned/i.test(texto))return 'Sin tarjeta roja';
  if(/card upgraded/i.test(texto))return 'Sanción aumentada';
  if(/card downgraded/i.test(texto))return 'Sanción reducida';
  if(/red card/i.test(texto))return 'Tarjeta roja';
  if(/penalty|penalti/i.test(texto))return 'Penal señalado';
  if(/goal|gol confirmado/i.test(texto))return 'Gol confirmado';
  return 'Revisión concluida';
}

export function revisionesVAR(ficha){
  const comentarios=(ficha.commentary||[]).map(c=>({...c.play,text:c.text,clock:c.time||c.play?.clock}));
  const eventos=new Map();
  for(const e of [...(ficha.keyEvents||[]),...comentarios]){
    const clave=e.id||[e.clock?.value,e.text].join('/');
    eventos.set(clave,e);
  }
  const orden=[...eventos.values()].sort((a,b)=>(a.clock?.value||0)-(b.clock?.value||0));
  let activa=null;
  const decisiones=[];
  for(const e of orden){
    const texto=e.text||'';
    const tipo=e.type?.type||'';
    const minuto=e.clock?.displayValue||'';
    const equipo=e.team?.displayName||'';
    const jugador=e.participants?.[0]?.athlete?.displayName||'';
    const instante=Date.parse(e.wallclock);
    if(/VAR (?:is )?(?:checking|reviewing)|being reviewed by VAR|VAR check in progress|revisión en curso/i.test(texto)||tipo==='var-check'){
      activa={minuto,equipo,jugador,instante};
    }else if(/VAR decision|overturned by VAR|confirmed (?:after|following) (?:a )?VAR|decisión del VAR/i.test(texto)||tipo.startsWith('var---referee-decision')){
      const titulo=resultado(texto);
      const ultima=decisiones.at(-1);
      if(ultima&&ultima.minuto===minuto&&ultima.titulo===titulo&&ultima.equipo===equipo)decisiones.pop();
      decisiones.push({titulo,minuto,equipo,jugador,instante});
      activa=null;
    }else if(/end-delay|end-half|end-game/.test(tipo)||/delay over|ready to continue|match ends/i.test(texto)){
      activa=null;
    }
  }
  return {activa,decisiones:decisiones.reverse()};
}

export function mostrarVAR(root,datos,enJuego){
  const activa=enJuego&&datos?.activa;
  const pendiente=activa&&(!Number.isFinite(activa.instante)||Date.now()-activa.instante<360000);
  const anteriores=datos?.decisiones||[];
  const principal=pendiente?activa:anteriores[0];
  const sello=JSON.stringify([Boolean(pendiente),principal,anteriores]);
  if(root.dataset.estado===sello)return;
  root.dataset.estado=sello;
  conservarPosicion(()=>{
    const abierto=root.querySelector('details')?.open;
    root.replaceChildren();
    root.hidden=!principal;
    root.classList.toggle('revisando',Boolean(pendiente));
    if(!principal)return;
    const info=e=>[e.minuto,e.jugador,e.equipo].filter(Boolean).join(' · ');
    const etiqueta=document.createElement('b');
    etiqueta.textContent='VAR';
    const texto=document.createElement('div');
    const titulo=document.createElement('strong');
    titulo.textContent=pendiente?'Jugada en revisión':principal.titulo;
    const detalle=document.createElement('small');
    detalle.textContent=info(principal);
    texto.append(titulo,detalle);
    const previas=anteriores.slice(pendiente?0:1);
    if(previas.length){
      const lista=document.createElement('details');
      lista.open=Boolean(abierto);
      const resumen=document.createElement('summary');
      resumen.textContent='Decisiones anteriores ('+previas.length+')';
      lista.append(resumen);
      for(const e of previas){
        const fila=document.createElement('p');
        fila.textContent=[e.titulo,info(e)].filter(Boolean).join(' · ');
        lista.append(fila);
      }
      texto.append(lista);
    }
    root.append(etiqueta,texto);
  });
}
