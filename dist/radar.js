// Vista web y Android. Todas las cifras se calculan en cuotas.js, igual que en Windows.
import {revisarESPN,revisarMercado} from './cuotas.js';

// Construye texto seguro incluso si el nombre de la casa viene de la red.
function elemento(tipo,texto){
  const el=document.createElement(tipo);
  el.textContent=texto;
  return el;
}

// Muestra mercado sin margen y modelo en la misma escala, con signos explícitos.
function tarjeta(r){
  const bloque=document.createElement('section');
  bloque.className='revision';
  const estado=elemento('strong',r.estado);
  if(!['Sin alerta','Solo mercado'].includes(r.estado))estado.className='atencion';
  bloque.append(elemento('b',r.titulo),estado,elemento('p',r.detalle));
  if(r.filas.length){
    const tabla=document.createElement('table');
    const cab=tabla.createTHead().insertRow();
    for(const t of ['Opción','Casa¹','Modelo','Dif.'])cab.append(elemento('th',t));
    const cuerpo=tabla.createTBody();
    for(const f of r.filas){
      const fila=cuerpo.insertRow();
      const valores=[f.nombre,f.casa.toFixed(1)+'%',f.modelo===null?'—':f.modelo.toFixed(1)+'%',
        f.delta===null?'—':(f.delta>0?'+':'')+f.delta.toFixed(1)+' pp'];
      for(const valor of valores)fila.insertCell().textContent=valor;
      fila.style.setProperty('--nivel',f.casa+'%');
    }
    bloque.append(tabla);
    for(const f of r.precios||[]){
      const linea=elemento('p',(f.valor?'Posible valor · ':'')+f.texto);
      if(f.valor)linea.className='atencion';
      bloque.append(linea);
    }
    if(r.precios?.length)bloque.append(elemento('small','Señal experimental desde 5 % de retorno teórico y 3 puntos de diferencia. No garantiza ganancias.'));
  }
  return bloque;
}

// Mantiene el formulario durante los refrescos del mismo encuentro y limpia al cambiar de cruce.
export function iniciarRadar(root){
  const form=root.querySelector('form'),inputs=[...form.querySelectorAll('input')];
  const auto=root.querySelector('.automatico'),manual=root.querySelector('output');
  let clave,pred;
  function comparar(){
    const precios=inputs.map(i=>i.valueAsNumber);
    const r=revisarMercado(precios,pred.slice(0,3),['Local','Empate','Visita']);
    manual.replaceChildren(tarjeta({...r,titulo:'Tu casa · 1X2'}));
  }
  form.onsubmit=e=>{e.preventDefault();comparar();};
  form.oninput=()=>manual.replaceChildren();
  return (p,id,modelo,invertido)=>{
    pred=modelo;
    root.hidden=!!p&&(p.estado!=='pre'||!(Date.now()<Date.parse(p.inicio)));
    if(clave!==id||root.hidden){form.reset();manual.replaceChildren();clave=id;}
    if(root.hidden)return;
    const lista=p?.vigente===false||invertido?[]:revisarESPN(p?.cuotas,pred);
    auto.replaceChildren(...lista.map(tarjeta));
    root.querySelector('.origen').textContent=!p?'Simulación · Usa el orden de los equipos en pantalla.':
      lista.length?'ESPN · Prepartido · 90 minutos':'Sin cuotas comparables de ESPN. Puedes ingresar las tuyas.';
    if(manual.childElementCount)comparar();
  };
}
