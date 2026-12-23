// Définition des Routes : données pures, lues par route.js (génération) et par l'affichage.
// Les chiffres viennent de docs/CONTENU.md §1 et de GDD.md §5-6 ; ce sont des points de départ,
// réglés ensuite par la simulation (lot 3).

// Familles d'étapes, pour l'invariant des « vrais choix » (ARCHITECTURE.md 3.3) : deux sentiers
// de familles différentes offrent une vraie décision.
const FAMILLES = {wild:"combat", fierce:"combat", camp:"soin", vigil:"soin", loot:"ressources",
                  npc:"rencontre", start:"depart", guardian:"combat"};

// Catalogue des événements (première vague, CONTENU.md §2.2). Ici seulement ce que la carte
// affiche et ce dont la génération a besoin : nom court, indice, zone, famille. Le texte et les
// effets arrivent avec events.js (lot 4).
const EVENTS = {
  source:           {nom:"Source",        indice:"soins",      zone:"partout", famille:"soin"},
  baies:            {nom:"Buisson",       indice:"soins",      zone:"herbes",  famille:"soin"},
  bavou_blesse:     {nom:"Bavou blessé",  indice:"rencontre",  zone:"partout", famille:"rencontre"},
  nid:              {nom:"Nid agité",     indice:"danger",     zone:"foret",   famille:"rencontre"},
  empreintes:       {nom:"Empreintes",    indice:"rencontre",  zone:"herbes",  famille:"rencontre"},
  defi_lou:         {nom:"P'tite Lou",    indice:"défi",       zone:"partout", famille:"rencontre"},
  conseil_hortense: {nom:"Hortense",      indice:"conseil",    zone:"partout", famille:"rencontre"},
  eboulement:       {nom:"Arbre tombé",   indice:"effort",     zone:"foret",   famille:"rencontre"},
  orage:            {nom:"Orage",         indice:"abri",       zone:"herbes",  famille:"soin"},
  marchand:         {nom:"Marchand",      indice:"troc",       zone:"partout", famille:"ressources"},
  brume:            {nom:"Brume",         indice:"danger",     zone:"foret",   famille:"rencontre"},
  vieux_camp:       {nom:"Vieux camp",    indice:"repos",      zone:"partout", famille:"soin"},
};

const ROUTES = {
  lisiere: {
    nom: "la Lisière",
    // Zone de chaque rangée : les hautes herbes sur la première moitié, puis la forêt (1 à 4,
    // puis 5 à 8 pour 10 rangées).
    zone: (row, L = 10) => row <= Math.floor((L - 2) / 2) ? "herbes" : "foret",
    // Lignées favorisées par zone (80 % des combats), par nom de type de LINES.
    groupes: {herbes:["Plante", "Électrik", "Eau"], foret:["Plante", "Poison", "Spectre"]},
    // Fond de combat de chaque zone (images/fond-<nom>.png).
    fonds: {herbes:"lisiere-herbes", foret:"lisiere-foret"},
    gardiens: ["Plante", "Électrik", "Poison", "Spectre"],
    // Équilibrage v1 (D32, 2026-12-21), mesuré par tests/simu.js puis à régler en jouant. Un combat
    // contre un type qui bat sa créature est presque perdu à tout niveau, et la Route ne soigne
    // qu'au campement : d'où un départ plus haut, des sauvages plus bas, l'XP doublée, et des
    // premières rangées sans contre-type du compagnon de départ.
    // Niveau de base d'un combat sauvage selon la rangée (+0 ou +1 au tirage, +3 pour une féroce).
    // Les chiffres viennent de reglages.js.
    niveau: row => REGLAGES.sauvageBase + Math.floor(row / REGLAGES.sauvagePente),
    niveauGardien: REGLAGES.niveauGardien,
    gardienStade: REGLAGES.gardienStade,
    niveauDepart: REGLAGES.niveauDepart,
    xpRoute: REGLAGES.xpRoute,
    rangsProteges: REGLAGES.rangsProteges,
    // Poids relatifs de tirage des natures (CONTENU.md §1), selon la rangée.
    poids(row, L = 10){
      if(row <= Math.floor((L - 2) / 2)) return {wild:55, fierce: row <= 2 ? 0 : 8, event:20, npc:10, loot:7, camp:0};
      return {wild:45, fierce:15, event:20, npc:8, loot:7, camp:5};
    },
    evenements: Object.keys(EVENTS),
  },
};

// Routes générées (vague 2, D56) : après la Lisière, chaque Route suivante tire son environnement
// d'une graine, comme les étages d'un jeu à la Isaac. Deux milieux se suivent (la première moitié
// des rangées, puis la seconde) ; chacun favorise trois lignées. Les gardiens possibles viennent de
// ces lignées. Les zones internes gardent les noms « herbes » et « foret » : elles choisissent les
// événements (Source, Nid…), qui restent les mêmes pour toutes les Routes.
const MILIEUX = [
  {nom:"la Prairie", fond:"prairie",    zone:"herbes", types:["Plante", "Électrik", "Son"]},
  {nom:"le Marais", fond:"marais",     zone:"herbes", types:["Eau", "Poison", "Plante"]},
  {nom:"le Rivage", fond:"rivage",     zone:"herbes", types:["Eau", "Son", "Glace"]},
  {nom:"la Lande", fond:"lande",      zone:"herbes", types:["Son", "Roche", "Électrik"]},
  {nom:"le Glacier", fond:"glacier",    zone:"herbes", types:["Glace", "Eau", "Roche"]},
  {nom:"la Forêt", fond:"foret",      zone:"foret",  types:["Plante", "Poison", "Spectre"]},
  {nom:"la Grotte", fond:"grotte",     zone:"foret",  types:["Roche", "Spectre", "Dragon"]},
  {nom:"la Falaise", fond:"falaise",    zone:"foret",  types:["Roche", "Dragon", "Électrik"]},
  {nom:"les Ruines", fond:"ruines",    zone:"foret",  types:["Spectre", "Son", "Poison"]},
  {nom:"le Pic gelé", fond:"pic-gele",   zone:"foret",  types:["Glace", "Dragon", "Spectre"]},
];
const PREFIXE_GEN = "gen-";
const idRouteGeneree = graine => PREFIXE_GEN + (graine >>> 0).toString(36);
const routesGenerees = {};
// Définition d'une Route par son identifiant : « lisiere », ou une Route générée « gen-… ».
// Renvoie null pour un identifiant inconnu (code de sauvegarde abîmé).
function routeDef(id){
  if(ROUTES[id]) return ROUTES[id];
  if(typeof id !== "string" || !id.startsWith(PREFIXE_GEN)) return null;
  const graine = parseInt(id.slice(PREFIXE_GEN.length), 36);
  if(!Number.isFinite(graine)) return null;
  if(routesGenerees[id]) return routesGenerees[id];
  const rng = makeRng(graine ^ 0x5A17);
  const debut = rng.pick(MILIEUX.filter(m => m.zone === "herbes"));
  const fin = rng.pick(MILIEUX.filter(m => m.zone === "foret"));
  const pool = [...new Set([...debut.types, ...fin.types])];
  const gardiens = [];
  while(gardiens.length < Math.min(4, pool.length)){
    const t = rng.pick(pool);
    if(!gardiens.includes(t)) gardiens.push(t);
  }
  const L = ROUTES.lisiere;
  return routesGenerees[id] = Object.assign({}, L, {
    nom: debut.nom + " et " + fin.nom,
    groupes: {herbes: debut.types, foret: fin.types},
    fonds: {herbes: debut.fond, foret: fin.fond},
    gardiens,
  });
}

// Version du générateur de carte : une graine ne redonne la même carte qu'à version égale.
const ROUTE_GEN = 3; // 2 : deux sentiers sœurs n'ont jamais la même nature (D29) ; 3 : sentiers courts (D42)
// Générateurs encore acceptés : une Route commencée avec le 2 se recharge à l'identique.
const GENS_CONNUS = [2, 3];

// Fond de combat (2026-12-23) : celui du milieu de la zone où l'on se bat. Une Route inconnue
// retombe sur la Lisière.
function fondCombat(routeId, row, L = 10){
  const def = routeDef(routeId) || ROUTES.lisiere;
  return def.fonds[def.zone(row, L)];
}
// Mode infini : le décor change de milieu toutes les 5 victoires de la série.
const fondInfini = serie => MILIEUX[Math.floor(serie / 5) % MILIEUX.length].fond;
