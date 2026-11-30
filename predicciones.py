"""Modelo de goles para fútbol. Funciona en Python y se compila para la web."""


def tasa_goles(favor, contra_rival, forma, ventaja, plantilla, ritmo, historial):
    ataque = (favor + contra_rival) / 2
    estado = 1 + 0.12 * forma
    return max(0.08, min(8, ataque * estado * ventaja * plantilla * ritmo * historial))


def reparto(tasa):
    # Los pesos sucesivos son proporcionales a una Poisson. Se normalizan al final.
    pesos = [1.0]
    for goles in range(1, 32):
        pesos.append(pesos[goles - 1] * tasa / goles)
    total = sum(pesos)
    return [p / total for p in pesos]


def analizar(local, visita, cara_a_cara, neutral=False):
    """Equipo: [PJ, GF, GC, forma -1..1, factor de plantilla, factor táctico].
    Historial desde el punto de vista local: [victorias, empates, derrotas].
    Resultado: [P(local), P(empate), P(visita), goles L/V, marcador L/V, P(más de 2.5), P(ambos marcan)].
    """
    referencia = 1.35
    def promedio(equipo, indice):
        return (equipo[indice] + 3 * referencia) / (equipo[0] + 3)

    v, e, d = cara_a_cara
    sesgo = 0.08 * (v - d) / (v + e + d + 5)
    gl = tasa_goles(promedio(local, 1), promedio(visita, 2), local[3],
                    1 if neutral else 1.05, local[4], local[5], 1 + sesgo)
    gv = tasa_goles(promedio(visita, 1), promedio(local, 2), visita[3],
                    1 if neutral else 0.95, visita[4], visita[5], 1 - sesgo)
    return desde_tasas(gl, gv)


def desde_tasas(gl, gv):
    """Convierte las dos medias de goles en probabilidades a 90 minutos."""
    pl, pv = reparto(gl), reparto(gv)
    resultados = [0.0, 0.0, 0.0]
    maxima, mejor_l, mejor_v = -1, 0, 0
    mas_de_dos, ambos = 0.0, 0.0
    for i in range(len(pl)):
        for j in range(len(pv)):
            peso = pl[i] * pv[j]
            if i + j > 2:
                mas_de_dos += peso
            if i > 0 and j > 0:
                ambos += peso
            resultado = 0 if i > j else (1 if i == j else 2)
            resultados[resultado] += peso
            if peso > maxima:
                maxima, mejor_l, mejor_v = peso, i, j
    resultados.extend([gl, gv, mejor_l, mejor_v, mas_de_dos, ambos])
    return resultados
