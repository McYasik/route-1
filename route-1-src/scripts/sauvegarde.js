/* =================== SAUVEGARDE AUTOMATIQUE ET CLASSEMENT LOCAL (D37) =================== */
// La partie en cours s'enregistre d'elle-même dans le navigateur à chaque point stable (carte,
// campement, fin de Route, victoire dans l'infini). Revenir au menu ne perd donc plus rien.
// Le classement est local en attendant la mise en ligne (pseudo de 3 lettres).

// Une sauvegarde par mode (D38) : le mode infini ne remplace jamais la Route, et inversement.
const CLE_SCORES = "route1.scores", CLE_NOM = "route1.nom", CLE_PROFIL = "route1.profil";
const MODES = ["route", "infini", "quotidien"];
// Emplacement de la partie en cours : le défi du jour a le sien, la Route normale reste intacte.
const emplacement = () => run && run.quotidien ? "quotidien" : run ? run.mode : "route";
const clePartie = mode => "route1.partie." + mode;

// Stockage absent (banc d'essai Node, navigation privée stricte) : le jeu tourne sans sauvegarde.
const stock = (() => { try{ return typeof localStorage !== "undefined" ? localStorage : null; }catch{ return null; } })();
const lire = cle => { try{ return stock ? stock.getItem(cle) : null; }catch{ return null; } };
const ecrire = (cle, v) => { try{ if(stock) stock.setItem(cle, v); }catch{ /* quota plein : on continue */ } };
const effacer = cle => { try{ if(stock) stock.removeItem(cle); }catch{ /* rien à faire */ } };

// Une partie mérite d'être gardée tant qu'elle n'est pas perdue.
function partieEnCours(){
  if(!team || !team.length || !run) return false;
  if(run.mode === "route") return run.log?.outcome !== "defeat";
  return team.some(m => m.hp > 0);
}
function autoSave(){
  noterObtenus();
  // Temps de jeu réel de la partie (D44) : il s'accumule entre deux enregistrements, et ne
  // compte ni le temps passé onglet fermé ni la date inscrite dans un code.
  if(run && run.depuis){ run.tempsJeu = (run.tempsJeu || 0) + (Date.now() - run.depuis); run.depuis = Date.now(); }
  if(partieEnCours()) ecrire(clePartie(emplacement()), saveCode());
  sauverProfil();
}

/* ---------- Profil du joueur (D44) ---------- */
// Statistiques, succès et Monstridex appartiennent au joueur, pas à une partie : ils vivent à part
// dans le navigateur. Avant, ils n'existaient que dans les codes de partie, et une reprise ou un
// import les remplaçait (bug 6).
function sauverProfil(){
  if(typeof stats === "undefined") return;
  ecrire(CLE_PROFIL, JSON.stringify({stats: Object.assign({}, stats, {playMs: totalPlayMs()}), ach: unlocked}));
}
function appliquerProfil(p){
  if(!p) return;
  stats = Object.assign(freshStats(), p.stats || {});
  if(stats.caughtLines?.Feu){ delete stats.caughtLines.Feu; stats.caughtLines.Son = 1; }
  unlocked = p.ach || {};
  playStart = Date.now();
}
// Au démarrage. Première fois depuis D44 : le profil est repris de la partie enregistrée la plus
// jouée, qui le portait jusqu'ici.
function chargerProfil(){
  let p = null;
  try{ p = JSON.parse(lire(CLE_PROFIL) || "null"); }catch{ p = null; }
  if(!p){
    const tirer = c => { try{ const d = JSON.parse(decodeURIComponent(escape(atob(c)))); return d.stats ? {stats:d.stats, ach:d.ach} : null; }catch{ return null; } };
    p = MODES.map(m => lire(clePartie(m))).filter(Boolean).map(tirer).filter(Boolean)
      .sort((a, b) => (b.stats.playMs || 0) - (a.stats.playMs || 0))[0] || null;
  }
  appliquerProfil(p);
}
// Une page qui se ferme (onglet, bouton Menu) garde ce que le joueur vient de débloquer.
if(typeof addEventListener === "function") addEventListener("pagehide", sauverProfil);

/* ---------- Sauvegarde complète (D44, Q14) ---------- */
// « Une save, ça save » : un seul code emporte tout, les deux parties, le profil, le classement
// de ce navigateur et les initiales. L'importer remplace tout, après confirmation.
function codeComplet(){
  sauverProfil();
  const d = {v:3, parties:{route: lire(clePartie("route")), infini: lire(clePartie("infini")), quotidien: lire(clePartie("quotidien"))},
    profil: JSON.parse(lire(CLE_PROFIL) || "null"), scores: JSON.parse(lire(CLE_SCORES) || "null"), nom: lire(CLE_NOM),
    // Le défi du jour déjà joué suit le code : « remplace tout » veut dire tout (vague 2).
    quotidien: JSON.parse(lire(CLE_QUOTIDIEN) || "null"),
    // Police, taille du texte, fond et console : changer de navigateur ne les perd plus.
    reglages: Object.fromEntries(Object.entries(REGLAGES_JOUEUR).map(([k, o]) => [k, o.actuel().id]))};
  return btoa(unescape(encodeURIComponent(JSON.stringify(d))));
}
const lireCode = code => { try{ return JSON.parse(decodeURIComponent(escape(atob(String(code).trim())))); }catch{ return null; } };
// Une partie qui arrive par un code en cours de route ne classe plus (D44, Q4) : on peut avoir
// écrit son score soi-même. Une partie commencée de zéro après l'import classe normalement.
function marquerImportee(code){
  const d = lireCode(code);
  if(!d) return code;
  const entamee = d.run?.mode === "route" ? (d.run.path || []).length > 1 : (d.streak || 0) > 0;
  if(!entamee) return code;
  d.run = Object.assign(d.run || {mode:"infini"}, {importe:true});
  return btoa(unescape(encodeURIComponent(JSON.stringify(d))));
}
// Vérifie tout avant d'écrire quoi que ce soit : un code refusé ne change rien.
// Renvoie {ok, err, complet} ; complet = sauvegarde v3 (tout), sinon un ancien code de partie.
function importer(code){
  const d = lireCode(code);
  if(!d || typeof d !== "object") return {ok:false, err:CODE_ILLISIBLE};
  if(d.v === 3){
    const parties = d.parties || {};
    for(const m of MODES) if(parties[m]){ const r = loadCode(parties[m]); if(!r.ok) return r; }
    oublierPartie();
    for(const m of MODES) if(parties[m]) ecrire(clePartie(m), marquerImportee(parties[m]));
    if(d.profil) ecrire(CLE_PROFIL, JSON.stringify(d.profil)); else effacer(CLE_PROFIL);
    if(d.scores) ecrire(CLE_SCORES, JSON.stringify(d.scores)); else effacer(CLE_SCORES);
    if(d.nom) ecrire(CLE_NOM, d.nom);
    if(d.quotidien) ecrire(CLE_QUOTIDIEN, JSON.stringify(d.quotidien)); else effacer(CLE_QUOTIDIEN);
    chargerProfil();
    // Un ancien code n'a pas de réglages, et une valeur inconnue est ignorée : ceux du navigateur restent.
    for(const [k, id] of Object.entries(d.reglages || {})){
      const o = REGLAGES_JOUEUR[k], v = o && o.liste.find(x => x.id === id);
      if(v){ ecrire(o.cle, v.id); o.appliquer(v); }
    }
    return {ok:true, complet:true};
  }
  // Ancien code d'une seule partie (v1, v2) : il remplace la partie de son mode et apporte le
  // profil qu'il portait.
  const r = loadCode(code, {profil:true});
  if(!r.ok) return r;
  ecrire(clePartie(emplacement()), marquerImportee(code));
  sauverProfil();
  return {ok:true, complet:false, mode: run.mode};
}
// Sans mode : la première partie trouvée (Route d'abord).
const lireSauvegarde = mode => mode ? lire(clePartie(mode)) : (lire(clePartie("route")) || lire(clePartie("infini")));
// Sans mode : les deux parties (remise à zéro).
function oublierPartie(mode){ for(const m of mode ? [mode] : MODES) effacer(clePartie(m)); }
// Une sauvegarde d'avant D38 (clé unique) rejoint la place de son mode.
(() => {
  const ancien = lire("route1.partie");
  if(!ancien) return;
  try{ const d = JSON.parse(decodeURIComponent(escape(atob(ancien))));
    ecrire(clePartie(d.run?.mode === "route" ? "route" : "infini"), ancien); }catch{ /* illisible : abandonné */ }
  effacer("route1.partie");
})();
chargerProfil();

// Résumé lisible d'un code, pour le titre : « Route · rangée 4/15 · Échoquille N.8 ».
function resumeSauvegarde(code){
  try{
    const d = JSON.parse(decodeURIComponent(escape(atob(code))));
    const t = d.team?.[d.active || 0] || d.team?.[0];
    const qui = t ? LINES[t.l].stages[t.si].name+" N."+t.lvl : "";
    const ou = d.run?.mode === "route"
      ? (d.run.phase === "end" ? "Route franchie" : "Route"+(d.run.palier ? " "+(d.run.palier + 1) : "")+" · rangée "+rowOf(d.run.pos)+"/"+(d.run.longueur || 10))
      : "Mode infini · série "+(d.streak || 0);
    return ou+" · "+qui;
  }catch{ return ""; }
}

// Reprise de la partie enregistrée, là où elle s'était arrêtée.
// Renvoie le résultat de loadCode ({ok, err}) ; une partie importée devient la partie en cours.
function reprendre(code = lireSauvegarde()){
  if(!code) return {ok:false, err:CODE_ILLISIBLE};
  const r = loadCode(code);
  if(!r.ok) return r;
  ecrire(clePartie(emplacement()), code);
  busy = false;
  run.depuis = Date.now();
  if(run.mode === "route"){
    if(run.phase === "end"){ renderEnd(); return r; }
    const n = nodeById(routeMap, run.pos);
    if(run.phase === "node" && (n.kind === "camp" || n.kind === "vigil")){ resumeFromCode(); return r; }
    // Une étape entamée l'est pour de bon (D44, Q3) : on y revient, même adversaire, même butin ;
    // un combat dont l'issue était tirée se termine sans se rejouer (B5).
    if(run.phase === "node" && run.encours?.id === run.pos && run.encours.issue){ finirCombatRepris(); return r; }
    if(run.phase === "node" && run.encours?.id === run.pos){ reprendreEtape(n); return r; }
    run.phase = "map";
    showMap();
    return r;
  }
  // Mode infini : un adversaire déjà apparu revient, au lieu d'en tirer un autre.
  if(run.encours?.issue){ finirCombatRepris(); return r; }
  if(run.encours?.spec){ startBattle(run.encours.spec); return r; }
  resumeFromCode();
  return r;
}

// Bouton Menu : la partie est déjà enregistrée à son dernier point stable (carte, campement, fin
// de Route, victoire dans l'infini) ; on n'enregistre rien de plus, sinon une étape ouverte
// (combat, événement) passerait pour faite. La console redémarre sur le titre, ce qui coupe net
// tout combat en cours.
function quitterVersMenu(){
  location.reload();
}

// Tout ce que le jeu garde dans le navigateur (page « Accessibilité et données »).
function effacerDonnees(){
  oublierPartie();
  effacer(CLE_SCORES);
  effacer(CLE_NOM);
  effacer(CLE_PROFIL);
  effacer("route1.quotidien");
  // Le choix de police aussi : après effacement, plus rien de ce navigateur n'est gardé.
  effacer("route1.police");
  if(typeof appliquerPolice === "function") appliquerPolice(POLICES[0]);
  appliquerProfil({});
}

/* ---------- Classement local ---------- */
// Une partie infinie remplacée par une autre ne finit jamais par une défaite : sa série entre au
// classement à ce moment-là, sous les dernières initiales (vague 2 : elle disparaissait).
function classerSerieRemplacee(code){
  const d = code && lireCode(code);
  if(!d || !(d.streak > 0) || d.run?.importe) return;
  const e = {serie: d.streak, partie: d.run?.partie};
  if(entreAuClassement("infini", e)) ajouterScore("infini", Object.assign({nom: lire(CLE_NOM) || "---", date: Date.now(), id: Date.now()+"-r"}, e));
}
const scores = () => { const vide = {routes:[], infini:[], quotidien:[]};
  try{ return Object.assign(vide, JSON.parse(lire(CLE_SCORES) || "{}")); }catch{ return vide; } };
const triRoutes = (a, b) => b.routes - a.routes || a.temps - b.temps;
const triInfini = (a, b) => b.serie - a.serie;
// Défi du jour (D50) : gagné d'abord, puis la rangée atteinte, puis le temps.
const triQuotidien = (a, b) => b.gagne - a.gagne || b.rangee - a.rangee || a.temps - b.temps;
const triDe = liste => ({routes: triRoutes, infini: triInfini, quotidien: triQuotidien})[liste];
// La liste du défi ne garde que le jour en cours : hier ne se compare pas à aujourd'hui.
const listeDe = (s, liste) => liste === "quotidien" ? s.quotidien.filter(e => e.jour === jourDuDefi()) : s[liste];
// Le score entre-t-il dans les 10 premiers de sa liste ?
// Identifiant d'une partie infinie (B9) : reprise au dernier campement, elle reste la même partie
// et garde une seule ligne au classement, sa meilleure série.
const nouvellePartieId = () => Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36);
const memePartie = (s, liste, e) => e.partie ? listeDe(s, liste).find(x => x.partie === e.partie) : null;
function entreAuClassement(liste, e){
  const s = listeDe(scores(), liste), deja = memePartie(scores(), liste, e);
  if(deja) return triDe(liste)(e, deja) < 0;
  return s.length < 10 || triDe(liste)(e, s[s.length - 1]) < 0;
}
function ajouterScore(liste, e){
  const s = scores();
  s[liste] = listeDe(s, liste);
  const deja = memePartie(s, liste, e);
  if(deja){ if(triDe(liste)(e, deja) >= 0) return; s[liste] = s[liste].filter(x => x !== deja); }
  s[liste].push(e);
  s[liste].sort(triDe(liste));
  s[liste] = s[liste].slice(0, 10);
  ecrire(CLE_SCORES, JSON.stringify(s));
}

// Saisie des initiales, façon borne d'arcade : ▲ ▼ changent la lettre, ◀ ▶ ou A passent à la
// suivante, B revient à la précédente, une lettre tapée s'écrit directement. Seul « Valider »
// valide : un A de trop ne signe plus « AAA » (bug 7).
// Le record est inscrit dès l'ouverture de l'écran, sous les dernières initiales : quitter ou
// recharger pendant la saisie ne le perd plus (bug 7). Valider ne fait que le renommer.
let saisieNom = null;
function demanderNom(liste, entree, texte, ensuite){
  if(run && run.practice || !(entreAuClassement(liste, entree) || entreEnLigne(liste, entree))){ ensuite(); return; }
  // Sans initiales déjà choisies, le score est gardé sous « --- » le temps de la saisie (B8) :
  // quitter l'écran n'inscrit plus « AAA », un nom que personne n'a tapé.
  const connu = lire(CLE_NOM), dernier = (connu || "AAA").padEnd(3, "A").slice(0, 3);
  const id = Date.now()+"-"+Math.random().toString(36).slice(2, 7);
  if(entreAuClassement(liste, entree)) ajouterScore(liste, Object.assign({nom: connu ? dernier : "---", date: Date.now(), id}, entree));
  saisieNom = {liste, entree, ensuite, id};
  // « Nouveau record » seulement pour une première place ; sinon, on entre au classement (bug 9).
  const premier = listeDe(scores(), liste).find(e => e.id !== id);
  const tri = triDe(liste);
  $("#v-nom .h-lcd").textContent = !premier || tri(entree, premier) < 0 ? "Nouveau record !" : "Au classement !";
  document.querySelectorAll("#v-nom .lettre").forEach((b, i) => majLettre(b, dernier[i]));
  $("#nom-quoi").textContent = texte;
  show("#v-nom");
  document.querySelector("#v-nom .lettre").focus();
}
// Bilan d'abord, initiales ensuite (Yasik) : l'écran de fin s'affiche, ses boutons de suite sont
// remplacés par « Inscrire mes initiales », qui mène à la saisie puis revient au bilan complet.
// Sans place au classement, le bilan s'affiche tel quel.
function bilanPuisNom(vue, boutons, liste, entree, texte, afficher){
  afficher();
  if(run && run.practice || !(entreAuClassement(liste, entree) || entreEnLigne(liste, entree))) return;
  const caches = boutons.map(s => $(s)).filter(b => b && b.style.display !== "none");
  caches.forEach(b => { b.style.display = "none"; });
  const b = document.createElement("button");
  b.className = "lcd-btn"; b.textContent = "Inscrire mes initiales ▼";
  caches[0] ? caches[0].before(b) : $(vue).appendChild(b);
  b.onclick = () => { sfx.click(); b.remove();
    demanderNom(liste, entree, texte, () => { caches.forEach(x => { x.style.display = ""; }); afficher(); }); };
  b.focus();
}
function majLettre(b, l){
  b.textContent = l;
  b.setAttribute("aria-label", "Lettre "+(Number(b.dataset.i) + 1)+" : "+l);
}
function tournerLettre(b, pas){
  const c = (b.textContent.charCodeAt(0) - 65 + pas + 26) % 26;
  majLettre(b, String.fromCharCode(65 + c));
  $("#nom-live").textContent = b.textContent;
}
function validerNom(){
  if(!saisieNom) return;
  const nom = [...document.querySelectorAll("#v-nom .lettre")].map(b => b.textContent).join("");
  ecrire(CLE_NOM, nom);
  const entree = Object.assign({nom, date: Date.now()}, saisieNom.entree);
  const s = scores(), deja = s[saisieNom.liste].find(e => e.id === saisieNom.id);
  if(deja){ deja.nom = nom; ecrire(CLE_SCORES, JSON.stringify(s)); }
  envoyerScore(saisieNom.liste, entree);
  const suite = saisieNom.ensuite;
  saisieNom = null;
  sfx.lvl();
  suite();
}

// D41 : le classement affiché est celui en ligne si on le demande et qu'il a pu être lu.
let voirEnLigne = false;
function renderClassement(){
  const enLigne = voirEnLigne && !!classementEnLigne;
  const brut = enLigne ? classementEnLigne : voirEnLigne ? {} : scores();
  const s = {routes: brut.routes || [], infini: brut.infini || [], quotidien: enLigne ? brut.quotidien || [] : listeDe(Object.assign({quotidien:[]}, brut), "quotidien")};
  $("#btn-cl-source").hidden = !EN_LIGNE;
  $("#btn-cl-source").textContent = "Voir : " + (voirEnLigne ? "ce navigateur" : "en ligne");
  $("#cl-note").textContent = enLigne ? "Classement en ligne, tous joueurs."
    : voirEnLigne ? "Classement en ligne indisponible pour l'instant." : "Classement de ce navigateur.";
  const ligne = (i, nom, quoi) => "<li><span class='rg'>"+(i + 1)+".</span> <b>"+nom+"</b> <span>"+quoi+"</span></li>";
  $("#cl-routes").innerHTML = s.routes.length
    ? s.routes.map((e, i) => ligne(i, e.nom, pluriel(e.routes, "Route")+" · "+fmtTime(e.temps))).join("")
    : "<li>Aucune Route franchie pour l'instant.</li>";
  $("#cl-infini").innerHTML = s.infini.length
    ? s.infini.map((e, i) => ligne(i, e.nom, pluriel(e.serie, "victoire"))).join("")
    : "<li>Aucune série pour l'instant.</li>";
  $("#cl-quotidien").innerHTML = s.quotidien.length
    ? s.quotidien.map((e, i) => ligne(i, e.nom, resumeDefi(e))).join("")
    : "<li>Personne n'a encore joué le défi du jour.</li>";
}

// Titre : un « Reprendre » par mode qui a une partie, avec son résumé sous le libellé.
function majTitre(){
  for(const m of ["route", "infini"]){
    // D48 : « Continuer » n'existe que s'il y a une partie ; il porte son résumé.
    const code = lireSauvegarde(m), b = $("#btn-reprendre-"+m);
    const resume = code ? resumeSauvegarde(code).replace(/^(Route[^·]*|Mode infini) · /, "") : "";
    b.disabled = b.hidden = !code;
    b.querySelector("small").textContent = resume;
    $("#sous-"+m).hidden = true; $("#titre-"+m).setAttribute("aria-expanded", "false");
    b.setAttribute("aria-label", code ? "Continuer " + (m === "route" ? "la Route" : "la partie infinie") + " : " + resume
      : "Continuer " + (m === "route" ? "la Route" : "la partie infinie") + " : aucune partie");
  }
  $("#title-save").textContent = "";
  majQuotidien();
}
