import {registros,balance} from './archivo-oficial.js';
const url='https://raw.githubusercontent.com/AngelJon03/Predicciones-IA/pronosticos-publicos/previas.json';

// Carga al entrar a Mis análisis. Filtrar y paginar reutiliza la misma descarga.
export function panelArchivo(root,ligas){
  if(root.childElementCount)return;
  function nodo(padre,tag,texto,clase=''){
    const el=document.createElement(tag);
    el.textContent=texto;el.className=clase;padre.append(el);return el;
  }
  let datos=[],pagina=0,mercado=0;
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
    const revision=nodo(cuerpo,'details','','archivo-fila');
    const resumen=nodo(revision,'summary','');
    nodo(resumen,'b','Ajuste automático · '+(b.validacion.some(v=>v.activo)?'Habilitado por grupo':'Modelo base'));
    nodo(resumen,'small','Para nuevas previas oficiales · historial completo');
    nodo(revision,'p','Se exigen 60 finales con ensayo en 10 días distintos, mejora estable y ningún mercado peor. El periodo seleccionado solo filtra el balance.','sub');
    for(const v of b.validacion){
      const grupo=nodo(revision,'div','','ensamble');
      nodo(grupo,'b',(nombres.get(v.nombre)||v.nombre)+' · '+v.motivo);
      nodo(grupo,'span',v.progreso+' · '+v.pendientes+' por verificar');
      const avance=nodo(grupo,'progress','');
      avance.max=60;avance.value=Math.min(60,v.n);
      avance.setAttribute('aria-label','Finales comparables para el mínimo de 60');
      nodo(grupo,'small',v.detalle);
    }
    nodo(revision,'small','Reducción del error en resultado, goles y ambos anotan. Positivo favorece el ajuste. Con menos de 30 finales propios se evalúan ensayos globales de todos los torneos.');
    for(const p of b.proximas){
      const fila=nodo(cuerpo,'div','','ensamble');
      nodo(fila,'b',p.equipos);
      nodo(fila,'small',fecha.format(p.inicio)+' · '+p.ajuste);
      nodo(fila,'span','Local / Empate / Visita · '+p.valores);
    }
    if(!b.lista.length)return;
    // Cambiar de mercado reutiliza el balance del periodo, sin volver a pedir datos.
    const lab=nodo(cuerpo,'section','','lab-confianza');
    nodo(lab,'h3','Confianza y aciertos');
    const selector=nodo(lab,'select','');
    selector.setAttribute('aria-label','Mercado del laboratorio');
    for(const g of b.calibracion)selector.add(new Option(g.nombre));
    selector.selectedIndex=mercado;
    const detalle=nodo(lab,'div','');
    detalle.setAttribute('aria-live','polite');
    selector.onchange=()=>{
      mercado=selector.selectedIndex;
      detalle.replaceChildren();
      const filas=b.calibracion[mercado].filas;
      if(!filas.length)nodo(detalle,'p','Sin selecciones evaluables.');
      for(const f of filas){
        const bloque=nodo(detalle,'div','','lab-tramo');
        nodo(bloque,'b',f.tramo+' · '+f.ok+'/'+f.n+' aciertos');
        for(const [titulo,v] of [['Previsto',f.media],['Aciertos',f.tasa]]){
          const linea=nodo(bloque,'div','','lab-barra');
          nodo(linea,'span',titulo);
          nodo(nodo(linea,'div',''),'i','').style.width=(100*v)+'%';
          nodo(linea,'strong',(100*v).toFixed(1)+' %');
        }
        nodo(bloque,'small','Intervalo del 95 % · '+f.intervalo+(f.n<30?' · Muestra pequeña':''));
      }
    };
    selector.onchange();
    nodo(lab,'small','Se compara la confianza media de cada selección con sus aciertos reales. El intervalo estima la incertidumbre de la tasa histórica.');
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
      for(const d of item.decisiones.filter(d=>d.i>0))
        nodo(ficha,'p',d.nombre+' · '+(100*d.prob).toFixed(1)+' % · '+d.estado,d.estado==='Acierto'?'acerto':'fallo');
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
