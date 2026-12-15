import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resumenPrevio,mercadosPrevios} from '../dist/resumen-previo.js';
import {calcular,inicial} from '../dist/partidos.js';

test('La opción se lee junto a su probabilidad, sin preferencia si se redondea a 50',()=>{
  const datos=mercadosPrevios({7:0.29,8:0.41});
  assert.deepEqual(datos,[{texto:'Menos de 2.5 goles',valor:'71.0 %'},{texto:'Ambos anotan · No',valor:'59.0 %'}]);
  assert.match(mercadosPrevios({7:0.8,8:0.50001})[1].texto,/Sin favorito/);
});
for(const f of ['ligas','ligas-nuevas','competiciones']){
  for(const l of JSON.parse(readFileSync(new URL('../dist/data/'+f+'.json',import.meta.url)))){
    test(l.nombre,()=>{
      const [h,a]=l.equipos;
      const p={h:{catalogo:h},a:{catalogo:a},fecha:'2026-12-17T18:00:00.000Z'};
      const r=resumenPrevio(l,p);
      assert.deepEqual(r.pred,calcular(l,h,a,inicial(),p.fecha).pred);
      assert.equal(r.porcentajes.reduce((a,b)=>a+b),100);
      for(const serie of r.forma)assert.match(serie,/^[VED]{0,5}$/);
      assert.equal(resumenPrevio(l,{...p,h:{}}),null);
    });
  }
}
