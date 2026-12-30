# Verificar en Windows las descargas publicadas

## Objetivo
Verificar en Windows las descargas publicadas

## Archivos
`.github/workflows/comprobar-windows.yml`, `docs/modulos.txt`, `README.md`, `docs/CONTEXTO.md`, `docs/GUIA.md`, `docs/modulos.txt`, `docs/notas.txt`

## Impacto
Control posterior a la publicación y manual para distinguir problemas de descarga, instalación y arranque. La guía identifica el instalador y la utilidad de datos. No cambia los binarios ni el modelo.

## Pruebas
5.4.1 verificada localmente con SHA-256 para los tres archivos de Windows. 15 pruebas Python, 205 Node, 18 competiciones. Probar instalación real en Actions tras subir el flujo.

## Reversión
Revertir la fase y sus dependientes en orden inverso desde c2ed320.

## Estado y siguiente paso
Verificar la integración en Actions y consultar docs/PENDIENTE.md si existe.
