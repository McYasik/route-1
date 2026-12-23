/* =================== RÈGLES DE COMBAT (pures) ===================
   Cœur des règles, sans DOM, sans son, sans attente : battle.js les appelle et se charge de
   l'affichage, la simulation et les tests les appellent directement.
   Chaque tirage passe par `rnd`, qui vaut Math.random dans le jeu et un tirage à graine en test.
   L'ordre et le nombre des tirages sont ceux de l'ancien battle.js : une partie à graine fixée se
   rejoue à l'identique. */

/* --- Créatures --- */
function makeMon(line, si, lvl){
  const st = line.stages[si];
  const maxhp = st.hp + (lvl-1)*REGLAGES.pvParNiveau;
  const moves = line.moves.map(mv=>({...mv}));
  for(const L of (LEARN[line.type]||[])) if(lvl >= L.at) moves.push({n:L.n, p:L.p, t:L.t});
  return {line, si, lvl, hp:maxhp, maxhp, atk:st.atk + Math.floor((lvl-1)*REGLAGES.attaqueParNiveau), xp:0, moves};
}
const stage = m => m.line.stages[m.si];
// La puissance d'une attaque grandit de 8 par stade d'évolution.
const moveOf = (m,i) => { const mv = m.moves[i]; return {n:mv.n, t:mv.t, p:mv.p + m.si*8}; };
const xpNeed = m => m.lvl*REGLAGES.xpParNiveau;
const stageForLvl = lvl => lvl>=EVO_AT[1] ? 2 : lvl>=EVO_AT[0] ? 1 : 0;
// Une créature du joueur s'arrête au niveau maximal (Q2) ; l'XP gagnée au-delà est perdue.
const auMax = m => m.lvl >= REGLAGES.niveauMax;
// Vague 2, Q6 : niveau de référence de l'équipe pour l'infini, entre la médiane et la meilleure
// créature (poids REGLAGES.referenceMeilleure). La tête de l'équipe n'y joue aucun rôle : une
// faible mise devant n'attire plus des sauvages faibles, et les petits peuvent encore jouer.
function niveauReference(equipe){
  const n = equipe.map(m => m.lvl).sort((a, b) => a - b);
  if(!n.length) return 1;
  const mediane = n.length % 2 ? n[(n.length - 1) / 2] : (n[n.length / 2 - 1] + n[n.length / 2]) / 2;
  const p = REGLAGES.referenceMeilleure;
  return Math.round(mediane * (1 - p) + n[n.length - 1] * p);
}
// Niveau d'un sauvage de l'infini (Q2) : la série le fait monter sans plafond, même au-delà du
// niveau maximal du joueur ; il ne descend jamais à plus d'un niveau sous la créature de référence.
const niveauInfini = (serie, ref, rnd = Math.random) => Math.max(2, ref - 1, 2 + Math.floor(serie*0.8) + Math.floor(rnd()*2));

/* --- Dégâts --- */
function effMult(att, def){ return (EFF[att] && EFF[att][def]) || 1; }
// Les bonus Force et Garde s'appliquent ensuite, côté combat.
// D49 : comme dans les jeux du genre, c'est l'écart de niveau qui compte, pas le niveau lui-même.
// L'ancien facteur (1 + 0,11 par niveau de l'attaquant) s'ajoutait à l'attaque qui grandit déjà :
// au N.9 un coup super efficace tuait d'un coup. Désormais, à niveau égal, un coup neutre enlève
// de 23 à 37 % des PV, un super efficace de 46 à 75 % ; chaque niveau d'écart pèse 5 %.
// Chiffres dans reglages.js.
function damage(attacker, move, defender, rnd=Math.random){
  const ecart = Math.max(REGLAGES.ecartMin, Math.min(REGLAGES.ecartMax, 1 + REGLAGES.ecartNiveau * (attacker.lvl - defender.lvl)));
  const eff = effMult(move.t, defender.line.type);
  const base = attacker.atk * move.p / 58 * REGLAGES.forceCoup * ecart * eff * (0.85+rnd()*0.3);
  return {dmg:Math.max(1, Math.round(base)), eff};
}

/* --- États --- */
// Renvoie l'état infligé par une attaque de ce type, ou null. Pas de tirage si la cible est K.O.,
// déjà atteinte, ou si le type n'inflige rien.
function rollStatus(target, moveType, rnd=Math.random){
  if(target.hp<=0 || target.status) return null;
  const k = TYPE_TO_STATUS[moveType];
  if(!k || rnd() >= STATUS_CHANCE) return null;
  return k;
}

/* --- Capture --- */
// Vague 2, Q3 : le plafond baisse avec les PV restants (95 % à 0 PV, 35 % à PV pleins). Le Charme
// aide toujours, mais ne rend plus sûre la capture d'une créature en pleine forme.
function captureChance(target, charme){
  const pv = target.hp/target.maxhp;
  const plafond = REGLAGES.captureMax - REGLAGES.capturePlafondPv * pv;
  const chance = Math.min(plafond, REGLAGES.captureBase + REGLAGES.capturePv*(1 - pv) + (charme ? REGLAGES.captureCharme : 0));
  return target.boss ? chance*REGLAGES.captureAlpha : chance;
}
// Trois secousses, chacune tenue avec la probabilité chance^(1/3) : la capture réussit avec la
// probabilité `chance`. Renvoie l'issue et le nombre de secousses à montrer avant l'éventuelle
// évasion (le dernier tirage se fait après la troisième secousse).
const CAPTURE_WOBBLES = 3;
function captureRoll(chance, rnd=Math.random){
  const p = Math.pow(chance, 1/CAPTURE_WOBBLES);
  for(let i=0; i<CAPTURE_WOBBLES-1; i++) if(rnd() > p) return {caught:false, wobbles:i+1};
  return {caught: !(rnd() > p), wobbles:CAPTURE_WOBBLES};
}

/* --- Expérience, niveaux, évolution --- */
function xpGain(defeated, encens){
  return Math.round((defeated.lvl*20 + 14) * (encens ? 1.5 : 1) * (defeated.boss ? REGLAGES.xpAlpha : 1));
}
// Une montée de niveau : +4 PV max, +1 attaque, et 35 % des PV max rendus, en infini seulement.
// Vague 2, Q1 : en Route (Quotidien compris), le soin rendait l'équipe pleine de PV au gardien ;
// seuls le campement, la Veillée et les objets y soignent. Seule lecture de l'état de partie ici.
function levelUp(m){
  m.lvl++;
  m.maxhp += REGLAGES.pvParNiveau; m.atk += 1;
  const enRoute = typeof run !== "undefined" && run && run.mode === "route";
  if(!enRoute) m.hp = Math.min(m.maxhp, m.hp + Math.round(m.maxhp*REGLAGES.soinMonteeNiveau));
}
const canEvolve = m => m.si < 2 && m.lvl >= EVO_AT[m.si];
// Un stade de plus : PV max et attaque recalculés sur le nouveau stade, le gain de PV max s'ajoute
// aux PV actuels. Un Alpha capturé garde ses bonus (B4 : il les perdait en évoluant).
function evolve(m){
  m.si++;
  const st = stage(m);
  const bonusPv = m.alpha ? REGLAGES.alphaPv : 1, bonusAtk = m.alpha ? REGLAGES.alphaAttaque : 1;
  const newMax = Math.round((st.hp + (m.lvl-1)*REGLAGES.pvParNiveau) * bonusPv);
  m.hp = Math.min(newMax, m.hp + (newMax - m.maxhp));
  m.maxhp = newMax;
  m.atk = Math.round((st.atk + Math.floor((m.lvl-1)*REGLAGES.attaqueParNiveau)) * bonusAtk);
}
// Ajoute de l'XP et applique tout ce qui en découle, sans rien afficher. Sert aux membres de
// soutien (et à la simulation) ; la créature active passe par battle.js, qui raconte chaque étape.
// Renvoie ce qui s'est passé, dans l'ordre où le jeu le raconte.
function applyXp(m, gain){
  m.xp += gain;
  const r = {levels:0, evolved:[], learned:[]};
  while(m.xp >= xpNeed(m) && !auMax(m)){
    m.xp -= xpNeed(m);
    levelUp(m);
    r.levels++;
    while(canEvolve(m)){
      const from = stage(m).name;
      evolve(m);
      r.evolved.push({from, to:stage(m).name, si:m.si});
    }
  }
  if(auMax(m)) m.xp = 0;
  if(r.levels){ let nm; while((nm = learnNew(m))) r.learned.push(nm); }
  return r;
}
