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
  await touche(s, "Enter");
  verifier(await s.js(`!document.querySelector("#map-over").hidden`), "A ouvre le panneau Équipe");
  await touche(s, "Escape");
  verifier(await s.js(`document.querySelector("#map-over").hidden && !!document.activeElement.closest("#map") && document.activeElement.classList.contains("s-atteignable")`),
    "B le ferme et le curseur revient sur une case atteignable [" + await focus(s) + "]");
  await touche(s, "Enter");
  verifier(await s.js(`document.querySelector("#map-over").hidden`), "A ne rouvre pas le panneau");

  verifier(s.erreurs.length === 0, "aucune erreur dans la console" + (s.erreurs.length ? " : " + s.erreurs.slice(0, 3).join(" | ") : ""));
  s.ws.close();
}finally{
  proc.kill();
}
console.log(bilan.echecs ? `\n${bilan.echecs} échec(s)` : "\nTout est passé.");
process.exit(bilan.echecs ? 1 : 0);
