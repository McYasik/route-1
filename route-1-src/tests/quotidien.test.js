// Quotidien sur une Route générée (2026-12-23) : chaque jour tire ses milieux de la graine du jour,
// comme les Routes suivantes, au lieu de toujours rejouer la Lisière. Écrit avant le code.
const {test, assert} = require("./outils.js");
const {charger} = require("./banc.js");
const B = charger();

test("Quotidien : une Route générée par jour, la même pour tous ce jour-là", () => {
  const id = B.js(`routeDuJour("2026-12-23")`);
  assert.ok(id.startsWith("gen-"), "Route générée [" + id + "]");
  assert.equal(B.js(`routeDuJour("2026-12-23")`), id, "même jour, même Route");
  assert.ok(B.js(`!!routeDef(routeDuJour("2026-12-23"))`), "la Route se relit depuis son identifiant");
  // Sur deux semaines, plusieurs environnements différents.
  const noms = new Set(B.js(`Array.from({length: 14}, (_, i) => routeDef(routeDuJour("2027-01-" + String(i + 1).padStart(2, "0"))).nom)`));
  assert.ok(noms.size >= 5, "les jours varient [" + [...noms].join(", ") + "]");
});
