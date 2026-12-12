"""Resumen local de las observaciones y consulta bajo demanda de la jornada."""
import json
from pathlib import Path
import sqlite3
import subprocess
import sys
from contextlib import closing
from threading import Lock
from time import monotonic

from cuotas_locales import CODIGOS

BASE = Path(__file__).resolve().parent
_lock = Lock()
_cache = {}
_expira = 0


def historial_por_liga(ruta):
    archivo = BASE / 'momios.sql'
    if not archivo.exists():
        archivo = BASE / 'laboratorio/momios.sql'
    sql = archivo.read_text(encoding='utf-8').strip().rstrip(';')
    with closing(sqlite3.connect(ruta, timeout=2)) as db:
        db.execute('PRAGMA query_only=ON')
        filas = db.execute(f"""SELECT liga, count(*), sum(registros), max(ultima_utc),
                              count(once_confirmado_utc) FROM ({sql}) GROUP BY liga""")
        return dict((liga, datos) for liga, *datos in filas)


def jornada():
    global _expira, _cache
    exe = BASE / ('jornada.exe' if sys.platform == 'win32' else 'jornada')
    if not exe.is_file():
        return None
    with _lock:
        if monotonic() >= _expira:
            resultado = subprocess.run(
                [str(exe)], input=json.dumps(CODIGOS), capture_output=True,
                encoding='utf-8', timeout=55, check=True,
                creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0))
            _cache = {}
            for fila in resultado.stdout.splitlines():
                liga, _, texto = fila.partition(': ')
                if liga in CODIGOS:
                    _cache[liga] = 'no verificado' if texto.startswith('no verificado') else texto
            _expira = monotonic() + 60
        return _cache
