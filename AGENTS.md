# Cómo continuar Cancha Lab

Estas instrucciones se aplican a todo el repositorio. Documenta en español cada jornada de código, aunque solo optimices una función. No dependas del historial del chat.

## Antes de tocar código

1. Lee [CONTEXTO](docs/CONTEXTO.md), la ficha más reciente de [bitácora](docs/bitacora/) y las entradas relevantes del [mapa](docs/MAPA.md).
2. Comprueba `git status -sb`, `git log -3 --oneline`, la versión instalada y, si importa para la tarea, la última publicación. Identifica cambios locales que debes preservar.
3. Antes de cada cambio guarda una copia fuera del repositorio de los archivos afectados, incluidos los cambios sin confirmar. Anota la base de reversión. Nunca subas credenciales, firmas privadas, bases locales ni respaldos.

## Durante el trabajo

- Para cada función nueva explica su finalidad, entradas, salidas y efectos secundarios en la docstring o en el bloque correspondiente. En una optimización indica qué trabajo se evita y en qué condiciones se vuelve a calcular. Comenta las decisiones difíciles junto al código. Evita comentarios que solo repitan la sintaxis.
- Mantén separados los datos anteriores al inicio, el directo y la evaluación final. Conserva los ceros y diferencia ausencias. Identifica las simulaciones. No inventes datos.
- Comprueba los consumidores del módulo, incluidos Android y Windows. Las reglas de cálculo compartidas deben seguir dando el mismo resultado en los tres clientes.
- Edita la fuente de los archivos generados y regenera sus salidas. Respeta licencias y atribuciones.

## Antes de entregar

1. Crea una ficha por fecha y tarea en `docs/bitacora/AAAA-MM-DD-tema.md` siguiendo la [plantilla](docs/PLANTILLA.md). Si continúas otro día, registra qué retomaste. Lista cada ruta de código tocada entre acentos graves, incluso las borradas o renombradas. Explica cada cambio, dependencias afectadas, evidencia, límites, siguiente paso y reversión. Para optimizaciones compara antes y después en condiciones equivalentes o indica que falta medir.
2. Actualiza `docs/modulos.txt` para cambios de responsabilidad, altas y bajas. Si cambian conexiones entre plataformas, datos o publicación, actualiza también `docs/CONTEXTO.md`.
3. Añade las fuentes al índice y ejecuta `python docs/mapa.py` y `python docs/lenguajes.py`. Revisa y añade los resultados y la ficha. Ejecuta las pruebas indicadas en [CONTRIBUTING](CONTRIBUTING.md).
4. Tras confirmar los cambios ejecuta `python docs/mapa.py --check --base SHA_INICIAL` sustituyendo SHA_INICIAL por el commit anterior a la tarea. Revisa el resultado de Actions. El mapa y la bitácora son parte de la entrega.
5. Para cambios de producto coordina web, APK y EXE según el README. Distingue compilado, probado y publicado. Para documentación sola conserva la versión vigente. Incluye enlaces al repositorio, publicación y web.

## Entrega manual a otra IA

Consulta la [guía de capturas](docs/ayuda/README.md). Documenta cada línea cambiada de lógica relevante en su contexto. Para notas específicas usa `docs/notas.txt` y revisa las huellas tras mover líneas. Mantén fuera del lector secretos y archivos privados. Tras regenerar el mapa ejecuta `python docs/lector.py` y `python docs/lector.py --check`. Incluye `docs/CanchaLab.html` en la entrega. Es una copia generada para lectura local y queda fuera de `dist/`.

## Skills del proyecto

Usa las guías de `.agents/skills/` según la tarea. `cancha-interfaz` cubre accesibilidad y navegación, `cancha-pronosticos` cubre validación temporal y paridad y `cancha-entrega` cubre compilaciones y publicación. Si el agente no descubre skills, abre el SKILL.md de la carpeta correspondiente. Las instrucciones son de desarrollo y no se cargan en la app.
