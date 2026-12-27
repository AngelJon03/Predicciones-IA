// Mapa 4.1. Solo recibe datos anteriores al inicio, sin consultas de red.
// En campo neutral usamos los últimos partidos independientemente de la sede.
import {reparto} from './modelo/predicciones.js';

export const resultados=['Todos','Local','Empate','Visita'];
export const goles=['Sin filtro','3+ goles','0–2 goles','Ambos anotan','Alguno en cero'];
export const eje=['0','1','2','3','4','5+'];

// Devuelve marcadores desde la perspectiva de los dos lados de la ficha.
function muestra(partidos,equipo,lado,neutral){
  const serie=[];
  for(let i=partidos.length-1;i>=0&&serie.length<5;i--){
    const [,h,v,a,b]=partidos[i];
    if(!Number.isInteger(a)||!Number.isInteger(b)||a<0||b<0)continue;
    if(neutral?equipo!==h&&equipo!==v:equipo!==(lado===0?h:v))continue;
    serie.push((equipo===h)===(lado===0)?[a,b]:[b,a]);
  }
  return serie;
}

// Los índices del primer grupo son 1, X, 2. Los otros dos son filtros de goles.
function claves(a,b){
  return [a>b?1:a===b?2:3,a+b>=3?1:2,a>0&&b>0?3:4];
}

// Suma la masa de cada marcador en seis combinaciones compatibles. Se filtra
// antes de agrupar 5+ para que un 6–5 jamás aparezca en el filtro de empate.
export function mapaGoles(pred,partidos,h,v,neutral=false){
  const series=[muestra(partidos,h,0,neutral),muestra(partidos,v,1,neutral)];
  const grupos=resultados.map(()=>goles.map(()=>({p:0,celdas:Array(36).fill(0),top:[],forma:[0,0]})));
  const local=reparto(pred[3]),visita=reparto(pred[4]);
  for(const [a,x] of local.entries())for(const [b,y] of visita.entries()){
    const p=x*y;
    if(!(p>0))continue;
    const [signo,total,ambos]=claves(a,b);
    const pos=Math.min(a,5)*6+Math.min(b,5);
    for(const r of [0,signo])for(const g of [0,total,ambos]){
      const grupo=grupos[r][g];
      grupo.p+=p;
      grupo.celdas[pos]+=p;
      if(grupo.top.length<3||p>grupo.top[2].p){
        grupo.top.push({nombre:a+'–'+b,p});
        grupo.top.sort((i,j)=>j.p-i.p);
        grupo.top.length=Math.min(3,grupo.top.length);
      }
    }
  }
  series.forEach((serie,i)=>{
    for(const [a,b] of serie){
      const [signo,total,ambos]=claves(a,b);
      for(const r of [0,signo])for(const g of [0,total,ambos])grupos[r][g].forma[i]++;
    }
  });
  return {resultados,goles,eje,grupos,muestras:series.map(s=>s.length),neutral};
}

// No mostrar un cero o certeza absoluta por redondeo de probabilidades pequeñas.
export function formatoMapa(p){
  if(p>0&&p<.0005)return '<0,1%';
  if(p>.9995&&p<1-1e-12)return '>99,9%';
  return (Math.min(1,p)*100).toFixed(1).replace('.',',')+'%';
}
