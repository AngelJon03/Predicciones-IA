const fecha=new Intl.DateTimeFormat('es-MX',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
const decimal=n=>n.toFixed(2);
export function convertirMomio(valor){
  if(typeof valor!=='number'&&(typeof valor!=='string'||!/^[+-]?[0-9]+$/.test(valor.trim())))return null;
  const n=Number(valor);
  if(!Number.isSafeInteger(n)||Math.abs(n)<100||Math.abs(n)>999900)return null;
  return n>0?1+n/100:1-100/n;
}

export function mercadosESPN(datos,local,visita){
  const mercados=[];
  for(const o of Array.isArray(datos)?datos:[]){
    const casa=o?.provider?.name;
    if(typeof casa!=='string'||!casa.trim())continue;
    function agregar(nombre,actual,apertura){
      const cuota=convertirMomio(actual);
      if(cuota)mercados.push({casa,nombre,cuota,apertura:convertirMomio(apertura)});
    }
    for(const [lado,nombre] of [['home',local],['draw','Empate'],['away',visita]]){
      const m=o.moneyline?.[lado];
      agregar(lado==='draw'?nombre:'Gana '+nombre,m?.close?.odds??o[lado==='draw'?'drawOdds':lado+'TeamOdds']?.moneyLine,m?.open?.odds);
    }
    for(const lado of ['over','under']){
      const m=o.total?.[lado];
      const linea=Number(String(m?.close?.line??o.overUnder).replace(/^[ou]/i,''));
      if(!Number.isFinite(linea)||linea<=0)continue;
      const inicio=Number(String(m?.open?.line).replace(/^[ou]/i,''));
      agregar((lado==='over'?'Más':'Menos')+' de '+linea+' goles',m?.close?.odds??o[lado+'Odds'],inicio===linea?m?.open?.odds:null);
    }
  }
  return mercados;
}

function nodo(tag,texto){
  const el=document.createElement(tag);el.textContent=texto;return el;
}
function grafica(root,serie,confirmacion){
  const puntos=serie.puntos;
  const inicio=serie.apertura;
  const valores=[...(inicio?[inicio]:[]),...puntos.map(p=>p[1])];
  const ultimo=valores.at(-1),cambio=ultimo-valores[0];
  const resumen=nodo('p',decimal(valores[0])+' → '+decimal(ultimo)+' · '+(cambio>0?'Subió '+decimal(cambio):cambio<0?'Bajó '+decimal(-cambio):'Sin variación'));
  const cambios=valores.reduce((n,v,i)=>n+Number(i>0&&v!==valores[i-1]),0);
  resumen.append(' · '+cambios+(cambios===1?' cambio':' cambios'));
  root.replaceChildren(resumen);
  if(confirmacion){
    const antes=puntos.filter(p=>p[0]<confirmacion).at(-1);
    const despues=puntos.find(p=>p[0]>=confirmacion);
    const texto=antes&&despues?'Antes de detectar los onces '+decimal(antes[1])+' · Primera cuota posterior '+decimal(despues[1]):
      'Faltan registros a ambos lados de la confirmación para comparar.';
    root.append(nodo('small',texto));
  }
  if(valores.length>1){
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 560 115');svg.setAttribute('aria-hidden','true');
    function trazo(tag,attrs){
      const el=document.createElementNS(svg.namespaceURI,tag);
      for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);
      svg.append(el);
    }
    const bajo=Math.min(...valores),alto=Math.max(...valores);
    const x=i=>16+i*528/(valores.length-1);
    const y=v=>alto===bajo?56:96-78*(v-bajo)/(alto-bajo);
    for(const nivel of [18,57,96])trazo('line',{x1:16,x2:544,y1:nivel,y2:nivel,stroke:'currentColor',opacity:.18});
    const indice=puntos.findIndex(p=>p[0]>=confirmacion);
    if(confirmacion&&indice>=0){
      const pos=x(indice+Number(Boolean(inicio)));
      trazo('line',{x1:pos,x2:pos,y1:2,y2:112,stroke:'#ffcb70','stroke-width':3,'stroke-dasharray':'5 4'});
    }
    trazo('polyline',{points:valores.map((v,i)=>x(i)+','+y(v)).join(' '),fill:'none',stroke:'var(--accent)','stroke-width':3});
    valores.forEach((v,i)=>trazo('circle',{cx:x(i),cy:y(v),r:4,fill:'currentColor'}));
    root.append(svg);
  }else root.append(nodo('small','Primera observación. La gráfica aparecerá al recibir otra cuota.'));
  const fechas=nodo('div','');fechas.className='eje-cuotas';
  fechas.append(nodo('span',inicio?'Apertura':fecha.format(puntos[0][0])),nodo('span',fecha.format(puntos.at(-1)[0])));
  root.append(fechas);
  const lista=nodo('details','');
  lista.append(nodo('summary','Ver registros · '+serie.casa));
  if(inicio)lista.append(nodo('p','Apertura sin fecha publicada · '+decimal(inicio)));
  for(const [tiempo,valor] of puntos)lista.append(nodo('p',fecha.format(tiempo)+' · '+decimal(valor)));
  root.append(lista);
}

export function iniciarCuotas(panel){
  const $=id=>panel.querySelector('#'+id);
  let clave='',archivo,seleccion='',partido,local,visita;
  const memoria=new Map();
  const servidorLocal=['localhost','127.0.0.1','[::1]'].includes(globalThis.location?.hostname);
  let ultimaLectura=0;
  async function importarHistorial(liga,id,key){
    const respuesta=await fetch('/api/cuotas/'+encodeURIComponent(liga)+'/'+encodeURIComponent(id),{cache:'no-store'});
    if(!respuesta.ok)return;
    const lecturas=await respuesta.json();
    if(clave!==key||!Array.isArray(lecturas))return;
    $('notaCuotas').textContent='Tu servidor local revisa las cuotas cada 5 minutos, incluso si cierras el navegador. Cada punto representa un registro. Las cuotas manuales se guardan en este navegador.';
    if(!lecturas.length)return;
    const primera=lecturas.find(r=>r.confirmado)?.hora;
    if(primera&&(!archivo.confirmacion||primera<archivo.confirmacion))archivo.confirmacion=primera;
    const series=new Set();
    for(const lectura of lecturas){
      for(const m of mercadosESPN(lectura.cuotas,local,visita)){
        const idSerie=JSON.stringify([m.casa,m.nombre]);
        const serie=archivo.series[idSerie]??={nombre:m.nombre,casa:m.casa,puntos:[]};
        if(m.apertura&&!serie.apertura)serie.apertura=m.apertura;
        serie.puntos.push([lectura.hora,m.cuota]);
        series.add(serie);
      }
    }
    for(const serie of series){
      const ordenados=[...new Map(serie.puntos)].sort((a,b)=>a[0]-b[0]);
      serie.puntos=ordenados.filter(([t,v],i)=>i===0||v!==ordenados[i-1][1]||
        (ordenados[i-1][0]<archivo.confirmacion&&t>=archivo.confirmacion));
    }
    guardar();
    panel.hidden=!Object.keys(archivo.series).length&&$('formCuotas').hidden;
    pintar();
  }
  function guardar(){
    memoria.set(clave,archivo);
    try{localStorage.setItem(clave,JSON.stringify(archivo));}
    catch{$('notaCuotas').textContent='Almacenamiento no disponible. Los registros durarán esta sesión.';}
  }
  function anotar(m,hora){
    const id=JSON.stringify([m.casa,m.nombre]);
    const serie=archivo.series[id]??={nombre:m.nombre,casa:m.casa,puntos:[]};
    const nuevaApertura=m.apertura&&!serie.apertura;
    if(nuevaApertura)serie.apertura=m.apertura;
    const ultimo=serie.puntos.at(-1);
    if(!ultimo||hora>=ultimo[0]&&(ultimo[1]!==m.cuota||ultimo[0]<archivo.confirmacion&&hora>=archivo.confirmacion)){
      serie.puntos.push([hora,m.cuota]);guardar();
    }else if(nuevaApertura)guardar();
    return id;
  }
  function pintar(){
    const filas=$('listaCuotas');filas.replaceChildren();
    const entradas=Object.entries(archivo.series);
    if(!archivo.series[seleccion])seleccion=entradas[0]?.[0];
    for(const [id,s] of entradas){
      const b=nodo('button','');b.type='button';b.setAttribute('aria-pressed',String(id===seleccion));
      b.append(nodo('small',s.casa),nodo('span',s.nombre),nodo('strong',decimal(s.puntos.at(-1)[1])));
      b.onclick=()=>{
        seleccion=id;
        for(const boton of filas.children)boton.setAttribute('aria-pressed',String(boton===b));
        grafica($('graficaCuotas'),s,archivo.confirmacion);
      };
      filas.append(b);
    }
    $('graficaCuotas').replaceChildren();
    if(seleccion)grafica($('graficaCuotas'),archivo.series[seleccion],archivo.confirmacion);
    $('marcaOnce').textContent=archivo.confirmacion?'┊ Ambos onces confirmados por primera vez en este dispositivo el '+fecha.format(archivo.confirmacion):'Aún sin registro de ambos onces confirmados antes del inicio.';
  }
  function opciones(){
    const mercado=$('mercadoManual').value;
    const resultado=mercado==='Resultado',ambos=mercado==='Ambos anotan';
    $('lineaManual').parentElement.hidden=resultado||ambos;
    $('lineaManual').disabled=resultado||ambos;
    $('ladoManual').replaceChildren(...(resultado?['Gana '+local,'Empate','Gana '+visita]:ambos?['Sí','No']:['Más','Menos']).map(s=>nodo('option',s)));
  }
  $('mercadoManual').onchange=opciones;
  $('formCuotas').onsubmit=e=>{
    e.preventDefault();
    const mercado=$('mercadoManual').value,lado=$('ladoManual').value;
    const linea=Number($('lineaManual').value);
    const nombre=mercado==='Resultado'?lado:mercado==='Ambos anotan'?mercado+' · '+lado:lado+' de '+linea+' '+mercado;
    const cuota=Number($('precioManual').value);
    if(!clave||partido.estado!=='pre'||Date.now()>=Date.parse(partido.inicio)||!e.currentTarget.checkValidity())return;
    seleccion=anotar({nombre,casa:'PLAYDOIT · manual',cuota},Date.now());
    $('precioManual').value='';pintar();
  };
  return {
    actualizar(p,l,h,v,invertido){
      panel.hidden=!p?.id;
      if(panel.hidden){clave='';return;}
      partido=p;
      const key='cuotas-v1:'+l.id+':'+p.id;
      if(key!==clave){
        clave=key;seleccion='';ultimaLectura=0;
        [local,visita]=invertido?[v,h]:[h,v];
        archivo=memoria.get(key);
        try{archivo??=JSON.parse(localStorage.getItem(key));}catch{}
        archivo??={series:{},confirmacion:null};
        $('mercadoManual').replaceChildren(...['Resultado','Ambos anotan','goles','goles de '+local,'goles de '+visita,'córners','tarjetas'].map(n=>nodo('option',n)));
        $('precioManual').value='';opciones();
      }
      if(servidorLocal&&Date.now()-ultimaLectura>=60000){
        ultimaLectura=Date.now();
        importarHistorial(l.id,p.id,key).catch(()=>{
          if(clave===key)$('notaCuotas').textContent='Historial local sin conexión. Se muestran los registros de este navegador.';
        });
      }
      const mercados=mercadosESPN(p.cuotas,local,visita);
      const previa=p.estado==='pre'&&Date.now()<Date.parse(p.inicio);
      panel.hidden=!previa&&!Object.keys(archivo.series).length;
      $('formCuotas').hidden=!previa;
      $('estadoCuotas').textContent=!previa?'Historial previo al inicio.':mercados.length?'ESPN · Cuotas decimales de prepartido. Elige una para ver su evolución.':'ESPN no publicó cuotas identificables para este partido. Puedes registrar las de PLAYDOIT.';
      if(previa&&p.vigente!==false)for(const m of mercados)anotar(m,Number(p.consultado)||Date.now());
      pintar();
    },
    confirmar(id,parte){
      if(!clave||partido.id!==id||archivo.confirmacion||partido.estado!=='pre'||Date.now()>=Date.parse(partido.inicio))return;
      if(parte.onces?.length===2&&parte.onces.every(o=>o.estado==='confirmado')){
        archivo.confirmacion=Date.now();guardar();pintar();
      }
    }
  };
}

// Solo mercados completos de la misma casa y corte. Quitar el margen de forma
// proporcional permite comparar distribuciones, no demuestra un precio erróneo.
export function revisarMercado(precios,probabilidades,etiquetas){
  const fallo={estado:'Revisar datos',detalle:'Faltan cuotas o hay un valor inválido.',filas:[]};
  if(!Array.isArray(precios)||![2,3].includes(precios.length)||precios.length!==etiquetas.length||
    !Array.from(precios).every(q=>Number.isFinite(q)&&q>1&&q<=10000))return fallo;
  const suma=precios.reduce((s,q)=>s+1/q,0);
  const margen=(suma-1)*100;
  const valido=Array.isArray(probabilidades)&&probabilidades.length===precios.length&&
    Array.from(probabilidades).every(p=>Number.isFinite(p)&&p>=0&&p<=1)&&
    Math.abs(probabilidades.reduce((a,b)=>a+b,0)-1)<0.001;
  const filas=precios.map((q,i)=>{
    const casa=100/q/suma,modelo=valido?100*probabilidades[i]:null;
    return {nombre:etiquetas[i],casa,modelo,delta:valido?modelo-casa:null};
  });
  const mayor=filas.reduce((a,b)=>Math.abs(a.delta)>=Math.abs(b.delta)?a:b);
  const raro=margen< -0.001||margen>20.001;
  const estado=raro?'Margen inusual':!valido?'Solo mercado':Math.abs(mayor.delta)>=10?'Diferencia alta':'Sin alerta';
  const detalle='Margen '+margen.toFixed(1)+' %'+(valido?' · '+mayor.nombre+' '+(mayor.delta>0?'+':'')+mayor.delta.toFixed(1)+' pp':'');
  return {estado,detalle,filas,margen};
}

// Recibe una lectura de ESPN. Nunca completa una línea con otra casa o apertura.
export function revisarESPN(datos,pred){
  const salida=[];
  for(const o of Array.isArray(datos)?datos:[]){
    const m=mercadosESPN([o],'Local','Visita');
    if(!m.length)continue;
    const grupos=[['1X2',['Gana Local','Empate','Gana Visita'],pred?.slice(0,3)],
      ['2.5 goles',['Más de 2.5 goles','Menos de 2.5 goles'],[pred?.[7],1-pred?.[7]]]];
    for(const [tipo,nombres,probs] of grupos){
      const precios=nombres.map(n=>m.find(f=>f.nombre===n)?.cuota);
      if(precios.some(Boolean)){
        const revision=revisarMercado(precios,probs,nombres);
        salida.push({titulo:m[0].casa+' · '+tipo,...revision,precios:lecturaPrecio(revision,m)});
      }
    }
  }
  return salida;
}

// Compara el precio ofrecido con el punto de equilibrio de cada selección.
// El retorno hipotético usa la cuota real, no la probabilidad sin margen.
export function lecturaPrecio(revision,mercados){
  if(!revision.filas.length||revision.estado==='Margen inusual')return [];
  return revision.filas.flatMap(f=>{
    const dato=mercados.find(m=>m.nombre===f.nombre);
    if(!dato||!Number.isFinite(f.modelo)||f.modelo<=0)return [];
    const p=f.modelo/100,ev=100*(p*dato.cuota-1);
    const cambio=dato.apertura?100*(dato.cuota/dato.apertura-1):null;
    const signo=v=>(v>0?'+':'')+v.toFixed(1)+' %';
    const texto=f.nombre+' · justa '+decimal(1/p)+' · actual '+decimal(dato.cuota)+
      ' · retorno teórico '+signo(ev)+(cambio==null?' · sin apertura':' · desde apertura '+signo(cambio));
    return [{texto,ev,valor:ev>=5&&f.delta>=3,cambio}];
  }).sort((a,b)=>b.ev-a.ev);
}
