"""Actualización opcional del instalador por usuario, antes de abrir el servidor."""
import ctypes
import hashlib
import json
from pathlib import Path
from queue import Empty, Queue
import re
import subprocess
import tempfile
from threading import Thread
from time import monotonic
from urllib.parse import urlsplit
from urllib.request import Request, urlopen

REPO = 'AngelJon03/Predicciones-IA'
API = f'https://api.github.com/repos/{REPO}/releases/latest'
ARCHIVO = 'CanchaLab-Setup-x64.exe'
LIMITE = 250 * 1024 * 1024


def version(tag):
    if not isinstance(tag, str) or not re.fullmatch(r'v\d{1,6}\.\d{1,6}\.\d{1,6}', tag, re.ASCII):
        raise ValueError('Versión no válida')
    return tuple(map(int, tag[1:].split('.')))


def candidato(datos, instalada):
    tag = datos.get('tag_name')
    if datos.get('draft') or datos.get('prerelease') or version(tag) <= version(instalada):
        return None
    archivos = {a['name']: a for a in datos['assets'] if a.get('state') == 'uploaded'}
    instalador = archivos.get(ARCHIVO)
    if not instalador or not 0 < instalador['size'] <= LIMITE:
        return None
    base = f'https://github.com/{REPO}/releases/download/{tag}/'
    if instalador.get('browser_download_url') != base + ARCHIVO:
        return None
    digest = instalador.get('digest')
    if digest is not None and not re.fullmatch('sha256:[a-f0-9]{64}', digest):
        return None
    if not digest and 'SHA256SUMS.txt' not in archivos:
        return None
    return tag, base, instalador['size'], digest


def abrir(url, espera):
    r = urlopen(Request(url, headers={'User-Agent': 'CanchaLab-Windows'}), timeout=espera)
    final = urlsplit(r.geturl())
    if final.scheme != 'https' or final.hostname not in {
        'github.com', 'api.github.com', 'release-assets.githubusercontent.com',
        'objects.githubusercontent.com', 'github-releases.githubusercontent.com'
    }:
        r.close()
        raise ValueError('Destino de descarga inesperado')
    return r


def consultar(instalada):
    with abrir(API, 3) as r:
        return candidato(json.loads(r.read(512 * 1024)), instalada)


def comprobar(instalada, espera=4):
    # El tiempo de DNS o de una red lenta tampoco debe bloquear el arranque.
    cola = Queue()
    def tarea():
        try:
            cola.put(consultar(instalada))
        except Exception:
            cola.put(None)
    Thread(target=tarea, daemon=True).start()
    try:
        return cola.get(timeout=espera)
    except Empty:
        return None


def descargar(info, carpeta):
    tag, base, cantidad, digest = info
    if not digest:
        with abrir(base + 'SHA256SUMS.txt', 8) as r:
            linea = r.read(4096).decode('ascii').strip()
        firma, nombre = linea.split()
        if nombre != ARCHIVO or not re.fullmatch('[a-fA-F0-9]{64}', firma):
            raise ValueError('Lista de comprobación inválida')
        digest = 'sha256:' + firma.lower()
    archivo = carpeta / ARCHIVO
    suma = hashlib.sha256()
    inicio = monotonic()
    total = 0
    with abrir(base + ARCHIVO, 20) as r, archivo.open('xb') as f:
        while bloque := r.read(256 * 1024):
            total += len(bloque)
            if total > cantidad or monotonic() - inicio > 300:
                raise ValueError('Descarga interrumpida')
            suma.update(bloque)
            f.write(bloque)
            print(f'\rDescargando Cancha Lab {tag} - {100*total//cantidad} %', end='', flush=True)
    if total != cantidad or 'sha256:' + suma.hexdigest() != digest:
        raise ValueError('No coincide el SHA-256')
    return archivo


def aviso(texto, opciones):
    return ctypes.windll.user32.MessageBoxW(None, texto, 'Cancha Lab · Actualizaciones',
                                           opciones | 0x10000 | 0x40000)


def mostrar_consola():
    kernel = ctypes.windll.kernel32
    kernel.GetConsoleWindow.restype = ctypes.c_void_p
    ventana = kernel.GetConsoleWindow()
    if ventana:
        ctypes.windll.user32.ShowWindow(ctypes.c_void_p(ventana), 9)


def actualizar(instalada):
    info = comprobar(instalada)
    if not info:
        return False
    tag, _, cantidad, _ = info
    pregunta = (f'Hay una nueva versión de Cancha Lab.\n\n'
                f'Instalada: {instalada}     Disponible: {tag}\n'
                f'Descarga: {cantidad/1048576:.1f} MB desde GitHub\n\n'
                '¿Quieres actualizar ahora?\n\n'
                'Sí: descargar, verificar e iniciar la instalación.\n'
                'No: abrir la versión actual y recordarlo al próximo inicio.')
    if aviso(pregunta, 0x24) != 6:  # MB_YESNO, IDYES
        return False
    carpeta = None
    try:
        mostrar_consola()
        carpeta = Path(tempfile.mkdtemp(prefix='CanchaLab-'))
        exe = descargar(info, carpeta)
        # El instalador es independiente. El proceso actual libera Python al salir.
        subprocess.Popen([str(exe)], cwd=carpeta, close_fds=True)
        return True
    except Exception:
        if carpeta:
            try:
                (carpeta / ARCHIVO).unlink(missing_ok=True)
                carpeta.rmdir()
            except OSError:
                pass
        aviso('No se pudo descargar, verificar o iniciar la actualización.\n'
              'Se abrirá tu versión actual. Vuelve a intentarlo al iniciar Cancha Lab.', 0x30)
        return False
