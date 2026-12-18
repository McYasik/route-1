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
  if(target.hp<=0 || target.status) return;
  const k = TYPE_TO_STATUS[moveType];
  if(!k || Math.random() >= STATUS_CHANCE) return;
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
  sfx.hit();
  floatText(sel, "-"+d, st.c);
  anim(sel, "hit", 400);
  refreshBars();
  await say(stage(m).name+" souffre de son état ("+st.tag.toLowerCase()+") !", 550);
}

/* =================== COMBAT =================== */
function effMult(att, def){ return (EFF[att] && EFF[att][def]) || 1; }
function damage(attacker, move, defender){
  const lvlF = 1 + (attacker.lvl-1)*0.11;
  const eff = effMult(move.t, defender.line.type);
  const base = attacker.atk * move.p / 58 * lvlF * eff * (0.85+Math.random()*0.3);
  return {dmg:Math.max(1, Math.round(base)), eff};
}

async function playerAttack(i){
  if(busy) return; busy = true;
  setActions([]);
  const p = player(), m = moveOf(p,i);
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
  if(buffs.force>0) dmg = Math.round(dmg*1.25);
  enemy.hp -= dmg;
  stats.dmgDealt += dmg;
  sfx.hit();
  burst("#f-enemy", m.t);
  floatText("#f-enemy", "-"+dmg, TYPE_COLORS[m.t]);
  anim("#f-enemy","hit",500);
  refreshBars();
  if(eff>1) await say("C'est super efficace !", 600);
  if(eff<1) await say("Ce n'est pas très efficace…", 600);
  await sleep(350);
  await maybeStatus(enemy, m.t, "#f-enemy", true);
  if(enemy.hp<=0){ await enemyFaints(); return; }
  await tickStatus(p, "#f-player");
  if(p.hp<=0){ await playerFaints(); return; }
  await enemyTurn();
}

async function enemyTurn(){
  const p = player();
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
  await say(stage(enemy).name+" sauvage utilise "+m.n+" !", 250);
  sfx.atk();
  await anim("#f-enemy","lunge-l",450);
  let {dmg, eff} = damage(enemy, m, p);
  if(buffs.garde>0) dmg = Math.max(1, Math.round(dmg*0.75));
  p.hp -= dmg;
  stats.dmgTaken += dmg;
  sfx.hit();
  burst("#f-player", m.t);
  floatText("#f-player", "-"+dmg, TYPE_COLORS[m.t]);
  anim("#f-player","hit",500);
  refreshBars();
  if(eff>1) await say("C'est super efficace !", 500);
  if(eff<1) await say("Ce n'est pas très efficace…", 500);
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
  while(p.si < 2 && p.lvl >= EVO_AT[p.si]){
    const oldName = stage(p).name;
    await say("Quoi ?! "+oldName+" est entouré d'une lumière étrange…", 700);
    sfx.evo();
    const evoAnim = anim("#f-player","evolving",2200);
    await sleep(900); // bascule du sprite au cœur du flash
    p.si++;
    const st = stage(p);
    const newMax = st.hp + (p.lvl-1)*4;
    p.hp = Math.min(newMax, p.hp + (newMax - p.maxhp));
    p.maxhp = newMax;
    p.atk = st.atk + Math.floor((p.lvl-1)*1.4);
    drawFighter(p, false);
    await evoAnim;
    const c = arenaPos($("#f-player"));
    sparkles(c.x, c.y, 14);
    burst("#f-player", p.line.type, 12);
    refreshBars();
    stats.evolutions++;
    if(p.si === 2) stats.stage3 = 1;
    checkAch();
    await say(oldName+" évolue en "+st.name+" !", 1100);
    await questProgress("evolve");
  }
}

async function enemyFaints(){
  sfx.faint();
  // Pose K.O. tenue un instant, puis la chute habituelle.
  drawFighter(enemy, true, "ko");
  await sleep(450);
  await anim("#f-enemy","faint",800);
  $("#f-enemy").style.opacity = 0;
  streak++;
  capsules = Math.min(6, capsules + 1);
  if(streak % 2 === 0) potions = Math.min(5, potions + 1);
  $("#f-enemy").classList.remove("bosshalo");
  const p = player();
  const wasBoss = !!enemy.boss;
  stats.wins++;
  if(wasBoss) stats.alphaWins++;
  if(p.hp / p.maxhp <= 0.10) stats.survivor = 1;
  const gain = Math.round((enemy.lvl*20 + 14) * (buffs.encens>0 ? 1.5 : 1) * (wasBoss ? 1.6 : 1));
  if(wasBoss){
    capsules = Math.min(6, capsules + 2);
    await say("INCROYABLE ! Le "+stage(enemy).name+" ALPHA est vaincu ! +"+gain+" XP · +3 capsules !", 1100);
  }else{
    await say(stage(enemy).name+" est K.O. ! +"+gain+" XP"+(buffs.encens>0?" (encens ✶)":"")+" · +1 capsule", 700);
  }
  if(streak > stats.maxStreak) stats.maxStreak = streak;
  checkAch();
  await questProgress("beat");
  await questProgress("beatType", enemy.line.type);
  p.xp += gain;
  for(const m of team){ if(m!==p && m.hp>0) m.xp += Math.round(gain*0.5); }
  refreshBars();
  while(p.xp >= xpNeed(p)){
    p.xp -= xpNeed(p);
    p.lvl++;
    p.maxhp += 4; p.atk += 1;
    p.hp = Math.min(p.maxhp, p.hp + Math.round(p.maxhp*0.35));
    sfx.lvl();
    burst("#f-player","Normal",14);
    refreshBars();
    await say(stage(p).name+" passe au niveau "+p.lvl+" !", 800);
    let nm;
    while((nm = learnNew(p))){
      sfx.lvl();
      const c = arenaPos($("#f-player")); sparkles(c.x, c.y, 8);
      await say(stage(p).name+" apprend "+nm+" !", 900);
    }
    await checkEvolution(p);
  }
  for(const m of team){
    if(m===p || m.hp<=0) continue;
    let ups = 0;
    while(m.xp >= xpNeed(m)){
      m.xp -= xpNeed(m); m.lvl++; m.maxhp += 4; m.atk += 1;
      m.hp = Math.min(m.maxhp, m.hp + Math.round(m.maxhp*0.35));
      ups++;
      while(m.si < 2 && m.lvl >= EVO_AT[m.si]){
        const oldN = stage(m).name; m.si++;
        const st = stage(m);
        const newMax = st.hp + (m.lvl-1)*4;
        m.hp = Math.min(newMax, m.hp + (newMax - m.maxhp));
        m.maxhp = newMax; m.atk = st.atk + Math.floor((m.lvl-1)*1.4);
        sfx.evo();
        stats.evolutions++;
        if(m.si === 2) stats.stage3 = 1;
        checkAch();
        await say("Dans l'équipe, "+oldN+" évolue en "+st.name+" !", 900);
        await questProgress("evolve");
      }
    }
    if(ups){
      await say(stage(m).name+" (en soutien) passe au niveau "+m.lvl+" !", 600);
      let nm2;
      while((nm2 = learnNew(m))) await say(stage(m).name+" apprend "+nm2+" !", 700);
    }
  }
  tickBuffs();
  if(wasBoss){
    await giveDrop(rollDrop() || "potion");
    await giveDrop(rollDrop() || "rappel");
  }else{
    const drop = rollDrop();
    if(drop) await giveDrop(drop);
  }
  await sleep(300);
  afterVictory();
}
function afterVictory(){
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
  await say(stage(player()).name+" est K.O. !", 700);
  const aliveIdx = team.map((m,i)=>i).filter(i=>team[i].hp>0);
  if(aliveIdx.length === 0){ gameOver(); return; }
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
  const heal = Math.round(p.maxhp*0.6);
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
  capsules--;
  stats.capsThrown++;
  await say("Tu lances une capsule !", 150);
  await throwCapsule();                       // arc + rotation
  sfx.hit();
  await anim("#f-enemy","sucked",550);        // le monstre est aspiré
  $("#f-enemy").style.opacity = 0;
  await capsuleDrop();                        // la capsule tombe et rebondit
  // secousses (plus le monstre est en forme, plus il y en a de tendues)
  let chance = Math.min(0.95, 0.22 + 0.68*(1 - enemy.hp/enemy.maxhp) + (buffs.charme>0 ? 0.2 : 0));
  if(enemy.boss) chance *= 0.45;
  const wobbles = 3;
  let escaped = false;
  for(let i=0;i<wobbles;i++){
    await sleep(300);
    sfx.wob();
    await anim("#capsule","wobble",450);
    if(i < wobbles-1 && Math.random() > Math.pow(chance, 1/wobbles)){
      escaped = true; break;
    }
  }
  if(!escaped && Math.random() > Math.pow(chance, 1/wobbles)) escaped = true;
  const cap = $("#capsule");
  if(!escaped){
    sfx.catch();
    await anim("#capsule","locked",500);
    const cpos = {x:parseFloat(cap.style.left)+15, y:parseFloat(cap.style.top)+15};
    sparkles(cpos.x, cpos.y, 10);
    enemy.hp = Math.max(1, Math.round(enemy.maxhp*0.5));
    streak++;
    $("#f-enemy").classList.remove("bosshalo");
    const bossTag = enemy.boss ? " ALPHA" : "";
    if(enemy.boss){ enemy.alpha = true; delete enemy.boss; stats.alphaCaught++; }
    enemy.status = null;
    stats.captures++;
    stats.caughtLines[enemy.line.type] = 1;
    checkAch();
    if(team.length < 3){
      team.push(enemy);
      await say("Gotcha ! "+stage(enemy).name+bossTag+" rejoint l'équipe !", 1000);
    }else{
      box.push(enemy);
      await say("Gotcha ! "+stage(enemy).name+bossTag+" est envoyé dans la Boîte à créatures.", 1000);
    }
    await questProgress("capture");
    cap.style.display = "none";
    tickBuffs();
    afterVictory();
  }else{
    sfx.fail();
    await anim("#capsule","burst",400);
    cap.style.display = "none";
    $("#f-enemy").style.opacity = 1;
    await anim("#f-enemy","appear",500);
    await say("Mince ! "+stage(enemy).name+" s'est libéré !", 700);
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
async function nextEnemy(){
  const pool = LINES.filter(l => l !== player().line);
  const line = pool[Math.floor(Math.random()*pool.length)];
  if(bossPending){
    bossPending = false;
    const lvl = player().lvl + 3;
    enemy = makeMon(line, 2, lvl);
    enemy.maxhp = Math.round(enemy.maxhp*1.6); enemy.hp = enemy.maxhp;
    enemy.atk = Math.round(enemy.atk*1.25);
    enemy.boss = true;
    stats.seen[stage(enemy).id] = 1;
    drawFighter(enemy, true); // l'Alpha est un stade 3 : déjà le plus grand, le halo le distingue
    setHolderStyle("#f-enemy .holder", line.ghost);
    $("#f-enemy").style.opacity = 1;
    sfx.boss();
    $("#f-enemy").classList.add("bosshalo");
    refreshBars();
    await say("⚠ GRONDEMENT… Un "+stage(enemy).name+" ALPHA surgit !! (N."+lvl+")", 1100);
    busy = false;
    mainMenu();
    return;
  }
  const lvl = Math.max(2, Math.min(player().lvl + 2, 2 + Math.floor(streak*0.8) + Math.floor(Math.random()*2)));
  const si = stageForLvl(lvl);
  enemy = makeMon(line, si, lvl);
  stats.seen[stage(enemy).id] = 1;
  drawFighter(enemy, true);
  setHolderStyle("#f-enemy .holder", line.ghost);
  $("#f-enemy").style.opacity = 1;
  await anim("#f-enemy","appear",500);
  refreshBars();
  await say("Un "+stage(enemy).name+" sauvage apparaît ! (N."+lvl+")", 600);
  busy = false;
  mainMenu();
}
