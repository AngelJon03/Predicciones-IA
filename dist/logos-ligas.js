// Los PNG originales se verificaron por competición y se sirven en WebP local.
const conLogo = new Set([
  'premier','laliga','bundesliga','seriea','ligue1','brasil','argentina','eredivisie',
  'primeira','liga-mx','mls','super-lig','saudi-pro','champions','nations','liga-mx-femenil','champions-femenil','liga-f'
]);

const fondoClaro=new Set(['ligue1','champions-femenil','liga-mx-femenil','liga-f']);

// El catálogo usa Inglaterra y no Reino Unido. UEFA representa varias federaciones.
const paises={premier:'gb-eng',laliga:'es',bundesliga:'de',seriea:'it',ligue1:'fr',brasil:'br',
  argentina:'ar',eredivisie:'nl',primeira:'pt','liga-mx':'mx',mls:'us','super-lig':'tr',
  'saudi-pro':'sa','liga-mx-femenil':'mx','liga-f':'es'};
export function banderaLiga(id){
  if(!conLogo.has(id))return '';
  return paises[id]?'<img class="pais-liga" src="assets/flags/'+paises[id]+'.png" alt="" width="18" height="12">':
    '<span class="region-liga">UEFA</span>';
}
export function logoLiga(id){
  if(!conLogo.has(id))return '';
  return '<span class="insignia-liga"><img class="logo-liga'+(fondoClaro.has(id)?' logo-liga-claro':'')+'" src="assets/ligas/'+id+'.webp" alt="" width="120" height="120" decoding="async">'+banderaLiga(id)+'</span>';
}
