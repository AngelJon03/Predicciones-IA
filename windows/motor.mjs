import {evolucion,iniciativa} from '../dist/lectura-vivo.js';
import {curvas} from '../dist/ritmo.js';
import {leerMomento} from '../dist/momento.js';
import {simularPartido} from '../dist/montecarlo.js';
import {registros,balance} from '../dist/archivo-oficial.js';
import {lecturaMapa} from '../dist/lectura-mapa.js';
import {disciplina} from '../dist/disciplina.js';
import {centro} from '../dist/centro.js';
import {crearHistorialOnce,rotacion} from '../dist/rotaciones.js';
import {extraerParte} from '../dist/parte.js';
import {contextoCarga,crearCarga,filasCarga} from '../dist/carga.js';
import {crearConsultaClima,entorno} from '../dist/clima.js';
import {contraste} from '../dist/contraste.js';
import {vigenteMX} from '../dist/temporada.js';
import {destacados} from '../dist/portada.js';
import {lectura,cambios,proyeccionPartido,estadoVAR} from '../dist/pulso.js';
import {revisionesVAR} from '../dist/var.js';
import {desglose} from '../dist/escenarios.js';
// Puente de cálculo local. Lee un único JSON por stdin y no abre puertos.
import {resumenPrevio} from '../dist/resumen-previo.js';
import {readFileSync} from 'node:fs';
import {margenes,calcular,lecturaPrevia,inicial,nombre,porcentajes} from '../dist/partidos.js';
import {normalizarPartido,esDirecto} from '../dist/jornada.js';
import {informePicks} from '../dist/picks.js';
import {datosPrevios,emparejar,tablaEquipos} from '../dist/contexto.js';
import {claveCruce,idClub} from '../dist/historial.js';
import {clave,evaluar} from '../dist/veredicto.js';
import {mercadosESPN,revisarESPN,revisarMercado} from '../dist/cuotas.js';
import {muestra} from '../dist/estimaciones.js';

const leer=f=>JSON.parse(readFileSync(new URL('../dist/data/'+f+'.json',import.meta.url)));
const ligas=['ligas','ligas-nuevas','competiciones'].flatMap(leer);
const req=JSON.parse(readFileSync(0,'utf8'));
const ahora=new Date(req.ahora||Date.now());
function agenda(){
  const unicos=new Map();
  for(const l of ligas){
    for(const e of req.eventos[l.id]||[]){
      const p=normalizarPartido(e,l,ahora,String(e.id));
      if(!p||!['previo','juego','descanso','final'].includes(p.fase))continue;
      const fin=new Date(ahora);fin.setDate(fin.getDate()+6);fin.setHours(0,0,0,0);
      if(p.fecha>=fin||ahora-p.fecha>7*86400000||esDirecto(p)&&ahora-p.fecha>8*3600000)continue;
      const {liga,...datos}=p;
      const id=clave(p),instante=+ahora;
      const proyeccion=proyeccionPartido(p,l);
      const historial=evolucion(req.anteriores?.[id]?.historial,p,proyeccion);
      unicos.set(id,{...datos,liga:l.id,clave:id,vivo:esDirecto(p),
        lectura:{...lectura(p,instante),historial},avisos:cambios(req.anteriores?.[id],p,instante),
        proyeccion});
    }
  }
  return [...unicos.values()].sort((a,b)=>a.fecha-b.fecha);
}
function analizar(req){
  const p=req.partido, l=ligas.find(x=>x.id===p.liga);
  const h=p.h.catalogo,v=p.a.catalogo;
  const resultado={cuotas:mercadosESPN(p.cuotas,p.h.nombre,p.a.nombre)};
  const final={...p,liga:l,vigente:true,fecha:new Date(p.fecha)};
  if(p.fase==='final')resultado.veredicto=evaluar(final,req.registro,p.totales);
  if(!h||!v||h===v||!l.equipos.includes(h)||!l.equipos.includes(v))return resultado;
  const corte=p.inicio?new Date(p.inicio):ahora;
  const base=datosPrevios(l,corte.toISOString().slice(0,10),req.eventos||[],ahora);
  const opciones={...inicial(),neutral:Boolean(req.neutral)};
  if(p.fase==='sim'){
    for(const lado of ['h','v']){
      opciones['l'+lado]=['habitual','titulares','mixta','suplentes'][p.ajustes?.['l'+lado]]||'habitual';
      opciones['t'+lado]=['normal','ataque','defensa'][p.ajustes?.['t'+lado]]||'normal';
    }
  }
  const modelo=calcular(base,h,v,opciones);
  const {pred,hogar,fuera,muestras}=modelo;
  resultado.contraste=contraste(base,h,v,base.fechaPronostico,pred,opciones.neutral);
  const clubes=[String(p.h.id),String(p.a.id)];
  const encuentro=p.fase==='previo'?emparejar(req.eventos||[],clubes,l.id,ahora,String(p.id)):null;
  const contexto=encuentro&&String(encuentro.id)===String(p.id)?{encuentro,tabla:tablaEquipos(req.tabla,clubes,l.id,ahora)}:null;
  resultado.simulacion=simularPartido(pred,opciones.neutral?null:contexto,clubes);
  resultado.informe=informePicks(pred,base.partidos,h,v,{neutral:opciones.neutral,contexto,ids:clubes});
  // No confrontar momios en vivo con un modelo de prepartido.
  if(p.fase==='previo'&&new Date(p.fecha)>ahora&&p.vigente!==false)resultado.radar=revisarESPN(p.cuotas,pred);
  const archivo=['saudi-pro','super-lig'].includes(l.id)?'estadisticas-nuevas':l.grupo?'estadisticas-competiciones':'estadisticas';
  const filas=(leer(archivo)[l.id]?.partidos||[]).filter(f=>f[0]<base.fechaPronostico);
  const extras=[8,3,1].map((n,j)=>{
    const m=muestra(filas,h,v,Boolean(req.neutral),3+j);
    return m.suficiente?(m.valores.filter(x=>x>=n).length+1)/(m.n+2):null;
  });
  const ids=new Map(l.equipos.map(x=>[String(idClub(l,x)),nombre(x)]));
  const pares=leer('h2h/'+l.id).pares[claveCruce(l,h,v)]||[];
  const historial=pares.filter(x=>x[0]<base.fechaPronostico).slice(0,5)
    .map(([d,a,b,x,y])=>[d,ids.get(String(a)),ids.get(String(b)),x,y]);
  return {...resultado,mapa:lecturaMapa(pred,base.partidos,h,v,opciones.neutral,base.fechaPronostico),margenes:margenes(pred),lecturaPrevia:lecturaPrevia(pred,muestras),escenarios:desglose(pred,base.partidos,h,v),pred,porcentajes:porcentajes(pred.slice(0,3)),muestras,extras,
    forma:[hogar.forma,fuera.forma],impacto:modelo.impacto(),historial,hasta:base.hasta};
}
// Una sola llamada por grupo de tarjetas visibles.
if(req.disciplina){
  const {liga,id,inicio,datos}=req.disciplina,clave=liga+':'+id;
  const nombre=(liga==='liga-mx'&&leer('autoridades-partidos')[clave]?.arbitro?.nombre)||
    extraerParte(datos,String(id))?.arbitro||leer('arbitros-jornada')[clave]?.nombre;
  console.log(JSON.stringify({nombre,filas:disciplina(leer('disciplina'),liga,inicio,id,nombre)}));
}else if(req.centro){
  const {pred,informes,inicio}=req.centro;
  console.log(JSON.stringify(centro(pred,informes,inicio)));
}else if(req.historiaOnce){
  const p=req.historiaOnce,l=ligas.find(t=>t.id===p.liga);
  console.log(JSON.stringify(await crearHistorialOnce()(l,p.ids,p.inicio,p.id)));
}else if(req.rotaciones){
  // Las bajas y el estado del once son de la ficha actual, nunca de la caché histórica.
  const {datos,id,ids,historia}=req.rotaciones;
  const ficha=extraerParte(datos,String(id));
  const equipos=ids.map(k=>ficha?.porEquipo.get(String(k)));
  console.log(JSON.stringify(equipos.every(Boolean)?equipos.map((e,i)=>rotacion(e,historia[i])):[]));
}else if(req.entorno){
  // Consulta independiente del cálculo base para no bloquear los pronósticos.
  const p=req.entorno, ids=[p.h.id,p.a.id], inicio=p.inicio||p.fecha;
  const [datos,tiempo]=await Promise.all([
    crearCarga()({id:p.id,ids,inicio,sede:p.sede,eventos:req.eventos||[]}),
    crearConsultaClima()(p.sede,inicio,{enVivo:p.vivo})
  ]);
  const clima=[tiempo.condicion,Number.isFinite(tiempo.temperatura)?tiempo.temperatura+' °C':null,
    Number.isFinite(tiempo.lluvia)?'Lluvia '+tiempo.lluvia+' %':null,
    Number.isFinite(tiempo.precipitacion)?tiempo.precipitacion+' mm':null,
    Number.isFinite(tiempo.viento)?'Viento '+tiempo.viento+' km/h':null].filter(Boolean).join(' · ');
  console.log(JSON.stringify({filas:filasCarga(datos),exigencia:contextoCarga(datos,tiempo),clima,ambiente:entorno(tiempo),
    parcial:datos.some(x=>!x||x.parcial),corto:datos.map(x=>Boolean(x?.corto))}));
 }else if(req.archivo){
  const filas=registros(req.archivo);
  if(!filas.length)throw Error('Archivo vacío');
  console.log(JSON.stringify(balance(filas,req.liga,req.dias,+ahora)));
}else if(req.portada){
  // Enviar claves en vez de duplicar las fichas de partido en el puente con Tk.
  const datos=agenda();
  const orden=destacados(datos.map(p=>({...p,liga:{id:p.liga}})),ahora).map(p=>p.clave);
  console.log(JSON.stringify({datos,orden,torneo:vigenteMX(ahora,req.eventos['liga-mx']||[])}));
}else if(req.precios){
  console.log(JSON.stringify(revisarMercado(req.precios,req.pred,['Local','Empate','Visita'])));
 }else if(req.relato){
  const d=req.relato,c=d.header?.competitions?.find(e=>String(e.id)===String(req.id));
  const m=c?.competitors?.length===2?leerMomento(d,c):null;
  const minuto=req.descanso?45:parseInt(req.reloj,10);
  console.log(JSON.stringify({revision:estadoVAR(revisionesVAR(d)),iniciativa:iniciativa(m?.bloques,minuto),
    momento:{acciones:m?.acciones||[],curvas:curvas(m?.bloques,minuto)}}));
}else if(req.revision){
  console.log(JSON.stringify(estadoVAR(revisionesVAR(req.revision))));
}else if(req.lote){
  const salida={};
  for(const partido of req.lote){
    const liga=ligas.find(l=>l.id===partido.liga);
    salida[partido.clave]=resumenPrevio(liga,partido)||{};
  }
  console.log(JSON.stringify(salida));
}else console.log(JSON.stringify(req.eventos&&!req.partido?agenda():analizar(req)));
