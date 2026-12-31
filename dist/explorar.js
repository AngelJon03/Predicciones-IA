import {nombre} from './partidos.js';
import {logoLiga} from './logos-ligas.js';

// Conserva alfabetos no latinos, admite tildes y trata la puntuación como separador.
const normalizar=s=>String(s??'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
  .replace(/[^\p{L}\p{N}]+/gu,' ').trim();

// Preparar la consulta una vez por cambio de filtro. La cadena vacía evita recorrer los nombres.
export function filtroPartido(valor){
  const palabras=normalizar(valor).split(' ').filter(x=>x&&x!=='vs');
  if(!palabras.length)return ()=>true;
  return p=>{
    const campos=[p.liga.nombre,p.liga.pais,p.liga.grupo];
    for(const t of [p.h,p.a]){
      campos.push(t.nombre,t.catalogo,aliasClub(t.catalogo||t.nombre));
      if(t.catalogo)campos.push(nombre(t.catalogo));
    }
    const texto=normalizar(campos.join(' '));
    return palabras.every(palabra=>texto.includes(palabra));
  };
}
export function aliasClub(equipo){
  return ({Guadalajara:'chivas',Monterrey:'rayados','Guadalajara Chivas':'chivas','UNAM Pumas':'pumas unam'})[equipo]||'';
}
export function indiceCatalogo(ligas){
  return ligas.flatMap(liga=>[null,...liga.equipos].map(equipo=>{
    const titulo=equipo?nombre(equipo):liga.nombre;
    const alias=aliasClub(equipo);
    const extra=equipo?[equipo,alias,liga.nombre,liga.pais,liga.grupo]:[liga.pais,liga.grupo];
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
  let indice;
  const boton=document.getElementById('buscarGlobal');
  boton.disabled=false;
  boton.onclick=()=>{
    // El torneo mexicano puede cambiar tras consultar la jornada. Indexar solo al abrir.
    indice=indiceCatalogo(ligas);
    abrir('Buscar equipo o liga','<div class="buscador"><input id="consultaClub" aria-label="Equipo o competición" placeholder="Ej. Chivas, Barcelona, Liga MX…" type="search" autocomplete="off" enterkeyhint="search" aria-controls="resultadosBusqueda" aria-describedby="estadoBusqueda"><p id="estadoBusqueda" class="sub" role="status"></p><div id="resultadosBusqueda" class="hallazgos"></div></div>');
    const input=document.getElementById('consultaClub'),lista=input.parentElement.querySelector('.hallazgos');
    const contador=input.nextElementSibling;
    // Mantener el buscador y su foco. Cargar escudos en tandas de 30 al pedir más.
    function pintar(){
      const filas=coincidencias(indice,input.value);
      lista.replaceChildren();
      agregar(filas,0);
      lista.scrollTop=0;
    }
    function agregar(filas,desde){
      const fin=Math.min(desde+30,filas.length);
      contador.textContent=!filas.length?'Sin coincidencias. Prueba con el equipo o la liga.':
        !input.value.trim()?'Explora las competiciones':fin<filas.length?
        'Mostrando '+fin+' de '+filas.length:filas.length+(filas.length===1?' resultado':' resultados');
      const lote=document.createDocumentFragment();
      for(const {liga,equipo,titulo} of filas.slice(desde,fin)){
        const b=document.createElement('button');
        b.type='button';
        b.innerHTML=equipo?crest(equipo,liga):logoLiga(liga.id);
        const rotulo=document.createElement('span'),sub=document.createElement('small');
        rotulo.textContent=titulo;
        sub.textContent=equipo?liga.nombre:[liga.pais,liga.grupo].filter(Boolean).join(' · ');
        rotulo.append(sub);b.append(rotulo);
        b.onclick=()=>elegir(liga,equipo);
        lote.append(b);
      }
      if(fin<filas.length){
        const mas=document.createElement('button');
        mas.type='button';
        mas.className='mas-clubes';
        mas.textContent='Ver '+Math.min(30,filas.length-fin)+' más';
        mas.onclick=()=>{
          mas.remove();
          agregar(filas,fin);
          lista.children[fin]?.focus();
        };
        lote.append(mas);
      }
      lista.append(lote);
    }
    input.oninput=e=>{if(!e.isComposing)pintar();};
    input.oncompositionend=pintar;
    input.onkeydown=e=>{
      if(e.isComposing)return;
      if(e.key==='Enter')lista.firstElementChild?.click();
      if(e.key==='ArrowDown'){e.preventDefault();lista.firstElementChild?.focus();}
    };
    lista.onkeydown=e=>{
      if(e.key==='Home'||e.key==='End'){
        e.preventDefault();
        (e.key==='Home'?input:lista.lastElementChild)?.focus();
        return;
      }
      if(!['ArrowUp','ArrowDown'].includes(e.key))return;
      e.preventDefault();
      (e.key==='ArrowDown'?e.target.nextElementSibling:e.target.previousElementSibling||input)?.focus();
    };
    pintar();
    if(!window.matchMedia('(pointer: coarse)').matches)input.focus();
  };
  document.addEventListener('keydown',e=>{
    if(e.key!=='/'||e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.target.isContentEditable||
       e.target.matches?.('input,textarea,select')||document.querySelector('dialog[open]'))return;
    e.preventDefault();boton.focus({preventScroll:true});boton.click();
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
