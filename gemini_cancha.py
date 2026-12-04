"""Consulta opcional de Gemini desde el servidor local de Cancha Lab."""
import json
import math
import os
import re
from datetime import datetime, timezone
from pathlib import Path
from threading import Lock
from urllib.error import HTTPError
from urllib.request import Request, urlopen

MODELO = re.compile(r'gemini-[a-z0-9.-]{1,65}\Z')
BASE = 'https://generativelanguage.googleapis.com/v1beta/models/'
MAX_SOLICITUDES = 20


class AnalisisGemini:
    def __init__(self, directorio, enviar=urlopen):
        self.clave = os.environ.get('GEMINI_API_KEY', '').strip()
        self.modelo = os.environ.get('GEMINI_MODEL', 'gemini-3.5-flash-lite').strip()
        self.enviar = enviar
        self.candado = Lock()
        self.dia = None
        self.usos = 0
        self.cache = {}
        self.equipos = {}
        if self.disponible:
            for archivo in ('ligas.json', 'competiciones.json'):
                for liga in json.loads((Path(directorio) / 'data' / archivo).read_text()):
                    self.equipos[liga['id']] = set(liga['equipos'])

    @property
    def disponible(self):
        return bool(self.clave and MODELO.fullmatch(self.modelo))

    def analizar(self, datos):
        if not self.disponible:
            return 503, {'mensaje': 'Gemini está pendiente de configuración.'}
        if not isinstance(datos, dict):
            return 400, {'mensaje': 'Escenario inválido.'}
        liga, local, visita = (datos.get(k) for k in ('liga', 'local', 'visita'))
        if not all(isinstance(x, str) for x in (liga, local, visita)):
            return 400, {'mensaje': 'Cruce inválido.'}
        if local == visita or not {local, visita} <= self.equipos.get(liga, set()):
            return 400, {'mensaje': 'Cruce inválido.'}
        tasas = [datos.get(k) for k in ('golesLocal', 'golesVisita')]
        if not all(type(x) in (float, int) and 0.08 <= x <= 8 for x in tasas):
            return 400, {'mensaje': 'Estimaciones fuera del rango admitido.'}
        h, v = (round(x, 3) for x in tasas)
        clave = (liga, local, visita, h, v)
        dia = datetime.now(timezone.utc).date()
        with self.candado:
            if dia != self.dia:
                self.dia, self.usos = dia, 0
                self.cache.clear()
            if clave in self.cache:
                return 200, self.cache[clave]
            if self.usos >= MAX_SOLICITUDES:
                return 429, {'mensaje': 'Se alcanzó el límite diario de consultas en este servidor.'}
            self.usos += 1

        def distribucion(tasa):
            probabilidades = [math.exp(-tasa)]
            for n in range(1, 32):
                probabilidades.append(probabilidades[-1] * tasa / n)
            return probabilidades

        opciones = sorted(((pl * pv, a, b) for a, pl in enumerate(distribucion(h))
                          for b, pv in enumerate(distribucion(v))), key=lambda x: -x[0])[:3]
        datos_modelo = [{'indice': i, 'marcador': f'{a}–{b}', 'probabilidad': round(p * 100, 2)}
                        for i, (p, a, b) in enumerate(opciones)]
        texto = (
            'Comenta en español el escenario de fútbol a 90 minutos en hasta 35 palabras. '
            'Elige un solo índice de las tres opciones del modelo Poisson y explica por qué encaja '
            'con la relación entre las dos tasas de gol. El marcador de índice 0 es el más probable. '
            'No afirmes que un resultado es seguro. Usa solo los datos recibidos y no añadas hechos, '
            'estadísticas, probabilidades ni nombres de jugadores. Datos del escenario: '
            + json.dumps({'local': local, 'visita': visita, 'tasas': [h, v], 'opciones': datos_modelo}, ensure_ascii=False)
        )
        carga = {
            'contents': [{'parts': [{'text': texto}]}],
            'generationConfig': {
                'maxOutputTokens': 300,
                'responseMimeType': 'application/json',
                'responseSchema': {'type': 'OBJECT', 'required': ['indice', 'comentario'], 'properties': {
                    'indice': {'type': 'INTEGER', 'minimum': 0, 'maximum': 2},
                    'comentario': {'type': 'STRING'}
                }}
            }
        }
        solicitud = Request(BASE + self.modelo + ':generateContent', data=json.dumps(carga).encode(),
                            headers={'Content-Type': 'application/json', 'x-goog-api-key': self.clave})
        try:
            with self.enviar(solicitud, timeout=15) as respuesta:
                resultado = json.load(respuesta)
            partes = resultado['candidates'][0]['content']['parts']
            opinion = json.loads(''.join(p.get('text', '') for p in partes if not p.get('thought')))
            indice, comentario = opinion['indice'], opinion['comentario']
            if type(indice) is not int or not 0 <= indice < len(opciones) or not isinstance(comentario, str):
                raise ValueError('Respuesta sin validar')
        except HTTPError as error:
            if error.code == 429:
                return 429, {'mensaje': 'Gemini alcanzó su cuota. Conservamos el pronóstico del modelo.'}
            if error.code in (401, 403, 404):
                return 503, {'mensaje': 'La cuenta de Gemini no autorizó este modelo. Revisa la clave y GEMINI_MODEL.'}
            return 502, {'mensaje': 'Gemini no respondió correctamente.'}
        except (OSError, ValueError, KeyError, TypeError, IndexError):
            return 502, {'mensaje': 'Gemini no devolvió un análisis válido.'}
        dato = {**datos_modelo[indice], 'comentario': comentario.strip()[:420], 'modelo': self.modelo}
        with self.candado:
            if dia == self.dia:
                self.cache[clave] = dato
        return 200, dato
