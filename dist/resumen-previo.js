// Una referencia común para la agenda y el registro automático de pronósticos.
import {calcular, inicial, porcentajes, marcadorCentral} from './partidos.js';

export function mercadosPrevios(pred){
  return [[pred[7],'Más de 2.5 goles','Menos de 2.5 goles','2.5 goles'],
          [pred[8],'Ambos anotan · Sí','Ambos anotan · No','Ambos anotan']].map(([p,si,no,base])=>{
    const valor=Math.round(Math.max(p,1-p)*1000)/10;
    return {texto:valor===50?base+' · Sin favorito':p>.5?si:no,valor:valor.toFixed(1)+' %'};
  });
}

export function resumenPrevio(liga,p){
  const local=p.h.catalogo, visita=p.a.catalogo;
  if(!local||!visita||local===visita||!liga.equipos.includes(local)||!liga.equipos.includes(visita))return null;
  const fecha=p.inicio||new Date(p.fecha).toISOString();
  const {pred,hogar,fuera,muestras}=calcular(liga,local,visita,inicial(),fecha);
  return {pred,central:marcadorCentral(pred),porcentajes:porcentajes(pred.slice(0,3)),forma:[hogar.forma,fuera.forma],
    limitado:muestras.some(n=>n<5),mercados:mercadosPrevios(pred)};
}
