# Laboratorio de Cancha Lab

Para probarlo sin instalar nada, entra en [Actions → Laboratorio de Cancha Lab](https://github.com/AngelJon03/Predicciones-IA/actions/workflows/laboratorio.yml), elige **Run workflow** sobre main y abre el trabajo **comprobar**. Despliega el último paso para ver los resultados por liga. El instalador funciona sin estas herramientas.

## Pruebas con datos históricos

Ejecuta desde la raíz con Node 24, Rust estable y R. Los comandos usan Bash.

```sh
node laboratorio/catalogo.ts
node evaluar_modelo.mjs 2026-01-01 --csv > partidos.csv
rustc -O laboratorio/verificar.rs -o verificar
./verificar < partidos.csv
Rscript laboratorio/rendimiento.R partidos.csv
```

- TypeScript revisa fechas, orden, equipos, marcadores y duplicados por fecha y rivales en los tres catálogos. No contrasta los resultados con fuentes externas.
- Rust calcula por separado victoria local, empate, victoria visitante, más de 2.5 goles y ambos anotan. Una diferencia superior a la tolerancia de 0.00000001 detiene la comprobación. Esto verifica la matemática, no la capacidad de acertar.
- R compara las probabilidades con lo sucedido. Un Brier más bajo indica menor error. Compara ligas teniendo en cuenta el tamaño de la muestra y las fechas de corte.

## Jornada de ESPN

Con Go y Python 3 desde la raíz, consulta hasta cuatro competiciones simultáneamente. Cada solicitud tiene diez segundos de espera. Es un diagnóstico de la cobertura de ESPN, que puede agrupar distintas fases del torneo.

```sh
python3 -c 'import cuotas_locales as c,json; print(json.dumps(c.CODIGOS))' | go run laboratorio/jornada.go
```

## Historial local y Windows

En SQLite, ejecuta la consulta de solo lectura para ver la primera y la última observación de cada encuentro y cuándo se detectó la alineación confirmada. La base la crea la app local.

```sh
sqlite3 -readonly -header "$HOME/CanchaLab/cuotas.sqlite3" < laboratorio/momios.sql
```

En PowerShell, guarda el instalador y SHA256SUMS.txt de la misma [versión](https://github.com/AngelJon03/Predicciones-IA/releases) en Descargas. Desde el repositorio, comprueba que coinciden sin ejecutar el instalador. El hash no sustituye una firma digital.

```powershell
.\laboratorio\Verificar-Instalador.ps1 -Carpeta "$HOME\Downloads"
```
