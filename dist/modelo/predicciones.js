// Transcrypt'ed from Python, 2026-11-30 02:13:45
import {AssertionError, AttributeError, BaseException, DeprecationWarning, Exception, IndexError, IterableError, KeyError, NotImplementedError, RuntimeWarning, StopIteration, UserWarning, ValueError, Warning, __JsIterator__, __PyIterator__, __Terminal__, __add__, __and__, __call__, __class__, __envir__, __eq__, __floordiv__, __ge__, __get__, __getcm__, __getitem__, __getslice__, __getsm__, __gt__, __i__, __iadd__, __iand__, __idiv__, __ijsmod__, __ilshift__, __imatmul__, __imod__, __imul__, __in__, __init__, __ior__, __ipow__, __irshift__, __isub__, __ixor__, __jsUsePyNext__, __jsmod__, __k__, __kwargtrans__, __le__, __lshift__, __lt__, __matmul__, __mergefields__, __mergekwargtrans__, __mod__, __mul__, __ne__, __neg__, __nest__, __or__, __pow__, __pragma__, __pyUseJsNext__, __rshift__, __setitem__, __setproperty__, __setslice__, __sort__, __specialattrib__, __sub__, __super__, __t__, __terminal__, __truediv__, __withblock__, __xor__, _sort, abs, all, any, assert, bin, bool, bytearray, bytes, callable, chr, delattr, dict, dir, divmod, filter, float, getattr, hasattr, hex, input, int, isinstance, issubclass, len, list, map, max, min, object, oct, ord, pow, print, property, py_TypeError, py_enumerate, py_iter, py_metatype, py_next, py_reversed, py_typeof, range, repr, round, set, setattr, sorted, str, sum, tuple, zip} from './org.transcrypt.__runtime__.js';
var __name__ = '__main__';
export var tasa_goles = function (favor, contra_rival, forma, ventaja, plantilla, ritmo, historial) {
	var ataque = (favor + contra_rival) / 2;
	var estado = 1 + 0.12 * forma;
	return max (0.08, min (8, ((((ataque * estado) * ventaja) * plantilla) * ritmo) * historial));
};
export var reparto = function (tasa) {
	var pesos = [1.0];
	for (var goles = 1; goles < 32; goles++) {
		pesos.append ((pesos [goles - 1] * tasa) / goles);
	}
	var total = sum (pesos);
	return (function () {
		var __accu0__ = [];
		for (var p of pesos) {
			__accu0__.append (p / total);
		}
		return __accu0__;
	}) ();
};
export var analizar = function (local, visita, cara_a_cara, neutral) {
	if (typeof neutral == 'undefined' || (neutral != null && neutral.hasOwnProperty ("__kwargtrans__"))) {;
		var neutral = false;
	};
	var referencia = 1.35;
	var promedio = function (equipo, indice) {
		return (equipo [indice] + 3 * referencia) / (equipo [0] + 3);
	};
	var __left0__ = cara_a_cara;
	var v = __left0__ [0];
	var e = __left0__ [1];
	var d = __left0__ [2];
	var sesgo = (0.08 * (v - d)) / (((v + e) + d) + 5);
	var gl = tasa_goles (promedio (local, 1), promedio (visita, 2), local [3], (neutral ? 1 : 1.05), local [4], local [5], 1 + sesgo);
	var gv = tasa_goles (promedio (visita, 1), promedio (local, 2), visita [3], (neutral ? 1 : 0.95), visita [4], visita [5], 1 - sesgo);
	return desde_tasas (gl, gv);
};
export var desde_tasas = function (gl, gv) {
	var __left0__ = tuple ([reparto (gl), reparto (gv)]);
	var pl = __left0__ [0];
	var pv = __left0__ [1];
	var resultados = [0.0, 0.0, 0.0];
	var __left0__ = tuple ([-(1), 0, 0]);
	var maxima = __left0__ [0];
	var mejor_l = __left0__ [1];
	var mejor_v = __left0__ [2];
	var __left0__ = tuple ([0.0, 0.0]);
	var mas_de_dos = __left0__ [0];
	var ambos = __left0__ [1];
	for (var i = 0; i < len (pl); i++) {
		for (var j = 0; j < len (pv); j++) {
			var peso = pl [i] * pv [j];
			if (i + j > 2) {
				mas_de_dos += peso;
			}
			if (i > 0 && j > 0) {
				ambos += peso;
			}
			var resultado = (i > j ? 0 : (i == j ? 1 : 2));
			resultados [resultado] += peso;
			if (peso > maxima) {
				var __left0__ = tuple ([peso, i, j]);
				var maxima = __left0__ [0];
				var mejor_l = __left0__ [1];
				var mejor_v = __left0__ [2];
			}
		}
	}
	resultados.extend ([gl, gv, mejor_l, mejor_v, mas_de_dos, ambos]);
	return resultados;
};

//# sourceMappingURL=predicciones.map