# Continuar Cancha Lab con una captura y una IA

Esta guía sirve aunque no tengas Codex, una suscripción de pago o una conexión de Gemini con GitHub. Usa tu propia copia del repositorio. Si la IA no puede leerlo, comparte solo lo necesario.

## 1. Encuentra el código sin instalar nada

1. Abre [el lector en GitHub](../CanchaLab.html). Pulsa **Download raw file** (flecha de descarga). Si estás en el celular y la opción no aparece, usa la vista de escritorio. También puedes descargar el ZIP del repositorio desde **Code → Download ZIP**, extraerlo y abrir **docs/CanchaLab.html**.
2. Abre el HTML en Chrome, Edge o Firefox con JavaScript habilitado. El lector incluye las fuentes en el mismo archivo. No se conecta a Gemini. Conserva este archivo como conservarías una copia privada de tu código.
3. Pulsa un atajo o elige el archivo. Busca el texto de la pantalla o indica el número de línea dejando vacía la búsqueda. **Ir** y **Siguiente** permiten leer fragmentos de 24 líneas.
4. Pulsa **Preparar consulta**. Rellena los corchetes, revisa la selección y usa **Copiar texto**. En Gemini pega el texto y adjunta tu captura. Si el portapapeles está bloqueado, selecciona y copia manualmente.
5. Si tu dispositivo impide abrir un HTML descargado, usa los enlaces de la tabla y copia el código directamente desde GitHub. Para compartir una línea con alguien con acceso, pulsa su número y después la tecla **Y** para fijar la revisión en la URL.

**Ejemplo.** Si al minuto 60 falta «Sin más goles», abre **Próximo gol**. La línea 47 de la versión 2.6.0 corresponde a `proyectar`. Mira primero si hay tiempo, marcador y tasas válidas. Si el cálculo está bien pero no aparece en pantalla, revisa `pintarProyeccion` en avisos.js o `analisis` en Windows. No sustituyas valores desconocidos por ceros.

## 2. De la captura al archivo

| Qué se ve | Primer archivo | Si falta contexto |
|---|---|---|
| Marcador, reloj o lista que se actualiza | [directo.js](../../dist/directo.js) | [jornada.js](../../dist/jornada.js) normaliza ESPN |
| Porcentajes y próximo gol | [pulso.js](../../dist/pulso.js) | [avisos.js](../../dist/avisos.js) dibuja el panel |
| Predicción previa o marcador exacto | [partidos.js](../../dist/partidos.js) | [fuerzas.js](../../dist/fuerzas.js) y [predicciones.py](../../predicciones.py) |
| Campo, expulsión o suplente | [alineaciones.js](../../dist/alineaciones.js) | [parte.js](../../dist/parte.js) |
| Clima, sede o árbitro | [ficha-partido.js](../../dist/ficha-partido.js) | [clima.js](../../dist/clima.js) y [sede.js](../../dist/sede.js) |
| Historial o forma | [historial.js](../../dist/historial.js) | [contexto.js](../../dist/contexto.js) |
| Fallo o acierto tras el partido | [veredicto.js](../../dist/veredicto.js) | [aciertos.js](../../dist/aciertos.js) |
| Tamaño, color o texto cortado en web o APK | [estilos.css](../../dist/estilos.css) | [index.html](../../dist/index.html) |
| Solo falla en el EXE | [escritorio.py](../../windows/escritorio.py) | [motor.mjs](../../windows/motor.mjs) |
| Solo falla dentro de Android | [Cancha.java](../../android/src/Cancha.java) | [Compilación de Android](../../android/README.md) |

## 3. Mensaje para pegar en Gemini o cualquier otra IA

```text
Estoy manteniendo Cancha Lab, mi primer repositorio. Explícame en español y por pasos.
La plataforma es [web/Android/Windows], versión [número o commit].
Estoy en [pantalla]. Hice [pasos]. Veo [problema]. Esperaba [resultado].
Adjunto una captura y un fragmento de [ruta]. No supongas que puedes ver mi GitHub.
La web y Android comparten dist. Windows usa Tk y Pillow con un motor Node.
El cálculo base en Python se compila con Transcrypt. Respeta los datos previos al inicio.
Primero explícame qué sabes y qué falta. Si necesitas otro fragmento, pídeme ruta y función.
Dime cómo respaldar, qué texto buscar y qué bloque exacto reemplazar.
Devuelve el reemplazo completo, sin puntos suspensivos y con la sangría correcta.
Explica cada línea cambiada, su relación con el resto, cómo probar y cómo volver atrás.
Incluye la ficha de bitácora y los cambios de documentación según AGENTS.md.
No digas que ejecutaste pruebas si no lo hiciste. No pidas claves ni archivos de firma.
```

Si la conversación empieza de cero, adjunta también [CONTEXTO.md](../CONTEXTO.md) y [AGENTS.md](../../AGENTS.md). Antes de compartir, oculta correos, rutas personales, claves, tokens, códigos de verificación y datos privados. El lector contiene código de todo el repositorio. Comparte únicamente el fragmento que revisaste.

## 4. Cambia y comprueba sin perder tu versión

1. Descarga una copia del proyecto. Trabaja en otra carpeta o rama. Anota la versión y el nombre del archivo.
2. Busca la función por nombre. Los números cambian entre versiones. Si el bloque que te da la IA no coincide con el original, pásale el bloque actual antes de reemplazarlo. Edita el archivo fuente, nunca la copia del lector.
3. Para probar la interfaz en Windows con Python instalado, abre **Iniciar Cancha Lab.bat**. Para la ventana nativa o la APK consulta [cómo probar cada cliente](../CONTEXTO.md). Haz la misma acción que en la captura y comprueba un caso que ya funcionaba.
4. Si falla, recupera la copia del archivo. Si funciona, guarda el cambio con su [ficha](../PLANTILLA.md) en una rama y revisa [las pruebas](../../CONTRIBUTING.md). Cambiar el código en GitHub no actualiza por sí solo el EXE, la APK ni el sitio publicado.

## 5. Cómo mantener las notas por línea

El lector recorre todas las líneas de las fuentes enumeradas en [modulos.txt](../modulos.txt). Excluye su propia salida, recursos gráficos, documentos y conjuntos de datos externos al mapa. **Autor** significa explicación específica revisada. **Auto** significa orientación sintáctica, incluso para separadores, cierres y tablas de datos. Puede interpretar mal una expresión con varias instrucciones. Consulta el bloque entero y sus pruebas antes de editar.

Para registrar una decisión importante en la línea 47 de pulso.js usa `python docs/lector.py --huella dist/pulso.js 47`. Añade la explicación al final del texto que devuelve y guarda la línea en [notas.txt](../notas.txt). Si ya existe una entrada para esa ruta y línea, reemplázala. Revisa la línea y su intención antes de renovar una huella. GitHub comprueba que el código anotado sigue en su sitio.

Desde la raíz de una copia con Git y Python, añade las fuentes al índice y ejecuta lo siguiente.

```sh
python docs/mapa.py
python docs/lenguajes.py
python docs/lector.py
python docs/lector.py --check
```

Guarda los archivos regenerados junto con tu cambio. Descarga de nuevo el lector cuando cambies de versión. Si solo tienes el celular, puedes consultar el lector existente y pedir ayuda con el fragmento antes de tocar el repositorio.
