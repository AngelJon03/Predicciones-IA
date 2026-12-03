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

export function fechaEncuentro(inicio,confirmada){
  const d=new Date(inicio??NaN);
  if(!Number.isFinite(d.getTime()))return 'Fecha por confirmar';
  return dia.format(d)+(confirmada?' · '+hora.format(d):' · hora por confirmar');
}

// Cada tarjeta conserva sus nodos mientras llegan las fuentes independientes.
export function mostrarFichaPartido(root,partido,alParte){
  const {sede,inicio,horaConfirmada,liga,id,ids}=partido;
  const lista=document.createElement('dl');lista.className='datos-partido';
  function fila(etiqueta,valor){
    const grupo=document.createElement('div'),dt=document.createElement('dt'),dd=document.createElement('dd');
    dt.textContent=etiqueta;dd.textContent=valor;grupo.append(dt,dd);lista.append(grupo);return dd;
  }
  const textoSede=s=>[s?.estadio||'Estadio por confirmar',s?.ciudad,[s?.bandera,s?.pais].filter(Boolean).join(' ')].filter(Boolean).join(' · ');
  const lugar=fila('Sede',textoSede(sede));
  const clima=fila('Clima al inicio',horaConfirmada?'Consultando el pronóstico…':'Pendiente de la hora oficial.');
  const alineacion=fila('Alineaciones','Consultando la ficha…');
  const fuentes=document.createElement('small');fuentes.className='fuentes-previa';
  fuentes.append(enlace('https://www.espn.com/soccer/match/_/gameId/'+encodeURIComponent(id),'Ficha de ESPN'));
  const estabaAbierto=Boolean(root.querySelector('.once-partido[open]'));
  root.replaceChildren(lista,fuentes);
  function cargarClima(ubicacion){
    if(!horaConfirmada)return;
    consultarClima(ubicacion||{},inicio).then(r=>{
      if(root.firstChild!==lista)return;
      clima.textContent=[r.texto,r.detalle].filter(Boolean).join(' · ');
      if(r.estado==='disponible')fuentes.append(' · ',enlace('https://open-meteo.com/','Open-Meteo'));
    }).catch(()=>{clima.textContent='Pronóstico no disponible.';});
  }
  const sedeCompleta=Boolean(sede?.estadio && ((sede.lat!=null&&sede.lon!=null)||(sede.ciudad&&sede.codigoPais)));
  if(sedeCompleta)cargarClima(sede);
  consultarParte(liga,id,ids).then(r=>{
    if(root.firstChild!==lista)return;
    if(!sedeCompleta){
      const ubicada={...sede};
      for(const [campo,valor] of Object.entries(r.sede||{}))if(ubicada[campo]==null||ubicada[campo]==='')ubicada[campo]=valor;
      lugar.textContent=textoSede(ubicada);
      cargarClima(ubicada);
    }
    alineacion.textContent=r.alineaciones;
    if(r.onces?.length){
      const detalle=document.createElement('details'), resumen=document.createElement('summary');
      detalle.className='once-partido';resumen.textContent='Ver titulares';detalle.append(resumen);
      detalle.open=estabaAbierto||Boolean(partido.onceAbierto);
      detalle.addEventListener('toggle',()=>partido.alAlternarOnce?.(detalle.open));
      for(const once of r.onces){
        const titulo=document.createElement('strong'), jugadores=document.createElement('ul');
        titulo.textContent=(once.nombre||'Equipo')+' · '+(once.estado==='confirmado'?'Confirmado':'Publicado');
        for(const nombre of once.jugadores){
          const jugador=document.createElement('li');jugador.textContent=nombre;jugadores.append(jugador);
        }
        detalle.append(titulo,jugadores);
      }
      root.insertBefore(detalle,fuentes);
    }
    alParte?.(r);
  }).catch(()=>{
    alineacion.textContent='No verificadas.';
    if(root.firstChild===lista)alParte?.({bajas:ids.map(()=>'Bajas: no verificado.')});
  });
}
