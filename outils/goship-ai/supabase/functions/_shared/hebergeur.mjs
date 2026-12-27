// GoShip AI — ce que partagent les adaptateurs des fournisseurs hébergés (Anthropic, OpenAI, Google).
//
// Autorisation du propriétaire du 25/12/2026 : « Autoriser l'essai » comparatif de la décision A3
// (GOSHIP-AI-A3-INFRASTRUCTURE-DECISION.md, section 11) — sur la PILE LOCALE seulement, avec des données
// fictives. Rien ici n'autorise un projet hébergé (E, préproduction, production) : serveur.mjs refuse
// ces adaptateurs dès que SUPABASE_URL n'est pas locale, comme pour Ollama.
//
// Garde-fous communs, tous éprouvés par essai-goship-ai-fournisseurs.mjs :
//   - une LISTE FERMÉE de modèles par fournisseur (ceux de l'essai) : un modèle plus cher, ou un nom mal
//     tapé, est refusé à la création, avant tout appel ;
//   - la clé du fournisseur vient de l'environnement de la fonction, n'est jamais recopiée dans une erreur,
//     un journal ou une réponse, et n'est envoyée qu'à l'adresse fixe du fournisseur (aucune adresse
//     configurable : on ne peut pas détourner la clé vers un autre serveur) ;
//   - délai borné (sous les 150 s de Supabase), redirections refusées, réponse plafonnée à 1 Mio ;
//   - toute panne (réseau, délai, 4xx, 5xx, réponse illisible) devient MODEL_UNAVAILABLE ; seul le statut
//     HTTP figure dans le message interne, jamais le corps de la réponse (il pourrait recopier la demande) ;
//   - le modèle ne reçoit que ce que le noyau lui donne ; ses appels d'outils repassent par le noyau
//     (catalogue fermé, schéma strict, permissions dans la base avec le jeton de l'utilisateur).
//
// Le contrat reste celui de modele.mjs : repondre({ systeme, messages, outils, langue }) rend { texte } ou
// { appels }. Deux champs facultatifs s'y ajoutent, que le noyau sait porter sans les lire :
//   - etat : ce que le fournisseur exige de recevoir tel quel au tour suivant (blocs de réflexion signés
//     d'Anthropic, éléments de raisonnement chiffrés d'OpenAI, étapes signées de Gemini). Opaque, gardé
//     le temps du tour seulement, jamais renvoyé au client ni journalisé ;
//   - jetons : { entree, sortie, reflexion } comptés par le fournisseur, pour mesurer le coût de l'essai.

import { ErreurAssistant } from './erreurs.mjs';

export const TAILLE_MAX_REPONSE = 1024 * 1024;
export const DELAI_PAR_DEFAUT_MS = 60000;
// Une fonction Edge hébergée coupe à 150 s sans réponse : le modèle doit avoir rendu bien avant
export const DELAI_MAX_MS = 120000;
// Réflexion comprise (elle compte dans la sortie chez Anthropic et Gemini) ; une réponse du noyau tient en bien moins
export const SORTIE_MAX_JETONS = 4096;

/** Les modèles de l'essai, par fournisseur (section 11 du rapport A3). Rien d'autre n'est accepté. */
export const MODELES_ESSAI = Object.freeze({
  anthropic: Object.freeze(['claude-haiku-5-5', 'claude-sonnet-5-6']),
  openai: Object.freeze(['gpt-6-luna', 'gpt-6.1-terra', 'gpt-6.2-sol']),
  gemini: Object.freeze(['gemini-3.5-flash-lite', 'gemini-helium'])
});

/** Le niveau de réflexion demandé : bas par défaut (coût, rapidité) ; un niveau plus haut se mesure. */
export const EFFORTS = Object.freeze(['low', 'medium', 'high']);

/** Vérifie le fournisseur et le modèle ; lève PROVIDER_MODEL_REFUSED (erreur de configuration). */
export function modeleAutorise(fournisseur, modele) {
  const liste = MODELES_ESSAI[fournisseur];
  if (!liste) throw new ErreurAssistant('PROVIDER_REFUSED', 'fournisseur inconnu');
  if (!liste.includes(modele)) throw new ErreurAssistant('PROVIDER_MODEL_REFUSED', 'modèle hors de la liste de l\'essai');
  return modele;
}

/**
 * Vérifie la forme d'une clé sans jamais la recopier : non vide, d'un seul tenant, caractères imprimables,
 * longueur plausible. Lève PROVIDER_KEY_MISSING sinon.
 */
export function cleValide(cle) {
  const texte = typeof cle === 'string' ? cle : '';
  if (!/^[\x21-\x7e]{20,400}$/.test(texte)) throw new ErreurAssistant('PROVIDER_KEY_MISSING', 'clé du fournisseur absente ou illisible');
  return texte;
}

/** Le délai demandé, en millisecondes, borné ; lève PROVIDER_TIMEOUT_INVALID sinon. */
export function delaiValide(delaiMs) {
  if (!Number.isInteger(delaiMs) || delaiMs <= 0 || delaiMs > DELAI_MAX_MS) {
    throw new ErreurAssistant('PROVIDER_TIMEOUT_INVALID', 'délai du fournisseur hors bornes');
  }
  return delaiMs;
}

/** L'effort demandé ; lève PROVIDER_EFFORT_INVALID sinon. */
export function effortValide(effort) {
  if (!EFFORTS.includes(effort)) throw new ErreurAssistant('PROVIDER_EFFORT_INVALID', 'niveau de réflexion inconnu');
  return effort;
}

/**
 * Une réponse PAYÉE mais inutilisable (refus, arrêt avant la fin, texte vide) : MODEL_UNAVAILABLE, avec les
 * jetons comptés par le fournisseur, pour que le banc les compte quand même (audit avant exécution du 25/12/2026 :
 * une réponse rejetée coûte autant qu'une autre). Rien de la réponse n'est recopié.
 */
export function echecFacture(detail, jetons) {
  const e = new ErreurAssistant('MODEL_UNAVAILABLE', detail);
  if (jetons && typeof jetons === 'object') e.jetons = jetons;
  return e;
}

/** Un nombre de jetons lu dans une réponse : entier positif, sinon 0. */
export function nombre(valeur) {
  const n = Number(valeur);
  return Number.isFinite(n) && n > 0 ? Math.round(n) : 0;
}

/** Le résultat d'un outil, tel que le noyau le donne, en texte pour le fournisseur. */
export function resultatEnTexte(r) {
  return JSON.stringify(r?.erreur ? { erreur: r.erreur } : { donnees: r?.donnees ?? null });
}

/** Les arguments d'un appel d'outil : objet, ou texte JSON ; illisible → { illisible: true } (le noyau refusera). */
export function argumentsLus(valeur) {
  if (valeur && typeof valeur === 'object' && !Array.isArray(valeur)) return valeur;
  if (typeof valeur === 'string') {
    try {
      const objet = JSON.parse(valeur);
      if (objet && typeof objet === 'object' && !Array.isArray(objet)) return objet;
    } catch { /* illisible */ }
  }
  return { illisible: true };
}

/**
 * Le corps d'une réponse, lu morceau par morceau et abandonné dès qu'il dépasse TAILLE_MAX_REPONSE : une réponse
 * démesurée n'est jamais gardée en mémoire en entier (audit du 25/12/2026). Une longueur annoncée trop grande est
 * refusée avant toute lecture.
 */
async function lireBorne(reponse, nom) {
  const trop = () => new ErreurAssistant('MODEL_UNAVAILABLE', `réponse de ${nom} trop grande`);
  const annoncee = Number(reponse.headers?.get?.('content-length'));
  if (Number.isFinite(annoncee) && annoncee > TAILLE_MAX_REPONSE) {
    await reponse.body?.cancel?.().catch(() => {});
    throw trop();
  }
  const lecteur = reponse.body?.getReader?.();
  if (!lecteur) {
    const texte = await reponse.text();
    if (typeof texte !== 'string' || texte.length > TAILLE_MAX_REPONSE) throw trop();
    return texte;
  }
  const morceaux = [];
  let total = 0;
  for (;;) {
    const { done, value } = await lecteur.read();
    if (done) break;
    total += value.byteLength;
    if (total > TAILLE_MAX_REPONSE) {
      await lecteur.cancel().catch(() => {});
      throw trop();
    }
    morceaux.push(value);
  }
  const tout = new Uint8Array(total);
  let i = 0;
  for (const m of morceaux) { tout.set(m, i); i += m.byteLength; }
  return new TextDecoder('utf-8', { fatal: true }).decode(tout);
}

/**
 * Un appel HTTP POST au fournisseur, borné. Rend l'objet JSON lu ; toute panne lève MODEL_UNAVAILABLE.
 * « nom » ne sert qu'au message interne (« Anthropic a répondu 429 »).
 */
export async function appelerFournisseur({ nom, url, entetes, corps, fetch: chercher, delaiMs }) {
  const controle = new AbortController();
  const minuterie = setTimeout(() => controle.abort(), delaiMs);
  let reponse;
  let texte;
  try {
    reponse = await chercher(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...entetes },
      body: JSON.stringify(corps),
      signal: controle.signal,
      redirect: 'error'
    });
    // Une erreur n'est pas lue du tout (son corps pourrait recopier la demande) : on l'abandonne
    if (!reponse.ok) {
      await reponse.body?.cancel?.().catch(() => {});
      const e = new ErreurAssistant('MODEL_UNAVAILABLE', `${nom} a répondu ${reponse.status}`);
      // Une demande refusée par le fournisseur (statut HTTP d'erreur) n'a rien généré : rien à facturer.
      // Toute autre panne (délai, réseau, réponse illisible) laisse le coût INCONNU : le banc la compte comme telle.
      e.sansFrais = true;
      throw e;
    }
    texte = await lireBorne(reponse, nom);
  } catch (e) {
    if (e instanceof ErreurAssistant) throw e;
    throw new ErreurAssistant('MODEL_UNAVAILABLE', `${nom} ne répond pas (réseau, ou délai dépassé)`);
  } finally {
    clearTimeout(minuterie);
  }
  try {
    const donnees = JSON.parse(texte);
    if (!donnees || typeof donnees !== 'object') throw new Error('vide');
    return donnees;
  } catch {
    throw new ErreurAssistant('MODEL_UNAVAILABLE', `réponse de ${nom} illisible`);
  }
}

/** Les vérifications communes à la création d'un adaptateur ; rend les valeurs normalisées. */
export function parametresCommuns({ fournisseur, cle, modele, fetch: chercher, delaiMs, effort }) {
  modeleAutorise(fournisseur, modele);
  const cleLue = cleValide(cle);
  if (typeof chercher !== 'function') throw new Error('fetch indisponible');
  return { cle: cleLue, modele, chercher, delaiMs: delaiValide(delaiMs), effort: effortValide(effort) };
}
