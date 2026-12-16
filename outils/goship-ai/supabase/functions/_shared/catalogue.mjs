// GoShip AI — le catalogue fermé des outils (première couche de la lecture seule).
//
// Le modèle ne voit que les outils de SON contexte, et seulement ceux que les
// permissions de la session ouvrent. Chaque outil a un schéma strict : un
// paramètre inconnu, d'un mauvais type ou trop long est refusé avant tout
// appel. Il n'existe aucun outil « requête » : aucun texte du modèle ne devient
// du SQL. La base revérifie tout (deuxième et troisième couches) : ce
// catalogue ne donne aucun droit, il en retire.
//
// Phase 1 : deux outils. Phase 3 : huit lectures de l'équipe (colis, clients,
// factures, argent, comparaisons, comptabilité, activité), chacune sous la
// permission de son module ; la base appelle les lectures qui existent déjà
// (goship-ai-donnees.sql). Phase 5 : les lectures du client CONNECTÉ (ses colis,
// ses factures, ses demandes d'aide) et le suivi public d'un numéro, aussi pour
// le visiteur non connecté (goship-ai-client.sql). Aucune ne prend d'identifiant
// de client : la base lit le compte du jeton. Aucun outil n'écrit : la demande
// d'aide humaine est une action de la personne (bouton), que l'Edge appelle
// elle-même ; le modèle ne peut pas l'appeler.

import { ErreurAssistant } from './erreurs.mjs';

const MODULE = '^[a-z][a-z0-9_-]{0,39}$';
const DATE = '^\\d{4}-\\d{2}-\\d{2}$';
const PERIODES = ['aujourdhui', '7j', '30j', 'mois', 'mois_precedent', 'annee', 'personnalise'];

// La période commune aux lectures de la Phase 3 : un code, et deux dates pour
// « personnalise » seulement (la base le revérifie : 367 jours au plus).
function schemaPeriode(parDefaut, autres = {}) {
  return {
    type: 'object',
    properties: {
      periode: { type: 'string', enum: PERIODES, description: `Période ; ${parDefaut} si absente.` },
      debut: { type: 'string', pattern: DATE, description: 'AAAA-MM-JJ, avec « personnalise » seulement.' },
      fin: { type: 'string', pattern: DATE, description: 'AAAA-MM-JJ, avec « personnalise » seulement.' },
      ...autres
    },
    additionalProperties: false
  };
}

function argumentsPeriode(entree, ctx, parDefaut) {
  return {
    p_contexte: ctx.contexte,
    p_periode: entree.periode ?? parDefaut,
    p_debut: entree.debut ?? null,
    p_fin: entree.fin ?? null
  };
}

// Le nombre de lignes de données rendues (journal : combien, jamais quoi).
const longueur = (liste) => (Array.isArray(liste) ? liste.length : 0);

function geler(objet) {
  Object.values(objet).forEach((v) => { if (v && typeof v === 'object') geler(v); });
  return Object.freeze(objet);
}

export const OUTILS = geler({
  rechercher_connaissances: {
    contextes: ['client', 'equipe', 'visiteur'],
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
  },
  colis_situation: {
    contextes: ['equipe'],
    permission: 'shipments.view',
    rpc: 'assistant_colis_situation',
    description: 'Colis reçus et livrés pendant une période, et maintenant : colis en cours par statut, en '
      + '« action requise », sans mouvement depuis 7 jours. Source : le tableau de bord.',
    schema: schemaPeriode('aujourdhui'),
    arguments: (entree, ctx) => argumentsPeriode(entree, ctx, 'aujourdhui'),
    lignes: () => 1
  },
  colis_a_traiter: {
    contextes: ['equipe'],
    permission: 'shipments.view',
    rpc: 'assistant_colis_a_traiter',
    description: 'La liste des colis à traiter, les plus anciens d\'abord : « sans_mouvement » (non livrés, sans '
      + 'événement depuis N jours : ce qu\'on appelle colis en retard) ou « action_requise » (incident).',
    schema: {
      type: 'object',
      properties: {
        liste: { type: 'string', enum: ['sans_mouvement', 'action_requise'] },
        jours: { type: 'integer', minimum: 1, maximum: 365 },
        limite: { type: 'integer', minimum: 1, maximum: 25 }
      },
      additionalProperties: false
    },
    arguments: (entree, ctx) => ({
      p_contexte: ctx.contexte,
      p_liste: entree.liste ?? 'sans_mouvement',
      p_jours: entree.jours ?? 7,
      p_limite: entree.limite ?? 10
    }),
    lignes: (resultat) => longueur(resultat?.donnees?.colis)
  },
  clients_situation: {
    contextes: ['equipe'],
    permission: 'clients.view',
    rpc: 'assistant_clients_situation',
    description: 'Clients inscrits, nouveaux pendant une période, avec un colis en cours ; avec les rapports, '
      + 'clients actifs (au moins un colis reçu pendant la période), inactifs et segments. Aucune liste de noms.',
    schema: schemaPeriode('mois'),
    arguments: (entree, ctx) => argumentsPeriode(entree, ctx, 'mois'),
    lignes: () => 1
  },
  factures_impayees: {
    contextes: ['equipe'],
    permission: 'invoices.view',
    rpc: 'assistant_factures_impayees',
    description: 'Les factures ouvertes maintenant (solde supérieur à 0, non annulées) : nombre, reste dû, en '
      + 'retard, partielles, et les plus urgentes.',
    schema: {
      type: 'object',
      properties: {
        tri: { type: 'string', enum: ['echeance', 'solde', 'anciennete'] },
        limite: { type: 'integer', minimum: 1, maximum: 25 }
      },
      additionalProperties: false
    },
    arguments: (entree, ctx) => ({ p_contexte: ctx.contexte, p_tri: entree.tri ?? 'echeance', p_limite: entree.limite ?? 10 }),
    lignes: (resultat) => longueur(resultat?.donnees?.factures)
  },
  finances_periode: {
    contextes: ['equipe'],
    permission: 'reports.view',
    rpc: 'assistant_finances_periode',
    description: 'L\'argent d\'une période : facturé, encaissé, reste dû, moyens de paiement, créances par âge, '
      + 'comparé à la période précédente. Source : Analytics (en USD ; ni dépenses ni résultat).',
    schema: schemaPeriode('mois'),
    arguments: (entree, ctx) => argumentsPeriode(entree, ctx, 'mois'),
    lignes: () => 1
  },
  comparer_periodes: {
    contextes: ['equipe'],
    permission: 'reports.view',
    rpc: 'assistant_comparer_periodes',
    description: 'Compare une période à la précédente (le mois en cours au mois précédent par défaut) : colis '
      + 'reçus, expédiés, livrés, nouveaux clients, factures, encaissé, scans. Source : Analytics.',
    schema: schemaPeriode('mois'),
    arguments: (entree, ctx) => argumentsPeriode(entree, ctx, 'mois'),
    lignes: () => 1
  },
  comptabilite: {
    contextes: ['equipe'],
    permission: 'accounting.view',
    rpc: 'assistant_comptabilite',
    description: 'Les états comptables existants, en DOP, écritures publiées : « resultat » d\'une période '
      + '(du, au), « bilan » à une date (au), « tresorerie » maintenant (aucune date).',
    schema: {
      type: 'object',
      properties: {
        etat: { type: 'string', enum: ['resultat', 'bilan', 'tresorerie'] },
        du: { type: 'string', pattern: DATE },
        au: { type: 'string', pattern: DATE }
      },
      required: ['etat'],
      additionalProperties: false
    },
    arguments: (entree, ctx) => ({ p_contexte: ctx.contexte, p_etat: entree.etat, p_du: entree.du ?? null, p_au: entree.au ?? null }),
    lignes: () => 1
  },
  // ---- Phase 5 : le client connecté, et le suivi public (visiteur compris) ----
  mes_colis: {
    contextes: ['client'],
    permission: null,
    rpc: 'assistant_mes_colis',
    description: 'Les colis du client connecté (les siens seulement) : le résumé de Mon compte et ses derniers '
      + 'colis avec leur statut, leur destination et leur dernière étape. Source : Mon compte.',
    schema: {
      type: 'object',
      properties: {
        etat: { type: 'string', enum: ['en_cours', 'livres', 'tous'], description: 'en_cours si absent.' },
        limite: { type: 'integer', minimum: 1, maximum: 20 }
      },
      additionalProperties: false
    },
    arguments: (entree, ctx) => ({ p_contexte: ctx.contexte, p_etat: entree.etat ?? 'en_cours',
                                   p_limite: entree.limite ?? 10 }),
    lignes: (resultat) => longueur(resultat?.donnees?.colis)
  },
  mes_factures: {
    contextes: ['client'],
    permission: null,
    rpc: 'assistant_mes_factures',
    description: 'Les factures du client connecté (les siennes seulement) : montant, payé, solde, état, '
      + 'échéance. Le lien de paiement et la note sont dans Mon compte.',
    schema: {
      type: 'object',
      properties: {
        etat: { type: 'string', enum: ['ouvertes', 'toutes'], description: 'ouvertes si absent.' },
        limite: { type: 'integer', minimum: 1, maximum: 20 }
      },
      additionalProperties: false
    },
    arguments: (entree, ctx) => ({ p_contexte: ctx.contexte, p_etat: entree.etat ?? 'ouvertes',
                                   p_limite: entree.limite ?? 10 }),
    lignes: (resultat) => longueur(resultat?.donnees?.factures)
  },
  mes_dossiers: {
    contextes: ['client'],
    permission: null,
    rpc: 'assistant_mes_dossiers',
    description: 'Les demandes d\'aide du client connecté et leur statut lu dans la base. « pris_en_charge » '
      + 'n\'est vrai que si une personne de l\'équipe a pris la demande.',
    schema: { type: 'object', properties: {}, additionalProperties: false },
    arguments: (entree, ctx) => ({ p_contexte: ctx.contexte }),
    lignes: (resultat) => longueur(resultat?.donnees?.dossiers)
  },
  suivre_colis: {
    contextes: ['client', 'visiteur'],
    permission: null,
    rpc: 'assistant_suivre_colis',
    description: 'Le suivi public d\'un numéro de colis GoShip ou de transporteur, exactement comme la page de '
      + 'suivi du site : statut et étapes publiques. Rien d\'autre sur le client.',
    schema: {
      type: 'object',
      properties: { numero: { type: 'string', pattern: '^[A-Za-z0-9-]{4,40}$' } },
      required: ['numero'],
      additionalProperties: false
    },
    arguments: (entree, ctx) => ({ p_contexte: ctx.contexte, p_numero: entree.numero }),
    lignes: (resultat) => (resultat?.donnees?.trouve ? 1 : 0)
  },
  activite_periode: {
    contextes: ['equipe'],
    permission: 'reports.view',
    rpc: 'assistant_activite_periode',
    description: 'Ce qui s\'est passé pendant une période : les étapes des colis et le journal des modifications '
      + 'que le compte peut voir, les plus récentes d\'abord, avec leurs totaux. Source : les rapports.',
    schema: schemaPeriode('aujourdhui', { limite: { type: 'integer', minimum: 1, maximum: 25 } }),
    arguments: (entree, ctx) => ({ ...argumentsPeriode(entree, ctx, 'aujourdhui'), p_limite: entree.limite ?? 10 }),
    lignes: (resultat) => longueur(resultat?.donnees?.etapes_des_colis?.lignes)
      + longueur(resultat?.donnees?.journal?.lignes)
  }
});

// Toutes les fonctions de la base que l'Edge a le droit d'appeler : le tour, le
// journal, les outils, et (Phase 5) la demande d'aide que la PERSONNE fait par son
// bouton (jamais un outil du modèle). Le transport refuse toute autre.
export const RPC_EDGE = Object.freeze(['assistant_demander_dossier']);
export const RPC_PERMISES = Object.freeze(new Set([
  'assistant_ouvrir_tour', 'assistant_clore_tour', 'assistant_journaliser', ...RPC_EDGE,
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
