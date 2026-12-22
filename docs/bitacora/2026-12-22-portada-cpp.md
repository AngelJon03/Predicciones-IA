# Renovar portada y medir calibración en C++17

## Objetivo
Renovar portada y medir calibración en C++17

## Archivos
`.github/workflows/laboratorio.yml`, `docs/lenguajes.py`, `docs/mapa.py`, `docs/modulos.txt`, `laboratorio/calibracion/calibrar.cpp`, `README.md`, `docs/cabecera.svg`, `docs/inicio.jpg`, `laboratorio/calibracion/README.md`, `docs/modulos.txt`, `docs/notas.txt`

## Impacto
README muestra el escudo, captura del inicio, descargas y colaboradores. docs/mapa.py clasifica JPG como recurso para evitar leer bytes como UTF-8 y docs/lenguajes.py reconoce C++. El laboratorio procesa el CSV histórico por cinco mercados y diez tramos y añade el resumen a Actions. Sin cambios a clientes ni pronósticos.

## Pruebas
4905 partidos y siete casos de frontera o error en C++17. Cabecera revisada en Chromium, enlaces relativos validados. 15 pruebas Python y 136 Node.

## Reversión
Revertir la fase y sus dependientes en orden inverso desde 6480a7c.

## Estado y siguiente paso
Verificar la integración en Actions y consultar docs/PENDIENTE.md si existe.
