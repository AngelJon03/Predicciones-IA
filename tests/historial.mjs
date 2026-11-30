import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {claveCruce, crearHistorial, ultimosDelEquipo} from '../dist/historial.js';

const datos = ruta => JSON.parse(readFileSync(new URL('../dist/data/'+ruta,import.meta.url)));
const ligas = datos('ligas.json');

test('cada pareja seleccionable se comprueba en ambas sedes y conserva su propia forma',()=>{
  for (const l of ligas) {
    const archivo=datos('h2h/'+l.id+'.json');
    assert.equal(Object.keys(archivo.pares).length,l.equipos.length*(l.equipos.length-1)/2);
    for (const [i,h] of l.equipos.entries()) {
      const forma=ultimosDelEquipo(l,h);
      assert.equal(forma.length,5);
      assert.ok(forma.every(row=>row.slice(1,3).includes(h)));
      for (const v of l.equipos.slice(i+1)) {
        const key=claveCruce(l,h,v);
        assert.equal(claveCruce(l,v,h),key);
        const filas=archivo.pares[key];
        assert.ok(Array.isArray(filas) && filas.length<=5);
        if (filas.length<5) assert.ok(['insuficientes','parcial','sin_datos'].includes(archivo.revision[key].estado));
        for (const grupo of [filas,archivo.oficiales[key] || []]) {
          for (const [n,row] of grupo.entries()) {
            const [d,home,away,gh,gv]=row;
            assert.ok(d<=archivo.hasta && (!n || d<grupo[n-1][0]));
            assert.deepEqual([home,away].sort((a,b)=>Number(a)-Number(b)),key.split('-'));
            assert.ok(Number.isInteger(gh)&&Number.isInteger(gv)&&gh>=0&&gv>=0);
          }
        }
        assert.ok((archivo.oficiales[key]||[]).every(row=>row[5]!=='Amistoso'));
      }
    }
  }
});

test('el Deportivo–Barcelona de la previa del 29/11/2026 tiene los cinco antecedentes documentados',()=>{
  const archivo=datos('h2h/laliga.json');
  if (archivo.hasta==='2026-11-28') assert.deepEqual(archivo.pares['83-90'].map(r=>r.slice(0,5)),[
    ['2018-04-29','90','83',2,4],['2017-12-17','83','90',4,0],['2017-03-12','90','83',2,1],
    ['2016-10-15','83','90',4,0],['2016-04-20','90','83',0,8]
  ]);
});

test('un fallo de red se puede reintentar y las consultas de una liga se comparten',async()=>{
  let llamadas=0;
  const consultar=crearHistorial(async()=>++llamadas===1?{ok:false}:Response.json({hasta:'2026-11-28',pares:{}}));
  const liga={id:'prueba'};
  await assert.rejects(consultar(liga));
  const a=consultar(liga),b=consultar(liga);
  assert.equal(a,b);await a;assert.equal(llamadas,2);
});
