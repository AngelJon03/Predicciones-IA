// Mismos sorteos por escenario y plataforma para comparar el efecto de las tasas.
// El generador se reinicia en cada cálculo. No requiere red ni guarda datos.
import {reparto} from './modelo/predicciones.js';
import {tacticas} from './partidos.js';

const N=20000;
export const porcentajeMC=x=>(100*x/N).toFixed(1).replace('.',',')+' %';
function sorteo(){
  let s=0x450cafe;
  return ()=>{
    s^=s<<13;s^=s>>>17;s^=s<<5;
    return (s>>>0)/4294967296;
  };
}

// Muestreo inverso de la misma distribución normalizada que usa la matriz exacta.
function goles(tasa){
  let suma=0;
  const limites=reparto(tasa).map(p=>suma+=p);
  return u=>{
    let i=0;
    while(i<limites.length-1&&u>=limites[i])i++;
    return i;
  };
}

// Una ida solo es válida si se puede orientar de forma inequívoca a la vuelta.
function situacion(contexto,ids){
  const e=contexto?.encuentro;
  if(!e||e.estado!=='pre'||ids.length!==2||!ids.every(Boolean)||ids[0]===ids[1]||e.local!==ids[0])return {};
  if(e.vuelta){
    const ida=e.ida;
    if(ida?.equipos?.length!==2||!ids.every(i=>ida.equipos.includes(i))||
       ida.goles?.length!==2||!ida.goles.every(n=>Number.isInteger(n)&&n>=0))
      return {nota:'Vuelta · resultado de ida sin verificar'};
    const [a,b]=ids.map(i=>ida.goles[ida.equipos.indexOf(i)]);
    return {margen:a-b,nota:'Vuelta · ida '+a+'–'+b+' en orden local / visita de hoy'};
  }
  if(e.pierna===1)return {nota:'Ida · ventaja al finalizar los 90 minutos'};
  if(e.pierna||/final|knockout|playoff|round-of|eliminat/i.test(e.ronda||''))return {};
  const tabla=ids.map((id,i)=>contexto.tabla?.[i]?.id===id?contexto.tabla[i]:null);
  return {tabla};
}

function consecuencias(s,signos,global){
  const filas=[];
  if(s.nota)filas.push([s.nota,'']);
  if(s.margen!==undefined){
    ['Global favorable al local','Global igualado','Global favorable a la visita'].forEach((t,i)=>filas.push([t,porcentajeMC(global[i])]));
    filas.push(['Sin prórroga, penales ni criterios de desempate.','']);
  }else if(s.tabla){
    s.tabla.forEach((t,i)=>{
      if(!Number.isFinite(t?.pts))return;
      const lado=i?'Visita':'Local',victorias=signos[2*i];
      filas.push([lado+' · '+t.pts+' pts actuales · puntos esperados','+'+((3*victorias+signos[1])/N).toFixed(2).replace('.',',')]);
      const gap=t.objetivo?.diferencia;
      if(Number.isInteger(gap)&&gap>0&&gap<=3){
        filas.push([lado+' · alcanzar '+(t.pts+gap)+' puntos',porcentajeMC(victorias+(gap===1?signos[1]:0))]);
      }
    });
    if(filas.length)filas.push(['Regla 3/1/0 · sin proyectar los demás partidos.','']);
  }
  return filas;
}

export function simularPartido(pred,contexto=null,ids=[]){
  const s=situacion(contexto,ids);
  const escenarios=['Actual','Ataca local','Ataca visita'].map((nombre,i)=>{
    const azar=sorteo(),factor=tacticas.ataque[1];
    const h=goles(Math.min(8,pred[3]*(i===1?factor:1)));
    const v=goles(Math.min(8,pred[4]*(i===2?factor:1)));
    const signos=[0,0,0],global=[0,0,0],totales=[0,0,0,0,0,0];
    let ambos=0,amplio=0;
    for(let k=0;k<N;k++){
      const a=h(azar()),b=v(azar()),d=a-b;
      signos[d>0?0:d===0?1:2]++;
      totales[Math.min(a+b,5)]++;
      if(a&&b)ambos++;
      if(Math.abs(d)>=2)amplio++;
      if(s.margen!==undefined){
        const m=s.margen+d;
        global[m>0?0:m===0?1:2]++;
      }
    }
    const orden=[0,1,2].sort((a,b)=>signos[b]-signos[a]);
    const brecha=(signos[orden[0]]-signos[orden[1]])*100/N;
    const lectura=(brecha<10?'Muy parejo':brecha<25?'Ventaja moderada':'Ventaja amplia')+' · '+brecha.toFixed(1).replace('.',',')+' puntos entre las dos primeras opciones';
    return {nombre,signos,totales,global,lectura,
      filas:[['Local / Empate / Visita',signos.map(porcentajeMC).join(' / ')],
        ['Tres o más goles',porcentajeMC(totales[3]+totales[4]+totales[5])],
        ['Ambos anotan',porcentajeMC(ambos)],['Victoria por 2+ goles',porcentajeMC(amplio)],
        ...consecuencias(s,signos,global)]};
  });
  return {n:N,escenarios};
}
