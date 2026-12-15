// GoShip AI — le catalogue fermé des outils (première couche de la lecture seule).
//
// Le modèle ne voit que les outils de SON contexte, et seulement ceux que les
// permissions de la session ouvrent. Chaque outil a un schéma strict : un
// paramètre inconnu, d'un mauvais type ou trop long est refusé avant tout
// appel. Il n'existe aucun outil « requête » : aucun texte du modèle ne devient
// du SQL. La base revérifie tout (deuxième et troisième couches) : ce
// catalogue ne donne aucun droit, il en retire.
//
// Phase 1 : deux outils. Les lectures métier (colis, factures, chiffres) sont la
// Phase 3 ; les données d'un client, la Phase 5.

import { ErreurAssistant } from './erreurs.mjs';

const MODULE = '^[a-z][a-z0-9_-]{0,39}$';

function geler(objet) {
  Object.values(objet).forEach((v) => { if (v && typeof v === 'object') geler(v); });
  return Object.freeze(objet);
}

export const OUTILS = geler({
  rechercher_connaissances: {
    contextes: ['client', 'equipe'],
    permission: null,
    rpc: 'assistant_rechercher_connaissances',
    description: 'Cherche dans les fiches VÉRIFIÉES de GoShip Express (services, procédures, modules) celles '
      + 'qui répondent à la question. Rend une liste de fiches avec leur source ; une liste vide veut dire '
      + 'que l\'information n\'est pas disponible.',
    schema: {
      type: 'object',
      properties: {
        question: { type: 'string', minLength: 1, maxLength: 500 },
        module: { type: 'string', pattern: MODULE }
      },
      required: ['question'],
      additionalProperties: false
    },
    arguments: (entree, ctx) => ({
      p_contexte: ctx.contexte,
      p_question: entree.question,
      p_langue: ctx.langue,
      p_module: entree.module ?? ctx.module ?? null,
      p_limite: 5
    }),
    lignes: (resultat) => (Array.isArray(resultat?.fiches) ? resultat.fiches.length : 0)
  },
  mes_permissions: {
    contextes: ['equipe'],
    permission: null,
    rpc: 'assistant_mes_permissions',
    description: 'Lit le rôle de l\'employé connecté et les permissions que sa session lui ouvre (double '
      + 'authentification comprise). Sert à expliquer ce qu\'il peut faire ou non dans le tableau de bord.',
    schema: { type: 'object', properties: {}, additionalProperties: false },
    arguments: (_entree, ctx) => ({ p_contexte: ctx.contexte }),
    lignes: (resultat) => (Array.isArray(resultat?.permissions_de_la_session)
      ? resultat.permissions_de_la_session.length : 0)
  }
});

// Toutes les fonctions de la base que l'Edge a le droit d'appeler : le tour, le
// journal, et les outils. Le transport refuse toute autre.
export const RPC_PERMISES = Object.freeze(new Set([
  'assistant_ouvrir_tour', 'assistant_clore_tour', 'assistant_journaliser',
  ...Object.values(OUTILS).map((o) => o.rpc)
]));

/** Les outils proposés au modèle, pour un contexte et des permissions. */
export function outilsDuContexte(contexte, permissions = []) {
  return Object.entries(OUTILS)
    .filter(([, o]) => o.contextes.includes(contexte) && (o.permission === null || permissions.includes(o.permission)))
    .map(([nom, o]) => ({ nom, description: o.description, schema: o.schema }));
}

/** Vérifie une entrée contre un schéma strict ; lève INVALID_TOOL_INPUT. */
export function validerEntree(schema, valeur, chemin = 'entree') {
  const refus = (raison) => { throw new ErreurAssistant('INVALID_TOOL_INPUT', `${chemin} : ${raison}`); };
  switch (schema.type) {
    case 'object': {
      if (!valeur || typeof valeur !== 'object' || Array.isArray(valeur)) refus('objet attendu');
      for (const cle of Object.keys(valeur)) {
        if (!schema.properties || !Object.hasOwn(schema.properties, cle)) {
          if (schema.additionalProperties === false) refus(`paramètre inconnu « ${cle} »`);
        }
      }
      for (const cle of schema.required || []) {
        if (!Object.hasOwn(valeur, cle)) refus(`paramètre « ${cle} » manquant`);
      }
      for (const [cle, sous] of Object.entries(schema.properties || {})) {
        if (Object.hasOwn(valeur, cle)) validerEntree(sous, valeur[cle], `${chemin}.${cle}`);
      }
      return valeur;
    }
    case 'string':
      if (typeof valeur !== 'string') refus('texte attendu');
      if (schema.minLength !== undefined && valeur.trim().length < schema.minLength) refus('trop court');
      if (schema.maxLength !== undefined && valeur.length > schema.maxLength) refus('trop long');
      if (schema.pattern && !new RegExp(schema.pattern).test(valeur)) refus('forme refusée');
      if (schema.enum && !schema.enum.includes(valeur)) refus('valeur refusée');
      return valeur;
    case 'integer':
      if (!Number.isInteger(valeur)) refus('entier attendu');
      if (schema.minimum !== undefined && valeur < schema.minimum) refus('trop petit');
      if (schema.maximum !== undefined && valeur > schema.maximum) refus('trop grand');
      return valeur;
    case 'boolean':
      if (typeof valeur !== 'boolean') refus('vrai ou faux attendu');
      return valeur;
    default:
      return refus('type de schéma inconnu');
  }
}
