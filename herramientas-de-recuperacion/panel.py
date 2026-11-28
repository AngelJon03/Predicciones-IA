from pathlib import Path
p=Path('dist/app.js');s=p.read_text()
start=s.index('function crest(');end=s.index('function pintarTabs', start)
s=s[:start]+'''function crest(equipo, competicion=liga) {
  const archivo=competicion?.escudos?.[equipo];
  if (!archivo) return '';
  return '<img src="assets/escudos/'+encodeURIComponent(archivo)+'" alt="" decoding="async">';
}
function clubConEscudo(equipo, competicion=liga) {
  return '<span class="club-id">'+crest(equipo,competicion)+escapeHTML(nombre(equipo))+'</span>';
}
'''+s[end:]
s=s.replace("'<div class=\"formrow\"><strong>'+escapeHTML(nombre(equipo))", "'<div class=\"formrow\"><strong>'+clubConEscudo(equipo)")
s=s.replace("+'</time><span>'+escapeHTML(nombre(h))+'</span><strong>'+a+' – '+b+'</strong><span>'+escapeHTML(nombre(v))+'</span></div>'","+'</time>'+clubConEscudo(h)+'<strong>'+a+' – '+b+'</strong>'+clubConEscudo(v)+'</div>'")
s=s.replace('Equipo local<select id="selH"></select>', 'Equipo local<span class="team-select"><span class="select-crest" id="previewH"></span><select id="selH"></select></span>').replace('Equipo visitante<select id="selV"></select>','Equipo visitante<span class="team-select"><span class="select-crest" id="previewV"></span><select id="selV"></select></span>')
s=s.replace('  function actualizarVisita(anterior)', '''  function actualizarEscudos() {
    $('previewH').innerHTML=crest($('selH').value,elegida());
    $('previewV').innerHTML=crest($('selV').value,elegida());
  }
  function actualizarVisita(anterior)''').replace('t.includes(anterior)?anterior:t[0]);}', 't.includes(anterior)?anterior:t[0]);actualizarEscudos();}').replace('equipos();$(\'selLiga\').onchange=equipos;', "equipos();$('selLiga').onchange=equipos;$('selV').onchange=actualizarEscudos;")
s=s.replace("+'</p><h2>'+escapeHTML(nombre(x.local))+' vs. '+escapeHTML(nombre(x.visita))+'</h2>", "+'</p><h2 class=\"club-pair\">'+clubConEscudo(x.local,ligas.find(l=>l.id===x.liga))+' vs. '+clubConEscudo(x.visita,ligas.find(l=>l.id===x.liga))+'</h2>")
i=s.index('function metodologia()');j=s.index('function editarEscenario',i)
s=s[:i]+'''function metodologia(){
  const {pred}=calcular(liga,local,visita,esc);
  const [gana,empata,pierde]=porcentajes(pred.slice(0,3));
  const casa=escapeHTML(nombre(local)), fuera=escapeHTML(nombre(visita));
  abrir('Cómo se calcula el pronóstico','<div class="modeltext">'+
    '<h3>1. Estimar los goles de cada equipo</h3><p>Usamos hasta ocho partidos del local en casa y del visitante fuera. Combinamos lo que anota cada equipo con lo que concede el rival. Para suavizar muestras pequeñas añadimos el equivalente a tres partidos de 1.35 goles. En sede neutral usamos partidos de cualquier sede.</p>'+
    '<h3>2. Ajustar al contexto</h3><p>Pesan la localía, la forma en los últimos cinco partidos y, en menor medida, hasta cinco cruces directos. Puedes ajustar las alineaciones y el planteamiento en el simulador. Las rotaciones que elijas son hipótesis.</p>'+
    '<h3>3. Sumar marcadores</h3><p>Con una distribución de Poisson para cada equipo estimamos la probabilidad de cada marcador a 90 minutos. Sumamos el 1–0, 2–0, 2–1 y los demás triunfos locales para calcular la victoria local. Hacemos lo mismo con los empates y las victorias visitantes.</p>'+
    '<div class="model-example"><strong>En tu escenario actual</strong><p>'+casa+' tiene una media estimada de '+num(pred[3])+' goles y '+fuera+' de '+num(pred[4])+'. El reparto es '+gana+' % para '+casa+', '+empata+' % de empate y '+pierde+' % para '+fuera+'. El marcador individual más probable es '+pred[5]+'–'+pred[6]+'.</p></div>'+
    '<h3>Datos y alcance</h3><p>Los marcadores de liga provienen de <a href="https://www.football-data.co.uk/data.php" target="_blank" rel="noopener">Football-Data.co.uk</a>. El modelo supone que los goles de ambos equipos son independientes. Sus porcentajes aún no se han calibrado con una prueba histórica. Puedes consultar convocatorias en SofaScore y ajustar el escenario a mano.</p></div>');
}
'''+s[j:]
s=s.replace("$('methodBtn').onclick=metodologia;","$('methodBtn').onclick=metodologia;$('explainBtn').onclick=metodologia;")
p.write_text(s)
