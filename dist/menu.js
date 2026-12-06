const clave='cancha-lab-tema';
const temas=['rojo','verde','azul'];

export function iniciarMenu(){
  const menu=document.getElementById('menuPrincipal'),abrir=document.getElementById('abrirMenu');
  const opciones=menu.querySelectorAll('input[name="tema"]');
  function aplicar(valor){
    const tema=temas.includes(valor)?valor:'rojo';
    document.documentElement.dataset.tema=tema;
    for(const opcion of opciones)opcion.checked=opcion.value===tema;
    document.querySelector('meta[name="theme-color"]').content={rojo:'#161419',verde:'#101c18',azul:'#121c2b'}[tema];
  }
  try{aplicar(localStorage.getItem(clave));}catch{aplicar('rojo');}
  document.defaultView.addEventListener('storage',e=>{
    if(e.key===clave||e.key===null)aplicar(e.newValue);
  });
  for(const opcion of opciones)opcion.onchange=()=>{
    aplicar(opcion.value);
    try{localStorage.setItem(clave,opcion.value);}catch{/* Sigue activo durante esta visita. */}
  };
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
