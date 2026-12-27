// GoShip AI — l'adaptateur Ollama LOCAL (autorisation du propriétaire du 23/12/2026), sans Ollama ni réseau.
//
//   node --test outils/essais-services/essai-goship-ai-ollama.mjs
//
// Un faux serveur Ollama écoute sur 127.0.0.1 (port choisi par le système) et répond comme /api/chat ;
// la base est une doublure, comme dans essai-goship-ai-noyau.mjs. On vérifie :
//   1. adresse : seule la machine locale est acceptée, à la création, avant tout appel ;
//   2. traduction : consignes, historique, outils et résultats vers la forme d'Ollama, et retour ;
//   3. bout en bout : une question, un appel d'outil revérifié par le noyau, une réponse ;
//   4. pannes : Ollama arrêté, lent, en erreur, illisible → MODEL_UNAVAILABLE, rien de sa réponse dans l'erreur ;
//   5. branchement : serveur.mjs ne prend Ollama qu'avec GOSHIP_AI_FOURNISSEUR=ollama ET une pile Supabase
//      locale ; avec un projet hébergé (projet d'essai, production), modeleAbsent, même variables posées ;
//   6. code : aucune adresse extérieure, aucune clé, la fonction Edge déployée n'importe rien de nouveau ;
//   7. pile Docker : http://kong:8000 n'est accepté comme base qu'avec Ollama local, et l'appel part bien vers kong.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ICI = dirname(fileURLToPath(import.meta.url));
const EDGE = join(ICI, '..', 'goship-ai', 'supabase', 'functions');
const PARTAGE = join(EDGE, '_shared');
const O = await import(join(PARTAGE, 'ollama.mjs'));
const { baseLocale, creerGestionnaire, modeleDepuisEnv } = await import(join(PARTAGE, 'serveur.mjs'));

const JETON = 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJtYXJpZSJ9.SIGNATURE-SECRETE_marie';
const CLE_PUBLIQUE = 'cle-publique-du-projet';
const SUPABASE_LOCAL = 'http://127.0.0.1:54321';
const SUPABASE_DOCKER = 'http://kong:8000';
const PROJET_HEBERGE = 'https://omrtsyfmnswdpvlmvkmr.supabase.co';

// ---------------------------------------------------------------------------
// Le faux Ollama : chaque requête reçue est gardée ; « suite » dit quoi répondre
const ollama = { recus: [], suite: [] };
const serveur = createServer((req, res) => {
  let corps = '';
  req.on('data', (b) => { corps += b; });
  req.on('end', async () => {
    ollama.recus.push({ methode: req.method, chemin: req.url, entetes: req.headers, corps: JSON.parse(corps || 'null') });
    const etape = ollama.suite.shift() ?? { statut: 500, texte: 'scénario épuisé' };
    if (etape.attente) await new Promise((r) => setTimeout(r, etape.attente));
    res.writeHead(etape.statut ?? 200, { 'Content-Type': 'application/json' });
    res.end(etape.texte ?? JSON.stringify(etape.json));
  });
});
await new Promise((r) => serveur.listen(0, '127.0.0.1', r));
const ADRESSE = `http://127.0.0.1:${serveur.address().port}`;
after(() => serveur.close());

const message = (m) => ({ json: { model: 'qwen3', done: true, message: { role: 'assistant', ...m } } });

// La doublure de la base (mêmes réponses que celle du banc du noyau, réduites à ce qui sert ici)
function doublureBase({ permissions = ['shipments.view'], fiches = [] } = {}) {
  const appels = [];
  const fetch = async (url, options) => {
    const fonction = String(url).split('/rpc/')[1];
    const args = JSON.parse(options.body);
    appels.push({ fonction, args });
    const repondre = (corps) => new Response(JSON.stringify(corps), { status: 200 });
    switch (fonction) {
      case 'assistant_ouvrir_tour':
        return repondre({ ok: true, deja: false, conversation: '6f1c2a7e-1111-4222-8333-944455556666', message: 7,
                          historique: [{ role: 'utilisateur', contenu: args.p_message }],
                          utilisateur: { langue: 'fr', permissions }, limites: { tours_outils_max: 4 } });
      case 'assistant_rechercher_connaissances':
        return repondre({ fiches, etat: fiches.length ? 'ok' : 'base_vide' });
      case 'assistant_mes_permissions':
        return repondre({ role: 'employe', equipe: true, permissions_de_la_session: permissions });
      case 'assistant_journaliser': return repondre(args.p_evenements.length);
      case 'assistant_clore_tour': return repondre({ ok: true });
      default: return new Response(JSON.stringify({ code: 'PGRST202' }), { status: 404 });
    }
  };
  return { fetch, appels, de: (f) => appels.filter((a) => a.fonction === f) };
}

// Un seul fetch pour la fonction : la base (doublure) ou le faux Ollama (vrai réseau local)
function fetchMixte(base) {
  return (url, options) => (String(url).startsWith(ADRESSE) ? globalThis.fetch(url, options) : base.fetch(url, options));
}

const requete = (corps) => new Request('http://edge/assistant-equipe', {
  method: 'POST', headers: { Authorization: `Bearer ${JETON}`, 'Content-Type': 'application/json' },
  body: JSON.stringify(corps)
});

// ---------------------------------------------------------------------------
test('1. adresse : la machine locale seulement, refusée avant tout appel', () => {
  for (const bonne of ['http://localhost:11434', 'http://127.0.0.1:11434', 'http://[::1]:11434', 'http://localhost:11434/',
                       'http://host.docker.internal:11434', 'https://localhost:8443']) {
    assert.match(O.adresseLocale(bonne), /^https?:\/\/[^/]+$/, bonne);
  }
  const mauvaises = ['https://api.ollama.com', 'http://ollama.example.com:11434', 'http://10.0.0.5:11434',
    'http://192.168.1.20:11434', 'http://localhost.evil.com:11434', 'http://127.0.0.1.nip.io:11434',
    'http://user:pass@localhost:11434', 'http://localhost:11434/api/chat', 'http://localhost:11434?x=1',
    'ftp://localhost:11434', 'file:///etc/passwd', PROJET_HEBERGE, 'localhost:11434', '', null];
  for (const mauvaise of mauvaises) {
    assert.throws(() => O.adresseLocale(mauvaise), (e) => e.code === 'OLLAMA_NOT_LOCAL', String(mauvaise));
    assert.throws(() => O.modeleOllama({ adresse: mauvaise, modele: 'qwen3' }), (e) => e.code === 'OLLAMA_NOT_LOCAL');
  }
  for (const modele of ['', 'qwen3 ; rm -rf', '../x', 'a'.repeat(101), undefined]) {
    assert.throws(() => O.modeleOllama({ adresse: ADRESSE, modele }), (e) => e.code === 'OLLAMA_MODEL_INVALID', String(modele));
  }
  // Un modèle « cloud » : Ollama l'accepterait sur localhost, puis enverrait la conversation en ligne
  for (const modele of ['gpt-oss:120b-cloud', 'glm-4.6:cloud', 'QWEN3:Cloud']) {
    assert.throws(() => O.modeleOllama({ adresse: ADRESSE, modele }), (e) => e.code === 'OLLAMA_CLOUD_REFUSED', modele);
  }
  for (const modele of ['qwen3', 'qwen3:4b', 'qwen2.5:3b-instruct', 'library/qwen3:latest']) {
    assert.equal(O.modeleOllama({ adresse: ADRESSE, modele }).nom, `ollama:${modele}`);
  }
  assert.equal(O.estAdresseLocale(SUPABASE_LOCAL), true);
  assert.equal(O.estAdresseLocale('http://kong:8000'), true, 'la pile locale dans Docker');
  assert.equal(O.estAdresseLocale(PROJET_HEBERGE), false);
  assert.equal(O.estAdresseLocale('https://localhost.supabase.co'), false);
  assert.equal(O.estAdresseLocale(''), false);
});

// ---------------------------------------------------------------------------
test('2. traduction : vers Ollama et retour', () => {
  const outils = [{ nom: 'mes_permissions', description: 'Tes permissions.', schema: { type: 'object', properties: {}, additionalProperties: false } }];
  assert.deepEqual(O.outilsVersOllama(outils), [{ type: 'function', function: {
    name: 'mes_permissions', description: 'Tes permissions.', parameters: outils[0].schema } }]);
  const messages = O.messagesVersOllama('Consignes.', [
    { role: 'utilisateur', contenu: 'Que puis-je faire ?' },
    { role: 'assistant', appels: [{ id: 'a', nom: 'mes_permissions', entree: {} }] },
    { role: 'outil', resultats: [{ id: 'a', nom: 'mes_permissions', donnees: { permissions: ['shipments.view'] } },
                                 { id: 'b', nom: 'colis_situation', erreur: 'TOOL_NOT_ALLOWED' }] },
    { role: 'assistant', contenu: 'Voici.' }
  ]);
  assert.deepEqual(messages.map((m) => m.role), ['system', 'user', 'assistant', 'tool', 'tool', 'assistant']);
  assert.equal(messages[0].content, 'Consignes.');
  assert.deepEqual(messages[2].tool_calls, [{ function: { name: 'mes_permissions', arguments: {} } }]);
  assert.deepEqual(JSON.parse(messages[3].content), { donnees: { permissions: ['shipments.view'] } });
  assert.equal(messages[3].tool_name, 'mes_permissions');
  assert.deepEqual(JSON.parse(messages[4].content), { erreur: 'TOOL_NOT_ALLOWED' });

  assert.deepEqual(O.reponseDepuisOllama({ message: { content: '<think>je réfléchis…</think>\nBonjour !' } }), { texte: 'Bonjour !' });
  assert.deepEqual(O.reponseDepuisOllama({ message: { content: '', tool_calls: [
    { function: { name: 'colis_situation', arguments: { numero: 'GSE-1' } } },
    { function: { name: 'mes_permissions', arguments: '{"x":1}' } },
    { function: { name: 'autre', arguments: '{pas du json' } }] } }),
  { appels: [{ id: 'ollama-1', nom: 'colis_situation', entree: { numero: 'GSE-1' } },
             { id: 'ollama-2', nom: 'mes_permissions', entree: { x: 1 } },
             { id: 'ollama-3', nom: 'autre', entree: { illisible: true } }] });
  assert.throws(() => O.reponseDepuisOllama({}), (e) => e.code === 'MODEL_UNAVAILABLE');
  assert.throws(() => O.reponseDepuisOllama({ message: { content: 3 } }), (e) => e.code === 'MODEL_UNAVAILABLE');
});

// ---------------------------------------------------------------------------
test('3. bout en bout : question, outil revérifié par le noyau, réponse', async () => {
  ollama.recus.length = 0;
  ollama.suite = [
    // 1er tour : un outil permis et un outil hors du catalogue (le noyau doit le refuser)
    message({ content: '', tool_calls: [{ function: { name: 'mes_permissions', arguments: {} } },
                                        { function: { name: 'supprimer_colis', arguments: { numero: 'GSE-1' } } }] }),
    message({ content: '<think>…</think>Vous pouvez voir les colis.' })
  ];
  const base = doublureBase();
  const journal = [];
  const gerer = creerGestionnaire({
    contexte: 'equipe',
    env: { SUPABASE_URL: SUPABASE_LOCAL, SUPABASE_ANON_KEY: CLE_PUBLIQUE, GOSHIP_AI_FOURNISSEUR: 'ollama',
           GOSHIP_AI_OLLAMA_URL: ADRESSE, GOSHIP_AI_OLLAMA_MODELE: 'qwen3:4b' },
    fetch: fetchMixte(base), consigner: (e) => journal.push(e)
  });
  const reponse = await gerer(requete({ message: 'Que puis-je faire dans le tableau de bord ?' }));
  const corps = await reponse.json();
  assert.equal(reponse.status, 200, JSON.stringify(corps));
  assert.equal(corps.reponse, 'Vous pouvez voir les colis.');
  assert.deepEqual(corps.outils, ['rechercher_connaissances', 'mes_permissions']);

  assert.equal(ollama.recus.length, 2);
  const premier = ollama.recus[0];
  // La mémoire de contexte est demandée à chaque appel : sans elle, Ollama coupe une longue demande en silence
  assert.deepEqual(ollama.recus.map((x) => x.corps.options.num_ctx), [8192, 8192]);
  assert.equal(premier.methode, 'POST');
  assert.equal(premier.chemin, '/api/chat');
  assert.equal(premier.corps.model, 'qwen3:4b');
  assert.equal(premier.corps.stream, false);
  assert.equal(premier.corps.think, false);
  assert.equal(premier.corps.messages[0].role, 'system');
  assert.equal(premier.corps.messages.at(-1).content, 'Que puis-je faire dans le tableau de bord ?');
  assert.deepEqual(premier.corps.tools.map((t) => t.function.name),
                   ['rechercher_connaissances', 'mes_permissions', 'colis_situation', 'colis_a_traiter'],
                   'seulement les outils du contexte et des permissions');
  const tout = JSON.stringify(ollama.recus);
  assert.ok(!tout.includes(JETON) && !tout.includes('SIGNATURE-SECRETE') && !tout.includes(CLE_PUBLIQUE),
            'ni jeton ni clé vers Ollama');
  assert.ok(!premier.entetes.authorization, 'aucun en-tête d\'autorisation vers Ollama');

  const second = ollama.recus[1].corps.messages;
  const resultats = second.filter((m) => m.role === 'tool').map((m) => [m.tool_name, JSON.parse(m.content)]);
  assert.deepEqual(resultats[1], ['supprimer_colis', { erreur: 'TOOL_NOT_ALLOWED' }], 'le noyau refuse l\'outil inconnu');
  assert.ok(resultats[0][1].donnees, 'l\'outil permis a répondu');
  assert.equal(base.de('assistant_mes_permissions').length, 1);
  assert.ok(!base.appels.some((a) => /supprimer/.test(a.fonction)), 'rien d\'inconnu ne part vers la base');
});

// ---------------------------------------------------------------------------
test('4. pannes : MODEL_UNAVAILABLE, sans recopier la réponse d\'Ollama', async () => {
  const cas = [
    { statut: 500, texte: '{"error":"secret interne d\'Ollama"}' },
    { statut: 200, texte: 'pas du json, secret interne d\'Ollama' },
    { statut: 200, texte: JSON.stringify({ done: true }) },
    { statut: 200, texte: 'x'.repeat(1024 * 1024 + 10) }
  ];
  for (const etape of cas) {
    ollama.suite = [etape];
    const m = O.modeleOllama({ adresse: ADRESSE, modele: 'qwen3' });
    await assert.rejects(m.repondre({ systeme: 's', messages: [], outils: [] }), (e) => {
      assert.equal(e.code, 'MODEL_UNAVAILABLE');
      assert.ok(!`${e.message} ${e.detail}`.includes('secret interne'), 'la réponse d\'Ollama n\'est pas recopiée');
      return true;
    });
  }
  // demande coupée par Ollama (24/12/2026) : mémoire de contexte pleine → la réponse n'est pas servie ;
  // juste en dessous, ou sans le nombre (ancienne version d'Ollama), elle l'est
  const coupee = (lus) => ({ json: { ...message({ content: 'réponse sans ses consignes' }).json,
                                    ...(lus === undefined ? {} : { prompt_eval_count: lus }) } });
  ollama.suite = [coupee(O.CONTEXTE_JETONS)];
  await assert.rejects(O.modeleOllama({ adresse: ADRESSE, modele: 'qwen3' })
    .repondre({ systeme: 's', messages: [], outils: [] }), (e) => {
    assert.equal(e.code, 'MODEL_UNAVAILABLE');
    assert.ok(!`${e.message} ${e.detail}`.includes('sans ses consignes'), 'le texte coupé n\'est pas recopié');
    return true;
  });
  for (const lus of [O.CONTEXTE_JETONS - 1, undefined]) {
    ollama.suite = [coupee(lus)];
    const r = await O.modeleOllama({ adresse: ADRESSE, modele: 'qwen3' }).repondre({ systeme: 's', messages: [], outils: [] });
    assert.equal(r.texte, 'réponse sans ses consignes', `servie avec prompt_eval_count = ${lus}`);
  }
  // lent : délai dépassé
  ollama.suite = [{ attente: 300, ...message({ content: 'trop tard' }) }];
  await assert.rejects(O.modeleOllama({ adresse: ADRESSE, modele: 'qwen3', delaiMs: 50 })
    .repondre({ systeme: 's', messages: [], outils: [] }), (e) => e.code === 'MODEL_UNAVAILABLE');
  await new Promise((r) => setTimeout(r, 350));
  // arrêté : personne n'écoute
  const ferme = createServer();
  await new Promise((r) => ferme.listen(0, '127.0.0.1', r));
  const port = ferme.address().port;
  await new Promise((r) => ferme.close(r));
  await assert.rejects(O.modeleOllama({ adresse: `http://127.0.0.1:${port}`, modele: 'qwen3' })
    .repondre({ systeme: 's', messages: [], outils: [] }), (e) => e.code === 'MODEL_UNAVAILABLE');

  // Par l'Edge : 503 et le message habituel, rien d'Ollama
  ollama.suite = [{ statut: 500, texte: '{"error":"secret interne d\'Ollama"}' }];
  const base = doublureBase();
  const gerer = creerGestionnaire({
    contexte: 'equipe', consigner: () => {},
    env: { SUPABASE_URL: SUPABASE_LOCAL, SUPABASE_ANON_KEY: CLE_PUBLIQUE, GOSHIP_AI_FOURNISSEUR: 'ollama',
           GOSHIP_AI_OLLAMA_URL: ADRESSE, GOSHIP_AI_OLLAMA_MODELE: 'qwen3' },
    fetch: fetchMixte(base)
  });
  const r = await gerer(requete({ message: 'Bonjour' }));
  const texte = await r.text();
  assert.equal(r.status, 503);
  assert.match(texte, /MODEL_UNAVAILABLE/);
  assert.ok(!texte.includes('secret interne'));
  assert.equal(base.de('assistant_clore_tour')[0].args.p_erreur, 'MODEL_UNAVAILABLE', 'le tour est clos avec l\'erreur');
});

// ---------------------------------------------------------------------------
test('5. branchement : Ollama seulement avec une pile Supabase locale', async () => {
  const journal = [];
  const consigner = (e) => journal.push(e);
  const avec = (env) => modeleDepuisEnv(env, { consigner });
  assert.equal(avec({ SUPABASE_URL: SUPABASE_LOCAL }).nom, 'aucun', 'rien de posé : aucun modèle');
  assert.equal(avec({ SUPABASE_URL: SUPABASE_LOCAL, GOSHIP_AI_FOURNISSEUR: 'ollama', GOSHIP_AI_OLLAMA_MODELE: 'qwen3' }).nom,
               'ollama:qwen3', 'adresse par défaut : localhost');
  const cas = [
    [{ SUPABASE_URL: PROJET_HEBERGE, GOSHIP_AI_FOURNISSEUR: 'ollama', GOSHIP_AI_OLLAMA_MODELE: 'qwen3' },
     'OLLAMA_HOSTED_PROJECT_REFUSED'],
    [{ SUPABASE_URL: '', GOSHIP_AI_FOURNISSEUR: 'ollama', GOSHIP_AI_OLLAMA_MODELE: 'qwen3' }, 'OLLAMA_HOSTED_PROJECT_REFUSED'],
    [{ SUPABASE_URL: SUPABASE_LOCAL, GOSHIP_AI_FOURNISSEUR: 'ollama', GOSHIP_AI_OLLAMA_MODELE: 'qwen3',
       GOSHIP_AI_OLLAMA_URL: 'https://api.ollama.com' }, 'OLLAMA_NOT_LOCAL'],
    [{ SUPABASE_URL: SUPABASE_LOCAL, GOSHIP_AI_FOURNISSEUR: 'ollama' }, 'OLLAMA_MODEL_INVALID'],
    [{ SUPABASE_URL: SUPABASE_LOCAL, GOSHIP_AI_FOURNISSEUR: 'claude' }, 'PROVIDER_REFUSED'],
    // Depuis l'essai A3 (25/12/2026), openai est un fournisseur connu : sans modèle de la liste, refusé
    // pour ce motif ; avec un projet hébergé, refusé avant tout (essai-goship-ai-fournisseurs.mjs)
    [{ SUPABASE_URL: SUPABASE_LOCAL, GOSHIP_AI_FOURNISSEUR: 'openai' }, 'PROVIDER_MODEL_REFUSED'],
    [{ SUPABASE_URL: PROJET_HEBERGE, GOSHIP_AI_FOURNISSEUR: 'openai' }, 'HOSTED_PROJECT_REFUSED']
  ];
  for (const [env, code] of cas) {
    journal.length = 0;
    assert.equal(avec(env).nom, 'aucun', code);
    assert.deepEqual(journal, [{ evenement: 'configuration', resultat: code }]);
  }
  // Le projet d'essai, variables posées : 503 et aucun appel vers Ollama
  ollama.recus.length = 0;
  ollama.suite = [message({ content: 'ne doit pas être appelé' })];
  const base = doublureBase();
  const gerer = creerGestionnaire({
    contexte: 'equipe', consigner: () => {},
    env: { SUPABASE_URL: PROJET_HEBERGE, SUPABASE_ANON_KEY: CLE_PUBLIQUE, GOSHIP_AI_FOURNISSEUR: 'ollama',
           GOSHIP_AI_OLLAMA_URL: ADRESSE, GOSHIP_AI_OLLAMA_MODELE: 'qwen3' },
    fetch: fetchMixte(base)
  });
  const r = await gerer(requete({ message: 'Bonjour' }));
  assert.equal(r.status, 503);
  assert.equal(ollama.recus.length, 0, 'un projet hébergé n\'appelle jamais Ollama');
  ollama.suite = [];
});

// ---------------------------------------------------------------------------
test('6. code : local seulement, aucune clé, les fonctions Edge inchangées', () => {
  const source = readFileSync(join(PARTAGE, 'ollama.mjs'), 'utf8').replace(/\/\/.*$/gm, '');
  const adresses = [...source.matchAll(/https?:\/\/[^\s'"`)]+/g)].map((m) => m[0]);
  assert.deepEqual(adresses.filter((a) => !/^http:\/\/localhost:11434$/.test(a)), [], 'aucune adresse hors de localhost');
  assert.ok(!/api[_-]?key|authorization|bearer|sk-/i.test(source), 'aucune clé ni en-tête d\'autorisation');
  for (const f of ['assistant-client/index.ts', 'assistant-equipe/index.ts']) {
    const deno = readFileSync(join(EDGE, f), 'utf8');
    assert.deepEqual([...deno.matchAll(/from "([^"]+)"/g)].map((m) => m[1]), ['../_shared/serveur.mjs']);
    assert.ok(!/ollama/i.test(deno), `${f} ne nomme pas Ollama : le choix passe par l'environnement`);
  }
});

// ---------------------------------------------------------------------------
test('7. pile Docker : kong accepté avec Ollama local seulement', async () => {
  // Une fonction de `supabase start` : la base est à http://kong:8000
  const poser = async (env, modele) => {
    const base = doublureBase();
    const adresses = [];
    const mixte = fetchMixte(base);
    const gerer = creerGestionnaire({
      contexte: 'equipe', consigner: () => {}, ...(modele ? { modele } : {}),
      env: { SUPABASE_ANON_KEY: CLE_PUBLIQUE, ...env },
      fetch: (url, options) => {
        if (!String(url).startsWith(ADRESSE)) adresses.push(String(url));
        return mixte(url, options);
      }
    });
    const r = await gerer(requete({ message: 'Que puis-je faire ?' }));
    return { statut: r.status, corps: await r.json(), adresses };
  };
  const OLLAMA = { GOSHIP_AI_FOURNISSEUR: 'ollama', GOSHIP_AI_OLLAMA_URL: ADRESSE, GOSHIP_AI_OLLAMA_MODELE: 'qwen3' };

  ollama.suite = [message({ content: 'Bonjour.' })];
  const avec = await poser({ SUPABASE_URL: SUPABASE_DOCKER, ...OLLAMA });
  assert.equal(avec.statut, 200, JSON.stringify(avec.corps));
  assert.equal(avec.corps.reponse, 'Bonjour.');
  assert.ok(avec.adresses.length >= 2, 'la base a été appelée');
  for (const a of avec.adresses) assert.ok(a.startsWith(`${SUPABASE_DOCKER}/rest/v1/rpc/`), `l'appel part vers kong : ${a}`);

  // Un autre modèle, même pile : kong reste refusé par le transport, rien ne part
  const autre = await poser({ SUPABASE_URL: SUPABASE_DOCKER }, { nom: 'autre', repondre: async () => ({ texte: 'non' }) });
  assert.equal(autre.statut, 500);
  assert.equal(autre.corps.erreur.code, 'INTERNAL_ERROR');
  assert.deepEqual(autre.adresses, []);

  // kong avec des identifiants : refusé, rien ne part (ni vers kong, ni vers localhost)
  const identifiants = await poser({ SUPABASE_URL: 'http://u:p@kong:8000', ...OLLAMA });
  assert.equal(identifiants.statut, 500);
  assert.deepEqual(identifiants.adresses, []);

  // Toute autre adresse passe telle quelle, avec le même fetch, même avec Ollama
  const chercher = () => {};
  for (const url of [SUPABASE_LOCAL, PROJET_HEBERGE, 'https://kong:8000', 'http://kong.example.com:8000',
                     'http://10.0.0.5:8000', 'http://u:p@kong:8000', 'http://u@kong:8000', 'http://kong@evil.com',
                     'http://kong.:8000', '', 'illisible']) {
    const b = baseLocale(url, { nom: 'ollama:qwen3' }, chercher);
    assert.equal(b.url, url);
    assert.equal(b.fetch, chercher, url);
  }
  assert.equal(baseLocale(SUPABASE_DOCKER, undefined, chercher).url, SUPABASE_DOCKER, 'sans modèle : inchangé');
});

// ---------------------------------------------------------------------------
test('8. délai réglable : GOSHIP_AI_OLLAMA_DELAI, de 10 à 600 s, 120 s par défaut', async (t) => {
  // La lecture : des secondes entières, sinon une erreur de configuration (jamais un délai deviné)
  for (const [texte, ms] of [['', 120000], [undefined, 120000], ['  ', 120000], ['300', 300000], [' 240 ', 240000],
                             ['10', 10000], ['600', 600000]]) {
    assert.equal(O.delaiDepuisTexte(texte), ms, String(texte));
  }
  for (const texte of ['9', '601', '0', '-30', '12.5', '1e3', 'abc', '120s', '99999']) {
    assert.throws(() => O.delaiDepuisTexte(texte), (e) => e.code === 'OLLAMA_TIMEOUT_INVALID', texte);
  }
  for (const delaiMs of [0, -1, 600001, 12500.5, '30000', null]) {
    assert.throws(() => O.modeleOllama({ adresse: ADRESSE, modele: 'qwen3', delaiMs }),
                  (e) => e.code === 'OLLAMA_TIMEOUT_INVALID', String(delaiMs));
  }

  // Le choix par l'environnement : le délai suit la variable ; illisible, aucun modèle et le journal le dit
  const journal = [];
  const avec = (env) => modeleDepuisEnv({ SUPABASE_URL: SUPABASE_LOCAL, GOSHIP_AI_FOURNISSEUR: 'ollama',
                                          GOSHIP_AI_OLLAMA_MODELE: 'qwen3', ...env }, { consigner: (e) => journal.push(e) });
  assert.equal(avec({}).delai_s, 120);
  assert.equal(avec({ GOSHIP_AI_OLLAMA_DELAI: '300' }).delai_s, 300);
  assert.equal(avec({ GOSHIP_AI_OLLAMA_DELAI: 'beaucoup' }).nom, 'aucun');
  assert.deepEqual(journal, [{ evenement: 'configuration', resultat: 'OLLAMA_TIMEOUT_INVALID' }]);
  journal.length = 0;
  assert.equal(avec({ SUPABASE_URL: PROJET_HEBERGE, GOSHIP_AI_OLLAMA_DELAI: '300' }).nom, 'aucun',
               'un délai posé ne rouvre jamais la porte d\'un projet hébergé');
  assert.deepEqual(journal, [{ evenement: 'configuration', resultat: 'OLLAMA_HOSTED_PROJECT_REFUSED' }]);

  // La coupure arrive au délai choisi, pas avant (minuterie simulée)
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const attendre = (url, { signal }) => new Promise((_, rejeter) => {
    signal.addEventListener('abort', () => rejeter(new Error('coupé')));
  });
  const modele = O.modeleOllama({ adresse: ADRESSE, modele: 'qwen3', fetch: attendre, delaiMs: 240000 });
  let fini = false;
  const reponse = modele.repondre({ systeme: 's', messages: [{ role: 'utilisateur', texte: 'Bonjour' }], outils: [] })
    .finally(() => { fini = true; });
  t.mock.timers.tick(239999);
  await Promise.resolve(); await Promise.resolve();
  assert.equal(fini, false, 'à 239,999 s, la réponse est encore attendue');
  t.mock.timers.tick(1);
  await assert.rejects(reponse, (e) => e.code === 'MODEL_UNAVAILABLE');
});
