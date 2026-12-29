// Estima la probabilidad de al menos un evento en una titularidad.
// Se añaden cinco observaciones con la frecuencia del resto de titulares
// del mismo equipo para moderar muestras de solo tres a cinco partidos.
export function individuales(equipo,onces){
  if(equipo.once!=='confirmado'||equipo.jugadores?.length!==11||
     new Set(equipo.jugadores.map(j=>j.id)).size!==11)return [];
  const filas=onces.slice(0,5).flat();
  return equipo.jugadores.map(j=>{
    const propias=filas.filter(x=>x.id===j.id);
    const cifras=[x=>x.valores?.[0],x=>x.valores?.[1],x=>x.tarjeta].map(leer=>{
      const medir=lista=>lista.map(leer).filter(x=>Number.isInteger(x)&&x>=0);
      const valores=medir(propias),otros=medir(filas.filter(x=>x.id!==j.id));
      if(valores.length<3||otros.length<10)return null;
      const n=valores.length,ok=valores.filter(Boolean).length;
      const media=(otros.filter(Boolean).length+.5)/(otros.length+1);
      return {n,ok,p:(ok+5*media)/(n+5)};
    });
    return {nombre:j.nombre,cifras,texto:cifras.map(f=>f?(100*f.p).toFixed(1)+'% ('+f.ok+'/'+f.n+')':'—').join(' · ')};
  });
}
