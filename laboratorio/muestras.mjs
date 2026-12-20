import {crearForma} from './forma-modelo.mjs';
import {readFileSync} from 'node:fs';
import {crearFuerzas,clavePartido,perfil29} from '../dist/fuerzas.js';

// Ningún resultado de la jornada entra en el modelo hasta evaluar el día completo.
for(const f of ['ligas','competiciones','ligas-nuevas']){
  for(const liga of JSON.parse(readFileSync(new URL('../dist/data/'+f+'.json',import.meta.url)))){
    const motor=crearFuerzas(crearForma(),perfil29);
    const dias=Map.groupBy(liga.partidos,p=>p[0]);
    for(const [fecha,partidos] of dias){
      if(fecha>='2026-01-01')break;
      for(const [,h,v,gl,gv] of partidos){
        const r=motor.estimar(h,v,fecha);
        console.log(JSON.stringify([fecha,gl,gv,...r.original,...r.entradas]));
      }
      for(const p of partidos)motor.actualizar(p,liga.ocasiones?.[clavePartido(p)]);
    }
  }
}
