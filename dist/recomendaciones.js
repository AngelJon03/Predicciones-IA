// Las recomendaciones sirven para explorar cruces. La muestra se toma de resultados ya jugados.
export function recomendacionesLigas(ligas) {
  const medias=ligas.flatMap(l=>{
    const muestra=l.partidos.slice(-120).filter(p=>Number.isInteger(p[3])&&Number.isInteger(p[4]));
    if(muestra.length<60)return [];
    const goles=muestra.reduce((n,p)=>n+p[3]+p[4],0)/muestra.length;
    const empates=muestra.filter(p=>p[3]===p[4]).length/muestra.length;
    return [{liga:l,goles,empates,partidos:muestra.length}];
  });
  const mx=medias.find(x=>x.liga.id==='liga-mx');
  const goles=medias.filter(x=>x!==mx).sort((a,b)=>b.goles-a.goles)[0];
  const empates=medias.filter(x=>x!==mx&&x!==goles).sort((a,b)=>b.empates-a.empates)[0];
  return [
    ...(mx?[{id:mx.liga.id,nombre:mx.liga.nombre,criterio:'Fútbol mexicano',dato:'Consulta la forma y el historial de los equipos del Apertura.'}]:[]),
    ...(goles?[{id:goles.liga.id,nombre:goles.liga.nombre,criterio:'Para estudiar goles',dato:
      goles.goles.toLocaleString('es-MX',{maximumFractionDigits:2})+' goles por partido en sus últimos '+goles.partidos+' resultados del catálogo.'}]:[]),
    ...(empates?[{id:empates.liga.id,nombre:empates.liga.nombre,criterio:'Para estudiar empates',dato:
      Math.round(empates.empates*100)+' % de empates en sus últimos '+empates.partidos+' resultados del catálogo.'}]:[])
  ];
}
