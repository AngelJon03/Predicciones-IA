"""Empaqueta el catálogo local con JDK 17 y el SDK oficial de Android."""
import os
import shutil
import subprocess
import sys
from pathlib import Path

base = Path(__file__).resolve().parent
sdk = Path(os.environ.get('ANDROID_HOME') or os.environ['ANDROID_SDK_ROOT'])
tools = sdk / 'build-tools' / '36.0.0'
api = sdk / 'platforms' / 'android-36' / 'android.jar'
if not api.exists() or not tools.exists():
    sys.exit('Instala platforms;android-36 y build-tools;36.0.0 en ANDROID_HOME.')
out = base / 'build'
out.mkdir(exist_ok=True)
os.chdir(out)


def run(cmd, *args):
    path = shutil.which(str(cmd)) or shutil.which(str(tools / cmd))
    if not path:
        sys.exit('No se encontró '+cmd)
    subprocess.run([path, *map(str, args)], check=True)


# Solo se recrea el directorio temporal de esta compilación.
import tempfile
with tempfile.TemporaryDirectory(dir=out) as tmp:
    work = Path(tmp)
    web = work / 'assets/web'
    shutil.copytree(base.parent / 'dist',web,ignore=shutil.ignore_patterns('*.project'))
    index = web / 'index.html'
    html = index.read_text(encoding='utf-8')
    html = '\n'.join(line for line in html.splitlines() if 'CanchaLab-Setup-x64.exe' not in line)
    index.write_text(html, encoding='utf-8')
    app = web / 'app.js'
    js = app.read_text(encoding='utf-8')
    js = js.replace("const url=enlaceVista('analisis').href;",
                    "const url='https://cancha-lab.saltycairn33.chatgpt.site/'+enlaceVista('analisis').search;")
    app.write_text(js,encoding='utf-8')
    classes=work/'classes'
    classes.mkdir()
    run('aapt2','compile','--dir',base/'res','-o',work/'resources.zip')
    run('aapt2','link','-I',api,'--manifest',base/'AndroidManifest.xml','-A',work/'assets',
        '-o',work/'app.apk',work/'resources.zip')
    run('javac','-encoding','UTF-8','-source','8','-target','8','-bootclasspath',api,'-d',classes,base/'src/Cancha.java')
    run('jar','cf',work/'clases.jar','-C',classes,'.')
    run('d8','--lib',api,'--min-api','29','--output',work,work/'clases.jar')
    run('jar','uf',work/'app.apk','-C',work,'classes.dex')
    run('zipalign','-f','-p','4',work/'app.apk','sin-firma.apk')
    if os.environ.get('CANCHA_KEYSTORE'):
        run('apksigner','sign','--ks',os.environ['CANCHA_KEYSTORE'],'--ks-key-alias','cancha',
            '--ks-pass','env:CANCHA_PASSWORD','--out','CanchaLab.apk','sin-firma.apk')
        run('apksigner','verify','--verbose','--print-certs','CanchaLab.apk')
