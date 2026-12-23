# Image d'aperçu du lien (Open Graph, 1200 × 630) : l'écran crème de la console, le logo et les trois
# compagnons de départ, agrandis sans lissage pour garder les pixels.
# Usage, depuis route-1-src : python3 -I outils/apercu.py   (écrit images/apercu.png)
from PIL import Image, ImageDraw, ImageFont

N = Image.NEAREST
W, H = 1200, 630
LCD, ENCRE, COQUE, CADRE = (232, 230, 206), (43, 46, 33), (32, 35, 62), (19, 21, 38)

img = Image.new("RGBA", (W, H), COQUE + (255,))
d = ImageDraw.Draw(img)
# Écran cerclé d'encre dans son cadre sombre, comme sur la console du jeu.
d.rounded_rectangle((36, 30, W - 36, H - 30), radius=18, fill=CADRE)
d.rectangle((60, 52, W - 60, H - 52), fill=LCD, outline=ENCRE, width=6)
logo = Image.open("images/logo-complet.png").convert("RGBA")
logo = logo.resize((logo.width * 6, logo.height * 6), N)
img.alpha_composite(logo, ((W - logo.width) // 2, 78))
# Police d'écran à 32 px : 4 pixels d'écran par pixel de la police.
police = ImageFont.truetype("fonts/EarlyGameBoyFR.ttf", 32)
texte = "Jeu rétro de capture de créatures"   # même phrase que og:title (index.html)
d.text(((W - d.textlength(texte, font=police)) // 2, 290), texte, font=police, fill=ENCRE)
# Première pose de face : un compagnon de départ (Son), puis Rocabloc et Bavou, choisis par Yasik
# pour montrer d'autres lignées (cases de 160 × 128), ×2 : un facteur entier garde les pixels nets.
for nom, x in [("flamzou", 190), ("rocabloc", 450), ("bavou", 710)]:
    case = Image.open(f"sprites/{nom}.png").convert("RGBA").crop((0, 0, 160, 128))
    c = case.crop(case.getbbox())
    c = c.resize((c.width * 2, c.height * 2), N)
    # Pieds alignés, groupe centré dans la bande sous le texte.
    img.alpha_composite(c, (x + (300 - c.width) // 2, H - 120 - c.height))
img.convert("RGB").save("images/apercu.png", optimize=True)
print("images/apercu.png", img.size)
