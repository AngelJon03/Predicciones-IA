// Escenario de alineaciones compartido. No modifica la previa ni el registro.
import {plantillas,marcadorCentral} from './partidos.js';
import {desde_tasas} from './modelo/predicciones.js';

// Solo se estima rotación cuando existe una referencia estable en ambos lados.
// Limitar a once evita penalizar a equipos con doce o más jugadores recurrentes.
function nivel(r){
  if(r.total<3||!Number.isInteger(r.habituales)||r.habituales<8||
    !Number.isInteger(r.presentes)||r.presentes<0||r.presentes>Math.min(11,r.habituales))return null;
  const ausentes=Math.min(11,r.habituales)-r.presentes;
  return ausentes>=6?'suplentes':ausentes>=3?'mixta':'habitual';
}

// Recibe el vector previo y dos informes de rotación ordenados local/visita.
// Reutiliza el multiplicador del simulador una sola vez sobre las tasas base.
export function centro(pred,informes,inicio,ahora=Date.now()){
  const previo=Date.parse(inicio)>ahora;
  const completos=informes?.length===2&&informes.every(r=>r?.estado==='Confirmado');
  const niveles=previo&&completos?informes.map(nivel):[];
  const listo=niveles.length===2&&niveles.every(Boolean);
  const cambia=listo&&niveles.some(v=>v!=='habitual');
  const estado=!previo?'Previa cerrada':!completos?'Falta confirmar ambos onces':
    !listo?'Onces confirmados · historial limitado':cambia?'Escenario por rotación':'Onces confirmados · sin ajuste';
  const tasas=pred.slice(3,5).map((v,i)=>cambia?Math.max(.08,Math.min(8,v*plantillas[niveles[i]][1])):v);
  const actual=cambia?desde_tasas(...tasas):pred;
  const filas=['Local','Empate','Visita','Más de 2.5','Ambos anotan'].map((nombre,i)=>{
    const k=[0,1,2,7,8][i],delta=Math.round(1000*(actual[k]-pred[k]))/10;
    return {nombre,base:pred[k],p:actual[k],cambio:(delta>0?'+':'')+delta.toFixed(1)+' pp'};
  });
  const motivos=listo?informes.map((r,i)=>r.presentes+' de '+r.habituales+
    ' habituales · '+Math.round((1-plantillas[niveles[i]][1])*100)+' % de recorte ofensivo'):[];
  return {estado,cambia,filas,motivos,marcador:marcadorCentral(actual).join(' – '),
    original:marcadorCentral(pred).join(' – '),goles:tasas.map(x=>x.toFixed(2)).join(' / ')};
}
