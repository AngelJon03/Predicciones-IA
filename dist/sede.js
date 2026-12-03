const nombres = new Intl.DisplayNames('es-MX', {type:'region'});
const ingles = new Intl.DisplayNames('en', {type:'region'});
const clave = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
const regiones = new Map();
for(let a=65;a<=90;a++)for(let b=65;b<=90;b++){
  const id=String.fromCharCode(a,b), nombre=ingles.of(id);
  if(nombre!==id)for(const variante of [id,nombre,nombres.of(id)])regiones.set(clave(variante),id);
}
for(const [n,id] of Object.entries({england:'GB',scotland:'GB',wales:'GB','northern ireland':'GB',uk:'GB',usa:'US','united states of america':'US',turkey:'TR','czech republic':'CZ','republic of ireland':'IE'}))regiones.set(n,id);
const britanicas={england:['Inglaterra','gbeng'],scotland:['Escocia','gbsct'],wales:['Gales','gbwls'],'northern ireland':['Irlanda del Norte']};
const texto = v => typeof v==='string'?v.trim():'';
function coordenada(v,max){
  if((typeof v!=='number'&&typeof v!=='string')||String(v).trim()==='')return null;
  const n=Number(v);return Number.isFinite(n)&&Math.abs(n)<=max?n:null;
}
export function normalizarSede(v){
  const dir=v?.address||{}, raw=texto(dir.country)||texto(v?.country), brit=britanicas[clave(raw)];
  const codigoPais=regiones.get(clave(raw))||regiones.get(clave(texto(dir.countryCode)))||null;
  const bandera=brit?.[1]?String.fromCodePoint(0x1f3f4,...[...brit[1]].map(c=>0xe0000+c.charCodeAt(0)),0xe007f):
    codigoPais?String.fromCodePoint(...[...codigoPais].map(c=>0x1f1e6+c.charCodeAt(0)-65)):'';
  const lat=coordenada(v?.latitude??v?.coordinates?.latitude,90);
  const lon=coordenada(v?.longitude??v?.coordinates?.longitude,180);
  return {estadio:texto(v?.fullName)||texto(v?.shortName),ciudad:texto(dir.city),
    pais:brit?.[0]||(codigoPais?nombres.of(codigoPais):raw),codigoPais,bandera,
    lat:lon===null?null:lat,lon:lat===null?null:lon};
}
export function horaDeInicio(c,e){
  const fecha=new Date(e?.date),st=c?.status?.type||e?.status?.type||{};
  const detalle=[st.name,st.shortDetail,st.detail].join(' ');
  const inicio=Number.isFinite(+fecha)?fecha.toISOString():null;
  const horaConfirmada=Boolean(inicio&&c?.timeValid!==false&&
    !/TBD|TO BE DETERMINED|TIME TBA|POSTPONED|CANCELED|CANCELLED/i.test(detalle)&&
    (c?.timeValid===true||st.state==='in'||st.state==='post'||/\b\d{1,2}:\d{2}\b/.test(detalle)));
  return {inicio,horaConfirmada};
}
