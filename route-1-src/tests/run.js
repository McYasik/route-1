// Lance tous les tests unitaires : node tests/run.js (depuis route-1-src).
// Code de sortie non nul au moindre échec, pour pouvoir l'enchaîner dans un script.
const fs = require("node:fs");
const path = require("node:path");
const {executer} = require("./outils.js");

(async () => {
  const fichiers = fs.readdirSync(__dirname).filter(f => f.endsWith(".test.js")).sort();
  let total = 0, echecs = 0;
  for(const f of fichiers){
    console.log(f);
    const r = await executer(path.join(__dirname, f));
    total += r.total; echecs += r.echecs;
  }
  console.log(`\n${total - echecs} / ${total} réussis` + (echecs ? `, ${echecs} échec(s)` : ""));
  process.exit(echecs ? 1 : 0);
})();
