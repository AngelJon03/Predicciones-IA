// ESPN asigna los autogoles al equipo beneficiado. La tanda tiene su propio marcador.
export function golesPartido(detalles){
  const goles=new Map();
  for(const d of detalles||[]){
    if(!d.scoringPlay||d.shootout||d.period?.number===5||!d.team?.id)continue;
    const tipo=d.type?.type||d.type?.text||'';
    if(/shootout|missed|disallowed|cancelled|rescinded/i.test(tipo))continue;
    const personas=d.athletesInvolved||d.participants?.map(p=>p.athlete)||[];
    const nombre=a=>a?.displayName||a?.fullName||a?.shortName;
    const autor=nombre(personas[0]);
    const equipo=String(d.team.id);
    const minuto=d.clock?.displayValue||'';
    const clase=d.ownGoal||/own.goal/i.test(tipo)?'Autogol':
      d.penaltyKick||/penalty/i.test(tipo)?'Penal':'Gol normal';
    const asistencia=clase==='Gol normal'?nombre(personas[1]):null;
    const clave=[equipo,d.clock?.value??minuto,autor].join('/');
    goles.set(clave,{equipo,minuto,clase,autor,asistencia});
  }
  return [...goles.values()].reverse();
}

export function pintarGoles(root,p,extra=[]){
  const lados=[p.h,p.a].map(t=>{
    const total=Number(t.marcador);
    if(!Number.isInteger(total)||total<1)return [];
    const delEquipo=g=>g.equipo===t.id;
    const goles=(p.goles||[]).filter(delEquipo);
    const ficha=extra.filter(delEquipo);
    if(goles.length>total)return [null];
    const filas=goles.length?goles:ficha.length===total?ficha:[];
    const lista=filas.map(g=>{
      const otro=ficha.find(o=>o.minuto===g.minuto&&o.autor===g.autor&&o.clase===g.clase);
      return {...g,asistencia:g.asistencia||otro?.asistencia};
    });
    if(lista.length<total)lista.push(null);
    return lista;
  });
  const sello=JSON.stringify(lados);
  if(root.dataset.goles===sello)return;
  root.dataset.goles=sello;
  root.hidden=!lados.some(l=>l.length);
  root.replaceChildren();
  if(root.hidden)return;
  const balon=document.createElement('span');
  balon.textContent='⚽';balon.setAttribute('aria-hidden','true');
  for(const [i,filas] of lados.entries()){
    const lado=document.createElement('div');
    lado.setAttribute('aria-label',i?p.a.nombre:p.h.nombre);
    for(const gol of filas){
      const fila=document.createElement('div');
      if(!gol)fila.textContent='Detalles del gol pendientes';
      else{
        const minuto=document.createElement('b');
        minuto.textContent=gol.minuto;
        const autor=document.createElement('strong');
        autor.textContent=gol.autor||'Autor por confirmar';
        const tipo=document.createElement('small');
        tipo.textContent=gol.clase;
        if(gol.clase==='Gol normal')tipo.append(' · '+(gol.asistencia?'Asistió '+gol.asistencia:'Asistencia no publicada'));
        fila.append(autor,' ',minuto,tipo);
      }
      lado.append(fila);
    }
    if(i)root.append(balon);
    root.append(lado);
  }
}
