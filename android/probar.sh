#!/usr/bin/env bash
set -euo pipefail
cd android/build
# Firma efímera de prueba. No se distribuye ni reemplaza la firma del autor.
keytool -genkeypair -keystore prueba.p12 -alias prueba -storepass android -keypass android -keyalg RSA -dname CN=prueba -validity 3
"$ANDROID_HOME/build-tools/36.0.0/apksigner" sign --ks prueba.p12 --ks-pass pass:android --out prueba.apk sin-firma.apk
python3 ../prueba_actualizacion.py
adb shell dumpsys package com.angeljon03.canchalab > paquete.txt
grep -F "Favorito" paquete.txt
adb shell am start -W -n com.angeljon03.canchalab/.Cancha
sleep 12
for intento in {1..5}; do
  adb shell uiautomator dump /sdcard/pantalla.xml || true
  adb shell test -s /sdcard/pantalla.xml && break
  sleep 4
done
adb pull /sdcard/pantalla.xml
adb exec-out screencap -p > inicio.png
adb logcat -d -s AndroidRuntime:E chromium:E | tail -50
python3 ../navegacion.py
