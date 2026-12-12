// Comprobación independiente: suma por marcadores y fórmulas cerradas de Poisson.
use std::io::{self, BufRead};

fn poisson(media: f64) -> [f64; 64] {
    assert!(media.is_finite() && (0.0..=8.0).contains(&media));
    let mut p = [0.0; 64];
    p[0] = (-media).exp();
    for i in 1..p.len() {
        p[i] = p[i-1] * media / i as f64;
    }
    p
}

fn main() {
    let mut n = 0;
    for linea in io::stdin().lock().lines().skip(1) {
        let linea = linea.unwrap();
        let datos: Vec<f64> = linea.split(',').skip(4).map(|s| s.parse().unwrap()).collect();
        let [l,x,v,a,b,over,ambos] = datos[..] else { panic!("CSV inválido") };
        let local = poisson(a);
        let visita = poisson(b);
        let mut gana = 0.0;
        let mut empate = 0.0;
        let mut menos = 0.0;
        for i in 0..64 {
            gana += local[i] * menos;
            empate += local[i] * visita[i];
            menos += visita[i];
        }
        let t = a + b;
        let tres = 1.0 - (-t).exp() * (1.0 + t + t*t/2.0);
        let dos = (1.0-local[0]) * (1.0-visita[0]);
        for error in [l-gana,x-empate,v-(1.0-gana-empate),over-tres,ambos-dos] {
            assert!(error.abs() < 1e-8, "Diferencia en {}", linea);
        }
        n += 1;
    }
    assert!(n > 0);
    println!("{n} pronósticos verificados en cinco mercados");
}
