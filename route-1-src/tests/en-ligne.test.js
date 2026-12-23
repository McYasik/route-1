// Fonctions en ligne (D41) : validation des signaux et des scores, résumé des mesures, ordre et
// taille du classement. Tourne sur un faux stockage, sans Netlify.
const path = require("node:path");
const {pathToFileURL} = require("node:url");
const {test, assert} = require("./outils.js");
const {charger} = require("./banc.js");

const module_ = import(pathToFileURL(path.join(__dirname, "../../netlify/route1.mjs")).href);

// Faux Netlify Blobs : set, delete, list({prefix}).
function faux(){
  const m = new Map();
  return {m, async set(k, v){ m.set(k, v); }, async delete(k){ m.delete(k); },
    async list({prefix = ""} = {}){ return {blobs: [...m.keys()].filter(k => k.startsWith(prefix)).map(key => ({key}))}; }};
}

test("la liste des lignées du serveur suit LINES", async () => {
  const {LIGNEES} = await module_;
  const g = charger();
  assert.equal(JSON.stringify(LIGNEES), g.js("JSON.stringify(LINES.map(l => l.type))"));
});

test("signaux : seules les valeurs prévues passent", async () => {
  const {lireSignal} = await module_;
  assert.deepEqual(lireSignal('{"type":"visite","source":"github"}'), ["visite", "github"]);
  assert.deepEqual(lireSignal('{"type":"partie","mode":"route","depart":2}'), ["partie", "route", "2"]);
  assert.deepEqual(lireSignal('{"type":"route","issue":"perdue","rangee":4,"palier":0,"gardien":7,"equipe":[1,3]}'),
    ["route", "perdue", "4", "0", "7", "1+3"]);
  for(const s of ['{"type":"visite","source":"<script>"}', '{"type":"partie","mode":"route","depart":9}',
    '{"type":"route","issue":"gagnee","rangee":11,"palier":0,"gardien":0,"equipe":[0]}',
    '{"type":"infini","serie":3,"equipe":[]}', '{"type":"autre"}', "pas du json", "x".repeat(700)]){
    assert.equal(lireSignal(s), null, s.slice(0, 40));
  }
  assert.equal(lireSignal('{"type":"visite","source":"direct"}', "Googlebot/2.1"), null);
});

test("résumé : visites, départs, défaites par rangée, gardiens, séries", async () => {
  const {lireSignal, enregistrer, resumer} = await module_;
  const s = faux(), jour = new Date("2026-12-21T10:00:00Z");
  for(const t of ['{"type":"visite","source":"direct"}', '{"type":"visite","source":"github"}',
    '{"type":"partie","mode":"route","depart":0}', '{"type":"partie","mode":"infini","depart":1}',
    '{"type":"route","issue":"perdue","rangee":2,"palier":0,"gardien":7,"equipe":[0]}',
    '{"type":"route","issue":"perdue","rangee":10,"palier":0,"gardien":7,"equipe":[0,2]}',
    '{"type":"route","issue":"gagnee","rangee":10,"palier":1,"gardien":7,"equipe":[0,2]}',
    '{"type":"infini","serie":4,"equipe":[1]}', '{"type":"infini","serie":10,"equipe":[1,6]}']){
    await enregistrer(s, lireSignal(t), jour);
  }
  await s.set("2020-01-01/visite/direct/1-a", "");   // trop vieux : supprimé au résumé
  const r = await resumer(s, jour);
  assert.equal(r.visites.total, 2);
  assert.deepEqual(r.parties.departs, {Son: 1, Eau: 1});
  assert.deepEqual(r.routes.rangeeDeDefaite, {2: 1, 10: 1});
  assert.deepEqual(r.routes.gardiens.Dragon, {gagnees: 1, perdues: 1});
  assert.deepEqual(r.routes.equipesGagnantes, {Son: 1, Plante: 1});
  assert.equal(r.infini.serieMax, 10);
  assert.equal(r.infini.serieMoyenne, 7);
  assert.ok(!s.m.has("2020-01-01/visite/direct/1-a"));
});

test("scores : initiales de 3 lettres et nombres vraisemblables", async () => {
  const {lireScore} = await module_;
  assert.deepEqual(lireScore('{"tableau":"routes","nom":"YAS","routes":1,"temps":600000}'),
    {tableau: "routes", nom: "YAS", routes: 1, temps: 600000});
  assert.deepEqual(lireScore('{"tableau":"infini","nom":"ABC","serie":12}'), {tableau: "infini", nom: "ABC", serie: 12});
  for(const s of ['{"tableau":"routes","nom":"yas","routes":1,"temps":600000}', '{"tableau":"routes","nom":"YASS","routes":1,"temps":600000}',
    '{"tableau":"routes","nom":"YAS","routes":3,"temps":60000}', '{"tableau":"infini","nom":"YAS","serie":0}',
    '{"tableau":"infini","nom":"YAS","serie":1.5}', '{"tableau":"autre","nom":"YAS","serie":3}']){
    assert.equal(lireScore(s), null, s);
  }
});

test("défi du jour : jour courant ou veille, gagné à la rangée 10, classement du jour seulement", async () => {
  const {lireScore, ajouterScore, classement} = await module_;
  const m = new Date("2026-12-22T10:00:00Z");
  const d = (o) => JSON.stringify({tableau: "quotidien", nom: "YAS", jour: "2026-12-22", gagne: 1, rangee: 10, temps: 600000, ...o});
  assert.deepEqual(lireScore(d({}), m), {tableau: "quotidien", nom: "YAS", jour: "2026-12-22", gagne: 1, rangee: 10, temps: 600000});
  assert.ok(lireScore(d({jour: "2026-12-21"}), m));
  assert.ok(lireScore(d({gagne: 0, rangee: 4, temps: 30000}), m));
  for(const o of [{jour: "2026-12-20"}, {gagne: 1, rangee: 7}, {temps: 30000}, {rangee: 11}, {gagne: 2}]){
    assert.equal(lireScore(d(o), m), null, JSON.stringify(o));
  }
  const s = faux();
  await ajouterScore(s, {tableau: "quotidien", nom: "AAA", jour: "2026-12-22", gagne: 0, rangee: 6, temps: 400000}, m);
  await ajouterScore(s, {tableau: "quotidien", nom: "BBB", jour: "2026-12-22", gagne: 1, rangee: 10, temps: 900000}, m);
  await ajouterScore(s, {tableau: "quotidien", nom: "CCC", jour: "2026-12-21", gagne: 1, rangee: 10, temps: 200000}, m);
  const c = await classement(s, m);
  assert.deepEqual(c.quotidien.map(e => e.nom), ["BBB", "AAA"]);
  assert.equal(c.quotidien[1].rangee, 6);
});

test("classement : ordre du meilleur au moins bon, 10 affichés, places limitées", async () => {
  const {ajouterScore, classement, PLACES} = await module_;
  const s = faux();
  await ajouterScore(s, {tableau: "routes", nom: "LEN", routes: 1, temps: 900000});
  await ajouterScore(s, {tableau: "routes", nom: "VIT", routes: 1, temps: 300000});
  await ajouterScore(s, {tableau: "routes", nom: "LOI", routes: 3, temps: 9000000});
  for(let i = 1; i <= PLACES + 5; i++) await ajouterScore(s, {tableau: "infini", nom: "AAA", serie: i});
  const c = await classement(s);
  assert.deepEqual(c.routes.map(e => e.nom), ["LOI", "VIT", "LEN"]);
  assert.equal(c.routes[1].temps, 300000);
  assert.equal(c.infini.length, 10);
  assert.equal(c.infini[0].serie, PLACES + 5);
  assert.equal([...s.m.keys()].filter(k => k.startsWith("infini/")).length, PLACES);
});

test("B9 : une partie infinie n'a qu'une ligne en ligne, sa meilleure série", async () => {
  const {lireScore, ajouterScore, classement} = await module_;
  const s = faux(), t = new Date("2026-12-22T10:00:00Z");
  const envoi = (serie, partie) => lireScore(JSON.stringify({tableau: "infini", nom: "MAX", serie, partie}), t);
  assert.equal(envoi(9, "p1abc9").partie, "p1abc9");
  assert.equal(lireScore('{"tableau":"infini","nom":"MAX","serie":9,"partie":"<x>"}', t), null);
  for(const [serie, partie] of [[9, "p1abc9"], [7, "p1abc9"], [12, "p1abc9"], [5, "autre1"]]) await ajouterScore(s, envoi(serie, partie), t);
  const c = await classement(s, t);
  assert.deepEqual(c.infini.map(e => e.serie), [12, 5]);
});

// Vague 2, Q4 : une Route peut faire 15 rangées. Le signal porte sa longueur (10 par défaut, pour
// les versions d'avant) ; une défaite au pied du gardien se compte sur la bonne rangée.
test("signaux de Route longue : longueur 10 à 20, rangée bornée par la longueur", async () => {
  const {lireSignal, enregistrer, resumer} = await module_;
  assert.deepEqual(lireSignal('{"type":"route","issue":"perdue","rangee":14,"palier":0,"gardien":7,"equipe":[1],"longueur":15}'),
    ["route", "perdue", "14", "0", "7", "1", "15"]);
  for(const t of ['{"type":"route","issue":"perdue","rangee":16,"palier":0,"gardien":7,"equipe":[1],"longueur":15}',
    '{"type":"route","issue":"perdue","rangee":4,"palier":0,"gardien":7,"equipe":[1],"longueur":30}',
    '{"type":"route","issue":"perdue","rangee":12,"palier":0,"gardien":7,"equipe":[1]}']){
    assert.equal(lireSignal(t), null, t.slice(40, 90));
  }
  const s = faux(), jour = new Date("2026-12-23T10:00:00Z");
  await enregistrer(s, lireSignal('{"type":"route","issue":"perdue","rangee":15,"palier":0,"gardien":7,"equipe":[0],"longueur":15}'), jour);
  await enregistrer(s, lireSignal('{"type":"route","issue":"perdue","rangee":10,"palier":0,"gardien":7,"equipe":[0],"longueur":15}'), jour);
  const r = await resumer(s, jour);
  assert.deepEqual(r.routes.gardiens.Dragon, {gagnees: 0, perdues: 1}, "seule la défaite à la rangée 15 est au gardien");
});
