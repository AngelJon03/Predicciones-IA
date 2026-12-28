import {simularPartido,porcentajeMC} from './montecarlo.js';

// El cálculo se difiere hasta abrir el panel. Las actualizaciones que no cambian
// las tasas ni el contexto conservan el resultado y la selección del usuario.
export function montarSimulacion(root,clave,pred,contexto,ids){
  const sello=JSON.stringify([clave,pred[3],pred[4],ids,contexto?.encuentro?.ida,
    contexto?.encuentro?.estado,contexto?.encuentro?.local,contexto?.encuentro?.ronda,
    contexto?.encuentro?.vuelta,contexto?.encuentro?.pierna,contexto?.tabla]);
  if(root.dataset.sello===sello)return;
  if(root.dataset.clave!==clave)root.dataset.opcion='0';
  root.dataset.clave=clave;
  root.dataset.sello=sello;
  const botones=[...root.querySelectorAll('button')],salida=root.querySelector('.mc-salida');
  let datos;
  function nodo(tipo,texto,clase=''){
    const el=document.createElement(tipo);el.textContent=texto;el.className=clase;return el;
  }
  function dibujar(){
    if(!root.open)return;
    datos??=simularPartido(pred,contexto,ids);
    const indice=Number(root.dataset.opcion||0),e=datos.escenarios[indice];
    botones.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===indice)));
    const barras=nodo('div','','mc-barras'),pico=Math.max(...e.totales);
    e.totales.forEach((n,i)=>{
      const grupo=nodo('div',''),barra=nodo('i','');
      barra.style.height=(3.8*n/pico)+'rem';
      grupo.append(nodo('small',porcentajeMC(n).replace(' ','')),barra,nodo('b',i===5?'5+':String(i)));
      barras.append(grupo);
    });
    salida.replaceChildren(nodo('strong',e.lectura),nodo('p','Goles totales en 90 minutos'),barras);
    for(const [titulo,valor] of e.filas){
      const fila=nodo('div','','mc-dato');
      fila.append(nodo('span',titulo),nodo('b',valor));salida.append(fila);
    }
  }
  botones.forEach((b,i)=>b.onclick=()=>{root.dataset.opcion=String(i);dibujar();});
  root.ontoggle=dibujar;
  dibujar();
}
