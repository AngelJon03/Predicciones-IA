import {lecturaMapa} from './lectura-mapa.js';
import {formatoMapa} from './mapa-goles.js';

// Construye los controles una sola vez. Conserva foco y selección al llegar datos.
export function panelMapa(raiz,clave,pred,partidos,h,v,neutral,fecha){
  const $=sel=>raiz.querySelector(sel);
  const resultado=$('.mapa-resultado'),linea=$('.mapa-linea'),rejilla=$('.mapa-celdas');
  let mapa;
  const cambio=raiz.dataset.partido!==clave;
  raiz.dataset.partido=clave;
  if(cambio){resultado.selectedIndex=0;linea.selectedIndex=0;}
  function pintar(){
    if(!raiz.open)return;
    mapa??=lecturaMapa(pred,partidos,h,v,neutral,fecha);
    if(!resultado.length){
      for(const [control,lista] of [[resultado,mapa.resultados],[linea,mapa.goles]])
        lista.forEach(t=>control.add(new Option(t)));
    }
    const r=resultado.selectedIndex,g=linea.selectedIndex,grupo=mapa.grupos[r][g];
    const pico=Math.max(...grupo.celdas);
    $('.mapa-valor').textContent=formatoMapa(grupo.p);
    $('.mapa-etiqueta').textContent=r||g?'Probabilidad de la selección':'Todos los marcadores';
    $('.mapa-top').textContent=grupo.texto;
    const historia=$('.mapa-historia');
    historia.hidden=!grupo.historia.length;
    historia.textContent=grupo.historia.join('\n');
    const tabla=document.createElement('table');
    tabla.setAttribute('aria-label','Probabilidad por marcador. Filas del local y columnas de la visita');
    const fila=tabla.createTHead().insertRow();
    for(const n of ['L / V',...mapa.eje]){
      const celda=document.createElement('th');
      celda.scope='col';celda.textContent=n;fila.append(celda);
    }
    const cuerpo=tabla.createTBody();
    mapa.eje.forEach((n,a)=>{
      const tr=cuerpo.insertRow(),th=document.createElement('th');
      th.scope='row';th.textContent=n;tr.append(th);
      mapa.eje.forEach((m,b)=>{
        const p=grupo.celdas[6*a+b],td=tr.insertCell();
        td.textContent=p?formatoMapa(p):'–';
        td.title='Local '+n+' · Visita '+m+' · '+(p?formatoMapa(p):'Fuera de la selección');
        if(p){
          td.style.setProperty('--masa',(6+30*p/pico)+'%');
          if(p===pico)td.className='pico';
        }
      });
    });
    rejilla.replaceChildren(tabla);
    const lados=neutral?['Local','Visita']:['En casa','De visita'];
    $('.mapa-forma').textContent=mapa.muestras.map((n,i)=>lados[i]+' · '+(n?grupo.forma[i]+' de '+n:'Sin datos')).join('     /     ');
    $('.mapa-nota').textContent=neutral?'Últimos cinco por equipo, sin distinguir sede.':'Últimos cinco del local en casa y de la visita fuera. Cada serie se cuenta por separado.';
  }
  resultado.onchange=linea.onchange=raiz.ontoggle=pintar;
  pintar();
}
