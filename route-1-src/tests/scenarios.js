// Scénarios de règles rejoués à l'identique avant et après l'extraction de rules.js.
// Chacun fixe l'état (équipe, adversaire, objets, bonus) et la graine, appelle la vraie fonction
// du jeu, puis relève l'état obtenu. references.js les enregistre ; rules.test.js les compare.
const LIGNEES = [0, 1, 2, 3, 4, 5, 6, 7, 8];

// État lisible d'une créature : ce que les règles peuvent modifier.
const ETAT_MON = `m => ({l:LINES.indexOf(m.line), si:m.si, lvl:m.lvl, hp:m.hp, maxhp:m.maxhp, atk:m.atk,
  xp:m.xp, st:m.status ? m.status.k : null, moves:m.moves.map(x => x.n)})`;
const ETAT_PARTIE = `JSON.stringify({team:team.map(${ETAT_MON}), box:box.map(${ETAT_MON}),
  enemy:enemy && (${ETAT_MON})(enemy), alpha:team.concat(box).map(m => !!m.alpha), streak, capsules,
  potions, rappels, buffs})`;

function remise(b, {team, enemy, buffs = {}, capsules = 4, potions = 3, rappels = 1, streak = 0}){
  b.js(`team = ${JSON.stringify(team)}.map(([l, si, lvl, hp, xp]) => {
      const m = makeMon(LINES[l], si, lvl); if(hp !== null) m.hp = hp; m.xp = xp || 0; return m; });
    box = []; active = 0; busy = false; quest = null; stats = freshStats();
    { const e = ${JSON.stringify(enemy)};
    enemy = makeMon(LINES[e[0]], e[1], e[2]); if(e[3] !== null) enemy.hp = e[3];
    if(e[4]){ enemy.maxhp = Math.round(enemy.maxhp*1.6); enemy.hp = e[3] ?? enemy.maxhp;
      enemy.atk = Math.round(enemy.atk*1.25); enemy.boss = true; }
    buffs = Object.assign({force:0, garde:0, charme:0, encens:0}, ${JSON.stringify(buffs)});
    capsules = ${capsules}; potions = ${potions}; rappels = ${rappels}; streak = ${streak}; }`);
}

async function jouer(b){
  const r = {damage: [], capture: [], ko: [], etat: [], tour: []};

  // Dégâts : chaque attaquant (lignée, stade, niveau) contre chaque lignée, chaque attaque connue.
  let seed = 1;
  for(const la of LIGNEES) for(const [si, lvl] of [[0, 5], [1, 11], [2, 20]]) for(const ld of LIGNEES){
    b.tirage(seed++);
    r.damage.push(JSON.parse(b.js(`(() => { const a = makeMon(LINES[${la}], ${si}, ${lvl}),
      d = makeMon(LINES[${ld}], 0, 5);
      return JSON.stringify(a.moves.map((_, i) => damage(a, moveOf(a, i), d))); })()`)));
  }

  // Capture : PV, charme, Alpha, équipe pleine ou non, sur plusieurs graines.
  for(const [hp, charme, alpha, pleine] of [[null,0,0,0],[1,0,0,0],[10,0,0,0],[10,3,0,0],[null,3,0,1],
    [null,0,1,0],[5,0,1,1],[30,3,1,0]]) for(let s = 0; s < 12; s++){
    remise(b, {team: pleine ? [[0,0,5,null],[1,0,5,null],[2,0,5,null]] : [[0,0,5,null]],
      enemy: [3, alpha ? 2 : 0, alpha ? 12 : 4, hp, alpha], buffs: {charme}});
    b.tirage(1000 + s);
    await b.js("tryCapture()");
    r.capture.push(JSON.parse(b.js(ETAT_PARTIE)));
  }

  // K.O. adverse : XP, montées de niveau, attaques apprises, évolutions (active et soutien),
  // encens, Alpha, butin, plafonds d'objets.
  const equipes = [
    [[0,0,5,null,0]],
    [[0,0,8,30,250]],                                  // évolue au niveau 9
    [[1,0,8,10,255],[2,0,8,null,250],[3,0,14,5,0]],    // soutien qui évolue, soutien K.O.
    [[4,1,14,null,440],[5,0,3,0,0],[6,1,12,40,380]],
    [[7,2,24,null,700],[8,0,5,null,60]],
  ];
  for(const team of equipes) for(const [ennemi, encens, alpha] of [[[2,0,5,0,0],0,0],[[3,1,12,0,0],1,0],
    [[5,2,15,0,1],0,1],[[8,2,20,0,1],2,1]]) for(let s = 0; s < 4; s++){
    remise(b, {team, enemy: ennemi, buffs: {encens}, capsules: 6, potions: 5, rappels: 3, streak: s});
    b.tirage(2000 + s);
    await b.js("enemyFaints()");
    r.ko.push(JSON.parse(b.js(ETAT_PARTIE)));
  }

  // États : déclenchement par type d'attaque, cible déjà atteinte ou K.O.
  for(const t of ["Feu","Poison","Glace","Électrik","Eau","Normal"]) for(let s = 0; s < 40; s++){
    remise(b, {team: [[0,0,5,null]], enemy: [1,0,5,s % 10 === 9 ? 0 : null,0]});
    b.tirage(3000 + s);
    await b.js(`maybeStatus(enemy, ${JSON.stringify(t)}, "#f-enemy", true)`);
    r.etat.push(b.js("enemy.status ? enemy.status.k : null"));
  }

  // Tours complets : attaque du joueur puis riposte, avec force, garde et états.
  for(const [force, garde] of [[0,0],[3,0],[0,3],[2,2]]) for(let s = 0; s < 10; s++){
    remise(b, {team: [[s % 9, 1, 12, null]], enemy: [(s + 3) % 9, 1, 11, null, 0], buffs: {force, garde}});
    b.tirage(4000 + s);
    await b.js(`playerAttack(${s % 2})`);
    r.tour.push(JSON.parse(b.js(ETAT_PARTIE)));
  }
  return r;
}

module.exports = {jouer};
