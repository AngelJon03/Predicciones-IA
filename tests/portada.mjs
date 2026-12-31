import test from 'node:test';
import assert from 'node:assert/strict';
import {torneoMX,vigenteMX,eventoMX} from '../dist/temporada.js';
import {destacados} from '../dist/portada.js';
import {normalizarPartido} from '../dist/jornada.js';

test('Liga MX usa la medianoche de Ciudad de México, incluso en UTC',()=>{
  for(const [d,t] of [['2027-01-01T05:59Z','Apertura'],['2027-01-01T06:00Z','Clausura'],
    ['2027-07-01T05:59Z','Clausura'],['2027-07-01T06:00Z','Apertura']])assert.equal(torneoMX(d),t);
  assert.equal(vigenteMX(new Date('2026-12-20')),'Clausura');
  assert.equal(eventoMX({date:'2027-01-10',season:{slug:'torneo-clausura'}}),true);
});
test('El cierre cambia el menú y conserva la final en el semestre jugado',()=>{
  const fecha=new Date('2027-05-31T06:00Z');
  const e={date:'2027-05-31T03:00Z',season:{slug:'clausura---finals'},id:1,competitions:[
    {leg:{value:1},status:{type:{completed:true,state:'post'}},competitors:['home','away'].map((homeAway,id)=>({homeAway,team:{id:String(id+1)},score:0}))}]};
  assert.equal(vigenteMX(fecha,[e]),'Clausura');
  e.competitions[0].leg.value=2;
  assert.equal(vigenteMX(fecha,[e]),'Apertura');
  assert.equal(normalizarPartido(e,{id:'liga-mx',equipos:[]},fecha,'1').liga.nombre,'Liga MX · Clausura');
});
test('Portada conserva ceros, excluye partidos en juego y ordena por fecha sin intercalar ligas',()=>{
  const hoy=new Date(2027,0,4,12);
  const lado={catalogo:'club',marcador:'0'};
  const p=(id,d,liga='mx',fase='final')=>({id,fecha:new Date(2027,0,d,11),liga:{id:liga},fase,h:lado,a:lado});
  assert.deepEqual(destacados([p(1,4),p(2,3),p(3,2,'es'),p(4,1),p(5,4,'es','juego'),p(6,5)],hoy).map(p=>p.id),[1,2,3,4]);
});

test('Un club anterior conserva su nombre sin crearle equivalencia',()=>{
  const fecha=new Date();
  const lado={nombre:'Mazatlán FC',marcador:'0'};
  const p={fecha,fase:'final',liga:{id:'liga-mx'},h:lado,a:{nombre:'León',marcador:'1'}};
  assert.equal(destacados([p],fecha)[0].h.nombre,'Mazatlán FC');
  assert.equal(lado.catalogo,undefined);
});

test('13 finales únicos como máximo, sin marcadores ausentes ni archivo antiguo',()=>{
  const hoy=new Date('2026-12-31T15:00Z');
  const lado={nombre:'Equipo',marcador:'0'};
  const p=i=>({id:i,fecha:new Date(+hoy-i*3600000),liga:{id:'premier'},fase:'final',h:lado,a:lado});
  assert.deepEqual(destacados([p(1),p(1),p(169),p(-1),{...p(2),a:{nombre:'Otro',marcador:null}}],hoy).map(p=>p.id),[1]);
  assert.deepEqual(destacados(Array.from({length:20},(_,i)=>p(20-i)),hoy).map(p=>p.id),Array.from({length:13},(_,i)=>i+1));
});

import {readFileSync,existsSync} from 'node:fs';
import {logoLiga} from '../dist/logos-ligas.js';

test('Los distintivos corresponden al catálogo y las competiciones UEFA no reciben bandera nacional',()=>{
  for(const archivo of ['ligas','ligas-nuevas','competiciones']){
    for(const l of JSON.parse(readFileSync(new URL('../dist/data/'+archivo+'.json',import.meta.url),'utf8'))){
      const marca=logoLiga(l.id);
      assert.ok(marca.includes('assets/ligas/'+l.id+'.webp'));
      if(l.bandera){
        const ruta='assets/flags/'+l.bandera+'.png';
        assert.ok(marca.includes(ruta)&&existsSync(new URL('../dist/'+ruta,import.meta.url)));
      }else assert.match(marca,/region-liga.*UEFA/);
    }
  }
});
