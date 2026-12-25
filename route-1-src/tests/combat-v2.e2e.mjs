// Tests de la refonte du combat (version 1.1.0, D62) : attaques façon 2-E, menu façon 4-A,
// panneau qui alterne texte et menu (3-B). Écrits avant le code, vus en échec d'abord.
// Usage, depuis route-1-src : node tests/combat-v2.e2e.mjs
import {fileURLToPath} from "node:url";
import path from "node:path";
import {pause, bilan, verifier, navigateur, session, attendre} from "./cdp.mjs";

const SRC = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const PORT = 9343, PROFIL = "/tmp/route1-combat-v2-profil";

// Vraie touche du clavier, comme un joueur.
const CODES = {ArrowUp: 38, ArrowDown: 40, ArrowLeft: 37, ArrowRight: 39, Enter: 13};
async function touche(s, key){
  const k = {key, code: key, windowsVirtualKeyCode: CODES[key]};
  await s.cdp("Input.dispatchKeyEvent", {type: "keyDown", ...k, text: key === "Enter" ? "\r" : undefined});
  await s.cdp("Input.dispatchKeyEvent", {type: "keyUp", ...k});
  await pause(30);
}
const libelleFocus = s => s.js(`(document.activeElement.textContent || "").trim()`);

// Page neuve, données effacées, puis un combat en mode infini, menu prêt.
async function combat(s){
  await s.cdp("Page.navigate", {url: "file://" + path.join(SRC, "index.html")});
  await attendre(s, `typeof startGame === "function" && document.readyState === "complete"`);
  await s.js(`localStorage.clear()`);
  await s.cdp("Page.reload");
  await attendre(s, `typeof startGame === "function" && document.readyState === "complete"`);
  s.erreurs.length = 0;
  await s.js(`startInfini(LINES[0])`);
  await attendre(s, `!busy && [...document.querySelectorAll("#actions button")].some(b => !b.disabled)`);
}
// Boîte d'un élément, en coordonnées de page.
const BOITE = `const bo = e => { const r = e.getBoundingClientRect(); return {l:r.left, r:r.right, t:r.top, b:r.bottom, w:r.width, h:r.height}; };`;

const {proc, url} = await navigateur(PORT, PROFIL);
try{
  const s = await session(url);

  console.log("3-B : le panneau montre le texte ou le menu, jamais les deux");
  await combat(s);
  const menu = await s.js(`(() => { ${BOITE}
    const msg = document.querySelector("#msg"), act = document.querySelector("#actions"), pan = document.querySelector("#panel");
    return {msgVu: msg.getClientRects().length > 0, actH: bo(act).h, panH: bo(pan).h, actB: bo(act).b, panB: bo(pan).b}; })()`);
  verifier(!menu.msgVu, "menu affiché : le message d'arrivée a disparu");
  verifier(menu.actH >= menu.panH - 2 && menu.actB <= menu.panB + 1, "le menu prend toute la hauteur du panneau [" + menu.actH.toFixed(0) + " / " + menu.panH.toFixed(0) + "]");
  const texte = await s.js(`(async () => { ${BOITE}
    const p = say("Essai de message", 400); await new Promise(r => setTimeout(r, 60));
    const msg = document.querySelector("#msg"), act = document.querySelector("#actions"), pan = document.querySelector("#panel");
    const r = {msgVu: msg.getClientRects().length > 0, actVu: act.getClientRects().length > 0, msgH: bo(msg).h, panH: bo(pan).h};
    await p; return r; })()`);
  verifier(texte.msgVu && !texte.actVu, "texte en cours : le message seul est affiché");
  verifier(texte.msgH >= texte.panH - 2, "le message prend toute la hauteur du panneau [" + texte.msgH.toFixed(0) + " / " + texte.panH.toFixed(0) + "]");
  const hPan = await s.js(`getComputedStyle(document.querySelector("#panel")).height`);
  verifier(Math.abs(parseFloat(hPan) - 178) < .5, "le panneau garde sa hauteur de 178 px [" + hPan + "]");

  console.log("4-A : Attaque et Équipe à gauche, objets à droite, à part");
  await combat(s);
  const m4 = await s.js(`(() => { ${BOITE}
    const bs = [...document.querySelectorAll("#actions .act")], b = n => bs.find(x => x.textContent.includes(n));
    const [att, eq, cap, pot, rap] = ["Attaque", "Équipe", "Capsule", "Potion", "Rappel"].map(n => b(n) && bo(b(n)));
    const sep = document.querySelector("#actions .separateur");
    return {ok: !!(att && eq && cap && pot && rap), att, eq, cap, pot, rap, sep: !!sep && sep.getClientRects().length > 0,
      focus: (document.activeElement.textContent || "").trim(), ordre: bs.map(x => x.textContent.trim().split(/\\s/)[0])}; })()`);
  verifier(m4.ok, "les cinq choix sont là [" + m4.ordre + "]");
  if(m4.ok){
    verifier(m4.eq.t >= m4.att.b - 1 && Math.abs(m4.eq.l - m4.att.l) < 2, "Équipe est sous Attaque, dans la même colonne");
    verifier(m4.att.h > m4.cap.h * 1.5, "Attaque est le plus grand choix [" + m4.att.h.toFixed(0) + " contre " + m4.cap.h.toFixed(0) + "]");
    const droite = [m4.cap, m4.pot, m4.rap];
    verifier(droite.every(o => o.l > m4.att.r + 8), "Capsule, Potion et Rappel sont à droite, écartés de la colonne d'Attaque");
    verifier(m4.cap.b <= m4.pot.t + 1 && m4.pot.b <= m4.rap.t + 1, "Capsule, Potion, Rappel l'un sous l'autre");
  }
  verifier(m4.sep, "un séparateur visible sépare les objets");
  verifier(m4.focus.includes("Attaque"), "le curseur part sur Attaque [" + m4.focus + "]");
  verifier(m4.ordre.join(" ").startsWith("⚔ Attaque") || m4.ordre[0].includes("Attaque") || m4.ordre[1] === "Attaque", "Attaque est le premier choix dans l'ordre de lecture");
  // Au clavier : ▼ d'Attaque mène à Équipe, ▶ mène aux objets, sans jamais quitter le menu.
  await s.js(`[...document.querySelectorAll("#actions .act")].find(x => x.textContent.includes("Attaque")).focus()`);
  await touche(s, "ArrowDown");
  verifier((await libelleFocus(s)).includes("Équipe"), "▼ depuis Attaque : Équipe [" + await libelleFocus(s) + "]");
  await s.js(`[...document.querySelectorAll("#actions .act")].find(x => x.textContent.includes("Attaque")).focus()`);
  await touche(s, "ArrowRight");
  verifier(/Capsule|Potion|Rappel/.test(await libelleFocus(s)), "▶ depuis Attaque : un objet [" + await libelleFocus(s) + "]");

  console.log("2-E : attaques sur une ligne, icône et bord du type, « Puiss. »");
  await combat(s);
  await s.js(`[...document.querySelectorAll("#actions .act")].find(x => x.textContent.includes("Attaque")).click()`);
  await attendre(s, `[...document.querySelectorAll("#actions button")].some(b => b.textContent.includes("Retour"))`);
  const att = await s.js(`(() => { ${BOITE}
    const p = player(), bs = [...document.querySelectorAll("#actions .act:not(.retour)")], ret = document.querySelector("#actions .retour");
    return {n: bs.length, attendu: p.moves.length, ret: ret && bo(ret), boutons: bs.map((b, i) => { const m = moveOf(p, i), nom = b.querySelector(".nom");
      return {texte: b.textContent.trim(), icone: !!b.querySelector("svg.tico"), bord: getComputedStyle(b).borderTopColor,
        couleur: TYPE_COLORS[m.t], puiss: m.p, type: m.t, aria: b.getAttribute("aria-label") || "", lignes: nom ? nom.getClientRects().length : 0, bo: bo(b)}; })}; })()`);
  verifier(att.n === att.attendu, "une case par attaque [" + att.n + "]");
  const hex = c => { const m = /rgb\((\d+), (\d+), (\d+)\)/.exec(c); return m ? "#" + m.slice(1).map(x => (+x).toString(16).padStart(2, "0")).join("") : c; };
  for(const b of att.boutons){
    verifier(b.icone, "« " + b.texte + " » porte l'icône de son type (" + b.type + ")");
    verifier(hex(b.bord) === b.couleur.toLowerCase(), "« " + b.texte + " » a un bord de la couleur " + b.type + " [" + hex(b.bord) + "]");
    verifier(b.texte.includes("Puiss. " + b.puiss), "« " + b.texte + " » affiche « Puiss. " + b.puiss + " »");
    verifier(b.lignes === 1, "le nom tient sur une ligne [" + b.texte + "]");
    verifier(b.aria.includes(b.type) && b.aria.includes(String(b.puiss)), "le lecteur d'écran entend le type et la puissance [" + b.aria + "]");
  }
  if(att.ret) verifier(att.boutons.every(b => att.ret.l >= b.bo.r - 1) && att.ret.h > att.boutons[0].bo.h * 1.5, "Retour seul à droite, sur toute la hauteur");

  // Toutes les attaques du jeu, toutes les polices, les deux tailles : chaque nom tient sur une
  // ligne et rien ne déborde de sa case.
  const deb = await s.js(`(async () => { const out = [];
    for(const t of TAILLES_TEXTE) for(const po of POLICES){
      appliquerTexte(t); appliquerPolice(po); await document.fonts.ready;
      for(const l of LINES) for(let si = 0; si < l.stages.length; si++){
        team[active] = makeMon(l, si, 30); moveMenu();
        for(const b of document.querySelectorAll("#actions .act")){
          const nom = b.querySelector(".nom");
          if(b.scrollWidth > b.clientWidth + 1 || b.scrollHeight > b.clientHeight + 1 || (nom && nom.getClientRects().length > 1))
            out.push(t.id + " " + po.nom + " " + b.textContent.trim().slice(0, 16));
        }
      }
    }
    appliquerTexte(TAILLES_TEXTE[0]); appliquerPolice(POLICES[0]); return [...new Set(out)].slice(0, 8).join(", "); })()`);
  verifier(!deb, "toutes les attaques tiennent sur une ligne, toutes polices et tailles [" + deb + "]");

  console.log("D63 : icônes du pack 1-Bit (Kenney, CC0)");
  await combat(s);
  const icMenu = await s.js(`(() => [...document.querySelectorAll("#actions .act")].map(b => {
    const sv = b.querySelector(".ic svg.ico1"); return (b.textContent.trim().split(/\\s/)[0]) + ":" + (sv ? sv.getAttribute("width") : "aucune"); }))()`);
  verifier(icMenu.every(x => !x.endsWith("aucune")), "chaque choix du menu porte son icône 1-Bit [" + icMenu + "]");
  verifier(icMenu.some(x => x.startsWith("Attaque:32")), "Attaque en grand, 32 px [" + icMenu.find(x => x.startsWith("Attaque")) + "]");
  // L'icône suit la couleur du texte : en négatif sous le curseur, elle passe au clair.
  const neg = await s.js(`(() => { const b = [...document.querySelectorAll("#actions .act")].find(x => x.textContent.includes("Attaque"));
    b.focus(); const c1 = getComputedStyle(b.querySelector("svg.ico1")).color, c2 = getComputedStyle(b).color; return c1 === c2; })()`);
  verifier(neg, "l'icône prend la couleur du texte du bouton");
  // État : l'icône s'ajoute au mot, le badge tient dans sa plaque.
  const etat = await s.js(`(() => { const out = [];
    for(const k of Object.keys(STATUS)){ team[active].status = {k, t:2}; refreshBars();
      const el = document.querySelector("#p-status"), pl = el.closest(".plate") || el.parentElement.parentElement, r = el.getBoundingClientRect(), rp = pl.getBoundingClientRect();
      if(!el.querySelector("svg.ico1")) out.push(k + " sans icône");
      if(r.right > rp.right + 1 || r.bottom > rp.bottom + 1) out.push(k + " déborde"); }
    team[active].status = null; refreshBars(); return out.join(", "); })()`);
  verifier(!etat, "chaque état a son icône et tient dans la plaque [" + etat + "]");
  // Carte : chaque case porte une icône 1-Bit, plus aucune image de l'ancienne planche.
  await s.js(`startGame(LINES[0])`);
  await attendre(s, `document.querySelector("#v-map").classList.contains("on")`);
  const carte = await s.js(`(() => { const ns = [...document.querySelectorAll("#map .map-node")];
    return {n: ns.length, sans: ns.filter(n => !n.querySelector("svg.ico1")).length,
      vieilles: [...document.querySelectorAll("*")].filter(e => /icones(-carte)?\\.png/.test(getComputedStyle(e).backgroundImage)).length}; })()`);
  verifier(carte.n > 0 && carte.sans === 0, "chaque case de la carte a son icône 1-Bit [" + carte.sans + " sur " + carte.n + " sans]");
  verifier(carte.vieilles === 0, "plus aucune icône des anciennes planches à l'écran [" + carte.vieilles + "]");

  verifier(s.erreurs.length === 0, "aucune erreur dans la console" + (s.erreurs.length ? " : " + s.erreurs.slice(0, 3).join(" | ") : ""));
  s.ws.close();
}finally{
  proc.kill();
}
console.log(bilan.echecs ? `\n${bilan.echecs} échec(s)` : "\nTout est passé.");
process.exit(bilan.echecs ? 1 : 0);
