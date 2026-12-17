/* =================== RENDU SPRITES =================== */
function drawSprite(canvas, id, flip=false){
  const s = SPRITES[id], ctx = canvas.getContext("2d");
  const w = s.px[0].length;
  ctx.clearRect(0,0,canvas.width,canvas.height);
  s.px.forEach((row,y)=>{
    for(let x=0; x<w; x++){
      const ch = row[x];
      if(!ch || ch===".") continue;
      ctx.fillStyle = s.pal[ch];
      ctx.fillRect(flip?w-1-x:x, y, 1, 1);
    }
  });
}
// Vignette : les créatures passent par leur bande pixel art (sprites.js), les PNJ et la capsule
// gardent leur grille 16x16.
function makeSpriteCanvas(id, size, echelleCommune){
  const c = document.createElement("canvas");
  c.className = "sprite";
  c.style.width = c.style.height = size + "px";
  if(SHEETS[id]) drawThumb(c, id, size, echelleCommune);
  else{ c.width = 16; c.height = 16; drawSprite(c, id); }
  return c;
}

/* =================== ÉTAT =================== */
const $ = s => document.querySelector(s);
let team = [], box = [], active = 0, enemy = null, streak = 0;
let capsules = 4, potions = 3, rappels = 1, busy = false;
let buffs = {force:0, garde:0, charme:0, encens:0};
let camps = 0, bossPending = false;
const CAMP_EVERY = 3;

function makeMon(line, si, lvl){
  const st = line.stages[si];
  const maxhp = st.hp + (lvl-1)*4;
  const moves = line.moves.map(mv=>({...mv}));
  for(const L of (LEARN[line.type]||[])) if(lvl >= L.at) moves.push({n:L.n, p:L.p, t:L.t});
  return {line, si, lvl, hp:maxhp, maxhp, atk:st.atk + Math.floor((lvl-1)*1.4), xp:0, moves};
}
const stage = m => m.line.stages[m.si];
const moveOf = (m,i) => { const mv = m.moves[i]; return {n:mv.n, t:mv.t, p:mv.p + m.si*8}; };
const xpNeed = m => m.lvl*32;
const player = () => team[active];
const stageForLvl = lvl => lvl>=EVO_AT[1] ? 2 : lvl>=EVO_AT[0] ? 1 : 0;

/* =================== ÉCRANS =================== */
function show(viewId){
  document.querySelectorAll(".view").forEach(v=>v.classList.remove("on"));
  $(viewId).classList.add("on");
  $("#panel").style.display = (viewId==="#v-battle") ? "block" : "none";
}

/* =================== MESSAGES =================== */
const sleep = ms => new Promise(r=>setTimeout(r,ms));
async function say(txt, hold=900){
  const box = $("#msg");
  box.textContent = "";
  for(let i=0;i<txt.length;i++){
    box.textContent += txt[i];
    if(i%3===0) await sleep(11);
  }
  await sleep(hold);
}

/* =================== UI COMBAT =================== */
function hpColor(r){ return r>.5 ? "var(--hp-ok)" : r>.25 ? "var(--hp-mid)" : "var(--hp-low)"; }
function refreshBars(){
  const p = player();
  const pr = Math.max(0,p.hp)/p.maxhp;
  $("#p-hp").style.width = (pr*100)+"%";
  $("#p-hp").style.background = hpColor(pr);
  $("#p-hptxt").textContent = Math.max(0,p.hp)+" / "+p.maxhp+" PV";
  $("#p-name").textContent = stage(p).name + (p.alpha ? " α" : "");
  $("#p-lvl").textContent = "N."+p.lvl;
  setStag("#p-status", p.status);
  $("#p-xp").style.width = (p.xp/xpNeed(p)*100)+"%";
  // Les poses suivent l'état : chaque rafraîchissement remet les combattants en pose de repos
  // (ou d'effet), ce qui clôt aussi une pose d'attaque.
  drawFighter(p, false);
  if(enemy) drawFighter(enemy, true);
  if(enemy){
    const er = Math.max(0,enemy.hp)/enemy.maxhp;
    $("#e-hp").style.width = (er*100)+"%";
    $("#e-hp").style.background = hpColor(er);
    $("#e-name").textContent = stage(enemy).name + (enemy.boss ? " ALPHA" : "");
    $("#e-lvl").textContent = "N."+enemy.lvl;
    setStag("#e-status", enemy.status);
  }
  $("#streak-ui").textContent = streak;
  $("#camp-ui").textContent = CAMP_EVERY - (streak % CAMP_EVERY);
  const bl = [];
  if(buffs.force>0) bl.push("⚔FORCE×"+buffs.force);
  if(buffs.garde>0) bl.push("⛨GARDE×"+buffs.garde);
  if(buffs.charme>0) bl.push("◉CHARME×"+buffs.charme);
  if(buffs.encens>0) bl.push("✶XP×"+buffs.encens);
  $("#buffs-ui").textContent = bl.join(" ");
}
function setStag(sel, st){
  const el = $(sel);
  if(st){ el.style.display = "inline-block"; el.textContent = STATUS[st.k].tag; el.style.background = STATUS[st.k].c; }
  else el.style.display = "none";
}
function setHolderStyle(holderSel, ghost){ $(holderSel).classList.toggle("float", ghost); }

function arenaPos(el){
  const ar = $("#arena").getBoundingClientRect(), r = el.getBoundingClientRect();
  return {x:r.left-ar.left+r.width/2, y:r.top-ar.top+r.height/2};
}
function burst(targetSel, type, n=10){
  const arena = $("#arena"), c = arenaPos($(targetSel));
  for(let i=0;i<n;i++){
    const d = document.createElement("div");
    d.className = "particle";
    d.style.left = c.x+"px"; d.style.top = c.y+"px";
    d.style.background = TYPE_COLORS[type] || "#888";
    if(type==="Spectre"||type==="Poison") d.style.borderRadius = "50%";
    const a = Math.random()*Math.PI*2, r = 26+Math.random()*30;
    d.style.setProperty("--dx", Math.cos(a)*r+"px");
    d.style.setProperty("--dy", Math.sin(a)*r-14+"px");
    arena.appendChild(d);
    setTimeout(()=>d.remove(), 650);
  }
}
function sparkles(x, y, n=8){
  const arena = $("#arena");
  for(let i=0;i<n;i++){
    const d = document.createElement("div");
    d.className = "spark"; d.textContent = "✦";
    d.style.left = x+"px"; d.style.top = y+"px";
    const a = Math.random()*Math.PI*2, r = 22+Math.random()*26;
    d.style.setProperty("--dx", Math.cos(a)*r+"px");
    d.style.setProperty("--dy", Math.sin(a)*r-10+"px");
    arena.appendChild(d);
    setTimeout(()=>d.remove(), 850);
  }
}
function floatText(targetSel, txt, color){
  const arena = $("#arena"), c = arenaPos($(targetSel));
  const d = document.createElement("div");
  d.className = "zztxt"; d.textContent = txt; d.style.color = color || "var(--ink)";
  d.style.left = (c.x-14)+"px"; d.style.top = (c.y-44)+"px";
  arena.appendChild(d);
  setTimeout(()=>d.remove(), 800);
}
function anim(sel, cls, dur=600){
  return new Promise(res=>{
    const el = $(sel);
    el.classList.remove(cls); void el.offsetWidth;
    el.classList.add(cls);
    setTimeout(()=>{el.classList.remove(cls); res();}, dur);
  });
}

/* =================== MENUS =================== */
function setActions(list){
  const box = $("#actions");
  box.innerHTML = "";
  list.forEach(a=>{
    const b = document.createElement("button");
    b.className = "act" + (a.main ? " main" : "");
    b.innerHTML = a.label + (a.sub ? "<small>"+a.sub+"</small>" : "");
    b.disabled = !!a.off;
    b.onclick = ()=>{ if(busy) return; sfx.click(); a.fn(); };
    box.appendChild(b);
  });
}
function mainMenu(){
  const kos = team.filter(m=>m.hp<=0).length;
  setActions([
    {label:"⚔ Attaque", main:true, fn:moveMenu},
    {label:"◉ Capsule", sub:"reste : "+capsules, off:capsules<=0, fn:tryCapture},
    {label:"✚ Potion", sub:"reste : "+potions, off:potions<=0, fn:usePotion},
    {label:"✣ Rappel", sub:"reste : "+rappels+(kos?" · "+kos+" K.O.":""), off:rappels<=0||kos===0, fn:rappelMenu},
    {label:"⇄ Équipe", sub:team.length+" / 3", fn:teamMenu},
  ]);
}
function rappelMenu(){
  setActions([
    ...team.map((m,i)=>({
      label:stage(m).name+" N."+m.lvl,
      sub:m.hp<=0 ? "K.O. — réanimer (50% PV)" : "en forme",
      off:m.hp>0,
      fn:()=>useRappel(i),
    })),
    {label:"← Retour", fn:mainMenu},
  ]);
}
async function useRappel(i){
  if(busy || rappels<=0) return; busy = true;
  setActions([]);
  rappels--;
  const m = team[i];
  m.hp = Math.round(m.maxhp*0.5);
  sfx.heal();
  refreshBars();
  await say(stage(m).name+" est réanimé ! ("+m.hp+" PV)", 600);
  await enemyTurn();
}
function moveMenu(){
  const p = player();
  setActions([
    ...p.moves.map((_,i)=>{
      const m = moveOf(p,i);
      return {label:m.n, main:i===0, sub:m.t+" · puiss. "+m.p, fn:()=>playerAttack(i)};
    }),
    {label:"← Retour", fn:mainMenu},
  ]);
}
function teamMenu(){
  setActions([
    ...team.map((m,i)=>({
      label:stage(m).name+(m.alpha?" α":"")+" N."+m.lvl,
      sub:m.hp<=0 ? "K.O. — utilise un Rappel" : (m.hp+"/"+m.maxhp+" PV"+(i===active?" · actif":"")),
      off:i===active || m.hp<=0,
      fn:()=>switchTo(i),
    })),
    {label:"← Retour", fn:mainMenu},
  ]);
}
