// Uso: node evaluar_modelo.mjs --csv 2025-01-01 | node laboratorio/ataque.mjs
// Cada fila ya contiene tasas calculadas antes de incorporar los finales del día.
import {createInterface} from 'node:readline';
import {desde_tasas} from '../dist/modelo/predicciones.js';
import {desglose} from '../dist/escenarios.js';
const cortes=new Map(),prueba=[];
for await(const fila of createInterface({input:process.stdin})){
  if(fila.startsWith('liga,'))continue;
  const [,fecha,h,v,,,,x,y]=fila.split(',');
  const d=desglose(desde_tasas(+x,+y),[],'H','V'),real=h+' – '+v;
  const anio=fecha.slice(0,4);
  const r=cortes.get(anio)??{n:0,central:0,moda:0,tres:0,goleadas:0,esperadas:0,brier:0};
  r.n++;
  r.central+=Number(d.resumen[0][0].endsWith(' '+real));
  r.moda+=Number(d.marcadores[0][0]===real);
  r.tres+=Number(d.marcadores.slice(0,3).some(([s])=>s===real));
  const goleada=Number(Math.abs(+h- +v)>=3),p=d.ataque.reduce((s,a)=>s+a.filas[3][1],0);
  if(anio==="2026")prueba.push([p,goleada]);
  r.goleadas+=goleada;r.esperadas+=p;r.brier+=(p-goleada)**2;
  cortes.set(anio,r);
}
for(const [anio,r] of cortes)console.log(anio,{...r,brier:r.brier/r.n});
// Diagnóstico exclusivamente retrospectivo. Ajusta con 2025 y evalúa en
// 2026. El error estándar por partido es descriptivo, con independencia aproximada.
const base=cortes.get('2025');
if(base?.esperadas&&prueba.length>1){
  const factor=base.goleadas/base.esperadas;
  const cambios=prueba.map(([p,y])=>(p-y)**2-(Math.min(1,factor*p)-y)**2);
  const n=cambios.length,media=cambios.reduce((s,x)=>s+x,0)/n;
  const error=Math.sqrt(cambios.reduce((s,x)=>s+(x-media)**2,0)/(n*(n-1)));
  console.log({factor,mejoraBrier:media,dosErrores:2*error});
}
