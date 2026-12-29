import {centro} from './centro.js';
import {rotacion} from './rotaciones.js';
import {historialOnce} from './ficha-partido.js';
import {conservarPosicion} from './posicion-vivo.js';

const pct=v=>(v*100).toFixed(1)+' %';
function nodo(tag,texto,clase=''){
  const el=document.createElement(tag);
  el.className=clase;
  el.textContent=texto;
  return el;
}

// Un panel por análisis. La identidad de la petición invalida respuestas de
// otra ficha y permite reutilizar el historial ya descargado por Rotaciones.
export function crearCentro(){
  let clave,turno=0,informes=[],contexto,ultima='';
  function pintar(){
    const {root,pred,p,nombres,alternativa}=contexto;
    const r=centro(pred,informes,p?.inicio);
    const estado=p?r.estado:alternativa;
    const sello=JSON.stringify([clave,estado,r]);
    if(sello===ultima)return;
    ultima=sello;
    const cab=nodo('header',''),cuerpo=nodo('div','','ci-cuerpo');
    cab.append(nodo('h2','Centro de inteligencia'),nodo('span',estado));
    const score=nodo('div','','ci-score');
    score.append(nodo('small',r.cambia?'Con rotación':'Proyección'),nodo('strong',r.marcador),
      nodo('small','Goles esperados · '+r.goles));
    if(r.cambia)score.append(nodo('small','Base · '+r.original));
    const lista=nodo('div','','ci-lista');
    for(const f of r.filas){
      const fila=nodo('div',''),barra=nodo('i','');
      barra.style.setProperty('--valor',pct(f.p));
      fila.append(nodo('span',f.nombre),barra,nodo('b',pct(f.p)));
      if(r.cambia)fila.append(nodo('small',f.cambio));
      lista.append(fila);
    }
    cuerpo.append(score,lista);
    const pie=nodo('footer','');
    r.motivos.forEach((t,i)=>pie.append(nodo('span',nombres[i]+' · '+t)));
    pie.append(nodo('small',r.cambia?'Simulación a 90 min · Cambios en puntos porcentuales frente a la base. Los picks y el registro original se conservan.':
      p?'Se compara el once confirmado con hasta cinco alineaciones anteriores.':'Proyección a 90 minutos · Los escenarios manuales conservan tus ajustes.'));
    // Mantener la navegación montada evita robar el foco al refrescar.
    conservarPosicion(()=>{
      let nav=root.querySelector('.ci-accesos');
      if(!nav){
        nav=nodo('nav','','ci-accesos');
        nav.setAttribute('aria-label','Ir a una sección del pronóstico');
        for(const [id,label] of [['picks','Tres picks'],['escenariosPartido','Goles'],['fechaPrevia','Ficha y onces']]){
          const btn=nodo('button',label);
          btn.type='button';
          btn.onclick=()=>{
            const destino=document.getElementById(id);
            if(!destino)return;
            destino.tabIndex=-1;
            destino.focus({preventScroll:true});
            destino.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
          };
          nav.append(btn);
        }
        root.append(nav);
      }
      for(const el of [...root.children])if(el!==nav)el.remove();
      nav.before(cab,cuerpo,pie);
    });
  }
  return {
    // Recibe la previa vigente, sin habilitar ajustes para cruces invertidos.
    preparar(root,pred,p,ids,nombres,manual){
      const local=p?.h?.id??p?.local??p?.equipos?.[0];
      const activo=!manual&&p?.vigente!==false&&(p?.estado==='pre'||p?.fase==='previo')&&p?.horaConfirmada&&String(local)===String(ids[0])?p:null;
      const id=JSON.stringify([nombres,ids,activo?.id,activo?.inicio,activo?.liga?.id,manual]);
      if(clave!==id){clave=id;turno++;informes=[];}
      contexto={root,pred,p:activo,nombres,alternativa:manual?'Escenario manual':p?'Previa base':'Sin partido vinculado'};
      pintar();
    },
    async recibir(datos,liga,ids,eventos){
      const {p,root}=contexto;
      const t=++turno;
      if(!p||!(Date.parse(p.inicio)>Date.now())||datos.equipos?.length!==2||
        !datos.equipos.every((e,i)=>e.once==='confirmado'&&String(e.id)===String(ids[i]))){
        informes=[];pintar();return;
      }
      try{
        const historial=await historialOnce(liga,ids,p.inicio,p.id,eventos);
        if(t!==turno||!root.isConnected)return;
        informes=datos.equipos.map((e,i)=>rotacion(e,historial[i]));
      }catch{if(t!==turno)return;informes=[];}
      pintar();
    }
  };
}
