/* =================== DÉFI DU JOUR (D50) =================== */
// Une Route par jour, la même pour tout le monde : la date (UTC, comme le serveur) donne la graine,
// la graine donne la carte, le gardien, le compagnon et tous les dés (voir Math.random dans
// engine.js). Une seule tentative : gagnée ou perdue, le défi est fait jusqu'au lendemain.

const CLE_QUOTIDIEN = "route1.quotidien";
const jourDuDefi = () => new Date().toISOString().slice(0, 10);
// Graine : hachage FNV-1a de la date, stable d'un navigateur à l'autre.
function graineDuJour(jour){
  let h = 2166136261;
  for(const c of jour) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}
const compagnonDuJour = jour => LINES[graineDuJour(jour) % LINES.length];
// Environnement du jour (2026-12-23) : une Route générée, comme les Routes suivantes. La graine est
// mêlée pour que milieux et compagnon ne varient pas ensemble d'un jour à l'autre.
const routeDuJour = jour => idRouteGeneree(Math.imul(graineDuJour(jour) ^ 0x9E3779B9, 2654435761));
// Résultat du défi d'aujourd'hui s'il est déjà joué, sinon null.
function defiDuJour(){
  try{ const d = JSON.parse(lire(CLE_QUOTIDIEN) || "null"); return d && d.jour === jourDuDefi() ? d : null; }
  catch{ return null; }
}
function startQuotidien(){
  const jour = jourDuDefi();
  startGame(compagnonDuJour(jour), routeDuJour(jour), {seed: graineDuJour(jour), quotidien: jour});
}
// Fin du défi, gagné ou perdu : le résultat est gardé pour la journée, la partie effacée.
function finirQuotidien(gagne){
  const temps = run.duree || ((run.tempsJeu || 0) + (Date.now() - (run.depuis || Date.now())));
  const r = {jour: run.quotidien, gagne: gagne ? 1 : 0, rangee: gagne ? longueurRun() : Math.max(0, rowOf(run.pos) - 1), temps: Math.round(temps)};
  ecrire(CLE_QUOTIDIEN, JSON.stringify(r));
  oublierPartie("quotidien");
  return r;
}
const resumeDefi = r => r.gagne ? "gagné en " + fmtTime(r.temps) : "perdu, " + r.rangee + "/10 rangées franchies";   // le Quotidien garde 10 rangées (D55)
// A sur « Quotidien » : déjà joué, on le dit ; en cours, on reprend ; sinon on le lance.
function ouvrirQuotidien(){
  sfx.click();
  const fait = defiDuJour();
  if(fait){ $("#title-save").textContent = "Défi du jour fait : " + resumeDefi(fait) + ". Reviens demain."; return; }
  const code = lireSauvegarde("quotidien");
  const d = code ? lireCode(code) : null;
  if(d && d.run?.quotidien === jourDuDefi()){ reprendre(code); return; }
  // Un défi d'hier jamais fini ne se reprend plus : un nouveau jour, un nouveau défi.
  if(code) oublierPartie("quotidien");
  // Q10 : la règle du mode se dit avant de partir, pas après. A part, B renonce.
  const [, mois, jour] = jourDuDefi().split("-");
  confirmer("Défi du " + jour + "/" + mois + " : " + compagnonDuJour(jourDuDefi()).stages[0].name + ", " +
    routeDef(routeDuJour(jourDuDefi())).nom + ". Une Route de 10 rangées, la même pour tous. Une seule tentative.", "Partir", startQuotidien, {surOui: true, non: "Plus tard"});
}
// L'entrée du titre dit « Quotidien » tout court (Yasik) ; les aides techniques savent s'il est fait.
function majQuotidien(){
  const fait = defiDuJour();
  const b = $("#titre-quotidien");
  b.setAttribute("aria-label", "Quotidien" + (fait ? ", fait : " + resumeDefi(fait) : ""));
  // Déjà joué : grisé comme un choix indisponible (Yasik), mais atteignable pour lire le résultat.
  if(fait) b.setAttribute("aria-disabled", "true"); else b.removeAttribute("aria-disabled");
}
