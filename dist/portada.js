// Ventana de tres días civiles del usuario. Un resultado por liga antes de repetir.
// La fuente de jornada ya elimina eventos repetidos entre dos consultas mensuales.
export function destacados(datos,ahora){
  const desde=new Date(ahora);
  desde.setHours(0,0,0,0);desde.setDate(desde.getDate()-2);
  const finales=datos.filter(p=>p.fase==='final'&&p.fecha>=desde&&p.fecha<=ahora&&
    [p.h,p.a].every(t=>(t.catalogo||t.nombre)&&/^\d+$/.test(t.marcador)));
  const vistos=new Set(),orden=[];
  for(const p of finales.sort((a,b)=>b.fecha-a.fecha)){
    if(!vistos.has(p.liga.id)){vistos.add(p.liga.id);orden.push(p);}
  }
  return [...orden,...finales.filter(p=>!orden.includes(p))].slice(0,18);
}
