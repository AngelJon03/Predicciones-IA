// Ventana móvil compartida con la agenda y el cliente Windows.
// Prioriza la hora de inicio de los partidos finalizados, incluso si se repite la liga.
export function destacados(datos,ahora){
  const desde=+ahora-7*86400000,unicos=new Map();
  for(const p of datos){
    if(p.fase!=='final'||!(p.fecha>=desde&&p.fecha<=ahora))continue;
    if(![p.h,p.a].every(t=>t&&(t.catalogo||t.nombre)&&/^\d+$/.test(t.marcador)))continue;
    const clave=p.liga.id+':'+(p.id??[+p.fecha,p.h.nombre,p.a.nombre].join('/'));
    unicos.set(clave,p);
  }
  return [...unicos.values()].sort((a,b)=>b.fecha-a.fecha).slice(0,13);
}
