/* =================== CONSTRUCTION DES ÉCRANS =================== */
function buildTitle(){
  const par = $("#parade");
  par.innerHTML = "";
  LINES.forEach(l=>{
    const s = document.createElement("div");
    s.className = "slot";
    s.appendChild(makeSpriteCanvas(l.stages[0].id, 28)); // 9 sur une ligne dans l'écran fixe
    par.appendChild(s);
  });
}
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
function buildDex(){
  const box = $("#dex-lines");
  box.innerHTML = "";
  LINES.forEach((l,li)=>{
    const wrap = document.createElement("div");
    wrap.className = "dexline";
    const h = document.createElement("h4");
    h.innerHTML = 'Lignée n°'+(li+1)+' · '+typeIco(l.type, 12)+' '+l.type;
    wrap.appendChild(h);
    const grid = document.createElement("div");
    grid.className = "linecards";
    l.stages.forEach((st,si)=>{
      const c = document.createElement("div");
      c.className = "card";
      c.innerHTML = '<div class="nm">'+st.name+'</div>' +
        '<div class="meta">PV '+st.hp+' · ATQ '+st.atk+'</div>';
      const slot = document.createElement("div"); slot.className = "slot";
      if(l.ghost) slot.classList.add("float");
      slot.appendChild(makeSpriteCanvas(st.id, 54, true));
      c.insertBefore(slot, c.firstChild);
      c.title = st.desc;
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
function startGame(line, routeId = "lisiere"){
  lastLine = line;
  stats.playMs = totalPlayMs();
  playStart = Date.now();
  campSnapshot = null;
  team = [makeMon(line, 0, ROUTES[routeId].niveauDepart)];
  box = [];
  active = 0; streak = 0; capsules = 4; potions = 3; rappels = 1; busy = true;
  buffs = {force:0, garde:0, charme:0, encens:0};
  camps = 0; bossPending = false; quest = null;
  enemy = null;
  newRun(routeId, null);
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
  run = {mode:"infini"};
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
function gameOver(){
  // Une partie perdue ne se reprend pas : seul le dernier campement reste, pour s'entraîner.
  oublierPartie(run.mode);
  if(inRoute()){
    // Défaite sur une Route (D10) : la Route est terminée officiellement ; on peut s'entraîner
    // depuis le dernier campement, sans rien débloquer.
    run.resolved = true;
    run.phase = "end";
    run.log.outcome = "defeat";
    signalRoute("perdue");
    // Défaite dite clairement (D42, bug 8) : même au pied du gardien, ce n'est pas une victoire.
    $("#over-title").textContent = "Défaite";
    $("#over-score").textContent = rowOf(run.pos)+"/10";
    $("#over-msg").textContent = "rangée atteinte";
    $("#over-note").textContent = parQui() + pluriel(Math.max(0, run.path.length - 1), "étape")+" · "+
      pluriel(run.log.captures.length, "capture")+" · "+pluriel(run.log.fierce, "rencontre féroce remportée", "rencontres féroces remportées")+
      (campSnapshot ? ". Le dernier campement reste ouvert pour t'entraîner." : ".");
    $("#btn-lastcamp").textContent = "⛺ S'entraîner depuis le dernier campement";
    $("#btn-quick").textContent = "↺ Nouvelle Route, même compagnon";
    $("#btn-lastcamp").style.display = campSnapshot ? "" : "none";
    show("#v-over");
    return;
  }
  $("#over-title").textContent = "Défaite";
  $("#over-note").textContent = parQui().trim();
  $("#btn-lastcamp").textContent = "⛺ Reprendre au dernier campement";
  $("#btn-quick").textContent = "↺ Recommencer, même compagnon";
  $("#btn-lastcamp").style.display = campSnapshot ? "" : "none";
  $("#over-score").textContent = streak;
  $("#over-msg").textContent = streak === 1 ? "victoire d'affilée" : "victoires d'affilée";
  signalInfini();
  if(streak > 0) demanderNom("infini", {serie:streak}, "Série de "+pluriel(streak, "victoire")+". Inscris tes initiales au classement.", () => show("#v-over"));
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
  const lancer = () => { modeChoisi = mode; show("#v-pick"); };
  const code = lireSauvegarde(mode);
  if(!code){ lancer(); return; }
  confirmer("Une partie est déjà en cours ("+resumeSauvegarde(code)+"). La remplacer par une nouvelle ?",
    "Remplacer", lancer);
}
$("#btn-start").onclick = ()=>nouvellePartie("route");
$("#btn-infini").onclick = ()=>nouvellePartie("infini");
for(const m of ["route", "infini"]) $("#btn-reprendre-"+m).onclick = ()=>{ sfx.click();
  if(!reprendre(lireSauvegarde(m)).ok){ sfx.fail(); $("#title-save").textContent = "Cette partie ne se charge plus. Ouvre « Sauvegarde » pour en importer une."; } };
$("#btn-menu").onclick = ()=>{ sfx.click(); quitterVersMenu(); };
// À propos (D39) : menu à trois entrées ; chaque page revient au menu (data-vers).
$("#btn-apropos").onclick = ()=>{ if(ouvrirPage()) show("#v-apropos"); };
$("#btn-ap-back").onclick = ()=>{ sfx.click(); fermerPage(); };
$("#btn-ap-projet").onclick = ()=>{ sfx.click(); show("#v-projet"); };
$("#btn-ap-donnees").onclick = ()=>{ sfx.click(); $("#effacer-msg").textContent = ""; show("#v-donnees"); };
$("#btn-ap-credits").onclick = ()=>{ sfx.click(); show("#v-credits"); };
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
document.querySelectorAll("[data-vers]").forEach(b => b.onclick = ()=>{ sfx.click(); show(b.dataset.vers); });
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
$("#btn-next-route").onclick = async ()=>{ sfx.click(); await spendReserve(); nextRoute(); };
$("#camp-title-btn").onclick = ()=>{ sfx.click(); show("#v-title"); };
$("#btn-reroll").onclick = ()=>{ sfx.click(); autreTrio(); };
$("#btn-pick-back").onclick = ()=>{ sfx.click(); show("#v-title"); };
$("#btn-dex").onclick = ()=>{ if(ouvrirPage()) show("#v-dex"); };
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
  const partir = async () => { await spendReserve(); oublierPartie("route"); toBeyond(); };
  const code = lireSauvegarde("infini");
  if(!code){ partir(); return; }
  confirmer("Une partie infinie est déjà enregistrée ("+resumeSauvegarde(code)+"). La remplacer par cette équipe ?", "Remplacer", partir);
};
$("#btn-end-title").onclick = async ()=>{ sfx.click(); await spendReserve(); show("#v-title"); };
// Un clic sur le message ou l'arène passe le texte en cours.
$("#msg").onclick = $("#arena").onclick = ()=>{ skipText = true; };
document.addEventListener("keydown", e=>{
  if(busy && (e.key === " " || e.key === "Enter") && e.target.tagName !== "BUTTON" && $("#v-battle").classList.contains("on")){
    skipText = true; e.preventDefault();
  }
});
$("#btn-stats").onclick = ()=>{ sfx.click(); openStats("#v-title"); };
$("#btn-camp-stats").onclick = ()=>{ sfx.click(); openStats("#v-camp"); };
$("#btn-over-stats").onclick = ()=>{ sfx.click(); openStats("#v-over"); };
$("#btn-stats-back").onclick = ()=>{ sfx.click(); show(statsReturn); };
$("#btn-resume").onclick = ()=>{ sfx.click(); leaveCamp(); };
$("#btn-save").onclick = ()=>{
  sfx.click();
  const ta = $("#save-output");
  if(ta.style.display === "none"){
    ta.value = saveCode();
    ta.style.display = "block";
    ta.focus(); ta.select();
    campMsg("Copie ce code précieusement : il contient toute ta partie.");
  }else{ ta.style.display = "none"; }
};
// Écran Sauvegarde (D37) : exporter la partie en cours (code, fichier) ou en importer une.
$("#btn-load").onclick = ()=>{
  sfx.click();
  const zone = $("#save-export-zone");
  zone.innerHTML = "";
  let aucune = true;
  for(const m of ["route", "infini"]){
    const code = lireSauvegarde(m);
    if(!code) continue;
    aucune = false;
    const titre = m === "route" ? "Route" : "Mode infini";
    const bloc = document.createElement("div");
    bloc.className = "export";
    bloc.innerHTML = '<p class="dexdesc"><b>'+titre+'</b> : '+resumeSauvegarde(code)+'</p>' +
      '<textarea class="codearea" id="save-export-'+m+'" readonly aria-label="Code de la partie, '+titre+'"></textarea>' +
      '<div class="center-row"><button class="lcd-btn alt">Copier</button><button class="lcd-btn alt">Télécharger</button></div>';
    bloc.querySelector("textarea").value = code;
    const [copier, telecharger] = bloc.querySelectorAll("button");
    copier.setAttribute("aria-label", "Copier le code, "+titre);
    telecharger.setAttribute("aria-label", "Télécharger le code, "+titre);
    copier.onclick = ()=>copierCode(bloc.querySelector("textarea"));
    telecharger.onclick = ()=>telechargerCode(code, m);
    zone.appendChild(bloc);
  }
  $("#save-none").hidden = !aucune;
  $("#save-msg").textContent = "";
  $("#load-err").textContent = ""; $("#load-input").value = "";
  show("#v-load");
};
$("#btn-load-back").onclick = ()=>{ sfx.click(); show("#v-title"); };
$("#btn-do-load").onclick = ()=>{
  sfx.click();
  const r = reprendre($("#load-input").value.trim());
  if(r.ok) sfx.lvl();
  else{ sfx.fail(); $("#load-err").textContent = r.err; }
};
async function copierCode(ta){
  sfx.click();
  try{ await navigator.clipboard.writeText(ta.value); $("#save-msg").textContent = "Code copié."; }
  catch{ ta.focus(); ta.select(); $("#save-msg").textContent = "Code sélectionné : copie-le avec Ctrl+C."; }
}
function telechargerCode(code, mode){
  sfx.click();
  const nom = "route-1-sauvegarde-"+mode+".txt";
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([code], {type:"text/plain"}));
  a.download = nom;
  a.click();
  URL.revokeObjectURL(a.href);
  $("#save-msg").textContent = "Fichier "+nom+" enregistré.";
}
$("#save-file").onchange = async e=>{
  const f = e.target.files[0];
  if(f) $("#load-input").value = (await f.text()).trim();
  $("#load-err").textContent = f ? "Fichier lu : valide avec « Charger »." : "";
};
$("#mute").onclick = ()=>{ muted = !muted; $("#mute").textContent = "SON : "+(muted?"OFF":"ON"); };
show("#v-title");
