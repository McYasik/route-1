// GET /api/stats : le résumé des mesures, réservé au propriétaire. Le jeton est la variable
// d'environnement STATS_TOKEN, définie dans l'interface Netlify, jamais dans le dépôt.
import {getStore} from '@netlify/blobs';
import {timingSafeEqual} from 'node:crypto';
import {resumer} from '../route1.mjs';

// Comparaison à temps constant : la durée de la réponse ne trahit pas le jeton.
function jetonValide(recu, attendu) {
    const a = Buffer.from(recu ?? '');
    const b = Buffer.from(attendu ?? '');
    return Boolean(attendu) && a.length === b.length && timingSafeEqual(a, b);
}

export default async (requete) => {
    const recu = (requete.headers.get('authorization') ?? '').replace(/^Bearer /, '');
    if (!jetonValide(recu, Netlify.env.get('STATS_TOKEN'))) {
        return new Response('Non autorisé', {status: 401});
    }
    return Response.json(await resumer(getStore('mesures')), {headers: {'Cache-Control': 'no-store'}});
};

export const config = {path: '/api/stats'};
