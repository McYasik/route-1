/* =================== RENDU SPRITES =================== */
function drawSprite(canvas, id, flip=false){
  const s = SPRITES[id], ctx = canvas.getContext("2d");
  const w = s.px[0].length;
  ctx.clearRect(0,0,canvas.width,canvas.height);
  s.px.forEach((row,y)=>{
    for(let x=0; x<w; x++){
      const ch = row[x];
      if(!ch || ch===".") continue;
      ctx.fillStyle = s.pal[ch];
      ctx.fillRect(flip?w-1-x:x, y, 1, 1);
    }
  });
}
// Vignette : les créatures passent par leur bande pixel art (sprites.js), les PNJ et la capsule
// gardent leur grille 16x16.
// Icônes de type (D42) : un pictogramme de 7×7 pixels sur une tuile de la couleur du type, cadre
// d'encre. Le dessin prend l'encre ou le blanc de l'écran selon ce qui ressort le mieux sur la
// couleur. Le type est aussi écrit à côté, ou lu par les aides techniques (lu = true).
const GLYPHES_TYPE = {
  Son:      ["...XX..","...X.X.","...X...","...X...",".XXX...","XXXX...",".XX...."],
  Eau:      ["...X...","..XXX..","..XXX..",".XXXXX.",".XXXXX.",".XXXXX.","..XXX.."],
  Plante:   ["....XXX","..XXXXX",".XXXX.X",".XXX.XX",".XX.XXX",".X.XXX.","X......"],
  "Électrik":["...XXX.","..XXX..",".XXX...",".XXXXX.","...XX..","..XX...",".X....."],
  Roche:    [".......","..XXX..",".XXXXX.","XX.XXXX","XXXX.XX","XXXXXXX","......."],
  Spectre:  ["..XXX..",".XXXXX.","XX.X.XX","XXXXXXX","XXXXXXX","XXXXXXX","X.X.X.X"],
  Glace:    ["X..X..X",".X.X.X.","..XXX..","XXXXXXX","..XXX..",".X.X.X.","X..X..X"],
  Dragon:   ["X.....X","XX...XX",".XXXXX.",".X.X.X.",".XXXXX.","..X.X..","..XXX.."],
  Poison:   ["..XXX..","...X...","...X...","..XXX..",".XXXXX.","XXXXXXX",".XXXXX."],
  // Normal n'est le type d'aucune créature, seulement d'attaques (D62) : un rond neutre.
  Normal:   ["..XXX..",".XXXXX.","XX...XX","XX...XX","XX...XX",".XXXXX.","..XXX.."],
};
function typeIco(type, px = 14, lu = false){
  const g = GLYPHES_TYPE[type];
  if(!g) return "";
  const fond = TYPE_COLORS[type];
  // Luminance relative de la tuile : encre sur les couleurs claires, blanc d'écran sur les foncées.
  const lin = c => { c = parseInt(c, 16) / 255; return c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; };
  const L = .2126*lin(fond.slice(1,3)) + .7152*lin(fond.slice(3,5)) + .0722*lin(fond.slice(5,7));
  const trait = L > .18 ? "#2c3324" : "#f4f0dc";
  let r = "";
  g.forEach((ligne, y) => [...ligne].forEach((c, x) => { if(c === "X") r += '<rect x="'+(x+1)+'" y="'+(y+1)+'" width="1" height="1"/>'; }));
  return '<svg class="tico" width="'+px+'" height="'+px+'" viewBox="0 0 9 9" shape-rendering="crispEdges" '+
    (lu ? 'role="img" aria-label="type '+type+'"' : 'aria-hidden="true"')+'>'+
    '<rect x=".5" y=".5" width="8" height="8" fill="'+fond+'" stroke="#2c3324" stroke-width="1"/>'+
    '<g fill="'+trait+'">'+r+'</g></svg>';
}
// Icônes du pack 1-Bit (D63) : grille de 16 pixels dessinée en SVG, à la couleur du texte
// (currentColor), donc en négatif avec le bouton sous le curseur. Tailles entières : 16 ou 32.
// Chaque rangée regroupe ses pixels voisins en un seul rectangle.
function ico1(nom, px = 16, cls = ""){
  const g = ICONES_1BIT[nom];
  if(!g) return "";
  let r = "";
  g.forEach((ligne, y) => { for(const m of ligne.matchAll(/X+/g)) r += '<rect x="'+m.index+'" y="'+y+'" width="'+m[0].length+'" height="1"/>'; });
  return '<svg class="ico1'+(cls ? " "+cls : "")+'" width="'+px+'" height="'+px+'" viewBox="0 0 16 16" shape-rendering="crispEdges" '+
    'fill="currentColor" aria-hidden="true">'+r+'</svg>';
}
// Icône de chaque état, à côté de son mot.
const ICO_ETAT = {assourdi:"assourdi", poison:"poison", freeze:"gele", para:"paralyse"};
function makeSpriteCanvas(id, size, echelleCommune){
  const c = document.createElement("canvas");
  c.className = "sprite";
  c.style.width = c.style.height = size + "px";
  if(SHEETS[id]) drawThumb(c, id, size, echelleCommune);
  else{ c.width = 16; c.height = 16; drawSprite(c, id); }
  return c;
}

/* =================== ÉTAT =================== */
const $ = s => document.querySelector(s);
let team = [], box = [], active = 0, enemy = null, streak = 0;
let capsules = 4, potions = 3, rappels = 1, busy = false;
let buffs = {force:0, garde:0, charme:0, encens:0};
let camps = 0, bossPending = false;
const CAMP_EVERY = REGLAGES.campementTous;
// Partie en cours sur une Route (ARCHITECTURE.md 3.4). null hors partie ; mode "infini" dans
// l'Au-delà et pour les vieux codes v1.
let run = null;
const inRoute = () => !!(run && run.mode === "route");
// Défi du jour (D50) : tant qu'il dure, tout le hasard du jeu (combats, captures, butins) suit la
// graine du jour, et son état voyage avec la partie (run.alea) : quitter puis reprendre continue
// la même suite de tirages. Hors défi, le hasard ordinaire.
const hasardLibre = Math.random;
Math.random = () => {
  if(!run || !run.quotidien || typeof run.alea !== "number") return hasardLibre();
  run.alea = (run.alea + 0x6D2B79F5) >>> 0;
  let t = run.alea;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
// Un bonus durable ne vaut que sur une Route en cours : il s'éteint dans l'Au-delà. Un bonus
// temporaire et un durable identiques ne se cumulent pas.
const buffActive = k => buffs[k] > 0 || !!(inRoute() && run.routeBuffs[k]);
// Gain d'un bonus (D45) : il dure 3 combats, sans cumul. Un bonus déjà actif se change en capsule ;
// sac de capsules plein, il remet seulement sa durée à 3. Renvoie le texte de ce qui a été gagné.
function gagnerBonus(k){
  const nom = ITEMS[k].label.replace(/^une? /, "");
  if(buffActive(k) && capsules < 6){ capsules++; return nom+" déjà actif, changé en capsule"; }
  buffs[k] = Math.max(buffs[k], 3);
  return nom+" (3 combats)";
}

// makeMon, stage, moveOf, xpNeed et stageForLvl sont dans rules.js.
const player = () => team[active];

/* =================== ÉCRANS =================== */
// Écrans du menu de la console, hors partie (D40).
const VUES_MENU = ["#v-title", "#v-apropos", "#v-projet", "#v-donnees", "#v-commandes", "#v-types", "#v-credits",
  "#v-dex", "#v-classement", "#v-load", "#v-options"];
// Dernier choix sous le curseur dans chaque écran : un retour y ramène le curseur (Yasik, bug de
// focus au retour des menus), au lieu du titre de l'écran ou du premier choix.
const focusVue = {};
// Un clic sur un bouton de retour (data-retour, data-vers), au doigt, à la souris ou par B, marque
// le prochain changement d'écran comme un retour : sans toucher à chaque bouton un par un.
let retourEnCours = false;
// (Le banc d'essai sous Node n'a pas de document complet : rien à écouter.)
if(typeof document.addEventListener === "function") document.addEventListener("click", e => {
  if(!e.target.closest?.("[data-retour], [data-vers]")) return;
  retourEnCours = true; setTimeout(() => { retourEnCours = false; }, 0);
}, true);
function show(viewId, opts = {}){
  if(retourEnCours) opts = Object.assign({retour:true}, opts);
  const avant = document.querySelector(".view.on");
  if(avant && document.activeElement && document.activeElement !== document.body) focusVue["#" + avant.id] = document.activeElement;
  fermerConfirm(false);
  if($("#eq-combat")) fermerEquipe();
  if($("#v-battle").classList.contains("on") && viewId !== "#v-battle") verrouillerA();
  // Un A tapé pour faire défiler le récit ne choisit rien sur l'écran suivant (vague 2) : sur la
  // carte et les écrans de fin, le premier choix porte une décision (case, réserve, relance).
  if(["#v-map", "#v-route-end", "#v-over"].includes(viewId)) verrouillerA(600);
  document.querySelectorAll(".view").forEach(v=>v.classList.remove("on"));
  $(viewId).classList.add("on");
  refreshBottom();
  feuillet($(viewId), 0);
  // Même panneau partout : le menu de combat ou le pavé, jamais de changement de taille (D30).
  $("#combat-ui").hidden = viewId !== "#v-battle";
  $("#pad").hidden = viewId === "#v-battle";
  refreshBottom();
  // Pilules Monstridex, Classement, À propos : actives partout, en partie aussi (D42, comme Select
  // sur console), sauf pendant la saisie des initiales et le choix du compagnon.
  if(viewId === "#v-title") retourJeu = null;
  document.querySelectorAll("#pilules button").forEach(b => b.disabled = ["#v-nom", "#v-pick"].includes(viewId));
  if(viewId === "#v-title" && typeof majTitre === "function") majTitre();
  // Retour : le curseur revient sur le choix qui a ouvert l'écran quitté, s'il est encore visible.
  const garde = opts.retour && focusVue[viewId];
  if(garde && garde.isConnected && garde.offsetParent && !garde.disabled){ garde.focus({preventScroll:true}); return; }
  // Titre : le curseur est posé d'emblée sur Route (bug 18).
  if(viewId === "#v-title"){ $("#titre-route").focus({preventScroll:true}); return; }
  // Changement d'écran : comme sur console, le curseur va au premier choix (Q9 vague 2 : le titre
  // gris sur gris ne se voyait pas) ; le titre de l'écran est annoncé aux lecteurs d'écran. Sans
  // choix, le titre prend le focus (WCAG 2.4.3). En combat, les boutons d'action le prennent.
  if(viewId !== "#v-battle"){
    const v = $(viewId), h = v.querySelector(".h-lcd");
    const premier = [...v.querySelectorAll("button, a[href], textarea, [tabindex='0']")]
      .find(e => !e.disabled && e.offsetParent && !e.closest("[hidden]") && !e.classList.contains("btn-prec"));
    if(h) $("#ecran-sr").textContent = h.textContent;
    if(premier) premier.focus({preventScroll:true});
    else if(h){ if(!h.hasAttribute("tabindex")) h.tabIndex = -1; h.focus({preventScroll:true}); }
  }
}
// Confirmation (D42) : un second choix avant toute action qui détruit ou remplace. Derrière, l'écran
// et les commandes de la console deviennent inertes ; « Non » prend le curseur, et le curseur
// revient là où il était si l'on renonce.
// Verrou de A (D42, bug 19) : juste après un combat ou à l'arrivée d'un adversaire, un A déjà
// lancé ne doit pas choisir la case suivante ni lancer une capsule. 0,3 s, pas plus.
let verrouA = 0;
// Pages ouvertes par les pilules en pleine partie (D42) : on revient ensuite à l'écran de jeu.
let retourJeu = null;
function ouvrirPage(){
  const ici = "#" + document.querySelector(".view.on").id;
  // En combat, seulement quand le menu attend un choix : jamais au milieu d'un récit.
  if(ici === "#v-battle" && busy) return false;
  sfx.click();
  if(!VUES_MENU.includes(ici) && ici !== "#v-stats") retourJeu = ici;
  return true;
}
function fermerPage(){
  const vers = retourJeu;
  retourJeu = null;
  if(!vers){ show("#v-title", {retour:true}); return; }
  show(vers);
  // Le curseur revient là où l'on jouait.
  const cible = vers === "#v-battle" ? $("#actions button:not(:disabled)")
    : vers === "#v-map" ? $("#map .map-node.s-atteignable") : $(vers+" button:not(:disabled)");
  cible?.focus({preventScroll:true});
}
const verrouillerA = (ms = 300) => { verrouA = Math.max(verrouA, performance.now() + ms); };
const aVerrouille = () => performance.now() < verrouA;
let confirmDepuis = null;
// Par défaut le curseur va sur « Non » : tapoter A ne détruit rien. opts.surOui : une annonce
// sans risque (le Quotidien, Q10), où A part tout de suite ; opts.non renomme « Non ».
function confirmer(texte, oui, action, opts = {}){
  confirmDepuis = document.activeElement;
  $("#confirm-txt").textContent = texte;
  $("#confirm-oui").textContent = oui;
  $("#confirm-non").textContent = opts.non || "Non";
  $("#confirm-oui").onclick = () => { sfx.click(); fermerConfirm(false); action(); };
  document.querySelectorAll(".view.on, #pilules, #btn-menu").forEach(e => e.inert = true);
  $("#confirm").hidden = false;
  (opts.surOui ? $("#confirm-oui") : $("#confirm-non")).focus();
}
function fermerConfirm(rendre = true){
  if($("#confirm").hidden) return;
  $("#confirm").hidden = true;
  document.querySelectorAll(".view, #pilules, #btn-menu").forEach(e => e.inert = false);
  if(rendre && confirmDepuis?.isConnected) confirmDepuis.focus();
}
// Bas de console : la rangée sur une Route, la série et le prochain campement dans l'Au-delà.
// Bas de console : la rangée en Route, la série en infini ; rien hors d'une partie (bug 25).
const VUES_DE_JEU = ["v-map", "v-battle", "v-camp", "v-event", "v-route-end"];
function refreshBottom(){
  const route = inRoute(), enJeu = !!run && VUES_DE_JEU.includes(document.querySelector(".view.on")?.id);
  $("#bar-route").style.display = enJeu && route ? "" : "none";
  $("#bar-infini").style.display = enJeu && !route ? "" : "none";
  if(route){ $("#row-ui").textContent = rowOf(run.pos); $("#row-max").textContent = longueurRun(); }
}
const rowOf = id => Number((/^r(\d+)/.exec(id || "") || [0, 0])[1]);

/* =================== MESSAGES =================== */
const sleep = ms => new Promise(r=>setTimeout(r,ms));

// Console à l'échelle de la fenêtre (D42) : elle occupe 85 % de la hauteur, centrée, comme une
// console tenue devant soi, sans jamais dépasser 92 % de la largeur. En dessous de l'échelle 0,8
// (petite fenêtre, ou texte agrandi par le navigateur), on ne réduit plus : la page défile, pour ne
// pas annuler l'agrandissement demandé par la personne (WCAG 1.4.4).
function ajusterConsole(){
  const c = document.querySelector(".console");
  if(!c || !c.style) return;
  // Taille de la fenêtre : sur téléphone, une console plus large que l'écran fait dézoomer la page,
  // et innerWidth grandit avec ; la largeur de mise en page (clientWidth) reste celle de l'écran.
  const doc = document.documentElement;
  const W = Math.min(innerWidth, doc.clientWidth || innerWidth), H = Math.min(innerHeight, doc.clientHeight || innerHeight);
  c.style.zoom = 1;
  const h = c.offsetHeight, w = c.offsetWidth;
  const s = Math.min(H * 0.85 / h, W * 0.92 / w);
  // Plancher de 0,8 pour la hauteur seulement : en largeur, la console tient toujours dans
  // l'écran (téléphone tenu droit), quitte à descendre sous 0,8.
  const z = Math.max(Math.min(0.8, (W - 16) / w), s);
  c.style.zoom = z;
  // La page ne défile que si la console, même à 0,8, ne tient pas dans la fenêtre.
  document.body.classList.toggle("trop-petit", h * z > H - 16 || w * z > W - 16);
}
if(typeof addEventListener === "function" && typeof innerHeight === "number"){
  addEventListener("resize", ajusterConsole);
  addEventListener("load", ajusterConsole);
}
// Un clic sur le message ou l'arène passe le texte en cours : il s'affiche en entier et l'attente
// qui suit s'arrête. Les parties raccourcissent sans rien retirer.
let skipText = false;
async function say(txt, hold=900){
  const box = $("#msg");
  skipText = false;
  panneau("texte");
  // Les lecteurs d'écran reçoivent le message entier d'un coup, pas lettre par lettre.
  $("#msg-sr").textContent = txt;
  box.textContent = "";
  for(let i=0;i<txt.length;i++){
    if(skipText){ box.textContent = txt; break; }
    box.textContent += txt[i];
    if(i%3===0) await sleep(11);
  }
  for(let t=0; t<hold && !skipText; t+=50) await sleep(Math.min(50, hold-t));
  // Un menu resté prêt pendant le texte reprend la place : le joueur n'est jamais sans choix.
  if($("#actions").children.length) panneau("menu");
}
// Panneau de combat (3-B, D62) : le texte ou le menu, chacun sur toute la hauteur, jamais les
// deux. Le message lu disparaît dès que le menu revient.
function panneau(mode){ const ui = $("#combat-ui"); if(ui) ui.dataset.mode = mode; }

// Moment qui compte (D42) : K.O., capture, niveau, évolution. Le texte s'écrit, puis attend A
// (ou un clic) avec la flèche ▼ ; au bout de 4 s il passe seul, pour ne bloquer personne.
// D49 (audit du game designer) : seuls les moments qu'on savoure (capture, évolution, Alpha
// vaincu) attendent A, sans limite, avec ▼ ; le reste passe seul en 2,5 s, et A coupe l'attente.
// ATTENTE_MAX borne l'attente de A pour les tests automatiques, qui n'appuient pas.
const ATTENTE_MAX = typeof window !== "undefined" && window.ATTENTE_MAX || Infinity;
async function annonce(txt, attendre = false){
  await say(txt, 0);
  skipText = false;
  const box = $("#msg"), max = attendre ? ATTENTE_MAX : 2500;
  if(attendre){ box.classList.add("attente"); $("#msg-sr").textContent = txt + " (A pour continuer)"; }
  panneau("texte");
  for(let t = 0; t < max && !skipText; t += 50) await sleep(50);
  box.classList.remove("attente");
  skipText = false;
}

// Évolutions gagnées hors combat (entraînement, réserve d'XP) : giveXp les met en file, l'écran
// qui l'a appelé les joue ensuite, une par une, sur place (D42, bug 32).
const evolutionsEnAttente = [];
async function jouerEvolutions(){
  while(evolutionsEnAttente.length) await sceneEvolution(evolutionsEnAttente.shift());
}
function sceneEvolution({from, to, idAvant, idApres}){
  return new Promise(async fin => {
    const box = $("#scene"), zone = $("#scene-sprite"), ok = $("#scene-ok"), depuis = document.activeElement;
    const avant = makeSpriteCanvas(idAvant, 96), apres = makeSpriteCanvas(idApres, 96);
    zone.classList.remove("fin");
    zone.replaceChildren(avant);
    ok.hidden = true;
    $("#scene-txt").textContent = "Quoi ?! "+from+" est entouré d'une lumière étrange…";
    document.querySelectorAll(".view.on, #pilules, #btn-menu").forEach(e => e.inert = true);
    box.hidden = false;
    sfx.evo();
    // L'ancienne et la nouvelle forme alternent de plus en plus vite, comme sur console ; sans
    // animation si le système le demande.
    if(!matchMedia("(prefers-reduced-motion: reduce)").matches)
      for(const d of [300, 240, 190, 150, 120, 100, 80, 70, 60, 50]){ await sleep(d); zone.replaceChildren(zone.firstChild === avant ? apres : avant); }
    else await sleep(600);
    zone.replaceChildren(apres);
    zone.classList.add("fin");
    $("#scene-txt").textContent = from+" évolue en "+to+" !";
    ok.hidden = false;
    ok.focus();
    ok.onclick = () => {
      sfx.click();
      box.hidden = true;
      document.querySelectorAll(".view, #pilules, #btn-menu").forEach(e => e.inert = false);
      if(depuis?.isConnected) depuis.focus();
      fin();
    };
  });
}

/* =================== UI COMBAT =================== */
function hpColor(r){ return r>.5 ? "var(--hp-ok)" : r>.25 ? "var(--hp-mid)" : "var(--hp-low)"; }
function refreshBars(){
  const p = player();
  const pr = Math.max(0,p.hp)/p.maxhp;
  $("#p-hp").style.width = (pr*100)+"%";
  $("#p-hp").style.background = hpColor(pr);
  $("#p-hptxt").textContent = Math.max(0,p.hp)+" / "+p.maxhp+" PV";
  $("#p-name").innerHTML = typeIco(p.line.type, 12, true)+" "+stage(p).name + (p.alpha ? " α" : "");
  $("#p-lvl").textContent = "N."+p.lvl;
  setStag("#p-status", p.status);
  $("#p-xp").style.width = (p.xp/xpNeed(p)*100)+"%";
  // Les poses suivent l'état : chaque rafraîchissement remet les combattants en pose de repos
  // (ou d'effet), ce qui clôt aussi une pose d'attaque.
  drawFighter(p, false);
  if(enemy) drawFighter(enemy, true);
  if(enemy){
    const er = Math.max(0,enemy.hp)/enemy.maxhp;
    $("#e-hp").style.width = (er*100)+"%";
    $("#e-hp").style.background = hpColor(er);
    // Le type de l'adversaire se voit dès son apparition (D42, Q1).
    $("#e-name").innerHTML = typeIco(enemy.line.type, 12, true)+" "+stage(enemy).name + (enemy.boss ? " ALPHA" : "");
    $("#e-lvl").textContent = "N."+enemy.lvl;
    setStag("#e-status", enemy.status);
  }
  $("#streak-ui").textContent = streak;
  $("#camp-ui").textContent = CAMP_EVERY - (streak % CAMP_EVERY);
  refreshBottom();
  $("#buffs-ui").innerHTML = buffsIcones();
}
// Bonus en combat : 4 emplacements fixes, une icône et le nombre de combats restants (R = toute la
// Route). Un emplacement vide garde sa place pour que rien ne bouge ; le détail se lit sur la carte.
const BONUS = [["force", "Force"], ["garde", "Garde"], ["charme", "Charme"], ["encens", "XP"]];
function buffsIcones(){
  const actifs = BONUS.filter(([k]) => buffActive(k));
  if(!actifs.length) return "";
  const duree = k => inRoute() && run.routeBuffs[k] ? "∞" : String(buffs[k]);
  const lu = "Bonus : " + actifs.map(([k, n]) => n + ", " + (duree(k) === "∞" ? "toute la Route" : duree(k) + " combat" + (buffs[k] > 1 ? "s" : ""))).join(" ; ");
  return '<span class="sr-only">'+lu+'</span>' + BONUS.map(([k]) => '<span class="bonus" aria-hidden="true">' +
    (buffActive(k) ? ico(k) + '<b>' + duree(k) + '</b>' : '') + '</span>').join("");
}
// Bonus actifs, en texte court : « Route » pour un bonus durable, le nombre de combats sinon.
function buffsText(){
  const noms = {force:"⚔FORCE", garde:"⛨GARDE", charme:"◉CHARME", encens:"✶XP"};
  return Object.keys(noms).filter(buffActive)
    .map(k => noms[k] + (inRoute() && run.routeBuffs[k] ? " Route" : "×"+buffs[k])).join(" ");
}
function setStag(sel, st){
  const el = $(sel);
  if(st){ el.style.display = "inline-flex"; el.innerHTML = ico1(ICO_ETAT[st.k], 16)+STATUS[st.k].tag; el.style.background = STATUS[st.k].c; }
  else el.style.display = "none";
}
function setHolderStyle(holderSel, ghost){ $(holderSel).classList.toggle("float", ghost); }

// Position dans l'arène en pixels CSS de l'arène : getBoundingClientRect mesure à l'écran, donc
// après la mise à l'échelle de la console. On divise par l'échelle, sinon la capsule part à côté.
function arenaPos(el){
  const arena = $("#arena"), ar = arena.getBoundingClientRect(), r = el.getBoundingClientRect();
  const k = ar.width / (arena.offsetWidth || ar.width) || 1;
  return {x:(r.left-ar.left+r.width/2)/k, y:(r.top-ar.top+r.height/2)/k};
}
function burst(targetSel, type, n=10){
  const arena = $("#arena"), c = arenaPos($(targetSel));
  for(let i=0;i<n;i++){
    const d = document.createElement("div");
    d.className = "particle";
    d.style.left = c.x+"px"; d.style.top = c.y+"px";
    d.style.background = TYPE_COLORS[type] || "#888";
    if(type==="Spectre"||type==="Poison") d.style.borderRadius = "50%";
    const a = Math.random()*Math.PI*2, r = 26+Math.random()*30;
    d.style.setProperty("--dx", Math.cos(a)*r+"px");
    d.style.setProperty("--dy", Math.sin(a)*r-14+"px");
    arena.appendChild(d);
    setTimeout(()=>d.remove(), 650);
  }
}
function sparkles(x, y, n=8){
  const arena = $("#arena");
  for(let i=0;i<n;i++){
    const d = document.createElement("div");
    d.className = "spark"; d.textContent = "✦";
    d.style.left = x+"px"; d.style.top = y+"px";
    const a = Math.random()*Math.PI*2, r = 22+Math.random()*26;
    d.style.setProperty("--dx", Math.cos(a)*r+"px");
    d.style.setProperty("--dy", Math.sin(a)*r-10+"px");
    arena.appendChild(d);
    setTimeout(()=>d.remove(), 850);
  }
}
function floatText(targetSel, txt, color){
  const arena = $("#arena"), c = arenaPos($(targetSel));
  const d = document.createElement("div");
  // Q9 (vague 2) : toujours à l'encre, comme sur un écran monochrome ; les couleurs de type
  // (jaune, bleu glacier) étaient illisibles sur l'écran crème. `color` n'est plus utilisé.
  d.className = "zztxt"; d.textContent = txt; d.style.color = "var(--ink)";
  d.style.left = (c.x-14)+"px"; d.style.top = (c.y-44)+"px";
  arena.appendChild(d);
  setTimeout(()=>d.remove(), 800);
}
function anim(sel, cls, dur=600){
  return new Promise(res=>{
    const el = $(sel);
    el.classList.remove(cls); void el.offsetWidth;
    el.classList.add(cls);
    setTimeout(()=>{el.classList.remove(cls); res();}, dur);
  });
}

/* =================== MENUS =================== */
// Options d'un choix : ico (icône à la place du symbole de tête), tc (couleur du bord), aria (nom
// complet pour le lecteur d'écran), cls (place dans la grille). forme : classe de la grille.
function setActions(list, forme = ""){
  const box = $("#actions");
  box.innerHTML = "";
  list.forEach(a=>{
    const b = document.createElement("button");
    b.className = "act" + (a.main ? " main" : "") + (/^← /.test(a.label) ? " retour" : "") + (a.cls ? " " + a.cls : "");
    // Le symbole de tête (⚔, ◉…) est décoratif, en gros à gauche : le lecteur d'écran lit le mot.
    const m = /^([^\p{L}\p{N}(]+)\s(.*)$/u.exec(a.label);
    // Retour porte toujours la flèche du pack 1-Bit.
    const ic = a.ico || (/^← /.test(a.label) ? ico1("retour") : (m ? m[1] : ""));
    b.innerHTML = '<span class="ic" aria-hidden="true">'+ic+'</span><span class="act-tx"><span class="nom">'+(m ? m[2] : a.label) +
      '</span>'+(a.sub ? "<small>"+a.sub+"</small>" : "")+'</span>';
    if(a.tc) b.style.setProperty("--tc", a.tc);
    if(a.aria) b.setAttribute("aria-label", a.aria);
    b.disabled = !!a.off;
    b.onclick = ()=>{ if(busy) return; sfx.click(); a.fn(); };
    box.appendChild(b);
  });
  // Sous-menu (attaques, Rappel) : les choix en 2 × 2, Retour seul dans la colonne de droite.
  box.className = "actions" + (list.some(a => /^← /.test(a.label)) ? " sous" : "") + (forme ? " " + forme : "");
  panneau(list.length ? "menu" : "texte");
  // Le focus suit le menu : sans cela il tombait sur la page à chaque entrée en combat.
  if(list.length && $("#v-battle").classList.contains("on")) box.querySelector("button:not(:disabled)")?.focus({preventScroll:true});
}
function mainMenu(){
  // Chaque tour du joueur est un point de reprise (B5) : PV, état, créature active, objets.
  sauverCombat();
  const kos = team.filter(m=>m.hp<=0).length;
  // Menu 4-A (D62) : Attaque en grand et Équipe dessous à gauche ; les objets, plus petits, à
  // droite derrière un pointillé, pour ne plus lancer une capsule par mégarde.
  setActions([
    {label:"⚔ Attaque", main:true, cls:"attaque", ico:ico1("attaque", 32), fn:moveMenu},
    {label:"⇄ Équipe", sub:team.length+" / 3", cls:"equipe", ico:ico1("equipe"), fn:teamMenu},
    {...capsuleAction(), cls:"objet", ico:ico1("capsule")},
    {label:"✚ Potion", sub:"reste : "+potions, off:potions<=0, cls:"objet", ico:ico1("potion"), fn:usePotion},
    {label:"✣ Rappel", sub:"reste : "+rappels+(kos?" · "+kos+" K.O.":""), off:rappels<=0||kos===0, cls:"objet", ico:ico1("rappel"), fn:rappelMenu},
  ], "principal");
  const sep = document.createElement("span");
  sep.className = "separateur"; sep.setAttribute("aria-hidden", "true");
  $("#actions .equipe").after(sep);
}
// Le gardien ne se capture que sous 25 % de ses PV : la condition s'affiche sur le bouton.
const guardianTooStrong = () => !!(enemy && enemy.ctx === "guardian" && enemy.hp > enemy.maxhp*0.25);
function capsuleAction(){
  if(capsules <= 0) return {label:"◉ Capsule", sub:"Il te faut une capsule.", off:true, fn:tryCapture};
  if(guardianTooStrong()) return {label:"◉ Capsule", sub:"Il faut encore l'affaiblir.", off:true, fn:tryCapture};
  return {label:"◉ Capsule", sub:"reste : "+capsules, fn:tryCapture};
}
function rappelMenu(){
  setActions([
    ...team.map((m,i)=>({
      label:stage(m).name+" N."+m.lvl,
      sub:m.hp<=0 ? "K.O. — réanimer (50% PV)" : "en forme",
      off:m.hp>0,
      fn:()=>useRappel(i),
    })),
    {label:"← Retour", fn:mainMenu},
  ]);
}
async function useRappel(i){
  if(busy || rappels<=0) return; busy = true;
  setActions([]);
  rappels--;
  const m = team[i];
  m.hp = Math.round(m.maxhp*0.5);
  sfx.heal();
  refreshBars();
  await say(stage(m).name+" est réanimé ! ("+m.hp+" PV)", 600);
  await enemyTurn();
}
function moveMenu(){
  const p = player();
  setActions([
    ...p.moves.map((_,i)=>{
      const m = moveOf(p,i);
      // 2-E (D62) : icône et bord 1 px de la couleur du type, le nom sur une ligne, la puissance
      // dessous. Le type n'est pas écrit : l'icône le montre, le lecteur d'écran le dit.
      return {label:m.n, main:i===0, ico:typeIco(m.t, 14), tc:TYPE_COLORS[m.t], sub:"Puiss. "+m.p,
        aria:m.n+", type "+m.t+", puissance "+m.p, fn:()=>playerAttack(i)};
    }),
    {label:"← Retour", fn:mainMenu},
  ], "attaques");
}
// Équipe en combat, comme sur console : l'écran entier liste les créatures l'une sous l'autre,
// avec leur portrait, leurs PV et leur état ; Retour ramène au combat.
function teamMenu(){
  setActions([]);
  const eq = $("#eq-combat"), liste = $("#eq-liste");
  liste.innerHTML = "";
  team.forEach((m, i) => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "eq-row" + (m.hp <= 0 ? " ko" : "");
    b.disabled = i === active || m.hp <= 0;
    b.appendChild(makeSpriteCanvas(stage(m).id, 34));
    const etat = m.hp <= 0 ? "K.O." : i === active ? "au combat" : "prêt";
    const info = document.createElement("span");
    info.className = "eq-info";
    info.innerHTML = '<span class="eq-nom">'+typeIco(m.line.type, 11)+' '+stage(m).name+(m.alpha?" α":"")+'<span>N.'+m.lvl+'</span></span>'+
      '<span class="minihp"><i style="width:'+(m.hp/m.maxhp*100)+'%"></i></span>'+
      '<span class="eq-pv">'+m.hp+'/'+m.maxhp+' PV · '+etat+'</span>';
    b.appendChild(info);
    b.setAttribute("aria-label", stage(m).name+" N."+m.lvl+", "+m.hp+" sur "+m.maxhp+" PV, "+etat);
    b.onclick = () => { if(busy) return; sfx.click(); fermerEquipe(); switchTo(i); };
    liste.appendChild(b);
  });
  eq.hidden = false;
  (liste.querySelector("button:not(:disabled)") || $("#eq-retour")).focus({preventScroll:true});
}
function fermerEquipe(){ $("#eq-combat").hidden = true; }
$("#eq-retour").onclick = () => { sfx.click(); fermerEquipe(); mainMenu(); };

// Feuillets (D46) : un écran trop long pour la console se lit par pages, ▼ Suite et ▲ Avant,
// comme les longs textes sur console. Rien ne défile.
function feuillet(vue, i){
  const fs = [...vue.querySelectorAll(":scope > .feuillet")];
  if(!fs.length) return;
  i = Math.max(0, Math.min(fs.length - 1, i));
  fs.forEach((f, k) => f.hidden = k !== i);
  vue.dataset.feuillet = i;
  const nav = vue.querySelector(".feuillets-nav");
  nav.querySelector(".btn-prec").disabled = i === 0;
  nav.querySelector(".btn-suite").disabled = i === fs.length - 1;
  nav.querySelector(".feuillet-num").textContent = (i + 1) + " / " + fs.length;
}
document.querySelectorAll(".feuillets-nav").forEach(nav => {
  const vue = nav.closest(".view");
  const aller = d => { sfx.click(); feuillet(vue, Number(vue.dataset.feuillet || 0) + d);
    // Le curseur reste sur la flèche, ou passe à l'autre quand celle-ci n'a plus de suite.
    const b = nav.querySelector(d > 0 ? ".btn-suite" : ".btn-prec");
    (b.disabled ? nav.querySelector(d > 0 ? ".btn-prec" : ".btn-suite") : b).focus({preventScroll:true}); };
  nav.querySelector(".btn-suite").onclick = () => aller(1);
  nav.querySelector(".btn-prec").onclick = () => aller(-1);
});
