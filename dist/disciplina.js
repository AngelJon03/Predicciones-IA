// Liga y fecha limitan la consulta. Los registros sin juez solo contribuyen
// al contexto de la competición. E0 publica inicial y apellido en Inglaterra.
export function disciplina(datos,liga,inicio,id,nombre){
  if(!Array.isArray(datos)||!Number.isFinite(Date.parse(inicio)))return [];
  const dia=new Date(inicio).toISOString().slice(0,10);
  const filas=datos.filter(f=>f[0]===liga&&f[1]<dia&&f[5]!==String(id));
  if(!filas.length)return [];
  const normal=s=>String(s||'').toLowerCase().trim().replace(/\s+/g,' ');
  const juez=normal(nombre),partes=juez.split(' ');
  const alias=partes.length===2?partes[0][0]+' '+partes[1]:'';
  const propias=filas.filter(f=>juez&&normal(f[2])===(f[5]==='E0'?alias:juez));
  const media=(grupo,k)=>grupo.reduce((s,f)=>s+f[k],0)/grupo.length;
  const resumen=g=>g.length+' PJ · '+media(g,3).toFixed(2)+' amarillas · '+media(g,4).toFixed(2)+' rojas por partido';
  const salida=['Muestra del torneo · '+resumen(filas)];
  if(propias.length){
    salida.unshift('Árbitro · '+resumen(propias));
    if(propias.length>=5){
      const altas=propias.filter(f=>f[3]>=5).length;
      salida.push('5+ amarillas en '+altas+'/'+propias.length+' · Al menos una roja en '+propias.filter(f=>f[4]>0).length+'/'+propias.length);
    }else salida.push('Muestra arbitral pequeña');
  }else salida.push('Sin historial personal verificado');
  salida.push(liga==='premier'?'Football-Data 2025/26 (inicial y apellido) y ESPN':'ESPN · Selección de finales disponibles');
  return salida;
}
