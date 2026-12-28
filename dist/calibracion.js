// Cada selección lleva la confianza del lado elegido. Un 30 % de más de
// 2.5 equivale a un 70 % de menos. Se omiten las decisiones empatadas.
export function decisiones(p,aciertos){
  const opciones=['Local','Empate','Visita'];
  const favorito=Math.max(...p.slice(0,3));
  return [opciones[p.indexOf(favorito)],p[3]>.5?'Más de 2.5':'Menos de 2.5',
    p[4]>.5?'Ambos anotan':'Al menos uno sin gol'].flatMap((nombre,i)=>{
    if(aciertos[i]==null)return [];
    const prob=i?Math.max(p[i+2],1-p[i+2]):favorito;
    return [{i,nombre,prob,estado:aciertos[i]?'Acierto':'Fallo'}];
  });
}

// Agrega por mercado y tramo en una pasada sobre los finales ya filtrados.
// Wilson aproxima la incertidumbre del porcentaje observado con muestras pequeñas.
export function calibracion(lista){
  const grupos=['Resultado','Total de goles','Ambos anotan'].map(nombre=>({nombre,tramos:new Map()}));
  for(const partido of lista)for(const d of partido.decisiones){
    const tramo=d.prob<.5?'Menos de 50 %':d.prob<.6?'50 a <60 %':d.prob<.7?'60 a <70 %':'70 % o más';
    const tabla=grupos[d.i].tramos;
    const fila=tabla.get(tramo)??{tramo,n:0,ok:0,suma:0};
    fila.n++;fila.suma+=d.prob;fila.ok+=Number(d.estado==='Acierto');
    tabla.set(tramo,fila);
  }
  return grupos.map(({nombre,tramos})=>({nombre,filas:[...tramos.values()].map(({tramo,n,ok,suma})=>{
    const tasa=ok/n,media=suma/n,z=1.96,k=z*z/n;
    const centro=(tasa+k/2)/(1+k),radio=z*Math.sqrt((tasa*(1-tasa)+k/4)/n)/(1+k);
    const intervalo=Math.max(0,Math.round(100*(centro-radio)))+'–'+Math.min(100,Math.round(100*(centro+radio)))+' %';
    return {tramo,n,ok,tasa,media,intervalo};
  }).sort((a,b)=>a.media-b.media)}));
}
