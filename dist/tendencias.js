import {logoLiga} from './logos-ligas.js';

export const indicadores = {
  empate:'Empate',
  goles:'3+ goles',
  ambos:'Ambos anotan',
  corners:'10+ córners',
  amarillas:'4+ amarillas',
  rojas:'Alguna expulsión'
};

const mercados = {corners:[3,10], amarillas:[4,4], rojas:[5,1]};
const valida = numero => Number.isInteger(numero) && numero>=0;
const clave = fila => JSON.stringify(fila.slice(0,3));

export function medirTendencia(liga,indicador,estadisticas){
  // Los catálogos de resultados se generan en orden cronológico ascendente.
  const muestra=liga.partidos.filter(f=>valida(f[3])&&valida(f[4])).slice(-120);
  const mercado=mercados[indicador];
  const fuente=mercado?estadisticas?.fuente:liga.fuente||'Football-Data.co.uk';
  const cuentas=new Map();
  if(mercado){
    for(const fila of estadisticas?.partidos||[]){
      const id=clave(fila),valor=fila[mercado[0]];
      // Un registro contradictorio no debe decidir el numerador ni el denominador.
      if(valida(valor))cuentas.set(id,cuentas.has(id)&&cuentas.get(id)!==valor?null:valor);
    }
  }
  let hay=0,total=0;
  for(const partido of muestra){
    const [, , ,local,visita]=partido;
    let seCumple;
    if(mercado){
      const valor=cuentas.get(clave(partido));
      if(!valida(valor))continue;
      seCumple=valor>=mercado[1];
    }else if(indicador==='empate')seCumple=local===visita;
    else if(indicador==='ambos')seCumple=local>0&&visita>0;
    else seCumple=local+visita>=3;
    total++;
    if(seCumple)hay++;
  }
  return {liga,hay,total,fraccion:total?hay/total:null,corte:muestra.at(-1)?.[0],fuente};
}

export function iniciarTendencias(ligas,obtenerExtras,elegir){
  const selector=document.getElementById('indicadorLiga'),contenedor=document.getElementById('rankingLigas');
  const estado=document.getElementById('estadoTendencias'),expandir=document.getElementById('expandirTendencias');
  const reintentar=document.getElementById('reintentarTendencias');
  const formato=new Intl.NumberFormat('es-MX',{style:'percent',maximumFractionDigits:1});
  const fecha=new Intl.DateTimeFormat('es-MX',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
  let turno=0,abierto=false;
  for(const [valor,nombre] of Object.entries(indicadores)){
    const opcion=document.createElement('option');opcion.value=valor;opcion.textContent=nombre;selector.append(opcion);
  }
  function fila(r){
    const boton=document.createElement('button');boton.type='button';boton.className='fila-tendencia';
    const nombre=document.createElement('strong');nombre.innerHTML=logoLiga(r.liga.id);nombre.append(r.liga.nombre);
    const porcentaje=document.createElement('b');porcentaje.textContent=r.total?formato.format(r.fraccion):'Sin datos';
    const nota=document.createElement('small');
    const corte=r.corte?'Corte '+fecha.format(new Date(r.corte+'T12:00Z')):'';
    nota.textContent=[r.total?r.hay+' de '+r.total+' partidos':'',corte,r.fuente].filter(Boolean).join(' · ');
    boton.append(nombre,porcentaje,nota);
    boton.onclick=()=>elegir(r.liga);
    return boton;
  }
  async function pintar(){
    const revision=++turno,indicador=selector.value;
    let extra={},fallo=false;
    reintentar.hidden=true;
    if(mercados[indicador]){
      estado.textContent='Consultando estadísticas…';contenedor.replaceChildren();expandir.hidden=true;
      ({extra,fallo}=await obtenerExtras());
      if(revision!==turno)return;
    }
    const resultados=ligas.map(l=>medirTendencia(l,indicador,extra[l.id]));
    const grupos=new Map();
    for(const r of resultados){
      let titulo='Mayor frecuencia';
      if(r.total===0)titulo='Sin datos';
      else if(r.total<60)titulo='Muestra limitada';
      else if(indicador==='rojas')titulo='Expulsiones según '+r.fuente;
      if(!grupos.has(titulo))grupos.set(titulo,[]);
      grupos.get(titulo).push(r);
    }
    const fragmento=document.createDocumentFragment();
    function grupo(titulo,filas,ranking){
      const bloque=document.createElement('section'),h=document.createElement('h3');h.textContent=titulo;bloque.append(h);
      filas.sort((a,b)=>ranking?b.fraccion-a.fraccion||b.total-a.total||a.liga.nombre.localeCompare(b.liga.nombre,'es'):a.liga.nombre.localeCompare(b.liga.nombre,'es'));
      bloque.append(...(abierto?filas:filas.slice(0,3)).map(fila));fragmento.append(bloque);
    }
    const ranks=[...grupos.keys()].filter(k=>k!=='Muestra limitada'&&k!=='Sin datos');
    for(const titulo of ranks)grupo(titulo,grupos.get(titulo),true);
    for(const titulo of ['Muestra limitada','Sin datos'])if(grupos.has(titulo)&&(abierto||!ranks.length))grupo(titulo,grupos.get(titulo),false);
    contenedor.replaceChildren(fragmento);
    estado.textContent=fallo?'No se pudo cargar parte de las estadísticas.':indicador==='rojas'?'Últimos 120 resultados. Cada clasificación usa el recuento de rojas de un solo proveedor y exige 60 partidos con dato.':'Frecuencia histórica en los últimos 120 resultados disponibles. Para entrar en la clasificación se requieren 60 partidos con dato.';
    reintentar.hidden=!fallo;
    expandir.textContent=abierto?'Mostrar resumen':'Ver todas las competiciones';
    expandir.setAttribute('aria-expanded',String(abierto));expandir.hidden=false;
  }
  selector.onchange=()=>{abierto=false;pintar();};
  expandir.onclick=()=>{abierto=!abierto;pintar();};
  reintentar.onclick=pintar;
  pintar();
}
