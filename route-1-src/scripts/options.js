/* =================== OPTIONS =================== */
// Un seul réglage pour le joueur (Yasik) : la police de l'écran. Entrée ouvre Options depuis le
// titre, ◀ ▶ (ou un clic) changent de police, l'aperçu et tout l'écran suivent aussitôt. Le choix
// est gardé dans ce navigateur. Les polices viennent de fonts/ (licences dans fonts/LICENCES.md).

const CLE_POLICE = "route1.police";
// serre : écart entre les lettres. Early GameBoy a une chasse d'un cadratin, resserrée d'un pixel.
const POLICES = [
  {id:"early", nom:"Early GameBoy", famille:'"Early GameBoy FR"', serre:"-.125em"},
  {id:"cartouche", nom:"Cartouche", famille:'"Cartouche FR"', serre:"-.125em"},
  {id:"gbboot", nom:"GB Boot", famille:'"GB Boot FR"', serre:"0"},
  {id:"raster", nom:"Raster Forge", famille:'"Raster Forge FR"', serre:"0"},
  {id:"navigateur", nom:"Police du navigateur", famille:'"Courier New", ui-monospace, monospace', serre:"0"},
];
const policeActuelle = () => POLICES.find(p => p.id === lire(CLE_POLICE)) || POLICES[0];
function appliquerPolice(p){
  // Banc d'essai sous Node : pas de page à habiller.
  if(!document.documentElement) return;
  const r = document.documentElement.style;
  r.setProperty("--police-ecran", p.famille);
  r.setProperty("--police-serre", p.serre);
  const b = $("#opt-police");
  if(!b) return;
  b.querySelector(".opt-val").textContent = p.nom;
  b.setAttribute("aria-label", "Police de l'écran : " + p.nom + ". Flèches gauche et droite pour changer.");
}
// pas : +1 police suivante, -1 précédente, en boucle.
function changerPolice(pas){
  const i = POLICES.indexOf(policeActuelle());
  const p = POLICES[(i + pas + POLICES.length) % POLICES.length];
  ecrire(CLE_POLICE, p.id);
  appliquerPolice(p);
  $("#opt-live").textContent = p.nom;
  sfx.click();
}
appliquerPolice(policeActuelle());
