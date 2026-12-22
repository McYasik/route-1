// Outils communs aux tests dans Chrome sans interface (e2e.mjs, vague2.e2e.mjs) : préambule de
// page, lancement de Chrome, session DevTools par le WebSocket natif de Node, attente, bilan.
import {spawn} from "node:child_process";
import {rmSync} from "node:fs";

// Avant tout script de la page : temps accéléré (attentes divisées par 10) et tirage fixé, pour
// une partie rapide et rejouable à l'identique.
// Chrome tourne muet (--mute-audio) : les sons du jeu ne sortent pas sur les haut-parleurs.
export const PREAMBULE = `(() => {
  window.ATTENTE_MAX = 4000;   // le robot n'appuie pas sur A : les moments qui l'attendent passent seuls
  const st = window.setTimeout;
  window.setTimeout = (f, ms, ...a) => st(f, (ms || 0) / 10, ...a);
  let a = 12345;
  Math.random = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
})();`;

export const pause = ms => new Promise(r => setTimeout(r, ms));
export const bilan = {echecs: 0};
export const verifier = (ok, texte) => { console.log((ok ? "  ok   " : "  ÉCHEC ") + texte); if(!ok) bilan.echecs++; };

export async function navigateur(PORT, PROFIL){
  rmSync(PROFIL, {recursive: true, force: true});
  const proc = spawn("google-chrome", ["--headless=new", "--mute-audio", `--remote-debugging-port=${PORT}`,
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

export async function session(url){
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
export async function attendre(s, expr, ms = 15000){
  for(let t = 0; t < ms; t += 50){ if(await s.js(expr)) return true; await pause(50); }
  return false;
}
