// Test de bout en bout : joue de vraies parties dans Chrome sans interface (aucune fenêtre),
// piloté par le protocole DevTools avec le WebSocket natif de Node. Sans dépendance.
// Usage, depuis route-1-src : node tests/e2e.mjs   (construire dist/ avant : node build.js)
// Vérifie, en file:// (index.html) puis en tout-en-un (dist/route-1.html) :
// - une partie jouée jusqu'à la défaite ou 12 victoires, avec au moins un campement ;
// - le code de sauvegarde produit au campement se recharge ;
// - le code v1 de référence (fixtures/code-v1.txt) se charge ; un code invalide est refusé ;
// - aucune erreur dans la console.
import {spawn} from "node:child_process";
import {readFileSync, rmSync} from "node:fs";
import {fileURLToPath} from "node:url";
import path from "node:path";

const ICI = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(ICI, "..");
const PORT = 9340, PROFIL = "/tmp/route1-e2e-profil";
const CODE_V1 = readFileSync(path.join(ICI, "fixtures", "code-v1.txt"), "utf8").trim();

// Avant tout script de la page : temps accéléré (attentes divisées par 10) et tirage fixé, pour
// une partie rapide et rejouable à l'identique.
const PREAMBULE = `(() => {
  const st = window.setTimeout;
  window.setTimeout = (f, ms, ...a) => st(f, (ms || 0) / 10, ...a);
  let a = 12345;
  Math.random = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
})();`;

const pause = ms => new Promise(r => setTimeout(r, ms));
let echecs = 0;
const verifier = (ok, texte) => { console.log((ok ? "  ok   " : "  ÉCHEC ") + texte); if(!ok) echecs++; };

async function navigateur(){
  rmSync(PROFIL, {recursive: true, force: true});
  const proc = spawn("google-chrome", ["--headless=new", `--remote-debugging-port=${PORT}`,
    "--window-size=480,900", `--user-data-dir=${PROFIL}`, "--allow-file-access-from-files", "about:blank"],
    {stdio: "ignore"});
  for(let i = 0; i < 50; i++){
    try{ const l = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json();
      const p = l.find(t => t.type === "page"); if(p) return {proc, url: p.webSocketDebuggerUrl}; }
    catch{ /* Chrome démarre encore */ }
    await pause(100);
  }
  throw new Error("Chrome sans interface ne répond pas");
}

async function session(url){
  const ws = new WebSocket(url);
  await new Promise((ok, ko) => { ws.onopen = ok; ws.onerror = ko; });
  let n = 0; const attente = {}; const erreurs = [];
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if(m.id && attente[m.id]){ attente[m.id](m); delete attente[m.id]; }
    if(m.method === "Runtime.exceptionThrown") erreurs.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
    if(m.method === "Runtime.consoleAPICalled" && m.params.type === "error") erreurs.push(m.params.args.map(a => a.value ?? a.description).join(" "));
    if(m.method === "Log.entryAdded" && m.params.entry.level === "error") erreurs.push(m.params.entry.text + " " + (m.params.entry.url || ""));
  };
  const cdp = (method, params = {}) => new Promise(r => { attente[++n] = r; ws.send(JSON.stringify({id: n, method, params})); });
  const js = async expr => {
    const r = await cdp("Runtime.evaluate", {expression: expr, awaitPromise: true, returnByValue: true});
    if(r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description);
    return r.result?.result?.value;
  };
  await cdp("Runtime.enable"); await cdp("Log.enable"); await cdp("Page.enable");
  await cdp("Page.addScriptToEvaluateOnNewDocument", {source: PREAMBULE});
  return {ws, cdp, js, erreurs};
}

// Attend qu'une condition (expression JS) soit vraie dans la page.
async function attendre(s, expr, ms = 15000){
  for(let t = 0; t < ms; t += 50){ if(await s.js(expr)) return true; await pause(50); }
  return false;
}

// Joue une partie : stratégie simple mais complète (attaque, Potion, Rappel, capture, campement).
async function partie(s){
  const vue = () => s.js(`document.querySelector(".view.on")?.id`);
  await s.js(`document.querySelector("#btn-start").click()`);
  await attendre(s, `document.querySelectorAll("#pick-cards .card").length === 3`);
  await s.js(`document.querySelectorAll("#pick-cards .card")[1].click()`);
  let camps = 0, codeCamp = null;
  for(let i = 0; i < 4000; i++){
    const v = await vue();
    if(v === "v-over") break;
    if(v === "v-camp"){
      camps++;
      if(!codeCamp){
        await s.js(`document.querySelector("#btn-save").click()`);
        codeCamp = await s.js(`document.querySelector("#save-output").value`);
      }
      if(await s.js("streak") >= 12) break;
      await s.js(`document.querySelector("#btn-resume").click()`);
      await attendre(s, `document.querySelector(".view.on")?.id === "v-battle"`);
      continue;
    }
    // Un menu prêt : des boutons actifs et le jeu en attente du joueur.
    const etat = await s.js(`(() => {
      if(busy) return null;
      const b = [...document.querySelectorAll("#actions button")].filter(x => !x.disabled).map(x => x.textContent);
      return b.length ? {b, php: player().hp / player().maxhp, ehp: enemy ? enemy.hp / enemy.maxhp : 1,
        boss: !!(enemy && enemy.boss), kos: team.filter(m => m.hp <= 0).length, equipe: team.length} : null; })()`);
    if(!etat){ await pause(30); continue; }
    const cliquer = idx => s.js(`[...document.querySelectorAll("#actions button")].filter(x => !x.disabled)[${idx}].click()`);
    const trouver = mot => etat.b.findIndex(t => t.includes(mot));
    if(trouver("Retour") >= 0){                       // menu des attaques : la dernière apprise
      await cliquer(Math.max(0, trouver("Retour") - 1));
    }else if(trouver("Attaque") < 0){                 // choix de la créature à envoyer
      await cliquer(0);
    }else if(etat.php < 0.35 && trouver("Potion") >= 0){
      await cliquer(trouver("Potion"));
    }else if(etat.kos && trouver("Rappel") >= 0 && etat.php < 0.5){
      await cliquer(trouver("Rappel")); await pause(50);
      await s.js(`[...document.querySelectorAll("#actions button")].find(x => !x.disabled && !x.textContent.includes("Retour"))?.click()`);
    }else if(etat.ehp < 0.5 && !etat.boss && etat.equipe < 3 && trouver("Capsule") >= 0){
      await cliquer(trouver("Capsule"));
    }else{
      await cliquer(trouver("Attaque"));
    }
    await pause(20);
  }
  return {camps, codeCamp, victoires: await s.js("streak"), vue: await vue(), stats: await s.js("JSON.stringify(stats)")};
}

async function chargerCode(s, code){
  await s.js(`show("#v-title"); document.querySelector("#btn-load").click()`);
  await s.js(`document.querySelector("#load-input").value = ${JSON.stringify(code)}; document.querySelector("#btn-do-load").click()`);
  return {vue: await s.js(`document.querySelector(".view.on").id`), erreur: await s.js(`document.querySelector("#load-err").textContent`)};
}

const {proc, url} = await navigateur();
try{
  const s = await session(url);
  for(const [nom, fichier] of [["index.html (file://)", "index.html"], ["tout-en-un", "dist/route-1.html"]]){
    console.log(nom);
    s.erreurs.length = 0;
    await s.cdp("Page.navigate", {url: "file://" + path.join(SRC, fichier)});
    verifier(await attendre(s, `document.querySelectorAll("#pick-cards .card").length === 3`), "écran de choix construit");
    const r = await partie(s);
    const st = JSON.parse(r.stats);
    verifier(r.vue === "v-over" || r.victoires >= 12, `partie menée à son terme (${r.victoires} victoires, ${st.captures} captures, ${st.evolutions} évolutions, ${r.camps} campements)`);
    verifier(r.camps >= 1 && !!r.codeCamp, "campement atteint et code de sauvegarde produit");
    const camp = await chargerCode(s, r.codeCamp);
    verifier(camp.vue === "v-camp", "le code du campement se recharge");
    const v1 = await chargerCode(s, CODE_V1);
    verifier(v1.vue === "v-camp" && await s.js("team.length") > 0, "le code v1 de référence se charge");
    const faux = await chargerCode(s, "pas-un-code");
    verifier(faux.vue === "v-load" && faux.erreur.length > 0, "un code invalide est refusé avec un message");
    verifier(s.erreurs.length === 0, "aucune erreur dans la console" + (s.erreurs.length ? " : " + s.erreurs.slice(0, 5).join(" | ") : ""));
  }
  s.ws.close();
}finally{
  proc.kill();
}
console.log(echecs ? `\n${echecs} échec(s)` : "\nTout est passé.");
process.exit(echecs ? 1 : 0);
