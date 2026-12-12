"""Comprueba el informe SQL sobre una base temporal, sin abrir la de usuario."""
from pathlib import Path
import sqlite3
import tempfile

from cuotas_locales import Historial

with tempfile.TemporaryDirectory() as carpeta:
    ruta = Path(carpeta) / 'prueba.sqlite3'
    historial = Historial(ruta)
    for instante, confirmado in [(1000, False), (2000, False), (3000, True)]:
        historial.registrar('liga-mx', '42', instante, {}, confirmado)
    with sqlite3.connect(ruta) as db:
        sql = Path(__file__).with_name('momios.sql').read_text()
        filas = db.execute(sql).fetchall()
        assert filas == [('liga-mx','42',2,'1970-01-01 00:00:01',
                          '1970-01-01 00:00:03','1970-01-01 00:00:03')], filas
    db.close()
