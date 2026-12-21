// /api/classement : GET renvoie les 10 premiers de chaque tableau ; POST ajoute un score, après
// contrôle de vraisemblance (initiales de 3 lettres, nombres bornés). Le jeu tourne dans le
// navigateur : ces contrôles arrêtent la triche facile, pas une triche déterminée.
import {getStore} from '@netlify/blobs';
import {ajouterScore, classement, lireScore} from '../route1.mjs';

export default async (requete) => {
    const store = getStore('classement');
    if (requete.method === 'POST') {
        const score = lireScore(await requete.text());
        if (!score) {
            return new Response('Score refusé', {status: 400});
        }
        await ajouterScore(store, score);
    }
    return Response.json(await classement(store), {headers: {'Cache-Control': 'no-store'}});
};

export const config = {path: '/api/classement'};
