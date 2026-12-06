const clave='cancha-lab-tema';
const temas=['rojo','verde','azul'];

export function iniciarMenu(){
  const menu=document.getElementById('menuPrincipal'),abrir=document.getElementById('abrirMenu');
  function aplicar(tema){
    document.documentElement.dataset.tema=tema;
    document.querySelector('meta[name="theme-color"]').content={rojo:'#161419',verde:'#101c18',azul:'#121c2b'}[tema];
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
