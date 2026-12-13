"""Abre Cancha Lab en el puerto 8080. Usa Ctrl+C para salir."""
import argparse
import sqlite3
import subprocess
from informe_local import historial_por_liga, jornada
from http.client import HTTPConnection, HTTPException
import json
import sys
import webbrowser
from cuotas_locales import Historial, Recolector, CODIGOS
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

from gemini_cancha import AnalisisGemini


class CanchaHandler(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript'}
    def __init__(self, *args, gemini, historial, **kwargs):
        self.historial = historial
        self.gemini = gemini
        super().__init__(*args, **kwargs)

    def responder(self, codigo, datos):
        cuerpo = json.dumps(datos, ensure_ascii=False).encode()
        self.send_response(codigo)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(cuerpo)))
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()
        self.wfile.write(cuerpo)

    def do_GET(self):
        if self.path == '/api/cancha':
            self.responder(200, {'app': 'Cancha Lab'})
            return
        if self.path in ('/api/informe', '/api/jornada'):
            if self.headers.get('Sec-Fetch-Site') not in (None, 'same-origin', 'none'):
                self.responder(403, {})
                return
            try:
                datos = jornada() if self.path == '/api/jornada' else historial_por_liga(self.historial.ruta)
            except (OSError, sqlite3.Error, subprocess.SubprocessError):
                self.responder(503, {})
                return
            self.responder(200, datos)
            return
        ruta = urlsplit(self.path).path.split('/')
        if ruta[:3] == ['', 'api', 'cuotas']:
            if len(ruta) != 5 or ruta[3] not in CODIGOS or not ruta[4].isdigit():
                self.responder(400, {'mensaje': 'Partido inválido'})
                return
            self.responder(200, self.historial.leer(ruta[3], ruta[4]))
        elif self.path == '/api/gemini/estado':
            self.responder(200, {'disponible': self.gemini.disponible})
        else:
            super().do_GET()

    def do_POST(self):
        if self.path == '/api/cerrar':
            host = f'127.0.0.1:{self.server.server_port}'
            if (self.server.server_address[0] != '127.0.0.1' or
                    self.client_address[0] != '127.0.0.1' or
                    self.headers.get('Host') != host or
                    self.headers.get('Origin') != 'http://' + host or
                    self.headers.get('X-Cancha-Lab') != 'cerrar'):
                self.responder(403, {})
                return
            self.responder(200, {'cerrado': True})
            self.server.shutdown()
            return
        if self.path != '/api/gemini/analisis':
            self.responder(404, {'mensaje': 'Ruta no disponible.'})
            return
        origen = self.headers.get('Origin')
        if origen and urlsplit(origen).netloc != self.headers.get('Host'):
            self.responder(403, {'mensaje': 'Abre Cancha Lab desde este servidor.'})
            return
        try:
            largo = int(self.headers.get('Content-Length', '0'))
            if not 0 < largo <= 2048:
                raise ValueError('longitud inválida')
            datos = json.loads(self.rfile.read(largo))
        except (ValueError, UnicodeError):
            self.responder(400, {'mensaje': 'Datos inválidos.'})
            return
        self.responder(*self.gemini.analizar(datos))


def probar_gemini(gemini):
    if not gemini.disponible:
        print('Configura GEMINI_API_KEY y revisa GEMINI_MODEL.', file=sys.stderr)
        return 1
    ejemplo = {
        'liga': 'premier',
        'local': 'Arsenal',
        'visita': 'Chelsea',
        'golesLocal': 1.7,
        'golesVisita': 1.1,
    }
    codigo, resultado = gemini.analizar(ejemplo)
    if codigo != 200:
        print(f"Prueba de Gemini fallida. Estado {codigo}. {resultado['mensaje']}", file=sys.stderr)
        return 1
    print(f"Gemini respondió con {resultado['modelo']}.")
    print('Escenario de prueba Arsenal–Chelsea con tasas de gol de ejemplo.')
    print(f"Marcador sugerido {resultado['marcador']} ({resultado['probabilidad']} % según Poisson).")
    print(resultado['comentario'])
    return 0


def cerrar_local(puerto):
    cliente = HTTPConnection('127.0.0.1', puerto, timeout=2)
    try:
        cliente.request('POST', '/api/cerrar', headers={
            'Origin': f'http://127.0.0.1:{puerto}', 'X-Cancha-Lab': 'cerrar'})
        return cliente.getresponse().status == 200
    except (OSError, HTTPException):
        return False
    finally:
        cliente.close()


class SalidaSilenciosa:
    """pythonw no requiere consola ni permisos de escritura en dispositivos."""
    def write(self, texto):
        return len(texto)

    def flush(self):
        pass


if __name__ == '__main__':
    silencioso = sys.executable.lower().endswith('pythonw.exe')
    if silencioso or sys.stderr is None:
        sys.stderr = SalidaSilenciosa()
    if silencioso or sys.stdout is None:
        sys.stdout = SalidaSilenciosa()
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--host', default='127.0.0.1')
    parser.add_argument('--puerto', type=int, default=8080)
    parser.add_argument('--probar-gemini', action='store_true',
                        help='Hace una consulta de prueba y sale sin arrancar el servidor.')
    parser.add_argument('--abrir', action='store_true', help='Abre el navegador al arrancar.')
    parser.add_argument('--sin-cuotas', action='store_true', help='Sólo consulta el historial guardado.')
    parser.add_argument('--instalado', action='store_true', help=argparse.SUPPRESS)
    parser.add_argument('--cerrar', action='store_true', help='Detiene el servidor local.')
    args = parser.parse_args()
    if args.cerrar:
        cerrar_local(args.puerto)
        raise SystemExit(0)
    base = Path(__file__).resolve().parent
    instalado = sys.platform == 'win32' and (args.instalado or (base / 'version.txt').is_file())
    if instalado and not args.probar_gemini:
        import ctypes
        try:
            from actualizador import permitir_inicio
            instalada = (base / 'version.txt').read_text(encoding='ascii').strip()
            if not permitir_inicio(instalada, lambda: cerrar_local(args.puerto)):
                raise SystemExit(0)
        except Exception:
            ctypes.windll.user32.MessageBoxW(None, 'No se pudo verificar la instalación. '
                'Vuelve a instalar Cancha Lab desde GitHub Releases.', 'Cancha Lab', 0x10)
            raise SystemExit(1)
    if args.abrir and args.host == '127.0.0.1':
        cliente = HTTPConnection(args.host, args.puerto, timeout=1)
        try:
            cliente.request('GET', '/api/cancha')
            respuesta = cliente.getresponse()
            if respuesta.status == 200 and respuesta.read(128) == b'{"app": "Cancha Lab"}':
                webbrowser.open(f'http://127.0.0.1:{args.puerto}/')
                raise SystemExit(0)
        except (OSError, HTTPException):
            pass
        finally:
            cliente.close()
    raiz = base / 'dist'
    gemini = AnalisisGemini(raiz)
    if args.probar_gemini:
        raise SystemExit(probar_gemini(gemini))
    carpeta = Path.home() / 'CanchaLab'
    carpeta.mkdir(exist_ok=True)
    historial = Historial(carpeta / 'cuotas.sqlite3')
    recolector = Recolector(historial)
    handler = partial(CanchaHandler, directory=str(raiz), gemini=gemini, historial=historial)
    try:
        servidor = ThreadingHTTPServer((args.host, args.puerto), handler)
    except OSError:
        if not instalado:
            raise
        ctypes.windll.user32.MessageBoxW(None, 'No se pudo iniciar el servidor local. '
            'Comprueba si el puerto está ocupado.', 'Cancha Lab', 0x10)
        raise SystemExit(1)
    with servidor:
        print(f'Cancha Lab en http://{args.host}:{args.puerto}', flush=True)
        print(f'Historial: {historial.ruta}', flush=True)
        if not args.sin_cuotas:
            recolector.start()
        if args.abrir:
            webbrowser.open(f'http://127.0.0.1:{args.puerto}/')
        try:
            servidor.serve_forever()
        except KeyboardInterrupt:
            pass
        finally:
            recolector.parar.set()
