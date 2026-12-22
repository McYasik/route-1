# Ajoute à Early GameBoy (LDEJRuff, CC BY-SA) les lettres accentuées françaises, Œ, « », …, ·,
# tirets, / + % = et espaces insécables, dessinés sur sa grille de 128 unités par pixel.
# Usage : python3 outils/police-accents.py "Early GameBoy.ttf" fonts/EarlyGameBoyFR.ttf
import sys
from fontTools.ttLib import TTFont
from fontTools.pens.ttGlyphPen import TTGlyphPen
src, dst = sys.argv[1], sys.argv[2]
t = TTFont(src)
U = 128
glyf, hmtx, cmap = t['glyf'], t['hmtx'], t['cmap']
order = t.getGlyphOrder()
best = t.getBestCmap()

def px(pen, cells):
    # Chaque cellule (colonne, rangée) est un pixel carré de la grille.
    for c, r in cells:
        x0, y0, x1, y1 = c * U, r * U, (c + 1) * U, (r + 1) * U
        pen.moveTo((x0, y0)); pen.lineTo((x0, y1)); pen.lineTo((x1, y1)); pen.lineTo((x1, y0)); pen.closePath()

def ajoute(nom, glyphe, avance=1024):
    glyf[nom] = glyphe
    hmtx[nom] = (avance, 0)
    if nom not in order:
        order.append(nom)

def simple(nom, cells, avance=1024):
    p = TTGlyphPen(None); px(p, cells); ajoute(nom, p.glyph(), avance)

# Accents, au-dessus de la capitale (rangées 7 et 8) ou sous la ligne de base (cédille).
ACC = {
    'aigu': [(3, 8), (4, 8), (2, 7), (3, 7)],
    'grave': [(1, 8), (2, 8), (2, 7), (3, 7)],
    'circ': [(2, 8), (3, 8), (1, 7), (4, 7)],
    'trema': [(1, 7), (4, 7)],
    'cedille': [(3, -1), (2, -2), (3, -2)],
}
for n, cells in ACC.items():
    simple('acc_' + n, cells, 0)

def compose(nom, parts, avance=1024):
    # Glyphe composé : lettre de base et accent, chacun à son décalage horizontal.
    p = TTGlyphPen(t.getGlyphSet())
    for g, dx in parts:
        p.addComponent(g, (1, 0, 0, 1, dx, 0))
    ajoute(nom, p.glyph(), avance)

COMPOSES = {
    'àÀ': ('A', 'grave'), 'âÂ': ('A', 'circ'), 'äÄ': ('A', 'trema'),
    'éÉ': ('E', 'aigu'), 'èÈ': ('E', 'grave'), 'êÊ': ('E', 'circ'), 'ëË': ('E', 'trema'),
    'îÎ': ('I', 'circ'), 'ïÏ': ('I', 'trema'), 'ôÔ': ('O', 'circ'), 'öÖ': ('O', 'trema'),
    'ùÙ': ('U', 'grave'), 'ûÛ': ('U', 'circ'), 'üÜ': ('U', 'trema'), 'çÇ': ('C', 'cedille'),
    'ÿŸ': ('Y', 'trema'),
}
nouveaux = {}
for chars, (base, acc) in COMPOSES.items():
    nom = 'fr_' + chars[1]
    nom = 'fr_%04X' % ord(chars[1])
    compose(nom, [(best[ord(base)], 0), ('acc_' + acc, 0)])
    for ch in chars:
        nouveaux[ord(ch)] = nom
compose('fr_OE', [(best[ord('O')], 0), (best[ord('E')], 896)], 1920)
nouveaux[ord('œ')] = nouveaux[ord('Œ')] = 'fr_OE'
simple('fr_guil_g', [(1, 4), (0, 3), (1, 2), (4, 4), (3, 3), (4, 2)])
simple('fr_guil_d', [(0, 4), (1, 3), (0, 2), (3, 4), (4, 3), (3, 2)])
simple('fr_points', [(0, 0), (2, 0), (4, 0)])
simple('fr_point_m', [(2, 2), (3, 2), (2, 3), (3, 3)])
simple('fr_tiret', [(c, r) for c in range(0, 7) for r in (2, 3)])
# Signes absents de la police d'origine, utilisés par le jeu (PV « 62 / 62 », « +25 % »).
diag = [(c + k, c) for c in range(0, 5) for k in (0, 1)]
simple('fr_barre', diag)
simple('fr_plus', [(c, r) for c in (2, 3) for r in range(0, 6)] + [(c, r) for c in (0, 1, 4, 5) for r in (2, 3)])
simple('fr_pourcent', diag + [(0, 4), (1, 4), (0, 5), (1, 5), (4, 0), (5, 0), (4, 1), (5, 1)])
simple('fr_egal', [(c, r) for c in range(0, 6) for r in (1, 4)])
nouveaux.update({ord('/'): 'fr_barre', ord('+'): 'fr_plus', ord('%'): 'fr_pourcent', ord('='): 'fr_egal'})
nouveaux.update({ord('«'): 'fr_guil_g', ord('»'): 'fr_guil_d', ord('…'): 'fr_points',
                 ord('·'): 'fr_point_m', ord('–'): 'fr_tiret', ord('—'): 'fr_tiret'})
# Espaces insécables du français : la même largeur que l'espace.
for cp in (0x00A0, 0x202F, 0x2009):
    nouveaux[cp] = best[0x20]

t.setGlyphOrder(order)
t['maxp'].numGlyphs = len(order)
for table in cmap.tables:
    if table.isUnicode():
        table.cmap.update(nouveaux)
# Place au-dessus des capitales pour les accents.
t['hhea'].ascent = 1152; t['OS/2'].usWinAscent = 1152; t['OS/2'].sTypoAscender = 1152
for rec in t['name'].names:
    if rec.nameID in (1, 3, 4, 6):
        s = rec.toUnicode().replace('Early GameBoy', 'Early GameBoy FR').replace('EarlyGameBoy', 'EarlyGameBoyFR')
        rec.string = s
t.save(dst)
print('ok', len(nouveaux), 'caractères ajoutés')
