// Uso: node evaluar_modelo.mjs --csv 2025-01-01 | node laboratorio/centrales.mjs
// Reutiliza el corte diario progresivo. El marcador real solo interviene al medir el error.
import {createInterface} from 'node:readline';
import {marcadorCentral} from '../dist/partidos.js';
import {desde_tasas} from '../dist/modelo/predicciones.js';
const grupos=new Map();
for await(const linea of createInterface({input:process.stdin})){
  if(linea.startsWith('liga,'))continue;
  const [,fecha,a,b,,,,x,y]=linea.split(',');
  const pred=desde_tasas(Number(x),Number(y));
  for(const [metodo,[h,v]] of [['moda',pred.slice(5,7)],['mediana',marcadorCentral(pred)]]){
    const id=fecha.slice(0,4)+' '+metodo;
    const r=grupos.get(id)||{n:0,desvio:0,exactos:0,frecuentes:0,tres:0};
    const error=Math.abs(h-Number(a))+Math.abs(v-Number(b));
    r.n++;
    r.desvio+=error;
    r.exactos+=Number(error===0);
    r.frecuentes+=Number(h+v===1||h===1&&v===1);
    r.tres+=Number(Math.max(h,v)>=3);
    grupos.set(id,r);
  }
}
for(const [id,r] of grupos)console.log(id,{...r,desvio:r.desvio/r.n});
