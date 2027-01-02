// Dado el total futuro de goles de cada lado, todos los órdenes son equiprobables.
// Por reflexión, la fracción de caminos que llega al empate antes de volver
// a perder es C(n, propios-déficit)/C(n, propios). Evita enumerar las jugadas.
export function alcanza(deficit,propios,rival){
  if(propios<deficit)return 0;
  if(propios-rival>=deficit)return 1;
  let fraccion=1;
  for(let k=0;k<deficit;k++)fraccion*=(propios-k)/(rival+k+1);
  return fraccion;
}

const pct=p=>p<=0?'0 %':p>=1?'100 %':p<.0005?'<0,1 %':p>.9995?'>99,9 %':(p*100).toFixed(1).replace('.',',')+' %';

// Del marcador actual al 90′. Separamos los requisitos de cada mercado
// de los próximos cinco minutos. Las dos filas pueden cumplirse a la vez.
function pendientes(h,a,x,y,minuto){
  const resto=(90-minuto)/90;
  const local=-Math.expm1(-x*resto),visita=-Math.expm1(-y*resto);
  const ambos=h&&a?['Ambos anotan','Cumplido']:
    h?['Falta gol visitante',pct(visita)]:
    a?['Falta gol local',pct(local)]:['Faltan goles de ambos',pct(local*visita)];
  const faltan=3-h-a;
  if(faltan<=0)return [ambos,['Más de 2.5','Cumplido']];
  // Complemento de la suma Poisson hasta el último total insuficiente.
  const media=(x+y)*resto;
  let termino=Math.exp(-media),probabilidad=-Math.expm1(-media);
  for(let i=1;i<faltan;i++){
    termino*=media/i;
    probabilidad-=termino;
  }
  return [ambos,['Más de 2.5 · '+(faltan===1?'falta 1':'faltan '+faltan),pct(probabilidad)]];
}

// Una remontada exige acabar ganando. Alcanzar el empate y conservarlo
// hasta el 90 son sucesos distintos y sus probabilidades no se suman.
export function desenlace(h,a,r,igualar,x,y,minuto){
  const tiempo=Math.min(5,90-minuto),tasa=x+y;
  const gol=-Math.expm1(-tasa*tiempo/90);
  const ventana=minuto<=85?'Próximos 5 min':'Hasta el 90′';
  const filas=[...pendientes(h,a,x,y,minuto),[ventana+' · algún gol',pct(gol)],
    ['Primero local',pct(tasa?gol*x/tasa:0)],['Primero visita',pct(tasa?gol*y/tasa:0)]];
  if(h===a)return {titulo:'Partido empatado',filas:[['Terminar en empate',pct(r[1])],...filas]};
  const lado=h<a?'local':'visita',ganar=r[h<a?0:2];
  return {titulo:'Remontada · '+lado,filas:[
    ['Llegar a empatar',pct(igualar)],['Terminar en empate',pct(r[1])],
    ['Remontar y ganar',pct(ganar)],['Evitar la derrota',pct(r[1]+ganar)],...filas]};
}

const opciones=['Local','Empate','Visita'];
function lider(v){
  const max=Math.max(...v);
  return v.filter(x=>x===max).length===1?opciones[v.indexOf(max)]:'Sin favorito único';
}

// Guarda hasta seis lecturas observadas, sin inventar una cronología previa.
// Sustituye correcciones del mismo minuto y reinicia ante un cambio de encuentro.
export function evolucion(anterior,p,r){
  if(!r)return null;
  const clave=[p.liga?.id||p.liga,p.id,p.h.id,p.a.id,p.inicio||+new Date(p.fecha)].join('/');
  const dato={minuto:r.minuto,marcador:r.impacto[0].marcador,valores:r.actual};
  const puntos=anterior?.clave===clave?anterior.puntos.filter(t=>t.minuto<r.minuto):[];
  const ultimo=puntos.at(-1);
  if(ultimo&&r.minuto-ultimo.minuto<5&&ultimo.marcador===dato.marcador&&lider(ultimo.valores)===lider(dato.valores)&&puntos.length>1){
    const previo=puntos.at(-2);
    if(r.minuto-previo.minuto<5&&previo.marcador===ultimo.marcador&&lider(previo.valores)===lider(ultimo.valores))puntos.pop();
  }
  puntos.push(dato);
  const actual=lider(r.actual),antes=lider(r.previo);
  return {clave,puntos:puntos.slice(-6),titulo:antes===actual?'Opción líder · '+actual:'Desde la previa · '+antes+' → '+actual};
}

// Dos bloques completos consecutivos. Solo compara eventos publicados,
// sin inferir posesión, localización del balón ni modificar las tasas de gol.
export function iniciativa(bloques,minuto){
  if(!Array.isArray(bloques)||!Number.isFinite(minuto)||minuto<10||minuto>90)return null;
  const fin=Math.floor(minuto/5);
  const par=bloques.slice(fin-2,fin);
  if(par.length!==2||par.some(b=>b.length!==2||!b.every(n=>Number.isInteger(n)&&n>=0)))return null;
  if(!par.flat().some(Boolean))return null;
  const [a,b]=par.map(([h,v])=>Math.sign(h-v));
  const titulo=!b?'Actividad pareja':(a*b<0?'Cambio de iniciativa · ':'Más acciones · ')+(b>0?'local':'visita');
  return {titulo,filas:par.map(([h,v],i)=>{
    const hasta=(fin-1+i)*5;
    return [(hasta-4)+'′–'+hasta+'′ · tiros y córners',h+' / '+v];
  })};
}
