// Icônes du pack 1-Bit de Kenney (CC0), choisies par Yasik le 2026-12-25 (D63). Écrit avant le code.
const {test, assert} = require("./outils.js");
const {charger} = require("./banc.js");
const fs = require("node:fs");
const path = require("node:path");
const SRC = path.join(__dirname, "..");

const NOMS = ["attaque", "equipe", "capsule", "potion", "rappel", "retour", "depart", "combat", "feroce",
  "evenement", "pnj", "coffre", "camp", "veillee", "gardien", "force", "garde", "charme", "encens",
  "assourdi", "poison", "gele", "paralyse"];

test("Chaque icône choisie existe, en 16 × 16 pixels", () => {
  const B = charger();
  for(const n of NOMS){
    const g = B.js(`ICONES_1BIT[${JSON.stringify(n)}]`);
    assert.ok(Array.isArray(g) && g.length === 16 && g.every(l => l.length === 16), n + " : 16 lignes de 16");
    assert.ok(g.join("").includes("X"), n + " : pas vide");
  }
});

test("ico1 dessine en vectoriel, à la couleur du texte, invisible des lecteurs d'écran", () => {
  const B = charger();
  const s = B.js(`ico1("attaque", 32)`);
  assert.ok(/^<svg[^>]*class="ico1"/.test(s), "un svg de classe ico1");
  assert.ok(s.includes('width="32"') && s.includes('viewBox="0 0 16 16"'), "taille demandée, grille de 16");
  assert.ok(s.includes("currentColor") && s.includes('aria-hidden="true"') && s.includes("crispEdges"), "couleur du texte, caché, net");
});

test("Plus aucune icône tirée des anciennes planches", () => {
  const B = charger();
  for(const n of ["capsule", "potion", "rappel", "force", "garde", "charme", "encens", "camp"])
    assert.ok(B.js(`ico(${JSON.stringify(n)})`).includes('class="ico1'), "ico(" + n + ") passe au pack 1-Bit");
  const css = fs.readdirSync(path.join(SRC, "styles")).map(f => fs.readFileSync(path.join(SRC, "styles", f), "utf8")).join("");
  assert.ok(!/icones(-carte)?\.png/.test(css), "les styles ne chargent plus icones.png ni icones-carte.png");
});

test("Crédits : Kenney, CC0", () => {
  const html = fs.readFileSync(path.join(SRC, "index.html"), "utf8");
  assert.ok(/id="v-credits"[\s\S]*Kenney[\s\S]*CC0[\s\S]*id="v-classement"/.test(html), "Kenney et CC0 dans les Crédits");
});
