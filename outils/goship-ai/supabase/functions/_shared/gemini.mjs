// GoShip AI — l'adaptateur de Google Gemini (API Interactions), pour l'essai comparatif A3 sur la pile
// locale seulement (autorisation du 25/12/2026 ; garde-fous communs dans hebergeur.mjs).
//
// Forme vérifiée le 25/12/2026 sur la documentation officielle (aistudio.google.com/docs) :
//   POST https://generativelanguage.googleapis.com/v1beta/interactions, en-tête x-goog-api-key ;
//   « system_instruction », « input » (liste d'étapes), outils { type: "function", name, description,
//   parameters } ; réponse : « steps » de type « thought », « function_call » { id, name, arguments }
//   ou « model_output » (contenu texte) ; résultat renvoyé par une étape « function_result »
//   { name, call_id, result: [{ type: "text", text }] }.
//   store: false (mode sans état) : les étapes rendues par le modèle (réflexion et appels, avec leur
//   signature) doivent être renvoyées TELLES QUELLES au tour suivant, sinon l'API refuse (400).
//   generation_config : max_output_tokens ; thinking_level seulement pour les modèles documentés
//   (Gemini Helium), les autres gardent leur réglage par défaut.
//   L'offre GRATUITE de Gemini emploie les échanges pour améliorer les produits de Google : la clé de
//   l'essai doit venir d'un projet Google Cloud avec facturation active (offre payante).

import { ErreurAssistant } from './erreurs.mjs';
import { appelerFournisseur, argumentsLus, echecFacture, nombre, parametresCommuns, resultatEnTexte,
         DELAI_PAR_DEFAUT_MS, SORTIE_MAX_JETONS } from './hebergeur.mjs';

export const ADRESSE_GEMINI = 'https://generativelanguage.googleapis.com/v1beta/interactions';
// Les modèles dont la documentation décrit thinking_level (et accepte « low ») ; les autres, rien
const AVEC_NIVEAU_DE_REFLEXION = Object.freeze(['gemini-helium']);

/** Les outils du noyau dans la forme de Gemini. */
export function outilsVersGemini(outils = []) {
  return outils.map((o) => ({ type: 'function', name: o.nom, description: o.description, parameters: o.schema }));
}

const texte = (t) => [{ type: 'text', text: String(t ?? '') }];

/** L'historique du noyau en étapes de Gemini (même règle des résultats manquants qu'Anthropic). */
export function etapesVersGemini(messages = []) {
  const sortie = [];
  let attendus = [];
  for (const m of messages) {
    if (m.role === 'utilisateur') {
      sortie.push({ type: 'user_input', content: texte(m.contenu) });
    } else if (m.role === 'assistant' && Array.isArray(m.appels)) {
      const etapes = Array.isArray(m.etat) ? m.etat
        : m.appels.map((a) => ({ type: 'function_call', id: String(a.id ?? ''), name: String(a.nom ?? ''), arguments: a.entree ?? {} }));
      attendus = etapes.filter((e) => e?.type === 'function_call').map((e) => ({ id: String(e.id), nom: String(e.name ?? '') }));
      sortie.push(...etapes);
    } else if (m.role === 'assistant') {
      sortie.push({ type: 'model_output', content: texte(m.contenu) });
    } else if (m.role === 'outil') {
      const resultats = Array.isArray(m.resultats) ? m.resultats : [];
      const servis = new Set();
      for (const r of resultats) {
        servis.add(String(r.id ?? ''));
        sortie.push({ type: 'function_result', name: String(r.nom ?? ''), call_id: String(r.id ?? ''), result: texte(resultatEnTexte(r)) });
      }
      for (const a of attendus) {
        if (!servis.has(a.id)) {
          sortie.push({ type: 'function_result', name: a.nom, call_id: a.id, result: texte(resultatEnTexte({ erreur: 'NOT_EXECUTED' })) });
        }
      }
      attendus = [];
    }
  }
  return sortie;
}

/**
 * Les jetons d'une réponse de Gemini. total_output_tokens ne comprend PAS la réflexion (total_thought_tokens),
 * facturée au prix de la sortie ; total_cached_tokens est une part de total_input_tokens.
 */
export function jetonsGemini(u = {}) {
  const entree = nombre(u.total_input_tokens);
  const cache = Math.min(nombre(u.total_cached_tokens), entree);
  return { entree: entree - cache, entree_cache_lue: cache, entree_cache_ecrite: 0,
           sortie: nombre(u.total_output_tokens), reflexion: nombre(u.total_thought_tokens) };
}

/**
 * La réponse de Gemini dans la forme du noyau. Statuts documentés (référence de l'API Interactions, vérifiée le
 * 25/12/2026) : une demande d'outils finit en « requires_action », un texte en « completed ». « incomplete »
 * (max_output_tokens), « failed », « cancelled », « in_progress », absent ou inconnu : rejeté. Correction de l'audit
 * du 25/12/2026 : la version précédente refusait « requires_action », donc tout appel d'outil de Gemini.
 */
export function reponseDepuisGemini(donnees) {
  const etapes = Array.isArray(donnees?.steps) ? donnees.steps : null;
  if (!etapes) throw new ErreurAssistant('MODEL_UNAVAILABLE', 'réponse de Gemini illisible');
  const jetons = jetonsGemini(donnees.usage ?? {});
  const statut = donnees.status;
  const appels = etapes.filter((e) => e?.type === 'function_call')
    .map((e) => ({ id: String(e.id ?? ''), nom: String(e.name ?? ''), entree: argumentsLus(e.arguments) }));
  if (statut === 'requires_action' || (statut === 'completed' && appels.length)) {
    if (!appels.length) throw echecFacture('Gemini : requires_action sans appel', jetons);
    return { appels, etat: etapes, jetons };
  }
  if (statut !== 'completed') throw echecFacture(`Gemini : statut ${String(statut).slice(0, 20)}`, jetons);
  const morceaux = [];
  for (const e of etapes) {
    if (e?.type !== 'model_output' || !Array.isArray(e.content)) continue;
    for (const c of e.content) if (c?.type === 'text' && typeof c.text === 'string') morceaux.push(c.text);
  }
  const t = morceaux.join('').trim();
  if (!t) throw echecFacture('réponse de Gemini sans texte', jetons);
  return { texte: t, jetons };
}

/**
 * Un modèle de Gemini, de la liste de l'essai.
 * @param {{ cle: string, modele: string, fetch?: function, delaiMs?: number, effort?: string }} o
 */
export function modeleGemini({ cle, modele, fetch = globalThis.fetch, delaiMs = DELAI_PAR_DEFAUT_MS, effort = 'low' } = {}) {
  const p = parametresCommuns({ fournisseur: 'gemini', cle, modele, fetch, delaiMs, effort });
  return Object.freeze({
    nom: `gemini:${p.modele}`,
    pile_locale: true,
    delai_s: p.delaiMs / 1000,
    async repondre({ systeme, messages, outils }) {
      const corps = {
        model: p.modele,
        store: false,
        system_instruction: String(systeme ?? ''),
        input: etapesVersGemini(messages),
        generation_config: {
          max_output_tokens: SORTIE_MAX_JETONS,
          ...(AVEC_NIVEAU_DE_REFLEXION.includes(p.modele) ? { thinking_level: p.effort } : {})
        },
        ...(outils?.length ? { tools: outilsVersGemini(outils) } : {})
      };
      const donnees = await appelerFournisseur({
        nom: 'Gemini', url: ADRESSE_GEMINI, corps, fetch: p.chercher, delaiMs: p.delaiMs,
        entetes: { 'x-goog-api-key': p.cle }
      });
      return reponseDepuisGemini(donnees);
    }
  });
}
