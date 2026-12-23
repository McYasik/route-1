// Charge le moteur de carte seul (données, graine, génération) dans un contexte Node isolé.
// Partagé par route.test.js, voir-route.js et, plus tard, la simulation.
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function chargerCarte(){
  const ctx = vm.createContext({console});
  for(const s of ["reglages.js", "data.js", "rules.js", "rng.js", "routes-data.js", "route.js"])
    vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "scripts", s), "utf8"), ctx, {filename:s});
  // Les const globales ne sont pas des propriétés du contexte : on les expose explicitement.
  return vm.runInContext(`({LINES, EVENTS, ROUTES, ROUTE_GEN, FAMILLES, EVO_AT, genRoute, allPaths, routeDef, idRouteGeneree,
    descendants, reachable, nodeById, questFeasible, routeViolations, makeRng})`, ctx);
}

module.exports = {chargerCarte};
