/* =================== EN LIGNE : MESURE ANONYME ET CLASSEMENT (D41) =================== */
// Seulement quand le jeu est servi par Netlify (https, ou `netlify dev` sur le port 8888) : ouvert
// en fichier ou sur un serveur local, il ne contacte rien. Côté serveur : netlify/route1.mjs.

const EN_LIGNE = typeof location !== "undefined" && (location.protocol === "https:" || location.port === "8888");

// Signal anonyme (visite, partie, Route finie, série infinie) : des types et des nombres, jamais
// de texte libre ni d'identifiant. sendBeacon part même si la page se ferme.
function signal(type, data = {}){
  if(!EN_LIGNE) return;
  try{ navigator.sendBeacon("/api/signal", JSON.stringify(Object.assign({type}, data))); }catch{}
}
// D'où vient le visiteur, en une catégorie (l'adresse précise n'est pas envoyée).
function sourceVisite(){
  const r = document.referrer;
  if(!r) return "direct";
  try{
    const h = new URL(r).hostname;
    if(h === location.hostname) return "interne";
    if(/(^|\.)github\.(com|io)$/.test(h)) return "github";
    if(/google\.|bing\.|duckduckgo\.|qwant\.|ecosia\.|yahoo\./.test(h)) return "recherche";
  }catch{}
  return "autre";
}
// Lignées de l'équipe, par rang dans LINES : c'est ce que le serveur accepte.
const equipeSignal = () => team.map(m => LINES.indexOf(m.line)).filter(i => i >= 0).slice(0, 6);

function signalPartie(mode, line){ signal("partie", {mode, depart: LINES.indexOf(line)}); }
function signalRoute(issue){
  if(run.practice) return;
  signal("route", {issue, rangee: issue === "gagnee" ? longueurRun() : rowOf(run.pos), palier: run.palier || 0,
    gardien: routeMap.guardian.line, equipe: equipeSignal(), longueur: longueurRun()});
}
function signalInfini(){ signal("infini", {serie: streak, equipe: equipeSignal()}); }

/* ---------- Classement en ligne ---------- */
let classementEnLigne = null;   // dernier état connu : {routes:[], infini:[]}

async function chargerClassementEnLigne(){
  if(!EN_LIGNE) return null;
  try{
    const r = await fetch("/api/classement", {cache: "no-store"});
    if(r.ok) classementEnLigne = await r.json();
  }catch{}
  return classementEnLigne;
}
// Le score entre-t-il dans les 10 premiers en ligne (d'après le dernier état connu) ?
function entreEnLigne(liste, e){
  const s = classementEnLigne?.[liste];
  if(!s) return false;
  if(s.length < 10) return true;
  return triDe(liste)(e, s[s.length - 1]) < 0;
}
// Envoi du score : le serveur refuse ce qui n'est pas vraisemblable, sans conséquence pour la partie.
async function envoyerScore(liste, e){
  if(!EN_LIGNE) return;
  const corps = liste === "routes" ? {tableau: liste, nom: e.nom, routes: e.routes, temps: Math.round(e.temps)}
    : liste === "quotidien" ? {tableau: liste, nom: e.nom, jour: e.jour, gagne: e.gagne, rangee: e.rangee, temps: Math.round(e.temps)}
    : {tableau: liste, nom: e.nom, serie: e.serie, ...(e.partie ? {partie: e.partie} : {})};
  try{
    const r = await fetch("/api/classement", {method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify(corps)});
    if(r.ok) classementEnLigne = await r.json();
  }catch{}
}

if(EN_LIGNE){
  signal("visite", {source: sourceVisite()});
  chargerClassementEnLigne();
}
