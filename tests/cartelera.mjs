import test from 'node:test';
import assert from 'node:assert/strict';
import {coincide} from '../dist/cartelera.js';

const p={liga:{id:'mx'},h:{id:'1',catalogo:'Guadalajara'},a:{id:'2',catalogo:'Monterrey'}};
test('combina torneo, alias y favoritos de cualquiera de los dos lados',()=>{
  for(const id of ['1','2']){
    const favoritos=new Map([[id,'Club']]);
    assert.ok(coincide(p,'mx',' CHÍVAS ',favoritos));
    assert.ok(coincide(p,'','Rayados',favoritos));
    assert.ok(!coincide(p,'esp','',favoritos));
  }
  assert.ok(!coincide(p,'','',new Map([['3','Monterrey']])));
});
test('admite equipos sin correspondencia en el catálogo',()=>{
  assert.ok(coincide({...p,h:{id:'4',nombre:'León'}},'','leon'));
});

test('Busca ambos rivales en cualquier orden y distingue competición sin perder favoritos',()=>{
  const juego={...p,liga:{id:'mx',nombre:'Liga MX Femenil',pais:'México'}};
  assert.ok(coincide(juego,'mx','RAYADOS vs. chívas',new Map([['1','Club']])));
  assert.ok(coincide(juego,'','mexico   femenil monterrey'));
  assert.ok(!coincide(juego,'','chivas pachuca'));
  assert.ok(!coincide(juego,'otra','chivas rayados'));
});
