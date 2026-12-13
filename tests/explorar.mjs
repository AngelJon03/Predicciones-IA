import test from 'node:test';
import assert from 'node:assert/strict';
import {indiceCatalogo,coincidencias} from '../dist/explorar.js';

const indice=indiceCatalogo([
  {nombre:'Liga MX',equipos:['Club America','Guadalajara']},
  {nombre:'Liga MX Femenil',equipos:['América']}
]);
test('búsqueda por alias, acentos y competición',()=>{
  assert.equal(coincidencias(indice,'chivas')[0].equipo,'Guadalajara');
  assert.equal(coincidencias(indice,'AMÉRICA').length,2);
  assert.equal(coincidencias(indice,'america femenil').length,1);
  assert.deepEqual(coincidencias(indice,'zzz'),[]);
  assert.equal(coincidencias(indice,'').length,2);
});
