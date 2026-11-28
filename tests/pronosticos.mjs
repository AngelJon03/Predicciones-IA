import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {probabilidadGoles,muestra,nivel} from '../dist/estimaciones.js';
import {inicial,calcular} from '../dist/partidos.js';
import {normalizarPartido,fechasConsulta} from '../dist/directo.js';

const archivo=n=>JSON.parse(readFileSync(new URL('../dist/data/'+n,import.meta.url)));
const ligas=archivo('ligas.json'),historicos=archivo('estadisticas.json');

test('cada cruce tiene muestra con cobertura y el total de goles coincide con el modelo 1X2',()=>{
  for(const liga of ligas){
    const partidos=historicos[liga.id].partidos;
    for(const h of liga.equipos)for(const a of liga.equipos){
      if(h===a)continue;
      for(const col of [3,4,5])assert.ok(muestra(partidos,h,a,false,col).suficiente,liga.id+' '+h+' '+a);
    }
    const p=calcular(liga,...liga.equipos.slice(0,2),inicial()).pred;
    assert.ok(Math.abs(probabilidadGoles(p[3],p[4],'total',3)-p[7])<1e-10);
    assert.ok(probabilidadGoles(p[3],p[4],'local',1)>=probabilidadGoles(p[3],p[4],'local',2));
  }
});

test('un cruce compartido cuenta una vez, cero cuenta y una observación ausente se omite',()=>{
  const filas=[['1','A','B',0],['2','A','C',null],['3','C','B',3],['4','B','A',8]];
  assert.deepEqual(muestra(filas,'A','B',false,3).valores,[0,3]);
  assert.equal(muestra(filas,'A','B',true,3).n,3);
  assert.equal(nivel(.7),'alta');assert.equal(nivel(.6999),'menor');
});

test('directo identifica los clubes por ID y separa Apertura de Clausura',()=>{
  const ahora=new Date('2026-11-28T19:00:00Z'),liga=ligas.find(l=>l.id==='liga-mx');
  const e={id:'123',date:ahora.toISOString(),season:{slug:'apertura'},competitions:[{status:{displayClock:"38'",type:{state:'in',name:'STATUS_IN_PROGRESS'}},competitors:[
    {homeAway:'home',score:'1',team:{id:'227',displayName:'América'}},{homeAway:'away',score:'0',team:{id:'219',displayName:'Guadalajara'}}]}]};
  const p=normalizarPartido(e,liga,ahora);
  assert.equal(p.h.catalogo,'Club America');assert.equal(p.a.marcador,'0');assert.match(p.etiqueta,/38/);
  e.season.slug='clausura';assert.equal(normalizarPartido(e,liga,ahora),null);
  assert.ok(fechasConsulta(ahora).includes('20261128'));
});
