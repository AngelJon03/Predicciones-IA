const almacenamiento='cancha-lab-pronostico-personal-v1';
const texto = valor => typeof valor==='string' ? valor.trim() : '';
function cantidad(valor,max,entero){
  if(valor==null || valor==='')return null;
  const n=Number(valor);
  const tipoValido=typeof valor==='number'||(typeof valor==='string'&&texto(valor));
  const escala=entero?1:2;
  if(!tipoValido||!Number.isInteger(n*escala)||n<0||n>max)throw Error('Revisa las cantidades de goles.');
  return n;
}
export function normalizarPronostico(campos){
  const local=cantidad(campos.local,30,true), visita=cantidad(campos.visita,30,true);
  if((local===null)!==(visita===null))throw Error('Completa los goles de ambos equipos para guardar un marcador.');
  const linea=cantidad(campos.linea,30,false), nota=texto(campos.nota).slice(0,500);
  if(local===null&&linea===null&&!nota)throw Error('Escribe un marcador, una línea de goles o una nota.');
  const sentido=campos.sentido==='menos'?'menos':'mas';
  const alcance=['total','local','visita'].includes(campos.alcance)?campos.alcance:'total';
  return {local,visita,linea,sentido,alcance,nota};
}
export function clavePronostico(liga,local,visita,evento){
  return JSON.stringify([liga,local,visita,evento?String(evento):'escenario']);
}
function leer(){
  try{
    const data=JSON.parse(localStorage.getItem(almacenamiento)||'{}');
    return data&&typeof data==='object'&&!Array.isArray(data)?data:{};
  }catch{return {};}
}

export function iniciarPronosticoPersonal(formulario){
  const {elements:campos}=formulario, estado=document.getElementById('personalEstado');
  const etiqueta=document.getElementById('personalPartido'), total=document.getElementById('personalTotal');
  const botonBorrar=document.getElementById('personalBorrar'), lista=document.getElementById('personalesGuardados');
  let actual=null, borrador=false, datos=leer();
  function guardar(nuevos){
    try{localStorage.setItem(almacenamiento,JSON.stringify(nuevos));datos=nuevos;return true;}
    catch{estado.textContent='El navegador no permitió guardar. Tu borrador sigue aquí.';return false;}
  }
  function actualizarTotal(){
    const a=campos.local.value,b=campos.visita.value;
    total.textContent=a!==''&&b!==''&&campos.local.validity.valid&&campos.visita.validity.valid?'Total del marcador: '+(Number(a)+Number(b))+' goles.':'';
  }
  function mostrar(camposGuardados){
    formulario.reset();
    for(const [k,v] of Object.entries(camposGuardados||{}))if(campos.namedItem(k))campos[k].value=v??'';
    botonBorrar.hidden=!camposGuardados;actualizarTotal();
    estado.textContent=camposGuardados?'Tu pronóstico está guardado en este navegador.':'';
  }
  formulario.addEventListener('input',()=>{borrador=true;estado.textContent='Cambios sin guardar.';actualizarTotal();});
  formulario.addEventListener('submit',e=>{
    e.preventDefault();
    if(!actual)return;
    try{
      const Formulario=formulario.ownerDocument.defaultView.FormData;
      const pronostico={...normalizarPronostico(Object.fromEntries(new Formulario(formulario))),titulo:actual.titulo};
      if(guardar({...datos,[actual.clave]:pronostico})){borrador=false;mostrar(pronostico);}
    }catch(error){estado.textContent=error.message;}
  });
  botonBorrar.onclick=()=>{
    if(!actual)return;
    const nuevos={...datos};delete nuevos[actual.clave];
    if(guardar(nuevos)){borrador=false;mostrar(null);estado.textContent='Pronóstico eliminado.';}
  };
  function mostrarGuardados(){
    const doc=lista.ownerDocument;
    const secciones=Object.entries(datos).reverse().flatMap(([clave,registro])=>{
      if(!registro||typeof registro.titulo!=='string')return [];
      const fila=doc.createElement('article');fila.className='savedcard';
      const info=doc.createElement('div'),h=doc.createElement('h3');h.textContent=registro.titulo;info.append(h);
      if(Number.isInteger(registro.local)&&Number.isInteger(registro.visita)){
        const marcador=doc.createElement('p');marcador.textContent='Marcador esperado '+registro.local+'–'+registro.visita;info.append(marcador);
      }
      if(Number.isFinite(registro.linea)){
        const linea=doc.createElement('p');
        linea.textContent=(registro.sentido==='menos'?'Menos de ':'Más de ')+registro.linea+' goles · '+({local:'local',visita:'visitante',total:'total'}[registro.alcance]||'total');
        info.append(linea);
      }
      if(registro.nota){const nota=doc.createElement('p');nota.textContent=registro.nota;info.append(nota);}
      const quitar=doc.createElement('button');quitar.type='button';quitar.className='btn secondary';quitar.textContent='Borrar';
      quitar.setAttribute('aria-label','Borrar pronóstico de '+registro.titulo);
      quitar.onclick=()=>{
        const nuevos={...datos};delete nuevos[clave];
        if(guardar(nuevos)){
          if(actual?.clave===clave){borrador=false;mostrar(null);}
          mostrarGuardados();lista.focus();
        }else document.getElementById('personalesEstado').textContent='El navegador no permitió eliminar el pronóstico.';
      };
      fila.append(info,quitar);return [fila];
    });
    if(!secciones.length)lista.textContent='Aún no has guardado tus propios pronósticos.';
    else lista.replaceChildren(...secciones);
    document.getElementById('personalesEstado').textContent='';
  }
  function elegir({liga,local,visita,nombreLocal,nombreVisita,evento,fecha}){
    const clave=clavePronostico(liga,local,visita,evento), par=clavePronostico(liga,local,visita,null);
    if(actual?.clave===clave)return;
    const conservar=borrador&&actual?.par===par&&!actual.evento&&evento&&!datos[clave];
    if(borrador&&!conservar&&actual?.par===par && !evento)return;
    const titulo=nombreLocal+' vs. '+nombreVisita+(fecha?' · '+fecha:' · escenario');
    actual={clave,par,evento,titulo};borrador=Boolean(conservar);
    etiqueta.textContent=titulo;
    document.getElementById('personalLocal').textContent='Goles de '+nombreLocal;
    document.getElementById('personalVisita').textContent='Goles de '+nombreVisita;
    campos.alcance.options[1].textContent=nombreLocal;
    campos.alcance.options[2].textContent=nombreVisita;
    if(!conservar)mostrar(datos[clave]);
    else botonBorrar.hidden=true;
  }
  return {elegir,mostrarGuardados};
}
