# Calibración de pronósticos
Desde la raíz con Node 24 y C++17, compila con `g++ -std=c++17 -O2 laboratorio/calibracion/calibrar.cpp -o /tmp/calibrar`.
Ejecuta `node evaluar_modelo.mjs --csv | /tmp/calibrar`.
Compara frecuencias reales y estimadas en diez intervalos. Un error menor indica mejor calibración en esa muestra.
