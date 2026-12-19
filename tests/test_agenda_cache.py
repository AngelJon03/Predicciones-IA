from unittest import TestCase
from unittest.mock import patch
from windows import escritorio as app


class AgendaCache(TestCase):
    def test_prioridad(self):
        self.assertEqual(app.vigencia_mes([], 0), 180)
        evento = {'date':'1970-01-01T00:01:00Z','status':{'type':{'state':'pre'}}}
        self.assertEqual(app.vigencia_mes([evento], 0), 0)
        self.assertEqual(app.vigencia_mes([evento], 1200), 60)

    def test_recarga_y_fallos(self):
        cache={}
        def consulta(url):
            return {'events':[{'status':{'type':{'state':'in'}}}]} if url.startswith('eng.1/') else {'events':[]}
        with patch.object(app,'motor',return_value=[]), patch.object(app,'consultar',side_effect=consulta) as red:
            app.agenda(cache=cache)
            n=red.call_count
            red.reset_mock()
            app.agenda(cache=cache)
            self.assertGreater(red.call_count,0)
            self.assertEqual(red.call_count*len(app.LIGAS),n)
            red.reset_mock()
            app.agenda(cache=cache,forzar=True)
            self.assertEqual(red.call_count,n)
            red.side_effect=ConnectionError()
            with self.assertRaises(ConnectionError):
                app.agenda(cache=cache,forzar=True)
            red.side_effect=consulta
            red.reset_mock()
            app.agenda(cache=cache)
            self.assertGreaterEqual(red.call_count,len(app.LIGAS))
