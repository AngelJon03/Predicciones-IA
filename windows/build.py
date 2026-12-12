"""Genera Cancha Lab para Windows x64 con NSIS desde una carpeta externa."""
import hashlib
import os
import re
from pathlib import Path
import subprocess
import tempfile
from urllib.request import urlopen
from zipfile import ZipFile

tag = os.environ.get('CANCHA_VERSION', 'v1.7.0')
if not re.fullmatch(r'v[0-9]{1,6}\.[0-9]{1,6}\.[0-9]{1,6}', tag):
    raise SystemExit('Etiqueta no válida')
root = Path(__file__).resolve().parents[1]
zipfile = Path('python-3.13.17-embed-amd64.zip')
if not zipfile.exists():
    with urlopen(f'https://www.python.org/ftp/python/3.13.17/{zipfile}', timeout=90) as response:
        zipfile.write_bytes(response.read())
if hashlib.sha256(zipfile.read_bytes()).hexdigest() != '9e35319bffedab8b36ad44d8f377cb4f1733bcec257a0b6d04d94f01486ddb38':
    raise SystemExit('Archivo de Python no verificado')
with tempfile.TemporaryDirectory() as folder:
    stage = Path(folder)
    with ZipFile(zipfile) as runtime:
        runtime.extractall(stage)
    for name in ('app.py', 'informe_local.py', 'cuotas_locales.py', 'gemini_cancha.py'):
        (stage / name).write_bytes((root / name).read_bytes())
    (stage / 'momios.sql').write_bytes((root / 'laboratorio/momios.sql').read_bytes())
    (stage / 'jornada.exe').write_bytes(Path('jornada.exe').read_bytes())
    (stage / 'version.txt').write_text(tag, encoding='ascii')
    (stage / 'actualizador.py').write_bytes((root / 'windows/actualizador.py').read_bytes())
    files = list(stage.iterdir())
    cleanup = '\n'.join(f'Delete "$INSTDIR\\{p.name}"' for p in files)
    script = (root / 'windows/setup.nsi').read_text()
    script = script.replace('@VERSION@', tag[1:]).replace('@STAGE@', folder).replace('@ROOT@', str(root)).replace('@CLEAN@', cleanup)
    subprocess.run(['makensis', '-V2', '-'], input=script.encode('utf-8-sig'), check=True)
