/* =================== CONSTRUCTION DES ÉCRANS =================== */
// Le défilé de créatures a quitté le titre (D48) : le Monstridex les montre toutes.
function buildTitle(){}
// Titre (D48) : A sur un mode ouvre sa sous-fenêtre s'il a une partie, sinon lance une nouvelle.
function ouvrirMode(m){
  sfx.click();
  if(!lireSauvegarde(m)){ nouvellePartie(m); return; }
  // Le mode ouvert garde un curseur creux ▷ pendant qu'on choisit dans sa sous-fenêtre.
  ["route", "infini"].forEach(x => { $("#sous-"+x).hidden = x !== m; $("#titre-"+x).setAttribute("aria-expanded", x === m); });
  $("#btn-reprendre-"+m).focus({preventScroll:true});
}
// B, ou un autre choix du menu principal, referme la sous-fenêtre ; le curseur revient sur son mode.
function fermerSousMenu(){
  const ouvert = ["route", "infini"].find(x => !$("#sous-"+x).hidden);
  if(!ouvert) return false;
  $("#sous-"+ouvert).hidden = true;
  $("#titre-"+ouvert).setAttribute("aria-expanded", "false");
  $("#titre-"+ouvert).focus({preventScroll:true});
  return true;
}
$("#titre-route").onclick = () => ouvrirMode("route");
$("#titre-infini").onclick = () => ouvrirMode("infini");
$("#titre-quotidien").onclick = () => { fermerSousMenu(); ouvrirQuotidien(); };
// Trio de départ (D34) : le trio classique d'abord, puis « Autre trio » en tire trois parmi les
// 9 lignées, sans reprendre le trio affiché.
let trio = LINES.filter(l=>l.starter);
function autreTrio(){
  const reste = LINES.filter(l => !trio.includes(l)), pris = [];
  while(pris.length < 3) pris.push(reste.splice(Math.floor(Math.random()*reste.length), 1)[0]);
  trio = pris.sort((a, b) => LINES.indexOf(a) - LINES.indexOf(b));
  buildPick();
  $("#pick-live").textContent = "Nouveau trio : "+trio.map(l => l.stages[0].name+" ("+l.type+")").join(", ")+".";
  $("#pick-cards .card").focus();
}
function buildPick(){
  const box = $("#pick-cards");
  box.innerHTML = "";
  trio.forEach(l=>{
    const d = l.stages[0];
    // Un vrai bouton : il se choisit au clavier, et sa description s'affiche aussi au focus.
    const c = document.createElement("button");
    c.type = "button";
    c.className = "card";
    c.innerHTML = '<span class="nm">'+d.name+'</span>' +
      typeIco(l.type, 14)+' <span class="tpill" style="background:'+TYPE_COLORS[l.type]+'">'+l.type+'</span>';
    c.setAttribute("aria-label", d.name+", type "+l.type+". "+d.desc);
    const slot = document.createElement("span"); slot.className = "slot";
    slot.appendChild(makeSpriteCanvas(d.id, 72));
    c.insertBefore(slot, c.firstChild);
    c.onfocus = ()=>{ $("#pick-desc").textContent = d.desc; };
    c.onclick = ()=>{ sfx.lvl(); modeChoisi === "infini" ? startInfini(l) : startGame(l); };
    box.appendChild(c);
  });
}
// Monstridex comme objectif (étape 7, Q7) : une forme jamais vue reste une silhouette noire sans
// nom ; vue, elle montre son nom et ses chiffres ; obtenue, elle porte la capsule ◉.
function buildDex(){
  noterObtenus();
  const box = $("#dex-lines"), vu = stats.seen, pris = stats.caught || {};
  const nb = o => LINES.reduce((n, l) => n + l.stages.filter(st => o[st.id]).length, 0);
  $("#dex-compte").textContent = "Vus " + nb(vu) + " / 27 · Obtenus " + nb(pris) + " / 27";
  box.innerHTML = "";
  LINES.forEach((l,li)=>{
    const ligneVue = l.stages.some(st => vu[st.id]);
    const wrap = document.createElement("div");
    wrap.className = "dexline";
    const h = document.createElement("h4");
    h.innerHTML = 'Lignée n°'+(li+1)+' · '+(ligneVue ? typeIco(l.type, 12)+' '+l.type : '???');
    wrap.appendChild(h);
    const grid = document.createElement("div");
    grid.className = "linecards";
    l.stages.forEach((st,si)=>{
      const c = document.createElement("div");
      const connu = !!vu[st.id], obtenu = !!pris[st.id];
      c.className = "card" + (connu ? "" : " inconnu") + (obtenu ? " obtenu" : "");
      c.innerHTML = connu
        ? '<div class="nm">'+(obtenu ? '<span class="pris" aria-hidden="true">◉</span>' : '')+st.name+'</div>' +
          '<div class="meta">PV '+st.hp+' · ATQ '+st.atk+'</div>'
        : '<div class="nm">???</div><div class="meta">jamais vu</div>';
      if(connu) c.setAttribute("aria-label", st.name + (obtenu ? ", obtenu" : ", vu") + ". " + st.desc);
      else c.setAttribute("aria-label", "Forme jamais vue");
      c.setAttribute("role", "img");
      const slot = document.createElement("div"); slot.className = "slot";
      if(l.ghost && connu) slot.classList.add("float");
      slot.appendChild(makeSpriteCanvas(st.id, 54, true));
      c.insertBefore(slot, c.firstChild);
      if(connu) c.title = st.desc;
      grid.appendChild(c);
      if(si < 2){
        const a = document.createElement("div");
        a.className = "evoarrow";
        a.innerHTML = '→<small>N.'+EVO_AT[si]+'</small>';
        grid.appendChild(a);
      }
    });
    wrap.appendChild(grid);
    box.appendChild(wrap);
  });
}

// Une partie est une Route (lot 2) : la carte s'ouvre après le choix du compagnon.
function startGame(line, routeId = "lisiere", opts = {}){
  lastLine = line;
  stats.playMs = totalPlayMs();
  playStart = Date.now();
  campSnapshot = null;
  team = [makeMon(line, 0, routeDef(routeId).niveauDepart)];
  box = [];
  active = 0; streak = 0; capsules = 4; potions = 3; rappels = 1; busy = true;
  buffs = {force:0, garde:0, charme:0, encens:0};
  camps = 0; bossPending = false; quest = null;
  enemy = null;
  newRun(routeId, null, 0, opts);
  signalPartie("route", line);
  busy = false;
  showMap();
}

// Mode infini depuis le titre : le jeu d'origine, combats sans fin et campement toutes les 3 victoires.
function startInfini(line){
  lastLine = line;
  stats.playMs = totalPlayMs();
  playStart = Date.now();
  campSnapshot = null;
  team = [makeMon(line, 0, 5)];
  box = [];
  active = 0; streak = 0; capsules = 4; potions = 3; rappels = 1;
  buffs = {force:0, garde:0, charme:0, encens:0};
  camps = 0; bossPending = false; quest = null;
  enemy = null;
  run = {mode:"infini", partie: nouvellePartieId()};
  signalPartie("infini", line);
  busy = true;
  show("#v-battle");
  $("#capsule").style.display = "none";
  $("#f-enemy").style.opacity = 0;
  spawnPlayer();
  setActions([]);
  say("Les Hautes Herbes n'ont pas de fin. Jusqu'où iras-tu ?", 700).then(() => nextEnemy());
}

// « K.O. par Ronflak N.7. » : qui a porté le dernier coup.
const parQui = () => vaincuPar ? "K.O. par "+vaincuPar.nom+(vaincuPar.alpha ? " ALPHA" : "")+" N."+vaincuPar.lvl+". " : "";
const OVER_BTNS = ["#btn-lastcamp", "#btn-quick", "#btn-over-stats", "#btn-retry"];
function gameOver(){
  // Une partie perdue ne se reprend pas : seul le dernier campement reste, pour s'entraîner.
  oublierPartie(emplacement());
  if(inRoute()){
    // Défaite sur une Route (D10) : la Route est terminée officiellement ; on peut s'entraîner
    // depuis le dernier campement, sans rien débloquer.
    run.resolved = true;
    run.phase = "end";
    run.log.outcome = "defeat";
    signalRoute("perdue");
    // Défaite dite clairement (D42, bug 8) : même au pied du gardien, ce n'est pas une victoire.
    $("#over-title").textContent = "Défaite";
    // La case où l'on tombe n'est pas franchie : 9/10 au pied du gardien, pas 10/10 (Yasik).
    const total = routeMap.rows.length - 1, franchies = Math.max(0, rowOf(run.pos) - 1);
    $("#over-score").textContent = franchies+"/"+total;
    $("#over-msg").textContent = run.quotidien ? "défi du jour perdu" : "rangées franchies";
    $("#over-note").textContent = parQui() + pluriel(Math.max(0, run.path.length - 1), "étape")+" · "+
      pluriel(run.log.captures.length, "capture")+" · "+pluriel(run.log.fierce, "rencontre féroce remportée", "rencontres féroces remportées")+
      (run.quotidien ? ". Une seule tentative par jour : reviens demain."
        : campSnapshot ? ". Le dernier campement reste ouvert pour t'entraîner." : ".");
    $("#btn-lastcamp").textContent = "S'entraîner depuis le dernier campement";
    $("#btn-quick").textContent = "↺ Nouvelle Route, même compagnon";
    $("#btn-lastcamp").style.display = campSnapshot ? "" : "none";
    // Défi du jour : une seule tentative, ni entraînement ni nouvelle partie derrière (D50).
    if(run.quotidien){
      $("#btn-lastcamp").style.display = $("#btn-quick").style.display = "none";
      const r = finirQuotidien(false);
      if(!run.importe){ bilanPuisNom("#v-over", OVER_BTNS, "quotidien", r, "Défi du jour perdu : "+r.rangee+"/"+total+" rangées franchies. Inscris tes initiales.", () => show("#v-over")); return; }
    }else $("#btn-quick").style.display = "";
    show("#v-over");
    return;
  }
  $("#over-title").textContent = "Défaite";
  $("#over-note").textContent = parQui().trim();
  $("#btn-lastcamp").textContent = "Reprendre au dernier campement";
  $("#btn-quick").textContent = "↺ Recommencer, même compagnon";
  $("#btn-lastcamp").style.display = campSnapshot ? "" : "none";
  $("#over-score").textContent = streak;
  $("#over-msg").textContent = streak === 1 ? "victoire d'affilée" : "victoires d'affilée";
  signalInfini();
  // Une série reprise en cours depuis un code ne classe pas (D44, Q4).
  if(streak > 0 && !run.importe) bilanPuisNom("#v-over", OVER_BTNS, "infini", {serie:streak, partie:run.partie}, "Série de "+pluriel(streak, "victoire")+". Inscris tes initiales au classement.", () => show("#v-over"));
  else show("#v-over");
}

/* =================== BOOT =================== */
// Les vignettes lisent les bandes de sprites : on attend leur chargement pour construire les écrans.
// La capsule aussi : son sprite pixel art, s'il existe, remplace sa grille 16x16.
loadSheets().then(()=>{
  if(SHEETS.capsule) drawThumb($("#cv-capsule"), "capsule", 30);
  else drawSprite($("#cv-capsule"), "capsule");
  buildTitle(); buildPick(); buildDex();
});
// Deux modes dès le titre (D35) : une Route, ou le mode infini d'origine. Même choix du compagnon.
let modeChoisi = "route";
// Une partie enregistrée n'est remplacée qu'après confirmation (D42). L'ancienne fenêtre de
// 6 secondes avec un message en bas d'écran passait inaperçue (bug 3).
function nouvellePartie(mode){
  sfx.click();
  const lancer = () => { if(mode === "infini") classerSerieRemplacee(code); modeChoisi = mode; show("#v-pick"); };
  const code = lireSauvegarde(mode);
  if(!code){ lancer(); return; }
  confirmer("Une partie est déjà en cours ("+resumeSauvegarde(code)+"). La remplacer par une nouvelle ?",
    "Remplacer", lancer);
}
$("#btn-start").onclick = ()=>nouvellePartie("route");
$("#btn-infini").onclick = ()=>nouvellePartie("infini");
for(const m of ["route", "infini"]) $("#btn-reprendre-"+m).onclick = ()=>{ sfx.click();
  if(!reprendre(lireSauvegarde(m)).ok){ sfx.fail(); $("#title-save").textContent = "Cette partie ne se charge plus. Ouvre « Sauvegarde » pour en importer une."; } };
// En plein combat, Menu demande confirmation (B7) : un clic perdu coûtait une capture. Ailleurs, la
// partie est déjà enregistrée au dernier moment calme : on quitte tout de suite.
$("#btn-menu").onclick = ()=>{
  sfx.click();
  if($("#v-battle").classList.contains("on")) confirmer("Revenir au titre ? Le combat reprendra là où tu le laisses.", "Revenir au titre", quitterVersMenu);
  else quitterVersMenu();
};
// À propos (D39) : menu à trois entrées ; chaque page revient au menu (data-vers).
$("#btn-apropos").onclick = ()=>{ if(ouvrirPage()) show("#v-apropos"); };
$("#btn-ap-back").onclick = ()=>{ sfx.click(); fermerPage(); };
$("#btn-ap-projet").onclick = ()=>{ sfx.click(); show("#v-projet"); };
$("#btn-ap-donnees").onclick = ()=>{ sfx.click(); $("#effacer-msg").textContent = ""; show("#v-donnees"); };
$("#btn-ap-credits").onclick = ()=>{ sfx.click(); show("#v-credits"); };
$("#btn-ap-modes").onclick = ()=>{ sfx.click(); show("#v-modes"); };
$("#btn-ap-commandes").onclick = ()=>{ sfx.click(); show("#v-commandes"); };
$("#btn-ap-types").onclick = ()=>{ sfx.click(); show("#v-types"); };
// Grille des types (D42), façon tableau de console : couleur et multiplicateur, lus dans EFF.
// En tête de colonne, l'icône seule (le nom est lu par les aides techniques).
(() => {
  const types = LINES.map(l => l.type);
  $("#types-head").innerHTML = '<tr><td></td>'+types.map(t => '<th scope="col">'+typeIco(t, 12, true)+'</th>').join("")+'</tr>';
  $("#types-body").innerHTML = types.map(a => '<tr><th scope="row" style="background:'+TYPE_COLORS[a]+'">'+typeIco(a, 12)+'<span>'+a+'</span></th>'+
    types.map(d => { const m = effMult(a, d);
      return m > 1 ? '<td class="tx x2">2</td>' : m < 1 ? '<td class="tx x05">½</td>' : '<td><span class="sr-only">normal</span></td>'; }).join("")+'</tr>').join("");
})();
document.querySelectorAll("[data-vers]").forEach(b => b.onclick = ()=>{ sfx.click(); show(b.dataset.vers, {retour:true}); });
// Effacer ses données : parties, classement, initiales ; seconde validation demandée.
let effacerOk = 0;
$("#btn-effacer").onclick = ()=>{
  sfx.click();
  if(Date.now() - effacerOk > 6000){ effacerOk = Date.now(); $("#effacer-msg").textContent = "Parties, classement et initiales de ce navigateur seront effacés. Valide encore pour confirmer."; return; }
  effacerOk = 0;
  effacerDonnees();
  $("#effacer-msg").textContent = "Tes données sont effacées.";
};
// Classement : en ligne quand le jeu est servi par Netlify (D41), sinon celui de ce navigateur.
$("#btn-classement").onclick = ()=>{ if(!ouvrirPage()) return; voirEnLigne = EN_LIGNE; renderClassement(); show("#v-classement");
  chargerClassementEnLigne().then(() => { if($("#v-classement").classList.contains("on")) renderClassement(); }); };
$("#btn-cl-source").onclick = ()=>{ sfx.click(); voirEnLigne = !voirEnLigne; renderClassement(); };
$("#btn-classement-back").onclick = ()=>{ sfx.click(); fermerPage(); };
$("#btn-nom-ok").onclick = ()=>validerNom();
document.querySelectorAll("#v-nom .lettre").forEach(b => b.onclick = ()=>{ sfx.click(); tournerLettre(b, 1); });
// Un seul départ depuis l'écran de fin (B2) : le partage de la réserve peut jouer une évolution, et
// un A de plus pendant l'attente cliquait un second bouton ; les deux départs se marchaient dessus.
let departFin = false;
function unSeulDepart(fn){ return async () => { if(departFin) return; departFin = true; await fn(); }; }
$("#btn-next-route").onclick = ()=>{ sfx.click(); unSeulDepart(async () => { await spendReserve(); nextRoute(); })(); };
$("#camp-title-btn").onclick = ()=>{ sfx.click(); show("#v-title"); };
$("#btn-reroll").onclick = ()=>{ sfx.click(); autreTrio(); };
$("#btn-pick-back").onclick = ()=>{ sfx.click(); show("#v-title"); };
$("#btn-dex").onclick = ()=>{ if(ouvrirPage()){ buildDex(); show("#v-dex"); } };
$("#btn-dex-back").onclick = ()=>{ sfx.click(); fermerPage(); };
$("#confirm-non").onclick = ()=>{ sfx.click(); fermerConfirm(); };
$("#btn-retry").onclick = ()=>{ sfx.click(); show("#v-title"); };
// Même compagnon : celui du départ, retrouvé même quand la partie venait d'un code (bug 10).
$("#btn-quick").onclick = ()=>{ sfx.click();
  const ligne = lastLine || (run && Number.isInteger(run.depart) ? LINES[run.depart] : team[0]?.line);
  if(ligne) (run && run.mode === "infini" ? startInfini : startGame)(ligne); };
// Reprise au dernier campement. Sur une Route, c'est un entraînement : rien ne s'y débloque.
$("#btn-lastcamp").onclick = ()=>{
  sfx.click();
  if(campSnapshot && loadCode(campSnapshot).ok){
    if(inRoute()) run.practice = true;
    sfx.heal(); resumeFromCode();
  }
};
// L'équipe de la Route passe dans l'infini (D38) : la Route est finie, sa sauvegarde s'efface ; une
// partie infinie déjà enregistrée n'est remplacée qu'à la seconde validation.
$("#btn-beyond").onclick = ()=>{
  sfx.click();
  const partir = unSeulDepart(async () => { await spendReserve(); oublierPartie("route"); toBeyond(); });
  const code = lireSauvegarde("infini");
  if(!code){ partir(); return; }
  confirmer("Une partie infinie est déjà enregistrée ("+resumeSauvegarde(code)+"). La remplacer par cette équipe ?", "Remplacer", () => { classerSerieRemplacee(code); partir(); });
};
$("#btn-end-title").onclick = ()=>{ sfx.click(); unSeulDepart(async () => { await spendReserve(); show("#v-title"); })(); };
// Un clic sur le message ou l'arène passe le texte en cours.
$("#msg").onclick = $("#arena").onclick = ()=>{ skipText = true; };
document.addEventListener("keydown", e=>{
  if(busy && (e.key === " " || e.key === "Enter") && e.target.tagName !== "BUTTON" && $("#v-battle").classList.contains("on")){
    skipText = true; e.preventDefault();
  }
});
$("#btn-stats").onclick = ()=>{ sfx.click(); openStats("#v-title"); };
$("#btn-options").onclick = ()=>{ sfx.click(); show("#v-options"); };
$("#btn-options-back").onclick = ()=>{ sfx.click(); show("#v-title"); };
// À la souris ou au doigt, un clic sur la ligne passe à la police suivante.
// Options : un clic sur une ligne passe à la valeur suivante (police, fond ou console).
document.querySelectorAll(".opt-ligne").forEach(b => { b.onclick = () => changerOption(b.dataset.option, 1); });
$("#btn-camp-stats").onclick = ()=>{ sfx.click(); openStats("#v-camp"); };
$("#btn-over-stats").onclick = ()=>{ sfx.click(); openStats("#v-over"); };
$("#btn-stats-back").onclick = ()=>{ sfx.click(); show(statsReturn); };
$("#btn-resume").onclick = ()=>{ sfx.click(); leaveCamp(); };
$("#btn-save").onclick = ()=>{
  sfx.click();
  const ta = $("#save-output");
  if(ta.style.display === "none"){
    ta.value = codeComplet();
    ta.style.display = "block";
    ta.focus(); ta.select();
    campMsg("Copie ce code précieusement : il contient toute ta partie.");
  }else{ ta.style.display = "none"; }
};
// Écran Sauvegarde (D37, D44) : exporter la sauvegarde complète (code, fichier) ou en importer une.
$("#btn-load").onclick = ()=>{
  sfx.click();
  $("#save-export").value = codeComplet();
  $("#save-msg").textContent = "";
  $("#load-err").textContent = ""; $("#load-input").value = "";
  show("#v-load");
};
$("#btn-load-back").onclick = ()=>{ sfx.click(); show("#v-title"); };
$("#btn-copier").onclick = ()=>copierCode($("#save-export"));
$("#btn-telecharger").onclick = ()=>telechargerCode($("#save-export").value);
// Importer remplace tout (D44, Q14) : on le dit, et on attend un « Oui ».
$("#btn-do-load").onclick = ()=>{
  sfx.click();
  const code = $("#load-input").value.trim();
  if(!lireCode(code)){ sfx.fail(); $("#load-err").textContent = CODE_ILLISIBLE; return; }
  confirmer("Ce code remplace tout ce que ce navigateur garde : parties, statistiques, succès, Monstridex et classement. Continuer ?",
    "Remplacer", ()=>{
      const r = importer(code);
      if(!r.ok){ sfx.fail(); $("#load-err").textContent = r.err; return; }
      sfx.lvl();
      // Ancien code d'une seule partie : on la reprend aussitôt, comme avant. Sauvegarde complète :
      // retour au titre, où chaque mode a son « Continuer ».
      if(!r.complet) reprendre(lireSauvegarde(r.mode));
      else{ show("#v-title"); $("#title-save").textContent = "Sauvegarde chargée."; }
    });
};
async function copierCode(ta){
  sfx.click();
  try{ await navigator.clipboard.writeText(ta.value); $("#save-msg").textContent = "Code copié."; }
  catch{ ta.focus(); ta.select(); $("#save-msg").textContent = "Code sélectionné : copie-le avec Ctrl+C."; }
}
function telechargerCode(code){
  sfx.click();
  const nom = "route-1-sauvegarde.txt";
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([code], {type:"text/plain"}));
  a.download = nom;
  a.click();
  URL.revokeObjectURL(a.href);
  $("#save-msg").textContent = "Fichier "+nom+" enregistré.";
}
$("#btn-ouvrir-fichier").onclick = () => { sfx.click(); $("#save-file").click(); };
$("#save-file").onchange = async e=>{
  const f = e.target.files[0];
  if(f) $("#load-input").value = (await f.text()).trim();
  $("#load-err").textContent = f ? "Fichier lu : valide avec « Charger »." : "";
};
$("#mute").onclick = ()=>{ muted = !muted; $("#mute").textContent = "SON : "+(muted?"OFF":"ON"); };
show("#v-title");
