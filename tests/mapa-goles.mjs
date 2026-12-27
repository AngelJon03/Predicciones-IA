import test from 'node:test';
import assert from 'node:assert/strict';
import {mapaGoles,formatoMapa} from '../dist/mapa-goles.js';
import {lecturaMapa} from '../dist/lectura-mapa.js';
import {desde_tasas,reparto} from '../dist/modelo/predicciones.js';
import {referencia} from '../dist/referencia-mapa.js';
const cerca=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,a+' vs '+b);
const pred=desde_tasas(1.7,1.1);
test('Las 20 selecciones conservan el 1X2 y los complementos',()=>{
  for(const p of [pred,desde_tasas(.15,6),desde_tasas(5,5)]){
    const {grupos}=mapaGoles(p,[],'A','B');
    grupos.forEach((fila,i)=>{
      cerca(fila[0].p,i?p[i-1]:1);
      cerca(fila[1].p+fila[2].p,fila[0].p);
      cerca(fila[3].p+fila[4].p,fila[0].p);
      for(const g of fila)cerca(g.celdas.reduce((s,x)=>s+x,0),g.p);
    });
  }
});
test('5+ conserva la diferencia real y el filtro conjunto',()=>{
  const {grupos:g}=mapaGoles(pred,[],'A','B');
  const a=reparto(pred[3]),b=reparto(pred[4]);
  cerca(g[2][0].celdas[35],a.slice(5).reduce((s,x,i)=>s+x*b[i+5],0));
  cerca(g[1][3].celdas[13],a[2]*b[1]);
  assert.ok(g[1][3].celdas[35]>0);
  assert.equal(g[1][3].celdas[12],0);
  assert.equal(formatoMapa(.0002),'<0,1%');
});
test('Sede, orientación, ceros, ausencia y selección de cinco',()=>{
  const filas=[['','A','B',1,0],...Array(5).fill(['','A','C',0,0]),['','B','C',3,1],['','A','B',null,1]];
  const m=mapaGoles(pred,filas,'A','B');
  assert.deepEqual(m.muestras,[5,1]);
  assert.deepEqual(m.grupos[2][2].forma,[5,0]);
  const n=mapaGoles(pred,filas,'A','B',true);
  assert.deepEqual(n.grupos[3][3].forma,[0,1]);
});
test('Referencia excluida si el encuentro precede al corte o falta la fecha',()=>{
  for(const f of ['2026-11-30',null,'2026-12-01']){
    const m=lecturaMapa(pred,[],'A','B',false,f);
    assert.equal(m.grupos[1][2].historia.length,f===referencia.corte?2:0);
    assert.equal(m.grupos[0][0].historia.length,0);
  }
  for(const [i,fila] of referencia.grupos.entries())for(const [j,bins] of fila.entries()){
    if(i||j)assert.equal(bins.reduce((s,b)=>s+b[0],0),referencia.partidos);
  }
});
