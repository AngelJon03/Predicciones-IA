let catalogo;
function fotos(){
  catalogo??=fetch('./data/fotos-estadios.json').then(r=>{
    if(!r.ok)throw Error('Catálogo de fotos no disponible');
    return r.json();
  }).catch(()=>{catalogo=null;return {};});
  return catalogo;
}
function enlace(url,titulo){
  const a=document.createElement('a');
  a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.textContent=titulo;return a;
}
export async function mostrarFotoEstadio(root,sede,compacta){
  const id=sede?.id;
  if(!/^\d+$/.test(id||''))return;
  const foto=(await fotos())[id];
  if(!root.parentNode)return;
  if(!foto||foto.imagen!==id+'.webp'||!foto.fuente?.startsWith('https://commons.wikimedia.org/')){
    if(!compacta){root.hidden=false;root.textContent='Foto de este estadio no disponible.';}
    return;
  }
  const figura=document.createElement('figure'),imagen=document.createElement('img'),autor=document.createElement('figcaption');
  figura.className='foto-estadio';
  imagen.src='assets/estadios/'+foto.imagen;imagen.alt='Estadio '+(sede.estadio||foto.estadio);
  imagen.loading='lazy';imagen.decoding='async';imagen.width=640;imagen.height=360;
  autor.append(enlace(foto.fuente,'Wikimedia Commons'));
  if(foto.autor)autor.append(' · '+foto.autor);
  if(foto.licencia){
    autor.append(' · ');
    if(/^https:\/\/creativecommons\.org\//.test(foto.urlLicencia||''))autor.append(enlace(foto.urlLicencia,foto.licencia));
    else autor.append(foto.licencia);
  }
  autor.append(' · imagen redimensionada');
  imagen.addEventListener('error',()=>{
    root.replaceChildren();
    root.hidden=compacta;
    if(!compacta)root.textContent='No se pudo cargar la foto de este estadio.';
  },{once:true});
  figura.append(imagen,autor);
  if(compacta){
    const detalles=document.createElement('details'),titulo=document.createElement('summary');
    titulo.textContent='Ver foto del estadio';
    detalles.append(titulo,figura);
    root.replaceChildren(detalles);
  }else root.replaceChildren(figura);
  root.hidden=false;
}
