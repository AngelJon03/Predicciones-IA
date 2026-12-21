// Búfer por instancia WASM. El cliente JS copia el resultado antes de otra llamada.
static mut OUT: [f64;32]=[0.;32];
fn guardar<const N:usize>(datos:[f64;N])->*const f64 {
    let ptr=std::ptr::addr_of_mut!(OUT).cast::<f64>();
    // Un solo hilo por instancia. N está acotado por los dos tamaños de salida.
    assert!(N<=32);
    unsafe{ptr.copy_from_nonoverlapping(datos.as_ptr(),N);}
    ptr
}
fn poisson(t:f64)->[f64;32]{
    let mut p=[1.;32];
    for i in 1..32 {p[i]=p[i-1]*t/i as f64;}
    let suma:f64=p.iter().sum();
    p.map(|x|x/suma)
}
#[no_mangle]
pub extern "C" fn reparto(t:f64)->*const f64 {guardar(poisson(t))}
#[no_mangle]
pub extern "C" fn tasa_goles(a:f64,b:f64,f:f64,s:f64,p:f64,r:f64,h:f64)->f64{
    ((a+b)/2.*(1.+0.12*f)*s*p*r*h).clamp(0.08,8.)
}
#[no_mangle]
pub extern "C" fn desde_tasas(a:f64,b:f64)->*const f64{
    let mut r=[0.,0.,0.,a,b,0.,0.,0.,0.];
    let mut mejor=-1.;
    let visita=poisson(b);
    for (i,x) in poisson(a).iter().enumerate(){
        for (j,y) in visita.iter().enumerate(){
            let p=x*y;
            r[if i>j {0}else if i==j {1}else{2}]+=p;
            if i+j>2 {r[7]+=p;}
            if i*j>0 {r[8]+=p;}
            if p>mejor {mejor=p;r[5]=i as f64;r[6]=j as f64;}
        }
    }
    guardar(r)
}
// Contrato de analizar en predicciones.py, con los dos equipos aplanados.
#[no_mangle]
pub extern "C" fn analizar(n:f64,a:f64,b:f64,f:f64,p:f64,t:f64,
    m:f64,c:f64,d:f64,g:f64,q:f64,u:f64,v:f64,e:f64,l:f64,neutral:i32)->*const f64{
    let sesgo=0.08*(v-l)/(v+e+l+5.);
    let media=|x:f64,j:f64|(x+3.*1.35)/(j+3.);
    let gl=tasa_goles(media(a,n),media(d,m),f,if neutral==0{1.05}else{1.},p,t,1.+sesgo);
    let gv=tasa_goles(media(c,m),media(b,n),g,if neutral==0{0.95}else{1.},q,u,1.-sesgo);
    desde_tasas(gl,gv)
}
