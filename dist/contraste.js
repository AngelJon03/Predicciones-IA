// Experimento 3.7. Solo consume el historial previo que ya usa la ficha.
// Un estado por competición. Nunca actualizar con partidos en curso.
import {crearFuerzas,clavePartido} from './fuerzas.js';
import {desde_tasas,reparto} from './modelo/predicciones.js';
import {variables,estimar} from './aprendizaje.js';
import {ajuste} from './pesos-ml.js';
import {crearDiagnostico} from './diagnostico.js';
const memoria=new WeakMap();

// Dixon-Coles desplaza la misma masa entre 00, 11, 01 y 10. Conserva
// marginales, goles medios y P(>2.5). El límite evita celdas negativas.
export function corregir(pred,rho){
  const [h,x,v,a,b]=pred;
  const limite=Math.max(-.99/Math.max(a,b,.01),Math.min(rho,.99/Math.max(1,a*b)));
  const ajuste=reparto(a)[1]*reparto(b)[1]*limite;
  return {probs:[h+ajuste,x-2*ajuste,v+ajuste],rho:limite,ambos:pred[8]-ajuste};
}

// Elo parte de 1500. La ventaja de 50 puntos solo se usa cuando hay local.
// K=24 aprende de las sorpresas. Un año inactivo reduce a la mitad la diferencia.
export function crearContraste(){
  const auditoria=crearDiagnostico();
  const tabla=new Map(), pendientes=[], recientes=new Map();
  // Los partidos ausentes aportan cero diferencia. Peso máximo de cinco fechas.
  const forma=id=>(recientes.get(id)||[]).reduce(([p,g],d)=>
    [p+Math.sign(d)/5,g+Math.min(3,Math.max(-3,d))/15],[0,0]);
  let gradiente=0,curvatura=100,partidos=0;
  const puntos=(id,fecha)=>{
    const r=tabla.get(id);
    if(!r)return 1500;
    const dias=Math.max(0,(Date.parse(fecha.slice(0,10))-r.fecha)/86400000);
    return 1500+(r.valor-1500)*.5**(dias/365);
  };
  // Combinar las dos cuotas de gol conservando el total de la estimación base.
  // Las cifras Elo son relativas al torneo, nunca equivalen a porcentajes.
  function comparar(h,v,fecha,pred,neutral=false){
    const a=puntos(h,fecha),b=puntos(v,fecha);
    const esperado=1/(1+10**((b-a-(neutral?0:50))/400));
    const total=pred[3]+pred[4];
    const local=.75*pred[3]+.25*total*esperado;
    const elo=desde_tasas(local,total-local);
    const rho=Math.max(-.18,Math.min(.18,gradiente/curvatura));
    const visitante=forma(v);
    return {forma:forma(h).map((x,i)=>x-visitante[i]),ratings:[a,b],esperado,partidos,elo:elo.slice(0,3),dc:corregir(pred,rho),mixto:corregir(elo,rho)};
  }
  // Acumular sin modificar valoraciones hasta cerrar toda la fecha. Para rho
  // usamos un paso de Newton en cero con regularización, no un ajuste retrospectivo.
  function registrar([fecha,h,v,l,r],pred){
    const esperado=1/(1+10**((puntos(v,fecha)-puntos(h,fecha)-50)/400));
    const delta=24*((l>r?1:l===r ? .5 : 0)-esperado);
    const s=l>1||r>1?0:l===1?(r===1?-1:pred[4]):r===1?pred[3]:-pred[3]*pred[4];
    auditoria.registrar(fecha,l,r,pred);
    pendientes.push({fecha,h,v,delta,s,goles:l-r});
  }
  function cerrar(){
    auditoria.cerrar();
    for(const {fecha,h,v,delta,s,goles} of pendientes){
      for(const [id,d,g] of [[h,delta,goles],[v,-delta,-goles]]){
        recientes.set(id,[...(recientes.get(id)||[]).slice(-4),g]);
        tabla.set(id,{valor:puntos(id,fecha)+d,fecha:Date.parse(fecha.slice(0,10))});
      }
      gradiente+=s;
      curvatura+=s*s;
      partidos++;
    }
    pendientes.length=0;
  }
  return {comparar,registrar,cerrar,auditoria};
}

// Reproduce el calendario por fecha. El evaluador observa cada pronóstico
// antes de ver los resultados. El motor de fuerzas aprende al cerrar el día.
export function recorrer(liga,observar){
  const motor=crearFuerzas(), estado=crearContraste(), filas=liga.partidos;
  for(let i=0;i<filas.length;){
    const fecha=filas[i][0];
    let j=i;
    for(;j<filas.length&&filas[j][0]===fecha;j++){
      const p=filas[j], [,h,v]=p;
      const pred=desde_tasas(...motor.estimar(h,v,fecha).goles);
      if(observar)observar(p,pred,estado.comparar(h,v,fecha,pred));
      estado.registrar(p,pred);
    }
    estado.cerrar();
    for(;i<j;i++)motor.actualizar(filas[i],liga.ocasiones?.[clavePartido(filas[i])]);
  }
  return estado;
}

// Solo para el detalle. Reutiliza el prefijo mientras la lista no cambie.
export function contraste(liga,h,v,fecha,pred,neutral=false){
  // Los consumidores suelen pasar el prefijo previo. Protege también la consulta histórica.
  if(fecha&&liga.partidos.at(-1)?.[0]>=fecha.slice(0,10)){
    liga={...liga,partidos:liga.partidos.filter(p=>p[0]<fecha.slice(0,10))};
  }
  const filas=liga.partidos;
  let cache=memoria.get(filas);
  if(!cache||cache.n!==filas.length||cache.ocasiones!==liga.ocasiones){
    cache={n:filas.length,ocasiones:liga.ocasiones,estado:recorrer(liga)};
    memoria.set(filas,cache);
  }
  const r=cache.estado.comparar(h,v,fecha||filas.at(-1)?.[0]||'2000-01-01',pred,neutral);
  const modelos=[['Base',pred.slice(0,3)],['Con Elo',r.elo],['Dixon-Coles',r.dc.probs],['Combinado',r.mixto.probs]];
  let ml=null;
  if(fecha>=ajuste.corte && !neutral && r.partidos){
    const probs=estimar(variables(pred,r),ajuste.pesos);
    modelos.push(['Aprendizaje',probs]);
    const cambio=probs.map((v,i)=>100*(v-pred[i]));
    const i=cambio.map(Math.abs).indexOf(Math.max(...cambio.map(Math.abs)));
    const delta=Number(cambio[i].toFixed(1));
    const detalle=delta===0?'Diferencias inferiores a 0,1 puntos':["Local","Empate","Visita"][i]+' '+(delta>0?'+':'')+String(delta).replace('.',',')+' puntos frente a la base';
    const prueba=ajuste.ligas[liga.id];
    ml={detalle,prueba:prueba?prueba.n+' partidos de prueba · '+prueba.base+' aciertos base y '+prueba.ml+' con aprendizaje':'Sin prueba por competición'};
  }
  return {ratings:r.ratings.map(Math.round),partidos:r.partidos,rho:r.mixto.rho,filas:modelos,ml,diagnostico:neutral?null:cache.estado.auditoria.informe(pred)};
}
