import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {claveCruce,idClub,ultimosDelEquipo} from '../dist/historial.js';
import {calcular,inicial} from '../dist/partidos.js';
const json=r=>JSON.parse(readFileSync(new URL('../dist/data/'+r+'.json',import.meta.url)));
const ligas=json('competiciones');
const catalogo=['champions','nations','liga-mx-femenil','champions-femenil','liga-f'];

test('el catálogo separa las cinco competiciones por categoría e identidad',()=>{
  assert.deepEqual(ligas.map(l=>l.id),catalogo);
  assert.equal(new Set([...json('ligas'),...ligas].map(l=>l.id)).size,16);
  const hombres=ligas.find(l=>l.id==='champions'),mujeres=ligas.find(l=>l.id==='champions-femenil');
  assert.notEqual(idClub(hombres,'Barcelona'),idClub(mujeres,'Barcelona'));
  for(const l of ligas){
    const hist=json('h2h/'+l.id);
    assert.equal(Object.keys(hist.pares).length,l.equipos.length*(l.equipos.length-1)/2);
    for(const n of l.equipos){
      assert.ok(l.escudos[n]||l.logosRemotos[n]);
      const forma=ultimosDelEquipo(l,n);
      assert.ok(forma.length>0 && forma.length<=5);
      assert.ok(forma.every((r,i)=>r.slice(1,3).includes(n)&&r[0]<=l.hasta&&(!i||r[0]<=forma[i-1][0])));
    }
    for(const [k,rows] of Object.entries(hist.pares)){
      assert.ok(rows.length<=5);if(rows.length<5)assert.ok(hist.revision[k].estado);
      for(const [i,[d,h,v,gh,gv,t,fuente]] of rows.entries()){
        assert.ok(d<=hist.hasta && (!i||d<hist.pares[k][i-1][0]));
        assert.equal([h,v].sort((a,b)=>a-b).join('-'),k);
        assert.ok(Number.isInteger(gh)&&Number.isInteger(gv)&&gh>=0&&gv>=0&&t&&fuente);
      }
    }
  }
});
const ejemplos={
  champions:[['160','104','2026-11-25',2,2],['493','436','2026-11-25',0,1]],
  nations:[['476','18272','2026-11-17',3,0],['457','584','2026-11-17',1,0]],
  'liga-mx-femenil':[['22416','133984','2026-11-14',1,1],['21537','22414','2026-11-15',3,2]],
  'champions-femenil':[['19973','19256','2026-11-19',0,2],['20091','20835','2026-11-19',6,0]],
  'liga-f':[['131393','21425','2026-11-22',0,3],['20091','21372','2026-11-22',6,0]]
};
for(const l of ligas)test(l.nombre+' presenta la forma, el cara a cara y el pronóstico',()=>{
  const h2h=json('h2h/'+l.id);
  for(const [hi,vi,d,gh,gv] of ejemplos[l.id]){
    const h=l.equipos.find(n=>idClub(l,n)===hi),v=l.equipos.find(n=>idClub(l,n)===vi);
    if(l.hasta==='2026-11-29'){
      assert.ok(h && v);
      assert.ok(h2h.pares[claveCruce(l,h,v)].some(r=>r[0]===d&&r[1]===hi&&r[2]===vi&&r[3]===gh&&r[4]===gv));
      assert.equal(ultimosDelEquipo(l,h).length,5);assert.equal(ultimosDelEquipo(l,v).length,5);
      assert.ok(calcular(l,h,v,inicial()).pred.every(Number.isFinite));
    }
  }
});
