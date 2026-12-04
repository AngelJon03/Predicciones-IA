"""Abre Cancha Lab en el puerto 8080. Usa Ctrl+C para salir."""
import argparse
import json
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

from gemini_cancha import AnalisisGemini


class CanchaHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, gemini, **kwargs):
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
        if self.path == '/api/gemini/estado':
            self.responder(200, {'disponible': self.gemini.disponible})
        else:
            super().do_GET()

    def do_POST(self):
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


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--host', default='127.0.0.1')
    parser.add_argument('--puerto', type=int, default=8080)
    args = parser.parse_args()
    raiz = Path(__file__).resolve().parent / 'dist'
    handler = partial(CanchaHandler, directory=str(raiz), gemini=AnalisisGemini(raiz))
    with ThreadingHTTPServer((args.host, args.puerto), handler) as servidor:
        print(f'Cancha Lab en http://{args.host}:{args.puerto}', flush=True)
        try:
            servidor.serve_forever()
        except KeyboardInterrupt:
            pass
