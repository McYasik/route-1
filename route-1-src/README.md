# ROUTE 1

Jeu de combat/capture de créatures en pixel art, jouable dans le navigateur.

## Structure
- `index.html` — squelette de la page (à ouvrir directement dans un navigateur)
- `styles/console.css` — coque de la console, panneau de contrôle, boutons
- `styles/screens.css` — écrans (titre, choix, dex, campement, stats, game over)
- `styles/battle.css` — arène, combattants, capsule, animations
- `scripts/data.js` — types, lignées, attaques, objets, états ; grilles 16x16 des PNJ, de la capsule, et des créatures en secours
- `scripts/sprites.js` — chargement et dessin des sprites pixel art des créatures (poses face, attaque, dos, effet, K.O.)
- `sprites/<créature>.png` — une bande de 6 cases de 160x128 par créature, série rétro (gros pixels en blocs de 2x2) : face, attaque, dos, puis effet, K.O., dos bis
- `sprites/<créature>-dos.png` (liste `BANDES_DOS` de `sprites.js`, toutes les créatures en rétro) — 2 cases : dos attaque, dos sonnée, pour le monstre du joueur. Une créature retirée de la liste garde sa pose de dos fixe ; son K.O. reprend la pose K.O. de face, en miroir
- `sprites/npc_hiker.png`, `npc_mamie.png`, `npc_kid.png`, `capsule.png` (facultatifs) — une case chacun, série rétro à grille fine (blocs de 1) ; sans eux, les grilles 16x16 de `data.js`
- `scripts/audio.js` — synthèse sonore (WebAudio)
- `scripts/rules.js` — règles de combat pures, sans affichage : créatures, dégâts, états, capture, XP, niveaux, évolution
- `scripts/engine.js` — rendu, état du jeu, UI, menus
- `scripts/battle.js` — combat, capture, évolutions, boss, états
- `scripts/camp.js` — campement, PNJ, quêtes, sauvegarde par code
- `scripts/stats.js` — statistiques et succès
- `scripts/main.js` — construction des écrans et démarrage

## Build mono-fichier
`node build.js` → génère `dist/route-1.html` (tout-en-un, pratique à partager). Les sprites y sont
embarqués en base64.

Ouvert directement en `file://`, `index.html` marche, mais le navigateur interdit d'y lire les
pixels des images : les vignettes ne sont alors pas recadrées. Servi en local (http), ou en
version tout-en-un, tout est normal.

## Tests
Depuis `route-1-src`, sans dépendance (Node 22 ou plus, Chrome pour le bout en bout) :
- `node tests/run.js` — tests unitaires. `rules.test.js` rejoue 699 scénarios de règles et les
  compare aux valeurs relevées avant l'extraction de `rules.js` (`tests/fixtures/regles.json`).
  `route.test.js` vérifie le contrat de la carte sur 10 000 graines et publie ses mesures.
- `node build.js && node tests/e2e.mjs` — parties jouées dans Chrome sans interface (aucune
  fenêtre), en `file://` et en tout-en-un : une Route jusqu'au gardien puis 3 combats dans
  l'Au-delà, code v2 du campement, codes invalides sans effet, double clic, défaite et reprise
  d'entraînement, clavier seul, code v1 de référence (`tests/fixtures/code-v1.txt`), console sans
  erreur. Le compagnon y est renforcé : ce test vérifie l'enchaînement, pas l'équilibrage.
- `node tests/voir-route.js 42` — affiche la carte de la graine 42 en texte.
- `node tests/simu.js` — simule des Routes complètes (un robot prudent pour l'instant) et donne le
  taux de victoire par départ ; `node tests/simu.js 3 0.5 10` essaie d'autres niveaux.
- `tests/references.js` relève les valeurs de référence. Ne le relancer que si une règle change
  volontairement, et le dire dans le message de commit.

## Réglages rapides
- `CAMP_EVERY` (engine.js) : fréquence des campements
- `STATUS_CHANCE` (data.js) : probabilité des états (brûlure, gel…)
- `EVO_AT` (data.js) : niveaux d'évolution
