# 2026-12-19 · Documentación continua de Cancha Lab

## Objetivo
Permitir que otra persona o IA retome la versión 2.6.0 desde el repositorio. Base de la intervención [c7fd1a3](https://github.com/AngelJon03/Predicciones-IA/commit/c7fd1a3ab79fd76a6834fe4c29f2d363dcd3a12d). Antes de esta intervención el README reunía instrucciones de uso, sin un índice completo de dependencias ni una ficha por jornada.

## Archivos
- `AGENTS.md` y `CONTRIBUTING.md` establecen el procedimiento para cada entrega.
- `README.md` enlaza la guía desde la portada. `docs/lenguajes.svg` refleja el código de mantenimiento añadido.
- `docs/CONTEXTO.md` describe cómo se comunican los clientes, el modelo y las fuentes externas.
- `docs/modulos.txt` asigna una responsabilidad a cada fuente del índice.
- `docs/mapa.py` extrae símbolos e importaciones, invierte las relaciones en generar y compara las rutas modificadas en validar_cambio. Usa la biblioteca estándar de Python y Git.
- `docs/MAPA.md` contiene la salida regenerable con enlaces relativos para 140 archivos.
- `docs/PLANTILLA.md` define cómo registrar cambios diarios y mediciones.
- `.github/workflows/documentacion.yml` ejecuta el verificador en envíos y propuestas a main con acceso de lectura.

## Impacto
Solo afecta al mantenimiento y a la documentación. El mapa se genera fuera de la aplicación. No se añade trabajo al navegador, a la APK o al EXE. Los datos, el modelo y la distribución no cambian. El análisis estático no resuelve todas las importaciones dinámicas. El flujo informa del fallo y no configura por sí mismo protección de ramas.

## Pruebas
Pasaron 112 casos con `node --test tests/*.mjs` y 14 con `python -m unittest discover -s tests`. `node laboratorio/catalogo.ts` validó 18 competiciones y 14 968 resultados internos. Se simuló una ruta nueva sin descripción y sin ficha y se comprobó el rechazo en ambos casos. El índice se verifica con `python docs/mapa.py --check`. Sin cambios de rendimiento en la aplicación que medir.

## Reversión
Identificar el commit de esta ficha con `git log -- docs/bitacora/2026-12-19-documentacion.md` y aplicar `git revert` a la revisión que la introdujo. No requiere migración de datos ni reinstalación.

## Estado y siguiente paso
La última entrega de producto al escribir esta nota es 2.6.0. Consultar el estado del [flujo de documentación](https://github.com/AngelJon03/Predicciones-IA/actions/workflows/documentacion.yml) después de subir los cambios. En la próxima intervención crear otra ficha y anotar el commit de partida antes de editar.
