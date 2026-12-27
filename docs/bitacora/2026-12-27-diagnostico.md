# Evaluar errores y correcciones por torneo en Cancha Lab 4.2.0

## Objetivo
Evaluar errores y correcciones por torneo en Cancha Lab 4.2.0

## Archivos
`.github/workflows/laboratorio.yml`, `android/AndroidManifest.xml`, `dist/app.js`, `dist/contraste.js`, `dist/diagnostico.js`, `dist/estilos.css`, `dist/index.html`, `dist/panel-diagnostico.js`, `docs/modulos.txt`, `docs/notas.txt`, `laboratorio/diagnostico/evaluar.mjs`, `packages/modelo/package.json`, `tests/diagnostico.mjs`, `web/src/app.ts`, `windows/escritorio.py`, `laboratorio/diagnostico/README.md`, `laboratorio/diagnostico/resultados.md`, `docs/CONTEXTO.md`, `docs/GUIA.md`, `docs/modulos.txt`, `docs/notas.txt`

## Impacto
El ensayo se actualiza por jornada en el recorrido histórico común. No altera el pronóstico oficial. En 2312 pruebas solo 4 de 18 torneos redujeron ambos errores del 1X2 en los dos periodos. No se midió latencia.

## Pruebas
163 pruebas Node y 15 Python. Se validaron 14968 resultados, las referencias de aprendizaje y mapa, TypeScript y la ficha a 320, 390 y 1280 con agenda simulada. No se usaron dispositivos físicos.

## Reversión
Revertir la fase y sus dependientes en orden inverso desde 93ee264.

## Estado y siguiente paso
Verificar la integración en Actions y consultar docs/PENDIENTE.md si existe.
