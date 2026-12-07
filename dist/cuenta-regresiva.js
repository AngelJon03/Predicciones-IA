const cuentas=new Map();
let intervalo;

export function textoCuentaRegresiva(inicio,ahora=Date.now()){
  if(!Number.isFinite(inicio))return '';
  const resta=Math.ceil((inicio-ahora)/1000);
  if(resta<=0)return 'Hora programada alcanzada · esperando estado oficial';
  const dias=Math.floor(resta/86400);
  const h=Math.floor(resta%86400/3600),m=Math.floor(resta%3600/60),s=resta%60;
  return 'Faltan '+(dias?dias+' d ':'')+[h,m,s].map(n=>String(n).padStart(2,'0')).join(':');
}

function mostrarCuenta(el,inicio,ahora){
  const faltan=inicio-ahora;
  el.classList.toggle('cuenta-ultima',faltan>0&&faltan<=10000);
  el.textContent=textoCuentaRegresiva(inicio,ahora);
}

function actualizar(){
  const ahora=Date.now();
  for(const [el,inicio] of cuentas){
    if(!el.isConnected){cuentas.delete(el);continue;}
    if(el.closest('[hidden]'))continue;
    mostrarCuenta(el,inicio,ahora);
    if(inicio<=ahora)cuentas.delete(el);
  }
  if(!cuentas.size){clearInterval(intervalo);intervalo=null;}
}

export function montarCuentaRegresiva(el,inicio){
  const instante=new Date(inicio??NaN).getTime();
  if(!Number.isFinite(instante))return;
  mostrarCuenta(el,instante,Date.now());
  if(instante>Date.now()){
    cuentas.set(el,instante);
    intervalo??=setInterval(actualizar,1000);
  }
}
