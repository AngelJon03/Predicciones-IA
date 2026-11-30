// Ratings de ataque y defensa en escala logarítmica, actualizados con partidos terminados.
const dia = fecha => Date.parse(fecha.slice(0, 10) + 'T00:00:00Z') / 86400000;
const acotar = (valor, minimo, maximo) => Math.max(minimo, Math.min(maximo, valor));
const cache = new WeakMap();

export function crearFuerzas() {
  const clubes = new Map();
  let mediaCasa = 1.50, mediaVisita = 1.20, conversion = 0.32;
  function equipo(nombre, fecha) {
    const previo = clubes.get(nombre);
    if (!previo) return {ataque:0, defensa:0, partidos:0};
    const peso = 0.5 ** (Math.max(0, dia(fecha) - previo.dia) / 540);
    return {ataque:previo.ataque * peso, defensa:previo.defensa * peso, partidos:previo.partidos};
  }
  function estimar(local, visita, fecha, neutral = false) {
    const h = equipo(local, fecha), v = equipo(visita, fecha);
    const base = (mediaCasa + mediaVisita) / 2;
    return {
      goles: [acotar((neutral ? base : mediaCasa) * Math.exp(h.ataque + v.defensa), 0.08, 8),
              acotar((neutral ? base : mediaVisita) * Math.exp(v.ataque + h.defensa), 0.08, 8)],
      muestras: [h.partidos, v.partidos]
    };
  }
  function actualizar(partido, ocasiones) {
    const [fecha, local, visita, gl, gv] = partido;
    const [ml, mv] = estimar(local, visita, fecha).goles;
    const observado = (goles, lado) => {
      if (Number.isFinite(ocasiones?.[lado + 2])) return 0.45 * goles + 0.55 * ocasiones[lado + 2];
      if (Number.isFinite(ocasiones?.[lado])) return 0.65 * goles + 0.35 * ocasiones[lado] * conversion;
      return goles;
    };
    // Dividir por la raíz de la media evita que un solo marcador abultado domine el ajuste.
    const residualH = acotar((observado(gl, 0) - ml) / Math.sqrt(ml), -2.5, 2.5);
    const residualV = acotar((observado(gv, 1) - mv) / Math.sqrt(mv), -2.5, 2.5);
    const guardar = (nombre, a, d) => {
      const t = equipo(nombre, fecha);
      clubes.set(nombre, {ataque:acotar(0.984 * t.ataque + 0.055 * a, -1.3, 1.3),
        defensa:acotar(0.984 * t.defensa + 0.045 * d, -1.3, 1.3), partidos:t.partidos + 1, dia:dia(fecha)});
    };
    guardar(local, residualH, residualV);
    guardar(visita, residualV, residualH);
    mediaCasa += (gl - mediaCasa) / 160;
    mediaVisita += (gv - mediaVisita) / 160;
    if (Number.isFinite(ocasiones?.[0]) && Number.isFinite(ocasiones?.[1])) {
      conversion = acotar(conversion + (gl + gv - conversion * (ocasiones[0] + ocasiones[1])) / 600, 0.18, 0.52);
    }
  }
  return {estimar, actualizar};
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
