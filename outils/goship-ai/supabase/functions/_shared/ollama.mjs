// GoShip AI — l'adaptateur d'un modèle Ollama LOCAL (autorisation du propriétaire du 23/12/2026 :
// « l'adaptateur Ollama en local »).
//
// Ollama fait tourner un modèle ouvert (par exemple Qwen) sur l'ordinateur du propriétaire. Cet
// adaptateur traduit l'interface du noyau (modele.mjs : repondre({ systeme, messages, outils, langue })
// → { texte } ou { appels }) vers l'API /api/chat d'Ollama, et rien de plus.
//
// Garde-fous, tous vérifiés par le banc (essai-goship-ai-ollama.mjs) :
//   - LOCAL SEULEMENT : l'adresse d'Ollama doit désigner la machine elle-même (localhost, 127.0.0.1,
//     ::1, ou host.docker.internal pour la pile locale de Supabase dans Docker). Toute autre adresse est
//     refusée à la création, avant le moindre appel. Un modèle nommé « …cloud » est refusé aussi : Ollama le
//     ferait tourner en ligne. Un tel modèle recopié sous un autre nom ne se voit pas ici : couper aussi les
//     fonctions en ligne dans Ollama (GOSHIP-AI-OLLAMA-LOCAL.md) ;
//   - JAMAIS AVEC UN PROJET HÉBERGÉ : serveur.mjs ne le branche que si SUPABASE_URL est elle aussi
//     locale (pile `supabase start`) ; une fonction Edge du projet d'essai, de la préproduction ou de la
//     production garde modeleAbsent, même si quelqu'un pose les variables ;
//   - le modèle ne reçoit que ce que le noyau lui donne (consignes, historique, outils de SON contexte,
//     résultats des outils) ; l'adaptateur n'ajoute ni jeton, ni clé, ni donnée ;
//   - toute panne (Ollama arrêté, délai dépassé, réponse illisible ou trop grande) devient
//     MODEL_UNAVAILABLE, sans recopier la réponse d'Ollama dans l'erreur ;
//   - les appels d'outils proposés par le modèle repassent par le noyau, qui les revérifie (catalogue
//     fermé, schéma strict, permissions dans la base) : un modèle local n'a pas plus de droits qu'un autre.

import { ErreurAssistant } from './erreurs.mjs';

/** Les noms d'hôte qui désignent la machine elle-même. */
export const HOTES_LOCAUX = Object.freeze(['localhost', '127.0.0.1', '::1', 'host.docker.internal']);
export const ADRESSE_PAR_DEFAUT = 'http://localhost:11434';
const MODELE_VALIDE = /^[A-Za-z0-9][A-Za-z0-9._:\/-]{0,99}$/;
// Un modèle « cloud » (gpt-oss:120b-cloud, glm-4.6:cloud) : Ollama l'accepte sur localhost mais envoie tout en ligne
const MODELE_EN_LIGNE = /[:-]cloud$/i;
const TAILLE_MAX_REPONSE = 1024 * 1024;
const DELAI_PAR_DEFAUT_MS = 120000;
// La mémoire de contexte demandée à Ollama, en jetons. Sans elle, Ollama prend 4096 sur un Mac modeste et COUPE en
// silence une demande plus longue : les consignes ou la question peuvent disparaître (constaté le 24/12/2026).
export const CONTEXTE_JETONS = 8192;
// Bornes du délai d'une réponse d'Ollama, en secondes : un Mac sans carte graphique utilisable peut
// dépasser 120 s (essais réels du 23/12/2026) ; au-delà de 10 minutes, mieux vaut un modèle plus petit.
export const DELAI_MIN_S = 10;
export const DELAI_MAX_S = 600;

function hoteDe(url) {
  return url.hostname.replace(/^\[|\]$/g, '').toLowerCase();
}

/**
 * Vérifie et normalise l'adresse d'Ollama : http(s), machine locale, sans identifiants, sans chemin,
 * sans paramètres. Lève OLLAMA_NOT_LOCAL sinon (une erreur de configuration, jamais montrée au client).
 */
export function adresseLocale(texte) {
  let url;
  try {
    url = new URL(String(texte ?? '').trim());
  } catch {
    throw new ErreurAssistant('OLLAMA_NOT_LOCAL', 'adresse d\'Ollama illisible');
  }
  if (!['http:', 'https:'].includes(url.protocol)) throw new ErreurAssistant('OLLAMA_NOT_LOCAL', 'protocole refusé');
  if (url.username || url.password) throw new ErreurAssistant('OLLAMA_NOT_LOCAL', 'identifiants refusés dans l\'adresse');
  if ((url.pathname && url.pathname !== '/') || url.search || url.hash) {
    throw new ErreurAssistant('OLLAMA_NOT_LOCAL', 'l\'adresse ne porte que l\'hôte et le port');
  }
  if (!HOTES_LOCAUX.includes(hoteDe(url))) throw new ErreurAssistant('OLLAMA_NOT_LOCAL', 'hôte non local refusé');
  return `${url.protocol}//${url.host}`;
}

/** Vrai si une adresse (SUPABASE_URL) désigne une pile locale : jamais un projet hébergé. */
export function estAdresseLocale(texte) {
  try {
    const url = new URL(String(texte ?? ''));
    return HOTES_LOCAUX.includes(hoteDe(url)) || hoteDe(url) === 'kong';
  } catch {
    return false;
  }
}

/** Les outils du noyau dans la forme d'Ollama (celle des « fonctions »). */
export function outilsVersOllama(outils = []) {
  return outils.map((o) => ({
    type: 'function',
    function: { name: o.nom, description: o.description, parameters: o.schema }
  }));
}

/** Les messages du noyau dans la forme d'Ollama. */
export function messagesVersOllama(systeme, messages = []) {
  const sortie = [{ role: 'system', content: String(systeme ?? '') }];
  for (const m of messages) {
    if (m.role === 'utilisateur') {
      sortie.push({ role: 'user', content: String(m.contenu ?? '') });
    } else if (m.role === 'assistant' && Array.isArray(m.appels)) {
      sortie.push({
        role: 'assistant',
        content: '',
        tool_calls: m.appels.map((a) => ({ function: { name: a.nom, arguments: a.entree ?? {} } }))
      });
    } else if (m.role === 'assistant') {
      sortie.push({ role: 'assistant', content: String(m.contenu ?? '') });
    } else if (m.role === 'outil') {
      for (const r of Array.isArray(m.resultats) ? m.resultats : []) {
        const contenu = r.erreur ? { erreur: r.erreur } : { donnees: r.donnees ?? null };
        sortie.push({ role: 'tool', tool_name: r.nom, content: JSON.stringify(contenu) });
      }
    }
  }
  return sortie;
}

/** Retire un raisonnement que certains modèles (Qwen) écrivent entre <think> et </think>. */
export function sansRaisonnement(texte) {
  return String(texte ?? '').replace(/<think>[\s\S]*?(<\/think>|$)/gi, '').trim();
}

/** La réponse d'Ollama dans la forme du noyau. */
export function reponseDepuisOllama(donnees) {
  const message = donnees?.message;
  if (!message || typeof message !== 'object') throw new ErreurAssistant('MODEL_UNAVAILABLE', 'réponse d\'Ollama illisible');
  const appels = Array.isArray(message.tool_calls) ? message.tool_calls : [];
  if (appels.length) {
    return {
      appels: appels.map((a, i) => {
        let entree = a?.function?.arguments ?? {};
        if (typeof entree === 'string') {
          try { entree = JSON.parse(entree); } catch { entree = { illisible: true }; }
        }
        return { id: `ollama-${i + 1}`, nom: String(a?.function?.name ?? ''), entree };
      })
    };
  }
  if (typeof message.content !== 'string') throw new ErreurAssistant('MODEL_UNAVAILABLE', 'réponse d\'Ollama sans texte');
  return { texte: sansRaisonnement(message.content) };
}

/**
 * Le délai lu dans GOSHIP_AI_OLLAMA_DELAI : des secondes entières, de DELAI_MIN_S à DELAI_MAX_S ; vide,
 * 120 s. Rendu en millisecondes. Une valeur illisible ou hors bornes lève OLLAMA_TIMEOUT_INVALID (une
 * erreur de configuration : le modèle n'est pas pris, plutôt qu'un délai deviné).
 */
export function delaiDepuisTexte(valeur) {
  const texte = String(valeur ?? '').trim();
  if (!texte) return DELAI_PAR_DEFAUT_MS;
  const secondes = /^\d{1,4}$/.test(texte) ? Number(texte) : NaN;
  if (!(secondes >= DELAI_MIN_S && secondes <= DELAI_MAX_S)) {
    throw new ErreurAssistant('OLLAMA_TIMEOUT_INVALID', `délai d'Ollama attendu en secondes, de ${DELAI_MIN_S} à ${DELAI_MAX_S}`);
  }
  return secondes * 1000;
}

/**
 * Un modèle servi par Ollama sur la machine locale.
 * @param {{ adresse?: string, modele: string, fetch?: function, delaiMs?: number, penser?: boolean,
 *           temperature?: number }} o
 */
export function modeleOllama({ adresse = ADRESSE_PAR_DEFAUT, modele, fetch: chercher = globalThis.fetch,
                               delaiMs = DELAI_PAR_DEFAUT_MS, penser = false, temperature = 0.2 } = {}) {
  const base = adresseLocale(adresse);
  if (typeof modele !== 'string' || !MODELE_VALIDE.test(modele)) {
    throw new ErreurAssistant('OLLAMA_MODEL_INVALID', 'nom de modèle Ollama manquant ou illisible');
  }
  if (MODELE_EN_LIGNE.test(modele)) throw new ErreurAssistant('OLLAMA_CLOUD_REFUSED', 'modèle en ligne refusé');
  if (typeof chercher !== 'function') throw new Error('fetch indisponible');
  // Les bornes de la variable (10 à 600 s) sont dans delaiDepuisTexte ; le code (le banc) peut viser plus court
  if (!Number.isInteger(delaiMs) || delaiMs <= 0 || delaiMs > DELAI_MAX_S * 1000) {
    throw new ErreurAssistant('OLLAMA_TIMEOUT_INVALID', 'délai d\'Ollama hors bornes');
  }

  return Object.freeze({
    nom: `ollama:${modele}`,
    // Le délai d'une réponse, en secondes : lu par le banc, sans rien de secret
    delai_s: delaiMs / 1000,
    async repondre({ systeme, messages, outils }) {
      const corps = {
        model: modele,
        stream: false,
        // Qwen 3 « réfléchit » par défaut : éteint, la réponse arrive plus vite et sans raisonnement
        think: penser === true,
        options: { temperature, num_ctx: CONTEXTE_JETONS },
        messages: messagesVersOllama(systeme, messages),
        ...(outils?.length ? { tools: outilsVersOllama(outils) } : {})
      };
      const controle = new AbortController();
      const minuterie = setTimeout(() => controle.abort(), delaiMs);
      let reponse;
      let texte;
      try {
        reponse = await chercher(`${base}/api/chat`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(corps),
          signal: controle.signal,
          redirect: 'error'
        });
        texte = await reponse.text();
      } catch {
        throw new ErreurAssistant('MODEL_UNAVAILABLE', 'Ollama ne répond pas (arrêté, ou délai dépassé)');
      } finally {
        clearTimeout(minuterie);
      }
      if (!reponse.ok) throw new ErreurAssistant('MODEL_UNAVAILABLE', `Ollama a répondu ${reponse.status}`);
      if (texte.length > TAILLE_MAX_REPONSE) throw new ErreurAssistant('MODEL_UNAVAILABLE', 'réponse d\'Ollama trop grande');
      let donnees;
      try { donnees = JSON.parse(texte); } catch {
        throw new ErreurAssistant('MODEL_UNAVAILABLE', 'réponse d\'Ollama illisible');
      }
      // Une demande plus longue que la mémoire de contexte est COUPÉE par Ollama, sans erreur : les consignes de
      // prudence ont pu disparaître. Ollama dit combien de jetons il a lus (prompt_eval_count) ; s'il a rempli toute
      // la mémoire, la réponse n'est pas servie (24/12/2026). Un nombre absent (ancienne version) ne bloque pas.
      const lus = Number(donnees?.prompt_eval_count);
      if (Number.isFinite(lus) && lus >= CONTEXTE_JETONS) {
        throw new ErreurAssistant('MODEL_UNAVAILABLE', 'demande coupée par Ollama (mémoire de contexte pleine)');
      }
      return reponseDepuisOllama(donnees);
    }
  });
}
