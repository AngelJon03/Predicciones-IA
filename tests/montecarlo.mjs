// Node 24. Escenarios sintéticos sin red.
import test from 'node:test';
import assert from 'node:assert/strict';
import {simularPartido} from '../dist/montecarlo.js';
import {desde_tasas} from '../dist/modelo/predicciones.js';
const suma=arr=>arr.reduce((a,b)=>a+b,0);
const ids=['1','2'],pred=desde_tasas(1.7,1.1);
const encuentro={estado:'pre',local:'1'};
test('Conserva masa, 1X2, goles y repetibilidad sin tocar el pronóstico',()=>{
  for(const [a,b] of [[.08,.08],[1.7,1.1],[2.4,3.7],[8,8],[.1,7]]){
    const p=desde_tasas(a,b),copia=[...p],m=simularPartido(p);
    assert.deepEqual(p,copia);
    assert.deepEqual(m,simularPartido(p));
    for(const e of m.escenarios){
      assert.equal(suma(e.signos),m.n);
      assert.equal(suma(e.totales),m.n);
    }
    m.escenarios[0].signos.forEach((n,i)=>assert.ok(Math.abs(n/m.n-p[i])<.015));
    assert.ok(Math.abs(suma(m.escenarios[0].totales.slice(3))/m.n-p[7])<.015);
  }
});
test('Los escenarios usan sorteos emparejados y respetan el tope',()=>{
  const [a,b,c]=simularPartido(pred).escenarios;
  assert.ok(b.signos[0]>a.signos[0]&&c.signos[2]>a.signos[2]);
  const max=simularPartido(desde_tasas(8,8)).escenarios;
  assert.deepEqual(max[0].signos,max[1].signos);
});
test('Vuelta orientada por ID, empate global sin adjudicar pase',()=>{
  const sim=ida=>simularPartido(pred,{encuentro:{...encuentro,vuelta:true,ida}},ids).escenarios[0];
  const a=sim({equipos:['2','1'],goles:[2,0]});
  assert.equal(suma(a.global),20000);
  assert.ok(a.global[0]<a.signos[0]);
  assert.deepEqual(a.global,sim({equipos:ids,goles:[0,2]}).global);
  assert.deepEqual(a.signos,sim({equipos:ids,goles:[0,0]}).global);
  assert.equal(suma(sim({equipos:['3','1'],goles:[2,1]}).global),0);
  assert.match(sim(null).filas.at(-1)[0],/sin verificar/);
});
test('Puntos y objetivo solo para equipos identificados y partido previo',()=>{
  const tabla=[{id:'1',pts:0,objetivo:{diferencia:1}},{id:'2',pts:21,objetivo:{diferencia:4}}];
  const filas=e=>simularPartido(pred,{encuentro:e,tabla},ids).escenarios[0].filas;
  assert.ok(filas(encuentro).some(([t])=>t.includes('0 pts actuales')));
  assert.equal(filas(encuentro).filter(([t])=>t.includes('alcanzar')).length,1);
  for(const cambios of [{local:'2'},{estado:'in'},{ronda:'semi-finals'}])
    assert.equal(filas({...encuentro,...cambios}).length,4);
});
