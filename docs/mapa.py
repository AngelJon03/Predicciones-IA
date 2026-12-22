"""Genera el mapa de Cancha Lab desde Git sin ejecutar módulos de la aplicación."""
import argparse
import ast
from collections import defaultdict
from pathlib import Path
import posixpath
import re
import subprocess
from urllib.parse import quote

ROOT = Path(__file__).resolve().parents[1]
MAPA = ROOT / 'docs/MAPA.md'
# Los datos se describen por familias en CONTEXTO. Una extensión nueva se revisa por defecto.
RECURSOS = {'.wasm', '.md', '.csv', '.webp', '.ico', '.avif', '.png', '.jpg', '.svg', '.woff2', '.ttf', '.txt'}


def git(*args):
    """Lee nombres sin ambigüedad incluso si contienen espacios."""
    salida = subprocess.check_output(['git', *args, '-z'], cwd=ROOT)
    return set(salida.decode().split('\0')) - {''}


def fuente(ruta):
    """Distingue configuración ejecutable de entradas y recursos deportivos."""
    if ruta == 'docs/CanchaLab.html':
        return False  # Salida del lector. Incluirla haría que se copiara a sí misma.
    if ruta in ('docs/modulos.txt', 'docs/notas.txt'):
        return True
    if ruta.startswith(('dist/data/', 'fuentes/')) and ruta.endswith('.json'):
        return False
    return Path(ruta).suffix not in RECURSOS


def descripciones():
    """Exige una responsabilidad única por archivo, incluso para scripts sin imports."""
    tabla = {}
    for linea in (ROOT/'docs/modulos.txt').read_text(encoding='utf8').splitlines():
        ruta, _, texto = linea.partition('|')
        if not texto.strip() or ruta in tabla:
            raise SystemExit(f'Descripción ausente o repetida en {ruta}')
        tabla[ruta] = texto
    return tabla


def analizar(ruta, rutas):
    """Lee imports locales y símbolos públicos sin cargar datos ni hacer peticiones."""
    texto = (ROOT/ruta).read_text(encoding='utf8')
    deps, nombres = set(), []
    if ruta.endswith('.py'):
        arbol = ast.parse(texto, filename=ruta)
        for n in ast.walk(arbol):
            if isinstance(n, ast.ImportFrom):
                # «from windows import escritorio» referencia un archivo del paquete.
                paquete = n.module or ''
                modulos = [paquete, *(f'{paquete}.{a.name}' for a in n.names)]
            elif isinstance(n, ast.Import):
                modulos = [a.name for a in n.names]
            else:
                continue
            for m in modulos:
                archivo = m.replace('.', '/') + '.py'
                for candidato in (posixpath.join(posixpath.dirname(ruta), archivo), archivo):
                    if candidato in rutas:
                        deps.add(candidato)
                        break
        nombres = [n.name for n in arbol.body
                   if isinstance(n, (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef))
                   and not n.name.startswith('_')]
    elif ruta.endswith(('.js', '.mjs', '.ts')):
        # Solo literales relativos. Las relaciones por JSON o procesos se documentan aparte.
        for m in re.finditer(r"""(?:\bfrom\s*|\bimport\s*\(?\s*)['"](\.[^'"]+)['"]""", texto):
            deps.add(posixpath.normpath(posixpath.join(posixpath.dirname(ruta), m[1])))
        if not ruta.startswith('dist/modelo/'):
            nombres = re.findall(r'\bexport\s+(?:async\s+)?(?:function|class|const|let|var)\s+(\w+)', texto)
    return deps & rutas, nombres


def enlaces(rutas):
    """Crea enlaces relativos que funcionan en GitHub y en una copia local."""
    return ', '.join(f'[{r}](../{quote(r)})' for r in sorted(rutas))


def generar():
    """Cruza imports en ambos sentidos para saber a quién afecta cada archivo."""
    rutas = {r for r in git('ls-files') if fuente(r)}
    tabla = descripciones()
    if rutas != tabla.keys():
        raise SystemExit(f'Revisa docs/modulos.txt. Faltan {sorted(rutas-tabla.keys())}. Sobran {sorted(tabla.keys()-rutas)}')
    usos = defaultdict(set)
    analisis = {}
    for ruta in sorted(rutas):
        deps, nombres = analizar(ruta, rutas)
        analisis[ruta] = deps, nombres
        for dep in deps:
            usos[dep].add(ruta)
    lineas = ['# Mapa del código de Cancha Lab', '',
              f'{len(rutas)} archivos de código, configuración y pruebas. [Cómo retomar el proyecto](CONTEXTO.md) · [Bitácora](bitacora/)', '',
              'Generado con `python docs/mapa.py`. Edita las descripciones en [modulos.txt](modulos.txt).',
              'Los enlaces de dependencias cubren importaciones locales reconocibles en Python y JavaScript/TypeScript. '
              'Los símbolos son funciones y clases públicas de nivel superior de Python y exportaciones directas habituales de JS/TS. '
              'Las llamadas por procesos, archivos y red se explican en la guía. La ausencia de enlaces no implica que un archivo esté sin uso.', '']
    grupos = defaultdict(list)
    for ruta in sorted(rutas):
        grupos[posixpath.dirname(ruta) or 'Raíz'].append(ruta)
    lineas += [' · '.join(f'[{g}](#grupo-{i})' for i,g in enumerate(grupos)), '']
    for i,(grupo,archivos) in enumerate(grupos.items()):
        lineas.extend([f'<a id="grupo-{i}"></a>', '', '## '+grupo, ''])
        for ruta in archivos:
            deps, nombres = analisis[ruta]
            lineas.extend(['### '+enlaces([ruta]), '', tabla[ruta], ''])
            if nombres:
                lineas.append('- Símbolos principales · '+', '.join(f'`{n}`' for n in nombres))
            if deps:
                lineas.append('- Importa · '+enlaces(deps))
            if usos[ruta]:
                lineas.append('- Lo importan · '+enlaces(usos[ruta]))
            if nombres or deps or usos[ruta]:
                lineas.append('')
    return '\n'.join(lineas)


def validar_cambio(base):
    """Comprueba que la entrega mencione cada fuente modificada en una ficha nueva o editada."""
    cambios = git('diff', '--name-only', '--no-renames', base, 'HEAD')
    fichas = [r for r in cambios if re.fullmatch(r'docs/bitacora/\d{4}-\d\d-\d\d.*\.md', r)
              and (ROOT/r).is_file()]
    notas = ''
    for ficha in fichas:
        contenido = (ROOT/ficha).read_text(encoding='utf8')
        for titulo in ('Objetivo', 'Archivos', 'Impacto', 'Pruebas', 'Reversión'):
            if not re.search(r'^## '+titulo+r'\s*\n(?!#)\S', contenido, re.M):
                raise SystemExit(f'Completa {titulo} en {ficha}')
        notas += contenido
    faltan = [r for r in sorted(cambios) if fuente(r) and f'`{r}`' not in notas]
    if faltan:
        raise SystemExit('Documenta en docs/bitacora cada ruta entre acentos graves: '+', '.join(faltan))


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--check', action='store_true', help='Verifica el mapa sin escribirlo')
    cli.add_argument('--base', help='Compara el cambio confirmado con este commit')
    args = cli.parse_args()
    resultado = generar()
    if args.check:
        if not MAPA.exists() or MAPA.read_text(encoding='utf8') != resultado:
            raise SystemExit('Regenera el mapa con python docs/mapa.py')
    else:
        MAPA.write_text(resultado, encoding='utf8')
    if args.base:
        validar_cambio(args.base)
    print(resultado.splitlines()[2])
