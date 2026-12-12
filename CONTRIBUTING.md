# Cómo colaborar en Cancha Lab

## Reportar un dato incorrecto

[Abre un informe](https://github.com/AngelJon03/Predicciones-IA/issues/new) con la competición, los equipos, la fecha y la zona horaria. Describe lo que viste y lo que esperabas. Incluye una fuente pública cuando se trate de un marcador, una alineación o un cambio de sede. Oculta tus datos personales en las capturas.

## Probar una mejora

1. Crea una rama desde `main` y ejecuta `python app.py --abrir --sin-cuotas`.
2. Reproduce el problema y comprueba tu cambio. Para cambios visuales prueba una pantalla estrecha y otra de escritorio.
3. Ejecuta desde la raíz con Python 3 y Node 24 los comandos siguientes.

```sh
python -m unittest discover -s tests
node --test tests/*.mjs
node laboratorio/catalogo.ts
```

Si cambias el modelo o el catálogo, regenera el informe con `bash laboratorio/informe.sh` y explica cómo varían los resultados por competición. Comprueba que ningún pronóstico utilice datos posteriores al inicio del partido.

Tras añadir tus archivos al índice con Git, ejecuta `python docs/lenguajes.py` para actualizar la gráfica del README. Incluye el SVG resultante en tu propuesta.

## Enviar una propuesta

Describe el problema, el cambio y las pruebas en tu pull request. Deja fuera claves, archivos de configuración privados y bases de datos locales. Revisa el [código de conducta](CODE_OF_CONDUCT.md) antes de participar.
