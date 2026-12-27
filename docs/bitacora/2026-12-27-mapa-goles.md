# Explorar marcadores y contrastar frecuencias en Cancha Lab 4.1.0

## Objetivo
Explorar marcadores y contrastar frecuencias en Cancha Lab 4.1.0

## Archivos
`.github/workflows/laboratorio.yml`, `android/AndroidManifest.xml`, `dist/app.js`, `dist/estilos.css`, `dist/index.html`, `dist/lectura-mapa.js`, `dist/mapa-goles.js`, `dist/panel-mapa.js`, `dist/referencia-mapa.js`, `docs/modulos.txt`, `docs/notas.txt`, `laboratorio/mapa.mjs`, `packages/modelo/package.json`, `tests/mapa-goles.mjs`, `web/src/app.ts`, `windows/escritorio.py`, `windows/motor.mjs`, `docs/CONTEXTO.md`, `docs/GUIA.md`, `docs/modulos.txt`, `docs/notas.txt`

## Impacto
Veinte filtros compartidos y referencia temporal. La web difiere el cálculo hasta abrir el panel. Sin consultas extra al filtrar. No se midió la latencia. Modelo oficial intacto.

## Pruebas
158 pruebas Node, 15 Python, 4897 encuentros históricos, navegador a 320, 390 y 1280 con agenda simulada y 160 vistas nativas renderizadas. No se probaron dispositivos físicos.

## Reversión
Revertir la fase y sus dependientes en orden inverso desde a6a1580.

## Estado y siguiente paso
Verificar la integración en Actions y consultar docs/PENDIENTE.md si existe.
