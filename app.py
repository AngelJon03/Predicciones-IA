"""Abre Cancha Lab en el puerto 8080. Usa Ctrl+C para salir."""
import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--host', default='127.0.0.1')
    parser.add_argument('--puerto', type=int, default=8080)
    args = parser.parse_args()
    raiz = Path(__file__).resolve().parent / 'dist'
    handler = partial(SimpleHTTPRequestHandler, directory=str(raiz))
    with ThreadingHTTPServer((args.host, args.puerto), handler) as servidor:
        print(f'Cancha Lab en http://{args.host}:{args.puerto}', flush=True)
        try:
            servidor.serve_forever()
        except KeyboardInterrupt:
            pass
