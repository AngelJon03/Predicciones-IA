# Cancha Lab para Android

El APK incluye los archivos de `dist/`, el motor de pronósticos y el catálogo deportivo. Android los lee desde la propia instalación con System WebView. El teléfono no arranca un servidor ni necesita ChatGPT. Solo se pide permiso de internet. El acceso a archivos para exportar un calendario se concede mediante el selector de Android.

## Instalar y usar

1. Desde el teléfono abre la [versión de Android](https://github.com/AngelJon03/Predicciones-IA/releases/tag/android-v2.1.0) y descarga **CanchaLab.apk**.
2. Abre la descarga. Android puede pedirte permiso para instalar desde esa aplicación. Puedes retirarlo después de la instalación.
3. Abre **Cancha Lab → Ver pronósticos**. Para una prueba sin red pulsa **Simular partido**, elige dos clubes y pulsa **Analizar partido**.

Usa Android 10 o superior con Chrome y Android System WebView actualizados. Si aparece un aviso de actualización, descarga el APK e instálalo encima del anterior. No desinstales la app si quieres conservar favoritos, ajustes y análisis locales. No se sincronizan con la web ni con Windows.

Los datos en vivo, el clima, los enlaces compartidos y los registros de GitHub dependen de servicios externos. Las cuotas se registran mientras usas la aplicación. El servidor Python de Windows, sus consultas de diagnóstico, la recolección de cuotas en segundo plano y Gemini local no están incluidos. El catálogo instalado se renueva al instalar otra versión.

## Generar otra APK desde Windows

Necesitas Python 3.10 o superior, JDK 17 y Android SDK. Instala Android Studio y abre **SDK Manager**. En **SDK Platforms** instala Android 16 (API 36). En **SDK Tools** activa **Show Package Details** y selecciona Android SDK Build-Tools 36.0.0.

Descarga o clona el repositorio. El código web está en `dist/`. El contenedor de Android está en [src/Cancha.java](src/Cancha.java). Después de hacer cambios, actualiza `versionName` y aumenta `versionCode` en [AndroidManifest.xml](AndroidManifest.xml). Por ejemplo, 2.1.1 corresponde a 20101. Usa mayor × 10000 + menor × 100 + parche.

Extrae tu respaldo privado de firma en una carpeta fuera del proyecto. En PowerShell, desde la raíz del repositorio, ajusta las rutas y ejecuta lo siguiente.

```powershell
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
$env:Path = "C:\Program Files\Android\Android Studio\jbr\bin;$env:Path"
$firma = "$HOME\FirmaCancha"
$env:CANCHA_KEYSTORE = "$firma\cancha.p12"
$env:CANCHA_PASSWORD = (Get-Content -Raw "$firma\clave.txt").Trim()
try {
    py -3 android\build.py
    if ($LASTEXITCODE -ne 0) { throw 'Error al compilar la APK' }
    Get-FileHash android\build\CanchaLab.apk -Algorithm SHA256
} finally {
    Remove-Item Env:CANCHA_PASSWORD
}
```

El resultado firmado está en `android/build/CanchaLab.apk`. El alias del certificado es `cancha`. Conserva dos copias seguras del respaldo fuera de GitHub. Quien tenga la clave y su contraseña podrá firmar actualizaciones. Sin esa firma no podrás actualizar las instalaciones existentes con el mismo identificador.

## Probar y publicar

En GitHub, abre **Actions → APK de Android → Run workflow** desde main. El flujo compila el código, guarda un artefacto sin firmar y usa una firma efímera para la prueba en emulador. El archivo de prueba no sirve para actualizar la aplicación del usuario.

Para distribuir la versión firmada, crea un release estable con la etiqueta `android-v2.1.1` (ajústala a tu versión) y el archivo **CanchaLab.apk**. Desactiva **Set as the latest release** para conservar el enlace de Windows. Actualiza el enlace del README. No subas la clave, la contraseña ni el respaldo. La app busca versiones Android más nuevas entre los últimos 50 releases de GitHub al abrir. Si no hay conexión, se puede trabajar con los datos instalados.
