// WebView y Sites leen el mismo binario. Node lo abre desde el paquete local.
async function cargar(){
  const url=new URL('./core.wasm',import.meta.url);
  const bytes=url.protocol==='file:'&&typeof process!=='undefined'
    ?await (await import('node:fs/promises')).readFile(url)
    :await (await fetch(url)).arrayBuffer();
  return (await WebAssembly.instantiate(bytes)).instance.exports;
}
const core=await cargar().catch(()=>null);
const respaldo=core?null:await import('./respaldo.js');
export const motor=core?'rust':'transcrypt';
const copia=(ptr,n)=>Array.from(new Float64Array(core.memory.buffer,ptr,n));
export const reparto=core?t=>copia(core.reparto(t),32):respaldo.reparto;
export const tasa_goles=core?core.tasa_goles:respaldo.tasa_goles;
export const desde_tasas=core?(a,b)=>copia(core.desde_tasas(a,b),9):respaldo.desde_tasas;
export const analizar=core?(a,b,h,neutral=false)=>copia(core.analizar(...a,...b,...h,+neutral),9):respaldo.analizar;
