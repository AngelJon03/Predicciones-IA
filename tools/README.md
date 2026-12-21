# Entrega · Node 24, GitHub CLI y Bash
Con main publicado y el borrador de la versión creado, ejecuta `bash tools/entrega.sh`.
Firma la APK principal como indica android/README.md y adjúntala con android-publicar.yml.
Cuando las compilaciones terminen ejecuta `gh workflow run publicar.yml`.
El paquete web conserva la configuración de Sites. Despliega esa versión en el sitio existente.
