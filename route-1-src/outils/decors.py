"""Décors du jeu : ramène les images générées (gros pixels flous, couleurs bruitées) à leur vraie
grille de pixels, puis les range dans images/.

Usage, depuis route-1-src :
    python3 -I outils/decors.py DOSSIER_BRUT

DOSSIER_BRUT contient les images déposées par Yasik (PROMPTS.md, sections 1 à 3) :
    icones-carte.png       8 icônes sur fond vert       -> images/icones-carte.png (8 cases de 22 px)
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


def icones(brut):
    """Les 8 icônes, découpées sur le fond vert, ramenées à leur grille et centrées chacune dans
    une case de 22 px, comme images/icones.png."""
    src = Image.open(brut / "icones-carte.png").convert("RGB")
    a = np.asarray(src).astype(int)
    vert = (a[:, :, 1] > 150) & (a[:, :, 0] < 120) & (a[:, :, 2] < 120)
    cols = np.nonzero((~vert).sum(0) > 2)[0]
    # Groupes de colonnes séparés par du vert : une icône par groupe.
    groupes, debut = [], cols[0]
    for x0, x1 in zip(cols, cols[1:]):
        if x1 - x0 > 6:
            groupes.append((debut, x0 + 1))
            debut = x1
    groupes.append((debut, cols[-1] + 1))
    assert len(groupes) == 8, f"8 icônes attendues, {len(groupes)} trouvées"
    planche = Image.new("RGBA", (22 * 8, 22), (0, 0, 0, 0))
    for k, (x0, x1) in enumerate(groupes):
        lignes = np.nonzero((~vert[:, x0:x1]).sum(1) > 0)[0]
        m = 12
        boite = (max(0, x0 - m), max(0, lignes[0] - m), min(a.shape[1], x1 + m), min(a.shape[0], lignes[-1] + 1 + m))
        petit, _ = grille(src.crop(boite), 9, libre=True)
        p = np.asarray(petit).astype(int)
        # Fond vert et son liseré (vert mêlé au contour) : le vert domine nettement les deux
        # autres canaux. Le chapeau olive du personnage reste, ses canaux sont plus proches.
        fond = (p[:, :, 1] > 110) & (p[:, :, 1] - np.maximum(p[:, :, 0], p[:, :, 2]) > 70)
        # Liseré : pixels verdâtres collés au fond, mêlés au contour par la génération. Seul le
        # bord est rogné, le vert de l'intérieur (chapeau du personnage) reste.
        verdatre = (p[:, :, 1] > 50) & (p[:, :, 1] > 1.25 * np.maximum(p[:, :, 0], p[:, :, 2]))
        for _ in range(2):
            voisin = np.zeros_like(fond)
            voisin[1:] |= fond[:-1]; voisin[:-1] |= fond[1:]
            voisin[:, 1:] |= fond[:, :-1]; voisin[:, :-1] |= fond[:, 1:]
            fond = fond | (voisin & verdatre)
        rgba = np.dstack([p, np.where(fond, 0, 255)]).astype(np.uint8)
        ic = Image.fromarray(rgba, "RGBA")
        ic = ic.crop(ic.getbbox())
        assert ic.width <= 22 and ic.height <= 22, f"icône {k} trop grande : {ic.size}"
        planche.alpha_composite(ic, (k * 22 + (22 - ic.width) // 2, (22 - ic.height) // 2))
    planche.save(SORTIE / "icones-carte.png", optimize=True)
    print("icones-carte.png:", planche.size)


if __name__ == "__main__":
    brut = Path(sys.argv[1])
    fonds(brut)
    icones(brut)
