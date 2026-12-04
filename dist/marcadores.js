import {reparto} from './modelo/predicciones.js';

export function marcadoresProbables(local,visita,cantidad=3){
  const h=reparto(local),v=reparto(visita);
  return h.flatMap((p,a)=>v.map((q,b)=>({a,b,prob:p*q})))
    .sort((x,y)=>y.prob-x.prob).slice(0,cantidad);
}
