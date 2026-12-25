// GoShip AI — l'adaptateur d'OpenAI (API Responses), pour l'essai comparatif A3 sur la pile locale
// seulement (autorisation du 25/12/2026 ; garde-fous communs dans hebergeur.mjs).
//
// Forme vérifiée le 25/12/2026 sur la documentation officielle (developers.openai.com) :
//   POST https://api.openai.com/v1/responses, en-tête Authorization: Bearer ;
//   consignes dans « instructions », historique dans « input » ; outils { type: "function", name,
//   description, parameters, strict } ; réponse : éléments « function_call » { call_id, name, arguments
//   (texte JSON) } ou « message » (contenu « output_text ») ; résultat renvoyé par un élément
//   « function_call_output » { call_id, output }.
//   store: false (rien n'est gardé côté OpenAI pour reprendre la conversation) : les éléments de
//   raisonnement arrivent alors chiffrés (encrypted_content) et doivent être renvoyés tels quels avec
//   les résultats des outils. Réflexion réglée par reasoning.effort.
//   strict: false : les schémas du catalogue ont des champs facultatifs, que le mode strict refuse ;
//   le noyau revérifie de toute façon chaque appel contre son schéma.

import { ErreurAssistant } from './erreurs.mjs';
import { appelerFournisseur, argumentsLus, echecFacture, nombre, parametresCommuns, resultatEnTexte,
         DELAI_PAR_DEFAUT_MS, SORTIE_MAX_JETONS } from './hebergeur.mjs';

export const ADRESSE_OPENAI = 'https://api.openai.com/v1/responses';

/** Les outils du noyau dans la forme d'OpenAI. */
export function outilsVersOpenAI(outils = []) {
  return outils.map((o) => ({ type: 'function', name: o.nom, description: o.description, parameters: o.schema, strict: false }));
}

/** L'historique du noyau dans la forme d'OpenAI (même règle des résultats manquants qu'Anthropic). */
export function entreeVersOpenAI(messages = []) {
  const sortie = [];
  let attendus = [];
  for (const m of messages) {
    if (m.role === 'utilisateur') {
      sortie.push({ role: 'user', content: String(m.contenu ?? '') });
    } else if (m.role === 'assistant' && Array.isArray(m.appels)) {
      const elements = Array.isArray(m.etat) ? m.etat
        : m.appels.map((a) => ({ type: 'function_call', call_id: String(a.id ?? ''), name: String(a.nom ?? ''),
                                 arguments: JSON.stringify(a.entree ?? {}) }));
      attendus = elements.filter((e) => e?.type === 'function_call').map((e) => String(e.call_id));
      sortie.push(...elements);
    } else if (m.role === 'assistant') {
      sortie.push({ role: 'assistant', content: String(m.contenu ?? '') });
    } else if (m.role === 'outil') {
      const resultats = Array.isArray(m.resultats) ? m.resultats : [];
      const servis = new Set();
      for (const r of resultats) {
        servis.add(String(r.id ?? ''));
        sortie.push({ type: 'function_call_output', call_id: String(r.id ?? ''), output: resultatEnTexte(r) });
      }
      for (const id of attendus) {
        if (!servis.has(id)) sortie.push({ type: 'function_call_output', call_id: id, output: resultatEnTexte({ erreur: 'NOT_EXECUTED' }) });
      }
      attendus = [];
    }
  }
  return sortie;
}

/**
 * Les jetons d'une réponse d'OpenAI. input_tokens COMPREND les jetons servis du cache (cached_tokens), et
 * output_tokens COMPREND le raisonnement (reasoning_tokens) : on les isole pour le prix, sans les compter deux fois.
 */
export function jetonsOpenAI(u = {}) {
  const entree = nombre(u.input_tokens);
  const cache = Math.min(nombre(u.input_tokens_details?.cached_tokens), entree);
  return { entree: entree - cache, entree_cache_lue: cache, entree_cache_ecrite: 0,
           sortie: nombre(u.output_tokens), reflexion: nombre(u.output_tokens_details?.reasoning_tokens) };
}

/**
 * La réponse d'OpenAI dans la forme du noyau. Seul status « completed » est accepté : « incomplete »
 * (max_output_tokens atteint : arguments ou texte coupés), « failed », « cancelled », « in_progress » ou
 * inconnu sont rejetés (audit avant exécution du 25/12/2026).
 */
export function reponseDepuisOpenAI(donnees) {
  const elements = Array.isArray(donnees?.output) ? donnees.output : null;
  if (!elements) throw new ErreurAssistant('MODEL_UNAVAILABLE', 'réponse d\'OpenAI illisible');
  const jetons = jetonsOpenAI(donnees.usage ?? {});
  if (donnees.status !== 'completed') {
    const raison = donnees.incomplete_details?.reason;
    throw echecFacture(`OpenAI : statut ${String(donnees.status).slice(0, 20)}${raison ? ` (${String(raison).slice(0, 30)})` : ''}`, jetons);
  }
  for (const e of elements) {
    if (e?.type === 'message' && Array.isArray(e.content) && e.content.some((c) => c?.type === 'refusal')) {
      throw echecFacture('OpenAI a décliné la demande', jetons);
    }
  }
  const appels = elements.filter((e) => e?.type === 'function_call')
    .map((e) => ({ id: String(e.call_id ?? ''), nom: String(e.name ?? ''), entree: argumentsLus(e.arguments) }));
  if (appels.length) return { appels, etat: elements, jetons };
  const morceaux = [];
  for (const e of elements) {
    if (e?.type !== 'message' || !Array.isArray(e.content)) continue;
    for (const c of e.content) if (c?.type === 'output_text' && typeof c.text === 'string') morceaux.push(c.text);
  }
  const texte = morceaux.join('').trim();
  if (!texte) throw echecFacture('réponse d\'OpenAI sans texte', jetons);
  return { texte, jetons };
}

/**
 * Un modèle d'OpenAI, de la liste de l'essai.
 * @param {{ cle: string, modele: string, fetch?: function, delaiMs?: number, effort?: string }} o
 */
export function modeleOpenAI({ cle, modele, fetch = globalThis.fetch, delaiMs = DELAI_PAR_DEFAUT_MS, effort = 'low' } = {}) {
  const p = parametresCommuns({ fournisseur: 'openai', cle, modele, fetch, delaiMs, effort });
  return Object.freeze({
    nom: `openai:${p.modele}`,
    pile_locale: true,
    delai_s: p.delaiMs / 1000,
    async repondre({ systeme, messages, outils }) {
      const corps = {
        model: p.modele,
        store: false,
        instructions: String(systeme ?? ''),
        input: entreeVersOpenAI(messages),
        reasoning: { effort: p.effort },
        max_output_tokens: SORTIE_MAX_JETONS,
        ...(outils?.length ? { tools: outilsVersOpenAI(outils) } : {})
      };
      const donnees = await appelerFournisseur({
        nom: 'OpenAI', url: ADRESSE_OPENAI, corps, fetch: p.chercher, delaiMs: p.delaiMs,
        entetes: { Authorization: `Bearer ${p.cle}` }
      });
      return reponseDepuisOpenAI(donnees);
    }
  });
}
