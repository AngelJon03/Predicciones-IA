import {clave,valido,registrar,evaluar,totales} from './veredicto.js';
import {consultarParte} from './ficha-partido.js';

const url='https://raw.githubusercontent.com/AngelJon03/Predicciones-IA/pronosticos-publicos/previas.json';
const llave='cancha-previas-v1';
let archivo={},consulta,hasta=0,disponible=false;
function leer(){
  try{return JSON.parse(localStorage.getItem(llave))||{};}catch{return {};}
}
let local=leer();
function descargar(){
  if(!consulta||Date.now()>hasta){
    hasta=Date.now()+300000;
    const ctl=new AbortController(),limite=setTimeout(()=>ctl.abort(),8000);
    consulta=fetch(url,{credentials:'omit',signal:ctl.signal})
      .then(r=>{if(!r.ok)throw Error();return r.json();})
      .then(datos=>{archivo=datos;disponible=true;})
      .catch(()=>{disponible=false;hasta=Date.now()+30000;}).finally(()=>clearTimeout(limite));
  }
  return consulta;
}
export function guardarAgenda(datos){
  const ahora=Date.now();
  local={...local,...leer()};
  for(const [id,r] of Object.entries(local))if(!(r?.inicio>ahora-9*86400000))delete local[id];
  for(const p of datos){
    if(p.fase!=='previo'||valido(local[clave(p)],p))continue;
    const r=registrar(p,ahora);
    if(r)local[r.clave]=r;
  }
  try{localStorage.setItem(llave,JSON.stringify(local));}catch{/* Se conserva en esta pestaña. */}
}
function crear(tipo,clase,texto){
  const n=document.createElement(tipo);
  n.className=clase;
  n.textContent=texto;
  return n;
}
const hora=new Intl.DateTimeFormat('es-MX',{dateStyle:'medium',timeStyle:'short'});
export async function pintarAciertos(root,p){
  root.replaceChildren();
  if(p.fase!=='final')return;
  if(!p.final90||!p.vigente){
    root.append(crear('p','sub','Resultado a 90 minutos no verificado.'));
    return;
  }
  const nota=crear('p','sub','Consultando el pronóstico previo…');
  root.append(nota);
  await descargar();
  if(nota.parentNode!==root)return;
  const publico=archivo?.[clave(p)],oficial=valido(publico,p);
  const registro=oficial?publico:local[clave(p)];
  if(!valido(registro,p)){
    nota.textContent=disponible?'Sin pronóstico previo registrado.':'Registro no disponible. Pendiente de verificar.';
    return;
  }
  const resumen=crear('strong','res-aciertos','');
  const principales=crear('div','lista-aciertos','');
  const extras=document.createElement('details');
  extras.append(crear('summary','','Marcador, goles por equipo y más'));
  const otras=crear('div','lista-aciertos','');
  extras.append(otras);
  root.prepend(resumen,principales,extras);
  nota.textContent=(oficial?'Cartelera':'Copia local')+' · '+hora.format(registro.creado)+' · 90 min';
  function pintar(stats){
    const filas=evaluar(p,registro,stats);
    const validas=filas.filter(f=>f.acierto!==null);
    resumen.textContent=validas.filter(f=>f.acierto).length+' de '+validas.length+' aciertos'+(filas.length>validas.length?' · '+(filas.length-validas.length)+' sin verificar':'');
    principales.replaceChildren();otras.replaceChildren();
    for(const f of filas){
      const clase=f.acierto===null?'pendiente':f.acierto?'acierto':'fallo';
      const linea=crear('div','veredicto '+clase,'');
      const porcentaje=f.prob==null?'':' · '+(100*f.prob).toFixed(1)+' %';
      const real=f.real==null?'':' · Real '+f.real;
      linea.append(crear('small','',f.tipo+porcentaje+real),crear('strong','',f.opcion),
        crear('span','',f.acierto===null?'? No verificado':f.acierto?'✓ Predicción acertada':'✕ Predicción no acertada'));
      (['Resultado','Goles','Ambos anotan'].includes(f.tipo)?principales:otras).append(linea);
    }
    return filas.length>validas.length;
  }
  if(pintar(p.totales)){
    extras.ontoggle=async()=>{
      if(!extras.open)return;
      const ids=[p.h.id,p.a.id];
      const ficha=await consultarParte(p.liga,p.id,ids);
      const completos=totales(ficha.estadisticas,ids);
      pintar(completos.map((v,i)=>v??p.totales?.[i]));
    };
  }
}
