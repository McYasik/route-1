# Route 1

Jeu de combat et de capture de créatures en pixel art, jouable dans le navigateur, sans
installation.

> **En cours de développement.** Le jeu se joue de bout en bout, mais de nouvelles créatures,
> zones et mécaniques sont prévues.

## Jouer

Ouvrir `route-1.html` dans un navigateur. C'est la version tout-en-un : un seul fichier, à
partager tel quel.

## Le jeu

- 30 créatures dessinées en pixel art, avec types, lignées et évolutions.
- Combats au tour par tour, états (brûlure, gel…), capture.
- Un campement toutes les 3 victoires : PNJ, quêtes, repos.
- Des boss « Alpha » qui rôdent sur la route.
- Statistiques, succès, et sauvegarde par code à copier-coller.

## Développer

Les sources sont dans `route-1-src/` : scripts et styles séparés par rôle, détaillés dans son
`README.md`. `node build.js`, lancé depuis `route-1-src/`, produit `route-1-src/dist/route-1.html`,
à recopier à la racine pour mettre à jour la version jouable.
