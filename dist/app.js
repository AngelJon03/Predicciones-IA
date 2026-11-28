import {calcular, porcentajes, plantillas, tacticas, inicial, nombre, formNames, resumenEquipo, sofaValida} from './partidos.js';
const $=id=>document.getElementById(id);
const icons={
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
function pintarIconos(root=document){root.querySelectorAll('i[data-icon]').forEach(i=>{i.setAttribute('aria-hidden','true');i.innerHTML='<svg viewBox="0 0 24 24">'+icons[i.dataset.icon]+'</svg>';});}
const escapeHTML=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fecha=v=>new Intl.DateTimeFormat('es-MX',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(v+'T12:00:00Z'));
const num=v=>v.toLocaleString('es-MX',{maximumFractionDigits:2});
const opciones=(list,actual)=>list.map(([k,v])=>'<option value="'+escapeHTML(k)+'"'+(k===actual?' selected':'')+'>'+escapeHTML(v)+'</option>').join('');
const grupo=(obj,actual)=>opciones(Object.entries(obj).map(([k,[v]])=>[k,v]),actual);
const KEY='cancha-lab-analisis-v1';
let ligas=[], liga, local, visita, esc=inicial(), pane='resumen', vista='analisis', guardados=[], aviso;
const idActual=()=>JSON.stringify([liga.id,local,visita]);
try {const data=JSON.parse(localStorage.getItem(KEY)||'[]');if(Array.isArray(data)) guardados=data.filter(x=>x && typeof x.id==='string' && x.esc && typeof x.esc==='object');} catch {}
const modal=$('modal');
function abrir(titulo,contenido){$('modalTitle').textContent=titulo;$('modalBody').innerHTML=contenido;pintarIconos($('modalBody'));if(!modal.open) modal.showModal();}
$('closeModal').onclick=()=>modal.close();
modal.addEventListener('click',e=>{if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close();}});
function mensaje(s){$('message').textContent=s;clearTimeout(aviso);aviso=setTimeout(()=>$('message').textContent='',3800);}
function persistir(lista){try{localStorage.setItem(KEY,JSON.stringify(lista));guardados=lista;return true;}catch{mensaje('El navegador no pudo guardar el análisis en este dispositivo.');return false;}}
function crest(equipo){const imagen={Arsenal:'arsenal',Chelsea:'chelsea'}[equipo];if(imagen)return '<img alt="" src="assets/'+imagen+'.webp">';const palabras=nombre(equipo).split(' ');const iniciales=palabras.length===1?palabras[0].slice(0,3):palabras.slice(0,3).map(s=>s[0]).join('');return '<span class="shield" aria-hidden="true">'+escapeHTML(iniciales.toUpperCase())+'</span>';}
function pintarTabs(){document.querySelectorAll('[data-pane]').forEach(b=>{const activa=b.dataset.pane===pane;b.classList.toggle('active',activa);b.setAttribute('aria-pressed',String(activa));$(b.dataset.pane).hidden=!activa;});}
function formaRow(equipo,datos){return '<div class="formrow"><strong>'+escapeHTML(nombre(equipo))+'</strong><div class="dots">'+([...datos.forma].map(v=>'<b class="'+({V:'w',E:'d',D:'l'}[v])+'" aria-label="'+formNames[v]+'" title="'+formNames[v]+'">'+v+'</b>').join('')||'Sin muestra')+'</div></div>';}
function filaStat(a,etiqueta,b){return '<div class="statrow"><strong class="localColor">'+escapeHTML(a)+'</strong><span>'+escapeHTML(etiqueta)+'</span><strong class="awayColor">'+escapeHTML(b)+'</strong></div>';}
function pintar(){
  const activo=vista==='analisis';$('analysis').hidden=!activo;$('savedView').hidden=activo;$('navSaved').classList.toggle('active',!activo);$('navAnalysis').classList.toggle('active',activo);
  $('title').textContent=activo?'Análisis de partido':'Mis análisis';$('crumbPage').textContent=$('title').textContent;$('savedCount').textContent=guardados.length;
  $('leagueNav').querySelectorAll('button').forEach(b=>b.setAttribute('aria-current',String(activo&&b.dataset.liga===liga.id)));
  if(!activo){pintarGuardados();return;}
  const {hogar,fuera,h2h,pred}=calcular(liga,local,visita,esc);
  $('heroLeague').textContent=liga.nombre;$('homeName').textContent=nombre(local);$('awayName').textContent=nombre(visita);
  $('crestHome').innerHTML=crest(local);$('crestAway').innerHTML=crest(visita);$('venueText').textContent=esc.neutral?'Cruce hipotético · sede neutral':'Cruce hipotético · local vs. visitante';$('cutoff').textContent='Datos al '+fecha(liga.hasta);
  const item=guardados.find(x=>x.id===idActual()),igual=item && JSON.stringify(item.esc)===JSON.stringify(esc);
  $('saveBtn').setAttribute('aria-pressed',String(Boolean(igual)));$('saveBtn').querySelector('span').textContent=igual?'Guardado':item?'Actualizar':'Guardar';$('saveBtn').setAttribute('aria-label',igual?'Análisis guardado':item?'Actualizar análisis guardado':'Guardar análisis');
  const porcent=porcentajes(pred.slice(0,3));
  $('probabilities').innerHTML=porcent.map((n,i)=>'<div><small>'+['Local','Empate','Visita'][i]+'</small><strong class="'+['localColor','drawColor','awayColor'][i]+'">'+n+'<span class="pct">%</span></strong></div>').join('');
  $('probbar').innerHTML=porcent.map(n=>'<b style="flex:'+n+'"></b>').join('');$('score').textContent=pred[5]+' – '+pred[6];
  $('formRows').innerHTML=formaRow(local,hogar)+formaRow(visita,fuera);
  $('sampleNote').textContent=(esc.manual?'Estadísticas introducidas a mano.':esc.neutral?'Últimos ocho partidos en cualquier sede.':'Últimos ocho del local en casa y del visitante fuera.')+' '+nombre(local)+' / '+nombre(visita)+'.';
  $('statRows').innerHTML=filaStat(hogar.pj,'Partidos en la muestra',fuera.pj)+filaStat(hogar.gf,'Goles a favor',fuera.gf)+filaStat(hogar.gc,'Goles en contra',fuera.gc)+filaStat(num(pred[3]),'Goles estimados por el modelo',num(pred[4]))+
    '<div class="scoreline">Más de 2.5 goles<strong>'+Math.round(pred[7]*100)+'%</strong></div><div class="scoreline">Ambos equipos marcan<strong>'+Math.round(pred[8]*100)+'%</strong></div>';
  $('pastRows').innerHTML=h2h.map(([d,h,v,a,b])=>'<div class="pastrow"><time>'+fecha(d)+'</time><span>'+escapeHTML(nombre(h))+'</span><strong>'+a+' – '+b+'</strong><span>'+escapeHTML(nombre(v))+'</span></div>').join('')||'<p class="empty">Sin cruces en el histórico de esta liga. El modelo aplica un ajuste neutral.</p>';
  const cambios=[esc.neutral?'Sede neutral':'',esc.lh!=='habitual'?nombre(local)+' · '+plantillas[esc.lh][0]:'',esc.lv!=='habitual'?nombre(visita)+' · '+plantillas[esc.lv][0]:'',esc.th!=='normal'?nombre(local)+' · '+tacticas[esc.th][0]:'',esc.tv!=='normal'?nombre(visita)+' · '+tacticas[esc.tv][0]:'',esc.manual?'Estadísticas manuales':''].filter(Boolean);
  $('scenarioDetail').textContent=cambios.join(' / ')||'Ajusta la convocatoria, el planteamiento y la sede del partido.';
  $('sourceTag').innerHTML='<button class="textbutton" id="methodInline">Datos y modelo</button> · '+(esc.manual?'Datos manuales + histórico':'Histórico de Football-Data.co.uk');
  $('methodInline').onclick=metodologia;$('sofaLink').href=esc.enlace||liga.sofa;pintarTabs();
}
function cambiar(l,h,v,estado=inicial()){liga=l;local=h;visita=v;esc=structuredClone(estado);pane='resumen';vista='analisis';pintar();}
function elegir(pref=liga){
  abrir('Elegir partido','<form id="matchForm"><div class="controls"><label class="wide">Competición<select id="selLiga"></select></label><label>Equipo local<select id="selH"></select></label><label>Equipo visitante<select id="selV"></select></label></div><p class="sub">Puedes simular cualquier cruce entre equipos de la misma liga.</p><div class="actions"><button class="btn primary" type="submit">Analizar partido</button></div></form>');
  $('selLiga').innerHTML=opciones(ligas.map(l=>[l.id,l.nombre+' · '+l.pais]),pref.id);
  const elegida=()=>ligas.find(l=>l.id===$('selLiga').value);
  function actualizarVisita(anterior){const t=elegida().equipos.filter(x=>x!==$('selH').value);$('selV').innerHTML=opciones(t.map(x=>[x,nombre(x)]),t.includes(anterior)?anterior:t[0]);}
  function equipos(){const l=elegida();$('selH').innerHTML=opciones(l.equipos.map(x=>[x,nombre(x)]),l.id===liga.id?local:l.equipos[0]);actualizarVisita(l.id===liga.id?visita:l.equipos[1]);}
  equipos();$('selLiga').onchange=equipos;$('selH').onchange=()=>actualizarVisita($('selV').value);
  $('matchForm').onsubmit=e=>{e.preventDefault();const l=elegida(),h=$('selH').value,v=$('selV').value;if(l.id===liga.id&&h===local&&v===visita){vista='analisis';pintar();}else cambiar(l,h,v);modal.close();};
}
function pintarGuardados(){
  $('savedList').innerHTML=guardados.length?guardados.map((x,i)=>'<article class="savedcard"><div><p class="sub">'+escapeHTML(ligas.find(l=>l.id===x.liga)?.nombre||x.liga)+'</p><h2>'+escapeHTML(nombre(x.local))+' vs. '+escapeHTML(nombre(x.visita))+'</h2></div><div class="savedActions"><button class="btn secondary" data-open="'+i+'">Abrir análisis</button><button class="iconbtn" data-remove="'+i+'" aria-label="Eliminar análisis guardado"><i data-icon="trash"></i></button></div></article>').join(''):'<article class="panel"><h2>Todavía no hay análisis guardados</h2><p class="sub">Abre un partido y pulsa Guardar para conservar tus ajustes en este navegador.</p><div class="actions"><button class="btn primary" id="startSaved">Elegir partido</button></div></article>';
  pintarIconos($('savedList'));if($('startSaved'))$('startSaved').onclick=()=>elegir();
  $('savedList').querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>{const x=guardados[Number(b.dataset.open)],l=ligas.find(y=>y.id===x.liga);if(!l){mensaje('La liga de este análisis no está disponible.');return;}cambiar(l,x.local,x.visita,x.esc);});
  $('savedList').querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{const i=Number(b.dataset.remove);if(persistir(guardados.filter((_,n)=>n!==i))){pintar();mensaje('Análisis eliminado de este navegador.');}});
}
function metodologia(){abrir('Datos y modelo','<div class="modeltext"><p>Las fechas y los marcadores proceden de <a href="https://www.football-data.co.uk/data.php" target="_blank" rel="noopener">Football-Data.co.uk</a>. La fecha de corte aparece en cada liga. Los cruces que eliges son hipotéticos.</p><h3>Cómo se calcula</h3><p>Combinamos goles a favor y en contra en los últimos ocho partidos de liga en cada sede, suavizados con tres partidos de referencia. La forma de los últimos cinco partidos y hasta cinco enfrentamientos directos ajustan ligeramente la estimación.</p><p>Dos distribuciones de Poisson independientes producen las probabilidades para 90 minutos. Son estimaciones no calibradas. Localía, rotación y planteamiento son supuestos editables. El modelo no conoce lesiones ni alineaciones confirmadas.</p><h3>Cómo usar SofaScore</h3><p>El enlace abre la ficha para que revises estadísticas o convocados. En Ajustar escenario puedes guardar la URL de un partido e introducir tus propios datos. Los cambios se guardan en este navegador al pulsar Guardar.</p></div>');}
function editarEscenario(){
 const etiqueta=(text,id,html)=>'<label>'+escapeHTML(text)+'<select id="'+id+'">'+html+'</select></label>';
 const campos={pj:'Partidos',gf:'Goles a favor',gc:'Goles en contra',forma:'Forma (V, E, D)'};
 let cambiosManual=esc.manual!==null;
 abrir('Ajustar escenario','<form id="sceneForm"><div class="controls">'+etiqueta('Plantilla · '+nombre(local),'lh',grupo(plantillas,esc.lh))+etiqueta('Plantilla · '+nombre(visita),'lv',grupo(plantillas,esc.lv))+etiqueta('Planteamiento local','th',grupo(tacticas,esc.th))+etiqueta('Planteamiento visitante','tv',grupo(tacticas,esc.tv))+'<label class="wide checkline"><input type="checkbox" id="neutral" '+(esc.neutral?'checked':'')+'>Sede neutral</label><label class="wide">Enlace al partido en SofaScore (opcional)<input type="url" id="sourceURL" placeholder="https://www.sofascore.com/…"></label></div><details id="manualDetails"><summary>Editar estadísticas de la muestra</summary><p class="sub">Introduce los totales por equipo. Escribe hasta cinco resultados del más antiguo al más reciente, por ejemplo VEDVV.</p><div class="controls" id="manualFields"></div></details><div class="actions"><button class="btn secondary" id="resetScene" type="button">Restablecer</button><button class="btn primary" type="submit">Aplicar escenario</button></div></form>');
 $('sourceURL').value=esc.enlace;$('manualDetails').open=cambiosManual;
 const fillManual=(neutral,override)=>{
  const datos=override||{hogar:resumenEquipo(liga.partidos,local,1,neutral),fuera:resumenEquipo(liga.partidos,visita,2,neutral)};
  $('manualFields').innerHTML=Object.keys(campos).map(k=>['hogar','fuera'].map(side=>'<label>'+campos[k]+' · '+(side==='hogar'?'local':'visita')+'<input data-manual id="'+side+k+'" '+(k==='forma'?'type="text" pattern="[VEDved]{0,5}" maxlength="5"':'type="number" min="'+(k==='pj'?1:0)+'" max="'+(k==='pj'?100:999)+'" step="1" required')+' value="'+escapeHTML(datos[side][k])+'"></label>').join('')).join('');
  $('manualFields').oninput=()=>{cambiosManual=true;};
 };
 fillManual(esc.neutral,esc.manual);$('neutral').onchange=()=>{if(!cambiosManual)fillManual($('neutral').checked,null);};
 $('sourceURL').oninput=()=>$('sourceURL').setCustomValidity('');
 $('resetScene').onclick=()=>{esc=inicial();modal.close();pintar();mensaje('Escenario histórico restablecido.');};
 $('sceneForm').onsubmit=e=>{e.preventDefault();const url=$('sourceURL').value.trim();if(!sofaValida(url)){$('sourceURL').setCustomValidity('Usa un enlace HTTPS de SofaScore.');$('sourceURL').reportValidity();return;}
  const nuevo={neutral:$('neutral').checked,enlace:url,manual:null};for(const k of ['lh','lv','th','tv'])nuevo[k]=$(k).value;
  if(cambiosManual){nuevo.manual={};for(const side of ['hogar','fuera']){const s={};for(const k of Object.keys(campos))s[k]=k==='forma'?$(side+k).value.toUpperCase():Number($(side+k).value);nuevo.manual[side]=s;}}
  esc=nuevo;modal.close();pintar();mensaje('Escenario aplicado. Probabilidades recalculadas.');
 };
}
async function iniciar(){
 pintarIconos();
 try{
  const resp=await fetch('./data/ligas.json');if(!resp.ok)throw Error();ligas=await resp.json();
  $('leagueNav').innerHTML=ligas.map(l=>'<button class="leaguebtn" data-liga="'+escapeHTML(l.id)+'"><img class="flag" alt="" src="assets/flags/'+escapeHTML(l.bandera)+'.png">'+escapeHTML(l.nombre)+'</button>').join('');
  $('leagueNav').querySelectorAll('button').forEach(b=>b.onclick=()=>elegir(ligas.find(l=>l.id===b.dataset.liga)));
  $('selectBtn').onclick=()=>elegir();$('navSaved').onclick=()=>{vista='guardados';pintar();};$('navAnalysis').onclick=()=>{vista='analisis';pintar();};document.querySelector('.brand').onclick=e=>{e.preventDefault();vista='analisis';pintar();};$('methodBtn').onclick=metodologia;
  document.querySelectorAll('[data-pane]').forEach(b=>b.onclick=()=>{pane=b.dataset.pane;pintarTabs();});
  $('scenarioBtn').onclick=editarEscenario;$('saveBtn').onclick=()=>{const x={id:idActual(),liga:liga.id,local,visita,esc:structuredClone(esc)};if(persistir([x,...guardados.filter(y=>y.id!==x.id)])){pintar();mensaje('Análisis guardado en este navegador.');}};
  const first=ligas[0];cambiar(first,first.equipos.includes('Arsenal')?'Arsenal':first.equipos[0],first.equipos.includes('Chelsea')?'Chelsea':first.equipos[1]);$('loading').hidden=true;
 }catch(err){console.error(err);$('loading').textContent='No se pudo abrir el catálogo. Recarga la página para volver a intentarlo.';}
}
iniciar();
