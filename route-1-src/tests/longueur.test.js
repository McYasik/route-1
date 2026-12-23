// Routes de longueur variable (vague 2, Q4) : 15 rangées en mode Route, 10 pour le Quotidien.
// Le contrat de route.test.js est réécrit ici pour une longueur quelconque, indépendamment de
// routeViolations(). Les cartes de 10 rangées doivent rester identiques à l'octet près : une
// partie en cours se recharge sur la même carte (empreinte relevée avant le changement).
const crypto = require("node:crypto");
const {test, assert} = require("./outils.js");
const {chargerCarte} = require("./carte.js");
const empreintes = require("./fixtures/cartes-10.json");

const C = chargerCarte();
const node = (map, id) => C.nodeById(map, id);
const combat = n => n.kind === "wild" || n.kind === "fierce";
const familleDe = n => n.kind === "event" ? C.EVENTS[n.event].famille
  : ({wild:"combat", fierce:"combat", camp:"soin", vigil:"soin", loot:"ressources", npc:"rencontre"})[n.kind];

// Rangées de campement : tous les 5, avant la Veillée (5 pour 10 rangées, 5 et 10 pour 15).
const rangsCamp = L => [5, 10, 15, 20].filter(r => r < L - 1);

function chemins(map, L){
  const out = [];
  (function suivre(n, acc){
    const p = [...acc, n];
    if(n.row === L) out.push(p); else n.next.forEach(id => suivre(node(map, id), p));
  })(map.rows[0][0], []);
  return out;
}

function violations(map, L){
  const v = [], R = map.rows, toutes = R.flat();
  if(R.length !== L + 1) v.push(`${L + 1} rangées`);
  if(map.longueur !== L) v.push("map.longueur");
  if(R[0].length !== 1 || R[1].length !== 2 || R[L - 1].length !== 1 || R[L].length !== 1) v.push("forme");
  if(R[L - 1][0].kind !== "vigil" || R[L][0].kind !== "guardian") v.push("Veillée et gardien");
  for(const r of rangsCamp(L)){
    if(R[r].length < 3 || R[r].length > 4) v.push(`rangée ${r} : 3 ou 4 cases`);
    if(!R[r].some(n => n.kind === "camp")) v.push(`rangée ${r} sans campement`);
  }
  for(let r = 0; r < L; r++){
    const aretes = [];
    for(const n of R[r]){
      if(n.next.length < 1 || n.next.length > 2) v.push(`${n.id} : successeurs`);
      for(const id of n.next){
        const s = node(map, id);
        if(!s || s.row !== r + 1) v.push(`${n.id} → ${id}`); else aretes.push([n.col, s.col]);
      }
    }
    for(const [a1, b1] of aretes) for(const [a2, b2] of aretes) if(a1 < a2 && b1 > b2) v.push(`rangée ${r} : croisement`);
    for(const n of R[r + 1]) if(!aretes.some(([, b]) => b === n.col)) v.push(`${n.id} inatteignable`);
  }
  const herbes = Math.floor((L - 2) / 2);
  let maxNiv = 0;
  for(let r = 1; r <= L - 2; r++){
    if(!R[r].some(n => n.kind === "wild")) v.push(`rangée ${r} sans combat sauvage`);
    if(r <= 2 && R[r].some(n => n.kind === "fierce")) v.push(`féroce en rangée ${r}`);
    for(const n of R[r]){
      if(combat(n)){
        if(n.line === map.guardian.line) v.push(`${n.id} : lignée du gardien`);
        maxNiv = Math.max(maxNiv, n.lvl);
      }
      if(n.kind === "event"){
        const e = C.EVENTS[n.event], zone = r <= herbes ? "herbes" : "foret";
        if(e.zone !== "partout" && e.zone !== zone) v.push(`${n.id} : hors zone`);
      }
    }
  }
  if(map.guardian.lvl <= maxNiv) v.push("gardien pas plus haut que les sauvages");
  for(const n of toutes){
    const [a, b] = n.next.map(id => node(map, id));
    if(b && a.kind === b.kind) v.push(`${n.id} : successeurs de même nature`);
  }
  const evs = toutes.filter(n => n.kind === "event").map(n => n.event);
  if(new Set(evs).size !== evs.length) v.push("événement en double");
  const minC = Math.round((L - 2) / 2), maxF = Math.floor((L - 2) / 4), minChoix = Math.round(3 * (L - 2) / 8);
  let avec = false, evite = false;
  for(const p of chemins(map, L)){
    const nb = p.filter(combat).length;
    if(nb < minC || nb > L - 2) v.push(`chemin à ${nb} combats`);
    if(p.filter(n => n.kind === "fierce").length > maxF) v.push("trop de féroces");
    for(let i = 1; i < p.length; i++) if(p[i].kind === "fierce" && p[i - 1].kind === "fierce") v.push("féroces consécutives");
    const choix = p.filter(n => n.next.length === 2 && familleDe(node(map, n.next[0])) !== familleDe(node(map, n.next[1]))).length;
    if(choix < minChoix) v.push(`chemin à ${choix} vrais choix`);
    const camps = p.filter(n => n.kind === "camp").length;
    if(camps) avec = true;
    if(camps < rangsCamp(L).length) evite = true;
  }
  if(!avec || !evite) v.push("campements : il faut un chemin qui en passe un et un qui en évite un");
  return [...new Set(v)];
}

// Palier 0 seulement : le pas de palier a changé exprès (vague 2, Q1), la forme des cartes non.
test("cartes de 10 rangées identiques à celles d'avant (générateurs 2 et 3)", () => {
  for(const gen of [2, 3]){
    const h = crypto.createHash("sha256");
    for(let s = 1; s <= 500; s++)
      h.update(JSON.stringify(C.genRoute("lisiere", s * 2654435761 >>> 0, gen), (k, v) => k === "longueur" ? undefined : v));
    assert.equal(h.digest("hex"), empreintes["gen" + gen], `générateur ${gen}`);
  }
});

test("une carte sans longueur demandée garde 10 rangées", () => {
  const m = C.genRoute("lisiere", 42, C.ROUTE_GEN);
  assert.equal(m.rows.length, 11);
  assert.equal(m.longueur, 10);
});

// 15 rangées : la longueur jouée ; 20 : la marge (plus lente, les chemins se multiplient).
for(const [L, N] of [[15, 1000], [20, 100]]){
  test(`Route de ${L} rangées : ${N} cartes respectent le contrat, carte de secours rare`, () => {
    let secours = 0;
    for(let s = 1; s <= N; s++){
      const m = C.genRoute("lisiere", s * 2654435761 >>> 0, C.ROUTE_GEN, {longueur: L});
      const v = violations(m, L);
      assert.deepEqual(v, [], `graine ${s}`);
      if(m.fallback) secours++;
    }
    assert.ok(secours <= N / 100, `${secours} cartes de secours sur ${N}`);
  });
}

test("Route de 15 rangées : la même graine redonne la même carte, le palier ne change que les niveaux", () => {
  const a = C.genRoute("lisiere", 7, C.ROUTE_GEN, {longueur: 15});
  const b = C.genRoute("lisiere", 7, C.ROUTE_GEN, {longueur: 15});
  const c = C.genRoute("lisiere", 7, C.ROUTE_GEN, {longueur: 15, palier: 1});
  assert.equal(JSON.stringify(a), JSON.stringify(b));
  assert.equal(JSON.stringify(a.rows.map(r => r.map(n => n.kind))), JSON.stringify(c.rows.map(r => r.map(n => n.kind))));
  assert.ok(c.guardian.lvl > a.guardian.lvl);
});

// Routes générées (vague 2, demandé par Yasik) : après la Lisière, chaque Route suivante tire son
// environnement d'une graine, comme les étages d'un jeu à la Isaac : deux milieux, leurs lignées,
// les gardiens possibles. Même graine, même Route : un code de sauvegarde la retrouve.
test("Routes générées : environnement complet, déterministe, varié", () => {
  const types = new Set(C.LINES.map(l => l.type));
  const vus = new Set();
  for(let s = 1; s <= 300; s++){
    const id = C.idRouteGeneree(s * 2654435761 >>> 0);
    const R = C.routeDef(id), R2 = C.routeDef(id);
    assert.equal(JSON.stringify(R.groupes), JSON.stringify(R2.groupes), "déterministe");
    assert.ok(R.nom && R.nom.length > 3, "un nom");
    for(const z of ["herbes", "foret"]){
      assert.equal(R.groupes[z].length, 3);
      assert.ok(R.groupes[z].every(t => types.has(t)), `types valides : ${R.groupes[z]}`);
    }
    assert.ok(R.gardiens.length >= 3 && R.gardiens.every(t => types.has(t)));
    vus.add(R.nom);
  }
  assert.ok(vus.size >= 20, `${vus.size} noms différents sur 300`);
  assert.equal(C.routeDef("lisiere").nom, "la Lisière");
  assert.equal(C.routeDef("inconnue"), null);
});

test("Routes générées : 300 cartes de 15 rangées respectent le contrat", () => {
  for(let s = 1; s <= 300; s++){
    const id = C.idRouteGeneree(s * 40503 >>> 0);
    const m = C.genRoute(id, s, C.ROUTE_GEN, {longueur: 15, palier: 1 + s % 5});
    assert.deepEqual(violations(m, 15), [], id);
  }
});

test("en Route, aucun adversaire au-dessus du niveau 100, même au palier 30", () => {
  const m = C.genRoute("lisiere", 9, C.ROUTE_GEN, {longueur: 15, palier: 30});
  assert.ok(m.rows.flat().every(n => !n.lvl || n.lvl <= 100), "sauvages");
  assert.equal(m.guardian.lvl, 100);
});
