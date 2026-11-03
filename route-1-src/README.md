# ROUTE 1

Jeu de combat/capture de créatures en pixel art, jouable dans le navigateur.

## Structure
- `index.html` — squelette de la page (à ouvrir directement dans un navigateur)
- `styles/console.css` — coque de la console, panneau de contrôle, boutons
- `styles/screens.css` — écrans (titre, choix, dex, campement, stats, game over)
- `styles/battle.css` — arène, combattants, capsule, animations
- `scripts/data.js` — sprites (30), types, lignées, attaques, objets, états
- `scripts/audio.js` — synthèse sonore (WebAudio)
- `scripts/engine.js` — rendu, état du jeu, UI, menus
- `scripts/battle.js` — combat, capture, évolutions, boss, états
- `scripts/camp.js` — campement, PNJ, quêtes, sauvegarde par code
- `scripts/stats.js` — statistiques et succès
- `scripts/main.js` — construction des écrans et démarrage

## Build mono-fichier
`node build.js` → génère `dist/route-1.html` (tout-en-un, pratique à partager).

## Réglages rapides
- `CAMP_EVERY` (engine.js) : fréquence des campements
- `STATUS_CHANCE` (data.js) : probabilité des états (brûlure, gel…)
- `EVO_AT` (data.js) : niveaux d'évolution
