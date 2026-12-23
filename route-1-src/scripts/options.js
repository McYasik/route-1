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

// Taille du texte (vague 2, Karim) : Grand agrandit d'un cinquième tout ce qui s'écrit à l'écran,
// d'un seul levier (font-size-adjust, styles/console.css). La console garde sa taille : les
// écrans longs passent par feuillets, comme en Normal.
const CLE_TEXTE = "route1.texte";
const TAILLES_TEXTE = [{id:"normal", nom:"Normal"}, {id:"grand", nom:"Grand"}];
const texteActuel = () => TAILLES_TEXTE.find(t => t.id === lire(CLE_TEXTE)) || TAILLES_TEXTE[0];
function appliquerTexte(t){
  if(!document.documentElement) return;
  document.documentElement.dataset.texte = t.id;
  majLigne("#opt-texte", "Taille du texte", t.nom);
}

// Fond de page (2026-12-23) : le décor derrière la console. La nuit, le fond d'origine avec son
// sentier, reste le premier choix ; les autres sont dessinés (images/fond-page-<id>.png) et
// portent leur propre sentier. La couleur remplit la fenêtre au-delà de l'image.
const CLE_FOND = "route1.fond";
const FONDS = [
  {id:"nuit", nom:"Nuit", couleur:"#16172d"},
  {id:"jour", nom:"Jour", couleur:"#fefae6"},
  {id:"aube", nom:"Aube", couleur:"#fedcde"},
  {id:"crepuscule", nom:"Crépuscule", couleur:"#321430"},
  {id:"foret", nom:"Sous-bois", couleur:"#21361b"},
  {id:"rivage", nom:"Rivage", couleur:"#feedc4"},
  {id:"neige", nom:"Neige", couleur:"#eaf2f9"},
  {id:"ecran", nom:"Écran vert", couleur:"#bbcd7a"},
  {id:"encre", nom:"Encre", couleur:"#000000"},
];
const fondActuel = () => FONDS.find(f => f.id === lire(CLE_FOND)) || FONDS[0];
function appliquerFond(f){
  if(!document.documentElement) return;
  document.documentElement.dataset.fond = f.id;
  majLigne("#opt-fond", "Fond de page", f.nom);
}

// Couleur de la console (2026-12-23) : seule la coque change, l'écran reste le même. Chaque
// couleur porte celles de ses textes et de ses touches, choisies pour rester lisibles (4,5:1,
// vérifié par tests/decors.test.js). L'indigo d'origine reste le premier choix.
const CLE_CONSOLE = "route1.console";
const CONSOLES = [
  {id:"indigo", nom:"Indigo", c:{shell:"#1c2138", shell2:"#262d52", shell3:"#141830", bord:"#343c68", filet:"#3a4370",
    texte:"#c9cde8", texte2:"#9aa2d4", touche:"#232a4a", toucheTexte:"#c9cde8", ombre:"#151a30", pilule:"#5a6188", piluleOff:"#3a405e", texteOff:"#7880a8",
    chiffre:"#ffd14f", chiffre2:"#7ad07a", focus:"#fffbe8"}},
  {id:"gris", nom:"Gris", c:{shell:"#b8b7b2", shell2:"#cbcac5", shell3:"#4f525c", bord:"#8e8d88", filet:"#6e6d69",
    texte:"#1f2347", texte2:"#2f3245", touche:"#2b2b30", toucheTexte:"#dcdce0", ombre:"#121215", pilule:"#77767a", piluleOff:"#9d9c98", texteOff:"#55555a",
    chiffre:"#6a150e", chiffre2:"#154a1c", focus:"#1f2347"}},
  {id:"blanc", nom:"Blanc", c:{shell:"#e6e5df", shell2:"#f4f3ee", shell3:"#474a54", bord:"#b9b8b2", filet:"#8f8e88",
    texte:"#1f2347", texte2:"#353849", touche:"#34343a", toucheTexte:"#e6e6ea", ombre:"#16161a", pilule:"#8a898d", piluleOff:"#c2c1bc", texteOff:"#6a6a70",
    chiffre:"#6a150e", chiffre2:"#154a1c", focus:"#1f2347"}},
  {id:"noir", nom:"Noir", c:{shell:"#19191c", shell2:"#26262b", shell3:"#0c0c0e", bord:"#38383e", filet:"#45454c",
    texte:"#e4e4ea", texte2:"#b4b4be", touche:"#2e2e34", toucheTexte:"#e4e4ea", ombre:"#060607", pilule:"#55555c", piluleOff:"#34343a", texteOff:"#7c7c86",
    chiffre:"#ffd14f", chiffre2:"#7ad07a", focus:"#fffbe8"}},
  {id:"rouge", nom:"Rouge", c:{shell:"#9c1d28", shell2:"#b02633", shell3:"#3a1216", bord:"#c24852", filet:"#d0646d",
    texte:"#ffffff", texte2:"#ffe3e5", touche:"#2c1316", toucheTexte:"#f5e0e2", ombre:"#140708", pilule:"#6a1820", piluleOff:"#7e2a32", texteOff:"#e0a0a6",
    chiffre:"#ffe27a", chiffre2:"#c8f5c8", focus:"#ffffff"}},
  {id:"jaune", nom:"Jaune", c:{shell:"#e6bf2c", shell2:"#f0cf45", shell3:"#3b3420", bord:"#b8961c", filet:"#9a7e18",
    texte:"#2a2410", texte2:"#3d3414", touche:"#2c2818", toucheTexte:"#f2e6b0", ombre:"#121008", pilule:"#8a7420", piluleOff:"#c9a52a", texteOff:"#6a5a1a",
    chiffre:"#6a1a10", chiffre2:"#1f4a1f", focus:"#2a2410"}},
  {id:"orange", nom:"Orange", c:{shell:"#e8741e", shell2:"#f08834", shell3:"#3a2210", bord:"#c05c12", filet:"#a24c0e",
    texte:"#1e1006", texte2:"#2e1a08", touche:"#2e1a0c", toucheTexte:"#f8dcc0", ombre:"#140a04", pilule:"#9a4a10", piluleOff:"#d06818", texteOff:"#5a2e0a",
    chiffre:"#3c0a06", chiffre2:"#10300f", focus:"#1e1006"}},
  {id:"marron", nom:"Marron", c:{shell:"#5c3a22", shell2:"#6c462a", shell3:"#24160c", bord:"#7c5434", filet:"#8a6040",
    texte:"#fbf0e4", texte2:"#ead8c4", touche:"#2c1c10", toucheTexte:"#f0e0cc", ombre:"#120a04", pilule:"#3e2716", piluleOff:"#4e321e", texteOff:"#c0a084",
    chiffre:"#ffd98a", chiffre2:"#c8f0b8", focus:"#ffffff"}},
  {id:"vert", nom:"Vert", c:{shell:"#256a3e", shell2:"#2e7a49", shell3:"#12281a", bord:"#3f8f5b", filet:"#4e9c68",
    texte:"#ffffff", texte2:"#e2f4e8", touche:"#16301f", toucheTexte:"#e2f4e8", ombre:"#08140c", pilule:"#1a4a2c", piluleOff:"#2f6a44", texteOff:"#9cc8aa",
    chiffre:"#fff4b8", chiffre2:"#e0ffe8", focus:"#ffffff"}},
  {id:"bleu", nom:"Bleu", c:{shell:"#1d5296", shell2:"#2662ad", shell3:"#10213a", bord:"#3a76c0", filet:"#4f86cc",
    texte:"#ffffff", texte2:"#e2ecfb", touche:"#122544", toucheTexte:"#e2ecfb", ombre:"#08111f", pilule:"#163e72", piluleOff:"#2a5a98", texteOff:"#9ab6de",
    chiffre:"#ffe066", chiffre2:"#c8f5c8", focus:"#ffffff"}},
  {id:"violet", nom:"Violet", c:{shell:"#4a2a78", shell2:"#5a3590", shell3:"#241540", bord:"#6e4aa4", filet:"#7c5ab0",
    texte:"#f0e8fb", texte2:"#d4c4ee", touche:"#2a1a46", toucheTexte:"#ece2fa", ombre:"#130a22", pilule:"#35205a", piluleOff:"#4e3478", texteOff:"#a890cc",
    chiffre:"#ffd14f", chiffre2:"#9be09b", focus:"#ffffff"}},
];
const consoleActuelle = () => CONSOLES.find(c => c.id === lire(CLE_CONSOLE)) || CONSOLES[0];
// Nom de la variable CSS de chaque couleur de coque (styles/console.css, :root).
const VARS_CONSOLE = {shell:"--shell", shell2:"--shell2", shell3:"--shell3", bord:"--shell-bord", filet:"--shell-filet",
  texte:"--shell-texte", texte2:"--shell-texte2", touche:"--touche", toucheTexte:"--touche-texte", ombre:"--touche-ombre",
  pilule:"--pilule", piluleOff:"--pilule-off", texteOff:"--shell-texte-off",
  chiffre:"--shell-chiffre", chiffre2:"--shell-chiffre2", focus:"--shell-focus"};
function appliquerConsole(k){
  if(!document.documentElement) return;
  const r = document.documentElement.style;
  for(const [cle, v] of Object.entries(VARS_CONSOLE)) r.setProperty(v, k.c[cle]);
  document.documentElement.dataset.console = k.id;
  majLigne("#opt-console", "Couleur de la console", k.nom);
}

// Texte d'une ligne d'Options et son nom pour les lecteurs d'écran.
function majLigne(sel, nom, val){
  const b = $(sel);
  if(!b) return;
  b.querySelector(".opt-val").textContent = val;
  b.setAttribute("aria-label", nom + " : " + val + ". Flèches gauche et droite pour changer.");
}

// Les réglages, changés de la même façon par ◀ ▶ ou un clic (pad.js, main.js).
const REGLAGES_JOUEUR = {
  police: {liste: POLICES, actuel: policeActuelle, cle: CLE_POLICE, appliquer: appliquerPolice},
  texte: {liste: TAILLES_TEXTE, actuel: texteActuel, cle: CLE_TEXTE, appliquer: appliquerTexte},
  fond: {liste: FONDS, actuel: fondActuel, cle: CLE_FOND, appliquer: appliquerFond},
  console: {liste: CONSOLES, actuel: consoleActuelle, cle: CLE_CONSOLE, appliquer: appliquerConsole},
};
function changerOption(nom, pas){
  if(nom === "police") return changerPolice(pas);
  const o = REGLAGES_JOUEUR[nom], i = o.liste.indexOf(o.actuel());
  const v = o.liste[(i + pas + o.liste.length) % o.liste.length];
  ecrire(o.cle, v.id);
  o.appliquer(v);
  $("#opt-live").textContent = v.nom;
  sfx.click();
}
appliquerTexte(texteActuel());
appliquerFond(fondActuel());
appliquerConsole(consoleActuelle());
