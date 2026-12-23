// Illusion de console (vague 2, Q8) : aucun emoji en couleur dans le jeu. Les symboles de texte
// (▲ ◉ ⚔ ✚…) restent : ils prennent la couleur de l'encre, comme sur l'écran d'une console.
const fs = require("node:fs");
const path = require("node:path");
const {test, assert} = require("./outils.js");

const SRC = path.join(__dirname, "..");
const fichiers = ["index.html", ...fs.readdirSync(path.join(SRC, "scripts")).filter(f => f.endsWith(".js")).map(f => "scripts/" + f)];

// Caractères affichés en emoji couleur par défaut (propriété Unicode Emoji_Presentation) : tout le
// plan des pictogrammes, et ceux du plan de base qui l'ont.
const EMOJI = /[\u{1F000}-\u{1FAFF}\u231A\u231B\u23E9-\u23EC\u23F0\u23F3\u25FD\u25FE\u2614\u2615\u2648-\u2653\u267F\u2693\u26A1\u26AA\u26AB\u26BD\u26BE\u26C4\u26C5\u26CE\u26D4\u26EA\u26F2\u26F3\u26F5\u26FA\u26FD\u2705\u270A\u270B\u2728\u274C\u274E\u2753-\u2755\u2757\u2795-\u2797\u27B0\u27BF\u2B1B\u2B1C\u2B50\u2B55]/u;

test("aucun emoji en couleur dans la page ni dans les scripts", () => {
  const trouves = [];
  for(const f of fichiers){
    fs.readFileSync(path.join(SRC, f), "utf8").split("\n").forEach((ligne, i) => {
      const m = ligne.match(EMOJI);
      if(m) trouves.push(`${f}:${i + 1} ${m[0]}`);
    });
  }
  assert.deepEqual(trouves, []);
});

test("pas de bouton natif « Choisir un fichier » visible", () => {
  const html = fs.readFileSync(path.join(SRC, "index.html"), "utf8");
  const champs = [...html.matchAll(/<input[^>]*type="file"[^>]*>/g)].map(m => m[0]);
  assert.ok(champs.length > 0, "le champ de fichier existe toujours");
  // Le champ natif est masqué ; un bouton du jeu l'ouvre.
  for(const c of champs) assert.ok(/\bhidden\b|class="[^"]*visuellement-cache/.test(c), c);
});
