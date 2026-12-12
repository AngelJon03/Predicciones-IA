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
