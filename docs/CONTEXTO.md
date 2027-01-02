# Retomar Cancha Lab sin el chat

Cancha Lab es el proyecto de Angel Alejandro Torales en [AngelJon03/Predicciones-IA](https://github.com/AngelJon03/Predicciones-IA). Analiza fútbol varonil y femenil en español. La base de esta guía es [v2.6.0](https://github.com/AngelJon03/Predicciones-IA/releases/tag/v2.6.0), con 18 competiciones. Para saber qué cambió después, consulta [la bitácora](bitacora/), el historial de Git y [la publicación vigente](https://github.com/AngelJon03/Predicciones-IA/releases/latest).

**Empieza por [AGENTS.md](../AGENTS.md)**. Busca el nombre del archivo en [MAPA.md](MAPA.md). Cada entrada enlaza con su fuente y, cuando es detectable, con los módulos que la importan. Usa `git log -p -- ruta` para consultar el cambio exacto y `git blame -L 10,30 -- ruta` para rastrear un tramo de líneas. El historial de Git conserva las líneas aun cuando cambie su numeración.

## Qué se ejecuta en cada plataforma

| Entrada | Recorrido | Dónde comprobar |
|---|---|---|
| Web pública | Sites sirve `dist/` según `.openai/hosting.json`. `index.html` carga la interfaz de `app.js` y `estilos.css`. Esta carpeta contiene fuentes editables. | [Web](https://cancha-lab.saltycairn33.chatgpt.site/) y herramientas del navegador |
| Web local | `python app.py --abrir --sin-cuotas` sirve la interfaz. Python también dispone de rutas locales para informes, cuotas y Gemini según configuración. | [Ejecución local](GUIA.md#ejecutarlo-desde-el-código-fuente) |
| Android | `android/build.py` empaqueta la web. `Cancha.java` la abre dentro de WebView. Para distribuir archivos web nuevos hay que recompilar y firmar. | [Instrucciones Android](../android/README.md) |
| Windows | `windows/escritorio.py` dibuja con Tk y Pillow. Ejecuta Node con `windows/motor.mjs` por JSON en entrada y salida estándar. Cambiar CSS no cambia esta ventana. | `python windows/prueba.py` con interfaz gráfica, Pillow y Node. Después comprobar el instalador en Windows. |
| Biblioteca | El flujo de Packages copia los módulos del cálculo al paquete npm de GitHub. | [Motor](../packages/modelo/README.md) |

Los clientes consultan fuentes externas. Una web estática o una APK no arrancan el servidor de Python. Las preferencias locales y registros de una instalación pueden diferir de los de otra. Nunca pongas claves en `dist/`, Android ni documentación.

## Cómo seguir un partido por el código

1. **Catálogo y datos.** `dist/data/ligas.json` contiene las once ligas iniciales, `competiciones.json` añade cinco torneos y `ligas-nuevas.json` añade Arabia Saudita y Turquía. Sus productores son `actualizar_datos.py`, `actualizar_competiciones.py` y `actualizar_ligas_nuevas.py`. Consulta opciones con `--help` antes de regenerar. Revisar identidad, categoría, temporada y fecha local del partido.
2. **Forma y cara a cara.** `historial.js` separa los partidos recientes de cada club de los cruces de ambos. `dist/data/h2h/` contiene archivos por torneo y CSV de cobertura y pendientes. `fuentes/` conserva referencias y verificaciones. Una muestra incompleta no prueba que jamás se hayan enfrentado.
3. **Antes del inicio.** `cartelera.js` ofrece partidos y `contexto.js` recorta información previa. `partidos.js` combina el escenario con `fuerzas.js` y el modelo de goles. Edita [predicciones.py](../predicciones.py) y sigue [la regeneración con Transcrypt](GUIA.md#forma-reciente-y-validación-cronológica). `estimaciones.js` usa las muestras de `estadisticas*.json`. Evita incorporar al entrenamiento el resultado que intentas anticipar.
4. **Actualización.** `jornada.js` interpreta los eventos de ESPN. `directo.js` controla el refresco web. Windows usa `agenda` y `vigencia_mes` en escritorio.py. Ambos distinguen jornadas activas de inactivas. Revisar relojes, medianoche, cambios de mes y respuestas fallidas. La frecuencia de consulta no garantiza la frescura del proveedor.
5. **Ejemplo de gol.** Con 0–0 y después 1–0, `pulso.js` compara lecturas y `avisos.js` muestra el cambio. Windows recibe los avisos por el motor. Repetir el 1–0 no debe duplicar el aviso. `proyectar` usa tasas previas y tiempo restante hasta el 90. Incluye la opción de ningún gol más. No incorpora tiempo añadido ni expulsiones. Ver [pruebas del pulso](../tests/pulso.mjs).
6. **Ficha.** `parte.js` reúne eventos y disponibilidad. `ficha-partido.js` presenta sede, clima y alineaciones. Los archivos de autoridades, técnicos y fotos en `dist/data/` complementan la consulta. Los CSV de revisión y cobertura ayudan a rastrear faltantes. Un árbitro, una baja o una foto sin confirmar deben quedar identificados como tales.
7. **Evaluación.** `laboratorio/registrar.mjs` guarda previsiones previas en `previas.json` de la rama `pronosticos-publicos`. `veredicto.js` evalúa cada mercado y `aciertos.js` lo presenta. Un resultado sin información previa comprobable no cuenta como acierto. `rendimiento.json` es el informe histórico por competición. [Laboratorio y métricas](../laboratorio/README.md).

## Validación y publicación

Desde la raíz, usa Python 3.10 o posterior con Pillow para las pruebas del cliente y Node 24. Consulta [CONTRIBUTING](../CONTRIBUTING.md). Para un fallo en vivo prueba una secuencia controlada y verifica por separado la fuente externa. Identifica en la ficha qué se pudo comprobar en un dispositivo, qué se simuló y qué queda sin verificar.

La web se publica por Sites. Un push por sí solo no actualiza las instalaciones. Para una versión de producto revisa el [proceso de entrega conjunta](GUIA.md#publicar-una-versión-común), [Actions](https://github.com/AngelJon03/Predicciones-IA/actions) y los cuatro archivos de la publicación. La firma de Android debe mantener la identidad de la instalación. Nunca regeneres una clave para sustituir una que falta.

## Mantenimiento de esta guía

El mapa se deriva de las rutas rastreadas por Git y de [modulos.txt](modulos.txt). El verificador compara las rutas modificadas con las fichas fechadas editadas en el mismo envío. Agrupa recursos gráficos, CSV, fuentes tipográficas y datos deportivos fuera del mapa. Describe cambios de esos recursos en la ficha de su productor. La comprobación automática detecta omisiones estructurales. La exactitud de las explicaciones y los enlaces indirectos requieren revisión humana.

## Entrega manual a otra IA

Consulta la [guía de capturas](ayuda/README.md). Documenta cada línea cambiada de lógica relevante en su contexto. Para notas específicas usa `docs/notas.txt` y revisa las huellas tras mover líneas. Mantén fuera del lector secretos y archivos privados. Tras regenerar el mapa ejecuta `python docs/lector.py` y `python docs/lector.py --check`. Incluye `docs/CanchaLab.html` en la entrega. Es una copia generada para lectura local y queda fuera de `dist/`.

## Desde 2.7.0 · Marcadores al 90′

En `dist/pulso.js`, `proyectar` entrega `cierre` con marcadores, ambos y mas. Se calcula al recorrer los posibles tantos restantes. Web y Android leen el objeto en `dist/avisos.js` y Windows en `windows/escritorio.py` por medio de `windows/motor.mjs`. El panel es provisional y no altera el registro previo ni el veredicto final.

## Desde 2.8.0 · Impacto de un gol

La función proyectar en `dist/pulso.js` agrega impacto con tres filas de lado, marcador y valores. Durante la misma pasada por los marcadores posibles, clasifica cada peso según la diferencia original y la diferencia desplazada en un tanto a cada lado. `dist/avisos.js` y `windows/escritorio.py` presentan la comparación sin crear eventos. Para reproducirla usa `node --test tests/pulso.mjs`.

## Desde 2.9.0 · Intervalos de gol

En `dist/pulso.js`, la función interna tramo calcula la probabilidad de al menos un gol como uno menos exp(−tasa × minutos / 90). La suma de tasas supone procesos independientes. El arreglo tramos contiene título y valores en orden local, visita y alguno. En `dist/avisos.js` y `windows/escritorio.py` se consumen las mismas etiquetas. Al probar, revisar 79:59, 80:00, 89:59, descanso y reloj ausente. En `android/navegacion.py` se permite un solo reintento del botón anterior al abrir el simulador si el control sigue visible.

## 3.0.0 · Memoria y lectura 1X2

`dist/fuerzas.js` mantiene el perfil 2.9 para el laboratorio y usaba 3.0 de forma predeterminada hasta la 3.1. `laboratorio/muestras.mjs` sigue reproduciendo el ajuste original. `laboratorio/seleccionar.mjs` excluye 2026. `evaluar_modelo.mjs` compara dos historiales independientes desde 2026, incorporando resultados tras cada fecha. Revisa las limitaciones del [informe](GUIA.md#comparación-histórica-con-290). `lecturaPrevia` en `dist/partidos.js` alimenta la vista web y Android y llega a Windows por el puente JSON. No sustituye el registro de pronósticos ya emitidos.

## 3.1.0 · Radar de momios

La guía técnica anterior está en [GUIA.md](GUIA.md). El laboratorio compara 3.0 con 3.1. Consulta [la evaluación](bitacora/2026-12-20-momios-310.md) antes de interpretar resultados anteriores. Para revisar una alerta sigue la ruta `dist/cuotas.js` → `dist/radar.js` o `windows/motor.mjs` → `windows/escritorio.py`. El radar lee la predicción sin modificarla. El repositorio y su historial siguen siendo públicos.

## 3.2.0 · Liga MX y portada
El torneo de un evento depende de su inicio en Ciudad de México. El menú puede anunciar el siguiente durante el receso. La selección de resultados se comparte entre web, Android y el puente de Windows. Consulta [la ficha](bitacora/2026-12-20-portada-320.md) para límites de cobertura y pruebas.

## 3.3.0 · Proyección y picks
La predicción cruda conserva la moda en las posiciones 5 y 6. La portada de pronósticos y el detalle muestran la mediana por equipo. Desde esta versión el registro nuevo guarda esa proyección para evaluar lo mostrado en la agenda. No recalcular registros antiguos. Ver [la ficha](bitacora/2026-12-20-picks-330.md) para reproducir la comparación y entender las combinaciones.

## 3.4.0 · Entrega multilenguaje
Python sigue siendo la referencia. Las fuentes de app y partidos están en web/src, con salida en dist. El adaptador dist/modelo/predicciones.js carga core.wasm o recurre a respaldo.js. No ejecutar Transcrypt directamente encima del adaptador. Consultar los README de cada módulo y tools/README.md para coordinar las entregas.

### Contraste 3.7
Web y APK llaman a `dist/contraste.js` desde `web/src/app.ts` al desplegar Comparar modelos. Windows recibe las mismas filas desde `windows/motor.mjs`. El análisis solo usa la base filtrada por fecha de la ficha. El experimento no alimenta picks, momios ni archivos de aciertos. Consulta [la evaluación por fecha](../laboratorio/contraste/README.md). Las variantes Lite mantienen el motor base.

### Entorno automático 3.8
La web y APK combinan los eventos de `dist/contexto.js` y la agenda de cada equipo de ESPN al mostrar la ficha. `dist/carga.js` filtra partidos finalizados y calcula distancias entre sedes. Open-Meteo aporta clima, elevación del terreno y geocodificación. Windows usa el mismo módulo y clima por una consulta separada de Node en segundo plano. Sin datos no se sustituye por cero. Los calendarios pueden omitir partidos. Sin claves, sujeto a los límites y condiciones de cada proveedor. Los clientes experimentales Lite conservan su simulador sin red.
Ejecutar `node --test tests/carga.mjs` y `node laboratorio/descanso.mjs` desde la raíz. [Prueba de descanso](../laboratorio/descanso.md). El modelo de predicción no cambia.

### Continuidad del once 3.9
La ficha de web y APK y el motor de Windows usan `dist/rotaciones.js` y `dist/parte.js` para cotejar los últimos cinco encuentros de la misma competición (120 días). Se consultan ESPN y su calendario cuando faltan eventos. Los cambios se calculan solo si hay un once anterior y uno actual completos. Los motivos de baja exigen reporte explícito. Las titularidades indican continuidad, sin ajuste de probabilidades. Lite conserva su simulador.
Desde la raíz ejecuta `node --test tests/rotaciones.mjs tests/parte.mjs` con Node 24. Los módulos se distribuyen directamente en dist.

## 4.0.0 · Aprendizaje 1X2
El comparador incorpora una quinta fila experimental para encuentros con localía desde julio de 2026. La predicción base, los picks y la evaluación oficial siguen intactos. La forma se actualiza por jornada y se guarda solo durante la reconstrucción del historial. El entrenamiento se ejecuta fuera de los clientes. Para reproducir el corte de esta versión usa Node 24 y `node laboratorio/ml/entrenar.mjs --check` en el tag v4.0.0. Consulta laboratorio/ml/README.md y resultados.md antes de cambiar pesos o fechas. Si renuevas la muestra, sincroniza los textos de dist/index.html, web/src/app.ts y windows/escritorio.py.

## 4.1.0 · Mapa de marcadores
El mapa usa las tasas base de cada análisis. El módulo dist/mapa-goles.js suma cada marcador en los filtros compatibles antes de agrupar 5+. dist/lectura-mapa.js incorpora frecuencias de dist/referencia-mapa.js. El desplegable web y Android se calcula al abrirlo y no consulta la red. Windows recibe la matriz en windows/motor.mjs y alterna las vistas localmente. Al usar datos manuales se omite la referencia automática.
Desde la raíz con Node 24, ejecuta `node --test tests/mapa-goles.mjs` y `node laboratorio/mapa.mjs --check` sobre el catálogo de esta versión. Para regenerar el agregado usa `node laboratorio/mapa.mjs --guardar`. Si cambias el corte, revisa las fechas en lectura-mapa.js, las pruebas y la guía. La referencia descriptiva no recalibra el pronóstico.

## 4.2.0 · Diagnóstico de errores
dist/contraste.js crea una auditoría por torneo y la alimenta al recorrer el prefijo histórico. dist/diagnostico.js mantiene diferencias acumuladas entre indicadores observados y probabilidades base desde enero de 2026. Al cerrar cada fecha evalúa primero la corrección calculada con días previos y después incorpora los errores del día. El peso de cada señal es exp(2 × diferencia acumulada / (100 + partidos)) con el exponente acotado a ±0.12. Cada marcador recibe un factor 1X2 y los de las condiciones de goles que cumple. Se normalizan todas las celdas juntas. El ajuste es experimental.
La salida compartida se renderiza en dist/panel-diagnostico.js y windows/escritorio.py. Para reproducir el informe consulta laboratorio/diagnostico/README.md. No mezclar esta simulación con las previas registradas. El estado se reconstruye con el catálogo y los finales que incorpora datosPrevios, sin servicio de aprendizaje externo. Nuevos resultados solo influyen si llegan al historial. Mantener la base hasta validar otra ventana temporal independiente y estabilidad en al menos 12 torneos, según el criterio del laboratorio de aprendizaje.

## 4.3.0 · Archivo oficial y aprendizaje prospectivo
El flujo pronosticos.yml valida las pruebas y ejecuta laboratorio/registrar.mjs cada seis horas. Usa la rama pronosticos-publicos, archivo previas.json. Conservar una copia antes de intervenir. El catálogo de dist/data sigue separado. El modo diasArchivo de dist/jornada.js permite reintentar los últimos 35 días sin cambiar los siete días de la pantalla habitual. Un cierre requiere clave completa, inicio exacto, consulta vigente y final90. La primera verificación se conserva. Ante cambios de hora las capturas sustituidas quedan en reprogramadas y en el historial de Git. Una corrección de proveedor posterior a un cierre requiere revisión manual.
El módulo dist/archivo-oficial.js aplica candidato de dist/diagnostico.js a errores conocidos antes de crear cada nueva previa. Usa todas las ligas desde 30 cierres y la liga propia al alcanzar 30 en ella. Guarda las cinco probabilidades experimentales, origen y tamaño de muestra. No recalcula previas antiguas. La comparación Brier solo incluye partidos con ambas versiones y resultado confirmado. Los datos personales permanecen fuera del flujo.
Prueba desde la raíz con Node 24 mediante `node --test tests/archivo-oficial.mjs tests/veredicto.mjs`. Para ensayar el registrador usa `node laboratorio/registrar.mjs /ruta/a/copia-de-previas.json` con una copia local y curl. La interfaz usa dist/panel-archivo.js en Mis análisis y Windows evalúa el mismo módulo de agregación a través de windows/motor.mjs. La lectura requiere conexión a GitHub.

## 4.4.0 · Rendimiento y bajas
En la consulta de onces previos, dist/rotaciones.js conserva cuatro cifras por titular mediante dist/aporte.js. Los reportes de dist/parte.js se vinculan por ID de club y deportista. Los mismos objetos sirven a dist/ficha-partido.js en web y Android y a windows/escritorio.py a través de windows/motor.mjs. Los filtros de fecha y la caché del historial se mantienen. No se agregan consultas ni se cambian las probabilidades.
Desde la raíz con Node 24 ejecuta `node --test tests/aporte.mjs tests/rotaciones.mjs tests/parte.mjs`. Para repetir la comprobación con ESPN, usa una ficha con onces completos y hasta cinco partidos anteriores del torneo dentro de 120 días. Para un efecto predictivo futuro conserva primero reportes previos al inicio y comprueba su aportación fuera de muestra. Evita inferir motivos de ausencia.

## 4.5.0 · Simulación Monte Carlo
dist/montecarlo.js recibe el pronóstico del escenario seleccionado y, cuando existe, la tabla y el cruce verificado por contexto.js. Reutiliza reparto y tacticas.ataque. Genera pares independientes de uniformes pseudoaleatorios con semilla constante y usa la inversa de la distribución discreta de goles. Repite los mismos sorteos en los escenarios alternativos para aislar el cambio de tasa. La matriz oficial, las selecciones, el archivo y los ensayos siguen intactos.
El panel de dist/panel-simulacion.js se calcula al desplegarse y se invalida al cambiar el partido, las tasas o el contexto. Windows recibe los tres escenarios al analizar el detalle y alterna entre ellos sin peticiones. Compilar con Node 24 desde la raíz mediante `npx -p typescript@5.9.3 tsc -p web && node web/build.mjs`. Verificar con `node --test tests/montecarlo.mjs`.

## 4.6.0 · Lectura del directo
`dist/pulso.js` comparte las tasas restantes con `dist/lectura-vivo.js`. Con tasas constantes e independientes, dado el número de goles de cada lado, sus órdenes son equiprobables. Para un equipo que pierde por d y termina por debajo, el principio de reflexión cuenta los órdenes que alcanzan el empate reflejando los pasos hasta el primer empate. Si empata o gana al final, necesariamente alcanzó el empate. La ventana corta termina como máximo al 90′.
La serie conserva hasta seis observaciones en memoria. El relato de ESPN aporta tiros y córners por separado del modelo. La interfaz web y Android usan avisos y momento, y Windows recibe el cálculo desde motor.mjs. Se reutiliza el sondeo existente y se conserva el pronóstico previo para su evaluación.
Ejecuta `node --test tests/lectura-vivo.mjs tests/pulso.mjs tests/momento.mjs` desde la raíz.

## 4.7.0 · Confianza y aciertos
`dist/archivo-oficial.js` entrega a `dist/calibracion.js` los resultados verificados que ya pasaron los filtros de tiempo y liga. Cada decisión utiliza solo la previsión registrada. Para mercados binarios se evalúa el lado con mayor probabilidad. Los empates entre opciones quedan fuera. Se acumulan n, aciertos y suma de probabilidades por mercado y tramo. El intervalo de Wilson con z = 1.96 estima la incertidumbre de la tasa observada suponiendo independencia. Equipos repetidos y cambios de versión pueden limitar esa interpretación.
Web y APK representan el balance en `dist/panel-archivo.js`. Windows usa el mismo resultado mediante motor.mjs y escritorio.py. Cambiar el mercado reutiliza los grupos en memoria. No se guarda información adicional en previas.json. Prueba con `node --test tests/calibracion.mjs tests/archivo-oficial.mjs`.

## 4.8.0 · Activación automática en el registro oficial
El workflow pronosticos.yml ejecuta las pruebas y laboratorio/registrar.mjs cada seis horas según el horario de GitHub. Al crear una previa, dist/validacion.js revisa los últimos 120 partidos comparables como máximo, con fecha y confirmación estrictamente anteriores. Usa ensayos globales hasta que el torneo tenga 30 cierres y después solo ensayos de esa liga. Una muestra local insuficiente mantiene la referencia.
Se resta el Brier del ensayo al de la referencia, dividiendo el 1X2 por dos para igualar las escalas. Cada mercado debe tener diferencia media no negativa, con ventaja conjunta positiva en ambas mitades cronológicas. Se exigen 60 finales y 10 fechas UTC. Sobre las medias por día, la media menos dos errores estándar debe alcanzar 0.001. Es una regla de prudencia, sin garantía estadística ni independencia entre fechas.
La decisión se recalcula para cada nueva previa. Se conservan pred, ensayo y los campos antiguos. control explica la decisión y sinAjuste guarda la referencia cuando se activa. archivo-oficial.js aprende de esa referencia para evitar realimentar el ajuste. El balance muestra el rendimiento oficial y el Brier compara base y ensayo. El panel web, Android y escritorio.py leen el mismo balance. Ejecuta `node --test tests/validacion.mjs tests/archivo-oficial.mjs`.

## 4.9.0 · Perfil ofensivo
dist/escenarios.js reutiliza el recorrido de pares de goles para sumar victorias por tres o más y guardar el ejemplo de mayor masa de cada lado. dist/ataque.js obtiene el menor intervalo contiguo con al menos 80 % de masa, desempata por cobertura y después por inicio menor. El historial ya viene cortado antes de la fecha del encuentro. La muestra de hasta diez resultados por equipo se presenta como contexto descriptivo. No modifica las tasas. Web y Android usan panel-escenarios.js, Windows recibe el mismo desglose en escritorio.py por motor.mjs.
Ejecutar `node --test tests/ataque.mjs tests/escenarios.mjs` y `node evaluar_modelo.mjs --csv 2025-01-01 | node laboratorio/ataque.mjs`. La simulación histórica de 2026 dio 575 aciertos centrales, 571 de moda y 1535 entre los tres marcadores más probables en 4905 partidos. Se estimaron 881 goleadas frente a 817 observadas. Escalar la probabilidad por la razón observada en 2025 redujo el Brier en 0.00018, inferior a dos errores estándar aproximados de 0.00034. No se activó esa corrección. El ensayo no equivale al registro oficial.

## 5.0.0 · Centro de inteligencia
web/src/app.ts entrega al panel la proyección previa y los identificadores. Al refrescar la ficha, panel-centro.js comparte con ficha-partido.js las consultas históricas de rotaciones.js. El turno de petición descarta respuestas de otros cruces. En Windows, escritorio.py combina las respuestas sin bloquear Tk y envía el vector y los informes a motor.mjs. Ambos usan dist/centro.js. Compilar con `npx -p typescript@5.9.3 tsc -p web && node web/build.mjs`. Ejecutar `node --test tests/centro.mjs tests/rotaciones.mjs`.
Cada club necesita tres de los últimos cinco onces y al menos ocho jugadores con 60 % de titularidades. Se restan los presentes al número de habituales limitado a once. Con tres a cinco ausencias se aplica 0.93 a la tasa propia y con seis o más, 0.83. Son los factores del simulador de plantilla, sin validación causal. Se calcula una sola vez sobre la base y jamás sobre un ajuste anterior. La proyección alternativa no se registra, no entrena el modelo y no modifica picks. Las confirmaciones incompletas, obsoletas o fuera de plazo no autorizan escenarios nuevos.

## 5.1–5.4 · Actualización conjunta
5.1 reutiliza los onces históricos de rotaciones.js. Para cada titular confirmado, dist/individual.js cuenta partidos con al menos un evento. Con n ≥ 3 y al menos diez observaciones de otros titulares, estima (casos + 5 × frecuencia del resto) / (n + 5). La frecuencia del resto añade medio caso y una observación. Son estimaciones exploratorias, sin ajuste de minutos, posición ni rival. Tarjeta significa amarilla o roja y se requiere conocer ambas para afirmar cero.
5.2 usa dist/data/disciplina.json. Se regenera con `python laboratorio/arbitraje.py` desde la raíz. Fuentes [Football-Data Premier 2025/26](https://www.football-data.co.uk/mmz4281/2526/E0.csv), designaciones de arbitros-jornada.json y fichas finales de ESPN por competición e ID. Se descartan el encuentro actual y días iguales o posteriores en UTC. La correspondencia E0 mediante inicial y apellido puede ser ambigua. La muestra es estática y parcial. Hay 483 finales en 14 torneos y 467 con juez identificado, incluidos 380 abreviados de E0.
5.3 calcula retorno hipotético p × cuota decimal − 1 y variación relativa desde apertura en cuotas.js. Solo usa mercados completos de un operador con margen normal y probabilidad válida. Señal orientativa desde 5 % y 3 puntos sobre la probabilidad sin margen. No mide rentabilidad real.
5.4 combina datos existentes de ESPN y Open-Meteo en carga.js. Intervalo inferior a 72 h, cuatro partidos en catorce días, 1000 km entre sedes, diferencia de al menos 24 h con calendario completo, 1500 m, sensación de 32 °C o 5 °C, 30 km/h de viento y 1 mm o 60 % de lluvia son umbrales descriptivos. Se omite comparar el descanso si hay un partido intermedio. Las cuatro lecturas se mantienen separadas de los pronósticos oficiales.
Ejecuta `node --test tests/analisis54.mjs` y las pruebas generales. Web y APK usan ficha-partido.js y radar.js. Windows usa motor.mjs y escritorio.py.

### 5.4.1 · Directo compacto
dist/momento.js clasifica el relato de ESPN y dist/ritmo.js interpola conteos hasta el minuto observado. dist/directo.js crea los desplegables una vez por tarjeta. Windows recibe las mismas series desde windows/motor.mjs y las pinta en escritorio.py. Android consume dist. No se añaden consultas, datos personales ni cambios al modelo. Para probar, ejecutar node --test tests/ritmo.mjs y abrir dos apartados del directo durante una actualización.

### Continuidad del sitio público
El aviso en dist/index.html corre separado de app.js y solo en el dominio de Cancha Lab. Observa el estado de #loading y se retira cuando finaliza la inicialización. Ante un fallo del módulo o una espera superior a 12 s inicia una cuenta de 30 s. dist/continuidad.js solo interviene al navegar a la raíz o a index.html si el servidor ya no entrega el documento. No usa Cache Storage ni interviene en consultas de resultados. Validar con un fallo de app.js, recarga recuperada y una navegación sin red tras instalar el service worker.

### Comprobación de Windows después de publicar
El flujo Verificar descargas de Windows se ejecuta tras una publicación correcta o manualmente desde Actions. Revisa la última versión estable en un equipo temporal sin permisos de escritura en el repositorio. Si falla, consulta el paso y la versión indicados antes de reemplazar binarios.

### 5.5.0 · Portada y rendimiento
Trabaja en web/src/app.ts y genera dist/app.js con Node 24 y node web/build.mjs. El HTML reserva el marcador y prioriza dos fuentes WOFF2. El CSS aplaza el pintado inferior si existe content-visibility. IntersectionObserver detiene la rotación fuera de pantalla. Sin ese recurso siguen funcionando los controles y la pausa de pestaña. La navegación manual tiene prioridad sobre respuestas tardías. El primer análisis crea los selectores de mercados y los conserva. La web estática omite la consulta local a Gemini, que sigue disponible en el servidor propio.
En Windows, escritorio.py reutiliza la imagen por tema y tamaño y evita repintar al llegar al límite del scroll. La posición se calcula con los resultados disponibles. Android comparte la portada de dist. No se alteran modelos ni datos.

### 5.5.1 · Portada sin resultados antiguos
dist/portada.js aplica siete días móviles, orden por inicio, clave por liga y evento y límite de 13. windows/motor.mjs entrega ese orden a escritorio.py. La portada de Windows filtra también al escoger liga. web/src/app.ts conserva localmente solo resúmenes de finales para interrupciones de ESPN. El histórico para el modelo sigue separado. dist/logos-ligas.js y Windows usan los PNG existentes de assets/flags. windows/build.py debe incluirlos al empaquetar. Ejecutar node --test tests/portada.mjs al modificar el catálogo.

### 5.6.0 · Selector de resultados
web/src/app.ts utiliza el diálogo existente y construye las filas solo al pulsar Ver todos. Identifica cada partido por liga e ID al seleccionar, incluso si cambió la lista abierta. El botón de reintento fuerza la fuente de jornada sin abrir una segunda consulta simultánea. dist/index.html y dist/estilos.css se empaquetan junto con dist/app.js para Android. Windows usa Vista.ver_finales y Vista.elegir_final con la clave del motor. Verifica los ceros y el estado de rotación en windows/prueba.py. Las ediciones experimentales Lite no incluyen este carrusel.

### 5.7.0 · Búsqueda y skills
dist/explorar.js prepara el filtro por palabras para dist/cartelera.js y dist/directo.js. Se aplica a tarjetas y alertas sin modificar las estadísticas. windows/escritorio.py implementa la misma regla en Python. Los casos de regresión están en tests/cartelera.mjs, tests/explorar.mjs y windows/prueba.py.

Las guías de desarrollo están en .agents/skills. Ejecuta `npx skills list` desde la raíz para comprobar que el agente las detecta. Si no usas ese CLI, comparte con otra IA el SKILL.md que corresponda. El navegador de prueba necesita Python con Playwright y Chromium. En un entorno virtual ejecuta `python -m pip install playwright`, `python -m playwright install chromium` y `python laboratorio/revisar_buscador.py`. La prueba sirve dist en una dirección local temporal y bloquea las peticiones HTTPS de la página.

En 5.8.0 la jornada diaria de dist/jornada.js avisa al recibir cada liga. dist/directo.js usa la misma caché del directo en todas las vistas. dist/avisos.js mantiene la referencia global separada de los filtros locales de fase y VAR, y encola los avisos sin mover el foco. dist/pulso.js prepara el evento y valida la paleta para web, Android y windows/motor.mjs. windows/escritorio.py dibuja las tarjetas y usa el timbre de Tk. La primera lectura y las pausas superiores a dos minutos no generan avisos retrospectivos. Prueba con node --test tests/pulso.mjs y python windows/prueba.py en un entorno gráfico.

5.9.0 · dist/pulso.js valida reloj y marcador antes de llamar a desenlace en dist/lectura-vivo.js. pendientes usa las tasas a 90 minutos y devuelve dos filas de presentación. dist/avisos.js y windows/escritorio.py consumen la misma lista. No escribe resultados ni el historial. Casos en tests/lectura-vivo.mjs.

5.10.0 · formaSede en dist/picks.js recorre hacia atrás el historial anterior al inicio recibido por informePicks. Devuelve sedes con título, serie y detalle para pintarPicks en web/src/app.ts y el panel de windows/escritorio.py. Cada club se analiza por separado. La muestra deduplicada de picks se mantiene independiente. Ver tests/picks.mjs.

5.11.0 · rangosGoles en dist/picks.js agrupa los repartos ya calculados. El índice del total es el menor entre 2 y la parte entera de la mitad del total de goles. porcentajes de web/src/partidos.ts reparte el redondeo por restos mayores. Web y Android dibujan las barras de web/src/app.ts con dist/estilos.css. Windows consume los mismos grupos en ver_rangos. No se cambia el marcador central.

5.12.0 · combinar en dist/picks.js recorre una sola vez los marcadores para la combinación elegida y sus subconjuntos. Antes se repetía el recorrido por subconjunto. Los ocho acumuladores conservan la masa y un ejemplo por máscara. El cliente recibe solo textos, selección y probabilidad. La comparación con 079a014 en 400 pares de tasas de 0.2 a 4 sin antecedentes mantuvo picks y grupos, con diferencia máxima de 1.67 × 10⁻¹⁵. No se midió aceleración ni mejora predictiva. GEMINI.md enlaza los flujos, pruebas y publicación.

Windows 5.12.0 · La primera ejecución de Actions 53293454274 de 5.10 quedó en el diálogo de actualización. El registro no especifica el error de red. windows/actualizador.py reintenta una vez la lectura de la versión estable ante timeout, conexión interrumpida o HTTP 502, 503 y 504. Respeta el límite global de ocho segundos de comprobar. Las descargas y la validación del certificado, URL, versión y hash conservan sus controles. tests/test_actualizador.py simula cortes y respuestas denegadas.

5.13.0 · android/src/Cancha.java conecta el ciclo de vida y el retorno de Ajustes con Actualizacion.java. Oferta.elegir toma la versión estable más alta de las diez últimas entregas y exige URL canónica, tamaño y SHA-256 de GitHub. La descarga temporal se valida contra el paquete, versión y certificado instalado antes de crear una sesión PackageInstaller. Resultado recibe solo el estado de la sesión activa. El permiso REQUEST_INSTALL_PACKAGES requiere intervención del usuario. android/build.py compila todos los Java de android/src. android/probar.sh ejecuta prueba_actualizacion.py con firma de prueba y transporte simulado antes de las pruebas de navegación. No se usa el navegador para esa descarga.

Prueba Android 5.13 · La ejecución 53314859231 verificó la versión nueva y la persistencia del archivo, pero no encontró la portada después del reemplazo. android/probar.sh separa la instalación de la comprobación de inicio en frío. Vuelve al inicio del emulador, detiene el proceso sin borrar datos y registra la ventana activa antes de comprobar la navegación.
