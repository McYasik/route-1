# Route 1

Jeu de combat et de capture de créatures en pixel art rétro, façon console portable. Il se joue
dans le navigateur, sans installation, entièrement au clavier ou à la souris.

> **En cours de développement.** Une Route complète se joue de bout en bout. D'autres
> environnements, des événements plus riches et un classement en ligne sont prévus.

## Jouer

Ouvrir `route-1.html` dans un navigateur. C'est la version tout-en-un : un seul fichier, images
comprises, à partager tel quel.

Contact : contact.route-1@mcyasik.fr

## Deux modes

- **Nouvelle Route** : une partie a un but. On traverse la Lisière (hautes herbes, puis forêt)
  jusqu'à son gardien ALPHA, annoncé dès le départ. Ensuite : la Route suivante, plus dure, avec
  la même équipe, ou la suite en mode infini.
- **Mode infini** : le jeu d'origine. Des combats sans fin, un campement toutes les 3 victoires,
  des ALPHA qui rôdent, et une série à battre.

## Une Route

- **La carte** : 11 rangées à embranchements, sans retour en arrière. Elle est cachée : une case
  ne montre que sa nature (combat, féroce, événement, rencontre, coffre, campement). Le type, le
  niveau et le contenu se découvrent en y entrant.
- **Les étapes** : combats sauvages, rencontres féroces (plus coriaces, mieux récompensées),
  événements, PNJ, coffres, un campement en milieu de Route et la Veillée avant le gardien.
- **Le campement** : soin complet, Potions et Rappels, entraînement (1 Potion pour 150 XP),
  organisation de l'équipe et de la Boîte. La Veillée ne soigne qu'à moitié : c'est le sac qui
  fait la différence avant le gardien.
- **La fin** : la moitié de l'XP gagnée revient en réserve, à répartir entre toutes les créatures,
  Boîte comprise.
- **La défaite** termine la Route. On peut encore s'entraîner depuis le dernier campement.

## Le jeu

- **27 créatures** en 9 lignées de 3 stades : Son, Eau, Plante, Électrik, Roche, Spectre, Glace,
  Dragon, Poison. Chacune a ses poses de face et de dos (attaque, sonnée, K.O.).
- **Combats au tour par tour** : table des types, états (assourdi, poison, gel, paralysie),
  capture à la capsule, évolutions aux niveaux 9 et 15.
- **Départ** : le trio Son, Eau et Plante, ou « Autre trio », qui en tire trois parmi les 9
  lignées.
- **Statistiques, succès et Monstridex.**

## Commandes

| Touche | Action |
|---|---|
| Flèches | déplacer le curseur entre les choix de l'écran |
| A : Entrée, Espace ou Z | valider |
| B : Échap, X ou Retour arrière | revenir, fermer |

Sous l'écran, hors combat, une croix et deux boutons A et B font la même chose à la souris. Le
bouton **Menu**, en haut de la console, ramène au titre de partout, combat compris.

## Sauvegarde et classement

- **Sauvegarde automatique** dans le navigateur, à chaque moment calme : carte, campement, fin de
  Route, victoire dans l'infini. Chaque mode a **sa propre partie** : lancer le mode infini ne
  touche pas à la Route en cours. Le titre affiche un « Reprendre » par mode, avec son résumé. Un
  combat quitté en cours se rejoue depuis la carte.
- **Écran Sauvegarde** : exporter chaque partie (copier le code, télécharger un fichier .txt) ou
  en importer une (coller un code, ouvrir un fichier).
- **À propos**, au titre : le projet (fait avec l'IA, et pourquoi), l'accessibilité et les
  données (aucun cookie, aucune mesure d'audience, un bouton pour tout effacer), les crédits et le
  contact.
- **Classement** de ce navigateur : Routes franchies et séries du mode infini, avec des initiales
  de 3 lettres façon borne d'arcade. Le classement en ligne viendra avec la mise en ligne du jeu.

## Développer

- **Sources** : `route-1-src/`, détaillées dans son `README.md`. Depuis ce dossier, `node build.js`
  produit `dist/route-1.html`, à recopier à la racine pour mettre à jour la version jouable.
- **Tests** : `node tests/run.js` (règles et carte), puis `node tests/e2e.mjs` (parties jouées
  dans Chrome sans interface).
- **Conception** :
  - `GDD.md` : le jeu, ses piliers, ce qu'on ne fera pas ;
  - `docs/ARCHITECTURE.md` : le code, la carte, la sauvegarde, l'accessibilité, les tests ;
  - `docs/CONTENU.md` : événements, PNJ, récompenses ;
  - `docs/FEUILLE-DE-ROUTE.md` : les lots de travail ;
  - `docs/DECISIONS.md` : chaque décision, sa raison et ce qui a été écarté (D1 à D37).
