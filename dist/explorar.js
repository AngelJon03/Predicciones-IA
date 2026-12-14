import {nombre} from './partidos.js';
import {logoLiga} from './logos-ligas.js';

const normalizar=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
export function aliasClub(equipo){
  return ({Guadalajara:'chivas',Monterrey:'rayados','Guadalajara Chivas':'chivas','UNAM Pumas':'pumas unam'})[equipo]||'';
}
export function indiceCatalogo(ligas){
  return ligas.flatMap(liga=>[null,...liga.equipos].map(equipo=>{
    const titulo=equipo?nombre(equipo):liga.nombre;
    const alias=aliasClub(equipo);
    const extra=equipo?[equipo,alias,liga.nombre,liga.grupo]:[liga.pais,liga.grupo];
    return {liga,equipo,titulo,clave:normalizar(titulo),texto:normalizar([titulo,...extra].join(' '))};
  }));
}
export function coincidencias(indice,valor){
  const q=normalizar(valor), palabras=q.split(' ');
  if(!q)return indice.filter(x=>!x.equipo);
  const rango=x=>x.clave===q?0:x.clave.startsWith(q)?1:x.clave.includes(q)?2:3;
  return indice.filter(x=>palabras.every(p=>x.texto.includes(p))).sort((a,b)=>rango(a)-rango(b));
}

export function explorar(ligas,{abrir,elegir,crest}){
  const indice=indiceCatalogo(ligas);
  const boton=document.getElementById('buscarGlobal');
  boton.disabled=false;
  boton.onclick=()=>{
    abrir('Buscar equipo o liga','<div class="buscador"><input id="consultaClub" aria-label="Equipo o competición" placeholder="Ej. Chivas, Barcelona, Liga MX…" type="search" autocomplete="off" autofocus><p class="sub" role="status"></p><div class="hallazgos"></div></div>');
    const input=document.getElementById('consultaClub'),lista=input.parentElement.querySelector('.hallazgos');
    const contador=input.nextElementSibling;
    function pintar(){
      const filas=coincidencias(indice,input.value);
      contador.textContent=!filas.length?'Sin coincidencias. Prueba con otro nombre.':!input.value.trim()?'Explora las competiciones':filas.length+' '+(filas.length===1?'resultado':'resultados')+(filas.length>30?' · Primeros 30':'');
      lista.replaceChildren();
      for(const {titulo,equipo,liga} of filas.slice(0,30)){
        const b=document.createElement('button');
        b.type='button';
        b.innerHTML=equipo?crest(equipo,liga):logoLiga(liga.id);
        const rotulo=document.createElement('span'),sub=document.createElement('small');
        rotulo.textContent=titulo;
        sub.textContent=equipo?liga.nombre:[liga.pais,liga.grupo].filter(Boolean).join(' · ');
        rotulo.append(sub);b.append(rotulo);
        b.onclick=()=>elegir(liga,equipo);
        lista.append(b);
      }
      lista.scrollTop=0;
    }
    input.oninput=pintar;
    input.onkeydown=e=>{
      if(e.key==='Enter')lista.firstElementChild?.click();
      if(e.key==='ArrowDown'){e.preventDefault();lista.firstElementChild?.focus();}
    };
    lista.onkeydown=e=>{
      if(!['ArrowUp','ArrowDown'].includes(e.key))return;
      e.preventDefault();
      (e.key==='ArrowDown'?e.target.nextElementSibling:e.target.previousElementSibling||input)?.focus();
    };
    pintar();input.focus();
  };
  document.addEventListener('keydown',e=>{
    if(e.key!=='/'||e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.target.isContentEditable||
       e.target.matches?.('input,textarea,select')||document.querySelector('dialog[open]'))return;
    e.preventDefault();boton.click();
  });
}

export function carrilLigas(ligas,selector){
  const fila=document.getElementById('carrilLigas');
  for(const l of ligas){
    const b=document.createElement('button');
    b.type='button';b.value=l.id;b.innerHTML=logoLiga(l.id);
    b.append(l.nombre);
    b.onclick=()=>{
      selector.value=l.id;
      selector.dispatchEvent(new document.defaultView.Event('change'));
      selector.closest('section').scrollIntoView({block:'nearest'});
    };
    fila.append(b);
  }
  function marcar(){
    for(const b of fila.children){
      const actual=b.value===selector.value;
      b.setAttribute('aria-pressed',String(actual));
      if(actual)fila.scrollLeft=b.offsetLeft-(fila.clientWidth-b.offsetWidth)/2;
    }
  }
  selector.addEventListener('change',marcar);
  marcar();
}
