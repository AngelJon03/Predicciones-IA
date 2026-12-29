# Validar ajustes automáticos en Cancha Lab 4.8.0

## Objetivo
Validar ajustes automáticos en Cancha Lab 4.8.0

## Archivos
`.github/workflows/pronosticos.yml`, `android/AndroidManifest.xml`, `dist/archivo-oficial.js`, `dist/estilos.css`, `dist/panel-archivo.js`, `dist/validacion.js`, `docs/modulos.txt`, `docs/notas.txt`, `laboratorio/registrar.mjs`, `packages/modelo/package.json`, `tests/validacion.mjs`, `windows/escritorio.py`, `docs/CONTEXTO.md`, `docs/GUIA.md`

## Impacto
El registro calcula la ventaja de ensayos previos sin modificar pronósticos publicados. El historial explica la decisión en los tres clientes. Se verifica el control antes de cada ejecución programada. Reversión al commit anterior para futuras capturas conservando previas.json.

## Pruebas
189 pruebas Node, 15 Python, catálogo y Chromium con archivo real a 320, 390 y 1280 px. Solo hay ensayos sin final. Activación y retirada comprobadas con datos simulados.

## Reversión
Revertir la fase y sus dependientes en orden inverso desde f359747.

## Estado y siguiente paso
Verificar la integración en Actions y consultar docs/PENDIENTE.md si existe.
