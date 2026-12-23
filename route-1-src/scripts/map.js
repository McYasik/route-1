/* =================== CARTE DE LA ROUTE (écran #v-map) =================== */
// Dessin de la carte, entrée dans une étape, résolution, fin de Route et passage à l'Au-delà.
// Les décisions (carte, déplacements) viennent de route.js ; ce fichier affiche et enchaîne.
// Contrat d'interface : ARCHITECTURE.md 3.5 et §5, accessibilité §7.

let routeMap = null;   // carte de la Route en cours, régénérée depuis run.seed

const ROW_H = 62;      // hauteur d'une rangée, en pixels
const PNJ_COURTS = ["Marcel", "Hortense", "Lou"];
// Icônes dessinées des cases (images/icones-carte.png, 8 cases de 22 px), par rang dans la
// planche. Le campement garde la tente de la planche du sac.
const ICO_CARTE = {start:0, wild:1, fierce:2, event:3, npc:4, loot:5, vigil:6, guardian:7};

// D32 : sur les premières rangées, un sauvage d'un type qui bat le compagnon de départ est remplacé
// par la première lignée qui ne le bat pas (ni celle du gardien). Décidé à l'entrée, la carte étant
// cachée : la carte et sa graine ne changent pas.
function ligneSauvage(n){
  const R = routeDef(run.routeId), dep = LINES[run.depart ?? LINES.indexOf(team[0].line)];
  const bat = i => effMult(LINES[i].moves[0].t, dep.type) > 1;
  if(n.row > R.rangsProteges || !bat(n.line)) return n.line;
  return LINES.findIndex((l, i) => i !== routeMap.guardian.line && !bat(i));
}

// Nouvelle Route : état de partie et carte (ARCHITECTURE.md 3.4).
// opts.seed et opts.quotidien : le défi du jour (D50), même carte et mêmes dés pour tout le monde.
// Longueur (vague 2, Q4) : REGLAGES.longueurRoute rangées, 10 pour le Quotidien ; opts.longueur
// la fixe (Route suivante : celle de la Route finie).
function newRun(routeId, guardianChoice, palier = 0, opts = {}){
  const longueur = opts.longueur || (opts.quotidien ? 10 : REGLAGES.longueurRoute);
  run = {mode:"route", routeId, seed:opts.seed ?? (Date.now() ^ (Math.random()*2**32)) >>> 0, gen:ROUTE_GEN,
    quotidien: opts.quotidien || null, alea: opts.quotidien ? (opts.seed ^ 0x9E3779B9) >>> 0 : null,
    depart: LINES.indexOf(team[0].line),
    guardianChoice: guardianChoice ?? null, palier, longueur, phase:"map", pos:"r0c0", path:["r0c0"], lastCamp:null,
    routeBuffs:{force:false, garde:false, charme:false, encens:false}, pending:null, hint:null,
    practice:false, resolved:false,
    log:{captures:[], events:[], fierce:0, evolutions:[], lou:null, outcome:null}, startedAt:Date.now(),
    tempsJeu:0, depuis:Date.now(), encours:null};
  routeMap = genRoute(routeId, run.seed, run.gen, {guardian: run.guardianChoice ?? undefined, palier, longueur});
}
// Longueur de la Route en cours (rangée du gardien) : 10 pour une partie d'avant la vague 2.
const longueurRun = () => (run && run.longueur) || 10;

const typeOf = n => LINES[n.line].type;
// Stade du gardien : celui de la Route, ou plus si son niveau (palier) le fait évoluer.
const stadeGardien = () => Math.max(routeDef(run.routeId).gardienStade, stageForLvl(routeMap.guardian.lvl));
const guardianStage = () => LINES[routeMap.guardian.line].stages[stadeGardien()];
const guardianName = () => guardianStage().name;

// Carte cachée (D29) : une case ne montre que sa nature. Le contenu (type, niveau, événement,
// PNJ) se découvre en entrant. Seul le gardien est annoncé, dès le départ (D27).
const NATURES = {start:"Départ", wild:"Combat", fierce:"Féroce", event:"Événement", npc:"Rencontre",
  loot:"Coffre", camp:"Campement", vigil:"Veillée", guardian:"Gardien"};
// Nom accessible : la nature seule, pour garder la surprise au lecteur d'écran aussi.
const NATURES_SR = {start:"Case de départ", wild:"Case de combat", fierce:"Case de combat féroce",
  event:"Case d'événement", npc:"Case de rencontre", loot:"Case de coffre", camp:"Case de campement",
  vigil:"Case de Veillée", guardian:"Case du gardien"};
function shortLabel(n){
  return n.kind === "guardian" ? guardianName() : n.kind === "camp" ? "Camp" : NATURES[n.kind];
}

function nodeState(id, accessibles, avenir){
  if(id === run.pos) return "ici";
  if(run.path.includes(id)) return "parcourue";
  if(accessibles.includes(id)) return "atteignable";
  if(avenir.has(id)) return "avenir";
  return "hors";
}
const ETATS = {ici:"Tu es ici", parcourue:"Parcourue", atteignable:"Atteignable", avenir:"Plus loin", hors:"Hors de portée"};

// Icône de la planche images/icones.png (16 cases de 22 px), par son rang.
const ICO = {capsule:0, potion:1, rappel:2, force:3, garde:4, charme:5, encens:6, camp:7};
const ico = (nom, cls = "") => '<i class="ico '+cls+'" style="--i:'+ICO[nom]+'" aria-hidden="true"></i>';

// Écran fixe (D30) : la carte fait longueur + 1 rangées (11 ou 16), la fenêtre en montre VUE_RANGS. `mapVue` est la
// rangée du bas de la fenêtre ; les flèches la déplacent d'une page, un focus la recadre.
const VUE_RANGS = 4;
let mapVue = 0;
const vueMax = () => routeMap.rows.length - VUE_RANGS;
function cadrer(bas){
  mapVue = Math.max(0, Math.min(vueMax(), bas));
  const inner = $("#map-inner");
  if(inner) inner.style.transform = "translateY("+(-(vueMax() - mapVue) * ROW_H)+"px)";
  const haut = $("#map-up"), basB = $("#map-down");
  if(haut) haut.disabled = mapVue >= vueMax();
  if(basB) basB.disabled = mapVue <= 0;
}
// Fenêtre par défaut : la rangée où l'on est, en bas, et les trois suivantes.
const cadrerIci = () => cadrer(rowOf(run.pos) - (rowOf(run.pos) > 0 ? 1 : 0));
// Une case qui reçoit le focus ramène sa rangée dans la fenêtre.
function cadrerRang(r){ if(r < mapVue || r >= mapVue + VUE_RANGS) cadrer(r - 1); }

// Bandeau du haut : nom de la Route et gardien annoncé, sans autre aide (D28).
function renderMapHead(){
  const g = routeMap.guardian;
  $("#map-title").textContent = routeDef(run.routeId).nom.replace(/^./, c => c.toUpperCase()) + (run.practice ? " · entraînement" : "");
  $("#map-guardian").textContent = "Ω "+guardianName()+" ALPHA · N."+g.lvl+" · "+LINES[g.line].type;
}

// Dessin de la carte : sentiers en SVG sous les cases, cases en vrais boutons par-dessus, le tout
// dans un conteneur de toutes les rangées que la fenêtre fait glisser.
function renderMap(){
  const el = $("#map-inner");
  el.innerHTML = "";
  const NR = routeMap.rows.length, H = ROW_H * NR;
  el.style.height = H+"px";
  const accessibles = reachable(run, routeMap);
  const avenir = descendants(routeMap, run.pos);
  const pos = n => ({x:(n.col + 0.5) / routeMap.rows[n.row].length * 100, y:(NR - 1 - n.row) * ROW_H + ROW_H/2});
  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", "0 0 100 "+H);
  svg.setAttribute("preserveAspectRatio", "none");
  svg.setAttribute("aria-hidden", "true");
  svg.classList.add("map-paths");
  for(const n of routeMap.rows.flat()){
    for(const s of n.next){
      const t = nodeById(routeMap, s), a = pos(n), b = pos(t);
      const l = document.createElementNS(NS, "line");
      l.setAttribute("x1", a.x); l.setAttribute("y1", a.y); l.setAttribute("x2", b.x); l.setAttribute("y2", b.y);
      l.setAttribute("vector-effect", "non-scaling-stroke");
      l.dataset.from = n.id; l.dataset.to = s;
      const i = run.path.indexOf(n.id);
      if(i >= 0 && run.path[i + 1] === s) l.classList.add("done");
      svg.appendChild(l);
    }
  }
  el.appendChild(svg);
  // Les rangées sont écrites du haut (gardien) vers le bas, dans l'ordre de lecture à l'écran.
  for(let r = NR - 1; r >= 0; r--){
    for(const n of routeMap.rows[r]){
      const etat = nodeState(n.id, accessibles, avenir);
      const b = document.createElement("button");
      b.type = "button";
      b.className = "map-node k-"+n.kind+" s-"+etat;
      b.dataset.id = n.id;
      const p = pos(n);
      b.style.left = p.x+"%"; b.style.top = p.y+"px";
      b.style.width = "min(68px, calc("+(100 / routeMap.rows[r].length)+"% - 10px))";
      // ▼ au-dessus des cases où l'on peut aller ; « ici » n'est plus qu'un repère, pas un bouton.
      const marque = etat === "parcourue" ? "✓" : etat === "atteignable" ? "▼" : "";
      const icone = n.kind === "camp" ? ico("camp") : '<i class="ico ico-carte" style="--i:'+ICO_CARTE[n.kind]+'"></i>';
      b.innerHTML = '<span class="mk" aria-hidden="true">'+marque+'</span><span aria-hidden="true">'+icone+'</span><span class="lb" aria-hidden="true">'+shortLabel(n)+'</span>';
      const quoi = n.kind === "guardian" ? "Case du gardien, "+guardianName()+" ALPHA" : NATURES_SR[n.kind];
      b.setAttribute("aria-label", quoi+", rangée "+n.row+". "+ETATS[etat]+".");
      if(etat !== "atteignable") b.disabled = true;
      else{
        b.onclick = () => { sfx.click(); enterNode(n.id); };
        // Le curseur (focus) éclaire les sentiers qu'il ouvre ; la souris ne déclenche rien de plus,
        // comme sur une console.
        b.onfocus = () => { cadrerRang(n.row); highlight(n.id); };
        b.onblur = () => highlight(null);
      }
      el.appendChild(b);
    }
  }
  // Deux cases atteignables de même nature portent le même nom : on les distingue par leur place,
  // de gauche à droite (vague 2), sans rien dévoiler de plus.
  const libres = [...el.querySelectorAll(".map-node.s-atteignable")].sort((a, b) => parseFloat(a.style.left) - parseFloat(b.style.left));
  for(const b of libres){
    const memes = libres.filter(x => x.getAttribute("aria-label") === b.getAttribute("aria-label"));
    if(memes.length > 1) b.dataset.rang = (memes.indexOf(b) + 1) + " sur " + memes.length;
  }
  for(const b of libres) if(b.dataset.rang) b.setAttribute("aria-label", b.getAttribute("aria-label").replace(/\.$/, ", "+b.dataset.rang+"."));
  highlight(null);
}

// Affordance sans texte (D42) : les sentiers encore possibles sont toujours éclairés, sans survol.
// Sans curseur sur la carte, tout l'avenir depuis la position ; avec le curseur sur une case,
// seulement ce que cette case ouvre jusqu'au gardien.
function highlight(id){
  const el = $("#map-inner");
  const lit = descendants(routeMap, id || run.pos);
  const row = rowOf(run.pos);
  el.querySelectorAll(".map-node").forEach(b => {
    const r = rowOf(b.dataset.id);
    b.classList.toggle("lit", !!lit && lit.has(b.dataset.id));
    b.classList.toggle("dim", !!lit && r > row + 1 && !lit.has(b.dataset.id));
  });
  el.querySelectorAll("line").forEach(l => {
    l.classList.toggle("lit", !!lit && lit.has(l.dataset.from) && lit.has(l.dataset.to));
  });
}

// Panneaux en surimpression (« ? » et « Équipe ») : la carte derrière devient inerte, Échap ou
// Fermer rendent le focus au bouton qui a ouvert.
let mapOpener = null;
function openMapPanel(kind, opener){
  const box = $("#map-over");
  mapOpener = opener;
  $("#map-over-title").textContent = kind === "aide" ? "Légende" : "Équipe et sac";
  $("#map-over-msg").textContent = "";
  $("#map-over-body").innerHTML = kind === "aide" ? aideHtml() : equipeHtml();
  if(kind !== "aide") brancherSoins();
  box.hidden = false;
  $("#map-stage").inert = true;
  $("#map-over-title").focus();
}
function closeMapPanel(){
  const box = $("#map-over");
  if(box.hidden) return;
  box.hidden = true;
  $("#map-stage").inert = false;
  // Le curseur revient sur la carte, comme une console referme son menu (B10) : rendu au bouton
  // d'ouverture, un A de plus rouvrait le panneau en boucle.
  ($("#map .map-node.s-atteignable") || mapOpener)?.focus({preventScroll:true});
}
function aideHtml(){
  // La légende montre les mêmes icônes dessinées que les cases.
  const ic = k => '<i class="ico ico-carte" style="--i:'+ICO_CARTE[k]+'"></i>';
  const L = [[ic("start"),"Départ"],[ic("wild"),"Combat"],[ic("fierce"),"Féroce : plus coriace, meilleure récompense"],[ic("event"),"Événement"],
    [ic("npc"),"Rencontre"],[ic("loot"),"Coffre"],[ico("camp"),"Campement"],[ic("vigil"),"Veillée, avant le gardien"],[ic("guardian"),"Gardien"],
    ["●","Tu es ici"],["✓","Parcourue"]];
  let h = '<ul class="legend">'+L.map(([i, t]) => '<li><span class="lg-i" aria-hidden="true">'+i+'</span>'+t+'</li>').join("")+'</ul>';
  h += '<p>Contour épais : tu peux y aller. Pas de retour en arrière.</p>';
  if(run.hint) h += '<p>Hortense : « '+run.hint+' »</p>';
  return h;
}
// D36 : entre deux étapes, Potion et Rappel s'utilisent depuis le panneau Équipe.
function brancherSoins(msg = ""){
  const lis = $("#map-over-body").querySelectorAll(".map-team li");
  team.forEach((m, i) => {
    const zone = document.createElement("span");
    zone.className = "soins";
    for(const b of boutonsSoin(m, (t, objet) => {
      autoSave();
      $("#map-over-body").innerHTML = equipeHtml();
      brancherSoins(t);
      const z = $("#map-over-body").querySelectorAll(".map-team li .soins")[i];
      (z?.querySelector("button:not(:disabled)") || $("#map-over-close")).focus();
    })) zone.appendChild(b);
    lis[i]?.appendChild(zone);
  });
  $("#map-over-msg").textContent = msg;
}
function equipeHtml(){
  let h = '<ul class="map-team">';
  team.forEach((m, i) => {
    const etat = m.hp <= 0 ? " · K.O." : m.status ? " · "+STATUS[m.status.k].tag : "";
    h += '<li class="'+(m.hp <= 0 ? "ko" : "")+'"><span class="nm">'+(i === active ? '<span aria-hidden="true">★ </span><span class="sr-only">En tête : </span>' : "")+typeIco(m.line.type, 12, true)+" "+stage(m).name+" N."+m.lvl+'</span>' +
      '<span class="hp">'+Math.max(0, m.hp)+"/"+m.maxhp+" PV"+etat+'</span>' +
      '<span class="minihp" aria-hidden="true"><i style="width:'+Math.max(0, m.hp)/m.maxhp*100+'%"></i></span></li>';
  });
  h += '</ul><ul class="map-bag">' +
    '<li>'+ico("capsule")+'Capsules '+capsules+'/6</li><li>'+ico("potion")+'Potions '+potions+'/5</li><li>'+ico("rappel")+'Rappels '+rappels+'/3</li></ul>';
  const actifs = ["force", "garde", "charme", "encens"].filter(k => buffActive(k));
  if(actifs.length) h += '<p class="map-buffs">'+actifs.map(k => ico(k)).join("")+'<span>'+buffsText()+'</span></p>';
  if(quest && !quest.done) h += '<p>Quête : '+quest.text+' ('+quest.got+'/'+quest.need+')</p>';
  h += '<p>Boîte ('+box.length+') : '+(box.length ? box.map(m => stage(m).name+" N."+m.lvl).join(", ")+". Elle se change au campement." : "vide.")+'</p>';
  return h;
}

function showMap(){
  show("#v-map");
  closeMapPanel();
  renderMapHead();
  renderMap();
  cadrerIci();
  $("#map-inner").classList.toggle("anim", !window.matchMedia || !window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  $("#map .map-node.s-atteignable")?.focus({preventScroll:true});
  autoSave();
}
function backToMap(){
  run.phase = "map";
  busy = false;
  showMap();
}

// Entrée dans une étape (ARCHITECTURE.md 3.5). Un second clic est ignoré : la phase a changé.
function enterNode(id){
  if(!inRoute() || run.phase !== "map" || !reachable(run, routeMap).includes(id)) return;
  run.phase = "node";
  run.pos = id;
  // Une étape entamée l'est pour de bon (D44, Q3) : la partie s'enregistre dès l'entrée, et le
  // bouton Menu ramène ensuite au même combat ou au même butin, jamais avant l'étape.
  run.encours = {id};
  reprendreEtape(nodeById(routeMap, id));
}
// Joue l'étape entamée : à l'entrée, ou à la reprise d'une partie quittée en plein milieu.
function reprendreEtape(n){
  const spec = s => { run.encours.spec = run.encours.spec || s; autoSave(); return run.encours.spec; };
  switch(n.kind){
    case "wild":     return startBattle(spec({line:ligneSauvage(n), lvl:n.lvl, si:stageForLvl(n.lvl), ctx:"wild"}));
    case "fierce":   return startBattle(spec({line:n.line, lvl:n.lvl, si:Math.min(2, stageForLvl(n.lvl) + 1), ctx:"fierce"}));
    case "guardian": return startBattle(spec({line:n.line, lvl:n.lvl, si:stadeGardien(), ctx:"guardian"}));
    case "camp":     return enterCamp("camp");
    case "vigil":    return enterCamp("vigil");
    // Combat lancé par un événement, gardé à la reprise (D44).
    case "event":    return run.encours?.spec ? startBattle(run.encours.spec) : showEvent(n);
    case "npc":      return showNpc(n);
    default:         return showFind(n);
  }
}
function startBattle(spec){
  // La créature active est la première vivante si celle d'avant est K.O.
  if(player().hp <= 0) active = team.findIndex(m => m.hp > 0);
  busy = true;
  enemy = null;
  show("#v-battle");
  $("#capsule").style.display = "none";
  $("#f-enemy").style.opacity = 0;
  $("#f-enemy").classList.remove("bosshalo");
  spawnPlayer();
  setActions([]);
  nextEnemy(spec);
}

// Résolution d'une étape : idempotente, une case déjà parcourue ne rapporte rien deux fois.
function resolveNode(id){
  if(!inRoute() || run.path.includes(id)) return false;
  run.path.push(id);
  run.encours = null;
  return true;
}

// Tirage garanti dans la table de butin (annexe A du GDD) : sans le résultat vide, et sans les
// objets au plafond tant qu'un autre est possible.
function drawLoot(rnd = Math.random){
  const table = [["potion", 32], ["rappel", 15], ["force", 14], ["garde", 13], ["charme", 13], ["encens", 13]];
  const plein = k => k === "potion" ? potions >= 5 : k === "rappel" ? rappels >= 3 : buffs[k] >= 6;
  const libres = table.filter(([k]) => !plein(k));
  const t = libres.length ? libres : table;
  let r = rnd() * t.reduce((s, [, w]) => s + w, 0);
  for(const [k, w] of t){ r -= w; if(r < 0) return k; }
  return t[t.length - 1][0];
}
// Gain réel d'un objet, annoncé avant de le prendre.
function lootLabel(k){
  if(k === "potion") return potions >= 5 ? "Potion (sac plein)" : "+1 Potion";
  if(k === "rappel") return rappels >= 3 ? "Rappel (sac plein)" : "+1 Rappel";
  const nom = ITEMS[k].label.replace(/^une? /, "");
  return buffActive(k) && capsules < 6 ? nom + " (déjà actif : +1 capsule)" : nom + " (3 combats)";
}

// Trouvaille (CONTENU.md §4) : un sac, un ou deux objets. Événements et PNJ : evenements.js.
function showFind(n){
  busy = true;
  $("#event-title").textContent = "Trouvaille";
  // Butin tiré une fois, à la première entrée : quitter et revenir ne le change pas (D44).
  if(!run.encours?.objets){
    const tirage = [drawLoot()];
    if(Math.random() < 0.25) tirage.push(drawLoot());
    run.encours = Object.assign(run.encours || {id:n.id}, {objets:tirage});
    autoSave();
  }
  const objets = run.encours.objets;
  const zone = $("#event-box");
  zone.innerHTML = "";
  const gain = objets.map(lootLabel).join(" · ");
  zone.appendChild(findBox("Un sac oublié au pied d'un arbre…", "Ramasser : "+gain, () => takeFind(n, objets)));
  show("#v-event");
}
function findBox(text, label, fn){
  const b = document.createElement("div");
  b.className = "npcbox";
  const tx = document.createElement("div");
  tx.className = "ntxt";
  const p = document.createElement("p");
  p.className = "nsay"; p.textContent = text;
  tx.appendChild(p);
  const btns = document.createElement("div");
  btns.className = "nbtns";
  const btn = document.createElement("button");
  btn.className = "mini-btn"; btn.textContent = label;
  btn.onclick = () => { sfx.click(); fn(); };
  btns.appendChild(btn);
  tx.appendChild(btns);
  b.appendChild(tx);
  return b;
}
function takeFind(n, objets){
  if(run.phase !== "node" || run.pos !== n.id) return;   // double clic : une seule fois
  for(const k of objets){
    if(k === "potion") potions = Math.min(5, potions + 1);
    else if(k === "rappel") rappels = Math.min(3, rappels + 1);
    else gagnerBonus(k);
    stats.drops++;
  }
  sfx.catch();
  checkAch();
  resolveNode(n.id);
  backToMap();
}

// « 1 étape », « 2 étapes » : accord du nom avec le nombre.
const pluriel = (n, un, plusieurs) => n+" "+(n > 1 ? (plusieurs || un+"s") : un);

// Fin de Route : victoire sur le gardien (par K.O. ou par capture). Bilan court ; le bilan raconté
// arrive au lot 4, l'Héritage au lot 5.
function endRoute(outcome){
  if(run.resolved) return;
  run.resolved = true;
  run.phase = "end";
  run.log.outcome = outcome;
  // Durée réelle de jeu (D44) ; une partie d'avant D44 n'a que sa date de départ.
  run.duree = run.depuis ? (run.tempsJeu || 0) + (Date.now() - run.depuis) : Date.now() - run.startedAt;
  busy = true;
  // D26 : la réserve d'XP (moitié de l'XP gagnée sur la Route) se répartit à la main, par parts.
  run.reserve = outcome === "win" ? Math.floor((run.log.xp || 0) / 2) : 0;
  run.part = Math.max(1, Math.ceil(run.reserve / 6));
  autoSave();
  if(outcome === "win") signalRoute("gagnee");
  // D37 : une Route franchie peut entrer au classement local (initiales), avant le bilan.
  // Une Route reprise en cours depuis un code ne classe pas (D44, Q4).
  // Défi du jour (D50) : son propre classement, du jour.
  if(run.quotidien){
    const r = finirQuotidien(true);
    if(run.importe){ renderEnd(); return; }
    bilanPuisNom("#v-route-end", END_BTNS, "quotidien", r, "Défi du jour gagné en "+fmtTime(r.temps)+". Inscris tes initiales.", renderEnd);
    return;
  }
  if(run.importe){ renderEnd(); return; }
  bilanPuisNom("#v-route-end", END_BTNS, "routes", {routes:(run.palier || 0) + 1, temps:(run.tempsCumul || 0) + run.duree},
    "Route franchie en "+fmtTime(run.duree)+". Inscris tes initiales au classement.", renderEnd);
}

const END_BTNS = ["#btn-next-route", "#btn-beyond", "#btn-end-title"];
// Bilan de fin de Route, réaffiché aussi à la reprise d'une partie enregistrée à ce moment-là.
function renderEnd(){
  busy = true;
  const nom = guardianName();
  const capture = run.log.captures.includes(guardianStage().id);
  // Équipe pleine, l'Alpha capturé part dans la Boîte : le texte le dit (vague 2).
  const enBoite = capture && !team.some(m => m.alpha && stage(m).id === guardianStage().id);
  const duree = fmtTime(run.duree || 0);
  $("#end-title").textContent = routeDef(run.routeId).nom.replace(/^./, c => c.toUpperCase())+" est franchie !";
  $("#end-text").innerHTML =
    (capture ? "Le "+nom+" ALPHA "+(enBoite ? "part dans ta Boîte !" : "rejoint ton équipe !") : "Le "+nom+" ALPHA est vaincu.") +
    "<br>"+pluriel(run.path.length - 1, "étape")+" en "+duree+" · "+pluriel(run.log.captures.length, "capture") +
    " · "+pluriel(run.log.fierce, "rencontre féroce remportée", "rencontres féroces remportées") +
    (run.practice ? "<br><b>Entraînement</b> : cette victoire ne débloque rien." : "") +
    // D42 : une Route reprise en cours depuis un code ne classe pas ; on le dit (vague 2).
    (run.importe ? "<br>Partie reprise d'un code : elle n'entre pas au classement." : "");
  $("#end-msg").textContent = "";
  // Le défi du jour se joue une fois : ni Route suivante, ni mode infini derrière (D50).
  $("#btn-next-route").hidden = $("#btn-beyond").hidden = !!run.practice || !!run.quotidien;
  departFin = false;
  renderReserve();
  show("#v-route-end");
}

// Liste de l'équipe et de la Boîte, avec un bouton par créature tant qu'il reste de la réserve.
function renderReserve(){
  const eq = $("#end-team");
  eq.innerHTML = "";
  if(run.reserve > 0){
    const p = document.createElement("p");
    p.className = "end-reserve";
    p.innerHTML = "Réserve d'XP : <b>"+run.reserve+"</b>. Donne-la par parts ; le reste sera partagé à parts égales en partant.";
    eq.appendChild(p);
  }
  const ul = document.createElement("ul");
  ul.className = "map-team";
  [...team, ...box].forEach(m => {
    const li = document.createElement("li");
    li.innerHTML = '<span class="nm">'+typeIco(m.line.type, 12)+" "+stage(m).name+(m.alpha ? " α" : "")+" N."+m.lvl+'</span><span class="hp">'+m.line.type+(box.includes(m) ? " · Boîte" : "")+'</span>';
    if(run.reserve > 0){
      const don = Math.min(run.part, run.reserve);
      const b = document.createElement("button");
      b.type = "button"; b.className = "mini-btn"; b.textContent = "+"+don+" XP";
      b.setAttribute("aria-label", "Donner "+don+" XP à "+stage(m).name);
      b.onclick = () => {
        sfx.lvl();
        run.reserve -= don;
        $("#end-msg").textContent = giveXp(m, don);
        autoSave();
        renderReserve();
        jouerEvolutions();
        // Le bouton cliqué a disparu avec le rendu : le focus va au même rang s'il existe encore.
        const bs = $("#end-team").querySelectorAll("button");
        (bs[[...team, ...box].indexOf(m)] || $("#btn-beyond")).focus();
      };
      li.appendChild(b);
    }
    ul.appendChild(li);
  });
  eq.appendChild(ul);
}
// En quittant l'écran de fin, ce qui reste de la réserve est partagé à parts égales.
async function spendReserve(){
  if(!run || !(run.reserve > 0)) return;
  const tous = [...team, ...box], part = Math.floor(run.reserve / tous.length);
  run.reserve = 0;
  if(part > 0) for(const m of tous) giveXp(m, part);
  autoSave();
  // Les évolutions du partage se jouent ici, avant de partir (bug 32).
  await jouerEvolutions();
}
// Entre deux Routes, ou en passant au mode infini, l'équipe repart soignée (bug 11).
function soignerTout(){ [...team, ...box].forEach(m => { m.hp = m.maxhp; m.status = null; }); }

// Route suivante (D35) : la même équipe, son sac et sa Boîte repartent sur une nouvelle carte,
// un palier plus dure. Les bonus durables et la quête restent sur la Route finie.
function nextRoute(){
  const palier = (run.palier || 0) + 1;
  // Le classement « Routes franchies » compte le temps de toutes les Routes enchaînées (vague 2).
  const cumul = (run.tempsCumul || 0) + (run.duree ?? ((run.tempsJeu || 0) + (run.depuis ? Date.now() - run.depuis : 0)));
  quest = null;
  // Route générée (D56) : un nouvel environnement à chaque palier, tiré au hasard.
  newRun(idRouteGeneree((Date.now() ^ (Math.random() * 2**32)) >>> 0), null, palier, {longueur: longueurRun()});
  run.tempsCumul = cumul;
  soignerTout();
  campSnapshot = null;
  busy = false;
  showMap();
}

// Passage à l'Au-delà (ARCHITECTURE.md 3.8) : équipe, Boîte, objets et bonus temporaires passent ;
// les bonus durables et la quête de Route restent sur la Route.
function toBeyond(){
  run = {mode:"infini", partie: nouvellePartieId()};
  soignerTout();
  run.routeBuffs = {force:false, garde:false, charme:false, encens:false};
  streak = 0; camps = 0; bossPending = false; quest = null;
  if(player().hp <= 0) active = team.findIndex(m => m.hp > 0);
  busy = true;
  show("#v-battle");
  $("#capsule").style.display = "none";
  $("#f-enemy").style.opacity = 0;
  $("#f-enemy").classList.remove("bosshalo");
  spawnPlayer();
  setActions([]);
  say("Tu continues ta route : les Hautes Herbes n'ont plus de fin…", 700).then(() => nextEnemy());
}

// Commandes fixes de l'écran de carte, branchées une fois.
$("#map-up").onclick = () => { sfx.click(); cadrer(mapVue + VUE_RANGS - 1); };
$("#map-down").onclick = () => { sfx.click(); cadrer(mapVue - (VUE_RANGS - 1)); };
$("#map-help-btn").onclick = e => { sfx.click(); openMapPanel("aide", e.currentTarget); };
$("#map-team-btn").onclick = e => { sfx.click(); openMapPanel("equipe", e.currentTarget); };
$("#map-over-close").onclick = () => closeMapPanel();
// Le panneau gère son Échap seul : sans stopPropagation, le B global agirait une seconde fois.
$("#map-over").addEventListener("keydown", e => { if(e.key === "Escape"){ e.preventDefault(); e.stopPropagation(); closeMapPanel(); } });
// La fenêtre ne défile jamais d'elle-même : un focus au clavier ferait glisser la carte sous le
// cadre. C'est cadrer() qui décide de ce qu'on voit.
$("#map").addEventListener("scroll", e => { e.currentTarget.scrollTop = 0; });
