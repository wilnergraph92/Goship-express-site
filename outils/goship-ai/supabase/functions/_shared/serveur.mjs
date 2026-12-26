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
// Essai comparatif A3 (autorisation du 25/12/2026, pile locale et données fictives seulement) :
//   GOSHIP_AI_FOURNISSEUR=anthropic|openai|gemini, GOSHIP_AI_MODELE (de la liste de l'essai,
//   hebergeur.mjs), GOSHIP_AI_CLE (la clé du fournisseur : jamais dans le dépôt, le chat ou un journal),
//   GOSHIP_AI_EFFORT (low par défaut, medium, high), GOSHIP_AI_DELAI (secondes, 10 à 120, 60 par défaut),
//   GOSHIP_AI_ESSAI_JETONS=1 (la réponse porte le modèle et les jetons comptés, pour le banc).
// Même règle qu'Ollama : avec un projet hébergé, refus (HOSTED_PROJECT_REFUSED) et modeleAbsent.
// Le répondeur sans IA (demande du propriétaire du 26/12/2026) : GOSHIP_AI_FOURNISSEUR=repondeur. Il répond
// avec le texte des fiches trouvées par la base, sans modèle ni réseau (repondeur.mjs).
// L'anti-robot du canal des visiteurs (décision du propriétaire du 26/12/2026) : GOSHIP_TURNSTILE_SECRET, la
// clé secrète du widget Cloudflare Turnstile, posée par le propriétaire dans les secrets de la fonction
// (jamais dans le dépôt, le chat ou un journal). Absente : l'anti-robot reste éteint (turnstile.mjs).

import { consignerConsole, creerAssistant, entetesCors, roleDuJeton, TAILLE_MAX_CORPS } from './noyau.mjs';
import { STATUTS } from './erreurs.mjs';
import { message } from './langue.mjs';
import { creerTransport } from './transport.mjs';
import { modeleAbsent } from './modele.mjs';
import { modeleRepondeur } from './repondeur.mjs';
import { modeleOllama, estAdresseLocale, delaiDepuisTexte } from './ollama.mjs';
import { modeleAnthropic } from './anthropic.mjs';
import { modeleOpenAI } from './openai.mjs';
import { modeleGemini } from './gemini.mjs';
import { ErreurAssistant } from './erreurs.mjs';
import { creerVerificateurTurnstile } from './turnstile.mjs';

// Les fournisseurs hébergés de l'essai A3 : pile locale seulement (voir modeleDepuisEnv)
const HEBERGES = Object.freeze({ anthropic: modeleAnthropic, openai: modeleOpenAI, gemini: modeleGemini });

/** Le délai d'un fournisseur hébergé lu dans GOSHIP_AI_DELAI : secondes entières, 10 à 120 ; vide, 60 s. */
export function delaiHebergeDepuisTexte(valeur) {
  const texte = String(valeur ?? '').trim();
  if (!texte) return 60000;
  const secondes = /^\d{1,3}$/.test(texte) ? Number(texte) : NaN;
  if (!(secondes >= 10 && secondes <= 120)) throw new ErreurAssistant('PROVIDER_TIMEOUT_INVALID', 'délai attendu en secondes, de 10 à 120');
  return secondes * 1000;
}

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
  // Le répondeur sans IA : aucun fournisseur, aucun réseau, aucun coût (repondeur.mjs). Il ne fait que choisir
  // parmi les fiches VERIFIED que la base rend à la session ; il n'est donc pas limité à la pile locale. Le
  // poser sur un projet hébergé reste une décision écrite du propriétaire (variable et déploiement).
  if (fournisseur === 'repondeur') return modeleRepondeur();
  if (Object.hasOwn(HEBERGES, fournisseur)) {
    // Essai A3 : jamais avec un projet hébergé (E, préproduction, production), quoi qu'on pose
    if (!estAdresseLocale(lire(env, 'SUPABASE_URL'))) {
      consigner({ evenement: 'configuration', resultat: 'HOSTED_PROJECT_REFUSED' });
      return modeleAbsent();
    }
    try {
      return HEBERGES[fournisseur]({ cle: lire(env, 'GOSHIP_AI_CLE'), modele: lire(env, 'GOSHIP_AI_MODELE').trim(),
                                     fetch: chercher, effort: lire(env, 'GOSHIP_AI_EFFORT').trim() || 'low',
                                     delaiMs: delaiHebergeDepuisTexte(lire(env, 'GOSHIP_AI_DELAI')) });
    } catch (e) {
      consigner({ evenement: 'configuration', resultat: typeof e?.code === 'string' ? e.code : 'INTERNAL_ERROR' });
      return modeleAbsent();
    }
  }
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
  // Les modèles de la pile locale seulement : Ollama, et ceux de l'essai A3 (pile_locale), que
  // modeleDepuisEnv ne crée que si SUPABASE_URL est locale
  const local = String(modele?.nom ?? '').startsWith('ollama:') || modele?.pile_locale === true;
  if (!pileDocker || !local) return { url, fetch: chercher };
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
                                    prefixe = '/rest/v1', consigner = consignerConsole, verifierRobot }) {
  if (!modele) modele = modeleDepuisEnv(env, { fetch: chercher, consigner });
  const origines = lire(env, 'GOSHIP_AI_ORIGINES').split(',').map((o) => o.trim()).filter(Boolean);
  const base = baseLocale(lire(env, 'SUPABASE_URL'), modele, chercher);
  // Le modèle et les jetons dans la réponse : essai A3 sur la pile locale seulement, sur demande
  const essai = lire(env, 'GOSHIP_AI_ESSAI_JETONS').trim() === '1' && estAdresseLocale(lire(env, 'SUPABASE_URL'));
  // L'anti-robot : l'assistant des clients seulement (l'équipe n'a pas de canal sans compte)
  if (verifierRobot === undefined) {
    verifierRobot = contexte === 'client'
      ? creerVerificateurTurnstile({ secret: lire(env, 'GOSHIP_TURNSTILE_SECRET'), fetch: chercher })
      : null;
  }
  const traiter = creerAssistant({
    contexte,
    modele,
    origines,
    consigner,
    essai,
    verifierRobot,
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
