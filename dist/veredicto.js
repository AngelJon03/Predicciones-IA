import {calcular,inicial,marcadorCentral} from './partidos.js';
import {muestra,probabilidadGoles} from './estimaciones.js';

export const clave=p=>[p.liga.id,p.id,p.h.id,p.a.id].join(':');
export const valido=(r,p)=>r?.clave===clave(p)&&r.inicio===+p.fecha&&
  Number.isFinite(r.creado)&&r.creado>0&&r.creado<r.inicio&&
  Array.isArray(r.pred)&&r.pred.length===9&&r.pred.every(Number.isFinite)&&
  [0,1,2,7,8].every(i=>r.pred[i]>=0&&r.pred[i]<=1)&&
  Math.abs(r.pred[0]+r.pred[1]+r.pred[2]-1)<1e-6&&
  [3,4].every(i=>r.pred[i]>=0&&r.pred[i]<=8)&&[5,6].every(i=>Number.isInteger(r.pred[i])&&r.pred[i]>=0);

// La referencia es el modelo automático de la cartelera, sin ajustes del usuario.
export function registrar(p,ahora,extras={}){
  const h=p.h.catalogo,a=p.a.catalogo;
  if(!h||!a||h===a||!p.vigente||p.fase!=='previo'||!p.horaConfirmada||!(+p.fecha>ahora))return null;
  const fecha=p.fecha.toISOString();
  if(p.liga.hasta>=fecha.slice(0,10))return null;
  const {pred}=calcular(p.liga,h,a,inicial(),fecha);
  const filas=(extras[p.liga.id]?.partidos||[]).filter(f=>f[0]<fecha.slice(0,10));
  const mercados=[8,3,1].map((n,i)=>{
    const s=muestra(filas,h,a,false,i+3);
    return s.suficiente?(1+s.valores.filter(v=>v>=n).length)/(s.n+2):null;
  });
  return {clave:clave(p),creado:ahora,inicio:+p.fecha,pred:[...pred.slice(0,5),...marcadorCentral(pred),...pred.slice(7,9)],mercados};
}

function entero(v){
  return /^\d+$/.test(String(v))&&Number.isSafeInteger(Number(v))?Number(v):null;
}
export function final90(c){
  const st=c?.status;
  if(st?.type?.state!=='post'||st.type.completed!==true||
     !['STATUS_FULL_TIME','STATUS_FINAL'].includes(st.type.name)||Number(st.period)!==2)return null;
  const equipos=['home','away'].map(lado=>c.competitors?.find(t=>t.homeAway===lado));
  if(equipos.some(t=>!t||t.shootoutScore!=null))return null;
  const goles=equipos.map(t=>entero(t.score?.value??t.score?.displayValue??t.score));
  return goles.includes(null)?null:goles;
}
export function totales(equipos,ids){
  return ['wonCorners','yellowCards','redCards'].map(k=>{
    const valores=ids.map(id=>{
      const t=equipos?.find(t=>String(t.team?.id)===String(id));
      const s=t?.statistics?.find(s=>s.name===k);
      return entero(s?.displayValue??s?.value);
    });
    return valores.includes(null)?null:valores[0]+valores[1];
  });
}
export function evaluar(p,r,estadisticas=p.totales){
  if(!valido(r,p)||!p.vigente||p.fase!=='final'||!p.final90)return [];
  const [h,a]=p.final90, [l,e,v,ml,mv,gl,gv,over,ambos]=r.pred;
  const filas=[];
  function agregar(tipo,opcion,prob,acierto,real){
    filas.push({tipo,opcion,prob,acierto,real});
  }
  const max=Math.max(l,e,v),i=[l,e,v].indexOf(max);
  const resultado=h>a?0:h===a?1:2;
  if([l,e,v].filter(x=>x===max).length===1)
    agregar('Resultado',[p.h.nombre,'Empate',p.a.nombre][i],max,i===resultado);
  function binaria(tipo,si,no,prob,cumple,real){
    if(!Number.isFinite(prob)||prob<0||prob>1||prob===.5)return;
    agregar(tipo,prob>.5?si:no,Math.max(prob,1-prob),cumple==null?null:((prob>.5)===cumple),real);
  }
  binaria('Goles','Más de 2.5','Menos de 2.5',over,h+a>=3,h+a);
  binaria('Ambos anotan','Sí','No',ambos,h>0&&a>0);
  agregar('Marcador',gl+' – '+gv,null,h===gl&&a===gv);
  for(const [lado,nombre,total] of [['local',p.h.nombre,h],['visita',p.a.nombre,a]]){
    binaria(nombre,'Anota','No anota',probabilidadGoles(ml,mv,lado,1),total>=1,total);
  }
  for(const [j,tipo] of ['Córners','Amarillas','Rojas'].entries()){
    const n=[8,3,1][j],real=estadisticas?.[j];
    binaria(tipo,'Más de '+(n-.5),'Menos de '+(n-.5),r.mercados?.[j],real==null?null:real>=n,real);
  }
  return filas;
}
