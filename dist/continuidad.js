// Solo navegaciones de Cancha Lab. Nunca guardamos respuestas, partidos o sesiones.
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url);
  if(event.request.mode!=='navigate'||url.origin!==self.location.origin||
    !['/','/index.html'].includes(url.pathname))return;
  event.respondWith((async()=>{
    try{
      const respuesta=await fetch(event.request);
      if(respuesta.status<500&&![404,408].includes(respuesta.status))return respuesta;
    }catch{/* Sin conexión o servidor temporalmente inaccesible. */}
    return new Response(`<!doctype html><html lang="es"><meta charset="utf-8">
      <meta name="viewport" content="width=device-width,initial-scale=1">
      <meta http-equiv="refresh" content="30"><title>Cancha Lab · Pausa temporal</title>
      <body style="background:#10121b;color:white;font:18px/1.5 system-ui;margin:12vh auto;padding:24px;max-width:460px">
      <b style="color:#ff7180">CANCHA LAB</b><h1>Volvemos en breve</h1>
      <p>Puede haber mantenimiento o un problema de conexión. Reintentaremos en 30 segundos.</p>
      <a style="color:#ff96a0" href="">Reintentar ahora</a></body></html>`,
      {status:503,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}});
  })());
});
