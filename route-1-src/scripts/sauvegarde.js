/* =================== SAUVEGARDE AUTOMATIQUE ET CLASSEMENT LOCAL (D37) =================== */
// La partie en cours s'enregistre d'elle-même dans le navigateur à chaque point stable (carte,
// campement, fin de Route, victoire dans l'infini). Revenir au menu ne perd donc plus rien.
// Le classement est local en attendant la mise en ligne (pseudo de 3 lettres).

// Une sauvegarde par mode (D38) : le mode infini ne remplace jamais la Route, et inversement.
const CLE_SCORES = "route1.scores", CLE_NOM = "route1.nom";
const MODES = ["route", "infini"];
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
  if(partieEnCours()) ecrire(clePartie(run.mode), saveCode());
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

// Résumé lisible d'un code, pour le titre : « Route · rangée 4/10 · Échoquille N.8 ».
function resumeSauvegarde(code){
  try{
    const d = JSON.parse(decodeURIComponent(escape(atob(code))));
    const t = d.team?.[d.active || 0] || d.team?.[0];
    const qui = t ? LINES[t.l].stages[t.si].name+" N."+t.lvl : "";
    const ou = d.run?.mode === "route"
      ? (d.run.phase === "end" ? "Route franchie" : "Route"+(d.run.palier ? " "+(d.run.palier + 1) : "")+" · rangée "+rowOf(d.run.pos)+"/10")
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
  ecrire(clePartie(run.mode), code);
  busy = false;
  if(run.mode === "route"){
    if(run.phase === "end"){ renderEnd(); return r; }
    const n = nodeById(routeMap, run.pos);
    if(run.phase === "node" && (n.kind === "camp" || n.kind === "vigil")){ resumeFromCode(); return r; }
    // Une étape quittée en plein combat reprend sur la carte, avant ce combat.
    run.phase = "map";
    showMap();
    return r;
  }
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
}

/* ---------- Classement local ---------- */
const scores = () => { try{ return Object.assign({routes:[], infini:[]}, JSON.parse(lire(CLE_SCORES) || "{}")); }catch{ return {routes:[], infini:[]}; } };
const triRoutes = (a, b) => b.routes - a.routes || a.temps - b.temps;
const triInfini = (a, b) => b.serie - a.serie;
// Le score entre-t-il dans les 10 premiers de sa liste ?
function entreAuClassement(liste, e){
  const s = scores()[liste];
  if(s.length < 10) return true;
  const tri = liste === "routes" ? triRoutes : triInfini;
  return tri(e, s[s.length - 1]) < 0;
}
function ajouterScore(liste, e){
  const s = scores();
  s[liste].push(e);
  s[liste].sort(liste === "routes" ? triRoutes : triInfini);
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
  const dernier = (lire(CLE_NOM) || "AAA").padEnd(3, "A").slice(0, 3);
  const id = Date.now()+"-"+Math.random().toString(36).slice(2, 7);
  if(entreAuClassement(liste, entree)) ajouterScore(liste, Object.assign({nom: dernier, date: Date.now(), id}, entree));
  saisieNom = {liste, entree, ensuite, id};
  // « Nouveau record » seulement pour une première place ; sinon, on entre au classement (bug 9).
  const premier = scores()[liste].find(e => e.id !== id);
  const tri = liste === "routes" ? triRoutes : triInfini;
  $("#v-nom .h-lcd").textContent = !premier || tri(entree, premier) < 0 ? "Nouveau record !" : "Au classement !";
  document.querySelectorAll("#v-nom .lettre").forEach((b, i) => majLettre(b, dernier[i]));
  $("#nom-quoi").textContent = texte;
  show("#v-nom");
  document.querySelector("#v-nom .lettre").focus();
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
  const s = enLigne ? classementEnLigne : voirEnLigne ? {routes:[], infini:[]} : scores();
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
}

// Titre : un « Reprendre » par mode qui a une partie, avec son résumé sous le libellé.
function majTitre(){
  for(const m of MODES){
    // D40 : « Continuer » reste en place, grisé sans partie ; son nom porte le résumé.
    const code = lireSauvegarde(m), b = $("#btn-reprendre-"+m);
    const resume = code ? resumeSauvegarde(code).replace(/^(Route[^·]*|Mode infini) · /, "") : "";
    b.disabled = !code;
    b.querySelector("small").textContent = code ? resume : "aucune partie";
    b.setAttribute("aria-label", code ? "Continuer " + (m === "route" ? "la Route" : "la partie infinie") + " : " + resume
      : "Continuer " + (m === "route" ? "la Route" : "la partie infinie") + " : aucune partie");
  }
  $("#title-save").textContent = "";
}
