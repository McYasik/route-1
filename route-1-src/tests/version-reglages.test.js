// Version affichée (point 0) et réglages dans la sauvegarde complète (point 1), 2026-12-24.
// Écrit avant le code.
const {test, assert} = require("./outils.js");
const {charger} = require("./banc.js");
const fs = require("node:fs");
const path = require("node:path");
const {execFileSync} = require("node:child_process");
const SRC = path.join(__dirname, "..");

test("Version : un seul numéro, dans package.json, recopié dans la page construite", () => {
  const v = JSON.parse(fs.readFileSync(path.join(SRC, "..", "package.json"), "utf8")).version;
  assert.ok(/^\d+\.\d+\.\d+$/.test(v || ""), "package.json porte une version x.y.z [" + v + "]");
  const html = fs.readFileSync(path.join(SRC, "index.html"), "utf8");
  assert.ok(/<span data-version>dev<\/span>/.test(html), "la source affiche « dev », sans numéro recopié à la main");
  assert.ok(/id="v-credits"[\s\S]*data-version[\s\S]*id="v-classement"/.test(html), "la version est dans les Crédits");
  execFileSync("node", ["build.js"], {cwd: SRC, stdio: "ignore"});
  const dist = fs.readFileSync(path.join(SRC, "dist", "route-1.html"), "utf8");
  assert.ok(dist.includes("<span data-version>" + v + "</span>"), "la page construite affiche " + v);
});

test("Sauvegarde complète : les réglages partent avec le code et reviennent à l'import", () => {
  const B = charger({stockage: true});
  B.js(`ecrire(CLE_CONSOLE, "orange"); ecrire(CLE_TEXTE, "grand"); ecrire(CLE_FOND, "aube"); ecrire(CLE_POLICE, "raster");`);
  const code = B.js(`codeComplet()`);
  B.js(`ecrire(CLE_CONSOLE, "noir"); ecrire(CLE_TEXTE, "normal"); ecrire(CLE_FOND, "nuit"); ecrire(CLE_POLICE, "early");`);
  assert.ok(B.js(`importer(${JSON.stringify(code)}).ok`), "le code s'importe");
  assert.equal(B.js(`[lire(CLE_CONSOLE), lire(CLE_TEXTE), lire(CLE_FOND), lire(CLE_POLICE)].join()`), "orange,grand,aube,raster");
});

test("Sauvegarde complète : un code sans réglages, ou avec un réglage inconnu, garde ceux du navigateur", () => {
  const B = charger({stockage: true});
  B.js(`ecrire(CLE_CONSOLE, "orange")`);
  const sans = B.js(`(() => { const d = lireCode(codeComplet()); delete d.reglages; return btoa(unescape(encodeURIComponent(JSON.stringify(d)))); })()`);
  const inconnu = B.js(`(() => { const d = lireCode(codeComplet()); d.reglages = {console: "licorne"}; return btoa(unescape(encodeURIComponent(JSON.stringify(d)))); })()`);
  assert.ok(B.js(`importer(${JSON.stringify(sans)}).ok`), "ancien code accepté");
  assert.equal(B.js(`lire(CLE_CONSOLE)`), "orange", "ancien code : réglage gardé");
  assert.ok(B.js(`importer(${JSON.stringify(inconnu)}).ok`), "code avec réglage inconnu accepté");
  assert.equal(B.js(`lire(CLE_CONSOLE)`), "orange", "réglage inconnu ignoré");
});
