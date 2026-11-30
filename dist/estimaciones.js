import {reparto} from './modelo/predicciones.js';

const definiciones = [
  ['total','Goles totales',2,9], ['local','Goles del local',1,7], ['visita','Goles del visitante',1,7],
  ['corners','Tiros de esquina',8,20], ['amarillas','Tarjetas amarillas',3,12], ['rojas','Tarjetas rojas',1,4]
];
const formato = new Intl.NumberFormat('es-MX',{maximumFractionDigits:1,minimumFractionDigits:1});

export function probabilidadGoles(local,visita,clase,umbral){
  const h=reparto(local),a=reparto(visita);
  if(clase==='local'||clase==='visita'){
    return (clase==='local'?h:a).slice(umbral).reduce((s,p)=>s+p,0);
  }
  let inferior=0;
  for(let i=0;i<umbral && i<h.length;i++){
    for(let j=0;j+i<umbral && j<a.length;j++) inferior+=h[i]*a[j];
  }
  return Math.max(0,Math.min(1,1-inferior));
}

export function muestra(filas,local,visita,neutral,columna){
  const validas=filas.filter(f=>Number.isInteger(f[columna]) && f[columna]>=0);
  const de=(equipo,lado)=>validas.filter(f=>neutral?(f[1]===equipo||f[2]===equipo):f[lado]===equipo).slice(-8);
  const h=de(local,1),a=de(visita,2);
  const unicas=[...new Set([...h,...a])];
  const suficiente=h.length>=3 && a.length>=3 && unicas.length>=6;
  return {valores:unicas.map(f=>f[columna]),suficiente,n:unicas.length};
}

export function nivel(p){
  // El umbral se aplica antes de redondear.
  return p>=0.70?'alta':'menor';
}
function porcentaje(p){
  const n=p*100;
  if(n>0 && n<1)return '<1 %';
  if(n>99 && n<100)return '>99 %';
  return n.toLocaleString('es-MX',{maximumFractionDigits:1})+' %';
}

export function crearEstimaciones(root){
  const filas=new Map();
  let actual=null;
  for(const [id,titulo,inicial,max] of definiciones){
    const tr=document.createElement('tr');
    tr.innerHTML='<th scope="row"><span></span><small></small></th><td class="media"></td><td><select></select></td><td><span class="chance"></span></td>';
    const nombre=tr.querySelector('th span'),nota=tr.querySelector('small'),media=tr.querySelector('.media'),select=tr.querySelector('select'),chance=tr.querySelector('.chance');
    nombre.textContent=titulo;
    for(let n=1;n<=max;n++){const opt=document.createElement('option');opt.value=n;opt.textContent=n+'+';opt.selected=n===inicial;select.append(opt);}
    select.setAttribute('aria-label','Cantidad mínima · '+titulo);
    select.addEventListener('change',()=>pintarFila(id));
    root.append(tr);filas.set(id,{nombre,nota,media,select,chance});
  }
  function pintarFila(id){
    const fila=filas.get(id),r=actual[id],n=Number(fila.select.value);
    fila.nombre.textContent=r.nombre;fila.nota.textContent=r.nota;
    fila.media.textContent=r.media==null?'—':formato.format(r.media);
    fila.select.disabled=r.media==null;
    if(r.media==null){fila.chance.textContent='Sin estimación';fila.chance.className='chance';fila.chance.removeAttribute('aria-label');return;}
    const p=r.prob(n),alto=nivel(p)==='alta';
    fila.chance.textContent=porcentaje(p);fila.chance.className='chance '+(alto?'alta':'menor');
    fila.chance.setAttribute('aria-label',porcentaje(p)+(alto?', probabilidad alta':', menor de 70 %'));
  }
  return function mostrar({liga,local,visita,nombre,neutral,pred,extra,estado,antesDe}){
    actual={};
    for(const [i,[id,titulo]] of definiciones.entries()){
      if(i<3){
        const etiqueta=[titulo,'Goles · '+nombre(local),'Goles · '+nombre(visita)][i];
        actual[id]={nombre:etiqueta,nota:'Modelo de goles',media:[pred[3]+pred[4],pred[3],pred[4]][i],prob:n=>probabilidadGoles(pred[3],pred[4],id,n)};
      }else{
        const dato=extra?.[liga.id];
        const filas=dato?.partidos||[];
        const s=muestra(antesDe?filas.filter(f=>f[0]<antesDe):filas,local,visita,neutral,i);
        const media=s.suficiente?s.valores.reduce((a,b)=>a+b,0)/s.n:null;
        const nota=s.suficiente?s.n+' partidos · '+dato.fuente:estado==='pendiente'?'Cargando histórico…':estado==='error'?'Histórico no disponible':'Muestra insuficiente ('+s.n+' partidos)';
        actual[id]={nombre:titulo,nota,media,prob:n=>(s.valores.filter(v=>v>=n).length+1)/(s.n+2)};
      }
      pintarFila(id);
    }
  };
}
