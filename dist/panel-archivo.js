import {registros,balance} from './archivo-oficial.js';
const url='https://raw.githubusercontent.com/AngelJon03/Predicciones-IA/pronosticos-publicos/previas.json';

// Carga al entrar a Mis análisis. Filtrar y paginar reutiliza la misma descarga.
export function panelArchivo(root,ligas){
  if(root.childElementCount)return;
  function nodo(padre,tag,texto,clase=''){
    const el=document.createElement(tag);
    el.textContent=texto;el.className=clase;padre.append(el);return el;
  }
  let datos=[],pagina=0;
  const nombres=new Map(ligas.map(l=>[l.id,l.nombre]));
  const fecha=new Intl.DateTimeFormat('es-MX',{dateStyle:'medium',timeStyle:'short'});
  nodo(root,'h2','Historial oficial');
  nodo(root,'p','Pronósticos publicados antes del inicio · 90 minutos','sub');
  const controles=nodo(root,'div','','archivo-controles');
  const liga=nodo(controles,'select',''),periodo=nodo(controles,'select','');
  liga.setAttribute('aria-label','Competición del historial');
  periodo.setAttribute('aria-label','Periodo del historial');
  liga.add(new Option('Todos los torneos',''));
  for(const [id,nombre] of nombres)liga.add(new Option(nombre,id));
  for(const n of [0,7,30,90])periodo.add(new Option(n?'Últimos '+n+' días':'Todo el historial',String(n)));
  const aviso=nodo(root,'p','','sub'),cuerpo=nodo(root,'div','');
  aviso.setAttribute('role','status');
  const actualizar=nodo(controles,'button','Actualizar','textbutton');
  function pintar(){
    const b=balance(datos,liga.value,Number(periodo.value));
    cuerpo.replaceChildren();
    const tarjetas=nodo(cuerpo,'div','','archivo-tasas');
    for(const t of b.tasas){
      const caja=nodo(tarjetas,'div','');
      nodo(caja,'small',t.nombre);
      nodo(caja,'strong',t.valor);
    }
    nodo(cuerpo,'p',b.lista.length+' finales · '+b.pendientes+' por jugar · '+b.sinVerificar+' sin final verificado','sub');
    const ensayo=nodo(cuerpo,'aside','','ensamble');
    nodo(ensayo,'b','Aprendizaje continuo');
    nodo(ensayo,'span',b.comparacion);
    nodo(ensayo,'small','Menor Brier indica menor error. Solo se comparan ensayos guardados antes del partido.');
    if(!b.lista.length)return;
    const nav=nodo(cuerpo,'div','','archivo-nav');
    const anterior=nodo(nav,'button','Anterior','textbutton');
    nodo(nav,'span',(pagina+1)+' / '+Math.ceil(b.lista.length/8));
    const siguiente=nodo(nav,'button','Siguiente','textbutton');
    anterior.disabled=!pagina;siguiente.disabled=(pagina+1)*8>=b.lista.length;
    anterior.onclick=()=>{pagina--;pintar();};
    siguiente.onclick=()=>{pagina++;pintar();};
    for(const item of b.lista.slice(pagina*8,pagina*8+8)){
      const ficha=nodo(cuerpo,'details','','archivo-fila');
      const linea=nodo(ficha,'summary','');
      nodo(linea,'small',fecha.format(item.inicio)+' · '+(nombres.get(item.liga)||item.liga));
      nodo(linea,'b',item.equipos+'   '+item.real);
      nodo(linea,'span',item.eleccion+' · '+item.estado,item.estado==='Acierto'?'acerto':item.estado==='Fallo'?'fallo':'');
      nodo(ficha,'p','Marcador previsto '+item.marcador+' · Final '+item.real,'sub');
      nodo(ficha,'p','Oficial 1X2 · '+item.oficial,'sub');
      if(item.alternativa)nodo(ficha,'p','Ensayo 1X2 · '+item.alternativa+' · '+item.muestra,'sub');
      nodo(ficha,'p','Registrado el '+fecha.format(item.creado)+' · Versión '+item.version,'sub');
    }
  }
  liga.onchange=periodo.onchange=()=>{pagina=0;pintar();};
  async function cargar(){
    actualizar.disabled=true;aviso.textContent='Consultando el archivo público…';
    const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),12000);
    try{
      const r=await fetch(url,{signal:ctl.signal,credentials:'omit',cache:'no-store'});
      if(!r.ok)throw Error();
      const filas=registros(await r.json());
      if(!filas.length)throw Error();
      datos=filas;pagina=0;pintar();
      aviso.textContent='Consulta · '+fecha.format(Date.now());
    }catch{
      aviso.textContent=datos.length?'Sin conexión al archivo. Se conserva la lectura anterior.':'Archivo no disponible. Vuelve a intentarlo.';
    }finally{clearTimeout(timer);actualizar.disabled=false;}
  }
  actualizar.onclick=cargar;
  cargar();
}
