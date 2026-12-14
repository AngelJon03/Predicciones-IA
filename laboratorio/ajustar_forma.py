"""Ajuste Poisson con penalización L2 sobre el pronóstico de referencia."""
import json
import subprocess
from pathlib import Path
import numpy as np
from scipy.optimize import minimize
from scipy.stats import skellam

raiz = Path(__file__).resolve().parents[1]
lineas = subprocess.check_output(['node', 'laboratorio/muestras.mjs'], cwd=raiz, text=True)
datos = [json.loads(x) for x in lineas.splitlines()]
entreno = np.array([d[0] < '2025-01-01' for d in datos])
y = np.array([d[1:3] for d in datos])
base = np.array([d[3:5] for d in datos])
x = np.array([d[5:] for d in datos])


def ajustar(mask, columnas, penalizacion):
    X = x[mask, :, :columnas].reshape(-1, columnas)
    goles = y[mask].ravel()
    medias = base[mask].ravel()

    def objetivo(b):
        delta = X @ b
        mu = medias * np.exp(delta)
        return (mu.sum() - goles @ delta + penalizacion * (b @ b) / 2,
                X.T @ (mu - goles) + penalizacion * b)

    res = minimize(objetivo, np.zeros(columnas), jac=True, method='L-BFGS-B')
    if not res.success:
        raise ValueError(res.message)
    return res.x


def evaluar(b):
    # Prima la pérdida logarítmica del resultado sobre el porcentaje de aciertos.
    a, d = np.clip(base[~entreno] * np.exp(np.clip(x[~entreno,:,:len(b)] @ b,-.45,.45)),.08,8).T
    probs = np.stack([skellam.sf(0,a,d), skellam.pmf(0,a,d), skellam.cdf(-1,a,d)],axis=1)
    reales = (1-np.sign(y[~entreno,0]-y[~entreno,1])).astype(int)
    return -np.log(probs[np.arange(len(reales)),reales]).mean(), (reales==probs.argmax(axis=1)).mean()


if __name__ == '__main__':
    print('Referencia', evaluar(np.zeros(16)))
    opciones = []
    for n in [4,8,12,16]:
        for pena in [10,50,200]:
            error,aciertos = evaluar(ajustar(entreno,n,pena))
            print(n,pena,round(error,6),round(aciertos,5))
            opciones.append((error,n,pena))
    _,n,pena = min(opciones)
    print('Ajuste final hasta 2025',ajustar(np.ones(len(datos),bool),n,pena).round(6).tolist())
