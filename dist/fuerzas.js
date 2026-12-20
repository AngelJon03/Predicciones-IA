// Ratings de ataque y defensa en escala logarítmica, actualizados con partidos terminados.
const dia = fecha => Date.parse(fecha.slice(0, 10) + 'T00:00:00Z') / 86400000;
const acotar = (valor, minimo, maximo) => Math.max(minimo, Math.min(maximo, valor));
const cache = new WeakMap();

// El laboratorio conserva el perfil anterior para evaluar los dos en el mismo calendario.
export const perfil29=Object.freeze({paso:1,memoria:0.984,vida:540});
export const perfil30=Object.freeze({paso:0.75,memoria:0.997,vida:720});
export const perfil31=Object.freeze({...perfil30,tiros:0.50,ventana:240});

// Cada instancia tiene historial independiente. El perfil modifica la reacción a un partido,
// la retención por encuentro y los días de inactividad necesarios para reducir el peso a la mitad.
export function crearFuerzas(experimento=null,perfil=perfil31) {
  const ataque=0.055*perfil.paso, defensa=0.045*perfil.paso;
  const clubes = new Map(), recientes=new Map();
  let mediaCasa = 1.50, mediaVisita = 1.20, conversion = 0.32;
  function equipo(nombre, fecha, previo=clubes.get(nombre)) {
    if (!previo) return {ataque:0, defensa:0, partidos:0};
    const peso = 0.5 ** (Math.max(0, dia(fecha) - previo.dia) / perfil.vida);
    return {ataque:previo.ataque * peso, defensa:previo.defensa * peso, partidos:previo.partidos};
  }
  function referencia(h,v,neutral=false) {
    const base = (mediaCasa + mediaVisita) / 2;
    return {
      goles: [acotar((neutral ? base : mediaCasa) * Math.exp(h.ataque + v.defensa), 0.08, 8),
              acotar((neutral ? base : mediaVisita) * Math.exp(v.ataque + h.defensa), 0.08, 8)],
      muestras: [h.partidos, v.partidos]
    };
  }
  // Ajuste Poisson con datos hasta 2025. Reproducible en laboratorio/ajustar_forma.py.
  function combinar(x,y,neutral){
    const base=referencia(x,y,neutral);
    const entradas=[[x.ataque,x.defensa,y.defensa,y.ataque],[y.ataque,y.defensa,x.defensa,x.ataque]];
    const pesos=[0.056309,-0.364348,-0.054228,-0.315354];
    const goles=entradas.map((fila,i)=>{
      const ajuste=pesos.reduce((s,p,j)=>s+p*fila[j],0);
      return acotar(base.goles[i]*Math.exp(acotar(ajuste,-0.45,0.45)),0.08,8);
    });
    return {...base,goles,original:base.goles,entradas};
  }
  function estimar(local,visita,fecha,neutral=false){
    const x=equipo(local,fecha),y=equipo(visita,fecha);
    const estimacion=combinar(x,y,neutral);
    if(experimento)estimacion.entradas=experimento.entradas(local,visita,dia(fecha),x,y);
    return estimacion;
  }
  // Aislar el cambio de un equipo manteniendo constantes rival, sede y medias de liga.
  function comparar(local,visita,fecha,neutral=false){
    return [local,visita].map((nombre,i)=>{
      const r=recientes.get(nombre);
      if(!r?.length)return null;
      const antes=equipo(nombre,fecha,r[0].previo);
      const x=i===0?antes:equipo(local,fecha);
      const y=i===1?antes:equipo(visita,fecha);
      return {goles:combinar(x,y,neutral).goles,n:r.length,
        favor:r.reduce((a,p)=>a+p.gf,0),contra:r.reduce((a,p)=>a+p.gc,0),
        ocasiones:r.filter(p=>p.ocasiones).length};
    });
  }
  function actualizar(partido, ocasiones) {
    const [fecha, local, visita, gl, gv] = partido;
    const x=equipo(local,fecha),y=equipo(visita,fecha);
    const [ml, mv] = referencia(x,y).goles;
    const observado = (goles, lado) => {
      if (Number.isFinite(ocasiones?.[lado + 2])) return 0.45 * goles + 0.55 * ocasiones[lado + 2];
      if (Number.isFinite(ocasiones?.[lado])) return (1 - (perfil.tiros ?? 0.35)) * goles + (perfil.tiros ?? 0.35) * ocasiones[lado] * conversion;
      return goles;
    };
    // Dividir por la raíz de la media evita que un solo marcador abultado domine el ajuste.
    const residualH = acotar((observado(gl, 0) - ml) / Math.sqrt(ml), -2.5, 2.5);
    const residualV = acotar((observado(gv, 1) - mv) / Math.sqrt(mv), -2.5, 2.5);
    const guardar = (nombre, a, d) => {
      const t = equipo(nombre, fecha);
      clubes.set(nombre, {ataque:acotar(perfil.memoria * t.ataque + ataque * a, -1.3, 1.3),
        defensa:acotar(perfil.memoria * t.defensa + defensa * d, -1.3, 1.3), partidos:t.partidos + 1, dia:dia(fecha)});
    };
    experimento?.registrar(local,visita,dia(fecha),x,y,mediaCasa,mediaVisita,observado(gl,0),observado(gv,1));
    for(const [i,nombre] of [local,visita].entries()){
      const r=recientes.get(nombre)||[];
      r.push({previo:clubes.get(nombre)||null,gf:i?gv:gl,gc:i?gl:gv,
        ocasiones:Number.isFinite(ocasiones?.[i])||Number.isFinite(ocasiones?.[i+2])});
      if(r.length>5)r.shift();
      recientes.set(nombre,r);
    }
    guardar(local, residualH, residualV);
    guardar(visita, residualV, residualH);
    mediaCasa += (gl - mediaCasa) / (perfil.ventana ?? 160);
    mediaVisita += (gv - mediaVisita) / (perfil.ventana ?? 160);
    if (Number.isFinite(ocasiones?.[0]) && Number.isFinite(ocasiones?.[1])) {
      conversion = acotar(conversion + (gl + gv - conversion * (ocasiones[0] + ocasiones[1])) / 600, 0.18, 0.52);
    }
  }
  return {estimar, actualizar, comparar};
}

export const clavePartido = p => p.slice(0, 3).join('|');
export function fuerzasLiga(liga) {
  if (!cache.has(liga)) {
    const fuerzas = crearFuerzas();
    for (const p of liga.partidos) fuerzas.actualizar(p, liga.ocasiones?.[clavePartido(p)]);
    cache.set(liga, fuerzas);
  }
  return cache.get(liga);
}
