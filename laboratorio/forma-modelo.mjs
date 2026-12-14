// Las señales de cada partido se calculan con las fuerzas ANTERIORES al saque inicial.
export function crearForma(){
  const historial=new Map();
  function agregar(nombre,fecha,favor,contra,local){
    const lista=historial.get(nombre)||[];
    lista.push({fecha,favor,contra,local});
    if(lista.length>30)lista.shift();
    historial.set(nombre,lista);
  }
  function perfil(nombre,dia,lado){
    const lista=historial.get(nombre)||[];
    const resumen=(partidos,prior,vida)=>{
      let a=0,d=0,peso=prior;
      for(const p of partidos){
        const k=0.5**(Math.max(0,dia-p.fecha)/vida);
        a+=k*p.favor;d+=k*p.contra;peso+=k;
      }
      return [a/peso,d/peso];
    };
    const ultimos=lista.slice(-5);
    const reciente=resumen(ultimos,3,60);
    const fondo=resumen(lista.slice(0,-5),6,240);
    const sede=lado==null?[0,0]:resumen(lista.filter(p=>p.local===lado),6,180);
    return {reciente,fondo,sede};
  }
  function registrar(local,visita,dia,x,y,mediaCasa,mediaVisita,a,b){
    const nivel=(real,media,ajuste)=>Math.min(2,Math.max(-1,real/(media*Math.exp(ajuste))-1));
    agregar(local,dia,nivel(a,mediaCasa,y.defensa),nivel(b,mediaVisita,y.ataque),true);
    agregar(visita,dia,nivel(b,mediaVisita,x.defensa),nivel(a,mediaCasa,x.ataque),false);
  }
  function entradas(local,visita,dia,x,y){
    const h=perfil(local,dia,true),v=perfil(visita,dia,false);
    return [variables(h,v,x,y),variables(v,h,y,x)];
  }
  return {registrar,entradas};
}

export function variables(h,v,x,y){
  const combinar=k=>[h[k][0],h[k][1],v[k][1],v[k][0]];
  return [x.ataque,x.defensa,y.defensa,y.ataque,...combinar('reciente'),...combinar('fondo'),...combinar('sede')];
}
