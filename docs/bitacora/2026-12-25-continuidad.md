# Comparar onces, rotaciones y bajas en Cancha Lab 3.9.0

## Objetivo
Comparar onces, rotaciones y bajas en Cancha Lab 3.9.0

## Archivos
`android/AndroidManifest.xml`, `dist/estilos.css`, `dist/ficha-partido.js`, `dist/parte.js`, `dist/rotaciones.js`, `docs/modulos.txt`, `docs/notas.txt`, `packages/modelo/package.json`, `tests/rotaciones.mjs`, `windows/escritorio.py`, `windows/motor.mjs`, `docs/CONTEXTO.md`, `docs/modulos.txt`, `docs/notas.txt`

## Impacto
La ficha ampliada consulta hasta cinco onces de cada equipo. Se comparten peticiones y se limitan tres simultáneas por historial. Windows reutiliza los datos por diez minutos en segundo plano. La ficha del partido separa sanciones, lesiones y dudas. No se midió latencia física. Sin cambios a los picks.

## Pruebas
151 pruebas Node y 15 Python. Chromium con Crystal Palace y Arsenal, 360 y 1280 px. Pumas y América femenil con cinco onces por lado. Windows comparó Arsenal y Manchester United. Verificar nuevas publicaciones de ESPN y cobertura.

## Reversión
Revertir la fase y sus dependientes en orden inverso desde 104057f.

## Estado y siguiente paso
Verificar la integración en Actions y consultar docs/PENDIENTE.md si existe.
