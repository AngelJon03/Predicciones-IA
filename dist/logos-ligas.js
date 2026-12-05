// Los PNG originales se verificaron por competición y se sirven en WebP local.
const conLogo = new Set([
  'premier','laliga','bundesliga','seriea','ligue1','brasil','argentina','eredivisie',
  'primeira','liga-mx','mls','super-lig','saudi-pro','champions','nations','liga-mx-femenil','champions-femenil','liga-f'
]);

const fondoClaro=new Set(['ligue1','champions-femenil','liga-mx-femenil','liga-f']);

export function logoLiga(id){
  if(!conLogo.has(id))return '';
  return '<img class="logo-liga'+(fondoClaro.has(id)?' logo-liga-claro':'')+'" src="assets/ligas/'+id+'.webp" alt="" width="120" height="120" decoding="async">';
}
