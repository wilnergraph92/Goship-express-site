// GoShip AI — l'anti-robot du canal des visiteurs (Cloudflare Turnstile), sans réseau.
//
//   node --test outils/essais-services/essai-goship-ai-turnstile.mjs
//
// Cloudflare est remplacé par une doublure qui répond comme son API de vérification documentée
// (« Validate the token ») ; la base, par une doublure qui compte les appels. On vérifie :
//   1. le vérificateur : éteint sans clé, requête envoyée, verdicts, panne fermée, secret jamais rendu ;
//   2. le noyau : première question d'un visiteur sans jeton, jeton refusé, jeton accepté, questions
//      suivantes, comptes connectés et équipe jamais concernés, rien vers la base avant le verdict ;
//   3. l'adaptateur HTTP : GOSHIP_TURNSTILE_SECRET lu pour les clients seulement ;
//   4. les phrases des trois codes dans les quatre langues.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ICI = dirname(fileURLToPath(import.meta.url));
const PARTAGE = join(ICI, '..', 'goship-ai', 'supabase', 'functions', '_shared');
const { creerVerificateurTurnstile, jetonLisible, ADRESSE_VERIFICATION } = await import(join(PARTAGE, 'turnstile.mjs'));
const { creerAssistant, lireDemande } = await import(join(PARTAGE, 'noyau.mjs'));
const { creerTransport } = await import(join(PARTAGE, 'transport.mjs'));
const { modeleSimule } = await import(join(PARTAGE, 'modele.mjs'));
const { creerGestionnaire } = await import(join(PARTAGE, 'serveur.mjs'));
const { message, LANGUES } = await import(join(PARTAGE, 'langue.mjs'));
const { STATUTS } = await import(join(PARTAGE, 'erreurs.mjs'));

const SECRET = 'secret-turnstile-des-essais-0123456789';
const VISITEUR = 'aaaaaaaa-1111-4111-8111-111111111111';
const CONVERSATION = '6f1c2a7e-1111-4222-8333-944455556666';
const JETON_COMPTE = 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJtYXJpZSJ9.SIGNATURE_marie';
const JETON_DEFI = 'XXXX.DUMMY.TOKEN.XXXX';

/** Cloudflare : répond selon le jeton reçu, comme les clés d'essai documentées. */
function doublureCloudflare({ statut = 200, panne = false } = {}) {
  const recus = [];
  const fetch = async (url, options) => {
    recus.push({ url, options, corps: JSON.parse(options.body) });
    if (panne) throw new Error('réseau coupé');
    const jeton = JSON.parse(options.body).response;
    const corps = jeton === JETON_DEFI ? { success: true, hostname: 'goshipexpress.net', 'error-codes': [] }
      : jeton === 'deja.utilise' ? { success: false, 'error-codes': ['timeout-or-duplicate'] }
      : jeton === 'mauvaise.cle' ? { success: false, 'error-codes': ['invalid-input-secret'] }
      : { success: false, 'error-codes': ['invalid-input-response'] };
    return new Response(JSON.stringify(corps), { status: statut });
  };
  return { fetch, recus };
}

/** La base : chaque appel est compté ; une ouverture de tour suffit au répondeur simulé. */
function doublureBase() {
  const appels = [];
  const fetch = async (url, options) => {
    const fonction = url.split('/rpc/')[1];
    appels.push({ fonction, entetes: { ...options.headers } });
    const r = (c) => new Response(JSON.stringify(c), { status: 200 });
    if (fonction === 'assistant_ouvrir_tour') {
      return r({ ok: true, deja: false, conversation: CONVERSATION, message: 101, langue: 'fr', historique: [],
                 permissions: [], tours_max: 4, reponse_max: 12000 });
    }
    if (fonction === 'assistant_terminer_tour') return r({ ok: true });
    if (fonction === 'assistant_consigner') return r({ ok: true });
    return r({ ok: true });
  };
  return { fetch, appels };
}

function assistant({ verifierRobot, contexte = 'client' } = {}) {
  const base = doublureBase();
  const journal = [];
  const traiter = creerAssistant({
    contexte, modele: modeleSimule([{ texte: 'Bonjour !' }, { texte: 'Encore.' }]), consigner: (e) => journal.push(e),
    verifierRobot,
    transportPour: ({ jeton, contexte: c, visiteur, adresse }) => creerTransport({
      url: 'http://127.0.0.1:54321', cleApi: 'cle-publique', jeton, contexte: c, visiteur, adresse, fetch: base.fetch
    })
  });
  return { traiter, base, journal };
}
const visiteur = (corps) => ({ methode: 'POST', entetes: { 'cf-connecting-ip': '203.0.113.9' }, corps });

// ---------------------------------------------------------------------------
test('1. vérificateur : éteint sans clé secrète', () => {
  assert.equal(creerVerificateurTurnstile({ secret: '' }), null);
  assert.equal(creerVerificateurTurnstile({ secret: '   ' }), null);
  assert.equal(creerVerificateurTurnstile({}), null);
});

test('1. vérificateur : la requête documentée, l\'adresse du visiteur, jamais de redirection', async () => {
  const cf = doublureCloudflare();
  const verifier = creerVerificateurTurnstile({ secret: SECRET, fetch: cf.fetch });
  const v = await verifier({ jeton: JETON_DEFI, entetes: { 'cf-connecting-ip': '203.0.113.9' } });
  assert.deepEqual(v, { ok: true, raison: 'ok' });
  assert.equal(cf.recus.length, 1);
  assert.equal(cf.recus[0].url, ADRESSE_VERIFICATION);
  assert.equal(ADRESSE_VERIFICATION, 'https://challenges.cloudflare.com/turnstile/v0/siteverify');
  assert.equal(cf.recus[0].options.method, 'POST');
  assert.equal(cf.recus[0].options.redirect, 'error');
  assert.deepEqual(cf.recus[0].corps, { secret: SECRET, response: JETON_DEFI, remoteip: '203.0.113.9' });
  // Sans adresse connue : remoteip est simplement absent
  await verifier({ jeton: JETON_DEFI });
  assert.equal('remoteip' in cf.recus[1].corps, false);
});

test('1. vérificateur : chaque refus de Cloudflare, et une panne, ferment', async () => {
  const cas = [['jeton.invalide', 'refuse'], ['deja.utilise', 'expire'], ['mauvaise.cle', 'reglage']];
  for (const [jeton, raison] of cas) {
    const v = await creerVerificateurTurnstile({ secret: SECRET, fetch: doublureCloudflare().fetch })({ jeton });
    assert.deepEqual(v, { ok: false, raison }, jeton);
  }
  const panne = await creerVerificateurTurnstile({ secret: SECRET, fetch: doublureCloudflare({ panne: true }).fetch })({ jeton: JETON_DEFI });
  assert.deepEqual(panne, { ok: false, raison: 'indisponible' });
  const erreur500 = await creerVerificateurTurnstile({ secret: SECRET, fetch: doublureCloudflare({ statut: 500 }).fetch })({ jeton: JETON_DEFI });
  assert.deepEqual(erreur500, { ok: false, raison: 'indisponible' });
  // Une réponse sans « success: true » explicite n'est jamais un succès
  const bizarre = await creerVerificateurTurnstile({ secret: SECRET, fetch: async () => new Response('{"success":"true"}') })({ jeton: JETON_DEFI });
  assert.equal(bizarre.ok, false);
  // Délai dépassé : la requête est coupée et refusée
  const lent = creerVerificateurTurnstile({ secret: SECRET, delaiMs: 20,
    fetch: (u, o) => new Promise((_, rejeter) => o.signal.addEventListener('abort', () => rejeter(new Error('coupé')))) });
  assert.deepEqual(await lent({ jeton: JETON_DEFI }), { ok: false, raison: 'indisponible' });
});

test('1. vérificateur : un jeton illisible ne part pas chez Cloudflare', async () => {
  const cf = doublureCloudflare();
  const verifier = creerVerificateurTurnstile({ secret: SECRET, fetch: cf.fetch });
  for (const jeton of ['', 'a b', 'x'.repeat(2049), '<script>', null, 42]) {
    assert.deepEqual(await verifier({ jeton }), { ok: false, raison: 'illisible' });
  }
  assert.equal(cf.recus.length, 0);
  assert.equal(jetonLisible(JETON_DEFI), true);
  assert.equal(jetonLisible('0.' + 'a'.repeat(2000)), true);
});

test('2. noyau : le champ « verification » est lu et vérifié', () => {
  assert.equal(lireDemande({ message: 'x', visiteur: VISITEUR, verification: JETON_DEFI }).verification, JETON_DEFI);
  assert.equal(lireDemande({ message: 'x' }).verification, null);
  assert.throws(() => lireDemande({ message: 'x', verification: 'a b' }), { code: 'INVALID_REQUEST' });
  assert.throws(() => lireDemande({ message: 'x', verification: 12 }), { code: 'INVALID_REQUEST' });
});

test('2. noyau : anti-robot éteint, rien ne change pour un visiteur', async () => {
  const { traiter } = assistant({ verifierRobot: null });
  const r = await traiter(visiteur({ message: 'Bonjour', visiteur: VISITEUR }));
  assert.equal(r.statut, 200);
});

test('2. noyau : première question d\'un visiteur sans jeton, refusée, et rien vers la base', async () => {
  const cf = doublureCloudflare();
  const { traiter, base, journal } = assistant({ verifierRobot: creerVerificateurTurnstile({ secret: SECRET, fetch: cf.fetch }) });
  const r = await traiter(visiteur({ message: 'Bonjour', visiteur: VISITEUR, langue: 'en' }));
  assert.equal(r.statut, 403);
  assert.equal(r.corps.erreur.code, 'BOT_CHECK_REQUIRED');
  assert.equal(r.corps.erreur.message, message('BOT_CHECK_REQUIRED', 'en'));
  assert.equal(base.appels.length, 0);
  assert.equal(cf.recus.length, 0);
  assert.ok(journal.some((e) => e.resultat === 'BOT_CHECK_REQUIRED'));
});

test('2. noyau : jeton refusé, expiré ou Cloudflare en panne — rien vers la base', async () => {
  for (const [jeton, options, code, raison] of [
    ['jeton.invalide', {}, 'BOT_CHECK_FAILED', 'refuse'],
    ['deja.utilise', {}, 'BOT_CHECK_FAILED', 'expire'],
    ['mauvaise.cle', {}, 'BOT_CHECK_UNAVAILABLE', 'reglage'],
    [JETON_DEFI, { panne: true }, 'BOT_CHECK_UNAVAILABLE', 'indisponible']
  ]) {
    const cf = doublureCloudflare(options);
    const { traiter, base, journal } = assistant({ verifierRobot: creerVerificateurTurnstile({ secret: SECRET, fetch: cf.fetch }) });
    const r = await traiter(visiteur({ message: 'Bonjour', visiteur: VISITEUR, verification: jeton }));
    assert.equal(r.corps.erreur.code, code, jeton);
    assert.equal(r.statut, STATUTS[code]);
    assert.equal(base.appels.length, 0, `${jeton} : aucun appel à la base`);
    const trace = JSON.stringify(journal) + JSON.stringify(r);
    assert.ok(trace.includes(raison), `${jeton} : la raison au journal`);
    assert.ok(!trace.includes(SECRET), 'la clé secrète ne sort jamais');
    assert.ok(!JSON.stringify(journal).includes(jeton), 'le jeton n\'est pas consigné');
  }
});

test('2. noyau : un vérificateur qui lève est une panne, fermée', async () => {
  const { traiter, base } = assistant({ verifierRobot: async () => { throw new Error('boum'); } });
  const r = await traiter(visiteur({ message: 'Bonjour', visiteur: VISITEUR, verification: JETON_DEFI }));
  assert.equal(r.corps.erreur.code, 'BOT_CHECK_UNAVAILABLE');
  assert.equal(base.appels.length, 0);
});

test('2. noyau : jeton accepté, la conversation s\'ouvre ; la suite n\'en demande pas', async () => {
  const cf = doublureCloudflare();
  const { traiter, base } = assistant({ verifierRobot: creerVerificateurTurnstile({ secret: SECRET, fetch: cf.fetch }) });
  let r = await traiter(visiteur({ message: 'Bonjour', visiteur: VISITEUR, verification: JETON_DEFI }));
  assert.equal(r.statut, 200, JSON.stringify(r.corps));
  assert.equal(cf.recus.length, 1);
  assert.ok(base.appels.length > 0);
  assert.ok(!JSON.stringify(base.appels).includes(JETON_DEFI), 'le jeton du défi ne part pas vers la base');
  // La question suivante, dans la même conversation : pas de nouveau défi (la base lie la conversation
  // à l'installation et tient les quotas)
  r = await traiter(visiteur({ message: 'Et ensuite ?', visiteur: VISITEUR, conversation: CONVERSATION }));
  assert.equal(r.statut, 200, JSON.stringify(r.corps));
  assert.equal(cf.recus.length, 1);
});

test('2. noyau : un client connecté et l\'équipe ne passent jamais par l\'anti-robot', async () => {
  const cf = doublureCloudflare();
  const verifierRobot = creerVerificateurTurnstile({ secret: SECRET, fetch: cf.fetch });
  const client = assistant({ verifierRobot });
  let r = await client.traiter({ methode: 'POST', entetes: { authorization: `Bearer ${JETON_COMPTE}` }, corps: { message: 'Bonjour' } });
  assert.equal(r.statut, 200, JSON.stringify(r.corps));
  const equipe = assistant({ verifierRobot, contexte: 'equipe' });
  r = await equipe.traiter({ methode: 'POST', entetes: { authorization: `Bearer ${JETON_COMPTE}` }, corps: { message: 'Bonjour' } });
  assert.notEqual(r.corps?.erreur?.code, 'BOT_CHECK_REQUIRED');
  assert.equal(cf.recus.length, 0);
  // La demande d'aide d'un visiteur reste refusée avant tout (il faut un compte)
  r = await client.traiter(visiteur({ message: 'Aide', visiteur: VISITEUR, action: 'dossier', motif: 'colis' }));
  assert.equal(r.corps.erreur.code, 'ESCALATION_REQUIRES_ACCOUNT');
  assert.equal(cf.recus.length, 0);
});

test('3. adaptateur HTTP : GOSHIP_TURNSTILE_SECRET allume l\'anti-robot des clients seulement', async () => {
  const base = doublureBase();
  const cf = doublureCloudflare();
  const fetch = (url, o) => (String(url).startsWith('https://challenges.cloudflare.com/') ? cf.fetch(url, o) : base.fetch(url, o));
  const env = { SUPABASE_URL: 'http://127.0.0.1:54321', SUPABASE_ANON_KEY: 'cle-publique', GOSHIP_AI_FOURNISSEUR: 'repondeur' };
  const requete = (corps) => new Request('http://edge/x', { method: 'POST', body: JSON.stringify(corps),
                                                           headers: { 'cf-connecting-ip': '203.0.113.9' } });
  // Sans la variable : éteint
  let gerer = creerGestionnaire({ contexte: 'client', env, fetch, consigner: () => {} });
  let r = await gerer(requete({ message: 'Bonjour', visiteur: VISITEUR }));
  assert.notEqual((await r.json())?.erreur?.code, 'BOT_CHECK_REQUIRED');
  // Avec la variable : allumé, et la clé lue dans l'environnement part chez Cloudflare (et nulle part ailleurs)
  gerer = creerGestionnaire({ contexte: 'client', env: { ...env, GOSHIP_TURNSTILE_SECRET: SECRET }, fetch, consigner: () => {} });
  r = await gerer(requete({ message: 'Bonjour', visiteur: VISITEUR }));
  assert.equal(r.status, 403);
  assert.equal((await r.json()).erreur.code, 'BOT_CHECK_REQUIRED');
  r = await gerer(requete({ message: 'Bonjour', visiteur: VISITEUR, verification: JETON_DEFI }));
  assert.notEqual(r.status, 403);
  assert.equal(cf.recus.at(-1).corps.secret, SECRET);
  assert.ok(!JSON.stringify(base.appels).includes(SECRET), 'la clé ne part jamais vers la base');
  // L'assistant de l'équipe ignore la variable
  const equipe = creerGestionnaire({ contexte: 'equipe', env: { ...env, GOSHIP_TURNSTILE_SECRET: SECRET }, fetch, consigner: () => {} });
  const avant = cf.recus.length;
  await equipe(new Request('http://edge/x', { method: 'POST', body: JSON.stringify({ message: 'Bonjour' }),
                                              headers: { Authorization: `Bearer ${JETON_COMPTE}` } }));
  assert.equal(cf.recus.length, avant);
});

test('4. les trois codes ont leur phrase dans les quatre langues, sans détail technique', () => {
  for (const code of ['BOT_CHECK_REQUIRED', 'BOT_CHECK_FAILED', 'BOT_CHECK_UNAVAILABLE']) {
    assert.ok(Object.hasOwn(STATUTS, code));
    for (const langue of LANGUES) {
      const texte = message(code, langue);
      assert.ok(texte && texte !== code, `${code} ${langue}`);
      assert.doesNotMatch(texte, /turnstile|cloudflare|token|jeton/i);
    }
  }
});
