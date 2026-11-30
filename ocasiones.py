"""Indicadores de ocasiones observadas en un partido ya finalizado."""
from math import isfinite


def pareja(local, visita, tipo):
    try:
        valores = [tipo(local), tipo(visita)]
    except (TypeError, ValueError):
        return None
    return valores if all(isfinite(v) and v >= 0 for v in valores) else None


def football_data(fila):
    tiros = pareja(fila.get('HST'), fila.get('AST'), int)
    xg = pareja(fila.get('HxG'), fila.get('AxG'), float)
    if tiros or xg:
        return (tiros or [None, None]) + (xg or [])


def espn(local, visita):
    lados = [{s['name']: s.get('displayValue') for s in lado['stats']} for lado in (local, visita)]
    tiros = pareja(*(s.get('shotsOnTarget') for s in lados), int)
    totales = pareja(*(s.get('totalShots') for s in lados), int)
    # Algunas fichas sin cobertura devuelven ceros en todos los campos.
    if tiros and totales and sum(totales) > 0 and all(t <= n for t, n in zip(tiros, totales)):
        return tiros


def clave(fecha, local, visita):
    return '|'.join((fecha, local, visita))
