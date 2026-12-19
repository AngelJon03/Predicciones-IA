"""Prueba de caja negra. Usa únicamente textos y coordenadas publicadas por Android."""
import re
import subprocess
import time
from xml.etree import ElementTree


def adb(*args):
    return subprocess.check_output(['adb', *map(str,args)])


def tocar(texto, archivo, anterior=None):
    """Busca el destino y recupera un toque perdido solo si sigue visible el botón anterior."""
    for intento in range(4):
        time.sleep(2)
        with open(archivo+'.png','wb') as f:
            f.write(adb('exec-out','screencap','-p'))
        # Leer coordenadas después de la captura reduce el intervalo antes de tocar.
        adb('shell','uiautomator','dump','/sdcard/vista.xml')
        xml=adb('exec-out','cat','/sdcard/vista.xml')
        with open(archivo+'.xml','wb') as f:
            f.write(xml)
        repetir=None
        for nodo in ElementTree.fromstring(xml).iter('node'):
            etiqueta=nodo.get('text','').strip().casefold()
            if texto.casefold() not in etiqueta and (not anterior or etiqueta!=anterior.casefold()):
                continue
            x,y,r,b=map(int,re.findall(r'-?\d+',nodo.get('bounds')))
            if r<=x or b<=y or nodo.get('enabled')!='true':
                continue
            if anterior and etiqueta==anterior.casefold() and nodo.get('clickable')=='true':
                repetir=((x+r)//2,(y+b)//2)
            if texto.casefold() not in etiqueta:
                continue
            print('Comprobado',texto,flush=True)
            adb('shell','input','tap',(x+r)//2,(y+b)//2)
            return
        if repetir and intento==1:
            adb('shell','input','tap',*repetir)
    raise RuntimeError('No aparece '+texto)


tocar('Ver pronósticos','portada')
tocar('Simular partido','agenda')
tocar('Analizar partido','simular','Simular partido')
tocar('Análisis de partido','resultado')
