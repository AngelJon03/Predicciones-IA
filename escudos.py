"""Conserva las identidades de los clubes al actualizar el catálogo."""
import json
import struct
import unicodedata
from pathlib import Path
from tempfile import NamedTemporaryFile
from urllib.request import urlopen

COMPETICIONES = {
    'premier': 'eng.1', 'laliga': 'esp.1', 'bundesliga': 'ger.1',
    'seriea': 'ita.1', 'ligue1': 'fra.1', 'brasil': 'bra.1',
    'argentina': 'arg.1', 'eredivisie': 'ned.1', 'primeira': 'por.1', 'liga-mx': 'mex.1', 'mls': 'usa.1',
}


def normalizar(nombre):
    texto = unicodedata.normalize('NFKD', nombre.casefold())
    return ''.join(letra for letra in texto if letra.isalnum())


def actualizar_escudos(liga, anteriores, directorio):
    """Reutiliza los archivos locales y resuelve los clubes nuevos por nombre exacto."""
    asignados = dict(anteriores)
    pendientes = [club for club in liga['equipos']
                  if club not in asignados or not (directorio / asignados[club]).is_file()]
    if pendientes:
        url = f"https://site.api.espn.com/apis/site/v2/sports/soccer/{COMPETICIONES[liga['id']]}/teams?limit=100"
        with urlopen(url, timeout=30) as respuesta:
            fichas = json.load(respuesta)['sports'][0]['leagues'][0]['teams']
        indice = {}
        for ficha in fichas:
            equipo = ficha['team']
            for campo in ('displayName', 'shortDisplayName', 'name', 'abbreviation', 'location'):
                alias = normalizar(equipo.get(campo) or '')
                indice.setdefault(alias, set()).add(equipo['id'])
        for club in pendientes:
            ids = indice.get(normalizar(club), set())
            if len(ids) != 1:
                raise ValueError(f"{liga['nombre']}: revisa el nombre de {club} y asigna su escudo en ligas.json.")
            identificador = next(iter(ids))
            nombre = f'{identificador}.png'
            with urlopen(f'https://a.espncdn.com/i/teamlogos/soccer/500/{nombre}', timeout=30) as respuesta:
                png = respuesta.read()
            if (len(png) < 24 or png[:8] != b'\x89PNG\r\n\x1a\n' or png[12:16] != b'IHDR'
                    or min(struct.unpack('>II', png[16:24])) < 500):
                raise ValueError(f'{club}: se necesita un escudo de al menos 500 px o un vector.')
            directorio.mkdir(exist_ok=True, parents=True)
            with NamedTemporaryFile(dir=directorio, delete=False) as archivo:
                archivo.write(png)
            Path(archivo.name).replace(directorio / nombre)
            asignados[club] = nombre
    liga['escudos'] = asignados
