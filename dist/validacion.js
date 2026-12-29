// La referencia se conserva aunque un ensayo haya pasado a ser oficial.
// Así, aprender del siguiente resultado no realimenta la corrección anterior.
export const referencia=r=>r.sinAjuste??r.pred;
export const vectorValido=q=>Array.isArray(q)&&q.length===5&&q.every(v=>Number.isFinite(v)&&v>=0&&v<=1)&&Math.abs(q[0]+q[1]+q[2]-1)<1e-6;

// Diferencia de pérdidas de Brier sobre el mismo final. Positivo favorece
// al ensayo. Normalizar el 1X2 por dos da a cada mercado un rango de 0 a 1.
function diferencia(r){
  const [h,a]=r.final90,p=referencia(r),q=r.ensayo.p;
  const observado=[+(h>a),+(h===a),+(h<a),+(h+a>2),+(h*a>0)];
  const d=observado.map((y,i)=>(p[[0,1,2,7,8][i]]-y)**2-(q[i]-y)**2);
  return [(d[0]+d[1]+d[2])/2,d[3],d[4]];
}

// Evalúa hasta 120 ensayos prospectivos del mismo alcance, ordenados por
// inicio. El corte estricto impide usar resultados desconocidos al publicar.
export function validar(filas,liga,corte){
  const previas=filas.filter(r=>r.final&&r.confirmado<corte&&r.inicio<corte);
  const propias=previas.filter(r=>r.liga===liga);
  const origen=propias.length>=30?'Liga':'Global';
  const datos=(origen==='Liga'?propias:previas).filter(r=>
    r.ensayo?.origen===origen&&r.ensayo.n>=30&&vectorValido(r.ensayo.p)
  ).sort((a,b)=>b.inicio-a.inicio).slice(0,120);
  const n=datos.length,dias=new Map(),mercados=[0,0,0],mitades=[0,0];
  datos.forEach((r,i)=>{
    const delta=diferencia(r);
    delta.forEach((x,j)=>mercados[j]+=x/n);
    const ganancia=(delta[0]+delta[1]+delta[2])/3;
    mitades[+(i>=n/2)]+=ganancia;
    const dia=Math.floor(r.inicio/86400000);
    const grupo=dias.get(dia)??{total:0,n:0};
    grupo.total+=ganancia;grupo.n++;dias.set(dia,grupo);
  });
  // Agrupar por día evita tratar una jornada simultánea como muchas
  // observaciones independientes. Es una regla prudencial, no una garantía.
  const medias=[...dias.values()].map(g=>g.total/g.n),m=medias.length;
  const media=medias.reduce((s,x)=>s+x,0)/(m||1);
  const error=m>1?Math.sqrt(medias.reduce((s,x)=>s+(x-media)**2,0)/(m*(m-1))):0;
  const motivo=n<60||m<10?'Reuniendo finales':mercados.some(x=>x<0)?'Retroceso en un mercado':
    mitades.some(x=>x<=0)?'Mejora irregular':media-2*error<.001?'Ventaja insuficiente':'Ajuste habilitado';
  return {origen,n,dias:m,mercados,motivo,activo:motivo==='Ajuste habilitado'};
}

// Produce una nueva previa sin tocar las publicadas. Conserva tasas,
// marcador y extras. Los cinco valores del candidato se promueven juntos.
export function publicarPrevia(r,ensayo,control){
  const salida={...r,ensayo,control};
  if(!control.activo||ensayo?.origen!==control.origen||!vectorValido(ensayo.p))return salida;
  const pred=[...r.pred];
  [0,1,2,7,8].forEach((k,i)=>pred[k]=ensayo.p[i]);
  return {...salida,pred,sinAjuste:[...r.pred]};
}

// Formato compartido por clientes. Los filtros de fecha del historial no
// cambian el conjunto que elegiría el registrador para su próxima previa.
export function informeValidacion(filas,liga,ahora){
  const ligas=liga?[liga]:[...new Set(filas.map(r=>r.liga))];
  const grupos=new Map();
  for(const id of ligas){
    const v=validar(filas,id,ahora);
    const nombre=v.origen==='Liga'?id:'Global';
    if(grupos.has(nombre))continue;
    // Los ensayos abiertos cuentan solo como avance informativo.
    const pendientes=filas.filter(r=>r.creado<=ahora&&(!r.final||r.confirmado>=ahora)&&
      (v.origen==='Global'||r.liga===id)&&r.ensayo?.origen===v.origen&&vectorValido(r.ensayo.p)).length;
    grupos.set(nombre,{...v,nombre,pendientes,progreso:v.n+' finales · '+v.dias+' días',
      detalle:v.n?v.mercados.map(x=>(x>0?'+':'')+x.toFixed(4)).join(' / '):'Sin comparaciones todavía'});
  }
  return Array.from(grupos.values());
}
