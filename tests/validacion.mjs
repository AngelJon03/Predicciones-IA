import test from 'node:test';
import assert from 'node:assert/strict';
import {validar,publicarPrevia,referencia} from '../dist/validacion.js';
import {balance,registros} from '../dist/archivo-oficial.js';

// Datos sintéticos. Una ventaja deliberadamente clara permite probar la
// activación sin atribuir mejoras a partidos reales pendientes de verificación.
const dia=86400000,corte=200*dia;
const pred=[.4,.3,.3,1,1,1,1,.5,.5];
const ensayo={p:[.5,.25,.25,.6,.6],origen:'Liga',n:35};
const muestra=Array.from({length:60},(_,i)=>({liga:'a',clave:'a:'+i+':1:2',
  creado:dia,inicio:(10+i)*dia,confirmado:(11+i)*dia,final:true,final90:[2,1],pred,ensayo}));
const comprobar=filas=>validar(filas,'a',corte);
test('La mejora estable promueve solo cinco mercados y conserva original y tasas',()=>{
  const v=comprobar(muestra);
  assert.ok(v.activo);
  const r=publicarPrevia({pred},ensayo,v);
  assert.deepEqual(r.pred,[.5,.25,.25,1,1,1,1,.6,.6]);
  assert.deepEqual(referencia(r),pred);
  assert.equal(comprobar(muestra.map(x=>({...x,...r}))).activo,true);
  assert.equal(publicarPrevia({pred},{...ensayo,origen:'Global'},v).pred,pred);
});
test('Excluye cierres simultáneos o posteriores y no mezcla alcances',()=>{
  for(const cambio of [{confirmado:corte},{confirmado:corte+1},{liga:'b'},{final:false},{ensayo:null},
    {ensayo:{...ensayo,origen:'Global'}},{ensayo:{...ensayo,p:[1,1,0,0,0]}}]){
    const v=comprobar([{...muestra[0],...cambio},...muestra.slice(1)]);
    assert.equal(v.n,59);
    assert.equal(v.activo,false);
  }
});
test('Se desactiva ante concentración temporal, empeoramiento o cambio de tendencia',()=>{
  assert.equal(comprobar(muestra.map(x=>({...x,inicio:dia*2}))).activo,false);
  assert.equal(comprobar(muestra.map(x=>({...x,final90:[3,0]}))).motivo,'Retroceso en un mercado');
  assert.equal(comprobar(muestra.map((x,i)=>i<30?x:{...x,ensayo:{...ensayo,p:[.4,.3,.3,.5,.5]}})).motivo,'Mejora irregular');
  assert.equal(comprobar(muestra.map(x=>({...x,ensayo:{...ensayo,p:[.4001,.2999,.3,.5001,.5001]}}))).motivo,'Ventaja insuficiente');
});
test('El control global utiliza solo ensayos globales y un máximo de 120',()=>{
  const global=Array.from({length:130},(_,i)=>({...muestra[i%60],clave:'b:'+i+':1:2',liga:'b',ensayo:{...ensayo,origen:'Global'}}));
  assert.equal(comprobar(global).n,120);
  assert.equal(comprobar(global).activo,true);
});
test('Los filtros históricos no alteran la decisión y un registro dañado queda fuera',()=>{
  const datos=registros(Object.fromEntries(muestra.map(x=>[x.clave,x])));
  const prox=publicarPrevia({...muestra[0],final:false,inicio:corte+dia},ensayo,comprobar(datos));
  const b=balance([...datos,prox],'a',7,corte);
  assert.equal(b.lista.length,0);
  assert.ok(b.validacion[0].activo);
  assert.equal(b.proximas[0].ajuste,'Ajustado');
  assert.equal(registros({[prox.clave]:{...prox,sinAjuste:[]}}).length,0);
});
