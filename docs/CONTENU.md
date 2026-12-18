# Route 1 : contenu

État : version 2 du 2026-12-18. Textes et tables de la refonte « Routes ». Les effets n'utilisent que
des mécaniques existantes (annexe A du GDD), plus les bonus « jusqu'à la fin de la Route ». Ton :
celui des PNJ actuels, tendre et un peu absurde. Écriture inclusive au point médian, comme dans le
jeu (« dresseur·euse »).

## 0. Règles communes des effets

Elles s'appliquent à tout le contenu ci-dessous et aux Routes suivantes.

| Situation | Comportement |
|---|---|
| Gain au-delà d'un plafond | Gain partiel ; l'excédent est perdu et annoncé (« Ton sac ne peut pas en contenir davantage. ») |
| Coût supérieur à ce qu'on possède | Choix désactivé, la raison en libellé (« Il te faut une Potion. ») |
| Soin en pourcentage | Calculé sur les PV max, arrondi à l'entier supérieur |
| Soin sur une créature K.O. | Sans effet, sauf Rappel, campement ou Veillée |
| Soin collectif | Toute l'équipe, jamais la Boîte |
| Perte de PV hors combat | Jamais mortelle : on s'arrête à 1 PV |
| État infligé hors combat | Ignoré si la créature a déjà un état (le moteur ne cumule pas) ; sinon, il agit dès le combat suivant |
| XP gagnée hors combat | Distribuée à toute l'équipe non K.O., avec montées de niveau et évolutions comme après un combat |
| Bonus temporaire reçu | Règle actuelle : +3 combats, cumul plafonné à 6 |
| Bonus temporaire et bonus durable identiques | L'effet ne s'applique qu'une fois |
| Événement dont aucun choix n'est possible | Un seul bouton : « Reprendre la route » (« Tant pis. La route continue. ») |
| Créature offerte par un événement | Va dans l'équipe s'il reste une place, sinon dans la Boîte ; elle compte comme vue et obtenue, pas comme capturée |
| Combat déclenché par un événement | Pas une rangée de plus ; il ne donne pas la récompense « 1 parmi 3 » ; il compte comme combat (XP, quêtes) |

## 1. Poids des étapes : Route 1, la Lisière

Ce sont des **poids relatifs de tirage** : on les renormalise selon les natures autorisées dans la
rangée, puis on applique le contrat de génération (`ARCHITECTURE.md` 3.3). La distribution réelle
est mesurée, mais pas imposée à 3 points près.

| Nature | Herbes (rangées 1-4) | Forêt (rangées 5-8) |
|---|---:|---:|
| Combat sauvage | 55 | 45 |
| Rencontre féroce | 0 en rangées 1-2, 8 en 3-4 | 15 |
| Événement | 20 | 20 |
| PNJ | 10 | 8 |
| Trouvaille | 7 | 7 |
| Campement | 0, sauf contrainte de la rangée 5 | 5 |

**Lignées favorisées** : Plante, Électrik et Eau dans les herbes ; Plante, Poison et Spectre dans la
forêt.

**Gardiens** : Sylvorak (Plante), Fulgurix (Électrik), Vasaroi (Poison), Spectroi (Spectre).

## 2. Événements

### 2.1 Règles

- **Tirage** : l'événement est tiré **à la génération de la carte**. Pas de doublon sur une même
  carte.
- **Affichage** : la carte montre son **nom court et son indice**. Le texte et les choix se
  découvrent sur place.
- **Portée** : aucun événement ne modifie la carte ni une étape future. Les effets sont immédiats,
  sauf le défi de Lou (1 en attente au plus).
- **Créature active** : celle qui ouvrira le prochain combat (★ au campement). Si elle est K.O.,
  c'est la première vivante de l'équipe.
- **Niveau de rangée** : le niveau d'un combat sauvage de cette rangée, sans le bonus aléatoire.

### 2.2 Première vague (lot 4)

| Id | Carte | Où | Texte | Choix A | Choix B |
|---|---|---|---|---|---|
| `source` | Source · soins | partout | Une source claire coule entre deux pierres. | **Boire** : toute l'équipe vivante récupère 50 % de ses PV max. Pas de réanimation. | **Remplir une gourde** : +1 Potion. |
| `baies` | Buisson · soins | herbes | Un buisson croule sous des baies violettes. | **Les donner à ta créature active** : elle récupère tous ses PV. Désactivé si elle est déjà en pleine santé. | **Les garder pour plus tard** : +1 Potion. |
| `bavou_blesse` | Bavou blessé · rencontre | partout | Un petit Bavou blessé te regarde sans bouger. | **Le soigner** (−1 Potion) : Bavou, stade 1, au niveau de la rangée, à 50 % de ses PV, sans état, te rejoint. | **Passer ton chemin** : rien. |
| `nid` | Nid agité · danger | forêt | Quelque chose remue dans un nid sous les racines. | **Fouiller** : combat contre une lignée de la forêt au niveau de la rangée +1. Si tu gagnes, par K.O. ou par capture : +2 capsules. | **Passer** : rien. |
| `empreintes` | Empreintes · rencontre | herbes | Des empreintes fraîches s'enfoncent dans les herbes. | **Les suivre** : combat immédiat contre une lignée **hors du groupe de l'environnement** (et pas celle du gardien), au niveau de la rangée. Une rareté à capturer. | **Ramasser ce qu'elle a perdu** : +1 capsule. |
| `defi_lou` | P'tite Lou · défi | partout | P'tite Lou : « J'te parie une capsule que ton prochain adversaire te met au tapis ! » | **Relever le défi** (mise : 1 capsule, réservée tout de suite) : si ta créature active n'est pas K.O. à la fin de ton prochain combat, quel qu'il soit, tu récupères 3 capsules, mise comprise. Sinon la mise est perdue. Si la Route finit sans combat, la mise est rendue. | **Refuser** : « T'es pas drôle. » Rien. |
| `conseil_hortense` | Hortense · conseil | partout | Mamie Hortense tricote sur une souche. | **L'écouter** : elle nomme un type efficace contre le gardien, tiré de `EFF` (« Les Vasaroi détestent la Roche, mon petit »), et l'affiche en tête de carte jusqu'à la fin de la Route. | **Lui laisser une Potion** (−1 Potion) : +1 Rappel. |
| `eboulement` | Arbre tombé · effort | forêt | Un arbre mort barre le sentier. | **Le déplacer** : ta créature active perd 20 % de ses PV max (jamais sous 1 PV), puis un objet de la table de butin, garanti. | **Le contourner** : toute l'équipe perd 5 % de ses PV max (jamais sous 1 PV). |
| `orage` | Orage · abri | herbes | Le ciel gronde, les antennes des Zappix crépitent. | **S'abriter sous un chêne** : toute l'équipe vivante récupère 20 % de ses PV max. | **Courir sous la pluie** : toute l'équipe gagne 30 XP. |
| `marchand` | Marchand · troc | partout | Un marchand ambulant fait tinter ses bocaux. | **2 Potions contre 1 Rappel.** | **1 capsule contre 1 Potion.** |
| `brume` | Brume · danger | forêt | Une brume violette envahit le sentier. Des rires d'enfant. | **Avancer quand même** : combat contre un Spectre au niveau de la rangée ; chance de capture ×1,25 pendant ce combat (plafond 0,95). | **Attendre que ça passe** : ta créature active est empoisonnée (sauf si elle a déjà un état), mais toute l'équipe gagne 20 XP. |
| `vieux_camp` | Vieux camp · repos | partout | Les restes d'un campement, encore tièdes. | **Se reposer** : ta créature active récupère tous ses PV et perd son état. Pas de Boîte, pas de sauvegarde : ce n'est pas un campement. | **Fouiller les sacs** : un objet de la table de butin, garanti. |

### 2.3 Seconde vague (après les tests de la première)

| Id | Carte | Où | Texte | Choix A | Choix B |
|---|---|---|---|---|---|
| `concours_cailloux` | Concours · effort | herbes | Marcel organise un concours de cailloux immobiles, et le tien est très bien placé. | **Soulever le champion** : ta créature active perd 15 % de ses PV max (jamais sous 1 PV), toute l'équipe gagne 30 XP. | **Prix de participation** : +1 capsule. |
| `banc_bavou` | Banc · soins | partout | Un Bavou dort en travers d'un banc, en laissant juste assez de place pour une personne très déterminée. | **Serrer les rangs** : ta créature active récupère 50 % de ses PV max. | **Laisser les autres s'asseoir** : les autres membres vivants récupèrent 35 % de leurs PV max. |
| `foulard_hortense` | Hortense · soins | forêt | Mamie Hortense a tricoté un foulard qui tient surtout chaud aux idées. | **Essayer le foulard** : ta créature active récupère 30 % de ses PV max et perd son état. | **Écouter l'histoire du foulard** : toute l'équipe gagne 25 XP. |
| `panneau_perdu` | Panneau · bonus | forêt | Un panneau indique « par ici » dans deux directions et semble très satisfait de lui. | **La flèche prudente** : Écaille Garde, 3 combats. | **La flèche curieuse** : Charme Capsule, 3 combats. |
| `courrier_lou` | P'tite Lou · troc | partout | P'tite Lou distribue des Rappels dans des enveloppes beaucoup trop petites. | **Payer les frais de port** (−1 capsule) : +1 Rappel. | **Réclamer un échantillon gratuit** : +1 Potion. |
| `orchestre_zappix` | Orchestre · bonus | herbes | Trois Zappix répètent un morceau dont ils semblent avoir oublié le début et la fin. | **Applaudir très fort** : Pierre de Force, 3 combats. | **Passer le chapeau** : +1 capsule. |
| `mousse_precieuse` | Mousse · troc | forêt | Une pancarte supplie les passant·es d'arroser une mousse qui se prend pour un jardin botanique. | **Arroser le jardin** (−1 Potion) : +2 capsules. | **Lui souhaiter bonne chance** : toute l'équipe gagne 20 XP. |
| `pique_nique` | Pique-nique · ressources | partout | Un panier de pique-nique porte la mention « à partager, sauf avec le panier ». | **La poche qui cliquette** : +2 capsules. | **La poche qui glougloute** : +1 Potion et +1 Rappel. |

## 3. Récompenses « 1 parmi 3 » (après une rencontre féroce)

On tire 3 cartes différentes, pondérées, **parmi les cartes éligibles**. S'il en reste moins de 3,
on en propose moins. S'il n'en reste aucune, on donne la Trousse, avec les gains partiels annoncés.

| Carte | Poids | Effet | Éligible si |
|---|---:|---|---|
| Pierre de Force durable | 2 | +25 % de dégâts jusqu'à la fin de la Route | pas déjà possédée |
| Écaille Garde durable | 2 | −25 % de dégâts subis jusqu'à la fin de la Route | pas déjà possédée |
| Charme Capsule durable | 2 | Capture facilitée jusqu'à la fin de la Route | pas déjà possédé, au moins 1 capsule ou 1 place de capsule |
| Encens XP durable | 2 | +50 % d'XP jusqu'à la fin de la Route | rangées 3 à 6 seulement |
| Trousse | 3 | +2 Potions, +1 Rappel | au moins 1 place pour l'un des deux |
| Sac de capsules | 3 | +3 capsules | capsules sous le plafond |
| Repos | 2 | Toute l'équipe récupère tous ses PV (sans réanimation) | au moins une créature vivante blessée |

Chaque carte affiche son gain réel (« +3 capsules (2 places) »). Un bonus durable affiche
« Route » au lieu de « ×3 » sur la plaque du joueur.

## 4. Trouvaille (coffre)

- **Texte** : « Un sac oublié au pied d'un arbre… »
- **Contenu** : un tirage dans la table de butin (annexe A du GDD), sans le résultat vide et
  sans les objets au plafond tant qu'un autre est possible.
- **Bonus de chance** : une fois sur 4, deux objets.

## 5. PNJ et quêtes

### 5.1 L'étape PNJ

- **Le PNJ** : un de `NPCS` est garanti, celui que la carte annonce.
- **Ce qu'il propose** : sans quête en cours et avec une quête faisable (§5.3), il en propose une
  dans 70 % des cas ; sinon, il dit une réplique.
- **La récompense** : versée sur la Route, dès la quête accomplie, sans attendre un campement
  (« Promesse tenue ! »).
- **Une quête devenue impossible** (par exemple plus aucun combat du type demandé sur les chemins
  restants) est retirée au moment de la Veillée : « Ce sera pour une prochaine aventure. »

### 5.2 Qui propose quoi

**Marcel le Randonneur**, quêtes de combat :

| Quête | Récompense |
|---|---|
| Remporte une rencontre féroce | 1 Rappel |
| Mets K.O. 3 créatures sauvages (quête actuelle) | 2 capsules |

**Mamie Hortense**, quêtes de soin et de croissance :

| Quête | Récompense |
|---|---|
| Capture 1 créature (quête actuelle) | 1 Potion, 1 Rappel |
| Fais évoluer 1 créature (quête actuelle) | 1 objet de butin garanti |

**P'tite Lou**, ses « promesses » : elles poussent vers un chemin sans l'imposer.

| Quête | Récompense |
|---|---|
| Atteins la forêt (rangée 5) sans camper | Charme Capsule durable |
| Mets K.O. 2 créatures de type X avant le gardien, X étant un type favorisé encore présent | 2 Potions |
| Capture une créature de type X, X étant un type encore présent | 2 capsules |

Réplique de Lou quand on hésite : « Tu vas vraiment prendre le chemin tranquille ? J'te croyais plus
intéressant·e que ça. »

### 5.3 Faisabilité, vérifiée avant de proposer

| Quête | Proposée seulement si |
|---|---|
| Atteindre la forêt sans camper | rangées 1 à 3, aucun campement visité, et un chemin sans campement mène à la rangée 5 |
| K.O. de 2 créatures de type X | un chemin restant contient au moins 2 combats de type X |
| Capture d'un type X | un chemin restant contient au moins 1 combat de type X |
| Remporter une féroce | une féroce reste atteignable |
| Évolution | une créature de l'équipe est à 2 niveaux au plus de son prochain seuil |
| Mettre K.O. 3 créatures | au moins 3 combats restent sur un chemin |

La faisabilité est vérifiée au moment de la proposition ; la réussite n'est jamais garantie.

## 6. Textes en situation

Chaque texte n'apparaît que dans son contexte, jamais en série d'écrans d'explication.

| Situation | Texte |
|---|---|
| Première carte d'une partie | « Choisis un sentier. Tu ne pourras pas revenir en arrière. » |
| En-tête de carte | « Au sommet : {nom} ALPHA · N.14 · {type} » |
| Rencontre féroce (survol) | « Plus coriace que les autres. Une belle récompense t'attend. » |
| Campement de mi-parcours | « Repose ton équipe, ou poursuis pour gagner de l'expérience. » |
| Veillée | « Le sommet est tout proche. Prépare ton équipe. » |
| Boîte consultée hors campement | « Tu pourras changer ton équipe au prochain campement. » |
| Capsule sans capsule | « Il te faut une capsule. » |
| Gardien au-dessus de 25 % | « Il faut encore l'affaiblir. » |
| Objet au plafond | « Ton sac ne peut pas en contenir davantage. » |
| Arrivée au gardien | « La forêt se tait. Le {nom} ALPHA t'a vu·e arriver depuis longtemps. » |
| Victoire | « La Lisière est franchie ! » |
| Capture du gardien | « Le {nom} ALPHA rejoint ton équipe ! La lignée {type} pourra t'accompagner dès le départ. » |
| Défaite sans campement visité | « Cette fois, la Lisière était trop grande pour toi. » |
| Proposition d'entraînement | « Reviens au campement pour essayer autrement. Ce sera pour t'entraîner. » |
| Nouvelle Route ouverte | « Quelqu'un a dégagé un nouveau sentier… » |
| Héritage non sauvegardé | « Ce navigateur ne garde pas les souvenirs. Pense à copier ton code. » |
| Fin du contenu disponible | « D'autres chemins existent sûrement. Pour l'instant, celui-ci t'appartient. » |

## 7. Bilan raconté (fin de Route)

On choisit 3 ou 4 fragments au plus parmi ceux dont la condition est vraie, dans l'ordre du tableau.
On ouvre par « Tu es parti·e avec un seul compagnon. » et on ferme par la phrase de victoire ou de
défaite.

| Condition | Fragment |
|---|---|
| Aucun campement de mi-parcours | « Tu n'as pas beaucoup dormi. » |
| 2 captures ou plus | « Tu es revenu·e bien plus accompagné·e que prévu. » |
| 2 rencontres féroces | « Tu as manifestement un problème avec les chemins tranquilles. » |
| Bavou soigné (`bavou_blesse`) | « Un Bavou t'a adopté·e. » |
| Défi de Lou perdu | « P'tite Lou t'a coûté une capsule, et elle s'en vante encore. » |
| Défi de Lou gagné | « P'tite Lou te doit encore des explications. » |
| Une évolution | « {ancien nom} est parti·e petit·e et revenu·e {nouveau nom}. » |
| Conseil d'Hortense écouté | « Mamie Hortense avait raison. Comme d'habitude. » |
| Victoire par capture | « Le gardien a finalement décidé de voyager. » |
| Victoire par K.O. | « Le {nom} ALPHA a cédé. » |
| Défaite | « La Lisière gardera ta place pour une autre fois. » |

## 8. Succès ajoutés

Ils s'ajoutent aux 12 succès actuels, sans en retirer aucun.

| Id | Nom | Condition exacte |
|---|---|---|
| `route1` | Lisière franchie | Victoire officielle sur le gardien de la Route 1, par K.O. ou par capture |
| `route1_nocamp` | Même pas fatigué·e | Même victoire, sans avoir visité de campement de mi-parcours |
| `heritage6` | Nouveaux départs | 6 départs disponibles au total |
| `heritage9` | Toutes les lignées | 9 départs disponibles au total |
| `events10` | Curieux·se | 10 événements **différents** découverts (Carnet) |

## 9. Le Rival : Savin (lot 7)

### 9.1 Le personnage

**Qui il est.** Savin a à peu près l'âge du joueur. Il se croit excellent voyageur, surtout parce
qu'il possède une carte qu'il a dessinée lui-même. Il veut arriver le premier, mais s'arrête pour
remettre à l'endroit les insectes tombés sur le dos. Il prétend connaître chaque sentier, même en
tenant sa carte à l'envers. Il veut être meilleur que le joueur, pas lui faire du mal. Il ne copie
aucun rival connu.

**Son apparence.** Cheveux châtain clair courts et ébouriffés, petite cape de pluie moutarde fermée
par un bouton rouge dépareillé, pantalon vert mousse retroussé sur une seule jambe, chaussures
brunes trop grandes, sacoche en toile écrue. Il tient toujours une carte mal pliée, avec une petite
étoile pour sa position. On le reconnaît à sa cape triangulaire et à sa carte.

**Prompt de sprite** (à reprendre selon la méthode des sprites : pas de code, fond uni,
une planche) :

> Personnage original de jeu vidéo en pixel art 2D : jeune voyageur, silhouette compacte, cheveux
> châtain clair ébouriffés, courte cape de pluie jaune moutarde avec un bouton rouge dépareillé,
> pantalon vert mousse retroussé sur une seule jambe, grosses chaussures brunes, petite sacoche en
> toile écrue, carte froissée tenue dans une main, expression déterminée avec un sourire un peu
> maladroit, attitude confiante mais bienveillante, contours lisibles, palette limitée, fond uni,
> sans texte, sans référence à un personnage ou à une franchise existante.

### 9.2 Répliques

| Moment | Réplique |
|---|---|
| Annonce sur la carte | « Au sommet de la Lisière : Savin t'attend avec deux compagnons. » |
| Arrivée au sommet | « J'ai attendu tellement longtemps que j'ai donné un prénom à ce caillou. Il s'appelle Bernard. Allez, viens ! » |
| Avant-combat, première fois ou égalité | « J'ai pris un raccourci. Enfin… il était plus long, mais j'ai marché très vite. On vérifie lequel de nous deux est le meilleur ? » |
| Avant-combat, Savin mène | « J'ajoute une petite étoile sur ma carte chaque fois que je te bats. Il commence à manquer de place. » |
| Avant-combat, le joueur mène | « J'ai étudié nos derniers combats. J'ai même pris des notes. Elles sont très bien rangées, donc cette fois ça devrait marcher. » |
| Savin perd (1) | « Bon. Je vais dessiner une petite flaque sur ma carte, et prétendre que j'ai glissé dedans. » |
| Savin perd (2) | « D'accord, t'as gagné. Mais reconnais au moins que ma carte est plus jolie que la tienne. » |
| Savin gagne (1) | « Ha ! J'avais raison ! Je vais vite l'écrire quelque part, avant que ça change. » |
| Savin gagne (2) | « Mes compagnons ont été formidables. Moi aussi, probablement, mais surtout eux. » |
| Il envoie sa créature suivante | « À toi ! On avait répété ça, normalement. » |
| Le joueur lance une capsule | « Hé ! C'est mon compagnon, pas un souvenir de vacances ! » |
| Après plusieurs rencontres | « Tu sais, c'est plus amusant quand tu viens par ici. Bernard n'est pas très fort en combat. » |

Les répliques de fin sont tirées parmi les deux du résultat, sans répéter la précédente si possible.

### 9.3 Règles

**Sa place dans la Route**
- **Quand il arrive** : après la première victoire officielle sur la Lisière. Il devient alors un
  gardien **à choisir** au départ, à côté de l'Alpha, et ne prend jamais une étape de plus.
- **Ce qu'on sait d'avance** : sa présence, les types et les niveaux de ses compagnons sont annoncés
  sur la carte.
- **Sa défaite** : elle vaut une victoire de Route, mais ne débloque pas de départ (rien à
  capturer).

**Son équipe**
- **Sur la Lisière** : un compagnon secondaire de niveau 11, qui combat en premier, puis son
  compagnon de départ, de niveau 13. Ce sont des créatures normales, pas des Alphas.
- **Ensuite** : 3 créatures au plus, sur toutes les Routes.

**Le combat**
- **Les règles** : celles d'un combat normal. Quand une créature de Savin tombe, il envoie la
  suivante sans attaque gratuite ; il perd quand toutes sont K.O.
- **Les gains** : l'XP de chaque adversaire vaincu est versée à la fin ; la récompense de victoire
  ne l'est qu'une fois.
- **Ses créatures** : on ne peut pas les capturer.

**Sa mémoire, gardée dans l'Héritage**
- **Ce qu'elle retient** : victoires et défaites du joueur contre lui, dernière Route, dernier
  résultat. Seuls les combats officiels terminés comptent.
- **Ce qu'elle change** : ses répliques, jamais sa force.

### 9.4 Choix de son équipe (avec le générateur de la carte)

1. Prendre les lignées autres que celle du départ du joueur.
2. Garder celles dont au moins une attaque disponible au niveau prévu est efficace contre le type de
   départ du joueur (table `EFF`).
3. En tirer une : c'est son compagnon de départ.
4. Lister les types efficaces contre cette lignée.
5. Choisir comme compagnon secondaire une lignée qui en contre au moins un.
6. Si aucune ne convient, prendre une lignée différente avec au moins une attaque neutre.
7. Vérifier qu'au moins un chemin de la carte permet de préparer ce combat, avec au moins un combat
   d'un type efficace contre l'un de ses compagnons.

### 9.5 Ce qu'on n'ajoute pas au Rival

- une intelligence qui apprend des habitudes du joueur ;
- des Potions ;
- une équipe qui s'adapte aux captures du joueur ;
- une difficulté qui monte avec ses victoires ;
- des combats en milieu de Route ;
- une jauge d'amitié.
