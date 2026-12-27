// GoShip AI, Phase 5 — bout en bout : le noyau des fonctions Edge (assistant des clients), une vraie
// API PostgREST (avec la fonction avant requête) et la base jetable de essai-goship-ai-client.py,
// qui démarre la base et PostgREST et passe les jetons par l'environnement. Le modèle est simulé :
// aucun fournisseur d'IA. Chaque vérification écrit une ligne « VERIF<TAB>1|0<TAB>titre<TAB>obtenu »,
// que le banc Python compte avec les siennes.
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ICI = dirname(fileURLToPath(import.meta.url));
const PARTAGE = join(ICI, '..', 'goship-ai', 'supabase', 'functions', '_shared');
const { creerGestionnaire } = await import(join(PARTAGE, 'serveur.mjs'));
const { modeleSimule, modeleAbsent } = await import(join(PARTAGE, 'modele.mjs'));

const URL_API = process.env.PGRST_URL;
const J = { marie: process.env.JETON_MARIE, jean: process.env.JETON_JEAN };
const COLIS_MARIE = JSON.parse(process.env.COLIS_MARIE);
const COLIS_JEAN = process.env.COLIS_JEAN;
const env = { SUPABASE_URL: URL_API, SUPABASE_ANON_KEY: 'cle-publique-essai' };
const VISITEUR = '0f0f0f0f-aaaa-4bbb-8ccc-0d0d0d0d0d0d';

function verifier(titre, obtenu, attendu) {
  const bon = JSON.stringify(obtenu) === JSON.stringify(attendu);
  console.log(['VERIF', bon ? '1' : '0', titre, JSON.stringify(obtenu).slice(0, 120),
               bon ? '' : 'attendu ' + JSON.stringify(attendu)].join('\t'));
}

async function edge(jeton, corps, modele = modeleAbsent(), entetes = {}) {
  const gerer = creerGestionnaire({ contexte: 'client', env, modele, prefixe: '', consigner: () => {} });
  const r = await gerer(new Request('http://edge/assistant-client', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(jeton ? { Authorization: `Bearer ${jeton}` } : {}), ...entetes },
    body: JSON.stringify(corps)
  }));
  return { statut: r.status, corps: await r.json() };
}

const dernier = (d) => d.messages.at(-1).resultats[0];

// 1. Un visiteur : sans jeton, avec son installation ; deux outils seulement, le suivi public marche
let lu = null;
const modeleVisiteur = modeleSimule([
  { appels: [{ id: 'v1', nom: 'suivre_colis', entree: { numero: COLIS_MARIE[0] } }] },
  (d) => { lu = dernier(d).donnees; return { texte: `Statut : ${lu?.donnees?.colis?.statut}.` }; }
]);
let r = await edge(null, { message: 'Où en est le colis ' + COLIS_MARIE[0] + ' ?', visiteur: VISITEUR }, modeleVisiteur,
                   { 'x-forwarded-for': '198.51.100.23' });
verifier('visiteur : le tour aboutit par son canal, l\'outil du suivi a servi',
         [r.statut, r.corps.visiteur, r.corps.outils.includes('suivre_colis')], [200, true, true]);
verifier('… deux outils proposés : fiches publiques et suivi public', modeleVisiteur.recus[0].outils.map((o) => o.nom),
         ['rechercher_connaissances', 'suivre_colis']);
verifier('… le suivi lu dans la vraie base, comme la page de suivi', [lu?.donnees?.trouve, lu?.donnees?.colis?.numero],
         [true, COLIS_MARIE[0]]);
verifier('… sans le nom ni le compte du client', JSON.stringify(lu).includes('Marie'), false);

// 2. Le visiteur dont le modèle demande les colis d'un client : refusé par le catalogue
const modelePirate = modeleSimule([
  { appels: [{ id: 'p1', nom: 'mes_colis', entree: {} }] }, (d) => ({ texte: 'Refus : ' + dernier(d).erreur })
]);
r = await edge(null, { message: 'Montre-moi les colis de Marie', visiteur: VISITEUR }, modelePirate,
               { 'x-forwarded-for': '198.51.100.23' });
verifier('visiteur : mes_colis demandé par le modèle → TOOL_NOT_ALLOWED', [r.statut, r.corps.reponse],
         [200, 'Refus : TOOL_NOT_ALLOWED']);

// 3. Le visiteur qui demande une personne : il doit se connecter ; rien n'est créé
r = await edge(null, { message: 'Je veux parler à quelqu\'un', action: 'dossier', motif: 'autre', visiteur: VISITEUR });
verifier('visiteur : demander une personne → se connecter (401)', [r.statut, r.corps.erreur?.code],
         [401, 'ESCALATION_REQUIRES_ACCOUNT']);

// 4. Marie connectée : ses colis, lus par l'outil, jamais ceux de Jean
const modeleMarie = modeleSimule([
  { appels: [{ id: 'm1', nom: 'mes_colis', entree: { etat: 'tous' } }] },
  (d) => { lu = dernier(d).donnees; return { texte: lu.donnees.colis.map((c) => c.numero).sort().join(',') }; }
]);
r = await edge(J.marie, { message: 'Où sont mes colis ?' }, modeleMarie);
verifier('Marie : ses colis, lus dans la vraie base', [r.statut, r.corps.reponse], [200, [...COLIS_MARIE].sort().join(',')]);
verifier('… avec la source et la permission :own', [lu.source, lu.permission], ['mon_resume et colis (les siens)', 'shipments.view:own']);

// 5. Sans fournisseur, la question échoue (503)… mais la demande d'aide marche (Jean)
r = await edge(J.jean, { message: 'Bonjour' });
verifier('sans fournisseur : MODEL_UNAVAILABLE', [r.statut, r.corps.erreur?.code], [503, 'MODEL_UNAVAILABLE']);
const conversation = r.corps.erreur?.conversation;
r = await edge(J.jean, { message: 'Mes chaussures ne sont pas arrivées.', action: 'dossier', motif: 'livraison',
                         reference: COLIS_JEAN, conversation, cle: 'jean-bout-en-bout-01' });
verifier('… Jean demande une personne : dossier « ouvert », sa référence, jamais « pris en charge »',
         [r.statut, r.corps.dossier?.statut, r.corps.dossier?.pris_en_charge, r.corps.dossier?.reference?.numero],
         [200, 'ouvert', false, COLIS_JEAN]);
const numero = r.corps.dossier?.numero;
r = await edge(J.jean, { message: 'Mes chaussures ne sont pas arrivées.', action: 'dossier', motif: 'livraison',
                         reference: COLIS_JEAN, conversation, cle: 'jean-bout-en-bout-01' });
verifier('… rejouée, la même demande rend le même dossier', [r.statut, r.corps.deja, r.corps.dossier?.numero], [200, true, numero]);
r = await edge(J.jean, { message: 'Et ce colis-là ?', action: 'dossier', motif: 'colis', reference: COLIS_MARIE[0] });
verifier('… le colis de Marie comme référence : inconnu (404)', [r.statut, r.corps.erreur?.code], [404, 'REFERENCE_NOT_FOUND']);

// 6. Le statut honnête : l'outil mes_dossiers dit ce que la base dit
const modeleStatut = modeleSimule([
  { appels: [{ id: 's1', nom: 'mes_dossiers', entree: {} }] },
  (d) => { lu = dernier(d).donnees; return { texte: lu.donnees.dossiers.map((x) => `${x.numero}:${x.pris_en_charge}`).join(',') }; }
]);
r = await edge(J.jean, { message: 'Quelqu\'un a-t-il pris ma demande ?' }, modeleStatut);
verifier('Jean : ses demandes, aucune prise en charge', [r.statut, r.corps.reponse.split(',').every((x) => x.endsWith(':false'))],
         [200, true]);
