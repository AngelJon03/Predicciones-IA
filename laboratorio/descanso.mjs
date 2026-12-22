// Diagnóstico retrospectivo. El catálogo local solo permite comparar días
// de calendario en la competición, no horas exactas ni viajes de jugadores.
import {readFileSync} from 'node:fs';
import {recorrer} from '../dist/contraste.js';
import {desde_tasas} from '../dist/modelo/predicciones.js';

const ligas=['ligas','ligas-nuevas','competiciones'].flatMap(f=>
  JSON.parse(readFileSync(new URL('../dist/data/'+f+'.json',import.meta.url))));
const prueba=[], grupos=[{real:0,esperado:0,n:0},{real:0,esperado:0,n:0}];
for(const liga of ligas){
  const ultima=new Map();
  recorrer(liga,([fecha,h,v,l,r],pred)=>{
    const dia=Date.parse(fecha)/86400000;
    const lapsos=[h,v].map(id=>{
      const dias=dia-ultima.get(id);
      ultima.set(id,dia);
      return dias;
    });
    if(!lapsos.every(d=>d>0&&d<=21))return;
    // Aislar diferencias de calendario: solo un lado vuelve en 1 o 2 días.
    const corto=lapsos.map(d=>d<3);
    if(corto[0]===corto[1])return;
    const i=Number(corto[1]);
    if(fecha<'2026-01-01'){
      for(const k of [0,1]){
        const g=grupos[Number(i===k)];
        g.real+=[l,r][k];g.esperado+=pred[k+3];g.n++;
      }
    }else prueba.push({liga:liga.id,pred,i,y:l>r?0:l===r?1:2});
  });
}
// Regularización hacia el modelo base con 100 goles de referencia por grupo.
const factor=grupos.map(g=>(g.real+100)/(g.esperado+100));
const metricas=()=>({brier:0,log:0,n:0});
const total=[metricas(),metricas()], porLiga=new Map();
for(const {liga,pred,i,y} of prueba){
  const candidato=desde_tasas(pred[3]*factor[Number(i===0)],pred[4]*factor[Number(i===1)]);
  if(!porLiga.has(liga))porLiga.set(liga,[metricas(),metricas()]);
  [pred,candidato].forEach((p,k)=>{
    for(const m of [total[k],porLiga.get(liga)[k]]){
      m.n++;
      m.log-=Math.log(Math.max(1e-15,p[y]));
      m.brier+=p.slice(0,3).reduce((s,x,j)=>s+(x-Number(j===y))**2,0);
    }
  });
}
if(!grupos[0].n||!prueba.length)throw Error('Muestra insuficiente para la comparación');
const mejoras=[...porLiga.values()].filter(([a,b])=>b.log<a.log&&b.brier<a.brier).length;
console.log('## Descanso corto · Prueba histórica 3.8\n');
console.log('Entrenamiento hasta diciembre de 2025 con',grupos[0].n,'partidos. Evaluación desde enero de 2026 solo en cruces con un equipo que vuelve en uno o dos días y otro entre tres y 21 días.\n');
console.log('| Modelo | Partidos | Brier | Pérdida logarítmica |\n|---|---:|---:|---:|');
total.forEach((m,k)=>console.log('|',k?'Ajuste por días':'Base','|',m.n,'|',(m.brier/m.n).toFixed(5),'|',(m.log/m.n).toFixed(5),'|'));
console.log('\nMejora en las dos métricas en',mejoras,'de',porLiga.size,'competiciones con casos. Menor es mejor.\n');
console.log('Solo se observan fechas del torneo. No mide fatiga individual ni valida cambios por altitud, clima o desplazamiento. Las probabilidades oficiales siguen usando la base.');
