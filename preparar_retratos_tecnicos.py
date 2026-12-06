"""Prepara miniaturas locales a partir de los retratos identificados en las fichas."""
import hashlib
import json
from concurrent.futures import ThreadPoolExecutor
from io import BytesIO
from pathlib import Path
from urllib.parse import urlsplit
from urllib.request import Request, urlopen

from PIL import Image, ImageOps

DIST = Path(__file__).resolve().parent / 'dist'
DESTINO = DIST / 'assets' / 'tecnicos'
CATALOGO = DIST / 'data' / 'tecnicos-jornada.json'


def preparar(url):
    if urlsplit(url).scheme != 'https':
        return None
    nombre = hashlib.sha256(url.encode()).hexdigest()[:24] + '.webp'
    ruta = DESTINO / nombre
    if not ruta.exists():
        try:
            with urlopen(Request(url, headers={'User-Agent': 'Mozilla/5.0'}), timeout=12) as respuesta:
                datos = respuesta.read(8_000_001)
            if len(datos) > 8_000_000:
                return None
            with Image.open(BytesIO(datos)) as foto:
                if min(foto.size) < 32:
                    return None
                imagen = ImageOps.exif_transpose(foto).convert('RGBA')
                imagen.thumbnail((160, 160), Image.Resampling.LANCZOS)
                memoria = BytesIO()
                imagen.save(memoria, 'WEBP', quality=88)
                temporal = ruta.with_suffix('.tmp')
                temporal.write_bytes(memoria.getvalue())
                temporal.replace(ruta)
        except (OSError, ValueError):
            return None
    return str(ruta.relative_to(DIST))


if __name__ == '__main__':
    DESTINO.mkdir(parents=True, exist_ok=True)
    fichas = json.loads(CATALOGO.read_text())
    personas = [dt for partido in fichas.values() for dt in partido.values() if dt.get('retrato','').startswith('https://')]
    urls = sorted({dt['retrato'] for dt in personas})
    with ThreadPoolExecutor(8) as pool:
        locales = dict(zip(urls, pool.map(preparar, urls)))
    for persona in personas:
        if ruta := locales[persona['retrato']]:
            persona['retratoLocal'] = ruta
    temporal = CATALOGO.with_suffix('.tmp')
    temporal.write_text(json.dumps(fichas, ensure_ascii=False, separators=(',', ':'))+'\n')
    temporal.replace(CATALOGO)
    print(sum(bool(v) for v in locales.values()), 'retratos locales de', len(urls))
