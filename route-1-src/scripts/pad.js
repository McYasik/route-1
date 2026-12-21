/* =================== CLAVIER ET PAVÉ FAÇON CONSOLE (D33) =================== */
// Tout se joue comme sur une console portable : les flèches déplacent le curseur entre les choix
// de l'écran, A (Entrée, Espace, Z) valide, B (Échap, X, Retour arrière) revient en arrière.
// Hors combat, le pavé sous l'écran donne les mêmes touches à la souris.

const TOUCHES = {ArrowUp:"haut", ArrowDown:"bas", ArrowLeft:"gauche", ArrowRight:"droite",
  z:"A", Z:"A", x:"B", X:"B", Escape:"B", Backspace:"B"};

// Calque actif : le panneau de carte s'il est ouvert, le menu de combat en combat, sinon l'écran.
function calque(){
  if(!$("#map-over").hidden) return $("#map-over");
  if($("#v-battle").classList.contains("on")) return $("#actions");
  return document.querySelector(".view.on");
}
// Choix possibles du calque : commandes actives et visibles, hors zone inerte.
function choix(){
  const c = calque();
  if(!c) return [];
  // Hors combat et hors panneau, les pilules sous le pavé sont aussi des choix (D40).
  const pilules = c.classList.contains("view") ? [...document.querySelectorAll("#pilules button")] : [];
  return [...c.querySelectorAll("button, a[href], summary, textarea, input"), ...pilules]
    .filter(el => !el.disabled && el.getClientRects().length && !el.closest("[inert]"));
}

// Curseur : le choix le plus proche dans la direction demandée, l'écart sur l'axe principal
// comptant moins que le décalage de côté (une colonne se descend sans sauter de colonne).
function deplacer(dir){
  const els = choix();
  if(!els.length) return;
  const cur = els.includes(document.activeElement) ? document.activeElement : null;
  if(!cur){ els[0].focus(); return; }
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
  meilleur.focus({preventScroll:true});
  if(fenetre && meilleur === els[0]) fenetre.scrollTop = 0;
  else meilleur.scrollIntoView({block:"nearest"});
}

// B : fermer le panneau ouvert, sinon le bouton de retour du calque (data-retour ou « Retour »).
function retour(){
  if(!$("#map-over").hidden){ closeMapPanel(); return; }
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
  if(t === "A") valider();
  else if(t === "B") retour();
  else deplacer(t);
}

if(typeof document.addEventListener === "function"){
  document.addEventListener("keydown", e => {
    if(e.ctrlKey || e.metaKey || e.altKey) return;
    const saisie = e.target.matches?.("textarea, input");
    // Dans un champ de saisie, seules Échap sort ; le reste écrit.
    if(saisie){ if(e.key === "Escape"){ e.preventDefault(); retour(); } return; }
    // Entrée ou Espace sans curseur sur un choix : le curseur se pose (sur un bouton, le
    // navigateur valide de lui-même ; en combat, Entrée fait aussi défiler le texte).
    if((e.key === "Enter" || e.key === " ") && !choix().includes(document.activeElement)){
      if(!$("#v-battle").classList.contains("on") || !busy){ e.preventDefault(); valider(); }
      return;
    }
    // Initiales : sur une lettre, ▲ ▼ la font tourner, une lettre tapée s'écrit et passe à la
    // suivante, Entrée valide (Z et X sont des lettres ici, pas A et B).
    if(e.target.classList?.contains("lettre")){
      const b = e.target, toutes = [...document.querySelectorAll("#v-nom .lettre")];
      if(e.key === "ArrowUp" || e.key === "ArrowDown"){ e.preventDefault(); tournerLettre(b, e.key === "ArrowUp" ? 1 : -1); return; }
      if(/^[a-z]$/i.test(e.key)){ e.preventDefault(); majLettre(b, e.key.toUpperCase()); $("#nom-live").textContent = b.textContent;
        (toutes[toutes.indexOf(b) + 1] || $("#btn-nom-ok")).focus(); return; }
      if(e.key === "Enter"){ e.preventDefault(); validerNom(); return; }
    }
    const t = TOUCHES[e.key];
    if(!t) return;
    e.preventDefault();
    touche(t);
  });
  // Pavé sous l'écran : mêmes actions que le clavier. Il ne prend pas le focus (mousedown), pour
  // que le curseur reste sur le choix de l'écran.
  document.querySelectorAll("#pad [data-touche]").forEach(b => {
    b.addEventListener("mousedown", e => e.preventDefault());
    b.addEventListener("click", () => touche(b.dataset.touche));
  });
}
