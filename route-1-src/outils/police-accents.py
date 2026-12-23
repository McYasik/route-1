# Complète une police pixel pour le français : lettres accentuées (minuscules et capitales), dessinées
# sur la grille de la police, au-dessus de chaque lettre de base (cédille dessous). Avec --extras,
# ajoute aussi Œ, « », …, ·, tirets, / + % = et les espaces insécables (Early GameBoy, qui n'en a pas).
# Usage : python3 outils/police-accents.py SOURCE.ttf SORTIE.ttf "Nom de famille" [--extras] [--capitales]
import sys, math
from fontTools.ttLib import TTFont
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.recordingPen import RecordingPen

src, dst, famille = sys.argv[1], sys.argv[2], sys.argv[3]
extras = '--extras' in sys.argv
capitales = '--capitales' in sys.argv
t = TTFont(src)
glyf, hmtx = t['glyf'], t['hmtx']
order = t.getGlyphOrder()
best = t.getBestCmap()
gs = t.getGlyphSet()

# Taille du pixel de la police, lue sur les coordonnées de quelques lettres.
coords = []
for ch in 'EHIOAU':
    if ord(ch) in best:
        p = RecordingPen(); gs[best[ord(ch)]].draw(p)
        coords += [abs(int(v)) for _, pts in p.value for pt in pts for v in pt]
# Certaines polices arrondissent mal (337 pour 4,5 pixels de 75) : on prend le plus grand pas dont
# presque toutes les coordonnées sont des multiples, à 2 unités près.
U = 0
for cand in range(t['head'].unitsPerEm // 4, 7, -1):
    if sum(1 for v in coords if min(v % cand, cand - v % cand) <= 2) >= 0.9 * len(coords):
        U = cand; break
U = U or t['head'].unitsPerEm // 8

def boite(nom):
    b = BoundsPen(gs); gs[nom].draw(b); return b.bounds

def pixels(pen, cells, x0=0, y0=0):
    # Chaque cellule (colonne, rangée) est un pixel carré de la grille, décalé de (x0, y0).
    for c, r in cells:
        x, y = x0 + c * U, y0 + r * U
        pen.moveTo((x, y)); pen.lineTo((x, y + U)); pen.lineTo((x + U, y + U)); pen.lineTo((x + U, y)); pen.closePath()

def ajoute(nom, glyphe, avance):
    glyf[nom] = glyphe; hmtx[nom] = (avance, 0)
    if nom not in order: order.append(nom)

# Accents en pixels, autour du centre de la lettre (colonne 0 juste à droite du centre) ; rangée 0
# = un pixel au-dessus du haut de la lettre. La cédille se place sous la ligne de base.
ACC = {
    'aigu': [(0, 1), (1, 1), (-1, 0), (0, 0)],
    'grave': [(-2, 1), (-1, 1), (-1, 0), (0, 0)],
    'circ': [(-1, 1), (0, 1), (-2, 0), (1, 0)],
    'trema': [(-2, 0), (1, 0)],
    'cedille': [(0, -1), (-1, -2), (0, -2)],
}
LETTRES = {
    'à': ('a', 'grave'), 'â': ('a', 'circ'), 'ä': ('a', 'trema'), 'é': ('e', 'aigu'), 'è': ('e', 'grave'),
    'ê': ('e', 'circ'), 'ë': ('e', 'trema'), 'î': ('i', 'circ'), 'ï': ('i', 'trema'), 'ô': ('o', 'circ'),
    'ö': ('o', 'trema'), 'ù': ('u', 'grave'), 'û': ('u', 'circ'), 'ü': ('u', 'trema'), 'ç': ('c', 'cedille'),
    'ÿ': ('y', 'trema'),
}
def sans_point(g):
    # Un i minuscule sans son point : on retire le contour le plus haut, l'accent prend sa place.
    p = RecordingPen(); gs[g].draw(p)
    contours, cur = [], []
    for op, pts in p.value:
        cur.append((op, pts))
        if op in ('closePath', 'endPath'): contours.append(cur); cur = []
    if len(contours) < 2: return g
    bas = lambda c: min(pt[1] for _, pts in c for pt in pts)
    haut_de = lambda c: max(pt[1] for _, pts in c for pt in pts)
    point = max(contours, key=bas)
    autres = [c for c in contours if c is not point]
    # Un vrai point est séparé du reste par du vide ; sinon (i dessiné comme un I), on garde tout.
    if bas(point) <= max(haut_de(c) for c in autres): return g
    contours.remove(point)
    tp = TTGlyphPen(None)
    for c in contours:
        for op, pts in c: getattr(tp, op)(*pts)
    ajoute('fr_dotlessi', tp.glyph(), hmtx[g][0])
    return 'fr_dotlessi'

nouveaux = {}
haut = 0
for minus, (base, acc) in LETTRES.items():
    for ch, b in ((minus, base), (minus.upper(), base.upper())):
        if ord(b) not in best: continue
        # Lettre accentuée déjà dessinée : on la garde, sauf les capitales avec --capitales (Cartouche
        # dessine ses capitales accentuées à la hauteur des minuscules).
        if ord(ch) in best and boite(best[ord(ch)]) is not None and not (capitales and ch.isupper()): continue
        g = best[ord(b)]
        if b == 'i': g = sans_point(g)
        xmin, ymin, xmax, ymax = boite(g)
        cx = round((xmin + xmax) / 2 / U) * U
        # Un i minuscule a déjà son point : l'accent le remplace, posé au même endroit que sur les autres.
        y0 = (ymax + U) if acc != 'cedille' else 0
        p = TTGlyphPen(gs)
        p.addComponent(g, (1, 0, 0, 1, 0, 0))
        pa = TTGlyphPen(None); pixels(pa, ACC[acc], cx, y0)
        nom_acc = 'acc_%04X' % ord(ch)
        ajoute(nom_acc, pa.glyph(), 0)
        p.addComponent(nom_acc, (1, 0, 0, 1, 0, 0))
        nom = 'fr_%04X' % ord(ch)
        ajoute(nom, p.glyph(), hmtx[g][0])
        nouveaux[ord(ch)] = nom
        haut = max(haut, y0 + 2 * U)

if extras:
    # Signes absents d'Early GameBoy, dessinés sur sa grille de 6 colonnes et 6 rangées.
    def simple(nom, cells, avance=1024):
        p = TTGlyphPen(None); pixels(p, cells); ajoute(nom, p.glyph(), avance)
    pc = TTGlyphPen(gs)
    pc.addComponent(best[ord('O')], (1, 0, 0, 1, 0, 0)); pc.addComponent(best[ord('E')], (1, 0, 0, 1, 896, 0))
    ajoute('fr_OE', pc.glyph(), 1920)
    nouveaux[ord('œ')] = nouveaux[ord('Œ')] = 'fr_OE'
    diag = [(c + k, c) for c in range(0, 5) for k in (0, 1)]
    simple('fr_guil_g', [(1, 4), (0, 3), (1, 2), (4, 4), (3, 3), (4, 2)])
    simple('fr_guil_d', [(0, 4), (1, 3), (0, 2), (3, 4), (4, 3), (3, 2)])
    simple('fr_points', [(0, 0), (2, 0), (4, 0)])
    simple('fr_point_m', [(2, 2), (3, 2), (2, 3), (3, 3)])
    simple('fr_tiret', [(c, r) for c in range(0, 7) for r in (2, 3)])
    simple('fr_barre', diag)
    simple('fr_plus', [(c, r) for c in (2, 3) for r in range(0, 6)] + [(c, r) for c in (0, 1, 4, 5) for r in (2, 3)])
    simple('fr_pourcent', diag + [(0, 4), (1, 4), (0, 5), (1, 5), (4, 0), (5, 0), (4, 1), (5, 1)])
    simple('fr_egal', [(c, r) for c in range(0, 6) for r in (1, 4)])
    # Parenthèses et crochets d'origine dessinés comme des ronds barrés : « (N.20) » se lisait
    # « 0N.200 ». Traits de 2 colonnes, avance de 4 (2 colonnes d'espace, comme les lettres).
    simple('fr_par_g', [(1, 5), (0, 4), (0, 3), (0, 2), (0, 1), (1, 0)], 512)
    simple('fr_par_d', [(0, 5), (1, 4), (1, 3), (1, 2), (1, 1), (0, 0)], 512)
    simple('fr_cro_g', [(0, r) for r in range(0, 6)] + [(1, 5), (1, 0)], 512)
    simple('fr_cro_d', [(1, r) for r in range(0, 6)] + [(0, 5), (0, 0)], 512)
    nouveaux.update({ord('«'): 'fr_guil_g', ord('»'): 'fr_guil_d', ord('…'): 'fr_points', ord('·'): 'fr_point_m',
                     ord('–'): 'fr_tiret', ord('—'): 'fr_tiret', ord('/'): 'fr_barre', ord('+'): 'fr_plus',
                     ord('%'): 'fr_pourcent', ord('='): 'fr_egal', ord('('): 'fr_par_g', ord(')'): 'fr_par_d',
                     ord('['): 'fr_cro_g', ord(']'): 'fr_cro_d'})
    for cp in (0x00A0, 0x202F, 0x2009):
        nouveaux[cp] = best[0x20]

t.setGlyphOrder(order)
t['maxp'].numGlyphs = len(order)
for table in t['cmap'].tables:
    if table.isUnicode():
        table.cmap.update(nouveaux)
# Place au-dessus des capitales pour les accents.
if haut > t['hhea'].ascent:
    t['hhea'].ascent = haut; t['OS/2'].usWinAscent = haut; t['OS/2'].sTypoAscender = haut
# Hauteurs réelles des capitales et des minuscules dans OS/2 : font-size-adjust:cap-height s'y
# fie pour égaliser les polices. Certaines sources les omettent (table OS/2 ancienne) ou les
# déclarent fausses (Pokemon GB annonce 1875 pour un H de 877).
def hauteur(car):
    stylo = BoundsPen(gs); gs[best[ord(car)]].draw(stylo); return round(stylo.bounds[3])
os2 = t['OS/2']
if os2.version < 2:
    os2.version = 2
    os2.usDefaultChar, os2.usBreakChar, os2.usMaxContext = 0, 0x20, 0
os2.sCapHeight, os2.sxHeight = hauteur('H'), hauteur('x')
for rec in t['name'].names:
    if rec.nameID in (1, 4, 16):
        rec.string = famille
    elif rec.nameID == 6:
        rec.string = famille.replace(' ', '')
t.save(dst)
print('ok', famille, 'pixel', U, len(nouveaux), 'caractères')
