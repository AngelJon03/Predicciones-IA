import {disciplina} from './disciplina.js';
import {crearHistorialOnce,rotacion} from './rotaciones.js';
import {cuerposTecnicos} from './catalogo-retratos.js';
import {fichaJugador,pintarCancha,retrato,onceEnJuego} from './alineaciones.js';
import {montarCuentaRegresiva} from './cuenta-regresiva.js';
import {mostrarFotoEstadio} from './fotos-estadios.js';
import {contextoCarga,crearCarga,filasCarga,notaCarga} from './carga.js';
import {crearConsultaClima,entorno} from './clima.js';
import {crearConsultaParte} from './parte.js';
import {conservarPosicion} from './posicion-vivo.js';

const consultarCarga=crearCarga();
export const historialOnce=crearHistorialOnce();
const consultarClima=crearConsultaClima();
export const consultarParte=crearConsultaParte();
const fichas=new WeakMap();
const dia=new Intl.DateTimeFormat('es-MX',{weekday:'short',day:'numeric',month:'short'});
const hora=new Intl.DateTimeFormat('es-MX',{hour:'2-digit',minute:'2-digit'});

function enlace(url,nombre){
  const a=document.createElement('a');
  a.href=url;a.textContent=nombre;a.target='_blank';a.rel='noopener noreferrer';
  return a;
}

const registros=new Map();
function registro(archivo){
  const previo=registros.get(archivo);
  if(previo&&Date.now()<previo.vence)return previo.peticion;
  const consulta={vence:Infinity};
  consulta.peticion=fetch('./data/'+archivo+'.json').then(r=>{
    if(!r.ok)throw Error();
    return r.json();
  }).catch(()=>{consulta.vence=Date.now()+60000;return {};});
  registros.set(archivo,consulta);
  return consulta.peticion;
}
async function autoridadesPartido(liga,id){
  const clave=liga.id+':'+id;
  const [clubes,jueces,manual,historial]=await Promise.all([
    registro('tecnicos-jornada'),registro('arbitros-jornada'),
    liga.id==='liga-mx'?registro('autoridades-partidos'):{},registro('disciplina')
  ]);
  const oficial=manual[clave];
  return {historial,tecnicos:{...clubes[clave],...oficial?.tecnicos},
    arbitroOficial:oficial?.arbitro,arbitro:jueces[clave]};
}
function datoConFuente(nodo,dato,pendiente){
  nodo.textContent=dato?.nombre||pendiente;
  if(dato?.fuente?.startsWith('https://'))nodo.append(' · ',enlace(dato.fuente,'Ver fuente'));
}
function mostrarRetrato(linea,persona){
  let ruta=retrato(persona?.retrato,persona?.foto);
  const otra=persona?.retrato;
  if(typeof otra==='string'&&/^(?:assets\/tecnicos\/[\w-]+\.webp|https:\/\/images\.fotmob\.com\/image_resources\/playerimages\/\d+\.png)$/.test(otra))ruta=otra;
  if(/^assets\/tecnicos\/[a-zA-Z0-9_-]+\.webp$/.test(persona?.retratoLocal||''))ruta=persona.retratoLocal;
  if(!ruta)return;
  const img=document.createElement('img');img.alt='';img.className='retrato-tecnico';
  img.width=40;img.height=40;img.loading='lazy';img.referrerPolicy='no-referrer';
  img.addEventListener('error',()=>{img.replaceWith(document.createTextNode(''));},{once:true});
  img.src=ruta;linea.append(img);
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
    const cabecera=document.createElement('strong');
    cabecera.textContent=[jugada.minuto,jugada.equipo].filter(Boolean).join(' · ');
    li.append(cabecera);
    function detalle(clase,texto){
      const marca=document.createElement('span');
      marca.className=clase;marca.textContent=texto;li.append(marca);
    }
    if(jugada.tipo==='cambio'){
      detalle('mov-entra','↗ Entra '+jugada.entra);
      detalle('mov-sale','↙ sale '+jugada.sale+(jugada.lesion?' · lesión reportada':''));
    }else detalle('mov-tarjeta',(jugada.tipo==='amarilla'?'🟨 ':'🟥 ')+etiquetas[jugada.tipo]+' a '+jugada.jugador);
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

// La misma ficha permanece montada mientras se actualizan clima y alineaciones.
export function mostrarFichaPartido(root,partido,alParte){
  const {sede,inicio,horaConfirmada,liga,id,ids}=partido;
  const enJuego=partido.fase?['juego','descanso'].includes(partido.fase):partido.estado==='in';
  const etiquetaClima=enJuego?'Clima actual':partido.estado==='post'?'Clima estimado al inicio':'Clima al inicio';
  const conJugadas=enJuego||partido.estado==='post';
  const clave=liga.id+':'+id;
  const textoSede=s=>[s?.estadio||'Estadio por confirmar',s?.ciudad,[s?.bandera,s?.pais].filter(Boolean).join(' ')].filter(Boolean).join(' · ');
  let ficha=fichas.get(root);
  if(ficha?.clave!==clave||root.firstChild!==ficha.lista){
    const lista=document.createElement('dl');lista.className='datos-partido';
    function fila(etiqueta,valor){
      const grupo=document.createElement('div'),dt=document.createElement('dt'),dd=document.createElement('dd');
      dt.textContent=etiqueta;dd.textContent=valor;grupo.append(dt,dd);lista.append(grupo);return dd;
    }
    const lugar=fila('Sede',textoSede(sede));
    const clima=fila(etiquetaClima,enJuego||horaConfirmada?'Consultando el clima…':'Hora pendiente');
    clima.parentNode.classList.add('ficha-clima');
    const alineacion=fila('Alineaciones','Consultando la ficha…');
    const arbitro=fila('Árbitro central','Consultando la ficha…');
    const tecnicos=fila('Directores técnicos','Consultando la ficha…');
    const cuenta=fila('Inicio del partido','');cuenta.className='cuenta-regresiva';cuenta.parentNode.classList.add('inicio-partido');
    const fuentes=document.createElement('small');fuentes.className='fuentes-previa';
    fuentes.append(enlace('https://www.espn.com/soccer/match/_/gameId/'+encodeURIComponent(id),'Ficha de ESPN'));
    const fuenteClima=document.createElement('span');fuenteClima.hidden=true;
    fuenteClima.append(' · ',enlace('https://open-meteo.com/','Open-Meteo'));fuentes.append(fuenteClima);
    const foto=document.createElement('div');foto.className='foto-sede sub';foto.hidden=true;
    ficha={clave,lista,lugar,clima,alineacion,arbitro,tecnicos,cuenta,fuentes,fuenteClima,foto};
    fichas.set(root,ficha);
    root.replaceChildren(lista,foto,fuentes);
  }
  const marca={};
  ficha.marca=marca;
  ficha.alAlternarOnce=partido.alAlternarOnce;
  const {lista,lugar,clima,alineacion,arbitro,tecnicos,cuenta,fuentes,fuenteClima,foto}=ficha;
  const vigente=()=>root.firstChild===lista&&ficha.marca===marca;
  const mostrarCuenta=horaConfirmada&&partido.estado==='pre'&&!partido.cuentaEnTarjeta;
  cuenta.parentNode.hidden=!mostrarCuenta;
  if(mostrarCuenta&&ficha.inicio!==+new Date(inicio)){
    ficha.inicio=+new Date(inicio);montarCuentaRegresiva(cuenta,inicio);
  }
  clima.previousElementSibling.textContent=etiquetaClima;

  // En agenda solo se pide la carga del directo visible. La previa ampliada la
  // recibe automáticamente. No se repite la petición con cada segundo de juego.
  // Calendario y clima pueden resolverse en cualquier orden.
  function condiciones(){
    if(!ficha.carga)return;
    ficha.carga.querySelector('.exigencia')?.remove();
    const avisos=contextoCarga(ficha.calendario||[],ficha.tiempo||{});
    if(!avisos.length)return;
    const caja=document.createElement('div');
    caja.className='exigencia';
    for(const t of avisos){
      const linea=document.createElement('p');linea.textContent=t;caja.append(linea);
    }
    ficha.carga.append(caja);
  }
  function cargarRitmo(ubicacion){
    if(partido.estado==='post'||(!enJuego&&partido.cuentaEnTarjeta)||!ids?.length)return;
    const key=JSON.stringify([inicio,horaConfirmada,ids,ubicacion,partido.eventos?.length,Math.floor(Date.now()/600000)]);
    if(key===ficha.ritmo)return;
    ficha.ritmo=key;ficha.calendario=null;
    if(!ficha.carga){
      ficha.carga=document.createElement('section');
      ficha.carga.className='carga-clubes';
      foto.after(ficha.carga);
    }
    if(!horaConfirmada){ficha.carga.textContent='Carga reciente · Hora por confirmar';return;}
    if(!ficha.carga.childElementCount)ficha.carga.textContent='Consultando los calendarios…';
    const nombres=partido.nombres||[partido.h?.nombre||'Local',partido.a?.nombre||'Visita'];
    consultarCarga({id,ids,inicio,sede:ubicacion,eventos:partido.eventos}).catch(()=>[null,null]).then(datos=>{
      if(root.firstChild!==lista||ficha.ritmo!==key)return;
      ficha.calendario=datos;
      conservarPosicion(()=>{dibujarCarga(ficha.carga,datos,nombres);condiciones();});
    });
  }
  cargarRitmo(sede);
  // En el listado compacto se consulta solo al desplegar la cancha. Los cambios
  // de marcador no vuelven a pedir el historial ni sustituyen la selección.
  function compararOnce(datos){
    if(!datos.equipos?.length||!inicio||!horaConfirmada)return;
    const previa=partido.estado==='pre'&&partido.vigente!==false&&Date.parse(inicio)>Date.now();
    const sello=JSON.stringify([inicio,previa,datos.equipos.map(t=>[t.id,t.once,t.bajas,t.partes,t.jugadores.map(j=>j.id),t.suplentes.map(j=>j.id)]),Math.floor(Date.now()/600000)]);
    if(ficha.selloRotaciones===sello)return;
    ficha.selloRotaciones=sello;
    if(!ficha.rotaciones){
      ficha.rotaciones=document.createElement('section');
      ficha.rotaciones.className='rotaciones';
      ficha.rotaciones.textContent='Comparando los últimos onces…';
      root.insertBefore(ficha.rotaciones,fuentes);
    }
    historialOnce(liga,ids,inicio,id,partido.eventos).then(historia=>{
      if(root.firstChild!==lista||ficha.selloRotaciones!==sello)return;
      const informes=datos.equipos.map((t,i)=>rotacion(t,historia[i]));
      conservarPosicion(()=>mostrarRotaciones(ficha.rotaciones,informes,previa&&Date.parse(inicio)>Date.now()));
    }).catch(()=>{
      if(ficha.selloRotaciones===sello)ficha.rotaciones.textContent='Rotaciones sin verificar.';
    });
  }
  function cargarFoto(ubicacion){
    if(!ubicacion?.id||ubicacion.id===ficha.idFoto)return;
    ficha.idFoto=ubicacion.id;
    mostrarFotoEstadio(foto,ubicacion,root.classList.contains('ficha-compacta'),conservarPosicion);
  }
  function cargarClima(ubicacion){
    if(!enJuego&&!horaConfirmada)return;
    consultarClima(ubicacion||{},inicio,{enVivo:enJuego,finalizado:partido.estado==='post'}).then(r=>{
      if(!vigente())return;
      const sello=JSON.stringify(r);
      if(sello===ficha.selloClima)return;
      ficha.selloClima=sello;
      conservarPosicion(()=>{
        ficha.tiempo=r.estado==='disponible'?r:null;
        condiciones();
        if(r.estado!=='disponible'){
          clima.textContent=r.texto;
          fuenteClima.hidden=true;
          return;
        }
        let detalles=clima.querySelector('details');
        if(!detalles){
          detalles=document.createElement('details');
          const resumen=document.createElement('summary');resumen.textContent='Ver detalle';
          detalles.append(resumen,document.createElement('p'));
        }
        detalles.lastElementChild.textContent=[Number.isFinite(r.precipitacion)?'🌧️ '+r.precipitacion+' mm':Number.isFinite(r.lluvia)?'🌧️ '+r.lluvia+' %':null,
          Number.isFinite(r.viento)?'💨 '+r.viento+' km/h':null,r.detalle].filter(Boolean).join(' · ');
        const nodos=[], simbolo=iconoClima(r.codigoTiempo,r.esDeDia);
        if(simbolo){
          const icono=document.createElement('span');icono.className='icono-clima';
          icono.setAttribute('aria-hidden','true');icono.textContent=simbolo;nodos.push(icono);
        }
        const principal=document.createElement('strong');
        const temp=Number.isFinite(r.temperatura)?new Intl.NumberFormat('es-MX',{maximumFractionDigits:1}).format(r.temperatura)+' °C':null;
        principal.textContent=temp||r.condicion||'Clima al inicio';nodos.push(principal);
        if(temp&&r.condicion){
          const condicion=document.createElement('span');condicion.className='condicion-clima';condicion.textContent=r.condicion;nodos.push(condicion);
        }
        for(const texto of entorno(r)){
          const dato=document.createElement('span');dato.className='entorno-dato';dato.textContent=texto;nodos.push(dato);
        }
        for(const nodo of Array.from(clima.childNodes))if(nodo!==detalles)nodo.remove();
        clima.prepend(...nodos);
        if(!detalles.parentNode)clima.append(detalles);
        fuenteClima.hidden=false;
      });
    }).catch(()=>{
      if(vigente()&&!ficha.selloClima)conservarPosicion(()=>{clima.textContent='Pronóstico no disponible.';});
    });
  }

  function pintarJugadasYOnce(datos){
    const {bloqueCancha,cancha,nota,jugadas}=ficha;
    const sello=JSON.stringify([datos.onces,datos.jugadas,datos.equipos?.map(equipo=>equipo.suplentes)]);
    if(sello===ficha.selloOnce)return;
    ficha.selloOnce=sello;
    if(datos.onces?.length){
      const actuales=datos.onces.map(once=>onceEnJuego(once,datos.jugadas||[],
        datos.equipos?.find(t=>t.id===once.id)?.suplentes));
      cancha.replaceChildren(pintarCancha(actuales));
      nota.hidden=!datos.jugadas?.some(j=>j.tipo==='cambio');
      bloqueCancha.hidden=false;
    }
    pintarJugadas(jugadas,datos.jugadas);
  }

  cargarFoto(sede);
  const sedeCompleta=Boolean(sede?.estadio && ((sede.lat!=null&&sede.lon!=null)||(sede.ciudad&&sede.codigoPais)));
  if(sedeCompleta)cargarClima(sede);
  Promise.all([consultarParte(liga,id,ids,enJuego&&(ficha.detalle?.open||partido.onceAbierto||partido.golReciente),partido.golReciente),autoridadesPartido(liga,id)]).then(([r,oficial])=>{
    if(!vigente())return;
    if(!sede?.id)cargarFoto(r.sede);
    if(!sedeCompleta){
      const ubicada={...sede};
      for(const [campo,valor] of Object.entries(r.sede||{}))if(ubicada[campo]==null||ubicada[campo]==='')ubicada[campo]=valor;
      conservarPosicion(()=>{lugar.textContent=textoSede(ubicada);});
      cargarClima(ubicada);
      cargarRitmo(ubicada);
    }else conservarPosicion(()=>{lugar.textContent=textoSede(sede);});

    conservarPosicion(()=>{
      alineacion.textContent=r.alineaciones;
      const selloTecnicos=JSON.stringify([inicio,oficial.tecnicos,oficial.arbitroOficial,oficial.arbitro,oficial.historial?.length,r.arbitro,r.equipos?.map(e=>[e.id,e.nombre,e.tecnico,e.fotoTecnico])]);
      if(selloTecnicos!==ficha.selloTecnicos){
        ficha.selloTecnicos=selloTecnicos;
        const fuenteESPN='https://www.espn.com/soccer/match/_/gameId/'+encodeURIComponent(id);
        const juez=oficial.arbitroOficial||(r.arbitro&&{nombre:r.arbitro,fuente:fuenteESPN})||oficial.arbitro;
        datoConFuente(arbitro,juez,juez?.estado==='pendiente'?'Designación pendiente según la fuente':'Designación no verificada');
        const tendencias=disciplina(oficial.historial,liga.id,inicio,id,juez?.nombre);
        if(tendencias.length){
          const panel=document.createElement('details'),titulo=document.createElement('summary');
          titulo.textContent='Tendencia de tarjetas';panel.append(titulo);
          for(const t of tendencias){
            const fila=document.createElement('p');fila.textContent=t;panel.append(fila);
          }
          arbitro.append(panel);
        }
        tecnicos.replaceChildren();
        const equipos=r.equipos||ids.map(idEquipo=>({id:String(idEquipo)}));
        for(const [i,equipo] of equipos.entries()){
          const linea=document.createElement('span');linea.className='tecnico-equipo';
          const valor=document.createElement('span');
          const plantilla=cuerposTecnicos[equipo.id];
          const fechaPartido=new Date(inicio);
          const enPeriodo=fechaPartido.getUTCFullYear()===2026 && fechaPartido.getUTCMonth()===11;
          const referencia=plantilla?.procedencia==='anterior'?Date.parse(plantilla.fecha):0;
          const anterior=referencia && fechaPartido<referencia;
          const verificado=oficial.tecnicos[equipo.id]||(enPeriodo&&!anterior?plantilla:null);
          const dt=equipo.tecnico&&equipo.tecnico!==verificado?.nombre?
            {nombre:equipo.tecnico,fuente:fuenteESPN,foto:equipo.fotoTecnico}:verificado;
          const mismoNombre=dt?.nombre && plantilla?.nombre &&
            dt.nombre.localeCompare(plantilla.nombre,'es',{sensitivity:'base'})===0;
          const retratoDT=mismoNombre&&!dt.retratoLocal?plantilla:dt;
          datoConFuente(valor,dt,'Técnico no verificado');
          mostrarRetrato(linea,retratoDT);
          const rotulo=document.createElement('span'),club=document.createElement('small');
          const nombreClub=equipo.nombre||partido[i===0?'h':'a']?.nombre||liga.equipos?.find(n=>liga.ids?.[n]===equipo.id||liga.escudos?.[n]?.split('.')[0]===equipo.id);
          club.textContent=nombreClub||(i===0?'Local':'Visitante');rotulo.append(club,valor);
          if(dt?.procedencia==='anterior'){
            const fuente=document.createElement('small');
            fuente.textContent='Dirigió el '+dt.fecha+' · sin confirmar para este partido';
            rotulo.append(fuente);
          }else if(dt?.procedencia==='plantilla'||dt?.procedencia==='previa'){
            const origen=document.createElement('small');
            origen.textContent=dt.procedencia==='plantilla'?'Según la plantilla del club':'Según la previa del partido';
            rotulo.append(origen);
          }
          linea.append(rotulo);tecnicos.append(linea);
        }
      }
      if(r.onces?.length||r.equipos?.length){
        if(!ficha.detalle){
          const detalle=document.createElement('details'),resumen=document.createElement('summary');
          const bloqueCancha=document.createElement('div'),cancha=document.createElement('div'),nota=document.createElement('p');
          const banca=document.createElement('div'),jugadas=document.createElement('section');
          detalle.className='once-partido';bloqueCancha.className='once-cancha';bloqueCancha.hidden=true;
          nota.className='sub';nota.textContent='Cada suplente ocupa el lugar del jugador al que reemplazó en el esquema inicial.';
          jugadas.className='parte-cambios';bloqueCancha.append(cancha,nota);
          detalle.append(resumen,bloqueCancha,banca,jugadas);
          detalle.open=Boolean(partido.onceAbierto);
          detalle.addEventListener('toggle',()=>{
            ficha.alAlternarOnce?.(detalle.open);
            if(detalle.open){ficha.verRotaciones?.();ficha.actualizarJugadas?.();}
          });
          Object.assign(ficha,{detalle,resumen,bloqueCancha,cancha,nota,banca,jugadas});
          root.insertBefore(detalle,fuentes);
        }
        ficha.verRotaciones=()=>compararOnce(r);
        if(!partido.cuentaEnTarjeta||ficha.detalle.open)ficha.verRotaciones();
        ficha.actualizarJugadas=enJuego?()=>{
          consultarParte(liga,id,ids,true).then(actual=>{
            if(vigente()&&ficha.detalle.open&&actual.jugadas){compararOnce(actual);conservarPosicion(()=>pintarJugadasYOnce(actual));}
          });
        }:null;
        ficha.resumen.textContent=r.onces?.length||!ficha.bloqueCancha.hidden?'Ver alineación y banca':'Ver banca y bajas';
        ficha.jugadas.hidden=!conJugadas;
        const selloBanca=JSON.stringify(r.equipos);
        if(ficha.selloBanca!==selloBanca){
          ficha.selloBanca=selloBanca;ficha.banca.replaceChildren(plantillaSuplente(r.equipos));
        }
        if(r.onces?.length||ficha.bloqueCancha.hidden)pintarJugadasYOnce(r);
      }
    });
    alParte?.(r);
  }).catch(()=>{
    if(!vigente())return;
    if(!ficha.selloTecnicos)conservarPosicion(()=>{
      alineacion.textContent='No verificadas.';arbitro.textContent='No verificado';tecnicos.textContent='No verificados';
    });
    alParte?.({bajas:ids.map(()=>'Bajas: no verificado.')});
  });
}

// Render de texto seguro. Los nombres y sedes proceden de proveedores externos.
export function dibujarCarga(root,datos,nombres){
  const titulo=document.createElement('h3');
  titulo.textContent='Descanso y desplazamiento';
  root.replaceChildren(titulo);
  if(!datos.some(Boolean)){
    root.append('Sin partidos recientes verificados en ESPN.');
    return;
  }
  const tabla=document.createElement('table');
  const cab=tabla.createTHead().insertRow();
  for(const t of ['Carga reciente',...nombres]){
    const th=document.createElement('th');th.scope='col';th.textContent=t;cab.append(th);
  }
  const cuerpo=tabla.createTBody();
  for(const [i,[nombre,...valores]] of filasCarga(datos).entries()){
    const fila=cuerpo.insertRow(),th=document.createElement('th');
    th.scope='row';th.textContent=nombre;fila.append(th);
    valores.forEach((v,j)=>{
      const td=fila.insertCell();td.textContent=v;
      if(i===0&&datos[j]?.corto){td.className='poco-descanso';td.append(' · corto');}
    });
  }
  const nota=document.createElement('small');
  nota.textContent=notaCarga+(datos.some(x=>!x||x.parcial)?' Cobertura parcial.':'');
  root.append(tabla,nota);
}

// Las cifras y las etiquetas de equipo son texto, nunca HTML externo.
// Mantiene desplegada la misma ficha mientras se actualiza el once.
export function mostrarRotaciones(root,informes,previa=false){
  const abiertos=[...root.querySelectorAll('article')].map(el=>el.querySelector('.aporte-lista')?.open);
  const titulo=document.createElement('h3'), nota=document.createElement('small');
  titulo.textContent='Continuidad del once';
  nota.textContent='ESPN · Hasta cinco partidos anteriores del torneo en 120 días. Habitual = titular en al menos 60 % de los onces verificados, con un mínimo de tres. Una ausencia no implica lesión.';
  const tarjetas=informes.map((r,i)=>{
    const bloque=document.createElement('article'),estado=document.createElement('b');
    const nombre=document.createElement('strong'),base=document.createElement('small');
    estado.textContent=r.estado;
    nombre.textContent=r.nombre||'Equipo';
    base.textContent=r.total+' de 5 onces verificados';
    bloque.append(nombre,estado,base);
    for(const texto of [...r.lineas,r.bajas]){
      const fila=document.createElement('p');
      fila.textContent=texto;
      bloque.append(fila);
    }
    if(previa&&r.individuales?.length){
      const panel=document.createElement('details');
      panel.className='proyecciones-jugador';
      panel.open=Boolean(root.querySelectorAll('.proyecciones-jugador')[i]?.open);
      const titulo=document.createElement('summary');
      titulo.textContent='Pronósticos individuales · 11 titulares';
      const nota=document.createElement('small');
      nota.textContent='Gol · Asistencia · Tarjeta (amarilla o roja). Entre paréntesis, partidos con el evento sobre titularidades verificadas. Estimación suavizada, mínimo tres. — Sin datos suficientes.';
      panel.append(titulo,nota);
      for(const j of r.individuales){
        const fila=document.createElement('p'),nombre=document.createElement('b');
        nombre.textContent=j.nombre;fila.append(nombre,document.createElement('br'),j.texto);panel.append(fila);
      }
      bloque.append(panel);
    }
    if(r.aporte?.filas.length){
      const resumen=document.createElement('div');
      resumen.className='aporte-resumen';
      for(const texto of r.aporte.resumen){
        const linea=document.createElement('div');
        linea.textContent=texto;resumen.append(linea);
      }
      if(resumen.childElementCount)bloque.append(resumen);
      const lista=document.createElement('details'),cabecera=document.createElement('summary');
      lista.className='aporte-lista';
      lista.open=Boolean(abiertos[i]);
      cabecera.textContent='Rendimiento individual · '+r.aporte.filas.length;
      lista.append(cabecera);
      for(const f of r.aporte.filas){
        const fila=document.createElement('div'),persona=document.createElement('strong');
        const situacion=document.createElement('span'),detalle=document.createElement('small');
        persona.textContent=f.nombre;
        situacion.textContent=f.estado;
        situacion.className=f.baja?'baja':f.inicio?'inicia':'';
        detalle.textContent=f.n+'/'+r.total+' de inicio · '+f.detalle;
        fila.append(persona,situacion,detalle);lista.append(fila);
      }
      const leyenda=document.createElement('small');
      leyenda.textContent='Solo partidos como titular. — indica datos incompletos. Los goles ausentes son históricos y no se restan del pronóstico.';
      lista.append(leyenda);bloque.append(lista);
    }
    return bloque;
  });
  root.replaceChildren(titulo,...tarjetas,nota);
}
