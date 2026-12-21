// POST /api/signal : reçoit un signal anonyme du jeu (visite, partie lancée, Route finie, série
// infinie) et l'enregistre. Répond toujours 204, pour ne rien apprendre à qui sonde l'adresse.
import {getStore} from '@netlify/blobs';
import {enregistrer, lireSignal} from '../route1.mjs';

export default async (requete) => {
    if (requete.method === 'POST') {
        const champs = lireSignal(await requete.text(), requete.headers.get('user-agent') ?? '');
        if (champs) {
            await enregistrer(getStore('mesures'), champs);
        }
    }
    return new Response(null, {status: 204});
};

export const config = {path: '/api/signal'};
