# Comparar confianza y aciertos en Cancha Lab 4.7.0

## Objetivo
Comparar confianza y aciertos en Cancha Lab 4.7.0

## Archivos
`android/AndroidManifest.xml`, `dist/archivo-oficial.js`, `dist/calibracion.js`, `dist/estilos.css`, `dist/panel-archivo.js`, `docs/modulos.txt`, `docs/notas.txt`, `packages/modelo/package.json`, `tests/calibracion.mjs`, `windows/escritorio.py`, `docs/CONTEXTO.md`, `docs/GUIA.md`

## Impacto
Agrupa las selecciones oficiales por confianza en web, APK y escritorio. Explica cada decisión de goles. Al cambiar de mercado se evita una nueva descarga. Falta medir latencia. Se actualizan las versiones Android y del paquete.

## Pruebas
184 pruebas Node, 15 Python y catálogo de 18 competiciones. Archivo de 108 finales en Chromium a 320, 390 y 1280 px y comprobación del motor de Windows. Los intervalos no garantizan resultados.

## Reversión
Revertir la fase y sus dependientes en orden inverso desde e901c95.

## Estado y siguiente paso
Verificar la integración en Actions y consultar docs/PENDIENTE.md si existe.
