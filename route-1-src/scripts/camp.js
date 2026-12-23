/* =================== PNJ & QUÊTES =================== */
const NPCS = [
 {id:"npc_hiker", name:"Marcel le Randonneur", lines:[
  "J'ai croisé un Rocatitan une fois. J'ai encore les semelles qui tremblent.",
  "Le secret des Hautes Herbes ? De bonnes chaussettes, gamin·e.",
  "Un jour j'ai voulu caresser un Bavou. Trois lessives. TROIS.",
  "Les Spectrou n'existent pas. C'est mon reflet qui me suit, c'est tout. Hein ?",
 ]},
 {id:"npc_mamie", name:"Mamie Hortense", lines:[
  "De mon temps, les capsules étaient en bois. Et on était contents.",
  "Mon défunt Polairon ronflait si fort qu'il faisait des avalanches.",
  "Tu as bonne mine. Tes créatures mangent assez ? Tiens, reste pas là.",
  "Le petit Drakindo du voisin a encore brûlé ma haie. Quelle époque.",
 ]},
 {id:"npc_kid", name:"P'tite Lou", lines:[
  "Mon papa dit qu'un Vasaroi vit dans les égouts. J'veux le voir !!",
  "Tu savais que les Zappix font griller les chamallows ? Enfin… presque.",
  "Un jour j'aurai un Drakolosse. Et j'irai à l'école EN VOLANT.",
  "Pchhh… t'as vu un Spectroi toi ? Il paraît que sa couronne flotte !",
 ]},
];
const QUEST_DEFS = [
 {type:"beat", need:3, mk:()=>({text:"Mets K.O. 3 créatures sauvages", t:null}), reward:{caps:2}},
 {type:"beatType", need:2, mk:()=>{const t=Object.keys(EFF).filter(x=>x!=="Normal")[Math.floor(Math.random()*9)]; return {text:"Mets K.O. 2 créatures de type "+t, t};}, reward:{buff:"force"}},
 {type:"capture", need:1, mk:()=>({text:"Capture 1 créature", t:null}), reward:{potion:1, rappel:1}},
 {type:"evolve", need:1, mk:()=>({text:"Fais évoluer 1 créature", t:null}), reward:{buff:"encens", caps:1}},
];
let quest = null;
async function questProgress(type, t){
  if(!quest || quest.done || quest.type !== type) return;
  if(quest.type==="beatType" && quest.t !== t) return;
  quest.got++;
  if(quest.got >= quest.need){
    quest.done = true;
    sfx.lvl();
    // Sur une Route, la récompense est versée tout de suite (CONTENU.md §5.1).
    if(inRoute()){
      const got = grantReward(quest.rewardObj);
      stats.quests++; checkAch();
      quest = null;
      await say("Promesse tenue ! "+got, 1100);
    }else await say("Quête accomplie ! Retourne voir "+NPCS[quest.npcIdx].name+" au campement.", 1100);
  }else{
    await say("(Quête : "+quest.got+"/"+quest.need+")", 450);
  }
}
function grantReward(r){
  const got = [];
  if(r.caps){ capsules = Math.min(6, capsules+r.caps); got.push("+"+r.caps+" capsule"+(r.caps>1?"s":"")); }
  if(r.potion){ potions = Math.min(5, potions+r.potion); got.push("+"+r.potion+" Potion"); }
  if(r.rappel){ rappels = Math.min(3, rappels+r.rappel); got.push("+"+r.rappel+" Rappel"); }
  if(r.buff) got.push(gagnerBonus(r.buff));
  return got.join(" · ");
}
// La boîte du PNJ disparaît après un choix : le curseur, qui était dedans, va à « Reprendre la
// route » au lieu de se perdre (vague 2).
function viderPnjCamp(){
  const zone = $("#camp-npc"), dedans = zone.contains(document.activeElement);
  zone.innerHTML = "";
  if(dedans || document.activeElement === document.body) $("#btn-resume")?.focus({preventScroll:true});
}
function npcBox(npcIdx, text, buttons){
  const npc = NPCS[npcIdx];
  const b = document.createElement("div");
  b.className = "npcbox";
  const slot = document.createElement("div");
  slot.appendChild(makeSpriteCanvas(npc.id, 46));
  b.appendChild(slot);
  const tx = document.createElement("div");
  tx.className = "ntxt";
  tx.innerHTML = '<div class="nname">'+npc.name+'</div><div class="nsay">« '+text+' »</div>';
  const btns = document.createElement("div");
  btns.className = "nbtns";
  (buttons||[]).forEach(bt=>{
    const btn = document.createElement("button");
    btn.className = "mini-btn"; btn.textContent = bt.label;
    btn.onclick = ()=>{ sfx.click(); bt.fn(); };
    btns.appendChild(btn);
  });
  tx.appendChild(btns);
  b.appendChild(tx);
  return b;
}
function renderQuestLine(){
  const qz = $("#camp-quest");
  qz.innerHTML = "";
  if(quest && !quest.done){
    const d = document.createElement("div");
    d.className = "questline";
    d.innerHTML = "◈ <b>Quête en cours</b> — "+quest.text+" <b>("+quest.got+"/"+quest.need+")</b> pour "+NPCS[quest.npcIdx].name;
    qz.appendChild(d);
  }
}
function maybeNpc(){
  const zone = $("#camp-npc");
  zone.innerHTML = "";
  // quête terminée -> le PNJ revient remettre la récompense
  if(quest && quest.done){
    const q = quest;
    zone.appendChild(npcBox(q.npcIdx, "Tu as réussi ! Comme promis, voilà pour toi.", [
      {label:"✦ Récompense", fn:()=>{
        const got = grantReward(q.rewardObj);
        stats.quests++; checkAch();
        quest = null;
        campMsg("Récompense reçue : "+got);
        sfx.catch();
        viderPnjCamp();
        renderQuestLine(); renderCamp();
      }},
    ]));
    return;
  }
  if(Math.random() > 0.65) return; // parfois, personne au camp
  const npcIdx = Math.floor(Math.random()*NPCS.length);
  const npc = NPCS[npcIdx];
  const offerQuest = !quest && Math.random() < 0.55;
  if(offerQuest){
    const def = QUEST_DEFS[Math.floor(Math.random()*QUEST_DEFS.length)];
    const made = def.mk();
    zone.appendChild(npcBox(npcIdx, "Hé, dresseur·euse ! Un service à te demander : "+made.text.replace(/^./, c => c.toLowerCase())+", et je te revaudrai ça.", [
      {label:"✔ Accepter", fn:()=>{
        quest = {npcIdx, type:def.type, t:made.t, need:def.need, got:0, done:false, text:made.text, rewardObj:def.reward};
        campMsg("Quête acceptée !");
        viderPnjCamp();
        renderQuestLine();
      }},
      {label:"✕ Plus tard", fn:()=>{ viderPnjCamp(); }},
    ]));
  }else{
    const line = npc.lines[Math.floor(Math.random()*npc.lines.length)];
    zone.appendChild(npcBox(npcIdx, line, [
      {label:"…d'accord ?", fn:()=>{ viderPnjCamp(); }},
    ]));
  }
}

/* =================== SAUVEGARDE PAR CODE =================== */
// Code v2 : v1 plus l'état de Route `run`, pris au campement ou à la Veillée seulement, dans un
// état stable (ARCHITECTURE.md 6.1). La carte n'y est pas : on la régénère depuis sa graine.
function saveCode(){
  const ser = m=>({l:LINES.indexOf(m.line), si:m.si, lvl:m.lvl, hp:m.hp, xp:m.xp, a:m.alpha?1:0, mh:m.maxhp, at:m.atk, st:m.status?m.status.k:0});
  const d = {v:2, run, team:team.map(ser), box:box.map(ser), active, streak, capsules, potions, rappels,
    buffs, camps, bossPending,
    quest: quest ? {n:quest.npcIdx, type:quest.type, t:quest.t, need:quest.need, got:quest.got, done:quest.done, text:quest.text, rw:quest.rewardObj} : null,
    stats: Object.assign({}, stats, {playMs: totalPlayMs()}), ach: unlocked};
  return btoa(unescape(encodeURIComponent(JSON.stringify(d))));
}
const CODE_ILLISIBLE = "Ce code ne ressemble pas à un code de Route 1.";
const CODE_VERSION = "Ce code vient d'une version différente du jeu.";
// Valide un code en entier avant de toucher à la partie : un code refusé ne change rien.
// Renvoie {ok:true} ou {ok:false, err:"message à afficher"}.
// opts.profil : le code apporte aussi le profil (import d'un ancien code). Une reprise dans ce
// navigateur, ou le retour au dernier campement, garde le profil actuel (D44).
function loadCode(code, opts = {}){
  let d;
  try{ d = JSON.parse(decodeURIComponent(escape(atob(String(code).trim())))); }
  catch(e){ return {ok:false, err:CODE_ILLISIBLE}; }
  if(!d || typeof d !== "object") return {ok:false, err:CODE_ILLISIBLE};
  if(d.v !== 1 && d.v !== 2) return {ok:false, err:CODE_VERSION};
  const entier = (x, min, max) => Number.isInteger(x) && x >= min && x <= max;
  const creatureOk = c => c && entier(c.l, 0, LINES.length-1) && entier(c.si, 0, 2) && entier(c.lvl, 1, 100)
    && (!c.st || STATUS[c.st] || c.st === "burn");
  if(!Array.isArray(d.team) || d.team.length < 1 || d.team.length > 3 || !d.team.every(creatureOk)
    || (d.box && (!Array.isArray(d.box) || !d.box.every(creatureOk)))) return {ok:false, err:CODE_ILLISIBLE};
  if((d.capsules !== undefined && !entier(d.capsules, 0, 6)) || (d.potions !== undefined && !entier(d.potions, 0, 5))
    || (d.rappels !== undefined && !entier(d.rappels, 0, 3))) return {ok:false, err:CODE_ILLISIBLE};
  let carte = null;
  if(d.v === 2 && d.run && d.run.mode === "route"){
    const r = d.run;
    if(!ROUTES[r.routeId] || !Number.isInteger(r.seed)) return {ok:false, err:CODE_ILLISIBLE};
    if(!GENS_CONNUS.includes(r.gen)) return {ok:false, err:CODE_VERSION};
    if(r.palier !== undefined && !entier(r.palier, 0, 50)) return {ok:false, err:CODE_ILLISIBLE};
    // Longueur absente : partie d'avant la vague 2, 10 rangées (sa carte se recharge à l'identique).
    if(r.longueur !== undefined && !entier(r.longueur, 10, 20)) return {ok:false, err:CODE_ILLISIBLE};
    carte = genRoute(r.routeId, r.seed, r.gen, {guardian: r.guardianChoice ?? undefined, palier: r.palier || 0, longueur: r.longueur || 10});
    const chemin = Array.isArray(r.path) ? r.path : [];
    if(!nodeById(carte, r.pos) || !chemin.length || !chemin.every(id => nodeById(carte, id)))
      return {ok:false, err:CODE_ILLISIBLE};
  }
  try{
    const de = s=>{
      const m = makeMon(LINES[s.l], s.si, s.lvl);
      if(s.mh) m.maxhp = s.mh;
      if(s.at) m.atk = s.at;
      if(s.a) m.alpha = true;
      // Codes d'avant la lignée Son : la Brûlure est devenue l'état Assourdi.
      if(s.st) m.status = {k: s.st === "burn" ? "assourdi" : s.st};
      m.hp = Math.max(0, Math.min(m.maxhp, s.hp)); m.xp = s.xp||0;
      return m;
    };
    team = d.team.map(de); box = (d.box||[]).map(de);
    active = Math.min(d.active||0, team.length-1);
    streak = d.streak||0; capsules = d.capsules??4; potions = d.potions??3; rappels = d.rappels??1;
    buffs = Object.assign({force:0,garde:0,charme:0,encens:0}, d.buffs||{});
    camps = d.camps||0; bossPending = !!d.bossPending;
    quest = d.quest ? {npcIdx:d.quest.n, type:d.quest.type, t:d.quest.t, need:d.quest.need, got:d.quest.got, done:d.quest.done, text:d.quest.text, rewardObj:d.quest.rw} : null;
    // Un ancien code n'apporte son profil que si ce navigateur n'en a pas (vague 2 : il vidait les
    // statistiques et le Monstridex d'un joueur qui reprenait une vieille partie).
    if(opts.profil && d.stats && !lire(CLE_PROFIL)) appliquerProfil({stats:d.stats, ach:d.ach});
    // Un code v1, ou pris dans l'Au-delà, reprend dans l'Au-delà.
    // L'infini garde son adversaire en cours et sa marque d'import (D44).
    run = carte ? d.run : Object.assign({mode:"infini"}, d.run?.mode === "infini" ? {encours:d.run.encours || null, importe:!!d.run.importe, partie:d.run.partie} : {});
    routeMap = carte;
    // Le temps déjà joué reste au profil ; le compteur repart d'ici.
    if(!opts.profil) stats.playMs = totalPlayMs();
    playStart = Date.now();
    return {ok:true};
  }catch(e){ return {ok:false, err:CODE_ILLISIBLE}; }
}

/* =================== CAMPEMENT =================== */
function campMsg(t){ $("#camp-msg").textContent = t; }

// D26 : XP donnée hors combat (entraînement au campement, réserve de fin de Route). Les règles
// passent par applyXp ; renvoie la phrase qui raconte ce qui s'est passé.
function giveXp(m, gain){
  const avant = stage(m).name, siAvant = m.si;
  const r = applyXp(m, gain);
  r.evolved.forEach((ev, k) => evolutionsEnAttente.push({from: ev.from, to: ev.to,
    idAvant: m.line.stages[siAvant + k].id, idApres: m.line.stages[siAvant + k + 1].id}));
  for(const ev of r.evolved){ stats.evolutions++; if(ev.si === 2) stats.stage3 = 1; }
  if(r.evolved.length) checkAch();
  let t = avant+" : +"+gain+" XP";
  if(r.levels) t += ", niveau "+m.lvl;
  for(const ev of r.evolved) t += ", évolue en "+ev.to;
  if(r.learned.length) t += ", apprend "+r.learned.join(" et ");
  return t+".";
}
// Entraînement : au campement d'une Route seulement, pas à la Veillée ; 1 Potion = 150 XP, plus
// 100 par palier pour suivre les niveaux d'une Route refaite plus dure (D35).
const peutEntrainer = () => inRoute() && nodeById(routeMap, run.pos)?.kind === "camp";
// D47 : l'entraînement ne coûte plus de Potion (elles servent à soigner) ; une séance par
// campement, pour une seule créature, qui gagne un demi-niveau. Pas de bonus de palier.
const xpEntrainement = m => Math.round(xpNeed(m) * REGLAGES.entrainement);
const dejaEntraine = () => !!run && run.entraine === run.pos;
// kind : "camp" ou "vigil" sur une Route, absent dans l'Au-delà.
function enterCamp(kind){
  busy = true;
  // En infini, être au campement veut dire qu'aucun combat n'est engagé : la reprise y revient (D44).
  if(run && run.mode === "infini") run.encours = null;
  $("#camp-title").textContent = kind === "vigil" ? "⛺ Veillée" : "⛺ Campement";
  if(kind === "vigil"){
    // La Veillée conclut la Route sans l'effacer : 50 % des PV, réanimation à 25 %, états retirés.
    [...team, ...box].forEach(m=>{
      m.hp = m.hp > 0 ? Math.min(m.maxhp, m.hp + Math.round(m.maxhp*0.5)) : Math.round(m.maxhp*0.25);
      m.status = null;
    });
    $("#camp-note").innerHTML = "Le sommet est tout proche. Prépare ton équipe.<br>Autour du feu, chacun récupère <b>la moitié de ses PV</b> ; les créatures K.O. reviennent à <b>25 %</b>.";
  }else{
    [...team, ...box].forEach(m=>{ m.hp = m.maxhp; m.status = null; });
    rappels = Math.min(3, rappels + 1);
  }
  if(kind){
    run.lastCamp = run.pos;
    if(kind === "camp") $("#camp-note").innerHTML = "Toute l'équipe est <b>soignée et réanimée</b> ! Tu reçois <b>+1 Rappel</b>." +
      "<br>« Allez, on s'entraîne ! » Une séance par campement, pour <b>une créature</b> : un demi-niveau.";
  }else{
    camps++;
    if(camps % 3 === 0) bossPending = true;
    $("#camp-note").innerHTML = "Toute l'équipe est <b>soignée et réanimée</b> ! Tu reçois <b>+1 Rappel</b>.<br>Les Potions, elles, se trouvent sur les adversaires vaincus…" +
      (bossPending ? "<br><b style='color:#8a2a20'>⚠ Rumeur : une créature ALPHA rôde sur la route. Prépare-toi !</b>" : "<br>Prochain campement dans "+CAMP_EVERY+" victoires.");
  }
  campMsg("");
  $("#save-output").style.display = "none";
  show("#v-camp");
  viderPnjCamp();
  // Sur une Route, les PNJ sont des étapes de la carte, pas des visiteurs du campement.
  if(!kind) maybeNpc();
  renderQuestLine();
  renderCamp();
  sfx.heal();
  campSnapshot = saveCode(); // point de reprise en cas de défaite
}
function resumeFromCode(){
  busy = true;
  $("#camp-title").textContent = inRoute() && rowOf(run.pos) === longueurRun() - 1 ? "⛺ Veillée" : "⛺ Campement";
  $("#camp-note").innerHTML = (inRoute() && run.practice ? "<b>Entraînement.</b> Une victoire ici ne débloque rien.<br>" : "") +
    (inRoute() && run.practice ? "" : "<b>Partie reprise.</b> ") + "Organise ton équipe, puis reprends la route." +
    (bossPending ? "<br><b style='color:#8a2a20'>⚠ Une créature ALPHA t'attend dehors…</b>" : "");
  campMsg("");
  viderPnjCamp();
  $("#save-output").style.display = "none";
  show("#v-camp");
  renderQuestLine();
  renderCamp();
  refreshBars();
}
// Après une action au campement, tout est redessiné : le curseur revient sur la même créature,
// sur le même geste s'il est encore possible, sinon sur un geste qui ne la déplace pas, sinon sur
// « Reprendre la route » (bugs 1 et 14). Jamais sur Ranger, Équipe ou Relâcher par défaut (B6) :
// A en rafale faisait aller et venir la créature entre l'équipe et la Boîte.
const GESTES_DEPLACENT = ["boite", "equipe", "relacher"];
function recadrerCamp(m, geste){
  const rang = document.querySelectorAll("#v-camp .crow")[[...team, ...box].indexOf(m)];
  const libres = [...(rang?.querySelectorAll("button:not(:disabled)") || [])];
  (geste && !GESTES_DEPLACENT.includes(geste) && libres.find(b => b.dataset.geste === geste)
    || libres.find(b => !GESTES_DEPLACENT.includes(b.dataset.geste))
    || $("#btn-resume")).focus();
}
// Bouton d'une ligne de créature : texte court à l'écran, nom complet pour les aides techniques (bug 15).
function boutonCamp(texte, label, geste, action, warn){
  const b = document.createElement("button");
  b.type = "button"; b.className = "mini-btn" + (warn ? " warn" : ""); b.textContent = texte;
  b.setAttribute("aria-label", label); b.dataset.geste = geste;
  b.onclick = action;
  return b;
}
function campRow(m, where, idx){
  const row = document.createElement("div");
  row.className = "crow" + (m.hp<=0 ? " ko" : "");
  const slot = document.createElement("div");
  slot.appendChild(makeSpriteCanvas(stage(m).id, 38));
  row.appendChild(slot);
  const info = document.createElement("div");
  info.className = "cinfo";
  const isLead = (where==="team" && idx===active);
  info.innerHTML = '<div class="cname">'+(isLead?'<span class="lead">★</span> ':'')+typeIco(m.line.type, 12)+' '+stage(m).name+(m.alpha?' <span style="color:#8a2a20">α</span>':'')+
    ' N.'+m.lvl+'</div>'+
    '<div class="chp">'+m.hp+'/'+m.maxhp+' PV · '+m.line.type+'</div>'+
    '<div class="minihp"><i style="width:'+(m.hp/m.maxhp*100)+'%"></i></div>';
  row.appendChild(info);
  const btns = document.createElement("div");
  btns.className = "cbtns";
  const nom = stage(m).name;
  if(where==="team"){
    const b1 = boutonCamp("★ 1er", "Mettre "+nom+" en tête", "tete", ()=>{ sfx.click();
      const [mv] = team.splice(idx,1); team.unshift(mv); active = 0;
      campMsg(nom+" ouvrira le prochain combat.");
      renderCamp(); recadrerCamp(mv, "tete"); });
    b1.disabled = isLead;
    btns.appendChild(b1);
    const b2 = boutonCamp("▼ Boîte", "Ranger "+nom+" dans la Boîte", "boite", ()=>{ sfx.click();
      const [mv] = team.splice(idx,1); box.push(mv); active = 0;
      campMsg(nom+" se repose dans la Boîte.");
      renderCamp(); recadrerCamp(mv, "equipe"); });
    b2.disabled = team.length<=1;
    btns.appendChild(b2);
  }else{
    const b1 = boutonCamp("▲ Équipe", "Faire entrer "+nom+" dans l'équipe", "equipe", ()=>{ sfx.click();
      const [mv] = box.splice(idx,1); team.push(mv); active = 0;
      campMsg(nom+" rejoint l'équipe !");
      renderCamp(); recadrerCamp(mv, "boite"); });
    b1.disabled = team.length>=3;
    btns.appendChild(b1);
    // Relâcher est définitif : confirmation nommée, « Non » d'abord (D42, bug 1).
    btns.appendChild(boutonCamp("✕ Relâcher", "Relâcher "+nom, "relacher", ()=>{ sfx.click();
      confirmer("Relâcher "+nom+" N."+m.lvl+" ? Il ne reviendra pas.", "Relâcher", ()=>{
        box.splice(box.indexOf(m), 1);
        capsules = Math.min(6, capsules + 1);
        campMsg(nom+" repart dans les Hautes Herbes… +1 capsule.");
        renderCamp();
        // La ligne a disparu : le curseur va à la créature suivante de la Boîte, sinon à la reprise.
        (document.querySelectorAll("#camp-box .crow")[Math.min(idx, box.length-1)]?.querySelector("button:not(:disabled)")
          || $("#btn-resume")).focus();
      });
    }, true));
  }
  // D36 : Potion ou Rappel, au campement comme à la Veillée.
  for(const b of boutonsSoin(m, (t, objet) => {
    campMsg(t); renderCamp(); refreshBottom(); recadrerCamp(m, objet);
  })) btns.appendChild(b);
  // D26 : entraînement, pour l'équipe comme pour la Boîte.
  if(peutEntrainer()){
    const bt = document.createElement("button");
    bt.className = "mini-btn"; bt.textContent = "✚ Entraîner"; bt.dataset.geste = "entrainer";
    bt.setAttribute("aria-label", "Entraîner "+stage(m).name+" : +"+xpEntrainement(m)+" XP"+(dejaEntraine() ? ", séance déjà faite" : ""));
    bt.disabled = dejaEntraine();
    bt.onclick = ()=>{ if(dejaEntraine()) return; sfx.lvl();
      run.entraine = run.pos;
      campMsg("« Allez, on s'entraîne ! » "+giveXp(m, xpEntrainement(m)));
      autoSave();
      renderCamp(); refreshBottom(); recadrerCamp(m, "entrainer");
      jouerEvolutions(); };
    btns.appendChild(bt);
  }
  row.appendChild(btns);
  return row;
}
// Objets hors combat (D36) : Potion (+60 % des PV max, comme en combat) sur une créature debout
// et blessée, Rappel (50 % des PV) sur une créature K.O. Au campement, à la Veillée et sur la
// carte. Renvoie la phrase à afficher, ou null si l'objet ne sert à rien sur cette créature.
const potionUtile = m => potions > 0 && m.hp > 0 && m.hp < m.maxhp;
const rappelUtile = m => rappels > 0 && m.hp <= 0;
function soigner(m, objet){
  if(objet === "potion" && potionUtile(m)){
    potions--;
    const avant = m.hp;
    m.hp = Math.min(m.maxhp, m.hp + Math.round(m.maxhp*REGLAGES.potionHorsCombat));
    sfx.heal();
    return stage(m).name+" récupère "+(m.hp - avant)+" PV. Il reste "+pluriel(potions, "Potion")+".";
  }
  if(objet === "rappel" && rappelUtile(m)){
    rappels--;
    m.hp = Math.round(m.maxhp*0.5);
    m.status = null;
    sfx.heal();
    return stage(m).name+" est réanimé ("+m.hp+" PV). Il reste "+pluriel(rappels, "Rappel")+".";
  }
  return null;
}
// Boutons d'objets d'une créature, pour le campement et le panneau Équipe.
function boutonsSoin(m, apres){
  const out = [];
  for(const [objet, utile, label] of [["potion", potionUtile, "✚ Potion"], ["rappel", rappelUtile, "✣ Rappel"]]){
    if(objet === "rappel" ? m.hp > 0 : m.hp <= 0) continue;
    const b = document.createElement("button");
    b.type = "button"; b.className = "mini-btn"; b.textContent = label; b.dataset.geste = objet;
    b.setAttribute("aria-label", (objet === "potion" ? "Donner une Potion à " : "Utiliser un Rappel sur ")+stage(m).name);
    b.disabled = !utile(m);
    b.onclick = () => { const t = soigner(m, objet); if(t) apres(t, objet); };
    out.push(b);
  }
  return out;
}

// Sac, toujours lisible au campement : on y décide de dépenser une Potion ou non.
function renderBag(){
  $("#camp-bag").innerHTML = '<span>'+ico("capsule")+" Capsules "+capsules+"/6</span><span>"+ico("potion")+" Potions <b>"+potions+"</b>/5</span><span>"+ico("rappel")+" Rappels "+rappels+"/3</span>";
}
function renderCamp(){
  renderBag();
  $("#camp-title-btn").hidden = inRoute();
  const tb = $("#camp-team"), bb = $("#camp-box");
  tb.innerHTML = ""; bb.innerHTML = "";
  team.forEach((m,i)=>tb.appendChild(campRow(m,"team",i)));
  $("#box-count").textContent = box.length;
  if(box.length===0){
    const e = document.createElement("div");
    e.className = "boxempty";
    e.textContent = "Vide. Capture des créatures quand l'équipe est pleine : elles arrivent ici.";
    bb.appendChild(e);
  }else{
    box.forEach((m,i)=>bb.appendChild(campRow(m,"box",i)));
  }
  // Chaque changement au campement (équipe, objets, entraînement) est aussitôt enregistré.
  autoSave();
}
async function leaveCamp(){
  if(inRoute()){ resolveNode(run.pos); backToMap(); return; }
  show("#v-battle");
  spawnPlayer();
  $("#f-enemy").style.opacity = 0;
  setActions([]);
  await say("En route ! L'aventure continue…", 500);
  nextEnemy();
}
