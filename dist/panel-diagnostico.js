// Renderiza datos ya calculados por el motor. Ninguna celda del diagnóstico
// sustituye las probabilidades oficiales ni dispara una petición de red.
export function panelDiagnostico(datos){
  const panel=document.createElement('section');
  panel.className='diagnostico';
  function agregar(padre,tag,texto){
    const e=document.createElement(tag);
    e.textContent=texto;
    padre.append(e);
    return e;
  }
  agregar(panel,'h3','¿Dónde falla el modelo?');
  agregar(panel,'small',datos.n+' partidos de esta competición · desde julio de 2026');
  agregar(panel,'strong',datos.detalle);
  // Dos tablas cortas permiten leer cada comparación en pantallas estrechas.
  function tabla(titulo,encabezados,campos){
    const t=document.createElement('table');
    agregar(t,'caption',titulo);
    const cab=t.createTHead().insertRow();
    for(const texto of encabezados)agregar(cab,'th',texto).scope='col';
    const cuerpo=t.createTBody();
    for(const f of datos.filas){
      const fila=cuerpo.insertRow();
      agregar(fila,'th',f.nombre).scope='row';
      for(const campo of campos)agregar(fila,'td',f[campo]);
    }
    panel.append(t);
  }
  tabla('Historial de la liga',['Resultado','Previsto','Ocurrió'],['previsto','real']);
  tabla('Para este partido',['Resultado','Oficial','Ensayo'],['partido','ensayo']);
  agregar(panel,'b','¿Mejoró el ensayo?');
  datos.balance.forEach((estado,i)=>{
    const linea=document.createElement('div');
    agregar(linea,'span',['1X2','3+ goles','Ambos anotan'][i]);
    agregar(linea,'b',estado);
    panel.append(linea);
  });
  agregar(panel,'small','Se comparan dos medidas de error en julio–septiembre de 2026 y desde octubre. Se requieren 30 partidos por periodo. El ensayo no cambia tus pronósticos.');
  return panel;
}
