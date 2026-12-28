# Comparar escenarios Monte Carlo y contexto competitivo en Cancha Lab 4.5.0

## Objetivo
Comparar escenarios Monte Carlo y contexto competitivo en Cancha Lab 4.5.0

## Archivos
`android/AndroidManifest.xml`, `dist/app.js`, `dist/estilos.css`, `dist/index.html`, `dist/montecarlo.js`, `dist/panel-simulacion.js`, `docs/modulos.txt`, `docs/notas.txt`, `packages/modelo/package.json`, `tests/montecarlo.mjs`, `web/src/app.ts`, `windows/escritorio.py`, `windows/motor.mjs`, `docs/CONTEXTO.md`, `docs/GUIA.md`, `docs/modulos.txt`, `docs/notas.txt`

## Impacto
Tres escenarios de 20000 sorteos cada uno. Web y Android posponen el muestreo hasta abrir el panel. No se midió latencia. La simulación no modifica el modelo ni adjudica clasificaciones.

## Pruebas
175 pruebas Node, 15 Python, compilación TypeScript y 14968 resultados validados. Navegador a 320, 390 y 1280 con agenda simulada y 24 vistas Windows renderizadas. En 400 pares de tasas de 0.2 a 4, el error máximo 1X2 frente al cálculo exacto fue 0.72 puntos porcentuales. Sin dispositivos físicos.

## Reversión
Revertir la fase y sus dependientes en orden inverso desde 3427427.

## Estado y siguiente paso
Verificar la integración en Actions y consultar docs/PENDIENTE.md si existe.
