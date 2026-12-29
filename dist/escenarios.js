import {perfilAtaque} from './ataque.js';
import {marcadorCentral} from './partidos.js';
import {reparto} from './modelo/predicciones.js';

function tendencia(partidos,equipo){
  const ultimos=partidos.filter(p=>p[1]===equipo||p[2]===equipo).slice(-20);
  const series=[];
  for(const limite of [5,10,20]){
    const filas=ultimos.slice(-limite);
    if(!filas.length||series.at(-1)?.n===filas.length)continue;
    let v=0,e=0,gf=0,gc=0;
    for(const [,casa,,a,b] of filas){
      const [x,y]=casa===equipo?[a,b]:[b,a];
      gf+=x;gc+=y;
      if(x>y)v++;
      if(x===y)e++;
    }
    const n=filas.length;
    series.push({n,v,e,d:n-v-e,gf,gc,puntos:(3*v+e)/n});
  }
  return series;
}

export function desglose(pred,partidos,local,visita){
  const [l,e,v,gl,gv]=pred;
  const a=reparto(gl),b=reparto(gv);
  const ventajas=[{masa:0,mejor:null},{masa:0,mejor:null}];
  const pares=[],totales=Array(6).fill(0);
  for(let i=0;i<a.length;i++)for(let j=0;j<b.length;j++){
    // Una sola pasada por los marcadores para ambas direcciones de goleada.
    const p=a[i]*b[j];
    if(Math.abs(i-j)>=3){
      const grupo=ventajas[+(j>i)];
      grupo.masa+=p;
      if(p>(grupo.mejor?.p??0))grupo.mejor={texto:i+' – '+j,p};
    }
    totales[Math.min(i+j,5)]+=p;
    pares.push([i+' – '+j,p]);
  }
  const mejores=pares.sort((x,y)=>y[1]-x[1]).slice(0,5);
  const resto=Math.max(0,1-mejores.reduce((s,p)=>s+p[1],0));
  const [h,vv]=marcadorCentral(pred);
  return {
    ataque:perfilAtaque([a,b],ventajas,partidos,[local,visita]),
    resumen:[['Proyección central '+h+' – '+vv,a[h]*b[vv]],['Más probable '+mejores[0][0],mejores[0][1]],
      ['Tres más probables',mejores.slice(0,3).reduce((s,f)=>s+f[1],0)]],
    totales:totales.map((p,n)=>[n===5?'5 o más goles':n===1?'1 gol':n+' goles',p]),
    marcadores:[...mejores,['Otros marcadores',resto]],
    doble:[['Local o empate',l+e],['Empate o visita',e+v],['Sin empate',l+v]],
    cero:[['Local sin recibir gol',b[0]],['Visita sin recibir gol',a[0]]],
    forma:[tendencia(partidos,local),tendencia(partidos,visita)]
  };
}

export const porcentajeEscenario=p=>(p*100).toFixed(1)+' %';
export const filaForma=r=>[r.n+' PJ · '+r.v+' V · '+r.e+' E · '+r.d+' D',
  r.gf+'–'+r.gc+' goles · '+r.puntos.toFixed(2)+' pts/PJ'];
