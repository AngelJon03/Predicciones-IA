import test from 'node:test';
import assert from 'node:assert/strict';
import {desde_tasas} from '../dist/modelo/predicciones.js';
import {marcadorCentral} from '../dist/partidos.js';
import {informePicks} from '../dist/picks.js';

test('La mediana puede proyectar 3–0 sin ocultar la moda exacta ni forzar goleadas',()=>{
  const p=desde_tasas(2.9,.5);
  assert.deepEqual(marcadorCentral(p),[3,0]);
  assert.deepEqual(p.slice(5,7),[2,0]);
  assert.deepEqual(marcadorCentral(desde_tasas(1.1,1.3)),[1,1]);
});
test('Calcula la intersección real de las tres condiciones sin multiplicar probabilidades',()=>{
  const r=informePicks(desde_tasas(1.2,1.2),[],'A','B');
  assert.equal(r.combinacion,'Picks 1 + 2 + 3');
  // Menos de cuatro goles, visita anota y local no pierde: 1–1 y 2–1.
  const esperado=Math.exp(-2.4)*(1.2**2+1.2**3/2);
  assert.ok(Math.abs(esperado-r.conjunta)<1e-9);
  assert.ok(r.picks.every(p=>p.muestra==='Sin antecedentes comparables'));
});
test('Ninguna combinación suma una condición redundante y el pronóstico no muta',()=>{
  for(const x of [.08,.8,1.5,2.3,3.1,8])for(const y of [.08,1.1,1.7,3.2,8]){
    const p=Object.freeze(desde_tasas(x,y)),r=informePicks(p,[],'A','B');
    assert.equal(new Set(r.picks.map(t=>t.grupo)).size,3);
    assert.ok(r.picks.every(t=>t.p>0&&t.p<=1));
    if(r.conjunta!==null)for(const i of r.combinacion.match(/\d/g))assert.ok(r.conjunta<r.picks[i-1].p);
  }
});
test('Orienta los dos historiales, evita duplicar el cara a cara y excluye otra sede',()=>{
  const partidos=[['1','A','B',2,1],['2','C','B',2,0],['3','C','A',0,0]];
  const r=informePicks(desde_tasas(1.7,1.1),partidos,'A','B');
  assert.ok(r.picks.every(p=>p.muestra.includes('de 2 ')));
  assert.equal(r.combinacion.split('+').length,2);
});
test('Ida, semifinal y tabla generan escenarios diferenciados sin cambiar la base',()=>{
  const contexto={encuentro:{local:'1',ronda:'semi-finals',vuelta:true,ida:{equipos:['2','1'],goles:[2,0]}}};
  const leer=()=>informePicks(desde_tasas(1.5,.8),[],'A','B',{contexto,ids:['1','2']});
  assert.match(leer().notas.join(' '),/Semifinal.*A necesita ganar por 2/);
  contexto.encuentro={local:'1'};
  contexto.tabla=[{objetivo:{diferencia:2,pos:4}}];
  assert.match(leer().notas.at(-1),/2 puntos.*simulación/);
  contexto.encuentro.local='2';
  assert.equal(leer().notas.length,2);
});

test('Forma por sede ordena, invierte al visitante y separa ausencias de ceros',()=>{
  const filas=[['1','A','B',2,0],['2','B','A',4,1],['3','A','C',0,0],['4','C','B',0,1],['5','A','B',null,3]];
  const leer=o=>informePicks(desde_tasas(1,1),filas,'A','B',o).sedes;
  const [h,v]=leer();
  assert.deepEqual(h.serie,['E','G']);
  assert.deepEqual(v.serie,['G','P']);
  assert.match(v.detalle,/3 de 6 puntos · 1 a favor y 2 en contra/);
  assert.deepEqual(leer({neutral:true}),[]);
  assert.deepEqual(leer({manual:true}),[]);
});

test('Rangos cubren toda la masa y separan el total de cada ataque',()=>{
  for(const [x,y] of [[0,0],[1,1],[.1,5],[8,8]]){
    const {rangos}=informePicks(desde_tasas(x,y),[],'A','B');
    for(const fila of rangos){
      assert.equal(fila.valores.length,fila.lineas.length);
      assert.equal(fila.valores.reduce((a,b)=>a+b),100);
      assert.ok(fila.valores.every(v=>v>=0));
    }
    const t=x+y;
    assert.ok(Math.abs(rangos[0].valores[0]-100*Math.exp(-t)*(1+t))<1);
    assert.ok(Math.abs(rangos[2].valores[0]-100*Math.exp(-y))<1);
  }
});

test('Explica con un marcador compatible y un contraejemplo por cada condición',()=>{
  const r=informePicks(desde_tasas(1.2,1.2),[],'A','B');
  assert.match(r.explicacion[0],/1–1/);
  assert.equal(r.explicacion.length,4);
  const falla=r.explicacion.slice(1);
  for(const [i,linea] of falla.entries()){
    const [h,v]=linea.split(' ')[0].split('–').map(Number);
    const pasan=r.picks.map(p=>p.grupo==='Total'?h+v<4:p.grupo==='Resultado'?h>=v:v>=1);
    assert.equal(pasan.filter(Boolean).length,2);
    assert.equal(pasan[i],false);
  }
});
