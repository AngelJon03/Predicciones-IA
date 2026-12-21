# Actualizador · Go 1.22+
Desde la raíz, con el catálogo y los escudos ya presentes.
`GOOS=windows GOARCH=amd64 go build -o actualizar.exe tools/actualizador-go/main.go`
`actualizar.exe --hasta 2026-12-04 --cache cache`
Si falla una liga, conserva los JSON. Alternativa: los dos scripts Python.
