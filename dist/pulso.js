import {alcanza,desenlace} from './lectura-vivo.js';
import {reparto} from './modelo/predicciones.js';
import {porcentajes} from './partidos.js';
import {resumenPrevio} from './resumen-previo.js';

const entero=x=>/^\d+$/.test(String(x))?Number(x):null;
export const opcionesAvisos={gol:'Goles y correcciones',fase:'Inicio, descanso y final',roja:'Expulsiones',var:'Revisiones VAR',sonido:'Sonido'};
export const predeterminados={gol:true,fase:true,roja:true,var:true,sonido:false};
const idGol=g=>[g.equipo,g.minuto,g.autor].join('/');
export function lectura(p,instante){
  return {goles:(p.goles||[]).map(idGol),fase:p.fase,h:entero(p.h.marcador),a:entero(p.a.marcador),rojas:entero(p.totales?.[2]),instante};
}
export function cambios(anterior,p,ahora=Date.now()){
  const avisos=[],s=lectura(p,ahora);
  if(!anterior||p.vigente===false||ahora-anterior.instante>120000||ahora<=anterior.instante||
     !['juego','descanso','final'].includes(s.fase)||anterior.fase==='final')return avisos;
  const titulo=p.h.nombre+' '+(s.h??'–')+' – '+(s.a??'–')+' '+p.a.nombre;
  function agregar(tipo,texto){avisos.push({tipo,titulo,texto,minuto:p.reloj||p.etiqueta});}
  if(anterior.fase!==s.fase){
    if(s.fase==='juego'&&anterior.fase==='previo')agregar('fase','Comenzó el partido');
    if(s.fase==='juego'&&anterior.fase==='descanso')agregar('fase','Comenzó el segundo tiempo');
    if(s.fase==='descanso')agregar('fase','Medio tiempo');
  }
  if([s.h,s.a,anterior.h,anterior.a].every(Number.isInteger)){
    const dh=s.h-anterior.h,da=s.a-anterior.a;
    if(dh<0||da<0)agregar('gol','Corrección de marcador');
    else if(dh+da===1){
      const t=dh?p.h:p.a;
      const goles=(p.goles||[]).filter(g=>g.equipo===t.id);
      const distintos=goles.filter(g=>!anterior.goles?.includes(idGol(g)));
      const nuevo=goles.length===Number(t.marcador)&&distintos.length===1?distintos[0]:null;
      agregar('gol',[nuevo?.clase==='Penal'?'Gol de penal':nuevo?.clase==='Autogol'?'Autogol':'Gol',t.nombre,nuevo?.autor].filter(Boolean).join(' · '));
    }else if(dh+da>1)agregar('gol','Marcador actualizado');
  }
  if(s.rojas!=null&&anterior.rojas!=null&&s.rojas>anterior.rojas)agregar('roja','Tarjeta roja · '+s.rojas+' en el partido');
  if(s.fase==='final')agregar('fase','Final del partido');
  return avisos;
}

export function estadoVAR(datos,ahora=Date.now()){
  const actual=datos?.activa;
  const enCurso=actual&&(!Number.isFinite(actual.instante)||ahora-actual.instante<360000);
  const v=enCurso?actual:datos?.decisiones?.[0];
  return v?{clave:[v.minuto,v.titulo||'VAR',v.equipo].join('|'),texto:v.titulo||'Revisión VAR',minuto:v.minuto}:null;
}

// Proyección condicional de goles restantes. No extrapola prórroga ni tandas.
export function proyectar(p,pred){
  const h=entero(p.h.marcador),a=entero(p.a.marcador);
  if(p.vigente===false||!Number.isSafeInteger(h)||!Number.isSafeInteger(a)||!pred||p.h.penales!=null||p.a.penales!=null)return null;
  let minuto=45;
  if(p.fase!=='descanso'){
    if(p.fase!=='juego'||!p.corre||!p.reloj)return null;
    const m=p.reloj.match(/^(\d{1,2})(?:([+:])(\d{1,2}))?['’′]?$/);
    if(!m)return null;
    minuto=Number(m[1]);
    if(m[2]===':'&&+m[3]<60)minuto+=+m[3]/60;
    else if(m[2]&&!(m[2]==='+'&&minuto===45))return null;
  }
  if(minuto>=90)return null;
  const fraccion=1-minuto/90;
  const x=pred[3],y=pred[4];
  if(![x,y,x+y].every(v=>Number.isFinite(v)&&v>=0))return null;
  // Dos procesos Poisson independientes. Se incluye la masa sin más goles.
  const lambda=(x+y)*fraccion;
  const sinGol=Math.exp(-lambda),conGol=-Math.expm1(-lambda);
  const siguiente=lambda?porcentajes([conGol*x/(x+y),sinGol,conGol*y/(x+y)]):[0,100,0];
  const dosMas=Math.max(0,Math.round(100*(conGol-lambda*sinGol)));
  const local=reparto(x*fraccion),visita=reparto(y*fraccion);
  const r=[0,0,0];
  // Reutiliza el recorrido 1X2. Solo conserva las tres combinaciones de mayor peso.
  const finales=[];
  // Sin cambiar el reloj, desplaza el margen un gol en cada sentido.
  const siLocal=[0,0,0],siVisita=[0,0,0];
  let ambos=0,mas=0,igualar=0;
  local.forEach((pl,i)=>visita.forEach((pv,j)=>{
    const peso=pl*pv, casa=h+i, fuera=a+j;
    r[casa>fuera?0:casa===fuera?1:2]+=peso;
    if(h!==a&&peso)igualar+=peso*alcanza(Math.abs(h-a),h<a?i:j,h<a?j:i);
    const margen=casa-fuera;
    siLocal[margen>=0?0:margen===-1?1:2]+=peso;
    siVisita[margen>1?0:margen===1?1:2]+=peso;
    if(casa>0&&fuera>0)ambos+=peso;
    if(casa+fuera>=3)mas+=peso;
    if(!peso||finales.length===3&&peso<=finales[2].peso)return;
    const posicion=finales.findIndex(f=>peso>f.peso);
    finales.splice(posicion<0?finales.length:posicion,0,{casa,fuera,peso});
    if(finales.length>3)finales.pop();
  }));
  // Una probabilidad redondeada nunca implica que el evento ya ocurrió.
  const etiqueta=v=>v<0.01?'<1 %':v>0.99?'>99 %':Math.round(v*100)+' %';
  const cierre={
    marcadores:finales.map(f=>({resultado:f.casa+'–'+f.fuera,probabilidad:etiqueta(f.peso)})),
    ambos:h&&a?'Ya ocurrió':etiqueta(ambos),
    mas:h+a>=3?'Ya ocurrió':etiqueta(mas)
  };
  // Datos separados del registro real. Cada fila distribuye su propio 100 %.
  const actual=porcentajes(r);
  const impacto=[
    {lado:'Actual',marcador:h+'–'+a,valores:actual},
    {lado:'Si marca local',marcador:(h+1)+'–'+a,valores:porcentajes(siLocal)},
    {lado:'Si marca visita',marcador:h+'–'+(a+1),valores:porcentajes(siVisita)}
  ];
  // P(al menos un gol) por intervalo de juego. Ambos equipos pueden anotar.
  function tramo(titulo,duracion){
    const valores=[x,y,x+y].map(tasa=>tasa===0?'0 %':etiqueta(-Math.expm1(-tasa*duracion/90)));
    return {titulo,valores};
  }
  const tramos=[];
  if(minuto<80)tramos.push(tramo('Próx. 10 min',10));
  tramos.push(tramo('Hasta el 90′',90-minuto));
  return {desenlace:desenlace(h,a,r,igualar,x,y,minuto),previo:porcentajes(pred.slice(0,3)),actual,siguiente,dosMas,cierre,impacto,tramos,minuto:Math.floor(minuto)};
}
const referencias=new Map();
export function proyeccionPartido(p,liga){
  if(!['juego','descanso'].includes(p.fase)||p.vigente===false)return null;
  const k=[liga.id,p.id,p.h.id,p.a.id,p.inicio].join('/');
  if(!referencias.has(k)){
    if(referencias.size>=200)referencias.clear();
    referencias.set(k,resumenPrevio(liga,p)?.pred);
  }
  return proyectar(p,referencias.get(k));
}
