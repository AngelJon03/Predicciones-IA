# Comprobar el arranque tras sustituir el APK

## Objetivo
Comprobar el arranque tras sustituir el APK

## Archivos
`android/probar.sh`, `docs/CONTEXTO.md`, `docs/GUIA.md`, `docs/modulos.txt`, `docs/notas.txt`

## Impacto
Prueba independiente del cierre de la interfaz del instalador, sin modificar el APK distribuido.

## Pruebas
bash -n android/probar.sh. Repetir el flujo completo android.yml con el APK de prueba.

## Reversión
Revertir la fase y sus dependientes en orden inverso desde e3ddbea.

## Estado y siguiente paso
Verificar la integración en Actions y consultar docs/PENDIENTE.md si existe.
