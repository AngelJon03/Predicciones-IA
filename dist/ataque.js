// Escoge el intervalo entero más corto que cubre al menos el 80 % de los
// goles del equipo. Entre anchos iguales gana el de mayor masa y luego el menor inicio.
function intervalo(serie){
  let mejor;
  for(let i=0;i<serie.length;i++){
    let masa=0;
    for(let j=i;j<serie.length;j++){
      masa+=serie[j];
      if(masa<.8)continue;
      if(!mejor||j-i<mejor.ancho||j-i===mejor.ancho&&masa>mejor.masa)
        mejor={inicio:i,fin:j,ancho:j-i,masa};
      break;
    }
  }
  return mejor;
}

// Cuenta hechos de los diez últimos partidos disponibles en la competición.
// Mantiene el cero y omite resultados ausentes. El llamador ya cortó el historial.
function forma(partidos,equipo){
  let n=0,anota=0,recibe=0;
  for(let i=partidos.length-1;i>=0&&n<10;i--){
    const [,h,v,a,b]=partidos[i];
    if((equipo!==h&&equipo!==v)||![a,b].every(x=>Number.isInteger(x)&&x>=0))continue;
    n++;
    anota+=Number((equipo===h?a:b)>=3);
    recibe+=Number((equipo===h?b:a)>=3);
  }
  return {n,anota,recibe};
}

// Reutiliza los repartos y acumulados del desglose. La diferencia de tres
// goles implica marcar tres, por lo que ambos sucesos se muestran sin sumarlos.
export function perfilAtaque(series,ventajas,partidos,equipos){
  const recientes=equipos.map(e=>forma(partidos,e));
  return series.map((s,i)=>{
    const rango=intervalo(s),propio=recientes[i],rival=recientes[1-i];
    const muestra=(k,n)=>n?k+'/'+n:'Sin datos';
    return {
      rango,
      filas:[['2+ goles',s.slice(2).reduce((a,b)=>a+b,0)],
        ['3+ goles',s.slice(3).reduce((a,b)=>a+b,0)],
        ['4+ goles',s.slice(4).reduce((a,b)=>a+b,0)],
        ['Gana por 3+',ventajas[i].masa]],
      ejemplo:ventajas[i].mejor,
      historia:[['Marcó 3+',muestra(propio.anota,propio.n)],['Rival recibió 3+',muestra(rival.recibe,rival.n)]]
    };
  });
}
