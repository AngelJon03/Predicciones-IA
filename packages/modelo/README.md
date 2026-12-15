# Motor de Cancha Lab

Biblioteca de JavaScript para Node.js. Aporta tus resultados históricos en orden cronológico, con fechas ISO y goles a 90 minutos. Usa solo partidos anteriores a la fecha pronosticada. El paquete no incluye catálogos ni claves.

```js
import { calcular, inicial, porcentajes } from '@angeljon03/cancha-lab';
const liga = {hasta:'2026-03-01', partidos:[
  ['2026-02-22','Norte','Sur',1,1],
  ['2026-03-01','Sur','Norte',0,1]
]};
const {pred,muestras} = calcular(liga,'Norte','Sur',inicial());
console.log(porcentajes(pred.slice(0,3)), muestras);
```

El ejemplo es ficticio y de muestra insuficiente para un análisis deportivo. Las tres probabilidades corresponden a local, empate y visita. Los índices 3 y 4 son medias de gol, 5 y 6 el marcador más probable, 7 la probabilidad de más de 2.5 goles y 8 la de ambos anotan.
