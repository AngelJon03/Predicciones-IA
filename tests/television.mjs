import test from 'node:test';
import assert from 'node:assert/strict';
import {programacion,buscarSenal,idYouTube} from '../dist/television.js';

const fecha=new Date('2026-12-13T01:00Z');
const p={fecha,h:{nombre:'Monterrey'},a:{nombre:'Guadalajara'},liga:{id:'liga-mx-femenil'}};
const ficha={__typename:'SportsEvent',name:'Monterrey (F) vs. Chivas (F)',badges:['FREE'],
  id:'transmission:matchid:2700864_MX',tournament:{__ref:'SportsTournament:MXF01'},
  playbackData:{kickoffDate:fecha.toISOString()}};
function leer(...lista){
  return programacion('<a href="/live/transmission-matchid-2700864_MX"></a><script id="__NEXT_DATA__" type="application/json">'+JSON.stringify({lista})+'</script>');
}
test('ViX empareja liga, ambos equipos, orden, fecha y región',()=>{
  const eventos=leer(ficha,{...ficha,id:'transmission:matchid:2700864LT'});
  assert.equal(eventos.length,1);
  assert.equal(buscarSenal(p,eventos).url,'https://vix.com/es-es/live/transmission-matchid-2700864_MX');
  assert.equal(buscarSenal(p,eventos).gratis,true);
  for(const cambio of [{h:p.a,a:p.h},{liga:{id:'liga-mx'}},{fecha:new Date(+fecha+86400000)}])
    assert.equal(buscarSenal({...p,...cambio},eventos),null);
  assert.equal(buscarSenal(p,leer(ficha,ficha)),null);
  assert.equal(buscarSenal(p,leer({...ficha,badges:['PREMIUM']})).gratis,false);
  assert.throws(()=>programacion('<html></html>'));
});
test('el reproductor acepta únicamente identificadores válidos de YouTube',()=>{
  for(const base of ['https://www.youtube.com/watch?v=','https://youtu.be/','https://youtube.com/live/'])
    assert.equal(idYouTube(base+'Abcd_123-xy'),'Abcd_123-xy');
  for(const url of ['https://youtube.com.ejemplo.net/watch?v=Abcd_123-xy','javascript:alert(1)','https://youtu.be/123','https://example.org/Abcd_123-xy'])
    assert.equal(idYouTube(url),null);
});
