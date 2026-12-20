// Affiche une carte en texte pour la juger à l'œil : node tests/voir-route.js [graine]
// Lecture de bas en haut, comme à l'écran : départ en bas, gardien en haut. Sous chaque rangée,
// les sentiers vers la rangée du dessus (colonne de départ → colonnes d'arrivée).
const {chargerCarte} = require("./carte.js");

const C = chargerCarte();
const graine = Number(process.argv[2] ?? Math.floor(Math.random() * 2 ** 32)) >>> 0;
const map = C.genRoute("lisiere", graine, C.ROUTE_GEN);
const PNJ = ["Marcel", "Hortense", "Lou"];

function etiquette(n){
  const type = n.line !== undefined ? C.LINES[n.line].type : "";
  switch(n.kind){
    case "start":    return "DÉPART";
    case "wild":     return `${type} N.${n.lvl}`;
    case "fierce":   return `FÉROCE ${type} N.${n.lvl}`;
    case "event":    return `? ${C.EVENTS[n.event].nom}`;
    case "npc":      return PNJ[n.npc];
    case "loot":     return "Coffre";
    case "camp":     return "Campement";
    case "vigil":    return "VEILLÉE";
    case "guardian": return `${C.LINES[n.line].stages[2].name} ALPHA N.${n.lvl}`;
  }
}

const L = 24;
console.log(`Graine ${graine}${map.fallback ? " (carte de secours)" : ""} : ${C.allPaths(map).length} chemins\n`);
for(let r = 10; r >= 0; r--){
  const ligne = map.rows[r].map(n => etiquette(n).padEnd(L).slice(0, L)).join("");
  console.log(String(r).padStart(2) + "  " + ligne);
  if(r > 0){
    const sentiers = map.rows[r - 1].map(n => `${n.col}→${n.next.map(id => C.nodeById(map, id).col).join(",")}`);
    console.log("    " + " ".repeat(2) + sentiers.join("   "));
  }
}
