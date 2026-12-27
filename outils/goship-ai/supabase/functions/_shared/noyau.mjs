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
import { jetonLisible } from './turnstile.mjs';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CLE = /^[A-Za-z0-9_-]{8,80}$/;
const MODULE = /^[a-z][a-z0-9_-]{0,39}$/;
const NOM_OUTIL = /^[a-z][a-z0-9_]{0,39}$/;
const CHAMPS = new Set(['message', 'conversation', 'langue', 'module', 'cle', 'mode',
                        'visiteur', 'action', 'motif', 'reference', 'verification']);
// Phase 4 : la façon d'aider qu'a choisie l'employé dans le panneau (rien = « Demander »).
export const MODES = Object.freeze(['apprendre', 'guider', 'entrainer']);
// Phase 5 : la demande d'aide humaine (bouton « Parler à une personne ») et ses motifs,
// les mêmes que la base (goship-ai-client.sql, support_dossiers.motif).
export const MOTIFS = Object.freeze(['colis', 'livraison', 'facture', 'paiement', 'compte', 'pre_alerte',
                                     'reclamation', 'autre']);
const REFERENCE = /^[A-Za-z0-9-]{3,60}$/;
// Au plus ce nombre d'appels d'outils par réponse du modèle, et d'événements par tour.
const APPELS_PAR_REPONSE = 4;
const EVENEMENTS_PAR_TOUR = 20;

export const TAILLE_MAX_CORPS = 16384;
// Essai A3 : les jetons que peut compter un fournisseur hébergé (des nombres seulement), et la taille au plus
// de son « etat » opaque (audit avant exécution du 25/12/2026 : borné et vérifié avant d'être gardé).
const CLES_JETONS = Object.freeze(['entree', 'entree_cache_lue', 'entree_cache_ecrite', 'sortie', 'reflexion']);
export const ETAT_ELEMENTS_MAX = 64;
export const ETAT_TAILLE_MAX = 262144;

/** Les jetons d'une réponse (ou d'une erreur payée), nombres entiers positifs seulement ; null si aucun. */
function jetonsLus(j) {
  if (!j || typeof j !== 'object') return null;
  const lus = {};
  for (const k of CLES_JETONS) {
    const v = Number(j[k]);
    if (Number.isFinite(v) && v > 0) lus[k] = Math.round(v);
  }
  return Object.keys(lus).length ? lus : null;
}

/** L'« etat » d'un fournisseur : une liste d'objets, bornée en nombre et en taille ; sinon MODEL_UNAVAILABLE. */
function etatBorne(etat) {
  if (etat === undefined) return undefined;
  let taille = Infinity;
  try { taille = JSON.stringify(etat).length; } catch { /* circulaire ou illisible */ }
  if (!Array.isArray(etat) || etat.length > ETAT_ELEMENTS_MAX || !etat.every((e) => e && typeof e === 'object' && !Array.isArray(e))
      || taille > ETAT_TAILLE_MAX) {
    throw new ErreurAssistant('MODEL_UNAVAILABLE', 'état du fournisseur hors bornes');
  }
  return etat;
}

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

/** Le même code pour la console du serveur, chiffres admis (HTTP_500) : la base, elle, les refuse. */
function codeConsole(code) {
  return typeof code === 'string' && /^[A-Za-z][A-Za-z0-9_]{1,39}$/.test(code) ? code : 'ERREUR';
}

/** La demande du navigateur, vérifiée champ par champ ; lève INVALID_REQUEST. */
export function lireDemande(corps) {
  if (!corps || typeof corps !== 'object' || Array.isArray(corps)) throw new ErreurAssistant('INVALID_REQUEST', 'objet attendu');
  for (const cle of Object.keys(corps)) {
    if (!CHAMPS.has(cle)) throw new ErreurAssistant('INVALID_REQUEST', `champ inconnu : ${cle.slice(0, 40)}`);
  }
  const { message: texte, conversation = null, langue = null, module = null, cle = null, mode = null,
          visiteur = null, action = null, motif = null, reference = null, verification = null } = corps;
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
  if (visiteur !== null && (typeof visiteur !== 'string' || !UUID.test(visiteur))) {
    throw new ErreurAssistant('INVALID_REQUEST', 'installation illisible');
  }
  if (action !== null && action !== 'dossier') throw new ErreurAssistant('INVALID_REQUEST', 'action inconnue');
  // L'anti-robot (Cloudflare Turnstile) : le jeton du défi, joint par la page d'un visiteur
  if (verification !== null && !jetonLisible(verification)) throw new ErreurAssistant('INVALID_REQUEST', 'vérification illisible');
  if (action === null && (motif !== null || reference !== null)) {
    throw new ErreurAssistant('INVALID_REQUEST', 'motif et référence vont avec une demande d\'aide');
  }
  if (action === 'dossier') {
    if (!MOTIFS.includes(motif)) throw new ErreurAssistant('INVALID_REQUEST', 'motif inconnu');
    if (reference !== null && (typeof reference !== 'string' || !REFERENCE.test(reference))) {
      throw new ErreurAssistant('INVALID_REQUEST', 'référence illisible');
    }
    if (mode !== null || module !== null) throw new ErreurAssistant('INVALID_REQUEST', 'champ en trop');
  }
  return { message: texte, conversation, langue, module, cle, mode, visiteur, action, motif, reference, verification };
}

/** Le rôle porté par un jeton (lecture seule, sans vérification : la base vérifie). */
export function roleDuJeton(jeton) {
  try {
    const partie = jeton.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const brut = atob(partie);
    const role = JSON.parse(brut)?.role;
    return typeof role === 'string' ? role : null;
  } catch {
    return null;
  }
}

/**
 * Vrai si le jeton présenté n'est que la clé publique du projet : l'ancienne (un JWT de rôle « anon ») ou
 * la nouvelle (`sb_publishable_…`, qui n'est pas un JWT). Le site l'envoie comme jeton quand personne n'est
 * connecté (api.js, assistantClientBase) : ce n'est pas un compte, c'est un visiteur. Une clé secrète
 * (`sb_secret_…`) n'est jamais prise pour un visiteur : elle reste un « jeton » illisible, refusé.
 */
export function estClePublique(jeton) {
  return typeof jeton === 'string'
    && (/^sb_publishable_[A-Za-z0-9_-]{1,200}$/.test(jeton) || roleDuJeton(jeton) === 'anon');
}

/**
 * Phase 5 : l'empreinte d'adresse d'un visiteur, pour son quota : 16 signes de
 * SHA-256(adresse | jour UTC). L'adresse elle-même n'est ni gardée ni transmise.
 */
export async function adresseVisiteur(entetes = {}, maintenant = Date.now()) {
  const brute = String(entetes['cf-connecting-ip'] || entetes['x-real-ip']
                       || String(entetes['x-forwarded-for'] || '').split(',')[0] || '').trim();
  if (!brute || brute.length > 64) return null;
  const jour = new Date(maintenant).toISOString().slice(0, 10);
  return (await empreinte(`${brute}|${jour}`)).slice(0, 16);
}

/**
 * Une recherche rendue au modèle sans lui redonner en entier une fiche qu'il a déjà (24/12/2026) : un modèle
 * local qui répétait la même recherche recevait deux fois les mêmes fiches, dépassait sa mémoire de contexte, et
 * Ollama coupait le début de la demande. Seule une fiche STRICTEMENT identique est raccourcie (son id, son titre et
 * une marque) ; une fiche nouvelle ou changée passe en entier. « connues » est complété au passage.
 */
export function sansFichesRepetees(donnees, connues) {
  if (!Array.isArray(donnees?.fiches)) return donnees;
  let repetees = 0;
  const fiches = donnees.fiches.map((f) => {
    const texte = JSON.stringify(f);
    if (!connues.has(texte)) {
      connues.add(texte);
      return f;
    }
    repetees += 1;
    return { id: f?.id, titre: f?.titre, deja_fournie: true };
  });
  if (!repetees) return donnees;
  return { ...donnees, fiches,
           note: 'Une fiche marquée « deja_fournie » est disponible : son contenu complet t\'a déjà été donné plus haut. '
             + 'Réponds avec ce contenu, sans relancer la même recherche.' };
}

/**
 * La décision du répondeur sans IA, revérifiée avant d'aller au navigateur : un genre connu, et seulement des
 * fiches que la base a rendues à CETTE session (id et titre de la base, jamais ceux qu'aurait écrits le modèle).
 */
export function decisionRepondeur(brute, fiches) {
  const parId = new Map((Array.isArray(fiches) ? fiches : []).filter((f) => typeof f?.id === 'string').map((f) => [f.id, f]));
  const genre = brute?.genre;
  if (genre === 'reponse' && parId.has(brute.fiche)) {
    return { genre, fiche: brute.fiche, titre: String(parId.get(brute.fiche).titre ?? '') };
  }
  if (genre === 'choix' && Array.isArray(brute.choix)) {
    const choix = brute.choix.filter((c) => parId.has(c?.id)).slice(0, 3)
      .map((c) => ({ id: c.id, titre: String(parId.get(c.id).titre ?? '') }));
    if (choix.length) return { genre, choix };
  }
  if (genre === 'suivi' && typeof brute.numero === 'string' && /^GSE-\d{4,12}-(HT|DO|US)$/.test(brute.numero)) {
    return { genre, numero: brute.numero };
  }
  return { genre: 'aucune' };
}

// Les sources d'une réponse du répondeur : la fiche montrée, ou les fiches proposées dans leur ordre ; aucune sinon
function sourcesRepondeur(decision, sources) {
  const ids = decision.genre === 'reponse' ? [decision.fiche]
    : decision.genre === 'choix' ? decision.choix.map((c) => c.id) : [];
  return ids.map((id) => sources.find((s) => s.id === id)).filter(Boolean);
}

/**
 * Un assistant pour UN contexte (« client » ou « equipe »).
 * @param {object} o
 * @param {'client'|'equipe'} o.contexte
 * @param {{ repondre(demande): Promise<object> }} o.modele
 * @param {(o: { jeton: string, contexte: string }) => { appeler(f, a): Promise<any> }} o.transportPour
 * @param {string[]} [o.origines] origines autorisées (CORS)
 * @param {(evenement: object) => void} [o.consigner]
 * @param {null | ((o: { jeton: string, entetes: object }) => Promise<{ ok: boolean, raison: string }>)} [o.verifierRobot]
 *   l'anti-robot du canal des visiteurs (turnstile.mjs) ; null : éteint
 */
export function creerAssistant({ contexte, modele, transportPour, origines = [], consigner = consignerConsole,
                                 maintenant = () => Date.now(), essai = false, verifierRobot = null }) {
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
    // Un refus d'avant la base : consigné (code seul), pour qu'un abus se voie au journal
    const refuser = (code, langue) => {
      consigner({ evenement: 'refus', contexte, resultat: codeConsole(code) });
      return echec(code, langue);
    };
    if (methode !== 'POST') return refuser('METHOD_NOT_ALLOWED', 'fr');

    // 1. La demande
    let demande;
    try {
      demande = lireDemande(corps);
      // Les modes de formation sont ceux de l'équipe : l'assistant des clients n'en connaît aucun
      if (demande.mode !== null && contexte !== 'equipe') throw new ErreurAssistant('INVALID_REQUEST', 'mode réservé à l\'équipe');
      // Phase 5 : le visiteur et la demande d'aide sont ceux de l'assistant des clients
      if (contexte === 'equipe' && (demande.visiteur !== null || demande.action !== null)) {
        throw new ErreurAssistant('INVALID_REQUEST', 'champ réservé à l\'assistant des clients');
      }
    } catch (e) {
      return refuser(codePublic(e), LANGUES.includes(corps?.langue) ? corps.langue : 'fr');
    }
    const detectee = detecterLangue(demande.message).langue;
    const langueAvant = choisirLangue({ explicite: demande.langue, detectee });

    // 2. Le jeton du compte connecté : sans lui, rien ne part vers la base — sauf, pour
    // l'assistant des clients (Phase 5), le canal des VISITEURS : pas de jeton de compte
    // (ou la clé publique, ancienne ou nouvelle), une installation, et la base qui revérifie tout.
    let jeton = /^Bearer\s+(\S+)$/i.exec(String(entetes.authorization || ''))?.[1] ?? null;
    if (estClePublique(jeton)) jeton = null;
    let effectif = contexte;
    let adresse = null;
    if (!jeton) {
      if (contexte !== 'client') return refuser('NOT_AUTHENTICATED', langueAvant);
      if (demande.action === 'dossier') return refuser('ESCALATION_REQUIRES_ACCOUNT', langueAvant);
      if (demande.visiteur === null) return refuser('NOT_AUTHENTICATED', langueAvant);
      effectif = 'visiteur';
      // L'anti-robot, s'il est allumé : la première question d'une conversation de visiteur porte le
      // jeton d'un défi réussi, vérifié chez Cloudflare avant tout appel à la base. Les questions
      // suivantes n'en portent pas : la conversation appartient à son installation et ses quotas
      // tiennent (turnstile.mjs). Une panne de la vérification ferme : rien ne part vers la base.
      if (verifierRobot && demande.conversation === null) {
        if (demande.verification === null) return refuser('BOT_CHECK_REQUIRED', langueAvant);
        let verdict;
        try { verdict = await verifierRobot({ jeton: demande.verification, entetes }); } catch { verdict = { ok: false, raison: 'indisponible' }; }
        if (!verdict?.ok) {
          consigner({ evenement: 'anti-robot', contexte: effectif, resultat: codeConsole(String(verdict?.raison || 'refuse')) });
          return echec(verdict?.raison === 'indisponible' || verdict?.raison === 'reglage' ? 'BOT_CHECK_UNAVAILABLE' : 'BOT_CHECK_FAILED',
                       langueAvant);
        }
      }
      adresse = await adresseVisiteur(entetes, maintenant());
    }
    let transport;
    try {
      transport = transportPour(effectif === 'visiteur'
        ? { jeton: null, contexte: effectif, visiteur: demande.visiteur, adresse }
        : { jeton, contexte: effectif });
    } catch (e) {
      consigner({ evenement: 'transport', contexte: effectif, resultat: codeConsole(e?.code) });
      return echec(codePublic(e), langueAvant);
    }

    // 2 bis. Phase 5 : la demande d'aide humaine. C'est la PERSONNE qui la fait (son
    // bouton), pas le modèle : aucun tour, aucun modèle, elle marche même sans fournisseur.
    // La base vérifie le compte, la conversation, la référence, les plafonds ; le statut
    // rendu est celui de la base (« ouvert » : enregistrée, personne ne l'a encore prise).
    if (demande.action === 'dossier') {
      try {
        const r = await transport.appeler('assistant_demander_dossier', {
          p_contexte: effectif, p_conversation: demande.conversation, p_motif: demande.motif,
          p_resume: demande.message, p_reference: demande.reference, p_langue: demande.langue ?? detectee,
          p_cle: demande.cle
        });
        consigner({ evenement: 'dossier', contexte: effectif, resultat: r?.deja ? 'DEJA' : 'OUVERT',
                    duree_ms: maintenant() - debut });
        return repondre(200, { dossier: r?.dossier ?? null, deja: r?.deja === true, langue: langueAvant,
                               conversation: demande.conversation });
      } catch (e) {
        consigner({ evenement: 'dossier', contexte: effectif, resultat: codeConsole(e?.code), duree_ms: maintenant() - debut });
        return echec(codePublic(e), langueAvant);
      }
    }

    // 3. Ouvrir le tour : la base vérifie le droit, la limite et la conversation
    let tour;
    try {
      tour = await transport.appeler('assistant_ouvrir_tour', {
        p_contexte: effectif,
        p_conversation: demande.conversation,
        p_message: demande.message,
        p_langue: demande.langue ?? detectee,
        p_module: demande.module,
        p_cle: demande.cle
      });
    } catch (e) {
      consigner({ evenement: 'ouverture', contexte: effectif, resultat: codeConsole(e?.code), duree_ms: maintenant() - debut });
      return echec(codePublic(e), langueAvant);
    }
    if (!tour?.ok) {
      const extra = tour?.reessayer_dans_s ? { reessayer_dans_s: tour.reessayer_dans_s } : {};
      consigner({ evenement: 'ouverture', contexte: effectif, resultat: codeConsole(tour?.code) });
      return echec(tour?.code || 'INTERNAL_ERROR', langueAvant, extra);
    }
    if (tour.deja) return echec('DUPLICATE_REQUEST', langueAvant, { conversation: tour.conversation });

    const langue = choisirLangue({ explicite: demande.langue, detectee, profil: tour.utilisateur?.langue });
    const ctx = Object.freeze({ contexte: effectif, langue, module: demande.module });
    const permissions = Array.isArray(tour.utilisateur?.permissions) ? tour.utilisateur.permissions : [];
    const outils = outilsDuContexte(effectif, permissions);
    const evenements = [];
    const utilises = [];
    const fichesConnues = new Set();
    let sources = [];
    let fichesTrouvees = [];
    let decision = null;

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
        return { id, nom, donnees: nom === 'rechercher_connaissances' ? sansFichesRepetees(resultat, fichesConnues) : resultat };
      } catch (e) {
        evenements.push({ evenement: 'erreur', outil: nom, empreinte: marque, resultat: codeJournal(e?.code),
                          duree_ms: Math.max(0, maintenant() - t0) });
        return { id, nom, erreur: codeJournal(e?.code) };
      }
    }

    // 4. Les fiches, puis le modèle et ses outils
    let reponse = null;
    let erreurTour = null;
    let appelsModele = 0;
    const jetons = { entree: 0, sortie: 0, reflexion: 0 };
    // Essai A3 : les jetons de CHAQUE appel au modèle (le prix peut dépendre de la taille d'une demande), y
    // compris ceux d'une réponse payée puis rejetée ; un appel sans jetons connus compte comme « inconnu »
    const parAppel = [];
    const noterJetons = (j) => {
      const lus = jetonsLus(j);
      parAppel.push(lus ?? { inconnu: true });
      if (lus) for (const k of CLES_JETONS) if (lus[k]) jetons[k] = (jetons[k] ?? 0) + lus[k];
    };
    try {
      const recherche = await executer({ id: 'recherche-initiale', nom: 'rechercher_connaissances',
                                         entree: { question: demande.message.slice(0, 500) } });
      const fiches = Array.isArray(recherche.donnees?.fiches) ? recherche.donnees.fiches : [];
      fichesTrouvees = fiches;
      // Phase 2 : la langue servie (repli en français signalé) et la date de vérification suivent
      // la fiche jusqu'à la réponse, pour que l'écran puisse dire d'où vient ce qu'il affiche
      // (absentes d'une base de Phase 1 : alors rien de plus)
      sources = fiches.map((f) => ({ id: f.id, titre: f.titre, source: f.source, version: f.version,
                                     ...(f.langue ? { langue: f.langue, langue_de_repli: f.langue_de_repli === true } : {}),
                                     ...(f.verifie_le ? { verifie_le: f.verifie_le } : {}) }));
      const systeme = construireConsignes({ contexte: effectif, langue, module: demande.module, mode: demande.mode, fiches });
      const messages = (Array.isArray(tour.historique) ? tour.historique : [])
        .map((h) => ({ role: h.role === 'assistant' ? 'assistant' : 'utilisateur', contenu: String(h.contenu ?? '') }));
      const toursMax = Number.isInteger(tour.limites?.tours_outils_max) ? tour.limites.tours_outils_max : 4;
      for (let n = 0; ; n += 1) {
        let r;
        try {
          // Le répondeur sans IA (repondeur.mjs) choisit parmi les fiches déjà trouvées : il reçoit la question
          // et ces fiches, et aucun outil. Les modèles d'IA reçoivent exactement ce qu'ils recevaient avant.
          r = await modele.repondre(modele?.repondeur === true
            ? { systeme, messages, outils: [], langue, question: demande.message, fiches }
            : { systeme, messages, outils, langue });
        } catch (e) {
          // Une réponse payée puis rejetée (refus, arrêt incomplet) porte ses jetons : on les compte
          if (e?.jetons) { appelsModele += 1; noterJetons(e.jetons); }
          // Une panne sans jetons ni refus HTTP (délai, réseau, réponse illisible) : le fournisseur a pu facturer
          else if (e?.code === 'MODEL_UNAVAILABLE' && e?.sansFrais !== true) { appelsModele += 1; parAppel.push({ inconnu: true }); }
          throw e;
        }
        appelsModele += 1;
        noterJetons(r?.jetons);
        const appels = Array.isArray(r?.appels) ? r.appels : [];
        if (!appels.length) {
          if (typeof r?.texte !== 'string') throw new ErreurAssistant('MODEL_UNAVAILABLE', 'réponse du modèle illisible');
          reponse = r.texte;
          if (modele?.repondeur === true) decision = decisionRepondeur(r.repondeur, fichesTrouvees);
          break;
        }
        if (n >= toursMax) {
          erreurTour = 'TOOL_LIMIT_REACHED';
          break;
        }
        const retenus = appels.slice(0, APPELS_PAR_REPONSE);
        // « etat » : ce que le fournisseur exige de recevoir tel quel au tour suivant (réflexion signée,
        // raisonnement chiffré). Opaque : le noyau ne le lit pas, ne le journalise pas, ne le renvoie jamais
        // au navigateur ; il disparaît avec le tour.
        const etat = etatBorne(r?.etat);
        messages.push({ role: 'assistant', appels: retenus.map((a) => ({ id: a?.id, nom: a?.nom, entree: a?.entree })),
                        ...(etat !== undefined ? { etat } : {}) });
        const resultats = [];
        for (const appel of retenus) resultats.push(await executer(appel));
        messages.push({ role: 'outil', resultats });
      }
    } catch (e) {
      erreurTour = e?.code === 'MODEL_UNAVAILABLE' ? 'MODEL_UNAVAILABLE' : codeJournal(e?.code).toUpperCase();
      if (!/^[A-Z_]{3,40}$/.test(erreurTour)) erreurTour = 'INTERNAL_ERROR';
      // Essai A3 sur la pile locale seulement : la cause d'une panne du modèle (« Anthropic a répondu 400 »),
      // écrite par l'adaptateur sans rien de la réponse ni de la clé, aide à lire le premier vrai appel
      consigner({ evenement: 'modele', contexte: effectif, resultat: erreurTour,
                  ...(essai === true && erreurTour === 'MODEL_UNAVAILABLE' && typeof e?.detail === 'string'
                    ? { cause: e.detail.slice(0, 120) } : {}) });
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
          p_contexte: effectif, p_conversation: tour.conversation, p_evenements: evenements.slice(0, EVENEMENTS_PAR_TOUR)
        });
      }
    } catch (e) {
      consigner({ evenement: 'journal', contexte: effectif, resultat: codeConsole(e?.code) });
    }
    try {
      await transport.appeler('assistant_clore_tour', {
        p_contexte: effectif, p_message: tour.message, p_reponse: erreurTour ? null : texte,
        p_langue: langue, p_outils: outilsUtilises, p_erreur: erreurTour
      });
    } catch (e) {
      consigner({ evenement: 'cloture', contexte: effectif, resultat: codeConsole(e?.code) });
    }
    consigner({ evenement: 'tour', contexte: effectif, resultat: erreurTour ?? 'REPONDU', duree_ms: maintenant() - debut,
                outils: outilsUtilises.length, refus: evenements.filter((e) => e.evenement === 'refus').length });

    // Essai A3 sur la pile locale seulement (serveur.mjs ne pose « essai » qu'alors) : le modèle et les jetons
    // comptés, appel par appel, pour mesurer le coût — aussi après une limite d'outils ou une panne, car ces
    // appels-là sont facturés comme les autres
    const mesure = essai === true
      ? { essai: { modele: String(modele?.nom ?? ''), appels_modele: appelsModele, jetons, par_appel: parAppel } } : {};
    if (erreurTour === 'TOOL_LIMIT_REACHED') {
      return repondre(200, { conversation: tour.conversation, message: tour.message, langue, incomplet: true,
                             reponse: message('TOOL_LIMIT_REACHED', langue), outils: outilsUtilises, sources: [], ...mesure });
    }
    if (erreurTour) return echec(erreurTour, langue, { conversation: tour.conversation, ...mesure });
    return repondre(200, { conversation: tour.conversation, message: tour.message, langue, reponse: texte,
                           outils: outilsUtilises, sources: decision ? sourcesRepondeur(decision, sources) : sources,
                           ...(decision ? { repondeur: decision } : {}), lu_le: new Date(maintenant()).toISOString(),
                           ...(effectif === 'visiteur' ? { visiteur: true } : {}), ...mesure });
  };
}
