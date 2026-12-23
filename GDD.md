# Route 1 : document de conception (GDD)

État : conception de la refonte « Routes », version 2 du 2026-12-18. Elle intègre une relecture
externe complète, triée point par point (décisions D10 et suivantes). Ce document fait foi sur le
*quoi* et le *pourquoi*. Le reste est réparti ainsi :
- le *comment* : `docs/ARCHITECTURE.md` ;
- l'ordre de travail : `docs/FEUILLE-DE-ROUTE.md` ;
- les textes et les tables : `docs/CONTENU.md` ;
- les choix tranchés : `docs/DECISIONS.md`.

**Une seule source de vérité pour les chiffres : les données du moteur.** L'annexe A recopie les
règles réelles du code au 2026-12-18. Si le code change, l'annexe suit.

## Récit d'ouverture

Au bout du village, la route s'arrête à la Lisière : des hautes herbes, puis la forêt. Personne
ne sait vraiment ce qui vit là-haut, sous les grands arbres, sauf qu'on l'entend gronder certains
soirs. Tu pars avec un seul compagnon, quelques capsules et le conseil de Mamie Hortense : « Ne
traverse pas tout droit. Regarde la route avant d'y mettre les pieds. »

## 1. Le jeu en une phrase

Un jeu de capture et de combat de créatures, au tour par tour, où chaque partie est une **Route** :
une carte à embranchements qu'on lit d'un coup d'œil et qu'on traverse en choisissant ses étapes,
jusqu'au gardien qui l'attend au sommet.

**La phrase qu'on veut entendre devant le gardien** : « Si j'avais pris l'autre chemin, cette partie
aurait été complètement différente. »

## 2. Ce qui ne va pas aujourd'hui

Le combat est bon : mise en scène, capture en 3 secousses, évolutions, états. Ce qui manque, c'est
tout ce qui l'entoure :

- **Aucune décision entre deux combats.** L'adversaire est tiré au hasard (`nextEnemy()`), le
  campement arrive tout seul toutes les 3 victoires, l'Alpha tous les 3 campements.
- **Aucun but.** Seule la défaite termine la partie ; le score est la série de victoires.
- **Aucune usure.** Le campement soigne tout toutes les 3 victoires : potions et rappels comptent
  peu, le risque ne dure jamais.
- **Aucune trace.** Rejouer donne la même partie avec un autre départ, et rien ne reste entre deux
  parties.

## 3. Piliers, émotions, identité

### 3.1 Piliers

Chaque idée nouvelle se juge contre ces quatre piliers. Une idée qui n'en sert aucun est refusée.

1. **Lire la route, puis choisir.** La carte entière est visible dès le départ, avec assez
   d'information pour prévoir son trajet (« je passe par la source avant la forêt »). Chaque choix
   a une contrepartie lisible.
2. **Simple à prendre, riche à maîtriser.** On joue au clic, sans tutoriel ; de courts textes en
   situation suffisent. Aucun nouveau chiffre à apprendre : les types, les PV et les objets
   existants suffisent.
3. **Une partie se termine.** Une Route dure 15 à 20 minutes et finit par une victoire ou une
   défaite nette. Le mode infini reste, mais après.
4. **Chaque partie laisse une trace.** L'Héritage débloque des *choix* (départs, Routes, Carnet),
   jamais de la puissance.

### 3.2 Émotions visées, par ordre de priorité (D18)

1. **L'attachement aux compagnons** : « Je n'aurais pas réussi sans cette petite créature. »
2. **La satisfaction d'un trajet préparé** : « J'avais bien préparé mon équipe. »
3. **La surprise des rencontres** : « Je n'aurais jamais imaginé finir comme ça. »

La difficulté sert ces émotions ; elle n'est jamais la seule raison de rejouer.

### 3.3 Capture et trajet

**La capture est le plaisir immédiat, le trajet la profondeur stratégique.** Le joueur vient pour
les créatures et revient pour essayer d'autres chemins. Ni la capture ni le K.O. ne doit être
systématiquement préférable :
- le K.O. rapporte de l'XP et une capsule ;
- la capture rapporte une créature, mais ni XP ni capsule, ce qui en fait un investissement
  (annexe A, déjà vrai dans le code).

## 4. Non-objectifs et budgets de complexité

### 4.1 Ce que la refonte ne fera pas

- pas de monnaie, de boutique ni d'artisanat ;
- pas de statistiques détaillées, de précision d'attaque, de talents ni de natures ;
- pas d'amélioration permanente entre les parties, même petite (pas d'objet offert au départ) ;
- pas de serveur : un seul fichier HTML, qui se partage tel quel ;
- pas d'événement qui modifie la carte après qu'on l'a lue ;
- pas de recopie d'un jeu existant : on s'inspire de genres (jeux à carte d'embranchements, jeux de
  capture), pas d'une œuvre précise. Créatures, personnages et objets restent originaux.

### 4.2 Budgets (plafonds de conception)

La richesse vient des interactions entre quelques règles, pas du nombre de règles. Pour dépasser un
plafond, il faut une nouvelle décision.

| Élément | Maximum |
|---|---:|
| Créatures dans l'équipe | 3 |
| Quêtes actives | 1 |
| Défi en attente (défi de Lou) | 1 |
| Choix par événement | 2 |
| Cartes de récompense après une rencontre féroce | 3 |
| Rencontres féroces sur un chemin complet | 2 |
| Créatures du Rival | 3 |
| Gardien par Route | 1 |
| Nouveaux indicateurs chiffrés à l'écran | 0 |

## 5. Structure d'une partie

```
Titre → Choix du départ (et du gardien, si débloqué) → [ Route : carte ⇄ étapes ] → Gardien
      → Fin de Route (bilan raconté) ├→ Au-delà (mode infini actuel)
                                     └→ Titre (Héritage mis à jour)
```

### 5.1 La Route

- **Une carte verticale, lue de bas en haut**, de L + 1 rangées : **L = 15 pour une Route**,
  **10 pour le Quotidien** et pour les parties commencées avant la vague 2 (D55) :
  - rangée 0 : le départ, 1 case, 2 successeurs ;
  - rangée 1 : **2 étapes** ;
  - rangées 2 à L − 2 : 2 à 4 étapes, **3 ou 4 sur les rangées de campement** (5, puis 10 pour 15) ;
  - rangée L − 1 : la Veillée, campement final obligatoire, 1 case ;
  - rangée L : le gardien, 1 case.
- **Les sentiers** : chaque étape est reliée à 1 ou 2 étapes de la rangée suivante. Les sentiers
  se séparent et se rejoignent ; ils ne se croisent jamais.
- **Le trajet** : on avance d'une rangée par étape, sans retour. Une Route fait **exactement
  L étapes, gardien compris** (15, ou 10 pour le Quotidien).
- **La graine** : la carte est tirée d'une graine. Deux parties diffèrent ; une même graine (et une
  même version du générateur) redonne la même carte.
- **Ce que garantit chaque chemin complet** (contrat détaillé dans `ARCHITECTURE.md` 3.3) :
  - entre 4 et 8 combats de carte (sauvages ou féroces) avant le gardien ;
  - au plus 2 rencontres féroces, jamais sur deux rangées consécutives ;
  - au moins 3 embranchements où les deux successeurs relèvent de familles différentes
    (combat, soin, ressources, rencontre) : de vrais choix ;
  - au moins un chemin passe par un campement de mi-parcours, et au moins un l'évite.

### 5.2 Les étapes

> **Mis à jour le 2026-12-21** : la carte est cachée (D28). Une case ne montre que sa nature ; la
> colonne « Ce qu'affiche la carte » ci-dessous décrit désormais ce que l'étape révèle à l'arrivée.
> Aides à l'écran réduites (D29), écran fixe (D30), XP d'équipe (D26), Routes par niveau (D25).

Chaque étape montre sur la carte ce qu'il faut pour décider. Le détail se découvre sur place.

| Étape | Ce qu'affiche la carte | Ce qui s'y passe | Contrepartie |
|---|---|---|---|
| Combat sauvage | Type et niveau | Un combat contre une lignée de ce type. | Usure. Gains : XP, capsule, objet possible, capture possible. |
| Rencontre féroce | Crâne, type, niveau, « récompense au choix » | Adversaire d'un stade de plus et de +3 niveaux. Victoire : 1 récompense au choix parmi 3 au plus. | Gros risque d'usure. Absente des rangées 1 et 2. |
| Événement | **Son nom et un indice** (« Source · soins », « Nid agité · danger ») | Une courte scène à 2 issues (`docs/CONTENU.md`). | Chaque issue a un prix ou un risque. |
| PNJ | Le visage et le nom (« P'tite Lou · défi ») | Une quête ou une réplique. | Une étape sans XP. |
| Trouvaille | Coffre | Un objet, sans combat. | Une étape sans XP. |
| Campement | Feu de camp | Soin complet, Boîte, code de sauvegarde. | Une étape sans XP. |
| Veillée (rangée 9) | Feu de camp, plus grand | Soin partiel (§5.4), Boîte, code de sauvegarde. | Obligatoire. |
| Gardien | Nom, type, niveau, « ALPHA » | L'Alpha de la Route. | La fin de la Route, quoi qu'il arrive. |

**Le campement de mi-parcours.** La rangée 5 en propose au moins un, sur une branche que certains
chemins évitent : se soigner ou pousser pour l'XP, c'est le choix central de la Route.

**Les chemins encore possibles.** Survoler une étape atteignable, ou lui donner le focus, éclaire
toutes les étapes qu'elle laisse accessibles et éteint les autres. On voit ce qu'on abandonne avant
de cliquer.

**Le compagnon conseillé.** Pour un combat ou une rencontre féroce, la carte indique lesquels de tes
compagnons ont une attaque efficace contre ce type, d'après leurs vraies attaques et la table
`EFF`. Ni probabilité de victoire ni classement : une ligne courte, qui apprend les types en jouant.

**Toujours visibles sur la carte** :
- l'équipe, avec PV, états et K.O. ;
- capsules, Potions, Rappels ;
- bonus actifs ;
- le gardien ;
- la quête ou le défi en cours.

On ne doit jamais ouvrir trois écrans pour savoir si on peut prendre un risque.

### 5.3 Environnements

Chaque Route favorise certaines lignées. Un combat sauvage tire sa lignée dans le groupe de
l'environnement 80 % du temps, et parmi les autres lignées 20 % du temps, jamais dans celle du
gardien : il garde sa surprise de forme, pas de type.

**Route 1, la Lisière**, seule Route du premier chantier :
- rangées 1 à 4, les hautes herbes : Plante, Électrik, Eau (les mares) ;
- rangées 5 à 8, la forêt : Plante, Poison, Spectre. Le fond s'assombrit, les adversaires montent ;
- gardiens possibles : les Alphas Sylvorak (Plante), Fulgurix (Électrik), Vasaroi (Poison) et
  Spectroi (Spectre).

**Routes suivantes**, une à la fois. Elles apportent aussi les gardiens des lignées que la Lisière
n'offre pas :

| Route | Lignées favorisées |
|---|---|
| Marais | Poison, Eau, Spectre |
| Carrière | Roche, Électrik, Son |
| Col gelé | Glace, Eau, Dragon |
| Volcan | Son, Roche, Dragon |

### 5.4 La Veillée et le gardien

**La Veillée (rangée 9, D11)** n'efface pas la Route, elle la conclut :
- chaque créature vivante de l'équipe récupère 50 % de ses PV max ;
- chaque créature K.O. revient à 25 % ;
- les états sont retirés.

Le gardien reste à la portée d'un parcours difficile, mais la façon de traverser la forêt compte
jusqu'au bout.

**Le gardien** :
- **annoncé dès le départ** : nom, type, niveau et mention ALPHA, en tête de carte. On capture en
  chemin ce qui le bat ;
- **un Alpha** : stade 3, niveau 14, PV ×1,6, attaque ×1,25 (multiplicateurs actuels, mesurés par
  la simulation avant toute retouche) ;
- **capturable seulement sous 25 % de ses PV.** La condition s'affiche avant et pendant le combat :
  au-dessus, le bouton Capsule est désactivé avec « Il faut encore l'affaiblir. ». Une tentative
  ratée coûte la capsule et le tour. Le joueur doit d'abord dominer le gardien, puis choisir :
  tenter la capture pour l'Héritage, ou assurer le K.O. ;
- **le Rival** (lot 7) sera un second gardien, **choisi** avant le départ et jamais imposé.

### 5.5 Fin de Route

- **Victoire** sur le gardien, par K.O. ou par capture :
  - on résout d'abord sa récompense normale ;
  - puis l'écran de fin : un **bilan raconté** de 3 ou 4 phrases tirées du trajet réel (« Tu n'as pas
    beaucoup dormi. », « Le gardien a finalement décidé de voyager. »), les étapes, la durée, l'équipe
    et les déblocages ;
  - puis le choix entre l'**Au-delà** (le mode infini actuel, inchangé, avec l'équipe) et le
    **titre**.
- **Défaite, toute l'équipe K.O. (D10)** : la Route est **terminée officiellement**.
  Le résultat et les découvertes faites sont enregistrés. Deux possibilités ensuite :
  - une **nouvelle Route** ;
  - la **reprise d'entraînement** au dernier campement visité. On peut s'y exercer, mais une victoire
    à l'entraînement ne débloque rien. Les créatures vues et les événements découverts vont quand même
    au Carnet.
- **Reprendre ce chemin** (lot 5) : depuis le bilan, rejouer la même carte (même graine) avec un
  autre départ, sans rien garder de l'ancienne partie.

## 6. Économie et équilibrage de départ

Les valeurs du moteur actuel sont dans l'annexe A. Ce qui suit est **propre à la Route**. Tous ces
chiffres sont des points de départ, à régler par la simulation (`ARCHITECTURE.md` §8).

### 6.1 Niveaux des adversaires

- **Combat sauvage** : niveau `3 + rangée`, plus 0 ou 1 au hasard, soit 4-5 en rangée 1 et 11-12 en
  rangée 8. Le stade suit le niveau, comme aujourd'hui (`stageForLvl`).
- **Rencontre féroce** : niveau de la rangée +3, et un stade de plus que celui que donnerait le
  niveau, dans la limite du stade 3.
- **Gardien** : niveau 14, stade 3.

Le niveau ne suit plus celui du joueur : celui qui progresse vite doit *sentir* qu'il domine. La
simulation vérifie le niveau minimal viable devant le gardien, et pas seulement le niveau médian.

### 6.2 Ressources sur la Route

**Ce qui reste comme aujourd'hui** :
- +1 capsule par K.O. (pas par capture) ;
- +1 Potion toutes les 2 victoires (versée sur un K.O., voir annexe A) ;
- plafonds à 6 capsules, 5 Potions et 3 Rappels. On ne les relève pas : ce sont eux qui donnent de
  la valeur à la dépense.

**Ce qui change** :
- **Gain au-delà d'un plafond** : le gain est partiel, et l'excédent perdu est annoncé (« Ton sac ne
  peut pas en contenir davantage. »).
- **Tirages garantis** (trouvaille, cartes) : ils excluent les objets déjà au plafond tant qu'un
  autre est possible.
- **Quand un choix fait gagner un objet**, on annonce le gain réel avant de valider : « +2 Potions
  (1 place). »

### 6.3 Récompense « 1 parmi 3 »

Après une rencontre féroce gagnée, on propose 3 cartes tirées d'une table (`docs/CONTENU.md` §3),
**filtrées par pertinence** :
- jamais un bonus durable déjà possédé ;
- jamais un Repos si personne n'est blessé ;
- jamais des capsules si le sac est plein.

S'il reste moins de 3 cartes éligibles, on en propose moins. Les bonus durables valent jusqu'à la
fin de la Route et **ne passent pas dans l'Au-delà**.

### 6.4 Cibles de réglage

**Mesurées par la simulation** (détail et indicateurs : `ARCHITECTURE.md` §8) :

| Mesure | Cible |
|---|---|
| Parties bloquées, chemins impossibles, quêtes impossibles à leur proposition | 0 % |
| Victoire du bot prudent | 55 à 70 % |
| Écart de victoire entre départs | moins de 15 points |
| Niveau au gardien | médiane entre 11 et 14 ; 10e centile ≥ 10 |
| Campement de mi-parcours pris par le bot équilibré | 25 à 75 % |
| Carte de récompense choisie quand elle est proposée | alerte au-delà de 80 % ou sous 10 % |

L'agressivité intelligente doit rester viable : aucune cible n'impose qu'un style risqué perde.

**Mesurées en partie test** : durée médiane de 15 à 20 minutes. Budget indicatif :
| Étape | Budget |
|---|---|
| Départ | 1 min |
| 4 combats | 6 min |
| 1 féroce | 2 min |
| 3 étapes sans combat | 2 min 30 |
| Décisions de carte | 2 min |
| Veillée | 45 s |
| Gardien | 3 min |
| Bilan | 30 s |

Un clic passe le texte en cours ; aucune attente décorative n'est obligatoire.

## 7. L'Héritage (entre les parties)

Ce qui reste d'une partie, gagnée ou perdue. Règle d'or : **on débloque des choix, pas de la
puissance**.

| Débloqué | Condition exacte | Effet |
|---|---|---|
| **Départs** | Capture **officielle** d'un Alpha de la lignée, sur une Route ou dans l'Au-delà | La lignée devient un départ. On part de 3 (Son, Eau, Plante) et on monte jusqu'à 9. Le départ garde sa **provenance** (« Débloqué après ta rencontre avec le Vasaroi Alpha de la Lisière. Il paraît qu'il te reconnaît. »). |
| **Routes** | Première victoire officielle sur le gardien, par K.O. ou par capture | La Route suivante s'ouvre. |
| **Choix du gardien** (D19) | Route franchie une fois | Au départ de cette Route : « Gardien : au hasard », ou un gardien choisi dans sa liste. On peut viser une lignée sans attendre le bon tirage ; la capture reste difficile. |
| **Carnet** | Jouer | Créatures vues (apparues à l'écran) et capturées (avec une capsule ; une créature reçue par événement compte comme vue et obtenue, pas capturée) ; événements découverts ; gardiens vaincus et capturés ; départs avec lesquels chaque Route a été franchie ; dernier trajet réussi. **Pas de record de temps**, qui pousserait à sauter le contenu. |
| **Le Rival** (lot 7) | L'affronter en combat officiel | Score des victoires et des défaites, dernière Route, dernier résultat. Il change ses répliques, jamais sa force. |

**Les parties d'entraînement** ne débloquent rien de permanent. Un abandon garde les découvertes
déjà faites.

**Le stockage** : l'Héritage vit dans le navigateur. Un **code d'Héritage** le transporte ; son
import se **fusionne** avec l'existant :
- union des départs, des Routes, des découvertes et des succès ;
- maximum des compteurs, jamais leur somme, pour qu'importer deux fois le même code ne double
  rien.

## 8. Ce qui reste tel quel

Le combat et sa mise en scène, la capture, les évolutions, les états, les 27 créatures et leurs
sprites, le Monstridex, les PNJ et leur humour, les quêtes (elles s'obtiennent à l'étape PNJ), la
Boîte (échanges au campement seulement), les 12 succès, le code de sauvegarde (v2, qui relit la v1)
et le mode infini, devenu l'Au-delà, avec sa série, ses 4 bonus temporaires et ses quêtes.

Ce qui appartient à l'Au-delà n'est pas forcément repris sur la Route : on protège l'existant, sans
l'empiler dans chaque mode.

## 9. Idées en réserve

Elles n'entrent dans un lot que si une partie test montre un manque qu'elles comblent.

- **La Greffe** : relâcher une créature pour greffer son attaque sur une autre. Mécanique forte,
  mais elle ajoute sacrifices, exceptions et interface. Le risque : on capturerait pour sacrifier,
  et la construction d'équipe s'appauvrirait. On n'y revient que si la composition d'équipe manque
  de profondeur en partie test.
- **Les Routes à deux visages** : variantes d'une même Route (tranquille, agitée, sous la pluie),
  obtenues en changeant seulement les paramètres de génération. Lot 8.
- **La chance d'état** : comparer 7, 12 et 20 % en simulation, sur les mêmes graines. À 20 %, au
  moins un état touche 67 % des combats de 5 attaques ; le hasard pèserait trop sur les défaites.

Abandonnée : l'attaque forte limitée à une fois par combat (une règle de plus pour un problème
non diagnostiqué).

## Annexe A. Règles réelles du moteur (code au 2026-12-18)

Références : `data.js`, `rules.js` (règles pures, depuis le lot 0) et `battle.js`. Valeurs vérifiées par `tests/rules.test.js`. « Infini » désigne le mode actuel, futur Au-delà.

| Règle | Valeur dans le code |
|---|---|
| **Départ** | Stade 1, niveau 5. Ressources : 4 capsules, 3 Potions, 1 Rappel. |
| **PV et attaque** | PV max = PV du stade + 4 × (niveau − 1). Attaque = attaque du stade + ⌊1,4 × (niveau − 1)⌋. |
| **Montée de niveau** | +4 PV max, +1 attaque, soin de 35 % des PV max. |
| **Attaques** | 2 de base : une de la lignée (puissance 52) et une Normale (42). Puis une apprise au N.7 (62) et une au N.12 (74). Puissance effective = puissance + 8 × (stade − 1). |
| **Évolution** | Au N.9 puis au N.15. PV max et attaque recalculés sur le nouveau stade ; les PV gagnent la différence. |
| **XP** | Pour passer un niveau : 32 × niveau. Gain par K.O. = 20 × niveau adverse + 14, × 1,5 avec l'Encens, × 1,6 contre un Alpha. 100 % à la créature active, 50 % aux autres membres non K.O. de l'équipe, rien à la Boîte. **La capture ne donne pas d'XP.** |
| **Dégâts** | Attaque × puissance / 58 × (1 + 0,11 × (niveau − 1)) × efficacité × aléa [0,85 ; 1,15], arrondi, au moins 1. Pierre de Force ×1,25 ; Écaille Garde ×0,75 sur les dégâts subis. |
| **Types** | Table `EFF` (`data.js`) : ×2 ou ×0,5 selon le couple ; Normal est neutre. |
| **Capture** | Chance = min(0,95 ; 0,22 + 0,68 × (1 − PV/PV max) + 0,2 avec le Charme), × 0,45 contre un Alpha. La créature capturée revient à 50 % de ses PV, sans état, et va dans l'équipe s'il reste une place, sinon dans la Boîte. Ni XP ni capsule, mais elle compte comme une victoire dans la série (campements, Potions). Échec : capsule perdue, l'adversaire joue. |
| **Potion** | +60 % des PV max à la créature active. Prend le tour. |
| **Rappel** | Réanime à 50 % des PV max. Prend le tour. |
| **Changement de créature** | Volontaire : prend le tour. Après un K.O. : gratuit. |
| **États** | 7 % de chance par attaque Son, Poison, Glace ou Électrik, si la cible n'a pas déjà un état (pas de cumul). Assourdi : −6 % des PV max par tour. Poison : −8 % (arrondi au supérieur, au moins 1). Gel : ne peut pas agir, 40 % de chance de dégeler à chaque tour. Paralysie : 25 % de chance de ne pas agir. Les états persistent après le combat jusqu'au campement ; un K.O. les efface. |
| **Bonus temporaires** | 3 combats par objet, sans cumul ; un bonus déjà actif se change en capsule (D45). Décompte à chaque victoire. |
| **Butin** | 60 % de chance après un K.O. : Potion 32 %, Rappel 15 %, Force 14 %, Garde 13 %, Charme 13 %, Encens 13 %. |
| **Gains de victoire** | +1 capsule par K.O. ; +1 Potion après un K.O. qui rend la série paire. Une capture fait avancer la série mais ne donne jamais la Potion elle-même. |
| **Plafonds** | 6 capsules, 5 Potions, 3 Rappels. Équipe de 3, Boîte illimitée. |
| **Adversaire** | Classe ses attaques par efficacité × puissance : prend la meilleure 70 % du temps, une au hasard sinon. |
| **Alpha (infini)** | Stade 3, niveau du joueur + 3, PV ×1,6, attaque ×1,25. Victoire : +2 capsules de plus et 2 objets garantis. |
| **Niveau adverse (infini)** | max(2, min(niveau du joueur + 2, 2 + ⌊0,8 × série⌋ + 0 ou 1)). |
| **Campement (infini)** | Toutes les 3 victoires : soin complet et réanimation de toute l'équipe et de la Boîte, +1 Rappel. Un Alpha tous les 3 campements. |
