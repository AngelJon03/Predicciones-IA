// Genera un informe reproducible con el mismo recorrido que los tres clientes.
import {readFileSync,writeFileSync} from 'node:fs';
import {recorrer} from '../../dist/contraste.js';
import {bloque,mercados} from '../../dist/diagnostico.js';
const total=bloque(),torneos=[];
for(const f of ['ligas','competiciones','ligas-nuevas']){
  for(const liga of JSON.parse(readFileSync('dist/data/'+f+'.json'))){
    const {prueba,tramos}=recorrer(liga).auditoria;
    total.n+=prueba.n;
    prueba.errores.forEach((e,i)=>e.forEach((x,j)=>total.errores[i][j]+=x));
    torneos.push({id:liga.id,prueba,tramos});
  }
}
const lineas=['# Diagnóstico temporal · Cancha Lab 4.2','',
  'Desde julio de 2026, con al menos 30 partidos previos desde enero. Cada comparación usa exactamente los mismos encuentros. Menor es mejor.',''];
for(const [i,nombre] of ['Resultado 1X2','3+ goles','Ambos anotan'].entries()){
  lineas.push('## '+nombre,'','| Torneo | Partidos | Brier base | Ensayo | Log base | Ensayo | Mejora en ambos periodos |',
    '|---|---:|---:|---:|---:|---:|---|');
  let estables=0;
  for(const {id,prueba:t,tramos} of [{id:'Total',prueba:total},...torneos]){
    const estado=!tramos?'—':tramos.some(b=>b.n<30)?'Falta muestra':tramos.every(b=>{
      const [a,c,d,e]=b.errores[i];return c<a&&e<d;
    })?'Sí':'No';
    if(estado==='Sí')estables++;
    lineas.push('| '+[id,t.n,...t.errores[i].map(x=>t.n?(x/t.n).toFixed(5):'—'),estado].join(' | ')+' |');
  }
  lineas.push('',estables+' de '+torneos.length+' torneos mejoran las dos métricas en ambos periodos.','');
}
lineas.push('## Frecuencia real menos probabilidad base en puntos porcentuales','',
  '| Liga | '+mercados.join(' | ')+' |','|---|---:|---:|---:|---:|---:|');
for(const {id,prueba:t} of torneos)lineas.push('| '+[id,...t.real.map((x,i)=>t.n?((x-t.estimado[i])*100/t.n).toFixed(1):'—')].join(' | ')+' |');
const texto=lineas.join('\n')+'\n';
if(process.argv.includes('--guardar'))writeFileSync('laboratorio/diagnostico/resultados.md',texto);
console.log(texto);
