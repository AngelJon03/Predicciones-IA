# Cancha Lab · Guía para continuar con Gemini

Proyecto de Angel Jon. La referencia de esta guía es 5.12.0. Si recibiste un ZIP, extrae el proyecto completo. Si solo tienes una captura, pide la versión, plataforma, pantalla, acción y resultado esperado. No deduzcas un marcador, una lesión ni una fecha por el aspecto de la interfaz.

## Para Angel

Puedes pegar este mensaje junto al enlace de GitHub, una captura o los archivos correspondientes.

> Estoy trabajando en AngelJon03/Predicciones-IA. Lee GEMINI.md, AGENTS.md y la sección relevante de docs/CONTEXTO.md. Quiero cambiar [qué] en [pantalla y plataforma]. Ahora ocurre [síntoma] y espero [resultado]. Busca el origen, revisa los consumidores de Android, Windows y web, y propón un cambio pequeño con pruebas. Si no tienes acceso al repo, dime las rutas exactas que necesitas. Si solo puedes responder por chat, dame cada ruta, el texto único que debo buscar, el bloque de reemplazo, el comando para probarlo y cómo deshacerlo. Distingue lo que probaste de lo que solo propones. No publiques por tu cuenta.

Si el asistente no abre GitHub, descarga [el lector local](docs/CanchaLab.html) con **Download raw file** y ábrelo en tu navegador. En **Preparar consulta** revisa los fragmentos antes de copiarlos. Consulta [el ejemplo con capturas](docs/ayuda/README.md). Para documentación y código no hace falta una clave de Gemini.

## Primera sesión de desarrollo

1. Comprueba la versión en [package.json](packages/modelo/package.json), el [manifiesto](android/AndroidManifest.xml) y la [última entrega](https://github.com/AngelJon03/Predicciones-IA/releases/latest). La rama principal puede ir por delante de la entrega instalada.
2. Lee [AGENTS.md](AGENTS.md), [arquitectura](docs/CONTEXTO.md), [mapa](docs/MAPA.md) y la [bitácora](docs/bitacora/). Si hay Git ejecuta `git status -sb` y `git log -3 --oneline`. Conserva cambios ajenos y guarda un respaldo fuera del repositorio.
3. Usa Node 24 y Python 3.12. Desde la raíz ejecuta `python app.py --abrir --sin-cuotas`. Para probar el sitio estático sin rutas Python usa `python -m http.server 8000 --directory dist` y abre http://localhost:8000/. Abrir index.html con doble clic puede bloquear la carga de módulos.
4. Reproduce el problema con datos locales antes de modificar algo. Las fuentes en vivo dependen de internet. Identifica las simulaciones y el momento del corte de datos.

## Qué archivo tocar

| Síntoma o mejora | Origen y recorrido | Comprobación |
|---|---|---|
| Cálculo de probabilidades | [predicciones.py](predicciones.py) es referencia. Comprueba [Rust](core-rust/README.md) y el puente de dist/modelo antes de cambiar el modelo. | `python core-rust/paridad.py` y análisis cronológico fuera de muestra |
| Se coló un resultado posterior | [contexto.js](dist/contexto.js) prepara partidos previos. [partidos.ts](web/src/partidos.ts) calcula la base. | Excluir partidos posteriores al corte, verificar fecha local y UTC. |
| Avisos de gol o roja | [jornada.js](dist/jornada.js) normaliza ESPN, [pulso.js](dist/pulso.js) compara lecturas, [avisos.js](dist/avisos.js) encola y [directo.js](dist/directo.js) vigila. | La primera lectura no suena. Un cambio de vista no duplica el gol. |
| 5.9 · Metas en vivo | [lectura-vivo.js](dist/lectura-vivo.js) calcula qué falta. [pulso.js](dist/pulso.js) valida reloj y marcador. | Con 2–0, ambos anotan necesita gol visitante. Más de 2.5 acepta cualquiera. |
| 5.10 · Forma por sede | [picks.js](dist/picks.js) toma hasta cinco encuentros válidos por club y orienta los goles al equipo. | Un 0–0 es empate. Un dato ausente se omite. En sede neutral no se muestra. |
| 5.11 · Rangos | En picks.js, rangosGoles agrupa la distribución completa. porcentajes reparte el redondeo. | Cada fila suma 100. El 3–1 pertenece a 4+, 3+ y 1 respectivamente. |
| 5.12 · Combinaciones | En picks.js, combinar clasifica cada marcador según tres condiciones. El bit 0 representa el pick 1, el bit 1 el 2 y el bit 2 el 3. | El grupo 3 exige los dos primeros. Suma las masas de las máscaras 3 y 7. No multipliques porcentajes marginales. |
| Página y Android | [app.ts](web/src/app.ts) y [partidos.ts](web/src/partidos.ts) generan dist/app.js y dist/partidos.js. El resto de módulos directos, [HTML](dist/index.html) y [CSS](dist/estilos.css) se editan en dist. Android empaqueta dist en WebView. | Regenera los dos JS. Prueba web y APK por separado. |
| Windows | [motor.mjs](windows/motor.mjs) recibe y devuelve JSON por stdin y stdout. [escritorio.py](windows/escritorio.py) pinta con Tk y Pillow. Los cambios CSS no llegan a Tk. | Revisa los campos informe.sedes, informe.rangos e informe.explicacion en el puente. Evita mensajes de diagnóstico en stdout. |

## Pruebas reproducibles

Desde la raíz, instala Pillow para Windows y las pruebas que lo requieran. El comando de TypeScript necesita internet la primera vez.

```sh
python -m unittest discover -s tests
node laboratorio/catalogo.ts
npx --yes --package typescript@5.9.3 tsc -p web
node web/build.mjs
node --test tests/*.mjs
git diff --check
```

Para revisar solo las cuatro entregas usa `node --test tests/lectura-vivo.mjs tests/picks.mjs`. Para la interfaz instala Playwright y Chromium con `python -m pip install playwright` y `python -m playwright install chromium`. Ejecuta `python laboratorio/revisar_buscador.py`. Comprueba el teclado y los desplegables en cuatro anchos. Para la ventana nativa usa `python windows/prueba.py` con pantalla, Tk y Pillow. Revisa también el instalador real en Windows y la APK en Android. Un emulador no representa todos los teléfonos.

## Cerrar una jornada

- Describe los cambios y límites en [la plantilla](docs/PLANTILLA.md). Mantén docs/modulos.txt, docs/notas.txt y docs/CONTEXTO.md al día. Si cambia una huella de línea, revisa el significado de la nota antes de actualizarla.
- Añade al índice solo los archivos revisados. Ejecuta `python docs/mapa.py`, `python docs/lenguajes.py` y `python docs/lector.py`. Añade las salidas generadas. Después del commit comprueba `python docs/mapa.py --check --base HEAD~1` y `python docs/lector.py --check`.
- Si falla una prueba, conserva el comando, el error y un caso mínimo. Distingue problemas de la fuente, de la aplicación y del entorno. No uses una simulación como evidencia de precisión predictiva.

## Publicar cuando Angel lo autorice

1. Actualiza la versión del paquete, la edición de dist/index.html y versionName/versionCode de Android. El código de 5.12.0 es 51200. Verifica el commit de main, crea un borrador vX.Y.Z y mantenlo fijo hasta terminar la entrega.
2. En [Actions](https://github.com/AngelJon03/Predicciones-IA/actions), lanza windows.yml con version=vX.Y.Z, android.yml y paquete.yml. Revisa pruebas y commit. El instalador incluye su hash y la compilación Android entrega un APK sin firma de distribución.
3. android-exportar.yml recibe run_id y tag. Descarga preparacion.zip del borrador y verifica su origen. Firma sin-firma.apk localmente con la identidad original usando apksigner y verifica su certificado. Conserva la clave y su contraseña fuera del repositorio y del chat. Sin la clave de firma original no publiques como actualización compatible.
4. Retira preparacion.zip del borrador después de verificar el APK. android-publicar.yml necesita tag, commit de transferencia que contenga únicamente CanchaLab.apk y sha256 del APK firmado. El flujo comprueba el certificado esperado. Retira la rama temporal después del éxito.
5. Confirma los cuatro archivos principales del borrador, instalador y APK con sus dos comprobantes. Lanza publicar.yml. Revisa comprobar-windows.yml, la etiqueta estable y las descargas. Las ediciones Lite son experimentales.
6. La web se despliega aparte a partir de dist y .openai/hosting.json. Conserva la URL existente. Si no hay permiso de Sites, reporta esa limitación. La web local funciona independientemente de Sites.

Una actualización de Windows puede ser obligatoria. Si aparece un defecto en producción, conserva la versión anterior, revierte el cambio en código y publica una versión superior corregida. No sustituyas silenciosamente binarios ya publicados.

### Si Windows muestra «Cancha Lab · Actualizaciones»

Consulta [actualizador.py](windows/actualizador.py) y [las pruebas](tests/test_actualizador.py). Desde 5.12 la consulta inicial permite un segundo intento ante fallos temporales. Una API inaccesible o un instalador que no supera la validación impiden abrir el cliente. Si Actions solo muestra el título del diálogo, no alcanza para diagnosticar la causa. Comprueba el estado de GitHub, el tag estable y los archivos de la publicación sin omitir el control de versión.

### Actualizador de Android desde 5.13

Lee [Actualizacion.java](android/src/Actualizacion.java) y [la guía Android](android/README.md). Conserva identificador, firma, nombre CanchaLab.apk y el versionCode creciente. Nunca borres la instalación para actualizarla. La ventana de confirmación y el permiso de instalación dependen de Android. La prueba de [reemplazo](android/prueba_actualizacion.py) solo usa recursos locales en una base efímera del emulador. No altera la descarga de producción.
