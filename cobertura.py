"""Auditoría publicable de los primeros equipos, con fuentes por marcador."""
import csv
import io
import json
from datetime import date
from html import escape
from pathlib import Path
from urllib.parse import urlsplit

FUENTES = Path(__file__).resolve().parent / 'fuentes'
DEBUTS = {'22529':2025, '21812':2023, '21300':2022, '20906':2021}
EXPANSION = 'https://www.mlssoccer.com/news/major-league-soccer-announces-new-expansion-timeline-0'
SAN_DIEGO = 'https://www.sandiegofc.com/news/match-recap-san-diego-fc-makes-mls-debut-with-2-0-win-over-defending-mls-champion-la-galaxy'
FD = 'https://www.football-data.co.uk/data.php'
HOSTS = {'www.zerozero.pt':'Zerozero','diadejogo.pt':'Dia de Jogo','es.wikipedia.org':'Wikipedia','github.com':'Archivo de liga y copa','www.sofascore.com':'SofaScore'}

def origen(valor):
    if valor.isdigit():
        return 'ESPN', 'https://www.espn.com.mx/futbol/partido/_/juegoId/'+valor
    if not valor:
        return 'Football-Data', FD
    url = urlsplit(valor)
    if url.scheme != 'https' or url.hostname not in HOSTS:
        raise ValueError(f'Fuente desconocida: {valor}')
    return HOSTS[url.hostname], valor

def cargar_referencias(archivos):
    with (FUENTES/'partidos-verificados.csv').open(encoding='utf-8') as f:
        for r in csv.DictReader(f):
            origen(r['fuente'])
            archivos[r['liga']].agregar([r['fecha'],r['local_id'],r['visita_id'],int(r['gl']),int(r['gv']),r['competicion'],r['fuente'],r['desempate']])

def verificar_carreras(archivo,leer):
    corte=date.fromisoformat(archivo.corte)
    fichas={}
    for club,inicio in DEBUTS.items():
        if club not in archivo.nombres or corte.year<inicio:continue
        encuentros={}
        for anio in range(inicio,corte.year+1):
            filas=leer(club,anio)
            # Para certificar una temporada concluida se exige al menos el
            # calendario regular completo. Los playoffs se contrastan en la fuente.
            liga=[x for x in filas if x[6]=='usa.1' and x[0][:4]==str(anio) and x[0]<=archivo.corte]
            if len({x[7] for x in liga})<34:break
            encuentros.update({x[7]:x for x in filas if x[0]<=archivo.corte})
        else:
            fichas[club]=list(encuentros.values())
    return fichas

def prueba_sofa(fila,referencias):
    dia,h,v,a,b,*_=fila
    for d,x,y,gh,gv,url in referencias:
        # SofaScore puede expresar la fecha en UTC y la ficha del torneo en hora local.
        if [x,y,gh,gv]==[h,v,a,b] and abs((date.fromisoformat(d)-date.fromisoformat(dia)).days)<=1:
            return url
    return ''

def auditar(archivo,par,filas,referencias,carreras):
    ref=referencias.get(archivo.liga['id']+'/'+par,{})
    meta={'ficha':ref.get('pagina',''),'sofa':[prueba_sofa(f,ref.get('juegos',[])) for f in filas]}
    if len(filas)==5:
        meta['estado']='cinco'
        return meta
    meta['estado']='parcial' if filas else 'sin_datos'
    oficiales=[f for f in filas if f[5]!='Amistoso']
    meta['amistosos']=len(filas)-len(oficiales)
    debut=ref.get('primerOficial',{})
    if archivo.corte==debut.get('corte') and len(oficiales)==1 and oficiales[0][0]==debut['fecha']:
        meta.update(estado='insuficientes',primerOficial=debut['fuente'])
        return meta
    for club in sorted(par.split('-'),key=lambda x:DEBUTS.get(x,0),reverse=True):
        if club not in carreras:continue
        ms=[x for x in carreras[club] if set(x[1:3])==set(par.split('-'))]
        if len(ms)!=len(oficiales):continue
        if any(not any(x[1:5]==f[1:5] and abs((date.fromisoformat(x[0])-date.fromisoformat(f[0])).days)<=1 for x in ms) for f in oficiales):continue
        meta.update(estado='insuficientes',club=archivo.nombres[club],desde=DEBUTS[club],clubId=club)
        break
    return meta

def motivo(m):
    if m.get('primerOficial'):
        return 'Un cruce oficial al corte. El club confirmó que fue el primero. Amistosos adicionales: no verificado.'
    if m['estado']=='insuficientes':
        return f"Menos de cinco documentados. Se revisó el calendario oficial de {m['club']} desde su debut en {m['desde']}. Amistosos adicionales: no verificado."
    if m['estado']=='sin_datos':
        return 'No tenemos datos de este cruce. Que nunca se hayan enfrentado queda no verificado.'
    return 'Cobertura parcial. Hay antecedentes confirmados. La existencia de más partidos queda no verificada.'

def link(url,texto):
    return '<a href="'+escape(url,quote=True)+'" target="_blank" rel="noopener noreferrer">'+escape(texto)+'</a>'

def informe(registros,corte):
    if not registros: return {}
    detalle=io.StringIO()
    writer=csv.writer(detalle)
    writer.writerow(['liga','equipo_1','equipo_2','partidos','diagnostico','fecha','local','goles_local','goles_visitante','visitante','competicion','fuente_marcador','verificacion_sofascore','ficha_del_cruce'])
    trs=[]
    for archivo,k,filas,meta in registros:
        l=archivo.liga['nombre'];a,b=[archivo.nombres[i] for i in k.split('-')];razon=motivo(meta);lista=[]
        for i,f in enumerate(filas):
            d,h,v,gh,gv,torneo,src,periodo=f
            prov,url=origen(src);sofa=meta['sofa'][i]
            writer.writerow([l,a,b,len(filas),razon,d,archivo.nombres[h],gh,gv,archivo.nombres[v],torneo,url,sofa or 'no verificado',meta['ficha']])
            sf=link(sofa,'Marcador en SofaScore') if sofa else 'SofaScore: no verificado'
            lista.append('<li><time>'+d+'</time> · '+escape(archivo.nombres[h])+f' <b>{gh}–{gv}</b> '+escape(archivo.nombres[v])+' · '+escape(torneo)+' · '+link(url,prov)+' · '+sf+'</li>')
        if not filas:
            writer.writerow([l,a,b,0,razon,'','','','','','','','no verificado',meta['ficha']])
            lista.append('<li>Partido anterior: no verificado.</li>')
        extras=[]
        if meta['ficha']:extras.append(link(meta['ficha'],'Ficha del cruce en SofaScore'))
        if meta.get('primerOficial'):
            extras.append(link(meta['primerOficial'],'El club confirma el primer encuentro oficial'))
        elif meta['estado']=='insuficientes':
            extras.append(link(SAN_DIEGO if meta['clubId']=='22529' else EXPANSION,'Debut del club'))
            extras.extend(link('https://www.espn.com/soccer/team/results/_/id/'+meta['clubId']+'/season/'+str(anio),str(anio)) for anio in range(meta['desde'],int(corte[:4])+1))
        trs.append('<tr><td>'+escape(l)+'</td><td><details><summary>'+escape(a+' – '+b)+'</summary><ul>'+''.join(lista)+'</ul>'+' · '.join(extras)+'</details></td><td>'+str(len(filas))+'</td><td>'+escape(razon)+'</td></tr>')
    page=f'''<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Cruces con menos de cinco · Cancha Lab</title>
<link rel="stylesheet" href="estilos.css"><style>body{{padding:clamp(12px,4vw,58px);max-width:1200px;margin:auto}}table{{border-collapse:collapse;width:100%}}td,th{{padding:10px;text-align:left;vertical-align:top;border-bottom:1px solid var(--line)}}td details{{margin:0}}summary,a{{cursor:pointer}}a{{color:#ff99a3}}li{{margin:.5em 0}}.scroll{{overflow-x:auto}}@media(max-width:700px){{thead{{display:none}}tr,td{{display:block}}tr{{padding:12px 0;border-bottom:1px solid var(--line)}}td{{border:0;padding:3px 0}}td:nth-child(3):after{{content:" partidos documentados"}}}}</style>
<a href="./">Volver a Cancha Lab</a><h1>Cruces con menos de cinco</h1><p>{len(registros)} parejas al {corte}. Abre un cruce para ver fechas, marcadores y fuentes. Las fechas corresponden al archivo indicado. SofaScore puede mostrar otro día en tu zona horaria.</p>
<p>Incluye partidos oficiales y amistosos documentados de primeros equipos. Cada amistoso lleva esa etiqueta. La ficha general de SofaScore permite explorar un cruce. Un enlace en la fila del marcador indica que contrastamos también los equipos, la fecha y el resultado. «No verificado» significa que la consulta no permitió corroborarlo en esa fuente.</p>
<p><a href="data/h2h/partidos-pendientes.csv" download>Descargar fechas, marcadores y enlaces</a> · <a href="data/h2h/cobertura.csv" download>Descargar cobertura de todos los cruces</a></p>
<label>Buscar equipo o liga <input type="search" id="buscar"></label><div class="scroll"><table><thead><tr><th>Liga</th><th>Cruce y partidos</th><th>Partidos</th><th>Motivo</th></tr></thead><tbody>{''.join(trs)}</tbody></table></div>
<script>const norm=s=>s.normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').toLowerCase();document.getElementById('buscar').oninput=e=>{{for(const r of document.querySelectorAll('tbody tr'))r.hidden=!norm(r.cells[0].textContent+' '+r.querySelector('summary').textContent).includes(norm(e.target.value))}}</script></html>'''
    return {'cruces-pendientes.html':page.encode(),'data/h2h/partidos-pendientes.csv':detalle.getvalue().encode('utf-8-sig')}
