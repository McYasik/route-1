// Refonte du combat (1.1.0, D62) : noms d'attaques courts et icône pour chaque type d'attaque.
// Écrit avant le code.
const {test, assert} = require("./outils.js");
const {charger} = require("./banc.js");

test("Attaques : noms courts, sans les anciens noms longs", () => {
  const B = charger();
  const noms = B.js(`[...new Set([...LINES.flatMap(l => l.moves), ...Object.values(LEARN).flat()].map(m => m.n))]`);
  for(const vieux of ["Coup de Coquille", "Coup de Nageoire", "Plaquage Gluant", "Ombre Sournoise"])
    assert.ok(!noms.includes(vieux), "plus de « " + vieux + " »");
  const longs = noms.filter(n => n.length > 13);
  assert.ok(!longs.length, "aucun nom de plus de 13 signes [" + longs + "]");
});

test("Icônes : chaque type d'attaque a la sienne, Normal compris", () => {
  const B = charger();
  const sans = B.js(`[...new Set([...LINES.flatMap(l => l.moves), ...Object.values(LEARN).flat()].map(m => m.t))].filter(t => !typeIco(t))`);
  assert.ok(!sans.length, "types d'attaque sans icône [" + sans + "]");
});
