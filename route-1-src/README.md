# ROUTE 1 : sources

Jeu de combat et de capture de créatures en pixel art, jouable dans le navigateur. JavaScript
sans dépendance ni framework : des scripts classiques qui partagent la portée globale, chargés
dans l'ordre de `index.html`. Vue d'ensemble et règles du jeu : `../README.md` et `../GDD.md` ;
architecture détaillée : `../docs/ARCHITECTURE.md`.

## Structure

### Page et styles
- `index.html` : squelette de la page, tous les écrans (vues `#v-…`) et l'ordre des scripts.
  S'ouvre directement dans un navigateur.
- `styles/console.css` : coque de la console, écran fixe de 330 px, fond de page, pied de page.
- `styles/screens.css` : titre, choix du compagnon, Monstridex, campement, stats, fin de partie,
  Sauvegarde, Classement, initiales, pages À propos (menu `.menu-gb`, pages `.page-gb`).
- `styles/battle.css` : arène, combattants, capsule, animations, panneau sous l'écran (texte et
  menu de combat, pavé de console hors combat).
- `styles/map.css` : carte de la Route, panneaux « ? » et « Équipe », curseur façon console,
  icônes.

### Scripts, dans l'ordre de chargement
- `scripts/data.js` : types et table d'efficacité, lignées, attaques, objets, états ; grilles
  16x16 des PNJ, de la capsule et des créatures en secours.
- `scripts/sprites.js` : chargement et dessin des sprites (poses face, attaque, dos, effet, K.O.) ;
  `BANDES_DOS` liste les créatures qui ont des poses de dos animées.
- `scripts/audio.js` : sons synthétisés (WebAudio).
- `scripts/rng.js` : générateur pseudo-aléatoire à graine (mulberry32), pour des cartes
  rejouables.
- `scripts/routes-data.js` : données des Routes (zones, lignées par zone, gardiens, niveaux,
  poids des étapes), événements et `ROUTE_GEN`, la version du générateur ; les dix milieux
  (`MILIEUX`) et les Routes générées (`routeDef` sur un identifiant `gen-…`, D56) ; le fond de
  combat du milieu traversé (`fondCombat`, `fondInfini`, D58).
- `scripts/route.js` : génération pure de la carte (`genRoute`), parcours (`allPaths`,
  `descendants`, `reachable`), contrôle du contrat (`routeViolations`), palier de difficulté.
- `scripts/rules.js` : règles de combat pures, sans affichage : créatures, dégâts, états, capture,
  XP (`applyXp`), niveaux, évolution.
- `scripts/engine.js` : état du jeu (`run`, équipe, sac), changement d'écran (`show`), menus de
  combat, barres, feuillets, mise à l'échelle de la console (`ajusterConsole`, D42 et D59).
- `scripts/battle.js` : déroulé des combats, capture, évolutions, ALPHA, tirage du mode infini.
- `scripts/camp.js` : campement et Veillée, PNJ et quêtes, objets hors combat, entraînement,
  code de sauvegarde (`saveCode`, `loadCode`).
- `scripts/evenements.js` : les 12 scènes des étapes « ? » (`SCENES`, CONTENU.md §2.2), l'étape
  PNJ (quête ou réplique), et les suites d'un combat de Route (nid, défi de Lou).
- `scripts/map.js` : écran de carte (cachée, paginée), étapes, fin de Route, réserve d'XP, Route
  suivante, passage au mode infini.
- `scripts/stats.js` : statistiques et succès.
- `scripts/sauvegarde.js` : sauvegarde automatique (stockage du navigateur), reprise, bouton Menu,
  classement local et saisie des initiales.
- `scripts/en-ligne.js` : sur Netlify seulement, mesure anonyme et classement en ligne (D41).
- `scripts/reglages.js` : **tous les chiffres d'équilibrage**, à modifier à la main pour tester
  (recharger `index.html` ; `node build.js` pour le tout-en-un). Chargé en premier, lu aussi par
  la simulation (D52).
- `outils/police-accents.py` : ajoute les accents français à une police pixel (D52, D53).
- `outils/icones-1bit.py` : extrait les icônes choisies du pack 1-Bit de Kenney (D63).
- `outils/apercu.py` : refait `images/apercu.png`, l'image d'aperçu du lien partagé (1200 × 630).
  Les balises Open Graph sont dans l'en-tête de `index.html` ; Netlify publie l'image à côté du jeu.
- `outils/decors.py DOSSIER_BRUT` : ramène les images générées (fonds de combat, fonds de page,
  icônes de carte) à leur vraie grille de pixels et les range dans `images/` (D58). Les originaux
  sont archivés dans `custom_archives/games/route-1-sources/sprites/brut/decors/`.
- `fonts/` : polices d'écran au choix (Early GameBoy FR, Cartouche FR, GB Boot FR, Raster Forge FR)
  et Pixelify Sans (coque), licences dans `fonts/LICENCES.md`, embarquées par le build (D51 à
  D54, parenthèses d'Early GameBoy redessinées en D59).
- `scripts/options.js` : écran Options : police de l'écran (D53), taille du texte Normal ou Grand
  (D60), fond de page et couleur de la console, onze coques (D58). Chaque coque porte les couleurs
  de ses textes, vérifiées lisibles par `tests/decors.test.js`.
- `scripts/quotidien.js` : défi du jour (D50) : graine de la date, compagnon imposé, Route générée
  du jour (`routeDuJour`, D60), une tentative.
- `scripts/pad.js` : clavier façon console (flèches, A, B), pavé cliquable, pilules du bas.
- `scripts/main.js` : construction des écrans, boutons, démarrage d'une partie.

### Images
- `sprites/<créature>.png` : une bande de 6 cases de 160x128 par créature, série rétro (gros
  pixels en blocs de 2x2) : face, attaque, dos, puis effet, K.O., dos bis.
- `sprites/<créature>-dos.png` (créatures de `BANDES_DOS`) : 2 cases, dos attaque et dos sonnée,
  pour la créature du joueur. Sans elles, la pose de dos fixe ; le K.O. reprend la pose K.O. de
  face, en miroir.
- `sprites/npc_hiker.png`, `npc_mamie.png`, `npc_kid.png`, `capsule.png` : une case chacun, à
  grille fine. Sans eux, les grilles 16x16 de `data.js`.
- `scripts/icones-1bit.js` : les icônes du menu de combat, de la carte, du sac, des bonus et des
  états, tirées du pack 1-Bit de Kenney (CC0, D63) en grilles de 16 × 16, dessinées en SVG par
  `ico1()` à la couleur du texte. Écrit par `outils/icones-1bit.py` à partir de
  `outils/kenney-1bit/` (planche et licence du pack).
- `images/` : logos, favicons, sentier, anciennes planches d'icônes (`icones.png`,
  `icones-carte.png`, plus utilisées depuis D63), fonds de
  combat par milieu (`fond-<milieu>.png`, 191 × 127, affichés ×3) et fonds de page
  (`fond-page-<nom>.png`, 417 × 234). `fond-combat.png` et `fond-console.png` restent les fonds
  d'origine (arène hors partie, fond de nuit).

## Build mono-fichier

`node build.js` lit l'ordre des scripts de `index.html` et écrit `dist/route-1.html`, tout-en-un :
sprites et images y sont embarqués en base64. Recopier ce fichier à la racine (`../route-1.html`)
pour mettre à jour la version jouable.

Ouvert directement en `file://`, `index.html` marche, mais le navigateur interdit d'y lire les
pixels des images : les vignettes ne sont alors pas recadrées. Servi en local (http), ou en
version tout-en-un, tout est normal.

## Tests

Depuis `route-1-src`, sans dépendance (Node 22 ou plus, Chrome pour le bout en bout) :
- `python3 -I tests/polices.py` : chaque police d'écran déclare la vraie hauteur de ses capitales
  (nécessaire à leur mise à la même taille) et garde des parenthèses et crochets plus étroits
  qu'une lettre. Demande fontTools.
- `node tests/run.js` : tests unitaires.
  - `rules.test.js` rejoue 699 scénarios de règles et les compare aux valeurs de référence
    (`tests/fixtures/regles.json`).
  - `route.test.js` vérifie le contrat de la carte sur 10 000 graines (forme, combats par chemin,
    vrais choix, deux sentiers sœurs jamais de même nature, carte de secours rare) et publie ses
    mesures.
  - `longueur.test.js` vérifie le même contrat pour 15 et 20 rangées, et que les cartes de 10
    rangées restent identiques à celles d'avant (`tests/fixtures/cartes-10.json`).
  - `decors.test.js` : fonds de page et coques (images, styles, contrastes), taille du texte,
    fonds de combat par milieu, icônes de carte.
  - `quotidien.test.js` : une Route générée par jour, la même pour tous.
  - `console.test.js` : aucun emoji en couleur dans le jeu (Q8).
  - `apercu.test.js` : balises et image de l'aperçu du lien.
  - `version-reglages.test.js` : le numéro de version, lu dans `package.json` et recopié par
    `build.js` dans les Crédits ; les réglages d'affichage dans la sauvegarde complète.
  - `combat-v2.test.js` : noms d'attaques courts, une icône pour chaque type d'attaque.
  - `icones-1bit.test.js` : les icônes du pack 1-Bit, leur dessin et les Crédits (D63).
  - `en-ligne.test.js` : la logique serveur (voir plus bas).
- `node tests/combat-v2.e2e.mjs` : le combat refait (D62) : panneau texte ou menu, menu 4-A,
  attaques sur une ligne avec icône et bord du type, avec chaque police et taille de texte.
- `node build.js && node tests/e2e.mjs` : parties jouées dans Chrome sans interface (aucune
  fenêtre), en `file://` puis en tout-en-un. Le test vérifie, entre autres :
  - une Route jusqu'au gardien, les initiales, la réserve d'XP, puis 3 combats en mode infini ;
  - la carte cachée, les pages de carte, les panneaux « ? » et « Équipe » ;
  - l'entraînement, les Potions et Rappels hors combat, la Route suivante, le mode infini depuis
    le titre ;
  - une partie au clavier seul et une console de taille fixe ;
  - la sauvegarde automatique, Menu en plein combat puis Reprendre, les deux sauvegardes
    indépendantes (Route et infini), l'export et l'import, le classement ;
  - la page À propos (six entrées, retour par B), ses feuillets et l'effacement des données ;
  - les scènes d'événement (un choix une seule fois, combat d'événement gardé à la reprise) ;
  - les codes v1 et v2, les codes invalides, le double clic, la défaite et l'entraînement ;
  - une console sans erreur.

  Le compagnon y est parfois renforcé : ce test vérifie l'enchaînement, pas l'équilibrage.
- `node build.js && node tests/en-ligne.e2e.mjs` : le jeu servi comme sur Netlify, par un petit
  serveur local (port 8888) qui rejoue les fonctions `/api/` avec le vrai code serveur sur un
  stockage en mémoire. Vérifie la visite, la partie, la fin de Route et de série, l'envoi des
  initiales, le classement en ligne et le refus d'un score invraisemblable.
  `tests/en-ligne.test.js` (dans `run.js`) teste la même logique serveur sans navigateur.
- `node tests/vague2.e2e.mjs` : un cas court par bug de la deuxième vague de testeurs (B1 à B10,
  `retours/SYNTHESE-vague2.md`), joué au clavier dans Chrome sans interface, et les Routes de 15
  rangées. S'y ajoutent les options (police, texte, fond, console), les débordements de chaque
  écran, du combat et de la carte pour chaque police et chaque taille de texte, et un téléphone de
  390 px (console entière, capsule qui vise juste). Chaque cas est écrit avant sa correction. Les
  outils Chrome communs aux tests sont dans `tests/cdp.mjs` ; Chrome y tourne toujours muet.
- `node tests/simu.js` : simule des Routes complètes avec un robot et donne le taux de victoire
  par départ. Arguments `base pente gardien` pour d'autres niveaux ; variables `N`, `XP`, `GHP`,
  `GATK`, `GSI`, `DEPART`, `PROTEGE`, `SOIN`, `TRACE`, `LONG` (longueur de la Route), `PALIER`,
  `CHAINE=3` (Routes enchaînées avec la même équipe) et `REG='{"palierNiveaux":11}'` (n'importe
  quelle valeur de `reglages.js`, sans toucher au fichier). Détail en tête du fichier.
- `node tests/voir-route.js 42` : affiche la carte de la graine 42 en texte.
- `tests/references.js` relève les valeurs de référence des règles. Ne le relancer que si une
  règle change volontairement, et le dire dans le message de commit.

## Réglages rapides

Tout est dans `scripts/reglages.js` (D52) : PV et attaque par niveau, XP, évolutions, dégâts,
capture, Potions, Alpha et gardien, niveaux de la Route, palier de la Route suivante,
entraînement, campements de l'infini. Changer une valeur, recharger `index.html`. Mesurer avant de
jouer : `N=300 node tests/simu.js`. Restent dans `routes-data.js` les poids de tirage des étapes
et les lignées de chaque zone.

Après un changement de la génération de carte, augmenter `ROUTE_GEN` : les anciens codes de Route
sont alors refusés proprement au lieu de redonner une autre carte.
