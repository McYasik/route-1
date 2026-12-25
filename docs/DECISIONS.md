# Route 1 : journal des décisions

Chaque entrée : la décision, sa raison et ce qu'on a écarté. On ajoute, on ne réécrit pas ; une
décision remplacée est marquée « remplacée par Dn ».

## D1. Une partie est une Route qui se termine (2026-12-18)

- **Décision** : une Route de 10 étapes, gardien compris, puis un écran de fin (formulation précisée
  par D13). Le mode infini
  actuel devient l'« Au-delà », proposé après la victoire.
- **Raison** : sans fin, une session courte ne se conclut pas, et une longue lasse.
- **Écarté** :
  - supprimer le mode infini, parce qu'on améliore sans retirer ce qui marche ;
  - remplacer le score de série, qui reste dans l'Au-delà.

## D2. Une carte entière visible, pas des choix à l'aveugle (2026-12-18)

- **Décision** : une carte à embranchements visible dès le départ, inspirée des jeux à chemins.
- **Raison** : décider étape par étape entre deux boutons ne permet pas de planifier ; voir toute
  la carte, si.
- **Écarté** :
  - 2 boutons après chaque combat ;
  - 3 zones de 4 étapes enchaînées.

## D3. Débloquer des choix, jamais de la puissance (2026-12-18)

- **Décision** : l'Héritage ouvre des départs, des Routes et le Carnet, mais aucun bonus chiffré
  permanent.
- **Raison** : la progression permanente en puissance vide les premières étapes de leur intérêt et
  pousse au farm.
- **Écarté** : les améliorations permanentes de statistiques.

## D4. Carte régénérée depuis une graine (2026-12-18)

- **Décision** : la carte n'est jamais stockée ; `genRoute(routeId, seed)` la redonne.
- **Raison** : le code de sauvegarde reste court, et les tests sont reproductibles.

## D5. Le type du gardien est annoncé dès le départ (2026-12-18)

- **Raison** : c'est ce qui donne un but au trajet (« je capture ce qui le bat »).
- **Écarté** : le gardien surprise.

## D6. La Greffe est mise en réserve (2026-12-18)

- **Raison** : bonne mécanique signature, mais elle ajoute une règle. On veut d'abord vérifier que
  la carte suffit à rendre le jeu prenant.
- **Revoir** après la partie test du lot 2.

## D7. Pas de suppression dans l'existant (2026-12-18)

- **Décision** : on garde la série, les 4 bonus temporaires et les quêtes « mets K.O. 3
  créatures », que la conception proposait de retirer.
- **Raison** : ils ne gênent pas la Route et vivent dans l'Au-delà.

## D8. Les étapes sont des boutons HTML posés sur un tracé SVG (2026-12-18)

- **Raison** : accessibilité (clavier, libellés, focus) acquise sans effort, contrairement à des
  formes SVG cliquables.

## D9. Le premier chantier se limite à la Route 1, la Lisière (2026-12-18)

- **Décision** : herbes en bas, forêt en haut, l'Alpha comme seul gardien. Le Rival et les autres
  Routes viennent ensuite.

---

Décisions D10 à D23 : relecture externe du dossier v1, triée point par point le 2026-12-18. Les
points qui reposaient sur une mauvaise lecture du moteur sont écartés : la capture ne donne déjà ni
XP ni capsule, la Boîte ne s'échange qu'au campement, et le code de sauvegarde gère déjà l'Unicode.

## D10. La défaite clôt la Route ; la reprise devient un entraînement (2026-12-18, confirmée par Yasik)

- **Décision** :
  - toute l'équipe K.O., la Route est terminée officiellement ;
  - la reprise au dernier campement reste possible, mais en entraînement (`run.practice`), sans
    aucun déblocage permanent ;
  - les découvertes faites (créatures vues, événements) sont gardées.
- **Raison** : une reprise illimitée annule la défaite et la durée de 15 à 20 minutes.
- **Écarté** :
  - la défaite sèche, sans reprise : trop punitive ;
  - la reprise qui vaut victoire normale.

## D11. La Veillée : un soin partiel avant le gardien (2026-12-18, confirmée par Yasik)

- **Décision** : le campement de la rangée 9 rend 50 % des PV aux créatures vivantes, réanime à
  25 % et retire les états. Il garde la Boîte et la sauvegarde.
- **Raison** : un soin complet efface toute l'usure juste avant le combat qui conclut la Route. Le
  gardien doit juger ce qu'on a construit.
- **Écarté** : le soin complet.

## D12. La carte dit ce qu'il y a ; aucun événement ne la modifie (2026-12-18)

- **Décision** :
  - les événements sont tirés à la génération et affichés par leur nom et un indice ;
  - aucun effet d'événement ne change une case future. `orage` et `empreintes` sont réécrits avec
    des effets immédiats, et le pari de Lou devient un défi de combat.
- **Raison** : un « ? » est une loterie, et une carte qui change après lecture trahit le pilier 1.
- **Écarté** : les modifications visibles de cases, qui supposaient une couche d'état
  supplémentaire.

## D13. Le contrat de génération porte sur les chemins, pas sur les rangées (2026-12-18)

- **Décision** :
  - rangée 1 à 2 cases, rangée 5 à 3 ou 4 cases ;
  - par chemin : entre 4 et 8 combats, au plus 2 féroces, au moins 3 vrais choix, et des chemins
    avec et sans campement ;
  - énumération exhaustive des chemins, 64 essais, puis une carte de secours ;
  - les poids d'étapes sont relatifs ;
  - on retire l'invariant « deux graines donnent deux cartes différentes » ;
  - une Route compte 10 étapes, gardien compris.
- **Raison** : les contraintes de la v1 étaient incompatibles entre elles (rangée de 2 cases,
  2 combats obligatoires et un campement), et ce qui compte, c'est ce qu'un joueur rencontre sur
  son trajet.

## D14. Le gardien n'est capturable que sous 25 % de ses PV (2026-12-18)

- **Raison** : avec la formule actuelle, 6 capsules lancées sur un Alpha en pleine santé réussissent
  environ 47 % du temps (72 % avec le Charme). On doit d'abord dominer le gardien.

## D15. Aucune puissance permanente, même petite (2026-12-18, précise D3)

- **Décision** : on retire les « souvenirs de départ » qui donnaient des objets ; la provenance d'un
  départ débloqué les remplace, sans effet mécanique.

## D16. Pas de record de temps dans le Carnet (2026-12-18)

- **Raison** : il pousserait à sauter les événements et les combats. La durée reste dans le bilan.

## D17. Une simulation qui partage le moteur, et des cibles revues (2026-12-18)

- **Décision** :
  - le cœur de combat est extrait en `rules.js`, pur, appelé par le jeu comme par la simulation ;
  - 6 bots ; mesures par départ et par gardien ;
  - graines de réglage et graines de contrôle.
- **Écarté** :
  - une simulation qui réécrit le combat à part : on équilibrerait un jeu qui n'existe pas ;
  - la cible « fonceur sous 35 % », qui punissait un style de jeu viable.

## D18. Émotions visées : l'attachement, puis la préparation, puis la surprise (2026-12-18, confirmée par Yasik)

- **Raison** : on vient pour les créatures, on revient pour essayer d'autres chemins. Cet ordre
  arbitre le contenu, la difficulté et le bilan.

## D19. Après une première victoire, on peut choisir son gardien (2026-12-18, confirmée par Yasik)

- **Décision** : au départ d'une Route déjà franchie, le gardien est « au hasard » ou choisi dans
  sa liste.
- **Raison** : on peut viser une lignée à débloquer sans attendre le bon tirage pendant des
  parties ; la capture reste difficile.
- **Écarté** : la variante « une autre présence » proposée en relecture. Les lignées absentes de
  la Lisière viendront avec les Routes suivantes, et l'Au-delà les offre déjà.

## D20. Le Rival s'appelle Savin, et on le choisit (2026-12-18)

- **Décision** :
  - on le choisit comme gardien au départ, il n'est jamais imposé ;
  - 3 créatures au plus ;
  - sa mémoire change ses répliques, jamais sa force ;
  - pas de capture, pas de déblocage de départ.
- **Raison** : imposé, il volerait une occasion de capturer un Alpha.

## D21. Des budgets de complexité (2026-12-18)

- **Décision** : les plafonds de `GDD.md` §4.2, avec une seule quête, un seul défi en attente, aucun
  nouvel indicateur chiffré, etc. Dépasser un plafond demande une nouvelle décision.
- **Raison** : le risque principal n'est pas le manque de contenu, mais l'empilement de petites
  règles raisonnables.

## D22. L'attaque forte limitée est abandonnée ; la chance d'état reste une expérience (2026-12-18)

- **Raison** :
  - l'attaque forte limitée est une règle de plus pour un problème non diagnostiqué ;
  - à 20 %, les états deviennent la norme et le hasard pèse sur les défaites. On compare 7, 12 et
    20 % en simulation, pour information.

## D23. La Greffe reste en réserve, avec un critère de retour (2026-12-18, précise D6)

- **Critère** : elle ne revient que si une partie test montre que la composition d'équipe manque de
  profondeur.

## D24. Niveaux provisoires de la Lisière, en attendant le lot 3 (2026-12-20, à confirmer)

- **Décision** : combat sauvage au niveau `3 + rangée ÷ 2` (arrondi bas), plus 0 ou 1 ; féroce
  +3 ; gardien au niveau 10. Le GDD (§6.1) visait `3 + rangée` et 14.
- **Raison** : mesuré au lot 2 avec `tests/simu.js` (un robot prudent, 300 à 600 Routes par
  départ), les niveaux du GDD donnent 0 % de victoire. L'équipe ne dépasse guère le niveau 6 au
  sommet : 4 à 8 combats ne suffisent pas pour monter, et le niveau 9 de la première évolution
  n'est presque jamais atteint.
- **Ce que les valeurs provisoires ne règlent pas** : même avec elles, le robot gagne moins de 5 %
  des Routes. Ni un gardien au stade 2, ni un gain d'XP doublé, ni des Alphas sans bonus ne le font
  dépasser 35 %. Deux causes, mesurées :
  - la courbe d'XP : un combat rapporte `20 × niveau + 14`, un niveau coûte `32 × niveau` ; au
    rythme d'une Route, c'est environ un niveau tous les deux combats ;
  - les groupes de la Lisière : les hautes herbes (Plante, Électrik, Eau) battent deux des trois
    départs. Un Eau N.5 gagne 23 % de ses duels contre une Plante N.3 sans Potion ; 40 % des
    Routes du départ Eau s'arrêtent dans les rangées 1 et 2.
- **À trancher avant le lot 3** : quel levier on accepte (XP propre à la Route, niveau de départ,
  seuils d'évolution, gardien plus faible, groupes de lignées des herbes). Le robot est simple :
  un joueur qui change de créature selon le type fera mieux, mais pas 15 fois mieux.

## D25. Des Routes par plage de niveau, enchaînées avec la même équipe (2026-12-21, Yasik)

- **Décision** : chaque Route a sa plage de niveaux. La Lisière va du N.3 au N.8 environ, avec un
  gardien vers le N.10 (D24). La Route suivante reprend là où la précédente s'arrête, et on la
  joue avec l'équipe de la précédente.
- **Raison** : une seule Route ne peut pas porter toute la progression (D24). L'équilibrage se
  règle en jouant, puis par la simulation.

## D26. L'XP de toute l'équipe : réserve de fin de Route et entraînement au campement (2026-12-21, Yasik)

- **Réserve d'XP** : à la fin d'une Route gagnée, une réserve d'XP égale à la moitié de l'XP gagnée
  sur la Route se répartit à la main entre les créatures de l'équipe et de la Boîte.
- **Entraînement** : au campement, 1 Potion donne 150 XP (D35 ; d'abord 60 XP × la rangée) à une créature au choix,
  équipe ou Boîte. Pas à la Veillée.
- **Écarté** : l'XP de soutien à 100 %. Elle récompense de rester passif.

## D27. Le gardien reste annoncé dès le départ (2026-12-21, Yasik)

- C'est le seul objectif connu de la Route : on capture en chemin ce qui le bat.

## D28. La carte cachée : une case ne montre que sa nature (2026-12-21, Yasik, remplace GDD §5.2)

- **Décision** : une case montre seulement son icône de nature (combat, féroce, événement, PNJ,
  coffre, campement, Veillée, gardien). Type, niveau, nom d'événement et PNJ se découvrent sur
  place. Comme dans les jeux de route de ce genre.
- **Accessibilité** : le libellé accessible dit la même chose et rien de plus (« case de combat,
  atteignable »). L'accessibilité ne doit pas lever la surprise.
- **Conséquences** :
  - le compagnon conseillé disparaît de la carte ; le combat le dit (« super efficace ») ;
  - deux successeurs d'une même case n'ont jamais la même nature, sinon le choix ne voudrait rien
    dire (invariant du générateur, version 2).

## D29. Moins d'aides à l'écran (2026-12-21, Yasik)

- **Décision** : pas de légende, pas de résumé des chemins, pas de phrase de consigne, pas de
  panneau permanent sur la carte. Un bouton « ? » ouvre la légende ; un bouton « Équipe » montre
  l'équipe et le sac. Le survol éclaire les sentiers encore possibles, sans texte.
- **Raison** : si l'affordance est bonne, le joueur comprend sans mode d'emploi.

## D30. Un écran fixe, comme une console (2026-12-21, Yasik)

- **Décision** : tous les écrans, carte comprise, ont la taille de l'écran de combat. La carte
  montre 4 rangées à la fois, centrées sur la position ; des flèches ▲ ▼ changent de page.
- **Raison** : on est sur une pseudo Game Boy ; un écran qui s'allonge casse l'illusion.

## D31. Pseudo de 3 lettres pour un futur classement (2026-12-21, Yasik)

- Classement en ligne après les lots de gameplay : pseudo de 3 lettres façon borne d'arcade,
  contrôles de vraisemblance côté serveur. Contact public du jeu : contact.route-1@mcyasik.fr.

## D32. Équilibrage v1 de la Lisière (2026-12-21, à régler en jouant)

- **Constat** (simulation et parties de Yasik) : un combat contre un type qui bat sa créature est
  presque perdu à tout niveau, un combat neutre coûte la moitié des PV, et la Route ne soigne
  qu'au campement. Aucune Route n'était gagnable.
- **Réglage** (`routes-data.js`) : compagnon de départ N.6 ; sauvages à 2 + rangée ÷ 2 ; XP des
  combats de la Route ×2 ; gardien N.8 au deuxième stade de sa lignée, toujours en Alpha ; sur les
  rangées 1 et 2, pas de sauvage d'un type qui bat le compagnon de départ (remplacé à l'entrée,
  la carte cachée ne change pas).
- **Mesure** : le robot prudent de `tests/simu.js` gagne environ 40 % des Routes au départ Son ou
  Plante, 25 % au départ Eau. Il change de créature selon le type mais n'utilise ni
  l'entraînement ni les Rappels en combat : un joueur fait mieux.
- **Écarté pour l'instant** : un soin partiel après chaque victoire (effet faible en simulation).

## D33. Tout au clavier, comme sur une console (2026-12-21, Yasik)

- Flèches : le curseur va au choix le plus proche dans la direction ; A (Entrée, Espace, Z)
  valide ; B (Échap, X, Retour arrière) revient ou ferme. `scripts/pad.js`.
- Le choix courant s'inverse (encre sur écran) : plus de halo bleu, plus d'effet au survol de la
  souris ; les sentiers s'éclairent au curseur seulement.
- La console garde une taille fixe : sous l'écran, le panneau de combat ou un pavé de console
  (croix, A, B) qui double le clavier pour la souris.
- La créature du joueur passe à ×1,5 (pixels de 3 px nets).

## D34. Trio de départ changeable (2026-12-21, Yasik)

- Le trio classique (Son, Eau, Plante) s'affiche d'abord ; « Autre trio » en tire trois parmi les
  9 lignées. Les départs ne se débloquent donc plus par l'Héritage : l'idée reste en réserve si
  une méta-progression revient un jour.

## D35. Deux modes, Route suivante, infini relevé (2026-12-21, Yasik)

- **Titre** : « Nouvelle Route » et « Mode infini » ; le même choix du compagnon mène à l'un ou
  l'autre. Le campement de l'infini propose « Menu titre ».
- **Après le gardien** : « Route suivante (plus dure) » repart avec la même équipe, son sac et sa
  Boîte sur une nouvelle carte, tous les niveaux relevés de 4 par palier (`run.palier`, gardé dans
  le code de partie). « Continuer sa route (mode infini) » remplace « l'Au-delà ».
- **Mode infini** : les adversaires ne descendent plus sous la créature active moins 1 niveau.
- **Entraînement** (révise D26) : 1 Potion = 150 XP (+100 par palier), au lieu de 60 × rangée.
- **Campement** : le sac (capsules, Potions, Rappels) s'affiche en permanence.

## D36. Potions et Rappels hors combat (2026-12-21, Yasik)

- Au campement, à la Veillée et, sur la carte, depuis le panneau Équipe : Potion (+60 % des PV
  max) sur une créature debout et blessée, Rappel (50 % des PV) sur une créature K.O.
- Mêmes effets qu'en combat, sans tour adverse. La Veillée reste un soin partiel : c'est le sac
  qui fait la différence avant le gardien.

## D37. Sauvegarde automatique, Menu partout, écran Sauvegarde, classement local (2026-12-21, Yasik)

- **Sauvegarde automatique** (`scripts/sauvegarde.js`, stockage du navigateur) à chaque point
  stable : carte, campement et Veillée (et chaque changement qui s'y fait), fin de Route, victoire
  dans l'infini. Une partie perdue est oubliée ; le dernier campement reste pour s'entraîner.
- **Menu**, en haut de la console, de partout, combat compris : la partie est enregistrée au
  dernier point stable et la console redémarre sur le titre. Un combat quitté se rejoue depuis
  la carte.
- **Titre** : « Reprendre » avec le résumé de la partie ; une nouvelle partie ne remplace
  l'ancienne qu'à la seconde validation. « Continuer (code) » devient l'écran **Sauvegarde** :
  exporter (copier, télécharger un .txt) et importer (coller, ouvrir un fichier).
- **Classement local** : Routes franchies (nombre de Routes enchaînées, puis temps) et mode infini
  (série), 10 places chacun, initiales de 3 lettres façon borne d'arcade. Le classement en ligne
  viendra avec la mise en ligne (Netlify).

## D38. Une sauvegarde par mode (2026-12-21)

- **Problème** : passer en mode infini remplaçait la Route en cours, et inversement.
- **Décision** : la Route et le mode infini ont chacun leur sauvegarde (`route1.partie.route`,
  `route1.partie.infini`). Le titre affiche un « Reprendre » par mode, avec son résumé (rangée et
  compagnon, ou série). L'écran Sauvegarde exporte chaque partie séparément. Continuer en mode
  infini après le gardien clôt la Route ; si une partie infinie existe, une seconde validation est
  demandée avant de la remplacer.
- **Menu** n'enregistre plus en partant : la partie est déjà enregistrée au dernier moment calme,
  et enregistrer au départ pouvait sauter une étape ouverte (événement en cours).

## D39. Page À propos (2026-12-21)

- **Décision** : une entrée « À propos » au titre ouvre un menu de console à trois entrées, dans
  l'écran fixe :
  - **Le projet** : jeu fait avec l'IA, sans le cacher (code par Claude sous la direction de
    Yasik, images générées par ChatGPT d'après ses descriptions puis nettoyées par script) ; appel
    aux créateurs de créatures qui voudraient en discuter ;
  - **Accessibilité et données** : ce qui est fait, les limites connues ; aucun cookie, aucune
    mesure d'audience, aucun serveur, tout reste dans le navigateur ; bouton « Effacer mes
    données » (parties, classement, initiales), à seconde validation ;
  - **Crédits et contact**.
- **Quand la mise en ligne ajoutera un compteur de visites**, la page Données devra le dire.

## D40. Un titre en menu de console (2026-12-21)

- **Demande de Yasik** : retrouver l'esthétique des menus de console, où tout est présent d'emblée,
  grisé au besoin, à la même taille.
- **Décision** :
  - le titre est une grille fixe : ligne Route (Nouvelle, Continuer), ligne Infini (Nouvelle,
    Continuer), ligne Sauvegarde et Succès. « Continuer » reste en place, grisé tant que le mode
    n'a pas de partie, avec le résumé de la partie dessous ;
  - Monstridex, Classement et À propos passent sous le pavé, en boutons façon Start / Select,
    actifs depuis le titre et ses pages, grisés pendant une partie ; les flèches y descendent ;
  - le message clignotant du titre et l'aide sous les boutons sont retirés : les commandes sont
    dans À propos, Commandes (quatrième entrée) ;
  - l'adresse de contact quitte le pied de page : elle est dans À propos.

## D41. En ligne : mesure anonyme et classement (2026-12-21)

- **Décision** : sur Netlify seulement (https, ou `netlify dev`), le jeu envoie des signaux
  anonymes et lit ou écrit un classement public. Ouvert en fichier, il ne contacte rien.
- **Mesure** : visite et provenance (une catégorie), partie lancée (mode, départ), fin de Route
  (issue, rangée, palier, gardien, lignées de l'équipe), fin de série infinie. Ni cookie, ni IP,
  ni identifiant ; une clé par signal dans Netlify Blobs ; 25 mois de conservation. Le résumé
  (`/api/stats`) est réservé au jeton `STATS_TOKEN`. But : voir où les joueurs tombent pour
  équilibrer en jouant (rangée de défaite, gardiens, départs).
- **Classement** : initiales de 3 lettres, contrôles de vraisemblance côté serveur, 100 places
  gardées, 10 affichées. Les initiales sont demandées si le score entre dans le classement du
  navigateur ou en ligne. L'écran Classement montre l'en ligne et bascule vers le navigateur.
- **Écarté pour l'instant** : parties rejouables côté serveur (graine du combat et liste
  d'actions), seule vraie protection contre la triche, mais un chantier à part.
- La page Accessibilité et données décrit la mesure et le classement public.

## D42. Retours de la première vague de testeurs (2026-12-22)

Sept profils, 49 parties, note moyenne 6,1/10. La synthèse annotée par Yasik reste hors dépôt
(`retours/`, archivée ensuite dans `custom_archives`). Décisions qui en sortent :

- **Lisibilité** : le type de chaque créature s'affiche par une icône, en combat et au campement ;
  « super efficace » et « pas très efficace » sont annoncés ; une table des types va dans
  À propos. La carte reste cachée (D27), mais ses sentiers se croisent moins et les cases encore
  atteignables s'éclairent au curseur, sans survol.
- **Une case entamée l'est pour de bon** : la partie s'enregistre à l'entrée d'une case. À la
  reprise, même adversaire ou même butin. Le bouton Menu ne sert plus à fuir ni à retirer.
- **Rythme** : seuls les moments qui comptent ont leur scène (capture, K.O., évolution, avec
  retour visuel et sonore) ; le reste défile sans attendre A. Une évolution gagnée au campement
  se joue au campement. A est bloqué 0,3 s après une victoire. Les actions qui détruisent
  (relâcher, remplacer une partie) demandent une confirmation nommée ; le curseur reste sur la
  créature concernée. On ne prend pas les joueurs pour des enfants : pas de surexplication.
- **Défaite** : un écran comme celui de la victoire, « Défaite » écrit clairement, avec ses
  statistiques (captures, etc.).
- **Sauvegarde** : le code emporte tout, parties, statistiques, succès et Monstridex. L'importer
  écrase tout, après une confirmation qui le dit. Une partie reprise **en cours de Route** depuis
  un code ne classe plus ; une Route commencée de zéro après un import classe normalement. Le
  chrono compte le temps de jeu réel.
- **Vocabulaire** : tout en français, sauf « Alpha ». Ni explication à la première rencontre ni
  introduction de mode : un lexique et quelques lignes par mode dans À propos.
- **Contenu** : les scènes « bientôt » sont écrites d'après CONTENU ; rien ne s'affiche
  « bientôt ».
- **Équilibrage** : vieille école, dur sans excès. Gardien Alpha à 75 % de sa puissance
  actuelle. Potion en combat à 80 % des PV (le campement ne change pas). L'entraînement ne coûte
  plus de Potion : « Allez, on s'entraîne », une séance par campement (pas à la Veillée), une
  créature, XP fixe d'environ un demi-niveau, sans bonus de palier. En Route suivante, les
  sauvages montent plus vite que l'XP. Mode infini : pas de type défavorable sur les 2 premiers
  combats.
- **Monstridex** : silhouettes tant qu'une créature n'est pas vue ; vues et captures gardées
  d'une partie à l'autre.
- **Esthétique** : ni emoji en couleur ; barres de défilement visibles, épaisses, en blocs, aux
  couleurs de l'écran ; une police pixel libre, intégrée au fichier (aucun serveur extérieur).
- **Plus tard** : un format quotidien, même graine pour tous, avec son classement.

## D43. Générateur de carte 3 : des sentiers courts (2026-12-22)

- **Constat** : les testeurs lisaient mal les sentiers, qui pouvaient traverser la carte d'un bord
  à l'autre (écart jusqu'à 0,63 de la largeur) et passaient sous des cases larges.
- **Décision** : `ROUTE_GEN = 3`. Un pas qui créerait un sentier de plus de 0,34 de largeur est
  écarté quand un autre est possible (écart maximal mesuré 0,38, sentiers longs 7 % au lieu de
  14 %). Les cases sont plus étroites (68 px au plus, mot dessous jamais coupé), et les sentiers
  encore possibles restent éclairés en permanence, sans survol.
- **Compatibilité** : le générateur 2 est conservé à l'identique (vérifié sur 300 graines) ; une
  Route commencée avec lui se recharge.
- **Écarté** : forcer plus d'embranchements. Avec « 4 à 8 combats par chemin » et « deux sœurs de
  natures différentes », moins d'une carte sur sept passait le contrôle. Un chemin offre toujours
  en moyenne 3 rangées de vrai choix sur 7 ; à revoir avec les statistiques Netlify et la
  deuxième vague de testeurs, en assouplissant une des deux règles si besoin.

## D44. Menu sans triche, sauvegarde complète (2026-12-22)

- **Étape engagée** : entrer dans une case la fige (`run.encours`). Quitter par Menu puis
  reprendre ramène le même combat, le même adversaire ou le même butin. En infini, l'adversaire
  apparu est gardé de la même façon ; le campement efface ce combat engagé.
- **Profil séparé** (`route1.profil`) : statistiques, succès et Monstridex vivent hors des parties.
  Reprendre une partie ne les remet plus à zéro.
- **Code complet (v3)** : l'écran Sauvegarde exporte un seul code avec les deux parties, le
  profil, les classements et les initiales. L'importer remplace tout, après une confirmation qui
  le dit. Les anciens codes (v1, v2) restent lisibles.
- **Temps de jeu réel** : la durée d'une Route compte le temps passé en jeu, pas l'heure de départ.
- **Classement** : une partie reprise en cours depuis un code (Route entamée, série infinie
  commencée) est marquée et ne se classe pas. Une partie recommencée de zéro après import compte.

## D45. Bonus sans cumul (2026-12-22)

Proposition du game designer, validée par Yasik. Le « ×5 » affiché faisait croire à un
multiplicateur, alors que c'était une durée cumulée. Un bonus dure maintenant **3 combats, sans
cumul**. Un bonus trouvé alors qu'il est déjà actif se change en **capsule** ; si le sac de
capsules est plein, il remet seulement sa durée à 3. En combat, chaque bonus s'affiche en icône
suivie de sa durée (R = toute la Route).

## D46. Étape 5 : contenu, français, feuillets (2026-12-22)

- **Scènes** : les 12 événements de CONTENU.md §2.2 sont jouables (`scripts/evenements.js`). Un
  choix s'applique une seule fois, résout la case et s'enregistre ; un choix de combat (nid,
  empreintes, brume) garde son adversaire à la reprise. Plus aucune case n'affiche « bientôt ».
- **PNJ** : l'étape propose une quête de son répertoire (70 % sans quête en cours) ou une
  réplique. Sur une Route, une quête accomplie paie tout de suite (« Promesse tenue ! »).
- **Français partout**, sauf « Alpha » : série, compagnon, Attrapé !, Coup de Nageoire.
- **À propos** : une page « Modes et vocabulaire », quelques lignes par mode et un lexique
  court. Pas d'explication en jeu (Q12 : old school).
- **Feuillets** : un écran trop long pour la console (projet, données, vocabulaire, sauvegarde) se
  lit par pages, ▼ Suite et ▲ Avant ; rien ne défile.
- **Bas de console** : rangée ou série seulement pendant une partie.
- **Boutons désactivés** : pointillés et encre claire, la raison reste lisible.

## D47. Étape 6 : équilibrage (2026-12-22)

- **Gardien** : il garde son aura d'Alpha, à 75 % de sa force (PV et attaque). Remplacé par D49.
- **Potion en combat** : 80 % des PV max (60 % hors combat). Elle vaut le tour qu'elle coûte.
- **Entraînement** : « Allez, on s'entraîne ! », sans Potion. Une séance par campement (pas à la
  Veillée), pour une seule créature, qui gagne un demi-niveau, sans bonus de palier.
- **Route suivante** : +6 niveaux par palier au lieu de +4 ; les sauvages montent plus vite que
  l'XP du joueur.
- **Mesure** (`tests/simu.js` aux réglages du jeu, 300 Routes par départ, robot sans
  entraînement ni événements) : victoires 49 / 30 / 42 % (Son / Eau / Plante) avant, 80 / 63 /
  75 % après. À confirmer en jouant et avec la rangée de défaite des statistiques en ligne.

## D48. Écran titre de console (2026-12-22)

Proposition du game designer, à la demande de Yasik (« lourd, très très lourd »). Le logo, une
fenêtre de menu en texte (Route, Infini, Sauvegarde, Succès), un curseur ▶ en vidéo inverse. A
sur un mode qui a une partie ouvre sa sous-fenêtre (Continuer avec son résumé, Nouvelle) ; sans
partie, A lance une nouvelle partie. B referme la sous-fenêtre. Plus de slogan, de défilé de
créatures, de cartes de boutons ni de « aucune partie » : ce qui n'existe pas n'est pas montré.
Le Quotidien prendra la troisième ligne du menu quand il existera.

## D49. Retours du 2026-12-22 : dégâts, messages, carte, succès

- **Dégâts à l'écart de niveau** : l'ancienne formule multipliait les dégâts par le niveau de
  l'attaquant en plus de son attaque, qui grandit déjà ; les PV ne suivaient pas. Au N.9, un coup
  super efficace tuait d'un coup. Comme dans les jeux du genre, seul l'écart de niveau compte
  (5 % par niveau, entre −25 % et +35 %). À niveau égal, un coup neutre enlève 23 à 37 % des PV,
  un super efficace 46 à 75 %, du N.3 au N.15.
- **Gardien** (remplace le réglage de D47) : PV ×2 et attaque ×1 au total. Il ne tue plus d'un
  coup, mais il dure. Simulation aux réglages du jeu : 74 / 47 / 58 % de victoires (Son / Eau /
  Plante), défaites réparties sur la Route et au gardien.
- **Messages** (audit du game designer) : seuls la capture, l'évolution et l'Alpha vaincu
  attendent A, sans limite, avec un ▼ net qui rebondit ; le reste passe seul en 2,5 s, et A
  coupe l'attente. « Continuer ▼ » et « Reprendre la route ▼ » portent le même signe.
- **Carte** : la case où l'on est n'est plus qu'un repère (« toi ») sans cadre ; les cases où l'on
  peut aller ont un double cadre et un ▼ au-dessus.
- **Statistiques et succès** : feuillets (statistiques par sept, succès par quatre), avec
  Suite, Avant et Retour ; les succès à obtenir sont en pointillés, lisibles.

## D50. Le défi du jour (2026-12-22, demandé par Yasik)

- **Décision** : une troisième entrée au titre, « Quotidien ». Une Route par jour, la même pour
  tout le monde : la date (UTC) donne la graine, qui fixe la carte, le gardien, le compagnon imposé
  et tous les dés de la partie (`Math.random` suit la graine tant qu'un défi est en cours). Une
  seule tentative : gagné ou perdu, le défi est noté jusqu'au lendemain. Sa sauvegarde est à part
  de la Route et du mode infini ; un défi d'hier jamais fini ne se reprend plus.
- **Classement** : un troisième tableau, celui du jour seulement. Ordre : gagné, puis rangée
  atteinte, puis temps. En ligne, le serveur accepte le jour même ou la veille (partie commencée
  avant minuit), refuse un défi gagné sans rangée 10 ou en moins de 90 secondes.
- **Pourquoi** : un classement n'a de sens que si tout le monde joue la même partie. La graine
  seule de la carte ne suffisait pas, les combats tiraient leurs dés au hasard.
- **Écarté** : rejouer le défi autant qu'on veut (le meilleur score irait à qui recharge le plus).
- **Limite** : un joueur peut effacer ses données et rejouer le défi. Le classement en ligne
  l'accepte ; la vraie protection demanderait de rejouer la partie côté serveur.

## D51. Étape 7 : Monstridex comme objectif, police pixel, barres de console (2026-12-22)

- **Monstridex** : une forme jamais vue est une silhouette d'encre, sans nom (« ??? », « jamais
  vu ») ; vue, elle montre nom et chiffres ; obtenue (passée dans l'équipe ou la Boîte : départ,
  capture, évolution), elle porte la capsule ◉. Un compteur « Vus x / 27 · Obtenus y / 27 » en
  tête. Tout est gardé dans le profil, d'une partie à l'autre : c'est ce qui reste après une défaite.
- **Police** : Pixelify Sans (SIL OFL 1.1), embarquée dans le fichier, sans serveur de polices.
  Les symboles qu'elle n'a pas (◉ ▼ ▲ →) viennent de la police suivante.
- **Barres de défilement** : épaisses, carrées, à l'encre, sur une glissière en pointillés
  (Chrome, Safari) ; Firefox ne prend que les couleurs.
- **Titre** : « Quotidien » tout court, sans compagnon annoncé (Yasik).

## D52. Retours de Yasik sur la vague 2 (2026-12-22)

- **Défaite** : le score dit les rangées **franchies** (la case où l'on tombe ne compte pas : 9/10
  au pied du gardien, plus 10/10). Le Quotidien perdu le dit (« défi du jour perdu ») et ne parle
  plus du dernier campement.
- **Bilan d'abord, initiales ensuite** : défaite (Route, Quotidien, Infini) et fin de Route
  montrent leur bilan ; « Inscrire mes initiales » remplace les boutons de suite, mène à la
  saisie, puis revient au bilan complet.
- **Quotidien déjà joué** : grisé et barré au titre ; A dit encore le résultat.
- **Police de l'écran** : Early GameBoy (LDEJRuff, CC BY-SA), complétée des accents français et
  de / + % = (`outils/police-accents.py`), sur l'écran, la boîte de message et le menu de combat.
  Sans gras imité (il élargissait les lettres et débordait du menu titre). Pixelify Sans reste
  sur la coque, sans ligatures (« fi » cassé).
- **Réglages** : `scripts/reglages.js` rassemble tous les chiffres d'équilibrage (créatures,
  combat, capture, objets, Alpha, Route, infini), à modifier à la main puis recharger
  `index.html`. La simulation le lit par défaut.
- **Bonus** : « ∞ » au lieu de « R » pour un bonus valable toute la Route.
- **Curseur** : à l'arrivée sur un écran, il va au premier choix (le titre de l'écran est annoncé
  aux lecteurs d'écran) ; un retour le ramène sur le choix qui avait ouvert l'écran.

## D53. Options : la police de l'écran au choix (2026-12-22, demandé par Yasik)

- **Décision** : une entrée « Options » au titre, un seul réglage : la police de l'écran. ◀ ▶
  (ou un clic) passent d'une police à l'autre, avec un aperçu ; le choix est gardé dans le
  navigateur et effacé avec les données. Quatre polices : Early GameBoy (par défaut), GB Boot,
  Raster Forge, et la police du navigateur d'avant.
- **Accents** : `outils/police-accents.py` dessine les lettres accentuées sur la grille de pixels
  de chaque police (GB Boot avait des accents vides, Raster Forge n'en avait pas).
- **Écarté : Pokémon GB.** Police gratuite mais faite d'après la police d'un jeu Nintendo, sous un
  nom déposé, dans un dépôt public : risque de droits, et elle rapprocherait Route 1 d'un jeu
  existant précis. À réintroduire seulement si Yasik le décide en connaissance de cause. Réintroduite
  sous le nom Cartouche (D54).
- **Licences** : `fonts/LICENCES.md`. GB Boot interdit l'usage commercial sans accord de
  l'auteur : à revoir si Route 1 devenait payant.

## D54. Cartouche et polices de même taille (2026-12-22)

- **Cartouche** : Pokemon GB entre dans les Options sous ce nom, à la demande de Yasik et en
  connaissance du risque de droits noté en D53. Le nom ne renvoie à aucun jeu existant ; l'auteur
  et la police d'origine restent cités dans les crédits et dans `fonts/LICENCES.md`.
- **Même hauteur pour toutes** : l'écran règle `font-size-adjust:cap-height .75`, soit la hauteur
  de capitale d'Early GameBoy (6 pixels sur 8). GB Boot, petite, grandit ; les autres s'alignent.
  Les boutons héritent du réglage, que le navigateur leur retirait.
- **Hauteurs déclarées** : ce réglage lit la hauteur de capitale déclarée par la police. Pokemon GB
  annonçait 1 875 pour un H de 877 et sortait deux fois trop petite ; GB Boot n'en déclarait aucune.
  `outils/police-accents.py` écrit maintenant les vraies hauteurs, et `tests/polices.py` le vérifie.
- **Accents** : le script ne remplace plus un accent déjà dessiné, et `--capitales` impose les siens
  sur les capitales (ceux de Pokemon GB avaient la hauteur des minuscules). Le point du i n'est
  retiré que s'il est séparé de la lettre (le î de Raster Forge perdait la barre du I).

## D55. Équilibrage de la vague 2 : Routes de 15 rangées, capture et niveaux (2026-12-23)

Réponses de Yasik à la synthèse de la vague 2 (Q1, Q3, Q4, Q6), mesurées par `tests/simu.js`.

- **Routes de 15 rangées (Q4)** : une Route normale va jusqu'à la rangée 15 ; le Quotidien en garde
  10. Un campement toutes les cinq rangées (5 et 10), la Veillée en 14, le gardien en 15, au
  niveau 12 (`gardienParRangee` : +0,8 par rangée au-delà de 10). Les règles de chemin suivent la
  longueur (combats, féroces, vrais choix). Une partie commencée avant n'a pas de longueur dans
  son code : elle se recharge sur sa carte de 10 rangées, identique à l'octet près (testé).
- **La montée de niveau ne soigne plus en Route (Q1)**, Quotidien compris : l'équipe arrivait au
  gardien pleine de PV. Elle soigne toujours en infini.
- **Palier de la Route suivante : +11 niveaux** au lieu de +6 (Q1). Avec la même équipe, le robot
  franchissait la Route suivante à 99 % ; à +11, aussi souvent que la première.
- **4 rangées protégées** au lieu de 2 : le départ Eau perdait trop dans les hautes herbes.
- **Capture (Q3)** : le plafond baisse avec les PV restants, de 95 % à 0 PV à 35 % à PV pleins.
  Le Charme ne rend plus sûre la capture d'une créature en forme.
- **Infini (Q6)** : le niveau des sauvages suit une médiane de l'équipe tirée vers la meilleure
  créature (`referenceMeilleure` 0,6), et non plus la tête : plus d'appât, et les petits jouent.
- **Règle dite (Q4)** : « Une capture ne rapporte pas d'XP », dans Modes et vocabulaire.
- **Mesure** (robot prudent, sans entraînement ni événements, 300 Routes par départ) : Son 60 %,
  Eau 46 %, Plante 45 % sur 15 rangées ; Quotidien de 10 rangées : 72 %, 43 %, 45 %.
- **Serveur** : le signal de fin de Route porte la longueur (10 à 20) ; les mesures d'avant
  restent lues comme des Routes de 10.

## D56. Routes générées à chaque palier, niveaux plafonnés à 100 (2026-12-23, demandé par Yasik)

- **Décision** : plutôt que des Routes écrites à la main, la Route suivante est générée, comme les
  étages d'un jeu à la Isaac. Sa graine tire deux milieux qui se suivent (la première moitié des
  rangées, puis la seconde), chacun avec trois lignées favorisées, et les gardiens possibles parmi
  ces lignées. Cinq milieux de début (Prairie, Marais, Rivage, Lande, Glacier), cinq de fin
  (Forêt, Grotte, Falaise, Ruines, Pic gelé) : 25 Routes nommées, et des cartes infinies.
- **Ce qui ne change pas** : la Lisière reste la première Route et celle du Quotidien ; la carte,
  les événements et les règles de chemin sont les mêmes partout ; le palier monte les niveaux
  (+11 par Route, D55).
- **Identifiant** : `gen-<graine>` dans le code de sauvegarde ; la même graine redonne la même
  Route (`routeDef`, `scripts/routes-data.js`).
- **Plafond** : en Route, aucun adversaire ni gardien au-dessus du niveau 100. L'infini, lui, n'a
  pas de plafond (Q2).
- **Mesure** (robot, Routes enchaînées) : environ 50 % de Routes franchies à chaque palier, avec
  plus d'écart qu'avant : un milieu peut servir ou gêner le compagnon. C'est voulu.
- **Plus tard** : des icônes et décors propres à chaque milieu (images pixel à générer).

## D57. Vague 2, fin : scènes, phrases de gardien, illusion de console, lisibilité (2026-12-23)

- **Q7 : évolution en soutien** : sa scène (les deux formes qui alternent) se joue à la fin du
  combat, comme hors combat ; avant, une seule ligne pendant qu'on voyait une autre créature.
- **Q5 : phrases de gardien** : une par lignée (`PHRASES_GARDIEN`, `scripts/data.js`) ; l'ancienne
  parlait de forêt même ailleurs. La vraie variété des Routes vient de D56.
- **Q8 : illusion de console** : plus aucun emoji en couleur (⛺ 💾 📊 🏆), un test l'interdit ;
  les symboles de texte (▲ ◉ ⚔ ✚…) restent, à l'encre. Le bouton natif « Choisir un fichier » est
  caché derrière « Ouvrir un fichier ». Les chiffres flottants restent (ils existaient sur
  console), mais toujours à l'encre (Q9).
- **Q10 : annonce du Quotidien** : avant de partir, « Défi du 23/12 : Givrette. Une Route de 10
  rangées, la même pour tous. Une seule tentative. » A part, B renonce.
- **Q9 : lisibilité** : les choix de scène et de PNJ se lisent comme un menu (encre, négatif sous le
  curseur) ; les textes de page, de carte et de choix du compagnon passent de 9 à 10 px. Les
  listes (crédits, commandes) restent à 9 px : à 10, elles débordent l'écran fixe. Un test vérifie
  qu'aucun écran ne défile, avec chacune des cinq polices.
- **Écarté** : l'indice quand une Capsule rate (assistance, section 5 de la synthèse).
- **À faire en images** : les symboles de texte restants de la carte et du sac pourraient devenir
  des icônes pixel générées.

## D58. Décors dessinés : icônes de carte, fonds de combat par milieu, options Fond et Console (2026-12-23, demandé par Yasik)

- **Icônes de carte** : les cases n'affichent plus de symbole de texte (⌂ ⚔ ☠ ? ☺ ▣ Ω) mais les
  icônes dessinées de `images/icones-carte.png` (départ, combat, féroce, événement, rencontre,
  coffre, Veillée, gardien). Le campement garde la tente de la planche du sac. La légende « ? »
  montre les mêmes icônes.
- **Fonds de combat** : un par milieu. La Lisière a ses hautes herbes puis sa forêt ; chaque Route
  générée prend le fond de son milieu de début, puis de fin (`fondCombat`, `routes-data.js`). En
  infini, le décor change de milieu toutes les 5 victoires (`fondInfini`). Les fonds sont à leur
  grille (191 × 127) et affichés ×3, collés en bas de l'arène : le haut, crème et vide, est rogné.
- **Option « Fond »** : le décor derrière la console. La nuit d'origine reste le premier choix ; huit
  fonds dessinés (jour, aube, crépuscule, sous-bois, rivage, neige, écran vert, encre), presque unis
  avec de petits motifs en bas, portent leur propre sentier.
- **Option « Console »** : la couleur de la coque seule (indigo d'origine, gris, blanc, noir,
  rouge, jaune, orange, marron, vert, bleu, violet). L'écran ne change pas. Toutes les couleurs de la coque passent
  par des variables CSS ; chaque coque fixe aussi ses textes, ses chiffres, ses touches et son
  curseur, avec un contraste vérifié par un test (4,5:1 pour le texte, 3:1 pour le curseur).
- **Écarté** : une coque translucide. Le texte posé dessus dépendrait du fond de page, son contraste
  ne serait pas garanti.


## D59. Téléphone : la même console, réduite d'un bloc ; parenthèses lisibles (2026-12-23)

- **Console de largeur fixe (470 px)**. Sur téléphone, elle se resserrait à la largeur de l'écran :
  la créature du joueur passait sous son cadre et les boutons d'action débordaient. Elle garde
  maintenant sa mise en page et `ajusterConsole` la réduit pour tenir dans la largeur. Le plancher
  de 0,8 (texte agrandi, WCAG 1.4.4) ne vaut plus que pour la hauteur.
- **Capsule** : `arenaPos` mesurait à l'écran, après la mise à l'échelle, et plaçait la capsule en
  pixels de l'arène. Elle partait à côté dès que l'échelle s'éloignait de 1. Elle divise par
  l'échelle.
- **Early GameBoy** : ses parenthèses et crochets étaient des ronds barrés, « (N.20) » se lisait
  « 0N.200 ». Redessinés sur sa grille par `outils/police-accents.py --extras` ; un test vérifie
  que ces signes restent plus étroits qu'une lettre, dans chaque police.

## D60. Option « Texte » (Normal, Grand) ; le Quotidien sur une Route générée (2026-12-23, demandé par Yasik)

- **Texte Grand** (retour de Karim, vague 2) : un seul levier, la hauteur de capitale de la police
  d'écran (`font-size-adjust`, 0,75 → 0,9), donc tout ce qui s'écrit à l'écran grandit d'un
  cinquième, avec chacune des cinq polices. La console garde sa taille. Pour que rien ne défile,
  Commandes, Crédits et Sauvegarde passent en feuillets, « Sac et effets » en deux feuillets ; en
  Grand, le code de sauvegarde garde sa taille (il se copie, il ne se lit pas) et les pages de texte
  ont un interligne un peu plus serré. Les libellés courts taillés pour leur case (menu de combat,
  cases de la carte) restent en Normal : en Grand, ils sortaient de leur cadre. Un test mesure
  chaque écran fixe, le combat et la carte dans les deux tailles, avec chaque police.
- **Quotidien** : il ne rejoue plus toujours la Lisière. La date choisit une Route générée
  (`routeDuJour`), deux milieux tirés comme pour les Routes suivantes ; l'annonce du défi les nomme.
  La graine des milieux est mêlée à part, pour que compagnon et milieux ne varient pas ensemble.

## D61. Numéro de version et réglages dans la sauvegarde (2026-12-24)

- **Version** : le jeu porte un vrai numéro, `x.y.z`, écrit une seule fois dans `package.json`.
  `build.js` le recopie dans la page construite, en petit en bas des Crédits ; la source non
  construite affiche « dev ». `1.0.0` est la version en ligne le 24 décembre 2026, avec une
  étiquette Git `v1.0.0`. La refonte du combat sera `1.1.0`.
- **Réglages dans la sauvegarde complète** : police, taille du texte, fond et couleur de la console
  partent avec le code et s'appliquent à l'import. Chaque navigateur garde ses propres réglages ;
  le code est le moyen de les transporter. Un ancien code sans réglages, ou un réglage inconnu,
  laisse ceux du navigateur.

## D62. Combat refait : attaques 2-E, menu 4-A, panneau 3-B (version 1.1.0, 2026-12-24)

Choisi par Yasik sur maquettes (`Claude_space/route-1-maquettes`), à la suite d'un retour de
joueur : « je me suis retrouvé à lancer des capsules pour rien ».

- **Panneau 3-B** : sous l'écran, le panneau montre le texte ou le menu, chacun sur toute sa
  hauteur (178 px, inchangée), jamais les deux. Le message lu (« Un Voltix sauvage apparaît ! »)
  s'efface dès que le menu revient. Les lecteurs d'écran reçoivent toujours chaque message.
- **Menu 4-A** : Attaque en grand à gauche, Équipe dessous ; Capsule, Potion et Rappel à droite,
  plus petits, en pointillés, derrière un filet. Le curseur part sur Attaque ; l'ordre de lecture
  est Attaque, Équipe, puis les objets.
- **Attaques 2-E** : chaque case porte l'icône du type et un bord de 1 px de sa couleur, le nom sur
  une seule ligne et « Puiss. xx » dessous. Le type n'est pas écrit : l'icône le montre, le lecteur
  d'écran le dit (« Cri Perçant, type Son, puissance 52 »). Retour, plus étroit, à droite.
- **Noms d'attaques de 13 signes au plus**, pour tenir sur une ligne avec chaque police :
  Coquillade, Nageoirade, Plaquage Glu, Ombre Sourde, Pluie Pétales, Griffombre, Voile Noir. Les
  sauvegardes ne gardent pas les noms : rien ne casse. Les références des règles
  (`fixtures/regles.json`) n'ont changé que par ces noms.
- **Type Normal** : il a maintenant son icône, un rond neutre sur gris, utilisé par les attaques.
- Tests : `combat-v2.e2e.mjs` et `combat-v2.test.js`, écrits avant le code.

## D63. Icônes du pack 1-Bit de Kenney (2026-12-25)

- **Pourquoi** : les symboles de texte (⚔, ◉, ✚…) et les icônes générées en couleur faisaient
  bricolé à côté de l'écran de console. Le pack 1-Bit de Kenney (licence CC0, crédit facultatif,
  cité quand même dans les Crédits) donne des icônes d'une couleur, dessinées pour 16 px.
- **Choix de Yasik**, sur planches de candidats : Attaque (hache), Équipe (groupe), Capsule (cercle
  pointé), Potion (fiole), Rappel (cœur fendu), Retour (flèche creuse) ; carte : Départ (maison),
  Combat (épée), Féroce (crâne), Événement (« ! »), PNJ (visage), Coffre, Gardien (monstre),
  campement et Veillée (les deux tentes) ; bonus : Force (poings), Garde (bouclier), Charme (cœur
  en bulle), Encens (flamme) ; états : Assourdi (haut-parleur muet), Poison (crâne), Gelé (cristaux),
  Paralysé (étincelles). Le crâne sert deux fois, Féroce sur la carte et Poison en combat.
- **Dessin** : chaque icône est une grille de 16 × 16 (`scripts/icones-1bit.js`, écrite par
  `outils/icones-1bit.py`), dessinée en SVG à la couleur du texte : nette à toute échelle de la
  console, en négatif sous le curseur, blanche dans le badge d'état. Tailles entières seulement,
  16 px, et 32 px pour Attaque.
- **Écarté** : le pack n'a pas de quoi faire les icônes de type (ni goutte, ni éclair, ni dragon) ;
  elles restent un chantier à part. `icones.png` et `icones-carte.png` ne servent plus.
