import hashlib
from io import BytesIO
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import Mock, patch
import json

from windows import actualizador as a

DATOS = b'instalador de prueba'
HASH = hashlib.sha256(DATOS).hexdigest()


def release(tag='v1.10.0'):
    return {'tag_name': tag, 'assets': [{
        'name': a.ARCHIVO, 'size': len(DATOS), 'state': 'uploaded',
        'browser_download_url': f'https://github.com/{a.REPO}/releases/download/{tag}/{a.ARCHIVO}',
        'digest': 'sha256:' + HASH,
    }]}


class Actualizador(unittest.TestCase):
    def test_reintenta_transporte_sin_omitir_actualizacion(self):
        for fallo in (TimeoutError(), a.URLError(ConnectionResetError()),
                      a.HTTPError(a.API, 503, 'Temporal', {}, None)):
            datos = BytesIO(json.dumps(release('v5.10.0')).encode())
            with patch.object(a, 'abrir', side_effect=[fallo, datos]) as abrir, patch.object(a, 'sleep'):
                self.assertEqual(a.consultar('v5.9.0')[0], 'v5.10.0')
                self.assertEqual(abrir.call_count, 2)

    def test_reintentos_acotados_y_fallo_cerrado(self):
        for fallo, llamadas in [(TimeoutError(), 2), (ValueError(), 1),
                                (a.HTTPError(a.API, 403, 'Denegado', {}, None), 1)]:
            with patch.object(a, 'abrir', side_effect=fallo) as abrir, patch.object(a, 'sleep'):
                with self.assertRaises(type(fallo)):
                    a.consultar('v5.12.0')
                self.assertEqual(abrir.call_count, llamadas)

    def test_salto_directo_y_orden_numerico(self):
        for instalada in ['v1.0.0', 'v1.6.0', 'v1.9.9']:
            self.assertEqual(a.candidato(release(), instalada)[0], 'v1.10.0')
        for instalada in ['v1.10.0', 'v2.0.0']:
            self.assertIsNone(a.candidato(release(), instalada))

    def test_no_beta_borrador_o_enlace_ajeno(self):
        for clave in ('draft', 'prerelease'):
            self.assertIsNone(a.candidato({**release(), clave: True}, 'v1.6.0'))
        otro = release()
        otro['assets'][0]['browser_download_url'] = 'https://example.org/instalador.exe'
        self.assertIsNone(a.candidato(otro, 'v1.6.0'))
        self.assertIsNone(a.candidato({**release(), 'assets': []}, 'v1.6.0'))

    def test_sin_red_cancelar_bloquea(self):
        with patch.object(a, 'consultar', side_effect=TimeoutError), patch.object(a, 'aviso', return_value=2):
            self.assertFalse(a.permitir_inicio('v1.7.0', Mock()))

    def test_reintentar_y_abrir_solo_al_verificar(self):
        detener = Mock()
        with patch.object(a, 'consultar', side_effect=[TimeoutError(), None]), patch.object(a, 'aviso', return_value=4):
            self.assertTrue(a.permitir_inicio('v1.7.0', detener))
            detener.assert_not_called()

    def test_instalador_ausente_no_equivale_a_version_vigente(self):
        for tag, esperado in [('v1.7.0', True), ('v1.8.0', False)]:
            datos = {**release(tag), 'assets': []}
            with patch.object(a, 'abrir', return_value=BytesIO(json.dumps(datos).encode())), patch.object(a, 'aviso', return_value=2):
                self.assertEqual(a.permitir_inicio('v1.7.0', Mock()), esperado)

    def test_cancelar_no_descarga_ni_permite_reutilizar_servidor(self):
        detener = Mock()
        with patch.object(a, 'consultar', return_value=a.candidato(release(), 'v1.7.0')), \
             patch.object(a, 'aviso', return_value=2), patch.object(a, 'descargar') as descargar:
            self.assertFalse(a.permitir_inicio('v1.7.0', detener))
            detener.assert_called_once()
            descargar.assert_not_called()

    def test_solo_ejecuta_si_hash_y_longitud_coinciden(self):
        for datos in (DATOS, DATOS[:-1], DATOS+b'!', b'X'+DATOS[1:]):
            with TemporaryDirectory() as carpeta, patch.object(a, 'descarga_con_ventana', a.descargar), \
                 patch.object(a, 'comprobar', return_value=a.candidato(release(), 'v1.7.0')), \
                 patch.object(a, 'aviso', return_value=1), patch.object(a, 'abrir', return_value=BytesIO(datos)), \
                 patch.object(a.tempfile, 'mkdtemp', return_value=carpeta), patch.object(a.subprocess, 'Popen') as iniciar:
                self.assertFalse(a.permitir_inicio('v1.7.0', Mock()))
                self.assertEqual(iniciar.call_count, int(datos == DATOS))

    def test_lista_de_hashes_si_api_no_publica_digest(self):
        datos = release()
        datos['assets'][0]['digest'] = None
        self.assertIsNone(a.candidato(datos, 'v1.6.0'))
        datos['assets'].append({'state': 'uploaded', 'name': 'SHA256SUMS.txt'})
        lista = f'{HASH}  {a.ARCHIVO}\n'.encode()
        with TemporaryDirectory() as carpeta, patch.object(a,'abrir',side_effect=[BytesIO(lista), BytesIO(DATOS)]):
            exe = a.descargar(a.candidato(datos, 'v1.6.0'), Path(carpeta))
            self.assertEqual(exe.read_bytes(), DATOS)
