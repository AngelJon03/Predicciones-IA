export function idClub(liga, equipo) {
  return liga.ids?.[equipo] || liga.escudos[equipo]?.split('.')[0];
}

export function claveCruce(liga, local, visita) {
  return [idClub(liga,local), idClub(liga,visita)].sort((a,b)=>Number(a)-Number(b)).join('-');
}

export function crearHistorial(cargar = fetch) {
  const consultas = new Map();
  return function consultar(liga) {
    if (!consultas.has(liga.id)) {
      const peticion = (async () => {
        const respuesta = await cargar('./data/h2h/'+encodeURIComponent(liga.id)+'.json');
        if (!respuesta.ok) throw Error('Histórico no disponible');
        const archivo = await respuesta.json();
        if (!archivo.pares || !archivo.hasta) throw Error('Histórico incompleto');
        return archivo;
      })().catch(error=>{consultas.delete(liga.id);throw error;});
      consultas.set(liga.id,peticion);
    }
    return consultas.get(liga.id);
  };
}

export function ultimosDelEquipo(liga,equipo) {
  if (liga.formaReciente) return liga.formaReciente[equipo] || [];
  return liga.partidos.filter(p=>p[1]===equipo || p[2]===equipo).slice(-5).reverse();
}
