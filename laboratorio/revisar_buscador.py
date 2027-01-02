"""Prueba opcional de navegador. Ejecuta desde la raíz con Python y Playwright."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from shutil import which
from threading import Thread

from playwright.sync_api import sync_playwright


def comprobar(pagina, url):
    """Prueba el catálogo local con la red externa bloqueada y comprueba foco y anchura."""
    errores = []
    pagina.on('pageerror', lambda error: errores.append(str(error)))
    pagina.route('https://**', lambda ruta: ruta.abort())
    pagina.goto(url, wait_until='domcontentloaded')
    pagina.wait_for_selector('#loading[hidden]', state='attached')
    pagina.keyboard.press('/')
    consulta = pagina.locator('#consultaClub')
    consulta.fill('america femenil')
    assert 'América' in pagina.inner_text('#resultadosBusqueda')
    consulta.fill('a')
    pagina.locator('.mas-clubes').click()
    assert pagina.evaluate('document.activeElement===document.querySelector("#resultadosBusqueda").children[30]')
    pagina.keyboard.press('Home')
    assert pagina.evaluate('document.activeElement.id') == 'consultaClub'
    consulta.fill('zzzxzzz')
    assert pagina.locator('#resultadosBusqueda button').count() == 0
    consulta.fill('chivas')
    pagina.keyboard.press('ArrowDown')
    pagina.keyboard.press('ArrowUp')
    assert pagina.evaluate('document.activeElement.id') == 'consultaClub'
    consulta.fill('')
    for ancho in (320, 390, 820, 1200):
        pagina.set_viewport_size({'width': ancho, 'height': 800})
        pagina.wait_for_function('ancho => innerWidth === ancho', arg=ancho)
        assert pagina.locator('#modal').evaluate('e=>e.scrollWidth<=e.clientWidth'), ancho
    pagina.keyboard.press('Escape')
    pagina.wait_for_function('document.activeElement.id==="buscarGlobal"')
    # Reutilizar la sesión sin depender de ESPN ni de una fecha concreta.
    pagina.locator('#inicioElegir').click()
    pagina.locator('#manualPr').click()
    pagina.locator('#matchForm button[type=submit]').click()
    pagina.locator('#picks li').first.wait_for()
    for selector in ('.forma-sede', '.rangos-goles', '.ejemplos-picks'):
        resumen = pagina.locator(selector+' summary')
        resumen.focus()
        resumen.press('Enter')
        assert pagina.locator(selector).evaluate('n=>n.open')
    for ancho in (320, 390, 768, 1280):
        pagina.set_viewport_size({'width': ancho, 'height': 800})
        assert pagina.evaluate('document.documentElement.scrollWidth<=innerWidth'), ancho
    for fila in pagina.locator('.rangos-goles section div').all():
        assert fila.evaluate('n=>Array.from(n.querySelectorAll("b")).reduce((a,b)=>a+parseInt(b.textContent),0)') == 100
    assert not errores, errores


def main():
    """Sirve únicamente dist en un puerto efímero local y cierra los recursos al terminar."""
    raiz = Path(__file__).resolve().parents[1] / 'dist'
    servidor = partial(SimpleHTTPRequestHandler, directory=str(raiz))
    with ThreadingHTTPServer(('127.0.0.1', 0), servidor) as http, sync_playwright() as navegador:
        Thread(target=http.serve_forever, daemon=True).start()
        try:
            with navegador.chromium.launch(executable_path=which('chromium')) as browser:
                comprobar(browser.new_page(), f'http://127.0.0.1:{http.server_port}/')
        finally:
            http.shutdown()
    print('Búsqueda, picks, teclado y cuatro anchos verificados.')


if __name__ == '__main__':
    main()
