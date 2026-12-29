# Organizar el directo por partido en Cancha Lab 5.4.1

## Objetivo
Organizar el directo por partido en Cancha Lab 5.4.1

## Archivos
`android/AndroidManifest.xml`, `dist/directo.js`, `dist/estilos.css`, `dist/momento.js`, `dist/ritmo.js`, `docs/modulos.txt`, `docs/notas.txt`, `packages/modelo/package.json`, `tests/ritmo.mjs`, `windows/escritorio.py`, `windows/motor.mjs`, `docs/CONTEXTO.md`, `docs/GUIA.md`, `docs/modulos.txt`, `docs/notas.txt`

## Impacto
Campo proporcionado, iconos del relato, curvas por equipo y detalles plegables sin nuevas consultas. La cobertura depende de ESPN.

## Pruebas
205 pruebas Node, 15 Python, catálogo de 18 competiciones, renderizado nativo y directo simulado a 320, 390 y 1210 px.

## Reversión
Revertir la fase y sus dependientes en orden inverso desde 74ad547.

## Estado y siguiente paso
Verificar la integración en Actions y consultar docs/PENDIENTE.md si existe.
