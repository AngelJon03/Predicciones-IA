// Lee el CSV sin comillas de evaluar_modelo.mjs. No modifica el modelo ni el catálogo.
#include <algorithm>
#include <array>
#include <cmath>
#include <iomanip>
#include <iostream>
#include <sstream>
#include <stdexcept>
#include <string>

namespace {
constexpr auto cabecera = "liga,fecha,gl,gv,local,empate,visita,mediaL,mediaV,over,ambos";
constexpr std::array<const char*,5> mercados{"Local","Empate","Visita","Más de 2.5","Ambos anotan"};

struct Tramo {
    std::size_t partidos = 0, aciertos = 0;
    double suma = 0;
};
struct Mercado {
    std::array<Tramo,10> tramos{};
    // Cada partido cae en un intervalo [a,b), salvo el último que incluye 100 %.
    void agregar(double p, bool sucedido) {
        if (p < 0 || p > 1) throw std::invalid_argument("probabilidad fuera de rango");
        auto& t = tramos[std::min(9,static_cast<int>(10*p))];
        ++t.partidos;
        t.aciertos += sucedido;
        t.suma += p;
    }
    // Error absoluto de calibración ponderado por frecuencia (ECE), en puntos porcentuales.
    double error(std::size_t n) const {
        double suma = 0;
        for (const auto& t : tramos) suma += std::abs(t.suma - t.aciertos);
        return 100*suma/n;
    }
};
using Tabla = std::array<Mercado,5>;

// Rechaza columnas vacías, NaN y texto residual antes de acumular resultados.
double numero(const std::string& campo) {
    std::size_t fin = 0;
    const double x = std::stod(campo,&fin);
    if (fin != campo.size() || !std::isfinite(x) || x < 0)
        throw std::invalid_argument("valor numérico inválido");
    return x;
}

// Una fila contiene el resultado real y las estimaciones previas a la jornada.
void registrar(Tabla& tabla, const std::string& fila) {
    if (std::count(fila.begin(),fila.end(),',') != 10)
        throw std::invalid_argument("se esperaban 11 columnas");
    std::istringstream entrada(fila);
    std::array<std::string,11> c;
    for (auto& campo : c)
        if (!std::getline(entrada,campo,',') || campo.empty())
            throw std::invalid_argument("dato ausente");
    const double l = numero(c[2]), v = numero(c[3]);
    if (std::floor(l)!=l || std::floor(v)!=v) throw std::invalid_argument("goles fraccionarios");
    const std::array<double,5> p{numero(c[4]),numero(c[5]),numero(c[6]),numero(c[9]),numero(c[10])};
    if (std::abs(p[0]+p[1]+p[2]-1)>1e-9) throw std::invalid_argument("1X2 no suma uno");
    const std::array<bool,5> real{l>v,l==v,l<v,l+v>2,l>0 && v>0};
    for (std::size_t i=0;i<p.size();++i) tabla[i].agregar(p[i],real[i]);
}

// Genera Markdown para el resumen de Actions. Omite intervalos sin observaciones.
void informe(const Tabla& tabla, std::size_t n) {
    std::cout << "## Calibración histórica · " << n << " partidos\n\n"
              << "Cada fila compara la probabilidad media con la frecuencia observada. "
              << "El último intervalo incluye el 100 %. Las muestras pequeñas pueden variar mucho.\n"
              << std::fixed << std::setprecision(2);
    for (std::size_t i=0;i<tabla.size();++i) {
        std::cout << "\n### " << mercados[i] << " · Error medio ponderado "
                  << tabla[i].error(n) << " pp\n\n| Tramo | Partidos | Previsto | Observado |\n|---|---:|---:|---:|\n";
        int piso=0;
        for (const auto& t : tabla[i].tramos) {
            if (t.partidos)
                std::cout << "| " << piso << "–" << piso+10 << " % | " << t.partidos << " | "
                          << 100*t.suma/t.partidos << " % | " << 100.0*t.aciertos/t.partidos << " % |\n";
            piso+=10;
        }
    }
}
}

// Un archivo incompleto falla en CI antes de publicar cualquier tabla parcial.
int main() {
    Tabla tabla{};
    std::string linea;
    std::size_t filas=0;
    try {
        while (std::getline(std::cin,linea)) {
            ++filas;
            if (!linea.empty() && linea.back()=='\r') linea.pop_back();
            if (filas>1) registrar(tabla,linea);
            else if (linea!=cabecera) throw std::invalid_argument("cabecera distinta a la esperada");
        }
        if (std::cin.bad() || filas<2) throw std::invalid_argument("lectura incompleta o sin partidos");
        informe(tabla,filas-1);
    } catch (const std::exception& e) {
        std::cerr << "Línea " << filas << " · " << e.what() << '\n';
        return 1;
    }
}
