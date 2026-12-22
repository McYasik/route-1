// rules.js reproduit exactement l'ancien comportement : les scénarios relevés avant l'extraction
// (fixtures/regles.json) donnent le même résultat, à graine égale. Puis quelques valeurs clés de
// l'annexe A du GDD, vérifiées directement sur les fonctions pures.
const {test, assert, graine} = require("./outils.js");
const {charger} = require("./banc.js");
const {jouer} = require("./scenarios.js");
const reference = require("./fixtures/regles.json");

let obtenu;
const resultats = async () => (obtenu = obtenu || await jouer(charger()));

for(const famille of Object.keys(reference)){
  test(`identique à la référence : ${famille} (${reference[famille].length} cas)`, async () => {
    const r = await resultats();
    assert.equal(r[famille].length, reference[famille].length);
    reference[famille].forEach((attendu, i) => assert.deepEqual(r[famille][i], attendu, `${famille} n°${i}`));
  });
}

const b = charger();
const js = b.js;

test("capture d'un Alpha en pleine forme : 0,099 par capsule, 0,189 avec le Charme", () => {
  js(`globalThis.__a = makeMon(LINES[0], 2, 14); __a.boss = true;`);
  assert.equal(Math.round(js("captureChance(__a, false)") * 1000), 99);
  assert.equal(Math.round(js("captureChance(__a, true)") * 1000), 189);
  assert.equal(js("captureChance(Object.assign(makeMon(LINES[0], 0, 5), {hp:1}), true)"), 0.95);
});

test("captureRoll réussit avec la probabilité annoncée", () => {
  b.ctx.__rnd = graine(7);
  const n = 20000;
  const ok = js(`(() => { let k = 0; for(let i = 0; i < ${n}; i++) if(captureRoll(0.5, __rnd).caught) k++; return k; })()`);
  assert.ok(Math.abs(ok / n - 0.5) < 0.015, `taux ${ok / n}`);
});

test("XP : 20 × niveau + 14, ×1,5 avec l'Encens, ×1,6 contre un Alpha ; 32 × niveau pour monter", () => {
  assert.equal(js("xpGain({lvl:5}, false)"), 114);
  assert.equal(js("xpGain({lvl:5}, true)"), 171);
  assert.equal(js("xpGain({lvl:14, boss:true}, false)"), 470);
  assert.equal(js("xpNeed({lvl:7})"), 224);
});

test("applyXp : niveaux, évolution au niveau 9 puis 15, attaques apprises", () => {
  const r = JSON.parse(js(`(() => { const m = makeMon(LINES[0], 0, 8); m.hp = 1;
    const r = applyXp(m, 8*32 + 9*32 + 10*32);
    return JSON.stringify({r, lvl:m.lvl, si:m.si, xp:m.xp, moves:m.moves.length}); })()`));
  assert.equal(r.lvl, 11);
  assert.equal(r.si, 1);
  assert.equal(r.xp, 0);
  assert.equal(r.r.levels, 3);
  assert.equal(r.r.evolved.length, 1);
});

test("dégâts : jamais sous 1, et l'efficacité vient de la table EFF", () => {
  js(`globalThis.__f = makeMon(LINES.find(l => l.type === "Son"), 0, 1);
      globalThis.__p = makeMon(LINES.find(l => l.type === "Plante"), 0, 5);`);
  assert.equal(js(`damage(__f, {n:"x", t:"Son", p:0}, __p, () => 0).dmg`), 1);
  assert.equal(js(`damage(__f, {n:"x", t:"Son", p:40}, __p, () => 0.5).eff`), js(`EFF.Son.Plante`));
});

test("rollStatus : rien sur une cible K.O. ou déjà atteinte, ni sans tirage pour un type neutre", () => {
  let tirages = 0;
  b.ctx.__compte = () => { tirages++; return 0; };
  assert.equal(js(`rollStatus({hp:0, status:null}, "Son", __compte)`), null);
  assert.equal(js(`rollStatus({hp:5, status:{k:"assourdi"}}, "Son", __compte)`), null);
  assert.equal(js(`rollStatus({hp:5, status:null}, "Eau", __compte)`), null);
  assert.equal(tirages, 0);
  assert.equal(js(`rollStatus({hp:5, status:null}, "Son", __compte)`), "assourdi");
});

test("B4 : une évolution garde les bonus d'Alpha (PV ×1,6, attaque ×1,25)", () => {
  const r = JSON.parse(js(`(() => {
    const a = makeMon(LINES[1], 0, 14); a.alpha = true;
    a.maxhp = Math.round(a.maxhp * REGLAGES.alphaPv); a.hp = a.maxhp; a.atk = Math.round(a.atk * REGLAGES.alphaAttaque);
    evolve(a);
    const t = makeMon(LINES[1], 1, 14);
    return JSON.stringify({pv: a.maxhp, hp: a.hp, atk: a.atk, pvT: t.maxhp, atkT: t.atk}); })()`));
  assert.equal(r.pv, Math.round(r.pvT * 1.6));
  assert.equal(r.atk, Math.round(r.atkT * 1.25));
  assert.equal(r.hp, r.pv);
});

test("Q2 : le joueur s'arrête au niveau 100, les sauvages de l'infini montent avec la série sans plafond", () => {
  const r = JSON.parse(js(`(() => { const m = makeMon(LINES[0], 2, 99); applyXp(m, 1e7);
    const n = s => niveauInfini(s, 10, () => 0);
    return JSON.stringify({lvl: m.lvl, debut: n(0), serie20: n(20), serie200: n(200)}); })()`));
  assert.equal(r.lvl, 100);
  assert.equal(r.debut, 9);
  assert.equal(r.serie20, 18);
  assert.equal(r.serie200, 162);
});
