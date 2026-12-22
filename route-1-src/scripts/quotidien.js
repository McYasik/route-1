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
// Résultat du défi d'aujourd'hui s'il est déjà joué, sinon null.
function defiDuJour(){
  try{ const d = JSON.parse(lire(CLE_QUOTIDIEN) || "null"); return d && d.jour === jourDuDefi() ? d : null; }
  catch{ return null; }
}
function startQuotidien(){
  const jour = jourDuDefi();
  startGame(compagnonDuJour(jour), "lisiere", {seed: graineDuJour(jour), quotidien: jour});
}
// Fin du défi, gagné ou perdu : le résultat est gardé pour la journée, la partie effacée.
function finirQuotidien(gagne){
  const temps = run.duree || ((run.tempsJeu || 0) + (Date.now() - (run.depuis || Date.now())));
  const r = {jour: run.quotidien, gagne: gagne ? 1 : 0, rangee: gagne ? 10 : rowOf(run.pos), temps: Math.round(temps)};
  ecrire(CLE_QUOTIDIEN, JSON.stringify(r));
  oublierPartie("quotidien");
  return r;
}
const resumeDefi = r => r.gagne ? "gagné en " + fmtTime(r.temps) : "rangée " + r.rangee + "/10";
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
  startQuotidien();
}
// Sous l'entrée du titre : le compagnon du jour, ou le résultat.
function majQuotidien(){
  const fait = defiDuJour(), b = $("#titre-quotidien");
  const quoi = fait ? "fait · " + resumeDefi(fait) : "avec " + compagnonDuJour(jourDuDefi()).stages[0].name;
  b.querySelector("small").textContent = quoi;
  b.setAttribute("aria-label", "Défi du jour, " + quoi);
}
