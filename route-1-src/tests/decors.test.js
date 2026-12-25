// Décors (2026-12-23) : options « Fond » et « Console », fonds de combat par milieu, icônes de
// carte dessinées. Écrit avant le code : chaque choix a son image, sa règle de style, et un
// contraste lisible pour le texte posé sur la coque.
const fs = require("node:fs");
const path = require("node:path");
const {test, assert} = require("./outils.js");
const {charger} = require("./banc.js");

const SRC = path.join(__dirname, "..");
const lireSrc = f => fs.readFileSync(path.join(SRC, f), "utf8");
const existe = f => fs.existsSync(path.join(SRC, f));
const css = ["console.css", "battle.css", "map.css", "screens.css"].map(f => lireSrc("styles/" + f)).join("\n");
const B = charger();

// Contraste WCAG entre deux couleurs « #rrggbb ».
function luminance(hex){
  const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
const contraste = (a, b) => { const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

test("Fond : le fond de nuit actuel en premier, chaque autre fond a son image et sa règle", () => {
  const fonds = B.js("FONDS.map(f => ({id: f.id, couleur: f.couleur}))");
  assert.equal(fonds[0].id, "nuit");
  assert.equal(new Set(fonds.map(f => f.id)).size, fonds.length, "identifiants uniques");
  assert.ok(fonds.length >= 9, "le fond de nuit et les 8 fonds dessinés");
  for(const f of fonds){
    assert.match(f.couleur, /^#[0-9a-f]{6}$/i, f.id);
    if(f.id === "nuit") continue;
    assert.ok(existe("images/fond-page-" + f.id + ".png"), "image de " + f.id);
    assert.ok(css.includes('[data-fond="' + f.id + '"]'), "règle de style de " + f.id);
  }
});

test("Console : l'indigo actuel en premier, chaque couleur garde un texte lisible sur la coque", () => {
  const consoles = B.js("CONSOLES.map(c => ({id: c.id, c: c.c}))");
  assert.equal(consoles[0].id, "indigo");
  assert.equal(consoles[0].c.shell, "#1c2138", "l'indigo reprend les couleurs d'origine");
  assert.equal(new Set(consoles.map(c => c.id)).size, consoles.length);
  assert.ok(consoles.length >= 6, "quelques couleurs classiques");
  // Demandées par Yasik : l'orange (sa couleur préférée) et le marron.
  for(const id of ["orange", "marron"]) assert.ok(consoles.some(c => c.id === id), "console " + id);
  for(const {id, c} of consoles){
    for(const fond of [c.shell, c.shell2]){
      // Libellés des boutons du bas, bas de console : petits textes, 4,5:1 au moins.
      assert.ok(contraste(c.texte, fond) >= 4.5, id + " : texte " + contraste(c.texte, fond).toFixed(2));
      assert.ok(contraste(c.texte2, fond) >= 4.5, id + " : texte discret " + contraste(c.texte2, fond).toFixed(2));
    }
    assert.ok(contraste(c.toucheTexte, c.touche) >= 4.5, id + " : touches " + contraste(c.toucheTexte, c.touche).toFixed(2));
    // Chiffres du bas de console (série, rangée, campement) : en couleur, lisibles aussi.
    for(const k of ["chiffre", "chiffre2"]) for(const fond of [c.shell, c.shell2])
      assert.ok(contraste(c[k], fond) >= 4.5, id + " : " + k + " " + contraste(c[k], fond).toFixed(2));
    // Curseur (contour de focus) bien visible sur la coque : 3:1 au moins.
    assert.ok(contraste(c.focus, c.shell) >= 3, id + " : curseur " + contraste(c.focus, c.shell).toFixed(2));
  }
});

test("Texte : Normal puis Grand, le Grand agrandit tout l'écran d'un seul réglage", () => {
  assert.equal(B.js("TAILLES_TEXTE.map(t => t.id).join()"), "normal,grand");
  assert.ok(B.js("!!REGLAGES_JOUEUR.texte"), "réglé comme les autres options, par ◀ ▶");
  // Un seul levier : la hauteur de capitale de la police d'écran (font-size-adjust).
  assert.match(lireSrc("styles/console.css"), /html\[data-texte="grand"\][^{]*\{[^}]*font-size-adjust:cap-height/);
});

test("Console : la coque passe par des variables, plus de couleur d'indigo écrite en dur", () => {
  // Couleurs de l'indigo qui habillaient la coque, ses textes et ses touches.
  // Les valeurs par défaut des variables (:root) sont les seules à garder ces couleurs.
  const sansVariables = f => lireSrc(f).replace(/--[\w-]+:#[0-9a-f]{6};?/gi, "");
  const styles = sansVariables("styles/console.css") + sansVariables("styles/battle.css") + lireSrc("index.html");
  for(const dur of ["#7a83b8", "#c9cde8", "#232a4a", "#151a30", "#5a6188", "#9aa2d4", "#343c68", "#7ad07a", "#fffbe8; outline"]){
    assert.ok(!styles.includes(dur), dur);
  }
});

test("Combat : chaque milieu a son fond, la Lisière garde herbes puis forêt", () => {
  const r = JSON.parse(B.js(`JSON.stringify({
    debut: fondCombat("lisiere", 1, 15), fin: fondCombat("lisiere", 12, 15),
    milieux: MILIEUX.map(m => m.fond),
    gen: (() => { const id = idRouteGeneree(12345), d = routeDef(id); return [fondCombat(id, 1, 15), fondCombat(id, 12, 15), d.fonds]; })(),
    infini: [0, 5, 10, 49].map(s => fondInfini(s)),
  })`));
  assert.equal(r.debut, "lisiere-herbes");
  assert.equal(r.fin, "lisiere-foret");
  assert.equal(r.milieux.length, 10);
  assert.ok(r.milieux.every(Boolean), "chaque milieu nomme son fond");
  assert.equal(r.gen[0], r.gen[2].herbes);
  assert.equal(r.gen[1], r.gen[2].foret);
  assert.ok(r.infini.every(f => r.milieux.includes(f) || f.startsWith("lisiere-")), "l'infini parcourt les milieux");
  assert.notEqual(r.infini[0], r.infini[1], "le décor change au fil de la série");
  for(const f of [...r.milieux, "lisiere-herbes", "lisiere-foret"]){
    assert.ok(existe("images/fond-" + f + ".png"), "image " + f);
    assert.ok(css.includes('.arena[data-fond="' + f + '"]'), "règle " + f);
  }
});

test("Carte : chaque étape a son icône dessinée, plus de symbole de texte", () => {
  const kinds = B.js("JSON.stringify(ICO_CARTE)");
  const ico = JSON.parse(kinds);
  // Depuis D63, chaque nature renvoie à une icône du pack 1-Bit.
  const pack = JSON.parse(B.js("JSON.stringify(Object.keys(ICONES_1BIT))"));
  for(const k of ["start", "wild", "fierce", "event", "npc", "loot", "vigil", "guardian"]) assert.ok(pack.includes(ico[k]), k);
  assert.ok(!lireSrc("scripts/map.js").includes("ICONES[n.kind]"), "les cases n'affichent plus de symbole de texte");
});
