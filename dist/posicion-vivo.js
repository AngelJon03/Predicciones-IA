// Mantiene visible la misma sección aunque cambie la altura de los datos de arriba.
export function conservarPosicion(actualizar){
  const ventana=document.defaultView;
  if(!ventana?.scrollY)return actualizar();
  const x=ventana.scrollX,y=ventana.scrollY;
  const punto=document.elementFromPoint?.(ventana.innerWidth/2,Math.min(80,ventana.innerHeight/2));
  const ancla=punto?.closest('.once-cancha,.banca-equipos,.parte-cambios,.once-partido,.live-detail,.live-actions,.ficha-compacta,.live-card');
  const antes=ancla?.getBoundingClientRect().top;
  actualizar();
  const despues=ancla?.isConnected?ancla.getBoundingClientRect().top:undefined;
  const destino=despues==null?y:ventana.scrollY+despues-antes;
  if(Math.abs(destino-ventana.scrollY)>1)ventana.scrollTo({left:x,top:destino,behavior:'instant'});
}
