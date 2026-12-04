import io
import json
import os
import unittest
from pathlib import Path
from unittest.mock import patch
from urllib.error import HTTPError

from gemini_cancha import AnalisisGemini


class PruebasGemini(unittest.TestCase):
    datos = {'liga': 'premier', 'local': 'Arsenal', 'visita': 'Chelsea', 'golesLocal': 1.7, 'golesVisita': 1.1}
    dist = Path(__file__).resolve().parents[1] / 'dist'

    def test_sin_configuracion_responde_sin_pedir_datos(self):
        with patch.dict(os.environ, {'GEMINI_API_KEY': ''}):
            motor = AnalisisGemini(self.dist, enviar=lambda *_: self.fail('No debe llamar a Gemini'))
        self.assertFalse(motor.disponible)
        self.assertEqual(motor.analizar(self.datos)[0], 503)

    def test_valida_respuesta_y_reutiliza_analisis(self):
        llamadas = []
        def simular(solicitud, timeout):
            llamadas.append(solicitud)
            result = {'candidates': [{'content': {'parts': [{'text': '{"indice":0,"comentario":"Las tasas son cercanas."}'}]}}]}
            return io.BytesIO(json.dumps(result).encode())
        with patch.dict(os.environ, {'GEMINI_API_KEY': 'prueba-ficticia', 'GEMINI_MODEL': 'gemini-3.5-flash-lite'}):
            motor = AnalisisGemini(self.dist, enviar=simular)
        codigo, datos = motor.analizar(self.datos)
        self.assertEqual(codigo, 200)
        self.assertEqual(datos['marcador'], '1–1')
        self.assertGreater(datos['probabilidad'], 0)
        self.assertEqual(motor.analizar(self.datos), (codigo, datos))
        self.assertEqual(len(llamadas), 1)
        self.assertNotIn('prueba-ficticia', llamadas[0].full_url)
        self.assertEqual(motor.analizar({**self.datos, 'golesLocal': float('nan')})[0], 400)

    def test_maneja_cuota_sin_alterar_los_calculos(self):
        def sin_cuota(solicitud, timeout):
            raise HTTPError(solicitud.full_url, 429, 'quota', {}, None)
        with patch.dict(os.environ, {'GEMINI_API_KEY': 'prueba-ficticia'}):
            motor = AnalisisGemini(self.dist, enviar=sin_cuota)
        self.assertEqual(motor.analizar(self.datos)[0], 429)
