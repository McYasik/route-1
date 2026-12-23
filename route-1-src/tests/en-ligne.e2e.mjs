// Test du jeu en ligne (D41), sans Netlify : un petit serveur local sur le port 8888 (celui de
// `netlify dev`, que le jeu reconnaît) sert dist/route-1.html et rejoue les fonctions /api/ avec
// le vrai code serveur (netlify/route1.mjs) sur un stockage en mémoire. Chrome sans interface.
// Lancement, depuis route-1-src, après node build.js : node tests/en-ligne.e2e.mjs
import {createServer} from "node:http";
import {readFileSync, rmSync} from "node:fs";
import {spawn} from "node:child_process";
import {fileURLToPath} from "node:url";
import path from "node:path";
import * as R from "../../netlify/route1.mjs";

const ICI = path.dirname(fileURLToPath(import.meta.url));
const HTML = readFileSync(path.join(ICI, "../dist/route-1.html"));
const PORT_CHROME = 9353, PROFIL = "/tmp/route1-enligne-profil";
const pause = ms => new Promise(r => setTimeout(r, ms));
let echecs = 0;
const verifier = (ok, texte) => { console.log((ok ? "  ok   " : "  ÉCHEC ") + texte); if(!ok) echecs++; };

// Faux Netlify Blobs, un par stockage, comme getStore().
function faux(){
  const m = new Map();
  return {m, async set(k, v){ m.set(k, v); }, async delete(k){ m.delete(k); },
    async list({prefix = ""} = {}){ return {blobs: [...m.keys()].filter(k => k.startsWith(prefix)).map(key => ({key}))}; }};
}
const mesures = faux(), classement = faux();
const corps = req => new Promise(ok => { let s = ""; req.on("data", d => s += d); req.on("end", () => ok(s)); });

const serveur = createServer(async (req, res) => {
  if(req.url === "/api/signal"){
    const champs = R.lireSignal(await corps(req), "");
    if(champs) await R.enregistrer(mesures, champs);
    res.writeHead(204).end();
  } else if(req.url === "/api/classement"){
    if(req.method === "POST"){
      const score = R.lireScore(await corps(req));
      if(!score){ res.writeHead(400).end(); return; }
      await R.ajouterScore(classement, score);
    }
    res.writeHead(200, {"Content-Type": "application/json"}).end(JSON.stringify(await R.classement(classement)));
  } else {
    res.writeHead(200, {"Content-Type": "text/html; charset=utf-8"}).end(HTML);
  }
}).listen(8888);

rmSync(PROFIL, {recursive: true, force: true});
const chrome = spawn("google-chrome", ["--headless=new", "--mute-audio", `--remote-debugging-port=${PORT_CHROME}`,
  "--window-size=480,900", `--user-data-dir=${PROFIL}`, "about:blank"], {stdio: "ignore"});
let url;
for(let i = 0; i < 50 && !url; i++){
  try{ url = (await (await fetch(`http://127.0.0.1:${PORT_CHROME}/json`)).json()).find(t => t.type === "page")?.webSocketDebuggerUrl; }
  catch{ /* Chrome démarre encore */ }
  await pause(100);
}
const ws = new WebSocket(url);
await new Promise(ok => ws.onopen = ok);
let n = 0; const attente = {}; const erreurs = [];
ws.onmessage = e => {
  const m = JSON.parse(e.data);
  if(m.id && attente[m.id]){ attente[m.id](m); delete attente[m.id]; }
  if(m.method === "Runtime.exceptionThrown") erreurs.push(m.params.exceptionDetails.exception?.description);
  if(m.method === "Log.entryAdded" && m.params.entry.level === "error") erreurs.push(m.params.entry.text);
};
const cdp = (method, params = {}) => new Promise(r => { attente[++n] = r; ws.send(JSON.stringify({id: n, method, params})); });
const js = async expr => (await cdp("Runtime.evaluate", {expression: expr, awaitPromise: true, returnByValue: true})).result?.result?.value;
const cles = (store, type) => [...store.m.keys()].filter(k => k.split("/")[1] === type);

try{
  await cdp("Runtime.enable"); await cdp("Log.enable"); await cdp("Page.enable");
  await cdp("Page.navigate", {url: "http://localhost:8888/"});
  await pause(2500);

  verifier(await js("EN_LIGNE") === true && cles(mesures, "visite").length === 1, "visite comptée au chargement, sans cookie");

  await js(`startGame(LINES[2]); 1`);
  await pause(400);
  verifier(cles(mesures, "partie").some(k => k.includes("/partie/route/2/")), "partie lancée : mode et lignée de départ");

  // Fin de Route gagnée : signal, puis initiales envoyées au classement en ligne.
  await js(`run.tempsJeu = 600000; endRoute("win"); 1`);   // 10 min de jeu réel (D44)
  await pause(400);
  verifier(cles(mesures, "route").some(k => /\/route\/gagnee\/15\/0\/\d+\/[0-9+]+\/15\//.test(k)), "Route gagnée : issue, rangée 15, palier, gardien, équipe, longueur");
  // Bilan d'abord : « Inscrire mes initiales » mène à la saisie.
  await js(`[...document.querySelectorAll(".view.on button")].find(b => b.textContent.startsWith("Inscrire"))?.click(); 1`);
  verifier(await js(`document.querySelector(".view.on").id`) === "v-nom", "un score entre au classement en ligne vide : initiales demandées");
  await js(`document.querySelector("#btn-nom-ok").click(); 1`);
  await pause(600);
  const c = await R.classement(classement);
  verifier(c.routes.length === 1 && c.routes[0].routes === 1, "score envoyé et accepté par le serveur");

  // Classement : en ligne par défaut, bascule vers ce navigateur.
  await js(`show("#v-title"); document.querySelector("#btn-classement").click(); 1`);
  await pause(600);
  const enLigne = await js(`document.querySelector("#cl-note").textContent.includes("en ligne") && document.querySelectorAll("#cl-routes li b").length === 1`);
  await js(`document.querySelector("#btn-cl-source").click(); 1`);
  const local = await js(`document.querySelector("#cl-note").textContent.includes("ce navigateur")`);
  verifier(enLigne && local, "classement en ligne affiché, bascule vers celui du navigateur");

  // Un faux score (Route en 10 s) est refusé par le serveur.
  const refus = await js(`fetch("/api/classement", {method:"POST", body: JSON.stringify({tableau:"routes", nom:"TRI", routes:1, temps:10000})}).then(r => r.status)`);
  verifier(refus === 400, "score invraisemblable refusé (400)");

  // Défaite en mode infini : signal de série.
  await js(`startInfini(LINES[0]); 1`);
  await pause(1500);
  await js(`streak = 3; gameOver(); 1`);
  await pause(400);
  verifier(cles(mesures, "infini").some(k => k.includes("/infini/3/")), "fin de partie infinie : série et équipe");

  const r = await R.resumer(mesures);
  verifier(r.visites.total === 1 && r.parties.route === 1 && r.routes.gagnees === 1 && r.infini.serieMax === 3, "résumé des statistiques cohérent");
  // Le refus provoqué plus haut laisse une ligne « 400 » dans la console : c'est attendu.
  const autres = erreurs.filter(e => !/status of 400/.test(e));
  verifier(autres.length === 0, "aucune autre erreur dans la console" + (autres.length ? " : " + autres.join(" | ") : ""));
} finally {
  chrome.kill();
  serveur.close();
}
console.log(echecs ? `\n${echecs} échec(s).` : "\nTout est passé.");
process.exit(echecs ? 1 : 0);
