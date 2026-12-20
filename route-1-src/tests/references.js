// Relève les valeurs de référence des règles dans fixtures/regles.json.
// À lancer une seule fois, sur le code d'avant l'extraction : node tests/references.js
// Les relancer après coup effacerait la preuve que l'extraction n'a rien changé.
const fs = require("node:fs");
const path = require("node:path");
const {charger} = require("./banc.js");
const {jouer} = require("./scenarios.js");

(async () => {
  const r = await jouer(charger());
  fs.writeFileSync(path.join(__dirname, "fixtures", "regles.json"), JSON.stringify(r) + "\n");
  console.log(Object.entries(r).map(([k, v]) => k + " : " + v.length).join(" · "));
})();
