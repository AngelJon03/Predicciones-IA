// ESPN conserva la hora de calendario. El archivo antiguo a veces sólo guarda el día.
import {codigos} from './jornada.js';
import {horaDeInicio} from './sede.js';

const consultas=new Map();
const dia=new Intl.DateTimeFormat('es-MX',{day:'numeric',month:'short',year:'numeric'});
const hora=new Intl.DateTimeFormat('es-MX',{hour:'2-digit',minute:'2-digit',timeZoneName:'short'});

export function escribirHorario(nodo,fecha,inicio,real=false){
  const d=new Date(inicio||NaN);
  if(Number.isFinite(+d)){
    nodo.dateTime=d.toISOString();
    nodo.textContent=dia.format(d)+' · '+(real?'Inicio ':'Hora prevista ')+hora.format(d);
    nodo.title='Horario de ESPN en tu zona horaria';
  }else{
    nodo.dateTime=fecha;
    const [y,m,f]=fecha.split('-').map(Number);
    nodo.textContent=dia.format(new Date(y,m-1,f,12))+' · hora no registrada';
  }
}

function eventoArchivado(eventos,{id,h,v,a,b}){
  const candidatos=eventos.filter(e=>{
    const c=e?.competitions?.[0];
    if(!c||c.status?.type?.state!=='post'||c.status.type.completed!==true)return false;
    if(id)return String(e.id)===id;
    return [['home',h,a],['away',v,b]].every(([lado,equipo,goles])=>{
      const t=c.competitors?.find(t=>t.homeAway===lado);
      return equipo && String(t?.team?.id)===equipo && String(t?.score?.displayValue??t?.score)===String(goles);
    });
  });
  return candidatos.length===1?candidatos[0]:null;
}

function descargar(url){
  if(!consultas.has(url)){
    const peticion=fetch(url,{credentials:'omit'}).then(r=>{
      if(!r.ok)throw Error();
      return r.json();
    }).catch(error=>{consultas.delete(url);throw error;});
    consultas.set(url,peticion);
  }
  return consultas.get(url);
}

export function silbatazo(datos){
  const inicio=datos.keyEvents?.find(e=>e.type?.type==='kickoff'&&e.period?.number===1&&
    e.clock?.value===0&&Number.isFinite(Date.parse(e.wallclock)));
  return inicio?.wallclock||null;
}

export async function completarHorario(nodo,liga,fila,porIds=false,programado=null){
  const [fecha,h,v,a,b,,evento]=fila;
  escribirHorario(nodo,fecha,programado);
  const codigo=liga.codigo||codigos[liga.id];
  if(!codigo)return;
  let id=/^\d+$/.test(evento)?String(evento):null;
  const club=n=>porIds?String(n):String(liga.ids?.[n]||liga.escudos?.[n]?.split('.')[0]||'');
  const base='https://site.api.espn.com/apis/site/v2/sports/soccer/'+codigo+'/';
  try{
    if(!id){
      if(!club(h)||!club(v))return;
      for(const n of [0,-1,1]){
        const dia=new Date(Date.parse(fecha+'T12:00Z')+n*86400000).toISOString().slice(0,10).replaceAll('-','');
        const datos=await descargar(base+'scoreboard?dates='+dia);
        const e=eventoArchivado(datos.events||[],{h:club(h),v:club(v),a,b});
        if(!e)continue;
        id=e.id;
        const r=horaDeInicio(e.competitions[0],e);
        if(r.horaConfirmada)escribirHorario(nodo,fecha,r.inicio);
        break;
      }
    }
    if(!id)return;
    const datos=await descargar(base+'summary?event='+id);
    const e=eventoArchivado([datos.header],{id:String(id)});
    if(!e)return;
    const real=silbatazo(datos);
    if(real)escribirHorario(nodo,fecha,real,true);
    else{
      const c=e.competitions[0], r=horaDeInicio({...c,timeValid:c.timeValid??e.timeValid},{date:c.date});
      if(r.horaConfirmada)escribirHorario(nodo,fecha,r.inicio);
    }
  }catch{/* El día del archivo permanece visible si la ficha no está disponible. */}
}
