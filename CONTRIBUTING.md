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

## Documentar cada entrega

Sigue [AGENTS.md](AGENTS.md). Crea una ficha fechada en [la bitácora](docs/bitacora/) con [esta plantilla](docs/PLANTILLA.md). Explica la finalidad, las funciones afectadas, las dependencias y cómo comprobar o revertir el cambio. Para una optimización registra la medición o reconoce si falta medir.

Mantén una línea por fuente en `docs/modulos.txt`, con ruta y descripción separadas por `|`. Tras añadir las fuentes al índice, ejecuta `python docs/mapa.py` y confirma también `docs/MAPA.md`. Después del commit ejecuta `python docs/mapa.py --check --base SHA_INICIAL`, reemplazando el último argumento por la revisión anterior a la tarea. GitHub Actions comprueba los envíos a main y las solicitudes de incorporación.

## Entrega manual a otra IA

Consulta la [guía de capturas](docs/ayuda/README.md). Documenta cada línea cambiada de lógica relevante en su contexto. Para notas específicas usa `docs/notas.txt` y revisa las huellas tras mover líneas. Mantén fuera del lector secretos y archivos privados. Tras regenerar el mapa ejecuta `python docs/lector.py` y `python docs/lector.py --check`. Incluye `docs/CanchaLab.html` en la entrega. Es una copia generada para lectura local y queda fuera de `dist/`.
