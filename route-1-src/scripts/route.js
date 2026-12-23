// Carte d'une Route : génération, chemins, déplacements, faisabilité des quêtes.
// Fonctions pures, sans DOM : le jeu, les tests et la simulation appellent les mêmes
// (ARCHITECTURE.md 3.1). Contrat de génération : ARCHITECTURE.md 3.3.
//
// genRoute(routeId, seed, gen, opts) → { routeId, seed, gen, rows: Node[][], guardian, fallback }
// Node = { id:"r3c1", row, col, kind, line?, lvl?, event?, npc?, next:["r4c1", ...] }

// Longueur d'une Route = rangée du gardien (vague 2, Q4) : 10 pour le Quotidien et les parties
// commencées avant, REGLAGES.longueurRoute pour une Route normale. Les règles qui comptaient sur
// 10 rangées sont exprimées en fonction de L, et donnent exactement les mêmes cartes pour L = 10.
const LONGUEUR_STD = 10;
const rangsCamp = L => [5, 10, 15, 20].filter(r => r < L - 1);   // un campement tous les 5
const minCombats = L => Math.round((L - 2) / 2);                  // 4 pour 10 rangées
const maxFeroces = L => Math.floor((L - 2) / 4);                  // 2 pour 10 rangées
const minChoix = L => Math.round(3 * (L - 2) / 8);                // 3 pour 10 rangées
const niveauGardienL = (R, L) => R.niveauGardien + Math.round((L - LONGUEUR_STD) * REGLAGES.gardienParRangee);
const ESSAIS = 64;        // tentatives avant la carte de secours
const PALIER_NIV = REGLAGES.palierNiveaux;      // niveaux ajoutés par palier (Route suivante) ; 6 depuis D47, plus vite que l'XP du joueur
const NB_PNJ = 3;         // Marcel, Hortense, Lou (NPCS de camp.js)

const nodeId = (row, col) => `r${row}c${col}`;
const typeIdx = type => LINES.findIndex(l => l.type === type);

// Graine propre à la Route : deux Routes jouées avec la même graine ne se ressemblent pas.
function routeSeed(routeId, seed){
  let h = seed >>> 0;
  for(const c of routeId) h = Math.imul(h ^ c.charCodeAt(0), 0x01000193) >>> 0;
  return h;
}

function nodeById(map, id){
  const m = /^r(\d+)c(\d+)$/.exec(id || "");
  return m ? (map.rows[+m[1]] || [])[+m[2]] || null : null;
}

// Relie deux rangées sans croisement : un chemin monotone dans la grille (i, j), chaque pas
// avance i, j ou les deux, et chaque couple visité devient un sentier. Les sentiers suivent donc
// l'ordre des colonnes. Une case a 1 ou 2 successeurs, toute case d'arrivée un prédécesseur.
// Générateur 3 (D42) : les testeurs voyaient des sentiers qui traversaient la carte. Un pas qui
// créerait un sentier parti loin sur le côté est écarté quand un autre est possible.
// Plus d'embranchements a été essayé : avec « 4 combats par chemin » et « sœurs de natures
// différentes », presque aucune carte ne passait le contrôle. Les règles de chemin priment.
// Le générateur 2 reste tel quel : une partie commencée avec lui se recharge à l'identique.
const ecartX = (a, b, i, j) => Math.abs((i + .5) / a.length - (j + .5) / b.length);
function relier(a, b, rng, gen){
  for(;;){
    const aretes = [[0, 0]];
    let i = 0, j = 0, ok = true;
    while(i < a.length - 1 || j < b.length - 1){
      const sorties = aretes.filter(([x]) => x === i).length;
      const pas = [];
      if(i < a.length - 1) pas.push([1, 0], [1, 1]);
      if(j < b.length - 1 && sorties < 2) pas.push([0, 1]);
      if(i === a.length - 1 && j < b.length - 1 && sorties >= 2){ ok = false; break; }
      const valides = pas.filter(([di, dj]) => j + dj < b.length);
      let di, dj;
      if(gen >= 3){
        const proches = valides.filter(([x, y]) => ecartX(a, b, i + x, j + y) <= 0.34);
        [di, dj] = rng.pick(proches.length ? proches : valides);
      }else [di, dj] = rng.pick(valides);
      i += di; j += dj;
      aretes.push([i, j]);
    }
    if(!ok) continue;
    for(const n of a) n.next = [];
    for(const [x, y] of aretes) a[x].next.push(b[y].id);
    return;
  }
}

// Lignée d'un combat de carte : 80 % dans le groupe de la zone, 20 % ailleurs, jamais celle du
// gardien (GDD.md §5.3).
function tirerLignee(R, row, gardien, rng, L){
  const groupe = R.groupes[R.zone(row, L)].map(typeIdx).filter(i => i !== gardien);
  const autres = LINES.map((_, i) => i).filter(i => i !== gardien && !groupe.includes(i));
  return rng.chance(0.8) ? rng.pick(groupe) : rng.pick(autres);
}

// Signature d'une case : deux successeurs d'une même case ne doivent pas l'avoir en commun.
// Depuis la carte cachée (D29, générateur 2), seule la nature se voit : deux sentiers qui partent
// d'une même case ont donc toujours des natures différentes, sinon le choix ne voudrait rien dire.
const signature = n => n.kind;

// Natures déjà prises par les cases sœurs de n (qui partagent un parent avec elle).
function naturesSoeurs(rows, n){
  const toutes = rows.flat();
  return new Set(toutes.filter(p => p.next.includes(n.id)).flatMap(p => p.next)
    .filter(id => id !== n.id).map(id => toutes.find(x => x.id === id).kind).filter(Boolean));
}

function famille(n){
  return n.kind === "event" ? EVENTS[n.event].famille : FAMILLES[n.kind];
}

// Une tentative de carte, de l'étape 2 à l'étape 5 de l'ordre de génération.
function construire(R, gardien, rng, gen, L){
  const rows = [], camps = rangsCamp(L);
  for(let r = 0; r <= L; r++){
    const n = r === 0 || r >= L - 1 ? 1 : r === 1 ? 2 : camps.includes(r) ? 3 + rng.int(2) : 2 + rng.int(3);
    rows.push(Array.from({length:n}, (_, c) => ({id:nodeId(r, c), row:r, col:c, kind:"", next:[]})));
  }
  for(let r = 0; r < L; r++) relier(rows[r], rows[r + 1], rng, gen);
  const parents = id => rows.flat().filter(n => n.next.includes(id));

  rows[0][0].kind = "start";
  rows[L - 1][0].kind = "vigil";
  rows[L][0] = Object.assign(rows[L][0], {kind:"guardian", line:gardien, lvl:niveauGardienL(R, L)});

  // Natures selon les poids ; une féroce ne suit jamais une féroce (jamais deux rangées de suite).
  for(let r = 1; r <= L - 2; r++){
    for(const n of rows[r]){
      const p = {...R.poids(r, L)};
      if(parents(n.id).some(x => x.kind === "fierce")) p.fierce = 0;
      for(const k of naturesSoeurs(rows, n)) p[k] = 0;
      const ok = Object.entries(p).filter(([, w]) => w > 0);
      n.kind = ok.length ? rng.weighted(ok) : "wild";
    }
    // Combat sauvage et campement obligatoires : de préférence sur une case dont aucune sœur n'a
    // déjà cette nature ; sinon la tentative échoue au contrôle et la suivante est tirée.
    const poser = (kind, garder) => {
      const libres = rows[r].filter(n => !garder(n) && !naturesSoeurs(rows, n).has(kind));
      rng.pick(libres.length ? libres : rows[r].filter(n => !garder(n))).kind = kind;
    };
    if(!rows[r].some(n => n.kind === "wild")) poser("wild", () => false);
    if(camps.includes(r) && !rows[r].some(n => n.kind === "camp"))
      poser("camp", n => n.kind === "wild" && rows[r].filter(x => x.kind === "wild").length === 1);
  }

  // Contenu : lignées, niveaux, événements, PNJ, rangée par rangée.
  for(let r = 1; r <= L - 2; r++) for(const n of rows[r]) remplir(rows, n, R, gardien, rng, L);
  reparer(rows, R, gardien, rng, L);
  return rows;
}

// Remplit une case selon sa nature : lignée et niveau d'un combat, événement, PNJ. Un événement
// n'apparaît qu'une fois par carte ; faute d'événement libre, la case devient un combat, puis,
// si une sœur est déjà un combat, une autre nature qu'aucune sœur ne porte.
function remplir(rows, n, R, gardien, rng, L){
  const vus = new Set(rows.flat().filter(x => x !== n && x.kind === "event").map(x => x.event));
  delete n.line; delete n.lvl; delete n.event; delete n.npc;
  if(n.kind === "event"){
    const libres = R.evenements.filter(e => !vus.has(e) && [R.zone(n.row, L), "partout"].includes(EVENTS[e].zone));
    if(libres.length) n.event = rng.pick(libres);
    else{
      const pris = naturesSoeurs(rows, n);
      const autres = ["wild", "npc", "loot"].filter(k => !pris.has(k));
      n.kind = autres.length ? autres[0] : "wild";
    }
  }
  if(n.kind === "wild" || n.kind === "fierce"){
    n.line = tirerLignee(R, n.row, gardien, rng, L);
    n.lvl = n.kind === "wild" ? R.niveau(n.row) + rng.int(2) : R.niveau(n.row) + 3;
  }else if(n.kind === "npc"){
    n.npc = rng.int(NB_PNJ);
  }
}

// Répare une carte tirée au lieu de la jeter : sur un chemin qui manque de combats ou de vrais
// choix, change la nature d'une case de ce chemin, puis revérifie. Sans réparation, plus d'une
// tentative sur deux échouait, et la carte de secours sortait trop souvent.
function reparer(rows, R, gardien, rng, L){
  const map = {rows}, camps = rangsCamp(L);
  const toutes = rows.flat();
  // Change une case de nature, sauf si une sœur l'a déjà (D29) : renvoie false, et la réparation
  // essaie une autre case.
  const changer = (n, kind) => {
    if(naturesSoeurs(rows, n).has(kind)) return false;
    n.kind = kind; remplir(rows, n, R, gardien, rng, L); return true;
  };
  const seulCamp = n => n.kind === "camp" && camps.includes(n.row) && rows[n.row].filter(x => x.kind === "camp").length === 1;
  const seulWild = n => n.kind === "wild" && rows[n.row].filter(x => x.kind === "wild").length === 1;
  const calme = row => rng.weighted(Object.entries(R.poids(row, L)).filter(([k]) => ["event", "npc", "loot"].includes(k)));
  for(let t = 0; t < 40; t++){
    let fait = false;
    for(const p of allPaths(map)){
      const ns = p.map(id => nodeById(map, id));
      const combats = ns.filter(estCombat).length;
      if(combats < minCombats(L)){
        const c = ns.filter(n => n.row >= 1 && n.row <= L - 2 && !estCombat(n) && !seulCamp(n) && !naturesSoeurs(rows, n).has("wild"));
        if(c.length && changer(rng.pick(c), "wild")){ fait = true; break; }
      }
      const fer = ns.filter(n => n.kind === "fierce");
      if(fer.length > maxFeroces(L) && fer.some(n => changer(n, "wild"))){ fait = true; break; }
      const choix = ns.filter(n => n.next.length === 2 && famille(nodeById(map, n.next[0])) !== famille(nodeById(map, n.next[1])));
      if(choix.length < minChoix(L)){
        const pareils = ns.filter(n => n.row <= L - 3 && n.next.length === 2 && !choix.includes(n));
        if(!pareils.length) continue;
        const s = nodeById(map, rng.pick(pareils).next[rng.int(2)]);
        if(estCombat(s)){
          if(combats > minCombats(L) && !seulWild(s) && changer(s, calme(s.row))){ fait = true; break; }
        }else if(!seulCamp(s) && changer(s, "wild")){ fait = true; break; }
      }
    }
    if(!fait) return;
  }
}

// Tous les chemins complets depuis une case, jusqu'au gardien (au plus quelques centaines).
function allPaths(map, from = "r0c0"){
  const out = [];
  const suivre = (id, acc) => {
    const n = nodeById(map, id), chemin = [...acc, id];
    if(!n.next.length) out.push(chemin); else n.next.forEach(s => suivre(s, chemin));
  };
  suivre(from, []);
  return out;
}

// Cases que l'on peut encore atteindre depuis une case, elle comprise.
function descendants(map, id){
  const vu = new Set([id]), pile = [id];
  while(pile.length) for(const s of nodeById(map, pile.pop()).next) if(!vu.has(s)){ vu.add(s); pile.push(s); }
  return vu;
}

// Cases que le joueur peut ouvrir maintenant : les successeurs de la case terminée.
function reachable(run, map){
  if(!run || run.phase !== "map") return [];
  const n = nodeById(map, run.pos);
  return n ? n.next.slice() : [];
}

const estCombat = n => n.kind === "wild" || n.kind === "fierce";

// Vérifie le contrat de génération (ARCHITECTURE.md 3.3). Renvoie la liste des violations ;
// le générateur recommence tant qu'elle n'est pas vide.
function routeViolations(map){
  const v = [], rows = map.rows, toutes = rows.flat();
  const L = map.longueur || LONGUEUR_STD, camps = rangsCamp(L);
  if(rows.length !== L + 1) v.push("nombre de rangées");
  if(rows[0].length !== 1 || rows[0][0].next.length !== 2) v.push("forme rangée 0");
  if(rows[1].length !== 2) v.push("forme rangée 1");
  for(const r of camps) if(rows[r].length < 3 || rows[r].length > 4) v.push(`forme rangée ${r}`);
  if(rows[L - 1].length !== 1 || rows[L - 1][0].kind !== "vigil") v.push("Veillée");
  if(rows[L].length !== 1 || rows[L][0].kind !== "guardian" || rows[L][0].next.length) v.push("gardien");
  for(let r = 1; r <= L - 2; r++){
    if(!rows[r].some(n => n.kind === "wild")) v.push(`aucun combat sauvage en rangée ${r}`);
    if(r <= 2 && rows[r].some(n => n.kind === "fierce")) v.push(`féroce en rangée ${r}`);
  }
  for(const r of camps) if(!rows[r].some(n => n.kind === "camp")) v.push(`pas de campement en rangée ${r}`);
  for(const n of toutes){
    if(n.row < L && (n.next.length < 1 || n.next.length > 2)) v.push(`${n.id} : successeurs`);
    const sigs = n.next.map(id => signature(nodeById(map, id)));
    if(new Set(sigs).size !== sigs.length) v.push(`${n.id} : successeurs identiques`);
    if(estCombat(n) && n.line === map.guardian.line) v.push(`${n.id} : lignée du gardien`);
  }
  const evs = toutes.filter(n => n.kind === "event").map(n => n.event);
  if(new Set(evs).size !== evs.length) v.push("événement en double");
  const chemins = allPaths(map);
  // Campements : un chemin en passe au moins un, un autre en évite au moins un (pour 10 rangées,
  // un seul campement : un chemin avec, un chemin sans, comme avant).
  let avecCamp = false, sansCamp = false;
  for(const p of chemins){
    const ns = p.map(id => nodeById(map, id));
    const combats = ns.filter(estCombat).length;
    if(combats < minCombats(L) || combats > L - 2) v.push(`chemin à ${combats} combats`);
    if(ns.filter(n => n.kind === "fierce").length > maxFeroces(L)) v.push("trop de féroces sur un chemin");
    const choix = ns.filter(n => n.next.length === 2 &&
      famille(nodeById(map, n.next[0])) !== famille(nodeById(map, n.next[1]))).length;
    if(choix < minChoix(L)) v.push(`chemin à ${choix} vrais choix`);
    const nbCamps = ns.filter(n => n.kind === "camp").length;
    if(nbCamps) avecCamp = true;
    if(nbCamps < camps.length) sansCamp = true;
  }
  if(!avecCamp || !sansCamp) v.push("campement : il faut un chemin avec et un sans");
  return [...new Set(v)];
}

function genRoute(routeId, seed, gen = ROUTE_GEN, opts = {}){
  if(!GENS_CONNUS.includes(gen)) throw new Error(`version de générateur inconnue : ${gen}`);
  const R = routeDef(routeId);
  const rng = makeRng(routeSeed(routeId, seed));
  // Le gardien est toujours tiré, même s'il est choisi : le reste de la carte ne dépend pas du choix.
  const tire = typeIdx(rng.pick(R.gardiens));
  const gardien = opts.guardian ?? tire;
  const L = opts.longueur || LONGUEUR_STD;
  const habiller = (rows, fallback) => ({routeId, seed, gen, rows, fallback, longueur:L,
    guardian:{line:gardien, lvl:niveauGardienL(R, L)}});
  // Palier (D35) : la même Route refaite plus dure, tous les niveaux relevés de PALIER_NIV par
  // palier. Appliqué après le tirage : la forme de la carte ne dépend pas du palier.
  const palier = opts.palier || 0;
  const monter = map => {
    // Plafond (vague 2, Yasik) : en Route, aucun adversaire au-dessus du niveau maximal.
    if(palier) for(const n of [...map.rows.flat()]) if(n.lvl) n.lvl = Math.min(REGLAGES.niveauMax, n.lvl + PALIER_NIV * palier);
    map.guardian.lvl = map.rows[L][0].lvl;
    map.palier = palier;
    return map;
  };
  // opts.essais ne sert qu'aux tests, pour forcer la carte de secours.
  for(let k = 0; k < (opts.essais ?? ESSAIS); k++){
    const map = habiller(construire(R, gardien, rng, gen, L), false);
    if(!routeViolations(map).length) return monter(map);
  }
  // Carte de secours : la première carte valide d'une suite de graines fixe, pour ce gardien.
  for(let s = 1; s < 100000; s++){
    const r2 = makeRng(routeSeed(routeId, s * 7919));
    const map = habiller(construire(R, gardien, r2, gen, L), true);
    if(!routeViolations(map).length) return monter(map);
  }
  throw new Error("aucune carte valide");
}

// Faisabilité d'une quête au moment où un PNJ la propose (CONTENU.md §5.3). La réussite n'est
// jamais garantie, seulement la possibilité.
// q = {kind, type?} ; ctx = {pos, campVisited, team}
function questFeasible(q, map, ctx){
  const pos = nodeById(map, ctx.pos);
  const suites = allPaths(map, ctx.pos).map(p => p.slice(1).map(id => nodeById(map, id)));
  const combatsDe = (p, type) => p.filter(n => estCombat(n) && (!type || LINES[n.line].type === type)).length;
  switch(q.kind){
    case "foret_sans_camp":
      return pos.row >= 1 && pos.row <= 3 && !ctx.campVisited &&
        suites.some(p => !p.filter(n => n.row < 5).some(n => n.kind === "camp"));
    case "ko_type":      return suites.some(p => combatsDe(p, q.type) >= 2);
    case "capture_type": return suites.some(p => combatsDe(p, q.type) >= 1);
    case "feroce":       return suites.some(p => p.some(n => n.kind === "fierce"));
    case "ko3":          return suites.some(p => combatsDe(p) >= 3);
    case "evolution":
      return (ctx.team || []).some(m => m.si < 2 && m.lvl >= EVO_AT[m.si] - 2);
    default: return false;
  }
}
