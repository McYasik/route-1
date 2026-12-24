// Banc d'essai : charge les scripts du jeu dans un contexte Node isolé, sans navigateur.
// L'affichage (DOM, sons, animations, attentes) est neutralisé ; les règles tournent pour de vrai.
// Les scripts sont lus dans l'ordre d'index.html, sauf main.js qui démarre l'interface.
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const {graine} = require("./outils.js");

const SRC = path.join(__dirname, "..");

// Élément factice : assez pour que le code de combat lise et écrive sans planter.
function element(){
  return {style:{}, dataset:{}, classList:{add(){}, remove(){}, toggle(){}}, firstElementChild:{style:{}},
    textContent:"", innerHTML:"", value:"", appendChild(){}, focus(){}, select(){}, addEventListener(){},
    getBoundingClientRect:() => ({left:0, top:0, width:10, height:10})};
}

// opts.stockage : un localStorage en mémoire (sauvegarde, réglages) ; sans lui, le jeu tourne
// sans sauvegarde, comme en navigation privée stricte.
function charger(opts = {}){
  const memoire = new Map();
  const localStorage = opts.stockage ? {getItem: k => memoire.has(k) ? memoire.get(k) : null,
    setItem: (k, v) => memoire.set(k, String(v)), removeItem: k => memoire.delete(k)} : undefined;
  const ctx = vm.createContext({
    localStorage,
    console,
    // Toute attente se résout aussitôt : sleep() et anim() passent par setTimeout.
    setTimeout: f => { f(); return 0; }, clearTimeout(){},
    requestAnimationFrame: f => f(1e9), performance: {now: () => 0},
    document: {querySelector: () => element(), querySelectorAll: () => [], createElement: () => element()},
    // Le banc n'appuie jamais sur A : les messages qui l'attendent passent aussitôt (D49).
    window: {ATTENTE_MAX: 1}, Image: function(){}, btoa: s => Buffer.from(s, "binary").toString("base64"),
    atob: s => Buffer.from(s, "base64").toString("binary"),
  });
  const html = fs.readFileSync(path.join(SRC, "index.html"), "utf8");
  const scripts = [...html.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]).filter(s => !s.endsWith("main.js"));
  for(const s of scripts) vm.runInContext(fs.readFileSync(path.join(SRC, s), "utf8"), ctx, {filename: s});
  // Affichage neutralisé. Les fonctions déclarées sont des propriétés globales : on les remplace.
  vm.runInContext(`muted = true;
    for(const f of ["refreshBars","drawFighter","burst","sparkles","floatText","setHolderStyle",
      "setActions","mainMenu","checkAch","toast","afterVictory","spawnPlayer","renderCamp",
      "renderQuestLine","maybeNpc","throwCapsule","capsuleDrop","gameOver"]) globalThis[f] = () => {};
    globalThis.say = async () => {}; globalThis.anim = async () => {};
    // Les scènes d'évolution attendent un clic : le banc vide la file sans les jouer.
    globalThis.jouerEvolutions = async () => { evolutionsEnAttente.length = 0; };
    globalThis.arenaPos = () => ({x:0, y:0});`, ctx);
  return {
    ctx,
    // Exécute du code dans le contexte du jeu (accès aux let/const globaux : team, enemy…).
    js: code => vm.runInContext(code, ctx),
    // Fixe le tirage : Math.random du jeu rejoue la graine donnée.
    tirage: seed => { ctx.__rnd = graine(seed); vm.runInContext("Math.random = () => __rnd();", ctx); },
  };
}

module.exports = {charger};
