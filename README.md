# Predicciones IA

Este primer ejemplo en Python usa las ventas de varios días para estimar las del día siguiente. Los datos son ficticios.

## Pruébalo desde GitHub

1. En la página del repositorio, abre el botón verde **Code**, entra en **Codespaces** y pulsa **Create codespace on main**.
2. Cuando se abra el editor, escribe `python predicciones.py` en la terminal y pulsa **Enter**.
3. Abre `predicciones.py`, cambia el último valor de `ventas` de 16 a 20, guarda el archivo y vuelve a ejecutar el comando. La estimación para el quinto día pasará de 18 a 22 unidades.

## Pruébalo en tu computadora

Necesitas Python 3.10 o posterior. En GitHub, abre **Code** y pulsa **Download ZIP**. Descomprime el archivo, abre una terminal en la carpeta que contiene `predicciones.py` y ejecuta el comando.

```sh
python predicciones.py
```

En Windows también puedes usar `py predicciones.py`. En macOS y Linux puedes usar `python3 predicciones.py`.

## Cómo funciona

Cada número de `ventas` representa las unidades vendidas en un día. Con 10, 12, 14 y 16 unidades, las ventas suben dos unidades por día, así que la estimación para el quinto día es 18.

El programa utiliza regresión lineal de la biblioteca estándar de Python. Ajusta una recta a los datos y la prolonga un día para calcular la predicción.
