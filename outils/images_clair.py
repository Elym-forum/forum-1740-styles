#!/usr/bin/env python3
"""Fabrique les images du mode clair à partir de celles du mode foncé, en gardant leur structure :
le grain, les taches claires, la vignette (bords plus sombres, centre plus lumineux) et les hachures
restent à leur place ; seule l'échelle des clartés est déplacée vers les couleurs pâles.
- fond de page : #B5BDA8, bords plus sombres, taches plus claires ;
- gravures : encre mousse foncée -> mousse claire, hachures intactes ;
- cadre orné : plus pâle que le fond de page pour ressortir, motifs mousse foncée ;
- grain des boîtes : le même motif, aussi discret qu'en foncé.
Usage : python3 outils/images_clair.py (depuis la racine du dépôt)."""
import pathlib
import numpy as np
from PIL import Image

racine = pathlib.Path(__file__).resolve().parent.parent / 'theme' / 'img'


def rgb(h):
    return np.array([int(h[1:3], 16), int(h[3:5], 16), int(h[5:7], 16)], float)


# Trois couleurs par usage : la plus sombre, la médiane, la plus claire (mode clair, thème mousse)
FOND = [rgb('#A0A891'), rgb('#B5BDA8'), rgb('#CAD0BE')]
GRAVURE = [rgb('#353D26'), rgb('#717C5A'), rgb('#B6BDA4')]   # plus foncé et plus contrasté que le fond
CADRE = [rgb('#A1AA90'), rgb('#5F694C')]   # comme en foncé : motifs clairs qui ressortent sur le fond
GRAIN = rgb('#1E2610')


def luminance(a):
    return 0.299 * a[..., 0] + 0.587 * a[..., 1] + 0.114 * a[..., 2]


def degrade(L, stops, mediane=0.5):
    """Clarté d'origine -> couleur, en trois points ; la clarté médiane de l'image tombe sur la couleur médiane."""
    lo, hi = np.percentile(L, 0.5), np.percentile(L, 99.8)
    t = np.clip((L - lo) / (hi - lo + 1e-6), 0, 1)
    m = float(np.median(t))
    if 0.02 < m < 0.98:
        t = t ** (np.log(mediane) / np.log(m))
    a, b, c = stops
    t3 = t[..., None]
    bas = a + (b - a) * np.clip(t3 * 2, 0, 1)
    haut = b + (c - b) * np.clip(t3 * 2 - 1, 0, 1)
    return np.where(t3 < 0.5, bas, haut)


def image_vers(src, dst, stops, mediane=0.5):
    a = np.asarray(Image.open(src).convert('RGB')).astype(float)
    out = degrade(luminance(a), stops, mediane)
    Image.fromarray(np.clip(out, 0, 255).astype('uint8')).save(dst, quality=90)


def cadre(src, dst):
    im = np.asarray(Image.open(src).convert('RGBA')).astype(float)
    L = luminance(im) / 255.0
    vis = im[..., 3] > 0
    lo, hi = np.percentile(L[vis], 2), np.percentile(L[vis], 99)
    t = np.clip((L - lo) / (hi - lo + 1e-6), 0, 1)[..., None]
    out = CADRE[0] * (1 - t) + CADRE[1] * t
    Image.fromarray(np.dstack([out, im[..., 3]]).astype('uint8'), 'RGBA').save(dst)


def grain(src, dst, force=0.8):
    im = np.asarray(Image.open(src).convert('RGBA')).astype(float)
    out = np.zeros_like(im)
    out[..., :3] = GRAIN
    out[..., 3] = np.clip(im[..., 3] * force, 0, 255)
    Image.fromarray(out.astype('uint8'), 'RGBA').save(dst)


for theme in ['mousse', 'rouille', 'ocre']:
    dossier = racine / theme
    sortie = dossier / 'clair'
    sortie.mkdir(exist_ok=True)
    nom_fond = 'fond-2.jpg' if (dossier / 'fond-2.jpg').exists() else 'fond.jpg'
    image_vers(dossier / nom_fond, sortie / 'fond.jpg', FOND)
    for nom in ['gravure-entete.jpg', 'gravure-panneau-1.jpg', 'gravure-panneau-2.jpg', 'gravure-bandeau.jpg']:
        if (dossier / nom).exists():
            image_vers(dossier / nom, sortie / nom, GRAVURE, 0.3)
    cadre(dossier / 'cadre.png', sortie / 'cadre.png')
    grain(dossier / 'grain.png', sortie / 'grain.png')
    print(theme, ':', sorted(p.name for p in sortie.iterdir()))
