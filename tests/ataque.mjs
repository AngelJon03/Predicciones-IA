import test from 'node:test';
import assert from 'node:assert/strict';
import {desglose} from '../dist/escenarios.js';
import {desde_tasas,reparto} from '../dist/modelo/predicciones.js';

const calcular=(x,y,filas=[])=>desglose(desde_tasas(x,y),filas,'L','V');
for(const [x,y] of [[.08,.08],[1.8,.65],[.7,3.8],[8,8]]){
  test('Goleadas, cobertura mínima y simetría '+x+' / '+y,()=>{
    const datos=calcular(x,y),[a,b]=datos.ataque;
    const s=reparto(x),t=reparto(y);
    const masa=s.reduce((sum,p,i)=>sum+p*t.slice(0,Math.max(0,i-2)).reduce((u,v)=>u+v,0),0);
    assert.ok(Math.abs(masa-a.filas[3][1])<1e-10);
    assert.ok(Math.abs(calcular(y,x).ataque[0].filas[3][1]-b.filas[3][1])<1e-10);
    const [dos,tres,cuatro,gana]=a.filas.map(f=>f[1]);
    assert.ok(dos>=tres&&tres>=cuatro&&tres>=gana-1e-10);
    assert.ok(a.rango.masa>=.8);
    for(let j=0;j<s.length;j++)assert.ok(s.slice(j,j+a.rango.ancho).reduce((u,v)=>u+v,0)<.8);
    assert.ok(a.ejemplo.p<=gana);
    assert.ok(datos.resumen[1][1]>=datos.resumen[0][1]);
    assert.ok(Math.abs(datos.resumen[2][1]-datos.marcadores.slice(0,3).reduce((u,f)=>u+f[1],0))<1e-12);
  });
}
test('El historial distingue ceros y ausencias, invierte la sede y limita la muestra',()=>{
  const filas=[[0,'L','B',7,0],...Array(9).fill([1,'B','L',1,0]),[2,'V','L',0,3],[3,'L','V',null,5]];
  const [a,b]=calcular(2,1,filas).ataque;
  assert.deepEqual(a.historia.map(f=>f[1]),['1/10','1/1']);
  assert.deepEqual(b.historia.map(f=>f[1]),['0/1','0/10']);
  assert.equal(calcular(2,1).ataque[0].historia[0][1],'Sin datos');
});
