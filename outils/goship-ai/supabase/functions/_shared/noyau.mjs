// GoShip AI — le noyau commun des deux assistants (orchestration).
//
// Un tour : lire la demande, ouvrir le tour dans la base (droit, limite,
// conversation), chercher les fiches, faire répondre le modèle en lui
// permettant les outils de SON contexte seulement, journaliser chaque appel,
// clore le tour. Le noyau ne parle à la base que par le transport (catalogue
// fermé, rôle goship_assistant), et au modèle que par l'interface de modele.mjs.
//
// Il ne dépend ni de Deno ni de Node : les fonctions Edge (index.ts) lui
// passent la requête déjà lue, et les essais (node --test) l'appellent
// directement, avec un modèle simulé et une base jetable ou une doublure.

import { choisirLangue, detecterLangue, LANGUES, message } from './langue.mjs';
import { OUTILS, outilsDuContexte, validerEntree } from './catalogue.mjs';
import { codePublic, ErreurAssistant, STATUTS } from './erreurs.mjs';
import { construireConsignes } from './consignes.mjs';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CLE = /^[A-Za-z0-9_-]{8,80}$/;
const MODULE = /^[a-z][a-z0-9_-]{0,39}$/;
const NOM_OUTIL = /^[a-z][a-z0-9_]{0,39}$/;
const CHAMPS = new Set(['message', 'conversation', 'langue', 'module', 'cle', 'mode']);
// Phase 4 : la façon d'aider qu'a choisie l'employé dans le panneau (rien = « Demander »).
export const MODES = Object.freeze(['apprendre', 'guider', 'entrainer']);
// Au plus ce nombre d'appels d'outils par réponse du modèle, et d'événements par tour.
const APPELS_PAR_REPONSE = 4;
const EVENEMENTS_PAR_TOUR = 20;

export const TAILLE_MAX_CORPS = 16384;

/** Les en-têtes CORS : l'origine n'est renvoyée que si elle est dans la liste. */
export function entetesCors(origine, origines = []) {
  const entetes = {
    Vary: 'Origin',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
    'Access-Control-Max-Age': '600'
  };
  if (typeof origine === 'string' && origines.includes(origine)) entetes['Access-Control-Allow-Origin'] = origine;
  return entetes;
}

/** Le journal du serveur (Supabase > Edge Functions > Logs) : codes et durées, jamais de contenu. */
export function consignerConsole(evenement) {
  console.log(JSON.stringify({ service: 'goship-ai', ...evenement }));
}

async function empreinte(valeur) {
  const octets = new TextEncoder().encode(JSON.stringify(valeur ?? null));
  const condense = await globalThis.crypto.subtle.digest('SHA-256', octets);
  return Array.from(new Uint8Array(condense), (o) => o.toString(16).padStart(2, '0')).join('');
}

function codeJournal(code) {
  return typeof code === 'string' && /^[A-Za-z_]{2,40}$/.test(code) ? code : 'ERREUR';
}

/** La demande du navigateur, vérifiée champ par champ ; lève INVALID_REQUEST. */
export function lireDemande(corps) {
  if (!corps || typeof corps !== 'object' || Array.isArray(corps)) throw new ErreurAssistant('INVALID_REQUEST', 'objet attendu');
  for (const cle of Object.keys(corps)) {
    if (!CHAMPS.has(cle)) throw new ErreurAssistant('INVALID_REQUEST', `champ inconnu : ${cle.slice(0, 40)}`);
  }
  const { message: texte, conversation = null, langue = null, module = null, cle = null, mode = null } = corps;
  if (typeof texte !== 'string') throw new ErreurAssistant('INVALID_REQUEST', 'message : texte attendu');
  if (!texte.trim()) throw new ErreurAssistant('MESSAGE_REQUIRED');
  if (conversation !== null && (typeof conversation !== 'string' || !UUID.test(conversation))) {
    throw new ErreurAssistant('INVALID_REQUEST', 'conversation illisible');
  }
  if (langue !== null && !LANGUES.includes(langue)) throw new ErreurAssistant('INVALID_REQUEST', 'langue inconnue');
  if (module !== null && (typeof module !== 'string' || !MODULE.test(module))) {
    throw new ErreurAssistant('INVALID_REQUEST', 'module illisible');
  }
  if (cle !== null && (typeof cle !== 'string' || !CLE.test(cle))) throw new ErreurAssistant('INVALID_REQUEST', 'clé illisible');
  if (mode !== null && !MODES.includes(mode)) throw new ErreurAssistant('INVALID_REQUEST', 'mode inconnu');
  return { message: texte, conversation, langue, module, cle, mode };
}

/**
 * Un assistant pour UN contexte (« client » ou « equipe »).
 * @param {object} o
 * @param {'client'|'equipe'} o.contexte
 * @param {{ repondre(demande): Promise<object> }} o.modele
 * @param {(o: { jeton: string, contexte: string }) => { appeler(f, a): Promise<any> }} o.transportPour
 * @param {string[]} [o.origines] origines autorisées (CORS)
 * @param {(evenement: object) => void} [o.consigner]
 */
export function creerAssistant({ contexte, modele, transportPour, origines = [], consigner = consignerConsole,
                                 maintenant = () => Date.now() }) {
  if (!['client', 'equipe'].includes(contexte)) throw new Error('contexte inconnu');

  return async function traiter({ methode, entetes = {}, corps = null }) {
    const debut = maintenant();
    const cors = entetesCors(entetes.origin, origines);
    const repondre = (statut, contenu) => ({
      statut,
      entetes: { ...cors, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
      corps: contenu
    });
    const echec = (code, langue, extra = {}) => {
      const publicCode = Object.hasOwn(STATUTS, code) ? code : codePublic({ code });
      const texte = ['METHOD_NOT_ALLOWED', 'PAYLOAD_TOO_LARGE'].includes(publicCode) ? 'INVALID_REQUEST' : publicCode;
      return repondre(STATUTS[publicCode], { erreur: { code: publicCode, message: message(texte, langue), ...extra } });
    };

    if (methode === 'OPTIONS') return { statut: 204, entetes: cors, corps: null };
    if (methode !== 'POST') return echec('METHOD_NOT_ALLOWED', 'fr');

    // 1. La demande
    let demande;
    try {
      demande = lireDemande(corps);
      // Les modes de formation sont ceux de l'équipe : l'assistant des clients n'en connaît aucun
      if (demande.mode !== null && contexte !== 'equipe') throw new ErreurAssistant('INVALID_REQUEST', 'mode réservé à l\'équipe');
    } catch (e) {
      return echec(codePublic(e), LANGUES.includes(corps?.langue) ? corps.langue : 'fr');
    }
    const detectee = detecterLangue(demande.message).langue;
    const langueAvant = choisirLangue({ explicite: demande.langue, detectee });

    // 2. Le jeton du compte connecté : sans lui, rien ne part vers la base
    const jeton = /^Bearer\s+(\S+)$/i.exec(String(entetes.authorization || ''))?.[1];
    if (!jeton) return echec('NOT_AUTHENTICATED', langueAvant);
    let transport;
    try {
      transport = transportPour({ jeton, contexte });
    } catch (e) {
      consigner({ evenement: 'transport', contexte, resultat: codeJournal(e?.code) });
      return echec(codePublic(e), langueAvant);
    }

    // 3. Ouvrir le tour : la base vérifie le droit, la limite et la conversation
    let tour;
    try {
      tour = await transport.appeler('assistant_ouvrir_tour', {
        p_contexte: contexte,
        p_conversation: demande.conversation,
        p_message: demande.message,
        p_langue: demande.langue ?? detectee,
        p_module: demande.module,
        p_cle: demande.cle
      });
    } catch (e) {
      consigner({ evenement: 'ouverture', contexte, resultat: codeJournal(e?.code), duree_ms: maintenant() - debut });
      return echec(codePublic(e), langueAvant);
    }
    if (!tour?.ok) {
      const extra = tour?.reessayer_dans_s ? { reessayer_dans_s: tour.reessayer_dans_s } : {};
      consigner({ evenement: 'ouverture', contexte, resultat: codeJournal(tour?.code) });
      return echec(tour?.code || 'INTERNAL_ERROR', langueAvant, extra);
    }
    if (tour.deja) return echec('DUPLICATE_REQUEST', langueAvant, { conversation: tour.conversation });

    const langue = choisirLangue({ explicite: demande.langue, detectee, profil: tour.utilisateur?.langue });
    const ctx = Object.freeze({ contexte, langue, module: demande.module });
    const permissions = Array.isArray(tour.utilisateur?.permissions) ? tour.utilisateur.permissions : [];
    const outils = outilsDuContexte(contexte, permissions);
    const evenements = [];
    const utilises = [];
    let sources = [];

    async function executer(appel) {
      const nom = typeof appel?.nom === 'string' && NOM_OUTIL.test(appel.nom) ? appel.nom : 'inconnu';
      const id = typeof appel?.id === 'string' ? appel.id.slice(0, 80) : '';
      const def = outils.some((o) => o.nom === nom) ? OUTILS[nom] : null;
      if (!def) {
        evenements.push({ evenement: 'refus', outil: nom, resultat: 'TOOL_NOT_ALLOWED' });
        return { id, nom, erreur: 'TOOL_NOT_ALLOWED' };
      }
      const entree = appel.entree ?? {};
      const marque = await empreinte(entree);
      try {
        validerEntree(def.schema, entree);
      } catch (e) {
        evenements.push({ evenement: 'refus', outil: nom, empreinte: marque, resultat: 'INVALID_TOOL_INPUT' });
        return { id, nom, erreur: 'INVALID_TOOL_INPUT' };
      }
      const t0 = maintenant();
      try {
        const resultat = await transport.appeler(def.rpc, def.arguments(entree, ctx));
        evenements.push({ evenement: 'outil', outil: nom, empreinte: marque, resultat: 'OK',
                          duree_ms: Math.max(0, maintenant() - t0), lignes: def.lignes(resultat) });
        utilises.push(nom);
        return { id, nom, donnees: resultat };
      } catch (e) {
        evenements.push({ evenement: 'erreur', outil: nom, empreinte: marque, resultat: codeJournal(e?.code),
                          duree_ms: Math.max(0, maintenant() - t0) });
        return { id, nom, erreur: codeJournal(e?.code) };
      }
    }

    // 4. Les fiches, puis le modèle et ses outils
    let reponse = null;
    let erreurTour = null;
    try {
      const recherche = await executer({ id: 'recherche-initiale', nom: 'rechercher_connaissances',
                                         entree: { question: demande.message.slice(0, 500) } });
      const fiches = Array.isArray(recherche.donnees?.fiches) ? recherche.donnees.fiches : [];
      // Phase 2 : la langue servie (repli en français signalé) et la date de vérification suivent
      // la fiche jusqu'à la réponse, pour que l'écran puisse dire d'où vient ce qu'il affiche
      // (absentes d'une base de Phase 1 : alors rien de plus)
      sources = fiches.map((f) => ({ id: f.id, titre: f.titre, source: f.source, version: f.version,
                                     ...(f.langue ? { langue: f.langue, langue_de_repli: f.langue_de_repli === true } : {}),
                                     ...(f.verifie_le ? { verifie_le: f.verifie_le } : {}) }));
      const systeme = construireConsignes({ contexte, langue, module: demande.module, mode: demande.mode, fiches });
      const messages = (Array.isArray(tour.historique) ? tour.historique : [])
        .map((h) => ({ role: h.role === 'assistant' ? 'assistant' : 'utilisateur', contenu: String(h.contenu ?? '') }));
      const toursMax = Number.isInteger(tour.limites?.tours_outils_max) ? tour.limites.tours_outils_max : 4;
      for (let n = 0; ; n += 1) {
        const r = await modele.repondre({ systeme, messages, outils, langue });
        const appels = Array.isArray(r?.appels) ? r.appels : [];
        if (!appels.length) {
          if (typeof r?.texte !== 'string') throw new ErreurAssistant('MODEL_UNAVAILABLE', 'réponse du modèle illisible');
          reponse = r.texte;
          break;
        }
        if (n >= toursMax) {
          erreurTour = 'TOOL_LIMIT_REACHED';
          break;
        }
        const retenus = appels.slice(0, APPELS_PAR_REPONSE);
        messages.push({ role: 'assistant', appels: retenus.map((a) => ({ id: a?.id, nom: a?.nom, entree: a?.entree })) });
        const resultats = [];
        for (const appel of retenus) resultats.push(await executer(appel));
        messages.push({ role: 'outil', resultats });
      }
    } catch (e) {
      erreurTour = e?.code === 'MODEL_UNAVAILABLE' ? 'MODEL_UNAVAILABLE' : codeJournal(e?.code).toUpperCase();
      if (!/^[A-Z_]{3,40}$/.test(erreurTour)) erreurTour = 'INTERNAL_ERROR';
      consigner({ evenement: 'modele', contexte, resultat: erreurTour });
    }

    let texte = null;
    if (!erreurTour) {
      texte = String(reponse).trim();
      const limite = Number.isInteger(tour.limites?.reponse_longueur_max) ? tour.limites.reponse_longueur_max : 12000;
      if (!texte) erreurTour = 'MODEL_UNAVAILABLE';
      else if (texte.length > limite) texte = texte.slice(0, limite - 1) + '…';
    }

    // 5. Journal et clôture : toujours, même après une erreur
    const outilsUtilises = [...new Set(utilises)];
    try {
      if (evenements.length) {
        await transport.appeler('assistant_journaliser', {
          p_contexte: contexte, p_conversation: tour.conversation, p_evenements: evenements.slice(0, EVENEMENTS_PAR_TOUR)
        });
      }
    } catch (e) {
      consigner({ evenement: 'journal', contexte, resultat: codeJournal(e?.code) });
    }
    try {
      await transport.appeler('assistant_clore_tour', {
        p_contexte: contexte, p_message: tour.message, p_reponse: erreurTour ? null : texte,
        p_langue: langue, p_outils: outilsUtilises, p_erreur: erreurTour
      });
    } catch (e) {
      consigner({ evenement: 'cloture', contexte, resultat: codeJournal(e?.code) });
    }
    consigner({ evenement: 'tour', contexte, resultat: erreurTour ?? 'REPONDU', duree_ms: maintenant() - debut,
                outils: outilsUtilises.length, refus: evenements.filter((e) => e.evenement === 'refus').length });

    if (erreurTour === 'TOOL_LIMIT_REACHED') {
      return repondre(200, { conversation: tour.conversation, message: tour.message, langue, incomplet: true,
                             reponse: message('TOOL_LIMIT_REACHED', langue), outils: outilsUtilises, sources: [] });
    }
    if (erreurTour) return echec(erreurTour, langue, { conversation: tour.conversation });
    return repondre(200, { conversation: tour.conversation, message: tour.message, langue, reponse: texte,
                           outils: outilsUtilises, sources, lu_le: new Date(maintenant()).toISOString() });
  };
}
