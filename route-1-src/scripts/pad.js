/* =================== CLAVIER ET PAVÉ FAÇON CONSOLE (D33) =================== */
// Tout se joue comme sur une console portable : les flèches déplacent le curseur entre les choix
// de l'écran, A (Entrée, Espace, Z) valide, B (Échap, X, Retour arrière) revient en arrière.
// Hors combat, le pavé sous l'écran donne les mêmes touches à la souris.

const TOUCHES = {ArrowUp:"haut", ArrowDown:"bas", ArrowLeft:"gauche", ArrowRight:"droite",
  z:"A", Z:"A", x:"B", X:"B", Escape:"B", Backspace:"B"};

// Calque actif : le panneau de carte s'il est ouvert, le menu de combat en combat, sinon l'écran.
function calque(){
  if(!$("#confirm").hidden) return $("#confirm");
  if(!$("#scene").hidden) return $("#scene");
  if(!$("#map-over").hidden) return $("#map-over");
  if(!$("#eq-combat").hidden) return $("#eq-combat");
  if($("#v-battle").classList.contains("on")) return $("#actions");
  return document.querySelector(".view.on");
}
// Choix possibles du calque : commandes actives et visibles, hors zone inerte.
function choix(){
  const c = calque();
  if(!c) return [];
  // Hors combat et hors panneau, les pilules sous le pavé et le bouton Menu sont aussi des choix
  // (D40, bug 4). En combat, le curseur reste dans le menu de l'écran (B1) : on y atteint les
  // pilules et Menu à la souris ou par Tab, jamais par une flèche de trop.
  const ecran = c.classList.contains("view");
  const pilules = ecran ? [...document.querySelectorAll("#pilules button")] : [];
  const menu = ecran || c.id === "map-over" ? [$("#btn-menu")] : [];
  return [...c.querySelectorAll("button, a[href], summary, textarea, input"), ...pilules, ...menu]
    .filter(el => !el.disabled && el.getClientRects().length && !el.closest("[inert]") && !el.inert);
}

// Curseur : le choix le plus proche dans la direction demandée, l'écart sur l'axe principal
// comptant moins que le décalage de côté (une colonne se descend sans sauter de colonne).
function deplacer(dir){
  const els = choix();
  if(!els.length) return;
  const cur = els.includes(document.activeElement) ? document.activeElement : null;
  if(!cur){ els[0].focus(); return; }
  // Sur la carte, ◀ ▶ passent d'une case atteignable à l'autre, en boucle, sans jamais tomber sur
  // les boutons du bandeau (bug 16) ; ▲ ▼ restent libres.
  if(cur.classList.contains("map-node") && (dir === "gauche" || dir === "droite")){
    const cases = els.filter(el => el.classList.contains("map-node"))
      .sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left);
    const i = cases.indexOf(cur), n = cases.length;
    if(n > 1) cases[(i + (dir === "droite" ? 1 : n - 1)) % n].focus({preventScroll:true});
    return;
  }
  const centre = el => { const r = el.getBoundingClientRect(); return {x:r.left + r.width/2, y:r.top + r.height/2}; };
  const c0 = centre(cur), vertical = dir === "haut" || dir === "bas";
  let meilleur = null, dMin = Infinity;
  for(const el of els){
    if(el === cur) continue;
    const c = centre(el), dx = c.x - c0.x, dy = c.y - c0.y;
    const sens = {haut: dy < -4, bas: dy > 4, gauche: dx < -4, droite: dx > 4}[dir];
    if(!sens) continue;
    const d = vertical ? Math.abs(dy) + 2*Math.abs(dx) : Math.abs(dx) + 2*Math.abs(dy);
    if(d < dMin){ dMin = d; meilleur = el; }
  }
  // Écran qui défile (campement, Monstridex) : sans choix plus haut, on remonte au texte du début ;
  // sans choix plus bas, on descend d'un cran. Le premier choix ramène aussi tout le haut à l'écran.
  const fenetre = cur.closest(".view, .map-over");
  if(!meilleur){
    if(fenetre && vertical) fenetre.scrollBy(0, dir === "haut" ? -fenetre.scrollHeight : 120);
    return;
  }
  // Descendre ou monter dans une rangée de boutons (bas du campement) mène à son premier choix,
  // « Reprendre la route », au lieu du plus proche en largeur, qui le faisait sauter (vague 2).
  const rangee = vertical && meilleur.closest(".center-row");
  if(rangee && !rangee.contains(cur)) meilleur = els.find(el => rangee.contains(el)) || meilleur;
  meilleur.focus({preventScroll:true});
  if(fenetre && meilleur === els[0]) fenetre.scrollTop = 0;
  else meilleur.scrollIntoView({block:"nearest"});
}

// B : fermer le panneau ouvert, sinon le bouton de retour du calque (data-retour ou « Retour »).
function retour(){
  if(!$("#confirm").hidden){ sfx.click(); fermerConfirm(); return; }
  if(!$("#scene").hidden){ if(!$("#scene-ok").hidden) $("#scene-ok").click(); return; }
  if(!$("#map-over").hidden){ closeMapPanel(); return; }
  if($("#v-title").classList.contains("on") && fermerSousMenu()) return;
  // Carte : B ramène le curseur sur la première case atteignable (bug 4), utile quand il s'est perdu.
  if($("#v-map").classList.contains("on")){ $("#map .map-node.s-atteignable")?.focus({preventScroll:true}); return; }
  const c = calque();
  const b = c && [...c.querySelectorAll("button")].find(x => x.hasAttribute("data-retour") || /Retour/.test(x.textContent));
  if(b && !b.disabled && b.getClientRects().length) b.click();
}

// A : valide le choix qui a le curseur ; sans curseur, le pose sur le premier choix.
function valider(){
  const els = choix();
  if(els.includes(document.activeElement)) document.activeElement.click();
  else els[0]?.focus();
}

function touche(t){
  if(t === "A" && aVerrouille()) return;
  // En combat, pendant un récit, A fait défiler le texte (comme Entrée ou un clic).
  if(t === "A" && busy && $("#v-battle").classList.contains("on")){ skipText = true; return; }
  // Pavé à la souris sur une initiale : mêmes gestes qu'au clavier (voir plus bas).
  const l = document.activeElement;
  // Options : ◀ ▶ changent la valeur de la ligne (police, fond, console) ; ▲ ▼ restent des déplacements.
  if(l?.dataset?.option && (t === "gauche" || t === "droite")){ changerOption(l.dataset.option, t === "droite" ? 1 : -1); return; }
  if(l?.classList?.contains("lettre")){
    const toutes = [...document.querySelectorAll("#v-nom .lettre")], i = toutes.indexOf(l);
    if(t === "haut" || t === "bas") tournerLettre(l, t === "haut" ? 1 : -1);
    else if(t === "A" || t === "droite") (toutes[i + 1] || $("#btn-nom-ok")).focus();
    else toutes[Math.max(0, i - 1)].focus();
    return;
  }
  if(t === "A") valider();
  else if(t === "B") retour();
  else deplacer(t);
}

if(typeof document.addEventListener === "function"){
  document.addEventListener("keydown", e => {
    if(e.ctrlKey || e.metaKey || e.altKey) return;
    if(aVerrouille() && ["Enter", " ", "z", "Z"].includes(e.key) && !e.target.matches?.("textarea, input")){ e.preventDefault(); return; }
    // Champ de saisie (bug 2). Un code en lecture seule n'est qu'un choix de plus : les flèches en
    // sortent. Dans un champ où l'on écrit, les flèches déplacent le texte, sauf ▲ au tout début et
    // ▼ à la toute fin, qui en sortent ; Échap en sort toujours, vers le choix suivant.
    // Un code en lecture seule : B en sort vers le choix du dessus (vague 2).
    if(e.key === "Escape" && e.target.matches?.("textarea[readonly]")){ e.preventDefault(); deplacer("haut"); return; }
    const saisie = e.target.matches?.("textarea, input") && !e.target.readOnly && e.target.type !== "file";
    if(saisie){
      const ta = e.target, debut = ta.selectionStart === 0 && ta.selectionEnd === 0,
        fin = ta.selectionStart === ta.value.length;
      if(e.key === "Escape" || (e.key === "ArrowUp" && debut) || (e.key === "ArrowDown" && fin)){
        e.preventDefault(); deplacer(e.key === "ArrowUp" ? "haut" : "bas");
      }
      return;
    }
    if(e.target.matches?.("textarea, input") && (e.key === "Enter" || e.key === " ")) return;
    // Entrée ou Espace sans curseur sur un choix : le curseur se pose (sur un bouton, le
    // navigateur valide de lui-même ; en combat, Entrée fait aussi défiler le texte).
    if((e.key === "Enter" || e.key === " ") && !choix().includes(document.activeElement)){
      if(!$("#v-battle").classList.contains("on") || !busy){ e.preventDefault(); valider(); }
      return;
    }
    if(e.target.dataset?.option && (e.key === "ArrowLeft" || e.key === "ArrowRight")){
      e.preventDefault(); changerOption(e.target.dataset.option, e.key === "ArrowRight" ? 1 : -1); return;
    }
    // Initiales : sur une lettre, ▲ ▼ la font tourner, une lettre tapée s'écrit et passe à la
    // suivante, Entrée valide (Z et X sont des lettres ici, pas A et B).
    if(e.target.classList?.contains("lettre")){
      const b = e.target, toutes = [...document.querySelectorAll("#v-nom .lettre")], i = toutes.indexOf(b);
      const suivante = () => (toutes[i + 1] || $("#btn-nom-ok")).focus();
      if(e.key === "ArrowUp" || e.key === "ArrowDown"){ e.preventDefault(); tournerLettre(b, e.key === "ArrowUp" ? 1 : -1); return; }
      // ◀ ▶ vont directement à la lettre voisine (bug 17 : plus de touche perdue en chemin).
      if(e.key === "ArrowLeft"){ e.preventDefault(); toutes[Math.max(0, i - 1)].focus(); return; }
      if(e.key === "ArrowRight"){ e.preventDefault(); suivante(); return; }
      if(/^[a-z]$/i.test(e.key)){ e.preventDefault(); majLettre(b, e.key.toUpperCase()); $("#nom-live").textContent = b.textContent;
        suivante(); return; }
      if(e.key === "Enter" || e.key === " "){ e.preventDefault(); suivante(); return; }
      if(e.key === "Escape" || e.key === "Backspace"){ e.preventDefault(); toutes[Math.max(0, i - 1)].focus(); return; }
    }
    const t = TOUCHES[e.key];
    if(!t) return;
    e.preventDefault();
    touche(t);
  });
  // Espace valide un bouton au relâchement : le verrou de A doit aussi couvrir cet instant.
  document.addEventListener("keyup", e => { if(e.key === " " && aVerrouille()) e.preventDefault(); });
  // Pavé sous l'écran : mêmes actions que le clavier. Il ne prend pas le focus (mousedown), pour
  // que le curseur reste sur le choix de l'écran.
  document.querySelectorAll("#pad [data-touche]").forEach(b => {
    b.addEventListener("mousedown", e => e.preventDefault());
    b.addEventListener("click", () => touche(b.dataset.touche));
  });
}
