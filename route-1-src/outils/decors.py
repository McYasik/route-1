"""Décors du jeu : ramène les images générées (gros pixels flous, couleurs bruitées) à leur vraie
grille de pixels, puis les range dans images/.

Usage, depuis route-1-src :
    python3 -I outils/decors.py DOSSIER_BRUT

DOSSIER_BRUT contient les images déposées par Yasik (PROMPTS.md, sections 2 et 3). Les icônes de
carte ne passent plus par ici : elles viennent du pack 1-Bit de Kenney (outils/icones-1bit.py, D63).
    fond-<milieu>.png      12 fonds de combat           -> images/fond-<milieu>.png
    fond-page-<nom>.png    8 fonds de page              -> images/fond-page-<nom>.png
"""
import math
import sys
from pathlib import Path

import numpy as np
from PIL import Image

SORTIE = Path(__file__).resolve().parent.parent / "images"


def periode(a, attendu, libre):
    """Taille d'un gros pixel (en pixels d'image, peut être fractionnaire) et décalage de la grille,
    le long des colonnes. Les bords de couleur tombent sur la grille : on cherche la période qui
    les aligne le mieux autour de la valeur attendue."""
    bords = np.abs(np.diff(a.astype(int), axis=1)).sum(2) > 40
    xs = np.nonzero(bords)[1].astype(float) + 1.0
    meilleur = (0.0, attendu, 0.0)
    # Période fixe pour les fonds (grilles entières, 1536 / 8 et 1672 / 4) : seul le décalage est
    # cherché. Les icônes, petites et pleines de bords, laissent chercher la période aussi.
    essais = np.arange(attendu - 1.0, attendu + 1.0, 0.01) if libre else [float(attendu)]
    for p in essais:
        angles = 2 * math.pi * xs / p
        c, s = np.cos(angles).mean(), np.sin(angles).mean()
        force = math.hypot(c, s)
        if force > meilleur[0]:
            meilleur = (force, p, (math.atan2(s, c) / (2 * math.pi) * p) % p)
    return meilleur[1], meilleur[2]


def grille(im, attendu, libre=False):
    """Image à la taille de sa grille : chaque gros pixel devient un pixel, pris au cœur de la
    case (les bords des cases portent le flou)."""
    a = np.asarray(im.convert("RGB"))
    px, ox = periode(a, attendu, libre)
    py, oy = periode(a.transpose(1, 0, 2), attendu, libre)
    w = int((a.shape[1] - ox) / px)
    h = int((a.shape[0] - oy) / py)
    out = np.zeros((h, w, 3), np.uint8)
    for j in range(h):
        y0, y1 = int(oy + j * py + py * 0.3), int(oy + j * py + py * 0.7) + 1
        for i in range(w):
            x0, x1 = int(ox + i * px + px * 0.3), int(ox + i * px + px * 0.7) + 1
            out[j, i] = np.median(a[y0:y1, x0:x1].reshape(-1, 3), axis=0)
    return Image.fromarray(out), (px, py)


def palette(im, n):
    """Peu de couleurs, en aplats : le bruit de génération disparaît."""
    return im.quantize(colors=n, method=Image.MEDIANCUT, dither=Image.NONE).convert("RGB")


def fonds(brut):
    for f in sorted(brut.glob("fond-*.png")):
        page = f.name.startswith("fond-page-")
        # Fonds de page : grille de 4 px, presque unis (charte : 4 à 6 couleurs, un peu de marge
        # pour le tramage). Fonds de combat : grille de 8 px, plus de détails au sol.
        im, taille = grille(Image.open(f), 4 if page else 8)
        im = palette(im, 12 if page else 32)
        im.save(SORTIE / f.name, optimize=True)
        print(f"{f.name}: {im.size[0]} x {im.size[1]} (pixel {taille[0]:.2f} x {taille[1]:.2f})")


if __name__ == "__main__":
    brut = Path(sys.argv[1])
    fonds(brut)
