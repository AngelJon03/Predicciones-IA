<p align="center">
  <a href="https://cancha-lab.saltycairn33.chatgpt.site/"><img src="docs/cabecera.svg" width="100%" alt="Cancha Lab · Abrir la aplicación"></a>
</p>
<p align="center">
  <a href="https://github.com/AngelJon03/Predicciones-IA/releases/latest"><img src="https://img.shields.io/github/v/release/AngelJon03/Predicciones-IA?style=flat-square&label=Versi%C3%B3n&color=f43f5e" alt="Última versión"></a>
  <a href="https://github.com/AngelJon03/Predicciones-IA/actions/workflows/laboratorio.yml"><img src="https://img.shields.io/github/actions/workflow/status/AngelJon03/Predicciones-IA/laboratorio.yml?branch=main&style=flat-square&label=Laboratorio" alt="Estado del laboratorio"></a>
  <a href="https://github.com/AngelJon03/Predicciones-IA/graphs/contributors"><img src="https://img.shields.io/github/contributors/AngelJon03/Predicciones-IA?style=flat-square&label=Colaboradores&color=6366f1" alt="Colaboradores"></a>
</p>
<p align="center"><strong>Fútbol en español · 18 competiciones varoniles y femeniles</strong><br>
Compara la forma de los equipos, sigue la jornada y descubre qué pronósticos se cumplieron.</p>
<p align="center">
  <a href="https://cancha-lab.saltycairn33.chatgpt.site/"><strong>Abrir Cancha Lab</strong></a>　·　
  <a href="https://github.com/AngelJon03/Predicciones-IA/releases/latest">Descargas</a>　·　
  <a href="docs/GUIA.md">Guía de uso</a>　·　
  <a href="docs/MAPA.md">Código</a>　·　<a href="GEMINI.md">Continuar con Gemini</a>
</p>
<p align="center">Creado por <a href="https://github.com/AngelJon03"><strong>Angel Jon</strong></a> con la colaboración de ChatGPT y Codex de OpenAI.</p>

[![Captura real de la portada de Cancha Lab con resultados de la Saudi Pro League](docs/inicio.jpg)](https://cancha-lab.saltycairn33.chatgpt.site/)

## Elige tu plataforma

| Plataforma | Cómo empezar |
| --- | --- |
| [**Web**](https://cancha-lab.saltycairn33.chatgpt.site/) | Abre la página desde el celular o la computadora. Puedes empezar sin instalar nada. |
| [**Windows · EXE**](https://github.com/AngelJon03/Predicciones-IA/releases/latest/download/CanchaLab-Setup-x64.exe) | Windows 10 u 11 x64. El instalador abre una aplicación de escritorio. Requiere acceso a GitHub al iniciar para buscar actualizaciones obligatorias. El instalador aún no tiene firma digital. |
| [**Android · APK**](https://github.com/AngelJon03/Predicciones-IA/releases/latest/download/CanchaLab.apk) | Android 10 o posterior. Descarga la APK firmada desde este repositorio. Desde 5.13 toca **Actualizar** dentro de la app y confirma en Android. |

**En Windows usa CanchaLab-Setup-x64.exe.** El archivo `actualizar.exe` solo actualiza datos para desarrolladores. [Guía de descargas](docs/GUIA.md#qué-archivo-abrir-en-windows) · [Pruebas de Windows](https://github.com/AngelJon03/Predicciones-IA/actions/workflows/comprobar-windows.yml)

La jornada, los marcadores y el clima requieren internet. Las ediciones **Cancha Lite** son experimentales. Consulta los [requisitos completos](docs/GUIA.md) y las [notas de cada versión](https://github.com/AngelJon03/Predicciones-IA/releases).

## Del primer análisis al silbatazo final

![Ilustración de una futbolista que avanza hacia el balón bajo los reflectores de un estadio](docs/jornada.webp)

**01　Antes del partido**<br>
Abre **Pronósticos** y elige un encuentro. Consulta por separado los últimos cinco partidos de cada equipo y sus enfrentamientos directos disponibles. Revisa los goles esperados y los tres pronósticos razonados. En **Mi pronóstico** puedes guardar tu marcador y anotar por qué lo elegiste.

**02　Con el balón en juego**<br>
En **En vivo** sigue el marcador, las alineaciones, las sustituciones, las tarjetas y las estadísticas. Si falta un dato, revisa la hora de la última consulta y la cobertura del partido. Un dato ausente no equivale a cero.

**03　Después del partido**<br>
Vuelve a **Mis análisis** desde el mismo navegador. Contrasta tu lectura con el marcador final. Para evaluar al modelo, Cancha Lab usa los pronósticos registrados antes del saque inicial y los resultados verificables.

<details>
<summary><strong>Ver las 18 competiciones</strong></summary>

| Grupo | Competiciones |
| --- | --- |
| Europa · ligas varoniles | Premier League, LaLiga, Bundesliga, Serie A, Ligue 1, Eredivisie, Primeira Liga y Süper Lig |
| América y Asia · ligas varoniles | Liga MX, MLS, Brasileirão, Liga Profesional de Argentina y Saudi Pro League |
| UEFA · varonil | Champions League y Nations League |
| Femenil | Liga MX Femenil, UEFA Women's Champions League y Liga F |

</details>

## Cómo se calcula un pronóstico

![Ilustración de una maqueta táctica de estadio con fichas rojas y blancas y trayectorias de pase](docs/tactica.webp)

El modelo estima cuántos goles podría marcar cada equipo a partir de su rendimiento ofensivo y defensivo, la fuerza de sus rivales y la localía. Con una distribución de Poisson calcula la probabilidad de distintos marcadores y suma los que corresponden a cada resultado a 90 minutos.

| 1 · Gana el local | X · Empate | 2 · Gana la visita |
| :---: | :---: | :---: |
| 48 % | 27 % | 25 % |

En este **ejemplo ficticio**, el local es el favorito individual, pero hay un 52 % de probabilidad de que empate o pierda. El marcador exacto es todavía más incierto.

En **Comparar modelos** puedes ver qué cambia al incluir Elo, el ajuste de marcadores bajos de Dixon-Coles o el aprendizaje automático. La ficha también muestra contexto cuando está disponible. Por ejemplo, puedes revisar la continuidad del once sin que una rotación cambie automáticamente las probabilidades.

<details>
<summary><strong>Por qué la versión 4.0.0 conservó el modelo base</strong></summary>

Se entrenó el modelo experimental con 2,491 partidos de enero a junio de 2026. Los siguientes 2,414 se reservaron para probarlo. Los resultados de una jornada se incorporaron después de estimar todos sus partidos.

| Modelo | Aciertos 1X2 | Error Brier ↓ | Pérdida logarítmica ↓ |
| --- | ---: | ---: | ---: |
| Base oficial | 1,254 | **0.58443** | **0.98307** |
| Aprendizaje experimental | **1,256** | 0.58554 | 0.98457 |

Los aciertos solo cuentan si ganó la opción más probable. Las otras dos métricas también evalúan la confianza asignada a cada resultado. En ambas es mejor un valor menor. El modelo experimental acertó dos veces más, pero mejoró ambas métricas en solo 6 de 18 competiciones.

[Informe por competición](laboratorio/ml/resultados.md) · [Reproducir el experimento](laboratorio/ml/README.md) · [Pruebas automáticas](https://github.com/AngelJon03/Predicciones-IA/actions/workflows/laboratorio.yml)

</details>

### De dónde salen los datos

- **Histórico.** El [catálogo local](dist/data/) reúne resultados y estadísticas de distintas fuentes, entre ellas [Football-Data](https://www.football-data.co.uk/data.php). La [guía](docs/GUIA.md) detalla el alcance de cada fuente.
- **Jornada.** [ESPN](https://www.espn.com/soccer/) aporta calendarios, eventos y estadísticas. La disponibilidad de alineaciones, árbitros y momios varía según el torneo.
- **Clima.** [Open-Meteo](https://open-meteo.com/) permite consultar las condiciones de la sede cuando se conocen la ubicación y la hora.

## Ejecutar Cancha Lab en tu equipo

Para abrir la web local necesitas **Git y Python 3.10 o posterior**. La interfaz compilada ya está incluida en `dist/`.

```sh
git clone https://github.com/AngelJon03/Predicciones-IA.git
cd Predicciones-IA
python app.py --abrir --sin-cuotas
```

Si el navegador no se abre, visita [localhost:8080](http://127.0.0.1:8080). En Windows puedes sustituir `python` por `py`. El parámetro `--sin-cuotas` desactiva la recolección de momios. Para detener el servidor, pulsa **Ctrl+C** en la terminal.

## Explorar el código

| Quiero entender… | Dónde empezar |
| --- | --- |
| Cómo se sirve la página | [Servidor local](app.py) → [interfaz TypeScript](web/src/) → [web compilada](dist/) |
| Cómo se calcula el resultado | [Referencia Python](predicciones.py) → [núcleo Rust](core-rust/) → [comparador](dist/contraste.js) |
| Cómo se entrena y comprueba el modelo | [Laboratorio](laboratorio/ml/) → [pesos](dist/pesos-ml.js) → [pruebas](tests/) |
| Cómo se distribuye | [Windows](windows/) · [Android](android/) · [Automatizaciones de GitHub](.github/workflows/) |
| Cómo continuar con otra IA | [Skills del proyecto](.agents/skills/) · [Instrucciones](AGENTS.md) · [Prueba del buscador](laboratorio/revisar_buscador.py) |

<details>
<summary><strong>Lenguajes y comandos de compilación</strong></summary>

![Distribución por tamaño de los archivos de código](docs/lenguajes.svg)

### Compilar desde la raíz

| Lenguaje | Función | Comando |
|---|---|---|
| Python | Referencia y pruebas | `python -m unittest discover -s tests` |
| JavaScript | Comparador y pruebas del modelo | `node --test tests/*.mjs` |
| C++17 | [Calibración histórica](laboratorio/calibracion/README.md) | `g++ -std=c++17 -O2 laboratorio/calibracion/calibrar.cpp -o calibrar && node evaluar_modelo.mjs --csv \| ./calibrar` |
| Rust | Modelo WASM y biblioteca nativa | `sh core-rust/build.sh && python core-rust/paridad.py` |
| TypeScript | Interfaz web | `npx -p typescript@5.9.3 tsc -p web && node web/build.mjs` |
| Go | Actualizador de once ligas | `GOOS=windows GOARCH=amd64 go build -o actualizar.exe tools/actualizador-go/main.go` |
| Dart | [Cliente Flutter adicional](app-flutter/README.md) | `python app-flutter/build.py` |
| Kotlin | [Widget del APK principal](android-widget/README.md) | `python android/build.py` |

[Guía de entrega](tools/README.md) · Usa Node 24, Python 3.12 y el objetivo Rust `wasm32-unknown-unknown`. Cancha Lite para Android es una compilación de prueba independiente.

[Mapa del código](docs/MAPA.md) · [Bitácora de cambios](docs/bitacora/) · [Guía para contribuir](CONTRIBUTING.md)

</details>

¿Vas a retomar el proyecto? Consulta la [arquitectura](docs/CONTEXTO.md), el [mapa de archivos](docs/MAPA.md) y la [guía para trabajar con otra IA](docs/ayuda/README.md). Para leer el código sin conexión, descarga el [lector HTML](docs/CanchaLab.html) desde **Download raw file** y ábrelo en tu navegador.

## Autoría y comunidad

> Cancha Lab es mi primer proyecto en GitHub. Me gusta entender cómo llega cada equipo antes de hacer un pronóstico. Quise juntar en un solo lugar los datos que yo buscaba por separado y poder volver después para ver dónde acerté y dónde me equivoqué. Espero que disfrutes la jornada y que te sirva para sacar tus propias conclusiones.
>
> **Angel Jon** · [@AngelJon03](https://github.com/AngelJon03)

**Angel Jon** creó el proyecto, definió las funciones y dirige su evolución. **ChatGPT y Codex de OpenAI** colaboraron en la programación, las pruebas y la documentación. Las ilustraciones del estadio y la maqueta táctica se generaron con IA. La imagen inicial de la aplicación es una captura real.

El código es público y puedes consultarlo en GitHub. El repositorio todavía no tiene una licencia general de código abierto. Para redistribuirlo o reutilizarlo fuera de los permisos aplicables, consulta al autor. Los datos, escudos, fotografías y componentes de terceros conservan sus propios derechos y condiciones.

[Reportar un error](https://github.com/AngelJon03/Predicciones-IA/issues/new) · [Proponer una mejora](CONTRIBUTING.md) · [Contribuciones](https://github.com/AngelJon03/Predicciones-IA/graphs/contributors) · [Código de conducta](CODE_OF_CONDUCT.md)
