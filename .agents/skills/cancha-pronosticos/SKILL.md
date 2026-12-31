---
name: cancha-pronosticos
description: Valida el modelo, el catálogo, la separación temporal y la coherencia de las estadísticas de Cancha Lab cuando se modifican cálculos o datos.
---

# Validar pronósticos

Parte de AGENTS.md y docs/CONTEXTO.md. Identifica la fecha de corte y el proveedor. Conserva el formato publicado y diferencia marcador cero, dato ausente y partido futuro.

1. Ejecuta `node laboratorio/catalogo.ts`, `python -m unittest discover -s tests` y `node --test tests/*.mjs`. Si cambió el motor, sigue core-rust/README.md y ejecuta `python core-rust/paridad.py`.
2. Comprueba un 0–0, un resultado incompleto, un aplazado y un partido con penales. Separa liga, categoría, inicio local y UTC. La forma de cada equipo y el historial entre rivales son muestras distintas.
3. Evalúa solo pronósticos guardados antes del inicio. Excluye información posterior al corte. Compara el mismo conjunto de encuentros y reporta tamaño, fechas y errores de ambos modelos.
4. Si no puedes confirmar el marcador, usa «no verificado». No publiques simulaciones como resultados observados. Informa qué pruebas faltaron y conserva los casos de regresión.
