# Vérifie que chaque police d'écran déclare la vraie hauteur de ses capitales.
# font-size-adjust:cap-height s'appuie sur OS/2.sCapHeight : une valeur fausse
# rétrécit ou grossit toute la police (Cartouche déclarait 1875 pour un H de 877).
# Lancement : python3 -I tests/polices.py
import sys
from fontTools.ttLib import TTFont
from fontTools.pens.boundsPen import BoundsPen

POLICES = ["EarlyGameBoyFR", "CartoucheFR", "GBBootFR", "RasterForgeFR"]
echecs = 0
for nom in POLICES:
    t = TTFont(f"fonts/{nom}.ttf")
    jeu = t.getGlyphSet()
    stylo = BoundsPen(jeu)
    jeu[t.getBestCmap()[ord("H")]].draw(stylo)
    reel = stylo.bounds[3]
    declare = getattr(t["OS/2"], "sCapHeight", None)
    # Tolérance de 2 % : les contours pixel débordent parfois d'une fraction d'unité.
    ok = declare is not None and abs(declare - reel) <= reel * 0.02
    echecs += not ok
    print(("  ok   " if ok else "  ÉCHEC ") + f"{nom} : déclaré {declare}, H réel {reel:g}")
print("Tout est passé." if not echecs else f"{echecs} échec(s).")
sys.exit(1 if echecs else 0)
