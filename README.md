# Route 1

Jeu de combat et de capture de créatures en pixel art rétro, façon console portable. Il se joue
dans le navigateur, sans installation, entièrement au clavier, à la souris ou au doigt. Sur
téléphone, la console garde sa mise en page et se réduit d'un bloc pour tenir dans l'écran.

> **En cours de développement.** Les trois modes se jouent de bout en bout ; l'équilibrage se
> règle encore en jouant.

## Jouer

En ligne : https://route1-play.netlify.app/ (publié depuis la branche `main`).

Hors ligne : ouvrir `route-1.html` dans un navigateur. C'est la version tout-en-un : un seul fichier, images
et polices comprises, à partager tel quel. Le contact est dans « À propos ».

## Trois modes

- **Nouvelle Route** : une partie a un but. On traverse la Lisière (hautes herbes, puis forêt)
  jusqu'à son gardien ALPHA, annoncé dès le départ. Ensuite : la Route suivante, plus dure, avec
  la même équipe, ou la suite en mode infini. Chaque Route suivante est générée : deux milieux
  tirés au hasard (Marais, Grotte, Glacier…), leurs lignées et leur gardien.
- **Mode infini** : le jeu d'origine. Des combats sans fin, un campement toutes les 3 victoires,
  des ALPHA qui rôdent, et une série à battre. Les sauvages suivent le niveau de l'équipe (sa
  médiane, tirée vers la meilleure créature) et le décor change de milieu toutes les 5 victoires.
- **Quotidien** : le défi du jour. Une Route générée de 10 rangées, la même pour tout le monde
  (milieux, carte, gardien, compagnon imposé, dés), une seule tentative par jour. Il s'annonce
  avant de partir ; une fois joué, il est grisé jusqu'au lendemain.

## Une Route

- **La carte** : 15 rangées à embranchements (10 pour le Quotidien), sans retour en arrière. Elle
  est cachée : une case ne montre que sa nature, par une icône dessinée (combat, féroce,
  événement, rencontre, coffre, campement, Veillée, gardien). Le type, le niveau et le contenu se
  découvrent en y entrant. Le combat se joue sur le décor du milieu traversé.
- **Les étapes** : combats sauvages, rencontres féroces (plus coriaces, mieux récompensées),
  événements, PNJ, coffres, un campement toutes les cinq rangées et la Veillée avant le gardien.
- **Le campement** : soin complet, Potions et Rappels, entraînement « Allez, on s'entraîne ! »
  (une créature par campement, un demi-niveau), organisation de l'équipe et de la Boîte. La
  Veillée ne soigne qu'à moitié : c'est le sac qui fait la différence avant le gardien. Potions et
  Rappels s'utilisent aussi hors combat, sur la carte, depuis le panneau Équipe.
- **La fin** : la moitié de l'XP gagnée revient en réserve, à répartir entre toutes les créatures,
  Boîte comprise. La Route suivante monte tous les niveaux d'un palier ; aucun adversaire de Route
  ne dépasse le niveau 100.
- **La défaite** termine la Route. On peut encore s'entraîner depuis le dernier campement.

## Le jeu

- **27 créatures** en 9 lignées de 3 stades : Son, Eau, Plante, Électrik, Roche, Spectre, Glace,
  Dragon, Poison. Chacune a ses poses de face et de dos (attaque, sonnée, K.O.).
- **Combats au tour par tour** : table des types, états (assourdi, poison, gel, paralysie),
  dégâts selon l'écart de niveau, évolutions aux niveaux 9 et 15, niveau 100 au plus. La capsule
  réussit d'autant mieux que la cible est affaiblie ; un ALPHA capturé garde sa force.
- **Départ** : le trio Son, Eau et Plante, ou « Autre trio », qui en tire trois parmi les 9
  lignées.
- **Statistiques, succès et Monstridex** : une forme jamais vue reste une silhouette ; vues et
  obtenues sont gardées d'une partie à l'autre.

## Commandes

| Touche | Action |
|---|---|
| Flèches | déplacer le curseur entre les choix de l'écran |
| A : Entrée, Espace ou Z | valider |
| B : Échap, X ou Retour arrière | revenir, fermer |

Sous l'écran, hors combat, une croix et deux boutons A et B font la même chose à la souris ou au
doigt ; en combat, le panneau montre tour à tour le texte, puis le menu : Attaque en grand et
Équipe à gauche, les objets à part à droite ; chaque attaque porte l'icône et la couleur de son type. Dessous, trois boutons penchés façon
Start / Select ouvrent le **Monstridex**, le **Classement** et **À propos**, du titre comme en
partie (en combat, quand le menu attend un choix). Le bouton **Menu**, en haut de la console,
ramène au titre de partout, après confirmation en combat. Le détail est dans À propos, Commandes.

Le titre est un menu de console : le logo, une fenêtre Route, Infini, Quotidien, Sauvegarde,
Succès, Options, et un curseur ▶. A sur un mode qui a une partie ouvre Continuer (avec son résumé)
et Nouvelle ; sans partie, A lance directement une nouvelle. B referme. Le Quotidien déjà joué est
grisé. Options : ◀ ▶ changent la police de l'écran (cinq polices pixel), la taille du texte
(Normal ou Grand), le fond de page (neuf décors) et la couleur de la console (onze coques ;
l'écran ne change pas). Les choix sont gardés dans le navigateur.

## Sauvegarde et classement

- **Sauvegarde automatique** dans le navigateur, à chaque moment calme : carte, campement, fin de
  Route, victoire dans l'infini. Chaque mode a **sa propre partie** : lancer le mode infini ne
  touche pas à la Route en cours. Chaque « Continuer » du titre affiche le résumé de sa partie. Un
  combat quitté en cours reprend tel quel (même adversaire, mêmes PV) : quitter ne sert pas à
  tricher.
- **Écran Sauvegarde** : un seul code emporte tout (parties, statistiques, succès, Monstridex,
  classement, réglages d'affichage) ; on le copie, on le télécharge en .txt, ou on l'importe, ce qui remplace tout après
  confirmation.
- **À propos** : le projet (fait avec l'IA, et pourquoi), l'accessibilité et les données (aucun
  cookie, un bouton pour tout effacer), les modes et le vocabulaire, les commandes, les types,
  les crédits, le contact et le numéro de version. Les pages longues se lisent par feuillets, ▼ Suite et ▲ Avant.
- **Classement** : Routes franchies, séries du mode infini et défi du jour, avec des initiales de 3
  lettres façon borne d'arcade. Celui de ce navigateur toujours ; en ligne, un classement public
  en plus. Une partie reprise en cours depuis un code importé n'y entre pas.

## En ligne (Netlify)

Le dépôt se publie tel quel sur Netlify (`netlify.toml`) : le site est `route-1.html`, servi
comme page d'accueil, avec l'image d'aperçu du lien (`apercu.png`, balises `og:` du `<head>`) ;
les fonctions de `netlify/functions/` répondent sous `/api/` et stockent dans Netlify Blobs.
Ouvert en fichier ou sur un autre serveur, le jeu ne contacte rien.

- **Mesure anonyme** (`/api/signal`) : visites et provenance, parties lancées (mode, départ),
  fins de Route (issue, rangée, palier, gardien, équipe), fins de série infinie. Ni cookie, ni IP,
  ni identifiant ; conservation 25 mois.
- **Statistiques** (`/api/stats`) : le résumé, réservé au jeton de la variable d'environnement
  `STATS_TOKEN`, définie dans Netlify (portée Functions, contexte Production). Le jeton est
  rangé hors dépôt, dans `~/.route1-stats-token`. Lecture :

  ```bash
  curl -s -H "Authorization: Bearer $(cat ~/.route1-stats-token)" https://route1-play.netlify.app/api/stats
  ```

- **Classement en ligne** (`/api/classement`) : GET pour les 10 premiers de chaque tableau, POST
  pour un score. Le serveur n'accepte que 3 lettres majuscules et des nombres vraisemblables (une
  Route prend au moins 90 secondes) et garde les 100 meilleurs. Le jeu tournant dans le
  navigateur, c'est une protection contre la triche facile, pas une garantie.
- **Logique serveur** : `netlify/route1.mjs`, testée sans Netlify (voir les tests des sources).

## Développer

- **Sources** : `route-1-src/`, détaillées dans son `README.md`. Depuis ce dossier, `node build.js`
  produit `dist/route-1.html`, à recopier à la racine pour mettre à jour la version jouable.
- **Réglages d'équilibrage** : `route-1-src/scripts/reglages.js` rassemble les chiffres (niveaux,
  dégâts, capture, Potions, ALPHA, paliers, infini), chacun commenté. On change une valeur, on
  recharge `route-1-src/index.html`, et `N=300 node tests/simu.js` mesure l'effet.
- **Tests**, depuis `route-1-src/`, écrits avant le code :
  - `node tests/run.js` : règles, carte, décors, Quotidien, serveur ;
  - `python3 -I tests/polices.py` : hauteurs et signes des polices ;
  - `node tests/e2e.mjs`, `node tests/vague2.e2e.mjs` et `node tests/combat-v2.e2e.mjs` :
    parties jouées dans Chrome muet sans fenêtre, débordements de chaque écran (polices, tailles de texte, téléphone) ;
  - `node tests/en-ligne.e2e.mjs` : le classement et la mesure, sur un serveur local qui rejoue
    le vrai code des fonctions.
- **Outils** (`route-1-src/outils/`) : `decors.py` remet les images générées sur leur grille de
  pixels, `police-accents.py` complète les polices (accents, signes), `icones-1bit.py` tire les icônes
  du pack 1-Bit de Kenney, `apercu.py` refait l'image d'aperçu du lien.
- **Conception** :
  - `GDD.md` : le jeu, ses piliers, ce qu'on ne fera pas ;
  - `docs/ARCHITECTURE.md` : le code, la carte, la sauvegarde, l'accessibilité, les tests ;
  - `docs/CONTENU.md` : événements, PNJ, récompenses ;
  - `docs/FEUILLE-DE-ROUTE.md` : les lots de travail ;
  - `docs/DECISIONS.md` : chaque décision, sa raison et ce qui a été écarté (D1 à D63).

## Licence

Le code est réutilisable sans usage commercial ([PolyForm Noncommercial 1.0.0](LICENSE.md)). Les images,
les créatures, les textes et le nom du jeu sont réservés, et chaque police garde sa licence. `route-1.html`
se partage librement tel quel. Détail : [LICENCE-CONTENU.md](LICENCE-CONTENU.md).
