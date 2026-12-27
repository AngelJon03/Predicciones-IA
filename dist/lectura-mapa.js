import {mapaGoles,formatoMapa} from './mapa-goles.js';
import {referencia} from './referencia-mapa.js';

// Añade texto común a los clientes sin modificar el pronóstico. La referencia
// solo está disponible para fechas posteriores a la muestra histórica.
export function lecturaMapa(pred,partidos,h,v,neutral,fecha){
  const mapa=mapaGoles(pred,partidos,h,v,neutral);
  mapa.grupos.forEach((fila,i)=>fila.forEach((grupo,j)=>{
    grupo.valor=formatoMapa(grupo.p);
    grupo.texto=grupo.top.map(t=>t.nombre+'  '+formatoMapa(t.p)).join('   ·   ')||'Sin marcadores compatibles';
    grupo.historia=[];
    if(!i&&!j||!fecha||fecha<referencia.corte)return;
    const k=Math.min(9,Math.floor(grupo.p*10));
    const [n,aciertos,suma]=referencia.grupos[i][j][k];
    grupo.historia.push('18 torneos · ene–nov 2026 · estimaciones del '+(k*10)+' al '+(k*10+10)+'%');
    if(n<30)grupo.historia.push('Muestra pequeña · '+n+' partidos comparables');
    else grupo.historia.push('Estimado '+formatoMapa(suma/n)+' · Observado '+formatoMapa(aciertos/n)+' ('+aciertos+' de '+n+')');
  }));
  return mapa;
}
