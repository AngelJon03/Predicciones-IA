import {guardarAgenda,pintarAciertos} from './aciertos.js';
import {favoritos} from './seguimiento.js';
import {aliasClub} from './explorar.js';
import {crearFuenteJornada,esDirecto,hora} from './jornada.js';
import {resumenPrevio} from './resumen-previo.js';
import {nombre,formNames} from './partidos.js';
import {logoLiga} from './logos-ligas.js';

const $=id=>document.getElementById(id);
const fecha=new Intl.DateTimeFormat('es-MX',{weekday:'short',day:'numeric',month:'short'});
const texto=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const club=t=>t.catalogo?nombre(t.catalogo):t.nombre;
function nodo(tipo,clase,valor){
  const n=document.createElement(tipo);
  n.className=clase;
  if(valor!=null)n.textContent=valor;
  return n;
}
export function coincide(p,liga,q,clubes){
  return (!liga||liga===p.liga.id)&&(!clubes||clubes.has(p.h.id)||clubes.has(p.a.id))&&
    texto([p.h,p.a].flatMap(t=>[club(t),t.nombre,t.catalogo,aliasClub(t.catalogo)]).join(' ')).includes(texto(q));
}
export function crearCartelera(ligas,crest,analizar,ver){
  const leer=crearFuenteJornada(),liga=$('ligaPr'),busca=$('buscarPr'),lista=$('partidosPr');
  const dias=$('diasPr'),estado=$('estadoPr'),refrescar=$('actualizarPr');
  for(const l of ligas){const op=nodo('option','',l.nombre);op.value=l.id;liga.append(op);}
  let filtro='todos',datos=[],fallos=[],ultima,control,timer,activa=false;
  const cache=new Map(),favoritosPr=$('favoritosPr');
  let solo=false,firma='';
  const clavePartido=p=>[p.id,p.liga.id,p.h.id,p.a.id,+p.fecha,p.fase,p.reloj,p.horaConfirmada,p.final90,p.totales,p.h.marcador,p.a.marcador].join(':');
  favoritosPr.onclick=()=>{solo=!solo;pintar();};
  function tarjeta(p){
    const clave=clavePartido(p);
    if(cache.has(clave))return cache.get(clave);
    const caja=nodo('article','panel ficha-pr'),cab=nodo('div','cab-pr');
    const torneo=nodo('span','live-league');
    torneo.innerHTML=logoLiga(p.liga.id)||'';
    torneo.append(p.liga.nombre);
    const vivo=esDirecto(p);
    cab.append(torneo,nodo('strong',vivo?'pr-vivo':'',vivo?(p.fase==='descanso'?'Descanso':'En juego'):p.horaConfirmada?hora.format(p.fecha):'Hora pendiente'));
    caja.append(cab);
    const duelo=nodo('div','duelo-pr');
    for(const t of [p.h,p.a]){
      const lado=nodo('div','equipo-pr');
      if(t.catalogo)lado.innerHTML=crest(t.catalogo,p.liga);
      lado.append(nodo('strong','',club(t)));
      lado.append(nodo('small','',t===p.h?'Local':'Visita'));
      duelo.append(lado);
    }
    caja.append(duelo);
    if(vivo){
      const marcador=[p.h.marcador,p.a.marcador].map(v=>v??'–').join(' – ');
      caja.append(nodo('div','marcador-previo',marcador+'   ·   '+(p.reloj||p.etiqueta)+'   ·   Pronóstico previo'));
    }
    if(p.fase==='final'){
      cab.lastChild.textContent='Final · '+(p.final90?p.final90.join(' – '):'90 min sin verificar');
      if(p.horaConfirmada)duelo.append(nodo('small','sub','Inicio previsto · '+hora.format(p.fecha)));
      const balance=nodo('section','balance-pr');
      pintarAciertos(balance,p);
      const boton=nodo('button','btn secondary','Ver partido');
      boton.onclick=()=>ver(p);
      caja.append(balance,boton);
      cache.set(clave,caja);
      return caja;
    }
    const posible=resumenPrevio(p.liga,p);
    if(posible){
      const {pred,porcentajes:prob,forma,mercados,limitado}=posible;
      const fila=nodo('div','terna-pr');
      for(const [i,n] of prob.entries()){
        const dato=nodo('span',n===Math.max(...prob)?'destacado-pr':'');
        dato.append(nodo('small','',['Local','Empate','Visita'][i]),nodo('b','',n+'%'));
        const barra=nodo('i','');
        barra.style.setProperty('--valor',n+'%');
        dato.append(barra);
        fila.append(dato);
      }
      const linea=nodo('div','goles-pr');
      for(const [titulo,valor] of [['Marcador proyectado',posible.central.join(' – ')],['Goles esperados',(pred[3]+pred[4]).toFixed(2)]]){
        const bloque=nodo('div','');
        bloque.append(nodo('small','',titulo),nodo('b','',valor));
        linea.append(bloque);
      }
      caja.append(fila,linea);
      const bloque=nodo('div','previo-lectura');
      for(const m of mercados){
        const linea=nodo('div','previo-mercado');
        linea.append(nodo('span','',m.texto),nodo('strong','',m.valor));
        bloque.append(linea);
      }
      const etiqueta=nodo('small','previo-leyenda','Últimos 5 · más reciente a la derecha');
      bloque.append(etiqueta);
      const rachas=nodo('div','previo-rachas');
      forma.forEach((serie,i)=>{
        const grupo=nodo('div','previo-serie');
        grupo.append(nodo('small','',i?'Visita':'Local'));
        for(const letra of serie.padStart(5,'–')){
          const ficha=nodo('span','previo-chip',letra);
          ficha.dataset.resultado=letra;
          ficha.title=formNames[letra]||'Sin dato';
          ficha.setAttribute('aria-label',ficha.title);
          grupo.append(ficha);
        }
        rachas.append(grupo);
      });
      bloque.append(rachas);
      caja.append(bloque);
      if(limitado)caja.append(nodo('small','sub','Historial limitado · menos de 5 partidos'));
    }else caja.append(nodo('p','sub','Equipo sin identificar en el catálogo. Pronóstico no disponible.'));
    const acciones=nodo('div','acciones-pr');
    if(posible){
      const abrir=nodo('button','btn primary','Ver pronóstico');
      abrir.onclick=()=>analizar(p);
      acciones.append(abrir);
    }
    const directo=nodo('button','btn secondary',vivo?'En vivo':'Ver partido');
    directo.onclick=()=>ver(p);
    acciones.append(directo);caja.append(acciones);
    cache.set(clave,caja);
    return caja;
  }
  function pintar(){
    const ahora=new Date(),q=texto(busca.value);
    const seguidos=favoritos();
    favoritosPr.hidden=!seguidos.size;
    if(!seguidos.size)solo=false;
    favoritosPr.setAttribute('aria-pressed',String(solo));
    const base=datos.filter(p=>coincide(p,liga.value,q,solo?seguidos:null));
    const porDia=(p,id)=>p.fase==='final'?id==='final':id==='todos'||(id==='vivo'?esDirecto(p):id===p.fecha.toDateString());
    const opciones=[['todos','Todos'],['final','Finalizados'],['vivo','En juego']];
    for(let i=0;i<=5;i++){
      const d=new Date(ahora);d.setDate(d.getDate()+i);
      opciones.push([d.toDateString(),i===0?'Hoy':i===1?'Mañana':fecha.format(d)]);
    }
    if(!opciones.some(([id])=>id===filtro))filtro='todos';
    for(const [i,[id,n]] of opciones.entries()){
      const b=dias.children[i]||nodo('button','');
      if(!b.isConnected)dias.append(b);
      const total=base.filter(p=>porDia(p,id)).length;
      if(b.dataset.valor!==n+total){
        b.replaceChildren(n,nodo('small','',total));b.dataset.valor=n+total;
      }
      b.setAttribute('aria-pressed',String(filtro===id));
      b.onclick=()=>{filtro=id;pintar();};
    }
    const seleccion=base.filter(p=>porDia(p,filtro));
    $('notaPr').textContent=filtro==='final'?'Últimos 7 días · Pronóstico automático registrado antes del inicio. Se evalúa la opción más probable de cada mercado a 90 minutos. Los empates de probabilidad se omiten.':'Pronóstico previo a 90 minutos, sin incluir el marcador en vivo. El análisis completo puede sumar resultados recientes.';
    if(filtro==='final')seleccion.sort((a,b)=>b.fecha-a.fecha);
    const errores=fallos.filter(n=>!liga.value||liga.selectedOptions[0].textContent===n);
    estado.textContent=(control?'Actualizando…':seleccion.length+(seleccion.length===1?' partido':' partidos')+' · Tu hora local · ESPN'+(ultima?' · '+hora.format(ultima):''))+
      (errores.length?' · Sin confirmar en '+errores.join(', '):'');
    const nueva=seleccion.map(clavePartido).join('|');
    if(nueva&&nueva===firma)return;
    firma=nueva;
    const grupos=new Map();
    for(const p of seleccion){
      const dia=esDirecto(p)?'En juego':fecha.format(p.fecha);
      if(!grupos.has(dia))grupos.set(dia,[]);
      grupos.get(dia).push(p);
    }
    const foco=document.activeElement,ancla=lista.contains(foco)?[foco.closest('article')?.dataset.id,foco.textContent]:null;
    lista.replaceChildren();
    for(const [dia,partidos] of grupos){
      const rejilla=nodo('div','rejilla-pr');
      lista.append(nodo('h2','dia-pr',dia+' · '+partidos.length),rejilla);
      for(const p of partidos){
        const card=tarjeta(p);card.dataset.id=p.id;rejilla.append(card);
        if(ancla?.[0]===p.id)Array.from(card.querySelectorAll('button')).find(b=>b.textContent===ancla[1])?.focus({preventScroll:true});
      }
    }
    if(!seleccion.length)lista.append(nodo('p','panel vacio-pr',control?'Buscando partidos…':errores.length?'Cobertura incompleta. Pulsa Actualizar para reintentar.':'Sin partidos con estos filtros. Prueba otra fecha o competición.'));
  }
  async function cargar(forzar=false){
    if(!activa||control||document.hidden)return;
    const ctl=control=new AbortController(),limite=setTimeout(()=>ctl.abort(),15000);
    refrescar.disabled=true;
    pintar();
    try{
      const r=await leer(ligas,new Date(),ctl.signal,{agenda:true,historial:true,diasFuturos:5,forzar});
      if(control!==ctl)return;
      datos=r.datos.filter(p=>p.vigente).sort((a,b)=>Number(esDirecto(b))-Number(esDirecto(a))||a.fecha-b.fecha);
      guardarAgenda(datos);
      const actuales=new Map(datos.map(p=>[clavePartido(p),p]));
      for(const [k,card] of cache){
        if(!actuales.has(k))cache.delete(k);
        else{
          const p=actuales.get(k);
          if(p.fase==='final'&&forzar)pintarAciertos(card.querySelector('.balance-pr'),p);
          const abrir=card.querySelector('.primary');
          if(abrir)abrir.onclick=()=>analizar(p);
          card.querySelector('.secondary').onclick=()=>ver(p);
        }
      }
      ultima=r.ultima;fallos=ctl.signal.aborted?ligas.map(l=>l.nombre):r.fallos;
    }catch{if(control===ctl){datos=[];ultima=null;fallos=ligas.map(l=>l.nombre);}}
    finally{
      clearTimeout(limite);
      if(control===ctl){control=null;refrescar.disabled=false;pintar();}
    }
  }
  liga.onchange=busca.oninput=pintar;
  refrescar.onclick=()=>cargar(true);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)cargar();});
  return {
    filtrar(l,e){liga.value=l?.id||'';busca.value=e?nombre(e):'';filtro='todos';solo=false;if(activa)pintar();},
    mostrar(valor){
      if(activa===valor)return;
      activa=valor;clearInterval(timer);
      if(activa){cargar();timer=setInterval(()=>cargar(),60000);}
      else{control?.abort();control=null;}
    }
  };
}
