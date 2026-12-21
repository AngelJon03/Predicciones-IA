<p align="center"><img src="docs/marca.svg" alt="Escudo de Cancha Lab" width="100"></p>
<h1 align="center">Cancha Lab</h1>
<p align="center">Fútbol en español · 18 competiciones varoniles y femeniles</p>
<p align="center"><a href="https://cancha-lab.saltycairn33.chatgpt.site/">Abrir Cancha Lab</a> · <a href="https://github.com/AngelJon03/Predicciones-IA/releases/latest">Descargas y novedades</a></p>

Consulta la jornada, compara pronósticos y sigue los partidos en vivo. El radar te ayuda a revisar momios antes del inicio. Las estimaciones pueden fallar y la cobertura depende de cada competición.

| Para empezar | Necesitas |
| --- | --- |
| [Windows](https://github.com/AngelJon03/Predicciones-IA/releases/latest/download/CanchaLab-Setup-x64.exe) | Windows 10 u 11 de 64 bits (x64). El instalador aún no tiene firma digital. |
| [Android](https://github.com/AngelJon03/Predicciones-IA/releases/latest/download/CanchaLab.apk) | Android 10 o posterior. Descarga la APK desde este repositorio. |
| [Web](https://cancha-lab.saltycairn33.chatgpt.site/) | Un navegador actualizado. |

Necesitas internet para consultar la jornada y recibir actualizaciones.

**Angel Alejandro Torales** · Este es mi primer proyecto en GitHub. Lo hice para disfrutar más cada jornada. Espero que te sirva para tus pronósticos y que lo disfrutes tanto como yo.

### Compilar desde la raíz

| Lenguaje | Función | Comando |
|---|---|---|
| Python | Referencia y pruebas | `python -m unittest discover -s tests` |
| Rust | Modelo WASM y biblioteca nativa | `sh core-rust/build.sh && python core-rust/paridad.py` |
| TypeScript | Interfaz web | `npx -p typescript@5.9.3 tsc -p web && node web/build.mjs` |
| Go | Actualizador de once ligas | `GOOS=windows GOARCH=amd64 go build -o actualizar.exe tools/actualizador-go/main.go` |
| Dart | [Cliente Flutter adicional](app-flutter/README.md) | `python app-flutter/build.py` |
| Kotlin | [Widget del APK principal](android-widget/README.md) | `python android/build.py` |

[Guía de entrega](tools/README.md) · Usa Node 24, Python 3.12 y el objetivo Rust `wasm32-unknown-unknown`. Cancha Lite para Android es una compilación de prueba independiente.
