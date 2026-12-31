---
name: cancha-entrega
description: Prepara y verifica una versión de Cancha Lab para GitHub, el sitio público, el APK firmado y el instalador de Windows.
---

# Comprobar una entrega

Consulta AGENTS.md, README.md y .github/workflows. Distingue cambios de documentación de los que afectan al producto. Antes de publicar, verifica el alcance autorizado y la rama de destino.

1. Revisa `git status -sb`, el commit base y la última versión. Guarda una copia fuera del repositorio. Compara la versión de packages/modelo/package.json con android/AndroidManifest.xml y el identificador de la entrega.
2. Ejecuta las pruebas de CONTRIBUTING.md y `git diff --check`. Regenera mapa, lector y gráfica de lenguajes como indica AGENTS.md. Revisa el diff y la bitácora.
3. Para una publicación autorizada verifica el borrador y el commit, los flujos android.yml y windows.yml y la firma habitual. Mantén claves y contraseñas fuera del árbol y de los registros.
4. Antes de cerrar, verifica que publicar.yml y comprobar-windows.yml terminaron correctamente. Compara los archivos de la web pública con dist y prueba el flujo cambiado.
5. Informa por separado compilación, firma, instalación y publicación. Ante fallos de la API, comprueba el estado de la ejecución existente antes de repetirla. Para revertir usa el commit base registrado y conserva los datos del usuario.
