#!/usr/bin/env python3
"""Fabrique les images du mode clair à partir de celles du mode sombre :
gravures en encre sur papier, fond de papier, cadre recoloré.
Usage : python3 outils/images_clair.py (depuis la racine du dépôt)."""
import pathlib
import numpy as np
from PIL import Image
import cv2

racine = pathlib.Path(__file__).resolve().parent.parent / 'theme' / 'img'
# Teinte pâle de chaque thème : papier des gravures, fond de page, encre
PAPIERS = {'mousse': (224, 229, 210), 'rouille': (234, 222, 216), 'ocre': (234, 227, 208)}
FONDS = {'mousse': (194, 203, 174), 'rouille': (212, 194, 186), 'ocre': (214, 202, 174)}
ENCRES = {'mousse': (44, 56, 33), 'rouille': (70, 42, 34), 'ocre': (66, 52, 32)}
PAPIER = None

def luminance(a):
    return 0.299 * a[..., 0] + 0.587 * a[..., 1] + 0.114 * a[..., 2]

def gravure(src, dst, encre, PAPIER, gamma=0.45):
    a = np.asarray(Image.open(src).convert('RGB')).astype(float)
    L = luminance(a)
    lo, hi = np.percentile(L, 1), np.percentile(L, 99.5)
    t = np.clip((L - lo) / (hi - lo + 1e-6), 0, 1) ** gamma   # 0 = encre, 1 = papier
    out = encre * (1 - t[..., None]) + PAPIER * t[..., None]
    Image.fromarray(out.astype('uint8')).save(dst, quality=88)

def cadre(src, dst, encre, PAPIER):
    im = np.asarray(Image.open(src).convert('RGBA')).astype(float)
    L = luminance(im) / 255.0
    lo, hi = np.percentile(L[im[..., 3] > 0], 2), np.percentile(L[im[..., 3] > 0], 99)
    t = np.clip((L - lo) / (hi - lo + 1e-6), 0, 1)   # clair d'origine -> encre
    rgb = PAPIER * (1 - t[..., None]) + encre * t[..., None]
    out = np.dstack([rgb, im[..., 3]]).astype('uint8')
    Image.fromarray(out, 'RGBA').save(dst)

def fond(dst, graine, PAPIER_FOND):
    W, H = 2200, 1400
    rng = np.random.default_rng(graine)
    y, x = np.mgrid[0:H, 0:W]
    d = np.sqrt(((x - W / 2) / (W / 2)) ** 2 + ((y - H / 2) / (H / 2)) ** 2)
    base = PAPIER_FOND[None, None, :] * (1 - 0.10 * np.clip(d - 0.3, 0, 1)[..., None])
    grain = rng.normal(0, 4, (H, W))[..., None]
    nuages = cv2.GaussianBlur(rng.normal(0, 1, (H // 8, W // 8)).astype('float32'), (0, 0), 6)
    nuages = cv2.resize(nuages, (W, H))[..., None] * 10
    Image.fromarray(np.clip(base + grain + nuages, 0, 255).astype('uint8')).save(dst, quality=85)

for theme, encre in ENCRES.items():
    dossier = racine / theme
    sortie = dossier / 'clair'
    sortie.mkdir(exist_ok=True)
    e = np.array(encre, float)
    for nom in ['gravure-entete.jpg', 'gravure-panneau-1.jpg', 'gravure-panneau-2.jpg', 'gravure-bandeau.jpg']:
        if (dossier / nom).exists():
            gravure(dossier / nom, sortie / nom, e, np.array(PAPIERS[theme], float))
    if (dossier / 'cadre.png').exists():
        cadre(dossier / 'cadre.png', sortie / 'cadre.png', e, np.array(PAPIERS[theme], float))
    fond(sortie / 'fond.jpg', {'mousse': 3, 'rouille': 5, 'ocre': 7}[theme], np.array(FONDS[theme], float))
    print(theme, ':', sorted(p.name for p in sortie.iterdir()))
