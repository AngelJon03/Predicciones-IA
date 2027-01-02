"""Ensayo exclusivo del emulador CI. Instala una base efímera y actualiza al APK de prueba."""
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import tempfile
import time
from xml.etree import ElementTree

sdk = Path(os.environ['ANDROID_HOME'])
tools = sdk / 'build-tools/36.0.0'
api = sdk / 'platforms/android-36/android.jar'
paquete = 'com.angeljon03.canchalab'
base = Path(__file__).resolve().parent


def ejecutar(*args):
    """Ejecuta SDK o ADB y falla ante códigos de salida inesperados."""
    return subprocess.check_output(list(map(str, args)), text=True)


def pulsar(opciones):
    """Solo pulsa los botones indicados en la app o en el instalador del emulador."""
    xml = ""
    for _ in range(15):
        time.sleep(1)
        if 'ERROR' in ejecutar('adb','shell','uiautomator','dump','/sdcard/actualizar.xml'):
            continue
        xml = ejecutar('adb','exec-out','cat','/sdcard/actualizar.xml')
        for nodo in ElementTree.fromstring(xml).iter('node'):
            if nodo.get('package') not in (paquete,'com.android.packageinstaller','com.google.android.packageinstaller'):
                continue
            if nodo.get('enabled')!='true' or nodo.get('text','').strip().lower() not in opciones:
                continue
            x,y,r,b=map(int,re.findall(r'-?\d+',nodo.get('bounds')))
            ejecutar('adb','shell','input','tap',(x+r)//2,(y+b)//2)
            return
    raise RuntimeError('No apareció la confirmación del emulador '+xml[:3500])


def construir(t):
    """Compila solo una base de prueba con el transporte sustituido por dos recursos locales."""
    assets=t/'assets'
    assets.mkdir()
    destino=assets/'destino.apk'
    shutil.copyfile('prueba.apk',destino)
    manifest=(base/'AndroidManifest.xml').read_text()
    version=re.search(r'versionName="([^"]+)"',manifest)[1]
    tag='v'+version
    url='https://github.com/AngelJon03/Predicciones-IA/releases/download/'+tag+'/CanchaLab.apk'
    archivo=dict(name='CanchaLab.apk',browser_download_url=url,state='uploaded',size=destino.stat().st_size,
                 digest='sha256:'+hashlib.sha256(destino.read_bytes()).hexdigest())
    (assets/'ofertas.json').write_text(json.dumps([dict(tag_name=tag,assets=[archivo])]))
    # Sin widgets ni recursos gráficos. El paquete de producción no incluye estos cambios.
    manifest=re.sub(r'versionCode="\d+"','versionCode="1"',manifest).replace(version,'0.0.1')
    manifest=manifest.replace('android:icon="@drawable/icono"','').split('<activity android:name=".ElegirFavorito"')[0]
    (t/'AndroidManifest.xml').write_text(manifest+'</application></manifest>')
    fuente=(base/'src/Actualizacion.java').read_text()
    inicio=fuente.index('        URL url=new URL(origen);')
    fin=fuente.index('\n    }',inicio)
    (t/'Actualizacion.java').write_text(fuente[:inicio]+'''
        return app.getAssets().open(origen.endsWith(".apk")?"destino.apk":"ofertas.json");'''+fuente[fin:])
    cancha=(base/'src/Cancha.java').read_text().replace('web.loadUrl(HOME);',
        'try {new java.io.File(getExternalFilesDir(null),"marca.txt").createNewFile();} catch(Exception e){throw new RuntimeException(e);}')
    (t/'Cancha.java').write_text(cancha)
    ejecutar('javac','-source','8','-target','8','-classpath',api,'-d',t,t/'Cancha.java',t/'Actualizacion.java')
    ejecutar(tools/'d8','--lib',api,'--min-api','29','--output',t,*t.rglob('*.class'))
    ejecutar(tools/'aapt2','link','-I',api,'--manifest',t/'AndroidManifest.xml','-A',assets,'-o',t/'base.apk')
    ejecutar('jar','uf',t/'base.apk','-C',t,'classes.dex')
    ejecutar(tools/'zipalign','-f','4',t/'base.apk',t/'alineada.apk')
    ejecutar(tools/'apksigner','sign','--ks','prueba.p12','--ks-pass','pass:android','--out',t/'inicio.apk',t/'alineada.apk')
    return version


if __name__=='__main__':
    # El ejecutor temporal crea un emulador vacío y una clave nueva por ejecución.
    assert os.getenv('GITHUB_ACTIONS')=='true' and ejecutar('adb','get-serialno').strip().startswith('emulator-')
    with tempfile.TemporaryDirectory() as ruta:
        t=Path(ruta)
        version=construir(t)
        ejecutar('adb','install',t/'inicio.apk')
        ejecutar('adb','shell','appops','set',paquete,'REQUEST_INSTALL_PACKAGES','allow')
        ejecutar('adb','shell','am','start','-W','-n',paquete+'/.Cancha')
        pulsar({'actualizar'})
        pulsar({'update','install','actualizar','instalar'})
        for _ in range(45):
            time.sleep(1)
            if 'versionName='+version in ejecutar('adb','shell','dumpsys','package',paquete):
                break
        else:
            raise RuntimeError('No se completó la actualización')
        ejecutar('adb','shell','test','-f','/sdcard/Android/data/'+paquete+'/files/marca.txt')
        print('Actualización interna verificada en Android',version)
