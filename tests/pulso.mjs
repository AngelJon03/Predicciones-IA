import test from 'node:test';
import assert from 'node:assert/strict';
import {lectura,cambios,proyectar,estadoVAR} from '../dist/pulso.js';
import {desde_tasas} from '../dist/modelo/predicciones.js';
const p={fase:'juego',reloj:"60'",corre:true,h:{id:'1',nombre:'A',marcador:'1'},a:{id:'2',nombre:'B',marcador:'0'},totales:[3,2,0]};
const pred=desde_tasas(1.4,1.2);
test('No duplica el marcador inicial ni emite alertas con datos viejos',()=>{
  assert.deepEqual(cambios(null,p),[]);
  const antes=lectura(p,10);
  assert.deepEqual(cambios(antes,p,11),[]);
  assert.deepEqual(cambios(antes,{...p,fase:'final'},120011),[]);
  assert.deepEqual(cambios(antes,{...p,fase:'final',vigente:false},11),[]);
});
test('Distingue penal, corrección y expulsión',()=>{
  const b={...p,a:{...p.a,marcador:'1'},goles:[{clase:'Penal',equipo:'2',autor:'Beto',minuto:"60'"}],totales:[3,3,1]};
  const avisos=cambios(lectura(p,10),b,11);
  assert.match(avisos[0].texto,/penal.*Beto/);
  assert.equal(avisos[1].tipo,'roja');
  assert.match(cambios(lectura(b,11),p,12)[0].texto,/Corrección/);
});
test('Fases y revisiones',()=>{
  for(const [a,b] of [['previo','juego'],['juego','descanso'],['descanso','juego'],['juego','final']])
    assert.equal(cambios(lectura({...p,fase:a},10),{...p,fase:b},11)[0].tipo,'fase');
  assert.equal(estadoVAR({activa:{instante:10}},400000),null);
  assert.equal(estadoVAR({decisiones:[{titulo:'Gol anulado'}]}).texto,'Gol anulado');
});
test('La ventaja aumenta la probabilidad local y el reparto suma 100',()=>{
  const r=proyectar(p,pred);
  assert.ok(r.actual[0]>r.previo[0]);
  assert.equal(r.actual.reduce((a,b)=>a+b),100);
  assert.equal(proyectar({...p,reloj:"45+3'"},pred).minuto,45);
  assert.equal(proyectar({...p,reloj:null,fase:'descanso'},pred).minuto,45);
  for(const reloj of [null,"90+1'","93'","120'","88:73"])assert.equal(proyectar({...p,reloj},pred),null);
  assert.equal(proyectar({...p,h:{marcador:null}},pred),null);
});

test('Próximo gol incluye el cierre sin goles y cuenta solo goles futuros',()=>{
  const r=proyectar(p,desde_tasas(1.5,1.5));
  assert.deepEqual(r.siguiente,[32,37,31]);
  assert.equal(r.dosMas,26);
  assert.deepEqual(proyectar({...p,reloj:"89'"},pred).siguiente,[2,97,1]);
  assert.deepEqual(proyectar(p,[0,1,0,0,0]).siguiente,[0,100,0]);
  assert.equal(proyectar(p,[0,1,0,null,1]),null);
  assert.equal(proyectar({...p,vigente:false},pred),null);
  for(let n=1;n<90;n++){
    const z=proyectar({...p,reloj:String(n)},pred);
    assert.equal(z.siguiente.reduce((a,b)=>a+b),100);
    assert.ok(z.dosMas<=100-z.siguiente[1]);
  }
});

test('Marcadores finales con tasas simétricas y sin normalizar el top tres',()=>{
  const z=proyectar({...p,h:{marcador:'0'}},desde_tasas(1.5,1.5)).cierre;
  assert.deepEqual(z.marcadores.map(f=>f.probabilidad),['37 %','18 %','18 %']);
  assert.equal(z.marcadores[0].resultado,'0–0');
  assert.equal(z.ambos,'15 %');
  assert.equal(z.mas,'8 %');
});

test('El marcador limita los finales y las correcciones reabren mercados',()=>{
  const jugar=(h,a)=>proyectar({...p,h:{marcador:h},a:{marcador:a}},pred).cierre;
  const fin=jugar(2,1);
  assert.equal(fin.ambos,'Ya ocurrió');
  assert.equal(fin.mas,'Ya ocurrió');
  for(const f of fin.marcadores){
    const [h,a]=f.resultado.split('–').map(Number);
    assert.ok(h>=2&&a>=1);
  }
  assert.notEqual(jugar(1,1).mas,'Ya ocurrió');
  assert.notEqual(jugar(3,0).ambos,'Ya ocurrió');
  assert.equal(jugar(3,0).mas,'Ya ocurrió');
  assert.equal(proyectar(p,[0,1,0,0,0]).cierre.marcadores.length,1);
});

test('Cada gol hipotético equivale a recalcular con ese marcador sin mutar el partido',()=>{
  for(const reloj of ["1'","45+2'","63:30","89:59"])for(const h of [0,1,3])for(const a of [0,1,2]){
    const partido={...p,reloj,h:{marcador:String(h)},a:{marcador:String(a)}};
    const copia=structuredClone(partido);
    const r=proyectar(partido,pred);
    assert.deepEqual(r.impacto[0].valores,r.actual);
    for(const [i,l,v] of [[1,h+1,a],[2,h,a+1]]){
      const esperado=proyectar({...partido,h:{marcador:l},a:{marcador:v}},pred);
      assert.equal(r.impacto[i].marcador,l+'–'+v);
      assert.deepEqual(r.impacto[i].valores,esperado.actual);
      assert.equal(r.impacto[i].valores.reduce((x,y)=>x+y),100);
    }
    assert.deepEqual(partido,copia);
  }
});

test('Un gol de visita empata el 1–0 si ya no se esperan más goles',()=>{
  const r=proyectar(p,[0,1,0,0,0]);
  assert.deepEqual(r.impacto.map(f=>f.valores),[[100,0,0],[100,0,0],[0,100,0]]);
});

test('Los intervalos cuentan goles nuevos de uno u otro equipo sin sumar porcentajes',()=>{
  const tasas=desde_tasas(1.5,1.5);
  const r=proyectar(p,tasas).tramos;
  assert.deepEqual(r.map(t=>t.valores),[['15 %','15 %','28 %'],['39 %','39 %','63 %']]);
  assert.deepEqual(proyectar({...p,h:{marcador:3}},tasas).tramos,r);
  assert.deepEqual(proyectar(p,[0,1,0,0,0]).tramos[0].valores,['0 %','0 %','0 %']);
});

test('El intervalo se recorta al 90 y el descanso se cuenta desde el 45',()=>{
  assert.equal(proyectar({...p,reloj:'79:59'},pred).tramos.length,2);
  assert.deepEqual(proyectar({...p,reloj:"80'"},pred).tramos.map(t=>t.titulo),['Hasta el 90′']);
  assert.deepEqual(proyectar({...p,reloj:'89:59'},pred).tramos[0].valores,['<1 %','<1 %','<1 %']);
  assert.deepEqual(proyectar({...p,fase:'descanso'},pred).tramos,proyectar({...p,reloj:"45'"},pred).tramos);
  assert.equal(proyectar({...p,reloj:"90'"},pred),null);
});

test('El evento usa el minuto de la jugada y la paleta del club, incluso junto a una expulsión',()=>{
  const partido={...p,a:{...p.a,nombre:'Al Nassr',marcador:'1'},
    goles:[{equipo:'2',minuto:"58'",autor:'Delantera'}],totales:[0,0,1],
    expulsiones:[{equipo:'1',minuto:"59'",autor:'Defensa'}]};
  const [gol,roja]=cambios(lectura(p,1),partido,2);
  assert.deepEqual([gol.autor,gol.minuto,gol.lado],['Delantera',"58'",'a']);
  assert.deepEqual(gol.colores,['#ffda29','#16429a']);
  assert.deepEqual([roja.autor,roja.minuto,roja.lado],['Defensa',"59'",'h']);
  assert.equal(roja.colores[0],'#ff465b');
  assert.deepEqual(cambios(lectura(partido,2),partido,3),[]);
});

test('Una corrección o una ficha incompleta no inventan autor ni aceptan estilos externos',()=>{
  const nuevo={...p,a:{...p.a,color:'url(no)',marcador:'1'}};
  const [gol]=cambios(lectura(p,1),nuevo,2);
  assert.equal(gol.autor,undefined);
  assert.equal(gol.colores[0],'#45d7ae');
  assert.equal(cambios(lectura(nuevo,2),p,3)[0].club,undefined);
});
