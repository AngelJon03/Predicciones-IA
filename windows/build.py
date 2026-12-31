"""Empaqueta el cliente de escritorio en un runner de Windows x64."""
from pathlib import Path
import os
import re
import shutil
import subprocess
import sys

root = Path(__file__).resolve().parents[1]
os.chdir(root)
tag = os.environ['CANCHA_VERSION']
if not re.fullmatch(r'v[0-9]+\.[0-9]+\.[0-9]+',tag):
    raise ValueError(tag)
out = root/'build/native'
subprocess.run([sys.executable,'-m','PyInstaller','--noconfirm','--windowed','--onedir',
    '--distpath',out,'--paths',root,'--name','CanchaLab','--icon','windows/CanchaLab.ico',
    '--hidden-import','PIL.WebPImagePlugin','windows/escritorio.py'],check=True)
stage = out/'CanchaLab'
dest = stage/'_internal'
for folder in ('data','modelo','assets/escudos/mini','assets/ligas','assets/flags'):
    shutil.copytree(root/'dist'/folder,dest/'dist'/folder)
for file in (root/'dist/assets').iterdir():
    if file.suffix in ('.ttf','.txt') or file.name in ('estadio.webp','marca.png'):
        shutil.copy(file,dest/'dist/assets')
(dest/'dist/package.json').write_text('{"type":"module"}')
visited = set()
def copiar(path):
    path = path.resolve()
    if path in visited:
        return
    visited.add(path)
    target = dest/path.relative_to(root)
    target.parent.mkdir(exist_ok=True,parents=True)
    shutil.copyfile(path,target)
    for rel in re.findall(r"""(?:from\s*|import\s*)['"](\.[^'"]+\.js)['"]""",path.read_text('utf8')):
        copiar(path.parent/rel)
copiar(root/'windows/motor.mjs')
shutil.copy('windows/CanchaLab.ico',dest/'windows')
node = Path(shutil.which('node.exe'))
shutil.copy(node,dest)
shutil.copy(node.parent/'LICENSE',dest/'NODE-LICENSE.txt')
shutil.copy(Path(sys.base_prefix)/'LICENSE.txt',dest/'PYTHON-LICENSE.txt')
(dest/'version.txt').write_text(tag)
script = (root/'windows/setup.nsi').read_text('utf8').replace('@ROOT@',str(root)).replace('@STAGE@',str(stage)).replace('@VERSION@',tag)
(out/'setup.nsi').write_text(script,'utf-8-sig')
subprocess.run([Path(os.environ['ProgramFiles(x86)'])/'NSIS/makensis.exe','/V2',out/'setup.nsi'],check=True)
shutil.copy(out/'CanchaLab-Setup-x64.exe',root)
