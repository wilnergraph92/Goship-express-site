// GoShip AI, Phase 1 — bout en bout : le noyau des fonctions Edge, une vraie API
// PostgREST (avec la fonction avant requête) et la base jetable de essai-goship-ai.py.
// Lancé PAR essai-goship-ai.py (section K), qui démarre la base et PostgREST et passe
// les jetons par l'environnement. Le modèle est simulé : aucun fournisseur d'IA.
// Chaque vérification écrit une ligne « VERIF<TAB>1|0<TAB>titre<TAB>obtenu », que le
// banc Python compte avec les siennes.
// Le même script vise aussi un projet Supabase d'essai (autorisation écrite seulement) :
// PGRST_URL = adresse du projet, PGRST_PREFIXE = /rest/v1, GOSHIP_CLE_API = clé PUBLIQUE.
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ICI = dirname(fileURLToPath(import.meta.url));
const PARTAGE = join(ICI, '..', 'goship-ai', 'supabase', 'functions', '_shared');
const { creerGestionnaire } = await import(join(PARTAGE, 'serveur.mjs'));
const { modeleSimule, modeleAbsent } = await import(join(PARTAGE, 'modele.mjs'));

const URL_API = process.env.PGRST_URL;
const PREFIXE = process.env.PGRST_PREFIXE ?? '';
const CLE = process.env.GOSHIP_CLE_API || 'cle-publique-essai';
const J = {
  marie: process.env.JETON_MARIE, employe: process.env.JETON_EMPLOYE, faux: process.env.JETON_FAUX,
  gerant: process.env.JETON_GERANT
};
const env = { SUPABASE_URL: URL_API, SUPABASE_ANON_KEY: CLE };

function verifier(titre, obtenu, attendu) {
  const bon = JSON.stringify(obtenu) === JSON.stringify(attendu);
  console.log(['VERIF', bon ? '1' : '0', titre, JSON.stringify(obtenu).slice(0, 120),
               bon ? '' : 'attendu ' + JSON.stringify(attendu)].join('\t'));
}

async function edge(contexte, jeton, corps, modele) {
  const gerer = creerGestionnaire({ contexte, env, modele, prefixe: PREFIXE, consigner: () => {} });
  const entetes = { 'Content-Type': 'application/json' };
  if (jeton) entetes.Authorization = `Bearer ${jeton}`;
  const r = await gerer(new Request(`http://edge/assistant-${contexte}`, { method: 'POST', headers: entetes, body: JSON.stringify(corps) }));
  return { statut: r.status, corps: await r.json() };
}

// Un appel DIRECT à PostgREST, comme le ferait quelqu'un qui contourne l'Edge
async function brut(chemin, { jeton = null, contexte = null, corps = {}, methode = 'POST' } = {}) {
  const entetes = { apikey: CLE, 'Content-Type': 'application/json' };
  if (jeton) entetes.Authorization = `Bearer ${jeton}`;
  if (contexte) entetes['x-goship-assistant'] = contexte;
  const r = await fetch(URL_API + PREFIXE + chemin, { method: methode, headers: entetes, body: methode === 'GET' ? undefined : JSON.stringify(corps) });
  let c = null;
  try { c = await r.json(); } catch { c = null; }
  return { statut: r.status, message: c?.message ?? null, code: c?.code ?? null, corps: c };
}

// 1. Le client : un tour complet à travers PostgREST
let r = await edge('client', J.marie, { message: 'Bonjou, kijan pou m fè yon pre-alèt ?', cle: 'bout-en-bout-0001' },
                   modeleSimule([{ texte: 'Mwen pa gen enfòmasyon sa a pou kounye a.' }]));
verifier('client : tour complet par la vraie API (200, réponse, créole)', [r.statut, r.corps.langue, Boolean(r.corps.conversation)],
         [200, 'ht', true]);
console.log('CONVERSATION\t' + r.corps.conversation);
const rejeu = await edge('client', J.marie, { message: 'Bonjou, kijan pou m fè yon pre-alèt ?', cle: 'bout-en-bout-0001',
                                              conversation: r.corps.conversation }, modeleSimule([{ texte: 'x' }]));
verifier('client : la même requête rejouée → 409 DUPLICATE_REQUEST', [rejeu.statut, rejeu.corps.erreur?.code], [409, 'DUPLICATE_REQUEST']);

// 2. Le client et l'outil de l'équipe : refusé par le catalogue, la base n'est pas appelée
r = await edge('client', J.marie, { message: 'Quelles sont mes permissions ?' },
               modeleSimule([{ appels: [{ id: 'a', nom: 'mes_permissions', entree: {} }] }, { texte: 'Je ne peux pas.' }]));
verifier('client : l\'outil de l\'équipe est refusé, le tour aboutit', [r.statut, r.corps.outils], [200, ['rechercher_connaissances']]);

// 3. L'équipe : l'outil lit la vraie base, avec le rôle et la session de l'employé
const modeleEquipe = modeleSimule([{ appels: [{ id: 'a', nom: 'mes_permissions', entree: {} }] },
                                   (d) => ({ texte: 'Rôle lu : ' + d.messages.at(-1).resultats[0].donnees.role })]);
r = await edge('equipe', J.employe, { message: 'Qu\'est-ce que je peux faire dans le tableau de bord ?', module: 'colis' }, modeleEquipe);
verifier('équipe : l\'outil « mes permissions » lit la vraie base (rôle employe)', [r.statut, r.corps.reponse], [200, 'Rôle lu : employe']);
verifier('équipe : le modèle a reçu les outils que les permissions de l\'employé ouvrent', modeleEquipe.recus[0].outils.map((o) => o.nom),
         ['rechercher_connaissances', 'mes_permissions', 'colis_situation', 'colis_a_traiter', 'clients_situation',
          'factures_impayees']);

// 4. Un client sur l'assistant de l'équipe ; un jeton falsifié ; pas de jeton
r = await edge('equipe', J.marie, { message: 'Bonjour' }, modeleSimule([{ texte: 'x' }]));
verifier('un client sur l\'assistant de l\'équipe → 403 PERMISSION_DENIED', [r.statut, r.corps.erreur?.code], [403, 'PERMISSION_DENIED']);
r = await edge('client', J.faux, { message: 'Bonjour' }, modeleSimule([{ texte: 'x' }]));
verifier('jeton falsifié → 401 NOT_AUTHENTICATED (refusé par PostgREST)', [r.statut, r.corps.erreur?.code], [401, 'NOT_AUTHENTICATED']);
r = await edge('client', null, { message: 'Bonjour' }, modeleSimule([{ texte: 'x' }]));
verifier('sans jeton → 401, sans requête', [r.statut, r.corps.erreur?.code], [401, 'NOT_AUTHENTICATED']);

// 5. Sans fournisseur d'IA : 503, et le tour est clos en erreur dans la base
r = await edge('client', J.marie, { message: 'Where is my package?' }, modeleAbsent());
verifier('sans fournisseur : 503 MODEL_UNAVAILABLE, en anglais', [r.statut, r.corps.erreur?.code, r.corps.erreur?.message?.startsWith('The assistant')],
         [503, 'MODEL_UNAVAILABLE', true]);

// 6. Contourner l'Edge : la base refuse d'elle-même (deuxième couche)
const ECRITURES = {
  creer_colis: { p_colis: { description: 'x' } },
  enregistrer_paiement: { p_facture: '00000000-0000-0000-0000-000000000000', p_paiement: {} },
  mon_resume: {}, mes_permissions: {}, vue_generale: { p_periode: '30j' }
};
for (const [f, args] of Object.entries(ECRITURES)) {
  const b = await brut(`/rpc/${f}`, { jeton: J.marie, contexte: 'client', corps: args });
  verifier(`descendu en goship_assistant, PostgREST refuse ${f}`, [b.statut >= 400, b.code], [true, '42501']);
}
for (const t of ['colis', 'clients', 'factures', 'assistant_messages', 'assistant_journal']) {
  const b = await brut(`/${t}?select=*`, { jeton: J.marie, contexte: 'client', methode: 'GET' });
  verifier(`descendu en goship_assistant, PostgREST refuse la table ${t}`, [b.statut >= 400, b.code], [true, '42501']);
}
let b = await brut('/colis', { jeton: J.marie, contexte: 'client', corps: { description: 'x' } });
verifier('… et l\'écriture directe dans colis', [b.statut >= 400, b.code], [true, '42501']);
b = await brut('/rpc/assistant_ouvrir_tour', { jeton: J.marie, corps: { p_contexte: 'client', p_conversation: null, p_message: 'x' } });
verifier('sans l\'en-tête, le compte connecté n\'atteint pas le catalogue', [b.statut >= 400, b.code], [true, '42501']);
b = await brut('/rpc/assistant_ouvrir_tour', { contexte: 'client', corps: { p_contexte: 'client', p_conversation: null, p_message: 'x' } });
verifier('un visiteur avec l\'en-tête : ASSISTANT_CHANNEL_REFUSED', b.message, 'ASSISTANT_CHANNEL_REFUSED');
b = await brut('/rpc/assistant_ouvrir_tour', { jeton: J.employe, contexte: 'client', corps: { p_contexte: 'equipe', p_conversation: null, p_message: 'x' } });
verifier('en-tête « client », contexte « equipe » demandé : CONTEXT_MISMATCH', b.message, 'CONTEXT_MISMATCH');
b = await brut('/rpc/assistant_sante', { jeton: J.gerant, corps: {} });
verifier('santé de l\'assistant : refusée sans audit_logs.view (gérant, employé)', b.message, 'PERMISSION_DENIED');
b = await brut('/rpc/mon_resume', { jeton: J.marie, corps: {} });
verifier('témoin : sans l\'en-tête, le client lit bien son résumé (la descente ne change rien au site)', b.statut, 200);
