// Balizas del relato. Una pausa genérica no se interpreta como lesión.
export function simbolo(tipo){
  if(['injury','injury-timeout','injury-delay','player-injury'].includes(tipo))return 'lesion';
  if(tipo==='foul'||tipo==='free-kick')return 'silbato';
  if(tipo.startsWith('shot-'))return 'tiro';
  if(tipo.endsWith('-card'))return tipo==='yellow-card'?'amarilla':'roja';
  if(tipo==='corner-awarded')return 'bandera';
  if(tipo==='substitution')return 'cambio';
  if(tipo.startsWith('var-'))return 'var';
  if(tipo==='own-goal'||/^goal(?:---|$)/.test(tipo))return 'gol';
  return 'juego';
}

// Interpolación cúbica entre muestras, con tangente horizontal en los extremos.
// No genera picos, ni dibuja como ceros las ventanas futuras. Coordenadas 0..100.
export function curvas(bloques,minuto){
  if(!bloques?.length||!Number.isFinite(minuto)||minuto<=0)return [];
  const fin=Math.min(bloques.length,minuto/5),datos=bloques.slice(0,Math.ceil(fin));
  const max=Math.max(...datos.flat());
  if(!max)return [];
  const ancho=100/bloques.length;
  return [0,1].map(lado=>{
    const puntos=[[0,50]];
    datos.forEach((b,i)=>{
      const y=50+(lado?1:-1)*45*b[lado]/max;
      const x=ancho*(i+Math.min(1,fin-i)/2);
      const [x0,y0]=puntos.at(-1);
      for(let j=1;j<=10;j++){
        const t=j/10;
        puntos.push([x0+t*(x-x0),y0+(y-y0)*t*t*(3-2*t)]);
      }
    });
    puntos.push([ancho*fin,puntos.at(-1)[1]]);
    return puntos;
  });
}

// Iconos locales de trazos fijos. El texto accesible se conserva al lado del dibujo.
export function icono(id){
  const trazos={
    silbato:'<path d="M4 12a6 6 0 1 0 12 0l5-2V5h-7v3h-3V6H9a6 6 0 0 0-5 6Z"/><circle cx="10" cy="12" r="2"/>',
    lesion:'<path fill="#e53146" stroke="white" stroke-width="1" d="M8 2h8v6h6v8h-6v6H8v-6H2V8h6Z"/>',
    tiro:'<path d="M9 9V4h13v14h-6M12 8h10m-6-4v7m3-7v10M2 10h4m-5 4h3"/><circle cx="10" cy="16" r="5"/><path d="m8 16 2-2 2 2-2 2Z" fill="currentColor"/>',
    gol:'<circle cx="12" cy="12" r="10"/><path d="m12 7 5 4-2 5H9l-2-5Z" fill="currentColor"/><path d="M12 2v5M7 11 2 9m15 2 5-2M9 16l-3 4m9-4 3 4"/>',
    bandera:'<path d="M6 22V2l14 5-14 5M2 22h9"/>',
    cambio:'<path d="M3 8h18l-5-5M21 16H3l5 5"/>',
    var:'<rect x="2" y="3" width="20" height="15" rx="2"/><path d="M8 22h8m-4-4v4m-2-15 5 4-5 3Z"/>',
    juego:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>'
  };
  const dibujo=id==='roja'||id==='amarilla'?'<rect x="5" y="2" width="14" height="20" rx="2" fill="'+(id==='roja'?'#ff4e63':'#ffcf3f')+'" stroke="none"/>':trazos[id]||trazos.juego;
  const caja=document.createElement('span');
  caja.className='evento-icono';
  caja.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+dibujo+'</svg>';
  return caja;
}
