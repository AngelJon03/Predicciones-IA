# Animar controles y vistas en Cancha Lab 3.6.0

## Objetivo
Animar controles y vistas en Cancha Lab 3.6.0

## Archivos
`android/AndroidManifest.xml`, `app-flutter/lib/main.dart`, `dist/app.js`, `dist/estilos.css`, `dist/index.html`, `dist/menu.js`, `docs/notas.txt`, `packages/modelo/package.json`, `web/src/app.ts`, `windows/escritorio.py`, `docs/modulos.txt`, `docs/notas.txt`

## Impacto
Web y APK usan CSS y una escucha delegada en menu.js para ondas acotadas, ocho paletas y ajuste persistente. app.ts pausa los resultados al reducir movimiento. Windows dibuja el aro en Tk sin recomponer la vista y respeta la configuración del sistema. Flutter interpola barras conservando el número real. Sin cambios de modelo. No se ha medido el consumo en dispositivos físicos.

## Pruebas
Chromium 320, 390 y 1280 px. Ocho temas en 360 y 1280, ondas, persistencia y reducción del sistema. 136 pruebas de Node y 15 de Python. Revisar los instaladores en Actions.

## Reversión
Revertir la fase y sus dependientes en orden inverso desde e941e61.

## Estado y siguiente paso
Verificar la integración en Actions y consultar docs/PENDIENTE.md si existe.
