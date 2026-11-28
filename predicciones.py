"""Predice las ventas del próximo día con un ejemplo de regresión lineal."""

from statistics import linear_regression


def predecir_siguiente_dia(ventas):
    """Estima las ventas del día siguiente a partir de dos o más días."""
    if len(ventas) < 2:
        raise ValueError("Escribe las ventas de al menos dos días.")
    dias = range(1, len(ventas) + 1)
    pendiente, intercepto = linear_regression(dias, ventas)
    return intercepto + pendiente * (len(ventas) + 1)


if __name__ == "__main__":
    # Cambia estos números por las ventas de varios días consecutivos.
    ventas = [10, 12, 14, 16]
    prediccion = predecir_siguiente_dia(ventas)
    print(f"Ventas estimadas para el día {len(ventas) + 1}: {prediccion:.1f} unidades")
