# Route 1 : architecture

État : version 2 du 2026-12-18. Ce document décrit d'abord le code actuel, puis l'architecture
cible de la refonte « Routes » (voir `../GDD.md`). Toute fonction citée existe dans le code à cette
date, sauf mention « nouveau ».

## 1. Contraintes techniques

- **JS vanilla, sans dépendance ni module ES.** Les scripts sont classiques et partagent la portée
  globale. L'ordre des balises `<script>` dans `index.html` fixe l'ordre de chargement.
- **Un seul fichier livré.** `node build.js`, lancé depuis `route-1-src/` :
  - remplace chaque `<link>` et chaque `<script src>` par son contenu ;
  - embarque les PNG de `sprites/` en base64 dans `SHEET_INLINE` ;
  - écrit `dist/route-1.html`, que l'on recopie à la racine sous le nom `route-1.html`.

  Un nouveau script ajouté à `index.html` est donc embarqué sans toucher au build.
- **Ouvrable en `file://`.** Le jeu n'utilise ni serveur ni `fetch` de données. Le stockage local
  du navigateur est permis, mais toujours avec un repli : si `localStorage` lève une erreur, le jeu
  tourne avec un Héritage en mémoire seulement.
- **Accessibilité WCAG 2.1 AA** sur tout nouvel écran (section 7).

## 2. Le code actuel

| Fichier | Rôle | Points d'entrée utiles |
|---|---|---|
| `data.js` | Données : grilles 16x16 de secours, types et `EFF`, `LINES` (9 lignées × 3 stades), `LEARN`, `ITEMS`, `rollDrop`/`giveDrop`, `STATUS` | `LINES`, `EFF`, `ITEMS`, `rollDrop()`, `giveDrop(key)` |
| `sprites.js` | Bandes de sprites 160x128 : chargement, poses, vignettes | `loadSheets()`, `drawFighter(m, isEnemy, pose)`, `drawThumb()` |
| `audio.js` | Bips WebAudio | `sfx.*`, `muted` |
| `engine.js` | État global, création de créature, écrans, messages, barres, menus de combat | `makeMon(line, si, lvl)`, `show(viewId)`, `say(txt, hold)`, `setActions(list)`, `mainMenu()`, `refreshBars()` |
| `battle.js` | Combat, états, évolutions, capture, apparitions | `playerAttack`, `enemyTurn`, `enemyFaints`, `afterVictory`, `playerFaints`, `tryCapture`, `nextEnemy` |
| `camp.js` | PNJ, quêtes, sauvegarde par code, campement | `NPCS`, `QUEST_DEFS`, `grantReward(r)`, `npcBox()`, `saveCode()`, `loadCode()`, `enterCamp()`, `leaveCamp()` |
| `stats.js` | Statistiques et 12 succès | `stats`, `ACH`, `checkAch()`, `toast()` |
| `main.js` | Construction des écrans, partie, fin, boutons | `buildPick()`, `startGame(line)`, `gameOver()` |

**État global** :
- dans `engine.js` : `team`, `box`, `active`, `enemy`, `streak`, `capsules`, `potions`, `rappels`,
  `buffs`, `camps`, `bossPending`, `busy`, ainsi que `CAMP_EVERY` ;
- dans `camp.js` : `quest` ;
- dans `stats.js` : `stats`, `unlocked`, `campSnapshot`, `lastLine`.

**Boucle actuelle** :

```
startGame → nextEnemy → (combat) → enemyFaints | tryCapture réussie
          → afterVictory → enterCamp (toutes les 3 victoires) | nextEnemy
enterCamp → (écran campement) → leaveCamp → nextEnemy
```

**Le pivot : `afterVictory()`.** C'est l'unique sortie d'un combat gagné, par K.O. ou par capture.
`nextEnemy()` en est l'unique entrée. La refonte se branche sur ces deux fonctions.

**Le verrou `busy`.** Il bloque déjà les actions pendant les animations de combat. Les nouveaux
écrans réutilisent ce même verrou, ou un verrou par étape (section 3.5).

## 3. Architecture cible

### 3.1 Nouveaux fichiers

**Ordre de chargement** : `data.js`, `sprites.js`, `audio.js`, `rng.js`, `routes-data.js`,
`route.js`, `rules.js`, `engine.js`, `battle.js`, `events.js`, `camp.js`, `map.js`, `legacy.js`,
`stats.js`, `main.js`.

| Fichier (nouveau) | Rôle | Touche au DOM ? |
|---|---|---|
| `rng.js` | Générateur pseudo-aléatoire à graine (mulberry32) : `makeRng(seed)` renvoie `{next(), int(n), pick(arr), weighted(table), chance(p)}`. | Non |
| `routes-data.js` | Définition des Routes : environnements, groupes de lignées par rangée, gardiens, poids d'étapes, liste d'événements autorisés. Données pures. | Non |
| `route.js` | Génération de la carte (`genRoute(routeId, seed, gen)`), énumération des chemins (`allPaths(map)`), règles de déplacement (`reachable(run, map)`), descendants d'une étape (`descendants(map, id)`), faisabilité des quêtes. **Fonctions pures**, testables sous Node. | Non |
| `rules.js` | **Cœur de combat pur**, partagé par le jeu et la simulation : `damage`, `effMult`, `captureChance`, `rollStatus`, `xpGain`, `applyXp` (montées de niveau, attaques apprises, évolution, sans affichage). Extrait de `battle.js` sans changer son comportement. | Non |
| `events.js` | Catalogue des événements, table des récompenses « 1 parmi 3 », application des effets (règles communes de `CONTENU.md` §0), écran `#v-event`. | Oui |
| `map.js` | Écran de carte `#v-map` : dessin, navigation, chemins encore possibles, compagnon conseillé, entrée dans une étape. | Oui |
| `legacy.js` | Héritage : lecture et écriture dans `localStorage` avec repli, code d'Héritage, fusion à l'import, déblocages. | Lecture seule, pour l'écran Carnet |

**Règle** : tout ce qui décide (génération, tirages, règles, effets) est pur. Tout ce qui affiche
appelle ces fonctions pures. La simulation n'est donc pas une seconde implémentation du jeu : elle
appelle `rules.js`, `route.js` et les effets d'`events.js`.

### 3.2 Les sources d'aléatoire

| Source | Graine | Usage |
|---|---|---|
| Carte | `run.seed` | Structure, gardien, lignées, niveaux, événements, équipe du Rival. Rien d'autre ne la consomme. |
| Partie | `Math.random` (ou un `rnd` injecté en simulation) | Combat, capture, butin, cartes de récompense, choix de quête. |
| Cosmétique | `Math.random` directement | Particules, positions d'effets. N'influence jamais une règle. |

Une animation de plus ne change donc jamais la carte, et la carte ne dépend jamais de la façon dont
on a joué.

### 3.3 La carte : contrat de génération (`route.js`)

```js
// genRoute(routeId, seed, gen) → { gen, rows: Node[][], guardian, fallback:false }
// Node = { id:"r3c1", row, col, kind, line?, lvl?, event?, npc?, next:["r4c1","r4c2"] }
// kind ∈ "start" | "wild" | "fierce" | "event" | "npc" | "loot" | "camp" | "vigil" | "guardian"
// gen = version du générateur (entier). Une graine ne redonne la même carte qu'à version égale.
```

**Ordre de génération :**

1. Tirer le gardien.
2. Fixer le nombre de cases par rangée : 1 pour les rangées 0, 9 et 10 ; 2 pour la rangée 1 ;
   3 ou 4 pour la rangée 5 ; 2 à 4 pour les autres.
3. Relier chaque rangée à la suivante, sans croisement. L'algorithme est une fusion ordonnée de
   deux listes : chaque étape a 1 ou 2 successeurs, chaque étape a au moins un prédécesseur, et les
   arêtes suivent l'ordre des colonnes.
4. Attribuer les natures selon les poids renormalisés (`CONTENU.md` §1).
5. Attribuer les lignées et les niveaux des combats, l'événement de chaque étape `event` et le PNJ
   de chaque étape `npc`.
6. **Réparer** : sur un chemin qui manque de combats ou de vrais choix, ou qui a trop de féroces,
   changer la nature d'une case de ce chemin, puis recommencer, au plus 40 fois (`reparer()`).
   Sans cette étape, plus d'une tentative sur deux échouait (mesure du lot 1).
7. Énumérer **tous** les chemins complets et vérifier le contrat ci-dessous. La carte compte au plus
   quelques centaines de chemins, donc l'énumération reste immédiate.
8. En cas d'échec, recommencer à l'étape 2 avec le générateur qui avance, donc de façon
   déterministe, au plus 64 fois. Au-delà, prendre la **carte de secours** : une carte fixe
   valide, paramétrée par le gardien (la première carte valide d'une suite de graines fixe), avec
   `fallback:true`. Mesure du lot 1 : 0 carte de secours sur 10 000 graines, 1,4 tentative en
   moyenne.

**Contrat (invariants)**, tous vérifiés par `route.test.js` :

| Invariant | Règle |
|---|---|
| Forme | Rangée 0 : 1 case, 2 successeurs. Rangée 1 : 2 cases. Rangée 5 : 3 ou 4 cases. Rangée 9 : 1 `vigil`. Rangée 10 : 1 `guardian`, sans successeur. |
| Déplacement | Toujours de la rangée r à la rangée r+1. Exactement 10 déplacements jusqu'au gardien. |
| Atteignabilité | Toute case est atteignable depuis le départ, et toute case mène au gardien. |
| Lisibilité | Aucune arête ne croise une autre. |
| Combats par chemin | Entre 4 et 8 combats de carte (`wild` + `fierce`) avant le gardien. Les combats d'événements ne comptent pas. |
| Combats par rangée | Au moins 1 `wild` par rangée de 1 à 8. |
| Féroces par chemin | Au plus 2, jamais sur deux rangées consécutives, aucune en rangées 1 et 2. |
| Campement de mi-parcours | La rangée 5 contient au moins 1 `camp`. Au moins un chemin passe par un campement des rangées 1 à 8, et au moins un n'en traverse aucun. |
| Vrais choix | Sur chaque chemin, au moins 3 embranchements où les 2 successeurs sont de **familles** différentes. Les familles : combat (`wild`, `fierce`), soin (`camp`, événement de soin), ressources (`loot`, événement de troc ou de ressources), rencontre (`npc`, autres événements). |
| Successeurs | Deux successeurs d'une même case n'ont jamais la même nature (générateur 2, carte cachée D29). |
| Événements | Pas de doublon sur une carte. Chaque événement doit être autorisé dans sa zone (herbes ou forêt). |
| Lignées | Jamais celle du gardien sur un combat de carte. |
| Déterminisme | Même `(routeId, seed, gen)` donne la même carte, à l'octet près une fois sérialisée. |

**Les mesures, qui ne sont pas des invariants**, sont publiées par le test sans le faire échouer :
- la distribution réelle des natures de cases ;
- la distribution des natures sur les chemins réellement joués par les bots ;
- le taux de cartes de secours.

### 3.4 L'état de partie `run`

```js
let run = null; // null hors partie
// run = {
//   mode: "route" | "infini",   // "infini" = Au-delà, et vieux codes v1
//   routeId: "lisiere", seed: 123456789, gen: 1,
//   guardianChoice: null,        // null = hasard, sinon un indice de LINES (Héritage, choix du gardien)
//   phase: "map" | "node" | "reward" | "end",
//   pos: "r3c1",                 // case courante, terminée si phase === "map"
//   path: ["r0c0","r1c0","r2c1","r3c1"], // cases terminées, dans l'ordre
//   lastCamp: "r5c2",            // dernier campement ou Veillée visité (reprise d'entraînement)
//   routeBuffs: {force:false, garde:false, charme:false, encens:false},
//   pending: null,               // au plus un effet en attente : {kind:"defi_lou", stake:1}
//   hint: null,                  // type conseillé par Hortense, affiché en tête de carte
//   practice: false,             // reprise d'entraînement : aucun déblocage permanent
//   resolved: false,             // fin de Route déjà traitée (empêche une double résolution)
//   log: { captures:[], events:[], fierce:0, evolutions:[], lou:null, outcome:null }, // bilan raconté
//   startedAt: 0,
// }
```

Ce qui ne figure pas dans `run`, parce qu'on le recalcule :
- la carte, depuis `(routeId, seed, gen)` ;
- les événements déjà vus et les campements visités, depuis `path` ;
- le temps de jeu, déjà dans `stats.playMs`.

### 3.5 Cycle de vie d'une étape

```
CARTE ─(clic ou Entrée sur une case atteignable)→ ÉTAPE ─→ RÉSOLUTION ─→ CARTE | FIN DE ROUTE | DÉFAITE
```

| Phase | Ce qui se passe | Garde-fous |
|---|---|---|
| Entrée | `enterNode(id)` vérifie que `phase === "map"` et que `id ∈ reachable(run)`, puis passe à `phase = "node"` et `pos = id`. | Un second clic est ignoré, puisque la phase a changé. Une case non atteignable ne s'active ni au clavier ni à la souris. |
| Étape | Combat, événement, PNJ, trouvaille, campement ou Veillée. | Le verrou `busy` couvre les animations. |
| Résolution | `resolveNode(id, outcome)` : applique les effets, verse les récompenses (une seule fois, marquée sur la case), fait avancer la quête et le défi, alimente le Carnet et `log`, ajoute `id` à `path`. | Idempotente : rappelée sur une case déjà dans `path`, elle ne fait rien. |
| Retour | `phase = "map"`, puis `showMap()`. Après le gardien : `endRoute(outcome)`. | `endRoute` vérifie `run.resolved`. |

**Règles :**
- **Le contexte de victoire** : `afterVictory()` décide d'après le **contexte du combat**
  (`enemy.ctx` : `"wild"`, `"fierce"`, `"event"`, `"guardian"`), pas d'après la nature de la case.
  Un combat déclenché par `nid` sur une case `event` n'offre donc pas la récompense « 1 parmi 3 ».
- **Le compteur d'étapes** : les étapes terminées valent `path.length − 1`, et la rangée atteinte
  vaut la rangée de `pos`. Perdre devant le gardien, c'est 9 étapes terminées, rangée 10 atteinte.

### 3.6 Branchements dans le code existant

| Fonction existante | Changement |
|---|---|
| `startGame(line)` (main.js) | Prend `(line, routeId, guardianChoice)`. Crée `run` avec la graine `(Date.now() ^ (Math.random()*2**32)) >>> 0`, puis affiche la carte. Un appel sans `routeId` reste possible : il donne l'Au-delà. |
| `nextEnemy()` (battle.js) | Devient `nextEnemy(spec)`. Avec `spec = {line, lvl, si, ctx}`, elle construit cet adversaire. Sans `spec`, comportement actuel (Au-delà). Le code Alpha est extrait en `makeAlpha(line, lvl)`. |
| `afterVictory()` (battle.js) | Mode route : `resolveNode` selon `enemy.ctx`, puis la carte, `pickReward()` (après `fierce`) ou `endRoute` (après `guardian`). Mode infini : inchangé. |
| `tryCapture()` (battle.js) | Si `enemy.ctx === "guardian"` et PV > 25 %, le bouton Capsule est désactivé avec la raison. La chance passe par `captureChance()` de `rules.js`. Le bonus de `brume` y entre comme un multiplicateur, avec le plafond de 0,95. |
| `enemyFaints()` (battle.js) | Les calculs d'XP et de niveau passent par `applyXp()` de `rules.js` ; les messages et animations restent ici. |
| `enterCamp()` (camp.js) | Paramètre `kind` : `"camp"` (soin complet) ou `"vigil"` (Veillée : 50 % de PV, réanimation à 25 %, états retirés). En mode route : pas de `camps` ni de `bossPending`, sortie vers la carte, `run.lastCamp` mis à jour. `campSnapshot` est pris après le soin, comme aujourd'hui. |
| `maybeNpc()` (camp.js) | Extrait en `npcEncounter(npcIdx, forced)`, réutilisé par l'étape PNJ, avec le filtre de faisabilité des quêtes (`CONTENU.md` §5.3). |
| `gameOver()` (main.js) | En mode route : enregistre le résultat officiel (sauf en entraînement), puis propose « Nouvelle Route » et « S'entraîner depuis le dernier campement ». La reprise recharge `campSnapshot` avec `practice = true`. |
| `saveCode()` / `loadCode()` (camp.js) | v2 (section 6). |
| `refreshBars()` (engine.js) | Bas de console : « RANGÉE 4/10 » en mode route, « STREAK · CAMP DANS » dans l'Au-delà. |
| `say(txt, hold)` (engine.js) | Un clic ou une touche pendant la frappe affiche le texte entier tout de suite, ce qui raccourcit les parties sans rien retirer. |

**Nouvelles fonctions transverses** :

| Fonction | Rôle |
|---|---|
| `showMap()` | Affiche la carte. |
| `enterNode(id)`, `resolveNode(id, outcome)` | Section 3.5. |
| `pickReward()` | Affiche les cartes éligibles (`CONTENU.md` §3) et attend le choix. |
| `endRoute(outcome)` | Écrit l'Héritage (sauf en entraînement), compose le bilan raconté et affiche l'écran de fin. |
| `toBeyond()` | Bascule dans l'Au-delà (section 3.8). |

### 3.7 Bonus « jusqu'à la fin de la Route »

`buffs[k]` reste le compteur actuel de combats. On ajoute `run.routeBuffs[k]`, et chaque test de
bonus passe par :

```js
// Un bonus durable ne vaut que sur une Route en cours : il s'éteint dans l'Au-delà.
const buffActive = k => buffs[k] > 0 || !!(run && run.mode === "route" && run.routeBuffs[k]);
```

Les quatre tests à remplacer :
- `buffs.force>0` dans `playerAttack` ;
- `buffs.garde>0` dans `enemyTurn` ;
- `buffs.charme>0` dans `tryCapture` ;
- `buffs.encens>0` dans `enemyFaints`.

Un bonus temporaire et un bonus durable identiques ne se cumulent pas : `buffActive` renvoie un
booléen, il n'additionne rien.

### 3.7 bis XP d'équipe (D26)

- **Suivi** : chaque K.O. sur une Route ajoute son XP de base à `run.log.xp` (`battle.js`).
- **Réserve** : à la victoire, `endRoute` pose `run.reserve` = moitié de `run.log.xp`, donnée par
  parts (un sixième, arrondi au-dessus) depuis l'écran de fin, équipe et Boîte. En quittant
  l'écran, `spendReserve` partage le reste à parts égales.
- **Entraînement** : au campement d'une Route (`peutEntrainer`, jamais à la Veillée), 1 Potion
  donne 60 × rangée XP à une créature au choix.
- **Règles** : tout passe par `giveXp` (`camp.js`), qui appelle `applyXp` et compte les évolutions.

### 3.8 Passage à l'Au-delà

La récompense du gardien est versée avant l'écran de fin. `toBeyond()` applique ensuite cette table :

| Élément | Transmis |
|---|---|
| Équipe, Boîte, objets, PV, états | Oui |
| Bonus temporaires (`buffs`) | Oui, avec leur durée restante |
| Bonus durables (`run.routeBuffs`) | Non |
| Quête propre à la Route, défi de Lou | Non (le défi en attente rend sa mise) |
| Série (`streak`), `camps`, `bossPending` | Remis à zéro |

`run.mode` passe à `"infini"`, et `nextEnemy()` repart sans `spec`.

## 4. Écrans

| Écran | État |
|---|---|
| `#v-title` | + bouton « Carnet ». « Nouvelle aventure » reste. |
| `#v-pick` | Départs tirés de `legacy.starters()`. Les départs verrouillés apparaissent en silhouette, avec leur condition ; les départs débloqués affichent leur provenance. Choix de la Route, puis du gardien (« au hasard » ou dans la liste, si débloqué). |
| `#v-map` (nouveau) | La carte (section 5). |
| `#v-battle` | Inchangé, sauf la Capsule conditionnelle contre le gardien. |
| `#v-camp` | Inchangé, sauf le texte de la note, la Veillée et la sortie vers la carte. |
| `#v-event` (nouveau) | Réutilise la mise en forme `.npcbox` : illustration (PNJ ou créature), texte, 2 boutons, chacun avec son gain réel ou la raison de sa désactivation. |
| `#v-reward` (nouveau) | 1 à 3 cartes, dans le même style que `#v-pick`. |
| `#v-route-end` (nouveau) | Bilan raconté, chiffres, déblocages, puis « Au-delà », « Reprendre ce chemin » (lot 5) et « Titre ». |
| `#v-over` | Textes selon le mode, et la reprise d'entraînement. |
| `#v-carnet` (nouveau) | Départs et provenances, Routes, Carnet, code d'Héritage, état du stockage. |

## 5. L'écran de carte (`map.js`)

**Rendu.** Une colonne défilante de 11 rangées.
- **Fond** : un dégradé CSS herbes puis forêt, remplaçable par une image peinte (lot 6).
- **Sentiers** : des lignes SVG, sous les étapes.
- **Étapes** : de vrais `<button>` HTML posés en absolu par-dessus.
- **États** : parcourue (trait plein), courante (pulsation), atteignable (contour épais),
  inatteignable (grisée). Chaque état porte aussi un motif ou une forme, jamais la couleur seule.

**Contenu d'un bouton d'étape** (carte cachée, D29) :
- **une icône** en `aria-hidden` (planche `images/icones.png` pour le campement) ;
- **un libellé visible court** : la nature seule (« Combat », « Événement », « Camp ») ; le gardien
  seul est nommé ;
- **un libellé accessible réduit à la nature** : `aria-label="Case de combat, rangée 3. Atteignable."`.
  Le type, le niveau et l'événement se découvrent en entrant, au lecteur d'écran comme à l'œil.

**Chemins encore possibles.** Au survol ou au focus d'une case atteignable, `descendants(map, id)`
éclaire ses descendants et estompe le reste. Aucun texte ne le double (D28) : c'est de
l'affordance, et la nature des cases suivantes reste lisible case par case.

**Écran fixe (D30).** La vue garde les 330 px de l'écran de combat. La carte (11 rangées de 62 px)
glisse dans une fenêtre de 4 rangées : `cadrer(bas)` fixe la rangée du bas, les flèches ▲ ▼ changent
de page, le focus d'une case ramène sa rangée à l'écran, et la fenêtre ne défile jamais d'elle-même.

**Bandeau et panneaux (D28).** Le bandeau montre la Route et le gardien annoncé. Deux boutons ouvrent
un panneau en surimpression (`role="dialog"`, carte derrière en `inert`, Échap ou Fermer rendent
le focus au bouton) :
- **?** : la légende et, s'il a été donné, le conseil d'Hortense ;
- **Équipe** : l'équipe (PV, état, K.O.), le sac en icônes, les bonus actifs, la quête, la Boîte en
  lecture seule hors campement.

**Interaction** :
- **Clic ou Entrée** ouvre l'étape, sans double confirmation.
- **Retour sur la carte** : la fenêtre se recadre sur la position, puis focus sur la première case
  atteignable.

## 6. Sauvegarde et Héritage

### 6.1 Code de partie v2

**Encodage** : celui d'aujourd'hui, `btoa(unescape(encodeURIComponent(JSON)))`, qui gère déjà
l'Unicode.

**Champs** : on ajoute `v:2` et `run` (section 3.4). On ne sauvegarde qu'au campement ou à la
Veillée, dans un état stable, sans animation ni récompense en cours. Le code ne contient jamais
`campSnapshot`, ce qui évite un point de reprise imbriqué.

**Validation au chargement**. Un code refusé ne modifie ni la partie en cours ni l'Héritage.

| Cas | Réponse |
|---|---|
| Illisible (base64 ou JSON) | « Ce code ne ressemble pas à un code de Route 1. » |
| `v` inconnu, ou `gen` plus récent que le jeu | « Ce code vient d'une version différente du jeu. » |
| Lignée ou stade inexistant, `pos` absent de la carte régénérée, inventaire hors plafonds, équipe vide ou de plus de 3 | Refus, avec le premier message. |
| `v:1` | Chargé en Au-delà (`mode:"infini"`). |
| Code d'Héritage (`h:1`) | Importé par fusion (section 6.2), sans lancer de partie ; on dit ce qui a été ajouté. |

**Fichier de référence** : un code v1 réel, copié de `save.txt` (ignoré par Git) vers
`tests/fixtures/code-v1.txt`, qui lui est versionné. Il sert de référence au test.

### 6.2 Héritage

**Stockage** : clé `localStorage` `route1.heritage`, objet versionné.

```js
{ v:1,
  starters: { Son:{from:null}, Eau:{from:null}, Plante:{from:null},
              Poison:{from:{route:"lisiere", stage:"vasaroi"}} },  // provenance du déblocage
  routes: { lisiere: {cleared:0, guardianPick:false, clearedWith:[], lastPath:null} },
  seen: {}, caught: {}, obtained: {},   // par id de stade
  events: {},                           // id → nombre de découvertes
  guardians: {},                        // id de stade → {beaten:n, caught:n}
  ach: {},                              // succès de l'Héritage
  rival: null }                         // lot 7 : {wins, losses, lastRoute, lastResult}
```

**Règles :**
- **Lecture et écriture** : `legacy.load()` et `legacy.save()`, dans un `try/catch`. En cas d'échec,
  on travaille en mémoire et l'écran Carnet l'affiche.
- **Quand on écrit** : à la fin d'une Route, à la capture d'un Alpha, à une créature vue ou
  capturée, à un événement découvert. Jamais pendant une animation, ni en entraînement pour les
  déblocages (les découvertes, elles, sont gardées).
- **Fusion à l'import** : union des ensembles (départs, Routes, vus, capturés, événements, succès) et
  maximum des compteurs. Importer deux fois le même code ne change rien.

## 7. Accessibilité (WCAG 2.1 AA)

**Exigences des nouveaux écrans :**
- **Clavier** : tout se fait au clavier (Tab, Entrée, Espace). Ordre de tabulation sur la carte :
  Équipe, ?, cases atteignables de gauche à droite, flèches de page.
- **Information** : jamais par la couleur seule. Le type est écrit ; l'icône est doublée d'un
  libellé.
- **Survol** : tout ce qu'il montre est aussi disponible au focus et au clic.
- **Liens entre cases** : le dessin SVG n'est pas doublé de texte depuis D28 ; chaque case
  atteignable dit sa nature et sa rangée, ce qui suffit à choisir sur une carte cachée.
- **Contraste** : texte à 4,5:1, contours de case et focus à 3:1. Focus visible, jamais supprimé, y
  compris après chaque changement d'écran.
- **Cibles** : 44 × 44 px visés, 24 × 24 px au minimum.
- **Petit écran** : carte lisible et utilisable à 320 px de large.
- **Changement d'écran** : le focus va au titre ou au premier élément utile.
- **Annonces** : `#msg` devient une région `aria-live="polite"`. Les messages de combat y sont
  regroupés par tour, pour ne pas saturer les lecteurs d'écran.
- **Mouvement** : `prefers-reduced-motion` est déjà géré globalement dans `screens.css`. Aucune
  animation obligatoire ne retarde une décision.

**Dette existante, traitée dans le lot 2 (la carte en dépend)** :
- `#msg` n'est pas en `aria-live` ;
- les cartes de `#v-pick` sont des `div` cliquables ;
- des boutons du campement ne portent qu'un symbole (« 📊 »), sans libellé accessible.

## 8. Tests et simulation

Tout vit dans `route-1-src/tests/`, lancé par Node, sans dépendance.

| Test | Ce qu'il vérifie | Comment |
|---|---|---|
| `route.test.js` | Le contrat de 3.3, avec énumération exhaustive des chemins sur 10 000 graines ; le déterminisme ; la faisabilité des quêtes proposées. Publie les mesures. | `vm.createContext` charge `rng.js`, `routes-data.js` et `route.js`. |
| `rules.test.js` | `rules.js` reproduit exactement l'ancien comportement : mêmes dégâts, même XP, même capture avec un `rnd` fixé. | Comparaison avec des valeurs de référence relevées avant extraction. |
| `events.test.js` | Chaque événement avec un inventaire vide, plein, une équipe complète, une créature active K.O., et en rangée 8. Il vérifie : au moins une issue possible, aucun effet mortel, des plafonds respectés. | Appels directs aux effets, sans DOM. |
| `simu.js` | L'équilibrage (ci-dessous). | Charge `rules.js`, `route.js`, `data.js` et les effets d'`events.js`. |
| `e2e.mjs` | Parcours réel et cas difficiles (ci-dessous). | Chrome sans interface, piloté par le protocole DevTools (WebSocket Node natif). |

**Ce que couvre `e2e.mjs` :**
- **Parcours** : titre, départ, carte, 10 étapes, gardien, bilan, Au-delà (3 combats).
- **Cas difficiles** :
  - un double clic sur une case ;
  - une défaite avant et après un campement, puis la reprise d'entraînement, qui ne débloque rien ;
  - une sauvegarde v2 rechargée ;
  - le code v1 de référence ;
  - des codes invalides, sans effet sur la partie ;
  - un `localStorage` qui lève une erreur ;
  - un parcours au clavier seul ;
  - une largeur de 320 px.
- **Console** : aucune erreur, en `file://` comme en tout-en-un.

**Simulation.** Mêmes graines pour comparer les bots et les versions de réglage, puis un second jeu
de graines jamais vu pour vérifier qu'on n'a pas réglé sur mesure.

| Bot | Stratégie | Ce qu'il détecte |
|---|---|---|
| Prudent | Campement de mi-parcours, soins ; évite les féroces sous 60 % de PV | La cible principale |
| Fonceur malin | Combats et féroces, mais se soigne sous 30 % | La viabilité du risque |
| Optimisateur | Cherche les avantages de type et les bonus durables | Les stratégies dominantes |
| Collectionneur | Combats des types qui lui manquent, capture souvent | L'économie des capsules, la capture sans XP |
| Pacifiste | Évite les combats autant que le contrat le permet | Le manque d'XP structurel |
| Aléatoire | Un choix valide au hasard | L'accessibilité naturelle |

**Indicateurs**, par bot, par départ, par gardien et par couple départ/gardien :
- victoires ;
- défaites par rangée ;
- combats par trajet ;
- niveau au gardien (médiane, 10e et 90e centiles) ;
- passage au campement de mi-parcours ;
- taux de capture par tentative ;
- capsules, Potions et Rappels restants à la fin ;
- gains perdus aux plafonds ;
- choix de chaque carte de récompense ;
- quêtes proposées impossibles ;
- événements sans issue utile ;
- cartes de secours.

Cibles : `GDD.md` §6.4. Le lot 3 est un **pré-équilibrage**, refait après le lot 4.
