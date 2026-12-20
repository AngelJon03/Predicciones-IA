// CDMX usa UTC−6. La fecha del partido determina su torneo, incluso si ya terminó.
const calendario=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Mexico_City'});
export function torneoMX(fecha){
  const d=new Date(fecha);
  if(!Number.isFinite(+d))return '';
  return calendario.format(d).slice(5,7)<='06'?'Clausura':'Apertura';
}

// La vuelta cerrada adelanta la etiqueta del menú durante el receso.
// No mueve resultados de la final al torneo entrante.
export function vigenteMX(ahora,eventos=[]){
  const actual=torneoMX(ahora);
  // Vuelta verificada del 13 de diciembre, incluso sin red al arrancar.
  const dia=calendario.format(ahora);
  if(dia>='2026-12-14'&&dia<='2026-12-31')return 'Clausura';
  const cierre=eventos.some(e=>{
    const c=e.competitions?.[0],fecha=new Date(e.date);
    return c?.leg?.value===2&&(c.status||e.status)?.type?.completed===true&&
      fecha<=ahora&&calendario.format(fecha).slice(0,4)===calendario.format(ahora).slice(0,4)&&
      new RegExp('^'+actual+'-+finals?$','i').test(e.season?.slug);
  });
  return cierre?(actual==='Apertura'?'Clausura':'Apertura'):actual;
}

// Solo aceptar fases reconocibles de la competición en la fecha de juego.
export function eventoMX(e){
  const torneo=torneoMX(e.date);
  return !!torneo&&[e.season?.slug,e.seasonType?.name,e.season?.name].some(t=>t?.toLowerCase?.().includes(torneo.toLowerCase()));
}
