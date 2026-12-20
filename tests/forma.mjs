import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {calcular,inicial} from '../dist/partidos.js';
import {crearFuerzas} from '../dist/fuerzas.js';

test('la aplicación completa se puede analizar antes de desplegar',()=>{
  execFileSync(process.execPath,['--check','dist/app.js']);
});

test('la comparación no altera el estado y aísla solo los últimos cinco resultados',()=>{
  const m=crearFuerzas();
  for(let i=1;i<=6;i++)m.actualizar(['2026-01-0'+i,'A','B',i===1?0:2,i===1?3:0],i===6?[3,1]:null);
  const fecha='2026-02-01';
  const antes=m.estimar('A','B',fecha);
  const [a,b]=m.comparar('A','B',fecha);
  assert.deepEqual([a.n,a.favor,a.contra,a.ocasiones],[5,10,0,1]);
  assert.deepEqual([b.n,b.favor,b.contra],[5,0,10]);
  assert.ok(a.goles[0]<antes.goles[0]&&b.goles[1]>antes.goles[1]);
  assert.deepEqual(m.estimar('A','B',fecha),antes);
});
test('sin historial no se inventa forma y una muestra corta indica su tamaño',()=>{
  const liga={hasta:'2026-01-02',partidos:[['2026-01-01','A','B',2,0]]};
  const r=calcular(liga,'A','C',inicial());
  const [a,b]=r.impacto();
  assert.equal(b,null);
  assert.equal(a.n,1);
  assert.equal(a.ocasiones,0);
  assert.ok(a.puntos>0);
  assert.ok(r.pred.slice(0,3).every(x=>x>0&&x<1));
});
test('la tabla publicada reproduce los pronósticos cronológicos por competición',()=>{
  const resultados=JSON.parse(execFileSync(process.execPath,['evaluar_modelo.mjs'],{encoding:'utf8'}));
  const {tabla}=JSON.parse(readFileSync('dist/data/rendimiento.json','utf8'));
  for(const [id,[n,acierto,brier,mas25,ambos]] of Object.entries(tabla)){
    const [,r]=id==='TOTAL'?resultados.total:resultados.competiciones[id];
    assert.deepEqual([n,brier,mas25,ambos],[r.n,r.brier1X2,r.brierMas25,r.brierAmbos]);
    assert.ok(Math.abs(acierto/100-r.aciertos)<0.000006);
  }
});

import {lecturaPrevia} from '../dist/partidos.js';
import {perfil29,perfil30} from '../dist/fuerzas.js';
test('El perfil 3.0 modera un único resultado aislado y conserva simetría neutral',()=>{
  const calcularPerfil=perfil=>{
    const m=crearFuerzas(null,perfil);
    m.actualizar(['2025-01-01','A','B',6,0]);
    const d='2025-01-02';
    const r=m.estimar('A','B',d,true);
    assert.deepEqual(r.goles,m.estimar('B','A',d,true).goles.reverse());
    return r.goles[0]-r.goles[1];
  };
  assert.ok(calcularPerfil(perfil30)>0);
  assert.ok(calcularPerfil(perfil30)<calcularPerfil(perfil29));
});
test('La lectura compara el mismo redondeo de la interfaz y distingue el escenario manual',()=>{
  const par=lecturaPrevia([.401,.399,.2],[0,12]);
  assert.equal(par.margen,0);
  assert.match(par.lider,/Sin ventaja/);
  assert.match(par.base,/Local 0/);
  const v=lecturaPrevia([.1,.35,.55],null);
  assert.equal(v.margen,20);
  assert.equal(v.comparacion,'Visita 55 % · Empate 35 %');
  assert.match(v.base,/manual/);
});
