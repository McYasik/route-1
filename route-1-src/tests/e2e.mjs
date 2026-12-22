// Test de bout en bout : joue de vraies parties dans Chrome sans interface (aucune fenêtre),
// piloté par le protocole DevTools avec le WebSocket natif de Node. Sans dépendance.
// Usage, depuis route-1-src : node tests/e2e.mjs   (construire dist/ avant : node build.js)
// Vérifie, en file:// (index.html) puis en tout-en-un (dist/route-1.html) :
// - une Route jouée jusqu'au gardien ou à la défaite, puis 3 combats dans l'Au-delà ;
// - le code v2 du campement redonne la Route et la position ; les codes invalides sont refusés
//   sans toucher à la partie ; le code v1 de référence (fixtures/code-v1.txt) se charge ;
// - double clic, défaite et reprise d'entraînement, clavier seul ;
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
// Chrome tourne muet (--mute-audio) : les sons du jeu ne sortent pas sur les haut-parleurs.
const PREAMBULE = `(() => {
  window.ATTENTE_MAX = 4000;   // le robot n'appuie pas sur A : les moments qui l'attendent passent seuls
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

// Un tour de combat : stratégie simple mais complète (attaque, Potion, Rappel, capture).
// Renvoie false si aucun menu n'est prêt.
async function tourDeCombat(s){
  const etat = await s.js(`(() => {
    if(busy) return null;
    const b = [...document.querySelectorAll("#actions button")].filter(x => !x.disabled).map(x => x.textContent);
    return b.length ? {b, php: player().hp / player().maxhp, ehp: enemy ? enemy.hp / enemy.maxhp : 1,
      boss: !!(enemy && enemy.boss), kos: team.filter(m => m.hp <= 0).length, equipe: team.length} : null; })()`);
  if(!etat) return false;
  const cliquer = idx => s.js(`[...document.querySelectorAll("#actions button")].filter(x => !x.disabled)[${idx}].click()`);
  const trouver = mot => etat.b.findIndex(t => t.includes(mot));
  if(trouver("Retour") >= 0){                       // menu des attaques : la plus forte contre ce type
    await cliquer(await s.js(`(() => { const p = player();
      const v = p.moves.map((_, i) => moveOf(p, i)).map(m => effMult(m.t, enemy.line.type) * m.p);
      return v.indexOf(Math.max(...v)); })()`));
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
  return true;
}

// Choix sur la carte : un campement si l'équipe est usée, un combat sauvage si elle est en forme
// (l'XP fait la différence devant le gardien), jamais de féroce si elle est un peu usée.
const CHOIX_CARTE = `(() => {
  const libres = [...document.querySelectorAll("#map .map-node.s-atteignable")];
  const forme = team.reduce((a, m) => a + Math.max(0, m.hp), 0) / team.reduce((a, m) => a + m.maxhp, 0);
  const nature = b => nodeById(routeMap, b.dataset.id).kind;
  // Carte cachée (D29) : le robot ne voit que la nature, comme le joueur.
  const sur = b => nature(b) === "wild";
  const b = (forme < 0.5 && libres.find(x => nature(x) === "camp"))
    || (forme >= 0.6 && libres.find(sur))
    || (forme < 0.7 && libres.find(x => nature(x) !== "fierce")) || libres[0];
  b.click();
  return nature(b);
})()`;

// Joue une Route complète. Note les étapes vues, produit un code au premier campement.
async function route(s){
  const vue = () => s.js(`document.querySelector(".view.on")?.id`);
  await s.js(`oublierPartie(); document.querySelector("#btn-start").click()`);
  await attendre(s, `document.querySelectorAll("#pick-cards .card").length === 3`);
  await s.js(`document.querySelectorAll("#pick-cards .card")[1].click()`);
  // Compagnon renforcé : ce test vérifie l'enchaînement jusqu'au bout (gardien, bilan, Au-delà),
  // pas l'équilibrage, qui relève de la simulation (lot 3).
  await s.js(`team[0] = makeMon(team[0].line, 2, 30)`);
  const natures = [];
  let codeCamp = null, posCamp = null, entrainement = null;
  for(let i = 0; i < 6000; i++){
    const v = await vue();
    if(v === "v-over" || v === "v-route-end"){
      // Bilan d'abord, initiales ensuite : « Inscrire mes initiales » mène à la saisie, validée
      // telle quelle, puis revient au bilan complet.
      if(await s.js(`(() => { const b = [...document.querySelectorAll(".view.on button")].find(x => x.textContent.startsWith("Inscrire")); if(b) b.click(); return !!b; })()`)){
        await s.js(`document.querySelector("#btn-nom-ok").click()`); await pause(30);
      }
      break;
    }
    // D37 : record → initiales, validées telles quelles.
    if(v === "v-nom"){ await s.js(`document.querySelector("#btn-nom-ok").click()`); await pause(30); continue; }
    if(v === "v-map"){ if(!(await s.js("busy"))) natures.push(await s.js(CHOIX_CARTE)); await pause(30); continue; }
    if(v === "v-event"){ await s.js(`document.querySelector("#event-box button").click()`); await pause(30); continue; }
    if(v === "v-camp"){
      // D26 : entraînement au premier campement (pas à la Veillée) qui en propose un.
      if(!entrainement && await s.js(`peutEntrainer() && !dejaEntraine()`)){
        // D47 : sans Potion, une séance par campement.
        entrainement = await s.js(`(() => { const m = team[0], p = potions, a = [m.lvl, m.xp, m.si];
          [...document.querySelectorAll("#camp-team button")].find(b => b.textContent.includes("Entraîner")).click();
          const encore = [...document.querySelectorAll("#camp-team [data-geste=entrainer]")].every(b => b.disabled);
          return potions === p && encore && (m.lvl > a[0] || m.xp > a[1] || m.si > a[2]) && document.querySelector("#camp-msg").textContent.includes("XP"); })()`);
      }
      if(!codeCamp){
        await s.js(`document.querySelector("#btn-save").click()`);
        codeCamp = await s.js(`saveCode()`);
        posCamp = await s.js("run.pos");
      }
      await s.js(`document.querySelector("#btn-resume").click()`);
      await pause(30);
      continue;
    }
    if(!(await tourDeCombat(s))) await pause(30); else await pause(20);
  }
  return {vue: await vue(), natures, codeCamp, posCamp, entrainement, chemin: await s.js("run.path.length"), sortie: await s.js("run.log.outcome")};
}

async function chargerCode(s, code){
  await s.js(`show("#v-title"); document.querySelector("#btn-load").click()`);
  await s.js(`document.querySelector("#load-input").value = ${JSON.stringify(code)}; document.querySelector("#btn-do-load").click();
    if(!document.querySelector("#confirm").hidden) document.querySelector("#confirm-oui").click()`);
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
    await s.js(`show("#v-title")`);
    const r = await route(s);
    verifier(r.vue === "v-route-end" || r.vue === "v-over",
      `Route menée à son terme : ${r.sortie === "defeat" ? "défaite" : "victoire"}, ${r.chemin - 1} étapes (${r.natures.join(", ")})` + (r.vue === "v-route-end" || r.vue === "v-over" ? "" : " [bloqué sur " + r.vue + " : " + await s.js(`document.querySelector(".view.on").innerText.slice(0, 160) + " | busy " + busy + " | scène " + !document.querySelector("#scene").hidden + " | confirm " + !document.querySelector("#confirm").hidden`) + "]"));
    verifier(r.sortie !== "defeat" || r.chemin >= 2, "la défaite arrive en chemin, pas au départ");

    if(r.entrainement !== null) verifier(r.entrainement, "campement : une séance d'entraînement, sans Potion, pour une seule créature");
    if(r.vue === "v-route-end"){
      // D26 : réserve d'XP, donnée par parts, le reste partagé en partant.
      const res = await s.js(`(() => { const r0 = run.reserve, part = run.part, m = team[0], x = [m.lvl, m.xp];
        document.querySelector("#end-team button").click();
        return r0 > 0 && run.reserve === r0 - Math.min(part, r0) && (m.lvl > x[0] || m.xp > x[1])
          && document.querySelector("#end-msg").textContent.includes("XP"); })()`);
      verifier(res, "fin de Route : la réserve d'XP se donne par parts à une créature");
      // L'Au-delà : 3 combats avec l'équipe, sans les bonus durables.
      // Une partie infinie d'un passage précédent (même stockage) fait demander confirmation (D38).
      await s.js(`(() => { run.routeBuffs.force = true; document.querySelector("#btn-beyond").click();
        if(!document.querySelector("#confirm").hidden) document.querySelector("#confirm-oui").click(); })()`);
      // Le reste de la réserve est partagé en partant : une évolution peut jouer sa scène, qui attend
      // « Continuer » avant le passage au mode infini.
      for(let k = 0; k < 200 && await s.js(`run.mode`) !== "infini"; k++){
        await s.js(`(() => { const ok = document.querySelector("#scene-ok"); if(!document.querySelector("#scene").hidden && !ok.hidden) ok.click(); })()`);
        await pause(30);
      }
      let tours = 0;
      while(tours++ < 3000 && await s.js("streak") < 3 && await s.js(`document.querySelector(".view.on").id`) === "v-battle"){
        if(!(await tourDeCombat(s))) await pause(30); else await pause(20);
      }
      // Un bonus temporaire de Force (butin) peut rester actif : seul le durable doit s'éteindre.
      verifier(await s.js("!(run.reserve > 0)"), "en partant, le reste de la réserve est partagé");
      verifier(await s.js(`run.mode === "infini" && !run.routeBuffs.force && buffActive("force") === (buffs.force > 0)`), "Au-delà : mode infini, bonus durables éteints" + (await s.js(`run.mode`) === "infini" ? "" : " [" + await s.js(`JSON.stringify({mode: run.mode, vue: document.querySelector(".view.on").id, confirm: !document.querySelector("#confirm").hidden, txt: document.querySelector("#confirm-txt").textContent, busy, reserve: run.reserve})`) + "]"));
      // Une défaite passe par les initiales (v-nom) avant l'écran de fin : les combats ont bien été joués.
      verifier(await s.js("streak") >= 3 || ["v-over", "v-nom"].includes(await s.js(`document.querySelector(".view.on").id`)), "Au-delà : 3 combats joués");
    }

    // Code v2 pris au campement : même carte, même position, même équipe.
    if(r.codeCamp){
      const c = await chargerCode(s, r.codeCamp);
      verifier(c.vue === "v-camp" && await s.js("run.mode") === "route" && await s.js("run.pos") === r.posCamp,
        "le code v2 du campement redonne la Route et la position");
      await s.js(`document.querySelector("#btn-resume").click()`);
      verifier(await attendre(s, `document.querySelector(".view.on").id === "v-map"`) &&
        await s.js(`run.path.includes(${JSON.stringify(r.posCamp)}) && reachable(run, routeMap).length > 0`),
        "en quittant le campement rechargé, la carte reprend après lui");
    }else verifier(false, "un campement ou la Veillée a produit un code");

    // Codes invalides sans effet sur la Route en cours.
    const avant = await s.js("JSON.stringify([run.seed, run.pos, run.path, team.length])");
    for(const faux of ["pas-un-code", btoa('{"v":9,"team":[]}'), btoa('{"v":2,"team":[{"l":99,"si":0,"lvl":5}]}')]){
      const f = await chargerCode(s, faux);
      verifier(f.vue === "v-load" && f.erreur.length > 0, "code invalide refusé : « " + f.erreur + " »");
    }
    verifier(await s.js("JSON.stringify([run.seed, run.pos, run.path, team.length])") === avant, "la Route en cours n'a pas changé");

    // Double clic sur une case : une seule étape jouée (sur une Route neuve).
    await s.js(`oublierPartie(); document.querySelector("#btn-start").click(); document.querySelectorAll("#pick-cards .card")[0].click()`);
    await attendre(s, `document.querySelector(".view.on").id === "v-map"`);
    const d = await s.js(`(() => { const b = document.querySelector("#map .s-atteignable"); const n = run.path.length;
      b.click(); b.click(); return run.phase === "node" && run.path.length === n; })()`);
    verifier(d, "double clic : une seule étape ouverte");

    // Défaite, puis reprise d'entraînement au dernier campement.
    await attendre(s, `!busy || document.querySelector(".view.on").id !== "v-battle"`, 4000);
    await s.js(`(() => { run.phase = "node"; team.forEach(m => m.hp = 0); gameOver(); })()`);
    verifier(await s.js(`document.querySelector(".view.on").id === "v-over" && run.log.outcome === "defeat"`), "défaite : la Route se termine");
    // Le dernier campement de cette Route neuve est celui de la Route jouée plus haut, s'il y en a eu un.
    if(r.codeCamp) await s.js(`campSnapshot = ${JSON.stringify(r.codeCamp)}; gameOver()`);
    if(await s.js(`getComputedStyle(document.querySelector("#btn-lastcamp")).display !== "none"`)){
      await s.js(`document.querySelector("#btn-lastcamp").click()`);
      verifier(await s.js(`document.querySelector(".view.on").id === "v-camp" && run.practice === true`), "reprise d'entraînement au dernier campement");
    }

    // Clavier seul : Entrée sur la première case atteignable ouvre l'étape.
    await s.js(`oublierPartie(); document.querySelector("#btn-start").click(); document.querySelectorAll("#pick-cards .card")[0].click()`);
    await attendre(s, `document.activeElement?.classList.contains("s-atteignable")`);
    await pause(350);                           // verrou de A après le combat précédent (D42)
    await s.cdp("Input.dispatchKeyEvent", {type:"keyDown", key:"Enter", code:"Enter", windowsVirtualKeyCode:13, text:"\r"});
    await s.cdp("Input.dispatchKeyEvent", {type:"keyUp", key:"Enter", code:"Enter", windowsVirtualKeyCode:13});
    verifier(await attendre(s, `run.phase === "node"`, 3000), "au clavier : Entrée ouvre l'étape qui a le focus");

    // Carte cachée, écran fixe et panneaux (D28 à D30), sur une Route neuve.
    await s.js(`oublierPartie(); document.querySelector("#btn-start").click(); document.querySelectorAll("#pick-cards .card")[0].click()`);
    await attendre(s, `document.querySelector(".view.on").id === "v-map"`);
    const cache = await s.js(`(() => {
      const types = LINES.map(l => l.type), noms = Object.values(EVENTS).map(e => e.nom);
      return [...document.querySelectorAll("#map .map-node:not(.k-guardian)")].every(b => {
        const t = b.textContent + " " + b.getAttribute("aria-label");
        return !types.some(x => t.includes(x)) && !noms.some(x => t.includes(x)) && !/N\.\d/.test(t); });
    })()`);
    verifier(cache, "carte cachée : les cases ne montrent que leur nature, ni type, ni niveau, ni événement");
    verifier(await s.js(`routeMap.rows.flat().every(n => n.next.length < 2 ||
      nodeById(routeMap, n.next[0]).kind !== nodeById(routeMap, n.next[1]).kind)`), "deux sentiers sœurs n'ont jamais la même nature");
    const fixe = await s.js(`(() => { const h0 = document.querySelector(".screen").offsetHeight, m = document.querySelector("#map").offsetHeight;
      document.querySelector("#map-up").click(); document.querySelector("#map-up").click(); document.querySelector("#map-up").click();
      const ok = mapVue === vueMax() && document.querySelector("#map-up").disabled && document.querySelector(".screen").offsetHeight === h0;
      document.activeElement.blur(); document.querySelector("#map .s-atteignable").focus();
      return ok && mapVue <= rowOf(run.pos) + 1 && m === 248; })()`);
    verifier(fixe, "écran fixe : les flèches changent de page jusqu'au gardien, le focus ramène la page de la case");
    const panneau = await s.js(`(() => { const b = document.querySelector("#map-team-btn"); b.focus(); b.click();
      const ouvert = !document.querySelector("#map-over").hidden && document.querySelector("#map-stage").inert
        && document.activeElement.id === "map-over-title";
      document.querySelector("#map-over").dispatchEvent(new KeyboardEvent("keydown", {key:"Escape", bubbles:true}));
      return ouvert && document.querySelector("#map-over").hidden && document.activeElement === b; })()`);
    verifier(panneau, "panneau Équipe : s'ouvre au focus, Échap le ferme et rend le focus au bouton");

    // D26 : entraînement au campement de la rangée 5 (la carte en a toujours un), pas à la Veillée.
    const camp = await s.js(`(() => {
      const c = routeMap.rows[5].find(n => n.kind === "camp");
      run.pos = c.id; run.path.push(c.id); run.phase = "node"; potions = 2;
      enterCamp("camp");
      const m = team[0], a = [m.lvl, m.xp, m.si];
      const b = [...document.querySelectorAll("#camp-team button")].find(x => x.textContent.includes("Entraîner"));
      b.click();
      const ok = potions === 2 && (m.lvl > a[0] || m.xp > a[1] || m.si > a[2]) && document.querySelector("#camp-msg").textContent.includes("+"+Math.round(a[0]*16)+" XP");
      run.pos = "r9c0"; enterCamp("vigil");
      return ok && ![...document.querySelectorAll("#camp-team button")].some(x => x.textContent.includes("Entraîner")); })()`);
    verifier(camp, "campement : entraînement sans Potion, un demi-niveau ; aucun entraînement à la Veillée");

    // D33 : une partie au clavier seul, touches de console, et une console de taille fixe (D30).
    const T = {ArrowUp:38, ArrowDown:40, ArrowLeft:37, ArrowRight:39, Enter:13, Escape:27, z:90, x:88};
    const appui = async k => {
      const p = {key:k, code:k.length === 1 ? "Key" + k.toUpperCase() : k, windowsVirtualKeyCode:T[k]};
      await s.cdp("Input.dispatchKeyEvent", {type:"keyDown", ...p, ...(k === "Enter" ? {text:"\r"} : k.length === 1 ? {text:k} : {})});
      await s.cdp("Input.dispatchKeyEvent", {type:"keyUp", ...p});
      await pause(60);
    };
    const vueOn = () => s.js(`document.querySelector(".view.on").id`);
    const hauteur = () => s.js(`document.querySelector(".console").offsetHeight`);
    await s.js(`oublierPartie(); show("#v-title")`);
    await pause(350);                           // verrou de A : le test précédent sortait d'un combat
    const hTitre = await hauteur();
    await appui("z");                           // A : le curseur est déjà sur « Nouvelle » (D42)
    const pick = await vueOn() === "v-pick";
    const avantTrio = await s.js(`trio.map(l => l.type).join()`);
    await appui("ArrowDown"); await appui("ArrowDown");
    const surReroll = await s.js(`document.activeElement.id`);
    if(surReroll === "btn-reroll") await appui("z");
    const trioChange = await s.js(`trio.map(l => l.type).join()`) !== avantTrio;
    await appui("x");                           // B : retour au titre
    const retourTitre = await vueOn() === "v-title";
    await s.js(`oublierPartie(); majTitre()`);
    await appui("z");                           // revient au choix
    await appui("ArrowRight"); await appui("z"); // un compagnon
    const carte = await attendre(s, `document.querySelector(".view.on").id === "v-map"`, 3000);
    const hCarte = await hauteur();
    await appui("Escape");                      // B sur la carte : rien ne se passe
    const avantA = await s.js(`document.activeElement.className + " " + document.querySelector(".view.on").id + " " + run.phase`);
    await appui("z");                           // A : l'étape qui a le curseur
    const etape = await attendre(s, `run.phase === "node"`, 3000);
    let hCombat = hCarte;
    if(await s.js(`run.path.length && nodeById(routeMap, run.pos).kind`) === "wild"){
      // Attendre le vrai menu du combat : le curseur s'y pose quand l'apparition est finie.
      await attendre(s, `document.querySelector(".view.on").id === "v-battle" && !busy && document.activeElement.closest("#actions")`, 8000);
      hCombat = await hauteur();
      await pause(350);                         // verrou de A à l'arrivée de l'adversaire (D42)
      const avantAtq = await s.js(`document.activeElement.textContent + " busy=" + busy`);
      await appui("z");                         // Attaque
      const sousMenu = await s.js(`[...document.querySelectorAll("#actions button")].some(b => /Retour/.test(b.textContent))`);
      await appui("x");                         // B : retour au menu
      verifier(sousMenu && await s.js(`[...document.querySelectorAll("#actions button")].some(b => /Attaque/.test(b.textContent))`),
        "combat au clavier : A ouvre les attaques, B revient au menu [" + avantAtq + "]");
    }
    verifier(pick && trioChange && retourTitre, "clavier : A valide, « Autre trio » change le trio, B revient au titre");
    verifier(carte && etape, "clavier : choix du compagnon aux flèches, étape ouverte avec A" + (carte && etape ? "" : " [" + avantA + "]"));
    verifier(hTitre === hCarte && hCarte === hCombat, `console de taille fixe : titre ${hTitre}, carte ${hCarte}, combat ${hCombat} px`);

    // D35 : Route suivante un palier plus dure, mode infini depuis le titre, sac au campement.
    const suite = await s.js(`(() => {
      startGame(LINES[1]); const g0 = routeMap.guardian.lvl, w0 = routeMap.rows[1].find(n => n.lvl)?.lvl;
      run.log.outcome = "win"; nextRoute();
      const ok = run.palier === 1 && routeMap.guardian.lvl === g0 + 6 && team[0].line === LINES[1]
        && routeMap.rows.flat().filter(n => n.lvl && n.kind !== "guardian").every(n => n.lvl >= 6)
        && document.querySelector(".view.on").id === "v-map";
      const c = routeMap.rows[5].find(n => n.kind === "camp"); run.pos = c.id; potions = 4; enterCamp("camp");
      return ok && document.querySelector("#camp-bag").textContent.includes("Potions 4/5")
        && document.querySelector("#camp-title-btn").hidden; })()`);
    verifier(suite, "Route suivante : même équipe, niveaux +6 ; le sac (Potions) se lit au campement");
    await s.js(`oublierPartie(); show("#v-title"); document.querySelector("#btn-infini").click(); document.querySelector("#pick-cards .card").click()`);
    const infini = await attendre(s, `run.mode === "infini" && enemy && !busy`, 8000);
    verifier(infini && await s.js(`document.querySelector(".view.on").id === "v-battle" && enemy.lvl >= player().lvl - 1`),
      "mode infini depuis le titre : combat direct, adversaire à la hauteur");
    await s.js(`enterCamp()`);
    verifier(await s.js(`!document.querySelector("#camp-title-btn").hidden`), "mode infini : le campement propose le menu titre");

    // D36 : Potion et Rappel hors combat, à la Veillée et dans le panneau Équipe de la carte.
    const soins = await s.js(`(() => {
      startGame(LINES[0]); team.push(makeMon(LINES[2], 0, 5));
      team[0].hp = 10; team[1].hp = 0; potions = 2; rappels = 1;
      run.pos = "r9c0"; enterCamp("vigil");
      const veillee = team[0].hp > 10 || potions === 2;   // la Veillée soigne déjà la moitié
      team[0].hp = 10; team[1].hp = 0;
      renderCamp();
      const bP = document.querySelector("#v-camp [aria-label^='Donner une Potion']"); bP.click();
      const okP = team[0].hp === 10 + Math.round(team[0].maxhp*0.6) && potions === 1 && /récupère/.test(document.querySelector("#camp-msg").textContent);
      const bR = document.querySelector("#v-camp [aria-label^='Utiliser un Rappel']"); bR.click();
      const okR = team[1].hp === Math.round(team[1].maxhp*0.5) && rappels === 0;
      // Sur la carte : panneau Équipe, une Potion de plus.
      run.pos = "r0c0"; run.phase = "map"; team[0].hp = 5; showMap();
      document.querySelector("#map-team-btn").click();
      document.querySelector("#map-over [aria-label^='Donner une Potion']").click();
      const okC = team[0].hp > 5 && potions === 0 && /récupère/.test(document.querySelector("#map-over-msg").textContent)
        && document.activeElement.closest("#map-over");
      closeMapPanel();
      return veillee && okP && okR && okC; })()`);
    verifier(soins, "objets hors combat : Potion et Rappel à la Veillée, Potion depuis le panneau Équipe");

    // D37 : sauvegarde automatique, Menu de partout, reprise, remplacement confirmé, classement.
    await s.js(`oublierPartie(); show("#v-title"); document.querySelector("#btn-start").click(); document.querySelectorAll("#pick-cards .card")[2].click()`);
    await attendre(s, `document.querySelector(".view.on").id === "v-map"`);
    const avantMenu = await s.js(`JSON.stringify([run.seed, run.pos, team[0].line.type, team[0].lvl])`);
    const sauvee = await s.js(`!!lireSauvegarde()`);
    // Menu en pleine étape (D44, Q3) : la console redémarre, et « Continuer » ramène dans la même
    // étape, même adversaire ou même butin ; on ne revient plus avant elle.
    await s.js(`(() => { const cases = [...document.querySelectorAll("#map .s-atteignable")];
      (cases.find(b => nodeById(routeMap, b.dataset.id).kind === "wild") || cases[0]).click(); })()`);
    await pause(300);
    const etapeAvant = await s.js(`JSON.stringify([run.pos, run.encours])`);
    await s.js(`document.querySelector("#btn-menu").click()`);
    await pause(1500);
    await attendre(s, `document.querySelectorAll("#pick-cards .card").length === 3`);
    const titre = await s.js(`document.querySelector(".view.on").id === "v-title" && !document.querySelector("#btn-reprendre-route").disabled`);
    await s.js(`document.querySelector("#btn-reprendre-route").click()`);
    await pause(300);
    const repris = await s.js(`JSON.stringify([run.pos, run.encours])`) === etapeAvant && await s.js(`run.phase === "node"
      && ["v-battle", "v-event", "v-camp"].includes(document.querySelector(".view.on").id)`);
    verifier(sauvee && titre && repris, "Menu en pleine étape : « Continuer » ramène dans la même étape, même adversaire ou butin");
    await attendre(s, `!busy`, 8000);
    // Nouvelle partie alors qu'une partie existe : confirmation, « Non » d'abord (D42).
    // D48 : « Nouvelle » est dans la sous-fenêtre du mode, ouverte par A sur Route.
    const confirme = await s.js(`(() => { show("#v-title"); document.querySelector("#titre-route").click();
      const st = document.querySelector("#btn-start"); st.focus(); st.click();
      const c = document.querySelector("#confirm");
      const avert = !c.hidden && document.activeElement.id === "confirm-non" && /remplacer/i.test(c.textContent)
        && document.querySelector("#v-title").inert;
      document.querySelector("#confirm-non").click();
      const renonce = c.hidden && document.activeElement === st && document.querySelector(".view.on").id === "v-title" && !document.querySelector("#v-title").inert;
      st.click(); document.querySelector("#confirm-oui").click();
      return avert && renonce && document.querySelector(".view.on").id === "v-pick"; })()`);
    verifier(confirme, "nouvelle partie : la partie en cours n'est remplacée qu'après confirmation, Non a le curseur");
    // Écran Sauvegarde (D44) : un code complet, qui se réimporte après confirmation et rend tout.
    await s.js(`(() => { show("#v-title"); startGame(LINES[2]); stats.wins = 77; unlocked.premier = 1; autoSave(); })()`);
    const exporte = await s.js(`(() => { show("#v-title"); document.querySelector("#btn-load").click();
      const d = lireCode(document.querySelector("#save-export").value);
      return document.querySelector(".view.on").id === "v-load" && d.v === 3 && d.parties.route === lireSauvegarde("route") && d.profil.stats.wins === 77; })()`);
    const code = await s.js(`document.querySelector("#save-export").value`);
    await s.js(`(() => { effacerDonnees(); show("#v-title"); })()`);
    const vide = await s.js(`stats.wins === 0 && !lireSauvegarde("route")`);
    const reimporte = await chargerCode(s, code);
    verifier(exporte && vide && reimporte.vue === "v-title" && await s.js(`stats.wins === 77 && !!unlocked.premier && !document.querySelector("#btn-reprendre-route").disabled`),
      "Sauvegarde : un code complet, importé après confirmation, rend parties, statistiques et succès");
    // Le profil survit à une reprise de partie : reprendre ne remet plus les statistiques à zéro (bug 6).
    verifier(await s.js(`(() => { stats.wins = 80; sauverProfil(); reprendre(lireSauvegarde("route")); return stats.wins === 80; })()`),
      "profil : reprendre une partie garde les statistiques du joueur");
    // Classement (Q4) : une Route reprise en cours depuis un code ne classe pas.
    const importeOk = await s.js(`(() => { show("#v-title"); startGame(LINES[0]); run.path.push(routeMap.rows[1][0].id); autoSave();
      const c = marquerImportee(saveCode()); return lireCode(c).run.importe === true && !lireCode(marquerImportee((startGame(LINES[0]), saveCode()))).run.importe; })()`);
    verifier(importeOk, "classement : une Route entamée importée est marquée, une Route neuve ne l'est pas");
    // Mode infini (D44) : l'adversaire apparu est gardé ; reprendre ramène le même.
    await s.js(`(() => { show("#v-title"); startInfini(LINES[0]); })()`);
    await attendre(s, `run.encours?.spec && enemy && !busy`, 8000);
    const specAvant = await s.js(`JSON.stringify(run.encours.spec)`);
    await s.js(`reprendre(lireSauvegarde("infini"))`);
    await attendre(s, `enemy && !busy`, 8000);
    verifier(await s.js(`JSON.stringify(run.encours.spec) === ${JSON.stringify(specAvant)} && LINES.indexOf(enemy.line) === JSON.parse(${JSON.stringify(specAvant)}).line`),
      "mode infini : reprendre ramène le même adversaire, pas un nouveau tirage");
    // Équipe en combat : l'écran entier liste l'équipe ; B ramène au menu de combat.
    await s.js(`(() => { if(team.length < 2) team.push(makeMon(LINES[5], 0, 5)); teamMenu(); })()`);
    const liste = await s.js(`!document.querySelector("#eq-combat").hidden && document.querySelectorAll("#eq-liste .eq-row").length === team.length
      && document.activeElement.classList.contains("eq-row")`);
    await s.cdp("Input.dispatchKeyEvent", {type:"keyDown", key:"Escape", code:"Escape", windowsVirtualKeyCode:27});
    await s.cdp("Input.dispatchKeyEvent", {type:"keyUp", key:"Escape", code:"Escape", windowsVirtualKeyCode:27});
    await pause(60);
    verifier(liste && await s.js(`document.querySelector("#eq-combat").hidden && document.activeElement.classList.contains("act")`),
      "combat : l'Équipe s'affiche en liste plein écran, B ramène au menu");
    // D38 : une partie infinie ne touche pas à la Route ; chacune a son « Reprendre ».
    const routeAvant = await s.js(`lireSauvegarde("route")`);
    // Une partie infinie existe déjà (test précédent) : « Nouvelle » demande confirmation.
    await s.js(`(() => { show("#v-title"); document.querySelector("#btn-infini").click();
      if(!document.querySelector("#confirm").hidden) document.querySelector("#confirm-oui").click();
      document.querySelector("#pick-cards .card").click(); })()`);
    await attendre(s, `run.mode === "infini" && enemy && !busy`, 8000);
    await s.js(`enterCamp()`);
    const deux = await s.js(`(() => { show("#v-title");
      return lireSauvegarde("route") === ${JSON.stringify(routeAvant)} && !!lireSauvegarde("infini")
        && !document.querySelector("#btn-reprendre-route").disabled && !document.querySelector("#btn-reprendre-infini").disabled; })()`);
    await s.js(`document.querySelector("#btn-reprendre-route").click()`);
    const deRoute = await s.js(`run.mode === "route" && document.querySelector(".view.on").id === "v-map"`);
    await s.js(`show("#v-title"); document.querySelector("#btn-reprendre-infini").click()`);
    const dInfini = await s.js(`run.mode === "infini" && document.querySelector(".view.on").id === "v-camp"`);
    verifier(deux && deRoute && dInfini, "deux sauvegardes : l'infini ne remplace pas la Route, chacune se reprend de son bouton");

    // Classement : la Route gagnée plus haut y figure ; initiales tapées au clavier.
    const classe = await s.js(`(() => { show("#v-title"); document.querySelector("#btn-classement").click();
      return scores().routes.length > 0 && document.querySelectorAll("#cl-routes li b").length === scores().routes.length; })()`);
    await s.js(`demanderNom("infini", {serie:99}, "test", () => show("#v-over"))`);
    for(const k of ["y", "a", "s"]){
      await s.cdp("Input.dispatchKeyEvent", {type:"keyDown", key:k, code:"Key" + k.toUpperCase(), windowsVirtualKeyCode:k.toUpperCase().charCodeAt(0), text:k});
      await s.cdp("Input.dispatchKeyEvent", {type:"keyUp", key:k, code:"Key" + k.toUpperCase(), windowsVirtualKeyCode:k.toUpperCase().charCodeAt(0)});
      await pause(60);
    }
    await s.js(`document.querySelector("#btn-nom-ok").click()`);
    verifier(classe && await s.js(`scores().infini[0].nom === "YAS" && scores().infini[0].serie === 99`),
      "classement : la Route gagnée y figure ; initiales tapées au clavier (YAS)");

    // Étape 1 de D42 : plus de perte ni de piège au clavier.
    const touche = async (key, code, vk) => {
      await s.cdp("Input.dispatchKeyEvent", {type:"keyDown", key, code, windowsVirtualKeyCode:vk, ...(key === "Enter" ? {text:"\r"} : {})});
      await s.cdp("Input.dispatchKeyEvent", {type:"keyUp", key, code, windowsVirtualKeyCode:vk});
      await pause(60);
    };
    // Initiales : le record est inscrit dès l'écran ; A passe à la lettre suivante sans valider.
    await s.js(`demanderNom("infini", {serie:98}, "test", () => show("#v-over"))`);
    const inscrit = await s.js(`scores().infini.some(e => e.serie === 98 && e.nom === "YAS")`);
    await pause(350);
    for(let i = 0; i < 3; i++) await touche("Enter", "Enter", 13);
    const pasValide = await s.js(`document.querySelector(".view.on").id === "v-nom" && document.activeElement.id === "btn-nom-ok" && !!saisieNom`);
    await s.js(`show("#v-title")`);
    verifier(inscrit && pasValide && await s.js(`scores().infini.some(e => e.serie === 98)`),
      "initiales : record inscrit dès l'écran, gardé si l'on part, A ne valide pas à la place de « Valider »");
    verifier(await s.js(`document.activeElement.id === "titre-route"`), "titre : le curseur est posé dès l'ouverture, sur Route");
    // D48 : A sur un mode avec partie ouvre sa sous-fenêtre sur « Continuer » ; B la referme et rend le curseur.
    await s.js(`(() => { show("#v-title"); document.querySelector("#titre-infini").focus(); })()`);
    await touche("Enter", "Enter", 13);
    const sous = await s.js(`!document.querySelector("#sous-infini").hidden && document.activeElement.id === "btn-reprendre-infini"`);
    await touche("Escape", "Escape", 27);
    verifier(sous && await s.js(`document.querySelector("#sous-infini").hidden && document.activeElement.id === "titre-infini"`),
      "titre : A ouvre la sous-fenêtre du mode sur Continuer, B la referme et rend le curseur au mode");
    // Relâcher : confirmation nommée, Non d'abord, B renonce et rend le curseur.
    await s.js(`(() => { show("#v-title"); document.querySelector("#btn-reprendre-infini").click(); box.push(makeMon(LINES[4], 0, 5)); renderCamp(); })()`);
    const nomBoite = await s.js(`stage(box[box.length - 1]).name`);
    const nb = await s.js(`box.length`);
    await s.js(`(() => { const b = [...document.querySelectorAll("#camp-box [data-geste=relacher]")].pop(); b.focus(); b.click(); })()`);
    const demande = await s.js(`!document.querySelector("#confirm").hidden && document.activeElement.id === "confirm-non"
      && document.querySelector("#confirm-txt").textContent.includes(${JSON.stringify(nomBoite)})`);
    await touche("Escape", "Escape", 27);
    const renonce = await s.js(`document.querySelector("#confirm").hidden && box.length === ${nb}
      && document.activeElement.getAttribute("aria-label") === "Relâcher " + ${JSON.stringify(nomBoite)}`);
    await s.js(`(() => { document.activeElement.click(); document.querySelector("#confirm-oui").click(); })()`);
    verifier(demande && renonce && await s.js(`box.length === ${nb - 1}`),
      "relâcher : confirmation nommée, Non a le curseur, B renonce et rend le curseur, Oui relâche");
    // Ranger dans la Boîte : le curseur suit la créature dans sa nouvelle ligne.
    const suit = await s.js(`(() => { if(team.length < 2) team.push(makeMon(LINES[5], 0, 5)); renderCamp();
      const m = team[1]; document.querySelectorAll("#camp-team [data-geste=boite]")[1].click();
      return box.includes(m) && document.activeElement.getAttribute("aria-label") === "Faire entrer " + stage(m).name + " dans l'équipe"; })()`);
    verifier(suit, "campement : après « Boîte », le curseur reste sur la même créature");
    // Champ de code en lecture seule : les flèches en sortent (plus de piège).
    await s.js(`(() => { show("#v-title"); document.querySelector("#btn-load").click(); document.querySelector("#save-export").focus(); })()`);
    await touche("ArrowDown", "ArrowDown", 40);
    const sorti = await s.js(`document.activeElement.tagName === "BUTTON"`);
    // L'import est sur le second feuillet (D46).
    await s.js(`(() => { document.querySelector("#v-load .btn-suite").click(); document.querySelector("#load-input").focus(); })()`);
    await touche("Escape", "Escape", 27);
    verifier(sorti && await s.js(`document.activeElement.id !== "load-input" && document.querySelector(".view.on").id === "v-load"`),
      "Sauvegarde : ▼ sort du code exporté, Échap sort du champ d'import sans quitter l'écran");
    // Carte : ◀ ▶ restent sur les cases ; le bouton Menu s'atteint aux flèches.
    await s.js(`(() => { show("#v-title"); document.querySelector("#btn-reprendre-route").click(); })()`);
    await attendre(s, `document.querySelector(".view.on").id === "v-map"`);
    await s.js(`document.querySelector("#map .s-atteignable").focus()`);
    await touche("ArrowRight", "ArrowRight", 39); await touche("ArrowLeft", "ArrowLeft", 37);
    const surCase = await s.js(`document.activeElement.classList.contains("map-node")`);
    for(let i = 0; i < 6; i++) await touche("ArrowUp", "ArrowUp", 38);
    verifier(surCase && await s.js(`document.activeElement.id === "btn-menu"`), "carte : ◀ ▶ restent sur les cases, ▲ mène au bouton Menu");
    await s.js(`show("#v-title")`);

    // Étape 2 de D42 : fins de partie claires et moments qui comptent.
    const defaite = await s.js(`(() => { startGame(LINES[0]); run.pos = "r9c0"; run.path.push("r9c0");
      vaincuPar = {nom:"Testeur", lvl:8, alpha:true}; run.phase = "node"; team.forEach(m => m.hp = 0); gameOver();
      return document.querySelector("#over-title").textContent === "Défaite"
        && document.querySelector("#over-note").textContent.startsWith("K.O. par Testeur ALPHA N.8."); })()`);
    verifier(defaite, "défaite : « Défaite » écrit, avec qui a porté le dernier coup et le bilan");
    const meme = await s.js(`(() => { lastLine = null; run.depart = 2; document.querySelector("#btn-quick").click();
      return run.mode === "route" && team[0].line === LINES[2] && document.querySelector(".view.on").id === "v-map"; })()`);
    verifier(meme, "défaite : « même compagnon » relance, même après une partie reprise d'un code");
    const soin = await s.js(`(() => { team[0].hp = 1; team.push(makeMon(LINES[3], 0, 5)); team[1].hp = 0; run.log.outcome = "win"; nextRoute();
      return team.every(m => m.hp === m.maxhp); })()`);
    verifier(soin, "Route suivante : l'équipe repart soignée, K.O. compris");
    const pratique = await s.js(`(() => { run.practice = true; run.resolved = false; run.duree = 1000; renderEnd();
      const ok = document.querySelector("#btn-next-route").hidden && document.querySelector("#btn-beyond").hidden;
      run.practice = false; renderEnd();
      return ok && !document.querySelector("#btn-next-route").hidden; })()`);
    verifier(pratique, "entraînement : le bilan n'ouvre ni Route suivante ni mode infini");
    // Évolution gagnée à l'entraînement : la scène se joue au campement (bug 32).
    await s.js(`(() => { show("#v-title"); startGame(LINES[1]); const camp = routeMap.rows.flat().find(n => n.kind === "camp"); run.pos = camp.id; potions = 2;
      team[0].lvl = EVO_AT[0] - 1; team[0].xp = xpNeed(team[0]) - 1; enterCamp("camp");
      document.querySelector("#camp-team [data-geste=entrainer]").click(); })()`);
    const scene = await s.js(`!document.querySelector("#scene").hidden && document.querySelector("#v-camp").inert`);
    await attendre(s, `!document.querySelector("#scene-ok").hidden`, 4000);
    await s.js(`document.querySelector("#scene-ok").click()`);
    verifier(scene && await s.js(`document.querySelector("#scene").hidden && team[0].si === 1 && !document.querySelector("#v-camp").inert`),
      "entraînement : l'évolution se joue au campement, avec sa scène");
    // Annonce : la flèche ▼ attend A, puis le récit reprend.
    const annonceOk = await s.js(`(async () => { show("#v-battle"); const p = annonce("Test", true); await new Promise(r => setTimeout(r, 1000));
      const attend = document.querySelector("#msg").classList.contains("attente"); skipText = true; await p;
      return attend && !document.querySelector("#msg").classList.contains("attente"); })()`);
    verifier(annonceOk, "combat : un moment qui compte attend A, flèche ▼ à l'appui");
    // D49 : un message ordinaire passe seul, sans ▼.
    verifier(await s.js(`(async () => { const p = annonce("Ordinaire"); await new Promise(r => setTimeout(r, 300));
      const sansFleche = !document.querySelector("#msg").classList.contains("attente"); await p; return sansFleche; })()`),
      "combat : un message ordinaire passe seul, sans flèche ▼");
    // Classement : « Nouveau record » seulement pour une première place.
    const rang = await s.js(`(() => { show("#v-title"); ajouterScore("infini", {nom:"ZZZ", serie:500, date:1, id:"x"});
      demanderNom("infini", {serie:2}, "test", () => {}); const t = document.querySelector("#v-nom .h-lcd").textContent;
      show("#v-title"); return t; })()`);
    verifier(rang === "Au classement !", "initiales : « Au classement ! » quand le score n'est pas premier [" + rang + "]");

    // Étape 3 de D42 : types lisibles, carte lisible.
    const types = await s.js(`(() => { startInfini(LINES[0]); enemy = makeMon(LINES[1], 0, 5); refreshBars();
      const e = document.querySelector("#e-name svg"), p = document.querySelector("#p-name svg");
      return !!e && e.getAttribute("aria-label") === "type Eau" && !!p && document.querySelectorAll("#types-body tr").length === 9
        && document.querySelector("#types-body").textContent.includes("Plante"); })()`);
    verifier(types, "types : icône lue par les aides techniques en combat, table des 9 types dans À propos");
    // La page elle-même ne défile pas : la console est à l'échelle de la fenêtre (D42).
    verifier(await s.js(`(() => { ajusterConsole(); return document.documentElement.scrollHeight <= innerHeight
      && document.documentElement.scrollWidth <= innerWidth && !document.body.classList.contains("trop-petit"); })()`),
      "page : la console tient dans la fenêtre, la page ne défile pas");
    // Écrans fixes (D42) : un écran simple tient dans l'écran de la console, sans défilement.
    const debordent = await s.js(`(() => { const out = [];
      for(const id of ["#v-title", "#v-apropos", "#v-commandes", "#v-types", "#v-credits", "#v-pick", "#v-nom"]){
        show(id); const v = document.querySelector(id); if(v.scrollHeight > v.clientHeight + 1) out.push(id); }
      // D46 : les écrans longs se lisent par feuillets ; chaque feuillet tient sans défilement.
      renderStats();
      for(const id of ["#v-projet", "#v-donnees", "#v-modes", "#v-load", "#v-stats", "#v-classement"]){
        show(id); const v = document.querySelector(id), n = v.querySelectorAll(":scope > .feuillet").length;
        if(n < 2) out.push(id + " sans feuillets");
        for(let i = 0; i < n; i++){ feuillet(v, i); if(v.scrollHeight > v.clientHeight + 1) out.push(id + "#" + (i + 1)); }
      }
      show("#v-title"); return out.join(" "); })()`);
    verifier(!debordent, "écrans fixes : titre, menus, types, crédits, choix, classement, initiales et chaque feuillet sans défilement" + (debordent ? " [" + debordent + "]" : ""));
    // Défi du jour (D50) : même compagnon, même carte et même premier adversaire à chaque départ du jour ;
    // sauvegarde à part de la Route ; une fois fini, il est noté, classé et ne se rejoue pas.
    const defi = await s.js(`(async () => {
      oublierPartie("quotidien"); localStorage.removeItem(CLE_QUOTIDIEN);
      show("#v-title"); startGame(LINES[2]); const routeAvant = JSON.stringify(routeMap.rows.map(r => r.map(n => n.kind)));
      autoSave(); const routeSauvee = !!lire(clePartie("route"));
      const tirer = () => { startQuotidien();
        return {comp: team[0].line.name, carte: JSON.stringify(routeMap.rows.map(r => r.map(n => n.kind))), d: [Math.random(), Math.random()]}; };
      const a = tirer(), b = tirer();
      const memes = a.comp === compagnonDuJour(jourDuDefi()).name && a.comp === b.comp && a.carte === b.carte && a.d.join() === b.d.join();
      autoSave(); const separe = !!lire(clePartie("quotidien")) && !!lire(clePartie("route"));
      const r = finirQuotidien(false); const note = JSON.parse(lire(CLE_QUOTIDIEN) || "{}").jour === jourDuDefi() && !lire(clePartie("quotidien"));
      ajouterScore("quotidien", {...r, nom: "DEF", id: 1}); renderClassement();
      const classe = document.querySelector("#cl-quotidien").textContent.includes("DEF");
      show("#v-title"); majTitre(); const avant = run; ouvrirQuotidien(); const refuse = run === avant && document.querySelector("#v-title").classList.contains("on") && document.querySelector("#title-save").textContent.includes("demain");
      const fait = document.querySelector("#titre-quotidien").getAttribute("aria-label").includes("fait")
        && document.querySelector("#titre-quotidien").getAttribute("aria-disabled") === "true";
      return [memes, separe, note, classe, refuse, fait, routeSauvee].join(); })()`);
    verifier(defi === "true,true,true,true,true,true,true", "défi du jour : même départ et mêmes dés, sauvegarde à part, noté, classé, une seule tentative [" + defi + "]");
    // Étape 7 : le Monstridex montre l'inconnu en silhouette sans nom, compte les vues et les obtenues
    // (gardées dans le profil), et la police pixel embarquée est chargée.
    const dex = await s.js(`(async () => {
      stats.seen = {}; stats.caught = {}; team = [makeMon(LINES[0], 0, 5)]; box = [];
      show("#v-title"); document.querySelector("#btn-dex").click();
      const cartes = document.querySelectorAll("#dex-lines .card");
      const ok = cartes[0].classList.contains("obtenu") && cartes[1].classList.contains("inconnu")
        && !cartes[1].textContent.includes(LINES[0].stages[1].name)
        && document.querySelector("#dex-compte").textContent === "Vus 1 / 27 · Obtenus 1 / 27" && !!stats.caught[LINES[0].stages[0].id];
      await document.fonts.ready; return ok && document.fonts.check('12px "Pixelify Sans"'); })()`);
    verifier(dex, "Monstridex : silhouette sans nom pour l'inconnu, vus et obtenus comptés ; police pixel chargée");
    // Options : ◀ ▶ changent la police de l'écran, gardée dans le navigateur ; B ramène au titre.
    await s.js(`(() => { show("#v-title"); document.querySelector("#btn-options").focus(); document.querySelector("#btn-options").click(); })()`);
    const avantPolice = await s.js(`getComputedStyle(document.querySelector(".screen")).fontFamily`);
    await s.cdp("Input.dispatchKeyEvent", {type:"keyDown", key:"ArrowRight", code:"ArrowRight", windowsVirtualKeyCode:39});
    await s.cdp("Input.dispatchKeyEvent", {type:"keyUp", key:"ArrowRight", code:"ArrowRight", windowsVirtualKeyCode:39});
    const options = await s.js(`(() => { const f = getComputedStyle(document.querySelector(".screen")).fontFamily;
      const ok = document.activeElement.id === "opt-police" && localStorage.getItem("route1.police") === POLICES[1].id && f.includes(POLICES[1].famille.replace(/"/g, ""))
        && document.querySelector("#opt-police .opt-val").textContent === POLICES[1].nom;
      changerPolice(-1); document.querySelector("#btn-options-back").click();
      return ok && document.activeElement.id === "btn-options" && localStorage.getItem("route1.police") === "early"; })()`);
    verifier(options && avantPolice.includes("Early"), "options : ▶ change la police de l'écran, gardée ; Retour revient sur Options");
    // Polices (D54) : cinq au choix, même hauteur de capitale à l'écran (font-size-adjust), et des
    // accents qui existent et passent au-dessus de la lettre, pour chaque police.
    const polices = await s.js(`(async () => { await document.fonts.ready; const out = [];
      if(POLICES.length !== 5 || !POLICES.some(p => p.nom === "Cartouche")) out.push("liste");
      if(!/cap-height/.test(getComputedStyle(document.querySelector(".screen")).fontSizeAdjust)) out.push("ajustement");
      // Les boutons remettent la police à zéro (raccourci font du navigateur) : ils doivent hériter.
      if(!/cap-height/.test(getComputedStyle(document.querySelector("#opt-police")).fontSizeAdjust)) out.push("ajustement bouton");
      const c = document.createElement("canvas").getContext("2d");
      for(const p of POLICES.filter(p => p.id !== "navigateur")){
        const fam = p.famille.split(",")[0];
        await document.fonts.load("64px " + fam, "ÉÎîé");
        c.font = "64px " + fam;
        const h = t => c.measureText(t).actualBoundingBoxAscent;
        if(!(h("É") > h("E") + 2)) out.push(p.id + " É");
        if(!(h("Î") > h("I") + 2)) out.push(p.id + " Î");
        if(!(h("î") > h("ı") - 1 && c.measureText("î").width > 0 && h("î") >= h("i") - 1)) out.push(p.id + " î");
        if(!(c.measureText("é").width > 0 && h("é") > h("e") + 2)) out.push(p.id + " é");
      }
      return out.join(", "); })()`);
    verifier(!polices, "polices : cinq au choix, capitales de même hauteur, accents au-dessus des lettres" + (polices ? " [" + polices + "]" : ""));
    // Retour des menus (Yasik) : le curseur revient sur le choix qui a ouvert l'écran ; à l'arrivée
    // sur un écran, il est sur le premier choix, pas sur le titre.
    const retourFocus = await s.js(`(() => { show("#v-title"); document.querySelector("#btn-load").focus(); document.querySelector("#btn-load").click();
      const premier = document.activeElement.tagName === "BUTTON" || document.activeElement.tagName === "TEXTAREA";
      document.querySelector("#btn-load-back").click(); const r1 = document.activeElement.id === "btn-load";
      document.querySelector("#btn-apropos").click(); document.querySelector("#btn-ap-types").focus(); document.querySelector("#btn-ap-types").click();
      document.querySelector("#v-types [data-vers]").click(); const r2 = document.activeElement.id === "btn-ap-types";
      show("#v-title"); return [premier, r1, r2].join(); })()`);
    verifier(retourFocus === "true,true,true", "retour des menus : curseur sur le choix d'origine ; premier choix à l'arrivée [" + retourFocus + "]");
    // Feuillets : ▼ passe à la page suivante, le numéro suit, et rouvrir l'écran repart de la première.
    verifier(await s.js(`(() => { show("#v-modes"); const v = document.querySelector("#v-modes");
      v.querySelector(".btn-suite").click(); const deux = v.querySelector(".feuillet-num").textContent === "2 / 3" && v.querySelectorAll(".feuillet")[1].hidden === false;
      show("#v-apropos"); show("#v-modes"); return deux && v.querySelector(".feuillet-num").textContent === "1 / 3"; })()`),
      "feuillets : ▼ Suite passe à la page suivante, rouvrir l'écran repart de la première");
    // Étape 5 (Q11) : de vraies scènes. Un choix s'applique une fois, résout la case et s'enregistre ;
    // un choix de combat garde son adversaire ; un PNJ propose une quête ou une réplique.
    const scenes = await s.js(`(async () => {
      show("#v-title"); startGame(LINES[1]); team[0].hp = 10;
      const n = routeMap.rows[3][0]; n.kind = "event"; n.event = "source"; run.pos = n.id; run.phase = "node"; run.encours = {id:n.id};
      showEvent(n); const pasBientot = !document.querySelector("#event-box").textContent.includes("bientôt");
      const btn = document.querySelector("#event-box button"); btn.click(); btn.click();
      const soigne = team[0].hp === Math.min(team[0].maxhp, 10 + Math.ceil(team[0].maxhp / 2)) && run.path.includes(n.id) && !run.encours;
      const m = routeMap.rows[4][0]; m.kind = "event"; m.event = "brume"; run.pos = m.id; run.phase = "node"; run.encours = {id:m.id};
      showEvent(m); document.querySelector("#event-box button").click();
      const combat = run.encours?.spec?.evt === "brume" && JSON.parse(lireSauvegarde("route") ? JSON.stringify(lireCode(lireSauvegarde("route")).run.encours.spec) : "null")?.evt === "brume";
      return pasBientot && soigne && combat; })()`);
    verifier(scenes, "scènes : plus de « bientôt », un choix s'applique une fois et résout la case, un combat d'événement est gardé");
    // Pilules en combat (D42) : la page s'ouvre quand le menu attend un choix, Retour revient au combat.
    const pilCombat = await s.js(`(() => { show("#v-battle"); busy = false; mainMenu();
      const actif = !document.querySelector("#btn-dex").disabled;
      document.querySelector("#btn-apropos").click(); const ouvert = document.querySelector(".view.on").id === "v-apropos";
      document.querySelector("#btn-ap-types").click(); document.querySelector("#v-types [data-vers]").click();
      document.querySelector("#btn-ap-back").click();
      const revenu = document.querySelector(".view.on").id === "v-battle" && document.activeElement.closest("#actions");
      busy = true; document.querySelector("#btn-dex").click(); const bloque = document.querySelector(".view.on").id === "v-battle";
      busy = false; return actif && ouvert && !!revenu && bloque; })()`);
    verifier(pilCombat, "pilules en combat : À propos puis Types, Retour ramène au combat avec le curseur ; rien pendant un récit");
    const carteLisible = await s.js(`(() => { show("#v-title"); startGame(LINES[0]);
      const ns = [...document.querySelectorAll("#map .map-node")];
      const mots = ns.every(b => { const lb = b.querySelector(".lb"); return lb.scrollWidth <= b.clientWidth; });
      const etroites = ns.every(b => b.offsetWidth <= 68);
      const eclairees = document.querySelectorAll("#map line.lit").length > 0 && document.querySelectorAll("#map .map-node.dim").length > 0;
      return mots && etroites && eclairees; })()`);
    verifier(carteLisible, "carte : cases étroites, mots entiers, sentiers possibles éclairés sans curseur ni survol");
    await s.js(`show("#v-title")`);

    // À propos (D39) : trois entrées, B ramène au menu, l'effacement demande une seconde validation.
    const vue = `document.querySelector(".view.on").id`;
    await s.js(`show("#v-title"); document.querySelector("#btn-apropos").click()`);
    const menuAp = await s.js(`document.querySelectorAll("#v-apropos .menu-gb button").length === 6`);
    await s.js(`document.querySelector("#btn-ap-projet").click()`);
    const projet = await s.js(vue) === "v-projet" && await s.js(`/IA|intelligence artificielle/i.test(document.querySelector("#v-projet").textContent)`);
    await s.cdp("Input.dispatchKeyEvent", {type:"keyDown", key:"Escape", code:"Escape", windowsVirtualKeyCode:27});
    await s.cdp("Input.dispatchKeyEvent", {type:"keyUp", key:"Escape", code:"Escape", windowsVirtualKeyCode:27});
    await pause(100);
    const retourB = await s.js(vue) === "v-apropos";
    await s.js(`document.querySelector("#btn-ap-donnees").click(); document.querySelector("#btn-effacer").click()`);
    const garde = await s.js(`scores().infini.length > 0`);
    await s.js(`document.querySelector("#btn-effacer").click()`);
    const efface = await s.js(`scores().infini.length === 0 && !lireSauvegarde("route") && !lireSauvegarde("infini")`);
    verifier(menuAp && projet && retourB && garde && efface,
      "À propos : menu à six entrées, B ramène au menu, effacement des données après seconde validation [" + [menuAp, projet, retourB, garde, efface] + "]");

    // Le code v1 de référence se charge dans l'Au-delà.
    const v1 = await chargerCode(s, CODE_V1);
    verifier(v1.vue === "v-camp" && await s.js("run.mode") === "infini" && await s.js("team.length") > 0, "le code v1 de référence se charge dans l'Au-delà");
    verifier(s.erreurs.length === 0, "aucune erreur dans la console" + (s.erreurs.length ? " : " + s.erreurs.slice(0, 5).join(" | ") : ""));
  }
  s.ws.close();
}finally{
  proc.kill();
}
console.log(echecs ? `\n${echecs} échec(s)` : "\nTout est passé.");
process.exit(echecs ? 1 : 0);
