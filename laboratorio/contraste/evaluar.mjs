// Comparación temporal progresiva sobre las mismas fechas y resultados a 90 minutos.
import {readFileSync} from 'node:fs';
import {recorrer} from '../../dist/contraste.js';
const ligas=['ligas','competiciones','ligas-nuevas'].flatMap(f=>JSON.parse(readFileSync(new URL('../../dist/data/'+f+'.json',import.meta.url))));
const crear=()=>Array.from({length:4},()=>({n:0,brier:0,log:0,aciertos:0}));
const total=crear(),filas=[];
let mejores=0;
for(const liga of ligas){
  const tabla=crear();
  recorrer(liga,([fecha,,,gl,gv],base,r)=>{
    if(fecha<'2026-01-01')return;
    const real=gl>gv?0:gl===gv?1:2;
    [base.slice(0,3),r.elo,r.dc.probs,r.mixto.probs].forEach((p,i)=>{
      if(!p.every(x=>Number.isFinite(x)&&x>=0)||Math.abs(p.reduce((a,b)=>a+b)-1)>1e-9)throw Error(liga.id);
      for(const t of [tabla[i],total[i]]){
        t.n++;
        t.log-=Math.log(Math.max(1e-15,p[real]));
        t.brier+=p.reduce((s,x,k)=>s+(x-Number(k===real))**2,0);
        t.aciertos+=Number(p.indexOf(Math.max(...p))===real);
      }
    });
  });
  const [b,,,m]=tabla;
  if(!b.n)continue;
  if(m.brier<b.brier&&m.log<b.log)mejores++;
  filas.push([liga.id,b.n,...[b,m].map(t=>(t.brier/t.n).toFixed(5)),...[b,m].map(t=>(t.log/t.n).toFixed(5))]);
}
console.log('# Comparación histórica 1X2\n\nDesde enero de 2026. Cada fecha se estima antes de incorporar sus resultados. Menor Brier y menor pérdida logarítmica indican mejor ajuste.\n');
console.log('| Modelo | Partidos | Brier | Pérdida logarítmica | Aciertos |\n|---|---:|---:|---:|---:|');
total.forEach((t,i)=>console.log('|', ['Base','Con Elo','Dixon-Coles','Combinado'][i],'|',t.n,'|',(t.brier/t.n).toFixed(5),'|',(t.log/t.n).toFixed(5),'|',t.aciertos,'|'));
console.log('\nEl combinado mejora ambas métricas en',mejores,'de',filas.length,'competiciones.\n');
console.log('| Competición | Partidos | Brier base | Brier combinado | Pérdida base | Pérdida combinada |\n|---|---:|---:|---:|---:|---:|');
for(const f of filas)console.log('| '+f.join(' | ')+' |');
