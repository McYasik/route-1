// Contrat de génération de la carte (ARCHITECTURE.md 3.3), vérifié sur 10 000 graines.
// Les vérifications sont réécrites ici, indépendamment de routeViolations() de route.js : un
// test qui réutiliserait le vérificateur du générateur ne prouverait rien.
const {test, assert} = require("./outils.js");
const {chargerCarte} = require("./carte.js");

const C = chargerCarte();
const GRAINES = 10000;
const node = (map, id) => C.nodeById(map, id);
const combat = n => n.kind === "wild" || n.kind === "fierce";
const familleDe = n => n.kind === "event" ? C.EVENTS[n.event].famille
  : ({wild:"combat", fierce:"combat", camp:"soin", vigil:"soin", loot:"ressources", npc:"rencontre"})[n.kind];

// Chemins complets, énumérés ici par un parcours indépendant de allPaths().
function chemins(map){
  const out = [];
  (function suivre(n, acc){
    const p = [...acc, n];
    if(n.row === 10) out.push(p); else n.next.forEach(id => suivre(node(map, id), p));
  })(map.rows[0][0], []);
  return out;
}

// Toutes les violations d'une carte, une chaîne par règle cassée.
function violations(map){
  const v = [], R = map.rows, toutes = R.flat();
  const tailles = R.map(r => r.length);
  if(R.length !== 11) v.push("11 rangées");
  if(tailles[0] !== 1 || tailles[1] !== 2 || tailles[9] !== 1 || tailles[10] !== 1) v.push("forme");
  if(tailles[5] < 3 || tailles[5] > 4) v.push("rangée 5 : 3 ou 4 cases");
  for(let r = 2; r <= 8; r++) if(tailles[r] < 2 || tailles[r] > 4) v.push(`rangée ${r} : 2 à 4 cases`);
  if(R[0][0].next.length !== 2) v.push("départ : 2 successeurs");
  if(R[9][0].kind !== "vigil" || R[10][0].kind !== "guardian") v.push("Veillée et gardien");
  if(R[10][0].next.length) v.push("le gardien n'a pas de successeur");

  // Déplacement d'une rangée à la suivante, sans croisement, 1 ou 2 successeurs.
  for(let r = 0; r < 10; r++){
    const aretes = [];
    for(const n of R[r]){
      if(n.next.length < 1 || n.next.length > 2) v.push(`${n.id} : ${n.next.length} successeurs`);
      for(const id of n.next){
        const s = node(map, id);
        if(!s || s.row !== r + 1) v.push(`${n.id} → ${id} : pas la rangée suivante`);
        else aretes.push([n.col, s.col]);
      }
    }
    for(const [a1, b1] of aretes) for(const [a2, b2] of aretes)
      if(a1 < a2 && b1 > b2) v.push(`rangée ${r} : sentiers croisés`);
    for(const n of R[r + 1]) if(!aretes.some(([, b]) => b === n.col)) v.push(`${n.id} inatteignable`);
  }

  for(let r = 1; r <= 8; r++){
    if(!R[r].some(n => n.kind === "wild")) v.push(`rangée ${r} sans combat sauvage`);
    if(r <= 2 && R[r].some(n => n.kind === "fierce")) v.push(`féroce en rangée ${r}`);
    for(const n of R[r]){
      if(!["wild", "fierce", "event", "npc", "loot", "camp"].includes(n.kind)) v.push(`${n.id} : nature ${n.kind}`);
      if(combat(n)){
        if(n.line === map.guardian.line) v.push(`${n.id} : lignée du gardien`);
        const base = C.ROUTES.lisiere.niveau(r);
        const ok = n.kind === "wild" ? n.lvl === base || n.lvl === base + 1 : n.lvl === base + 3;
        if(!ok) v.push(`${n.id} : niveau ${n.lvl}`);
      }
      if(n.kind === "event"){
        const e = C.EVENTS[n.event], zone = r <= 4 ? "herbes" : "foret";
        if(!e) v.push(`${n.id} : événement inconnu`);
        else if(e.zone !== "partout" && e.zone !== zone) v.push(`${n.id} : ${n.event} hors zone`);
      }
    }
  }
  if(!R[5].some(n => n.kind === "camp")) v.push("rangée 5 sans campement");

  const evs = toutes.filter(n => n.kind === "event").map(n => n.event);
  if(new Set(evs).size !== evs.length) v.push("événement en double");

  // Carte cachée (D29) : deux successeurs d'une même case n'ont jamais la même nature.
  for(const n of toutes){
    const [a, b] = n.next.map(id => node(map, id));
    if(b && a.kind === b.kind) v.push(`${n.id} : successeurs de même nature`);
  }

  let avec = false, sans = false;
  for(const p of chemins(map)){
    const nb = p.filter(combat).length;
    if(nb < 4 || nb > 8) v.push(`chemin à ${nb} combats`);
    const fer = p.filter(n => n.kind === "fierce");
    if(fer.length > 2) v.push("plus de 2 féroces");
    for(let i = 1; i < p.length; i++)
      if(p[i].kind === "fierce" && p[i - 1].kind === "fierce") v.push("féroces consécutives");
    const choix = p.filter(n => n.next.length === 2 &&
      familleDe(node(map, n.next[0])) !== familleDe(node(map, n.next[1]))).length;
    if(choix < 3) v.push(`chemin à ${choix} vrais choix`);
    if(p.some(n => n.kind === "camp" && n.row >= 1 && n.row <= 8)) avec = true; else sans = true;
  }
  if(!avec) v.push("aucun chemin par un campement");
  if(!sans) v.push("aucun chemin sans campement");
  return [...new Set(v)];
}

// Les 10 000 cartes ne sont générées qu'une fois, puis partagées par les tests.
const cartes = [];
for(let s = 1; s <= GRAINES; s++) cartes.push(C.genRoute("lisiere", s * 2654435761 >>> 0, C.ROUTE_GEN));

test(`${GRAINES} graines : toutes les cartes respectent le contrat`, () => {
  const fautes = [];
  cartes.forEach((m, i) => { const v = violations(m); if(v.length) fautes.push(`graine n°${i + 1} : ${v.join(", ")}`); });
  assert.equal(fautes.length, 0, fautes.slice(0, 5).join("\n"));
});

test("générateur 3 : aucun sentier ne part loin sur le côté (D42)", () => {
  let max = 0;
  for(const m of cartes.slice(0, 2000)) for(const n of m.rows.flat()) for(const t of n.next){
    const b = C.nodeById(m, t);
    max = Math.max(max, Math.abs((n.col + .5) / m.rows[n.row].length - (b.col + .5) / m.rows[b.row].length));
  }
  assert.ok(max <= 0.4, `écart maximal ${max.toFixed(2)}`);
});

test("générateur 2 : une Route commencée avec lui se recharge", () => {
  const m = C.genRoute("lisiere", 42, 2);
  assert.equal(m.gen, 2);
  assert.deepEqual(violations(m), []);
});

test("même graine, même carte, à l'octet près", () => {
  for(const s of [1, 42, 123456789, 4294967295]){
    const a = JSON.stringify(C.genRoute("lisiere", s, C.ROUTE_GEN));
    assert.equal(JSON.stringify(C.genRoute("lisiere", s, C.ROUTE_GEN)), a);
  }
});

test("graines différentes, cartes différentes", () => {
  const formes = new Set(cartes.slice(0, 200).map(m => JSON.stringify(m.rows)));
  assert.ok(formes.size > 190, `${formes.size} cartes distinctes sur 200`);
});

test("le gardien choisi ne change que le gardien et les lignées qu'il exclut", () => {
  const plante = C.LINES.findIndex(l => l.type === "Plante");
  const m = C.genRoute("lisiere", 777, C.ROUTE_GEN, {guardian:plante});
  assert.equal(m.guardian.line, plante);
  assert.deepEqual(violations(m), []);
});

test("une version de générateur inconnue est refusée", () => {
  assert.throws(() => C.genRoute("lisiere", 1, C.ROUTE_GEN + 1));
});

test("carte de secours : rare et elle-même conforme", () => {
  const secours = cartes.filter(m => m.fallback).length;
  assert.ok(secours / GRAINES < 0.001, `${secours} cartes de secours`);
  // On la force avec chaque gardien en rendant impossible la génération normale (0 essai).
  for(const type of C.ROUTES.lisiere.gardiens){
    const line = C.LINES.findIndex(l => l.type === type);
    const m = C.genRoute("lisiere", 5, C.ROUTE_GEN, {guardian:line, essais:0});
    assert.equal(m.fallback, true);
    assert.deepEqual(violations(m), [], type);
  }
});

test("allPaths, descendants et reachable concordent avec la carte", () => {
  for(const m of cartes.slice(0, 300)){
    const ref = chemins(m).map(p => p.map(n => n.id).join(">")).sort();
    // Les tableaux du contexte isolé n'ont pas le même prototype : on compare leur texte.
    assert.equal(JSON.stringify(C.allPaths(m).map(p => p.join(">")).sort()), JSON.stringify(ref));
    const r1 = m.rows[1][0].id;
    const atteints = new Set(chemins(m).filter(p => p[1].id === r1).flatMap(p => p.map(n => n.id)));
    atteints.delete("r0c0");
    assert.equal(JSON.stringify([...C.descendants(m, r1)].sort()), JSON.stringify([...atteints].sort()));
  }
  const m = cartes[0];
  assert.equal(JSON.stringify(C.reachable({phase:"map", pos:"r0c0"}, m)), JSON.stringify(m.rows[0][0].next));
  assert.equal(C.reachable({phase:"node", pos:"r0c0"}, m).length, 0, "pas de déplacement pendant une étape");
});

test("faisabilité des quêtes", () => {
  for(const m of cartes.slice(0, 300)){
    const r1 = m.rows[1].find(n => n.kind !== "camp");
    const ctx = {pos:r1.id, campVisited:false, team:[{si:0, lvl:7}]};
    // Toujours au moins 3 combats devant soi depuis la rangée 1 (4 combats minimum par chemin).
    assert.ok(C.questFeasible({kind:"ko3"}, m, ctx));
    // Un type sans aucun combat restant n'est jamais demandé.
    const restants = new Set(C.allPaths(m, r1.id).flat().map(id => C.nodeById(m, id))
      .filter(combat).map(n => C.LINES[n.line].type));
    for(const l of C.LINES) if(!restants.has(l.type))
      assert.equal(C.questFeasible({kind:"capture_type", type:l.type}, m, ctx), false);
    assert.equal(C.questFeasible({kind:"foret_sans_camp"}, m, {...ctx, campVisited:true}), false);
  }
  const m = cartes[0];
  assert.equal(C.questFeasible({kind:"evolution"}, m, {pos:"r1c0", team:[{si:0, lvl:7}]}), true);
  assert.equal(C.questFeasible({kind:"evolution"}, m, {pos:"r1c0", team:[{si:0, lvl:6}]}), false);
  assert.equal(C.questFeasible({kind:"evolution"}, m, {pos:"r1c0", team:[{si:2, lvl:20}]}), false);
});

// Mesures publiées, sans faire échouer le test (ARCHITECTURE.md 3.3).
test("mesures (information)", () => {
  const natures = {}, choix = {}, combats = {};
  let cases = 0;
  for(const m of cartes){
    for(const n of m.rows.slice(1, 9).flat()){
      const k = n.kind === "event" ? "event" : n.kind;
      natures[k] = (natures[k] || 0) + 1; cases++;
    }
    for(const p of chemins(m)){
      const c = p.filter(n => n.next.length === 2 &&
        familleDe(node(m, n.next[0])) !== familleDe(node(m, n.next[1]))).length;
      choix[c] = (choix[c] || 0) + 1;
      const k = p.filter(combat).length;
      combats[k] = (combats[k] || 0) + 1;
    }
  }
  const pc = x => (100 * x / cases).toFixed(1) + " %";
  console.log("       natures (rangées 1-8) : " + Object.entries(natures).map(([k, x]) => `${k} ${pc(x)}`).join(", "));
  console.log("       vrais choix par chemin : " + JSON.stringify(choix));
  console.log("       combats par chemin : " + JSON.stringify(combats));
  console.log("       cartes de secours : " + cartes.filter(m => m.fallback).length + " / " + GRAINES);
});
