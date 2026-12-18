# Route 1 : feuille de route de la refonte « Routes »

État : version 2 du 2026-12-18. Chaque lot est jouable seul : on peut s'arrêter après n'importe
lequel sans laisser le jeu cassé. Un lot n'est **terminé** que lorsque tous ses critères
d'acceptation sont vérifiés par un test exécuté, pas par une relecture.

**Cycle de chaque lot :**
1. Branche dédiée.
2. Code.
3. Tests du lot, puis tests des lots précédents.
4. Relecture conception, ergonomie et accessibilité.
5. Partie test par Yasik.
6. Fusion.

## Lot 0 : préparation

**Objectif** : partir d'une base propre, outillée et mesurée.

- **Branche `poses-v3`** : ranger le chantier en cours (poses de dos, PNJ, capsule).
- **Outillage de test** : créer `route-1-src/tests/` avec un petit utilitaire d'assertions et un
  lanceur `node tests/run.js`.
- **Test de bout en bout** : rapatrier le test existant (Chrome sans interface, protocole DevTools)
  en `tests/e2e.mjs`, adapté au jeu actuel.
- **Vieux codes** : copier `save.txt`, ignoré par Git, en `tests/fixtures/code-v1.txt`.
- **Valeurs de référence** : avec un tirage fixé, relever dégâts, XP, chance de capture et montées
  de niveau sur un échantillon de cas, puis les écrire dans `tests/fixtures/regles.json`.
- **`rules.js`** : en extraire le cœur de combat pur (`ARCHITECTURE.md` 3.1). `battle.js` l'appelle,
  sans aucun changement de comportement.

**Critères d'acceptation**
- `rules.test.js` retrouve exactement les valeurs de référence.
- `e2e.mjs` joue une partie actuelle complète sans erreur dans la console.
- L'annexe A du GDD est vérifiée ligne par ligne contre le code ; tout écart est corrigé dans
  l'annexe.

## Lot 1 : moteur de Route, sans interface

**Objectif** : la carte existe et ses tests passent, avant même d'avoir un écran.

- **Données et génération** : `rng.js`, `routes-data.js` (Lisière seulement) et `route.js`, soit
  `genRoute`, `allPaths`, `reachable`, `descendants`, la faisabilité des quêtes et la carte de
  secours.
- **Tests** : `tests/route.test.js`, le contrat complet de `ARCHITECTURE.md` 3.3 sur 10 000 graines.
- **Aperçu** : `node tests/voir-route.js <graine>` affiche la carte en texte, pour la juger à l'œil.

**Critères d'acceptation**
- Les 10 000 graines respectent tous les invariants, chemins énumérés exhaustivement.
- Même `(routeId, seed, gen)` donne la même carte.
- Carte de secours : utilisée sur moins de 0,1 % des graines, et elle-même conforme au contrat.
- Mesures publiées : distribution des natures et nombre de vrais choix par chemin.

## Lot 2 : la Route jouable (première tranche)

**Objectif** : changer la sensation de jeu. Après ce lot, une partie est une Route qui se termine.

- **La carte** : écran `#v-map`, avec panneau permanent, chemins encore possibles (au survol, au
  focus et en résumé texte) et compagnon conseillé.
- **Les étapes** :
  - branchées : `wild`, `fierce`, `camp`, `vigil` et `guardian` ;
  - `fierce` donne provisoirement 2 objets de butin, avant que la récompense 1 parmi 3 arrive au
    lot 4 ;
  - `event`, `npc` et `loot` s'affichent avec leur nom mais jouent provisoirement une trouvaille.
- **Le cycle de vie** : celui de `ARCHITECTURE.md` 3.5, avec `enemy.ctx` et `resolveNode`
  idempotent.
- **La Veillée** : soin partiel (D11).
- **Le gardien** : annoncé dès le départ ; capturable sous 25 % de ses PV seulement.
- **La fin de Route** : bilan court (le bilan raconté complet arrive au lot 4), puis l'Au-delà avec
  la table de transmission de `ARCHITECTURE.md` 3.8.
- **La défaite** : fin officielle et reprise d'entraînement (D10).
- **La sauvegarde** : code v2, validation et messages d'erreur, lecture de la v1.
- **Le confort** : un clic passe le texte en cours ; le bas de console affiche « RANGÉE n/10 ».
- **La dette d'accessibilité** de `ARCHITECTURE.md` §7.

**Critères d'acceptation**
- **Parcours complet** : `e2e.mjs` joue une Route complète, gardien compris, puis le bilan et
  l'Au-delà sur 3 combats.
- **Cas difficiles de `e2e.mjs`** :
  - double clic sur une case : une seule étape jouée ;
  - défaite avant et après un campement, puis reprise d'entraînement : rien n'est débloqué ;
  - codes invalides sans effet sur la partie en cours.
- **Sauvegarde** : un code v2 pris en milieu de Route redonne la même carte, la même position, la
  même équipe et les mêmes bonus. Le code v1 de référence se charge dans l'Au-delà.
- **Au-delà** : les bonus durables n'y passent pas.
- **Accessibilité** : la carte se parcourt au clavier seul, de l'étape 0 au gardien ; elle est
  utilisable à 320 px de large.
- **Console** : aucune erreur, ni avec `index.html` en `file://` ni avec `dist/route-1.html`.
- **Partie test de Yasik** : une Route complète, avec la durée relevée et son avis.

## Lot 3 : simulation et pré-équilibrage

**Objectif** : régler les chiffres sur des mesures, pas à l'intuition.

- `tests/simu.js` : les 6 bots et les indicateurs de `ARCHITECTURE.md` §8, avec un jeu de graines de
  réglage et un jeu de contrôle.
- Ajuster les niveaux, les poids et les ressources pour atteindre les cibles de `GDD.md` §6.4 ;
  chaque réglage est noté avec sa mesure dans `DECISIONS.md`.
- Comparer la chance d'état à 7, 12 et 20 %, pour information.

**Critères d'acceptation**
- **Cibles** : celles de `GDD.md` §6.4, atteintes sur les graines de contrôle.
- **Aucun départ dominant** : écart de victoire inférieur à 15 points.
- **Aucun couple départ/gardien perdu d'avance** : moins de 25 % de victoires pour le bot prudent
  serait une alerte.

## Lot 4 : étapes vivantes

**Objectif** : que la route raconte quelque chose.

- **Les événements** : `events.js`, avec la première vague de `CONTENU.md` §2.2 et l'écran
  `#v-event`. La seconde vague (§2.3) n'arrive qu'une fois la première testée.
- **Le défi de Lou** : le seul effet en attente.
- **L'étape PNJ** : `npcEncounter`, quêtes par PNJ avec filtre de faisabilité, récompense versée sur
  la Route.
- **La trouvaille**, selon `CONTENU.md` §4.
- **La récompense « 1 parmi 3 »** : filtrée, avec l'écran `#v-reward` et les bonus durables
  (`buffActive`).
- **Le bilan raconté** de `CONTENU.md` §7.
- **Les textes en situation** de `CONTENU.md` §6.

**Critères d'acceptation**
- `events.test.js` passe toutes les situations limites pour chaque événement.
- Aucun événement ne modifie la carte.
- La simulation, relancée, reste dans les cibles (ou on règle à nouveau, avec les décisions
  notées).

## Lot 5 : l'Héritage

**Objectif** : une raison de relancer une partie.

- **Stockage** : `legacy.js`, avec repli si le stockage local manque, code d'Héritage et fusion à
  l'import.
- **Départs débloqués** : par la capture officielle d'un Alpha, avec leur provenance, et en
  silhouette tant qu'ils sont verrouillés.
- **Choix du gardien** après une première victoire (D19).
- **« Reprendre ce chemin »** : rejouer la même graine avec un autre départ.
- **Écran `#v-carnet`**.
- **Succès** : les 5 de `CONTENU.md` §8.

**Critères d'acceptation**
- **Déblocage** : capturer un Alpha Vasaroi en partie officielle propose Bavou comme départ à la
  partie suivante, avec sa provenance. Le même Alpha capturé à l'entraînement ne débloque rien.
- **Code d'Héritage** :
  - exporté puis importé dans un profil vierge, il restitue tout ;
  - importé deux fois, il ne change rien de plus.
- **Stockage bloqué** : le jeu se joue normalement et le Carnet le signale.

## Lot 6 : habillage

**Objectif** : que la carte ait l'air d'un vrai lieu.

- **Images** (prompts GPT, même méthode que les sprites : pas de code, fond uni, une image par
  message) :
  - un fond de carte vertical de la Lisière, herbes puis forêt ;
  - les icônes d'étapes en pixel art.
- **Intégration** : nettoyage, puis intégration avec repli sur le dessin CSS si une image manque.
- **Sons** : une petite note par nature d'étape et un thème pour le gardien.

**Critères d'acceptation**
- Sans les images, le jeu reste identique au lot 5.
- Avec les images, tout se charge, en `file://` comme en tout-en-un.
- La lisibilité à 320 px et avec `prefers-reduced-motion` est vérifiée.
- Aucune dépendance externe.

## Lot 7 : le Rival, Savin

- **Combat** : un adversaire à plusieurs créatures, le combat le plus lourd du lot.
- **Savin** : son équipe, choisie selon `CONTENU.md` §9.4, et ses répliques.
- **Sa place** : un gardien que l'on choisit avant le départ.
- **Sa mémoire** : gardée dans l'Héritage.
- **Son sprite** : le prompt de `CONTENU.md` §9.1.

**Critères d'acceptation**
- **Combat** : enchaînement des créatures adverses, XP versée une seule fois à la fin, capture
  refusée.
- **Mémoire** : son score n'évolue qu'en combat officiel.
- **Préparation** : chaque carte avec Savin offre au moins un chemin pour préparer ce combat.

## Lot 8 et suivants : nouvelles Routes

- **Une Route à la fois** (Marais, Carrière, Col gelé, Volcan). Chacune est définie et testée seule
  avant d'être intégrée, avec :
  - son groupe de lignées et ses gardiens ;
  - son fond de carte ;
  - les événements partagés qu'elle autorise, et des événements propres seulement s'ils apportent
    une décision nouvelle (pas de quota).
- **Variantes** : les Routes à deux visages (`GDD.md` §9) se font par paramètres seulement.

## Hors feuille de route

La Greffe reste en réserve (`GDD.md` §9). Elle n'entre dans un lot que si une partie test montre que
la composition d'équipe manque de profondeur.
