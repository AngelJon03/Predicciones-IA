# Comparar Elo y Dixon-Coles en Cancha Lab 3.7.0

## Objetivo
Comparar Elo y Dixon-Coles en Cancha Lab 3.7.0

## Archivos
`.github/workflows/laboratorio.yml`, `android/AndroidManifest.xml`, `dist/app.js`, `dist/contraste.js`, `dist/estilos.css`, `dist/index.html`, `docs/modulos.txt`, `docs/notas.txt`, `laboratorio/contraste/evaluar.mjs`, `packages/modelo/package.json`, `tests/contraste.mjs`, `web/src/app.ts`, `windows/escritorio.py`, `windows/motor.mjs`, `docs/CONTEXTO.md`, `laboratorio/contraste/README.md`, `laboratorio/contraste/resultados.md`, `docs/modulos.txt`, `docs/notas.txt`

## Impacto
El motor de contraste reproduce el historial por fecha. La interfaz calcula las filas al desplegar el panel y reutiliza la lista filtrada. Windows comparte el cálculo vía Node. Se conservan la base y Lite. Laboratorio compara 4 variantes y publica métricas. No se ha medido la latencia en hardware físico.

## Pruebas
141 pruebas Node y 15 Python. Comparador en 320, 390 y 1280 px. El combinado mejora ambas métricas en 7 de 18 competiciones, por debajo del mínimo de 12. Repetir el experimento con jornadas nuevas.

## Reversión
Revertir la fase y sus dependientes en orden inverso desde 07af48b.

## Estado y siguiente paso
Verificar la integración en Actions y consultar docs/PENDIENTE.md si existe.
