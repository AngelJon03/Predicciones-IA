"""Genera la barra de la portada desde los archivos de código rastreados por Git."""
from collections import Counter
from pathlib import Path
import subprocess

root = Path(__file__).resolve().parents[1]
lenguajes = {
    '.cpp': ('C++', 'f34b7d'),
    '.kt': ('Kotlin', 'A97BFF'), '.dart': ('Dart', '00B4AB'),
    '.java': ('Java', 'b07219'),
    '.js': ('JavaScript', 'f1e05a'), '.py': ('Python', '3572A5'),
    '.css': ('CSS', '663399'), '.html': ('HTML', 'e34c26'),
    '.ps1': ('PowerShell', '012456'), '.nsi': ('NSIS', 'e3ceab'),
    '.R': ('R', '198CE7'), '.go': ('Go', '00ADD8'),
    '.ts': ('TypeScript', '3178c6'), '.rs': ('Rust', 'dea584'),
    '.sh': ('Shell', '89e051'), '.bat': ('Batch', 'C1F12E'),
    '.sql': ('SQL', 'e38c00')
}
lenguajes['.mjs'] = lenguajes['.js']


def git(*args, data=None):
    return subprocess.check_output(['git', *args], input=data, cwd=root)


def grafica():
    archivos = git('ls-files', '-z')
    attrs = git('check-attr', '-z', '--stdin', 'linguist-generated', data=archivos)
    partes = attrs.decode().split('\0')
    pesos = Counter()
    for nombre, marca in zip(partes[::3], partes[2::3]):
        ruta = root / nombre
        if marca not in ('true','set') and ruta.suffix in lenguajes:
            pesos[lenguajes[ruta.suffix]] += ruta.stat().st_size
    total = sum(pesos.values())
    alto = 66 + 32*((len(pesos)+1)//2)
    svg = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 {alto}" role="img">',
           '<title>Lenguajes por tamaño de código en Cancha Lab</title>',
           '<rect width="100%" height="100%" rx="14" fill="#0d1117"/>',
           '<clipPath id="barra"><rect x="20" y="20" width="460" height="12" rx="6"/></clipPath>',
           '<g font-family="Arial,sans-serif" font-size="16">']
    inicio = 20
    for i, ((nombre, color), tam) in enumerate(pesos.most_common()):
        porcentaje = 100*tam/total
        ancho = 460*tam/total
        x, y = 27 + 239*(i%2), 63 + 32*(i//2)
        etiqueta = f'{porcentaje:.2f}'.replace('.', ',')+' %'
        svg.extend([
            f'<rect clip-path="url(#barra)" x="{inicio:.4f}" y="20" width="{ancho:.4f}" height="12" fill="#{color}"/>',
            f'<circle cx="{x}" cy="{y-5}" r="6" stroke="#ffffff" stroke-opacity=".3" fill="#{color}"/>',
            f'<text x="{x+14}" y="{y}" fill="#f0f6fc" font-weight="bold">{nombre}</text>',
            f'<text x="{x+210}" y="{y}" text-anchor="end" fill="#bac5d1">{etiqueta}</text>'])
        inicio += ancho
    return '\n'.join(svg+['</g></svg>',''])


if __name__ == '__main__':
    (root/'docs/lenguajes.svg').write_text(grafica(), encoding='utf-8')
