// Route 1 en ligne : mesure anonyme et classement. Logique commune aux fonctions Netlify, sans
// dépendance, testable avec un faux stockage (route-1-src/tests/en-ligne.test.js).
//
// Mesures : une clé vide par signal dans Netlify Blobs, « jour/type/champs…/horodatage-aléa ».
// Toute l'information est dans la clé : un listage suffit pour tout compter, et deux signaux
// simultanés n'écrivent jamais au même endroit. Ni IP, ni navigateur, ni cookie.
//
// Classement : une clé vide par score, construite pour que l'ordre alphabétique soit l'ordre du
// classement. Aucun texte libre : 3 lettres majuscules et des nombres bornés.

// Lignées, dans l'ordre de LINES (scripts/data.js) : le jeu envoie leur rang, le résumé leur nom.
// Un test vérifie que les deux listes restent identiques.
export const LIGNEES = ['Son', 'Eau', 'Plante', 'Électrik', 'Roche', 'Spectre', 'Glace', 'Dragon', 'Poison'];
export const SOURCES = ['direct', 'interne', 'github', 'recherche', 'autre'];
export const MODES = ['route', 'infini'];
export const ISSUES = ['gagnee', 'perdue'];

// 25 mois au plus, comme le demande la CNIL pour une mesure d'audience exemptée de consentement.
const CONSERVATION_JOURS = 760;
// Places gardées par tableau : au-delà, les moins bons scores sont supprimés.
export const PLACES = 100;
// Vraisemblance : une Route ne se franchit pas en moins d'une minute et demie.
const ROUTE_MIN_MS = 90_000;
const SEMAINE_MS = 7 * 86_400_000;

const ROBOT = /bot|crawl|spider|slurp|preview|headless|lighthouse|facebookexternalhit|curl|wget|python/i;

const entier = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;
const lignee = v => entier(v, 0, LIGNEES.length - 1);
const equipe = v => Array.isArray(v) && v.length >= 1 && v.length <= 6 && v.every(lignee);
const alea = maintenant => maintenant.getTime() + '-' + Math.random().toString(36).slice(2, 8);
const jourDe = d => d.toISOString().slice(0, 10);
// Défi du jour : la veille est encore acceptée, pour une partie commencée avant minuit (UTC).
const jourValide = (jour, maintenant) => jour === jourDe(maintenant) || jour === jourDe(new Date(maintenant.getTime() - 86_400_000));

function json(texte) {
    if (typeof texte !== 'string' || texte.length > 600) {
        return null;
    }
    try {
        return JSON.parse(texte);
    } catch {
        return null;
    }
}

/**
 * Valide un signal envoyé par le jeu et le traduit en champs de clé. Toute valeur hors liste ou
 * hors bornes est refusée : rien de libre ne finit dans le stockage.
 * @returns {string[]|null} les champs après le jour, ou null
 */
export function lireSignal(texte, userAgent = '') {
    if (ROBOT.test(userAgent)) {
        return null;
    }
    const s = json(texte);
    switch (s?.type) {
        case 'visite':
            return SOURCES.includes(s.source) ? ['visite', s.source] : null;
        case 'partie':
            return MODES.includes(s.mode) && lignee(s.depart) ? ['partie', s.mode, String(s.depart)] : null;
        case 'route': {
            // Longueur de la Route (vague 2) : 10 par défaut, pour les versions d'avant ; elle
            // borne la rangée et n'est ajoutée à la clé que si elle diffère de 10.
            const L = s.longueur ?? 10;
            return ISSUES.includes(s.issue) && entier(L, 10, 20) && entier(s.rangee, 0, L) && entier(s.palier, 0, 50)
                && lignee(s.gardien) && equipe(s.equipe)
                ? ['route', s.issue, String(s.rangee), String(s.palier), String(s.gardien), s.equipe.join('+'),
                    ...(L !== 10 ? [String(L)] : [])]
                : null;
        }
        case 'infini':
            return entier(s.serie, 0, 9999) && equipe(s.equipe)
                ? ['infini', String(s.serie), s.equipe.join('+')]
                : null;
        default:
            return null;
    }
}

/** Enregistre un signal validé. */
export async function enregistrer(store, champs, maintenant = new Date()) {
    await store.set([jourDe(maintenant), ...champs, alea(maintenant)].join('/'), '');
}

/**
 * Résume les mesures : visites, parties, Routes et séries infinies, par lignée. Supprime au
 * passage ce qui dépasse la durée de conservation.
 */
export async function resumer(store, maintenant = new Date()) {
    const limite = jourDe(new Date(maintenant.getTime() - CONSERVATION_JOURS * 86_400_000));
    const r = {
        visites: {total: 0, parJour: {}, parSource: {}},
        parties: {route: 0, infini: 0, departs: {}},
        routes: {gagnees: 0, perdues: 0, rangeeDeDefaite: {}, gardiens: {}, equipesGagnantes: {}, paliers: {}},
        infini: {parties: 0, serieMax: 0, serieMoyenne: 0, equipes: {}},
    };
    const plus = (groupe, cle) => {
        groupe[cle] = (groupe[cle] ?? 0) + 1;
    };
    const noms = liste => liste.split('+').map(i => LIGNEES[i] ?? '?');
    let sommeSeries = 0;
    const {blobs} = await store.list();
    for (const {key} of blobs) {
        const [jour, type, ...c] = key.split('/');
        if (jour < limite) {
            await store.delete(key);
            continue;
        }
        if (type === 'visite') {
            r.visites.total++;
            plus(r.visites.parJour, jour);
            plus(r.visites.parSource, c[0]);
        } else if (type === 'partie') {
            r.parties[c[0]]++;
            plus(r.parties.departs, LIGNEES[c[1]] ?? '?');
        } else if (type === 'route') {
            // Les clés d'avant n'ont pas de longueur : après l'équipe vient le suffixe « date-hasard ».
            const [issue, rangee, palier, gardien, eq, suite] = c;
            const longueur = /^\d+$/.test(suite ?? '') ? suite : '10';
            const g = (r.routes.gardiens[LIGNEES[gardien] ?? '?'] ??= {gagnees: 0, perdues: 0});
            if (issue === 'gagnee') {
                r.routes.gagnees++;
                g.gagnees++;
                plus(r.routes.paliers, palier);
                noms(eq).forEach(n => plus(r.routes.equipesGagnantes, n));
            } else {
                r.routes.perdues++;
                plus(r.routes.rangeeDeDefaite, rangee);
                if (rangee === longueur) {
                    g.perdues++;
                }
            }
        } else if (type === 'infini') {
            const serie = Number(c[0]);
            r.infini.parties++;
            sommeSeries += serie;
            r.infini.serieMax = Math.max(r.infini.serieMax, serie);
            noms(c[1]).forEach(n => plus(r.infini.equipes, n));
        }
    }
    r.infini.serieMoyenne = r.infini.parties ? Math.round(sommeSeries / r.infini.parties * 10) / 10 : 0;
    return r;
}

/**
 * Valide un score envoyé par le jeu : initiales de 3 lettres et nombres vraisemblables.
 * @returns {{tableau: string, nom: string, routes?: number, temps?: number, serie?: number}|null}
 */
export function lireScore(texte, maintenant = new Date()) {
    const s = json(texte);
    if (!s || !/^[A-Z]{3}$/.test(s.nom ?? '')) {
        return null;
    }
    if (s.tableau === 'routes' && entier(s.routes, 1, 50) && entier(s.temps, s.routes * ROUTE_MIN_MS, SEMAINE_MS)) {
        return {tableau: 'routes', nom: s.nom, routes: s.routes, temps: s.temps};
    }
    // Une partie infinie porte un identifiant (B9) : reprise au campement, elle garde une seule
    // ligne, sa meilleure série.
    if (s.tableau === 'infini' && entier(s.serie, 1, 9999) && (s.partie === undefined || /^[a-z0-9]{4,16}$/.test(s.partie))) {
        return {tableau: 'infini', nom: s.nom, serie: s.serie, ...(s.partie ? {partie: s.partie} : {})};
    }
    // Défi du jour (D50) : gagné (rangée 10, temps vraisemblable) ou rangée atteinte.
    if (s.tableau === 'quotidien' && typeof s.jour === 'string' && jourValide(s.jour, maintenant)
        && entier(s.gagne, 0, 1) && entier(s.rangee, 0, 10) && (!s.gagne || s.rangee === 10)
        && entier(s.temps, s.gagne ? ROUTE_MIN_MS : 0, 86_400_000)) {
        return {tableau: 'quotidien', nom: s.nom, jour: s.jour, gagne: s.gagne, rangee: s.rangee, temps: s.temps};
    }
    return null;
}

// Clé de classement : le meilleur score a la plus petite clé (compléments à zéro en tête).
const zeros = (n, l) => String(n).padStart(l, '0');
function cleScore(s, maintenant) {
    if (s.tableau === 'quotidien') {
        return ['quotidien', s.jour, 1 - s.gagne, zeros(10 - s.rangee, 2), zeros(s.temps, 9), s.nom, alea(maintenant)].join('/');
    }
    return s.tableau === 'routes'
        ? ['routes', zeros(99 - s.routes, 2), zeros(s.temps, 9), s.nom, alea(maintenant)].join('/')
        : ['infini', zeros(9999 - s.serie, 4), s.nom, s.partie ? maintenant.getTime() + '-' + s.partie : alea(maintenant)].join('/');
}
function lireCle(key) {
    const c = key.split('/');
    if (c[0] === 'quotidien') {
        return {nom: c[5], jour: c[1], gagne: 1 - Number(c[2]), rangee: 10 - Number(c[3]), temps: Number(c[4]), date: Number(c[6].split('-')[0])};
    }
    return c[0] === 'routes'
        ? {nom: c[3], routes: 99 - Number(c[1]), temps: Number(c[2]), date: Number(c[4].split('-')[0])}
        : {nom: c[2], serie: 9999 - Number(c[1]), date: Number(c[3].split('-')[0])};
}

/** Lit un tableau, trié du meilleur au moins bon. */
async function tableau(store, nom) {
    const {blobs} = await store.list({prefix: nom + '/'});
    return blobs.map(b => b.key).sort();
}

/** Ajoute un score validé, puis ne garde que les PLACES meilleurs du tableau. */
export async function ajouterScore(store, score, maintenant = new Date()) {
    const cle = cleScore(score, maintenant);
    // Même partie infinie : la meilleure série reste seule (la plus petite clé est la meilleure).
    if (score.partie) {
        const memes = (await tableau(store, 'infini')).filter(k => k.endsWith('-' + score.partie));
        if (memes.some(k => k <= cle)) {
            return;
        }
        for (const k of memes) {
            await store.delete(k);
        }
    }
    await store.set(cle, '');
    // Le défi du jour garde ses places jour par jour.
    const cles = await tableau(store, score.tableau === 'quotidien' ? 'quotidien/' + score.jour : score.tableau);
    for (const cle of cles.slice(PLACES)) {
        await store.delete(cle);
    }
}

/** Les 10 premiers de chaque tableau ; pour le défi, ceux du jour. */
export async function classement(store, maintenant = new Date()) {
    const out = {};
    for (const nom of ['routes', 'infini']) {
        out[nom] = (await tableau(store, nom)).slice(0, 10).map(lireCle);
    }
    out.quotidien = (await tableau(store, 'quotidien/' + jourDe(maintenant))).slice(0, 10).map(lireCle);
    return out;
}
