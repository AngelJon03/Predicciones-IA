# Comparación histórica 1X2

Desde enero de 2026. Cada fecha se estima antes de incorporar sus resultados. Menor Brier y menor pérdida logarítmica indican mejor ajuste.

| Modelo | Partidos | Brier | Pérdida logarítmica | Aciertos |
|---|---:|---:|---:|---:|
| Base | 4905 | 0.58740 | 0.98611 | 2573 |
| Con Elo | 4905 | 0.58762 | 0.98638 | 2573 |
| Dixon-Coles | 4905 | 0.58720 | 0.98573 | 2574 |
| Combinado | 4905 | 0.58742 | 0.98598 | 2570 |

El combinado mejora ambas métricas en 7 de 18 competiciones.

| Competición | Partidos | Brier base | Brier combinado | Pérdida base | Pérdida combinada |
|---|---:|---:|---:|---:|---:|
| premier | 304 | 0.63172 | 0.63212 | 1.04770 | 1.04737 |
| laliga | 338 | 0.58651 | 0.58713 | 0.98834 | 0.98918 |
| bundesliga | 261 | 0.57586 | 0.57468 | 0.97605 | 0.97330 |
| seriea | 334 | 0.56273 | 0.56305 | 0.95167 | 0.95230 |
| ligue1 | 261 | 0.60588 | 0.60642 | 1.01215 | 1.01261 |
| brasil | 362 | 0.60836 | 0.60801 | 1.01485 | 1.01457 |
| argentina | 502 | 0.63473 | 0.63302 | 1.05213 | 1.04999 |
| eredivisie | 271 | 0.60935 | 0.61078 | 1.01945 | 1.02100 |
| primeira | 262 | 0.55147 | 0.55073 | 0.93139 | 0.93082 |
| liga-mx | 157 | 0.66671 | 0.66514 | 1.10268 | 1.10018 |
| mls | 520 | 0.63585 | 0.63367 | 1.05902 | 1.05498 |
| champions | 155 | 0.52721 | 0.52849 | 0.89746 | 0.89879 |
| nations | 160 | 0.61508 | 0.61771 | 1.02548 | 1.02878 |
| liga-mx-femenil | 134 | 0.45785 | 0.46183 | 0.79859 | 0.80497 |
| champions-femenil | 63 | 0.52077 | 0.53055 | 0.89281 | 0.91007 |
| liga-f | 222 | 0.49867 | 0.50009 | 0.85214 | 0.85480 |
| saudi-pro | 328 | 0.52000 | 0.51822 | 0.88811 | 0.88547 |
| super-lig | 271 | 0.57256 | 0.57450 | 0.96294 | 0.96500 |
