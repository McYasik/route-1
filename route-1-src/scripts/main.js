/* =================== CONSTRUCTION DES ÉCRANS =================== */
function buildTitle(){
  const par = $("#parade");
  par.innerHTML = "";
  LINES.forEach(l=>{
    const s = document.createElement("div");
    s.className = "slot";
    s.appendChild(makeSpriteCanvas(l.stages[0].id, 38));
    par.appendChild(s);
  });
}
function buildPick(){
  const box = $("#pick-cards");
  box.innerHTML = "";
  LINES.filter(l=>l.starter).forEach(l=>{
    const d = l.stages[0];
    const c = document.createElement("div");
    c.className = "card";
    c.innerHTML = '<div class="nm">'+d.name+'</div>' +
      '<span class="tpill" style="background:'+TYPE_COLORS[l.type]+'">'+l.type+'</span>';
    const slot = document.createElement("div"); slot.className = "slot";
    slot.appendChild(makeSpriteCanvas(d.id, 72));
    c.insertBefore(slot, c.firstChild);
    c.onmouseenter = ()=>{ $("#pick-desc").textContent = d.desc; };
    c.onclick = ()=>{ sfx.lvl(); startGame(l); };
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

function startGame(line){
  lastLine = line;
  stats.playMs = totalPlayMs();
  playStart = Date.now();
  campSnapshot = null;
  team = [makeMon(line, 0, 5)];
  box = [];
  active = 0; streak = 0; capsules = 4; potions = 3; rappels = 1; busy = true;
  buffs = {force:0, garde:0, charme:0, encens:0};
  camps = 0; bossPending = false; quest = null;
  enemy = null;
  show("#v-battle");
  spawnPlayer();
  $("#f-enemy").style.opacity = 0;
  $("#capsule").style.display = "none";
  setActions([]);
  say("Bienvenue dans les Hautes Herbes, dresseur·euse !", 700).then(nextEnemy);
}

function gameOver(){
  show("#v-over");
  $("#btn-lastcamp").style.display = campSnapshot ? "" : "none";
  $("#over-score").textContent = streak;
  $("#over-msg").textContent = streak<=1 ? "victoire… courage !" :
    streak<5 ? "victoires — pas mal !" :
    streak<10 ? "victoires — beau parcours !" : "victoires — légendaire !";
}

/* =================== BOOT =================== */
// Les vignettes lisent les bandes de sprites : on attend leur chargement pour construire les écrans.
// La capsule aussi : son sprite pixel art, s'il existe, remplace sa grille 16x16.
loadSheets().then(()=>{
  if(SHEETS.capsule) drawThumb($("#cv-capsule"), "capsule", 30);
  else drawSprite($("#cv-capsule"), "capsule");
  buildTitle(); buildPick(); buildDex();
});
$("#btn-start").onclick = ()=>{ sfx.click(); show("#v-pick"); };
$("#btn-dex").onclick = ()=>{ sfx.click(); show("#v-dex"); };
$("#btn-dex-back").onclick = ()=>{ sfx.click(); show("#v-title"); };
$("#btn-retry").onclick = ()=>{ sfx.click(); show("#v-title"); };
$("#btn-quick").onclick = ()=>{ sfx.click(); if(lastLine) startGame(lastLine); };
$("#btn-lastcamp").onclick = ()=>{
  sfx.click();
  if(campSnapshot && loadCode(campSnapshot)){ sfx.heal(); resumeFromCode(); }
};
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
$("#btn-load").onclick = ()=>{ sfx.click(); $("#load-err").textContent=""; $("#load-input").value=""; show("#v-load"); };
$("#btn-load-back").onclick = ()=>{ sfx.click(); show("#v-title"); };
$("#btn-do-load").onclick = ()=>{
  sfx.click();
  if(loadCode($("#load-input").value)){ sfx.lvl(); resumeFromCode(); }
  else{ sfx.fail(); $("#load-err").textContent = "Code invalide ou abîmé… vérifie le copier-coller."; }
};
$("#mute").onclick = ()=>{ muted = !muted; $("#mute").textContent = "SON : "+(muted?"OFF":"ON"); };
show("#v-title");
