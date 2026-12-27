# Diagnóstico de errores por competición
Desde la raíz con Node 24, ejecuta `node --test tests/diagnostico.mjs` y `node laboratorio/diagnostico/evaluar.mjs`.
Añade `--guardar` para actualizar resultados.md con el catálogo local. Actions publica la evaluación en el resumen del laboratorio.
La prueba reconstruye predicciones históricas por jornada. No mide las apuestas de los usuarios ni las previas guardadas en dispositivos.
Consulta [la guía](../../docs/GUIA.md) antes de interpretar las métricas o cambiar la base oficial.
