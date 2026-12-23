/* =================== ÉVÉNEMENTS ET PNJ DE LA ROUTE =================== */
// Scènes des étapes « ? » (docs/CONTENU.md §2.2) et étape PNJ (§5). Une scène = un texte et deux
// choix. Un choix appliqué résout la case tout de suite et l'enregistre : quitter puis reprendre ne
// le rejoue pas (D44). Un choix qui lance un combat garde son adversaire dans run.encours.spec.

// Règles communes des effets (CONTENU.md §0).
const vivants = () => team.filter(m => m.hp > 0);
const actifScene = () => team[active]?.hp > 0 ? team[active] : vivants()[0];
const nomDe = m => stage(m).name;
function soignerPct(m, pct){ if(m && m.hp > 0) m.hp = Math.min(m.maxhp, m.hp + Math.ceil(m.maxhp * pct)); }
// Une perte hors combat n'est jamais mortelle : on s'arrête à 1 PV.
function blesser(m, pct){ if(m && m.hp > 0) m.hp = Math.max(1, m.hp - Math.ceil(m.maxhp * pct)); }
// Niveau d'un combat sauvage de la rangée, sans le bonus aléatoire, palier compris.
const niveauRangee = n => Math.min(REGLAGES.niveauMax, routeDef(run.routeId).niveau(n.row) + PALIER_NIV * (run.palier || 0));
const ligneDe = type => LINES.findIndex(l => l.type === type);
// XP hors combat : toute l'équipe non K.O., avec montées de niveau et évolutions.
function xpEquipe(xp){ return vivants().map(m => giveXp(m, xp)).join(" "); }
// Objet de la table de butin, garanti ; renvoie ce qui a été réellement gagné.
function objetGaranti(){
  const k = drawLoot(), txt = lootLabel(k);
  if(k === "potion") potions = Math.min(5, potions + 1);
  else if(k === "rappel") rappels = Math.min(3, rappels + 1);
  else gagnerBonus(k);
  stats.drops++;
  return txt;
}
const plein = "Ton sac ne peut pas en contenir davantage.";
function ajouter(objet, n){
  const max = {capsules:6, potions:5, rappels:3}[objet];
  const avant = {capsules, potions, rappels}[objet], apres = Math.min(max, avant + n);
  if(objet === "capsules") capsules = apres; else if(objet === "potions") potions = apres; else rappels = apres;
  const noms = {capsules:"capsule", potions:"Potion", rappels:"Rappel"};
  const gain = apres - avant;
  return gain ? "+"+gain+" "+noms[objet]+(gain > 1 ? "s" : "")+"."+(gain < n ? " "+plein : "") : plein;
}

// Chaque choix : libellé, raison d'être désactivé (ou null), effet. L'effet renvoie le texte du
// résultat, ou {combat:spec} pour un combat immédiat.
const SCENES = {
  source: {texte:"Une source claire coule entre deux pierres.", choix:[
    {label:"Boire", fn:() => { vivants().forEach(m => soignerPct(m, 0.5)); return "L'eau fraîche fait du bien : toute l'équipe récupère la moitié de ses PV."; }},
    {label:"Remplir une gourde", fn:() => ajouter("potions", 1)},
  ]},
  baies: {texte:"Un buisson croule sous des baies violettes.", choix:[
    {label:"Les donner à ta créature active", off:() => actifScene()?.hp >= actifScene()?.maxhp ? "Elle est déjà en pleine forme." : null,
      fn:() => { const m = actifScene(); m.hp = m.maxhp; return nomDe(m)+" se régale et récupère tous ses PV."; }},
    {label:"Les garder pour plus tard", fn:() => ajouter("potions", 1)},
  ]},
  bavou_blesse: {texte:"Un petit Bavou blessé te regarde sans bouger.", choix:[
    {label:"Le soigner (−1 Potion)", off:() => potions < 1 ? "Il te faut une Potion." : null, fn:n => {
      potions--;
      const b = makeMon(LINES[ligneDe("Poison")], 0, niveauRangee(n));
      b.hp = Math.ceil(b.maxhp / 2);
      stats.seen[stage(b).id] = 1;
      const ou = team.length < 3 ? (team.push(b), "rejoint ton équipe") : (box.push(b), "rejoint ta Boîte");
      return "Bavou se relève et te suit. Il "+ou+".";
    }},
    {label:"Passer ton chemin", fn:() => "Bavou te regarde partir."},
  ]},
  nid: {texte:"Quelque chose remue dans un nid sous les racines.", choix:[
    {label:"Fouiller", fn:n => {
      const groupe = routeDef(run.routeId).groupes.foret;
      const line = ligneDe(groupe[Math.floor(Math.random() * groupe.length)]), lvl = niveauRangee(n) + 1;
      return {combat:{line, lvl, si:stageForLvl(lvl), ctx:"wild", evt:"nid"}};
    }},
    {label:"Passer", fn:() => "Mieux vaut ne pas réveiller ce qui dort."},
  ]},
  empreintes: {texte:"Des empreintes fraîches s'enfoncent dans les herbes.", choix:[
    {label:"Les suivre", fn:n => {
      const R = routeDef(run.routeId), groupe = R.groupes[R.zone(n.row, longueurRun())];
      const rares = LINES.map((l, i) => i).filter(i => !groupe.includes(LINES[i].type) && i !== routeMap.guardian.line);
      const line = rares[Math.floor(Math.random() * rares.length)], lvl = niveauRangee(n);
      return {combat:{line, lvl, si:stageForLvl(lvl), ctx:"wild", evt:"empreintes"}};
    }},
    {label:"Ramasser ce qu'elle a perdu", fn:() => ajouter("capsules", 1)},
  ]},
  defi_lou: {texte:"P'tite Lou : « J'te parie une capsule que ton prochain adversaire te met au tapis ! »", choix:[
    {label:"Relever le défi (mise : 1 capsule)", off:() => capsules < 1 ? "Il te faut une capsule." : null, fn:() => {
      capsules--;
      run.pending = {lou:true};
      return "Pari tenu. Si ta créature active tient debout à la fin du prochain combat, Lou te rend 3 capsules.";
    }},
    {label:"Refuser", fn:() => "« T'es pas drôle. »"},
  ]},
  conseil_hortense: {texte:"Mamie Hortense tricote sur une souche.", choix:[
    {label:"L'écouter", fn:() => {
      const g = LINES[routeMap.guardian.line];
      const bons = Object.keys(EFF).filter(t => t !== "Normal" && effMult(t, g.type) > 1);
      const t = bons[Math.floor(Math.random() * bons.length)] || "Normal";
      run.hint = "Les "+guardianName()+" détestent le type "+t+", mon petit.";
      return "« "+run.hint+" » Son conseil reste noté sur ta carte.";
    }},
    {label:"Lui laisser une Potion (−1 Potion)", off:() => potions < 1 ? "Il te faut une Potion." : null,
      fn:() => { potions--; return "« Tu es bien gentil·le. Tiens, prends ça. » "+ajouter("rappels", 1); }},
  ]},
  eboulement: {texte:"Un arbre mort barre le sentier.", choix:[
    {label:"Le déplacer", fn:() => { const m = actifScene(); blesser(m, 0.2); return nomDe(m)+" pousse de toutes ses forces. Dessous, tu trouves : "+objetGaranti()+"."; }},
    {label:"Le contourner", fn:() => { vivants().forEach(m => blesser(m, 0.05)); return "Le détour est long : toute l'équipe perd un peu de PV."; }},
  ]},
  orage: {texte:"Le ciel gronde, les antennes des Zappix crépitent.", choix:[
    {label:"S'abriter sous un chêne", fn:() => { vivants().forEach(m => soignerPct(m, 0.2)); return "À l'abri, l'équipe souffle un peu et récupère des PV."; }},
    {label:"Courir sous la pluie", fn:() => "Trempé·e, mais plus fort·e. "+xpEquipe(30)},
  ]},
  marchand: {texte:"Un marchand ambulant fait tinter ses bocaux.", choix:[
    {label:"2 Potions contre 1 Rappel", off:() => potions < 2 ? "Il te faut deux Potions." : rappels >= 3 ? plein : null,
      fn:() => { potions -= 2; return "Marché conclu. "+ajouter("rappels", 1); }},
    {label:"1 capsule contre 1 Potion", off:() => capsules < 1 ? "Il te faut une capsule." : potions >= 5 ? plein : null,
      fn:() => { capsules--; return "Marché conclu. "+ajouter("potions", 1); }},
    // Toujours possible : sac plein ou vide, on peut repartir (B3).
    {label:"Passer ton chemin", fn:() => "Le marchand hausse les épaules et range ses bocaux."},
  ]},
  brume: {texte:"Une brume violette envahit le sentier. Des rires d'enfant.", choix:[
    {label:"Avancer quand même", fn:n => {
      const lvl = niveauRangee(n);
      return {combat:{line:ligneDe("Spectre"), lvl, si:stageForLvl(lvl), ctx:"wild", evt:"brume"}};
    }},
    {label:"Attendre que ça passe", fn:() => {
      const m = actifScene();
      const t = m.status ? "" : (m.status = {k:"poison"}, nomDe(m)+" respire la brume et s'empoisonne. ");
      return t+xpEquipe(20);
    }},
  ]},
  vieux_camp: {texte:"Les restes d'un campement, encore tièdes.", choix:[
    {label:"Se reposer", fn:() => { const m = actifScene(); m.hp = m.maxhp; m.status = null; return nomDe(m)+" dort un peu et récupère tous ses PV."; }},
    {label:"Fouiller les sacs", fn:() => "Au fond d'un sac : "+objetGaranti()+"."},
  ]},
};

// Boîte de scène : un texte et des boutons ; un bouton désactivé affiche sa raison.
function sceneBox(texte, boutons){
  const b = document.createElement("div");
  b.className = "npcbox";
  const tx = document.createElement("div");
  tx.className = "ntxt";
  const p = document.createElement("p");
  p.className = "nsay"; p.textContent = texte;
  tx.appendChild(p);
  const zone = document.createElement("div");
  zone.className = "nbtns";
  for(const bt of boutons){
    const btn = document.createElement("button");
    btn.className = "mini-btn";
    const raison = bt.off ? bt.off() : null;
    btn.textContent = bt.label + (raison ? " · " + raison : "");
    btn.disabled = !!raison;
    btn.onclick = () => { sfx.click(); bt.fn(); };
    zone.appendChild(btn);
  }
  tx.appendChild(zone);
  b.appendChild(tx);
  return b;
}

// Étape « ? » : la scène, puis son résultat.
function showEvent(n){
  busy = true;
  const ev = EVENTS[n.event], sc = SCENES[n.event];
  $("#event-title").textContent = ev.nom + " · " + ev.indice;
  const zone = $("#event-box");
  zone.innerHTML = "";
  zone.appendChild(sceneBox(sc.texte, sc.choix.map(c => ({label:c.label, off:c.off, fn:() => choisir(n, c)}))));
  show("#v-event");
  $("#event-box button:not(:disabled)")?.focus({preventScroll:true});
}
async function choisir(n, c){
  // Double clic : une seule fois. La case résolue reste la position courante, d'où le test du chemin.
  if(run.phase !== "node" || run.pos !== n.id || run.path.includes(n.id)) return;
  const r = c.fn(n);
  run.log.events.push(n.event);
  if(r && r.combat){
    // Le combat de l'événement est gardé : quitter puis reprendre ramène le même (D44).
    run.encours = Object.assign(run.encours || {id:n.id}, {spec:r.combat});
    autoSave();
    startBattle(r.combat);
    return;
  }
  resolveNode(n.id);
  autoSave();
  checkAch();
  resultat(r);
  await jouerEvolutions();
}
// Résultat d'une scène, puis retour à la carte.
function resultat(texte){
  const zone = $("#event-box");
  zone.innerHTML = "";
  zone.appendChild(sceneBox(texte, [{label:"Reprendre la route ▼", fn:backToMap}]));
  $("#event-box button")?.focus({preventScroll:true});
}

// Quêtes proposées par chaque PNJ (CONTENU.md §5.2), parmi celles du campement.
const QUETES_PNJ = {npc_hiker:["beat", "beatType"], npc_mamie:["capture", "evolve"], npc_kid:["beatType", "capture"]};
// Une évolution n'est proposée que si une créature de l'équipe peut encore évoluer bientôt (§5.3).
const peutEvoluerBientot = () => team.some(m => m.si < m.line.stages.length - 1 && EVO_AT[m.si] - m.lvl <= 2);

// Étape PNJ : une quête (70 % si aucune en cours) ou une réplique. Le tirage est gardé dans
// run.encours pour qu'une reprise montre la même chose.
function showNpc(n){
  busy = true;
  const npc = NPCS[n.npc];
  $("#event-title").textContent = npc.name;
  if(!run.encours?.pnj){
    const types = QUETES_PNJ[npc.id].filter(t => t !== "evolve" || peutEvoluerBientot());
    let pnj;
    // Pas de quête après la rangée 6 : trop tard pour la remplir avant le gardien (vague 2).
    if(!quest && types.length && n.row <= longueurRun() - 4 && Math.random() < 0.7){
      // Le tirage se fait une fois, hors du find (qui rappellerait le hasard à chaque élément).
      const type = types[Math.floor(Math.random() * types.length)];
      const def = QUEST_DEFS.find(d => d.type === type);
      pnj = {quete:def.type, made:def.mk()};
    }else pnj = {ligne:npc.lines[Math.floor(Math.random() * npc.lines.length)]};
    run.encours = Object.assign(run.encours || {id:n.id}, {pnj});
    autoSave();
  }
  const pnj = run.encours.pnj, zone = $("#event-box");
  zone.innerHTML = "";
  const fin = texte => { resolveNode(n.id); autoSave(); resultat(texte); };
  const libre = () => run.phase === "node" && run.pos === n.id && !run.path.includes(n.id);
  if(pnj.quete){
    const def = QUEST_DEFS.find(d => d.type === pnj.quete);
    zone.appendChild(npcBox(n.npc, "Un service à te demander : "+pnj.made.text.replace(/^./, c => c.toLowerCase())+", et je te revaudrai ça.", [
      {label:"✔ Accepter", fn:() => {
        if(!libre()) return;
        quest = {npcIdx:n.npc, type:def.type, t:pnj.made.t, need:def.need, got:0, done:false, text:pnj.made.text, rewardObj:def.reward};
        fin("Quête acceptée : "+pnj.made.text+".");
      }},
      {label:"✕ Refuser", fn:() => { if(libre()) fin(npc.name+" haussera les épaules."); }},
    ]));
  }else{
    zone.appendChild(npcBox(n.npc, pnj.ligne, [
      {label:"Reprendre la route", fn:() => { if(libre()){ resolveNode(n.id); autoSave(); } backToMap(); }},
    ]));
  }
  show("#v-event");
  $("#event-box button:not(:disabled)")?.focus({preventScroll:true});
}

// Après un combat gagné sur la Route : défi de Lou en attente, butin du nid (CONTENU.md §2.2).
async function suitesDeCombat(vaincu){
  if(vaincu.evt === "nid") await say("Le nid était plein : "+ajouter("capsules", 2), 900);
  if(run.pending?.lou){
    const tient = player().hp > 0;
    run.pending = null;
    await say(tient ? "P'tite Lou : « Pfff… t'as gagné. » "+ajouter("capsules", 3) : "P'tite Lou : « J'te l'avais dit ! » La mise est perdue.", 1000);
  }
}
