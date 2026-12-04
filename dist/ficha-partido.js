import {fichaJugador,pintarCancha,retrato,onceEnJuego} from './alineaciones.js';
import {montarCuentaRegresiva} from './cuenta-regresiva.js';
import {mostrarFotoEstadio} from './fotos-estadios.js';
import {crearConsultaClima} from './clima.js';
import {crearConsultaParte} from './parte.js';

const consultarClima=crearConsultaClima(), consultarParte=crearConsultaParte();
const dia=new Intl.DateTimeFormat('es-MX',{weekday:'short',day:'numeric',month:'short'});
const hora=new Intl.DateTimeFormat('es-MX',{hour:'2-digit',minute:'2-digit'});

function enlace(url,nombre){
  const a=document.createElement('a');
  a.href=url;a.textContent=nombre;a.target='_blank';a.rel='noopener noreferrer';
  return a;
}

let autoridades;
function fuentesOficiales(liga,id){
  if(liga.id!=='liga-mx')return Promise.resolve(null);
  autoridades??=fetch('./data/autoridades-partidos.json').then(r=>r.ok?r.json():{}).catch(()=>{autoridades=null;return {};});
  return autoridades.then(data=>data[liga.id+':'+id]||null);
}
function datoConFuente(nodo,oficial,dato){
  nodo.textContent=oficial?.nombre||dato||'No verificado';
  if(oficial?.fuente)nodo.append(' · ',enlace(oficial.fuente,'Fuente oficial'));
}
function subtitulo(texto){
  const h=document.createElement('h4');h.textContent=texto;return h;
}
function pintarJugadas(contenedor,jugadas){
  const titulo=subtitulo('Cambios y tarjetas');
  if(!jugadas?.length){
    contenedor.replaceChildren(titulo,document.createTextNode('Aún no hay cambios ni tarjetas publicados.'));
    return;
  }
  const etiquetas={amarilla:'Tarjeta amarilla',roja:'Tarjeta roja','doble-amarilla':'Expulsión por doble amarilla'};
  const lista=document.createElement('ul');lista.className='cambios-partido';
  for(const jugada of [...jugadas].reverse()){
    const li=document.createElement('li');
    const accion=jugada.tipo==='cambio'?'Entra '+jugada.entra+' · sale '+jugada.sale+(jugada.lesion?' por lesión reportada':''):
      etiquetas[jugada.tipo]+' a '+jugada.jugador;
    li.textContent=[jugada.minuto,jugada.equipo,accion].filter(Boolean).join(' · ');
    lista.append(li);
  }
  contenedor.replaceChildren(titulo,lista);
}
function plantillaSuplente(equipos){
  const bloque=document.createElement('div');bloque.className='banca-equipos';
  for(const equipo of equipos||[]){
    const grupo=document.createElement('section');
    grupo.append(subtitulo(equipo.nombre||'Equipo'));
    const bajas=document.createElement('p');bajas.className='sub';bajas.textContent=equipo.bajas;grupo.append(bajas);
    if(equipo.suplentes.length){
      const banca=document.createElement('div');banca.className='suplentes-retratos';
      banca.append(...equipo.suplentes.map(fichaJugador));grupo.append(banca);
    }else grupo.append(document.createTextNode('Suplentes por confirmar.'));
    bloque.append(grupo);
  }
  return bloque;
}

const iconoClima = (codigo,esDeDia) => {
  if(codigo==null)return '';
  if(codigo===0)return esDeDia?'☀️':'🌙';
  if(codigo===1||codigo===2)return esDeDia?'🌤️':'☁️';
  if(codigo===3)return '☁️';
  if(codigo<50)return '🌫️';
  if(codigo>=95)return '⛈️';
  if(codigo===85||codigo===86||(codigo>=71&&codigo<=77))return '❄️';
  return '🌧️';
};

export function fechaEncuentro(inicio,confirmada){
  const d=new Date(inicio??NaN);
  if(!Number.isFinite(d.getTime()))return 'Fecha por confirmar';
  return dia.format(d)+(confirmada?' · '+hora.format(d):' · hora por confirmar');
}

// Cada tarjeta conserva sus nodos mientras llegan las fuentes independientes.
export function mostrarFichaPartido(root,partido,alParte){
  const {sede,inicio,horaConfirmada,liga,id,ids}=partido;
  const enJuego=partido.fase?['juego','descanso'].includes(partido.fase):partido.estado==='in';
  const lista=document.createElement('dl');lista.className='datos-partido';
  function fila(etiqueta,valor){
    const grupo=document.createElement('div'),dt=document.createElement('dt'),dd=document.createElement('dd');
    dt.textContent=etiqueta;dd.textContent=valor;grupo.append(dt,dd);lista.append(grupo);return dd;
  }
  const textoSede=s=>[s?.estadio||'Estadio por confirmar',s?.ciudad,[s?.bandera,s?.pais].filter(Boolean).join(' ')].filter(Boolean).join(' · ');
  const lugar=fila('Sede',textoSede(sede));
  const clima=fila(enJuego?'Clima actual':'Clima al inicio',enJuego||horaConfirmada?'Consultando el clima…':'Hora pendiente');
  clima.closest('div').classList.add('ficha-clima');
  const alineacion=fila('Alineaciones','Consultando la ficha…');
  const arbitro=fila('Árbitro central','Consultando la ficha…');
  const tecnicos=fila('Directores técnicos','Consultando la ficha…');
  if(horaConfirmada && partido.estado==='pre'&&!partido.cuentaEnTarjeta){
    const cuenta=fila('Inicio del partido','');cuenta.className='cuenta-regresiva';cuenta.closest('div').classList.add('inicio-partido');
    montarCuentaRegresiva(cuenta,inicio);
  }
  const fuentes=document.createElement('small');fuentes.className='fuentes-previa';
  fuentes.append(enlace('https://www.espn.com/soccer/match/_/gameId/'+encodeURIComponent(id),'Ficha de ESPN'));
  const estabaAbierto=Boolean(root.querySelector('.once-partido[open]'));
  const foto=document.createElement('div');foto.className='foto-sede sub';foto.hidden=true;
  root.replaceChildren(lista,foto,fuentes);
  const compacta=root.classList.contains('ficha-compacta');
  if(sede?.id)mostrarFotoEstadio(foto,sede,compacta);
  function cargarClima(ubicacion){
    if(!enJuego&&!horaConfirmada)return;
    consultarClima(ubicacion||{},inicio,{enVivo:enJuego}).then(r=>{
      if(root.firstChild!==lista)return;
      clima.replaceChildren();
      const simbolo=iconoClima(r.codigoTiempo,r.esDeDia);
      if(simbolo){
        const icono=document.createElement('span');icono.className='icono-clima';
        icono.setAttribute('aria-hidden','true');icono.textContent=simbolo;clima.append(icono);
      }
      if(r.estado==='disponible'){
        const principal=document.createElement('strong');
        const temp=Number.isFinite(r.temperatura)?new Intl.NumberFormat('es-MX',{maximumFractionDigits:1}).format(r.temperatura)+' °C':null;
        principal.textContent=temp||r.condicion||'Clima al inicio';clima.append(principal);
        if(temp&&r.condicion){const condicion=document.createElement('span');condicion.className='condicion-clima';condicion.textContent=r.condicion;clima.append(condicion);}
        const detalles=document.createElement('details'), resumen=document.createElement('summary'), valores=document.createElement('p');
        resumen.textContent='Ver detalle';valores.textContent=[Number.isFinite(r.precipitacion)?'🌧️ '+r.precipitacion+' mm':Number.isFinite(r.lluvia)?'🌧️ '+r.lluvia+' %':null,
          Number.isFinite(r.viento)?'💨 '+r.viento+' km/h':null,r.detalle].filter(Boolean).join(' · ');
        detalles.append(resumen,valores);clima.append(detalles);
      }else clima.append(r.texto);
      if(r.estado==='disponible')fuentes.append(' · ',enlace('https://open-meteo.com/','Open-Meteo'));
    }).catch(()=>{clima.textContent='Pronóstico no disponible.';});
  }
  const sedeCompleta=Boolean(sede?.estadio && ((sede.lat!=null&&sede.lon!=null)||(sede.ciudad&&sede.codigoPais)));
  if(sedeCompleta)cargarClima(sede);
  Promise.all([consultarParte(liga,id,ids,enJuego&&(estabaAbierto||partido.onceAbierto)),fuentesOficiales(liga,id)]).then(([r,oficial])=>{
    if(root.firstChild!==lista)return;
    if(!sede?.id && r.sede?.id)mostrarFotoEstadio(foto,r.sede,compacta);
    if(!sedeCompleta){
      const ubicada={...sede};
      for(const [campo,valor] of Object.entries(r.sede||{}))if(ubicada[campo]==null||ubicada[campo]==='')ubicada[campo]=valor;
      lugar.textContent=textoSede(ubicada);
      cargarClima(ubicada);
    }
    alineacion.textContent=r.alineaciones;
    datoConFuente(arbitro,oficial?.arbitro,r.arbitro);
    tecnicos.replaceChildren();
    const equipos=r.equipos||ids.map(idEquipo=>({id:String(idEquipo)}));
    for(const [i,equipo] of equipos.entries()){
      const linea=document.createElement('span');linea.className='tecnico-equipo';
      const valor=document.createElement('span');
      const dt=oficial?.tecnicos?.[equipo.id];
      datoConFuente(valor,dt,equipo.tecnico);
      const ruta=retrato(dt?.retrato);
      if(ruta){
        const img=document.createElement('img');img.src=ruta;img.alt='';img.className='retrato-tecnico';img.width=32;img.height=32;img.loading='lazy';linea.append(img);
      }
      const rotulo=document.createElement('span'),club=document.createElement('small');
      club.textContent=equipo.nombre||(i===0?'Local':'Visitante');rotulo.append(club,valor);
      linea.append(rotulo);tecnicos.append(linea);
    }
    if(r.onces?.length||r.equipos?.length){
      const detalle=document.createElement('details'), resumen=document.createElement('summary');
      detalle.className='once-partido';resumen.textContent=r.onces?.length?'Ver alineación y banca':'Ver banca y bajas';
      detalle.append(resumen);
      const bloqueCancha=document.createElement('div'),pintarOnce=datos=>{
        if(!datos.onces?.length)return;
        const actuales=datos.onces.map(once=>onceEnJuego(once,datos.jugadas||[],
          datos.equipos?.find(t=>t.id===once.id)?.suplentes));
        bloqueCancha.replaceChildren(pintarCancha(actuales));
        if(datos.jugadas?.some(j=>j.tipo==='cambio')){
          const nota=document.createElement('p');nota.className='sub';
          nota.textContent='Cada suplente ocupa el lugar del jugador al que reemplazó en el esquema inicial.';
          bloqueCancha.append(nota);
        }
      };
      pintarOnce(r);detalle.append(bloqueCancha,plantillaSuplente(r.equipos));
      const jugadas=document.createElement('section');jugadas.className='parte-cambios';
      if(enJuego||partido.estado==='post')detalle.append(jugadas);
      detalle.open=estabaAbierto||Boolean(partido.onceAbierto);
      if(enJuego||partido.estado==='post')pintarJugadas(jugadas,r.jugadas);
      detalle.addEventListener('toggle',()=>{
        partido.alAlternarOnce?.(detalle.open);
        if(!detalle.open||!enJuego)return;
        consultarParte(liga,id,ids,true).then(actual=>{
          if(!detalle.isConnected||!detalle.open||!actual.jugadas)return;
          pintarOnce(actual);pintarJugadas(jugadas,actual.jugadas);
        });
      });
      root.insertBefore(detalle,fuentes);
    }
    alParte?.(r);
  }).catch(()=>{
    alineacion.textContent='No verificadas.';arbitro.textContent='No verificado';tecnicos.textContent='No verificados';
    if(root.firstChild===lista)alParte?.({bajas:ids.map(()=>'Bajas: no verificado.')});
  });
}
