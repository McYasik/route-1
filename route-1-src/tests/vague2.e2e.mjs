// Tests des bugs relevés par la deuxième vague de testeurs (retours/SYNTHESE-vague2.md, B1 à B10).
// Écrits avant chaque correction : un test qui échoue montre le bug, puis la correction le fait
// passer. Plus court que e2e.mjs : chaque cas met la partie dans l'état voulu puis joue au clavier.
// Usage, depuis route-1-src : node tests/vague2.e2e.mjs
import {fileURLToPath} from "node:url";
import path from "node:path";
import {pause, bilan, verifier, navigateur, session, attendre} from "./cdp.mjs";

const SRC = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const PORT = 9341, PROFIL = "/tmp/route1-vague2-profil";

// Vraie touche du clavier, comme un joueur (le jeu écoute keydown sur le document).
const CODES = {ArrowUp: 38, ArrowDown: 40, ArrowLeft: 37, ArrowRight: 39, Enter: 13, Escape: 27, " ": 32};
async function touche(s, key){
  const k = {key, code: key === " " ? "Space" : key, windowsVirtualKeyCode: CODES[key] || key.toUpperCase().charCodeAt(0)};
  await s.cdp("Input.dispatchKeyEvent", {type: "keyDown", ...k, text: key === "Enter" ? "\r" : key === " " ? " " : undefined});
  await s.cdp("Input.dispatchKeyEvent", {type: "keyUp", ...k});
  await pause(30);
}
const focus = s => s.js(`(() => { const e = document.activeElement; return e ? (e.id || e.className || e.tagName) + " «" + (e.textContent || "").trim().slice(0, 20) + "»" : "aucun"; })()`);

// Page neuve, données effacées, avant chaque cas.
async function neuf(s){
  await s.cdp("Page.navigate", {url: "file://" + path.join(SRC, "index.html")});
  await attendre(s, `typeof startGame === "function" && document.readyState === "complete"`);
  await s.js(`localStorage.clear()`);
  await s.cdp("Page.reload");
  await attendre(s, `typeof startGame === "function" && document.readyState === "complete"`);
  s.erreurs.length = 0;
}
// Combat en mode infini, menu prêt, curseur sur la première action.
async function combat(s){
  await s.js(`startInfini(LINES[0])`);
  await attendre(s, `!busy && [...document.querySelectorAll("#actions button")].some(b => !b.disabled)`);
  await s.js(`document.querySelector("#actions button:not([disabled])").focus()`);
}

const {proc, url} = await navigateur(PORT, PROFIL);
try{
  const s = await session(url);

  console.log("B1 : le curseur reste dans le menu de combat");
  await neuf(s); await combat(s);
  let sorties = [];
  for(const k of ["ArrowDown", "ArrowDown", "ArrowDown", "ArrowRight", "ArrowRight", "ArrowRight", "ArrowUp", "ArrowUp", "ArrowUp", "ArrowLeft", "ArrowLeft"]){
    await touche(s, k);
    if(!(await s.js(`!!document.activeElement.closest("#actions")`))) sorties.push(k + " → " + await focus(s));
  }
  verifier(!sorties.length, "menu principal : les flèches ne quittent pas le menu" + (sorties.length ? " [" + sorties.slice(0, 3).join(" ; ") + "]" : ""));
  // Menu des attaques.
  await s.js(`[...document.querySelectorAll("#actions button")].find(b => b.textContent.includes("Attaque")).click()`);
  await attendre(s, `[...document.querySelectorAll("#actions button")].some(b => b.textContent.includes("Retour"))`);
  await s.js(`document.querySelector("#actions button:not([disabled])").focus()`);
  sorties = [];
  for(const k of ["ArrowDown", "ArrowDown", "ArrowDown", "ArrowRight", "ArrowRight", "ArrowRight", "ArrowUp", "ArrowUp", "ArrowUp"]){
    await touche(s, k);
    if(!(await s.js(`!!document.activeElement.closest("#actions")`))) sorties.push(k + " → " + await focus(s));
  }
  verifier(!sorties.length, "menu des attaques : les flèches ne quittent pas le menu" + (sorties.length ? " [" + sorties.slice(0, 3).join(" ; ") + "]" : ""));
  verifier(await s.js(`document.querySelector("#v-battle").classList.contains("on")`), "toujours en combat après les flèches");

  console.log("B7 : MENU en plein combat demande confirmation");
  await neuf(s); await combat(s);
  await s.js(`window.__marque = 1; document.querySelector("#btn-menu").click()`);
  await pause(200);
  const confirme = await s.js(`window.__marque === 1 && !document.querySelector("#confirm").hidden`);
  verifier(confirme, "MENU ouvre une confirmation au lieu de quitter");
  if(confirme){
    await s.js(`document.querySelector("#confirm-non").click()`);
    verifier(await s.js(`window.__marque === 1 && document.querySelector("#v-battle").classList.contains("on") && document.querySelector("#confirm").hidden`), "Non : le combat continue");
    await s.js(`document.querySelector("#btn-menu").click()`);
    await touche(s, "Enter");
    verifier(await s.js(`window.__marque === 1`), "A sur la confirmation garde le combat (le curseur est sur Non)");
  }
  console.log("B2 : Route suivante quand le partage de la réserve fait évoluer");
  await neuf(s);
  await s.js(`startGame(LINES[0]); team[0] = makeMon(LINES[0], 0, 8); team[0].xp = xpNeed(team[0]) - 5;
    run.reserve = 40; run.part = 20; run.duree = 120; renderEnd()`);
  await s.js(`document.querySelector("#btn-next-route").click()`);
  await attendre(s, `!document.querySelector("#scene").hidden && !document.querySelector("#scene-ok").hidden`);
  // Le joueur tape A en rafale : il ferme la scène, puis tombe sur un autre bouton de fin.
  await s.js(`document.querySelector("#scene-ok").click(); document.querySelector("#btn-beyond").click(); document.querySelector("#btn-next-route").click()`);
  await pause(400);
  verifier(await s.js(`run.mode === "route" && run.palier === 1 && document.querySelector("#v-map").classList.contains("on")`),
    "une seule Route suivante, palier 1, sur la carte [" + await s.js(`run.mode + " palier " + run.palier + " " + document.querySelector(".view.on").id`) + "]");

  console.log("B3 : le Marchand a toujours une sortie");
  await neuf(s);
  await s.js(`startGame(LINES[0]); capsules = 6; potions = 5; rappels = 3;
    const n = routeMap.rows[1][0]; run.phase = "node"; run.pos = n.id; showEvent(Object.assign({}, n, {event: "marchand"}))`);
  const sortie = await s.js(`[...document.querySelectorAll("#event-box button")].filter(b => !b.disabled).map(b => b.textContent)`);
  verifier(sortie.length > 0, "sac plein : au moins un choix possible [" + sortie.join(" | ") + "]");
  if(sortie.length){
    await s.js(`[...document.querySelectorAll("#event-box button")].filter(b => !b.disabled).pop().click()`);
    await pause(100);
    await s.js(`document.querySelector("#event-box button")?.click()`);
    verifier(await attendre(s, `document.querySelector("#v-map").classList.contains("on")`, 3000), "refuser ramène à la carte");
  }

  console.log("B6 : A en rafale au campement fait repartir");
  await neuf(s);
  await s.js(`startGame(LINES[0]); team.push(makeMon(LINES[1], 0, 5)); enterCamp("camp")`);
  await attendre(s, `document.querySelector("#v-camp").classList.contains("on")`);
  const tete = await s.js(`stage(team[0]).name`);
  console.log("       curseur à l'arrivée : " + await focus(s));
  // startGame passe par la carte, qui verrouille A 600 ms : un joueur n'arrive pas au campement si vite.
  await attendre(s, `!aVerrouille()`);
  for(let i = 0; i < 6; i++){ await touche(s, "Enter"); await pause(80); if(await s.js(`!document.querySelector("#v-camp").classList.contains("on")`)) break; }
  verifier(await s.js(`!document.querySelector("#v-camp").classList.contains("on")`), "A en rafale quitte le campement [" + await focus(s) + "]");
  verifier(await s.js(`team.length === 2 && box.length === 0 && stage(team[0]).name === ${JSON.stringify(tete)}`), "l'équipe n'a pas bougé");
  // Cas des testeurs : le curseur est sur « Ranger dans la Boîte » (après « 1er » ou « Entraîner »).
  await s.js(`enterCamp("camp")`);
  await attendre(s, `document.querySelector("#v-camp").classList.contains("on")`);
  await s.js(`document.querySelectorAll("#camp-team .crow")[1].querySelector("[data-geste=boite]").focus()`);
  let mouvements = 0, avant = await s.js(`team.length + "/" + box.length`);
  for(let i = 0; i < 8; i++){
    await touche(s, "Enter"); await pause(80);
    if(await s.js(`!document.querySelector("#v-camp").classList.contains("on")`)) break;
    const apres = await s.js(`team.length + "/" + box.length`);
    if(apres !== avant) mouvements++;
    avant = apres;
  }
  verifier(mouvements <= 1 && await s.js(`!document.querySelector("#v-camp").classList.contains("on")`),
    "depuis « Ranger », A en rafale range une fois au plus puis repart [" + mouvements + " mouvement(s), " + await focus(s) + "]");
  // Après « 1er », le curseur ne tombe pas sur un geste qui déplace la créature.
  await s.js(`team.push(...box.splice(0)); enterCamp("camp"); document.querySelectorAll("#camp-team .crow")[1].querySelector("[data-geste=tete]").click()`);
  verifier(await s.js(`!["boite", "equipe", "relacher"].includes(document.activeElement.dataset.geste)`), "après « 1er », le curseur évite Ranger et Relâcher [" + await focus(s) + "]");

  console.log("B10 : fermer le panneau Équipe rend la main à la carte");
  await neuf(s);
  await s.js(`startGame(LINES[0])`);
  await attendre(s, `document.querySelector("#v-map").classList.contains("on") && !busy`);
  await s.js(`document.querySelector("#map-team-btn").focus()`);
  await pause(700);   // A est verrouillé 600 ms à l'arrivée sur la carte
  await touche(s, "Enter");
  verifier(await s.js(`!document.querySelector("#map-over").hidden`), "A ouvre le panneau Équipe");
  await touche(s, "Escape");
  verifier(await s.js(`document.querySelector("#map-over").hidden && !!document.activeElement.closest("#map") && document.activeElement.classList.contains("s-atteignable")`),
    "B le ferme et le curseur revient sur une case atteignable [" + await focus(s) + "]");
  await touche(s, "Enter");
  verifier(await s.js(`document.querySelector("#map-over").hidden`), "A ne rouvre pas le panneau");

  // Reprise comme après Menu : la page redémarre, puis « Continuer » du mode.
  async function relancer(mode){
    await s.cdp("Page.reload");
    await attendre(s, `typeof startGame === "function" && document.readyState === "complete" && !!document.querySelector("#btn-reprendre-${mode}")`);
    await pause(200);
    await s.js(`document.querySelector("#btn-reprendre-${mode}").click()`);
    await pause(400);
  }
  // Combat de Route sur la première case de combat atteignable, menu prêt.
  async function combatRoute(){
    await s.js(`startGame(LINES[0]); team[0] = makeMon(LINES[0], 1, 12)`);
    await attendre(s, `document.querySelector("#v-map").classList.contains("on") && !busy`);
    await s.js(`(() => { const c = [...document.querySelectorAll("#map .s-atteignable")];
      (c.find(b => ["wild", "fierce"].includes(nodeById(routeMap, b.dataset.id).kind)) || c[0]).click(); })()`);
    return attendre(s, `document.querySelector("#v-battle").classList.contains("on") && !busy && !!enemy`);
  }

  console.log("B5 : quitter en plein combat reprend au même point");
  await neuf(s);
  if(await combatRoute()){
    await s.js(`enemy.hp = Math.ceil(enemy.maxhp / 2); team[0].hp = team[0].maxhp - 7; mainMenu()`);
    const avant = await s.js(`JSON.stringify([stage(enemy).name, enemy.hp, team[0].hp])`);
    await relancer("route");
    await attendre(s, `!!enemy && !busy`);
    const apres = await s.js(`JSON.stringify([stage(enemy).name, enemy.hp, team[0].hp])`);
    verifier(apres === avant, "même adversaire, mêmes PV des deux côtés [" + avant + " → " + apres + "]");

    // Capsule ratée : elle reste dépensée, on ne retente pas.
    await s.js(`window.captureRoll = () => ({caught: false, wobbles: 1}); capsules = 4; mainMenu();
      [...document.querySelectorAll("#actions button")].find(b => b.textContent.includes("Capsule")).click()`);
    await attendre(s, `capsules === 3`, 3000);
    await relancer("route");
    await attendre(s, `!!enemy && !busy`);
    verifier(await s.js(`capsules === 3 && !!enemy`), "capsule ratée puis reprise : la capsule reste dépensée [" + await s.js("capsules") + "]");

    // Capture réussie, quittée pendant le récit : la créature est gardée, le combat est fini.
    await s.js(`window.captureRoll = () => ({caught: true, wobbles: 3}); window.__nom = stage(enemy).name;
      [...document.querySelectorAll("#actions button")].find(b => b.textContent.includes("Capsule")).click()`);
    await attendre(s, `team.some(m => stage(m).name === window.__nom && m !== team[0]) || box.length > 0`, 4000);
    const nom = await s.js(`window.__nom`);
    await relancer("route");
    await pause(800);
    verifier(await s.js(`[...team, ...box].some(m => stage(m).name === ${JSON.stringify(nom)}) && run.path.includes(run.pos)
      && !document.querySelector("#v-battle").classList.contains("on")`),
      "capture réussie puis reprise : la créature est gardée et l'étape est faite [" + await s.js(`document.querySelector(".view.on").id + " " + run.path.includes(run.pos)`) + "]");
  }else verifier(false, "combat de Route lancé");

  console.log("B5 : quitter sur une victoire la garde");
  await neuf(s);
  if(await combatRoute()){
    await s.js(`enemy.hp = 1; window.__xp = [team[0].lvl, team[0].xp]; window.__caps = capsules;
      document.querySelector("#actions button").click()`);
    await attendre(s, `[...document.querySelectorAll("#actions button")].some(b => b.textContent.includes("Retour"))`);
    await s.js(`document.querySelector("#actions button").click()`);
    await attendre(s, `enemy && enemy.hp <= 0`, 4000);
    await pause(30);
    const caps = await s.js(`window.__caps`), xp = await s.js(`window.__xp`);
    await relancer("route");
    await pause(800);
    verifier(await s.js(`run.path.includes(run.pos) && !document.querySelector("#v-battle").classList.contains("on") && capsules > ${caps}
      && (team[0].lvl > ${xp[0]} || team[0].xp > ${xp[1]})`),
      "K.O. puis reprise : étape faite, capsule et XP gardées [" + await s.js(`document.querySelector(".view.on").id + " capsules " + capsules + " xp " + team[0].xp`) + "]");
  }else verifier(false, "combat de Route lancé");

  console.log("B8 : quitter les initiales n'inscrit pas « AAA »");
  await neuf(s);
  await s.js(`startInfini(LINES[0]); streak = 4; run.encours = null; gameOver()`);
  await attendre(s, `[...document.querySelectorAll(".view.on button")].some(x => x.textContent.startsWith("Inscrire"))`, 3000);
  await s.js(`[...document.querySelectorAll(".view.on button")].find(x => x.textContent.startsWith("Inscrire")).click()`);
  await attendre(s, `document.querySelector("#v-nom").classList.contains("on")`, 3000);
  await s.cdp("Page.reload");
  await attendre(s, `typeof scores === "function" && document.readyState === "complete"`);
  const noms = await s.js(`scores().infini.map(e => e.nom)`);
  verifier(noms.length === 1 && !noms.includes("AAA"), "le score est gardé sans initiales inventées [" + noms.join(", ") + "]");

  console.log("B9 : une partie infinie reprise au campement n'a qu'une ligne au classement");
  await neuf(s);
  await s.js(`localStorage.setItem("route1.nom", "MAX"); startInfini(LINES[0]); streak = 3; enterCamp()`);
  await attendre(s, `document.querySelector("#v-camp").classList.contains("on")`);
  await s.js(`streak = 5; run.encours = null; team.forEach(m => m.hp = 0); gameOver()`);
  await pause(300);
  await s.js(`[...document.querySelectorAll(".view.on button")].find(x => x.textContent.startsWith("Inscrire"))?.click(); document.querySelector("#btn-nom-ok")?.click()`);
  await pause(300);
  await s.js(`document.querySelector("#btn-lastcamp").click()`);
  await pause(300);
  await s.js(`streak = 8; run.encours = null; team.forEach(m => m.hp = 0); gameOver()`);
  await pause(300);
  await s.js(`[...document.querySelectorAll(".view.on button")].find(x => x.textContent.startsWith("Inscrire"))?.click(); document.querySelector("#btn-nom-ok")?.click()`);
  await pause(300);
  const series = await s.js(`scores().infini.map(e => e.serie)`);
  verifier(series.length === 1 && series[0] === 8, "une seule ligne, la meilleure série [" + series.join(", ") + "]");

  console.log("Groupe 4 : textes et règles");
  await neuf(s);
  verifier(await s.js(`!/brûlure/i.test(ACH.find(a => a.id === "toxic").desc)`), "Toxicologue ne parle plus de la brûlure");
  await s.js(`startGame(LINES[0]); team.push(makeMon(LINES[1], 0, 5), makeMon(LINES[2], 0, 5));
    const g = makeAlpha(LINES[run.gardien ?? 0], 8); box.push(g); run.log.captures.push(guardianStage().id); run.duree = 60000; renderEnd()`);
  verifier(await s.js(`/Boîte/.test(document.querySelector("#end-text").textContent)`), "fin de Route : l'Alpha capturé équipe pleine part dans la Boîte [" + await s.js(`document.querySelector("#end-text").textContent.slice(0, 60)`) + "]");
  await s.js(`startInfini(LINES[0]); run.encours = {spec: {line: 1, lvl: 3, si: 0, ctx: "wild"}}; window.__w = stats.wins;
    window.captureRoll = () => ({caught: true, wobbles: 1})`);
  await attendre(s, `!busy && [...document.querySelectorAll("#actions button")].some(b => !b.disabled)`);
  await s.js(`[...document.querySelectorAll("#actions button")].find(b => b.textContent.includes("Capsule")).click()`);
  await attendre(s, `stats.wins > window.__w`, 4000);
  verifier(await s.js(`stats.wins === window.__w + 1`), "« Combats gagnés » compte une capture");
  // Quête de PNJ : jamais dans les 3 rangées avant la Veillée (rangée 8 sur 10, 12 sur 15), trop tard.
  const quetes = await s.js(`(() => { startGame(LINES[0]); let q = 0;
    for(let i = 0; i < 30; i++){ quest = null; const n = Object.assign({}, routeMap.rows[longueurRun() - 3][0], {kind: "npc", npc: 0});
      run.pos = n.id; run.phase = "node"; run.encours = {id: n.id}; showNpc(n); if(run.encours.pnj.quete) q++; }
    return q; })()`);
  verifier(quetes === 0, "PNJ 3 rangées avant la Veillée : pas de quête [" + quetes + " sur 30]");

  console.log("Groupe 4 : clavier");
  await neuf(s);
  // Deux cases atteignables de même nature : des noms différents au clavier.
  const nomsCases = await s.js(`(() => { startGame(LINES[0]); const r1 = routeMap.rows[1];
    r1.forEach(n => n.kind = "wild"); showMap();
    return [...document.querySelectorAll("#map .map-node.s-atteignable")].map(b => b.getAttribute("aria-label")); })()`);
  verifier(nomsCases.length < 2 || new Set(nomsCases).size === nomsCases.length, "cases de même nature : noms distincts [" + nomsCases.join(" | ") + "]");
  // Champ « Code » du campement : un nom, et B en sort.
  await s.js(`enterCamp("camp"); document.querySelector("#btn-save").click()`);
  verifier(await s.js(`!!document.querySelector("#save-output").getAttribute("aria-label")`), "le code du campement a un nom pour les lecteurs d'écran");
  await s.js(`document.querySelector("#save-output").focus()`);
  await touche(s, "Escape");
  verifier(await s.js(`document.activeElement.id !== "save-output" && document.activeElement !== document.body`), "B sort du code du campement [" + await focus(s) + "]");
  // ▼ depuis la dernière créature arrive sur « Reprendre la route », pas sous l'écran.
  await s.js(`team.push(makeMon(LINES[1], 0, 5), makeMon(LINES[2], 0, 5)); box.push(makeMon(LINES[3], 0, 5)); renderCamp();
    [...document.querySelectorAll("#camp-box .crow button:not(:disabled)")].pop().focus()`);
  let vu = [];
  for(let i = 0; i < 4; i++){ await touche(s, "ArrowDown"); vu.push(await s.js(`document.activeElement.id || document.activeElement.dataset.geste || document.activeElement.className`)); if(vu[vu.length - 1] === "btn-resume") break; }
  verifier(vu.includes("btn-resume"), "campement : ▼ mène à « Reprendre la route » [" + vu.join(" → ") + "]");
  // Le curseur reste après « Plus tard » ou « D'accord » au campement.
  await s.js(`document.querySelector("#camp-npc").innerHTML = ""; document.querySelector("#camp-npc").appendChild(npcBox(0, "Test", [{label: "…d'accord ?", fn: () => viderPnjCamp()}]));
    document.querySelector("#camp-npc button").focus(); document.querySelector("#camp-npc button").click()`);
  verifier(await s.js(`document.activeElement !== document.body && !!document.activeElement.closest("#v-camp")`), "après « D'accord », le curseur reste au campement [" + await focus(s) + "]");
  // Monstridex : ▼ fait défiler la liste au lieu de sortir de l'écran.
  await s.js(`document.querySelector("#btn-dex").click()`);
  await pause(100);
  await touche(s, "ArrowDown"); await touche(s, "ArrowDown");
  verifier(await s.js(`document.querySelector("#v-dex").scrollTop > 0 && !!document.activeElement.closest("#v-dex")`), "Monstridex : ▼ fait défiler la liste [" + await s.js(`document.querySelector("#v-dex").scrollTop`) + ", " + await focus(s) + "]");
  // Un A de trop en arrivant sur un écran de fin ou sur la carte ne choisit rien.
  await s.js(`startGame(LINES[0]); run.reserve = 40; run.part = 20; run.duree = 1000; window.__r = run.reserve; renderEnd()`);
  await touche(s, "Enter");
  verifier(await s.js(`run.reserve === window.__r && document.querySelector("#v-route-end").classList.contains("on")`), "A juste à l'arrivée sur la fin de Route ne donne pas la réserve");

  console.log("Groupe 4 : classement et import");
  await neuf(s);
  // Routes enchaînées : le temps inscrit est celui de toutes les Routes.
  await s.js(`startGame(LINES[0]); run.tempsJeu = 100000; run.depuis = Date.now(); window.__t1 = 100000; nextRoute();
    run.tempsJeu = 50000; run.depuis = Date.now(); localStorage.setItem("route1.nom", "TOT");
    run.pos = routeMap.rows[10][0].id; run.path = [run.pos]; endRoute("win")`);
  await pause(300);
  await s.js(`[...document.querySelectorAll(".view.on button")].find(x => x.textContent.startsWith("Inscrire"))?.click(); document.querySelector("#btn-nom-ok")?.click()`);
  await pause(200);
  const t = await s.js(`scores().routes.map(e => e.routes + ":" + e.temps)`);
  verifier(t.length === 1 && t[0].startsWith("2:") && +t[0].split(":")[1] >= 150000, "Routes enchaînées : temps cumulé [" + t.join(", ") + "]");
  // Ancien code d'une seule partie : il ne vide pas les statistiques ni le Monstridex.
  await neuf(s);
  await s.js(`stats.wins = 42; stats.caught = {aquarin: 1}; sauverProfil(); startInfini(LINES[1])`);
  await attendre(s, `!!lireSauvegarde("infini")`);
  const vieux = await s.js(`(() => { const d = lireCode(lireSauvegarde("infini")); d.stats = {wins: 1}; d.v = 2; return btoa(unescape(encodeURIComponent(JSON.stringify(d)))); })()`);
  await s.js(`importer(${JSON.stringify(vieux)})`);
  verifier(await s.js(`stats.wins >= 42 && !!stats.caught.aquarin`), "ancien code : statistiques et Monstridex gardés [" + await s.js(`stats.wins`) + "]");
  // Sauvegarde complète : le défi du jour fait suit le code.
  await s.js(`localStorage.setItem("route1.quotidien", JSON.stringify({jour: jourDuDefi(), gagne: 0, rangee: 3, temps: 1000}))`);
  const complet = await s.js(`codeComplet()`);
  await s.js(`localStorage.removeItem("route1.quotidien"); importer(${JSON.stringify(complet)})`);
  verifier(await s.js(`!!defiDuJour()`), "sauvegarde complète : le défi du jour fait est dans le code");
  // Série infinie remplacée : elle entre au classement avant de disparaître.
  await neuf(s);
  await s.js(`localStorage.setItem("route1.nom", "MAX"); startInfini(LINES[0]); streak = 6; autoSave()`);
  await s.js(`show("#v-title"); nouvellePartie("infini"); document.querySelector("#confirm-oui").click()`);
  await pause(100);
  verifier(await s.js(`scores().infini.some(e => e.serie === 6)`), "série infinie remplacée : gardée au classement");

  console.log("Q4 : Routes de 15 rangées, Quotidien de 10");
  await neuf(s);
  await s.js(`startGame(LINES[0])`);
  await attendre(s, `document.querySelector("#v-map").classList.contains("on") && !busy`);
  const longue = JSON.parse(await s.js(`JSON.stringify({rangees: routeMap.rows.length, longueur: run.longueur,
    barre: document.querySelector("#bar-route").textContent.replace(/\\s+/g, " ").trim()})`));
  verifier(longue.rangees === 16 && longue.longueur === 15, "une Route a 15 rangées [" + longue.rangees + "]");
  verifier(/\/15/.test(longue.barre), "la barre affiche /15 [" + longue.barre + "]");
  // Toutes les cases sont dessinées, et la fenêtre monte jusqu'au gardien.
  verifier(await s.js(`document.querySelectorAll("#map .map-node").length === routeMap.rows.flat().length`),
    "la carte dessine les 15 rangées [" + await s.js(`document.querySelectorAll("#map .map-node").length + " cases sur " + routeMap.rows.flat().length`) + "]");
  await s.js(`run.pos = "r13c0"; run.path.push("r13c0"); renderMap(); cadrerIci()`);
  verifier(await s.js(`!!document.querySelector('#map .map-node[data-id="r14c0"].s-atteignable')`), "rangée 13 : la Veillée est atteignable à l'écran");
  // Veillée à la rangée 14 : le campement s'y appelle Veillée.
  await s.js(`run.pos = "r14c0"; enterCamp("vigil")`);
  await attendre(s, `document.querySelector("#v-camp").classList.contains("on")`);
  verifier(await s.js(`document.querySelector("#camp-title").textContent.includes("Veillée")`), "rangée 14 : Veillée");
  // Le code garde la longueur ; un ancien code sans longueur recharge une carte de 10 rangées.
  const code15 = await s.js(`saveCode()`);
  verifier(await s.js(`loadCode(${JSON.stringify(code15)}).ok && routeMap.rows.length === 16 && run.longueur === 15`), "un code de Route longue se recharge à 15 rangées");
  // (au départ : la position r14c0 de la Veillée n'existe pas sur une carte de 10 rangées)
  verifier(await s.js(`(() => { startGame(LINES[0]); const d = JSON.parse(decodeURIComponent(escape(atob(saveCode())))); delete d.run.longueur;
    const r = loadCode(btoa(unescape(encodeURIComponent(JSON.stringify(d))))); return r.ok && routeMap.rows.length === 11 && longueurRun() === 10; })()`),
    "un code d'avant (sans longueur) se recharge à 10 rangées");
  // Route suivante : même longueur.
  await s.js(`startGame(LINES[0]); nextRoute()`);
  verifier(await s.js(`routeMap.rows.length === 16 && run.palier === 1`), "Route suivante : toujours 15 rangées");
  // Route suivante générée (D56) : un nouvel environnement, nommé, retrouvé par le code.
  const gen = JSON.parse(await s.js(`(() => { showMap(); const id = run.routeId, titre = document.querySelector("#map-title").textContent;
    const c = saveCode(); startGame(LINES[2]); const r = loadCode(c);
    return JSON.stringify({id, titre, nom: routeDef(id).nom, ok: r.ok && run.routeId === id && routeMap.rows.length === 16}); })()`));
  verifier(gen.id.startsWith("gen-") && gen.titre.toLowerCase().startsWith(gen.nom.toLowerCase()), "Route suivante : environnement généré, nommé [" + gen.titre + "]");
  verifier(gen.ok, "une Route générée se recharge depuis son code");
  // Quotidien : 10 rangées.
  await neuf(s);
  await s.js(`startQuotidien()`);
  await attendre(s, `document.querySelector("#v-map").classList.contains("on") && !busy`);
  verifier(await s.js(`routeMap.rows.length === 11 && document.querySelector("#bar-route").textContent.includes("/10")`), "le Quotidien garde 10 rangées");

  console.log("Q7 : une évolution en soutien a sa scène à la fin du combat");
  await neuf(s); await combat(s);
  // Le soutien est à 1 XP de son niveau d'évolution ; l'adversaire tombe au premier coup.
  await s.js(`team[0] = makeMon(LINES[0], 2, 30); team[0].atk = 999; active = 0; spawnPlayer();
    const m = makeMon(LINES[1], 0, 8); m.xp = xpNeed(m) - 1; team.push(m); window.__soutien = stage(m).name;
    [...document.querySelectorAll("#actions button")].find(b => b.textContent.includes("Attaque")).click()`);
  await attendre(s, `[...document.querySelectorAll("#actions button")].some(b => b.textContent.includes("Retour"))`);
  await s.js(`document.querySelector("#actions button:not([disabled])").click()`);
  const vuScene = await attendre(s, `!document.querySelector("#scene").hidden`, 15000);
  verifier(vuScene && await s.js(`document.querySelector("#scene-txt").textContent.includes(window.__soutien)`),
    "la scène d'évolution s'ouvre pour la créature en soutien");
  for(let k = 0; k < 100 && await s.js(`document.querySelector("#scene-ok").hidden`); k++) await pause(100);
  await s.js(`document.querySelector("#scene-ok").click()`);
  verifier(await s.js(`team[1].si === 1 && document.querySelector("#scene").hidden`), "après la scène, la créature a évolué et le jeu reprend");

  console.log("Q9 : choix de scène en négatif, chiffres de dégâts à l'encre");
  await neuf(s);
  // Sans fenêtre, la page n'a pas le focus et :focus ne s'applique pas : on l'émule.
  await s.cdp("Emulation.setFocusEmulationEnabled", {enabled: true});
  const q9 = JSON.parse(await s.js(`(() => { startGame(LINES[0]); show("#v-event");
    const zone = document.querySelector("#event-box"); zone.replaceChildren(npcBox(0, "Test", [{label: "Un", fn(){}}, {label: "Deux", fn(){}}]));
    const [a, b] = zone.querySelectorAll("button"); a.focus();
    const fa = getComputedStyle(a).backgroundColor, fb = getComputedStyle(b).backgroundColor;
    floatText("#f-enemy", "-12", "#e8d84a"); const t = document.querySelector(".zztxt");
    const encre = getComputedStyle(document.documentElement).getPropertyValue("--ink").trim();
    return JSON.stringify({fa, fb, couleur: getComputedStyle(t).color, encre, actif: document.activeElement === a, vue: document.querySelector(".view.on").id}); })()`));
  verifier(q9.fa !== q9.fb, "le choix sous le curseur change de fond [" + q9.fa + " / " + q9.fb + " / actif " + q9.actif + " " + q9.vue + "]");
  verifier(q9.fb === "rgba(0, 0, 0, 0)" || q9.fb === "transparent", "les autres choix sont en encre sur l'écran [" + q9.fb + "]");
  verifier(q9.couleur !== "rgb(232, 216, 74)", "le chiffre de dégâts n'est pas en couleur pâle [" + q9.couleur + "]");

  console.log("Q9 : avec chaque police, en texte normal et grand, aucun écran fixe ne défile");
  await neuf(s);
  const deb = await s.js(`(async () => { const out = [];
    const feuillet = (v, i) => v.querySelectorAll(":scope > .feuillet").forEach((f, k) => f.hidden = k !== i);
    for(const t of TAILLES_TEXTE) for(const p of POLICES){
      appliquerTexte(t);
      appliquerPolice(p); await document.fonts.ready;
      for(const id of ["#v-title", "#v-apropos", "#v-commandes", "#v-types", "#v-credits", "#v-pick", "#v-modes", "#v-projet", "#v-donnees", "#v-load"]){
        show(id); const v = document.querySelector(id), n = Math.max(1, v.querySelectorAll(":scope > .feuillet").length);
        for(let i = 0; i < n; i++){ if(n > 1) feuillet(v, i); if(v.scrollHeight > v.clientHeight + 1) out.push(t.id + " " + p.nom + " " + id + (n > 1 ? "#" + (i + 1) : "")); }
      }
    }
    appliquerTexte(TAILLES_TEXTE[0]); appliquerPolice(POLICES[0]); show("#v-title"); return out.join(", "); })()`);
  verifier(!deb, "aucun débordement, toutes polices [" + deb + "]");
  // Combat : chaque action tient dans son bouton, le message dans sa boîte, en normal comme en grand.
  await combat(s);
  const debCombat = await s.js(`(async () => { const out = [];
    for(const t of TAILLES_TEXTE) for(const p of POLICES){
      appliquerTexte(t); appliquerPolice(p); await document.fonts.ready;
      for(const b of document.querySelectorAll("#actions, #actions .act, .msgbox"))
        if(b.scrollWidth > b.clientWidth + 1 || b.scrollHeight > b.clientHeight + 1) out.push(t.id + " " + p.nom + " " + (b.id || b.textContent.trim().slice(0, 12)));
    }
    appliquerTexte(TAILLES_TEXTE[0]); appliquerPolice(POLICES[0]); return out.join(", "); })()`);
  verifier(!debCombat, "combat : actions et message tiennent, toutes polices et tailles [" + debCombat + "]");
  // Carte : chaque case garde son libellé entier, en normal comme en grand.
  await neuf(s);
  await s.js(`startGame(LINES[0])`);
  await attendre(s, `document.querySelector("#v-map").classList.contains("on")`);
  const debCarte = await s.js(`(async () => { const out = [];
    for(const t of TAILLES_TEXTE) for(const p of POLICES){
      appliquerTexte(t); appliquerPolice(p); await document.fonts.ready;
      for(const n of document.querySelectorAll("#map .map-node"))
        if(n.scrollWidth > n.clientWidth + 1) out.push(t.id + " " + p.nom + " " + n.textContent.trim().slice(0, 12));
    }
    appliquerTexte(TAILLES_TEXTE[0]); appliquerPolice(POLICES[0]); return [...new Set(out)].join(", "); })()`);
  verifier(!debCarte, "carte : chaque case garde son libellé entier, toutes polices et tailles [" + debCarte + "]");

  console.log("Q8 : un bouton du jeu ouvre le fichier");
  await neuf(s);
  verifier(await s.js(`(() => { let ouvert = false; const f = document.querySelector("#save-file");
    f.click = () => { ouvert = true; }; document.querySelector("#btn-ouvrir-fichier").click();
    return ouvert && f.hidden; })()`), "« Ouvrir un fichier » ouvre le sélecteur, le champ natif reste caché");

  console.log("Q10 : le Quotidien s'annonce avant de partir");
  await neuf(s);
  await s.js(`show("#v-title"); document.querySelector("#titre-quotidien").focus(); ouvrirQuotidien()`);
  const annonce = JSON.parse(await s.js(`JSON.stringify({ouvert: !document.querySelector("#confirm").hidden,
    texte: document.querySelector("#confirm-txt").textContent, focus: document.activeElement.id,
    carte: document.querySelector("#v-map").classList.contains("on")})`));
  verifier(annonce.ouvert && !annonce.carte && /une seule tentative/i.test(annonce.texte) && /\d\d\/\d\d/.test(annonce.texte),
    "annonce : date et une seule tentative, avant la carte [" + annonce.texte + "]");
  verifier(annonce.focus === "confirm-oui", "le curseur est sur « Partir » [" + annonce.focus + "]");
  await pause(350);
  await touche(s, "Enter");
  verifier(await attendre(s, `document.querySelector("#v-map").classList.contains("on") && run.quotidien`, 3000), "A part sur la carte du jour");
  // B renonce : retour au titre, rien n'est lancé.
  await neuf(s);
  await s.js(`show("#v-title"); document.querySelector("#titre-quotidien").focus(); ouvrirQuotidien()`);
  await touche(s, "Escape");
  verifier(await s.js(`document.querySelector("#confirm").hidden && document.querySelector("#v-title").classList.contains("on") && !lireSauvegarde("quotidien")`),
    "B renonce sans lancer le défi");

  console.log("Décors : options Fond et Console, fonds de combat, icônes de carte");
  await neuf(s);
  await s.js(`show("#v-options")`);
  const lignes = await s.js(`[...document.querySelectorAll("#v-options .opt-ligne")].map(b => b.id).join(",")`);
  verifier(lignes === "opt-police,opt-texte,opt-fond,opt-console", "Options : police, texte, fond, console [" + lignes + "]");
  // Au clavier : ▼ passe à la ligne Texte ; ▶ y choisit Grand, ◀ revient à Normal.
  await s.js(`document.querySelector("#opt-police").focus()`);
  await touche(s, "ArrowDown");
  await touche(s, "ArrowRight");
  const grand = JSON.parse(await s.js(`JSON.stringify({f: document.activeElement.id, t: document.documentElement.dataset.texte,
    adj: getComputedStyle(document.querySelector(".msgbox")).fontSizeAdjust, nom: document.querySelector("#opt-texte").getAttribute("aria-label")})`));
  verifier(grand.f === "opt-texte" && grand.t === "grand" && /0\.9/.test(grand.adj) && /Taille du texte : Grand/.test(grand.nom),
    "▼ ▶ : texte Grand, appliqué à l'écran et annoncé [" + grand.t + " " + grand.adj + "]");
  await touche(s, "ArrowLeft");
  // ▼ passe à la ligne Fond, ▶ change de fond.
  await touche(s, "ArrowDown");
  verifier(await s.js(`document.activeElement.id`) === "opt-fond", "▼ mène à la ligne Fond");
  await touche(s, "ArrowRight");
  const fond = JSON.parse(await s.js(`JSON.stringify({id: document.documentElement.dataset.fond, img: getComputedStyle(document.body).backgroundImage.includes("fond-page-jour"),
    sentier: getComputedStyle(document.querySelector(".sentier")).display, val: document.querySelector("#opt-fond .opt-val").textContent,
    nom: document.querySelector("#opt-fond").getAttribute("aria-label")})`));
  verifier(fond.id === "jour" && fond.img && fond.val === "Jour", "▶ passe au fond Jour [" + fond.id + " " + fond.val + "]");
  verifier(fond.sentier === "none", "le sentier de nuit se retire sous un fond dessiné");
  verifier(/Fond de page : Jour/.test(fond.nom), "le lecteur d'écran entend le fond choisi [" + fond.nom + "]");
  // ▼ puis ◀ : couleur de console précédente (en boucle : la dernière de la liste).
  await touche(s, "ArrowDown");
  const avantCoque = await s.js(`getComputedStyle(document.querySelector(".console")).backgroundImage`);
  await touche(s, "ArrowLeft");
  const coque = JSON.parse(await s.js(`JSON.stringify({id: document.documentElement.dataset.console, img: getComputedStyle(document.querySelector(".console")).backgroundImage,
    ecran: getComputedStyle(document.querySelector(".screen")).backgroundColor})`));
  verifier(coque.id === "violet" && coque.img !== avantCoque, "◀ change la couleur de la coque [" + coque.id + "]");
  verifier(coque.ecran === "rgb(233, 229, 205)", "l'écran garde sa couleur [" + coque.ecran + "]");
  // Clic sur une ligne : valeur suivante.
  await s.js(`document.querySelector("#opt-console").click()`);
  verifier(await s.js(`document.documentElement.dataset.console`) === "indigo", "un clic passe à la couleur suivante");
  await s.js(`document.querySelector("#opt-console").click()`);
  // Gardés au rechargement.
  await s.cdp("Page.reload");
  await attendre(s, `typeof startGame === "function" && document.readyState === "complete"`);
  verifier(await s.js(`document.documentElement.dataset.fond + " " + document.documentElement.dataset.console`) === "jour gris",
    "fond et console gardés au rechargement");
  verifier(await s.js(`(() => { show("#v-options"); const v = document.querySelector("#v-options"); return v.scrollHeight <= v.clientHeight + 1; })()`),
    "l'écran Options ne défile pas");
  // Combat : le fond du milieu de la zone.
  await neuf(s);
  await s.js(`startGame(LINES[0]); enterNode(routeMap.rows[1].find(n => n.kind === "wild")?.id || routeMap.rows[1][0].id)`);
  await pause(400);
  const arene = JSON.parse(await s.js(`JSON.stringify({fond: document.querySelector("#arena").dataset.fond || "", img: getComputedStyle(document.querySelector("#arena")).backgroundImage.includes("fond-lisiere-herbes")})`));
  verifier(arene.fond === "lisiere-herbes" && arene.img, "un combat de la rangée 1 se joue sur les herbes de la Lisière [" + arene.fond + "]");
  // Carte : des icônes dessinées, plus de symbole de texte.
  await neuf(s);
  await s.js(`startGame(LINES[0])`);
  await attendre(s, `document.querySelector("#v-map").classList.contains("on")`);
  const cases = JSON.parse(await s.js(`JSON.stringify([...document.querySelectorAll("#map .map-node")].map(b => ({k: b.className, ico: !!b.querySelector(".ico"), ic: !!b.querySelector(".ic")})))`));
  verifier(cases.length > 0 && cases.every(c => c.ico && !c.ic), "chaque case porte une icône dessinée");

  console.log("Téléphone : même écran qu'en grand, mis à l'échelle ; la capsule vise juste");
  // Téléphone de 390 px : la console garde sa mise en page de 470 px, réduite d'un bloc
  // (comme une console qu'on tient), au lieu de se resserrer et de chevaucher les créatures.
  await s.cdp("Emulation.setDeviceMetricsOverride", {width: 390, height: 844, deviceScaleFactor: 2, mobile: true});
  await neuf(s);
  await combat(s);
  const tel = JSON.parse(await s.js(`(() => {
    const c = document.querySelector(".console"), ar = document.querySelector("#arena"), e = document.querySelector("#f-enemy");
    const vise = arenaPos(e);
    return JSON.stringify({largeur: c.offsetWidth, debord: document.documentElement.scrollWidth - innerWidth,
      dehors: Math.max(0, c.getBoundingClientRect().right - innerWidth, -c.getBoundingClientRect().left),
      ecartX: Math.abs(vise.x - (e.offsetLeft + e.offsetWidth / 2)), ecartY: Math.abs(vise.y - (e.offsetTop + e.offsetHeight / 2))});
  })()`));
  verifier(tel.largeur === 470, "la console garde sa largeur de dessin, 470 px [" + tel.largeur + "]");
  verifier(tel.dehors === 0, "la console tient entière dans la largeur du téléphone [" + tel.dehors + " px dehors]");
  verifier(tel.debord <= 0, "rien ne dépasse de l'écran du téléphone [" + tel.debord + " px]");
  verifier(tel.ecartX < 2 && tel.ecartY < 2, "la capsule vise le centre de la créature malgré la mise à l'échelle [" + tel.ecartX.toFixed(1) + ", " + tel.ecartY.toFixed(1) + "]");
  await s.cdp("Emulation.clearDeviceMetricsOverride");

  verifier(s.erreurs.length === 0, "aucune erreur dans la console" + (s.erreurs.length ? " : " + s.erreurs.slice(0, 3).join(" | ") : ""));
  s.ws.close();
}finally{
  proc.kill();
}
console.log(bilan.echecs ? `\n${bilan.echecs} échec(s)` : "\nTout est passé.");
process.exit(bilan.echecs ? 1 : 0);
