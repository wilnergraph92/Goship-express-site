// GoShip AI — le répondeur sans IA (demande du propriétaire du 26/12/2026), sans réseau ni fournisseur.
//
//   node --test outils/essais-services/essai-goship-ai-repondeur.mjs
//
//   1. le module (repondeur.mjs) : mots, bloc de questions types, scores, décisions, phrases ;
//   2. les fiches du dépôt (copie démo générée) : les questions de référence tombent sur la bonne fiche,
//      dans les quatre langues, et une question hors sujet n'a pas de réponse inventée ;
//   3. la copie démo d'api.js : mêmes scores, mêmes décisions, mêmes textes que le module, cas par cas ;
//      la démo ne montre au visiteur que les fiches publiques ;
//   4. le noyau : avec le répondeur, une réponse est le texte d'une fiche rendue par la base, sans son bloc
//      de questions ; la décision est revérifiée (aucune fiche étrangère) ; aucun outil, aucun réseau ;
//   5. le serveur : GOSHIP_AI_FOURNISSEUR=repondeur donne le répondeur, même avec un projet hébergé,
//      sans lire de clé ; les autres fournisseurs gardent leurs refus ;
//   6. l'atelier des fiches (connaissances.py) : le bloc de questions types mal formé est refusé.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ICI = dirname(fileURLToPath(import.meta.url));
const RACINE = join(ICI, '..', '..');
const PARTAGE = join(RACINE, 'outils', 'goship-ai', 'supabase', 'functions', '_shared');
const R = await import(join(PARTAGE, 'repondeur.mjs'));
const { creerAssistant, decisionRepondeur } = await import(join(PARTAGE, 'noyau.mjs'));
const { creerTransport } = await import(join(PARTAGE, 'transport.mjs'));
const { modeleDepuisEnv } = await import(join(PARTAGE, 'serveur.mjs'));
const { LANGUES } = await import(join(PARTAGE, 'langue.mjs'));

// ---------------------------------------------------------------------------
// Les fiches de démonstration (outils/goship-ai/connaissances.py demo) et la copie démo d'api.js
// ---------------------------------------------------------------------------
function chargerDemo() {
  const memoire = {};
  const fenetre = { GOSHIP_CONFIG: {}, addEventListener() {} };
  const contexte = {
    window: fenetre,
    location: { protocol: 'file:', hostname: '', href: 'file:///site/support.html', hash: '', search: '',
                pathname: '/site/support.html' },
    document: { currentScript: null, documentElement: { lang: 'fr' }, querySelector: () => null },
    localStorage: { getItem: (k) => memoire[k] ?? null, setItem: (k, v) => { memoire[k] = String(v); },
                    removeItem: (k) => { delete memoire[k]; } },
    history: { replaceState() {} }
  };
  const noms = Object.keys(contexte);
  new Function(...noms, readFileSync(join(RACINE, 'assets', 'js', 'api.js'), 'utf8'))(...noms.map((n) => contexte[n]));
  new Function('window', readFileSync(join(RACINE, 'outils', 'goship-ai', 'connaissances-demo.js'), 'utf8'))(fenetre);
  return { API: fenetre.GoshipAPI, fiches: fenetre.GoshipConnaissancesDemo.fiches };
}
const DEMO = chargerDemo();
const ES5 = DEMO.API.assistantClient.repondeur;
// Les fiches telles que la base les rendrait (repères remplis par des valeurs d'essai, pas celles de GoShip)
const FICHES = DEMO.fiches.filter((f) => f.langue === 'fr').map((f) => ({
  id: f.id, titre: f.titre, audience: f.audience,
  extrait: f.contenu.replace(/\{\{tarif_par_livre\}\}/g, '9 USD').replace(/\{\{frais_service\}\}/g, '7 USD')
}));
const PUBLIQUES = FICHES.filter((f) => f.audience === 'public');

// Les questions de référence : la fiche attendue (null = aucune réponse ; « choix » = plusieurs proposées)
const REFERENCE = [
  ['Comment avoir une adresse à Miami ?', 'public.adresse_miami.fonctionnement'],
  ['casillero', 'public.adresse_miami.fonctionnement'],
  ['How do I get a Miami address?', 'public.adresse_miami.fonctionnement'],
  ['¿Cómo funciona el casillero?', 'public.adresse_miami.fonctionnement'],
  ['Comment annoncer un achat ?', 'client.achats.annoncer'],
  ['pré-alerte', 'client.achats.annoncer'],
  ['Kijan pou m fè yon pre-alèt ?', 'client.achats.annoncer'],
  ['Where do I enter my tracking number?', 'client.achats.annoncer'],
  ['Que veut dire le statut de mon achat ?', 'client.achats.statuts'],
  ['Le transporteur dit livré mais je n\'ai rien reçu', 'client.achats.statuts'],
  // Les prix en général : la fiche publique, que les clients voient aussi (étape 2, 26/12/2026) ;
  // le prix d'un colis et de sa facture : la fiche des clients
  ['combien coûte le transport', 'public.tarifs.prix'],
  ['tarifs', 'public.tarifs.prix'],
  ['¿Cuánto cuesta el envío?', 'public.tarifs.prix'],
  ['How much is shipping per pound?', 'public.tarifs.prix'],
  ['Comment est calculé le prix de mon colis ?', 'client.tarifs.transport'],
  ['frais de service', 'choix'],
  ['Combien de temps prend un envoi ?', 'public.delais.envoi'],
  ['How long does it take to ship to Haiti?', 'public.delais.envoi'],
  ['Qui s\'occupe de la douane ?', 'public.douane.dedouanement'],
  ['¿Tengo que pagar impuestos de aduana?', 'public.douane.dedouanement'],
  ['Puis-je envoyer des batteries ?', 'public.interdits.marchandises'],
  ['What items are prohibited?', 'public.interdits.marchandises'],
  ['Livrez-vous en province ?', 'public.livraison.zones'],
  ['Comment suivre mon colis ?', 'public.suivi.colis'],
  ['Mes colis sont-ils assurés ?', 'public.assurance.couverture'],
  ['Comment vous joindre ?', 'public.contact.joindre'],
  ['¿Cuál es su horario?', 'public.contact.joindre'],
  ['achat', 'choix'],
  ['colis', 'choix'],
  ['Quelle météo fera-t-il demain ?', null],
  ['Bonjour', null],
  ['Pouvez-vous me prêter de l\'argent ?', null]
];

// ---------------------------------------------------------------------------
test('1. module : mots utiles, sans accents ni mots vides des quatre langues', () => {
  assert.equal(R.normaliser('Pré-alerte, ÇA coûte ?'), 'pre alerte ca coute');
  assert.deepEqual(R.motsUtiles('Comment je veux annoncer un achat ?'), ['annoncer', 'achat']);
  assert.deepEqual(R.motsUtiles('Kijan mwen ka voye yon koli'), ['voye', 'koli']);
  assert.deepEqual(R.motsUtiles('How much does shipping cost'), ['shipping', 'cost']);
  assert.deepEqual(R.motsUtiles('¿Cómo funciona el casillero?'), ['funciona', 'casillero']);
  assert.deepEqual(R.motsUtiles(''), []);
});

test('1. module : le bloc de questions types est séparé du texte montré', () => {
  const texte = 'Le texte.\n\nSuite du texte.\n\nQuestions types :\n- Première question ?\n- Second\n';
  assert.deepEqual(R.separerQuestions(texte), { texte: 'Le texte.\n\nSuite du texte.',
                                                questions: ['Première question ?', 'Second'] });
  for (const entete of ['Typical questions:', 'Preguntas típicas:', 'Kesyon tip :']) {
    assert.equal(R.separerQuestions(`Texte.\n${entete}\n- a b c`).texte, 'Texte.');
  }
  // Un en-tête dans une phrase n'ouvre pas de bloc ; un texte sans bloc reste entier
  assert.equal(R.separerQuestions('Voici nos questions types : aucune.').questions.length, 0);
  assert.equal(R.separerQuestions('  Texte seul.  ').texte, 'Texte seul.');
});

test('1. module : un numéro de colis GoShip renvoie à la page de suivi ; un code client, non', () => {
  assert.deepEqual(R.choisir('Où est mon colis GSE-1000123-HT ?', FICHES), { genre: 'suivi', numero: 'GSE-1000123-HT' });
  assert.deepEqual(R.choisir('gse1000123do', FICHES), { genre: 'suivi', numero: 'GSE-1000123-DO' });
  assert.notEqual(R.choisir('Mon code client est GSE-1234', FICHES).genre, 'suivi');
});

test('1. module : aucune fiche, une liste vide ou des fiches illisibles : aucune réponse', () => {
  assert.deepEqual(R.choisir('tarifs', []), { genre: 'aucune' });
  assert.deepEqual(R.choisir('tarifs', [null, { id: 3, titre: 'x' }, { titre: 'sans id' }]), { genre: 'aucune' });
  assert.deepEqual(R.choisir('', FICHES), { genre: 'aucune' });
});

test('1. module : une seule fiche peu sûre est proposée, jamais donnée comme réponse', () => {
  const seule = [{ id: 'a.b', titre: 'Les horaires', extrait: 'Le dépôt de Miami ouvre le matin.' }];
  assert.equal(R.choisir('dépôt de Miami fermé le dimanche', seule).genre, 'choix');
  assert.equal(R.choisir('horaires', seule).genre, 'reponse');
});

test('1. module : les phrases existent dans les quatre langues, toutes différentes', () => {
  for (const cle of ['choix', 'aucune', 'suivi']) {
    const textes = LANGUES.map((l) => R.phrase(cle, l));
    assert.equal(new Set(textes).size, 4, cle);
    assert.equal(R.phrase(cle, 'pt'), R.phrase(cle, 'fr'));
  }
});

// ---------------------------------------------------------------------------
test('2. fiches du dépôt : chaque question de référence tombe sur la bonne fiche', () => {
  for (const [question, attendu] of REFERENCE) {
    const d = R.choisir(question, FICHES);
    const obtenu = d.genre === 'reponse' ? d.fiche.id : d.genre === 'choix' ? 'choix' : null;
    assert.equal(obtenu, attendu, `« ${question} » : ${JSON.stringify(FICHES.map((f) => R.scorer(question, f)))}`);
  }
});

test('2. fiches du dépôt : une réponse est le texte de la fiche, sans son bloc de questions types', () => {
  const { texte, repondeur } = R.rediger(R.choisir('Comment annoncer un achat ?', FICHES), 'fr');
  const fiche = FICHES.find((f) => f.id === 'client.achats.annoncer');
  assert.equal(texte, fiche.extrait.slice(0, fiche.extrait.indexOf('\n\nQuestions types :')));
  assert.ok(!/Questions types|^- /m.test(texte));
  assert.deepEqual(repondeur, { genre: 'reponse', fiche: fiche.id, titre: fiche.titre });
});

test('2. fiches du dépôt : un choix propose au plus trois titres, numérotés après la phrase', () => {
  const { texte, repondeur } = R.rediger(R.choisir('colis', FICHES), 'es');
  assert.equal(repondeur.genre, 'choix');
  assert.ok(repondeur.choix.length >= 2 && repondeur.choix.length <= R.CHOIX_MAX);
  const lignes = texte.split('\n');
  assert.equal(lignes[0], R.phrase('choix', 'es'));
  assert.deepEqual(lignes.slice(1), repondeur.choix.map((c, i) => `${i + 1}. ${c.titre}`));
});

// ---------------------------------------------------------------------------
test('3. copie démo : mêmes mots, mêmes scores, mêmes décisions, mêmes textes que le module', () => {
  const questions = [...REFERENCE.map(([q]) => q), 'Où est GSE-1000123-HT ?', 'GSE-1234', 'adresse', 'numéro de suivi',
    'statut de mon achat', 'Mon achat annoncé est en attente', 'Konbyen sa koute ?', '', '   ', 'a b c'];
  for (const q of questions) {
    assert.deepEqual(ES5.motsUtiles(q), R.motsUtiles(q), `mots : ${q}`);
    for (const f of FICHES) assert.equal(ES5.scorer(q, f), R.scorer(q, f), `score : ${q} / ${f.id}`);
    for (const liste of [FICHES, PUBLIQUES, []]) {
      for (const langue of LANGUES) {
        assert.deepEqual(ES5.rediger(ES5.choisir(q, liste), langue), R.rediger(R.choisir(q, liste), langue), `${q} (${langue})`);
      }
    }
  }
  for (const f of DEMO.fiches) assert.deepEqual(ES5.separerQuestions(f.contenu), R.separerQuestions(f.contenu), f.id);
});

test('3. copie démo : le visiteur ne lit que les fiches publiques ; la réponse a la forme de la fonction', async () => {
  const A = DEMO.API.assistantClient;
  const visiteur = await A.demander({ message: 'Comment avoir une adresse à Miami ?', langue: 'fr' });
  assert.equal(visiteur.repondeur.genre, 'reponse');
  assert.equal(visiteur.repondeur.fiche, 'public.adresse_miami.fonctionnement');
  assert.equal(visiteur.visiteur, true);
  assert.deepEqual(visiteur.sources.map((s) => s.id), ['public.adresse_miami.fonctionnement']);
  assert.deepEqual(Object.keys(visiteur).sort(), ['conversation', 'langue', 'lu_le', 'message', 'outils', 'repondeur',
                                                  'reponse', 'sources', 'visiteur']);
  // Une fiche des clients n'est jamais montrée à un visiteur, même quand elle répondrait mieux
  for (const q of ['Comment annoncer un achat ?', 'frais de service', 'Que veut dire le statut de mon achat ?']) {
    const r = await A.demander({ message: q, langue: 'fr' });
    const ids = r.repondeur.fiche ? [r.repondeur.fiche] : (r.repondeur.choix || []).map((c) => c.id);
    assert.ok(ids.every((id) => id.startsWith('public.')), `${q} : ${ids}`);
  }
  const anglais = await A.demander({ message: 'Where is GSE-1000123-HT?', langue: 'en' });
  assert.deepEqual([anglais.repondeur, anglais.reponse], [{ genre: 'suivi', numero: 'GSE-1000123-HT' },
                                                         `${R.phrase('suivi', 'en')} GSE-1000123-HT`]);
  await assert.rejects(A.demander({ message: '' }), { code: 'MESSAGE_REQUIRED' });
  await assert.rejects(A.demander({ message: 'x'.repeat(2001) }), { code: 'MESSAGE_TOO_LONG' });
});

// ---------------------------------------------------------------------------
// Le noyau avec une doublure de la base (mêmes réponses que goship-ai-noyau.sql et la recherche)
// ---------------------------------------------------------------------------
const JETON = 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJtYXJpZSJ9.SIGNATURE-SECRETE_marie';
const CONVERSATION = '6f1c2a7e-1111-4222-8333-944455556666';
const VISITEUR = 'aaaaaaaa-1111-4111-8111-111111111111';

function doublure(fiches) {
  const appels = [];
  const fetch = async (url, options) => {
    appels.push({ url: String(url), fonction: String(url).split('/rpc/')[1], args: JSON.parse(options.body) });
    const r = (corps) => new Response(JSON.stringify(corps), { status: 200 });
    switch (appels.at(-1).fonction) {
      case 'assistant_ouvrir_tour':
        return r({ ok: true, deja: false, conversation: CONVERSATION, message: 101, historique: [],
                   utilisateur: { langue: 'fr', permissions: [] }, limites: { tours_outils_max: 4, reponse_longueur_max: 12000 } });
      case 'assistant_rechercher_connaissances':
        return r({ fiches: fiches.map((f) => ({ ...f, source: { type: 'page_publique', reference: 'x', rang: 1 }, version: 1,
                                                statut: 'VERIFIED' })), etat: fiches.length ? 'ok' : 'aucune_fiche' });
      case 'assistant_journaliser': return r(1);
      case 'assistant_clore_tour': return r({ ok: true });
      default: return new Response('{}', { status: 404 });
    }
  };
  return { fetch, appels };
}
function assistant(contexte, fiches, modele = R.modeleRepondeur()) {
  const base = doublure(fiches);
  const journal = [];
  const traiter = creerAssistant({
    contexte, modele, consigner: (e) => journal.push(e),
    transportPour: (o) => creerTransport({ url: 'http://127.0.0.1:54321', cleApi: 'cle-publique', ...o, fetch: base.fetch })
  });
  return { traiter, base, journal };
}
const poser = (traiter, message, entetes = { authorization: `Bearer ${JETON}` }, plus = {}) =>
  traiter({ methode: 'POST', entetes, corps: { message, langue: 'fr', ...plus } });

test('4. noyau : la réponse est le texte de la fiche rendue par la base, sans questions types', async () => {
  const { traiter, base, journal } = assistant('client', FICHES);
  const r = await poser(traiter, 'Comment annoncer un achat ?');
  assert.equal(r.statut, 200);
  const fiche = FICHES.find((f) => f.id === 'client.achats.annoncer');
  assert.equal(r.corps.reponse, R.separerQuestions(fiche.extrait).texte);
  assert.deepEqual(r.corps.repondeur, { genre: 'reponse', fiche: fiche.id, titre: fiche.titre });
  assert.deepEqual(r.corps.sources.map((s) => s.id), [fiche.id]);
  assert.deepEqual(r.corps.outils, ['rechercher_connaissances']);
  // Aucun réseau hors de la base : ouvrir, chercher, journaliser, clore
  assert.deepEqual(base.appels.map((a) => a.fonction),
                   ['assistant_ouvrir_tour', 'assistant_rechercher_connaissances', 'assistant_journaliser', 'assistant_clore_tour']);
  assert.ok(base.appels.every((a) => a.url.startsWith('http://127.0.0.1:54321/')));
  // La réponse gardée par la base est celle montrée ; le journal du serveur n'a pas le contenu
  assert.equal(base.appels.at(-1).args.p_reponse, r.corps.reponse);
  assert.ok(!JSON.stringify(journal).includes('pré-alerte'));
});

test('4. noyau : choix, aucune réponse et suivi ; les sources suivent la décision', async () => {
  const { traiter } = assistant('client', FICHES);
  const choix = await poser(traiter, 'colis');
  assert.equal(choix.corps.repondeur.genre, 'choix');
  assert.deepEqual(choix.corps.sources.map((s) => s.id), choix.corps.repondeur.choix.map((c) => c.id));
  const rien = await poser(traiter, 'Quelle météo fera-t-il demain ?');
  assert.deepEqual([rien.corps.repondeur, rien.corps.reponse, rien.corps.sources], [{ genre: 'aucune' }, R.phrase('aucune', 'fr'), []]);
  const vide = await assistant('client', []).traiter({ methode: 'POST', entetes: { authorization: `Bearer ${JETON}` },
                                                         corps: { message: 'tarifs', langue: 'ht' } });
  assert.deepEqual([vide.statut, vide.corps.repondeur, vide.corps.reponse], [200, { genre: 'aucune' }, R.phrase('aucune', 'ht')]);
  const suivi = await poser(traiter, 'GSE-1000123-HT');
  assert.deepEqual(suivi.corps.repondeur, { genre: 'suivi', numero: 'GSE-1000123-HT' });
});

test('4. noyau : le canal des visiteurs marche avec le répondeur (fiches que la base rend au visiteur)', async () => {
  const { traiter, base } = assistant('client', PUBLIQUES);
  const r = await poser(traiter, 'casillero', {}, { visiteur: VISITEUR });
  assert.equal(r.statut, 200);
  assert.equal(r.corps.visiteur, true);
  assert.equal(r.corps.repondeur.fiche, 'public.adresse_miami.fonctionnement');
  assert.equal(base.appels[1].args.p_contexte, 'visiteur');
});

test('4. noyau : la décision est revérifiée — aucune fiche que la base n\'a pas rendue, aucun genre inconnu', async () => {
  assert.deepEqual(decisionRepondeur({ genre: 'reponse', fiche: 'interne.secret' }, FICHES), { genre: 'aucune' });
  assert.deepEqual(decisionRepondeur({ genre: 'reponse', fiche: FICHES[0].id, titre: 'Titre forgé' }, FICHES),
                   { genre: 'reponse', fiche: FICHES[0].id, titre: FICHES[0].titre });
  assert.deepEqual(decisionRepondeur({ genre: 'choix', choix: [{ id: 'x.y', titre: 'Forgé' }, { id: FICHES[1].id, titre: 'Forgé' }] },
                                     FICHES), { genre: 'choix', choix: [{ id: FICHES[1].id, titre: FICHES[1].titre }] });
  assert.deepEqual(decisionRepondeur({ genre: 'suivi', numero: 'javascript:alert(1)' }, FICHES), { genre: 'aucune' });
  assert.deepEqual(decisionRepondeur({ genre: 'outil' }, FICHES), { genre: 'aucune' });
  // Un « répondeur » qui tenterait de désigner une fiche étrangère : la réponse n'en garde rien
  const tricheur = { nom: 'repondeur', repondeur: true,
                     async repondre() { return { texte: 'Texte.', repondeur: { genre: 'reponse', fiche: 'interne.secret' } }; } };
  const r = await poser(assistant('client', FICHES, tricheur).traiter, 'tarifs');
  assert.deepEqual([r.corps.repondeur, r.corps.sources], [{ genre: 'aucune' }, []]);
});

test('4. noyau : les modèles d\'IA reçoivent exactement ce qu\'ils recevaient (ni question ni fiches en plus)', async () => {
  const recu = [];
  const modele = { nom: 'simule', async repondre(d) { recu.push(Object.keys(d).sort()); return { texte: 'Bonjour.' }; } };
  const r = await poser(assistant('client', FICHES, modele).traiter, 'tarifs');
  assert.equal(r.statut, 200);
  assert.equal(r.corps.repondeur, undefined);
  assert.deepEqual(recu, [['langue', 'messages', 'outils', 'systeme']]);
});

// ---------------------------------------------------------------------------
test('5. serveur : GOSHIP_AI_FOURNISSEUR=repondeur, local ou hébergé, sans clé ni réseau', async () => {
  let reseau = 0;
  const chercher = async () => { reseau += 1; throw new Error('aucun réseau'); };
  for (const url of ['http://127.0.0.1:54321', 'https://exemple-essai.supabase.co']) {
    const journal = [];
    const m = modeleDepuisEnv({ GOSHIP_AI_FOURNISSEUR: ' Repondeur ', SUPABASE_URL: url, GOSHIP_AI_CLE: 'ne-doit-pas-servir' },
                              { fetch: chercher, consigner: (e) => journal.push(e) });
    assert.deepEqual([m.nom, m.repondeur, journal], ['repondeur', true, []], url);
    const r = await m.repondre({ question: 'casillero', fiches: FICHES, langue: 'fr' });
    assert.equal(r.repondeur.fiche, 'public.adresse_miami.fonctionnement');
  }
  assert.equal(reseau, 0);
  // Les fournisseurs d'IA hébergés restent refusés hors de la pile locale
  const journal = [];
  const m = modeleDepuisEnv({ GOSHIP_AI_FOURNISSEUR: 'anthropic', SUPABASE_URL: 'https://exemple-essai.supabase.co' },
                            { consigner: (e) => journal.push(e) });
  assert.equal(m.nom, 'aucun');
  assert.deepEqual(journal, [{ evenement: 'configuration', resultat: 'HOSTED_PROJECT_REFUSED' }]);
});

// ---------------------------------------------------------------------------
test('6. atelier : un bloc de questions types mal formé est refusé ; un bon passe', () => {
  const code = `
import sys
sys.path.insert(0, ${JSON.stringify(join(RACINE, 'outils', 'goship-ai'))})
import connaissances as c, json
cas = {
  'bon': 'Le texte de la fiche.\\n\\nQuestions types :\\n- Une question ?\\n- Une autre\\n',
  'ligne': 'Le texte de la fiche.\\n\\nQuestions types :\\n- Une question ?\\nTexte après le bloc.\\n',
  'vide': 'Le texte de la fiche.\\n\\nQuestions types :\\n',
  'courte': 'Le texte de la fiche.\\n\\nQuestions types :\\n- ab\\n',
  'seul': 'Questions types :\\n- Une question ?\\n',
  'trop': 'Le texte.\\n\\nQuestions types :\\n' + ''.join('- Question %d\\n' % i for i in range(30)),
}
print(json.dumps({k: c.bloc_questions(v)[2] for k, v in cas.items()}))
`;
  const r = JSON.parse(execFileSync('python3', ['-I', '-B', '-c', code], { encoding: 'utf8' }));
  assert.deepEqual(r.bon, []);
  for (const k of ['ligne', 'vide', 'courte', 'seul', 'trop']) assert.ok(r[k].length >= 1, k);
  // Et les fiches du dépôt passent, copie démo à jour
  const sortie = execFileSync('python3', [join(RACINE, 'outils', 'goship-ai', 'connaissances.py'), 'verifier'], { encoding: 'utf8' });
  assert.match(sortie, / 0 erreur\(s\)\./);
});
