// Simulation d'une Route complète, sur les vraies règles (rules.js) et la vraie carte (route.js).
// Première version (lot 2) : un seul robot, « prudent » : campement si l'équipe est usée, combats
// d'un type qui ne la bat pas, Potion sous 35 %, capture si l'équipe est incomplète. Les 6 robots
// et tous les indicateurs d'ARCHITECTURE.md §8 arrivent au lot 3.
// Usage, depuis route-1-src : node tests/simu.js [base pente gardien]
//   sans argument : les niveaux de routes-data.js ; avec : niveau = base + rangée × pente.
// Par défaut, la simulation lit scripts/reglages.js : elle suit les réglages du jeu.
// Variables d'environnement facultatives, pour essayer une valeur sans toucher au fichier :
// N (Routes par départ, 600), XP (multiplicateur d'XP), GHP et GATK (multiplicateurs totaux du
// gardien), GSI (stade du gardien), DEPART (niveau du compagnon), PROTEGE (rangées sans
// contre-type du départ), POT (part des PV rendue par une Potion en combat), SOIN (part des PV
// rendue après chaque victoire), TRACE (affiche l'équipe qui arrive au gardien).
const fs = require("fs"), vm = require("vm"), path = require("path");
const ctx = vm.createContext({console, Math});
for(const s of ["reglages.js", "data.js", "rules.js", "rng.js", "routes-data.js", "route.js"]) vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "scripts", s), "utf8"), ctx);
const G = vm.runInContext("({REGLAGES, LINES, ROUTES, makeMon, moveOf, damage, effMult, applyXp, xpGain, captureChance, stageForLvl, genRoute, nodeById, ROUTE_GEN})", ctx);
if(process.argv[2] !== undefined){
  const [base, pente, garde] = process.argv.slice(2, 5).map(Number);
  G.ROUTES.lisiere.niveau = r => base + Math.floor(r * pente);
  G.ROUTES.lisiere.niveauGardien = garde;
}
const reglage = `niveaux ${[1, 4, 5, 8].map(r => "R" + r + " " + G.ROUTES.lisiere.niveau(r)).join(", ")}, gardien ${G.ROUTES.lisiere.niveauGardien}`;
const best = (a, d) => a.moves.map((_, i) => G.moveOf(a, i)).sort((x, y) => G.effMult(y.t, d.line.type) * y.p - G.effMult(x.t, d.line.type) * x.p);
function route(starter, seed){
  const map = G.genRoute("lisiere", seed, G.ROUTE_GEN);
  const S = {team:[G.makeMon(G.LINES[starter], 0, Number(process.env.DEPART || G.REGLAGES.niveauDepart))], caps:4, pot:3, rap:1, wins:0};
  const alive = () => S.team.filter(m => m.hp > 0);
  const forme = () => S.team.reduce((a, m) => a + Math.max(0, m.hp), 0) / S.team.reduce((a, m) => a + m.maxhp, 0);
  function combat(e, guardian){
    for(let t = 0; t < 200; t++){
      // Le robot met en tête la créature qui frappe le plus fort ce type, comme un joueur attentif.
      const score = m => G.effMult(best(m, e)[0].t, e.line.type) * best(m, e)[0].p;
      let p = alive().sort((x, y) => score(y) - score(x))[0]; if(!p) return false;
      if(p.hp / p.maxhp < .35 && S.pot > 0){ S.pot--; p.hp = Math.min(p.maxhp, p.hp + Math.round(p.maxhp * Number(process.env.POT || G.REGLAGES.potionCombat))); }
      else if(!guardian && S.team.length < 3 && S.caps > 0 && e.hp / e.maxhp < .5){
        S.caps--; if(Math.random() < G.captureChance(e, false)){ e.hp = Math.max(1, Math.round(e.maxhp * .5)); S.team.push(e); S.wins++; return true; }
      }else{
        e.hp -= G.damage(p, best(p, e)[0], e).dmg;
        if(e.hp <= 0){
          S.wins++; S.caps = Math.min(6, S.caps + 1); if(S.wins % 2 === 0) S.pot = Math.min(5, S.pot + 1);
          const g = Math.round(G.xpGain(e, false) * Number(process.env.XP || G.REGLAGES.xpRoute)); G.applyXp(p, g); for(const m of alive()) if(m !== p) G.applyXp(m, Math.round(g * .5));
          return true;
        }
      }
      const o = best(e, p), m = Math.random() < .7 ? o[0] : o[Math.floor(Math.random() * o.length)];
      p.hp -= G.damage(e, m, p).dmg;
      if(p.hp <= 0 && !alive().length) return false;
    }
    return false;
  }
  let pos = map.rows[0][0];
  while(pos.kind !== "guardian"){
    const libres = pos.next.map(id => G.nodeById(map, id));
    const sur = n => n.kind === "wild" && G.effMult(G.LINES[n.line].moves[0].t, alive()[0].line.type) <= 1;
    const f = forme();
    pos = (f < .5 && libres.find(n => n.kind === "camp")) || (f >= .6 && libres.find(sur)) || (f < .7 && libres.find(n => n.kind !== "fierce")) || libres[0];
    if(pos.kind === "camp"){ for(const m of S.team) m.hp = m.maxhp; S.rap = Math.min(3, S.rap + 1); }
    else if(pos.kind === "vigil"){ for(const m of S.team) m.hp = m.hp > 0 ? Math.min(m.maxhp, m.hp + Math.round(m.maxhp * .5)) : Math.round(m.maxhp * .25); }
    else if(pos.kind === "wild" || pos.kind === "fierce"){
      const si = pos.kind === "wild" ? G.stageForLvl(pos.lvl) : Math.min(2, G.stageForLvl(pos.lvl) + 1);
      // PROTEGE=n : sur les n premières rangées, aucun sauvage d'un type qui bat le départ.
      if(pos.row <= Number(process.env.PROTEGE ?? G.REGLAGES.rangsProteges) && G.effMult(G.LINES[pos.line].moves[0].t, G.LINES[starter].type) > 1)
        pos = {...pos, line: G.LINES.findIndex((l, i) => i !== map.guardian.line && G.effMult(l.moves[0].t, G.LINES[starter].type) <= 1)};
      if(!combat(G.makeMon(G.LINES[pos.line], si, pos.lvl), false)) return {win:0, row:pos.row, lvl:Math.max(...S.team.map(m => m.lvl))};
      if(pos.kind === "fierce") S.pot = Math.min(5, S.pot + 1);
      // SOIN=x : après une victoire sur la Route, l'équipe debout récupère x de ses PV max.
      for(const m of alive()) m.hp = Math.min(m.maxhp, m.hp + Math.round(m.maxhp * Number(process.env.SOIN || 0)));
    }else if(pos.kind !== "guardian"){ if(Math.random() < .5) S.pot = Math.min(5, S.pot + 1); else S.rap = Math.min(3, S.rap + 1); }
    // Rappel hors combat : réanime le premier K.O.
    const ko = S.team.find(m => m.hp <= 0); if(ko && S.rap > 0){ S.rap--; ko.hp = Math.round(ko.maxhp * .5); }
  }
  const lvl = Math.max(...S.team.map(m => m.lvl));
  // GSI : stade du gardien (2 = troisième stade, comme dans le jeu ; 1 = deuxième stade).
  const a = G.makeMon(G.LINES[map.guardian.line], Number(process.env.GSI ?? G.REGLAGES.gardienStade), map.guardian.lvl); a.maxhp = Math.round(a.maxhp * Number(process.env.GHP || G.REGLAGES.alphaPv * G.REGLAGES.gardienPv)); a.hp = a.maxhp; a.atk = Math.round(a.atk * Number(process.env.GATK || G.REGLAGES.alphaAttaque * G.REGLAGES.gardienAttaque)); a.boss = true;
  if(process.env.TRACE) console.log("équipe au gardien", S.team.map(m => m.line.type + " N." + m.lvl + " " + m.hp + "/" + m.maxhp).join(", "), "pot", S.pot);
  return {win: combat(a, true) ? 1 : 0, row:10, lvl};
}
const N = Number(process.env.N || 600);
for(const st of [0, 1, 2]){
  let w = 0; const rows = {}, lv = [];
  for(let s = 1; s <= N; s++){ const r = route(st, s * 7919); w += r.win; if(!r.win) rows[r.row] = (rows[r.row] || 0) + 1; lv.push(r.lvl); }
  lv.sort((a, b) => a - b);
  console.log(`${reglage} · ${G.LINES[st].type.padEnd(6)} victoires ${Math.round(100 * w / N)} %  niveau médian ${lv[N >> 1]} (10e : ${lv[Math.floor(N * .1)]})  défaites par rangée ${JSON.stringify(rows)}`);
}
