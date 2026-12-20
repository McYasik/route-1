// Petit utilitaire de test, sans dépendance : chaque fichier *.test.js déclare ses cas avec
// `test(nom, fn)` ; `run.js` les exécute dans l'ordre et compte les échecs.
const assert = require("node:assert/strict");

const cas = [];
function test(nom, fn){ cas.push({nom, fn}); }

async function executer(fichier){
  cas.length = 0;
  require(fichier);
  let echecs = 0;
  for(const {nom, fn} of cas){
    try{ await fn(); console.log("  ok   " + nom); }
    catch(e){ echecs++; console.log("  ÉCHEC " + nom + "\n       " + String(e.message).split("\n").join("\n       ")); }
  }
  return {total: cas.length, echecs};
}

// Générateur à graine (mulberry32) : les tests rejouent toujours le même tirage.
function graine(seed){
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

module.exports = {test, executer, graine, assert};
