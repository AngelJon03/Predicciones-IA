const clave='cancha-lab-tema';
const temas=['rojo','verde','azul','morado','naranja','oro','negro','claro'];

export function iniciarMenu(){
  const menu=document.getElementById('menuPrincipal'),abrir=document.getElementById('abrirMenu');
  if(location.hostname==='127.0.0.1'){
    const salir=document.createElement('button');
    salir.className='navitem';
    salir.textContent='⏻  Cerrar Cancha Lab';
    menu.querySelector('.ajustes').after(salir);
    salir.onclick=async()=>{
      if(!confirm('¿Detener Cancha Lab y la recopilación de momios en este equipo?'))return;
      try{
        const r=await fetch('/api/cerrar',{method:'POST',headers:{'X-Cancha-Lab':'cerrar'}});
        if(!r.ok||!(await r.json()).cerrado)throw Error();
        location.replace('about:blank');
      }catch{alert('No se pudo confirmar el cierre. Usa Cerrar Cancha Lab desde Inicio.');}
    };
  }
  function aplicar(tema){
    document.documentElement.dataset.tema=tema;
    document.querySelector('meta[name="theme-color"]').content={rojo:'#161419',verde:'#101c18',azul:'#121c2b',morado:'#1c142d',naranja:'#211911',oro:'#1c1912',negro:'#000000',claro:'#f4f6fb'}[tema];
  }
  function preferencia(nombre,almacen,opciones,aplicarValor){
    const radios=menu.querySelectorAll('input[name="'+nombre+'"]');
    function seleccionar(valor){
      const elegida=opciones.includes(valor)?valor:opciones[0];
      aplicarValor(elegida);
      for(const radio of radios)radio.checked=radio.value===elegida;
    }
    try{seleccionar(localStorage.getItem(almacen));}catch{seleccionar(null);}
    document.defaultView.addEventListener('storage',e=>{
      if(e.key===almacen||e.key===null)seleccionar(e.newValue);
    });
    for(const radio of radios)radio.onchange=()=>{
      seleccionar(radio.value);
      try{localStorage.setItem(almacen,radio.value);}catch{/* Preferencia de la sesión. */}
    };
  }
  preferencia('tema',clave,temas,aplicar);
  preferencia('efectos','cancha-lab-efectos',['auto','quieto'],valor=>{
    document.documentElement.dataset.efectos=valor;
    document.dispatchEvent(new Event('cancha-efectos'));
  });
  iniciarOndas();
  preferencia('densidad','cancha-lab-densidad',['detallada','compacta'],valor=>{
    document.documentElement.dataset.densidad=valor;
  });
  preferencia('lectura','cancha-lab-lectura',['normal','grande','extra'],valor=>{
    document.documentElement.dataset.lectura=valor;
  });
  abrir.onclick=()=>{menu.showModal();abrir.setAttribute('aria-expanded','true');};
  menu.addEventListener('close',()=>abrir.setAttribute('aria-expanded',String(menu.open)));
  document.getElementById('cerrarMenu').onclick=()=>menu.close();
  // Cerrar primero permite abrir el selector de partidos desde el mismo clic.
  menu.addEventListener('click',e=>{
    if(e.target.closest('button.navitem,button.leaguebtn'))menu.close();
    else if(e.target===menu){
      const r=menu.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)menu.close();
    }
  },true);
}

// Una sola escucha también cubre botones creados por el marcador en vivo.
// La onda se coloca fuera del botón para sobrevivir al cambio de vista.
// Se elimina al terminar o al expirar el plazo, con un límite de tres ondas.
function iniciarOndas(){
  const sistema=matchMedia('(prefers-reduced-motion: reduce)');
  const ondas=new Set();
  document.addEventListener('click',e=>{
    if(sistema.matches||document.documentElement.dataset.efectos==='quieto'||!e.isTrusted)return;
    const boton=e.target.closest('button:enabled,summary,a[href],[role=button],.ajustes label');
    if(!boton||boton.matches(':disabled'))return;
    const caja=boton.getBoundingClientRect();
    if(!caja.width||!caja.height)return;
    const onda=document.createElement('span'), radio=Math.min(40,Math.max(20,caja.height*.8));
    const x=e.detail?e.clientX:caja.left+caja.width/2;
    const y=e.detail?e.clientY:caja.top+caja.height/2;
    onda.className='cl-onda';
    onda.setAttribute('aria-hidden','true');
    Object.assign(onda.style,{left:x-radio+'px',top:y-radio+'px',width:2*radio+'px',height:2*radio+'px'});
    const quitar=()=>{ondas.delete(quitar);onda.remove();};
    if(ondas.size>=3)ondas.values().next().value();
    ondas.add(quitar);
    (boton.closest('dialog')||document.body).append(onda);
    onda.onanimationend=onda.onanimationcancel=quitar;
    setTimeout(quitar,500);
  },true);
}
