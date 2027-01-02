# Cancha Lab ⚽

**Pronósticos, marcadores y análisis de fútbol en español.** Compara equipos de 18 competiciones varoniles y femeniles, sigue la jornada y consulta cómo rindió el modelo en cada liga.

[![Versión de Windows](https://img.shields.io/github/v/release/AngelJon03/Predicciones-IA?label=Windows%20x64&color=ff5263)](https://github.com/AngelJon03/Predicciones-IA/releases/latest)
[![Pruebas del laboratorio](https://github.com/AngelJon03/Predicciones-IA/actions/workflows/laboratorio.yml/badge.svg)](https://github.com/AngelJon03/Predicciones-IA/actions/workflows/laboratorio.yml)
[![Instalador](https://github.com/AngelJon03/Predicciones-IA/actions/workflows/windows.yml/badge.svg)](https://github.com/AngelJon03/Predicciones-IA/actions/workflows/windows.yml)

**[Abrir Cancha Lab ↗](https://cancha-lab.saltycairn33.chatgpt.site/)** · **[Descargar para Windows](https://github.com/AngelJon03/Predicciones-IA/releases/latest/download/CanchaLab-Setup-x64.exe)** · **[Descargar Android](https://github.com/AngelJon03/Predicciones-IA/releases/latest/download/CanchaLab.apk)** · [Todas las versiones](https://github.com/AngelJon03/Predicciones-IA/releases)

**Para continuar el desarrollo** · [Guía para personas e IA](../AGENTS.md) · [Arquitectura](../docs/CONTEXTO.md) · [Mapa del código](../docs/MAPA.md) · [Bitácora](../docs/bitacora/)

## ¿Quieres continuar con Gemini u otra IA?

Abre [la guía para trabajar con capturas](../docs/ayuda/README.md) o [descarga el lector de código](../docs/CanchaLab.html) con la flecha **Download raw file**. Ábrelo en tu navegador, elige la pantalla y pulsa **Preparar consulta**. Copia el fragmento revisado y adjunta tu captura. Funciona sin Codex ni clave de API. Las notas de autor y las pistas automáticas se distinguen en cada línea.

![Portada de Cancha Lab con los resultados recientes de la Liga MX](../docs/portada.png)

## 3.0.0 · Qué tan parejo está el pronóstico

En el análisis previo, la tarjeta muestra las dos opciones más altas y cuántos partidos usa el motor de cada equipo. Si el local tiene 40 % y el empate 38 %, la ventaja es **2 puntos porcentuales**. Es una comparación entre opciones, no una medida de certeza. La entrada manual se identifica aparte.

El nuevo perfil reduce en 25 % el impacto inmediato de un partido sobre las fuerzas de ataque y defensa. Retiene 99.7 % del nivel previo en cada actualización en vez de 98.4 %. El efecto de la inactividad reduce el peso a la mitad en 720 días, frente a 540. Un resultado atípico influye menos. Un cambio real de forma también puede tardar más en reflejarse.

### Comparación histórica con 2.9.0

Elegimos el menor error logarítmico entre 30 variantes y el control con 5,182 partidos de 2025. Ese año también intervino en los coeficientes anteriores y sirve para seleccionar. Mantuvimos fijos esos coeficientes y comparamos después 4,905 encuentros de 2026 hasta el 4 de diciembre. Ambos modelos vieron los mismos partidos anteriores a cada fecha. Es una evaluación retrospectiva, no una prueba en partidos futuros.

| Medida | 2.9.0 | 3.0.0 |
|---|---:|---:|
| Local, empate o visita | 2,563 (52.25 %) | 2,566 (52.31 %) |
| Marcador exacto | 586 (11.95 %) | 566 (11.54 %) |
| Pérdida logarítmica 1X2 | 0.98969 | 0.98693 |
| Brier 1X2 | 0.58992 | 0.58793 |
| Brier de más de 2.5 | 0.23829 | 0.23820 |
| Brier de ambos anotan | 0.24462 | 0.24434 |

Menor error es mejor. La pérdida logarítmica bajó en 15 competiciones y subió en MLS, Nations League y Liga MX Femenil. Se priorizó el resultado 1X2. La mejora es pequeña y hubo 20 aciertos menos de marcador exacto. No se midieron beneficios de apuestas. Para reproducirlo ejecuta `node laboratorio/seleccionar.mjs` y `node evaluar_modelo.mjs` con Node 24.

## ¿Habrá otro gol?

En **En vivo**, debajo del comparador, consulta la probabilidad de al menos un gol adicional del local, de la visita o de cualquiera de los dos. Compara los próximos diez minutos de juego con el tiempo restante hasta el 90. A partir del minuto 80 solo aparece el plazo restante. En el descanso se calcula desde el 45.

Las columnas no se suman porque ambos equipos podrían marcar. «Alguno» cuenta esa posibilidad una sola vez. Las cifras usan las tasas previas a ritmo constante. No incorporan expulsiones, cambios tácticos, tiempo añadido ni prórroga. El cálculo requiere un marcador y un reloj válidos o un descanso confirmado.

## ¿Qué pasa si marca ahora? · 2.8.0

En **En vivo**, bajo los marcadores probables, compara el resultado actual con dos hipótesis al mismo minuto. Una fila añade un gol al local y otra al visitante. Las columnas muestran quién ganaría o si empatarían al minuto 90. El fondo destaca la probabilidad mayor de cada fila, incluidos empates por redondeo.

Si van 1–0, las filas simulan 2–0 y 1–1. Las tres estimaciones conservan el ritmo previo y el tiempo restante. No estiman cuándo ocurrirá un gol ni generan avisos o aciertos. Los porcentajes son enteros redondeados. Un 0 % puede representar una probabilidad pequeña.

## Marcadores probables en vivo · 2.7.0

En **En vivo**, debajo de «Próximo gol», verás hasta tres marcadores posibles al minuto 90, en orden local–visitante. Cada porcentaje corresponde a un marcador exacto. Pueden sumar menos del 100 % porque hay otros resultados posibles.

**Ambos anotan** y **Más de 2.5 goles** cuentan todo el partido, incluidos los goles que ya se marcaron. «Ya ocurrió» refleja el marcador recibido y puede cambiar si se corrige un gol. El balance definitivo se evalúa aparte al terminar. La proyección conserva el ritmo del pronóstico previo, sin ajuste por expulsiones ni tiempo añadido.

## Próximo gol en vivo

En **En vivo**, busca la proyección a 90 minutos. En Windows abre la ficha del partido. Las tres opciones del próximo gol suman 100 %. «Sin más goles» significa que el marcador se mantiene hasta el minuto 90. «Dos o más goles adicionales» solo cuenta lo que queda por jugar.

El cálculo usa los goles esperados antes del partido y el tiempo restante con un modelo de Poisson de ritmo constante. No incorpora expulsiones, cambios tácticos, tiempo añadido ni prórroga. Se oculta si faltan datos esenciales. Las ligas sin actividad se consultan con menos frecuencia. Pulsa **Actualizar** para renovar la jornada al momento.

## Un mensaje de Angel Alejandro Torales

¡Hola! Soy **Angel Alejandro Torales**, autor de Cancha Lab. Este es mi primer repositorio en GitHub. Empecé con una idea sencilla. Cuando veo un partido, me gusta comparar lo que espero que pase con lo que dicen los números. Quería tener a la mano el historial, los goles esperados y el marcador en vivo, incluso desde el celular.

Fui armando el proyecto paso a paso con ayuda de Codex. Todavía tiene cosas por mejorar, pero ya es funcional y quiero seguir aprendiendo para crear más proyectos. Si algo te falla o se te ocurre cómo mejorarlo, [cuéntamelo en GitHub](https://github.com/AngelJon03/Predicciones-IA/issues).

¡Espero que lo disfruten y que les sirva mucho para sus pronósticos!

**Angel Alejandro Torales** · [@AngelJon03](https://github.com/AngelJon03)

## Android

Para Android 10 o superior con Android System WebView actualizado. Abre la APK en el teléfono. El simulador y el catálogo vienen incluidos. La jornada, las actualizaciones y el clima necesitan internet. [Instalación, limitaciones y guía para compilar tu propia APK](../android/README.md).

## Requisitos para usar el instalador de Windows

| Necesitas | Para qué |
| --- | --- |
| Windows 10 u 11 de 64 bits (x64) | Ejecutar `CanchaLab-Setup-x64.exe` e instalar la aplicación en tu perfil de usuario. |
| Pantalla de 1024 × 768 o superior recomendada | Ventana propia de Windows con Python y Tk. |
| Internet y acceso a GitHub al iniciar | Comprobar la versión y descargar las actualizaciones obligatorias. La jornada, el clima y los datos en vivo también necesitan conexión. |
| Permiso de escritura en tu perfil | Instalar la aplicación y guardar favoritos en CanchaLab/favoritos.json. |

**Python viene incluido.** Para usar los pronósticos básicos puedes prescindir de Git, Node.js, una cuenta de ChatGPT y claves de IA. En celular, Mac o Linux puedes [abrir la web](https://cancha-lab.saltycairn33.chatgpt.site/) directamente.

1. Descarga **CanchaLab-Setup-x64.exe** y **SHA256SUMS.txt** de la [misma versión](https://github.com/AngelJon03/Predicciones-IA/releases/latest). El instalador aún no tiene firma digital. [Cómo verificar la descarga](../laboratorio/README.md).
2. Ejecuta el instalador y abre **Cancha Lab** desde el escritorio. Si hay una actualización, acepta instalarla para continuar.
3. Cierra la ventana para salir. El ejecutable no abre puertos, consola ni navegador.

## Primeros pasos

| En el menú | Qué encontrarás |
| --- | --- |
| **Pronósticos** | Filtra por fecha, equipo o favoritos. Abre un partido de hoy, en juego o de los próximos cinco días. |
| **En vivo** | Sigue el marcador, los cambios y las revisiones del VAR cuando la fuente los publique. |
| **Rendimiento por liga** | Consulta los aciertos y el error histórico de cada competición. |
| **Mis análisis** | Recupera los cruces que guardaste en ese navegador. |

Marca equipos con **☆ Seguir** en **En vivo** para activar el filtro de favoritos. Cada navegador guarda su propia selección.

## Momento del partido

En **En vivo**, cada partido en juego muestra la última acción identificada, hasta seis jugadas y la posesión acumulada si ESPN la publica. El punto señala la posición aproximada de esa acción en una cancha orientada con el local hacia la derecha. Desaparece cuando faltan coordenadas, se interrumpe la actualización o llega el descanso. El relato puede tener retraso.

Las barras cuentan tiros y córners por tramos de cinco minutos del relato disponible, con el descuento en el último tramo del periodo. Un tiro al poste o un tiro con coordenadas en la zona del área rival se etiqueta como ataque peligroso estimado. El panel comparte las consultas del VAR y no modifica los pronósticos.

## Ver un partido

En **En vivo** o **Próximos partidos**, abre **Ver partido · TV y video** bajo el marcador. Elige TV Azteca o Azteca Deportes Network para abrir su página dentro del panel. Son señales generales y su programación o disponibilidad puede variar. Pulsa **Fijar video** para mantener el recuadro a la vista mientras lees las estadísticas.

En **Consultar otras opciones fuera de Cancha Lab**, para Liga MX y Liga MX Femenil la aplicación consulta la [cartelera pública de ViX](https://vix.com/es-es/deportes) al abrir el apartado. Busca la misma competición, los dos equipos en el mismo orden y una hora de inicio a menos de 16 minutos del horario de ESPN. Una coincidencia única con ficha mexicana permite abrir ViX. La disponibilidad depende del país y de los derechos. La cartelera no es una API garantizada y puede cambiar de formato.

Si la liga o el club publica un directo en YouTube, pega el enlace y pulsa **Ver aquí**. El reproductor solo se carga con esa acción. Si el titular restringe la reproducción externa, usa **Abrir en YouTube**.

## Cómo se hizo

Python prepara el historial de las ligas. El navegador combina los datos de ataque, defensa, localía y forma reciente para estimar cuántos goles puede marcar cada equipo. Con una distribución de Poisson calcula las probabilidades de distintos marcadores y las suma para obtener victoria local, empate o victoria visitante. El resultado es una estimación a 90 minutos y puede fallar.

La web y el programa de Windows consultan ESPN y Open-Meteo. El servidor opcional desde código fuente permite registrar el historial de momios en SQLite.

## Lenguajes y código fuente

| Lenguaje o tecnología | Qué hace en Cancha Lab |
| --- | --- |
| [Python](../predicciones.py) | Modelo estadístico, preparación de datos y [servidor local](../app.py). |
| [Java](../android/src/Cancha.java) | Aplicación Android, navegación, calendario y comprobación de versiones. |
| [JavaScript](../dist/app.js) | Navegación, pronósticos y actualizaciones del partido. |
| [HTML](../dist/index.html) | Estructura de las vistas y formularios. |
| [CSS](../dist/estilos.css) | Diseño adaptable, temas de color y animaciones. |
| [SQL](../laboratorio/momios.sql) | Consultas sobre el historial de momios en SQLite. |
| [Go](../laboratorio/jornada.go) | Diagnóstico de la conexión con las jornadas de ESPN. |
| [TypeScript](../laboratorio/catalogo.ts) | Validación de fechas, equipos y duplicados del catálogo. |
| [Rust](../laboratorio/verificar.rs) | Comprobación independiente de las probabilidades del modelo. |
| [R](../laboratorio/rendimiento.R) | Evaluación histórica del error por competición. |
| [Bash](../laboratorio/informe.sh) | Generación del informe de rendimiento. |
| [PowerShell](../laboratorio/Verificar-Instalador.ps1) | Verificación de la suma SHA-256 del instalador. |
| [Batch](../Iniciar%20Cancha%20Lab.bat) | Arranque desde el código fuente en Windows. |
| [NSIS](../windows/setup.nsi) | Instalador, accesos directos y desinstalador. |

También se usan [YAML para GitHub Actions](../.github/workflows/), [JSON para los catálogos](../dist/data/) y CSV para intercambiar resultados.

![Distribución del código de Cancha Lab por lenguaje](../docs/lenguajes.svg)

Porcentaje de bytes de los archivos de código versionados, incluidas las pruebas. Se excluyen los archivos marcados como generados. [Cómo se calcula](../docs/lenguajes.py) · [Herramientas del laboratorio](../laboratorio/)

## Guía del proyecto

<details>
<summary><strong>Ver instalación, fuentes, funcionamiento del modelo y pruebas históricas</strong></summary>

Un panel de fútbol en español para estudiar un cruce antes del partido. Elige dos equipos de una de las dieciocho competiciones, compara su rendimiento en casa y fuera y prueba qué cambiaría con otra alineación. Usa resultados históricos de liga y funciona sin claves de API.

**Aplicación** · Python, JavaScript, HTML, CSS y SQLite

**Windows** · Python, Tk, Pillow, JavaScript sobre Node.js, PyInstaller y NSIS

**[Laboratorio opcional](../laboratorio/)** · Rust, Go, TypeScript, R, SQL y PowerShell

## Menú → Rendimiento por liga

Compara los aciertos de las 18 competiciones o abre **Rendimiento de la liga** al pie de un pronóstico. Rust revisa las probabilidades históricas y R calcula los errores. TypeScript valida los catálogos y genera el JSON que consume la página. Ejecuta `bash laboratorio/informe.sh` tras cambiar los datos o el modelo. El flujo de GitHub comprueba que el informe esté actualizado.

El servidor opcional desde código fuente incluye la consulta de ESPN bajo demanda en Go y un resumen de momios locales con SQL. El recuento de ESPN refleja la jornada predeterminada del proveedor, puede incluir otras fases y se reutiliza hasta 60 segundos. Para habilitarlo desde el código fuente compila `go build -o jornada laboratorio/jornada.go` (usa jornada.exe en Windows). PowerShell valida el hash del instalador en la publicación.

## Windows 10 y 11 x64

Desde v2.2.0 el acceso directo abre una ventana nativa. El instalador incluye Python y Node.js para ejecutar el mismo cálculo estadístico de la web mediante un proceso local que recibe JSON. No necesita HTML, WebView ni un servidor local. Requiere internet por Wi-Fi o cable al iniciar para comprobar en GitHub si hay una actualización obligatoria. Si la hay, acepta la instalación o sal. Si falla la consulta, reintenta o sal.

Incluye agenda, pronósticos, simulador, marcadores, resultados, cotejo de pronósticos registrados, guardados y tres colores. El clima, los momios, los onces y las estadísticas dependen de la cobertura de cada partido. Los guardados siguen la ventana de la agenda y no se sincronizan con la web. La cancha gráfica, las fotos y la serie de cuotas de SQLite siguen en la interfaz web o en el servidor opcional. Los datos anteriores permanecen en el perfil.

Para compilar usa Windows x64 con Python 3.12, Node 24 y NSIS. Instala Pillow y PyInstaller, define CANCHA_VERSION con la etiqueta y ejecuta desde la raíz `python windows/prueba.py` y `python windows/build.py`.

### Publicar una versión común

1. Sube la versión de Android (versionCode y versionName) y la de packages/modelo/package.json. Crea un borrador vX.Y.Z.
2. En Actions ejecuta **Instalador de Windows** para esa etiqueta y **APK de Android** desde el mismo código. Sigue la [guía de firma](../android/README.md). Adjunta la APK con **Adjuntar APK firmada**. Elimina el archivo temporal preparacion.zip del borrador.
3. Ejecuta **Motor en GitHub Packages** y **Publicar Windows y Android juntos**. Este último exige los dos binarios, sus dos sumas SHA-256 y la firma y versión de Android. Evita publicar manualmente desde la pantalla de borradores porque omite estas comprobaciones.

[GitHub Packages](https://github.com/AngelJon03/Predicciones-IA/packages) distribuye el motor JavaScript `@angeljon03/cancha-lab` para desarrolladores con acceso al registro npm de GitHub. Los usuarios de la aplicación solo necesitan Releases.

## Ejecutarlo desde el código fuente

1. Descarga el [ZIP del proyecto](https://github.com/AngelJon03/Predicciones-IA/archive/refs/heads/main.zip) y extrae la carpeta completa.
2. Instala [Python 3.10 o posterior](https://www.python.org/downloads/). El servidor utiliza la biblioteca estándar.
3. En Windows, abre **Iniciar Cancha Lab.bat** con doble clic. En macOS o Linux ejecuta `python3 app.py --abrir` en la carpeta extraída.
4. Guarda [Cancha Lab local](http://127.0.0.1:8080/) en favoritos. Mantén la terminal abierta y el equipo despierto para recolectar cuotas. Pulsa Ctrl+C para detener el servidor. Después de reiniciar el equipo, vuelve a abrir el programa.

### Historial de momios

El servidor consulta ESPN al iniciar y cada cinco minutos para partidos de los próximos cinco días. Guarda cambios en `CanchaLab/cuotas.sqlite3` dentro de tu carpeta de usuario. Durante las dos horas previas comprueba también si ESPN confirma explícitamente los dos onces. La marca indica cuándo el programa detectó la confirmación. En **Pronósticos → Resumen → Movimiento de momios** puedes consultar las observaciones. Para respaldarlas, detén el servidor y copia el archivo SQLite. Al actualizar el proyecto, el servidor seguirá leyendo esa misma carpeta. Con `python app.py --sin-cuotas` puedes consultar el archivo sin activar la recolección.

Los datos históricos incluidos permiten hacer cálculos locales. Las cuotas, los marcadores, las alineaciones, el clima y algunas fotos requieren internet y dependen de las fuentes externas. ESPN ofrece cobertura variable de ganador, empate y total de goles. Las capturas de PLAYDOIT y los análisis guardados pertenecen al navegador y a la dirección donde se crearon. Los datos de la página pública no se trasladan automáticamente. Gemini es opcional. El panel y el recolector funcionan sin suscripción a ChatGPT ni claves.

## Abrir el panel en Codespaces

En GitHub, pulsa **Code → Codespaces → Create codespace on main**. Cuando se abra la terminal ejecuta:

```sh
python app.py --host 0.0.0.0
```

En la pestaña **Ports / Puertos**, abre el **8080** con el icono del navegador. Si lo ejecutas en tu computadora, descarga el ZIP del proyecto, descomprímelo y, dentro de la carpeta, ejecuta `python app.py`. Abre <http://127.0.0.1:8080>. Necesitas Python 3.10 o posterior. En Windows también puedes usar `py app.py`.

## Tu primer análisis

1. En **Pronósticos**, elige un encuentro y pulsa **Ver pronóstico**. Para crear un cruce hipotético usa **Simular partido**.
2. En **Resumen**, observa las probabilidades a 90 minutos y el marcador individual más probable. **Estadísticas** incluye la muestra de goles, más de 2.5 goles y ambos marcan. **Cara a cara** muestra los últimos cruces de liga.
3. Abre **Consultar en SofaScore** para revisar el contexto. En **Ajustar escenario** puedes simular rotaciones, necesidad de atacar o proteger el resultado, y sede neutral. También puedes introducir los totales que consultaste y el enlace del encuentro.
4. Abre **¿Cómo se calcula?** para ver cómo se traducen los goles estimados en probabilidades del cruce actual.
5. Pulsa **Guardar** para conservar los ajustes en **Mis análisis** en ese navegador. Cada cruce admite un escenario guardado. **Actualizar** lo reemplaza con los ajustes actuales.

## Procedencia y vigencia

El catálogo incluye Premier League, LaLiga, Bundesliga, Serie A de Italia, Ligue 1, Brasileirão, Liga Profesional de Fútbol de Argentina, Eredivisie, Primeira Liga, Liga MX (Apertura) y MLS. Cada competición muestra la fecha del último resultado incluido. Los equipos seleccionables son los de la temporada más reciente disponible.

Para México se incluyen los torneos de Apertura dentro de la ventana histórica y sus partidos de fase final. La fuente reúne Apertura y Clausura en una temporada; se seleccionan los resultados del primer año de esa temporada. [Consultar el Apertura en SofaScore](https://www.sofascore.com/es/football/tournament/mexico/liga-mx-apertura/11621#id:96191).

Los marcadores del catálogo original y las estadísticas de ocasiones disponibles proceden de [Football-Data.co.uk](https://www.football-data.co.uk/data.php) y de sus [ligas adicionales](https://www.football-data.co.uk/all_new_data.php). El histórico prepartido se actualiza por separado de los marcadores en vivo. Los enlaces de SofaScore son referencias de consulta manual. Las alineaciones y la motivación son supuestos del escenario. Esta versión no utiliza Gemini.

Para actualizar el catálogo, ejecuta `python actualizar_datos.py`. El programa consulta las once ligas y reemplaza el archivo de datos cuando todas han terminado. Por defecto toma los resultados hasta ayer. También acepta un corte explícito, por ejemplo `python actualizar_datos.py --hasta 2026-11-27`. Publica el archivo actualizado para reflejar los cambios en otra instalación.

## Cómo calcula el pronóstico

El modo automático mantiene un valor de ataque y otro de defensa para cada equipo en su competición. Usa el promedio observado de goles en casa y fuera. Después de cada encuentro compara lo que se generó con lo esperado ante ese rival. Las actuaciones recientes pesan más y el efecto de una goleada individual tiene un límite. Un equipo sin historial parte del promedio. En sede neutral se utiliza una media común para ambos lados.

Cuando el proveedor publica los goles esperados (xG), el indicador de ataque combina 55 % de xG y 45 % de goles. Si solo hay tiros a puerta, combina 35 % de tiros a puerta convertidos a goles y 65 % de goles. Esa conversión se aprende con los encuentros previos de la competición. Con ambas estadísticas ausentes se usan los goles observados. Los huecos no se cuentan como ceros. Las dos tasas resultantes alimentan el mismo cálculo de Poisson para el ganador a 90 minutos, los goles por equipo y el marcador probable.

**Qué se juega cada equipo** consulta el calendario de los próximos 21 días y la tabla actual de ESPN. Muestra posición, puntos, partidos jugados y, si la tabla identifica zonas, la distancia al equipo más cercano en una zona superior. En una vuelta busca la ida finalizada entre los mismos primeros equipos, en la misma fase y edición. El panel calcula la probabilidad de igualar el global o terminar por delante tras 90 minutos. La clasificación posterior puede depender del reglamento. La posición en la tabla y la necesidad de ganar se muestran como contexto. El usuario puede simular un cambio de planteamiento o de alineación. Los ajustes manuales no se incluyeron en la prueba del modelo automático.

Para el cruce seleccionado, los finales recientes de ESPN pueden complementar el archivo en el navegador. Deben aparecer ambos equipos del catálogo, tener marcador de tiempo reglamentario y ser posteriores al corte del archivo. Se excluyen la fecha del encuentro pronosticado, duplicados, prórrogas y penales. Las peticiones se comparten entre cruces de la misma competición durante cinco minutos. Si ESPN falla, el pronóstico sigue disponible con los datos del archivo. La pestaña histórica conserva su propio corte.

### Forma reciente y validación cronológica

El modelo estima los goles de cada lado según su ataque y la defensa contraria. A partir de la versión 2.0 también considera cómo defiende ese equipo y el ataque que suele generar su rival. La corrección está limitada a ±0.45 en escala logarítmica. El cálculo se hace en el navegador y funciona sin claves de IA.

**Forma reciente** compara la opción de victoria actual con una simulación en la que solo ese equipo vuelve al nivel previo a sus últimos cinco partidos. Conserva el rival, la sede y las medias actuales de la competición. Los puntos porcentuales de ambos equipos son comparaciones separadas. La simulación describe la evolución del modelo, no prueba causalidad.

### Antecedente histórico de 1.9.1 a 2.0.0

Para elegir la corrección se entrenó con partidos anteriores a 2025 y se compararon variantes en 2025. Dar un peso adicional a bloques de cinco partidos no mejoró la pérdida logarítmica frente a usar las cuatro fuerzas que ya se actualizan después de cada partido. La variante elegida se volvió a ajustar hasta el 31 de diciembre de 2025. El laboratorio usa Node 24, Python, NumPy y SciPy. Ejecuta `python laboratorio/ajustar_forma.py` para reproducir los coeficientes.

Se compararon ambas versiones en 4,905 partidos de 2026 de 18 competiciones, con distintos cortes hasta el 4 de diciembre. Para cada jornada se predicen todos los encuentros antes de incorporar los resultados del día. Los coeficientes se mantienen fijos. Las fuerzas se actualizan con cada jornada terminada. La simulación usa el archivo, sin tablas actuales ni escenarios manuales. Algunos catálogos incluyen preferentemente a participantes actuales, lo que limita la representatividad del historial.

| Medida | 1.9.1 | 2.0.0 |
| --- | ---: | ---: |
| Resultado más probable | 51.87 % | 52.25 % |
| Marcador exacto | 11.91 % | 11.95 % |
| Pérdida logarítmica 1X2 | 0.99624 | 0.98969 |
| Brier de local/empate/visita | 0.59415 | 0.58992 |
| Brier de más de 2.5 goles | 0.23983 | 0.23829 |
| Brier de ambos anotan | 0.24548 | 0.24462 |

Un valor menor es mejor en las métricas de error. La pérdida logarítmica bajó en 15 de las 18 competiciones. Subió en Brasil, MLS y Liga MX varonil. En esta última se acertaron 63 de 157 resultados frente a 64 anteriormente. La diferencia global es pequeña y puede variar en partidos futuros. El evaluador actual compara 2.9.0 con 3.0.0.

El modo **Editar estadísticas de la muestra** mantiene el cálculo anterior con los totales introducidos, forma e historial directo, para poder reproducir los escenarios guardados. Los córners y las tarjetas conservan su estimador de frecuencias.

La web incluye una copia compilada del mismo modelo con Transcrypt 3.9.5. La estimación de fuerzas se ajusta en `dist/fuerzas.js`. Para modificar la distribución de marcadores en Python, regenera la versión web con estos comandos.

```sh
python -m pip install transcrypt==3.9.5
python -m transcrypt -b -n -od dist/modelo predicciones.py
```

La interfaz está en `dist/index.html`, `dist/estilos.css` y `dist/app.js`. El cálculo cronológico de ataque y defensa está en `dist/fuerzas.js`, la integración de escenarios en `dist/partidos.js` y la lectura de calendarios y tablas en `dist/contexto.js`.

Los escudos se sirven desde el propio sitio. Cada escudo del catálogo cuenta con una versión de 500 px o un original vectorial. Para los escudos WebP, el navegador elige entre el original y una versión de 192 px según el tamaño y la densidad de la pantalla. Si falla un archivo se muestra el aviso **Sin escudo**. El catálogo asocia cada nombre de equipo con su archivo en `dist/assets/escudos/`. Al actualizar, los equipos que conservan su escudo no requieren descargas. Para un alta ambigua, identifica el club, guarda su imagen y añade la relación en `escudos` de su liga antes de repetir la actualización.

## Recursos visuales

[Fotografía de estadio en Unsplash](https://images.unsplash.com/photo-1522778119026-d647f0596c20), escudos identificativos distribuidos por [ESPN](https://www.espn.com/soccer/teams) y [escudo vectorial del Racing Club de Strasbourg Alsace](https://www.rcstrasbourgalsace.fr/wp-content/uploads/2019/06/Racing_Club_de_Strasbourg_Alsace_RC_Strasbourg_-_RCS_-_RCSA_logo_officiel.svg), banderas de [Flagcdn](https://flagcdn.com/) y familias Barlow y Barlow Condensed de [Google Fonts](https://fonts.google.com/). Los avisos de las tipografías y del runtime se incluyen con los recursos.

## Cantidades y partidos en vivo

En **Resumen**, elige un mínimo de goles (totales, local o visitante), córners, amarillas o rojas. Se muestra la media y la probabilidad de igualar o superar el mínimo. Verde indica 70 % o más; rojo, menos de 70 %. Las probabilidades de goles se evaluaron en la comparación histórica anterior. Para córners y tarjetas se publican frecuencias suavizadas, sin una prueba de calibración equivalente.

Los goles usan las distribuciones del mismo modelo de Poisson que el ganador. Para córners y tarjetas se usan los últimos ocho partidos con datos del local en casa y del visitante fuera (cualquier sede en campo neutral), sin duplicar cruces. Se necesitan tres partidos por equipo y seis partidos distintos como mínimo. La estimación es (aciertos + 1) / (partidos + 2). Una estadística ausente no cuenta como cero. Para actualizar la muestra después del catálogo ejecuta `python actualizar_estadisticas.py`. Las siete ligas europeas usan Football-Data.co.uk. Para las cuatro americanas se reúnen fichas de ESPN de hasta los últimos seis partidos por sede y equipo, con solo finales de tiempo reglamentario y Apertura para México.

**En vivo** consulta los marcadores de ESPN al abrir la vista y cada minuto mientras está visible. Permite buscar equipos, filtrar por liga y ver la jornada local. Abre **Estadísticas del partido** para los datos disponibles por equipo. Las previsiones prepartido se mantienen independientes del marcador en curso. El proveedor puede tener demoras o cobertura parcial. [Disponibilidad de API de SofaScore](https://sofascore.helpscoutdocs.com/article/129-sports-data-api-availability).

### Revisar aciertos y fallos

En **Pronósticos → Finalizados** se muestran los encuentros cerrados de los últimos siete días disponibles en ESPN. La ficha de **En vivo** también muestra el balance al terminar. Verde indica un acierto, rojo un fallo y gris un dato sin verificar. Se evalúan por separado el resultado a 90 minutos, más o menos de 2.5 goles, ambos anotan, marcador exacto, si marca cada equipo y, con datos suficientes, 8 o más córners, 3 o más amarillas y al menos una roja, o sus alternativas. Abre el detalle para consultar las estadísticas adicionales. Una elección al 50 % sin favorito o un empate por el máximo en 1X2 se omite.

Se usa el primer pronóstico automático de la cartelera para ese evento, horario y equipos. El [registro público](https://github.com/AngelJon03/Predicciones-IA/tree/pronosticos-publicos) se alimenta cada seis horas mediante [GitHub Actions](../.github/workflows/pronosticos.yml). El navegador conserva una copia local de respaldo de los mercados de goles y resultado. El análisis ampliado puede incluir datos posteriores a esa primera previsión. Los ajustes personales no se publican ni se puntúan aquí.

Las ejecuciones programadas pueden retrasarse o interrumpirse. Sin un registro previo al inicio, el partido no se puntúa. Tampoco se atribuyen aciertos a partir de un marcador con prórroga o penales sin resultado reglamentario confirmado. La suma por partido cuenta solo predicciones verificadas, que pueden estar relacionadas entre sí. Es independiente del informe de rendimiento histórico por competición.

### Del pronóstico al marcador

**Pronósticos** muestra los encuentros en juego y los programados para hoy y los cinco días siguientes según la zona horaria del dispositivo. Filtra por fecha, competición o equipo. La agenda consulta ESPN cada minuto mientras está visible. Los cruces sin correspondencia en el catálogo no reciben porcentajes.

Cada tarjeta usa el histórico local para estimar el resultado a 90 minutos. **Ver pronóstico** abre el análisis con la localía del calendario y puede incorporar resultados recientes. El marcador en curso no modifica las probabilidades previas. **En vivo** abre el seguimiento del encuentro. Para probar un cruce hipotético, elige **Simular partido**.

Cuando eliges dos equipos, el análisis consulta la jornada de esa liga por los identificadores de los clubes. Si están jugando, **Ver en vivo** abre ese encuentro con sus escudos y estadísticas. Si se invirtió la localía en el simulador, el aviso muestra la sede real. Un partido programado muestra su hora local y uno terminado permite consultar el resultado. **Volver a la jornada** recupera la lista de partidos.

Los estados y contadores dependen de la cobertura de ESPN. El marcador muestra la hora de consulta y señala los datos anteriores durante una interrupción. La hora histórica del catálogo y el marcador del encuentro tienen fuentes y fechas independientes.

### Competiciones UEFA y femeniles

El catálogo adicional se guarda en `dist/data/competiciones.json`. Incluye Champions League y Nations League varoniles, Liga MX Femenil, Women's Champions League y Liga F. El selector distingue las once ligas originales, los torneos UEFA varoniles y el fútbol femenil. Los identificadores de club, la forma, los pronósticos, los guardados y las consultas en vivo se resuelven dentro de la competición seleccionada.

En ambas Champions, el cara a cara incorpora los marcadores finales disponibles en ESPN y los calendarios de primeros equipos desde 2010, incluidas ligas, copas, eliminatorias y amistosos identificados. La cobertura varía por club y temporada. Las preliminares pueden aparecer en el historial de un participante de la fase liga. Las selecciones absolutas de Nations League incorporan además torneos, eliminatorias y amistosos del archivo internacional de Mart Jürisoo. Los cruces femeniles exigen identidades explícitas de los equipos mayores. Se excluyen filiales, juveniles y marcadores sin confirmar. Liga MX Femenil incluye Apertura, Clausura y liguilla, con el archivo de RSSSF como complemento. Liga F utiliza partidos de la primera división femenil de España. [ESPN](https://www.espn.com/soccer/) · [Archivo internacional](https://github.com/martj42/international_results) · [RSSSF México](https://www.rsssf.org/tablesm/mex-wom2025.html).

La ficha muestra los últimos cinco partidos documentados de cada equipo y los últimos cinco cruces directos en bloques distintos. El modelo mantiene su fórmula y usa la muestra de la competición seleccionada. La fecha del partido sigue el calendario local en México y España para las dos ligas femeniles y UTC para los torneos internacionales de ESPN. Con tarjetas o córners ausentes, el panel muestra la cobertura disponible. Para actualizar solo estos cinco torneos, ejecuta `python actualizar_competiciones.py --cache /ruta/a/cache --hasta AAAA-MM-DD` con Pillow instalado. La opción `--solo-cache-secundaria` reutiliza los calendarios secundarios disponibles y los enlaces de escudo de ESPN. Corre `node --test tests/*.mjs` antes de publicar.

El detalle de los cruces pendientes de las once ligas iniciales se consulta en `dist/cruces-pendientes.html`, con fechas, fuentes y valoración de cada pareja.

### Interfaz móvil y accesibilidad

La portada sirve imágenes de 480, 800 o 1440 píxeles según la pantalla y usa fuentes WOFF2 locales. En el análisis, las flechas recorren las pestañas y Enter o espacio abren la seleccionada. **Cara a cara** consulta el historial al abrirse y **Resumen** solicita el archivo de estadísticas de la competición elegida. El selector de partido admite Escape, el botón de cierre y un toque fuera del cuadro.

Estas decisiones siguen las guías de Modern Web Guidance sobre imágenes de portada, pestañas y diálogos. [Imágenes adaptables](https://github.com/GoogleChrome/modern-web-guidance-src/blob/cee1948ec7b01c87573c095703278ee80074563e/guides/performance/deliver-optimized-decorative-images/guide.md) · [Pestañas](https://github.com/GoogleChrome/modern-web-guidance-src/blob/cee1948ec7b01c87573c095703278ee80074563e/guides/ui-components/tabs/guide.md) · [Diálogos](https://github.com/GoogleChrome/modern-web-guidance-src/blob/cee1948ec7b01c87573c095703278ee80074563e/guides/ui-components/dialog/guide.md).

### Próximos partidos y previa

**Próximos 5 días** muestra los partidos pendientes de hoy y de los cinco días siguientes en el horario del dispositivo. ESPN aporta el estadio, el país, el horario, la alineación y las bajas que publica para cada cruce. Las ausencias sin reporte quedan como «no verificado». En la previa se muestran los últimos resultados y, cuando hay evidencia, qué se juega cada equipo según la tabla o el marcador de ida.

Si hay hora y ubicación verificables, Open-Meteo muestra temperatura, probabilidad de lluvia y viento previstos para la hora de inicio. Cuando solo se conoce la ciudad, la ficha indica que el pronóstico corresponde a esa zona. [ESPN](https://www.espn.com/soccer/) · [Open-Meteo](https://open-meteo.com/).

En la jornada, el minuto en juego tiene un pulso verde de un segundo. El reloj conserva el último minuto reportado por ESPN, con consultas de 5 segundos cuando hay juegos en curso. El medio tiempo muestra **MT** en naranja y un partido programado aparece en rojo. Si ESPN publica los nombres de los titulares, **Ver titulares** abre el once. La ficha distingue un once publicado de uno confirmado.

### Inicio y navegación

El menú principal reúne **Pronósticos**, **En vivo**, **Próximos 5 días** y **Mis análisis**. Pulsa la marca **Cancha Lab** para volver al inicio. En la agenda los próximos cruces se agrupan por fecha. **Compartir cruce** copia un enlace a la competición, los equipos y la pestaña activa. Las alineaciones simuladas y los datos introducidos a mano se conservan en **Mis análisis** del navegador. Cuando ajustas un escenario, el panel indica cuánto cambió la estimación 1X2 en puntos porcentuales frente al escenario base.

La portada carga el catálogo desde el sitio. ESPN se consulta al abrir el análisis o la jornada. Las consultas de calendario se procesan en grupos de hasta seis solicitudes simultáneas. Pronósticos indica si la cobertura está incompleta y omite los encuentros que no se pudieron actualizar.

## Mantener Cancha Lab desde GitHub

| Tecnología | Dónde se usa |
| --- | --- |
| HTML | La estructura de las vistas en `dist/index.html`. |
| CSS | El diseño, las animaciones y la adaptación a pantallas en `dist/estilos.css`. |
| JavaScript | Los pronósticos en el navegador, los filtros, las consultas y el almacenamiento local. |
| Python | El modelo base de goles, los programas que actualizan los datos y el servidor local `app.py`. Transcrypt genera el módulo web del modelo base. |
| JSON | Catálogos y resultados, con fotos y créditos en `dist/data/fotos-estadios.json`. |

El código de la web está listo para servir desde `dist/` en cualquier alojamiento estático, incluso GitHub Pages si publicas esa carpeta como artefacto. En Codespaces basta con ejecutar `python app.py --host 0.0.0.0`. Cada visitante puede guardar su marcador, línea de goles (total o por equipo) y notas en **Mi pronóstico**. Se recuperan en **Mis análisis** del mismo navegador. La portada sugiere competiciones según goles y empates observados en los últimos resultados disponibles.

Las consultas actuales de marcadores, sede y alineaciones usan ESPN sin clave. Open-Meteo usa su servicio gratuito para proyectos no comerciales, sujeto a sus condiciones y límites. Las fotos WebP de estadios se sirven desde el sitio. Su autoría, licencia y ficha de Wikimedia Commons aparecen junto a cada imagen. Para añadir una foto, verifica la sede por su ID de ESPN, añade el WebP a `dist/assets/estadios/` y registra el archivo y sus créditos en `dist/data/fotos-estadios.json`. Los estadios sin imagen verificada conservan el nombre y los demás datos de la ficha. [ESPN](https://www.espn.com/soccer/) · [Open-Meteo](https://open-meteo.com/en/pricing) · [Wikimedia Commons](https://commons.wikimedia.org/wiki/Commons:Licensing).

Los logotipos de las competiciones se sirven desde `dist/assets/ligas/`. Las marcas de las ligas proceden de ESPN, Wikimedia y el sitio oficial de Liga F. [ESPN](https://www.espn.com/soccer/) · [Liga F](https://ligaf.es/) · [Liga MX Femenil en Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Liga_MX_Femenil_-_Logo(2026).png).

### Alineaciones y preparación del partido

La previa muestra el once en una cancha. Usa la formación publicada por ESPN y sus posiciones para ubicar a los jugadores. Si el proveedor no informa la posición exacta, el once se agrupa en portería, defensa, medio campo y ataque según los datos disponibles. La banca contiene los suplentes publicados. Las bajas y los motivos de un cambio aparecen cuando la fuente los informa. En la jornada, deja abierta la alineación de un partido en juego para ver sus sustituciones conforme ESPN las publica.

El cronómetro de los partidos programados se actualiza en el navegador a partir de la hora de inicio confirmada. Las fichas muestran el árbitro y los técnicos cuando ESPN o una fuente oficial permiten verificarlos. `dist/data/autoridades-partidos.json` contiene las designaciones complementarias por ID de partido. Conserva el enlace de la fuente al actualizar ese archivo.

### Gemini en Python

La vista pública de Sites sirve el sitio estático. La consulta de Gemini se habilita al ejecutar el servidor Python con `GEMINI_API_KEY` en el entorno. En GitHub Codespaces, añade una clave nueva en **Settings → Secrets and variables → Codespaces** para este repositorio y reinicia el Codespace. Para cambiar de modelo, define `GEMINI_MODEL`. El valor inicial es `gemini-3.5-flash-lite`, sujeto a disponibilidad y cuota en el proyecto de Google.

Para comprobar la conexión desde la raíz del repositorio, ejecuta:

```sh
python app.py --probar-gemini
```

El comando hace una sola consulta a Google con un escenario de ejemplo Arsenal–Chelsea y muestra el modelo y el marcador devueltos. Si falta la clave, hay un problema de acceso o se agotó la cuota, informa el error y termina con código 1. Cuando la prueba pasa, puedes iniciar la app con `python app.py`.

**Consultar a Gemini** envía las tasas de gol y los tres marcadores más probables del modelo, a petición del visitante. Gemini devuelve una explicación breve y elige un escenario entre esos tres. Los porcentajes proceden de Poisson. El servidor local guarda en caché las respuestas del día y limita las peticiones a 20 por día UTC en cada proceso. La disponibilidad del servicio y del nivel gratuito depende de la cuenta de Google. [Gemini Developer API](https://ai.google.dev/gemini-api/docs/pricing).

### Retratos de la alineación

Cancha Lab usa la foto publicada por ESPN cuando está disponible y cuenta con retratos locales verificados para los titulares y varios suplentes del Monterrey–Guadalajara de semifinales del Apertura 2026. Los técnicos de ese cruce llevan retratos de los clubes. El dorsal aparece cuando falta una imagen para identificar al jugador. [Plantel de Rayados](https://www.rayados.com/es/plantel/lista) · [Plantel de Chivas](https://www.chivasdecorazon.com.mx/es/jugadores/lista) · [Cuerpo técnico de Chivas](https://www.chivasdecorazon.com.mx/es/noticias/39344/Cmo-estar-conformado-el-cuerpo-tcnico-de-Gabriel-Milito).

Durante los partidos en juego o al descanso, **Clima actual** muestra las condiciones estimadas más recientes de Open-Meteo para la zona de la sede. La consulta meteorológica se renueva cada cinco minutos mientras se sigue la jornada. La cancha marca tarjetas, los minutos de entrada y las expulsiones que publica ESPN. El registro debajo del esquema conserva también las jugadas de quienes ya salieron.

### Tendencias, Saudi Pro League y Süper Lig

Las 18 competiciones se pueden comparar desde la portada. Cada porcentaje muestra los aciertos y la cantidad de partidos con dato dentro de los últimos 120 resultados de esa competición. Con menos de 60 observaciones aparece «Muestra limitada». Las expulsiones se ordenan por separado según el proveedor que cuenta las tarjetas rojas. La fecha de corte corresponde al último resultado del catálogo de esa liga.

ESPN aporta los resultados, el calendario y las fichas de Arabia Saudita y Turquía. El cara a cara recoge hasta cinco cruces de la propia liga. Para córners y tarjetas usamos las fichas de ESPN en Arabia y filas T1 de Football-Data.co.uk cotejadas por fecha y equipos en Turquía. Las fotos disponibles acreditan a su autor y licencia junto a la imagen. Para actualizar ambas ligas, con Pillow instalado, ejecuta `python actualizar_ligas_nuevas.py --cache /ruta/a/cache`. Puedes fijar la fecha con `--hasta AAAA-MM-DD`.

### Técnicos, árbitros y tiempo en la ficha

En la jornada del 4 al 8 de diciembre de 2026 (fechas de Ciudad de México) se cotejaron 104 partidos. La ficha indica si el director técnico proviene de la previa o de la plantilla del club y enlaza la fuente. Los retratos identificados se sirven como miniaturas locales. La designación arbitral corresponde al encuentro concreto. Si queda por confirmar, la ficha conserva el enlace para consultar novedades.

El clima se consulta en Open-Meteo con la ubicación del estadio. Antes del partido se muestra el pronóstico para el saque inicial, durante el juego la estimación actual y, para partidos recientes finalizados, la estimación horaria del inicio. La [revisión por partido](../dist/data/revision-4-8-diciembre-2026.csv) recoge los datos disponibles en la consulta. El catálogo editorial de técnicos y árbitros tiene ese alcance de fechas.

</details>

## Comunidad

[Cómo colaborar](../CONTRIBUTING.md) · [Código de conducta](../CODE_OF_CONDUCT.md) · [Reportar un problema](https://github.com/AngelJon03/Predicciones-IA/issues/new) · [Personas que contribuyen](https://github.com/AngelJon03/Predicciones-IA/graphs/contributors)

Los pronósticos son estimaciones. Los resultados históricos no garantizan aciertos futuros.

## Mapa de marcadores · 4.1.0

En **Pronósticos**, abre un encuentro y despliega **Mapa de marcadores**. Combina un resultado y una condición de goles. Por ejemplo, con **Local** y **Ambos anotan**, un 2–1 cuenta y un 1–0 queda fuera. El cálculo suma los marcadores compatibles a 90 minutos. Cada celda conserva su probabilidad sobre el partido completo. La intensidad se ajusta al máximo visible. El contorno marca la celda más probable y 5+ agrupa resultados.

Cada equipo tiene su propia muestra de hasta cinco partidos con la misma localía. En campo neutral se admiten ambas sedes. La visita se lee desde su lado, así que una selección de victoria local mide cuántas veces perdió fuera. No sumes las dos series porque un cruce puede aparecer en ambas.

El recuadro histórico agrupa 4,897 partidos de 18 competiciones de enero a noviembre de 2026. Para fechas desde diciembre compara la misma selección en intervalos de diez puntos, con límite superior excluido salvo el 100 %. **Estimado** es el promedio de las probabilidades históricas de ese grupo. **Observado** mide la frecuencia real. Se omite el porcentaje observado con menos de 30 partidos. Es una referencia global y no una garantía para un equipo concreto. No se modifica el modelo oficial.

## ¿Dónde falla el modelo? · 4.2.0

Abre **Pronósticos → Análisis de partido → Comparar modelos**. En Windows busca el panel debajo de la comparación. Se requiere historial previo suficiente. El diagnóstico se omite en sede neutral y en entradas manuales.

- **Historial de la liga** muestra el promedio de la probabilidad base y la frecuencia observada de cada resultado. La diferencia más grande aparece destacada. Puede deberse al azar, sobre todo con pocos partidos.
- **Para este partido** compara la estimación oficial con una corrección experimental que aprende de errores anteriores del torneo. Solo la oficial alimenta los pronósticos, mapas y veredictos.
- **¿Mejoró el ensayo?** evalúa por separado ganador o empate, tres o más goles y ambos anotan. El ensayo debe reducir tanto el error cuadrático de las probabilidades (Brier) como la pérdida logarítmica, que penaliza mucho los errores con gran confianza. Una mejora irregular reduce ambos errores en conjunto, pero no sostiene esa ventaja en los dos periodos.

Se requieren 30 partidos anteriores desde enero de 2026 para empezar a evaluar a partir de julio. Se comparan julio a septiembre de 2026 y desde octubre de 2026, con al menos 30 evaluaciones por periodo para emitir un balance. Los resultados de una fecha se incorporan juntos al final del día histórico. El [informe por torneo](../laboratorio/diagnostico/resultados.md) reconstruye lo que habría calculado el motor con el histórico disponible. Una simulación favorable no garantiza que la mejora continúe.

## Historial oficial · 4.3.0

En **Mis análisis** abre el historial público y elige una competición o todas. Puedes consultar los últimos 7, 30 o 90 días o todo el archivo. El periodo usa la hora de inicio del partido. Cada fila incluye la previsión y el resultado a 90 minutos. En web y Android pulsa el partido para desplegar el detalle. Tus propios análisis guardados se mantienen aparte.

El recuento usa la opción más probable entre local, empate y visita. Para 3+ goles y ambos anotan evalúa el lado más probable, incluido el «no». Las probabilidades empatadas quedan fuera del denominador de ese mercado. El marcador exacto requiere acertar ambos goles. Una ausencia de datos nunca cuenta como un fallo. El archivo cubre los encuentros registrados a tiempo y puede tener huecos por cambios de horario, prórrogas o falta de cobertura.

El ensayo aprende de finales confirmados antes de emitir la próxima previa. Empieza con 30 cierres generales y pasa a utilizar solo el torneo cuando reúne 30 propios. El Brier mide el error del resultado 1X2 y es mejor cuanto más bajo. No se asigna una corrección a las previas anteriores a esta versión. El modelo oficial permanece independiente. El archivo se actualiza mediante GitHub Actions, normalmente cada seis horas, y no requiere mantener abierta la aplicación.

## Rendimiento individual y bajas · 4.4.0

En la ficha de un encuentro con horario confirmado, abre **Ver alineación y banca** y busca **Continuidad del once → Rendimiento individual**. En Windows usa **Ver rendimiento individual** en el análisis. Las tarjetas usan hasta cinco partidos anteriores del mismo torneo en 120 días. Solo aparecen quienes fueron titulares en al menos uno de los onces recuperados. Para ser habitual se requieren tres onces verificables y al menos 60 % de titularidades.

Cada fila muestra titularidades, goles, asistencias y tiros a puerta, o paradas para porteros. Se cuentan únicamente los encuentros en que comenzó jugando. Un guion indica una estadística incompleta. Una persona en la banca aún puede entrar. Una ausencia del once no demuestra una lesión. Las dudas, lesiones, sanciones y otras bajas se indican únicamente con reporte explícito de ESPN.

Si hay al menos tres onces y datos completos de goles, se muestra qué parte de los goles de los titulares corresponde a quienes no inician hoy. Antes de publicarse el once, solo se consideran bajas reportadas identificables. Por ejemplo, 3 de 6 significa que ese grupo anotó la mitad de los goles de titulares de la muestra. No incluye goles de suplentes ni mide cuántos goles se perderán. La previsión oficial y los ensayos de la 4.3.0 se conservan.

## Simular 20,000 partidos · 4.5.0

En **Pronósticos**, elige un partido y abre **Simular 20,000 partidos**. La opción Actual usa las tasas de gol del análisis abierto. Ataca local y Ataca visita aumentan un 9 % la tasa del equipo elegido hasta un máximo de ocho, sin cambiar la del rival. Son hipótesis tácticas. Cada opción simula 20,000 veces los 90 minutos con los mismos sorteos para que puedas comparar escenarios.

La gráfica web y Android agrupa cinco o más goles en la última barra. Windows muestra el desglose en una tabla. La etiqueta describe la distancia entre las dos opciones más frecuentes del 1X2. Menos de diez puntos se considera muy parejo, de diez a menos de veinticinco es ventaja moderada y desde veinticinco es amplia. Son etiquetas orientativas y no indican la precisión del modelo.

En una vuelta con ida verificada, el global aparece en el orden local y visita de hoy. El empate global queda separado sin adjudicar pase. Cuando existe una tabla aplicable se estiman los puntos adicionales bajo la regla de tres puntos por ganar y uno por empatar. Si hay un objetivo a entre uno y tres puntos, también se calcula la probabilidad de alcanzar esa cifra. La posición final depende de otros encuentros y desempates.

El muestreo puede diferir ligeramente de las probabilidades exactas. El pronóstico oficial, los picks y el aprendizaje se mantienen independientes de esta simulación.

## 4.6.0 · ¿Puede remontar?
En el directo, busca la proyección a 90 minutos. Si un equipo va perdiendo, puedes ver qué tan probable es que alcance el empate en algún momento, acabe empatando o gane. Si iguala y después pierde, solo se cumple la primera opción. Evitar la derrota reúne empate final y victoria. Estas cifras se solapan.
La ventana de cinco minutos indica la posibilidad de gol y quién marcaría primero. Se acorta al acercarse al 90′. El cálculo usa el ritmo previo, el tiempo y el marcador. No incorpora expulsiones ni descuento.
La tabla compara las últimas lecturas de esta sesión. En el relato, cuando hay datos, se comparan tiros y córners de dos tramos completos de cinco minutos. Esa actividad depende de la cobertura de ESPN y por sí sola no demuestra posesión ni dominio.

## 4.7.0 · Cómo leer la confianza
Abre **Mis análisis → Historial oficial → Confianza y aciertos**. Elige competición, periodo y mercado. Cada grupo compara la probabilidad media que se publicó con la proporción de aciertos finales. Si se esperó un 65 % y se acertó un 55 %, hubo una diferencia de diez puntos en ese grupo.
En total de goles, cuenta tanto acertar más de 2.5 como acertar menos. Abre un partido para ver qué lado se eligió y qué ocurrió. Las opciones empatadas se omiten. El intervalo del 95 % describe la incertidumbre histórica. Con menos de 30 casos aparece un aviso de muestra pequeña. Evita extrapolar esas cifras al próximo partido.

## 4.8.0 · Ajuste automático
En **Mis análisis → Historial oficial → Ajuste automático** puedes consultar cuántos partidos tienen pronósticos alternativos publicados antes del inicio, cuántos faltan por verificar y en qué mercados baja el error. Se necesita una ventaja consistente y una muestra suficiente. El periodo del historial no altera esta decisión.
El ajuste solo afecta nuevas previas del registro público de resultado, más de 2.5 goles y ambos anotan. Las próximas cinco previas con control muestran su versión y porcentajes 1X2. El simulador, las proyecciones en vivo, las tasas de gol y el marcador exacto conservan su cálculo. Si se pierde la ventaja, las siguientes previas vuelven al modelo base. Los pronósticos ya publicados quedan intactos.

## 4.9.0 · Escenarios de partido y potencial ofensivo
En el análisis, compara la proyección central (mediana de goles de cada equipo) con el marcador individual más probable. La tercera cifra suma la probabilidad de los tres primeros marcadores de la lista. La proyección central puede estar entre ellos, así que evita sumar las tres tarjetas.
Cada equipo tiene un rango de goles de al menos 80 % y probabilidades de anotar dos, tres o cuatro como mínimo. Un 3–2 cuenta como tres goles locales, pero solo un triunfo por tres o más de diferencia cuenta como goleada. La probabilidad del ejemplo de goleada corresponde al partido completo. El local siempre aparece primero. Las dos últimas filas muestran en cuántos encuentros recientes de la competición el equipo anotó tres o más y el rival recibió tres o más.

## 5.0.0 · Centro de inteligencia
Abre un pronóstico programado y consulta el resumen. El centro reúne el marcador, goles esperados, resultado, más de 2.5 goles y ambos anotan. En web y Android puedes saltar a los picks, los goles o la ficha. El partido abierto comprueba las alineaciones al actualizarse mientras hay conexión. Una publicación de ESPN sin confirmación explícita no basta.
Con ambos onces confirmados y suficiente historial se muestra el efecto hipotético de las rotaciones. Si el equipo pierde al menos tres habituales en el once, se simula un recorte ofensivo del 7 %, o del 17 % desde seis ausencias. Los cambios en puntos porcentuales se comparan contra la previa original. Pueden variar las probabilidades sin que cambie el marcador central. Estos supuestos no miden la calidad individual de los reemplazos ni demuestran una lesión. Los escenarios manuales mantienen los ajustes del usuario.

## 5.4.0 · Cuatro lecturas de la previa
- **Jugadores**. En Continuidad del once abre Pronósticos individuales. Windows los incluye en rendimiento individual. Cada columna indica gol, asistencia o tarjeta y cuántas veces sucedió entre las últimas titularidades. Solo se muestran con el once confirmado antes del inicio. Un guion indica muestra insuficiente.
- **Árbitro**. Abre Tendencia de tarjetas en la ficha o Estadísticas en Windows. Distingue el promedio por juez del promedio de la muestra del torneo. Puede faltar una designación, y el historial disponible no abarca todas las fechas.
- **Radar de momios**. En precios ESPN de resultado o total de 2.5, compara la cuota justa según el modelo con la actual y la variación desde apertura. Un retorno teórico positivo puede deberse a error del modelo. No asegura beneficio.
- **Descanso y desplazamiento**. Consulta los avisos junto a la tabla de carga. La distancia es en línea recta entre sedes. El intervalo entre inicios no mide el sueño ni la fatiga física del jugador.

### 5.4.1 · Leer el directo
En **En vivo**, abre la flecha de cada apartado del partido para consultar la ficha, el pronóstico o el relato. Los apartados conservan su estado durante los refrescos de la tarjeta. Windows ofrece botones + y − en el resumen.
El silbato indica una falta, la cruz roja una lesión reportada y el balón con portería un remate. El minuto identifica la última acción comunicada por ESPN. La marca del campo, cuando existe, aproxima esa jugada y no sigue el balón en tiempo real.
La curva superior corresponde al local y la inferior al visitante. Compara tiros y córners por cada cinco minutos en la misma escala. El último tramo puede estar incompleto. No mide velocidad individual ni predice las jugadas futuras.

### Si la web está en mantenimiento
Cuando tarda en abrir o falla la descarga, Cancha Lab muestra una pausa temporal. Puedes esperar el reintento automático o pulsar **Reintentar ahora**. Si acaba de cargar, el aviso desaparece solo. Se conserva el enlace de la sección. Si el servidor no responde desde tu primera visita, el navegador todavía no dispone de la página de emergencia. Las publicaciones que no interrumpen el servicio dejan la página disponible.

### Qué archivo abrir en Windows
Descarga CanchaLab-Setup-x64.exe para instalar el programa. Si ya tienes la versión actual puedes volver a instalarla con la app cerrada. Usa después el acceso directo Cancha Lab. El archivo actualizar.exe es una herramienta de consola para mantener datos del repositorio. Para probar la edición Lite, extrae el ZIP completo antes de abrir cancha_lite.exe. Para reportar un error indica archivo, versión, paso y mensaje exacto sin datos personales.

### 5.5.0 · Controlar los resultados
El indicador «2 de 18» señala el segundo resultado de la lista. En la web y en Android puedes deslizar horizontalmente el marcador, pulsar los controles laterales o usar las flechas del teclado con un botón del carrusel enfocado. Al elegir un resultado se pausa el avance. Pulsa Reanudar para recuperar la rotación cada cinco segundos. En Windows usa las flechas en pantalla y el botón Pausar. La etiqueta Archivo identifica resultados históricos cuando aún no hay finales recientes disponibles.

### 5.5.1 · Resultados recientes y banderas
Esta versión sustituye el archivo de portada de 5.5.0. Verás hasta 13 partidos finalizados dentro de los últimos siete días, empezando por el de inicio más reciente. Si eliges una liga, la ventana se aplica solo a ella. Los goles en cero sí cuentan. Un marcador incompleto no se muestra. En la web y Android, «Últimos disponibles» indica que la consulta sigue en curso o que faltó alguna respuesta. La bandera identifica la liga y la insignia UEFA indica un torneo europeo.

### 5.6.0 · Ver todos
Pulsa **Ver todos** en Inicio para elegir un partido sin esperar a que avance la portada. La lista respeta la liga seleccionada y muestra hasta 13 finales recientes. En web y Android se agrupan por fecha local. En Windows se abre el menú de resultados. Tras seleccionar un partido pulsa **Reanudar** si quieres que vuelva a rotar. **Simular cruce** genera un escenario con los equipos de ese partido y no acredita una predicción anterior al inicio.
Si falla la consulta sin datos guardados, en web y Android puedes usar **Reintentar** o esperar a que vuelva la conexión.

### 5.7.0 · Buscar partidos
En **Pronósticos** o **En vivo**, prueba «Rayados vs Chivas» o «Chivas Rayados». Las palabras pueden ir en cualquier orden. La liga, el día y los favoritos seleccionados siguen limitando los resultados. Para distinguir los equipos de América, añade «femenil» o el nombre de la competición.

En la web, pulsa la lupa o la tecla `/` para buscar un equipo o una liga. Usa las flechas para recorrer coincidencias. **Ver más** carga hasta 30 filas adicionales. Desde la lista, Inicio vuelve al campo y Fin selecciona el último control visible. Escape cierra el diálogo. En Windows, el filtro de la agenda se aplica a los avisos de fase. Los goles y las expulsiones se siguen en todas las ligas.

## Goles y tarjetas rojas en cualquier pantalla

Con Cancha Lab visible puedes consultar Pronósticos y recibir goles, correcciones y expulsiones de todas las ligas con cobertura. En **En vivo → Avisos en vivo** puedes silenciar el sonido o desactivar cada categoría. Se conservan tus preferencias anteriores. En web y Android toca la pantalla una vez para permitir el audio. Windows usa el sonido del sistema.

Toca un aviso para cerrarlo y pasar al siguiente. Si ESPN aún no identifica al jugador se muestra el equipo o el cambio de marcador. El minuto corresponde a la jugada cuando se conoce y, en su defecto, al reloj del partido. El primer marcador recibido sirve de referencia. Los avisos dependen del retraso de ESPN y de tu conexión. No son notificaciones del sistema con la aplicación cerrada.

## 5.9 · Qué falta al 90′

En la proyección en vivo, con 2–0 falta un gol del visitante para que ambos anoten. Para superar 2.5 sirve un gol de cualquiera. Cada porcentaje cubre el tiempo restante hasta el 90′, sin añadido. «Cumplido» refleja el marcador recibido y puede cambiar tras el VAR. Las filas siguientes se refieren a una ventana más corta. No sumes las probabilidades.

## 5.10 · Forma por sede

Despliega **Forma por sede** debajo de los tres picks. Lee de izquierda a derecha desde el partido más reciente. Los puntos comparan hasta cinco partidos en casa del local y cinco fuera del visitante. Son puntos de referencia a razón de tres por victoria y uno por empate, incluso en copas. La sección se oculta en una simulación manual o neutral.

## 5.11 · Goles por equipo y en total

Abre el desplegable bajo los picks para comparar tres rangos de goles totales y cuatro por equipo. Por ejemplo, un 3–1 entra en «4+» del partido, «3+» del local y «1» del visitante. Cada fila suma 100 %. Un 0 % redondeado puede representar una probabilidad pequeña.

## 5.12 · Ejemplos para los picks

En **¿Qué marcadores cumplen los picks?** verás un resultado compatible y un contraejemplo por condición del grupo seleccionado. El equipo local figura primero. Si el grupo incluye solo los picks 1 y 2, el 3 queda fuera de esa explicación. Son ejemplos matemáticos, no marcadores observados. Para continuar el proyecto abre [GEMINI.md](../GEMINI.md).

Si Windows 5.12 muestra el diálogo de actualización después del reintento automático, verifica tu conexión y el acceso a GitHub antes de elegir **Reintentar**. Si no puede validar la versión, el cliente permanece cerrado.

## 5.13 · Actualizar sin navegador en Android

Instala una vez el APK oficial 5.13 o posterior encima del anterior. Las versiones previas todavía abren el navegador. Después, cuando aparezca **Actualizar**, permite instalar desde Cancha Lab si Android te lo solicita, vuelve y confirma la actualización. Evita desinstalar, porque se perderían los datos locales. Si cancelas, la versión instalada permanece intacta. El instalador puede pedirte que vuelvas a abrir la aplicación.
