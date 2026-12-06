import {coordenadasEstadios} from './coordenadas-estadios.js';
const nombres = new Intl.DisplayNames('es-MX', {type:'region'});
const ingles = new Intl.DisplayNames('en', {type:'region'});
const clave = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
const regiones = new Map();
const retirados = new Set(['AN','BU','CS','DD','FX','NT','SU','TP','YD','YU','ZR']);
for(let a=65;a<=90;a++)for(let b=65;b<=90;b++){
  const id=String.fromCharCode(a,b), nombre=ingles.of(id);
  if(nombre!==id&&!retirados.has(id))for(const variante of [id,nombre,nombres.of(id)]){
    const n=clave(variante);
    if(!regiones.has(n))regiones.set(n,id);
  }
}
for(const [n,id] of Object.entries({england:'GB',scotland:'GB',wales:'GB','northern ireland':'GB',uk:'GB',usa:'US','united states of america':'US',turkey:'TR',turkiye:'TR','czech republic':'CZ','republic of ireland':'IE'}))regiones.set(n,id);
// Correcciones por ID de sede: la ciudad de ESPN a veces es la región o el país de la liga.
const sedesConocidas={
  '5963':{ciudad:'Palamós',pais:'Spain'},
  '8270':{ciudad:'Sant Joan Despí',pais:'Spain'},
  '10675':{ciudad:'Riad',pais:'Saudi Arabia',lat:24.729167,lon:46.623889},
  '6756':{ciudad:'Riad',pais:'Saudi Arabia',lat:24.6626,lon:46.7397},
  '10449':{ciudad:'Tabuk',pais:'Saudi Arabia',lat:28.479603,lon:36.488741},
  '10609':{ciudad:'Yeda',pais:'Saudi Arabia',lat:21.446608,lon:39.251693},
  '4987':{ciudad:'Estambul',pais:'Turkey',lat:41.102778,lon:28.990556},
  '6726':{ciudad:'Konya',pais:'Turkey',lat:37.946,lon:32.488},
  '9658':{ciudad:'Brentford',pais:'England',lat:51.4907,lon:-0.2887},
  '10628':{ciudad:'Sevilla',pais:'Spain',lat:37.3840,lon:-5.9706},
  '1935':{ciudad:'Múnich',pais:'Germany',lat:48.2188,lon:11.6247},
  '10717':{ciudad:'Nápoles',pais:'Italy',lat:40.8280,lon:14.1931},
  '10409':{ciudad:'Roma',pais:'Italy',lat:41.9340,lon:12.4547},
  '26':{ciudad:'Milán',pais:'Italy',lat:45.4781,lon:9.1240},
  '10688':{ciudad:'Venecia',pais:'Italy',lat:45.4278,lon:12.3630},
  '10720':{ciudad:'Florencia',pais:'Italy',lat:43.7808,lon:11.2822},
  '4947':{ciudad:'Villeneuve-d’Ascq',pais:'France',lat:50.6119,lon:3.1304},
  '10514':{ciudad:'La Haya',pais:'Netherlands',lat:52.0628,lon:4.3832},
  '339':{ciudad:'Monaco',pais:'Monaco',lat:43.7276,lon:7.4155},
  '10681':{ciudad:'Troyes',pais:'France',lat:48.3076,lon:4.0986},
  '7474':{ciudad:'Frisco',pais:'United States',lat:33.1544,lon:-96.8352},
  '6351':{ciudad:'Guadalupe',pais:'Mexico',lat:25.6692,lon:-100.2445},
  '5009':{ciudad:'Zapopan',pais:'Mexico',lat:20.6818,lon:-103.4625},
  '10723':{ciudad:'Velsen-Zuid',pais:'Netherlands',lat:52.4464,lon:4.6461},
  '10660':{ciudad:'Foxborough',pais:'United States',lat:42.0909,lon:-71.2643},
  '4418':{ciudad:'Charlotte',pais:'United States',lat:35.2258,lon:-80.8528}
};
const britanicas={england:['Inglaterra','gbeng'],scotland:['Escocia','gbsct'],wales:['Gales','gbwls'],'northern ireland':['Irlanda del Norte']};
const texto = v => typeof v==='string'?v.trim():'';
function coordenada(v,max){
  if((typeof v!=='number'&&typeof v!=='string')||String(v).trim()==='')return null;
  const n=Number(v);return Number.isFinite(n)&&Math.abs(n)<=max?n:null;
}
export function normalizarSede(v){
  const dir=v?.address||{}, conocida=sedesConocidas[v?.id];
  const raw=conocida?.pais||texto(dir.country)||texto(v?.country), brit=britanicas[clave(raw)];
  const codigoPais=regiones.get(clave(raw))||regiones.get(clave(texto(dir.countryCode)))||null;
  const bandera=brit?.[1]?String.fromCodePoint(0x1f3f4,...[...brit[1]].map(c=>0xe0000+c.charCodeAt(0)),0xe007f):
    codigoPais?String.fromCodePoint(...[...codigoPais].map(c=>0x1f1e6+c.charCodeAt(0)-65)):'';
  const posicion=coordenadasEstadios[v?.id];
  const lat=coordenada(posicion?.[0]??conocida?.lat??v?.latitude??v?.coordinates?.latitude,90);
  const lon=coordenada(posicion?.[1]??conocida?.lon??v?.longitude??v?.coordinates?.longitude,180);
  return {id:/^\d+$/.test(String(v?.id??''))?String(v.id):null,estadio:texto(v?.fullName)||texto(v?.shortName),ciudad:conocida?.ciudad||texto(dir.city).split(',')[0],region:texto(dir.state)||texto(dir.city).split(',')[1]?.trim()||'',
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
