// Solo se materializan tasas de gol, nunca las probabilidades. El JSON original se conserva.
import {readFileSync,writeFileSync} from 'node:fs';
import {fuerzasLiga} from '../dist/fuerzas.js';
const ligas=['ligas','ligas-nuevas','competiciones'].flatMap(k=>JSON.parse(readFileSync('dist/data/'+k+'.json')));
const salida=ligas.map(l=>{
  const motor=fuerzasLiga(l);
  const tasas=l.equipos.map(h=>l.equipos.map(v=>h===v?null:motor.estimar(h,v,l.hasta).goles));
  return {nombre:l.id==='liga-mx'?'Liga MX':l.nombre,equipos:l.equipos,tasas};
});
writeFileSync(process.argv[2],JSON.stringify(salida));
