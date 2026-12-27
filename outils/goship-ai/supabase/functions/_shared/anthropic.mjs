// GoShip AI — l'adaptateur d'Anthropic (API Messages), pour l'essai comparatif A3 sur la pile locale
// seulement (autorisation du 25/12/2026 ; garde-fous communs dans hebergeur.mjs).
//
// Forme vérifiée le 25/12/2026 sur la documentation officielle (platform.claude.com) :
//   POST https://api.anthropic.com/v1/messages, en-têtes x-api-key et anthropic-version: 2026-10-21 ;
//   outils { name, description, input_schema } ; réponse : blocs « tool_use » { id, name, input } ou
//   « text » ; résultat renvoyé dans un message « user » par des blocs « tool_result » { tool_use_id }.
//   La réflexion est adaptative et toujours possible (Sonnet 5.6) : on ne la coupe pas, on règle sa
//   profondeur par output_config.effort, et on renvoie le contenu de l'assistant TEL QUEL au tour suivant
//   (les blocs de réflexion sont signés : les modifier ou les retirer peut valoir une erreur 400).
//   Pas de temperature (refusée par la version 2026-10-21), pas de choix d'outil forcé.

import { ErreurAssistant } from './erreurs.mjs';
import { appelerFournisseur, argumentsLus, echecFacture, nombre, parametresCommuns, resultatEnTexte,
         DELAI_PAR_DEFAUT_MS, SORTIE_MAX_JETONS } from './hebergeur.mjs';

export const ADRESSE_ANTHROPIC = 'https://api.anthropic.com/v1/messages';
export const VERSION_API_ANTHROPIC = '2026-10-21';

/** Les outils du noyau dans la forme d'Anthropic. */
export function outilsVersAnthropic(outils = []) {
  return outils.map((o) => ({ name: o.nom, description: o.description, input_schema: o.schema }));
}

/**
 * Les messages du noyau dans la forme d'Anthropic. Un message d'assistant qui porte un « etat » (le
 * contenu rendu par Anthropic) le renvoie tel quel. Chaque appel d'outil reçoit un résultat : le noyau
 * n'exécute que les premiers appels d'une réponse, les autres reçoivent NOT_EXECUTED (sinon l'API refuse).
 */
export function messagesVersAnthropic(messages = []) {
  const sortie = [];
  let attendus = [];
  for (const m of messages) {
    if (m.role === 'utilisateur') {
      sortie.push({ role: 'user', content: String(m.contenu ?? '') });
    } else if (m.role === 'assistant' && Array.isArray(m.appels)) {
      const contenu = Array.isArray(m.etat) ? m.etat
        : m.appels.map((a) => ({ type: 'tool_use', id: String(a.id ?? ''), name: String(a.nom ?? ''), input: a.entree ?? {} }));
      attendus = contenu.filter((b) => b?.type === 'tool_use').map((b) => String(b.id));
      sortie.push({ role: 'assistant', content: contenu });
    } else if (m.role === 'assistant') {
      sortie.push({ role: 'assistant', content: String(m.contenu ?? '') });
    } else if (m.role === 'outil') {
      const resultats = Array.isArray(m.resultats) ? m.resultats : [];
      const blocs = resultats.map((r) => ({ type: 'tool_result', tool_use_id: String(r.id ?? ''),
                                            content: resultatEnTexte(r), ...(r.erreur ? { is_error: true } : {}) }));
      const servis = new Set(blocs.map((b) => b.tool_use_id));
      for (const id of attendus) {
        if (!servis.has(id)) blocs.push({ type: 'tool_result', tool_use_id: id, content: resultatEnTexte({ erreur: 'NOT_EXECUTED' }), is_error: true });
      }
      attendus = [];
      sortie.push({ role: 'user', content: blocs });
    }
  }
  return sortie;
}

// Les fins de réponse documentées (StopReason, vérifié le 25/12/2026) qu'on accepte : la fin normale et la
// demande d'outils. Toutes les autres (max_tokens, pause_turn, refusal, model_context_window_exceeded,
// schema_enforcement_failed, ou une valeur inconnue) sont une réponse incomplète : rejetée, même si un appel
// d'outil y figure (ses arguments peuvent être coupés). Audit avant exécution du 25/12/2026.
const FINS_TEXTE = Object.freeze(['end_turn', 'stop_sequence']);

/** Les jetons d'une réponse d'Anthropic, cache à part (lu moins cher, écrit plus cher : voir comparer.mjs). */
export function jetonsAnthropic(u = {}) {
  return { entree: nombre(u.input_tokens), entree_cache_lue: nombre(u.cache_read_input_tokens),
           entree_cache_ecrite: nombre(u.cache_creation_input_tokens), sortie: nombre(u.output_tokens), reflexion: 0 };
}

/** La réponse d'Anthropic dans la forme du noyau. */
export function reponseDepuisAnthropic(donnees) {
  const contenu = Array.isArray(donnees?.content) ? donnees.content : null;
  if (!contenu) throw new ErreurAssistant('MODEL_UNAVAILABLE', 'réponse d\'Anthropic illisible');
  const jetons = jetonsAnthropic(donnees.usage ?? {});
  const fin = donnees.stop_reason;
  if (fin === 'refusal') throw echecFacture('Anthropic a décliné la demande', jetons);
  const appels = contenu.filter((b) => b?.type === 'tool_use')
    .map((b) => ({ id: String(b.id ?? ''), nom: String(b.name ?? ''), entree: argumentsLus(b.input) }));
  if (fin === 'tool_use') {
    if (!appels.length) throw echecFacture('Anthropic : tool_use sans appel', jetons);
    return { appels, etat: contenu, jetons };
  }
  if (!FINS_TEXTE.includes(fin)) throw echecFacture(`Anthropic : arrêt ${String(fin).slice(0, 40)}`, jetons);
  if (appels.length) throw echecFacture('Anthropic : appel d\'outil hors tool_use', jetons);
  const texte = contenu.filter((b) => b?.type === 'text' && typeof b.text === 'string').map((b) => b.text).join('').trim();
  if (!texte) throw echecFacture('réponse d\'Anthropic sans texte', jetons);
  return { texte, jetons };
}

/**
 * Un modèle d'Anthropic, de la liste de l'essai.
 * @param {{ cle: string, modele: string, fetch?: function, delaiMs?: number, effort?: string }} o
 */
export function modeleAnthropic({ cle, modele, fetch = globalThis.fetch, delaiMs = DELAI_PAR_DEFAUT_MS, effort = 'low' } = {}) {
  const p = parametresCommuns({ fournisseur: 'anthropic', cle, modele, fetch, delaiMs, effort });
  return Object.freeze({
    nom: `anthropic:${p.modele}`,
    pile_locale: true,
    delai_s: p.delaiMs / 1000,
    async repondre({ systeme, messages, outils }) {
      const corps = {
        model: p.modele,
        max_tokens: SORTIE_MAX_JETONS,
        system: String(systeme ?? ''),
        messages: messagesVersAnthropic(messages),
        output_config: { effort: p.effort },
        ...(outils?.length ? { tools: outilsVersAnthropic(outils) } : {})
      };
      const donnees = await appelerFournisseur({
        nom: 'Anthropic', url: ADRESSE_ANTHROPIC, corps, fetch: p.chercher, delaiMs: p.delaiMs,
        entetes: { 'x-api-key': p.cle, 'anthropic-version': VERSION_API_ANTHROPIC }
      });
      return reponseDepuisAnthropic(donnees);
    }
  });
}
