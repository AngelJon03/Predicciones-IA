// El módulo es puro. El navegador y el puente nativo reciben la misma lectura de 90 minutos.
import {reparto} from './modelo/predicciones.js';
import {marcadorCentral,nombre,tacticas,porcentajes} from './partidos.js';

// Orienta cada fila al lado del equipo actual. Un partido entre ambos cuenta una sola vez.
function muestra(partidos,h,v,neutral){
  const filas=new Map();
  for(const [i,equipo] of [h,v].entries()){
    let n=0;
    for(let j=partidos.length-1;j>=0&&n<5;j--){
      const [,local,visita,a,b]=partidos[j];
      if(local!==equipo&&visita!==equipo)continue;
      if(!neutral&&(i===0?local:visita)!==equipo)continue;
      if(!Number.isInteger(a)||!Number.isInteger(b))continue;
      filas.set(j,(local===equipo)===(i===0)?[a,b]:[b,a]);
      n++;
    }
  }
  return [...filas.values()];
}

// Suma escenarios compatibles para una selección o su intersección. Las patas están correlacionadas.
function masa(distribuciones,cumple){
  const [h,v]=distribuciones;
  let p=0;
  for(let a=0;a<h.length;a++)for(let b=0;b<v.length;b++)if(cumple(a,b))p+=h[a]*v[b];
  return p;
}

// La tabla y el global justifican explorar una táctica. No acreditan motivación mental.
function contextoPartido(contexto,ids,nombres,pred){
  const e=contexto?.encuentro;
  if(!e||e.local!==ids[0])return [];
  const notas=[],fase=e.ronda||'';
  const tipo=/semi.?final/i.test(fase)?'Semifinal':/(^|[- ])finals?($|[- ])/i.test(fase)&&!/quarter|octav|cuarto/i.test(fase)?'Final':'';
  if(tipo)notas.push(tipo+' · '+(e.vuelta?'vuelta':e.pierna===1?'ida':'a 90 minutos'));
  // Una diferencia de dos se calcula sumando resultados, no multiplicando sucesos.
  const ventaja=i=>masa(pred.slice(3,5).map(reparto),(a,b)=>(i?b-a:a-b)>=2);
  if(tipo&&e.pierna===1)notas.push(nombres[0]+' tiene '+(100*ventaja(0)).toFixed(1)+' % de tomar dos o más goles de ventaja en casa.');
  const ida=e.ida;
  if(ida&&ids.every(id=>ida.equipos.includes(id))){
    const [a,b]=ids.map(id=>ida.goles[ida.equipos.indexOf(id)]);
    if(a===b)notas.push('Global empatado tras la ida.');
    else{
      const i=a<b?0:1;
      notas.push(nombres[i]+' necesita ganar por '+Math.abs(a-b)+' para igualar el global.');
      const ensayo=pred.slice();
      ensayo[3+i]=Math.min(8,pred[3+i]*tacticas.ataque[1]);
      notas.push('Si adelanta líneas (+9 % en su tasa de gol), la proyección sería '+marcadorCentral(ensayo).join('–')+'. Es una simulación.');
    }
  }else if(e.vuelta)notas.push('Resultado de ida sin verificar.');
  else if(!tipo&&!e.pierna)contexto.tabla?.forEach((t,i)=>{
    const gap=t?.objetivo?.diferencia;
    if(Number.isInteger(gap)&&gap>=0&&gap<=3){
      const tasa=pred.slice(3,5);
      tasa[i]=Math.min(8,tasa[i]*tacticas.ataque[1]);
      const ganar=masa(tasa.map(reparto),(a,b)=>i?b>a:a>b);
      notas.push(nombres[i]+' está a '+gap+' puntos del '+t.objetivo.pos+'.º. Si sale al ataque (+9 % en su tasa de gol), su opción de ganar pasa del '+(100*pred[i*2]).toFixed(1)+' % al '+(100*ganar).toFixed(1)+' %. Es una simulación.');
    }
  });
  return notas;
}

// Las rachas se limitan a la competición y fecha que ya recortó el llamador.
function racha(partidos,equipo){
  let n=0,goles=0,recibidos=0,ceros=0,altos=0;
  for(let j=partidos.length-1;j>=0&&n<5;j--){
    const [,h,v,a,b]=partidos[j];
    if(h!==equipo&&v!==equipo)continue;
    const [gf,gc]=h===equipo?[a,b]:[b,a];
    if(!Number.isInteger(gf)||!Number.isInteger(gc))continue;
    n++;goles+=gf;recibidos+=gc;ceros+=Number(gc===0);altos+=Number(gf>=3);
  }
  return nombre(equipo)+(n?' · Últimos '+n+' · '+goles+' goles a favor, '+recibidos+' en contra. Marcó 3 o más en '+altos+' y dejó su arco en cero en '+ceros+'.':' · Sin partidos previos disponibles.');
}

// El llamador entrega filas previas, en orden cronológico. La muestra es
// individual por club. Un mismo cruce puede ilustrar la forma de los dos.
function formaSede(partidos,equipo,visita){
  const serie=[];
  let favor=0,contra=0;
  for(let i=partidos.length-1;i>=0&&serie.length<5;i--){
    const [,h,v,a,b]=partidos[i];
    if((visita?v:h)!==equipo||![a,b].every(n=>Number.isSafeInteger(n)&&n>=0))continue;
    const [gf,gc]=visita?[b,a]:[a,b];
    favor+=gf;contra+=gc;
    serie.push(gf===gc?'E':gf>gc?'G':'P');
  }
  const titulo=nombre(equipo)+(visita?' · Fuera':' · En casa');
  const puntos=serie.reduce((s,r)=>s+(r==='G'?3:r==='E'?1:0),0);
  const detalle=serie.length?puntos+' de '+3*serie.length+' puntos · '+favor+' a favor y '+contra+' en contra'+
    (serie.length<5?' · Muestra corta':''):'Sin partidos comparables';
  return {titulo,serie,detalle};
}

// Agrupa el mismo reparto de los picks. La columna final absorbe toda la
// cola, también en escenarios de muchos goles. Redondeamos por fila al final.
function rangosGoles(d,nombres){
  const total=[0,0,0];
  for(const [i,local] of d[0].entries()){
    for(const [j,visita] of d[1].entries()){
      total[Math.min(2,Math.floor((i+j)/2))]+=local*visita;
    }
  }
  return [{nombre:'Partido',lineas:['0–1','2–3','4+'],valores:porcentajes(total)},
    ...d.map((serie,i)=>({nombre:nombres[i],lineas:['0','1','2','3+'],
      valores:porcentajes([...serie.slice(0,3),serie.slice(3).reduce((s,p)=>s+p,0)])}))];
}

// Recorre la cuadrícula una vez para las siete intersecciones posibles.
// Cada bit representa un pick. Ninguna función ni máscara cruza el puente JSON.
function combinar(d,elegidos){
  const pesos=Array(8).fill(0),ejemplos=Array(8).fill(null);
  for(const [h,local] of d[0].entries())for(const [a,visita] of d[1].entries()){
    const p=local*visita;
    if(!p)continue;
    const mascara=elegidos.reduce((m,o,i)=>o.cumple(h,a)?m|(1<<i):m,0);
    pesos[mascara]+=p;
    if(!ejemplos[mascara]||p>ejemplos[mascara].p)ejemplos[mascara]={p,marcador:h+'–'+a};
  }
  // Las máscaras exactas son disjuntas. Sumamos los marcadores que incluyen el grupo.
  const probabilidad=grupo=>pesos.reduce((s,p,m)=>(m&grupo)===grupo?s+p:s,0);
  for(const grupo of [7,3,5,6]){
    const indices=[0,1,2].filter(i=>grupo&(1<<i));
    const conjunta=probabilidad(grupo);
    if(!conjunta||indices.some(i=>probabilidad(grupo^(1<<i))<=conjunta+1e-9))continue;
    const combinacion='Picks '+indices.map(i=>i+1).join(' + ');
    const mejor=ejemplos.reduce((prev,e,m)=>e&&(m&grupo)===grupo&&(!prev||e.p>prev.p)?e:prev,null);
    const explicacion=['Ejemplo compatible · '+mejor.marcador+' (local primero).'];
    for(const i of indices){
      // Ejemplo que cumple el resto y falla exclusivamente esta condición del grupo.
      const sin=grupo^(1<<i);
      const falla=ejemplos.reduce((prev,e,m)=>e&&(m&grupo)===sin&&(!prev||e.p>prev.p)?e:prev,null);
      if(falla)explicacion.push(falla.marcador+' · Falla solo el pick '+(i+1)+' del grupo.');
    }
    return {conjunta,combinacion,explicacion};
  }
  return {conjunta:null,combinacion:'',explicacion:[]};
}

// Ordena por probabilidad y respaldo observado con peso reducido para muestras pequeñas.
// Solo una línea por familia. Solo se combinan condiciones compatibles y no redundantes.
export function informePicks(pred,partidos,h,v,{neutral=false,contexto=null,ids=[],manual=false}={}){
  const nombres=[nombre(h),nombre(v)],central=marcadorCentral(pred);
  const d=pred.slice(3,5).map(reparto);
  const filas=manual?[]:muestra(partidos,h,v,neutral);
  const opciones=[];
  function candidato(grupo,titulo,cumple,motivo){
    const p=masa(d,cumple),aciertos=filas.filter(([a,b])=>cumple(a,b)).length;
    const respaldo=(aciertos+10*p)/(filas.length+10);
    opciones.push({grupo,titulo,cumple,p,orden:.65*p+.35*respaldo,motivo,aciertos});
  }
  const [a,b]=pred.slice(3,5),total=(a+b).toFixed(2);
  const favorito=a>=b?0:1;
  const club=nombres[favorito],media=pred[3+favorito];
  const margen=(x,y)=>favorito?y-x:x-y;
  const claro=pred[favorito*2]>=.60;
  candidato('Resultado',club+(claro?' gana':' gana o empata'),(x,y)=>margen(x,y)>=(claro?1:0),
    'Proyección de goles a favor y en contra de '+club+' · '+media.toFixed(2)+' y '+pred[4-favorito].toFixed(2)+'.');
  const limite=Number(total)>=3.4?2.5:Number(total)>=2.5?1.5:3.5;
  const mas=limite!==3.5;
  candidato('Total',(mas?'Más':'Menos')+' de '+limite+' goles',(x,y)=>mas?x+y>limite:x+y<limite,
    'Los dos ataques suman '+total+' goles esperados a 90 minutos.');
  const ambos=pred[8]>=.5;
  candidato('Ambos anotan',ambos?'Ambos anotan':'Al menos uno se queda en cero',(x,y)=>(x>0&&y>0)===ambos,
    'Probabilidad de anotar · '+nombres[0]+' '+Math.round(100*(1-d[0][0]))+' %, '+nombres[1]+' '+Math.round(100*(1-d[1][0]))+' %.');
  for(const i of [0,1]){
    const umbral=pred[3+i]>=2?2:1;
    candidato('Equipo',nombres[i]+(umbral===2?' marca 2 o más':' marca al menos uno'),(x,y)=>(i?y:x)>=umbral,
      nombres[i]+' proyecta '+pred[3+i].toFixed(2)+' goles. El rival podría dejar su arco en cero en '+Math.round(100*d[i][0])+' % de los escenarios.');
  }
  opciones.sort((x,y)=>y.orden-x.orden);
  let mejores=null,peso=-1;
  for(let i=0;i<opciones.length;i++)for(let j=i+1;j<opciones.length;j++)for(let k=j+1;k<opciones.length;k++){
    const trio=[opciones[i],opciones[j],opciones[k]];
    if(new Set(trio.map(o=>o.grupo)).size!==3)continue;
    const prioridad=trio.reduce((s,o)=>s+o.orden,0);
    if(prioridad<=peso)continue;
    // Los tres picks pueden coexistir, aunque uno esté implícito en los otros dos.
    if(masa(d,(x,y)=>trio.every(o=>o.cumple(x,y)))<=0)continue;
    mejores=trio;peso=prioridad;
  }
  const elegidos=mejores||opciones.filter((o,i)=>opciones.findIndex(t=>t.grupo===o.grupo)===i).slice(0,3);
  const {conjunta,combinacion,explicacion}=combinar(d,elegidos);
  const sedes=manual||neutral?[]:[formaSede(partidos,h,false),formaSede(partidos,v,true)];
  return {explicacion,rangos:rangosGoles(d,nombres),sedes,central,exacta:d[0][central[0]]*d[1][central[1]],conjunta,combinacion,
    notas:[...(manual?[]:[racha(partidos,h),racha(partidos,v)]),...contextoPartido(contexto,ids,nombres,pred)],
    amplitud:nombres.map((equipo,i)=>equipo+' · 3+ goles '+(100*(1-d[i][0]-d[i][1]-d[i][2])).toFixed(1)+' %'),
    picks:elegidos.map(({grupo,titulo,p,motivo,aciertos})=>({grupo,titulo,p,motivo,
      muestra:filas.length?aciertos+' de '+filas.length+' antecedentes '+(neutral?'sin separar sede':'en sedes equivalentes')+(filas.length<5?' · muestra corta':''):manual?'Escenario manual':'Sin antecedentes comparables'}))};
}
