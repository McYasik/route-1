/* =================== CONSTRUCTION DES ÉCRANS =================== */
function buildTitle(){
  const par = $("#parade");
  par.innerHTML = "";
  LINES.forEach(l=>{
    const s = document.createElement("div");
    s.className = "slot";
    s.appendChild(makeSpriteCanvas(l.stages[0].id, 32)); // 9 sur une ligne dans l'écran fixe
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
      '<span class="tpill" style="background:'+TYPE_COLORS[l.type]+'">'+l.type+'</span>';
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
    h.innerHTML = 'Lignée n°'+(li+1)+' · <span style="color:'+TYPE_COLORS[l.type]+'">'+l.type+'</span>';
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
  busy = true;
  show("#v-battle");
  $("#capsule").style.display = "none";
  $("#f-enemy").style.opacity = 0;
  spawnPlayer();
  setActions([]);
  say("Les Hautes Herbes n'ont pas de fin. Jusqu'où iras-tu ?", 700).then(() => nextEnemy());
}

function gameOver(){
  // Une partie perdue ne se reprend pas : seul le dernier campement reste, pour s'entraîner.
  oublierPartie();
  if(inRoute()){
    // Défaite sur une Route (D10) : la Route est terminée officiellement ; on peut s'entraîner
    // depuis le dernier campement, sans rien débloquer.
    run.resolved = true;
    run.phase = "end";
    run.log.outcome = "defeat";
    $("#over-title").textContent = "Fin de la Route";
    $("#over-score").textContent = rowOf(run.pos)+"/10";
    $("#over-msg").textContent = "rangée atteinte";
    $("#over-note").textContent = (run.lastCamp ? "" : "Cette fois, la Lisière était trop grande pour toi. ") +
      (campSnapshot ? "Reviens au campement pour essayer autrement. Ce sera pour t'entraîner." : "");
    $("#btn-lastcamp").textContent = "⛺ S'entraîner depuis le dernier campement";
    $("#btn-quick").textContent = "↺ Nouvelle Route (même compagnon)";
    $("#btn-lastcamp").style.display = campSnapshot ? "" : "none";
    show("#v-over");
    return;
  }
  $("#over-title").textContent = "Fin de l'aventure";
  $("#over-note").textContent = "";
  $("#btn-lastcamp").textContent = "⛺ Reprendre au dernier camp";
  $("#btn-quick").textContent = "↺ Recommencer (même starter)";
  $("#btn-lastcamp").style.display = campSnapshot ? "" : "none";
  $("#over-score").textContent = streak;
  $("#over-msg").textContent = streak<=1 ? "victoire… courage !" :
    streak<5 ? "victoires — pas mal !" :
    streak<10 ? "victoires — beau parcours !" : "victoires — légendaire !";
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
let modeChoisi = "route", remplacerOk = 0;
// Une partie enregistrée n'est remplacée qu'après une seconde validation.
function nouvellePartie(mode){
  sfx.click();
  if(lireSauvegarde() && Date.now() - remplacerOk > 6000){
    remplacerOk = Date.now();
    $("#title-save").textContent = "Une partie est en cours : « Reprendre » la retrouve. Valide encore pour la remplacer.";
    return;
  }
  remplacerOk = 0;
  modeChoisi = mode;
  show("#v-pick");
}
$("#btn-start").onclick = ()=>nouvellePartie("route");
$("#btn-infini").onclick = ()=>nouvellePartie("infini");
$("#btn-reprendre").onclick = ()=>{ sfx.click(); if(!reprendre().ok){ sfx.fail(); $("#title-save").textContent = "Cette partie ne se charge plus. Ouvre « Sauvegarde » pour en importer une."; } };
$("#btn-menu").onclick = ()=>{ sfx.click(); quitterVersMenu(); };
$("#btn-classement").onclick = ()=>{ sfx.click(); renderClassement(); show("#v-classement"); };
$("#btn-classement-back").onclick = ()=>{ sfx.click(); show("#v-title"); };
$("#btn-nom-ok").onclick = ()=>validerNom();
document.querySelectorAll("#v-nom .lettre").forEach(b => b.onclick = ()=>{ sfx.click(); tournerLettre(b, 1); });
$("#btn-next-route").onclick = ()=>{ sfx.click(); spendReserve(); nextRoute(); };
$("#camp-title-btn").onclick = ()=>{ sfx.click(); show("#v-title"); };
$("#btn-reroll").onclick = ()=>{ sfx.click(); autreTrio(); };
$("#btn-pick-back").onclick = ()=>{ sfx.click(); show("#v-title"); };
$("#btn-dex").onclick = ()=>{ sfx.click(); show("#v-dex"); };
$("#btn-dex-back").onclick = ()=>{ sfx.click(); show("#v-title"); };
$("#btn-retry").onclick = ()=>{ sfx.click(); show("#v-title"); };
$("#btn-quick").onclick = ()=>{ sfx.click(); if(lastLine) (run && run.mode === "infini" ? startInfini : startGame)(lastLine); };
// Reprise au dernier campement. Sur une Route, c'est un entraînement : rien ne s'y débloque.
$("#btn-lastcamp").onclick = ()=>{
  sfx.click();
  if(campSnapshot && loadCode(campSnapshot).ok){
    if(inRoute()) run.practice = true;
    sfx.heal(); resumeFromCode();
  }
};
$("#btn-beyond").onclick = ()=>{ sfx.click(); spendReserve(); toBeyond(); };
$("#btn-end-title").onclick = ()=>{ sfx.click(); spendReserve(); show("#v-title"); };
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
  const code = lireSauvegarde();
  $("#save-export").value = code || "";
  $("#save-export-zone").hidden = !code;
  $("#save-none").hidden = !!code;
  $("#save-resume").textContent = code ? resumeSauvegarde(code) : "";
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
$("#btn-copy").onclick = async ()=>{
  sfx.click();
  const ta = $("#save-export");
  try{ await navigator.clipboard.writeText(ta.value); $("#save-msg").textContent = "Code copié."; }
  catch{ ta.focus(); ta.select(); $("#save-msg").textContent = "Code sélectionné : copie-le avec Ctrl+C."; }
};
$("#btn-download").onclick = ()=>{
  sfx.click();
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([$("#save-export").value], {type:"text/plain"}));
  a.download = "route-1-sauvegarde.txt";
  a.click();
  URL.revokeObjectURL(a.href);
  $("#save-msg").textContent = "Fichier route-1-sauvegarde.txt enregistré.";
};
$("#save-file").onchange = async e=>{
  const f = e.target.files[0];
  if(f) $("#load-input").value = (await f.text()).trim();
  $("#load-err").textContent = f ? "Fichier lu : valide avec « Charger »." : "";
};
$("#mute").onclick = ()=>{ muted = !muted; $("#mute").textContent = "SON : "+(muted?"OFF":"ON"); };
show("#v-title");
