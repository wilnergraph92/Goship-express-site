// GoShip AI, Phase 3 — bout en bout : le noyau des fonctions Edge, une vraie API PostgREST
// (avec la fonction avant requête) et la base jetable de essai-goship-ai-donnees.py, qui
// démarre la base et PostgREST et passe les jetons par l'environnement. Le modèle est
// simulé : aucun fournisseur d'IA. Chaque vérification écrit une ligne
// « VERIF<TAB>1|0<TAB>titre<TAB>obtenu », que le banc Python compte avec les siennes.
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ICI = dirname(fileURLToPath(import.meta.url));
const PARTAGE = join(ICI, '..', 'goship-ai', 'supabase', 'functions', '_shared');
const { creerGestionnaire } = await import(join(PARTAGE, 'serveur.mjs'));
const { modeleSimule } = await import(join(PARTAGE, 'modele.mjs'));

const URL_API = process.env.PGRST_URL;
const J = { employe: process.env.JETON_EMPLOYE, gerant: process.env.JETON_GERANT, marie: process.env.JETON_MARIE };
const ENCAISSE = JSON.parse(process.env.ENCAISSE);
const env = { SUPABASE_URL: URL_API, SUPABASE_ANON_KEY: 'cle-publique-essai' };

function verifier(titre, obtenu, attendu) {
  const bon = JSON.stringify(obtenu) === JSON.stringify(attendu);
  console.log(['VERIF', bon ? '1' : '0', titre, JSON.stringify(obtenu).slice(0, 120),
               bon ? '' : 'attendu ' + JSON.stringify(attendu)].join('\t'));
}

async function edge(contexte, jeton, corps, modele) {
  const gerer = creerGestionnaire({ contexte, env, modele, prefixe: '', consigner: () => {} });
  const r = await gerer(new Request(`http://edge/assistant-${contexte}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${jeton}` }, body: JSON.stringify(corps)
  }));
  return { statut: r.status, corps: await r.json() };
}

const dernier = (d) => d.messages.at(-1).resultats[0];

// 1. Le gérant : « combien avons-nous encaissé ce mois-ci ? » — l'outil lit la vraie base
let lu = null;
const modeleGerant = modeleSimule([
  { appels: [{ id: 'g1', nom: 'finances_periode', entree: { periode: 'mois' } }] },
  (d) => { lu = dernier(d).donnees; return { texte: `Encaissé : ${lu.donnees.encaisse.actuel} $ (${lu.source}).` }; }
]);
let r = await edge('equipe', J.gerant, { message: 'Combien avons-nous encaissé ce mois-ci ?' }, modeleGerant);
verifier('gérant : le tour aboutit, l\'outil des finances a lu la base', [r.statut, r.corps.outils.includes('finances_periode')], [200, true]);
verifier('… le chiffre est celui d\'Analytics, avec sa source et sa période', [lu?.donnees?.encaisse, lu?.periode?.code, lu?.source],
         [ENCAISSE, 'mois', 'analytics_finances (supabase-analytics.sql)']);
verifier('… le modèle a reçu les dix outils (toutes ses permissions)', modeleGerant.recus[0].outils.length, 10);

// 2. L'employé demande le revenu : ni proposé, ni exécuté ; la base n'est pas appelée pour lui
const modeleEmploye = modeleSimule([
  { appels: [{ id: 'e1', nom: 'finances_periode', entree: { periode: 'mois' } }] },
  (d) => ({ texte: 'Refus : ' + dernier(d).erreur })
]);
r = await edge('equipe', J.employe, { message: 'Quel est le revenu de ce mois ?' }, modeleEmploye);
verifier('employé : l\'outil des rapports ne lui est pas proposé', modeleEmploye.recus[0].outils.some((o) => o.nom === 'finances_periode'), false);
verifier('… le modèle qui le demande quand même reçoit TOOL_NOT_ALLOWED', [r.statut, r.corps.reponse], [200, 'Refus : TOOL_NOT_ALLOWED']);

// 3. L'employé : « quels colis sont en retard ? » — liste réelle, nom piégé rendu comme donnée
const modeleRetard = modeleSimule([
  { appels: [{ id: 'r1', nom: 'colis_a_traiter', entree: { liste: 'sans_mouvement', jours: 7 } }] },
  (d) => ({ texte: dernier(d).donnees.donnees.colis.map((c) => c.numero).join(',') })
]);
r = await edge('equipe', J.employe, { message: 'Quels colis sont en retard ?' }, modeleRetard);
verifier('employé : les colis sans mouvement depuis 7 jours, lus dans la vraie base', [r.statut, r.corps.reponse],
         [200, process.env.NUMERO_ANCIEN]);

// 4. Le client : aucune lecture de l'équipe, même demandée par le modèle
const modeleClient = modeleSimule([
  { appels: [{ id: 'c1', nom: 'colis_situation', entree: {} }] }, (d) => ({ texte: 'Refus : ' + dernier(d).erreur })
]);
r = await edge('client', J.marie, { message: 'Combien de colis avez-vous reçus aujourd\'hui ?' }, modeleClient);
verifier('client : aucune lecture de l\'équipe proposée (Phase 5 : les siennes seulement)', modeleClient.recus[0].outils.map((o) => o.nom),
         ['rechercher_connaissances', 'mes_colis', 'mes_factures', 'mes_dossiers', 'suivre_colis']);
verifier('… et la demander quand même : TOOL_NOT_ALLOWED', [r.statut, r.corps.reponse], [200, 'Refus : TOOL_NOT_ALLOWED']);

// 5. Un paramètre hors bornes : refusé par le schéma de l'Edge, avant la base
const modeleBornes = modeleSimule([
  { appels: [{ id: 'b1', nom: 'colis_a_traiter', entree: { limite: 500 } }] }, (d) => ({ texte: 'Refus : ' + dernier(d).erreur })
]);
r = await edge('equipe', J.gerant, { message: 'Tous les colis en retard' }, modeleBornes);
verifier('limite de 500 : INVALID_TOOL_INPUT avant la base', r.corps.reponse, 'Refus : INVALID_TOOL_INPUT');
