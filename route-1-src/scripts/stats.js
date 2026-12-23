/* =================== STATS & SUCCÈS =================== */
let stats = freshStats();
let unlocked = {};
let playStart = null, statsReturn = "#v-title", lastLine = null, campSnapshot = null;
// Dernier adversaire qui a mis l'équipe K.O., pour l'écran de défaite (D42).
let vaincuPar = null;

function freshStats(){
  return {wins:0, captures:0, alphaWins:0, alphaCaught:0, evolutions:0, stage3:0, survivor:0,
    maxStreak:0, drops:0, quests:0, dmgDealt:0, dmgTaken:0, capsThrown:0, statusInflicted:0,
    seen:{}, caughtLines:{}, playMs:0};
}
// Monstridex (étape 7) : une forme est « obtenue » dès qu'elle a été dans l'équipe ou la Boîte
// (départ, capture, évolution). Gardé dans le profil, d'une partie à l'autre.
function noterObtenus(){
  const c = stats.caught || (stats.caught = {});
  for(const m of [...(typeof team !== "undefined" ? team : []), ...(typeof box !== "undefined" ? box : [])]){
    c[stage(m).id] = 1; stats.seen[stage(m).id] = 1;
  }
}
function totalPlayMs(){ return stats.playMs + (playStart ? Date.now()-playStart : 0); }
function fmtTime(ms){
  const s = Math.floor(ms/1000), h = Math.floor(s/3600), m = Math.floor((s%3600)/60), x = s%60;
  return (h ? h+"h " : "") + String(m).padStart(2,"0") + "min " + String(x).padStart(2,"0") + "s";
}

const ACH = [
 {id:"first",  icon:"⚔", name:"Premier sang",        desc:"Gagner un combat",                 test:s=>s.wins>=1},
 {id:"gotcha", icon:"◉", name:"Attrapé !",            desc:"Réussir une capture",              test:s=>s.captures>=1},
 {id:"evo",    icon:"✦", name:"Métamorphose",         desc:"Faire évoluer une créature",        test:s=>s.evolutions>=1},
 {id:"final",  icon:"★", name:"Forme finale",         desc:"Atteindre un stade 3",             test:s=>s.stage3>=1},
 {id:"alphaw", icon:"Ω", name:"Tueur d'ALPHA",        desc:"Vaincre une créature ALPHA",        test:s=>s.alphaWins>=1},
 {id:"alphac", icon:"α", name:"Dompteur d'ALPHA",     desc:"Capturer une créature ALPHA",       test:s=>s.alphaCaught>=1},
 {id:"streak", icon:"♨", name:"Série chaude",         desc:"Atteindre une série de 10",       test:s=>s.maxStreak>=10},
 {id:"collec", icon:"❖", name:"Grand collectionneur", desc:"Capturer les 9 lignées",           test:s=>Object.keys(s.caughtLines).length>=9},
 {id:"helper", icon:"✔", name:"Coup de main",         desc:"Terminer 3 quêtes de PNJ",         test:s=>s.quests>=3},
 {id:"loot",   icon:"✚", name:"Fouineur",             desc:"Trouver 10 objets",                test:s=>s.drops>=10},
 {id:"surv",   icon:"♥", name:"Survivant",            desc:"Gagner avec ≤ 10% de PV",          test:s=>s.survivor>=1},
 {id:"toxic",  icon:"☠", name:"Toxicologue",          desc:"Infliger 5 états (assourdi, gel…)", test:s=>s.statusInflicted>=5},
];
function checkAch(){
  for(const a of ACH){
    if(!unlocked[a.id] && a.test(stats)){
      unlocked[a.id] = 1;
      toast("★ Succès débloqué : "+a.name);
      sfx.lvl();
    }
  }
}
function toast(txt){
  const t = document.createElement("div");
  t.className = "toast"; t.textContent = txt;
  document.querySelector(".console").appendChild(t);
  setTimeout(()=>t.remove(), 2600);
}

/* ---- écran stats ---- */
function openStats(from){
  statsReturn = from;
  renderStats();
  show("#v-stats");
}
function renderStats(){
  const rows = [
    ["Temps de jeu", fmtTime(totalPlayMs())],
    ["Combats gagnés", stats.wins],
    ["Meilleure série", stats.maxStreak],
    ["Captures", stats.captures],
    ["ALPHA vaincus / capturés", stats.alphaWins+" / "+stats.alphaCaught],
    ["Évolutions", stats.evolutions],
    ["Formes vues", Object.keys(stats.seen).length+" / 27"],
    ["Lignées capturées", Object.keys(stats.caughtLines).length+" / 9"],
    ["Objets trouvés", stats.drops],
    ["Quêtes terminées", stats.quests],
    ["États infligés", stats.statusInflicted],
    ["Capsules lancées", stats.capsThrown],
    ["Dégâts infligés / subis", stats.dmgDealt+" / "+stats.dmgTaken],
  ];
  // Les statistiques par sept, puis les succès par quatre : rien ne défile (D46).
  const vue = $("#v-stats"), nav = vue.querySelector(".feuillets-nav");
  vue.querySelectorAll(":scope > .feuillet").forEach(f => f.remove());
  const feuille = html => { const f = document.createElement("section"); f.className = "feuillet"; f.innerHTML = html; vue.insertBefore(f, nav); };
  for(let i = 0; i < rows.length; i += 7)
    feuille(rows.slice(i, i + 7).map(([k,v])=>'<div class="statrow"><span>'+k+'</span><b>'+v+'</b></div>').join(""));
  const n = ACH.filter(a=>unlocked[a.id]).length;
  for(let i = 0; i < ACH.length; i += 4)
    feuille('<h3 class="h2-lcd">Succès · '+n+' / '+ACH.length+'</h3><div class="achgrid">' +
      ACH.slice(i, i + 4).map(a => '<div class="ach'+(unlocked[a.id] ? "" : " locked")+'"><div class="an">' +
        (unlocked[a.id] ? a.icon+' '+a.name : '? '+a.name+' <span class="sr-only">(à obtenir)</span>')+'</div>'+a.desc+'</div>').join("") + '</div>');
  feuillet(vue, 0);
}
