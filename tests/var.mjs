import test from 'node:test';
import assert from 'node:assert/strict';
import {revisionesVAR} from '../dist/var.js';

const revision={id:'1',type:{type:'start-delay'},text:'Delay in match (Real Madrid Femenino). VAR checking.',
  team:{displayName:'Real Madrid'},clock:{value:1832,displayValue:"31'"}};
const decision={id:'2',type:{type:'var---referee-decision-cancelled'},text:'VAR Decision: No Penalty Real Madrid Femenino.',
  team:revision.team,clock:{value:1835,displayValue:"31'"},participants:[{athlete:{displayName:'Elisa Senß'}}]};

test('una pausa ordinaria no anuncia revisión y la reanudación cierra el aviso',()=>{
  assert.equal(revisionesVAR({keyEvents:[{...revision,text:'Delay in match.'}]}).activa,null);
  assert.equal(revisionesVAR({keyEvents:[revision]}).activa.equipo,'Real Madrid');
  assert.equal(revisionesVAR({keyEvents:[revision,{text:'Delay over. Ready to continue.',clock:{value:1850}}]}).activa,null);
});

test('la decisión del relato sustituye el aviso y se muestra una sola vez',()=>{
  const res=revisionesVAR({keyEvents:[revision,decision],commentary:[{text:decision.text,play:decision}]});
  assert.equal(res.activa,null);
  assert.equal(res.decisiones.length,1);
  assert.equal(res.decisiones[0].titulo,'Sin penal');
  assert.equal(res.decisiones[0].jugador,'Elisa Senß');
});

test('el mismo código de ESPN puede señalar penal, anular gol o cambiar tarjeta',()=>{
  for(const [accion,titulo] of [['Penalty','Penal señalado'],['No Goal','Gol anulado'],['Card upgraded','Sanción aumentada']]){
    const res=revisionesVAR({keyEvents:[{...decision,text:'VAR Decision: '+accion}]});
    assert.equal(res.decisiones[0].titulo,titulo);
  }
});
