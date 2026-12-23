/* =================== LANCER DE CAPSULE =================== */
function throwCapsule(){
  return new Promise(res=>{
    const cap = $("#capsule");
    const from = arenaPos($("#f-player")), to = arenaPos($("#f-enemy"));
    from.y -= 30;
    cap.style.display = "block";
    sfx.throw();
    const t0 = performance.now(), DUR = 680;
    const cx = (from.x+to.x)/2, cy = Math.min(from.y, to.y) - 86; // sommet de l'arc
    function step(now){
      let t = Math.min(1, (now-t0)/DUR);
      const e = t; // linéaire le long de la courbe (l'arc fait le travail)
      const x = (1-e)*(1-e)*from.x + 2*(1-e)*e*cx + e*e*to.x;
      const y = (1-e)*(1-e)*from.y + 2*(1-e)*e*cy + e*e*to.y;
      cap.style.left = (x-15)+"px";
      cap.style.top = (y-15)+"px";
      cap.firstElementChild.style.transform = "rotate("+(t*720)+"deg)";
      if(t<1) requestAnimationFrame(step);
      else { cap.firstElementChild.style.transform = "none"; res(); }
    }
    requestAnimationFrame(step);
  });
}
async function capsuleDrop(){
  const cap = $("#capsule");
  const x = parseFloat(cap.style.left), y = parseFloat(cap.style.top);
  // petite chute + rebond
  for(const [dy,d] of [[26,140],[18,110],[26,120]]){
    cap.style.transition = "top "+d+"ms ease-in";
    cap.style.top = (y+dy)+"px";
    await sleep(d+20);
  }
  cap.style.transition = "";
  beep(160,.06,"square",.05);
}

/* =================== ÉTATS EN COMBAT =================== */
async function maybeStatus(target, moveType, sel, byPlayer){
  const k = rollStatus(target, moveType);
  if(!k) return;
  target.status = {k};
  sfx.wob();
  burst(sel, moveType, 6);
  refreshBars();
  await say(stage(target).name + STATUS[k].onset, 850);
  if(byPlayer){ stats.statusInflicted++; checkAch(); }
}
async function canAct(m){
  if(!m.status) return true;
  if(m.status.k === "freeze"){
    if(Math.random() < 0.4){ m.status = null; refreshBars(); await say(stage(m).name+" dégèle !", 600); return true; }
    await say(stage(m).name+" est gelé et ne peut pas bouger !", 750);
    return false;
  }
  if(m.status.k === "para" && Math.random() < 0.25){
    await say(stage(m).name+" est paralysé ! Impossible d'attaquer !", 750);
    return false;
  }
  return true;
}
async function tickStatus(m, sel){
  if(!m.status) return;
  const st = STATUS[m.status.k];
  if(!st.dot) return;
  const d = Math.max(1, Math.ceil(m.maxhp*st.dot));
  m.hp -= d;
  sauverCombat();
  sfx.hit();
  floatText(sel, "-"+d, st.c);
  anim(sel, "hit", 400);
  refreshBars();
  await say(stage(m).name+" souffre de son état ("+st.tag.toLowerCase()+") !", 550);
}

/* =================== COMBAT =================== */
// effMult et damage sont dans rules.js.

async function playerAttack(i){
  if(busy) return; busy = true;
  setActions([]);
  // L'adversaire de ce tour : si la partie change pendant le récit (Menu, autre partie), le tour
  // s'arrête au lieu de frapper un adversaire disparu.
  const p = player(), m = moveOf(p,i), cible = enemy;
  if(!(await canAct(p))){
    await tickStatus(p, "#f-player");
    if(p.hp<=0){ await playerFaints(); return; }
    await enemyTurn(); return;
  }
  drawFighter(p, false, "attaque"); // refreshBars, après le coup, la remet au repos
  await say(stage(p).name+" utilise "+m.n+" !", 250);
  sfx.atk();
  await anim("#f-player","lunge-r",450);
  let {dmg, eff} = damage(p, m, enemy);
  if(buffActive("force")) dmg = Math.round(dmg*REGLAGES.bonusForce);
  enemy.hp -= dmg;
  stats.dmgDealt += dmg;
  sauverCombat();
  sfx.hit();
  burst("#f-enemy", m.t);
  floatText("#f-enemy", "-"+dmg, TYPE_COLORS[m.t]);
  anim("#f-enemy","hit",500);
  refreshBars();
  if(eff>1) await say("C'est super efficace !", 900);
  if(eff<1) await say("Ce n'est pas très efficace…", 900);
  await sleep(350);
  if(enemy !== cible) return;
  await maybeStatus(enemy, m.t, "#f-enemy", true);
  if(enemy.hp<=0){ await enemyFaints(); return; }
  await tickStatus(p, "#f-player");
  if(p.hp<=0){ await playerFaints(); return; }
  if(enemy !== cible) return;
  await enemyTurn();
}

async function enemyTurn(){
  const p = player(), moi = enemy;
  if(!moi) return;
  if(!(await canAct(enemy))){
    await tickStatus(enemy, "#f-enemy");
    if(enemy.hp<=0){ await enemyFaints(); return; }
    busy = false;
    await say("Que doit faire "+stage(p).name+" ?", 0);
    mainMenu();
    return;
  }
  const opts = enemy.moves.map((_,i)=>moveOf(enemy,i));
  opts.sort((a,b)=> effMult(b.t,p.line.type)*b.p - effMult(a.t,p.line.type)*a.p);
  const m = (Math.random()<0.7) ? opts[0] : opts[Math.floor(Math.random()*opts.length)];
  drawFighter(enemy, true, "attaque"); // refreshBars, après le coup, la remet au repos
  await say(stage(enemy).name+(enemy.boss ? " ALPHA" : " sauvage")+" utilise "+m.n+" !", 250);
  sfx.atk();
  await anim("#f-enemy","lunge-l",450);
  if(enemy !== moi) return;
  let {dmg, eff} = damage(enemy, m, p);
  if(buffActive("garde")) dmg = Math.max(1, Math.round(dmg*0.75));
  p.hp -= dmg;
  stats.dmgTaken += dmg;
  sauverCombat();
  sfx.hit();
  burst("#f-player", m.t);
  floatText("#f-player", "-"+dmg, TYPE_COLORS[m.t]);
  anim("#f-player","hit",500);
  refreshBars();
  if(eff>1) await say("C'est super efficace !", 900);
  if(eff<1) await say("Ce n'est pas très efficace…", 900);
  if(p.hp<=0){ await playerFaints(); return; }
  await maybeStatus(p, m.t, "#f-player", false);
  await tickStatus(enemy, "#f-enemy");
  if(enemy.hp<=0){ await enemyFaints(); return; }
  busy = false;
  await say("Que doit faire "+stage(p).name+" ?", 0);
  mainMenu();
}

/* =================== ÉVOLUTION =================== */
async function checkEvolution(p){
  while(canEvolve(p)){
    const oldName = stage(p).name;
    await say("Quoi ?! "+oldName+" est entouré d'une lumière étrange…", 700);
    sfx.evo();
    const evoAnim = anim("#f-player","evolving",2200);
    await sleep(900); // bascule du sprite au cœur du flash
    evolve(p);
    const st = stage(p);
    drawFighter(p, false);
    await evoAnim;
    const c = arenaPos($("#f-player"));
    sparkles(c.x, c.y, 14);
    burst("#f-player", p.line.type, 12);
    refreshBars();
    stats.evolutions++;
    if(p.si === 2) stats.stage3 = 1;
    checkAch();
    await annonce(oldName+" évolue en "+st.name+" !", true);
    await questProgress("evolve");
  }
}

async function enemyFaints(){
  // L'adversaire vaincu est gardé : pendant les récits, la partie peut changer (défaite forcée,
  // nouvelle Route) et `enemy` repasser à null.
  const vaincu = enemy;
  sfx.faint();
  // Pose K.O. tenue un instant, puis la chute habituelle.
  drawFighter(vaincu, true, "ko");
  await sleep(450);
  await anim("#f-enemy","faint",800);
  $("#f-enemy").style.opacity = 0;
  $("#f-enemy").classList.remove("bosshalo");
  const p = player();
  const {gain, wasBoss} = acterVictoire(vaincu);
  if(wasBoss){
    await annonce("INCROYABLE ! Le "+stage(vaincu).name+" ALPHA est vaincu ! +"+gain+" XP · +3 capsules !", true);
  }else{
    await annonce(stage(vaincu).name+" est K.O. ! +"+gain+" XP"+(buffActive("encens")?" (encens ✶)":"")+" · +1 capsule");
  }
  checkAch();
  await questProgress("beat");
  await questProgress("beatType", vaincu.line.type);
  // Les membres de soutien encore debout reçoivent la moitié de l'XP (applyXp plus bas).
  const soutien = team.filter(m => m!==p && m.hp>0);
  p.xp += gain;
  refreshBars();
  while(p.xp >= xpNeed(p) && !auMax(p)){
    p.xp -= xpNeed(p);
    levelUp(p);
    sfx.lvl();
    burst("#f-player","Normal",14);
    refreshBars();
    await annonce(stage(p).name+" passe au niveau "+p.lvl+" !");
    let nm;
    while((nm = learnNew(p))){
      sfx.lvl();
      const c = arenaPos($("#f-player")); sparkles(c.x, c.y, 8);
      await say(stage(p).name+" apprend "+nm+" !", 900);
    }
    await checkEvolution(p);
  }
  if(auMax(p)) p.xp = 0;
  // Soutien : les règles s'appliquent d'un bloc, puis le jeu raconte le niveau et les attaques.
  // Q7 (vague 2) : une évolution en soutien a sa scène, comme hors combat, jouée à la fin du
  // combat (la créature n'est pas à l'écran pendant le combat).
  for(const m of soutien){
    const siAvant = m.si;
    const r = applyXp(m, Math.round(gain*0.5));
    for(const [k, ev] of r.evolved.entries()){
      evolutionsEnAttente.push({from: ev.from, to: ev.to,
        idAvant: m.line.stages[siAvant + k].id, idApres: m.line.stages[siAvant + k + 1].id});
      stats.evolutions++;
      if(ev.si === 2) stats.stage3 = 1;
      checkAch();
      await questProgress("evolve");
    }
    if(r.levels){
      await say(stage(m).name+" (en soutien) passe au niveau "+m.lvl+" !", 600);
      for(const nm2 of r.learned) await say(stage(m).name+" apprend "+nm2+" !", 700);
    }
  }
  // L'XP est donnée : une reprise ne la redonnera pas (B5).
  if(run?.encours?.issue){ run.encours.issue.xp = true; autoSave(); }
  tickBuffs();
  if(wasBoss){
    await giveDrop(rollDrop() || "potion");
    await giveDrop(rollDrop() || "rappel");
  }else{
    const drop = rollDrop();
    if(drop) await giveDrop(drop);
  }
  await sleep(300);
  await jouerEvolutions();
  afterVictory(vaincu);
}
/* --- Combat enregistré (B5) ---
   Quitter en plein combat (Menu, rechargement) le reprenait du début, PV d'avant : capsule ratée
   retentée, défi rejoué, victoire sur un Alpha annulée. Désormais le combat est enregistré à chaque
   perte de PV et à chaque tour, et une issue tirée (K.O., capture, défaite) est acquise avant
   d'être racontée. */
function sauverCombat(){
  if(!run || !run.encours || !enemy || run.encours.issue) return;
  // Défaite acquise : la partie s'efface tout de suite, le défi du jour est fait.
  if(team.every(m => m.hp <= 0)){ if(run.quotidien) finirQuotidien(false); else oublierPartie(emplacement()); return; }
  if(enemy.hp <= 0){ acterVictoire(enemy); return; }
  run.encours.etat = {hp: enemy.hp, st: enemy.status ? enemy.status.k : 0};
  autoSave();
}
// Tout ce qu'un K.O. rapporte, sauf l'XP racontée ensuite : série, capsules, Potion, statistiques.
// Une seule fois par adversaire, quel que soit le chemin qui y mène.
function acterVictoire(vaincu){
  if(vaincu.acte) return vaincu.acte;
  const p = player(), wasBoss = !!vaincu.boss;
  streak++;
  capsules = Math.min(6, capsules + 1 + (wasBoss ? 2 : 0));
  if(streak % 2 === 0) potions = Math.min(5, potions + 1);
  stats.wins++;
  if(wasBoss) stats.alphaWins++;
  if(p.hp / p.maxhp <= 0.10) stats.survivor = 1;
  if(streak > stats.maxStreak) stats.maxStreak = streak;
  // D32 : l'XP des combats de la Route est multipliée (xpRoute), l'Au-delà garde la sienne.
  const gain = Math.round(xpGain(vaincu, buffActive("encens")) * (inRoute() ? routeDef(run.routeId).xpRoute : 1));
  // D26 : la moitié de l'XP gagnée sur la Route revient en réserve à la fin, pour toute l'équipe.
  if(inRoute()) run.log.xp = (run.log.xp || 0) + gain;
  vaincu.acte = {gain, wasBoss};
  if(run && run.encours){ run.encours.issue = {k: "ko", gain, xp: false}; autoSave(); }
  return vaincu.acte;
}
// Reprise d'un combat dont l'issue était déjà tirée : pas de combat, la sortie seulement, avec
// l'XP si le récit avait été coupé avant.
async function finirCombatRepris(){
  const {spec, issue} = run.encours;
  busy = true;
  show("#v-battle");
  $("#capsule").style.display = "none";
  $("#f-enemy").style.opacity = 0;
  spawnPlayer();
  setActions([]);
  const line = LINES[spec.line];
  enemy = spec.ctx === "guardian" || spec.ctx === "alpha" ? makeAlpha(line, spec.lvl, spec.si) : makeMon(line, spec.si, spec.lvl);
  enemy.ctx = spec.ctx; enemy.evt = spec.evt || null; enemy.hp = 0;
  if(issue.k === "ko" && !issue.xp){
    const p = player(), soutien = team.filter(m => m !== p && m.hp > 0);
    giveXp(p, issue.gain);
    for(const m of soutien) giveXp(m, Math.round(issue.gain*0.5));
    issue.xp = true;
    autoSave();
  }
  await say(issue.k === "capture" ? "Partie reprise : la capture est faite." : "Partie reprise : le combat est gagné.", 900);
  await jouerEvolutions();
  afterVictory(enemy);
}

// Unique sortie d'un combat gagné, par K.O. ou par capture. Sur une Route, la suite dépend du
// contexte du combat (vaincu.ctx), pas de la nature de la case (ARCHITECTURE.md 3.5).
async function afterVictory(vaincu = enemy){
  // La partie a pu changer pendant le récit du K.O. (défaite forcée, nouvelle Route, autre combat) :
  // un ancien combat ne doit pas faire avancer la nouvelle carte.
  if(!enemy || enemy !== vaincu) return;
  if(inRoute()){
    const ctx = enemy.ctx;
    if(ctx === "fierce") run.log.fierce++;
    if(ctx === "guardian"){ resolveNode(run.pos); endRoute("win"); return; }
    await suitesDeCombat(vaincu);
    // Récompense provisoire d'une féroce : 2 objets garantis, avant le « 1 parmi 3 » du lot 4.
    if(ctx === "fierce"){
      await say("Une rencontre féroce rapporte gros !", 500);
      for(let i = 0; i < 2; i++) await giveDrop(drawLoot());
    }
    resolveNode(run.pos);
    backToMap();
    return;
  }
  run.encours = null;
  autoSave();
  if(streak > 0 && streak % CAMP_EVERY === 0) enterCamp();
  else nextEnemy();
}

async function playerFaints(){
  sfx.faint();
  // Pose K.O. tenue un instant, puis la chute habituelle, comme pour l'adversaire.
  drawFighter(player(), false, "ko");
  await sleep(450);
  await anim("#f-player","faint",800);
  $("#f-player").style.opacity = 0;
  player().status = null;
  await annonce(stage(player()).name+" est K.O. !");
  const aliveIdx = team.map((m,i)=>i).filter(i=>team[i].hp>0);
  // Défaite (D42) : l'écran de fin dit qui a porté le dernier coup.
  if(aliveIdx.length === 0){ vaincuPar = enemy && {nom: stage(enemy).name, lvl: enemy.lvl, alpha: !!enemy.boss}; gameOver(); return; }
  if(aliveIdx.length === 1){ await sendIn(aliveIdx[0]); return; }
  await say("Qui envoyer au combat ?", 0);
  busy = false;
  setActions(aliveIdx.map(i=>({
    label:stage(team[i]).name+" N."+team[i].lvl,
    sub:team[i].hp+"/"+team[i].maxhp+" PV · "+team[i].line.type,
    fn:()=>sendIn(i),
  })));
}
async function sendIn(i){
  busy = true;
  setActions([]);
  active = i;
  spawnPlayer();
  await say("À toi, "+stage(player()).name+" !", 500);
  busy = false;
  mainMenu();
}

async function switchTo(i){
  if(busy) return; busy = true;
  setActions([]);
  active = i;
  spawnPlayer();
  await say("À toi, "+stage(player()).name+" !", 400);
  await enemyTurn();
}

async function usePotion(){
  if(busy || potions<=0) return; busy = true;
  setActions([]);
  potions--;
  const p = player();
  // D47 : en combat, la Potion rend 80 % des PV (60 % hors combat) : elle vaut le tour qu'elle coûte.
  const heal = Math.round(p.maxhp*REGLAGES.potionCombat);
  p.hp = Math.min(p.maxhp, p.hp+heal);
  sfx.heal();
  burst("#f-player","Plante",12);
  floatText("#f-player","+"+heal,"#58a838");
  refreshBars();
  await say(stage(p).name+" récupère "+heal+" PV !", 500);
  await enemyTurn();
}

/* =================== CAPTURE =================== */
async function tryCapture(){
  if(busy || capsules<=0) return; busy = true;
  setActions([]);
  // L'adversaire visé est gardé : pendant les animations, la partie peut changer (Menu, autre
  // partie) et `enemy` passer à un autre ou à null.
  const cible = enemy;
  capsules--;
  stats.capsThrown++;
  // La capsule lancée est dépensée, même si l'on quitte avant la fin des secousses (B5).
  autoSave();
  await say("Tu lances une capsule !", 150);
  await throwCapsule();                       // arc + rotation
  sfx.hit();
  await anim("#f-enemy","sucked",550);        // le monstre est aspiré
  $("#f-enemy").style.opacity = 0;
  await capsuleDrop();                        // la capsule tombe et rebondit
  if(enemy !== cible) return;
  // secousses (plus le monstre est en forme, plus il y en a de tendues)
  // Issue tirée d'avance (rules.js) ; l'animation montre les secousses tenues.
  // Dans la brume, la capture est plus facile (×1,25, plafond 0,95 ; CONTENU.md §2.2).
  const chance = captureChance(cible, buffActive("charme")) * (cible.evt === "brume" ? 1.25 : 1);
  const {caught, wobbles} = captureRoll(Math.min(REGLAGES.captureMax, chance));
  const escaped = !caught;
  // Issue acquise avant l'animation (B5) : une capsule ratée reste dépensée, une capture reste faite.
  const bossTag = cible.boss ? " ALPHA" : "";
  const dansEquipe = team.length < 3;
  if(caught){
    cible.hp = Math.max(1, Math.round(cible.maxhp*0.5));
    streak++;
    if(cible.boss){ cible.alpha = true; delete cible.boss; stats.alphaCaught++; }
    if(inRoute()) run.log.captures.push(stage(cible).id);
    cible.status = null;
    stats.captures++;
    // Une capture finit le combat : c'est un combat gagné (« Combats gagnés », vague 2).
    stats.wins++;
    stats.caughtLines[cible.line.type] = 1;
    (stats.caught || (stats.caught = {}))[stage(cible).id] = 1;
    (dansEquipe ? team : box).push(cible);
    if(run && run.encours) run.encours.issue = {k: "capture"};
  }
  autoSave();
  for(let i=0;i<wobbles;i++){
    await sleep(300);
    sfx.wob();
    await anim("#capsule","wobble",450);
  }
  const cap = $("#capsule");
  if(!escaped){
    sfx.catch();
    await anim("#capsule","locked",500);
    const cpos = {x:parseFloat(cap.style.left)+15, y:parseFloat(cap.style.top)+15};
    sparkles(cpos.x, cpos.y, 10);
    $("#f-enemy").classList.remove("bosshalo");
    checkAch();
    await annonce("Attrapé ! "+stage(cible).name+bossTag+(dansEquipe ? " rejoint l'équipe !" : " est envoyé dans la Boîte."), true);
    await questProgress("capture");
    cap.style.display = "none";
    tickBuffs();
    afterVictory(cible);
  }else{
    sfx.fail();
    await anim("#capsule","burst",400);
    cap.style.display = "none";
    $("#f-enemy").style.opacity = 1;
    await anim("#f-enemy","appear",500);
    await annonce("Mince ! "+stage(cible).name+" s'est libéré !");
    if(enemy !== cible) return;
    await enemyTurn();
  }
}

/* =================== APPARITIONS =================== */
function spawnPlayer(){
  const p = player();
  stats.seen[stage(p).id] = 1;
  drawFighter(p, false);
  setHolderStyle("#f-player .holder", p.line.ghost);
  $("#f-player").style.opacity = 1;
  anim("#f-player","appear",500);
  refreshBars();
}
// Un Alpha : stade 3, PV ×1,6, attaque ×1,25.
function makeAlpha(line, lvl, si = 2){
  const m = makeMon(line, si, lvl);
  m.maxhp = Math.round(m.maxhp*REGLAGES.alphaPv); m.hp = m.maxhp;
  m.atk = Math.round(m.atk*REGLAGES.alphaAttaque);
  m.boss = true;
  return m;
}
// Adversaire suivant. Avec spec = {line, lvl, si, ctx} (étape de Route), cet adversaire-là ; sans
// spec, le tirage de l'Au-delà.
async function nextEnemy(spec){
  verrouillerA();
  if(spec){
    // Décor du combat : le milieu de la zone en Route et au Quotidien, un milieu par tranche de
    // 5 victoires en infini.
    const ici = run.mode === "infini" ? null : nodeById(routeMap, run.pos);
    $("#arena").dataset.fond = ici ? fondCombat(run.routeId, ici.row, longueurRun()) : fondInfini(streak);
    const line = LINES[spec.line];
    const alpha = spec.ctx === "guardian" || spec.ctx === "alpha";
    enemy = alpha ? makeAlpha(line, spec.lvl, spec.si) : makeMon(line, spec.si, spec.lvl);
    // D49 (remplace le réglage de D47) : le gardien encaisse plus et frappe moins. Avec ceux de
    // makeAlpha, PV ×2 et attaque ×1 : il ne tue plus d'un coup, mais il dure.
    if(spec.ctx === "guardian"){ enemy.maxhp = enemy.hp = Math.round(enemy.maxhp * REGLAGES.gardienPv); enemy.atk = Math.round(enemy.atk * REGLAGES.gardienAttaque); }
    enemy.ctx = spec.ctx;
    enemy.evt = spec.evt || null;   // combat lancé par un événement (nid, brume…)
    // Combat repris (B5) : l'adversaire revient avec ses PV et son état du dernier enregistrement.
    const etat = run && run.encours && run.encours.spec === spec ? run.encours.etat : null;
    if(etat){ enemy.hp = etat.hp; enemy.status = etat.st ? {k: etat.st} : null; }
    stats.seen[stage(enemy).id] = 1;
    drawFighter(enemy, true);
    setHolderStyle("#f-enemy .holder", line.ghost);
    $("#f-enemy").style.opacity = 1;
    if(alpha){
      sfx.boss();
      $("#f-enemy").classList.add("bosshalo");
      refreshBars();
      await say(spec.ctx === "guardian" ? phraseGardien(line, stage(enemy).name)
        : "⚠ GRONDEMENT… Un "+stage(enemy).name+" ALPHA surgit !! (N."+enemy.lvl+")", 1100);
    }else{
      const moi = enemy;
      await anim("#f-enemy","appear",500);
      // La partie a pu changer pendant l'apparition (défaite forcée, nouvelle Route) : on s'arrête.
      if(enemy !== moi) return;
      refreshBars();
      await say(spec.ctx === "fierce"
        ? "Un "+stage(enemy).name+" féroce te barre la route ! (N."+enemy.lvl+")"
        : "Un "+stage(enemy).name+" sauvage apparaît ! (N."+enemy.lvl+")", 600);
    }
    busy = false;
    mainMenu();
    return;
  }
  // Mode infini : l'adversaire est tiré ici, puis passe par la même voie qu'une étape de Route.
  // Il est gardé dans la partie (D44) : le bouton Menu ne permet plus d'en tirer un autre.
  // Les deux premiers combats évitent un type qui bat la créature active (D42, Q15).
  const bat = l => effMult(l.moves[0].t, player().line.type) > 1;
  let pool = LINES.filter(l => l !== player().line);
  if(streak < 2 && pool.some(l => !bat(l))) pool = pool.filter(l => !bat(l));
  const line = pool[Math.floor(Math.random()*pool.length)];
  let tire;
  if(bossPending){
    bossPending = false;
    tire = {line:LINES.indexOf(line), lvl:player().lvl + 3, si:2, ctx:"alpha"};
  }else{
    // La série fait monter les niveaux sans plafond (Q2), jamais plus d'un niveau sous la créature
    // active (une équipe venue d'une Route n'écrase plus les débuts).
    const lvl = niveauInfini(streak, niveauReference(team));
    tire = {line:LINES.indexOf(line), lvl, si:stageForLvl(lvl), ctx:"wild"};
  }
  run.encours = {spec:tire};
  autoSave();
  return nextEnemy(tire);
}
