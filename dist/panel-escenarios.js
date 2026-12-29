import {desglose,porcentajeEscenario,filaForma} from './escenarios.js';
function nodo(tag,txt){
  const el=document.createElement(tag);
  if(txt!=null)el.textContent=txt;
  return el;
}
export function pintarEscenarios(destino,pred,base,local,visita,nombre){
  const datos=desglose(pred,base.partidos,local,visita);
  const grid=nodo('div');
  grid.className='esc-grid';
  function grupo(titulo,filas){
    const box=nodo('section');
    box.append(nodo('h3',titulo));
    for(const [texto,p] of filas){
      const f=nodo('div');
      f.className='esc-fila';
      const barra=nodo('i');
      barra.style.setProperty('--ancho',p*100+'%');
      f.append(nodo('span',texto),barra,nodo('strong',porcentajeEscenario(p)));
      box.append(f);
    }
    return box;
  }
  const lado=nodo('div');
  lado.append(grupo('Doble oportunidad',datos.doble),grupo('Portería a cero',datos.cero));
  const selector=nodo('div'),izq=nodo('div');
  selector.className='selector-esc';
  selector.setAttribute('role','group');
  selector.setAttribute('aria-label','Distribución a 90 minutos');
  const botones=['Marcadores','Goles totales'].map((t,i)=>{
    const btn=nodo('button',t);
    btn.type='button';
    btn.onclick=()=>mostrar(i);
    selector.append(btn);
    return btn;
  });
  function mostrar(i){
    destino.dataset.grafica=String(i);
    botones.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
    izq.replaceChildren(grupo(i?'Goles totales':'Cinco marcadores más probables',i?datos.totales:datos.marcadores));
  }
  mostrar(destino.dataset.grafica==='1'?1:0);
  grid.append(izq,lado);
  // El resumen usa la escala del partido completo, incluso para la goleada de ejemplo.
  const resumen=nodo('div'),ataque=nodo('div');
  resumen.className='resumen-exacto';
  ataque.className='esc-grid ataque-490';
  for(const [titulo,p] of datos.resumen){
    const item=nodo('div');
    item.append(nodo('span',titulo),nodo('strong',porcentajeEscenario(p)));
    resumen.append(item);
  }
  datos.ataque.forEach(({rango,filas,ejemplo,historia},i)=>{
    const box=grupo(nombre(i?visita:local),filas);
    const banda=nodo('p',rango.inicio+'–'+rango.fin+' goles · '+porcentajeEscenario(rango.masa));
    banda.className='banda-goles';
    box.querySelector('h3').after(banda);
    if(ejemplo)box.append(nodo('p','Goleada más probable · '+ejemplo.texto+' · '+porcentajeEscenario(ejemplo.p)));
    for(const [texto,valor] of historia){
      const fila=nodo('div');
      fila.className='esc-serie';
      fila.append(nodo('span',texto),nodo('strong',valor));
      box.append(fila);
    }
    ataque.append(box);
  });
  const ayuda=nodo('p','Rango de goles con al menos 80 % de probabilidad. Goleada significa ganar por tres o más. Las dos últimas filas cuentan hasta diez partidos por equipo en esta competición.');
  ayuda.className='sub';
  const forma=nodo('div');
  forma.className='esc-grid';
  datos.forma.forEach((series,i)=>{
    const box=nodo('section');
    box.append(nodo('h3',nombre(i?visita:local)));
    if(!series.length)box.append(nodo('p','Sin historial disponible'));
    for(const r of series){
      const [a,b]=filaForma(r),fila=nodo('div');
      fila.className='esc-serie';
      fila.append(nodo('span',a),nodo('strong',b));
      box.append(fila);
    }
    forma.append(box);
  });
  const nota=nodo('p','A 90 minutos · Local a la izquierda. La proyección central usa la mediana de cada equipo. El marcador más probable es la combinación individual con mayor probabilidad. Las opciones se superponen.');
  const leyenda=nodo('p','Últimos 5, 10 y 20 partidos disponibles en esta competición. Goles a favor y en contra, y puntos por partido (3/1/0).');
  nota.className=leyenda.className='sub';
  destino.replaceChildren(nodo('h2','Escenarios de partido'),nota,resumen,selector,grid,nodo('h2','Potencial ofensivo'),ayuda,ataque,nodo('h2','Evolución de la forma'),leyenda,forma);
}
