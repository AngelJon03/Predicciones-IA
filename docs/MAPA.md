# Mapa del código de Cancha Lab

225 archivos de código, configuración y pruebas. [Cómo retomar el proyecto](CONTEXTO.md) · [Bitácora](bitacora/)

Generado con `python docs/mapa.py`. Edita las descripciones en [modulos.txt](modulos.txt).
Los enlaces de dependencias cubren importaciones locales reconocibles en Python y JavaScript/TypeScript. Los símbolos son funciones y clases públicas de nivel superior de Python y exportaciones directas habituales de JS/TS. Las llamadas por procesos, archivos y red se explican en la guía. La ausencia de enlaces no implica que un archivo esté sin uso.

[Raíz](#grupo-0) · [.github/workflows](#grupo-1) · [.openai](#grupo-2) · [android-widget](#grupo-3) · [android-widget/res/layout](#grupo-4) · [android-widget/res/xml](#grupo-5) · [android](#grupo-6) · [android/src](#grupo-7) · [app-flutter](#grupo-8) · [app-flutter/lib](#grupo-9) · [core-rust](#grupo-10) · [dist](#grupo-11) · [dist/modelo](#grupo-12) · [docs](#grupo-13) · [laboratorio](#grupo-14) · [laboratorio/calibracion](#grupo-15) · [laboratorio/contraste](#grupo-16) · [laboratorio/diagnostico](#grupo-17) · [laboratorio/ml](#grupo-18) · [packages/modelo](#grupo-19) · [tests](#grupo-20) · [tools/actualizador-go](#grupo-21) · [tools](#grupo-22) · [web](#grupo-23) · [web/src](#grupo-24) · [windows](#grupo-25)

<a id="grupo-0"></a>

## Raíz

### [.gitattributes](../.gitattributes)

Indica a GitHub cómo clasificar las fuentes y el código generado por Transcrypt.

### [.gitignore](../.gitignore)

Excluye del control de versiones archivos locales y productos de compilación.

### [Iniciar Cancha Lab.bat](../Iniciar%20Cancha%20Lab.bat)

Inicia la aplicación local de Python en Windows.

### [actualizar_competiciones.py](../actualizar_competiciones.py)

Actualiza los cinco torneos UEFA y femeniles de competiciones.json.

- Símbolos principales · `guardar_json`, `dia_partido`, `sedes`, `catalogo_actual`, `escudo`, `datos_mercado`, `anuales_liga_f`, `construir`, `actualizar`
- Importa · [actualizar_enfrentamientos.py](../actualizar_enfrentamientos.py), [fuentes_competiciones.py](../fuentes_competiciones.py), [ocasiones.py](../ocasiones.py)
- Lo importan · [actualizar_ligas_nuevas.py](../actualizar_ligas_nuevas.py)

### [actualizar_datos.py](../actualizar_datos.py)

Descarga resultados finalizados para el catálogo inicial de ligas.

- Símbolos principales · `descargar`, `leer_liga`, `actualizar`
- Importa · [escudos.py](../escudos.py), [ocasiones.py](../ocasiones.py)
- Lo importan · [actualizar_enfrentamientos.py](../actualizar_enfrentamientos.py), [actualizar_estadisticas.py](../actualizar_estadisticas.py)

### [actualizar_enfrentamientos.py](../actualizar_enfrentamientos.py)

Reconstruye los cruces directos de los clubes seleccionables.

- Símbolos principales · `escribir`, `descargar`, `compactar_evento`, `calendario`, `csv_filas`, `fecha_fd`, `id_par`, `Archivo`, `cache_fd`, `datos_fd`, `clubes_pendientes`, `completar_espn`, `exportar`, `actualizar_h2h`
- Importa · [actualizar_datos.py](../actualizar_datos.py), [amistosos.py](../amistosos.py), [cobertura.py](../cobertura.py)
- Lo importan · [actualizar_competiciones.py](../actualizar_competiciones.py), [actualizar_ligas_nuevas.py](../actualizar_ligas_nuevas.py), [fuentes_competiciones.py](../fuentes_competiciones.py)

### [actualizar_estadisticas.py](../actualizar_estadisticas.py)

Prepara las muestras históricas de córners y tarjetas.

- Símbolos principales · `descargar`, `entero`, `total`, `europa`, `america`, `actualizar`
- Importa · [actualizar_datos.py](../actualizar_datos.py), [escudos.py](../escudos.py)
- Lo importan · [actualizar_ligas_nuevas.py](../actualizar_ligas_nuevas.py)

### [actualizar_fotos_jugadores.py](../actualizar_fotos_jugadores.py)

Vincula convocatorias de ESPN y fichas de FotMob por encuentro.

- Símbolos principales · `descargar`, `guardar`, `normalizar`, `identidad`, `plantilla`, `identificar_por_nacimiento`, `firma`, `ejecutar`

### [actualizar_ligas_nuevas.py](../actualizar_ligas_nuevas.py)

Actualiza ligas-nuevas.json con Arabia Saudita y Turquía.

- Símbolos principales · `construir`, `actualizar`
- Importa · [actualizar_competiciones.py](../actualizar_competiciones.py), [actualizar_enfrentamientos.py](../actualizar_enfrentamientos.py), [actualizar_estadisticas.py](../actualizar_estadisticas.py), [fuentes_competiciones.py](../fuentes_competiciones.py), [ocasiones.py](../ocasiones.py)

### [actualizar_tecnicos.py](../actualizar_tecnicos.py)

Coteja entrenadores de FotMob con los eventos de ESPN.

- Símbolos principales · `descargar`, `foto`, `plantilla`, `extraer`, `actualizar`

### [amistosos.py](../amistosos.py)

Recupera amistosos finalizados de clubes identificados en ESPN.

- Símbolos principales · `cargar_amistosos`
- Lo importan · [actualizar_enfrentamientos.py](../actualizar_enfrentamientos.py)

### [app.py](../app.py)

Sirve dist y las rutas locales de cuotas y Gemini. No se ejecuta en el alojamiento estático.

- Símbolos principales · `CanchaHandler`, `probar_gemini`, `cerrar_local`, `SalidaSilenciosa`
- Importa · [cuotas_locales.py](../cuotas_locales.py), [gemini_cancha.py](../gemini_cancha.py), [informe_local.py](../informe_local.py)

### [cobertura.py](../cobertura.py)

Audita la cobertura de los primeros equipos y el origen de cada resultado.

- Símbolos principales · `origen`, `cargar_referencias`, `verificar_carreras`, `prueba_sofa`, `auditar`, `motivo`, `link`, `informe`
- Lo importan · [actualizar_enfrentamientos.py](../actualizar_enfrentamientos.py)

### [cuotas_locales.py](../cuotas_locales.py)

Registra observaciones de momios en SQLite para consultar su evolución local.

- Símbolos principales · `consultar`, `compactar`, `Historial`, `Recolector`
- Lo importan · [android/build.py](../android/build.py), [app.py](../app.py), [informe_local.py](../informe_local.py), [laboratorio/comprobar.py](../laboratorio/comprobar.py), [tests/test_cuotas_locales.py](../tests/test_cuotas_locales.py), [windows/escritorio.py](../windows/escritorio.py)

### [escudos.py](../escudos.py)

Mantiene la identidad de clubes al preparar sus escudos.

- Símbolos principales · `normalizar`, `actualizar_escudos`
- Lo importan · [actualizar_datos.py](../actualizar_datos.py), [actualizar_estadisticas.py](../actualizar_estadisticas.py)

### [evaluar_modelo.mjs](../evaluar_modelo.mjs)

Compara 3.0 y 3.1 por fechas y mide el error por competición.

- Importa · [dist/fuerzas.js](../dist/fuerzas.js), [dist/modelo/predicciones.js](../dist/modelo/predicciones.js)

### [fuentes_competiciones.py](../fuentes_competiciones.py)

Adaptadores de resultados para los torneos adicionales.

- Símbolos principales · `json_cache`, `anual`, `calendario_club`, `periodo_final`, `seleccionados`, `mexico_femenil`
- Importa · [actualizar_enfrentamientos.py](../actualizar_enfrentamientos.py)
- Lo importan · [actualizar_competiciones.py](../actualizar_competiciones.py), [actualizar_ligas_nuevas.py](../actualizar_ligas_nuevas.py)

### [gemini_cancha.py](../gemini_cancha.py)

Prepara y procesa la consulta opcional de Gemini desde Python.

- Símbolos principales · `AnalisisGemini`
- Lo importan · [app.py](../app.py), [tests/test_gemini_cancha.py](../tests/test_gemini_cancha.py)

### [informe_local.py](../informe_local.py)

Resume observaciones locales y permite consultar la jornada bajo demanda.

- Símbolos principales · `historial_por_liga`, `jornada`
- Importa · [cuotas_locales.py](../cuotas_locales.py)
- Lo importan · [app.py](../app.py)

### [ocasiones.py](../ocasiones.py)

Extrae indicadores de ocasiones observadas en partidos terminados.

- Símbolos principales · `pareja`, `football_data`, `espn`, `clave`
- Lo importan · [actualizar_competiciones.py](../actualizar_competiciones.py), [actualizar_datos.py](../actualizar_datos.py), [actualizar_ligas_nuevas.py](../actualizar_ligas_nuevas.py)

### [predicciones.py](../predicciones.py)

Calcula la distribución de goles y los resultados. Es la fuente del módulo Transcrypt.

- Símbolos principales · `tasa_goles`, `reparto`, `analizar`, `desde_tasas`
- Lo importan · [core-rust/paridad.py](../core-rust/paridad.py)

### [preparar_retratos_tecnicos.py](../preparar_retratos_tecnicos.py)

Prepara los recursos de imagen de los entrenadores.

- Símbolos principales · `preparar`

<a id="grupo-1"></a>

## .github/workflows

### [.github/workflows/android-exportar.yml](../.github/workflows/android-exportar.yml)

Prepara la transferencia del artefacto para la firma privada.

### [.github/workflows/android-publicar.yml](../.github/workflows/android-publicar.yml)

Adjunta la APK firmada y su suma al borrador de la versión.

### [.github/workflows/android.yml](../.github/workflows/android.yml)

Compila y prueba en emulador la APK sin firmar.

### [.github/workflows/comprobar-windows.yml](../.github/workflows/comprobar-windows.yml)

Descarga la versión estable, verifica integridad, reinstalación, acceso directo y arranque del cliente principal y Lite en Windows.

### [.github/workflows/documentacion.yml](../.github/workflows/documentacion.yml)

Detecta código sin entrada en el mapa o sin ficha de cambios en el envío.

### [.github/workflows/laboratorio.yml](../.github/workflows/laboratorio.yml)

Ejecuta la validación del catálogo y del modelo.

### [.github/workflows/lite.yml](../.github/workflows/lite.yml)

Cliente Flutter con FFI de Rust · lite.yml

### [.github/workflows/paquete.yml](../.github/workflows/paquete.yml)

Prueba y distribuye el motor JavaScript en el registro de GitHub.

### [.github/workflows/pronosticos.yml](../.github/workflows/pronosticos.yml)

Programa el registro de previsiones en la rama pronosticos-publicos.

### [.github/workflows/publicar.yml](../.github/workflows/publicar.yml)

Comprueba los dos binarios, sus sumas y la firma de Android antes de publicar.

### [.github/workflows/windows.yml](../.github/workflows/windows.yml)

Construye, instala, prueba y adjunta el ejecutable de Windows.

<a id="grupo-2"></a>

## .openai

### [.openai/hosting.json](../.openai/hosting.json)

Configura Sites para servir dist como raíz estática.

<a id="grupo-3"></a>

## android-widget

### [android-widget/Favorito.kt](../android-widget/Favorito.kt)

Widget Kotlin de equipo favorito · Favorito.kt

<a id="grupo-4"></a>

## android-widget/res/layout

### [android-widget/res/layout/favorito.xml](../android-widget/res/layout/favorito.xml)

Widget Kotlin de equipo favorito · favorito.xml

<a id="grupo-5"></a>

## android-widget/res/xml

### [android-widget/res/xml/favorito.xml](../android-widget/res/xml/favorito.xml)

Widget Kotlin de equipo favorito · favorito.xml

<a id="grupo-6"></a>

## android

### [android/AndroidManifest.xml](../android/AndroidManifest.xml)

Define versión, compatibilidad, permisos y actividad de Android.

### [android/build.py](../android/build.py)

Empaqueta recursos web y código Android en la APK sin firmar.

- Símbolos principales · `run`
- Importa · [cuotas_locales.py](../cuotas_locales.py)

### [android/navegacion.py](../android/navegacion.py)

Comprueba las pantallas mediante textos y coordenadas del emulador.

- Símbolos principales · `adb`, `tocar`

### [android/probar.sh](../android/probar.sh)

Ejecuta las comprobaciones de la APK mediante Android Debug Bridge.

### [android/prueba_actualizacion.py](../android/prueba_actualizacion.py)

Construye una base efímera en CI, simula la descarga y verifica el reemplazo en el emulador.

- Símbolos principales · `ejecutar`, `pulsar`, `construir`

<a id="grupo-7"></a>

## android/src

### [android/src/Actualizacion.java](../android/src/Actualizacion.java)

Descubre entregas estables, valida la firma y transfiere el APK al instalador de Android.

### [android/src/Cancha.java](../android/src/Cancha.java)

Aloja la interfaz de dist en WebView y gestiona la navegación nativa.

<a id="grupo-8"></a>

## app-flutter

### [app-flutter/build.py](../app-flutter/build.py)

Cliente Flutter con FFI de Rust · build.py

- Símbolos principales · `run`

### [app-flutter/catalogo.mjs](../app-flutter/catalogo.mjs)

Cliente Flutter con FFI de Rust · catalogo.mjs

- Importa · [dist/fuerzas.js](../dist/fuerzas.js)

<a id="grupo-9"></a>

## app-flutter/lib

### [app-flutter/lib/main.dart](../app-flutter/lib/main.dart)

Cliente Flutter con FFI de Rust · main.dart

<a id="grupo-10"></a>

## core-rust

### [core-rust/build.sh](../core-rust/build.sh)

Núcleo Rust y paridad WASM · build.sh

### [core-rust/lib.rs](../core-rust/lib.rs)

Núcleo Rust y paridad WASM · lib.rs

### [core-rust/paridad.py](../core-rust/paridad.py)

Núcleo Rust y paridad WASM · paridad.py

- Importa · [predicciones.py](../predicciones.py)

<a id="grupo-11"></a>

## dist

### [dist/aciertos.js](../dist/aciertos.js)

Guarda la agenda de previsiones y presenta aciertos y fallos.

- Símbolos principales · `guardarAgenda`, `pintarAciertos`
- Importa · [dist/ficha-partido.js](../dist/ficha-partido.js), [dist/veredicto.js](../dist/veredicto.js)
- Lo importan · [dist/cartelera.js](../dist/cartelera.js), [dist/directo.js](../dist/directo.js)

### [dist/alineaciones.js](../dist/alineaciones.js)

Distribuye titulares por línea y reconstruye cambios y tarjetas de la ficha.

- Símbolos principales · `jugadorFicha`, `lineasTitulares`, `jugadasESPN`, `cambiosESPN`, `onceEnJuego`, `retrato`, `fichaJugador`, `pintarCancha`
- Importa · [dist/catalogo-retratos.js](../dist/catalogo-retratos.js), [dist/femenil.js](../dist/femenil.js), [dist/fotos-jugadores.js](../dist/fotos-jugadores.js), [dist/retratos.js](../dist/retratos.js)
- Lo importan · [dist/ficha-partido.js](../dist/ficha-partido.js), [dist/parte.js](../dist/parte.js), [tests/alineaciones.mjs](../tests/alineaciones.mjs)

### [dist/aporte.js](../dist/aporte.js)

Extrae métricas de titularidades anteriores y relaciona bajas, banca y cuota de goles sin alterar el modelo.

- Símbolos principales · `rendimiento`, `aporte`
- Lo importan · [dist/rotaciones.js](../dist/rotaciones.js), [tests/analisis54.mjs](../tests/analisis54.mjs), [tests/aporte.mjs](../tests/aporte.mjs)

### [dist/app.js](../dist/app.js)

Conecta el catálogo, la navegación y las vistas del análisis.

- Importa · [dist/cartelera.js](../dist/cartelera.js), [dist/contexto.js](../dist/contexto.js), [dist/contraste.js](../dist/contraste.js), [dist/cuotas.js](../dist/cuotas.js), [dist/directo.js](../dist/directo.js), [dist/escudos-locales.js](../dist/escudos-locales.js), [dist/estimaciones.js](../dist/estimaciones.js), [dist/explorar.js](../dist/explorar.js), [dist/ficha-partido.js](../dist/ficha-partido.js), [dist/fuerzas.js](../dist/fuerzas.js), [dist/historial.js](../dist/historial.js), [dist/horario-historico.js](../dist/horario-historico.js), [dist/jornada.js](../dist/jornada.js), [dist/logos-ligas.js](../dist/logos-ligas.js), [dist/marcadores.js](../dist/marcadores.js), [dist/menu.js](../dist/menu.js), [dist/panel-archivo.js](../dist/panel-archivo.js), [dist/panel-centro.js](../dist/panel-centro.js), [dist/panel-diagnostico.js](../dist/panel-diagnostico.js), [dist/panel-escenarios.js](../dist/panel-escenarios.js), [dist/panel-mapa.js](../dist/panel-mapa.js), [dist/panel-simulacion.js](../dist/panel-simulacion.js), [dist/parte.js](../dist/parte.js), [dist/partidos.js](../dist/partidos.js), [dist/picks.js](../dist/picks.js), [dist/portada.js](../dist/portada.js), [dist/pronostico-personal.js](../dist/pronostico-personal.js), [dist/radar.js](../dist/radar.js), [dist/recomendaciones.js](../dist/recomendaciones.js), [dist/rendimiento.js](../dist/rendimiento.js), [dist/temporada.js](../dist/temporada.js), [dist/tendencias.js](../dist/tendencias.js)

### [dist/aprendizaje.js](../dist/aprendizaje.js)

Variables y normalización del comparador logístico 1X2 que comparten los tres clientes.

- Símbolos principales · `variables`, `estimar`
- Lo importan · [dist/contraste.js](../dist/contraste.js), [laboratorio/ml/entrenar.mjs](../laboratorio/ml/entrenar.mjs), [tests/aprendizaje.mjs](../tests/aprendizaje.mjs)

### [dist/archivo-oficial.js](../dist/archivo-oficial.js)

Valida los cierres, calcula los errores previos y compara versiones registradas antes del inicio en los tres clientes.

- Símbolos principales · `completar`, `registros`, `aprender`, `balance`
- Importa · [dist/calibracion.js](../dist/calibracion.js), [dist/diagnostico.js](../dist/diagnostico.js), [dist/validacion.js](../dist/validacion.js), [dist/veredicto.js](../dist/veredicto.js)
- Lo importan · [dist/panel-archivo.js](../dist/panel-archivo.js), [laboratorio/registrar.mjs](../laboratorio/registrar.mjs), [tests/archivo-oficial.mjs](../tests/archivo-oficial.mjs), [tests/calibracion.mjs](../tests/calibracion.mjs), [tests/validacion.mjs](../tests/validacion.mjs), [windows/motor.mjs](../windows/motor.mjs)

### [dist/ataque.js](../dist/ataque.js)

Calcula rangos de goles y compara producción ofensiva reciente con goles encajados por el rival.

- Símbolos principales · `perfilAtaque`
- Lo importan · [dist/escenarios.js](../dist/escenarios.js)

### [dist/avisos.js](../dist/avisos.js)

Presenta el registro de alertas y las probabilidades durante el partido.

- Símbolos principales · `iniciarAvisos`, `pintarProyeccion`
- Importa · [dist/lectura-vivo.js](../dist/lectura-vivo.js), [dist/pulso.js](../dist/pulso.js)
- Lo importan · [dist/directo.js](../dist/directo.js)

### [dist/calibracion.js](../dist/calibracion.js)

Agrupa las selecciones oficiales por confianza y calcula el intervalo de Wilson para sus aciertos.

- Símbolos principales · `decisiones`, `calibracion`
- Lo importan · [dist/archivo-oficial.js](../dist/archivo-oficial.js)

### [dist/carga.js](../dist/carga.js)

Consulta calendarios ESPN y geolocalización Open-Meteo para comparar carga, intervalos y sedes en tres clientes.

- Símbolos principales · `distancia`, `historialCarga`, `crearCarga`, `filasCarga`, `notaCarga`, `contextoCarga`
- Importa · [dist/clima.js](../dist/clima.js), [dist/sede.js](../dist/sede.js)
- Lo importan · [dist/ficha-partido.js](../dist/ficha-partido.js), [tests/analisis54.mjs](../tests/analisis54.mjs), [tests/carga.mjs](../tests/carga.mjs), [windows/motor.mjs](../windows/motor.mjs)

### [dist/cartelera.js](../dist/cartelera.js)

Filtra encuentros programados para seleccionar un pronóstico.

- Símbolos principales · `coincide`, `crearCartelera`
- Importa · [dist/aciertos.js](../dist/aciertos.js), [dist/explorar.js](../dist/explorar.js), [dist/jornada.js](../dist/jornada.js), [dist/logos-ligas.js](../dist/logos-ligas.js), [dist/partidos.js](../dist/partidos.js), [dist/resumen-previo.js](../dist/resumen-previo.js), [dist/seguimiento.js](../dist/seguimiento.js)
- Lo importan · [dist/app.js](../dist/app.js), [tests/cartelera.mjs](../tests/cartelera.mjs)

### [dist/catalogo-retratos.js](../dist/catalogo-retratos.js)

Relaciona cuerpos técnicos, retratos locales e identificadores de FotMob.

- Símbolos principales · `cuerposTecnicos`, `fotosLocales`, `idsFotMob`
- Lo importan · [dist/alineaciones.js](../dist/alineaciones.js), [dist/ficha-partido.js](../dist/ficha-partido.js)

### [dist/centro.js](../dist/centro.js)

Calcula el escenario experimental de rotación a partir de la previa y dos onces confirmados.

- Símbolos principales · `centro`
- Importa · [dist/modelo/predicciones.js](../dist/modelo/predicciones.js), [dist/partidos.js](../dist/partidos.js)
- Lo importan · [dist/panel-centro.js](../dist/panel-centro.js), [tests/centro.mjs](../tests/centro.mjs), [windows/motor.mjs](../windows/motor.mjs)

### [dist/clima.js](../dist/clima.js)

Consulta el tiempo asociado a la sede y al momento del partido.

- Símbolos principales · `punto`, `localizar`, `crearConsultaClima`, `entorno`
- Lo importan · [dist/carga.js](../dist/carga.js), [dist/ficha-partido.js](../dist/ficha-partido.js), [tests/carga.mjs](../tests/carga.mjs), [tests/clima.mjs](../tests/clima.mjs), [windows/motor.mjs](../windows/motor.mjs)

### [dist/contexto.js](../dist/contexto.js)

Recorta datos previos y aporta clasificación y contexto de eliminatorias.

- Símbolos principales · `datosPrevios`, `tablaEquipos`, `emparejar`, `margenVuelta`, `crearConsultaContexto`
- Importa · [dist/fuerzas.js](../dist/fuerzas.js), [dist/historial.js](../dist/historial.js), [dist/jornada.js](../dist/jornada.js), [dist/modelo/predicciones.js](../dist/modelo/predicciones.js), [dist/sede.js](../dist/sede.js), [dist/temporada.js](../dist/temporada.js)
- Lo importan · [dist/app.js](../dist/app.js), [tests/modelo-contextual.mjs](../tests/modelo-contextual.mjs), [windows/motor.mjs](../windows/motor.mjs)

### [dist/continuidad.js](../dist/continuidad.js)

Da una respuesta temporal a navegaciones fallidas en el sitio público, sin guardar contenido ni interceptar estadísticas.

### [dist/contraste.js](../dist/contraste.js)

Compara Elo, Dixon-Coles y su combinación por fecha sin alterar la estimación de referencia.

- Símbolos principales · `corregir`, `crearContraste`, `recorrer`, `contraste`
- Importa · [dist/aprendizaje.js](../dist/aprendizaje.js), [dist/diagnostico.js](../dist/diagnostico.js), [dist/fuerzas.js](../dist/fuerzas.js), [dist/modelo/predicciones.js](../dist/modelo/predicciones.js), [dist/pesos-ml.js](../dist/pesos-ml.js)
- Lo importan · [dist/app.js](../dist/app.js), [laboratorio/contraste/evaluar.mjs](../laboratorio/contraste/evaluar.mjs), [laboratorio/descanso.mjs](../laboratorio/descanso.mjs), [laboratorio/diagnostico/evaluar.mjs](../laboratorio/diagnostico/evaluar.mjs), [laboratorio/mapa.mjs](../laboratorio/mapa.mjs), [laboratorio/ml/entrenar.mjs](../laboratorio/ml/entrenar.mjs), [tests/aprendizaje.mjs](../tests/aprendizaje.mjs), [tests/contraste.mjs](../tests/contraste.mjs), [tests/diagnostico.mjs](../tests/diagnostico.mjs), [windows/motor.mjs](../windows/motor.mjs)

### [dist/coordenadas-estadios.js](../dist/coordenadas-estadios.js)

Mapa de coordenadas para localizar estadios en la consulta de clima.

- Símbolos principales · `coordenadasEstadios`
- Lo importan · [dist/sede.js](../dist/sede.js)

### [dist/cruces-pendientes.html](../dist/cruces-pendientes.html)

Informe de cruces con historial incompleto para consultar la cobertura.

### [dist/cuenta-regresiva.js](../dist/cuenta-regresiva.js)

Actualiza el tiempo que falta para el inicio programado.

- Símbolos principales · `textoCuentaRegresiva`, `montarCuentaRegresiva`
- Lo importan · [dist/directo.js](../dist/directo.js), [dist/ficha-partido.js](../dist/ficha-partido.js), [tests/alineaciones.mjs](../tests/alineaciones.mjs)

### [dist/cuotas.js](../dist/cuotas.js)

Valida y compara precios de una misma casa con el modelo en los tres clientes.

- Símbolos principales · `convertirMomio`, `mercadosESPN`, `iniciarCuotas`, `revisarMercado`, `revisarESPN`, `lecturaPrecio`
- Lo importan · [dist/app.js](../dist/app.js), [dist/radar.js](../dist/radar.js), [tests/analisis54.mjs](../tests/analisis54.mjs), [tests/cuotas.mjs](../tests/cuotas.mjs), [windows/motor.mjs](../windows/motor.mjs)

### [dist/diagnostico.js](../dist/diagnostico.js)

Acumula errores al cerrar la jornada y contrasta la base con una distribución corregida por competición.

- Símbolos principales · `mercados`, `candidato`, `bloque`, `crearDiagnostico`
- Importa · [dist/modelo/predicciones.js](../dist/modelo/predicciones.js)
- Lo importan · [dist/archivo-oficial.js](../dist/archivo-oficial.js), [dist/contraste.js](../dist/contraste.js), [laboratorio/diagnostico/evaluar.mjs](../laboratorio/diagnostico/evaluar.mjs), [tests/diagnostico.mjs](../tests/diagnostico.mjs)

### [dist/directo.js](../dist/directo.js)

Orquesta consultas, filtros, tarjetas y actualización de la vista en vivo.

- Símbolos principales · `ladoMayor`, `agregarEstadistica`, `crearDirecto`
- Importa · [dist/aciertos.js](../dist/aciertos.js), [dist/avisos.js](../dist/avisos.js), [dist/cuenta-regresiva.js](../dist/cuenta-regresiva.js), [dist/explorar.js](../dist/explorar.js), [dist/ficha-partido.js](../dist/ficha-partido.js), [dist/goles.js](../dist/goles.js), [dist/horario-historico.js](../dist/horario-historico.js), [dist/jornada.js](../dist/jornada.js), [dist/logos-ligas.js](../dist/logos-ligas.js), [dist/momento.js](../dist/momento.js), [dist/partidos.js](../dist/partidos.js), [dist/posicion-vivo.js](../dist/posicion-vivo.js), [dist/seguimiento.js](../dist/seguimiento.js), [dist/television.js](../dist/television.js), [dist/var.js](../dist/var.js)
- Lo importan · [dist/app.js](../dist/app.js), [tests/estadisticas-vivo.mjs](../tests/estadisticas-vivo.mjs), [tests/pronosticos.mjs](../tests/pronosticos.mjs)

### [dist/disciplina.js](../dist/disciplina.js)

Separa promedios del torneo y del árbitro antes de la fecha del encuentro.

- Símbolos principales · `disciplina`
- Lo importan · [dist/ficha-partido.js](../dist/ficha-partido.js), [tests/analisis54.mjs](../tests/analisis54.mjs), [windows/motor.mjs](../windows/motor.mjs)

### [dist/escenarios.js](../dist/escenarios.js)

Desglosa escenarios y forma de ambos equipos para comparar alternativas.

- Símbolos principales · `desglose`, `porcentajeEscenario`, `filaForma`
- Importa · [dist/ataque.js](../dist/ataque.js), [dist/modelo/predicciones.js](../dist/modelo/predicciones.js), [dist/partidos.js](../dist/partidos.js)
- Lo importan · [dist/panel-escenarios.js](../dist/panel-escenarios.js), [laboratorio/ataque.mjs](../laboratorio/ataque.mjs), [tests/apariencia.mjs](../tests/apariencia.mjs), [tests/ataque.mjs](../tests/ataque.mjs), [tests/escenarios.mjs](../tests/escenarios.mjs), [windows/motor.mjs](../windows/motor.mjs)

### [dist/escudos-locales.js](../dist/escudos-locales.js)

Relaciona clubes con los escudos incluidos en la aplicación.

- Símbolos principales · `escudosLocales`
- Lo importan · [dist/app.js](../dist/app.js)

### [dist/estilos.css](../dist/estilos.css)

Define temas, distribución adaptable, estados de partido y animaciones.

### [dist/estimaciones.js](../dist/estimaciones.js)

Calcula umbrales de goles y usa muestras de tarjetas y córners.

- Símbolos principales · `probabilidadGoles`, `muestra`, `nivel`, `crearEstimaciones`
- Importa · [dist/modelo/predicciones.js](../dist/modelo/predicciones.js)
- Lo importan · [dist/app.js](../dist/app.js), [dist/veredicto.js](../dist/veredicto.js), [tests/pronosticos.mjs](../tests/pronosticos.mjs), [windows/motor.mjs](../windows/motor.mjs)

### [dist/explorar.js](../dist/explorar.js)

Indexa nombres y alias para buscar equipos y explorar ligas.

- Símbolos principales · `filtroPartido`, `aliasClub`, `indiceCatalogo`, `coincidencias`, `explorar`, `carrilLigas`
- Importa · [dist/logos-ligas.js](../dist/logos-ligas.js), [dist/partidos.js](../dist/partidos.js)
- Lo importan · [dist/app.js](../dist/app.js), [dist/cartelera.js](../dist/cartelera.js), [dist/directo.js](../dist/directo.js), [tests/explorar.mjs](../tests/explorar.mjs)

### [dist/femenil.js](../dist/femenil.js)

Ofrece referencias de entrenadores y retratos para las competiciones femeniles.

- Símbolos principales · `tecnicosFemenil`, `retratosFemenil`
- Lo importan · [dist/alineaciones.js](../dist/alineaciones.js)

### [dist/ficha-partido.js](../dist/ficha-partido.js)

Presenta la sede, clima, personal y alineaciones del partido.

- Símbolos principales · `historialOnce`, `consultarParte`, `fechaEncuentro`, `mostrarFichaPartido`, `dibujarCarga`, `mostrarRotaciones`
- Importa · [dist/alineaciones.js](../dist/alineaciones.js), [dist/carga.js](../dist/carga.js), [dist/catalogo-retratos.js](../dist/catalogo-retratos.js), [dist/clima.js](../dist/clima.js), [dist/cuenta-regresiva.js](../dist/cuenta-regresiva.js), [dist/disciplina.js](../dist/disciplina.js), [dist/fotos-estadios.js](../dist/fotos-estadios.js), [dist/parte.js](../dist/parte.js), [dist/posicion-vivo.js](../dist/posicion-vivo.js), [dist/rotaciones.js](../dist/rotaciones.js)
- Lo importan · [dist/aciertos.js](../dist/aciertos.js), [dist/app.js](../dist/app.js), [dist/directo.js](../dist/directo.js), [dist/panel-centro.js](../dist/panel-centro.js)

### [dist/fotos-estadios.js](../dist/fotos-estadios.js)

Muestra la fotografía del estadio con los créditos disponibles.

- Símbolos principales · `mostrarFotoEstadio`
- Lo importan · [dist/ficha-partido.js](../dist/ficha-partido.js)

### [dist/fotos-jugadores.js](../dist/fotos-jugadores.js)

Índice de imágenes para identificar jugadores en las fichas.

- Símbolos principales · `fotosJugadores`
- Lo importan · [dist/alineaciones.js](../dist/alineaciones.js)

### [dist/fuerzas.js](../dist/fuerzas.js)

Estima fuerzas de ataque y defensa con perfiles de memoria 2.9, 3.0 y 3.1.

- Símbolos principales · `perfil29`, `perfil30`, `perfil31`, `crearFuerzas`, `clavePartido`, `fuerzasLiga`
- Lo importan · [app-flutter/catalogo.mjs](../app-flutter/catalogo.mjs), [dist/app.js](../dist/app.js), [dist/contexto.js](../dist/contexto.js), [dist/contraste.js](../dist/contraste.js), [dist/partidos.js](../dist/partidos.js), [evaluar_modelo.mjs](../evaluar_modelo.mjs), [laboratorio/muestras.mjs](../laboratorio/muestras.mjs), [laboratorio/seleccionar.mjs](../laboratorio/seleccionar.mjs), [tests/forma.mjs](../tests/forma.mjs), [tests/modelo-contextual.mjs](../tests/modelo-contextual.mjs)

### [dist/goles.js](../dist/goles.js)

Interpreta goles, autoría y asistencias y los coloca junto al marcador.

- Símbolos principales · `golesPartido`, `pintarGoles`
- Lo importan · [dist/directo.js](../dist/directo.js), [dist/jornada.js](../dist/jornada.js), [dist/parte.js](../dist/parte.js), [tests/goles.mjs](../tests/goles.mjs)

### [dist/historial.js](../dist/historial.js)

Separa enfrentamientos directos de los partidos recientes de cada club.

- Símbolos principales · `idClub`, `claveCruce`, `crearHistorial`, `ultimosDelEquipo`
- Lo importan · [dist/app.js](../dist/app.js), [dist/contexto.js](../dist/contexto.js), [tests/competiciones.mjs](../tests/competiciones.mjs), [tests/historial.mjs](../tests/historial.mjs), [windows/motor.mjs](../windows/motor.mjs)

### [dist/horario-historico.js](../dist/horario-historico.js)

Completa el horario de inicio para encuentros anteriores.

- Símbolos principales · `escribirHorario`, `silbatazo`, `completarHorario`
- Importa · [dist/jornada.js](../dist/jornada.js), [dist/sede.js](../dist/sede.js)
- Lo importan · [dist/app.js](../dist/app.js), [dist/directo.js](../dist/directo.js)

### [dist/index.html](../dist/index.html)

Estructura las vistas y carga el punto de entrada de la web y Android.

### [dist/individual.js](../dist/individual.js)

Estima gol, asistencia y tarjeta de titulares confirmados según sus últimas participaciones verificadas.

- Símbolos principales · `individuales`
- Lo importan · [dist/rotaciones.js](../dist/rotaciones.js), [tests/analisis54.mjs](../tests/analisis54.mjs)

### [dist/jornada.js](../dist/jornada.js)

Convierte eventos de ESPN en partidos, elimina duplicados y reutiliza respuestas por liga y fecha.

- Símbolos principales · `codigos`, `hora`, `esDirecto`, `fechasConsulta`, `consultarFicha`, `normalizarPartido`, `buscarCruce`, `crearFuenteJornada`
- Importa · [dist/goles.js](../dist/goles.js), [dist/sede.js](../dist/sede.js), [dist/temporada.js](../dist/temporada.js), [dist/veredicto.js](../dist/veredicto.js)
- Lo importan · [dist/app.js](../dist/app.js), [dist/cartelera.js](../dist/cartelera.js), [dist/contexto.js](../dist/contexto.js), [dist/directo.js](../dist/directo.js), [dist/horario-historico.js](../dist/horario-historico.js), [dist/parte.js](../dist/parte.js), [dist/rotaciones.js](../dist/rotaciones.js), [laboratorio/registrar.mjs](../laboratorio/registrar.mjs), [tests/jornada.mjs](../tests/jornada.mjs), [tests/portada.mjs](../tests/portada.mjs), [windows/motor.mjs](../windows/motor.mjs)

### [dist/lectura-mapa.js](../dist/lectura-mapa.js)

Textos compartidos y corte temporal de la comparación histórica.

- Símbolos principales · `lecturaMapa`
- Importa · [dist/mapa-goles.js](../dist/mapa-goles.js), [dist/referencia-mapa.js](../dist/referencia-mapa.js)
- Lo importan · [dist/panel-mapa.js](../dist/panel-mapa.js), [tests/mapa-goles.mjs](../tests/mapa-goles.mjs), [windows/motor.mjs](../windows/motor.mjs)

### [dist/lectura-vivo.js](../dist/lectura-vivo.js)

Calcula opciones de remontada, guarda la evolución de la sesión y compara tramos del relato. Explica qué falta para ambos anotan y más de 2.5.

- Símbolos principales · `alcanza`, `desenlace`, `evolucion`, `iniciativa`
- Lo importan · [dist/avisos.js](../dist/avisos.js), [dist/momento.js](../dist/momento.js), [dist/pulso.js](../dist/pulso.js), [tests/lectura-vivo.mjs](../tests/lectura-vivo.mjs), [windows/motor.mjs](../windows/motor.mjs)

### [dist/logos-ligas.js](../dist/logos-ligas.js)

Resuelve la identidad visual de cada competición.

- Símbolos principales · `banderaLiga`, `logoLiga`
- Lo importan · [dist/app.js](../dist/app.js), [dist/cartelera.js](../dist/cartelera.js), [dist/directo.js](../dist/directo.js), [dist/explorar.js](../dist/explorar.js), [dist/rendimiento.js](../dist/rendimiento.js), [dist/tendencias.js](../dist/tendencias.js), [tests/portada.mjs](../tests/portada.mjs)

### [dist/mapa-goles.js](../dist/mapa-goles.js)

Distribución conjunta por signo y goles, matriz 6 × 6 y series por sede.

- Símbolos principales · `resultados`, `goles`, `eje`, `mapaGoles`, `formatoMapa`
- Importa · [dist/modelo/predicciones.js](../dist/modelo/predicciones.js)
- Lo importan · [dist/lectura-mapa.js](../dist/lectura-mapa.js), [dist/panel-mapa.js](../dist/panel-mapa.js), [laboratorio/mapa.mjs](../laboratorio/mapa.mjs), [tests/mapa-goles.mjs](../tests/mapa-goles.mjs)

### [dist/marcadores.js](../dist/marcadores.js)

Selecciona marcadores probables de la distribución de goles.

- Símbolos principales · `marcadoresProbables`
- Importa · [dist/modelo/predicciones.js](../dist/modelo/predicciones.js)
- Lo importan · [dist/app.js](../dist/app.js)

### [dist/menu.js](../dist/menu.js)

Gestiona la navegación y las preferencias visuales.

- Símbolos principales · `iniciarMenu`
- Lo importan · [dist/app.js](../dist/app.js)

### [dist/momento.js](../dist/momento.js)

Resume las acciones recientes para mostrar la actividad en el campo.

- Símbolos principales · `leerMomento`, `pintarMomento`
- Importa · [dist/lectura-vivo.js](../dist/lectura-vivo.js), [dist/posicion-vivo.js](../dist/posicion-vivo.js), [dist/ritmo.js](../dist/ritmo.js)
- Lo importan · [dist/directo.js](../dist/directo.js), [dist/parte.js](../dist/parte.js), [tests/momento.mjs](../tests/momento.mjs), [tests/ritmo.mjs](../tests/ritmo.mjs), [windows/motor.mjs](../windows/motor.mjs)

### [dist/montecarlo.js](../dist/montecarlo.js)

Muestreo reproducible de marcadores a 90 minutos, comparación táctica, global de la serie y puntos esperados.

- Símbolos principales · `porcentajeMC`, `simularPartido`
- Importa · [dist/modelo/predicciones.js](../dist/modelo/predicciones.js), [dist/partidos.js](../dist/partidos.js)
- Lo importan · [dist/panel-simulacion.js](../dist/panel-simulacion.js), [tests/montecarlo.mjs](../tests/montecarlo.mjs), [windows/motor.mjs](../windows/motor.mjs)

### [dist/panel-archivo.js](../dist/panel-archivo.js)

Historial web y APK con consulta pública, filtros de fecha y torneo, paginación y detalle de la captura.

- Símbolos principales · `panelArchivo`
- Importa · [dist/archivo-oficial.js](../dist/archivo-oficial.js)
- Lo importan · [dist/app.js](../dist/app.js)

### [dist/panel-centro.js](../dist/panel-centro.js)

Vincula la ficha ESPN con el centro de inteligencia, conserva la navegación y descarta consultas obsoletas.

- Símbolos principales · `crearCentro`
- Importa · [dist/centro.js](../dist/centro.js), [dist/ficha-partido.js](../dist/ficha-partido.js), [dist/posicion-vivo.js](../dist/posicion-vivo.js), [dist/rotaciones.js](../dist/rotaciones.js)
- Lo importan · [dist/app.js](../dist/app.js)

### [dist/panel-diagnostico.js](../dist/panel-diagnostico.js)

Presenta en web y APK las frecuencias del torneo y el ensayo exclusivo de la ficha.

- Símbolos principales · `panelDiagnostico`
- Lo importan · [dist/app.js](../dist/app.js)

### [dist/panel-escenarios.js](../dist/panel-escenarios.js)

Dibuja el desglose de escenarios en la interfaz.

- Símbolos principales · `pintarEscenarios`
- Importa · [dist/escenarios.js](../dist/escenarios.js)
- Lo importan · [dist/app.js](../dist/app.js)

### [dist/panel-mapa.js](../dist/panel-mapa.js)

Controles y tabla accesible del mapa en web y Android.

- Símbolos principales · `panelMapa`
- Importa · [dist/lectura-mapa.js](../dist/lectura-mapa.js), [dist/mapa-goles.js](../dist/mapa-goles.js)
- Lo importan · [dist/app.js](../dist/app.js)

### [dist/panel-simulacion.js](../dist/panel-simulacion.js)

Desplegable web y Android del simulador con tres escenarios, barras y evaluación diferida.

- Símbolos principales · `montarSimulacion`
- Importa · [dist/montecarlo.js](../dist/montecarlo.js)
- Lo importan · [dist/app.js](../dist/app.js)

### [dist/parte.js](../dist/parte.js)

Combina detalles de ESPN, bajas y forma previa para la ficha.

- Símbolos principales · `resumenEquipoPrevia`, `equipoTitular`, `extraerParte`, `crearConsultaParte`
- Importa · [dist/alineaciones.js](../dist/alineaciones.js), [dist/goles.js](../dist/goles.js), [dist/jornada.js](../dist/jornada.js), [dist/momento.js](../dist/momento.js), [dist/sede.js](../dist/sede.js), [dist/var.js](../dist/var.js)
- Lo importan · [dist/app.js](../dist/app.js), [dist/ficha-partido.js](../dist/ficha-partido.js), [dist/rotaciones.js](../dist/rotaciones.js), [tests/aporte.mjs](../tests/aporte.mjs), [tests/parte.mjs](../tests/parte.mjs), [tests/rotaciones.mjs](../tests/rotaciones.mjs), [windows/motor.mjs](../windows/motor.mjs)

### [dist/partidos.js](../dist/partidos.js)

Integra fuerzas, configuración del escenario y cálculo de probabilidades.

- Símbolos principales · `plantillas`, `tacticas`, `inicial`, `nombre`, `formNames`, `resumenEquipo`, `calcular`, `porcentajes`, `sofaValida`, `lecturaPrevia`, `marcadorCentral`, `margenes`
- Importa · [dist/fuerzas.js](../dist/fuerzas.js), [dist/modelo/predicciones.js](../dist/modelo/predicciones.js)
- Lo importan · [dist/app.js](../dist/app.js), [dist/cartelera.js](../dist/cartelera.js), [dist/centro.js](../dist/centro.js), [dist/directo.js](../dist/directo.js), [dist/escenarios.js](../dist/escenarios.js), [dist/explorar.js](../dist/explorar.js), [dist/montecarlo.js](../dist/montecarlo.js), [dist/picks.js](../dist/picks.js), [dist/pulso.js](../dist/pulso.js), [dist/resumen-previo.js](../dist/resumen-previo.js), [dist/veredicto.js](../dist/veredicto.js), [laboratorio/centrales.mjs](../laboratorio/centrales.mjs), [tests/competiciones.mjs](../tests/competiciones.mjs), [tests/forma.mjs](../tests/forma.mjs), [tests/margenes.mjs](../tests/margenes.mjs), [tests/picks.mjs](../tests/picks.mjs), [tests/pronosticos.mjs](../tests/pronosticos.mjs), [tests/resumen-previo.mjs](../tests/resumen-previo.mjs), [windows/motor.mjs](../windows/motor.mjs)

### [dist/pesos-ml.js](../dist/pesos-ml.js)

Coeficientes fijos e indicadores de validación por torneo generados por entrenar.mjs.

- Símbolos principales · `ajuste`
- Lo importan · [dist/contraste.js](../dist/contraste.js)

### [dist/picks.js](../dist/picks.js)

Ordena tres mercados previos por probabilidad y antecedentes y calcula su intersección condicionada al marcador. Resume los últimos cinco partidos en la sede correspondiente. Agrupa goles por equipo y en total. Explica ejemplos y contraejemplos con ocho máscaras.

- Símbolos principales · `informePicks`
- Importa · [dist/modelo/predicciones.js](../dist/modelo/predicciones.js), [dist/partidos.js](../dist/partidos.js)
- Lo importan · [dist/app.js](../dist/app.js), [tests/picks.mjs](../tests/picks.mjs), [windows/motor.mjs](../windows/motor.mjs)

### [dist/portada.js](../dist/portada.js)

Selecciona finales de tres días dando variedad a las competiciones en portada.

- Símbolos principales · `destacados`
- Lo importan · [dist/app.js](../dist/app.js), [tests/portada.mjs](../tests/portada.mjs), [windows/motor.mjs](../windows/motor.mjs)

### [dist/posicion-vivo.js](../dist/posicion-vivo.js)

Conserva la posición de lectura al actualizar el contenido.

- Símbolos principales · `conservarPosicion`
- Lo importan · [dist/directo.js](../dist/directo.js), [dist/ficha-partido.js](../dist/ficha-partido.js), [dist/momento.js](../dist/momento.js), [dist/panel-centro.js](../dist/panel-centro.js), [dist/var.js](../dist/var.js)

### [dist/pronostico-personal.js](../dist/pronostico-personal.js)

Normaliza y guarda las elecciones del usuario por partido.

- Símbolos principales · `normalizarPronostico`, `clavePronostico`, `iniciarPronosticoPersonal`
- Lo importan · [dist/app.js](../dist/app.js), [tests/pronostico-personal.mjs](../tests/pronostico-personal.mjs)

### [dist/pulso.js](../dist/pulso.js)

Compara lecturas sucesivas y calcula el resultado, próximo gol, marcadores, mercados, intervalos e impacto de un gol al minuto 90.

- Símbolos principales · `opcionesAvisos`, `predeterminados`, `lectura`, `cambios`, `estadoVAR`, `proyectar`, `proyeccionPartido`
- Importa · [dist/lectura-vivo.js](../dist/lectura-vivo.js), [dist/modelo/predicciones.js](../dist/modelo/predicciones.js), [dist/partidos.js](../dist/partidos.js), [dist/resumen-previo.js](../dist/resumen-previo.js)
- Lo importan · [dist/avisos.js](../dist/avisos.js), [tests/lectura-vivo.mjs](../tests/lectura-vivo.mjs), [tests/pulso.mjs](../tests/pulso.mjs), [windows/motor.mjs](../windows/motor.mjs)

### [dist/radar.js](../dist/radar.js)

Muestra el radar prepartido y gestiona la comparación decimal manual en web y Android.

- Símbolos principales · `iniciarRadar`
- Importa · [dist/cuotas.js](../dist/cuotas.js)
- Lo importan · [dist/app.js](../dist/app.js)

### [dist/recomendaciones.js](../dist/recomendaciones.js)

Genera sugerencias de ligas para la interfaz.

- Símbolos principales · `recomendacionesLigas`
- Lo importan · [dist/app.js](../dist/app.js), [tests/pronostico-personal.mjs](../tests/pronostico-personal.mjs)

### [dist/referencia-mapa.js](../dist/referencia-mapa.js)

Conteos agregados de enero a noviembre de 2026 por intervalo y selección.

- Símbolos principales · `referencia`
- Lo importan · [dist/lectura-mapa.js](../dist/lectura-mapa.js), [tests/mapa-goles.mjs](../tests/mapa-goles.mjs)

### [dist/rendimiento.js](../dist/rendimiento.js)

Muestra el informe histórico de evaluación por liga.

- Símbolos principales · `mostrar`
- Importa · [dist/logos-ligas.js](../dist/logos-ligas.js)
- Lo importan · [dist/app.js](../dist/app.js)

### [dist/resumen-previo.js](../dist/resumen-previo.js)

Reúne la predicción previa y sus mercados para las vistas y el registro.

- Símbolos principales · `mercadosPrevios`, `resumenPrevio`
- Importa · [dist/partidos.js](../dist/partidos.js)
- Lo importan · [dist/cartelera.js](../dist/cartelera.js), [dist/pulso.js](../dist/pulso.js), [tests/resumen-previo.mjs](../tests/resumen-previo.mjs), [windows/motor.mjs](../windows/motor.mjs)

### [dist/retratos.js](../dist/retratos.js)

Relaciona identificadores de ESPN con retratos locales contrastados.

- Símbolos principales · `retratos`
- Lo importan · [dist/alineaciones.js](../dist/alineaciones.js)

### [dist/ritmo.js](../dist/ritmo.js)

Comparte trazos de ritmo y tipos de jugada entre el directo web, Android y el motor de Windows.

- Símbolos principales · `simbolo`, `curvas`, `icono`
- Lo importan · [dist/momento.js](../dist/momento.js), [tests/ritmo.mjs](../tests/ritmo.mjs), [windows/motor.mjs](../windows/motor.mjs)

### [dist/rotaciones.js](../dist/rotaciones.js)

Compara titulares recientes por ID, detecta cambios del once y distingue jugadores en banca sin inferir lesiones.

- Símbolos principales · `crearHistorialOnce`, `rotacion`
- Importa · [dist/aporte.js](../dist/aporte.js), [dist/individual.js](../dist/individual.js), [dist/jornada.js](../dist/jornada.js), [dist/parte.js](../dist/parte.js)
- Lo importan · [dist/ficha-partido.js](../dist/ficha-partido.js), [dist/panel-centro.js](../dist/panel-centro.js), [tests/centro.mjs](../tests/centro.mjs), [tests/rotaciones.mjs](../tests/rotaciones.mjs), [windows/motor.mjs](../windows/motor.mjs)

### [dist/sede.js](../dist/sede.js)

Normaliza el estadio y distingue la fecha de una hora de inicio confirmada.

- Símbolos principales · `normalizarSede`, `horaDeInicio`
- Importa · [dist/coordenadas-estadios.js](../dist/coordenadas-estadios.js)
- Lo importan · [dist/carga.js](../dist/carga.js), [dist/contexto.js](../dist/contexto.js), [dist/horario-historico.js](../dist/horario-historico.js), [dist/jornada.js](../dist/jornada.js), [dist/parte.js](../dist/parte.js)

### [dist/seguimiento.js](../dist/seguimiento.js)

Gestiona equipos favoritos y calendario.

- Símbolos principales · `favoritos`, `guardarFavoritos`, `calendario`
- Lo importan · [dist/cartelera.js](../dist/cartelera.js), [dist/directo.js](../dist/directo.js), [tests/seguimiento.mjs](../tests/seguimiento.mjs)

### [dist/television.js](../dist/television.js)

Busca señales asociadas a un encuentro y gestiona el reproductor.

- Símbolos principales · `programacion`, `buscarSenal`, `idYouTube`, `cerrarVideo`, `crearTV`
- Lo importan · [dist/directo.js](../dist/directo.js), [tests/television.mjs](../tests/television.mjs)

### [dist/temporada.js](../dist/temporada.js)

Identifica el torneo mexicano por fecha y detecta el cierre de la vuelta de la final.

- Símbolos principales · `torneoMX`, `vigenteMX`, `eventoMX`
- Lo importan · [dist/app.js](../dist/app.js), [dist/contexto.js](../dist/contexto.js), [dist/jornada.js](../dist/jornada.js), [tests/portada.mjs](../tests/portada.mjs), [windows/motor.mjs](../windows/motor.mjs)

### [dist/tendencias.js](../dist/tendencias.js)

Calcula y compara frecuencias observadas en las competiciones.

- Símbolos principales · `indicadores`, `medirTendencia`, `iniciarTendencias`
- Importa · [dist/logos-ligas.js](../dist/logos-ligas.js)
- Lo importan · [dist/app.js](../dist/app.js), [tests/tendencias.mjs](../tests/tendencias.mjs)

### [dist/validacion.js](../dist/validacion.js)

Decide si promover el ensayo prospectivo para nuevas previas oficiales y conserva la referencia anterior.

- Símbolos principales · `referencia`, `vectorValido`, `validar`, `publicarPrevia`, `informeValidacion`
- Lo importan · [dist/archivo-oficial.js](../dist/archivo-oficial.js), [laboratorio/registrar.mjs](../laboratorio/registrar.mjs), [tests/validacion.mjs](../tests/validacion.mjs)

### [dist/var.js](../dist/var.js)

Identifica revisiones y decisiones arbitrales en los eventos publicados.

- Símbolos principales · `revisionesVAR`, `mostrarVAR`
- Importa · [dist/posicion-vivo.js](../dist/posicion-vivo.js)
- Lo importan · [dist/directo.js](../dist/directo.js), [dist/parte.js](../dist/parte.js), [tests/var.mjs](../tests/var.mjs), [windows/motor.mjs](../windows/motor.mjs)

### [dist/veredicto.js](../dist/veredicto.js)

Registra previsiones válidas y las evalúa con resultados y totales finales.

- Símbolos principales · `clave`, `valido`, `registrar`, `final90`, `totales`, `evaluar`
- Importa · [dist/estimaciones.js](../dist/estimaciones.js), [dist/partidos.js](../dist/partidos.js)
- Lo importan · [dist/aciertos.js](../dist/aciertos.js), [dist/archivo-oficial.js](../dist/archivo-oficial.js), [dist/jornada.js](../dist/jornada.js), [laboratorio/registrar.mjs](../laboratorio/registrar.mjs), [tests/veredicto.mjs](../tests/veredicto.mjs), [windows/motor.mjs](../windows/motor.mjs)

<a id="grupo-12"></a>

## dist/modelo

### [dist/modelo/copy.js](../dist/modelo/copy.js)

Dependencia de copia de objetos del entorno Transcrypt.

- Lo importan · [dist/modelo/org.transcrypt.__runtime__.js](../dist/modelo/org.transcrypt.__runtime__.js)

### [dist/modelo/org.transcrypt.__runtime__.js](../dist/modelo/org.transcrypt.__runtime__.js)

Soporte de ejecución de Transcrypt para el modelo compilado.

- Importa · [dist/modelo/copy.js](../dist/modelo/copy.js)
- Lo importan · [dist/modelo/respaldo.js](../dist/modelo/respaldo.js)

### [dist/modelo/predicciones.js](../dist/modelo/predicciones.js)

Adaptador del núcleo Rust con respaldo de Transcrypt.

- Importa · [dist/modelo/respaldo.js](../dist/modelo/respaldo.js)
- Lo importan · [dist/centro.js](../dist/centro.js), [dist/contexto.js](../dist/contexto.js), [dist/contraste.js](../dist/contraste.js), [dist/diagnostico.js](../dist/diagnostico.js), [dist/escenarios.js](../dist/escenarios.js), [dist/estimaciones.js](../dist/estimaciones.js), [dist/mapa-goles.js](../dist/mapa-goles.js), [dist/marcadores.js](../dist/marcadores.js), [dist/montecarlo.js](../dist/montecarlo.js), [dist/partidos.js](../dist/partidos.js), [dist/picks.js](../dist/picks.js), [dist/pulso.js](../dist/pulso.js), [evaluar_modelo.mjs](../evaluar_modelo.mjs), [laboratorio/ataque.mjs](../laboratorio/ataque.mjs), [laboratorio/centrales.mjs](../laboratorio/centrales.mjs), [laboratorio/descanso.mjs](../laboratorio/descanso.mjs), [laboratorio/seleccionar.mjs](../laboratorio/seleccionar.mjs), [tests/apariencia.mjs](../tests/apariencia.mjs), [tests/aprendizaje.mjs](../tests/aprendizaje.mjs), [tests/archivo-oficial.mjs](../tests/archivo-oficial.mjs), [tests/ataque.mjs](../tests/ataque.mjs), [tests/centro.mjs](../tests/centro.mjs), [tests/contraste.mjs](../tests/contraste.mjs), [tests/diagnostico.mjs](../tests/diagnostico.mjs), [tests/escenarios.mjs](../tests/escenarios.mjs), [tests/lectura-vivo.mjs](../tests/lectura-vivo.mjs), [tests/mapa-goles.mjs](../tests/mapa-goles.mjs), [tests/margenes.mjs](../tests/margenes.mjs), [tests/modelo-contextual.mjs](../tests/modelo-contextual.mjs), [tests/montecarlo.mjs](../tests/montecarlo.mjs), [tests/picks.mjs](../tests/picks.mjs), [tests/pulso.mjs](../tests/pulso.mjs)

### [dist/modelo/respaldo.js](../dist/modelo/respaldo.js)

Núcleo Rust y paridad WASM · respaldo.js

- Importa · [dist/modelo/org.transcrypt.__runtime__.js](../dist/modelo/org.transcrypt.__runtime__.js)
- Lo importan · [dist/modelo/predicciones.js](../dist/modelo/predicciones.js)

<a id="grupo-13"></a>

## docs

### [docs/lector.html](../docs/lector.html)

Plantilla del lector para buscar una línea y preparar consultas manuales a otra IA.

### [docs/lector.py](../docs/lector.py)

Empaqueta el mapa, las fuentes y las notas en el lector local de código.

- Símbolos principales · `notas`, `generar`
- Importa · [docs/mapa.py](../docs/mapa.py)

### [docs/lenguajes.py](../docs/lenguajes.py)

Regenera la gráfica de lenguajes del README desde los archivos de Git.

- Símbolos principales · `git`, `grafica`

### [docs/mapa.py](../docs/mapa.py)

Vincula descripciones, símbolos y dependencias y verifica la documentación de cada entrega.

- Símbolos principales · `git`, `fuente`, `descripciones`, `analizar`, `enlaces`, `generar`, `validar_cambio`
- Lo importan · [docs/lector.py](../docs/lector.py)

### [docs/modulos.txt](../docs/modulos.txt)

Fuente editorial del mapa. Cada línea asocia una ruta con su responsabilidad.

### [docs/notas.txt](../docs/notas.txt)

Relaciona notas manuales con una línea y la huella de su contenido.

<a id="grupo-14"></a>

## laboratorio

### [laboratorio/Verificar-Instalador.ps1](../laboratorio/Verificar-Instalador.ps1)

Comprueba la integridad del instalador de Windows.

### [laboratorio/ajustar_forma.py](../laboratorio/ajustar_forma.py)

Ajusta la contribución de la forma reciente mediante Poisson con penalización L2.

- Símbolos principales · `ajustar`, `evaluar`

### [laboratorio/arbitraje.py](../laboratorio/arbitraje.py)

Genera el índice de tarjetas desde Football-Data y fichas ESPN con designaciones locales.

- Símbolos principales · `leer`, `descargar`, `historial`

### [laboratorio/ataque.mjs](../laboratorio/ataque.mjs)

Mide cobertura de marcadores y error de goleadas por año con cortes diarios progresivos.

- Importa · [dist/escenarios.js](../dist/escenarios.js), [dist/modelo/predicciones.js](../dist/modelo/predicciones.js)

### [laboratorio/catalogo.ts](../laboratorio/catalogo.ts)

Valida fechas, identidades, marcadores y duplicados internos.

### [laboratorio/centrales.mjs](../laboratorio/centrales.mjs)

Compara el error absoluto de mediana y moda por año sobre la salida progresiva del evaluador.

- Importa · [dist/modelo/predicciones.js](../dist/modelo/predicciones.js), [dist/partidos.js](../dist/partidos.js)

### [laboratorio/comprobar.py](../laboratorio/comprobar.py)

Prueba el informe SQL en una base temporal independiente del usuario.

- Importa · [cuotas_locales.py](../cuotas_locales.py)

### [laboratorio/descanso.mjs](../laboratorio/descanso.mjs)

Evalúa un ajuste por días entre partidos sin modificar el pronóstico oficial.

- Importa · [dist/contraste.js](../dist/contraste.js), [dist/modelo/predicciones.js](../dist/modelo/predicciones.js)

### [laboratorio/forma-modelo.mjs](../laboratorio/forma-modelo.mjs)

Calcula señales de forma con fuerzas previas al inicio.

- Símbolos principales · `crearForma`, `variables`
- Lo importan · [laboratorio/muestras.mjs](../laboratorio/muestras.mjs)

### [laboratorio/informe.sh](../laboratorio/informe.sh)

Coordina la regeneración del informe de evaluación.

### [laboratorio/jornada.go](../laboratorio/jornada.go)

Consulta la jornada de ESPN desde la terminal.

### [laboratorio/jornada_test.go](../laboratorio/jornada_test.go)

Comprueba el lector de jornadas de Go.

### [laboratorio/mapa.mjs](../laboratorio/mapa.mjs)

Reconstrucción cronológica de la referencia histórica sin datos del mismo día.

- Importa · [dist/contraste.js](../dist/contraste.js), [dist/mapa-goles.js](../dist/mapa-goles.js)

### [laboratorio/momios.sql](../laboratorio/momios.sql)

Consulta las observaciones de cuotas para elaborar el informe.

### [laboratorio/muestras.mjs](../laboratorio/muestras.mjs)

Genera muestras cronológicas sin incorporar resultados del mismo día.

- Importa · [dist/fuerzas.js](../dist/fuerzas.js), [laboratorio/forma-modelo.mjs](../laboratorio/forma-modelo.mjs)

### [laboratorio/registrar.mjs](../laboratorio/registrar.mjs)

Registra pronósticos públicos previos para su evaluación posterior.

- Importa · [dist/archivo-oficial.js](../dist/archivo-oficial.js), [dist/jornada.js](../dist/jornada.js), [dist/validacion.js](../dist/validacion.js), [dist/veredicto.js](../dist/veredicto.js)

### [laboratorio/rendimiento.R](../laboratorio/rendimiento.R)

Compara predicciones y resultados mediante métricas de error.

### [laboratorio/revisar_buscador.py](../laboratorio/revisar_buscador.py)

Verifica en Chromium la búsqueda sin conexión externa, la paginación por teclado y el diálogo en cuatro anchos. Valida también el teclado y los rangos de los picks.

- Símbolos principales · `comprobar`, `main`

### [laboratorio/seleccionar.mjs](../laboratorio/seleccionar.mjs)

Contrasta 30 configuraciones de memoria con la referencia sobre partidos de 2025.

- Importa · [dist/fuerzas.js](../dist/fuerzas.js), [dist/modelo/predicciones.js](../dist/modelo/predicciones.js)

### [laboratorio/verificar.rs](../laboratorio/verificar.rs)

Recalcula probabilidades por separado para detectar discrepancias matemáticas.

<a id="grupo-15"></a>

## laboratorio/calibracion

### [laboratorio/calibracion/calibrar.cpp](../laboratorio/calibracion/calibrar.cpp)

Mide la calibración histórica por deciles de cinco mercados y genera el resumen Markdown del laboratorio.

<a id="grupo-16"></a>

## laboratorio/contraste

### [laboratorio/contraste/evaluar.mjs](../laboratorio/contraste/evaluar.mjs)

Reproduce cada competición y mide Brier, pérdida logarítmica y aciertos sobre idénticos encuentros.

- Importa · [dist/contraste.js](../dist/contraste.js)

<a id="grupo-17"></a>

## laboratorio/diagnostico

### [laboratorio/diagnostico/evaluar.mjs](../laboratorio/diagnostico/evaluar.mjs)

Reconstruye el catálogo en orden temporal y genera el informe de errores para GitHub Actions.

- Importa · [dist/contraste.js](../dist/contraste.js), [dist/diagnostico.js](../dist/diagnostico.js)

<a id="grupo-18"></a>

## laboratorio/ml

### [laboratorio/ml/entrenar.mjs](../laboratorio/ml/entrenar.mjs)

Separa el calendario de entrenamiento y prueba, ajusta el modelo y genera el informe.

- Importa · [dist/aprendizaje.js](../dist/aprendizaje.js), [dist/contraste.js](../dist/contraste.js)

<a id="grupo-19"></a>

## packages/modelo

### [packages/modelo/package.json](../packages/modelo/package.json)

Identifica y versiona el motor publicado en GitHub Packages.

<a id="grupo-20"></a>

## tests

### [tests/alineaciones.mjs](../tests/alineaciones.mjs)

Comprueba posiciones, formación y sustituciones.

- Importa · [dist/alineaciones.js](../dist/alineaciones.js), [dist/cuenta-regresiva.js](../dist/cuenta-regresiva.js)

### [tests/analisis54.mjs](../tests/analisis54.mjs)

Prueba muestras individuales, cortes arbitrales, variaciones de precio, desplazamientos y meteorología.

- Importa · [dist/aporte.js](../dist/aporte.js), [dist/carga.js](../dist/carga.js), [dist/cuotas.js](../dist/cuotas.js), [dist/disciplina.js](../dist/disciplina.js), [dist/individual.js](../dist/individual.js)

### [tests/apariencia.mjs](../tests/apariencia.mjs)

Comprueba el reparto de goles con tasas extremas y equilibradas.

- Importa · [dist/escenarios.js](../dist/escenarios.js), [dist/modelo/predicciones.js](../dist/modelo/predicciones.js)

### [tests/aporte.mjs](../tests/aporte.mjs)

Cubre homónimos, muestras incompletas, suplencia, lesión, sanción y paradas de porteros.

- Importa · [dist/aporte.js](../dist/aporte.js), [dist/parte.js](../dist/parte.js)

### [tests/aprendizaje.mjs](../tests/aprendizaje.mjs)

Comprueba la separación temporal, las probabilidades y la conservación del modelo base.

- Importa · [dist/aprendizaje.js](../dist/aprendizaje.js), [dist/contraste.js](../dist/contraste.js), [dist/modelo/predicciones.js](../dist/modelo/predicciones.js)

### [tests/archivo-oficial.mjs](../tests/archivo-oficial.mjs)

Verifica ceros, horarios, cierres inmutables, separación temporal del aprendizaje y ausencia de ensayos previos.

- Importa · [dist/archivo-oficial.js](../dist/archivo-oficial.js), [dist/modelo/predicciones.js](../dist/modelo/predicciones.js)

### [tests/ataque.mjs](../tests/ataque.mjs)

Verifica simetría, rango mínimo, probabilidades absolutas y muestras válidas.

- Importa · [dist/escenarios.js](../dist/escenarios.js), [dist/modelo/predicciones.js](../dist/modelo/predicciones.js)

### [tests/calibracion.mjs](../tests/calibracion.mjs)

Comprueba empates de probabilidad, umbrales, ceros, exclusiones y filtros del laboratorio.

- Importa · [dist/archivo-oficial.js](../dist/archivo-oficial.js)

### [tests/carga.mjs](../tests/carga.mjs)

Comprueba ventanas de tiempo, calendarios parciales, deduplicación, distancias y clima.

- Importa · [dist/carga.js](../dist/carga.js), [dist/clima.js](../dist/clima.js)

### [tests/cartelera.mjs](../tests/cartelera.mjs)

Prueba el filtro de competición, alias y favoritos.

- Importa · [dist/cartelera.js](../dist/cartelera.js)

### [tests/centro.mjs](../tests/centro.mjs)

Verifica los umbrales de rotación, los cortes de hora, la simetría y la conservación de la base.

- Importa · [dist/centro.js](../dist/centro.js), [dist/modelo/predicciones.js](../dist/modelo/predicciones.js), [dist/rotaciones.js](../dist/rotaciones.js)

### [tests/clima.mjs](../tests/clima.mjs)

Prueba la hora UTC, la selección del lugar y la conservación del cero.

- Importa · [dist/clima.js](../dist/clima.js)

### [tests/competiciones.mjs](../tests/competiciones.mjs)

Valida la separación de torneos e identidades de equipo.

- Importa · [dist/historial.js](../dist/historial.js), [dist/partidos.js](../dist/partidos.js)

### [tests/contraste.mjs](../tests/contraste.mjs)

Prueba localía, inactividad, separación temporal, corrección de marcadores y caché.

- Importa · [dist/contraste.js](../dist/contraste.js), [dist/modelo/predicciones.js](../dist/modelo/predicciones.js)

### [tests/cuotas.mjs](../tests/cuotas.mjs)

Prueba formatos de momios y descarte de precios inválidos.

- Importa · [dist/cuotas.js](../dist/cuotas.js)

### [tests/diagnostico.mjs](../tests/diagnostico.mjs)

Verifica la separación de jornadas, los umbrales y la respuesta a cambios de tendencia.

- Importa · [dist/contraste.js](../dist/contraste.js), [dist/diagnostico.js](../dist/diagnostico.js), [dist/modelo/predicciones.js](../dist/modelo/predicciones.js)

### [tests/escenarios.mjs](../tests/escenarios.mjs)

Valida los escenarios de marcador a 90 minutos.

- Importa · [dist/escenarios.js](../dist/escenarios.js), [dist/modelo/predicciones.js](../dist/modelo/predicciones.js)

### [tests/estadisticas-vivo.mjs](../tests/estadisticas-vivo.mjs)

Prueba el resaltado del valor mayor por estadística.

- Importa · [dist/directo.js](../dist/directo.js)

### [tests/explorar.mjs](../tests/explorar.mjs)

Valida búsquedas con alias, tildes y competiciones.

- Importa · [dist/explorar.js](../dist/explorar.js)

### [tests/forma.mjs](../tests/forma.mjs)

Comprueba la sintaxis y la forma reciente del modelo.

- Importa · [dist/fuerzas.js](../dist/fuerzas.js), [dist/partidos.js](../dist/partidos.js)

### [tests/goles.mjs](../tests/goles.mjs)

Valida autores, asistencias, tiempo añadido y exclusión de tandas.

- Importa · [dist/goles.js](../dist/goles.js)

### [tests/historial.mjs](../tests/historial.mjs)

Comprueba cruces en ambas sedes y forma independiente.

- Importa · [dist/historial.js](../dist/historial.js)

### [tests/jornada.mjs](../tests/jornada.mjs)

Valida identidades, fechas, filtros, caché y fallos de ESPN.

- Importa · [dist/jornada.js](../dist/jornada.js)

### [tests/lectura-vivo.mjs](../tests/lectura-vivo.mjs)

Comprueba remontadas, ventanas de gol, historial e iniciativa con casos controlados.

- Importa · [dist/lectura-vivo.js](../dist/lectura-vivo.js), [dist/modelo/predicciones.js](../dist/modelo/predicciones.js), [dist/pulso.js](../dist/pulso.js)

### [tests/mapa-goles.mjs](../tests/mapa-goles.mjs)

Comprueba marginales, muestras, celdas 5+ y separación temporal.

- Importa · [dist/lectura-mapa.js](../dist/lectura-mapa.js), [dist/mapa-goles.js](../dist/mapa-goles.js), [dist/modelo/predicciones.js](../dist/modelo/predicciones.js), [dist/referencia-mapa.js](../dist/referencia-mapa.js)

### [tests/margenes.mjs](../tests/margenes.mjs)

Comprueba que los grupos de marcadores conservan las probabilidades de victoria, empate y derrota.

- Importa · [dist/modelo/predicciones.js](../dist/modelo/predicciones.js), [dist/partidos.js](../dist/partidos.js)

### [tests/modelo-contextual.mjs](../tests/modelo-contextual.mjs)

Prueba las condiciones para usar la ida en una eliminatoria.

- Importa · [dist/contexto.js](../dist/contexto.js), [dist/fuerzas.js](../dist/fuerzas.js), [dist/modelo/predicciones.js](../dist/modelo/predicciones.js)

### [tests/momento.mjs](../tests/momento.mjs)

Comprueba orientación de tiros y eliminación de acciones repetidas.

- Importa · [dist/momento.js](../dist/momento.js)

### [tests/montecarlo.mjs](../tests/montecarlo.mjs)

Verifica conservación de masa, cercanía al cálculo exacto, puntos y orientación de la ida.

- Importa · [dist/modelo/predicciones.js](../dist/modelo/predicciones.js), [dist/montecarlo.js](../dist/montecarlo.js)

### [tests/parte.mjs](../tests/parte.mjs)

Verifica fecha de corte, sede y resumen previo.

- Importa · [dist/parte.js](../dist/parte.js)

### [tests/picks.mjs](../tests/picks.mjs)

Prueba mediana, selección de picks, combinaciones, muestras y contexto de tabla y eliminatorias.

- Importa · [dist/modelo/predicciones.js](../dist/modelo/predicciones.js), [dist/partidos.js](../dist/partidos.js), [dist/picks.js](../dist/picks.js)

### [tests/portada.mjs](../tests/portada.mjs)

Comprueba límites de semestre, final, clubes anteriores y orden de resultados.

- Importa · [dist/jornada.js](../dist/jornada.js), [dist/logos-ligas.js](../dist/logos-ligas.js), [dist/portada.js](../dist/portada.js), [dist/temporada.js](../dist/temporada.js)

### [tests/pronostico-personal.mjs](../tests/pronostico-personal.mjs)

Valida las elecciones del usuario y umbrales de goles.

- Importa · [dist/pronostico-personal.js](../dist/pronostico-personal.js), [dist/recomendaciones.js](../dist/recomendaciones.js)

### [tests/pronosticos.mjs](../tests/pronosticos.mjs)

Comprueba cobertura de cruces y coherencia de los goles.

- Importa · [dist/directo.js](../dist/directo.js), [dist/estimaciones.js](../dist/estimaciones.js), [dist/partidos.js](../dist/partidos.js)

### [tests/pulso.mjs](../tests/pulso.mjs)

Prueba alertas, cambios de marcador, reloj, próximo gol, cierre, intervalos e hipótesis de gol en vivo.

- Importa · [dist/modelo/predicciones.js](../dist/modelo/predicciones.js), [dist/pulso.js](../dist/pulso.js)

### [tests/resumen-previo.mjs](../tests/resumen-previo.mjs)

Comprueba la asociación de cada opción con su probabilidad.

- Importa · [dist/partidos.js](../dist/partidos.js), [dist/resumen-previo.js](../dist/resumen-previo.js)

### [tests/ritmo.mjs](../tests/ritmo.mjs)

Comprueba el corte temporal de las curvas y la identificación de lesiones y faltas.

- Importa · [dist/momento.js](../dist/momento.js), [dist/ritmo.js](../dist/ritmo.js)

### [tests/rotaciones.mjs](../tests/rotaciones.mjs)

Cubre muestras incompletas, duplicados, fechas futuras, plantillas estimadas y motivos de bajas.

- Importa · [dist/parte.js](../dist/parte.js), [dist/rotaciones.js](../dist/rotaciones.js)

### [tests/seguimiento.mjs](../tests/seguimiento.mjs)

Prueba el formato y las fechas de exportación del calendario.

- Importa · [dist/seguimiento.js](../dist/seguimiento.js)

### [tests/television.mjs](../tests/television.mjs)

Verifica la correspondencia entre encuentro, región y señal.

- Importa · [dist/television.js](../dist/television.js)

### [tests/tendencias.mjs](../tests/tendencias.mjs)

Prueba los denominadores, duplicados y valores desconocidos.

- Importa · [dist/tendencias.js](../dist/tendencias.js)

### [tests/test_actualizador.py](../tests/test_actualizador.py)

Prueba selección de versión, cancelación y verificación de descargas.

- Símbolos principales · `release`, `Actualizador`
- Importa · [windows/actualizador.py](../windows/actualizador.py)

### [tests/test_agenda_cache.py](../tests/test_agenda_cache.py)

Prueba la prioridad de jornadas y la renovación forzada en Windows.

- Símbolos principales · `AgendaCache`
- Importa · [windows/escritorio.py](../windows/escritorio.py)

### [tests/test_cuotas_locales.py](../tests/test_cuotas_locales.py)

Comprueba el registro local de momios.

- Símbolos principales · `PruebasHistorial`, `PruebasFiltro`
- Importa · [cuotas_locales.py](../cuotas_locales.py)

### [tests/test_gemini_cancha.py](../tests/test_gemini_cancha.py)

Prueba la integración opcional de Gemini en Python.

- Símbolos principales · `PruebasGemini`
- Importa · [gemini_cancha.py](../gemini_cancha.py)

### [tests/validacion.mjs](../tests/validacion.mjs)

Comprueba la activación, retirada y separación temporal con datos sintéticos.

- Importa · [dist/archivo-oficial.js](../dist/archivo-oficial.js), [dist/validacion.js](../dist/validacion.js)

### [tests/var.mjs](../tests/var.mjs)

Distingue pausas ordinarias de revisiones VAR.

- Importa · [dist/var.js](../dist/var.js)

### [tests/veredicto.mjs](../tests/veredicto.mjs)

Prueba el registro anterior al inicio y la evaluación independiente de mercados.

- Importa · [dist/veredicto.js](../dist/veredicto.js)

<a id="grupo-21"></a>

## tools/actualizador-go

### [tools/actualizador-go/go.mod](../tools/actualizador-go/go.mod)

Actualizador Go para once ligas · go.mod

### [tools/actualizador-go/main.go](../tools/actualizador-go/main.go)

Actualizador Go para once ligas · main.go

### [tools/actualizador-go/main_test.go](../tools/actualizador-go/main_test.go)

Actualizador Go para once ligas · main_test.go

<a id="grupo-22"></a>

## tools

### [tools/entrega.sh](../tools/entrega.sh)

Integrar compilaciones y publicación 3.4.0 · entrega.sh

<a id="grupo-23"></a>

## web

### [web/build.mjs](../web/build.mjs)

Interfaz TypeScript estricta · build.mjs

### [web/tsconfig.json](../web/tsconfig.json)

Interfaz TypeScript estricta · tsconfig.json

<a id="grupo-24"></a>

## web/src

### [web/src/app.ts](../web/src/app.ts)

Interfaz TypeScript estricta · app.ts

### [web/src/partidos.ts](../web/src/partidos.ts)

Interfaz TypeScript estricta · partidos.ts

- Símbolos principales · `plantillas`, `tacticas`, `inicial`, `nombre`, `formNames`, `resumenEquipo`, `calcular`, `porcentajes`, `sofaValida`, `lecturaPrevia`, `marcadorCentral`, `margenes`

<a id="grupo-25"></a>

## windows

### [windows/actualizador.py](../windows/actualizador.py)

Consulta la última versión y comprueba la descarga antes de iniciar el cliente. Reintenta una vez los fallos transitorios de la consulta.

- Símbolos principales · `version`, `candidato`, `abrir`, `consultar`, `comprobar`, `descargar`, `aviso`, `descarga_con_ventana`, `permitir_inicio`
- Lo importan · [tests/test_actualizador.py](../tests/test_actualizador.py), [windows/escritorio.py](../windows/escritorio.py)

### [windows/build.py](../windows/build.py)

Prepara el ejecutable y el instalador de Windows.

- Símbolos principales · `copiar`

### [windows/escritorio.py](../windows/escritorio.py)

Interfaz nativa Tk y Pillow, caché mensual, consultas y comunicación con Node.

- Símbolos principales · `motor`, `vigencia_mes`, `agenda`, `analizar`, `fecha`, `historial_once`, `analizar_once`, `arbitraje`, `resumen`, `local`, `normalizar_busqueda`, `filtro_partido`, `dia`, `mezcla`, `fuente`, `logo`, `estadio`, `marca`, `Vista`
- Importa · [cuotas_locales.py](../cuotas_locales.py), [windows/actualizador.py](../windows/actualizador.py)
- Lo importan · [tests/test_agenda_cache.py](../tests/test_agenda_cache.py), [windows/prueba.py](../windows/prueba.py)

### [windows/motor.mjs](../windows/motor.mjs)

Recibe JSON por entrada estándar y devuelve cálculos compartidos con la web.

- Importa · [dist/archivo-oficial.js](../dist/archivo-oficial.js), [dist/carga.js](../dist/carga.js), [dist/centro.js](../dist/centro.js), [dist/clima.js](../dist/clima.js), [dist/contexto.js](../dist/contexto.js), [dist/contraste.js](../dist/contraste.js), [dist/cuotas.js](../dist/cuotas.js), [dist/disciplina.js](../dist/disciplina.js), [dist/escenarios.js](../dist/escenarios.js), [dist/estimaciones.js](../dist/estimaciones.js), [dist/historial.js](../dist/historial.js), [dist/jornada.js](../dist/jornada.js), [dist/lectura-mapa.js](../dist/lectura-mapa.js), [dist/lectura-vivo.js](../dist/lectura-vivo.js), [dist/momento.js](../dist/momento.js), [dist/montecarlo.js](../dist/montecarlo.js), [dist/parte.js](../dist/parte.js), [dist/partidos.js](../dist/partidos.js), [dist/picks.js](../dist/picks.js), [dist/portada.js](../dist/portada.js), [dist/pulso.js](../dist/pulso.js), [dist/resumen-previo.js](../dist/resumen-previo.js), [dist/ritmo.js](../dist/ritmo.js), [dist/rotaciones.js](../dist/rotaciones.js), [dist/temporada.js](../dist/temporada.js), [dist/var.js](../dist/var.js), [dist/veredicto.js](../dist/veredicto.js)

### [windows/prueba.py](../windows/prueba.py)

Ejercita el motor y la ventana de Windows con eventos de prueba.

- Símbolos principales · `evento`, `esperar`
- Importa · [windows/escritorio.py](../windows/escritorio.py)

### [windows/setup.nsi](../windows/setup.nsi)

Instrucciones de NSIS para instalar y desinstalar el cliente.
