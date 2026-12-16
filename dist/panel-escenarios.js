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
  grid.append(grupo('Cinco marcadores más probables',datos.marcadores),lado);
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
  const nota=nodo('p','A 90 minutos · Local a la izquierda. Las opciones de doble oportunidad se superponen.');
  const leyenda=nodo('p','Últimos 5, 10 y 20 partidos disponibles en esta competición. Goles a favor y en contra, y puntos por partido (3/1/0).');
  nota.className=leyenda.className='sub';
  destino.replaceChildren(nodo('h2','Escenarios de partido'),nota,grid,nodo('h2','Evolución de la forma'),leyenda,forma);
}
