// Node 24 admite estos tipos directamente, sin empaquetar el frontend.
import { readFileSync } from 'node:fs';

type Partido = [string, string, string, number, number, ...unknown[]];
function valido(p: unknown): p is Partido {
  if (!Array.isArray(p)) return false;
  const [fecha, local, visita, gl, gv] = p;
  return typeof fecha === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(fecha)
    && Number.isFinite(Date.parse(fecha)) && new Date(fecha).toISOString().startsWith(fecha)
    && [local, visita].every(t => typeof t === 'string' && t.trim())
    && local !== visita && [gl, gv].every(g => Number.isSafeInteger(g) && g >= 0);
}

const ids = new Set<string>();
let total = 0;
for (const nombre of ['ligas','competiciones','ligas-nuevas']) {
  const datos = JSON.parse(readFileSync(`dist/data/${nombre}.json`, 'utf8'));
  for (const {id, partidos} of datos) {
    if (typeof id !== 'string' || !/^[a-z0-9-]+$/.test(id) || ids.has(id)
        || !Array.isArray(partidos) || !partidos.length) throw Error('Catálogo inválido: '+id);
    ids.add(id);
    const vistos = new Set<string>();
    let anterior = '';
    for (const p of partidos) {
      const clave = JSON.stringify(p?.slice?.(0,3));
      if (!valido(p) || vistos.has(clave) || p[0] < anterior)
        throw Error(`${id}: revisa la fecha, duplicado o resultado en ${clave}`);
      vistos.add(clave);
      anterior = p[0];
      total++;
    }
  }
}
if (ids.size !== 18) throw Error('Se esperaban 18 competiciones');
console.log(ids.size, 'competiciones y', total, 'resultados validados');

// Produce el informe que lee la aplicación a partir de la tabla de R.
import {writeFileSync} from 'node:fs';
if (process.argv[2]) {
  const tabla: Record<string, number[]> = Object.create(null);
  for (const fila of readFileSync(process.argv[2], 'utf8').trim().split(/\r?\n/)) {
    const [id,...campos] = fila.trim().split(/\s+/);
    const valores = campos.map(Number);
    if ((!ids.has(id) && id!=='TOTAL') || tabla[id] || valores.length!==5 ||
        !Number.isSafeInteger(valores[0]) || valores[0]<1 ||
        valores.some((x,i)=>!Number.isFinite(x)||x<0||x>[total,100,2,1,1][i]))
      throw Error('Métricas inválidas en '+id);
    tabla[id]=valores;
  }
  if (!tabla.TOTAL || [...ids].reduce((s,id)=>s+tabla[id][0],0)!==tabla.TOTAL[0])
    throw Error('Muestra incompleta');
  writeFileSync('dist/data/rendimiento.json',JSON.stringify({desde:'2026-01-01',tabla},null,2)+'\n');
}
