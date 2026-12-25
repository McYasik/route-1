# Extrait du pack 1-Bit de Kenney (CC0, outils/kenney-1bit/) les icônes choisies par Yasik
# (D63, 2026-12-25) et les écrit en grilles de pixels dans scripts/icones-1bit.js.
# Le jeu les dessine en SVG (ico1) : nettes à toute échelle, à la couleur du texte.
# Usage, depuis route-1-src : python3 -I outils/icones-1bit.py
from pathlib import Path
from PIL import Image

ICI = Path(__file__).resolve().parent
PLANCHE = ICI / "kenney-1bit" / "monochrome-transparent_packed.png"
SORTIE = ICI.parent / "scripts" / "icones-1bit.js"

# Nom dans le jeu → (colonne, rangée) de la tuile de 16 px dans la planche.
CHOIX = {
    # Menu de combat
    "attaque": (41, 7), "equipe": (44, 16), "capsule": (43, 12), "potion": (33, 13),
    "rappel": (41, 10), "retour": (31, 20),
    # Cases de la carte (campement et Veillée : les deux tentes, choisies ensemble)
    "depart": (41, 16), "combat": (32, 7), "feroce": (34, 12), "evenement": (35, 13),
    "pnj": (26, 10), "coffre": (8, 6), "camp": (7, 20), "veillee": (6, 20), "gardien": (30, 8),
    # Bonus
    "force": (41, 0), "garde": (37, 4), "charme": (35, 15), "encens": (15, 10),
    # États
    "assourdi": (37, 16), "poison": (34, 12), "gele": (30, 12), "paralyse": (36, 11),
}

planche = Image.open(PLANCHE).convert("RGBA")
lignes = []
for nom, (c, r) in CHOIX.items():
    tuile = planche.crop((c * 16, r * 16, c * 16 + 16, r * 16 + 16))
    # Un pixel opaque devient X, le reste un point : la même écriture que GLYPHES_TYPE.
    grille = ["".join("X" if tuile.getpixel((x, y))[3] > 127 else "." for x in range(16)) for y in range(16)]
    lignes.append("  " + nom + ": [" + ",".join('"' + g + '"' for g in grille) + "],")

SORTIE.write_text(
    "// Icônes du pack 1-Bit de Kenney (www.kenney.nl), licence CC0. Choisies par Yasik (D63).\n"
    "// Fichier écrit par outils/icones-1bit.py : ne pas modifier à la main.\n"
    "const ICONES_1BIT = {\n" + "\n".join(lignes) + "\n};\n", encoding="utf-8")
print(len(CHOIX), "icônes écrites dans", SORTIE.name)
