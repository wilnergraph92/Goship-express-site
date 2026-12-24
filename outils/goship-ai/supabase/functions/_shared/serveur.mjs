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

import { consignerConsole, creerAssistant, entetesCors, roleDuJeton, TAILLE_MAX_CORPS } from './noyau.mjs';
import { STATUTS } from './erreurs.mjs';
import { message } from './langue.mjs';
import { creerTransport } from './transport.mjs';
import { modeleAbsent } from './modele.mjs';
import { modeleOllama, estAdresseLocale, delaiDepuisTexte } from './ollama.mjs';

function lire(env, nom) {
  return (typeof env === 'function' ? env(nom) : env?.[nom]) ?? '';
}

/** Une clé secrète rangée par erreur sous un nom public : sb_secret_…, ou un jeton d'un autre rôle que anon. */
function estSecrete(cle) {
  return /^sb_secret_/i.test(cle) || (/^[^.]+\.[^.]+\.[^.]+$/.test(cle) && roleDuJeton(cle) !== 'anon');
}

/** La clé publique du projet (jamais la clé de service) ; vide si aucune clé posée n'est publique. */
export function clePublique(env) {
  const candidates = [];
  const cles = lire(env, 'SUPABASE_PUBLISHABLE_KEYS');
  if (cles) {
    try { candidates.push(JSON.parse(cles)?.default); } catch { /* forme inattendue : on essaie les autres noms */ }
  }
  candidates.push(lire(env, 'SUPABASE_PUBLISHABLE_KEY'), lire(env, 'SUPABASE_ANON_KEY'));
  return candidates.find((c) => typeof c === 'string' && c && !estSecrete(c)) ?? '';
}

/** Le corps de la requête, lu au plus jusqu'à « max » octets ; null s'il est plus gros (le reste n'est pas lu). */
async function lireCorps(requete, max) {
  if (Number(requete.headers.get('content-length')) > max) return null;
  if (!requete.body) return '';
  const lecteur = requete.body.getReader();
  const decodeur = new TextDecoder();
  let total = 0;
  let texte = '';
  for (;;) {
    const { done, value } = await lecteur.read();
    if (done) return texte + decodeur.decode();
    total += value.byteLength;
    if (total > max) {
      lecteur.cancel().catch(() => {});
      return null;
    }
    texte += decodeur.decode(value, { stream: true });
  }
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
 * la même machine. Sans Ollama local, ou avec des identifiants dans l'adresse, rien ne change :
 * http://kong reste refusé par le transport.
 */
export function baseLocale(url, modele, chercher) {
  let adresse;
  try { adresse = new URL(url); } catch { return { url, fetch: chercher }; }
  const pileDocker = adresse.protocol === 'http:' && adresse.hostname === 'kong'
    && !adresse.username && !adresse.password;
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
                                    prefixe = '/rest/v1', consigner = consignerConsole }) {
  if (!modele) modele = modeleDepuisEnv(env, { fetch: chercher, consigner });
  const origines = lire(env, 'GOSHIP_AI_ORIGINES').split(',').map((o) => o.trim()).filter(Boolean);
  const base = baseLocale(lire(env, 'SUPABASE_URL'), modele, chercher);
  const traiter = creerAssistant({
    contexte,
    modele,
    origines,
    consigner,
    transportPour: ({ jeton, contexte: c, visiteur, adresse }) => creerTransport({
      url: base.url, cleApi: clePublique(env), jeton, contexte: c, visiteur, adresse,
      // Facultatif : sans lui, le canal part sans signature (la base ne l'exige que si son coffre a le secret)
      secretCanal: lire(env, 'GOSHIP_CANAL_VISITEUR_SECRET') || null,
      fetch: base.fetch, prefixe
    })
  });

  return async function gerer(requete) {
    const entetes = {};
    requete.headers.forEach((valeur, nom) => { entetes[nom.toLowerCase()] = valeur; });
    // Un refus d'avant le noyau : le code seul au journal, jamais le détail
    const refuser = (code, resultat = code) => {
      consigner({ evenement: 'refus', contexte, resultat });
      const texte = code === 'PAYLOAD_TOO_LARGE' ? 'INVALID_REQUEST' : code;
      return new Response(JSON.stringify({ erreur: { code, message: message(texte, 'fr') } }),
                          { status: STATUTS[code], headers: { ...entetesCors(entetes.origin, origines),
                                                              'Content-Type': 'application/json; charset=utf-8',
                                                              'Cache-Control': 'no-store' } });
    };
    let corps = null;
    if (requete.method === 'POST') {
      let texte;
      try { texte = await lireCorps(requete, TAILLE_MAX_CORPS); } catch { return refuser('INVALID_REQUEST', 'BODY_UNREADABLE'); }
      if (texte === null) return refuser('PAYLOAD_TOO_LARGE');
      try { corps = JSON.parse(texte); } catch { corps = undefined; }
    }
    try {
      const r = await traiter({ methode: requete.method, entetes, corps });
      return new Response(r.corps === null ? null : JSON.stringify(r.corps), { status: r.statut, headers: r.entetes });
    } catch {
      return refuser('INTERNAL_ERROR');
    }
  };
}
