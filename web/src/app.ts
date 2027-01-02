import {montarSimulacion} from './panel-simulacion.js';
import {panelArchivo} from './panel-archivo.js';
import {panelDiagnostico} from './panel-diagnostico.js';
import {panelMapa} from './panel-mapa.js';
import type {Liga,Partido,Resumen,Escenario} from './partidos.js';
// Interoperabilidad con los proveedores JS que aún no declaran sus respuestas.
type Legacy=any;
type Guardado=Record<string,Legacy>;
import {crearFuenteJornada} from './jornada.js';
import {vigenteMX,torneoMX} from './temporada.js';
import {destacados} from './portada.js';
import {crearCentro} from './panel-centro.js';
import {informePicks} from './picks.js';
import {pintarEscenarios} from './panel-escenarios.js';
import {crearCartelera} from './cartelera.js';
let cartelera:ReturnType<typeof crearCartelera>;
import {explorar,carrilLigas} from './explorar.js';
import {escudosLocales} from './escudos-locales.js';
import {iniciarRadar} from './radar.js';
import {iniciarCuotas} from './cuotas.js';
import {completarHorario} from './horario-historico.js';
import {iniciarMenu} from './menu.js';
import {marcadoresProbables} from './marcadores.js';
import {logoLiga,banderaLiga} from './logos-ligas.js';
import {iniciarPronosticoPersonal} from './pronostico-personal.js';
import {iniciarTendencias} from './tendencias.js';
import {recomendacionesLigas} from './recomendaciones.js';
import {fechaEncuentro,mostrarFichaPartido} from './ficha-partido.js';
import {resumenEquipoPrevia} from './parte.js';
import {crearHistorial, claveCruce, idClub, ultimosDelEquipo} from './historial.js';
import {crearConsultaContexto, margenVuelta} from './contexto.js';
import {clavePartido} from './fuerzas.js';
import {crearEstimaciones} from './estimaciones.js';
import {crearDirecto} from './directo.js';
import {contraste} from "./contraste.js";
import {margenes, calcular, lecturaPrevia, porcentajes, plantillas, tacticas, inicial, nombre, formNames, resumenEquipo, sofaValida} from './partidos.js';
// Los IDs dinámicos pertenecen a formularios que se montan antes de consultarlos.
type Control=HTMLElement & Pick<HTMLInputElement,'value'|'checked'|'disabled'|'select'|'setCustomValidity'|'reportValidity'> & Pick<HTMLDialogElement,'showModal'|'close'|'open'> & Pick<HTMLSelectElement,'add'> & Pick<HTMLAnchorElement,'href'>;
const $=(id:string)=>document.getElementById(id) as Control;
const icons:Record<string,string>={
  search:'<circle cx="10" cy="10" r="6.8"/><path d="m15 15 6 6"/>',
  pulse:'<path d="M2 13h5l3-8 4 14 3-8 2 2h3"/>', bookmark:'<path d="M6 4h12v17l-6-4-6 4z"/>',
  trophy:'<path d="M7 3h10v6a5 5 0 0 1-10 0zM7 5H3v2a5 5 0 0 0 5 5m9-7h4v2a5 5 0 0 1-5 5m-4 2v5m-4 2h8"/>',
  sliders:'<path d="M3 6h7m4 0h7M3 12h12m4 0h2M3 18h3m4 0h11"/><circle cx="12" cy="6" r="2"/><circle cx="17" cy="12" r="2"/><circle cx="8" cy="18" r="2"/>',
  field:'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M12 5v14M2 9h3v6H2m20-6h-3v6h3"/><circle cx="12" cy="12" r="2.5"/>',
  grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  bars:'<path d="M4 20v-7h3v7zm6 0V8h3v12zm6 0V4h3v16z"/>', cross:'<path d="M3 7h3c4 0 8 10 12 10h3m-3-3 3 3-3 3M3 17h3c2 0 3-2 5-4m3-4c1-1 3-2 4-2h3m-3-3 3 3-3 3"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/>',trend:'<path d="m3 17 6-6 4 3 7-9m-6 0h6v6"/>',
  target:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>',external:'<path d="M13 4h7v7m0-7-11 11M9 6H4v14h14v-5"/>',
  close:'<path d="m6 6 12 12M18 6 6 18"/>',info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v1"/>', trash:'<path d="M3 6h18m-15 0 1 14h10l1-14M9 6V3h6v3"/>'
};
function pintarIconos(root:ParentNode=document){root.querySelectorAll<HTMLElement>('i[data-icon]').forEach(i=>{i.setAttribute('aria-hidden','true');i.innerHTML='<svg viewBox="0 0 24 24">'+icons[i.dataset.icon!]+'</svg>';});}
const escapeHTML=(v:unknown)=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
const fecha=(v:string)=>new Intl.DateTimeFormat('es-MX',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(v+'T12:00:00Z'));
const num=(v:number)=>v.toLocaleString('es-MX',{maximumFractionDigits:2});
const opciones=(list:string[][],actual:string)=>list.map(([k,v])=>'<option value="'+escapeHTML(k)+'"'+(k===actual?' selected':'')+'>'+escapeHTML(v)+'</option>').join('');
const grupo=(obj:Record<string,[string,number]>,actual:string)=>opciones(Object.entries(obj).map(([k,[v]])=>[k,v]),actual);
async function leerDatos(nombre:string){
  const r=await fetch('./data/'+nombre+'.json');
  if(!r.ok)throw Error('Archivo no disponible: '+nombre);
  return r.json();
}
function gruposCatalogo(){
  const grupos=new Map<string,Liga[]>();
  for(const l of ligas){const titulo=l.grupo||'Ligas varoniles';if(!grupos.has(titulo))grupos.set(titulo,[]);grupos.get(titulo)!.push(l);}
  return grupos;
}
const KEY='cancha-lab-analisis-v1';
let ligas:Liga[]=[], liga:Liga, local:string, visita:string, esc=inicial(), pane='resumen', vista='inicio', guardados:Guardado[]=[], aviso:number;
// Crear los selectores solo al abrir un pronóstico y conservar la elección entre vistas.
let estimaciones:ReturnType<typeof crearEstimaciones>|undefined;
let directoUI:ReturnType<typeof crearDirecto>;
const extras:Record<string,Legacy>={}, estadosExtras=new Map();
const esLigaNueva=(l:Liga)=>['saudi-pro','super-lig'].includes(l.id);
const archivoExtras=(l=liga)=>esLigaNueva(l)?'estadisticas-nuevas':l.grupo?'estadisticas-competiciones':'estadisticas';
const descargasExtras=new Map();
function leerExtras(archivo:string){
  if(!descargasExtras.has(archivo)){
    const descarga=leerDatos(archivo).then(data=>{
      if(!Object.values<Legacy>(data).length||!Object.values<Legacy>(data).every(v=>Array.isArray(v.partidos)&&v.fuente))throw Error();
      return data;
    }).catch(error=>{descargasExtras.delete(archivo);throw error;});
    descargasExtras.set(archivo,descarga);
  }
  return descargasExtras.get(archivo);
}
async function cargarExtras(reintentar=false){
  const archivo=archivoExtras(), estado=estadosExtras.get(archivo);
  if(estado && !(reintentar && estado==='error'))return;
  estadosExtras.set(archivo,'pendiente');
  $('retryMarkets').hidden=true;
  try{
    const data=await leerExtras(archivo);
    Object.assign(extras,data);
    estadosExtras.set(archivo,'listo');
  }catch{estadosExtras.set(archivo,'error');}
  if(vista==='analisis' && pane==='resumen' && archivoExtras()===archivo)pintar();
}
const idActual=()=>JSON.stringify([liga.id,local,visita]);
try {const data=JSON.parse(localStorage.getItem(KEY)||'[]');if(Array.isArray(data)) guardados=data.filter(x=>x && typeof x.id==='string' && x.esc && typeof x.esc==='object');} catch {}
const modal=$('modal');
function abrir(titulo:string,contenido:string){$('modalTitle').textContent=titulo;$('modalBody').innerHTML=contenido;pintarIconos($('modalBody'));if(!modal.open) modal.showModal();}
$('closeModal').onclick=()=>modal.close();
if(!('closedBy' in modal))modal.addEventListener('click',e=>{if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close();}});
function mensaje(s:string){$('message').textContent=s;clearTimeout(aviso);aviso=setTimeout(()=>$('message').textContent='',3800);}
function persistir(lista:Guardado[]){try{localStorage.setItem(KEY,JSON.stringify(lista));guardados=lista;return true;}catch{mensaje('El navegador no pudo guardar el análisis en este dispositivo.');return false;}}
function avisoEscudo(equipo:string) {
  return '<span class="missing-crest" role="img" aria-label="Escudo pendiente de '+escapeHTML(nombre(equipo))+'">Sin escudo</span>';
}
function crest(equipo:string, competicion=liga, principal=false) {
  const archivo=competicion?.escudos?.[equipo]||(escudosLocales as Record<string,string>)[competicion?.logosRemotos?.[equipo]];
  if (!archivo) {
    const remota=competicion?.logosRemotos?.[equipo];
    if (remota?.startsWith('https://a.espncdn.com/')) return '<img src="'+escapeHTML(remota)+'" data-club="'+escapeHTML(equipo)+'" alt="" width="500" height="500" decoding="async">';
    return avisoEscudo(equipo);
  }
  const ruta='assets/escudos/', fichero=encodeURIComponent(archivo), original=ruta+fichero;
  const tamano=principal?'(max-width: 740px) 64px, 104px':'34px';
  const variantes=archivo.endsWith('.webp')
    ? ' srcset="'+ruta+'mini/'+fichero+' 192w, '+original+' 500w" sizes="'+tamano+'"'
    : '';
  return '<img src="'+original+'"'+variantes+' data-club="'+escapeHTML(equipo)+'" alt="" width="500" height="500" decoding="async">';
}
document.addEventListener('error', event=>{
  const img=event.target as HTMLImageElement;
  if (!img.matches?.('img[data-club]')) return;
  if (img.hasAttribute('srcset') && img.currentSrc && img.currentSrc!==img.src) {
    img.removeAttribute('srcset');
    img.removeAttribute('sizes');
    return;
  }
  img.outerHTML=avisoEscudo(img.dataset.club!);
},true);
function clubConEscudo(equipo:string, competicion=liga) {
  return '<span class="club-id">'+crest(equipo,competicion)+escapeHTML(nombre(equipo))+'</span>';
}
const listaTabs=$('tabsAnalisis'), tabs=[...listaTabs.querySelectorAll<HTMLElement>('[role="tab"]')];
const focoNativo='focusGroup' in listaTabs;
function pintarTabs(){
  for(const tab of tabs){
    const activa=tab.dataset.pane===pane;
    tab.setAttribute('aria-selected',String(activa));
    tab.toggleAttribute('focusgroupstart',activa);
    if(focoNativo)tab.removeAttribute('tabindex');
    else tab.tabIndex=(listaTabs.contains(document.activeElement)?tab===document.activeElement:activa)?0:-1;
    $(tab.dataset.pane!).hidden=!activa;
  }
}
if(!focoNativo){
  listaTabs.addEventListener('keydown',e=>{
    const i=tabs.indexOf(e.target as HTMLElement);
    if(i<0 || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey)return;
    const indices:Record<string,number>={ArrowRight:(i+1)%tabs.length,ArrowLeft:(i+tabs.length-1)%tabs.length,Home:0,End:tabs.length-1};
    if(!Object.hasOwn(indices,e.key))return;
    e.preventDefault();
    const destino=tabs[indices[e.key]];
    tabs.forEach(tab=>tab.tabIndex=tab===destino?0:-1);
    destino.focus();
  });
  listaTabs.addEventListener('focusout',e=>{
    if(!listaTabs.contains(e.relatedTarget as Node|null))tabs.forEach(t=>t.tabIndex=t.dataset.pane===pane?0:-1);
  });
}
const consultarHistorial=crearHistorial();
let fichaVisible='';
function urlSofa() {
  if (esc.enlace) return esc.enlace;
  if (liga.id==='laliga' && claveCruce(liga,local,visita)==='83-90')
    return 'https://www.sofascore.com/es/football/match/deportivo-de-la-coruna-fc-barcelona/rgbsHgb';
  return liga.referencia || liga.sofa;
}
function pintarRecientes(){
  $('recentCutoff').textContent=(liga.formaReciente?'Últimos encuentros registrados hasta el ':'Partidos de '+liga.nombre+' hasta el ')+fecha(liga.hasta)+', del más reciente al más antiguo.';
  $('recentMatches').innerHTML=[local,visita].map(equipo=>{
    const filas=ultimosDelEquipo(liga,equipo).map(([d,h,v,a,b,torneo]:Legacy[])=>{
      const casa=h===equipo, diferencia=casa?a-b:b-a, signo=diferencia>0?'V':diferencia<0?'D':'E';
      return '<li><time datetime="'+d+'">'+fecha(d)+'</time><span>'+escapeHTML(nombre(casa?v:h))+'<small>'+(casa?'En casa':'De visita')+(torneo?' · '+escapeHTML(torneo):'')+'</small></span><strong aria-label="Goles a favor y en contra">'+(casa?a:b)+'–'+(casa?b:a)+'</strong><b data-signo="'+signo+'" title="'+formNames[signo]+'">'+signo+'</b></li>';
    }).join('');
    return '<section><h3>'+clubConEscudo(equipo)+'</h3><ul>'+filas+'</ul></section>';
  }).join('');
  const filas=[...ultimosDelEquipo(liga,local),...ultimosDelEquipo(liga,visita)];
  $('recentMatches').querySelectorAll<HTMLElement>('time').forEach((t,i)=>completarHorario(t,liga,filas[i]));
}
function enlaceFuente(valor:string) {
  if (valor==='archivo-A') return ['Archivo de selecciones','https://github.com/martj42/international_results/blob/master/results.csv'];
  if (/^\d+$/.test(valor)) return ['ESPN','https://www.espn.com.mx/futbol/partido/_/juegoId/'+valor];
  const archivos:Record<string,string>={'www.zerozero.pt':'Zerozero','diadejogo.pt':'Dia de Jogo','es.wikipedia.org':'Wikipedia','github.com':'Archivo histórico','www.rsssf.org':'RSSSF','www.sofascore.com':'SofaScore'};
  if (valor) {
    const url=new URL(valor);
    if (url.protocol==='https:' && archivos[url.hostname]) return [archivos[url.hostname],url.href];
  }
  return ['Football-Data','https://www.football-data.co.uk/data.php'];
}
function linkExterno(url:string,texto:string) {
  return '<a href="'+escapeHTML(url)+'" target="_blank" rel="noopener noreferrer">'+escapeHTML(texto)+'</a>';
}
async function pintarHistorial(forzar=false){
  if (pane!=='h2h' || vista!=='analisis') return;
  const ficha=idActual();
  if (!forzar && ficha===fichaVisible) return;
  fichaVisible=ficha;
  pintarRecientes();
  $('pastRows').replaceChildren();$('pastMore').replaceChildren();$('officialFilter').hidden=true;$('retryPast').hidden=true;
  $('pastStatus').textContent='Consultando los enfrentamientos…';
  try{
    const archivo=await consultarHistorial(liga);
    if (ficha!==idActual()) return;
    const par=claveCruce(liga,local,visita), alternativa=archivo.oficiales?.[par];
    $('officialFilter').hidden=!alternativa;
    const solo=Boolean(alternativa && $('officialOnly').checked);
    const filas=solo?alternativa:archivo.pares[par];
    if (!Array.isArray(filas)) throw Error();
    const equipos=new Map(liga.equipos.map(e=>[idClub(liga,e),e]));
    const cuenta=filas.length;
    const completa=archivo.revision?.[par] || {};
    const revision=solo?(completa.soloOficiales || {}):completa;
    let estado=solo?'Últimos cinco cruces oficiales registrados':'Últimos cinco enfrentamientos documentados';
    if (revision.estado==='archivo_selecciones' || (liga.id==='nations' && cuenta<5)) {
      estado='No hay suficientes enfrentamientos en el archivo de selecciones absolutas: '+cuenta+' de cinco';
    } else if (revision.primerOficial) {
      estado='Un enfrentamiento oficial confirmado. El club documentó que fue el primero';
    } else if (revision.estado==='insuficientes') {
      estado='No hay suficientes enfrentamientos documentados: '+cuenta+' de cinco. Revisamos el calendario oficial de '+nombre(revision.club)+' desde su debut en '+revision.desde;
    } else if (cuenta===0) {
      estado='No tenemos datos de este cruce. Existencia de partidos anteriores: no verificado';
    } else if (cuenta<5) {
      estado='Cobertura parcial: '+cuenta+' de cinco encuentros documentados. Más partidos: no verificado';
    }
    $('pastStatus').textContent=estado+'. Corte: '+fecha(archivo.hasta)+'.';
    const enlaces=[];
    if (revision.primerOficial) enlaces.push(linkExterno(revision.primerOficial,'Confirmación del club'));
    if (revision.ficha) enlaces.push(linkExterno(revision.ficha,'Ver el cruce en SofaScore'));
    if ((liga.grupo||esLigaNueva(liga)) && cuenta<5 && liga.referencia) enlaces.push(linkExterno(liga.referencia,'Consultar la competición'));
    if (cuenta<5 && !liga.grupo && !esLigaNueva(liga)) enlaces.push('<a href="cruces-pendientes.html">Ver la revisión de los cruces incompletos</a>');
    $('pastMore').innerHTML=enlaces.join(' · ');
    $('pastRows').innerHTML=filas.map(([d,h,v,a,b,torneo,evento,periodo],i)=>{
      const [proveedor,url]=enlaceFuente(evento);
      let fuente=linkExterno(url,proveedor);
      if (revision.sofa?.[i]) fuente+=' · '+linkExterno(revision.sofa[i],'Marcador en SofaScore');
      else if (cuenta<5 && !liga.grupo && !esLigaNueva(liga)) fuente+=' · SofaScore: no verificado';
      return '<div class="fila-h2h"><div class="datos-cruce"><time datetime="'+d+'">'+fecha(d)+'</time><span>'+escapeHTML(torneo)+'</span>'+fuente+'</div><div class="marcador-h2h">'+clubConEscudo(equipos.get(h)??"Equipo")+'<strong>'+a+' – '+b+'</strong>'+clubConEscudo(equipos.get(v)??"Equipo")+'</div>'+(periodo?'<small class="sub">'+(periodo==='penaltis'?'Se decidió en penaltis · marcador sin tanda':'Marcador tras prórroga')+'</small>':'')+'</div>';
    }).join('');
    $('pastRows').querySelectorAll<HTMLElement>('time').forEach((t,i)=>completarHorario(t,liga,filas[i],true));
  }catch{
    if (ficha!==idActual()) return;
    $('pastStatus').textContent='No se pudo cargar el histórico de este cruce.';
    $('retryPast').hidden=false;
  }
}
$('retryPast').onclick=()=>pintarHistorial(true);
$('officialOnly').onchange=()=>pintarHistorial(true);
function formaRow(equipo:string,datos:Resumen){return '<div class="formrow"><strong>'+clubConEscudo(equipo)+'</strong><div class="dots">'+(([...datos.forma] as (keyof typeof formNames)[]).map(v=>'<b class="'+({V:'w',E:'d',D:'l'}[v])+'" aria-label="'+formNames[v]+'" title="'+formNames[v]+'">'+v+'</b>').join('')||'Sin muestra')+'</div></div>';}
function filaStat(a:unknown,etiqueta:string,b:unknown){return '<div class="statrow"><strong class="localColor">'+escapeHTML(a)+'</strong><span>'+escapeHTML(etiqueta)+'</span><strong class="awayColor">'+escapeHTML(b)+'</strong></div>';}
const consultarContexto=crearConsultaContexto();
const cuotas=iniciarCuotas($('cuotas'));
const radar=iniciarRadar($('radar'));
const centroIA=crearCentro();
let predRadar:number[];
const pronosticoPersonal=iniciarPronosticoPersonal($('personalForm'));
let partidoAgenda:Legacy=null, selloFicha='', bajasPrevias:Legacy=null;
let claveContexto='', contexto:Legacy=null, ligaPronostico:Liga|null=null, intentoContexto=0;
function prepararContexto(){
  const clave=idActual()+'#'+(partidoAgenda?.id||'');
  if(claveContexto===clave && Date.now()-intentoContexto<300000)return;
  claveContexto=clave;intentoContexto=Date.now();contexto=null;ligaPronostico=liga;
  const origen=liga, ids=[idClub(liga,local),idClub(liga,visita)], intento=intentoContexto;
  consultarContexto(origen,ids,new Date(),partidoAgenda?.id).then(dato=>{
    if(claveContexto!==clave || intento!==intentoContexto)return;
    contexto=dato;ligaPronostico=dato.base;
    if(vista==='analisis')pintar();
  }).catch(()=>{
    if(claveContexto!==clave || intento!==intentoContexto)return;
    contexto={tabla:[],encuentro:null,completo:false,hora:null};
    if(vista==='analisis')pintar();
  });
}
function pintarPrevia(){
  if(!liga || vista!=='analisis' || pane!=='resumen')return;
  const ids=[idClub(liga,local),idClub(liga,visita)], e=contexto?.encuentro;
  const p=partidoAgenda && (!e || partidoAgenda.id!==e.id || partidoAgenda.consultado>contexto.hora) ? partidoAgenda : e;
  radar(p,JSON.stringify([liga.id,local,visita,p?.id]),predRadar,(p?.h?.id||p?.local)===ids[1]);
  cuotas.actualizar(p,liga,nombre(local),nombre(visita),(p?.h?.id||p?.local)===ids[1]);
  pronosticoPersonal.elegir({liga:liga.id,local,visita,nombreLocal:nombre(local),nombreVisita:nombre(visita),
    evento:p?.id,fecha:p?fechaEncuentro(p.inicio,p.horaConfirmada):null});
  const manual=!!esc.manual||esc.neutral||esc.lh!=='habitual'||esc.lv!=='habitual'||esc.th!=='normal'||esc.tv!=='normal';
  centroIA.preparar($('centroIA'),predRadar,p,ids,[nombre(local),nombre(visita)],manual);
  const sello=JSON.stringify([idActual(),manual,p?.id,p?.inicio,p?.horaConfirmada,p?.estado,p?.fase,p?.sede,contexto?.hora,Math.floor(Date.now()/(p?.estado==='in'?20000:60000))]);
  if(sello!==selloFicha){
    selloFicha=sello;bajasPrevias=null;
    const root=$('fichaPrevia');
    if(p){
      $('fechaPrevia').textContent=fechaEncuentro(p.inicio,p.horaConfirmada)+' · tu hora local';
      mostrarFichaPartido(root,{...p,liga,ids,eventos:contexto?.eventos||[],nombres:[nombre(local),nombre(visita)]},(parte:Legacy)=>{
        if(selloFicha!==sello || vista!=='analisis')return;
        void centroIA.recibir(parte,liga,ids,contexto?.eventos||[]);
        cuotas.confirmar(p.id,parte);
        bajasPrevias=parte.bajas;pintarTextoPrevia();
      });
    }else {root.replaceChildren();$('fechaPrevia').textContent=contexto?'Escenario sin partido verificado. Sede y clima pendientes.':'Buscando la ficha del encuentro…';}
  }else if(!p && contexto)$('fechaPrevia').textContent='Escenario sin partido verificado. Sede y clima pendientes.';
  pintarTextoPrevia();
}
function pintarTextoPrevia(){
  const base=ligaPronostico||liga, bloque=$('resumenEquipos');
  const paneles=[local,visita].map((equipo,i)=>{
    const caja=document.createElement('div'),h=document.createElement('h3'),forma=document.createElement('p'),baja=document.createElement('small');
    h.textContent=nombre(equipo);
    forma.textContent=resumenEquipoPrevia(base,equipo,contexto?.tabla?.[i],contexto?.encuentro?.ida,idClub(liga,equipo));
    baja.textContent=bajasPrevias?.[i]||'Bajas: no verificado.';
    caja.append(h,forma,baja);return caja;
  });
  bloque.replaceChildren(...paneles);
}
function pintarContexto(pred:number[]){
  const bloque=$('posiciones'),titulo=$('contextoObjetivo');
  bloque.replaceChildren();$('contextoFuente').textContent='';
  if(!contexto){titulo.textContent='Consultando el calendario y la tabla de ESPN…';return;}
  const e=contexto.encuentro,ids=[idClub(liga,local),idClub(liga,visita)];
  const equipos=[nombre(local),nombre(visita)];
  if(e?.ida){
    const ida=e.ida, i=ida.equipos.indexOf(ids[0]),diferencia=ida.goles[i]-ida.goles[1-i];
    const lado=diferencia>0?1:0, margen=Math.abs(diferencia);
    const [gl,gv]=lado?[pred[4],pred[3]]:[pred[3],pred[4]];
    const p=margenVuelta(gl,gv,margen);
    titulo.textContent='Ida: '+equipos[0]+' '+ida.goles[i]+'–'+ida.goles[1-i]+' '+equipos[1]+'. '+
      (margen?equipos[lado]+' necesita ganar por '+margen+' para igualar el global. ':'El global está empatado. ')+
      'A 90 minutos, '+equipos[lado]+' tiene un '+Math.round(100*p.igualar)+' % de dejar igualado el global y un '+Math.round(100*p.superar)+' % de terminar por delante, según este escenario.'+
      (e.local!==ids[0]?' La sede del escenario está invertida.':'');
    const a=document.createElement('a');a.href='https://www.espn.com/soccer/match/_/gameId/'+encodeURIComponent(ida.id);a.target='_blank';a.rel='noopener';a.textContent='Ver el partido de ida';bloque.append(a);
  }else if(e?.vuelta) titulo.textContent='Vuelta confirmada. Marcador de ida: no verificado.';
  else if(e) titulo.textContent='Partido del '+fecha(e.fecha)+'. El calendario no indica una vuelta de eliminatoria.';
  else titulo.textContent=contexto.completo?'Sin partido confirmado para este cruce en los próximos 21 días.':'Calendario no verificado.';
  contexto.tabla.forEach((t:Legacy,i:number)=>{
    if(!t)return;
    const linea=document.createElement('p');
    linea.textContent=equipos[i]+' · '+t.pos+'.º, '+t.pts+' puntos en '+t.pj+' partidos'+
      (t.objetivo?' · '+(t.objetivo.diferencia?'a '+t.objetivo.diferencia+' puntos del ':'igualado en puntos con el ')+t.objetivo.pos+'.º, en otra zona de la tabla':'')+' · '+t.grupo;
    bloque.append(linea);
  });
  const hayTabla=contexto.tabla.some(Boolean);
  $('contextoFuente').textContent=(hayTabla?'Tabla actual de ESPN. La posición y los puntos aportan contexto.':'Tabla actual: no verificado.')+
    (contexto.hora?' Consulta: '+contexto.hora.toLocaleTimeString('es-MX',{hour:'2-digit',minute:'2-digit'})+'.':'');
}
function mediasOcasiones(base:Liga,equipo:string){
  const recientes=base.partidos.filter(p=>p[1]===equipo||p[2]===equipo).slice(-8);
  const valores=recientes.map(p=>[base.ocasiones?.[clavePartido(p)],p[1]===equipo?0:1]);
  return [0,2].map(k=>{
    const serie=valores.map(([v,lado])=>v?.[lado+k]).filter(Number.isFinite);
    return serie.length?num(serie.reduce((a,b)=>a+b,0)/serie.length)+' ('+serie.length+' PJ)':'Sin dato';
  });
}
function enlaceVista(destino=vista){
  const url=new URL(document.URL);
  for(const clave of ['vista','liga','local','visita','seccion'])url.searchParams.delete(clave);
  if(destino==='directo'){
    const opcion=$('liveFilter').value;
    url.searchParams.set('vista',opcion==='proximos'?'proximos':opcion==='all'?'jornada':'directo');
  }else if(destino!=='inicio')url.searchParams.set('vista',destino);
  if(destino==='directo'&&$('liveLeague').value)url.searchParams.set('liga',$('liveLeague').value);
  if(destino==='analisis'){
    url.searchParams.set('liga',liga.id);
    for(const [clave,equipo] of [['local',local],['visita',visita]]){
      const id=idClub(liga,equipo);
      if(id)url.searchParams.set(clave,id);
    }
    if(pane!=='resumen')url.searchParams.set('seccion',pane);
  }
  url.hash='';
  return url;
}
function actualizarRuta(){
  const url=enlaceVista();
  if(url.href!==document.URL)window.history.pushState(null,'',url);
}
function irA(destino:string){
  vista=destino;pintar();actualizarRuta();
  $(destino==='inicio'?'inicioTitulo':'title').focus();
}
async function compartirCruce(){
  const url=enlaceVista('analisis').href;
  try{
    await navigator.clipboard.writeText(url);
    mensaje('Enlace al cruce copiado.');
  }catch{
    abrir('Compartir cruce','<label>Enlace al cruce <input id="urlCompartir" readonly autofocus></label>');
    const campo=$('urlCompartir');campo.value=url;campo.select();
  }
}
function restaurarRuta(){
  const q=new URL(document.URL).searchParams, destino=q.get('vista');
  if(liga && (destino==='inicio'||(!destino&&!q.has('liga')))){vista='inicio';pintar();return;}
  const primera=ligas.find(l=>l.id===q.get('liga'))||ligas[0];
  const sugeridos={premier:['Arsenal','Chelsea'],'liga-mx':['Club America','Guadalajara Chivas']}[primera.id]||[];
  const equipo=(id:string|null)=>primera.equipos.find(n=>id && idClub(primera,n)===id);
  const h=equipo(q.get('local'))||primera.equipos.find(n=>n===sugeridos[0])||primera.equipos[0];
  const v=equipo(q.get('visita'))||sugeridos[1];
  const visitaNueva=primera.equipos.includes(v)&&v!==h?v:primera.equipos.find(n=>n!==h);
  if(liga!==primera||local!==h||visita!==visitaNueva){
    liga=primera;local=h;visita=visitaNueva!;esc=inicial();partidoAgenda=null;
    fichaVisible='';$('officialOnly').checked=false;
  }
  pane=tabs.some(t=>t.dataset.pane===q.get('seccion'))?q.get('seccion')!:'resumen';
  if(['directo','proximos','jornada'].includes(destino??"")){
    $('liveLeague').value=q.get('liga')||'';
    directoUI.verJornada(destino==='proximos'?'proximos':destino==='jornada'?'all':'in');
    vista='directo';
  }else if(destino==='guardados')vista='guardados';
  else if(destino==='pronosticos'||(destino==='analisis'&&!q.has('local')))vista='pronosticos';
  else if(destino==='analisis'||q.has('liga'))vista='analisis';
  else vista='inicio';
  pintar();
}
let entradaGemini:Legacy=null, claveGemini='';
// Renderiza texto sin HTML de terceros. Solo se calcula para el detalle abierto.
function pintarPicks(informe:ReturnType<typeof informePicks>){
  const root=$('picks');
  const texto=(tag:string,t:string)=>{const n=document.createElement(tag);n.textContent=t;return n;};
  const lista=document.createElement('ol');
  for(const [i,r] of informe.picks.entries()){
    const item=document.createElement('li');
    item.append(texto('small','0'+(i+1)+' · '+r.grupo),texto('b',(100*r.p).toFixed(1)+' %'),
      texto('h3',r.titulo),texto('p',r.motivo),texto('span',r.muestra));
    lista.append(item);
  }
  const conjunta=texto('div',informe.conjunta===null?'Usa estas opciones por separado.':
    informe.combinacion+' · '+(informe.conjunta*100).toFixed(1)+' % de cumplirse en el mismo partido.');
  conjunta.className='conjunta';
  root.replaceChildren(texto('h2','Tres picks previos · 90 minutos'),texto('p','Ordenados por probabilidad y antecedentes disponibles. Hasta cinco partidos por club, sin repetir cruces. Sin garantía de acierto.'),
    lista,conjunta,...informe.notas.map(t=>texto('p',t)));
  // Los ejemplos explican las condiciones sin confundir simulaciones con resultados.
  if(informe.explicacion.length){
    const ejemplos=document.createElement('details');
    ejemplos.className='ejemplos-picks';
    ejemplos.open=root.dataset.grupo===informe.combinacion&&root.dataset.ejemplos==='true';
    root.dataset.grupo=informe.combinacion;
    ejemplos.ontoggle=()=>{if(ejemplos.isConnected)root.dataset.ejemplos=String(ejemplos.open);};
    ejemplos.append(texto('summary','¿Qué marcadores cumplen los picks?'),
      texto('p','Simulación a 90 minutos. Se suman los marcadores compatibles porque los picks comparten el mismo resultado.'));
    for(const linea of informe.explicacion)ejemplos.append(texto('p',linea));
    conjunta.append(ejemplos);
  }
  // Conservar la expansión durante el refresco del mismo cruce.
  if(informe.sedes.length){
    const clave=JSON.stringify(informe.sedes.map(s=>s.titulo));
    const bloque=document.createElement('details');
    bloque.className='forma-sede';
    bloque.open=root.dataset.sede===clave&&root.dataset.expandido==='true';
    root.dataset.sede=clave;
    bloque.ontoggle=()=>{if(bloque.isConnected)root.dataset.expandido=String(bloque.open);};
    bloque.append(texto('summary','Forma por sede'),texto('p','Más reciente primero · G ganó, E empató, P perdió.'));
    for(const fila of informe.sedes){
      const linea=texto('div','');
      linea.append(texto('strong',fila.titulo));
      for(const resultado of fila.serie){
        const marca=texto('span',resultado);
        marca.dataset.signo=resultado;
        linea.append(marca);
      }
      linea.append(texto('p',fila.detalle));
      bloque.append(linea);
    }
    root.append(bloque);
  }
  // Los porcentajes quedan escritos incluso con alto contraste o sin barras.
  const rangos=document.createElement('details');
  rangos.className='rangos-goles';
  rangos.open=root.dataset.rangos==='true';
  rangos.ontoggle=()=>{if(rangos.isConnected)root.dataset.rangos=String(rangos.open);};
  rangos.append(texto('summary','Goles por equipo y en total'));
  for(const fila of informe.rangos){
    const grupo=texto('section','');
    grupo.append(texto('h3',fila.nombre));
    const barras=texto('div','');
    for(const [i,valor] of fila.valores.entries()){
      const barra=texto('span',fila.lineas[i]);
      barra.style.setProperty('--valor',valor+'%');
      barra.append(texto('b',valor+' %'));
      barras.append(barra);
    }
    grupo.append(barras);
    rangos.append(grupo);
  }
  rangos.append(texto('p','Cada fila suma 100 %. El signo + incluye esa cantidad y todas las superiores. Porcentajes redondeados.'));
  root.append(rangos);
  $('score').textContent=informe.central.join(' – ');
  $('detalleCentral').textContent='Mediana de goles por equipo · '+(informe.exacta*100).toFixed(1)+' % de que termine exactamente así.';
  $('goleadas').textContent=informe.amplitud.join('   /   ');
}
function pintarMarcadores(pred:number[]){
  const formatear=new Intl.NumberFormat('es-MX',{style:'percent',maximumFractionDigits:1});
  $('marcadoresProbables').replaceChildren(...marcadoresProbables(pred[3],pred[4]).map(m=>{
    const fila=document.createElement('li');
    fila.textContent=m.a+'–'+m.b+' · '+formatear.format(m.prob);
    return fila;
  }));
  entradaGemini={liga:liga.id,local,visita,golesLocal:pred[3],golesVisita:pred[4]};
  const siguiente=JSON.stringify(entradaGemini);
  if(claveGemini!==siguiente){
    claveGemini=siguiente;$('geminiResultado').textContent='';$('geminiBtn').disabled=false;
  }
}
async function pedirGemini(){
  const clave=claveGemini, boton=$('geminiBtn'), salida=$('geminiResultado');
  boton.disabled=true;salida.textContent='Consultando a Gemini…';
  try{
    const r=await fetch('./api/gemini/analisis',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(entradaGemini)});
    const d=await r.json();
    if(clave!==claveGemini)return;
    salida.textContent=r.ok?'Escenario sugerido '+d.marcador+' ('+d.probabilidad+' % según el modelo). '+d.comentario:d.mensaje;
  }catch{
    if(clave===claveGemini)salida.textContent='Gemini no está disponible en este momento.';
  }finally{if(clave===claveGemini)boton.disabled=false;}
}
function pintar(){
  const agenda=vista==='pronosticos';
  $('cartelera').hidden=!agenda;cartelera?.mostrar(agenda);
  const activo=vista==='analisis',directo=vista==='directo',guardado=vista==='guardados',inicio=vista==='inicio';
  for(const b of document.querySelectorAll<HTMLButtonElement>('.atajos button'))b.setAttribute('aria-current',b.dataset.vista===(activo?'pronosticos':vista)?'page':'false');
  $('homeView').hidden=!inicio;$('viewHeading').hidden=inicio;
  $('selectBtn').hidden=!activo;
  $('navHome').setAttribute('aria-current',inicio?'page':'false');
  for(const [id,seleccionado] of [['navAnalysis',activo||agenda],['navLive',directo],['navSaved',guardado]] as const)$(id).setAttribute('aria-current',seleccionado?'page':'false');
  $('inicioGuardadosTexto').textContent=guardados.length?guardados.length+' '+(guardados.length===1?'cruce guardado':'cruces guardados'):'Recupera tus cruces guardados.';
  $('analysis').hidden=!activo;$('savedView').hidden=!guardado;$('liveView').hidden=!directo;
  $('navSaved').classList.toggle('active',guardado);$('navAnalysis').classList.toggle('active',activo||agenda);$('navLive').classList.toggle('active',directo);
  $('title').textContent=agenda?'Pronósticos':activo?'Análisis de partido':directo?($('liveFilter').value==='proximos'?'Próximos partidos':'Jornada de partidos'):inicio?'Inicio':'Mis análisis';
  $('pageKicker').textContent=directo?'JORNADA':'PREPARTIDO';
  $('crumbPage').textContent=$('title').textContent;$('savedCount').textContent=String(guardados.length);
  directoUI?.mostrar(vista,liga,local,visita);
  $('leagueNav').querySelectorAll<HTMLElement>('button').forEach(b=>b.setAttribute('aria-current',String(activo&&b.dataset.liga===liga.id)));
  if(!activo){if(guardado){pintarGuardados();pronosticoPersonal.mostrarGuardados();}return;}
  prepararContexto();
  const base=ligaPronostico!;
  const {hogar,fuera,pred,muestras,impacto}=calcular(base,local,visita,esc,base.fechaPronostico||partidoAgenda?.inicio||base.hasta);
  predRadar=pred;pintarContexto(pred);pintarPrevia();
  pintarEscenarios($('escenariosPartido'),pred,base,local,visita,nombre);
  if(pane==='resumen'){
    cargarExtras();
    const estado=estadosExtras.get(archivoExtras());
    $('retryMarkets').hidden=estado!=='error';
    estimaciones??=crearEstimaciones($('marketRows'));
    estimaciones({liga,local,visita,nombre,neutral:esc.neutral,pred,extra:extras,estado,antesDe:base.fechaPronostico});
  }
  $('heroLeague').textContent=liga.nombre;$('heroLeagueLogo').innerHTML=logoLiga(liga.id);$('homeName').textContent=nombre(local);$('awayName').textContent=nombre(visita);
  $('crestHome').innerHTML=crest(local,liga,true);$('crestAway').innerHTML=crest(visita,liga,true);$('venueText').textContent=esc.neutral?'Escenario · sede neutral':partidoAgenda?fechaEncuentro(partidoAgenda.inicio,partidoAgenda.horaConfirmada):'Escenario · local vs. visitante';$('cutoff').textContent=base.hasta?'Datos al '+fecha(base.hasta)+(base.incorporados?' · incluye finales de ESPN':''):'Sin partidos anteriores';
  const item=guardados.find(x=>x.id===idActual()),igual=item && JSON.stringify(item.esc)===JSON.stringify(esc);
  $('saveBtn').setAttribute('aria-pressed',String(Boolean(igual)));$('saveBtn').querySelector('span')!.textContent=igual?'Guardado':item?'Actualizar':'Guardar';$('saveBtn').setAttribute('aria-label',igual?'Análisis guardado':item?'Actualizar análisis guardado':'Guardar análisis');
  const porcent=porcentajes(pred.slice(0,3));
  $('probabilities').innerHTML=porcent.map((n,i)=>'<div><small>'+['Local','Empate','Visita'][i]+'</small><strong class="'+['localColor','drawColor','awayColor'][i]+'">'+n+'<span class="pct">%</span></strong></div>').join('');
  $('alcanceModelo').textContent=esc.manual?'Estimación a 90 minutos · estadísticas manuales':muestras.some((n:number)=>n<5)?'Estimación a 90 minutos · menos de cinco partidos para al menos un equipo':'Estimación a 90 minutos';
  // Solo se dibuja en el análisis abierto, sin recalcular el modelo de cada tarjeta.
  const lectura=lecturaPrevia(pred,muestras);
  const tituloLectura=document.createElement('strong'),brecha=document.createElement('b');
  tituloLectura.textContent=lectura.lider;
  brecha.textContent=lectura.margen+' pp';
  brecha.title='Diferencia en puntos porcentuales entre las dos primeras opciones';
  const comparacion=document.createElement('span'),origen=document.createElement('small');
  comparacion.textContent=lectura.comparacion;
  origen.textContent=lectura.base;
  $('lecturaPrevia').replaceChildren(tituloLectura,brecha,comparacion,origen);
  panelMapa($('mapaGoles'),idActual(),pred,esc.manual?[]:base.partidos,local,visita,esc.neutral,esc.manual?null:(base.fechaPronostico||base.hasta));
  mostrarMargenes(pred);
  compararMotores(base,local,visita,pred,esc);
  const diferencia=$('diferenciaEscenario');
  const escenarioBase=inicial();
  const ajustado=esc.manual||esc.neutral||(['lh','lv','th','tv'] as const).some(k=>esc[k]!==escenarioBase[k]);
  diferencia.hidden=!ajustado;
  if(ajustado){
    const baseP=porcentajes(calcular(base,local,visita,escenarioBase,base.fechaPronostico||partidoAgenda?.inicio||base.hasta).pred.slice(0,3));
    const cambio=(p:number)=>p===0?'sin cambio':(p>0?'+':'−')+Math.abs(p)+' pp';
    diferencia.textContent='Frente al escenario base: local '+cambio(porcent[0]-baseP[0])+', empate '+cambio(porcent[1]-baseP[1])+', visita '+cambio(porcent[2]-baseP[2])+'.';
  }
  $('probbar').innerHTML=porcent.map(n=>'<b style="flex:'+n+'"></b>').join('');
  const contextoPicks=partidoAgenda&&partidoAgenda.id!==contexto?.encuentro?.id?null:contexto;
  montarSimulacion($('simulacionMC'),idActual()+'#'+(partidoAgenda?.id||''),pred,
    esc.manual||esc.neutral?null:contextoPicks,[idClub(liga,local),idClub(liga,visita)]);
  pintarPicks(informePicks(pred,base.partidos,local,visita,{neutral:esc.neutral,manual:!!esc.manual,
    ids:[idClub(liga,local),idClub(liga,visita)],contexto:contextoPicks} as Legacy));
  pintarMarcadores(pred);
  const variaciones=impacto?.();
  const tendencia=(equipo:string,datos:Resumen,i:number)=>{
    const fila=formaRow(equipo,datos),r=variaciones?.[i];
    if(!r)return fila;
    const puntos=Math.round(r.puntos*10)/10;
    const efecto=puntos===0?'Sin cambio apreciable':(puntos>0?'+':'')+num(puntos)+' pp';
    return fila+'<div class="balance-forma"><span>'+r.favor+' a favor · '+r.contra+' en contra</span><b>'+efecto+'</b></div>'+
      '<small class="sub">Datos de ocasiones en '+r.ocasiones+' de '+r.n+' partidos</small>';
  };
  $('formRows').innerHTML=tendencia(local,hogar,0)+tendencia(visita,fuera,1);
  $('explicaForma').hidden=!variaciones?.some(Boolean);
  $('sampleNote').textContent=(esc.manual?'Estadísticas introducidas a mano.':esc.neutral?'Últimos ocho partidos en cualquier sede.':'Últimos ocho del local en casa y del visitante fuera.')+' '+nombre(local)+' / '+nombre(visita)+'.';
  const ocasionesH=mediasOcasiones(base,local),ocasionesV=mediasOcasiones(base,visita);
  $('statRows').innerHTML=filaStat(hogar.pj,'Partidos en la muestra',fuera.pj)+filaStat(hogar.gf,'Goles a favor',fuera.gf)+filaStat(hogar.gc,'Goles en contra',fuera.gc)+filaStat(num(pred[3]),'Goles estimados por el modelo',num(pred[4]))+
    (muestras?filaStat(muestras[0],'Partidos previos usados por el modelo',muestras[1]):'')+
    filaStat(ocasionesH[0],'Tiros a puerta por partido · últimos 8',ocasionesV[0])+filaStat(ocasionesH[1],'xG a favor por partido · últimos 8',ocasionesV[1])+
    '<div class="scoreline">Más de 2.5 goles<strong>'+Math.round(pred[7]*100)+'%</strong></div><div class="scoreline">Ambos equipos marcan<strong>'+Math.round(pred[8]*100)+'%</strong></div>';
  pintarHistorial();
  const cambios=[esc.neutral?'Sede neutral':'',esc.lh!=='habitual'?nombre(local)+' · '+plantillas[esc.lh][0]:'',esc.lv!=='habitual'?nombre(visita)+' · '+plantillas[esc.lv][0]:'',esc.th!=='normal'?nombre(local)+' · '+tacticas[esc.th][0]:'',esc.tv!=='normal'?nombre(visita)+' · '+tacticas[esc.tv][0]:'',esc.manual?'Estadísticas manuales':''].filter(Boolean);
  $('scenarioDetail').textContent=cambios.join(' / ')||'Ajusta la convocatoria, el planteamiento y la sede del partido.';
  $('sourceName').textContent=esc.manual?'Datos manuales + histórico':liga.fuente||'Histórico de Football-Data.co.uk';
  $('sofaLink').href=urlSofa();$('refLabel').textContent=liga.referencia&&!esc.enlace?'Consultar competición':'Consultar en SofaScore';
  $('historicScope').hidden=!liga.alcance;$('historicScope').textContent=liga.alcance||'';
  $('sourcesBase').hidden=Boolean(liga.grupo||esLigaNueva(liga));
  pintarTabs();
}
function cambiar(l:Liga,h:string,v:string,estado=inicial(),evento:Legacy=null){directoUI?.seleccionar(evento);partidoAgenda=evento;fichaVisible='';$('officialOnly').checked=false;liga=l;local=h;visita=v;esc=structuredClone(estado);pane='resumen';irA('analisis');}
function elegir(pref=liga,club:string|null=null){
  abrir('Elegir partido','<form id="matchForm"><div class="controls"><label class="wide">Competición<select id="selLiga" autofocus></select></label><label>Equipo local<span class="team-select"><span class="select-crest" id="previewH"></span><select id="selH"></select></span></label><label>Equipo visitante<span class="team-select"><span class="select-crest" id="previewV"></span><select id="selV"></select></span></label></div><button id="invertirClubes" class="textbutton" type="button">⇄ Intercambiar local y visitante</button><p class="sub">Puedes simular cualquier cruce entre equipos de la misma liga.</p><div class="actions"><button class="btn primary" type="submit">Analizar partido</button></div></form>');
  $('selLiga').innerHTML=[...gruposCatalogo()].map(([titulo,lista])=>'<optgroup label="'+escapeHTML(titulo)+'">'+opciones(lista.map(l=>[l.id,l.nombre+' · '+l.pais]),pref.id)+'</optgroup>').join('');
  const elegida=()=>ligas.find(l=>l.id===$('selLiga').value)!;
  function actualizarEscudos() {
    $('previewH').innerHTML=crest($('selH').value,elegida());
    $('previewV').innerHTML=crest($('selV').value,elegida());
  }
  function actualizarVisita(anterior:string=""){const t=elegida().equipos.filter(x=>x!==$('selH').value);$('selV').innerHTML=opciones(t.map(x=>[x,nombre(x)]),t.includes(anterior)?anterior:t[0]);actualizarEscudos();}
  function equipos(){const l=elegida();$('selH').innerHTML=opciones(l.equipos.map(x=>[x,nombre(x)]),l.id===liga.id?local:l.equipos[0]);actualizarVisita(l.id===liga.id?visita:l.equipos[1]);}
  equipos();$('selLiga').onchange=equipos;$('selV').onchange=actualizarEscudos;$('selH').onchange=()=>actualizarVisita($('selV').value);
  if(club&&pref.equipos.includes(club)){
    $('selH').value=club;actualizarVisita($('selV').value);
  }
  $('invertirClubes').onclick=()=>{
    const anterior=$('selH').value;
    $('selH').value=$('selV').value;actualizarVisita(anterior);
  };
  $('matchForm').onsubmit=e=>{e.preventDefault();const l=elegida(),h=$('selH').value,v=$('selV').value;cambiar(l,h,v);modal.close();$('title').focus();};
}
function pintarGuardados(){
  panelArchivo($('archivoOficial'),ligas);
  const tarjetas=guardados.map((item,i)=>{
    const competicion=ligas.find(l=>l.id===item.liga);
    const equipos=clubConEscudo(item.local,competicion)+' vs. '+clubConEscudo(item.visita,competicion);
    return '<article class="savedcard"><div><p class="sub">'+escapeHTML(competicion?.nombre||item.liga)+'</p>'+
      '<h2 class="club-pair">'+equipos+'</h2></div><div class="savedActions">'+
      '<button class="btn secondary" data-open="'+i+'">Abrir análisis</button>'+
      '<button class="iconbtn" data-remove="'+i+'" aria-label="Eliminar análisis guardado"><i data-icon="trash"></i></button></div></article>';
  });
  $('savedList').innerHTML=tarjetas.length?tarjetas.join(''):'<article class="panel"><h2>Todavía no hay análisis guardados</h2><p class="sub">Abre un partido y pulsa Guardar para conservar tus ajustes en este navegador.</p><div class="actions"><button class="btn primary" id="startSaved">Elegir partido</button></div></article>';
  pintarIconos($('savedList'));if($('startSaved'))$('startSaved').onclick=()=>irA('pronosticos');
  $('savedList').querySelectorAll<HTMLElement>('[data-open]').forEach(b=>b.onclick=()=>{const x=guardados[Number(b.dataset.open)],l=ligas.find(y=>y.id===x.liga);if(!l){mensaje('La liga de este análisis no está disponible.');return;}cambiar(l,x.local,x.visita,x.esc);});
  $('savedList').querySelectorAll<HTMLElement>('[data-remove]').forEach(b=>b.onclick=()=>{const i=Number(b.dataset.remove);if(persistir(guardados.filter((_,n)=>n!==i))){pintar();mensaje('Análisis eliminado de este navegador.');}});
}
function metodologia(){
  const base=claveContexto.startsWith(idActual()+"#")?ligaPronostico||liga:liga;
  const {pred}=calcular(base,local,visita,esc,base.fechaPronostico||partidoAgenda?.inicio||base.hasta);
  const [gana,empata,pierde]=porcentajes(pred.slice(0,3));
  const casa=escapeHTML(nombre(local)), fuera=escapeHTML(nombre(visita));
  abrir('Cómo se calcula el pronóstico','<div class="modeltext">'+
    (esc.manual?'<h3>1. Muestra manual</h3><p>Este escenario combina tus totales, el rendimiento reciente y hasta cinco cruces directos. Se añaden tres partidos de referencia para moderar muestras pequeñas.</p>':
    '<h3>1. Ataque y defensa frente al rival</h3><p>Partimos de los goles habituales de esta competición en casa y fuera. Después de cada partido comparamos lo que generó cada equipo con lo esperado frente a ese rival. Usamos goles esperados (xG) cuando existen, tiros a puerta como segunda opción y goles en todos los casos. El modelo 3.0 modera el efecto de un resultado aislado y conserva más historial. La diferencia en puntos porcentuales (pp) compara las dos primeras opciones redondeadas. No mide la fiabilidad. También medimos si el equipo limita las ocasiones del rival y cuánto suele generar ese rival. Así una victoria amplia ante una defensa débil no cuenta igual que ante una fuerte. Un recién ascendido empieza cerca del promedio.</p>')+
    '<h3>2. Leer el contexto</h3><p>La tabla muestra los puntos en juego y una ida confirmada permite calcular qué margen necesita el equipo en la vuelta. Una rotación o un cambio táctico solo modifican el escenario si los eliges en el simulador.</p>'+
    '<h3>3. Sumar marcadores</h3><p>Con una distribución de Poisson para cada equipo estimamos la probabilidad de cada marcador a 90 minutos. Sumamos el 1–0, 2–0, 2–1 y los demás triunfos locales para calcular la victoria local. Hacemos lo mismo con los empates y las victorias visitantes.</p>'+
    '<div class="model-example"><strong>En tu escenario actual</strong><p>'+casa+' tiene una media estimada de '+num(pred[3])+' goles y '+fuera+' de '+num(pred[4])+'. El reparto es '+gana+' % para '+casa+', '+empata+' % de empate y '+pierde+' % para '+fuera+'. El marcador individual más probable es '+pred[5]+'–'+pred[6]+'.</p></div>'+
    '<h3>Datos y alcance</h3><p>'+(liga.fuente?escapeHTML(liga.alcance||liga.nombre)+' Fuente: '+escapeHTML(liga.fuente):'Los marcadores de liga provienen de <a href="https://www.football-data.co.uk/data.php" target="_blank" rel="noopener">Football-Data.co.uk</a>')+'. El modelo supone que los goles de ambos equipos son independientes. En 4,905 partidos de 2026, el resultado más probable acertó el 52.46 %. La proyección central acertó el marcador exacto en el 11.72 %. Son resultados históricos de 18 competiciones, con diferencias por liga. La prueba cubre el modo automático, sin ajustes manuales. Puedes consultar convocatorias en SofaScore y ajustar el escenario a mano.</p></div>');
}
function editarEscenario(){
 const etiqueta=(text:string,id:string,html:string)=>'<label>'+escapeHTML(text)+'<select id="'+id+'">'+html+'</select></label>';
 const campos:Record<string,string>={pj:'Partidos',gf:'Goles a favor',gc:'Goles en contra',forma:'Forma (V, E, D)'};
 let cambiosManual=esc.manual!==null;
 abrir('Ajustar escenario','<form id="sceneForm"><div class="controls">'+etiqueta('Plantilla · '+nombre(local),'lh',grupo(plantillas,esc.lh))+etiqueta('Plantilla · '+nombre(visita),'lv',grupo(plantillas,esc.lv))+etiqueta('Planteamiento local','th',grupo(tacticas,esc.th))+etiqueta('Planteamiento visitante','tv',grupo(tacticas,esc.tv))+'<label class="wide checkline"><input type="checkbox" id="neutral" '+(esc.neutral?'checked':'')+'>Sede neutral</label><label class="wide">Enlace al partido en SofaScore (opcional)<input type="url" id="sourceURL" placeholder="https://www.sofascore.com/…"></label></div><details id="manualDetails"><summary>Editar estadísticas de la muestra</summary><p class="sub">Introduce los totales por equipo. Escribe hasta cinco resultados del más antiguo al más reciente, por ejemplo VEDVV.</p><div class="controls" id="manualFields"></div></details><div class="actions"><button class="btn secondary" id="resetScene" type="button">Restablecer</button><button class="btn primary" type="submit">Aplicar escenario</button></div></form>');
 $('sourceURL').value=esc.enlace;$('manualDetails').open=cambiosManual;
 const fillManual=(neutral:boolean,override:Legacy)=>{
  const partidos=(ligaPronostico||liga).partidos;
  const datos:Legacy=override||{hogar:resumenEquipo(partidos,local,1,neutral),fuera:resumenEquipo(partidos,visita,2,neutral)};
  $('manualFields').innerHTML=Object.keys(campos).map(k=>['hogar','fuera'].map(side=>'<label>'+campos[k]+' · '+(side==='hogar'?'local':'visita')+'<input data-manual id="'+side+k+'" '+(k==='forma'?'type="text" pattern="[VEDved]{0,5}" maxlength="5"':'type="number" min="'+(k==='pj'?1:0)+'" max="'+(k==='pj'?100:999)+'" step="1" required')+' value="'+escapeHTML(datos[side][k])+'"></label>').join('')).join('');
  $('manualFields').oninput=()=>{cambiosManual=true;};
 };
 fillManual(esc.neutral,esc.manual);$('neutral').onchange=()=>{if(!cambiosManual)fillManual($('neutral').checked,null);};
 $('sourceURL').oninput=()=>$('sourceURL').setCustomValidity('');
 $('resetScene').onclick=()=>{esc=inicial();modal.close();pintar();mensaje('Escenario histórico restablecido.');};
 $('sceneForm').onsubmit=e=>{e.preventDefault();const url=$('sourceURL').value.trim();if(!sofaValida(url)){$('sourceURL').setCustomValidity('Usa un enlace HTTPS de SofaScore.');$('sourceURL').reportValidity();return;}
  const nuevo:Escenario={...inicial(),neutral:$('neutral').checked,enlace:url,manual:null};for(const k of ['lh','lv','th','tv'] as const)nuevo[k]=$(k).value;
  if(cambiosManual){nuevo.manual={} as NonNullable<Escenario['manual']>;for(const side of ['hogar','fuera'] as const){const s:Legacy={};for(const k of Object.keys(campos))s[k]=k==='forma'?$(side+k).value.toUpperCase():Number($(side+k).value);nuevo.manual[side]=s;}}
  esc=nuevo;modal.close();pintar();mensaje('Escenario aplicado. Probabilidades recalculadas.');
 };
}
// Rotar el contenido local no dispara consultas. La portada renueva su lote cada cinco minutos.
function iniciarResultados(){
  const selector=$('archivoLiga'),panel=$('archivoMarcador'),pausa=$('pausaArchivo');
  const leer=crearFuenteJornada(),control=matchMedia('(prefers-reduced-motion: reduce)');
  let indice=0,pausado=control.matches||document.documentElement.dataset.efectos==='quieto',lista:Legacy[]=[],datos:Legacy[]=[],ultima=0,cargando=false,timer:number;
  selector.add(new Option('Todas las ligas',''));
  for(const torneo of ligas){
    selector.add(new Option(torneo.nombre,torneo.id));
  }
  carrilLigas(ligas,selector);
  const tira=$('carrilLigas');
  for(const [id,dir] of [['ligaIzq',-1],['ligaDer',1]] as const)$(id).onclick=()=>tira.scrollBy({left:dir*tira.clientWidth*.8});
  // Guardar solo el resumen de finales. Nunca se usa esta copia para calcular pronósticos.
  const clave='cancha.resultados.551';
  let consultado=false,parcial=false;
  try{
    const copia=JSON.parse(localStorage.getItem(clave)||'[]');
    datos=copia.map((p:Legacy)=>({...p,fecha:new Date(p.fecha),liga:ligas.find(l=>l.id===p.liga)}))
      .filter((p:Legacy)=>p.liga&&p.h&&p.a);
  }catch{datos=[];}
  function elegir(conservar=false){
    const anterior=conservar?lista[indice]?.p?.id:null;
    const id=selector.value,ahora=new Date();
    const recientes=id?datos.filter(p=>p.liga.id===id):datos;
    lista=destacados(recientes,ahora).map(p=>({torneo:p.liga,fecha:p.fecha,p,
      f:[null,p.h.catalogo||p.h.nombre,p.a.catalogo||p.a.nombre,p.h.marcador,p.a.marcador]}));
    indice=anterior?Math.max(0,lista.findIndex(x=>x.p.id===anterior)):0;
    pintarResultado();
  }
  function equipoArchivo(equipo:string,torneo:Liga){
    const club=document.createElement('div');club.className='archivo-equipo';
    club.innerHTML=crest(equipo,torneo);
    const etiqueta=document.createElement('strong');etiqueta.textContent=nombre(equipo);club.append(etiqueta);
    return club;
  }
  function pintarResultado(){
    panel.setAttribute('aria-busy','false');
    const aviso=$('avisoResultados');
    panel.classList.toggle('sin-resultados',!lista.length);
    aviso.hidden=!!lista.length;
    $('reintentarFinales').hidden=!!lista.length||!consultado||!parcial;
    $('reintentarFinales').disabled=cargando;
    if(!lista.length){
      clearTimeout(timer);
      $('archivoTitulo').textContent='Resultados recientes';
      aviso.textContent=!consultado?'Consultando marcadores…':parcial?'No se pudo completar la consulta. Reintentaremos en breve.':'Sin partidos finalizados en los últimos 7 días.';
      $('archivoResultado').replaceChildren();
      return;
    }
    const {torneo,f,p,fecha}=lista[indice], [dia,local,visita,a,b]=f;
    $('archivoTitulo').textContent=!consultado||parcial?'Últimos disponibles':'Resultados recientes';
    const progreso=document.getElementById('archivoProgreso') as HTMLProgressElement;
    progreso.max=lista.length;
    progreso.value=indice+1;
    $('archivoPosicion').textContent=(indice+1)+' de '+lista.length;
    $('archivoResultado').setAttribute('aria-live',pausado?'polite':'off');
    const marcador=document.createElement('div');marcador.className='archivo-tanteo';
    const fechaPartido=document.createElement('time');
    fechaPartido.dateTime=dia||fecha.toISOString();
    fechaPartido.textContent=fecha.toLocaleString('es-MX',{day:'numeric',month:'short',...(p?.horaConfirmada?{hour:'2-digit',minute:'2-digit'}:{year:'numeric'})});
    const goles=document.createElement('b');goles.textContent=a+' – '+b;
    const liga=document.createElement('small');
    liga.innerHTML=banderaLiga(torneo.id);
    liga.append(torneo.id==='liga-mx'?'Liga MX · '+torneoMX(fecha):torneo.nombre);
    marcador.append(goles,fechaPartido,liga);
    $('archivoResultado').replaceChildren(equipoArchivo(local,torneo),marcador,equipoArchivo(visita,torneo));
    $('archivoAnterior').disabled=$('archivoSiguiente').disabled=pausa.disabled=lista.length<2;
    pausa.textContent=pausado?'Reanudar':'Pausar';
    const accion=$('archivoAnalizar');accion.hidden=!!(p&&(!p.h.catalogo||!p.a.catalogo))||!(torneo.equipos.includes(local)&&torneo.equipos.includes(visita));
    accion.onclick=()=>cambiar(torneo,local,visita);
    programar();
  }
  // La lista solo se construye bajo demanda con los finales ya consultados.
  // Resolver por identidad al seleccionar evita abrir otro partido tras un refresco.
  $('verFinales').onclick=()=>{
    clearTimeout(timer);
    const cuerpo=document.createElement('div');
    cuerpo.className='lista-finales';
    let dia='';
    for(const {p,torneo,fecha,f} of lista){
      const etiqueta=fecha.toLocaleDateString('es-MX',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
      if(etiqueta!==dia){
        const titulo=document.createElement('h3');
        titulo.textContent=dia=etiqueta;
        cuerpo.append(titulo);
      }
      const fila=document.createElement('button');
      fila.type='button';
      fila.className='final-fila';
      if(p.id===lista[indice].p.id)fila.setAttribute('aria-current','true');
      const cabecera=document.createElement('span');
      cabecera.className='final-liga';
      cabecera.innerHTML=banderaLiga(torneo.id);
      cabecera.append(torneo.id==='liga-mx'?'Liga MX · '+torneoMX(fecha):torneo.nombre);
      const hora=document.createElement('time');
      hora.dateTime=fecha.toISOString();
      hora.textContent=p.horaConfirmada?fecha.toLocaleTimeString('es-MX',{hour:'2-digit',minute:'2-digit'}):'Hora sin confirmar';
      cabecera.append(hora);
      const resultado=document.createElement('strong');
      resultado.textContent=f[3]+' – '+f[4];
      fila.append(cabecera,equipoArchivo(f[1],torneo),resultado,equipoArchivo(f[2],torneo));
      fila.onclick=()=>{
        const actual=lista.findIndex(x=>x.p.id===p.id&&x.torneo.id===torneo.id);
        modal.close();
        if(actual<0){mensaje('El partido ya salió de la lista.');return;}
        indice=actual;
        manual=pausado=true;
        pintarResultado();
      };
      cuerpo.append(fila);
    }
    abrir('Resultados · '+lista.length,'');
    $('modalBody').append(cuerpo);
    modal.scrollTop=0;
    modal.addEventListener('close',programar,{once:true});
  };
  function avanzar(paso:number){
    if(!lista.length)return;
    indice=(indice+paso+lista.length)%lista.length;
    pintarResultado();
  }
  function programar(){
    clearTimeout(timer);
    if(!pausado&&lista.length>1&&!document.hidden&&visible&&!(modal.open&&modal.querySelector('.lista-finales')))timer=setTimeout(()=>{
      if(vista==='inicio'&&!panel.querySelector('#archivoAnalizar:focus-visible,select:focus-visible'))avanzar(1);
      else programar();
    },5000);
  }
  // Mantener el resultado a la vista si la persona ya pausó o está usando los controles.
  async function cargar(forzar=false){
    if(cargando||document.hidden||vista!=='inicio'||(!forzar&&Date.now()-ultima<(parcial?60000:300000)))return;
    $('reintentarFinales').disabled=true;
    cargando=true;
    const aborto=new AbortController(),limite=setTimeout(()=>aborto.abort(),15000);
    try{
      const r=await leer(ligas,new Date(),aborto.signal,{diasFuturos:1,historial:true,forzar});
      consultado=true;
      parcial=aborto.signal.aborted||r.fallos.length>0;
      // Solo sustituir resultados guardados de ligas que sí respondieron.
      const actuales=r.datos.filter(p=>p.fase==='final');
      const respaldo=parcial?datos.filter(p=>aborto.signal.aborted||r.fallos.includes(p.liga.nombre)):[];
      datos=[...respaldo,...actuales].filter(p=>+p.fecha>=Date.now()-7*86400000);
      ultima=Date.now();
      try{
        localStorage.setItem(clave,JSON.stringify(datos.map(({id,fecha,liga,h,a,fase,horaConfirmada})=>
          ({id,fecha,liga:liga.id,h,a,fase,horaConfirmada}))));
      }catch{/* Sin almacenamiento persistente, la jornada sigue en memoria. */}
      const mx=ligas.find(l=>l.id==='liga-mx');
      if(mx&&mx.nombre!=='Liga MX · '+r.torneo){
        const previo=mx.nombre;
        mx.nombre='Liga MX · '+r.torneo;
        // Actualiza títulos del catálogo sin tocar etiquetas históricas ni reconstruir controles.
        for(const el of document.querySelectorAll<HTMLElement>('option,button[data-liga],#carrilLigas button,#inicioSugeridas strong')){
          for(const n of el.childNodes)if(n instanceof Text&&n.data===previo)n.data=mx.nombre;
        }
      }
      elegir(manual||pausado);
    }catch{consultado=parcial=true;ultima=Date.now();elegir(true);
    }finally{clearTimeout(limite);cargando=false;$('reintentarFinales').disabled=false;}
  }
  $('reintentarFinales').onclick=()=>cargar(true);
  window.addEventListener('online',()=>{if(parcial)cargar(true);});
  // Suspende la rotación fuera de pantalla. Al volver conserva el resultado actual.
  let visible=true,manual=false;
  if('IntersectionObserver' in window){
    new IntersectionObserver(([entrada])=>{
      visible=entrada.isIntersecting;
      programar();
    }).observe(panel);
  }
  // Solo un gesto horizontal deliberado cambia la tarjeta. El navegador conserva zoom y scroll vertical.
  const resultado=$('archivoResultado');
  let gesto:PointerEvent|null=null;
  resultado.addEventListener('pointerdown',(e:PointerEvent)=>{
    gesto=e.isPrimary&&e.pointerType!=='mouse'?e:null;
  });
  resultado.addEventListener('pointercancel',()=>{gesto=null;});
  resultado.addEventListener('pointerup',(e:PointerEvent)=>{
    const inicio=gesto;
    gesto=null;
    if(!inicio||inicio.pointerId!==e.pointerId||lista.length<2)return;
    const dx=e.clientX-inicio.clientX,dy=e.clientY-inicio.clientY;
    if(Math.abs(dx)<42||Math.abs(dx)<Math.abs(dy)*1.5)return;
    manual=pausado=true;
    avanzar(dx<0?1:-1);
  });
  // Las flechas en los controles cambian de resultado sin alterar el selector de liga.
  panel.addEventListener('keydown',(e:KeyboardEvent)=>{
    if(!(e.target instanceof HTMLButtonElement)||e.altKey||e.ctrlKey||e.metaKey)return;
    if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;
    e.preventDefault();
    manual=pausado=true;
    avanzar(e.key==='ArrowLeft'?-1:1);
  });
  selector.onchange=()=>{manual=false;elegir();};
  $('archivoAnterior').onclick=()=>{manual=pausado=true;avanzar(-1);};
  $('archivoSiguiente').onclick=()=>{manual=pausado=true;avanzar(1);};
  // Al reducir el movimiento se detiene el carrusel. Solo la persona puede reanudarlo.
  const reducir=()=>{if(control.matches||document.documentElement.dataset.efectos==='quieto'){pausado=true;clearTimeout(timer);pausa.textContent='Reanudar';}};
  control.addEventListener('change',reducir);
  document.addEventListener('cancha-efectos',reducir);
  pausa.onclick=()=>{manual=pausado=!pausado;pintarResultado();};
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)elegir(true);programar();cargar();});
  setInterval(cargar,30000);
  elegir();cargar();
}
function pintarRecomendaciones(pronosticos:(liga?:Liga)=>void){
  const lista=recomendacionesLigas(ligas);
  $('ligasSugeridas').hidden=!lista.length;
  $('inicioSugeridas').replaceChildren(...lista.map(item=>{
    const tarjeta=document.createElement('button');tarjeta.type='button';tarjeta.className='inicio-tarjeta';
    const criterio=document.createElement('small'),nombreLiga=document.createElement('strong'),dato=document.createElement('span');
    criterio.textContent=item.criterio;nombreLiga.textContent=item.nombre;dato.textContent=item.dato;
    const encabezado=document.createElement('span');encabezado.className='liga-sugerida';
    encabezado.innerHTML=logoLiga(item.id);encabezado.append(nombreLiga);
    tarjeta.append(criterio,encabezado,dato);
    tarjeta.onclick=()=>pronosticos(ligas.find(l=>l.id===item.id));
    return tarjeta;
  }));
}
async function iniciar(){
  const fechaPanel=new Intl.DateTimeFormat('es-MX',{weekday:'long',day:'numeric',month:'long'});
  const actualizarFecha=()=>{$('fechaPanel').textContent=fechaPanel.format(new Date());};
  actualizarFecha();
  document.addEventListener('visibilitychange',actualizarFecha);
 iniciarMenu();
 pintarIconos();
 try{
  const catalogos=await Promise.allSettled(['ligas','ligas-nuevas','competiciones'].map(leerDatos));
  ligas=catalogos.filter(r=>r.status==='fulfilled').flatMap(r=>r.value);
  const mx=ligas.find(l=>l.id==='liga-mx');
  if(mx){
    mx.nombre='Liga MX · '+vigenteMX(new Date());
    mx.referencia='https://www.espn.com.mx/futbol/liga/_/nombre/mex.1';
  }
  if(!ligas.length)throw Error('Catálogo no disponible');
  if(catalogos.some(r=>r.status==='rejected'))mensaje('Parte del catálogo no se pudo cargar. Recarga para volver a intentarlo.');
  $('leagueNav').innerHTML=[...gruposCatalogo()].map(([titulo,lista])=>'<section><h3 class="catalog-group">'+escapeHTML(titulo)+'</h3>'+lista.map(l=>'<button class="leaguebtn" data-liga="'+escapeHTML(l.id)+'">'+(logoLiga(l.id)||'<i data-icon="trophy"></i>')+escapeHTML(l.nombre)+'</button>').join('')+'</section>').join('');
  pintarIconos($('leagueNav'));
  $('leagueNav').querySelectorAll<HTMLElement>('button').forEach(b=>b.onclick=()=>pronosticos(ligas.find(l=>l.id===b.dataset.liga)));
  const irAlDirecto=()=>irA('directo');
  directoUI=crearDirecto(ligas,{
    crest, irAlDirecto, alActualizarAnalisis:(p:Legacy)=>{
      if(vista!=='analisis'||pane!=='resumen')return;
      if(p && (!partidoAgenda || p.id===partidoAgenda.id))partidoAgenda=p;
      if(Date.now()-intentoContexto>=300000)pintar();else pintarPrevia();
    },
    abrirAnalisis(p:Legacy){
      cambiar(p.liga,p.h.catalogo,p.a.catalogo,inicial(),p);
      $('title').focus();
    }
  });
  cartelera=crearCartelera(ligas,crest,(p:Legacy)=>cambiar(p.liga,p.h.catalogo,p.a.catalogo,inicial(),p),(p:Legacy)=>directoUI.enfocar(p));
  function pronosticos(l?:Liga,club?:string){
    if(modal.open)modal.close();
    cartelera.filtrar(l,club);
    irA('pronosticos');
  }
  $('manualPr').onclick=()=>elegir(ligas.find(l=>l.id===$('ligaPr').value)||liga);
  const abrirJornada=(filtro:string)=>{directoUI.verJornada(filtro);irAlDirecto();};
  $('navLive').onclick=$('inicioVivo').onclick=()=>abrirJornada('in');
  $('menuInicio').onclick=()=>irA('inicio');
  $('menuAgenda').onclick=$('proximosBtn').onclick=$('inicioProximos').onclick=()=>abrirJornada('proximos');
  $('retryMarkets').onclick=()=>cargarExtras(true);
  $('selectBtn').onclick=()=>irA('pronosticos');
  $('inicioElegir').onclick=()=>pronosticos();
  $('navSaved').onclick=$('inicioGuardados').onclick=()=>irA('guardados');
  $('navAnalysis').onclick=$('inicioPronosticos').onclick=()=>pronosticos();
  $('navHome').onclick=e=>{if(e.button||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;e.preventDefault();irA('inicio');};
  const informe=(id?:string)=>import('./rendimiento.js').then(m=>m.mostrar(abrir,ligas,id))
    .catch(()=>mensaje('No se pudo abrir el informe. Inténtalo de nuevo.'));
  $('verInforme').onclick=()=>informe('TOTAL');
  $('informeLiga').onclick=()=>informe(liga.id);
  $('methodBtn').onclick=$('methodInline').onclick=$('explainBtn').onclick=$('inicioModelo').onclick=metodologia;
  $('compartirCruce').onclick=compartirCruce;
  $('geminiBtn').onclick=pedirGemini;
  if(location.hostname!=='cancha-lab.saltycairn33.chatgpt.site')fetch('./api/gemini/estado').then(r=>r.ok?r.json():null).then(d=>{if(d?.disponible)$('geminiPanel').hidden=false;}).catch(()=>{});
  for(const id of ['liveFilter','liveLeague'])$(id).addEventListener('change',()=>{pintar();actualizarRuta();});
  tabs.forEach(tab=>tab.onclick=()=>{pane=tab.dataset.pane!;pintar();actualizarRuta();});
  $('scenarioBtn').onclick=editarEscenario;$('saveBtn').onclick=()=>{const x={id:idActual(),liga:liga.id,local,visita,esc:structuredClone(esc)};if(persistir([x,...guardados.filter(y=>y.id!==x.id)])){pintar();mensaje('Análisis guardado en este navegador.');}};
  iniciarTendencias(ligas,async()=>{
    const archivos=[...new Set(ligas.map(l=>archivoExtras(l)))];
    const respuestas=await Promise.allSettled(archivos.map(leerExtras));
    return {extra:Object.assign({},...respuestas.filter(r=>r.status==='fulfilled').map(r=>r.value)),
      fallo:respuestas.some(r=>r.status==='rejected')};
  },pronosticos);
  explorar(ligas,{abrir,elegir:pronosticos,crest});
  $('irHoy').disabled=false;
  $('irHoy').onclick=()=>abrirJornada('all');
  for(const b of document.querySelectorAll<HTMLButtonElement>('.atajos button')){
    b.disabled=false;
    b.onclick=()=>{if(b.dataset.vista==='directo')abrirJornada('in');else irA(b.dataset.vista!);};
  }
  iniciarResultados();
  pintarRecomendaciones(pronosticos);
  restaurarRuta();
  window.addEventListener('popstate',restaurarRuta);
  $('inicioCompeticiones').textContent=ligas.length+' competiciones disponibles';
  for(const id of ['inicioElegir','inicioPronosticos','inicioVivo','inicioProximos','inicioGuardados','inicioModelo'])$(id).disabled=false;
  $('loading').hidden=true;
 }catch(err){console.error(err);$('loading').textContent='No se pudo abrir el catálogo. Recarga la página para volver a intentarlo.';}
}
iniciar();

// Actualiza solo el panel del partido seleccionado. Los botones nativos permiten
// explorar marcadores con teclado o tacto sin recalcular ni pedir datos de red.
function mostrarMargenes(pred:number[]){
  const grupos=margenes(pred), pico=Math.max(...grupos.map(g=>g.p));
  const barras=$('barrasMargen'), detalle=$('detalleMargen');
  const clave=idActual(), anterior=barras.dataset.partido===clave?Number(barras.dataset.indice):-1;
  barras.dataset.partido=clave;
  const porcentaje=(p:number)=>p>0&&p<.001?'<0,1 %':(p*100).toFixed(1).replace('.',',')+' %';
  const botones=grupos.map((g,i)=>{
    const btn=document.createElement('button'), barra=document.createElement('i');
    const valor=document.createElement('strong'), nombre=document.createElement('span');
    btn.type='button';
    btn.disabled=g.p===0;
    btn.setAttribute('aria-label',g.etiqueta+' · '+porcentaje(g.p));
    valor.textContent=porcentaje(g.p);
    nombre.textContent=g.nombre;
    barra.style.height=(g.p/pico*3.1)+'rem';
    btn.append(valor,barra,nombre);
    btn.onclick=()=>{
      barras.dataset.indice=String(i);
      botones.forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
      const titulo=document.createElement('strong');
      titulo.textContent=g.etiqueta;
      detalle.replaceChildren(titulo,...g.ejemplos.map(e=>{
        const celda=document.createElement('span'), cifra=document.createElement('b');
        cifra.textContent=e.resultado;
        celda.append(cifra,porcentaje(e.p));
        return celda;
      }));
    };
    return btn;
  });
  barras.replaceChildren(...botones);
  botones[grupos[anterior]?.p?anterior:grupos.findIndex(g=>g.p===pico)].click();
}

// Solo reproduce el historial cuando se abre la comparativa. Cambiar el partido
// sustituye el manejador para que nunca se muestren cifras del cruce anterior.
function compararMotores(liga:Liga,h:string,v:string,pred:number[],esc:Escenario){
  const panel=document.querySelector<HTMLDetailsElement>('#contraste')!, cuerpo=$('tablaContraste');
  panel.hidden=Boolean(esc.manual);
  cuerpo.replaceChildren();
  const dibujar=()=>{
    if(panel.hidden||!panel.open||cuerpo.childElementCount)return;
    const datos=contraste(liga,h,v,liga.fechaPronostico||liga.hasta,pred,esc.neutral);
    const resumen=document.createElement('p');
    resumen.textContent='Elo local '+datos.ratings[0]+' · visita '+datos.ratings[1]+' · '+datos.partidos+' partidos del torneo en el histórico';
    const tabla=document.createElement('table');
    tabla.setAttribute('aria-label','Probabilidades de resultado a 90 minutos');
    const fila=tabla.createTHead().insertRow();
    for(const titulo of ['Modelo','Local','Empate','Visita']){
      const celda=document.createElement('th');
      celda.textContent=titulo;celda.scope='col';fila.append(celda);
    }
    const cuerpoTabla=tabla.createTBody();
    for(const [nombre,valores] of datos.filas){
      const row=cuerpoTabla.insertRow(),titulo=document.createElement('th');
      titulo.textContent=String(nombre);titulo.scope='row';row.append(titulo);
      const p=valores as number[];
      for(const valor of p){
        const td=row.insertCell();
        td.textContent=(100*valor).toFixed(1).replace('.',',')+'%';
        if(valor===Math.max(...p))td.className='mayor';
      }
    }
    cuerpo.append(resumen,tabla);
    if(datos.diagnostico)cuerpo.append(panelDiagnostico(datos.diagnostico));
    // El resumen procede de los mismos pesos y partidos que usa Windows.
    if(datos.ml){
      const ficha=document.createElement('aside');
      ficha.className='ensamble';
      const titulo=document.createElement('strong'),cambio=document.createElement('span'),prueba=document.createElement('small');
      titulo.textContent='Aprendizaje experimental · 1X2';
      cambio.textContent=datos.ml.detalle;
      prueba.textContent='En esta competición desde julio de 2026 · '+datos.ml.prueba;
      ficha.append(titulo,cambio,prueba);
      cuerpo.append(ficha);
    }
  };
  panel.ontoggle=dibujar;
  dibujar();
}
