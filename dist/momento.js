import {iniciativa} from './lectura-vivo.js';
import {conservarPosicion} from './posicion-vivo.js';

const nombres={
  'kickoff':'Inicio del partido',halftime:'Medio tiempo','start-half':'Inicio del periodo',
  'end-half':'Fin del periodo','end-game':'Final del partido','start-delay':'Juego detenido',
  'end-delay':'Se reanuda el juego','corner-awarded':'Tiro de esquina',
  'shot-blocked':'Disparo bloqueado','shot-on-target':'Tiro a puerta',
  'shot-off-target':'Tiro fuera','shot-hit-woodwork':'¡Al poste!',
  'own-goal':'Autogol',foul:'Falta',offside:'Fuera de juego',substitution:'Cambio',
  'yellow-card':'Tarjeta amarilla','red-card':'Tarjeta roja','second-yellow-card':'Segunda amarilla',
  'penalty-awarded':'Penal señalado','penalty-missed':'Penal fallado',
  'penalty-saved':'Penal detenido','var-check':'Revisión del VAR',
  'goal-disallowed':'Gol anulado','free-kick':'Tiro libre','throw-in':'Saque de banda',
  'goal-kick':'Saque de meta'
};
function titulo(tipo){
  if(Object.hasOwn(nombres,tipo))return nombres[tipo];
  if(/^goal(?:---|$)/.test(tipo))return tipo.includes('penalty')?'Gol de penal':'Gol';
  if(tipo.startsWith('var---referee-decision'))return 'Decisión del VAR';
  return null;
}

function posesion(ficha,id){
  const stats=ficha.boxscore?.teams?.find(t=>String(t.team?.id)===id)?.statistics;
  const valor=String(stats?.find(s=>s.name==='possessionPct')?.displayValue??'').trim().replace(/%$/,'').replace(',','.');
  return /^\d+(\.\d+)?$/.test(valor)&&Number(valor)<=100?Number(valor):null;
}

// ESPN expresa la ubicación de la acción desde la perspectiva del equipo.
// Orientamos al local hacia la derecha y al visitante hacia la izquierda.
function punto(e,lado){
  const x=e.fieldPositionX,y=e.fieldPositionY;
  if(lado<0||![x,y].every(n=>Number.isFinite(n)&&n>=0&&n<=100))return null;
  return lado===0?[x,y]:[100-x,100-y];
}
export function leerMomento(ficha,competicion){
  const equipos=['home','away'].map(l=>competicion.competitors.find(t=>t.homeAway===l)?.team);
  if(equipos.some(t=>!t?.id))return null;
  const unicos=new Map();
  function agregar(e,reloj,orden){
    if(!e||e.shootout||e.period?.number===5)return;
    const tipo=e.type?.type||'',nombre=titulo(tipo)||(e.scoringPlay?'Gol':null);
    if(!nombre)return;
    const minuto=reloj?.displayValue||e.clock?.displayValue||'';
    const segundos=reloj?.value??e.clock?.value;
    if(!Number.isFinite(segundos))return;
    const clave=e.id||[tipo,segundos,e.text].join('|');
    const anterior=unicos.get(clave);
    const lado=equipos.findIndex(t=>e.team?.id!=null?String(e.team.id)===String(t.id):
      Boolean(e.team?.displayName)&&[t.displayName,t.shortDisplayName,t.name].includes(e.team.displayName));
    const tiro=tipo.startsWith('shot-')||nombre==='Gol'||nombre==='Gol de penal';
    const ataque=tiro||tipo==='corner-awarded';
    const posicion=punto(e,lado);
    const peligro=tiro&&nombre!=='Gol'&&nombre!=='Gol de penal'&&
      (tipo==='shot-hit-woodwork'||(posicion&&e.fieldPositionX>=83&&Math.abs(e.fieldPositionY-50)<=29));
    const jugador=e.participants?.[0]?.athlete?.displayName||'';
    const periodo=e.period?.number||1;
    const m=Number.parseInt(minuto,10)||Math.ceil(segundos/60);
    unicos.set(clave,{nombre,minuto,segundos,periodo,orden:orden??anterior?.orden??0,
      lado:lado<0?anterior?.lado??-1:lado,jugador:jugador||anterior?.jugador||'',
      posicion:posicion||anterior?.posicion||null,ataque,peligro:Boolean(peligro),m});
  }
  for(const e of (ficha.keyEvents?.length?ficha.keyEvents:competicion.details||[]))agregar(e,e?.clock);
  for(const c of ficha.commentary||[])agregar(c?.play,c?.time,c?.sequence);
  const acciones=[...unicos.values()].sort((a,b)=>b.periodo-a.periodo||b.segundos-a.segundos||b.orden-a.orden);
  const bloques=Array.from({length:acciones.some(a=>a.periodo>2||a.m>90)?24:18},()=>[0,0]);
  for(const a of acciones)if(a.ataque&&a.lado>=0){
    bloques[Math.min(bloques.length-1,Math.max(0,Math.ceil(a.m/5)-1))][a.lado]++;
  }
  const porcentajes=equipos.map(t=>posesion(ficha,String(t.id)));
  return {acciones:acciones.slice(0,6),bloques,posesion:porcentajes.every(n=>n!=null)&&
    Math.abs(porcentajes[0]+porcentajes[1]-100)<=1?porcentajes:null};
}

const hora=new Intl.DateTimeFormat('es-MX',{hour:'2-digit',minute:'2-digit',second:'2-digit'});
function crear(root){
  root.innerHTML='<div class="mom-cab"><strong>Momento del partido</strong><small></small></div>'+
    '<div class="mom-campo"><svg viewBox="0 0 300 150" preserveAspectRatio="none" aria-hidden="true"><g fill="none" stroke="white" stroke-width=".8"><rect x="1" y="1" width="298" height="148"/><path d="M150 1V149M1 30H47V120H1M299 30H253V120H299M1 54H17V96H1M299 54H283V96H299M47 56Q66 75 47 94M253 56Q234 75 253 94"/><circle cx="150" cy="75" r="26"/></g></svg><span class="mom-punto" hidden></span><div class="mom-accion" role="status"></div></div>'+
    '<div class="mom-equipos"><b></b><span></span><b></b></div><div class="mom-barras"></div>'+
    '<details><summary>Últimas jugadas</summary><ol></ol></details><small class="mom-nota"></small>';
}
function grafica(el,bloques){
  el.hidden=!bloques?.some(([h,a])=>h||a);
  if(el.hidden)return;
  const max=Math.max(...bloques.flat());
  el.replaceChildren();
  const resumen=[];
  bloques.forEach(([h,a],i)=>{
    const columna=document.createElement('span');
    columna.title=(5*i+1)+'–'+(5*i+5)+'′ · '+h+' local, '+a+' visitante';
    if(h||a)resumen.push(columna.title);
    for(const n of [h,a]){
      const barra=document.createElement('i');
      barra.style.height=(n/max*48)+'%';
      columna.append(barra);
    }
    el.append(columna);
  });
  el.setAttribute('role','img');
  el.setAttribute('aria-label','Tiros y córners por cinco minutos. '+resumen.join('. '));
}

export function pintarMomento(root,p,datos,recibido,fallo=false){
  if(!root)return;
  root.hidden=!['juego','descanso'].includes(p.fase);
  if(root.hidden)return;
  if(!root.firstChild)crear(root);
  const buscar=s=>root.querySelector(s);
  const pendiente=Boolean(fallo||!p.vigente||(p.fase==='juego'&&recibido&&Date.now()-recibido>30000));
  buscar('.mom-cab small').textContent=pendiente?'Actualización pendiente':recibido?'ESPN · '+hora.format(recibido):'Consultando ESPN…';
  const minuto=p.fase==='descanso'?45:parseInt(p.reloj,10);
  const presion=pendiente?null:iniciativa(datos?.bloques,minuto);
  const firma=JSON.stringify([p.fase,datos,pendiente,presion]);
  if(root.firma===firma)return;
  root.firma=firma;
  conservarPosicion(()=>{
    let impulso=buscar('.iniciativa');
    if(!impulso){
      impulso=document.createElement('section');
      impulso.className='iniciativa lectura-vivo';
      root.append(impulso);
    }
    impulso.hidden=!presion;
    if(presion){
      const titulo=document.createElement('strong');
      titulo.textContent=presion.titulo+' · local / visita';
      impulso.replaceChildren(titulo);
      for(const [t,v] of presion.filas){
        const fila=document.createElement('div'),etiqueta=document.createElement('span'),valor=document.createElement('strong');
        etiqueta.textContent=t;valor.textContent=v;fila.append(etiqueta,valor);impulso.append(fila);
      }
    }
    const nombres=[p.h.nombre,p.a.nombre],acciones=datos?.acciones||[],ultima=acciones[0];
    const campo=buscar('.mom-campo'),marca=buscar('.mom-punto'),etiqueta=buscar('.mom-accion');
    const pausa=p.fase==='descanso';
    const xy=!pausa&&!pendiente&&ultima?.posicion;
    marca.hidden=!xy;
    if(xy){
      marca.style.left=(5+xy[0]*.9)+'%';marca.style.top=(5+xy[1]*.9)+'%';
      marca.title='Ubicación aproximada de la última jugada';
    }
    campo.dataset.zona=xy?(xy[0]<50?'izquierda':'derecha'):'centro';
    const principal=pausa?'Medio tiempo':ultima?[ultima.minuto,ultima.nombre].filter(Boolean).join(' · '):
      datos?'Sin jugadas publicadas':pendiente?'Relato no disponible':'Esperando el relato';
    const detalle=!pausa&&ultima?[nombres[ultima.lado],ultima.jugador].filter(Boolean).join(' · '):'';
    const contexto=pausa?'Descanso':pendiente?'Último dato disponible':ultima?.peligro?'Ataque peligroso · estimado':'Última acción';
    const clave=[contexto,principal,detalle].join('|');
    if(etiqueta.dataset.clave!==clave){
      etiqueta.dataset.clave=clave;
      etiqueta.replaceChildren();
      for(const [tag,texto] of [['small',pausa?'':contexto],['strong',principal],['span',detalle]]){
        if(texto){const el=document.createElement(tag);el.textContent=texto;etiqueta.append(el);}
      }
    }
    const lados=root.querySelectorAll('.mom-equipos b');
    lados.forEach((el,i)=>el.textContent=nombres[i]+(datos?.posesion?' · '+datos.posesion[i]+'%':''));
    buscar('.mom-equipos span').textContent=datos?.posesion?'Posesión':'vs.';
    const barras=buscar('.mom-barras');
    grafica(barras,datos?.bloques);
    const lista=buscar('ol');
    lista.replaceChildren();buscar('details').hidden=!acciones.length;
    for(const a of acciones){
      const li=document.createElement('li');
      li.textContent=[a.minuto,a.nombre,nombres[a.lado],a.jugador].filter(Boolean).join(' · ');
      lista.append(li);
    }
    buscar('.mom-nota').textContent=[xy?'Punto aproximado de la jugada, sin rastreo continuo.':'',
      barras.hidden?'':'Tiros y córners reportados por 5 min · Local arriba, visita abajo.',
      datos?.posesion?'Posesión acumulada.':''].filter(Boolean).join(' ');
  });
}
