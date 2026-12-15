"""Prueba de caja negra. Usa únicamente textos y coordenadas publicadas por Android."""
import re
import subprocess
import time
from xml.etree import ElementTree


def adb(*args):
    return subprocess.check_output(['adb', *map(str,args)])


def tocar(texto, archivo):
    for _ in range(4):
        time.sleep(2)
        adb('shell','uiautomator','dump','/sdcard/vista.xml')
        xml=adb('exec-out','cat','/sdcard/vista.xml')
        with open(archivo+'.png','wb') as f:
            f.write(adb('exec-out','screencap','-p'))
        with open(archivo+'.xml','wb') as f:
            f.write(xml)
        for nodo in ElementTree.fromstring(xml).iter('node'):
            if texto.casefold() not in nodo.get('text','').casefold():
                continue
            x,y,r,b=map(int,re.findall(r'-?\d+',nodo.get('bounds')))
            if r<=x or b<=y or nodo.get('enabled')!='true':
                continue
            print('Comprobado',texto,flush=True)
            adb('shell','input','tap',(x+r)//2,(y+b)//2)
            return
    raise RuntimeError('No aparece '+texto)


tocar('Ver pronósticos','portada')
tocar('Simular partido','agenda')
tocar('Analizar partido','simular')
tocar('Análisis de partido','resultado')
