"""Desde la raíz, python laboratorio/arbitraje.py genera el índice arbitral sin datos privados."""
from pathlib import Path
import json, csv, subprocess, concurrent.futures, datetime
base=Path('dist/data')
def leer(nombre):
    return json.loads((base/(nombre+'.json')).read_text())
codigos={l['id']:l['codigo'] for archivo in ('competiciones','ligas-nuevas') for l in leer(archivo)}
codigos.update(json.loads(subprocess.check_output(['node','--input-type=module','-e',"import {codigos} from './dist/jornada.js';console.log(JSON.stringify(codigos))"])))
def descargar(url):
    """Descarga una fuente pública con límite de espera."""
    return subprocess.check_output(['curl','--max-time','15','-fsL',url])
def historial(item):
    """Cruza la designación comprobada con la estadística final del mismo evento ESPN."""
    clave,persona=item
    liga,evento=clave.split(':')
    try:
        url=f'https://site.api.espn.com/apis/site/v2/sports/soccer/{codigos[liga]}/summary?event={evento}'
        d=json.loads(descargar(url))
        c=d['header']['competitions'][0]
        if str(c['id'])!=evento or c['status']['type']['name'] not in ('STATUS_FULL_TIME','STATUS_FINAL'):return
        equipos=d['boxscore']['teams']
        if len(equipos)!=2 or {x['team']['id'] for x in equipos}!={x['team']['id'] for x in c['competitors']}:return
        def total(k):
            return sum(int(next(x['displayValue'] for x in t['statistics'] if x['name']==k)) for t in equipos)
        return [liga,c['date'][:10],persona['nombre'],total('yellowCards'),total('redCards'),evento]
    except (ValueError,KeyError,IndexError,TypeError,StopIteration,subprocess.CalledProcessError):
        return
filas=[]
# Premier League 2025/26. Se conserva la abreviatura publicada sin completar nombres.
url='https://www.football-data.co.uk/mmz4281/2526/E0.csv'
for f in csv.DictReader(descargar(url).decode('utf-8-sig').splitlines()):
    if f['Referee']:
        fecha=datetime.datetime.strptime(f['Date'],'%d/%m/%Y').date().isoformat()
        filas.append(['premier',fecha,f['Referee'],int(f['HY'])+int(f['AY']),int(f['HR'])+int(f['AR']),'E0'])
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
    filas.extend(x for x in pool.map(historial,leer('arbitros-jornada').items()) if x)
salida=base/'disciplina.json'
if salida.exists() and len(filas)<len(leer('disciplina')):raise SystemExit('Menor cobertura. Se conserva el índice.')
salida.write_text(json.dumps(filas,ensure_ascii=False,separators=(',',':'))+'\n')
print(len(filas),'finales',len(set(f[0] for f in filas)),'competiciones')
