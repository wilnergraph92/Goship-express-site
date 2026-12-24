// GoShip AI — l'adaptateur HTTP des fonctions Edge (Request → noyau → Response).
//
// Lit la configuration dans l'environnement de la fonction, jamais ailleurs :
//   SUPABASE_URL, et la clé publique du projet (SUPABASE_PUBLISHABLE_KEYS,
//   SUPABASE_PUBLISHABLE_KEY ou SUPABASE_ANON_KEY) : fournies par Supabase ;
//   GOSHIP_AI_ORIGINES : origines autorisées, séparées par des virgules.
// Aucune clé de service n'est lue, même si elle est présente dans
// l'environnement (SUPABASE_SERVICE_ROLE_KEY) : le banc le vérifie.
// Aucun fournisseur d'IA en ligne n'est branché : le modèle est modeleAbsent. Une seule exception,
// pour l'ordinateur du propriétaire (autorisation du 23/12/2026) : un modèle Ollama LOCAL, posé par
//   GOSHIP_AI_FOURNISSEUR=ollama, GOSHIP_AI_OLLAMA_MODELE (obligatoire), GOSHIP_AI_OLLAMA_URL
//   (facultative, http://localhost:11434 par défaut, machine locale seulement), GOSHIP_AI_OLLAMA_DELAI
//   (facultative : secondes d'attente d'une réponse, 10 à 600, 120 par défaut),
// et seulement si SUPABASE_URL est elle aussi locale (pile `supabase start`). Avec un projet hébergé
// (projet d'essai, préproduction, production), ces variables sont ignorées et le journal le dit.

import { creerAssistant, entetesCors, TAILLE_MAX_CORPS } from './noyau.mjs';
import { message } from './langue.mjs';
import { creerTransport } from './transport.mjs';
import { modeleAbsent } from './modele.mjs';
import { modeleOllama, estAdresseLocale, delaiDepuisTexte } from './ollama.mjs';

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
 * Le modèle choisi par l'environnement : modeleAbsent, sauf Ollama local avec une pile locale.
 * Une configuration refusée ne fait jamais tomber la fonction : elle garde modeleAbsent et le journal
 * dit pourquoi (code seulement).
 */
export function modeleDepuisEnv(env, { fetch: chercher = globalThis.fetch, consigner = () => {} } = {}) {
  const fournisseur = lire(env, 'GOSHIP_AI_FOURNISSEUR').trim().toLowerCase();
  if (!fournisseur) return modeleAbsent();
  if (fournisseur !== 'ollama') {
    consigner({ evenement: 'configuration', resultat: 'PROVIDER_REFUSED' });
    return modeleAbsent();
  }
  if (!estAdresseLocale(lire(env, 'SUPABASE_URL'))) {
    consigner({ evenement: 'configuration', resultat: 'OLLAMA_HOSTED_PROJECT_REFUSED' });
    return modeleAbsent();
  }
  try {
    return modeleOllama({ adresse: lire(env, 'GOSHIP_AI_OLLAMA_URL') || undefined,
                          modele: lire(env, 'GOSHIP_AI_OLLAMA_MODELE'), fetch: chercher,
                          delaiMs: delaiDepuisTexte(lire(env, 'GOSHIP_AI_OLLAMA_DELAI')) });
  } catch (e) {
    consigner({ evenement: 'configuration', resultat: typeof e?.code === 'string' ? e.code : 'INTERNAL_ERROR' });
    return modeleAbsent();
  }
}

/**
 * La base vue depuis la pile locale. Dans Docker, `supabase start` donne http://kong:8000 comme
 * SUPABASE_URL ; le transport n'accepte http que pour localhost. Quand (et seulement quand) le modèle
 * est Ollama local, on lui présente donc localhost et l'appel repart vers kong, la même passerelle sur
 * la même machine. Sans Ollama local, rien ne change : http://kong reste refusé par le transport.
 */
export function baseLocale(url, modele, chercher) {
  let adresse;
  try { adresse = new URL(url); } catch { return { url, fetch: chercher }; }
  const pileDocker = adresse.protocol === 'http:' && adresse.hostname === 'kong';
  if (!pileDocker || !String(modele?.nom ?? '').startsWith('ollama:')) return { url, fetch: chercher };
  const origineKong = adresse.origin;
  adresse.hostname = 'localhost';
  const origineVue = adresse.origin;
  return { url: adresse.toString(),
           fetch: (cible, options) => chercher(String(cible).replace(origineVue, origineKong), options) };
}

/**
 * Le gestionnaire d'une fonction Edge.
 * @param {{ contexte: 'client'|'equipe', env: object|function, modele?: object, fetch?: function,
 *           prefixe?: string, consigner?: function }} o
 */
export function creerGestionnaire({ contexte, env, modele, fetch: chercher = globalThis.fetch,
                                    prefixe = '/rest/v1', consigner }) {
  if (!modele) modele = modeleDepuisEnv(env, { fetch: chercher, ...(consigner ? { consigner } : {}) });
  const origines = lire(env, 'GOSHIP_AI_ORIGINES').split(',').map((o) => o.trim()).filter(Boolean);
  const base = baseLocale(lire(env, 'SUPABASE_URL'), modele, chercher);
  const traiter = creerAssistant({
    contexte,
    modele,
    origines,
    ...(consigner ? { consigner } : {}),
    transportPour: ({ jeton, contexte: c, visiteur, adresse }) => creerTransport({
      url: base.url, cleApi: clePublique(env), jeton, contexte: c, visiteur, adresse,
      fetch: base.fetch, prefixe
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
