// Regresión logística residual sobre el 1X2. El vector cero reproduce la base.
// Las tres clases comparten coeficientes para evitar ajustes específicos por club.
export function variables(base,r){
  return base.slice(0,3).map((p,i)=>{
    const lado=1-i;
    return [lado,Number(i===1),Math.log(Math.max(p,1e-12)),
      10*(r.elo[i]-p),20*(r.dc.probs[i]-p),lado*r.forma[0],lado*r.forma[1]];
  });
}

// Restar el máximo mantiene la exponencial acotada incluso para favoritos extremos.
export function estimar(x,pesos){
  const z=x.map(f=>f.reduce((s,v,j)=>s+v*pesos[j],f[2]));
  const max=Math.max(...z),e=z.map(v=>Math.exp(v-max));
  const suma=e[0]+e[1]+e[2];
  return e.map(v=>v/suma);
}
