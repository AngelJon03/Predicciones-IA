"""Actualización obligatoria del instalador por usuario, antes de abrir el servidor."""
import ctypes
import hashlib
import json
from pathlib import Path
from queue import Empty, Queue
import re
import subprocess
import tempfile
from threading import Thread
from time import monotonic, sleep
from urllib.error import HTTPError, URLError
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
    """Obtiene una versión estable. Solo repite una vez los fallos temporales de transporte."""
    for intento in range(2):
        try:
            with abrir(API, 3.5) as r:
                datos = json.loads(r.read(512 * 1024))
            break
        except HTTPError as error:
            error.close()
            if intento or error.code not in (502, 503, 504):
                raise
        except URLError as error:
            if intento or not isinstance(error.reason, (TimeoutError, ConnectionError)):
                raise
        except (TimeoutError, ConnectionError):
            if intento:
                raise
        # El límite global de ocho segundos en comprobar cubre ambos intentos.
        sleep(0.25)
    if datos.get('draft') or datos.get('prerelease'):
        raise ValueError('Se esperaba una versión estable')
    if version(datos.get('tag_name')) <= version(instalada):
        return None
    info = candidato(datos, instalada)
    if info is None:
        raise ValueError('Instalador no verificado')
    return info


def comprobar(instalada, espera=8):
    cola = Queue()

    def tarea():
        try:
            cola.put(consultar(instalada))
        except Exception as fallo:
            cola.put(fallo)

    Thread(target=tarea, daemon=True).start()
    try:
        resultado = cola.get(timeout=espera)
    except Empty:
        raise TimeoutError('GitHub no respondió') from None
    if isinstance(resultado, Exception):
        raise resultado
    return resultado


def descargar(info, carpeta, progreso=None):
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
            if progreso:
                progreso(100*total//cantidad)
    if total != cantidad or 'sha256:' + suma.hexdigest() != digest:
        raise ValueError('No coincide el SHA-256')
    return archivo


def aviso(texto, opciones):
    return ctypes.windll.user32.MessageBoxW(None, texto, 'Cancha Lab · Actualizaciones',
                                           opciones | 0x10000 | 0x40000)


def descarga_con_ventana(info, carpeta):
    """La interfaz se mantiene receptiva durante la transferencia."""
    from ctypes import wintypes
    user = ctypes.windll.user32
    user.CreateWindowExW.restype = wintypes.HWND
    ventana = user.CreateWindowExW(0x00000008, 'STATIC', 'Descargando Cancha Lab…',
                                  0x90C00201, (user.GetSystemMetrics(0)-360)//2,
                                  (user.GetSystemMetrics(1)-100)//2, 360, 100,
                                  None, None, None, None)
    if not ventana:
        return descargar(info, carpeta)
    hwnd = wintypes.HWND(ventana)
    cola = Queue()

    def tarea():
        try:
            cola.put(descargar(info, carpeta, cola.put))
        except Exception as exc:
            cola.put(exc)

    try:
        Thread(target=tarea, daemon=True).start()
        msg = wintypes.MSG()
        while True:
            while user.PeekMessageW(ctypes.byref(msg), None, 0, 0, 1):
                user.TranslateMessage(ctypes.byref(msg))
                user.DispatchMessageW(ctypes.byref(msg))
            try:
                dato = cola.get(timeout=0.08)
            except Empty:
                continue
            if isinstance(dato, Exception):
                raise dato
            if isinstance(dato, Path):
                return dato
            user.SetWindowTextW(hwnd, f'Descargando Cancha Lab {info[0]} · {dato} %')
    finally:
        user.DestroyWindow(hwnd)


def permitir_inicio(instalada, detener):
    """Solo un resultado verificado sin actualización autoriza abrir la app."""
    while True:
        try:
            info = comprobar(instalada)
        except Exception:
            if aviso('No se pudo comprobar la versión en GitHub.\n'
                     'Revisa tu conexión. Cancha Lab necesita verificar la versión para abrir.', 0x35) == 4:
                continue
            return False
        if info is None:
            return True
        detener()
        tag, _, cantidad, _ = info
        pregunta = (f'Actualización obligatoria de Cancha Lab\n\n'
                    f'Instalada: {instalada}     Disponible: {tag}\n'
                    f'Descarga: {cantidad/1048576:.1f} MB desde GitHub\n\n'
                    'Aceptar para actualizar ahora. Cancelar para salir.')
        if aviso(pregunta, 0x41) != 1:  # MB_OKCANCEL, IDOK
            return False
        carpeta = None
        try:
            carpeta = Path(tempfile.mkdtemp(prefix='CanchaLab-'))
            exe = descarga_con_ventana(info, carpeta)
            subprocess.Popen([str(exe)], cwd=carpeta, close_fds=True)
            return False
        except Exception:
            if carpeta:
                try:
                    (carpeta / ARCHIVO).unlink(missing_ok=True)
                    carpeta.rmdir()
                except OSError:
                    pass
            if aviso('No se pudo descargar, verificar o iniciar la actualización.\n'
                     'Reintenta la actualización o cancela para salir.', 0x35) != 4:
                return False
