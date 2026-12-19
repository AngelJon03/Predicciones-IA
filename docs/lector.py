"""Empaqueta solo las fuentes del mapa en un lector local sin servicios externos."""
from pathlib import Path
import argparse
import hashlib
import json
import re
import mapa

BASE = Path(__file__).resolve().parent
SALIDA = BASE/'CanchaLab.html'


def notas():
    """Verifica que cada explicación humana sigue junto al código para el que se escribió."""
    datos = {}
    for linea in (BASE/'notas.txt').read_text(encoding='utf8').splitlines():
        ruta, indice, firma, nota = linea.split('|', 3)
        n = int(indice)
        texto = (mapa.ROOT/ruta).read_text(encoding='utf8').splitlines()[n-1]
        if hashlib.sha256(texto.strip().encode()).hexdigest()[:12] != firma:
            raise SystemExit(f'Revisa la nota de {ruta} línea {n}. El código cambió.')
        datos.setdefault(ruta, {})[n] = nota
    return datos


def generar():
    """Escapa el código como datos inertes. Conserva saltos por línea para diffs pequeños."""
    tabla = mapa.descripciones()
    rutas = set(tabla)
    fuentes = {}
    comentarios = notas()
    for ruta, rol in tabla.items():
        archivo = mapa.ROOT/ruta
        if archivo.is_symlink() or not archivo.resolve().is_relative_to(mapa.ROOT):
            raise SystemExit(f'Ruta fuera del proyecto o enlace simbólico: {ruta}')
        texto = archivo.read_text(encoding='utf8')
        if re.search(r'-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----', texto):
            raise SystemExit(f'Revisa el contenido de {ruta}')
        deps, _ = mapa.analizar(ruta, rutas)
        fuentes[ruta] = dict(rol=rol, lineas=texto.splitlines(), deps=sorted(deps),
                             notas=comentarios.get(ruta, {}))
    plantilla = (BASE/'lector.html').read_text(encoding='utf8')
    paquete = json.dumps(fuentes, ensure_ascii=False, indent=1).replace('<', r'\u003c')
    return plantilla.replace('@@FUENTES@@', paquete, 1)


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--check', action='store_true', help='Compara el lector con las fuentes sin escribir')
    cli.add_argument('--huella', nargs=2, metavar=('RUTA', 'LINEA'), help='Imprime el inicio de una nota para una línea revisada')
    args = cli.parse_args()
    if args.huella:
        ruta, numero = args.huella
        if ruta not in mapa.descripciones() or not numero.isdecimal() or int(numero) < 1:
            cli.error('Usa una ruta del mapa y un número de línea positivo')
        lineas = (mapa.ROOT/ruta).read_text(encoding='utf8').splitlines()
        if int(numero) > len(lineas):
            cli.error('La línea está fuera del archivo')
        codigo = lineas[int(numero)-1].strip()
        print(ruta, int(numero), hashlib.sha256(codigo.encode()).hexdigest()[:12], '', sep='|')
        raise SystemExit(0)
    resultado = generar()
    if args.check:
        if not SALIDA.exists() or SALIDA.read_text(encoding='utf8') != resultado:
            raise SystemExit('Ejecuta python docs/lector.py y añade docs/CanchaLab.html')
    else:
        SALIDA.write_text(resultado, encoding='utf8')
    print('Lector actualizado con',len(mapa.descripciones()),'archivos')
