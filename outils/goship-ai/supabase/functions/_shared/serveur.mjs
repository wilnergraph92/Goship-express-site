// GoShip AI — l'adaptateur HTTP des fonctions Edge (Request → noyau → Response).
//
// Lit la configuration dans l'environnement de la fonction, jamais ailleurs :
//   SUPABASE_URL, et la clé publique du projet (SUPABASE_PUBLISHABLE_KEYS,
//   SUPABASE_PUBLISHABLE_KEY ou SUPABASE_ANON_KEY) : fournies par Supabase ;
//   GOSHIP_AI_ORIGINES : origines autorisées, séparées par des virgules.
// Aucune clé de service n'est lue, même si elle est présente dans
// l'environnement (SUPABASE_SERVICE_ROLE_KEY) : le banc le vérifie.
// Aucun fournisseur d'IA n'est branché en Phase 1 : le modèle est modeleAbsent.

import { creerAssistant, entetesCors, TAILLE_MAX_CORPS } from './noyau.mjs';
import { message } from './langue.mjs';
import { creerTransport } from './transport.mjs';
import { modeleAbsent } from './modele.mjs';

function lire(env, nom) {
  return (typeof env === 'function' ? env(nom) : env?.[nom]) ?? '';
}

/** La clé publique du projet (jamais la clé de service). */
export function clePublique(env) {
  const cles = lire(env, 'SUPABASE_PUBLISHABLE_KEYS');
  if (cles) {
    try {
      const objet = JSON.parse(cles);
      if (objet && typeof objet.default === 'string') return objet.default;
    } catch { /* forme inattendue : on essaie les autres noms */ }
  }
  return lire(env, 'SUPABASE_PUBLISHABLE_KEY') || lire(env, 'SUPABASE_ANON_KEY');
}

/**
 * Le gestionnaire d'une fonction Edge.
 * @param {{ contexte: 'client'|'equipe', env: object|function, modele?: object, fetch?: function,
 *           prefixe?: string, consigner?: function }} o
 */
export function creerGestionnaire({ contexte, env, modele = modeleAbsent(), fetch: chercher = globalThis.fetch,
                                    prefixe = '/rest/v1', consigner }) {
  const origines = lire(env, 'GOSHIP_AI_ORIGINES').split(',').map((o) => o.trim()).filter(Boolean);
  const traiter = creerAssistant({
    contexte,
    modele,
    origines,
    ...(consigner ? { consigner } : {}),
    transportPour: ({ jeton, contexte: c, visiteur, adresse }) => creerTransport({
      url: lire(env, 'SUPABASE_URL'), cleApi: clePublique(env), jeton, contexte: c, visiteur, adresse,
      fetch: chercher, prefixe
    })
  });

  return async function gerer(requete) {
    const entetes = {};
    requete.headers.forEach((valeur, nom) => { entetes[nom.toLowerCase()] = valeur; });
    let corps = null;
    if (requete.method === 'POST') {
      const texte = await requete.text();
      if (texte.length > TAILLE_MAX_CORPS) {
        return new Response(JSON.stringify({ erreur: { code: 'PAYLOAD_TOO_LARGE', message: message('INVALID_REQUEST', 'fr') } }),
                            { status: 413, headers: { ...entetesCors(entetes.origin, origines),
                                                      'Content-Type': 'application/json; charset=utf-8' } });
      }
      try { corps = JSON.parse(texte); } catch { corps = undefined; }
    }
    const r = await traiter({ methode: requete.method, entetes, corps });
    return new Response(r.corps === null ? null : JSON.stringify(r.corps), { status: r.statut, headers: r.entetes });
  };
}
