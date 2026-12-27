// Pruebas sintéticas. No requieren red ni alterar el catálogo.
import test from 'node:test';
import assert from 'node:assert/strict';
import {crearDiagnostico} from '../dist/diagnostico.js';
import {contraste} from '../dist/contraste.js';
import {desde_tasas} from '../dist/modelo/predicciones.js';
const p=desde_tasas(1,1);
function jornada(d,fecha,n,a,b){
  for(let i=0;i<n;i++)d.registrar(fecha,a,b,p);
  d.cerrar();
}
test('Un día completo no se usa para su propio aprendizaje',()=>{
  const d=crearDiagnostico();
  jornada(d,'2026-06-20',29,1,0);
  jornada(d,'2026-07-01',3,2,2);
  assert.equal(d.informe(p),null);
  d.registrar('2026-07-02',0,0,p);
  assert.equal(d.prueba.n,0);
  d.cerrar();
  assert.equal(d.prueba.n,1);
  assert.deepEqual(d.prueba.real,[0,1,0,0,0]);
  assert.ok(d.informe(p).balance.every(t=>t==='Faltan partidos'));
});
test('La corrección aprende empates y no altera la base',()=>{
  const d=crearDiagnostico(),original=[...p];
  jornada(d,'2026-03-01',100,0,0);
  jornada(d,'2026-07-02',35,0,0);
  jornada(d,'2026-10-01',35,0,0);
  const r=d.informe(p);
  assert.ok(r.balance.every(t=>t==='Mejora en ambos periodos'));
  assert.ok(parseFloat(r.filas[1].ensayo)>parseFloat(r.filas[1].partido));
  assert.deepEqual(p,original);
  assert.deepEqual(d.tramos.map(t=>t.n),[35,35]);
});
test('Un cambio de tendencia impide declarar una mejora estable',()=>{
  const d=crearDiagnostico();
  jornada(d,'2026-04-01',100,1,0);
  jornada(d,'2026-07-02',50,1,0);
  jornada(d,'2026-11-01',30,0,4);
  assert.notEqual(d.informe(p).balance[0],'Mejora en ambos periodos');
});
test('Datos ausentes, negativos y anteriores a 2026 no influyen',()=>{
  const d=crearDiagnostico();
  jornada(d,'2025-08-01',200,1,0);
  jornada(d,'2026-07-01',100,null,0);
  jornada(d,'2026-07-02',100,-1,1);
  jornada(d,'2026-07-03',1,1,1);
  assert.equal(d.prueba.n,0);
});
test('La ficha histórica excluye la jornada actual, el futuro y la sede neutral',()=>{
  const partidos=Array.from({length:30},(_,i)=>['2026-04-01','A'+i,'B'+i,0,0]);
  partidos.push(['2026-07-02','A','B',0,2],['2026-07-03','A','B',4,4],['2026-08-01','B','A',1,0]);
  const leer=neutral=>contraste({partidos},'A','B','2026-07-03',p,neutral);
  assert.equal(leer(false).diagnostico.n,1);
  assert.equal(leer(true).diagnostico,null);
  assert.deepEqual(leer(false).filas[0][1],p.slice(0,3));
});
