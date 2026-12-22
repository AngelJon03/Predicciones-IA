export type Partido=[string,string,string,number,number,...unknown[]];
export interface Liga {id:string;nombre:string;equipos:string[];partidos:Partido[];hasta:string;fechaPronostico?:string;[key:string]:any}
export interface Resumen {pj:number;gf:number;gc:number;forma:string}
export interface Escenario {neutral:boolean;lh:string;lv:string;th:string;tv:string;manual:{hogar:Resumen;fuera:Resumen}|null;enlace:string}
import {analizar, desde_tasas, reparto} from './modelo/predicciones.js';
import {fuerzasLiga} from './fuerzas.js';

export const plantillas: Record<string,[string,number]> = {habitual:['Sin ajuste',1], titulares:['Titulares habituales',1], mixta:['Rotación parcial',0.93], suplentes:['Mayoría suplente',0.83]};
export const tacticas: Record<string,[string,number]> = {normal:['Equilibrado',1], ataque:['Necesita proponer',1.09], defensa:['Proteger el resultado',0.92]};
export const inicial = ():Escenario => ({neutral:false, lh:'habitual', lv:'habitual', th:'normal', tv:'normal', manual:null, enlace:''});
const pretty: Record<string,string> = {
  'Atl. San Luis':'Atlético de San Luis','Club America':'América','Club Leon':'León','Club Tijuana':'Tijuana',
  'Guadalajara Chivas':'Chivas de Guadalajara','Juarez':'FC Juárez','Queretaro':'Querétaro','UNAM Pumas':'Pumas UNAM',
  'La Coruna':'Deportivo de La Coruña','Man United':'Manchester United','Man City':'Manchester City','Ath Madrid':'Atlético de Madrid','Ath Bilbao':'Athletic Club','Sociedad':'Real Sociedad','Bayern Munich':'Bayern Múnich','Dortmund':'Borussia Dortmund','Paris SG':'PSG','Inter':'Inter de Milán','Ajaccio GFCO':'Gazélec Ajaccio'};
export const nombre = (raw:string) => pretty[raw] || raw;
export const formNames = {V:'Victoria',E:'Empate',D:'Derrota'};
export function resumenEquipo(partidos:Partido[], equipo:string, lado:1|2, neutral:boolean) {
  const recientes = partidos.filter(p=>p[1]===equipo || p[2]===equipo);
  const separados = (neutral ? recientes : recientes.filter(p=>p[lado]===equipo)).slice(-8);
  const marcador = (p:Partido)=>p[1]===equipo ? [p[3],p[4]] : [p[4],p[3]];
  let gf=0,gc=0;
  for (const partido of separados) {
    const [a,b]=marcador(partido); gf+=a; gc+=b;
  }
  const forma=recientes.slice(-5).map(p=>{const [a,b]=marcador(p);return a>b?'V':a===b?'E':'D'}).join('');
  return {pj:separados.length,gf,gc,forma};
}
export function calcular(liga:Liga, local:string, visita:string, esc:Escenario, fecha:string=liga.fechaPronostico||liga.hasta) {
  const h2h = liga.partidos.filter(p=>(p[1]===local && p[2]===visita) || (p[1]===visita && p[2]===local)).slice(-5).reverse();
  const record=[0,0,0];
  for(const [,h,,a,b] of h2h) {
    const dif=h===local?a-b:b-a;
    record[dif>0?0:dif===0?1:2]++;
  }
  const hogar=esc.manual?.hogar ?? resumenEquipo(liga.partidos,local,1,esc.neutral);
  const fuera=esc.manual?.fuera ?? resumenEquipo(liga.partidos,visita,2,esc.neutral);
  const entradas=(info:Resumen,l:string,t:string)=>{
    const forma=[...info.forma].reduce((n,v)=>n+(v==='V'?1:v==='D'?-1:0),0)/Math.max(1,info.forma.length);
    return [info.pj,info.gf,info.gc,forma,plantillas[l][1],tacticas[t][1]];
  };
  if (esc.manual) {
    const pred = analizar(entradas(hogar,esc.lh,esc.th),entradas(fuera,esc.lv,esc.tv),record,esc.neutral);
    return {hogar,fuera,h2h,record,pred,muestras:null};
  }
  const motor=fuerzasLiga(liga);
  const estimacion=motor.estimar(local,visita,fecha,esc.neutral);
  const limitar = (x:number) => Math.min(8,Math.max(0.08,x));
  const proyectar=([gl,gv]:number[])=>desde_tasas(limitar(gl*plantillas[esc.lh][1]*tacticas[esc.th][1]),
    limitar(gv*plantillas[esc.lv][1]*tacticas[esc.tv][1]));
  const pred=proyectar(estimacion.goles);
  // Las tarjetas solo necesitan el resultado. Los escenarios alternativos se calculan al abrir el detalle.
  const impacto=()=>motor.comparar(local,visita,fecha,esc.neutral).map((r:{goles:number[],n:number,favor:number,contra:number,ocasiones:number}|null,i:number)=>{
    if(!r)return null;
    const indice=i*2;
    return {...r,puntos:100*(pred[indice]-proyectar(r.goles)[indice])};
  });
  return {hogar,fuera,h2h,record,pred,muestras:estimacion.muestras,impacto};
}
export function porcentajes(probs:number[]) {
  const total=probs.reduce((a,b)=>a+b,0);
  const exactos=probs.map(v=>v*100/total);
  const enteros=exactos.map(Math.floor);
  const orden=exactos.map((v,i)=>[v-enteros[i],i]).sort((a,b)=>b[0]-a[0]);
  const restantes=100-enteros.reduce((a,b)=>a+b,0);
  for (let i=0;i<restantes;i++) enteros[orden[i][1]]++;
  return enteros;
}
export function sofaValida(texto:string) {
  if (!texto) return true;
  try {const u=new URL(texto);return u.protocol==='https:' && ['sofascore.com','www.sofascore.com','www.sofascore.es','sofascore.es'].includes(u.hostname) && !u.username && !u.password;} catch {return false;}
}

// Explica el margen visible 1X2. Las muestras son partidos usados, no una medida de certeza.
export function lecturaPrevia(pred:number[],muestras:number[]|null){
  const orden=porcentajes(pred.slice(0,3)).map((valor,i)=>({valor,nombre:['Local','Empate','Visita'][i]}))
    .sort((a,b)=>b.valor-a.valor);
  const margen=orden[0].valor-orden[1].valor;
  const lider=margen?orden[0].nombre+' por delante':'Sin ventaja al redondear';
  const comparacion=orden.slice(0,2).map(o=>o.nombre+' '+o.valor+' %').join(' · ');
  const base=muestras?'Partidos usados · Local '+muestras[0]+' · Visita '+muestras[1]:'Estadísticas manuales';
  return {lider,comparacion,margen,base};
}

// Una mediana por equipo minimiza la distancia absoluta esperada en goles.
// Mantener intactos pred[5..6] permite consultar también la moda exacta.
export function marcadorCentral(pred:number[]){
  return pred.slice(3,5).map(media=>{
    let acumulada=0;
    return reparto(media).findIndex((p:number)=>(acumulada+=p)>=0.5);
  });
}

// Agrupa la misma distribución de goles del modelo por diferencia a 90 minutos.
// Solo se calcula al abrir un análisis. Conserva la probabilidad absoluta de cada
// marcador, incluso cuando el usuario selecciona un grupo muy poco frecuente.
export function margenes(pred:number[]){
  const local:number[]=reparto(pred[3]), visita:number[]=reparto(pred[4]);
  const grupos=['Local 2+','Local 1','Empate','Visita 1','Visita 2+'].map((nombre,i)=>({
    nombre, etiqueta:['Local por dos o más','Local por uno','Empate','Visita por uno','Visita por dos o más'][i],
    p:0, ejemplos:[] as {resultado:string,p:number}[]
  }));
  for(const [h,a] of local.entries()) for(const [v,b] of visita.entries()){
    const grupo=grupos[Math.max(0,Math.min(4,2+v-h))], p=a*b;
    grupo.p+=p;
    // Solo retenemos los tres máximos por columna, sin ordenar 1024 celdas.
    if(p>0 && (grupo.ejemplos.length<3 || p>grupo.ejemplos[2].p)){
      grupo.ejemplos.push({resultado:h+'–'+v,p});
      grupo.ejemplos.sort((x,y)=>y.p-x.p);
      if(grupo.ejemplos.length>3)grupo.ejemplos.pop();
    }
  }
  return grupos;
}
