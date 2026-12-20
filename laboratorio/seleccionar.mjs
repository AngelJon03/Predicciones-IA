// Reproduce la selección de memoria con coeficientes de forma fijos.
// Solo se usan resultados anteriores a 2026. El año 2025 sirve para seleccionar, no para validar.
import {readFileSync} from 'node:fs';
import {crearFuerzas,clavePartido,perfil29} from '../dist/fuerzas.js';
import {desde_tasas} from '../dist/modelo/predicciones.js';

const ligas=['ligas','competiciones','ligas-nuevas'].map(f=>
  JSON.parse(readFileSync(new URL('../dist/data/'+f+'.json',import.meta.url)))).flat();

// Cada perfil reconstruye los equipos desde cero y observa los resultados al cerrar la fecha.
function medir(perfil){
  let n=0,perdida=0;
  for(const l of ligas){
    const motor=crearFuerzas(null,perfil);
    for(const [fecha,jornada] of Map.groupBy(l.partidos,p=>p[0])){
      if(fecha>='2026-01-01')break;
      if(fecha>='2025-01-01')for(const [,h,v,gl,gv] of jornada){
        const pred=desde_tasas(...motor.estimar(h,v,fecha).goles);
        perdida-=Math.log(Math.max(1e-12,pred[1-Math.sign(gl-gv)]));
        n++;
      }
      for(const p of jornada)motor.actualizar(p,l.ocasiones?.[clavePartido(p)]);
    }
  }
  return {...perfil,n,error:perdida/n};
}
const candidatos=[medir(perfil29)];
for(const paso of [.75,1,1.25,1.5,2])for(const memoria of [.975,.99,.997])
  for(const vida of [360,720])candidatos.push(medir({paso,memoria,vida}));
console.table(candidatos.sort((a,b)=>a.error-b.error));
