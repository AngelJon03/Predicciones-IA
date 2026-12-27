// Desde la raíz, Node 24. Reproduce los partidos antes de sumar su resultado.
// Solo se guardan conteos y sumas por intervalo, nunca datos personales.
import {readFileSync,writeFileSync} from 'node:fs';
import {recorrer} from '../dist/contraste.js';
import {mapaGoles,resultados,goles} from '../dist/mapa-goles.js';

const corte='2026-12-01',archivo='dist/referencia-mapa.js';
const grupos=resultados.map(()=>goles.map(()=>Array.from({length:10},()=>[0,0,0])));
let partidos=0;
for(const f of ['ligas','competiciones','ligas-nuevas']){
  for(const liga of JSON.parse(readFileSync('dist/data/'+f+'.json'))){
    recorrer(liga,([fecha,h,v,a,b],pred)=>{
      if(fecha<'2026-01-01'||fecha>=corte)return;
      partidos++;
      const mapa=mapaGoles(pred,[],h,v);
      mapa.grupos.forEach((fila,i)=>fila.forEach(({p},j)=>{
        if(!i&&!j)return;
        const bin=grupos[i][j][Math.min(9,Math.floor(p*10))];
        bin[0]++;
        if([true,a>b,a===b,a<b][i]&&[true,a+b>2,a+b<3,a*b>0,a*b===0][j])bin[1]++;
        bin[2]+=p;
      }));
    });
  }
}
for(const fila of grupos)for(const linea of fila)for(const bin of linea)bin[2]=Number(bin[2].toFixed(6));
const codigo='// Generado por laboratorio/mapa.mjs --guardar\nexport const referencia='+JSON.stringify({corte,partidos,grupos})+';\n';
if(process.argv.includes('--guardar'))writeFileSync(archivo,codigo);
if(process.argv.includes('--check')&&readFileSync(archivo,'utf8')!==codigo)throw Error('Referencia desactualizada');
console.log(partidos,'partidos previos al',corte);
