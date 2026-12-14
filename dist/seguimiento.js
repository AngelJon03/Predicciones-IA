// La identidad de ESPN permite seguir a un club también en torneos continentales.
const clave='cancha.favoritos.v1';
export function favoritos(){
  try{
    const filas=JSON.parse(localStorage.getItem(clave));
    return new Map(filas.filter(f=>Array.isArray(f)&&typeof f[0]==='string'&&typeof f[1]==='string'));
  }catch{return new Map();}
}
export function guardarFavoritos(lista){
  try{localStorage.setItem(clave,JSON.stringify([...lista]));return true;}
  catch{return false;}
}

const utc=d=>d.toISOString().replace(/[-:]/g,'').replace(/\.\d+Z$/,'Z');
const escapar=s=>String(s).replaceAll('\\','\\\\').replace(/\r\n?|\n/g,'\\n').replace(/[,;]/g,'\\$&');
// iCalendar limita las líneas físicas a 75 octetos, incluso con nombres acentuados.
function plegar(linea){
  const encoder=new TextEncoder();
  let largo=0,salida='';
  for(const letra of linea){
    const n=encoder.encode(letra).length;
    if(largo+n>75){salida+='\r\n ';largo=1;}
    largo+=n;salida+=letra;
  }
  return salida;
}
export function calendario(p,ahora=new Date()){
  if(!p.horaConfirmada||p.fase!=='previo'||!(p.fecha>ahora))return null;
  return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Cancha Lab//Agenda//ES','BEGIN:VEVENT',
    'UID:'+escapar(p.id)+'@cancha-lab','DTSTAMP:'+utc(ahora),'DTSTART:'+utc(p.fecha),'DURATION:PT2H',
    'SUMMARY:'+escapar(p.h.nombre+' vs. '+p.a.nombre),
    'DESCRIPTION:'+escapar(p.liga.nombre+' · Duración estimada. Verifica posibles cambios de horario en Cancha Lab.'),
    'END:VEVENT','END:VCALENDAR',''].map(plegar).join('\r\n');
}
