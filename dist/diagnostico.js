// Auditoría temporal por torneo. Cada instancia pertenece a un único historial.
import {reparto} from './modelo/predicciones.js';
export const mercados=['Local','Empate','Visita','3+ goles','Ambos anotan'];
const vector=()=>Array(5).fill(0);
const base=p=>[p[0],p[1],p[2],p[7],p[8]];
const hechos=(a,b)=>[+(a>b),+(a===b),+(b>a),+(a+b>2),+(a*b>0)];
const porcentaje=x=>(100*x).toFixed(1).replace('.',',')+'%';

// Inclina la distribución conjunta, no cinco porcentajes independientes.
// 100 partidos de regularización y un límite por señal reducen reacciones a rachas.
export function candidato(p,errores,n){
  if(n<30)return base(p);
  const peso=errores.map(s=>Math.exp(Math.max(-.12,Math.min(.12,2*s/(100+n)))));
  const casa=reparto(p[3]),fuera=reparto(p[4]),out=vector();
  let suma=0;
  for(let a=0;a<casa.length;a++)for(let b=0;b<fuera.length;b++){
    const i=a>b?0:a===b?1:2;
    const masa=casa[a]*fuera[b]*peso[i]*(a+b>2?peso[3]:1)*(a*b?peso[4]:1);
    suma+=masa;
    out[i]+=masa;
    if(a+b>2)out[3]+=masa;
    if(a*b)out[4]+=masa;
  }
  return out.map(x=>x/suma);
}

// Brier y pérdida logarítmica. Cada mercado se compara con su propia base.
export function bloque(){
  return {n:0,estimado:vector(),real:vector(),errores:Array.from({length:3},()=>[0,0,0,0])};
}
function puntuar(t,p,q,y){
  t.n++;
  for(let i=0;i<5;i++){
    t.estimado[i]+=p[i];
    t.real[i]+=y[i];
    const e=t.errores[Math.max(0,i-2)];
    for(const [j,x] of [p[i],q[i]].entries()){
      e[j]+=(x-y[i])**2;
      if(y[i]||i>=3)e[2+j]-=Math.log(Math.max(1e-15,y[i]?x:1-x));
    }
  }
}

// Solo se aprende al cerrar el día. Se prueba a partir de julio de 2026.
// Una fecha sin 30 ejemplos previos no suma evidencia para la corrección.
export function crearDiagnostico(){
  const sesgo=vector(),pendientes=[],prueba=bloque(),tramos=[bloque(),bloque()];
  let n=0;
  function registrar(fecha,a,b,p){
    if(fecha<'2026-01-01'||![a,b].every(x=>Number.isInteger(x)&&x>=0))return;
    pendientes.push({fecha,a,b,p});
  }
  function cerrar(){
    const cambio=vector();
    for(const {fecha,a,b,p} of pendientes){
      const y=hechos(a,b),original=base(p);
      if(fecha>='2026-07-01'&&n>=30){
        const ajustado=candidato(p,sesgo,n);
        puntuar(prueba,original,ajustado,y);
        puntuar(tramos[fecha<'2026-10-01'?0:1],original,ajustado,y);
      }
      for(let i=0;i<5;i++)cambio[i]+=y[i]-original[i];
    }
    for(let i=0;i<5;i++)sesgo[i]+=cambio[i];
    n+=pendientes.length;
    pendientes.length=0;
  }
  // El informe es informativo. No sustituye la matriz, los picks ni el veredicto.
  function informe(p){
    if(!prueba.n)return null;
    const q=candidato(p,sesgo,n),original=base(p);
    const filas=mercados.map((nombre,i)=>{
      const previsto=prueba.estimado[i]/prueba.n,real=prueba.real[i]/prueba.n;
      return {nombre,previsto:porcentaje(previsto),real:porcentaje(real),diferencia:real-previsto,
        partido:porcentaje(original[i]),ensayo:porcentaje(q[i])};
    });
    const mayor=filas.reduce((a,b)=>Math.abs(a.diferencia)>=Math.abs(b.diferencia)?a:b);
    const puntos=Math.abs(mayor.diferencia*100).toFixed(1).replace('.',',');
    const detalle=prueba.n<60?'Muestra pequeña · interpretación provisional':
      mayor.nombre+' · '+puntos+' puntos '+(mayor.diferencia>0?'por encima':'por debajo')+' de lo previsto';
    const balance=prueba.errores.map((e,i)=>{
      const mejora=t=>t[1]<t[0]&&t[3]<t[2];
      if(tramos.some(t=>t.n<30))return 'Faltan partidos';
      if(!mejora(e))return 'Sin mejora clara';
      return tramos.every(t=>mejora(t.errores[i]))?'Mejora en ambos periodos':'Mejora irregular';
    });
    return {n:prueba.n,filas,detalle,balance};
  }
  return {registrar,cerrar,informe,prueba,tramos};
}
