<p align="center">
  <a href="https://cancha-lab.saltycairn33.chatgpt.site/"><img src="docs/cabecera.svg" width="100%" alt="Cancha Lab · Abrir la aplicación"></a>
</p>
<p align="center">
  <a href="https://github.com/AngelJon03/Predicciones-IA/releases/latest"><img src="https://img.shields.io/github/v/release/AngelJon03/Predicciones-IA?style=flat-square&label=Versi%C3%B3n&color=f43f5e" alt="Última versión"></a>
  <a href="https://github.com/AngelJon03/Predicciones-IA/actions/workflows/laboratorio.yml"><img src="https://img.shields.io/github/actions/workflow/status/AngelJon03/Predicciones-IA/laboratorio.yml?branch=main&style=flat-square&label=Laboratorio" alt="Estado del laboratorio"></a>
  <a href="https://github.com/AngelJon03/Predicciones-IA/graphs/contributors"><img src="https://img.shields.io/github/contributors/AngelJon03/Predicciones-IA?style=flat-square&label=Colaboradores&color=6366f1" alt="Colaboradores"></a>
</p>
<p align="center">Analiza la previa, sigue el partido en vivo y comprueba tus pronósticos al final.<br>18 competiciones de fútbol varonil y femenil en español.</p>
<p align="center">
  <a href="https://cancha-lab.saltycairn33.chatgpt.site/"><strong>Abrir la web</strong></a> ·
  <a href="https://github.com/AngelJon03/Predicciones-IA/releases/latest">Descargas</a> ·
  <a href="docs/GUIA.md">Guía</a> ·
  <a href="https://github.com/AngelJon03/Predicciones-IA/issues">Reportar un problema</a>
</p>

[![Inicio de Cancha Lab con el archivo de resultados de la Saudi Pro League](docs/inicio.jpg)](https://cancha-lab.saltycairn33.chatgpt.site/)

## Cómo empezar

| Plataforma | Acceso y requisitos |
| --- | --- |
| [Web](https://cancha-lab.saltycairn33.chatgpt.site/) | Abre la página desde un navegador actualizado. |
| [Windows · EXE](https://github.com/AngelJon03/Predicciones-IA/releases/latest/download/CanchaLab-Setup-x64.exe) | Ejecuta el instalador en Windows 10 u 11 x64. Aún no tiene firma digital. |
| [Android · APK](https://github.com/AngelJon03/Predicciones-IA/releases/latest/download/CanchaLab.apk) | Descarga la APK oficial en Android 10 o posterior. |

Necesitas internet para consultar la jornada y recibir actualizaciones. Las descargas **Lite** son experimentales.

## Sigue un partido

| Momento | Qué puedes consultar |
| --- | --- |
| Antes | Forma reciente, cara a cara, goles esperados y tres pronósticos razonados. |
| En vivo | Marcador, alineaciones, cambios, tarjetas y estadísticas según la cobertura. |
| Al terminar | Resultado y aciertos de los pronósticos registrados antes del inicio. |

Las probabilidades son estimaciones. Puedes [consultar el laboratorio](https://github.com/AngelJon03/Predicciones-IA/actions/workflows/laboratorio.yml) para comparar lo pronosticado con lo que ocurrió.

<details>
<summary><strong>Lenguajes y comandos de compilación</strong></summary>

![Distribución por tamaño de los archivos de código](docs/lenguajes.svg)

### Compilar desde la raíz

| Lenguaje | Función | Comando |
|---|---|---|
| Python | Referencia y pruebas | `python -m unittest discover -s tests` |
| C++17 | [Calibración histórica](laboratorio/calibracion/README.md) | `g++ -std=c++17 -O2 laboratorio/calibracion/calibrar.cpp -o calibrar && node evaluar_modelo.mjs --csv \| ./calibrar` |
| Rust | Modelo WASM y biblioteca nativa | `sh core-rust/build.sh && python core-rust/paridad.py` |
| TypeScript | Interfaz web | `npx -p typescript@5.9.3 tsc -p web && node web/build.mjs` |
| Go | Actualizador de once ligas | `GOOS=windows GOARCH=amd64 go build -o actualizar.exe tools/actualizador-go/main.go` |
| Dart | [Cliente Flutter adicional](app-flutter/README.md) | `python app-flutter/build.py` |
| Kotlin | [Widget del APK principal](android-widget/README.md) | `python android/build.py` |

[Guía de entrega](tools/README.md) · Usa Node 24, Python 3.12 y el objetivo Rust `wasm32-unknown-unknown`. Cancha Lite para Android es una compilación de prueba independiente.

[Mapa del código](docs/MAPA.md) · [Bitácora de cambios](docs/bitacora/) · [Guía para contribuir](CONTRIBUTING.md)

</details>

## Autoría y colaboradores

> Este es mi primer proyecto en GitHub. Creé Cancha Lab para disfrutar más cada jornada. Espero que te sirva para tus pronósticos y que lo disfrutes tanto como yo.
>
> **Angel Alejandro Torales** · [@AngelJon03](https://github.com/AngelJon03)

<a href="https://github.com/AngelJon03"><img src="https://avatars.githubusercontent.com/u/133186079?v=4&amp;s=100" width="48" alt="AngelJon03"></a>
<a href="https://github.com/codex"><img src="https://avatars.githubusercontent.com/u/267193182?v=4&amp;s=100" width="48" alt="Codex"></a>

[Ver contribuciones en GitHub](https://github.com/AngelJon03/Predicciones-IA/graphs/contributors) · [Código de conducta](CODE_OF_CONDUCT.md)
