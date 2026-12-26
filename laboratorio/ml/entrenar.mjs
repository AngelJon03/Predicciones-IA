// Ejecutar desde la raíz con Node 24. Solo --guardar escribe el modelo.
import {readFileSync,writeFileSync} from 'node:fs';
import {recorrer} from '../../dist/contraste.js';
import {variables,estimar} from '../../dist/aprendizaje.js';
const corte='2026-07-01',entrenamiento=[],prueba=[];
for(const archivo of ['ligas','competiciones','ligas-nuevas']){
  for(const liga of JSON.parse(readFileSync('dist/data/'+archivo+'.json'))){
    recorrer(liga,([fecha,,,a,b],base,r)=>{
      if(fecha<'2026-01-01'||fecha>='2027-01-01')return;
      const grupo=fecha<corte?entrenamiento:prueba;
      grupo.push({id:liga.id,x:variables(base,r),p:base.slice(0,3),y:a>b?0:a===b?1:2});
    });
  }
}
if(!entrenamiento.length||!prueba.length)throw Error('Falta una ventana temporal');
// Gradiente por lote completo y penalización L2 fija. Ningún hiperparámetro
// se elige viendo los resultados del segundo semestre.
const pesos=entrenamiento[0].x[0].map(()=>0);
for(let paso=0;paso<120;paso++){
  const grad=pesos.map(()=>0);
  for(const {x,y} of entrenamiento){
    const p=estimar(x,pesos);
    for(let i=0;i<3;i++)for(let j=0;j<pesos.length;j++)
      grad[j]+=(p[i]-Number(i===y))*x[i][j];
  }
  pesos.forEach((v,j)=>pesos[j]-=.35*(grad[j]/entrenamiento.length+.15*v));
}
// Misma muestra para ambas alternativas. El comparador oficial se mantiene.
const ligas={},crear=()=>({n:0,base:0,ml:0,b:[0,0],log:[0,0]}),total=crear();
for(const {id,x,p,y} of prueba){
  const liga=ligas[id]??=crear();
  for(const t of [liga,total]){
    t.n++;
    [p,estimar(x,pesos)].forEach((q,i)=>{
      if(!q.every(Number.isFinite)||Math.abs(q.reduce((a,b)=>a+b)-1)>1e-9)throw Error(id);
      t[i?'ml':'base']+=Number(q.indexOf(Math.max(...q))===y);
      t.b[i]+=q.reduce((s,v,k)=>s+(v-Number(k===y))**2,0);
      t.log[i]-=Math.log(Math.max(1e-15,q[y]));
    });
  }
}
const mejoras=Object.values(ligas).filter(t=>t.b[1]<t.b[0]&&t.log[1]<t.log[0]).length;
const filas=Object.entries({Total:total,...ligas}).map(([id,t])=>
  '| '+[id,t.n,t.base,t.ml,...[...t.b,...t.log].map(v=>(v/t.n).toFixed(5))].join(' | ')+' |');
const informe=['# Aprendizaje 1X2 · 2026','',
  entrenamiento.length+' encuentros de enero a junio para entrenar. Prueba desde julio hasta el último resultado disponible de 2026.',
  'El historial se actualiza al cerrar cada jornada. Los coeficientes permanecen fijos durante la prueba.',
  'Menor Brier y menor pérdida logarítmica indican mejor ajuste. Mejoran ambas en '+mejoras+' de '+Object.keys(ligas).length+' competiciones.',
  'La comparación histórica usa el motor de fuerzas sin ajustes manuales. Los aciertos cuentan el resultado más probable a 90 minutos.','',
  '| Liga | Prueba | Aciertos base | Aciertos ML | Brier base | Brier ML | Log base | Log ML |',
  '|---|---:|---:|---:|---:|---:|---:|---:|',...filas,''].join('\n');
console.log(informe);
const datos={corte,pesos,ligas:Object.fromEntries(Object.entries(ligas).map(([id,{n,base,ml}])=>[id,{n,base,ml}]))};
const salida='// Generado por laboratorio/ml/entrenar.mjs --guardar\nexport const ajuste='+JSON.stringify(datos,null,2)+';\n';
for(const [ruta,texto] of [['dist/pesos-ml.js',salida],['laboratorio/ml/resultados.md',informe]]){
  if(process.argv.includes('--guardar'))writeFileSync(ruta,texto);
  if(process.argv.includes('--check')&&readFileSync(ruta,'utf8')!==texto)throw Error('Regenerar '+ruta);
}
