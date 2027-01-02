// Casos sintéticos. Ejecutar con Node 24 desde la raíz.
import test from 'node:test';
import assert from 'node:assert/strict';
import {alcanza,evolucion,iniciativa} from '../dist/lectura-vivo.js';
import {proyectar} from '../dist/pulso.js';
import {desde_tasas} from '../dist/modelo/predicciones.js';
const p={liga:'premier',id:'7',fecha:'2026-12-01',fase:'juego',reloj:'62',corre:true,h:{id:'1',marcador:1},a:{id:'2',marcador:0}};
const pred=desde_tasas(1.4,1.2);
test('La reflexión coincide con enumerar todos los órdenes hasta ocho goles',()=>{
  function caminos(a,b,d){
    if(!d)return 1;
    if(!a)return 0;
    return (a*caminos(a-1,b,d-1)+(b?b*caminos(a,b-1,d+1):0))/(a+b);
  }
  for(let a=0;a<=8;a++)for(let b=0;a+b<=8;b++)for(let d=1;d<5;d++)
    assert.ok(Math.abs(alcanza(d,a,b)-caminos(a,b,d))<1e-12);
});
test('El empate transitorio incluye las remontadas y los empates finales',()=>{
  const d=proyectar(p,pred).desenlace;
  assert.match(d.titulo,/visita/);
  const [igualar,empatar,ganar,salvar]=d.filas.map(f=>parseFloat(f[1].replace(',','.')));
  assert.ok(igualar>salvar&&Math.abs(empatar+ganar-salvar)<.11);
  const sim=proyectar({...p,h:p.a,a:p.h},desde_tasas(1.2,1.4)).desenlace;
  assert.deepEqual(sim.filas.slice(0,4),d.filas.slice(0,4));
});
test('No proyectar más allá de 90, sin datos, con penales o con información vieja',()=>{
  for(const x of [{reloj:'90+1'},{vigente:false},{h:{marcador:null}},{a:{marcador:'1',penales:0}}])
    assert.equal(proyectar({...p,...x},pred),null);
  const d=proyectar({...p,reloj:'89:59'},pred).desenlace;
  assert.match(d.filas.at(-3)[0],/Hasta el 90/);
  assert.equal(proyectar({...p,h:p.a},pred).desenlace.titulo,'Partido empatado');
});
test('Sesión acotada, sin duplicar minuto, sin extrapolar intervalos ni mezclar rivales',()=>{
  let historia=null;
  for(let i=10;i<=70;i+=5)historia=evolucion(historia,p,proyectar({...p,reloj:String(i)},pred));
  assert.equal(historia.puntos.length,6);
  historia=evolucion(historia,p,proyectar({...p,reloj:'70',a:{marcador:1}},pred));
  assert.equal(historia.puntos.at(-1).marcador,'1–1');
  assert.equal(historia.puntos.length,6);
  assert.equal(evolucion(historia,{...p,id:'8'},proyectar(p,pred)).puntos.length,1);
});
test('Actividad publicada usa solo bloques completos y nunca inventa dominio',()=>{
  const datos=[[2,0],[0,3],[9,0]];
  assert.equal(iniciativa(datos,9),null);
  assert.match(iniciativa(datos,14).titulo,/Cambio.*visita/);
  assert.match(iniciativa(datos,15).titulo,/Cambio.*local/);
  assert.equal(iniciativa([[0,0],[0,0]],10),null);
});

test('Metas al 90 distinguen 0–0, gol pendiente, intercambio de sedes y línea cumplida',()=>{
  const metas=(h,a)=>proyectar({...p,reloj:'45',h:{marcador:h},a:{marcador:a}},desde_tasas(2,2)).desenlace.filas.slice(-5,-3);
  assert.deepEqual(metas(0,0),[['Faltan goles de ambos','40,0 %'],['Más de 2.5 · faltan 3','32,3 %']]);
  assert.deepEqual(metas(2,0),[['Falta gol visitante','63,2 %'],['Más de 2.5 · falta 1','86,5 %']]);
  assert.equal(metas(0,1)[0][0],'Falta gol local');
  assert.deepEqual(metas(1,2).map(f=>f[1]),['Cumplido','Cumplido']);
});
