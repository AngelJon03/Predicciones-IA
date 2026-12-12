import {logoLiga} from './logos-ligas.js';

const formato = (n,d=0)=>n.toLocaleString('es-MX',{minimumFractionDigits:d,maximumFractionDigits:d});
const fecha = s=>new Date(s+'T12:00:00Z').toLocaleDateString('es-MX',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
const metricas=['Resultado 1X2','Más de 2.5 goles','Ambos anotan'];

async function leer(url){
  const r=await fetch(url,{cache:'no-cache'});
  if(!r.ok) throw Error('Sin datos');
  return r.json();
}

export async function mostrar(abrir,ligas,inicial){
  const {tabla,desde}=await leer('./data/rendimiento.json');
  const disponibles=ligas.filter(l=>Object.hasOwn(tabla,l.id));
  const fin=disponibles.map(l=>l.hasta).sort().at(-1);
  const opciones=[{id:'TOTAL',nombre:'Todas las competiciones',hasta:fin},...disponibles];
  const local=['localhost','127.0.0.1','[::1]'].includes(location.hostname);
  abrir('Rendimiento por liga',`<section class="rendimiento">
    <label>Competición<select aria-label="Competición del informe"></select></label>
    <div class="balance" aria-live="polite"></div>
    <details><summary>Error de las probabilidades</summary>
      <p>El índice de Brier mide la distancia entre el pronóstico y el resultado real. Cuanto menor, mejor. Compara la misma categoría entre ligas.</p>
      <dl></dl>
    </details>
    <h3>Comparar aciertos</h3><p>Porcentaje de veces que acertó la opción más probable entre local, empate y visitante a 90 minutos. Cada liga tiene una muestra distinta.</p>
    <div class="comparativa"></div>
    <p>Simulación histórica con los partidos anteriores a cada jornada. Las fechas de corte varían por liga. Estos porcentajes no indican la probabilidad del próximo partido.</p>
    ${local?'<div class="datos-pc"><h3>En este equipo</h3><p role="status"></p><button class="textbutton" type="button">Consultar jornada de ESPN</button><p role="status"></p></div>':''}
  </section>`);
  const raiz=document.querySelector('#modalBody .rendimiento');
  const buscar=s=>raiz.querySelector(s);
  const select=buscar('select');
  for(const l of opciones) select.add(new Option(l.nombre,l.id));
  select.value=opciones.some(l=>l.id===inicial)?inicial:'TOTAL';
  const lista=buscar('.comparativa');
  let cuotas, jornada, consultando=false;
  function pintarLocal(){
    if(!local) return;
    const [texto,estado]=raiz.querySelectorAll('[role=status]');
    const id=select.value;
    const filas=Object.entries(cuotas||{}).filter(([k])=>id==='TOTAL'||id===k);
    const sumar=i=>filas.reduce((n,[,f])=>n+f[i],0);
    texto.textContent=cuotas===undefined?'Leyendo historial…':!cuotas?'Historial local no disponible.':!filas.length?'Todavía no hay momios guardados.':
      sumar(0)+' partidos · '+sumar(1)+' registros de momios · '+sumar(3)+' con onces confirmados';
    if(consultando){estado.textContent='Consultando las competiciones…';return;}
    if(!jornada){estado.textContent=jornada===null?'Jornada no disponible. Comprueba tu conexión o actualiza Cancha Lab.':'';return;}
    estado.replaceChildren();
    for(const l of disponibles.filter(l=>id==='TOTAL'||l.id===id)){
      const linea=document.createElement('div');
      linea.textContent=l.nombre+' · '+(jornada[l.id]||'no verificado');
      estado.append(linea);
    }
  }
  function pintar(){
    const l=opciones[select.selectedIndex];
    const [n,p,...errores]=tabla[l.id];
    const cambio=p-tabla.TOTAL[1];
    buscar('.balance').innerHTML=`<small>${fecha(desde)} – ${fecha(l.hasta)}</small>
      <strong>${formato(p,2)} %</strong> de aciertos
      <p>${formato(Math.round(n*p/100))} de ${formato(n)} partidos${l.id==='TOTAL'?'': ' · '+(cambio>0?'+':'')+formato(cambio,2)+' puntos frente al total'}</p>`;
    buscar('dl').innerHTML=metricas.map((m,i)=>`<dt>${m}</dt><dd>${formato(errores[i],4)}</dd>`).join('');
    for(const b of lista.children)b.setAttribute('aria-pressed',String(b.value===l.id));
    pintarLocal();
  }
  for(const l of [...disponibles].sort((a,b)=>tabla[b.id][1]-tabla[a.id][1])){
    const [n,p]=tabla[l.id];
    const b=document.createElement('button');
    b.type='button';b.value=l.id;
    b.innerHTML=logoLiga(l.id)+'<span></span><b>'+formato(p,2)+' %</b><small>'+formato(n)+' partidos</small><i aria-hidden="true"></i>';
    b.querySelector('span').textContent=l.nombre;
    b.style.setProperty('--acierto',p+'%');
    b.onclick=()=>{select.value=l.id;pintar();select.focus();select.scrollIntoView({block:'nearest'});};
    lista.append(b);
  }
  select.onchange=pintar;
  pintar();
  if(local){
    leer('/api/informe').catch(()=>null).then(data=>{cuotas=data;pintarLocal();});
    const consultar=buscar('.datos-pc button');
    consultar.onclick=async()=>{
      consultar.disabled=consultando=true;pintarLocal();
      jornada=await leer('/api/jornada').catch(()=>null);
      consultar.disabled=consultando=false;pintarLocal();
    };
  }
}
