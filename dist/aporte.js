// Solo se leen estadísticas del partido histórico, nunca acumulados de temporada.
const campos=['totalGoals','goalAssists','shotsOnTarget','saves','yellowCards','redCards'];
export function rendimiento(j){
  const stats=Array.isArray(j.stats)?j.stats:[];
  const valores=campos.map(k=>{
    const dato=stats.find(s=>s.name===k);
    const v=dato?.value??dato?.displayValue;
    return /^\d+$/.test(String(v))&&Number.isSafeInteger(Number(v))?Number(v):null;
  });
  const [amarilla,roja]=valores.splice(4);
  const tarjeta=amarilla>0||roja>0?1:amarilla===0&&roja===0?0:null;
  return {valores,tarjeta,portero:j.position?.abbreviation==='G'||j.position?.name==='Goalkeeper'};
}

// Se cuentan únicamente titularidades. El total de una métrica queda sin
// verificar si falta en cualquiera de las titularidades de esa persona.
export function aporte(equipo,onces,completo){
  const titulares=new Set(equipo.jugadores?.map(j=>j.id));
  const banca=new Set(equipo.suplentes?.map(j=>j.id));
  const partes=new Map(equipo.partes||[]);
  const personas=new Map();
  for(const once of onces)for(const j of once){
    const f=personas.get(j.id)||{nombre:j.nombre,id:j.id,n:0,portero:j.portero,stats:[0,0,0,0]};
    f.n++;
    f.stats=f.stats.map((v,i)=>v===null||!Number.isInteger(j.valores?.[i])?null:v+j.valores[i]);
    personas.set(j.id,f);
  }
  const filas=[...personas.values()].map(f=>{
    const inicio=completo&&titulares.has(f.id);
    const estado=inicio?'Titular':completo&&banca.has(f.id)?'Banca':partes.get(f.id)||(completo?'Fuera del once':'Pendiente');
    const baja=['Lesión reportada','Sanción','Baja reportada'].includes(estado);
    const habitual=onces.length>=3&&f.n>=onces.length*.6;
    const [g,a,t,s]=f.stats;
    const cifras=f.portero?[['paradas',s]]:[['goles',g],['asist.',a],['a puerta',t]];
    const detalle=cifras.map(([k,v])=>k+' '+(v??'—')).join(' · ');
    return {...f,estado,baja,habitual,inicio,detalle};
  }).sort((a,b)=>Number(b.baja)-Number(a.baja)||Number(b.habitual)-Number(a.habitual)||
    (b.stats[0]??-1)-(a.stats[0]??-1)||(b.stats[1]??-1)-(a.stats[1]??-1)||b.n-a.n||a.nombre.localeCompare(b.nombre,'es'));
  const resumen=[];
  if(onces.length>=3){
    const habituales=filas.filter(f=>f.habitual);
    const bajas=habituales.filter(f=>f.baja);
    if(bajas.length)resumen.push('Bajas reportadas entre habituales · '+bajas.length);
    if(completo){
      const faltan=habituales.filter(f=>!f.inicio);
      const suplentes=faltan.filter(f=>f.estado==='Banca').length;
      if(suplentes)resumen.push('Habituales en banca · '+suplentes);
    }
    // La cuota de goles tiene un solo denominador. No sumar asistencias al
    // numerador porque un mismo gol puede incluir a dos titulares.
    const total=filas.reduce((s,f)=>s+(f.stats[0]??0),0);
    if(total&&filas.every(f=>f.stats[0]!==null)&&(completo||filas.some(f=>f.baja))){
      const grupo=filas.filter(f=>completo?!f.inicio:f.baja);
      const goles=grupo.reduce((s,f)=>s+f.stats[0],0);
      resumen.push((completo?'Fuera del once':'Bajas reportadas')+' · '+goles+' de '+total+' goles de titulares ('+Math.round(goles*100/total)+' %)');
    }
  }
  return {filas,resumen};
}
