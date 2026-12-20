import tempfile
import unittest
from pathlib import Path

from cuotas_locales import Historial, compactar


class PruebasHistorial(unittest.TestCase):
    def test_reinicio_duplicados_y_confirmacion(self):
        with tempfile.TemporaryDirectory() as carpeta:
            ruta = Path(carpeta) / 'prueba.sqlite3'
            historial = Historial(ruta)
            cuotas = compactar([{'provider': {'name': 'Casa'}, 'link': {}, 'overOdds': -120}])
            self.assertNotIn('link', cuotas[0])
            for hora, confirmado in [(1, False), (2, False), (3, True), (4, False)]:
                historial.registrar('premier', '123', hora, cuotas, confirmado)
            historial = Historial(ruta)
            historial.registrar('premier', '123', 5, [{'overOdds': 150}], False)
            datos = historial.leer('premier', '123')
            self.assertEqual([d['hora'] for d in datos], [1, 3, 5])
            self.assertTrue(datos[-1]['confirmado'])
            self.assertEqual(historial.leer('laliga', '123'), [])

class PruebasFiltro(unittest.TestCase):
    def test_casa_y_json_validos(self):
        self.assertEqual(compactar([{'provider':1},{'provider':{'name':' '}}]), [])
        datos = compactar([{'provider':{'name':'Ejemplo'},'overOdds':float('nan')}])
        self.assertIsNone(datos[0]['overOdds'])
