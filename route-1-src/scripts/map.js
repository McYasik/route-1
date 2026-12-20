/* =================== CARTE DE LA ROUTE (écran #v-map) =================== */
// Dessin de la carte, entrée dans une étape, résolution, fin de Route et passage à l'Au-delà.
// Les décisions (carte, déplacements) viennent de route.js ; ce fichier affiche et enchaîne.
// Contrat d'interface : ARCHITECTURE.md 3.5 et §5, accessibilité §7.

let routeMap = null;   // carte de la Route en cours, régénérée depuis run.seed

const ROW_H = 62;      // hauteur d'une rangée, en pixels
const PNJ_COURTS = ["Marcel", "Hortense", "Lou"];
const ICONES = {start:"⌂", wild:"⚔", fierce:"☠", event:"?", npc:"☺", loot:"▣", camp:"⛺", vigil:"⛺", guardian:"Ω"};

// Nouvelle Route : état de partie et carte (ARCHITECTURE.md 3.4).
function newRun(routeId, guardianChoice){
  run = {mode:"route", routeId, seed:(Date.now() ^ (Math.random()*2**32)) >>> 0, gen:ROUTE_GEN,
    guardianChoice: guardianChoice ?? null, phase:"map", pos:"r0c0", path:["r0c0"], lastCamp:null,
    routeBuffs:{force:false, garde:false, charme:false, encens:false}, pending:null, hint:null,
    practice:false, resolved:false,
    log:{captures:[], events:[], fierce:0, evolutions:[], lou:null, outcome:null}, startedAt:Date.now()};
  routeMap = genRoute(routeId, run.seed, run.gen, {guardian: run.guardianChoice ?? undefined});
}

const typeOf = n => LINES[n.line].type;
const guardianName = () => LINES[routeMap.guardian.line].stages[2].name;

// Libellé court visible sur la case.
function shortLabel(n){
  switch(n.kind){
    case "start":    return "Départ";
    case "wild":     return typeOf(n)+" N."+n.lvl;
    case "fierce":   return typeOf(n)+" N."+n.lvl;
    case "event":    return EVENTS[n.event].nom;
    case "npc":      return PNJ_COURTS[n.npc];
    case "loot":     return "Coffre";
    case "camp":     return "Camp";
    case "vigil":    return "Veillée";
    case "guardian": return guardianName()+" N."+n.lvl;
  }
}
// Description complète, pour le libellé accessible et le résumé.
function longLabel(n){
  switch(n.kind){
    case "start":    return "départ";
    case "wild":     return "combat sauvage, type "+typeOf(n)+", niveau "+n.lvl;
    case "fierce":   return "rencontre féroce, type "+typeOf(n)+", niveau "+n.lvl+", récompense au choix";
    case "event":    return "événement, "+EVENTS[n.event].nom+", "+EVENTS[n.event].indice;
    case "npc":      return "rencontre, "+NPCS[n.npc].name;
    case "loot":     return "trouvaille, un coffre";
    case "camp":     return "campement, soin complet";
    case "vigil":    return "Veillée, soin partiel";
    case "guardian": return "gardien, "+guardianName()+" ALPHA, type "+typeOf(n)+", niveau "+n.lvl;
  }
}
// Une étape à venir reste lisible : on prépare son trajet en la lisant. Seules les étapes
// devenues impossibles sont grisées.
function nodeState(id, accessibles, avenir){
  if(id === run.pos) return "ici";
  if(run.path.includes(id)) return "parcourue";
  if(accessibles.includes(id)) return "atteignable";
  if(avenir.has(id)) return "avenir";
  return "hors";
}
const ETATS = {ici:"Tu es ici", parcourue:"Parcourue", atteignable:"Atteignable", avenir:"Plus loin sur ta route", hors:"Hors de portée"};

// Compagnons qui ont une attaque efficace contre ce type, d'après leurs vraies attaques et EFF.
function advisedCompanions(type){
  const out = [];
  for(const m of team){
    if(m.hp <= 0) continue;
    const bon = m.moves.map((_, i) => moveOf(m, i)).find(mv => effMult(mv.t, type) > 1);
    if(bon) out.push(stage(m).name+" ("+bon.n+")");
  }
  return out;
}

// Ce qu'une case laisse accessible, en une phrase : « Par là : 3 combats, 1 campement, Source. »
function pathSummary(id){
  const n = nodeById(routeMap, id);
  const desc = [...descendants(routeMap, id)].map(x => nodeById(routeMap, x))
    .filter(x => x.kind !== "vigil" && x.kind !== "guardian");
  const nb = k => desc.filter(x => x.kind === k).length;
  const parts = [];
  const combats = nb("wild") + nb("fierce");
  if(combats) parts.push(combats+" combat"+(combats>1?"s":"")+(nb("fierce") ? " (dont "+nb("fierce")+" féroce"+(nb("fierce")>1?"s":"")+")" : ""));
  if(nb("camp")) parts.push(nb("camp")+" campement"+(nb("camp")>1?"s":""));
  for(const x of desc.filter(x => x.kind === "event")) parts.push(EVENTS[x.event].nom);
  for(const x of desc.filter(x => x.kind === "npc")) parts.push(PNJ_COURTS[x.npc]);
  if(nb("loot")) parts.push(nb("loot")+" coffre"+(nb("loot")>1?"s":""));
  let txt = "Rangée "+n.row+" : "+longLabel(n)+". ";
  if(n.kind === "fierce") txt += "Plus coriace que les autres. Une belle récompense t'attend. ";
  if(n.kind === "camp" && n.row === 5) txt += "Repose ton équipe, ou poursuis pour gagner de l'expérience. ";
  if(n.kind === "wild" || n.kind === "fierce" || n.kind === "guardian"){
    const conseil = advisedCompanions(typeOf(n));
    txt += conseil.length ? "Efficace : "+conseil.join(", ")+". " : "Aucun compagnon n'a d'attaque efficace contre ce type. ";
  }
  if(n.kind !== "guardian") txt += "Par là : "+(parts.length ? parts.join(", ") : "la Veillée")+", puis la Veillée et le gardien.";
  return txt;
}
function defaultSummary(){
  return "Survole une étape atteignable, ou donne-lui le focus, pour voir où elle mène.";
}

// Panneau permanent : gardien, équipe, sac, bonus. On ne doit jamais ouvrir trois écrans pour
// savoir si on peut prendre un risque (GDD.md §5.2).
function renderMapPanel(){
  const g = routeMap.guardian;
  $("#map-title").textContent = ROUTES[run.routeId].nom.replace(/^./, c => c.toUpperCase()) + (run.practice ? " · entraînement" : "");
  $("#map-guardian").innerHTML = "Au sommet : <b>"+guardianName()+" ALPHA</b> · N."+g.lvl+" · "+LINES[g.line].type +
    (run.hint ? "<br>Hortense : « "+run.hint+" »" : "");
  const p = $("#map-panel");
  p.innerHTML = "";
  const ul = document.createElement("ul");
  ul.className = "map-team";
  team.forEach((m, i) => {
    const li = document.createElement("li");
    li.className = m.hp <= 0 ? "ko" : "";
    const etat = m.hp <= 0 ? " · K.O." : m.status ? " · "+STATUS[m.status.k].tag : "";
    li.innerHTML = '<span class="nm">'+(i === active ? '<span aria-hidden="true">★ </span><span class="sr-only">En tête : </span>' : "")+stage(m).name+" N."+m.lvl+'</span>' +
      '<span class="hp">'+Math.max(0, m.hp)+"/"+m.maxhp+" PV"+etat+'</span>' +
      '<span class="minihp" aria-hidden="true"><i style="width:'+Math.max(0, m.hp)/m.maxhp*100+'%"></i></span>';
    ul.appendChild(li);
  });
  p.appendChild(ul);
  const sac = document.createElement("p");
  sac.className = "map-bag";
  const b = buffsText();
  sac.textContent = "Capsules "+capsules+"/6 · Potions "+potions+"/5 · Rappels "+rappels+"/3" + (b ? " · "+b : "");
  p.appendChild(sac);
  if(quest && !quest.done){
    const q = document.createElement("p");
    q.className = "map-bag";
    q.textContent = "Quête : "+quest.text+" ("+quest.got+"/"+quest.need+")";
    p.appendChild(q);
  }
  // La Boîte se consulte partout, mais ne se change qu'au campement.
  const box_ = $("#map-box");
  box_.innerHTML = "<summary>Boîte à créatures ("+box.length+")</summary>";
  const note = document.createElement("p");
  note.textContent = box.length ? "Tu pourras changer ton équipe au prochain campement." : "Vide.";
  box_.appendChild(note);
  for(const m of box){
    const d = document.createElement("p");
    d.textContent = stage(m).name+" N."+m.lvl+" · "+m.line.type+" · "+Math.max(0, m.hp)+"/"+m.maxhp+" PV";
    box_.appendChild(d);
  }
}

// Dessin de la carte : sentiers en SVG sous les cases, cases en vrais boutons par-dessus.
function renderMap(){
  const el = $("#map");
  el.innerHTML = "";
  const H = ROW_H * 11;
  el.style.height = H+"px";
  const accessibles = reachable(run, routeMap);
  const avenir = descendants(routeMap, run.pos);
  const pos = n => ({x:(n.col + 0.5) / routeMap.rows[n.row].length * 100, y:(10 - n.row) * ROW_H + ROW_H/2});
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
  for(let r = 10; r >= 0; r--){
    for(const n of routeMap.rows[r]){
      const etat = nodeState(n.id, accessibles, avenir);
      const b = document.createElement("button");
      b.type = "button";
      b.className = "map-node k-"+n.kind+" s-"+etat;
      b.dataset.id = n.id;
      const p = pos(n);
      b.style.left = p.x+"%"; b.style.top = p.y+"px";
      b.style.width = "calc("+(100 / routeMap.rows[r].length)+"% - 8px)";
      const marque = etat === "parcourue" ? "✓ " : etat === "ici" ? "● " : "";
      b.innerHTML = '<span class="ic" aria-hidden="true">'+marque+ICONES[n.kind]+'</span><span class="lb">'+shortLabel(n)+'</span>';
      // Le nom accessible commence par le libellé visible (commande vocale : « clique Glace N.7 »).
      b.setAttribute("aria-label", shortLabel(n)+" – rangée "+n.row+", "+longLabel(n)+". "+ETATS[etat]+".");
      if(etat !== "atteignable") b.disabled = true;
      else{
        b.onclick = () => { sfx.click(); enterNode(n.id); };
        b.onmouseenter = b.onfocus = () => highlight(n.id);
        // En quittant une case, on revient à celle qui a le focus, s'il y en a une.
        b.onmouseleave = b.onblur = () => {
          const f = document.activeElement;
          highlight(f && f.classList.contains("s-atteignable") && f !== b ? f.dataset.id : null);
        };
      }
      el.appendChild(b);
    }
  }
}

// Chemins encore possibles : éclaire les descendants d'une case, estompe le reste.
function highlight(id){
  const el = $("#map");
  const lit = id ? descendants(routeMap, id) : null;
  const row = rowOf(run.pos);
  el.querySelectorAll(".map-node").forEach(b => {
    const r = rowOf(b.dataset.id);
    b.classList.toggle("lit", !!lit && lit.has(b.dataset.id));
    // Les autres choix du moment restent lisibles : on n'estompe que ce qu'ils ne laissent pas.
    b.classList.toggle("dim", !!lit && r > row + 1 && !lit.has(b.dataset.id));
  });
  el.querySelectorAll("line").forEach(l => {
    l.classList.toggle("lit", !!lit && lit.has(l.dataset.from) && lit.has(l.dataset.to));
  });
  $("#map-summary").textContent = id ? pathSummary(id) : defaultSummary();
}

function showMap(){
  show("#v-map");
  renderMapPanel();
  renderMap();
  // Consigne de la première carte : à part du résumé, pour qu'il ne l'écrase pas.
  $("#map-help").textContent = run.path.length === 1 ? "Choisis un sentier. Tu ne pourras pas revenir en arrière." : "";
  // Écrit après l'affichage : une région live remplie dans la même tâche est souvent ignorée.
  $("#map-summary").textContent = "";
  requestAnimationFrame(() => { if(!$("#map-summary").textContent) $("#map-summary").textContent = defaultSummary(); });
  // Retour sur la carte : défilement vers la position, puis focus sur la première case
  // atteignable (instantané si l'utilisateur limite les animations).
  const doux = !window.matchMedia || !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const premier = $("#map .map-node.s-atteignable");
  const ici = $("#map .map-node.s-ici");
  (ici || premier)?.scrollIntoView?.({block:"center", behavior: doux ? "smooth" : "auto"});
  premier?.focus({preventScroll:true});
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
  const n = nodeById(routeMap, id);
  switch(n.kind){
    case "wild":     return startBattle({line:n.line, lvl:n.lvl, si:stageForLvl(n.lvl), ctx:"wild"});
    case "fierce":   return startBattle({line:n.line, lvl:n.lvl, si:Math.min(2, stageForLvl(n.lvl) + 1), ctx:"fierce"});
    case "guardian": return startBattle({line:n.line, lvl:n.lvl, si:2, ctx:"guardian"});
    case "camp":     return enterCamp("camp");
    case "vigil":    return enterCamp("vigil");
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
  return ITEMS[k].label.replace(/^(une?|un) /, "") + " (3 combats)";
}

// Étapes sans combat, provisoires jusqu'au lot 4 : chacune joue une trouvaille (CONTENU.md §4).
function showFind(n){
  busy = true;
  const titres = {event:EVENTS[n.event]?.nom+" · "+EVENTS[n.event]?.indice, npc:NPCS[n.npc]?.name, loot:"Trouvaille"};
  $("#event-title").textContent = titres[n.kind] || "Étape";
  const objets = [drawLoot()];
  if(Math.random() < 0.25) objets.push(drawLoot());
  const texte = n.kind === "loot" ? "Un sac oublié au pied d'un arbre…"
    : "Cette scène arrive bientôt. En attendant, tu trouves quelque chose au bord du sentier.";
  const zone = $("#event-box");
  zone.innerHTML = "";
  const gain = objets.map(lootLabel).join(" · ");
  const boite = n.kind === "npc"
    ? npcBox(n.npc, texte, [{label:"Ramasser : "+gain, fn:() => takeFind(n, objets)}])
    : findBox(texte, "Ramasser : "+gain, () => takeFind(n, objets));
  zone.appendChild(boite);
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
    else buffs[k] = Math.min(6, buffs[k] + 3);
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
  busy = true;
  const nom = guardianName();
  const capture = run.log.captures.includes(LINES[routeMap.guardian.line].stages[2].id);
  const duree = fmtTime(Date.now() - run.startedAt);
  $("#end-title").textContent = ROUTES[run.routeId].nom.replace(/^./, c => c.toUpperCase())+" est franchie !";
  $("#end-text").innerHTML =
    (capture ? "Le "+nom+" ALPHA rejoint ton équipe !" : "Le "+nom+" ALPHA est vaincu.") +
    "<br>"+pluriel(run.path.length - 1, "étape")+" en "+duree+" · "+pluriel(run.log.captures.length, "capture") +
    " · "+pluriel(run.log.fierce, "rencontre féroce remportée", "rencontres féroces remportées") +
    (run.practice ? "<br><b>Entraînement</b> : cette victoire ne débloque rien." : "");
  const eq = $("#end-team");
  eq.innerHTML = "";
  const ul = document.createElement("ul");
  ul.className = "map-team";
  for(const m of team){
    const li = document.createElement("li");
    li.innerHTML = '<span class="nm">'+stage(m).name+(m.alpha ? " α" : "")+" N."+m.lvl+'</span><span class="hp">'+m.line.type+'</span>';
    ul.appendChild(li);
  }
  eq.appendChild(ul);
  show("#v-route-end");
}

// Passage à l'Au-delà (ARCHITECTURE.md 3.8) : équipe, Boîte, objets et bonus temporaires passent ;
// les bonus durables et la quête de Route restent sur la Route.
function toBeyond(){
  run.mode = "infini";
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
  say("Au-delà de la Lisière, les Hautes Herbes n'ont plus de fin…", 700).then(() => nextEnemy());
}
