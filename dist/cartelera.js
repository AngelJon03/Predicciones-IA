import {crearFuenteJornada,esDirecto,hora} from './jornada.js';
import {calcular,porcentajes,inicial,nombre} from './partidos.js';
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
export function crearCartelera(ligas,crest,analizar,ver){
  const leer=crearFuenteJornada(),liga=$('ligaPr'),busca=$('buscarPr'),lista=$('partidosPr');
  const dias=$('diasPr'),estado=$('estadoPr'),refrescar=$('actualizarPr');
  for(const l of ligas){const op=nodo('option','',l.nombre);op.value=l.id;liga.append(op);}
  let filtro='todos',datos=[],fallos=[],ultima,control,timer,activa=false;
  const cache=new Map();
  function tarjeta(p){
    const clave=[p.id,p.liga.id,p.h.id,p.a.id,+p.fecha,p.fase,p.horaConfirmada].join(':');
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
      duelo.append(lado);
    }
    caja.append(duelo);
    const posible=p.h.catalogo&&p.a.catalogo&&p.h.catalogo!==p.a.catalogo;
    if(posible){
      const {pred,muestras}=calcular(p.liga,p.h.catalogo,p.a.catalogo,inicial());
      const prob=porcentajes(pred.slice(0,3)),fila=nodo('div','terna-pr');
      for(const [i,n] of prob.entries()){
        const dato=nodo('span',n===Math.max(...prob)?'destacado-pr':'');
        dato.append(nodo('small','',['Local','Empate','Visita'][i]),nodo('b','',n+'%'));
        fila.append(dato);
      }
      caja.append(fila,nodo('div','goles-pr','Marcador probable '+pred[5]+' – '+pred[6]+' · '+(pred[3]+pred[4]).toFixed(2)+' goles esperados'));
      if(muestras.some(m=>m<5))caja.append(nodo('small','sub','Historial limitado · menos de 5 partidos'));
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
    const opciones=[['todos','Todos'],['vivo','En juego']];
    for(let i=0;i<=5;i++){
      const d=new Date(ahora);d.setDate(d.getDate()+i);
      opciones.push([d.toDateString(),i===0?'Hoy':i===1?'Mañana':fecha.format(d)]);
    }
    if(!opciones.some(([id])=>id===filtro))filtro='todos';
    for(const [i,[id,n]] of opciones.entries()){
      const b=dias.children[i]||nodo('button','');
      if(!b.isConnected)dias.append(b);
      b.textContent=n;b.setAttribute('aria-pressed',String(filtro===id));
      b.onclick=()=>{filtro=id;pintar();};
    }
    const seleccion=datos.filter(p=>(!liga.value||liga.value===p.liga.id)&&
      (filtro==='todos'||(filtro==='vivo'?esDirecto(p):filtro===p.fecha.toDateString()))&&
      texto([club(p.h),club(p.a),p.h.nombre,p.a.nombre,p.h.catalogo,p.a.catalogo].join(' ')).includes(q));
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
    const errores=fallos.filter(n=>!liga.value||liga.selectedOptions[0].textContent===n);
    estado.textContent=(control?'Actualizando…':seleccion.length+' partidos · Tu hora local · ESPN'+(ultima?' · '+hora.format(ultima):''))+
      (errores.length?' · Sin confirmar en '+errores.join(', '):'');
    if(!seleccion.length)lista.append(nodo('p','panel vacio-pr',control?'Buscando partidos…':errores.length?'Cobertura incompleta. Pulsa Actualizar para reintentar.':'Sin partidos con estos filtros. Prueba otra fecha o competición.'));
  }
  async function cargar(forzar=false){
    if(!activa||control||document.hidden)return;
    const ctl=control=new AbortController(),limite=setTimeout(()=>ctl.abort(),15000);
    refrescar.disabled=true;
    if(!datos.length)pintar();
    try{
      const r=await leer(ligas,new Date(),ctl.signal,{agenda:true,diasFuturos:5,forzar});
      if(control!==ctl)return;
      datos=r.datos.filter(p=>p.vigente).sort((a,b)=>Number(esDirecto(b))-Number(esDirecto(a))||a.fecha-b.fecha);
      cache.clear();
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
    filtrar(l,e){liga.value=l?.id||'';busca.value=e?nombre(e):'';filtro='todos';if(activa)pintar();},
    mostrar(valor){
      if(activa===valor)return;
      activa=valor;clearInterval(timer);
      if(activa){if(datos.length)pintar();cargar();timer=setInterval(()=>cargar(),60000);}
      else{control?.abort();control=null;}
    }
  };
}
