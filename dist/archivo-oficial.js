// Registro público. Se comprueba la identidad del partido en cada lectura.
import {referencia,vectorValido,informeValidacion} from './validacion.js';
import {decisiones,calibracion} from './calibracion.js';
import {valido,clave} from './veredicto.js';
import {candidato} from './diagnostico.js';
const goles=x=>Array.isArray(x)&&x.length===2&&x.every(n=>Number.isInteger(n)&&n>=0);
const reales=([a,b])=>[+(a>b),+(a===b),+(a<b),+(a+b>=3),+(a*b>0)];
const base=p=>[p[0],p[1],p[2],p[7],p[8]];

// Enriquecer únicamente la previa del mismo partido, horario y orden de equipos.
// Un resultado cerrado no se sustituye ante lecturas posteriores.
export function completar(libro,p,instante){
  const r=libro[clave(p)];
  if(!p.vigente||!valido(r,p)||r.final90)return false;
  r.equipos=[p.h.nombre,p.a.nombre];
  if(p.fase!=='final'||!goles(p.final90)||!(instante>r.inicio))return false;
  r.final90=[...p.final90];
  r.confirmado=instante;
  return true;
}

// Valida los registros antes de agregarlos. Las previas antiguas sin versión
// siguen siendo válidas pero no se les atribuye un ensayo retrospectivo.
export function registros(libro){
  return Object.entries(libro).flatMap(([key,r])=>{
    const [id,evento,h,a,extra]=key.split(':');
    if(!id||!evento||!h||!a||extra!==undefined||!Number.isFinite(r?.inicio)||
       !valido(r,{liga:{id},id:evento,h:{id:h},a:{id:a},fecha:r.inicio}))return [];
    // Una copia de referencia corrupta no debe contaminar el aprendizaje.
    if(r.sinAjuste!==undefined&&!valido({...r,pred:r.sinAjuste},{liga:{id},id:evento,h:{id:h},a:{id:a},fecha:r.inicio}))return [];
    const final=goles(r.final90)&&Number.isFinite(r.confirmado)&&r.confirmado>r.inicio;
    return [{...r,liga:id,final}];
  }).sort((a,b)=>b.inicio-a.inicio);
}

// Aprende solo de marcadores conocidos al emitir la nueva previa. Se usa la
// muestra general hasta tener 30 cierres propios del torneo y luego solo su liga.
export function aprender(filas,r){
  const anteriores=filas.filter(f=>f.final&&f.confirmado<r.creado&&f.inicio<r.creado);
  const propias=anteriores.filter(f=>f.liga===r.clave.split(':')[0]);
  const datos=propias.length>=30?propias:anteriores;
  if(datos.length<30)return null;
  const error=[0,0,0,0,0];
  for(const f of datos){
    const y=reales(f.final90);
    base(referencia(f)).forEach((p,i)=>error[i]+=y[i]-p);
  }
  return {n:datos.length,origen:datos===propias?'Liga':'Global',p:candidato(r.pred,error,datos.length)};
}

// La tasa excluye empates de probabilidades. El Brier compara ambas versiones
// sobre las mismas previas con ensayo, incluso si no existe favorito único.
export function balance(filas,liga='',dias=0,ahora=Date.now()){
  const seleccion=filas.filter(r=>(!liga||r.liga===liga)&&(!dias||r.inicio>=ahora-dias*86400000));
  const cerrados=seleccion.filter(r=>r.final&&r.confirmado<=ahora);
  const pendientes=seleccion.filter(r=>r.inicio>ahora).length;
  const tasas=['Resultado','3+ goles','Ambos anotan','Marcador exacto'].map(nombre=>({nombre,n:0,ok:0}));
  let n=0,oficial=0,ensayo=0;
  const lista=cerrados.map(r=>{
    const y=reales(r.final90),p=base(r.pred),q=r.ensayo?.p;
    const max=Math.max(...p.slice(0,3)),i=p.indexOf(max);
    const unico=p.slice(0,3).filter(v=>v===max).length===1;
    const aciertos=[unico?!!y[i]:null,...[3,4].map(k=>p[k]===.5?null:(p[k]>.5)===!!y[k]),
      r.pred[5]===r.final90[0]&&r.pred[6]===r.final90[1]];
    aciertos.forEach((v,k)=>{if(v!==null){tasas[k].n++;tasas[k].ok+=Number(v);}});
    const comparable=vectorValido(q);
    if(comparable){
      n++;
      for(let k=0;k<3;k++){oficial+=(referencia(r)[k]-y[k])**2;ensayo+=(q[k]-y[k])**2;}
    }
    const equipos=r.equipos||r.clave.split(':').slice(2);
    const terna=v=>v.slice(0,3).map(x=>(x*100).toFixed(1).replace('.',',')+'%').join(' / ');
    return {decisiones:decisiones(p,aciertos),oficial:terna(p),alternativa:comparable?terna(q):null,marcador:r.pred.slice(5,7).join('–'),
      muestra:comparable?r.ensayo.origen+' · '+r.ensayo.n+' finales':null,inicio:r.inicio,equipos:equipos.join(' – '),liga:r.liga,real:r.final90.join('–'),
      eleccion:unico?['Local','Empate','Visita'][i]+' '+Math.round(100*max)+'%':'Sin favorito',
      estado:unico?(aciertos[0]?'Acierto':'Fallo'):'Sin evaluar',creado:r.creado,version:(r.version||'Anterior')+(r.sinAjuste?' · Ajustado':'')};
  });
  const sinVerificar=seleccion.length-cerrados.length-pendientes;
  const proximas=seleccion.filter(r=>r.inicio>ahora&&r.creado<=ahora&&r.control).sort((a,b)=>a.inicio-b.inicio).slice(0,5).map(r=>({
    equipos:(r.equipos||r.clave.split(':').slice(2)).join(' – '),inicio:r.inicio,
    valores:r.pred.slice(0,3).map(x=>(100*x).toFixed(1)+'%').join(' / '),ajuste:r.sinAjuste?'Ajustado':'Base'}));
  return {proximas,validacion:informeValidacion(filas,liga,ahora),calibracion:calibracion(lista),lista,pendientes,sinVerificar,tasas:tasas.map(t=>({...t,valor:t.n?Math.round(100*t.ok/t.n)+'% · '+t.ok+'/'+t.n:'Sin datos'})),
    comparacion:n?'Brier 1X2 · '+n+(n===1?' partido':' partidos')+' · base '+(oficial/n).toFixed(4)+' / ensayo '+(ensayo/n).toFixed(4):'Sin finales con ensayo registrado todavía'};
}
