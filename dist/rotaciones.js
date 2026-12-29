import {individuales} from './individual.js';
import {aporte,rendimiento} from './aporte.js';
// El historial se limita a la competición y al equipo de ESPN de la ficha.
// No se unen personas por nombre ni equipos por ciudad.
import {codigos} from './jornada.js';
import {equipoTitular} from './parte.js';

const dia=86400000;
const final=/^STATUS_(FULL_TIME|FINAL|FINAL_AET|FINAL_PEN|END_OF_EXTRATIME|END_OF_PENALTYSHOOTOUT)$/;

// Dos equipos pueden compartir un partido anterior. Se reutilizan las promesas
// y se conservan solo los titulares con sus cifras, nunca el resumen completo de ESPN.
export function crearHistorialOnce(pedir=fetch,reloj=Date.now){
  const cache=new Map(),cola=[];
  let activos=0;
  function atender(){
    while(activos<3&&cola.length){
      activos++;
      cola.shift()().finally(()=>{activos--;atender();});
    }
  }
  function leer(url,extraer,ttl){
    const ahora=reloj();
    for(const [k,v] of cache)if(v.vence<=ahora)cache.delete(k);
    if(cache.has(url))return cache.get(url).promesa;
    const entrada={vence:Infinity};
    entrada.promesa=new Promise(resolve=>{
      cola.push(async()=>{
        const ctl=new AbortController(),limite=setTimeout(()=>ctl.abort(),3500);
        try{
          const r=await pedir(url,{signal:ctl.signal,credentials:'omit'});
          if(!r.ok)throw Error('Sin respuesta');
          const dato=extraer(await r.json());
          entrada.vence=reloj()+(dato?ttl:60000);
          resolve(dato);
        }catch{entrada.vence=reloj()+60000;resolve(null);}
        finally{clearTimeout(limite);}
      });
      atender();
    });
    if(cache.size>=100)cache.delete(cache.keys().next().value);
    cache.set(url,entrada);
    return entrada.promesa;
  }
  // Un hueco en el último encuentro impide anunciar cambios respecto a él.
  // Conservar el hueco evita reemplazarlo silenciosamente por un partido más viejo.
  return async function anteriores(liga,ids,inicio,actual,eventos=[]){
    const codigo=liga.codigo||codigos[liga.id],corte=Math.min(Date.parse(inicio),reloj());
    if(!/^[\w.-]+$/.test(codigo||'')||!Number.isFinite(corte))return ids.map(()=>[]);
    const base='https://site.api.espn.com/apis/site/v2/sports/soccer/'+codigo;
    return Promise.all(ids.map(async valor=>{
      const id=String(valor);
      if(!/^\d+$/.test(id))return [];
      const filtrar=lista=>lista.flatMap(e=>{
        const c=e?.competitions?.[0],st=(c?.status||e?.status)?.type;
        const fecha=Date.parse(e?.date),clave=String(e?.id||'');
        if(!c||!st?.completed||!final.test(st.name)||!/^\d+$/.test(clave)||
          !c.competitors?.some(t=>String(t.team?.id)===id))return [];
        return [{fecha,clave}];
      });
      const recientes=filtrar(eventos);
      const sirve=p=>p.fecha<corte&&p.fecha>=corte-120*dia&&p.clave!==String(actual);
      // La agenda de la página suele traer ya las últimas cinco jornadas.
      if(new Set(recientes.filter(sirve).map(p=>p.clave)).size<5){
        const calendario=await leer(base+'/teams/'+id+'/schedule',d=>
          String(d.team?.id)===id&&Array.isArray(d.events)?filtrar(d.events):null,600000);
        recientes.push(...(calendario||[]));
      }
      const ultimos=[...new Map(recientes.filter(sirve).map(p=>[p.clave,p])).values()]
        .sort((a,b)=>b.fecha-a.fecha).slice(0,5);
      return Promise.all(ultimos.map(async({clave})=>{
        const onces=await leer(base+'/summary?event='+clave,d=>{
          const c=d.header?.competitions?.find(x=>String(x.id)===clave);
          if(String(d.header?.id)!==clave||!c?.status?.type?.completed||!final.test(c.status.type.name))return null;
          const equipos=new Map();
          for(const grupo of d.rosters||[]){
            const club=String(grupo.team?.id);
            if(!c.competitors?.some(t=>String(t.team?.id)===club)||equipoTitular(grupo,'post')!=='confirmado')continue;
            const once=grupo.roster.filter(j=>j.starter===true).map(j=>({
              ...rendimiento(j),id:String(j.athlete.id),nombre:j.athlete.displayName||j.athlete.fullName||j.athlete.shortName}));
            if(once.every(j=>j.nombre))equipos.set(club,once);
          }
          return equipos.size?equipos:null;
        },6*3600000);
        return onces?.get(id)||null;
      }));
    }));
  };
}

// "Habitual" significa al menos 60 % de titularidades con tres o más onces.
// La ausencia del once no permite inferir lesión, sanción o decisión técnica.
export function rotacion(equipo,historia=[]){
  const validos=historia.filter(Boolean), total=validos.length;
  const cuenta=new Map();
  for(const once of validos)for(const j of once){
    const anterior=cuenta.get(j.id);
    if(anterior)anterior.n++;
    else cuenta.set(j.id,{...j,n:1});
  }
  const titulares=equipo.jugadores||[],banca=new Set((equipo.suplentes||[]).map(j=>j.id));
  const hoy=new Set(titulares.map(j=>j.id));
  const completo=['confirmado','publicado'].includes(equipo.once)&&titulares.length===11&&hoy.size===11&&!hoy.has('');
  const anterior=historia[0];
  const cambios=completo&&anterior?anterior.filter(j=>!hoy.has(j.id)).length:null;
  const habituales=[...cuenta.values()].filter(j=>total>=3&&j.n>=total*.6)
    .sort((a,b)=>b.n-a.n||a.nombre.localeCompare(b.nombre,'es'));
  const faltan=completo?habituales.filter(j=>!hoy.has(j.id)):[];
  const lineas=[];
  if(cambios!==null){
    lineas.push(cambios===0?'Repite el once anterior':cambios+(cambios===1?' cambio':' cambios')+' respecto al once anterior');
    const antes=new Set(anterior.map(j=>j.id));
    if(cambios)lineas.push('Entran al once · '+titulares.filter(j=>!antes.has(j.id)).map(j=>j.nombre).join(', '));
  }
  else if(completo)lineas.push('Once anterior sin verificar');
  if(total<3)lineas.push('Muestra insuficiente para identificar habituales');
  else if(completo)lineas.push((habituales.length-faltan.length)+' de '+habituales.length+' habituales en el once');
  for(const j of (completo?faltan:habituales.slice(0,3))){
    const situacion=!completo?'titularidades':banca.has(j.id)?'en banca':'fuera del once';
    lineas.push(j.nombre+' · '+j.n+'/'+total+' · '+situacion);
  }
  const estado=completo?(equipo.once==='confirmado'?'Confirmado':'Publicado'):'Pendiente';
  return {individuales:completo?individuales(equipo,validos):[],habituales:habituales.length,presentes:completo?habituales.length-faltan.length:null,aporte:aporte(equipo,validos,completo),nombre:equipo.nombre,estado,total,cambios,lineas,bajas:equipo.bajas||'Bajas: no verificado.'};
}
