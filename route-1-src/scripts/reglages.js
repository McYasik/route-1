/* =================== RÉGLAGES DU JEU =================== */
// Tous les chiffres d'équilibrage au même endroit, à modifier à la main pour tester.
// Mode d'emploi : changer une valeur, enregistrer, recharger index.html dans le navigateur. Pour
// le fichier tout-en-un (route-1.html), relancer `node build.js`.
// Mesurer l'effet sans jouer : `N=300 node tests/simu.js` (la simulation lit ce fichier).
// Après un changement voulu des règles de combat, la référence des tests change aussi :
// `node tests/run.js` le signale (voir la section Tests du README des sources).
// Ce fichier est chargé avant tous les autres.

const REGLAGES = {
  /* --- Créatures --- */
  pvParNiveau: 4,          // PV max gagnés par niveau
  attaqueParNiveau: 1.4,   // attaque gagnée par niveau (arrondie à l'entier inférieur)
  xpParNiveau: 32,         // XP pour passer un niveau = niveau actuel × cette valeur
  soinMonteeNiveau: 0.35,  // part des PV max rendue à chaque montée de niveau, en infini seulement
  evolution: [9, 15],      // niveaux d'évolution : stade 1 vers 2, puis 2 vers 3

  /* --- Combat --- */
  forceCoup: 1.2,          // multiplicateur général des dégâts
  ecartNiveau: 0.05,       // dégâts en plus (ou en moins) par niveau d'écart
  ecartMin: 0.75,          // plancher de l'effet de l'écart de niveau
  ecartMax: 1.35,          // plafond de l'effet de l'écart de niveau
  chanceEtat: 0.07,        // chance qu'une attaque élémentaire inflige son état

  /* --- Capture --- */
  captureBase: 0.22,       // chance de capture à PV pleins
  capturePv: 0.68,         // chance ajoutée selon les PV retirés (toute la valeur à 0 PV)
  captureCharme: 0.2,      // chance ajoutée par le bonus Charme
  captureMax: 0.95,        // plafond de la chance de capture, à 0 PV
  capturePlafondPv: 0.6,   // le plafond baisse de cette valeur à PV pleins (95 % → 35 %)
  captureAlpha: 0.45,      // la chance est multipliée par cette valeur contre un Alpha

  /* --- Objets --- */
  potionCombat: 0.8,       // part des PV max rendue par une Potion en combat
  potionHorsCombat: 0.6,   // part des PV max rendue par une Potion au campement ou sur la carte
  bonusForce: 1.25,        // multiplicateur de dégâts du bonus Force
  chanceButin: 0.6,        // chance qu'un sauvage vaincu laisse un objet

  /* --- Alpha et gardien --- */
  alphaPv: 1.6,            // PV max d'un Alpha (rencontre ou gardien)
  alphaAttaque: 1.25,      // attaque d'un Alpha
  gardienPv: 1.25,         // en plus, pour le gardien de Route (total PV ×2)
  gardienAttaque: 0.8,     // en plus, pour le gardien de Route (total attaque ×1)
  xpAlpha: 1.6,            // XP d'un Alpha vaincu, multipliée par cette valeur

  /* --- Route --- */
  niveauDepart: 6,         // niveau du compagnon de départ
  xpRoute: 2,              // multiplicateur d'XP des combats de la Route
  sauvageBase: 2,          // niveau d'un sauvage = base + rangée ÷ pente (+0 ou +1, +3 si féroce)
  sauvagePente: 2,
  niveauGardien: 8,        // niveau du gardien d'une Route de 10 rangées (Quotidien)
  gardienParRangee: 0.8,   // niveaux de gardien en plus par rangée au-delà de 10
  longueurRoute: 15,       // rangée du gardien en mode Route (le Quotidien garde 10)
  gardienStade: 1,         // stade du gardien : 0, 1 ou 2 (deuxième stade par défaut)
  rangsProteges: 4,        // premières rangées sans sauvage d'un type qui bat le compagnon (vague 2 : 2 → 4,
                           // le départ Eau perdait trop dans les herbes)
  niveauMax: 100,          // niveau maximal d'une créature du joueur (les sauvages de l'infini le dépassent)
  palierNiveaux: 11,       // niveaux ajoutés à toute la Route à chaque « Route suivante » (vague 2 : 6 → 11,
                           // la Route suivante était franchie à 99 % ; à 11, aussi dure que la première)
  entrainement: 0.5,       // XP d'une séance d'entraînement, en part du niveau à passer

  /* --- Mode infini --- */
  campementTous: 3,        // un campement toutes les N victoires
  referenceMeilleure: 0.6, // niveau des sauvages : médiane de l'équipe tirée vers la meilleure (0 = médiane, 1 = meilleure)
};
