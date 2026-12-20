// Evaluación progresiva a 90 minutos del mismo motor que utiliza el navegador.
import {readFileSync} from 'node:fs';
import {crearFuerzas, clavePartido, perfil29} from './dist/fuerzas.js';
import {desde_tasas} from './dist/modelo/predicciones.js';

const competiciones = ['ligas','competiciones','ligas-nuevas'].flatMap(f =>
  JSON.parse(readFileSync(new URL('./dist/data/'+f+'.json',import.meta.url))));
const inicio = process.argv.slice(2).find(a=>a!=='--csv') || '2026-01-01';
const csv = process.argv.includes('--csv');
if(csv) console.log('liga,fecha,gl,gv,local,empate,visita,mediaL,mediaV,over,ambos');
const acumulado = () => ({n:0,perdida1X2:0,brier1X2:0,aciertos:0,brierMas25:0,brierAmbos:0,exacto:0});
function evaluar(s, pred, gl, gv) {
  const resultado = gl>gv ? 0 : gl===gv ? 1 : 2;
  s.n++;
  s.perdida1X2 -= Math.log(Math.max(1e-12,pred[resultado]));
  s.brier1X2 += pred.slice(0,3).reduce((v,p,i)=>v+(p-Number(i===resultado))**2,0);
  s.aciertos += Number(pred.slice(0,3).indexOf(Math.max(...pred.slice(0,3)))===resultado);
  s.brierAmbos += (pred[8]-Number(gl>0&&gv>0))**2;
  s.exacto += Number(pred[5]===gl&&pred[6]===gv);
  s.brierMas25 += (pred[7]-Number(gl+gv>2))**2;
}
const total = [acumulado(),acumulado()], informe = {};
const medias = s => Object.fromEntries(Object.entries(s).map(([k,v])=>[k,k==='n'?v:Number((v/s.n).toFixed(5))]));
for (const liga of competiciones) {
  const fuerzas = crearFuerzas(), legado = crearFuerzas(null,perfil29), sumas = [acumulado(),acumulado()];
  for (let i=0; i<liga.partidos.length;) {
    const fecha=liga.partidos[i][0];
    let fin=i+1;
    while(fin<liga.partidos.length && liga.partidos[fin][0]===fecha) fin++;
    const jornada=liga.partidos.slice(i,fin);
    if(fecha>=inicio) for(const [,h,v,gl,gv] of jornada) {
      const estimacion=fuerzas.estimar(h,v,fecha);
      const anterior=desde_tasas(...legado.estimar(h,v,fecha).goles);
      const nuevo=desde_tasas(...estimacion.goles);
      if(csv) console.log([liga.id,fecha,gl,gv,...nuevo.slice(0,5),...nuevo.slice(7,9)].join(','));
      [anterior,nuevo].forEach((p,k)=>{evaluar(sumas[k],p,gl,gv);evaluar(total[k],p,gl,gv);});
    }
    // Ambos perfiles conocen el mismo pasado y aprenden solo al cerrar la fecha.
    for(const p of jornada){
      const obs=liga.ocasiones?.[clavePartido(p)];
      fuerzas.actualizar(p,obs);
      legado.actualizar(p,obs);
    }

    i=fin;
  }
  informe[liga.id]=sumas.map(medias);
}
if(!csv) console.log(JSON.stringify({desde:inicio,hasta:competiciones.map(l=>l.hasta).sort().at(-1),orden:['2.9.0','3.0.0'],total:total.map(medias),competiciones:informe},null,2));
