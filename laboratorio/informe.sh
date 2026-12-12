#!/usr/bin/env bash
# Regenerar antes de publicar un catálogo nuevo.
set -eu
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
node evaluar_modelo.mjs 2026-01-01 --csv > "$tmp/partidos.csv"
rustc -O laboratorio/verificar.rs -o "$tmp/verificar"
"$tmp/verificar" < "$tmp/partidos.csv"
Rscript laboratorio/rendimiento.R "$tmp/partidos.csv" "$tmp/tabla"
node laboratorio/catalogo.ts "$tmp/tabla"
