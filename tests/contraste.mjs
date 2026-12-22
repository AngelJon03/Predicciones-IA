// Ejecutar con node --test tests/contraste.mjs. Datos sintéticos sin llamadas externas.
import test from 'node:test';
import assert from 'node:assert/strict';
import {corregir,crearContraste,recorrer,contraste} from '../dist/contraste.js';
import {desde_tasas} from '../dist/modelo/predicciones.js';
const dia='2025-01-01', base=desde_tasas(1,1);
test('Sede neutral y localía solo durante la estimación',()=>{
  const e=crearContraste();
  assert.equal(e.comparar('A','B',dia,base,true).esperado,.5);
  assert.ok(e.comparar('A','B',dia,base).esperado>.5);
  assert.deepEqual(e.comparar('A','B',dia,base).ratings,[1500,1500]);
});
test('La sorpresa vale más y la diferencia se reduce a la mitad en 365 días',()=>{
  const e=crearContraste();
  e.registrar([dia,'A','B',0,1],base);
  assert.deepEqual(e.comparar('A','B',dia,base).ratings,[1500,1500]);
  e.cerrar();
  const [a,b]=e.comparar('A','B',dia,base).ratings;
  assert.ok(b>1512&&a+b===3000);
  assert.equal(e.comparar('A','B','2026-01-01',base).ratings[1],1500+(b-1500)/2);
});
test('La jornada completa permanece oculta hasta la siguiente fecha',()=>{
  const muestras=[];
  recorrer({partidos:[[dia,'A','B',0,0],[dia,'C','D',1,0],['2025-01-02','A','D',2,2]]},
    (_p,_base,r)=>muestras.push(r.partidos));
  assert.deepEqual(muestras,[0,0,2]);
});
test('Dixon-Coles conserva masa y mueve 00 y 11 al mismo tiempo',()=>{
  const cambio=corregir(base,-.1);
  assert.ok(Math.abs(cambio.probs[1]-base[1]-.2*Math.exp(-2))<1e-10);
  assert.ok(Math.abs(cambio.ambos-base[8]-.1*Math.exp(-2))<1e-10);
  for(const rho of [-1,0,1])for(const tasas of [[8,8],[.08,8],[8,.08],[.08,.08]]){
    const {probs}=corregir(desde_tasas(...tasas),rho);
    assert.ok(probs.every(p=>p>=0&&p<=1));
    assert.ok(Math.abs(probs.reduce((a,b)=>a+b)-1)<1e-9);
  }
});
test('La caché distingue historiales y mantiene el pronóstico oficial',()=>{
  const liga={partidos:[]}, inicial=[...base];
  const leer=()=>contraste(liga,'A','B',dia,base);
  assert.equal(leer().partidos,0);
  liga.partidos.push(['2024-12-01','A','B',3,0]);
  assert.equal(leer().partidos,1);
  assert.deepEqual(leer().filas[0][1],inicial.slice(0,3));
  assert.deepEqual(base,inicial);
});
