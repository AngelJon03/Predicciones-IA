import {validar,publicarPrevia} from '../dist/validacion.js';
import {registros,completar,aprender} from '../dist/archivo-oficial.js';
// Solo registra datos deportivos públicos. Se ejecuta antes del inicio de los eventos.
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {crearFuenteJornada} from '../dist/jornada.js';
import {registrar,clave,valido} from '../dist/veredicto.js';

const archivo=process.argv[2];
if(!archivo)throw Error('Indica el archivo de pronósticos');
const leer=f=>JSON.parse(readFileSync('dist/data/'+f+'.json','utf8'));
const ligas=['ligas','competiciones','ligas-nuevas'].flatMap(leer);
const extras=Object.assign({},...['estadisticas','estadisticas-competiciones','estadisticas-nuevas'].map(leer));
const libro=existsSync(archivo)?JSON.parse(readFileSync(archivo,'utf8')):{};
const ejecutar=promisify(execFile);
globalThis.fetch=async url=>{
  if(new URL(url).origin!=='https://site.api.espn.com')throw Error('Proveedor desconocido');
  const {stdout}=await ejecutar('curl',['--fail','--silent','--show-error','--compressed','--max-time','25','--retry','1',url],{maxBuffer:32*1024*1024});
  return Response.json(JSON.parse(stdout));
};
const ahora=new Date();
const {datos,fallos}=await crearFuenteJornada()(ligas,ahora,new AbortController().signal,{diasFuturos:5,agenda:true,historial:true,diasArchivo:35});
const version=JSON.parse(readFileSync('packages/modelo/package.json')).version;
let cierres=0;
for(const p of datos)if(completar(libro,p,Date.now()))cierres++;
const filas=registros(libro);
let nuevos=0;
for(const p of datos){
  if(valido(libro[clave(p)],p))continue;
  const r=registrar(p,Date.now(),extras);
  if(r){
    // Una reprogramación conserva la previa original en el historial de Git y en la entrada nueva.
    const anterior=libro[r.clave];
    if(anterior?.final90)continue;
    if(anterior)r.reprogramadas=[...(anterior.reprogramadas||[]),{inicio:anterior.inicio,creado:anterior.creado,pred:anterior.pred}];
    const control=validar(filas,r.clave.split(':')[0],r.creado);
    libro[r.clave]={...publicarPrevia(r,aprender(filas,r),control),version,equipos:[p.h.nombre,p.a.nombre]};
    nuevos++;
  }
}
console.log('Finales verificados',cierres,'· Registros nuevos',nuevos,'· Total',Object.keys(libro).length,'· Sin cobertura',fallos);
if(fallos.length===ligas.length&&!datos.length)throw Error('ESPN no respondió');
writeFileSync(archivo,JSON.stringify(libro)+'\n');
