// GoShip AI — les adaptateurs de l'essai comparatif A3 (Anthropic, OpenAI, Gemini), sans réseau ni clé réelle.
//
//   node --test outils/essais-services/essai-goship-ai-fournisseurs.mjs
//
// Autorisation du propriétaire du 25/12/2026 (« Autoriser l'essai ») : pile locale et données fictives seulement.
// Ce banc n'appelle AUCUN fournisseur : un fetch simulé joue chaque API telle que sa documentation officielle la
// décrit (vérifiée le 25/12/2026), et la base est la même doublure que dans essai-goship-ai-ollama.mjs. On vérifie :
//   1. création : liste fermée de modèles, clé exigée, délai et effort bornés — refus avant tout appel ;
//   2. requête : adresse fixe du fournisseur, clé dans le seul en-tête prévu, corps attendu (store: false,
//      réflexion basse, pas de temperature chez Anthropic), aucun jeton ni clé de GoShip vers le fournisseur ;
//   3. retour : appels d'outils et texte traduits, jetons comptés, arguments illisibles signalés ;
//   4. bout en bout : un appel d'outil revérifié par le noyau, l'« etat » du fournisseur (réflexion signée,
//      raisonnement chiffré, étapes signées) renvoyé TEL QUEL au tour suivant, et jamais vers le navigateur
//      ni le journal ; chaque appel d'outil reçoit un résultat (refus, ou NOT_EXECUTED au-delà de 4) ;
//   5. pannes : 401, 429, 500, délai, réseau, réponse trop grande, illisible, refus du modèle → MODEL_UNAVAILABLE,
//      et la clé ne paraît dans aucune erreur ni réponse ;
//   6. branchement : serveur.mjs ne prend ces fournisseurs qu'avec une pile Supabase locale ; avec un projet
//      hébergé (E, préproduction, production), refus et modeleAbsent, même avec une clé posée ; la clé n'apparaît
//      jamais au journal ; les jetons ne sortent dans la réponse que sur demande et en local ;
//   7. code : chaque adaptateur ne connaît que l'adresse de son fournisseur, aucune clé écrite, les fonctions
//      Edge déployées n'importent toujours que serveur.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ICI = dirname(fileURLToPath(import.meta.url));
const EDGE = join(ICI, '..', 'goship-ai', 'supabase', 'functions');
const PARTAGE = join(EDGE, '_shared');
const H = await import(join(PARTAGE, 'hebergeur.mjs'));
const A = await import(join(PARTAGE, 'anthropic.mjs'));
const OA = await import(join(PARTAGE, 'openai.mjs'));
const G = await import(join(PARTAGE, 'gemini.mjs'));
const { creerGestionnaire, modeleDepuisEnv, delaiHebergeDepuisTexte, baseLocale } = await import(join(PARTAGE, 'serveur.mjs'));

// Des valeurs factices : aucune n'ouvre rien nulle part
const CLE = 'cle-factice-du-fournisseur-ESSAI-0123456789';
const JETON = 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJtYXJpZSJ9.SIGNATURE-SECRETE_marie';
const CLE_PUBLIQUE = 'cle-publique-du-projet';
const SUPABASE_LOCAL = 'http://127.0.0.1:54321';
const PROJET_HEBERGE = 'https://omrtsyfmnswdpvlmvkmr.supabase.co';
const SECRET_REFLEXION = 'SIGNATURE-DE-REFLEXION-OPAQUE';

const FOURNISSEURS = {
  anthropic: { fabrique: A.modeleAnthropic, adresse: A.ADRESSE_ANTHROPIC, modele: 'claude-haiku-5-5' },
  openai: { fabrique: OA.modeleOpenAI, adresse: OA.ADRESSE_OPENAI, modele: 'gpt-6-luna' },
  gemini: { fabrique: G.modeleGemini, adresse: G.ADRESSE_GEMINI, modele: 'gemini-3.5-flash-lite' }
};

// ---------------------------------------------------------------------------
// Les réponses des fournisseurs, dans leur forme documentée
const reponses = {
  anthropic: {
    outil: (id, nom, input) => ({
      id: 'msg_1', type: 'message', role: 'assistant', stop_reason: 'tool_use',
      content: [{ type: 'thinking', thinking: '', signature: SECRET_REFLEXION },
                { type: 'tool_use', id, name: nom, input }],
      usage: { input_tokens: 900, output_tokens: 40 }
    }),
    outils: (appels) => ({
      id: 'msg_1', type: 'message', role: 'assistant', stop_reason: 'tool_use',
      content: [{ type: 'thinking', thinking: '', signature: SECRET_REFLEXION },
                ...appels.map(([id, nom, input]) => ({ type: 'tool_use', id, name: nom, input }))],
      usage: { input_tokens: 900, output_tokens: 40 }
    }),
    texte: (t) => ({ id: 'msg_2', type: 'message', role: 'assistant', stop_reason: 'end_turn',
                     content: [{ type: 'text', text: t }], usage: { input_tokens: 1200, output_tokens: 30 } })
  },
  openai: {
    outils: (appels) => ({
      id: 'resp_1', status: 'completed',
      output: [{ type: 'reasoning', id: 'rs_1', summary: [], encrypted_content: SECRET_REFLEXION },
               ...appels.map(([id, nom, input]) => ({ type: 'function_call', id: `fc_${id}`, call_id: id, name: nom,
                                                      arguments: JSON.stringify(input) }))],
      usage: { input_tokens: 900, output_tokens: 40, output_tokens_details: { reasoning_tokens: 12 } }
    }),
    texte: (t) => ({ id: 'resp_2', status: 'completed',
                     output: [{ type: 'message', role: 'assistant', content: [{ type: 'output_text', text: t }] }],
                     usage: { input_tokens: 1200, output_tokens: 30, output_tokens_details: { reasoning_tokens: 0 } } })
  },
  gemini: {
    // Une demande d'outils finit en « requires_action » (référence de l'API Interactions, vérifiée le 25/12/2026)
    outils: (appels) => ({
      id: 'int_1', status: 'requires_action',
      steps: [{ type: 'thought', signature: SECRET_REFLEXION },
              ...appels.map(([id, nom, input]) => ({ type: 'function_call', id, name: nom, arguments: input }))],
      usage: { total_input_tokens: 900, total_output_tokens: 40, total_thought_tokens: 12 }
    }),
    texte: (t) => ({ id: 'int_2', status: 'completed',
                     steps: [{ type: 'model_output', content: [{ type: 'text', text: t }] }],
                     usage: { total_input_tokens: 1200, total_output_tokens: 30, total_thought_tokens: 0 } })
  }
};
reponses.anthropic.outils = reponses.anthropic.outils ?? ((a) => a);

// Un faux fournisseur : chaque requête est gardée, « suite » dit quoi répondre
function fauxFournisseur(adresse) {
  const f = { recus: [], suite: [] };
  f.fetch = async (url, options) => {
    if (String(url) !== adresse) throw new Error(`adresse inattendue : ${url}`);
    f.recus.push({ url: String(url), options, entetes: options.headers, corps: JSON.parse(options.body) });
    const etape = f.suite.shift() ?? { statut: 500, texte: 'scénario épuisé' };
    if (etape.jamais) {
      return new Promise((_, rejeter) => options.signal.addEventListener('abort', () => rejeter(new Error('abandon'))));
    }
    if (etape.reseau) throw new TypeError('fetch failed');
    return new Response(etape.texte ?? JSON.stringify(etape.json), { status: etape.statut ?? 200,
                                                                      headers: { 'Content-Type': 'application/json' } });
  };
  return f;
}

// La doublure de la base (mêmes réponses que dans essai-goship-ai-ollama.mjs)
function doublureBase({ permissions = ['shipments.view'], historique = null } = {}) {
  const appels = [];
  const fetch = async (url, options) => {
    const fonction = String(url).split('/rpc/')[1];
    const args = JSON.parse(options.body);
    appels.push({ fonction, args, entetes: options.headers });
    const repondre = (corps) => new Response(JSON.stringify(corps), { status: 200 });
    switch (fonction) {
      case 'assistant_ouvrir_tour':
        return repondre({ ok: true, deja: false, conversation: '6f1c2a7e-1111-4222-8333-944455556666', message: 7,
                          historique: historique ?? [{ role: 'utilisateur', contenu: args.p_message }],
                          utilisateur: { langue: 'fr', permissions }, limites: { tours_outils_max: 4 } });
      case 'assistant_rechercher_connaissances':
        return repondre({ fiches: [], etat: 'base_vide' });
      case 'assistant_mes_permissions':
        return repondre({ role: 'employe', equipe: true, permissions_de_la_session: permissions });
      case 'assistant_journaliser': return repondre(args.p_evenements.length);
      case 'assistant_clore_tour': return repondre({ ok: true });
      default: return new Response(JSON.stringify({ code: 'PGRST202' }), { status: 404 });
    }
  };
  return { fetch, appels, de: (f) => appels.filter((a) => a.fonction === f) };
}

const requete = (corps) => new Request('http://edge/assistant-equipe', {
  method: 'POST', headers: { Authorization: `Bearer ${JETON}`, 'Content-Type': 'application/json' },
  body: JSON.stringify(corps)
});

const envEssai = (fournisseur, plus = {}) => ({
  SUPABASE_URL: SUPABASE_LOCAL, SUPABASE_ANON_KEY: CLE_PUBLIQUE, GOSHIP_AI_FOURNISSEUR: fournisseur,
  GOSHIP_AI_MODELE: FOURNISSEURS[fournisseur].modele, GOSHIP_AI_CLE: CLE, ...plus
});

// ---------------------------------------------------------------------------
test('1. création : liste fermée, clé, délai et effort, refusés avant tout appel', () => {
  const rien = () => { throw new Error('aucun appel attendu'); };
  for (const [nom, f] of Object.entries(FOURNISSEURS)) {
    for (const modele of H.MODELES_ESSAI[nom]) {
      assert.equal(f.fabrique({ cle: CLE, modele, fetch: rien }).nom, `${nom}:${modele}`);
    }
    // Hors liste : un modèle plus cher, un autre fournisseur, une faute de frappe, rien
    for (const modele of ['claude-opus-5-5', 'gpt-6.2-sol-pro', 'gemini-helium-pro', 'qwen3:8b', '', undefined,
                          H.MODELES_ESSAI[nom === 'anthropic' ? 'openai' : 'anthropic'][0]]) {
      assert.throws(() => f.fabrique({ cle: CLE, modele, fetch: rien }), (e) => e.code === 'PROVIDER_MODEL_REFUSED', `${nom} ${modele}`);
    }
    for (const cle of [undefined, '', 'courte', 'avec des espaces dans la clé factice', `${CLE}\n`, 42]) {
      assert.throws(() => f.fabrique({ cle, modele: f.modele, fetch: rien }),
                    (e) => e.code === 'PROVIDER_KEY_MISSING' && !String(e.detail).includes(CLE), `${nom} clé ${cle}`);
    }
    for (const delaiMs of [0, -1, 120001, 150000, 1.5, '60000', null]) {
      assert.throws(() => f.fabrique({ cle: CLE, modele: f.modele, fetch: rien, delaiMs }),
                    (e) => e.code === 'PROVIDER_TIMEOUT_INVALID', `${nom} délai ${delaiMs}`);
    }
    for (const effort of ['', 'max', 'xhigh', 'minimal', 'LOW']) {
      assert.throws(() => f.fabrique({ cle: CLE, modele: f.modele, fetch: rien, effort }),
                    (e) => e.code === 'PROVIDER_EFFORT_INVALID', `${nom} effort ${effort}`);
    }
  }
  assert.equal(Object.isFrozen(H.MODELES_ESSAI), true);
  assert.equal(Object.isFrozen(H.MODELES_ESSAI.anthropic), true);
  // Le délai de la configuration : 10 à 120 s, jamais au-delà des 150 s d'une fonction Edge
  for (const [texte, ms] of [['', 60000], [undefined, 60000], ['10', 10000], ['120', 120000], [' 90 ', 90000]]) {
    assert.equal(delaiHebergeDepuisTexte(texte), ms, String(texte));
  }
  for (const texte of ['9', '121', '150', '600', '0', '-5', '1e2', '60s', 'abc']) {
    assert.throws(() => delaiHebergeDepuisTexte(texte), (e) => e.code === 'PROVIDER_TIMEOUT_INVALID', texte);
  }
});

// ---------------------------------------------------------------------------
test('2. requête : adresse fixe, clé dans le seul en-tête prévu, corps attendu', async () => {
  const outils = [{ nom: 'mes_permissions', description: 'Tes permissions.', schema: { type: 'object', properties: {}, additionalProperties: false } }];
  const messages = [{ role: 'utilisateur', contenu: 'Bonjour' }];
  for (const [nom, f] of Object.entries(FOURNISSEURS)) {
    const faux = fauxFournisseur(f.adresse);
    faux.suite = [{ json: reponses[nom].texte('Bonjour.') }];
    const m = f.fabrique({ cle: CLE, modele: f.modele, fetch: faux.fetch });
    const r = await m.repondre({ systeme: 'Consignes.', messages, outils, langue: 'fr' });
    assert.equal(r.texte, 'Bonjour.');
    const recu = faux.recus[0];
    assert.equal(recu.url, f.adresse);
    assert.equal(recu.options.method, 'POST');
    assert.equal(recu.options.redirect, 'error', 'aucune redirection : la clé ne part nulle part ailleurs');
    assert.ok(recu.options.signal, 'délai borné');
    const entetes = Object.fromEntries(Object.entries(recu.entetes).map(([k, v]) => [k.toLowerCase(), v]));
    const ouLaCle = Object.entries(entetes).filter(([, v]) => String(v).includes(CLE)).map(([k]) => k);
    assert.deepEqual(ouLaCle, [{ anthropic: 'x-api-key', openai: 'authorization', gemini: 'x-goog-api-key' }[nom]], nom);
    assert.ok(!recu.options.body.includes(CLE), 'la clé n\'est pas dans le corps');
    const c = recu.corps;
    assert.equal(c.model, f.modele);
    if (nom === 'anthropic') {
      assert.equal(entetes['anthropic-version'], '2026-10-21');
      assert.equal(c.system, 'Consignes.');
      assert.deepEqual(c.output_config, { effort: 'low' });
      assert.ok(c.max_tokens > 0);
      for (const interdit of ['temperature', 'top_p', 'top_k', 'thinking', 'tool_choice']) assert.ok(!(interdit in c), interdit);
      assert.deepEqual(c.messages, [{ role: 'user', content: 'Bonjour' }]);
      assert.deepEqual(c.tools, [{ name: 'mes_permissions', description: 'Tes permissions.', input_schema: outils[0].schema }]);
    } else if (nom === 'openai') {
      assert.equal(entetes.authorization, `Bearer ${CLE}`);
      assert.equal(c.store, false);
      assert.equal(c.instructions, 'Consignes.');
      assert.deepEqual(c.reasoning, { effort: 'low' });
      assert.deepEqual(c.input, [{ role: 'user', content: 'Bonjour' }]);
      assert.deepEqual(c.tools, [{ type: 'function', name: 'mes_permissions', description: 'Tes permissions.',
                                   parameters: outils[0].schema, strict: false }]);
    } else {
      assert.equal(c.store, false);
      assert.equal(c.system_instruction, 'Consignes.');
      assert.deepEqual(c.input, [{ type: 'user_input', content: [{ type: 'text', text: 'Bonjour' }] }]);
      assert.ok(!('thinking_level' in c.generation_config), 'Flash-Lite garde son réglage par défaut');
      assert.deepEqual(c.tools, [{ type: 'function', name: 'mes_permissions', description: 'Tes permissions.',
                                   parameters: outils[0].schema }]);
    }
  }
  // Gemini Helium : le niveau de réflexion documenté est demandé
  const faux = fauxFournisseur(G.ADRESSE_GEMINI);
  faux.suite = [{ json: reponses.gemini.texte('ok') }];
  await G.modeleGemini({ cle: CLE, modele: 'gemini-helium', fetch: faux.fetch, effort: 'medium' })
    .repondre({ systeme: '', messages, outils: [] });
  assert.equal(faux.recus[0].corps.generation_config.thinking_level, 'medium');
  assert.ok(!('tools' in faux.recus[0].corps), 'aucun outil : pas de liste vide');
});

// ---------------------------------------------------------------------------
test('3. retour : appels d\'outils, texte, jetons, arguments illisibles', () => {
  assert.deepEqual(A.reponseDepuisAnthropic(reponses.anthropic.outils([['t1', 'colis_situation', { numero: 'GSE-1' }]])).appels,
                   [{ id: 't1', nom: 'colis_situation', entree: { numero: 'GSE-1' } }]);
  assert.deepEqual(A.reponseDepuisAnthropic(reponses.anthropic.texte(' Bonjour. ')),
                   { texte: 'Bonjour.', jetons: { entree: 1200, entree_cache_lue: 0, entree_cache_ecrite: 0, sortie: 30, reflexion: 0 } });
  const oa = OA.reponseDepuisOpenAI({ status: 'completed', output: [{ type: 'function_call', call_id: 'c1', name: 'x', arguments: '{pas du json' },
                                               { type: 'function_call', call_id: 'c2', name: 'y', arguments: '{"a":1}' }],
                                      usage: { input_tokens: 5, output_tokens: 2, output_tokens_details: { reasoning_tokens: 1 } } });
  assert.deepEqual(oa.appels, [{ id: 'c1', nom: 'x', entree: { illisible: true } }, { id: 'c2', nom: 'y', entree: { a: 1 } }]);
  assert.deepEqual(oa.jetons, { entree: 5, entree_cache_lue: 0, entree_cache_ecrite: 0, sortie: 2, reflexion: 1 });
  assert.deepEqual(G.reponseDepuisGemini(reponses.gemini.texte('Salut')).jetons,
                   { entree: 1200, entree_cache_lue: 0, entree_cache_ecrite: 0, sortie: 30, reflexion: 0 });
  assert.deepEqual(G.reponseDepuisGemini({ status: 'requires_action', steps: [{ type: 'function_call', id: 'g1', name: 'z', arguments: [1] }] }).appels,
                   [{ id: 'g1', nom: 'z', entree: { illisible: true } }]);
  // Réponses inutilisables : MODEL_UNAVAILABLE, jamais une réponse devinée
  const vides = [
    [A.reponseDepuisAnthropic, {}], [A.reponseDepuisAnthropic, { content: [] }],
    [A.reponseDepuisAnthropic, { content: [{ type: 'text', text: 'non' }], stop_reason: 'refusal' }],
    [OA.reponseDepuisOpenAI, {}], [OA.reponseDepuisOpenAI, { output: [] }],
    [OA.reponseDepuisOpenAI, { output: [{ type: 'message', content: [{ type: 'refusal', refusal: 'non' }] }] }],
    [G.reponseDepuisGemini, {}], [G.reponseDepuisGemini, { steps: [] }],
    [G.reponseDepuisGemini, { status: 'in_progress', steps: [{ type: 'model_output', content: [{ type: 'text', text: 'x' }] }] }]
  ];
  for (const [lire, donnees] of vides) assert.throws(() => lire(donnees), (e) => e.code === 'MODEL_UNAVAILABLE', JSON.stringify(donnees));
  // Jetons absents ou absurdes : 0, jamais NaN
  assert.deepEqual(A.reponseDepuisAnthropic({ stop_reason: 'end_turn', content: [{ type: 'text', text: 'a' }],
                                              usage: { input_tokens: 'x', output_tokens: -3 } }).jetons,
                   { entree: 0, entree_cache_lue: 0, entree_cache_ecrite: 0, sortie: 0, reflexion: 0 });
});

// ---------------------------------------------------------------------------
// Ce que le fournisseur a reçu au second tour, ramené à « l'état renvoyé » et « les résultats »
const second = {
  anthropic: (c) => ({ etat: c.messages.at(-2).content, resultats: c.messages.at(-1).content
    .map((b) => [b.tool_use_id, JSON.parse(b.content)]) }),
  openai: (c) => ({ etat: c.input.filter((e) => e.type === 'reasoning' || e.type === 'function_call'),
                    resultats: c.input.filter((e) => e.type === 'function_call_output').map((e) => [e.call_id, JSON.parse(e.output)]) }),
  gemini: (c) => ({ etat: c.input.filter((e) => e.type === 'thought' || e.type === 'function_call'),
                    resultats: c.input.filter((e) => e.type === 'function_result').map((e) => [e.call_id, JSON.parse(e.result[0].text)]) })
};

for (const nom of Object.keys(FOURNISSEURS)) {
  test(`4. bout en bout (${nom}) : outil revérifié par le noyau, état renvoyé tel quel, rien vers le navigateur`, async () => {
    const f = FOURNISSEURS[nom];
    const faux = fauxFournisseur(f.adresse);
    const premiere = reponses[nom].outils([['a1', 'mes_permissions', {}], ['a2', 'supprimer_colis', { numero: 'GSE-1' }]]);
    faux.suite = [{ json: premiere }, { json: reponses[nom].texte('Vous pouvez voir les colis.') }];
    const base = doublureBase();
    const journal = [];
    const gerer = creerGestionnaire({
      contexte: 'equipe', env: envEssai(nom, { GOSHIP_AI_ESSAI_JETONS: '1' }), consigner: (e) => journal.push(e),
      fetch: (url, options) => (String(url) === f.adresse ? faux.fetch(url, options) : base.fetch(url, options))
    });
    const reponse = await gerer(requete({ message: 'Que puis-je faire dans le tableau de bord ?' }));
    const texte = await reponse.text();
    const corps = JSON.parse(texte);
    assert.equal(reponse.status, 200, texte);
    assert.equal(corps.reponse, 'Vous pouvez voir les colis.');
    assert.deepEqual(corps.outils, ['rechercher_connaissances', 'mes_permissions']);
    // Le banc comparatif lit le modèle et les jetons comptés (essai local, sur demande)
    const r12 = nom === 'anthropic' ? {} : { reflexion: 12 };
    assert.deepEqual(corps.essai, { modele: `${nom}:${f.modele}`, appels_modele: 2,
                                    jetons: { entree: 2100, sortie: 70, reflexion: nom === 'anthropic' ? 0 : 12 },
                                    par_appel: [{ entree: 900, sortie: 40, ...r12 }, { entree: 1200, sortie: 30 }] });

    assert.equal(faux.recus.length, 2);
    const s = second[nom](faux.recus[1].corps);
    // L'état du fournisseur revient octet pour octet (sinon l'API refuse, ou perd sa réflexion)
    const attendu = { anthropic: premiere.content, openai: premiere.output, gemini: premiere.steps }[nom];
    assert.deepEqual(s.etat, attendu);
    // Le noyau a refusé l'outil inconnu ; l'outil permis a répondu
    assert.deepEqual(s.resultats.map(([id]) => id), ['a1', 'a2']);
    assert.ok(s.resultats[0][1].donnees);
    assert.deepEqual(s.resultats[1][1], { erreur: 'TOOL_NOT_ALLOWED' });
    assert.ok(!base.appels.some((a) => /supprimer/.test(a.fonction)), 'rien d\'inconnu ne part vers la base');
    // Ni jeton ni clé de GoShip vers le fournisseur ; ni clé du fournisseur vers la base
    const versFournisseur = JSON.stringify(faux.recus.map((r) => r.corps));
    assert.ok(!versFournisseur.includes(JETON) && !versFournisseur.includes(CLE_PUBLIQUE) && !versFournisseur.includes(CLE));
    assert.ok(!JSON.stringify(base.appels).includes(CLE), 'la clé du fournisseur ne va jamais vers la base');
    // L'état opaque ne sort jamais : ni vers le navigateur, ni au journal de la base, ni à la console
    assert.ok(!texte.includes(SECRET_REFLEXION), 'rien de la réflexion dans la réponse');
    assert.ok(!texte.includes(CLE));
    const journaux = JSON.stringify([base.de('assistant_journaliser'), base.de('assistant_clore_tour'), journal]);
    assert.ok(!journaux.includes(SECRET_REFLEXION) && !journaux.includes(CLE), 'rien de la réflexion ni de la clé au journal');
  });
}

test('4b. chaque appel reçoit un résultat : au-delà de 4 par réponse, NOT_EXECUTED', async () => {
  const appels = [1, 2, 3, 4, 5, 6].map((i) => [`p${i}`, 'mes_permissions', {}]);
  for (const nom of Object.keys(FOURNISSEURS)) {
    const f = FOURNISSEURS[nom];
    const faux = fauxFournisseur(f.adresse);
    faux.suite = [{ json: reponses[nom].outils(appels) }, { json: reponses[nom].texte('Fini.') }];
    const base = doublureBase();
    const gerer = creerGestionnaire({ contexte: 'equipe', env: envEssai(nom), consigner: () => {},
      fetch: (url, options) => (String(url) === f.adresse ? faux.fetch(url, options) : base.fetch(url, options)) });
    const r = await gerer(requete({ message: 'Mes droits ?' }));
    assert.equal(r.status, 200, nom);
    const s = second[nom](faux.recus[1].corps);
    assert.deepEqual(s.resultats.map(([id]) => id), ['p1', 'p2', 'p3', 'p4', 'p5', 'p6'], nom);
    assert.deepEqual(s.resultats.slice(4).map(([, v]) => v), [{ erreur: 'NOT_EXECUTED' }, { erreur: 'NOT_EXECUTED' }], nom);
    assert.equal(base.de('assistant_mes_permissions').length, 4, `${nom} : 4 exécutions au plus`);
  }
});

test('4c. historique sans état (tour précédent, modèle simulé) : rebâti dans la forme du fournisseur', () => {
  const messages = [
    { role: 'utilisateur', contenu: 'Bonjour' },
    { role: 'assistant', contenu: 'Bonjour, que puis-je faire ?' },
    { role: 'utilisateur', contenu: 'Mes droits ?' },
    { role: 'assistant', appels: [{ id: 'x1', nom: 'mes_permissions', entree: {} }] },
    { role: 'outil', resultats: [{ id: 'x1', nom: 'mes_permissions', donnees: { permissions: [] } }] }
  ];
  const a = A.messagesVersAnthropic(messages);
  assert.deepEqual(a.map((m) => m.role), ['user', 'assistant', 'user', 'assistant', 'user']);
  assert.deepEqual(a[3].content, [{ type: 'tool_use', id: 'x1', name: 'mes_permissions', input: {} }]);
  assert.deepEqual(a[4].content, [{ type: 'tool_result', tool_use_id: 'x1', content: '{"donnees":{"permissions":[]}}' }]);
  const o = OA.entreeVersOpenAI(messages);
  assert.deepEqual(o.slice(3), [{ type: 'function_call', call_id: 'x1', name: 'mes_permissions', arguments: '{}' },
                                { type: 'function_call_output', call_id: 'x1', output: '{"donnees":{"permissions":[]}}' }]);
  const g = G.etapesVersGemini(messages);
  assert.deepEqual(g[1], { type: 'model_output', content: [{ type: 'text', text: 'Bonjour, que puis-je faire ?' }] });
  assert.deepEqual(g.slice(3), [{ type: 'function_call', id: 'x1', name: 'mes_permissions', arguments: {} },
                                { type: 'function_result', name: 'mes_permissions', call_id: 'x1',
                                  result: [{ type: 'text', text: '{"donnees":{"permissions":[]}}' }] }]);
  // Une erreur d'outil est marquée comme telle chez Anthropic
  const e = A.messagesVersAnthropic([{ role: 'assistant', appels: [{ id: 'y', nom: 'n', entree: {} }] },
                                     { role: 'outil', resultats: [{ id: 'y', nom: 'n', erreur: 'PERMISSION_DENIED' }] }]);
  assert.deepEqual(e[1].content, [{ type: 'tool_result', tool_use_id: 'y', content: '{"erreur":"PERMISSION_DENIED"}', is_error: true }]);
});

// ---------------------------------------------------------------------------
test('5. pannes : toutes deviennent MODEL_UNAVAILABLE, la clé et la réponse ne sortent jamais', async () => {
  const fuite = `ECHO-${CLE}-ECHO`;
  const cas = [
    ['401', { statut: 401, texte: JSON.stringify({ error: { message: fuite } }) }],
    ['429', { statut: 429, texte: JSON.stringify({ error: { message: fuite } }) }],
    ['500', { statut: 500, texte: fuite }],
    ['529', { statut: 529, texte: fuite }],
    ['délai', { jamais: true }],
    ['réseau', { reseau: true }],
    ['trop grande', { texte: `{"x":"${'a'.repeat(H.TAILLE_MAX_REPONSE)}"}` }],
    ['illisible', { texte: `{pas du json ${fuite}` }],
    ['vide', { texte: 'null' }]
  ];
  for (const [nom, f] of Object.entries(FOURNISSEURS)) {
    for (const [titre, etape] of cas) {
      const faux = fauxFournisseur(f.adresse);
      faux.suite = [etape];
      const m = f.fabrique({ cle: CLE, modele: f.modele, fetch: faux.fetch, delaiMs: 50 });
      await assert.rejects(m.repondre({ systeme: '', messages: [{ role: 'utilisateur', contenu: 'x' }], outils: [] }), (e) => {
        assert.equal(e.code, 'MODEL_UNAVAILABLE', `${nom} ${titre}`);
        const tout = `${e.message} ${e.detail} ${e.stack}`;
        assert.ok(!tout.includes(CLE) && !tout.includes('ECHO'), `${nom} ${titre} : ni clé ni réponse dans l'erreur`);
        return true;
      });
    }
  }
  // Par la fonction : 503 MODEL_UNAVAILABLE, rien du fournisseur dans la réponse ni au journal
  const f = FOURNISSEURS.openai;
  const faux = fauxFournisseur(f.adresse);
  faux.suite = [{ statut: 429, texte: fuite }];
  const base = doublureBase();
  const journal = [];
  const gerer = creerGestionnaire({ contexte: 'equipe', env: envEssai('openai'), consigner: (e) => journal.push(e),
    fetch: (url, options) => (String(url) === f.adresse ? faux.fetch(url, options) : base.fetch(url, options)) });
  const r = await gerer(requete({ message: 'Bonjour' }));
  const texte = await r.text();
  assert.equal(r.status, 503);
  assert.equal(JSON.parse(texte).erreur.code, 'MODEL_UNAVAILABLE');
  const tout = texte + JSON.stringify(journal) + JSON.stringify(base.appels);
  assert.ok(!tout.includes(CLE) && !tout.includes('ECHO'));
  assert.deepEqual(base.de('assistant_clore_tour').map((a) => a.args.p_erreur), ['MODEL_UNAVAILABLE']);
  // Sans GOSHIP_AI_ESSAI_JETONS : le code seulement à la console
  assert.deepEqual(journal.filter((e) => e.evenement === 'modele'), [{ evenement: 'modele', contexte: 'equipe', resultat: 'MODEL_UNAVAILABLE' }]);

  // En essai local : la cause écrite par l'adaptateur (le statut HTTP), jamais la réponse ni la clé
  const faux2 = fauxFournisseur(f.adresse);
  faux2.suite = [{ statut: 400, texte: fuite }];
  const journal2 = [];
  const gerer2 = creerGestionnaire({ contexte: 'equipe', env: envEssai('openai', { GOSHIP_AI_ESSAI_JETONS: '1' }),
    consigner: (e) => journal2.push(e),
    fetch: (url, options) => (String(url) === f.adresse ? faux2.fetch(url, options) : doublureBase().fetch(url, options)) });
  const r2 = await gerer2(requete({ message: 'Bonjour' }));
  const t2 = await r2.text();
  assert.equal(r2.status, 503);
  assert.deepEqual(journal2.filter((e) => e.evenement === 'modele'),
                   [{ evenement: 'modele', contexte: 'equipe', resultat: 'MODEL_UNAVAILABLE', cause: 'OpenAI a répondu 400' }]);
  assert.ok(!(t2 + JSON.stringify(journal2)).includes('ECHO') && !t2.includes('OpenAI'), 'la cause ne va jamais au navigateur');
});

// ---------------------------------------------------------------------------
// Audit avant exécution du 25/12/2026 : chaque fin de réponse documentée, le cache, les jetons d'une réponse
// payée puis rejetée, l'état démesuré, une réponse trop grande arrivée en flux sans longueur annoncée.
test('5b. fins de réponse : seules la fin normale et la demande d\'outils passent, les jetons restent comptés', () => {
  const t = [{ type: 'text', text: 'coupé' }];
  const u = { input_tokens: 100, output_tokens: 4096 };
  // Anthropic : StopReason documentés
  for (const fin of ['max_tokens', 'pause_turn', 'refusal', 'model_context_window_exceeded', 'schema_enforcement_failed',
                     'inconnu', undefined]) {
    assert.throws(() => A.reponseDepuisAnthropic({ stop_reason: fin, content: t, usage: u }), (e) => {
      assert.equal(e.code, 'MODEL_UNAVAILABLE', String(fin));
      assert.deepEqual(e.jetons, { entree: 100, entree_cache_lue: 0, entree_cache_ecrite: 0, sortie: 4096, reflexion: 0 }, String(fin));
      return true;
    });
  }
  // Un appel d'outil dans une réponse coupée (max_tokens) n'est jamais exécuté
  assert.throws(() => A.reponseDepuisAnthropic({ stop_reason: 'max_tokens', usage: u,
                                                 content: [{ type: 'tool_use', id: 'c', name: 'colis_situation', input: {} }] }),
                (e) => e.code === 'MODEL_UNAVAILABLE');
  assert.throws(() => A.reponseDepuisAnthropic({ stop_reason: 'tool_use', content: t, usage: u }), (e) => e.code === 'MODEL_UNAVAILABLE');
  assert.equal(A.reponseDepuisAnthropic({ stop_reason: 'stop_sequence', content: t }).texte, 'coupé');
  // Anthropic : cache lu et écrit à part (prix différents)
  assert.deepEqual(A.reponseDepuisAnthropic({ stop_reason: 'end_turn', content: t,
    usage: { input_tokens: 10, cache_read_input_tokens: 800, cache_creation_input_tokens: 50, output_tokens: 5 } }).jetons,
                   { entree: 10, entree_cache_lue: 800, entree_cache_ecrite: 50, sortie: 5, reflexion: 0 });

  // OpenAI : seul « completed » ; « incomplete » (max_output_tokens) rejeté même avec un appel d'outil
  const fc = [{ type: 'function_call', call_id: 'c', name: 'colis_situation', arguments: '{"numero":"GS' }];
  for (const status of ['incomplete', 'failed', 'cancelled', 'in_progress', 'queued', undefined]) {
    assert.throws(() => OA.reponseDepuisOpenAI({ status, incomplete_details: { reason: 'max_output_tokens' }, output: fc,
                                                 usage: { input_tokens: 100, output_tokens: 4096 } }),
                  (e) => e.code === 'MODEL_UNAVAILABLE' && e.jetons?.sortie === 4096, String(status));
  }
  // OpenAI : input_tokens comprend le cache, output_tokens comprend le raisonnement (jamais comptés deux fois)
  assert.deepEqual(OA.reponseDepuisOpenAI({ status: 'completed', output: [{ type: 'message', content: [{ type: 'output_text', text: 'ok' }] }],
    usage: { input_tokens: 1000, input_tokens_details: { cached_tokens: 600 }, output_tokens: 50,
             output_tokens_details: { reasoning_tokens: 20 } } }).jetons,
                   { entree: 400, entree_cache_lue: 600, entree_cache_ecrite: 0, sortie: 50, reflexion: 20 });
  // Un refus parmi des appels : rejeté
  assert.throws(() => OA.reponseDepuisOpenAI({ status: 'completed', output: [...fc,
    { type: 'message', content: [{ type: 'refusal', refusal: 'non' }] }] }), (e) => e.code === 'MODEL_UNAVAILABLE');

  // Gemini : appels avec « requires_action », texte avec « completed », le reste rejeté
  const gfc = [{ type: 'function_call', id: 'g', name: 'mes_permissions', arguments: {} }];
  const gtx = [{ type: 'model_output', content: [{ type: 'text', text: 'ok' }] }];
  assert.equal(G.reponseDepuisGemini({ status: 'requires_action', steps: gfc }).appels.length, 1);
  assert.equal(G.reponseDepuisGemini({ status: 'completed', steps: gtx }).texte, 'ok');
  for (const [status, steps] of [['requires_action', gtx], ['incomplete', gtx], ['incomplete', gfc], ['failed', gtx],
                                 ['cancelled', gtx], ['in_progress', gtx], [undefined, gtx], [undefined, gfc]]) {
    assert.throws(() => G.reponseDepuisGemini({ status, steps, usage: { total_input_tokens: 9, total_output_tokens: 3, total_thought_tokens: 7 } }),
                  (e) => e.code === 'MODEL_UNAVAILABLE' && e.jetons?.reflexion === 7, `${status} ${steps[0].type}`);
  }
  assert.deepEqual(G.reponseDepuisGemini({ status: 'completed', steps: gtx,
    usage: { total_input_tokens: 1000, total_cached_tokens: 300, total_output_tokens: 20, total_thought_tokens: 40 } }).jetons,
                   { entree: 700, entree_cache_lue: 300, entree_cache_ecrite: 0, sortie: 20, reflexion: 40 });
});

test('5c. coût jamais perdu : réponse payée puis rejetée, limite d\'outils — jetons appel par appel', async () => {
  for (const nom of Object.keys(FOURNISSEURS)) {
    const f = FOURNISSEURS[nom];
    // Second appel payé mais refusé : 503, et la mesure (essai local) compte les deux appels
    const refus = { anthropic: { stop_reason: 'refusal', content: [], usage: { input_tokens: 1300, output_tokens: 5 } },
                    openai: { status: 'incomplete', incomplete_details: { reason: 'max_output_tokens' }, output: [],
                              usage: { input_tokens: 1300, output_tokens: 5 } },
                    gemini: { status: 'incomplete', steps: [], usage: { total_input_tokens: 1300, total_output_tokens: 5 } } }[nom];
    const faux = fauxFournisseur(f.adresse);
    faux.suite = [{ json: reponses[nom].outils([['a1', 'mes_permissions', {}]]) }, { json: refus }];
    const base = doublureBase();
    const gerer = creerGestionnaire({ contexte: 'equipe', env: envEssai(nom, { GOSHIP_AI_ESSAI_JETONS: '1' }), consigner: () => {},
      fetch: (url, options) => (String(url) === f.adresse ? faux.fetch(url, options) : base.fetch(url, options)) });
    const r = await gerer(requete({ message: 'Mes droits ?' }));
    const corps = JSON.parse(await r.text());
    assert.equal(r.status, 503, nom);
    assert.equal(corps.erreur.code, 'MODEL_UNAVAILABLE');
    assert.equal(corps.erreur.essai.appels_modele, 2, nom);
    assert.equal(corps.erreur.essai.jetons.entree, 2200, nom);
    assert.equal(corps.erreur.essai.par_appel.length, 2, nom);
    assert.ok(!JSON.stringify(corps).includes(SECRET_REFLEXION));

    // Limite d'outils (5 réponses d'outils pour 4 tours) : 200 « incomplet », et les 5 appels sont comptés
    const faux2 = fauxFournisseur(f.adresse);
    faux2.suite = [1, 2, 3, 4, 5].map((i) => ({ json: reponses[nom].outils([[`b${i}`, 'mes_permissions', {}]]) }));
    const gerer2 = creerGestionnaire({ contexte: 'equipe', env: envEssai(nom, { GOSHIP_AI_ESSAI_JETONS: '1' }), consigner: () => {},
      fetch: (url, options) => (String(url) === f.adresse ? faux2.fetch(url, options) : doublureBase().fetch(url, options)) });
    const r2 = await gerer2(requete({ message: 'Encore ?' }));
    const c2 = JSON.parse(await r2.text());
    assert.equal(r2.status, 200);
    assert.equal(c2.incomplet, true);
    assert.equal(c2.essai.appels_modele, 5, nom);
    assert.equal(c2.essai.par_appel.length, 5, nom);
    assert.equal(faux2.recus.length, 5, `${nom} : aucun appel au-delà de la limite`);

    // Sans GOSHIP_AI_ESSAI_JETONS : aucune mesure, même après une panne
    const faux3 = fauxFournisseur(f.adresse);
    faux3.suite = [{ json: refus }];
    const r3 = await creerGestionnaire({ contexte: 'equipe', env: envEssai(nom), consigner: () => {},
      fetch: (url, options) => (String(url) === f.adresse ? faux3.fetch(url, options) : doublureBase().fetch(url, options)) })(requete({ message: 'x' }));
    assert.ok(!('essai' in JSON.parse(await r3.text()).erreur), nom);

    // Après un premier appel payé : une coupure en cours de route (même chemin qu'un délai dépassé) laisse un coût
    // INCONNU (la requête a pu être facturée), un refus HTTP (429, 5xx) n'en laisse aucun ; jamais de nouvelle tentative
    for (const [etape, attendu] of [[{ reseau: true }, [{ entree: 900, sortie: 40 }, { inconnu: true }]],
                                    [{ statut: 429, texte: '{"error":"rate"}' }, [{ entree: 900, sortie: 40 }]],
                                    [{ statut: 529, texte: 'surchargé' }, [{ entree: 900, sortie: 40 }]]]) {
      const faux4 = fauxFournisseur(f.adresse);
      faux4.suite = [{ json: reponses[nom].outils([['c1', 'mes_permissions', {}]]) }, etape];
      const r4 = await creerGestionnaire({ contexte: 'equipe', env: envEssai(nom, { GOSHIP_AI_ESSAI_JETONS: '1' }), consigner: () => {},
        fetch: (url, options) => (String(url) === f.adresse ? faux4.fetch(url, options) : doublureBase().fetch(url, options)) })(requete({ message: 'y' }));
      const c4 = JSON.parse(await r4.text());
      assert.equal(r4.status, 503, nom);
      const parAppel = c4.erreur.essai.par_appel.map((j) => (j.inconnu ? j : { entree: j.entree, sortie: j.sortie }));
      assert.deepEqual(parAppel, attendu, `${nom} ${JSON.stringify(etape)}`);
      assert.equal(faux4.recus.length, 2, `${nom} : aucune nouvelle tentative`);
    }
  }
});

test('5d. bornes : état démesuré refusé avant tout renvoi, réponse en flux trop grande coupée', async () => {
  // Un état de plus de 256 Kio (dans une réponse de moins de 1 Mio) : MODEL_UNAVAILABLE, aucun second appel
  const enorme = reponses.anthropic.outils([['a1', 'mes_permissions', {}]]);
  enorme.content[0].signature = 'S'.repeat(300000);
  const faux = fauxFournisseur(A.ADRESSE_ANTHROPIC);
  faux.suite = [{ json: enorme }, { json: reponses.anthropic.texte('jamais') }];
  const base = doublureBase();
  const r = await creerGestionnaire({ contexte: 'equipe', env: envEssai('anthropic'), consigner: () => {},
    fetch: (url, options) => (String(url) === A.ADRESSE_ANTHROPIC ? faux.fetch(url, options) : base.fetch(url, options)) })(
    requete({ message: 'Mes droits ?' }));
  assert.equal(r.status, 503);
  assert.equal(faux.recus.length, 1, 'l\'état démesuré n\'est jamais renvoyé');
  assert.equal(base.de('assistant_mes_permissions').length, 0, 'aucun outil exécuté');
  // Trop d'éléments
  const nombreux = reponses.openai.outils([['c1', 'mes_permissions', {}]]);
  nombreux.output.unshift(...Array.from({ length: 70 }, (_, i) => ({ type: 'reasoning', id: `rs${i}`, summary: [] })));
  const faux2 = fauxFournisseur(OA.ADRESSE_OPENAI);
  faux2.suite = [{ json: nombreux }];
  const r2 = await creerGestionnaire({ contexte: 'equipe', env: envEssai('openai'), consigner: () => {},
    fetch: (url, options) => (String(url) === OA.ADRESSE_OPENAI ? faux2.fetch(url, options) : doublureBase().fetch(url, options)) })(
    requete({ message: 'x' }));
  assert.equal(r2.status, 503);

  // Réponse en flux sans longueur annoncée : coupée au-delà de 1 Mio, jamais lue en entier
  let envoyes = 0;
  const flux = () => new ReadableStream({
    pull(c) { envoyes += 65536; c.enqueue(new Uint8Array(65536).fill(32)); if (envoyes > 8 * 1024 * 1024) c.close(); }
  });
  const m = G.modeleGemini({ cle: CLE, modele: 'gemini-3.5-flash-lite', fetch: async () => new Response(flux(), { status: 200 }) });
  await assert.rejects(m.repondre({ systeme: '', messages: [{ role: 'utilisateur', contenu: 'x' }], outils: [] }),
                       (e) => e.code === 'MODEL_UNAVAILABLE' && /trop grande/.test(e.detail));
  assert.ok(envoyes < 2 * 1024 * 1024, `lecture arrêtée tôt (${envoyes} octets)`);
  // Longueur annoncée trop grande : refusée sans lecture ; corps d'une erreur HTTP jamais lu
  const espion = (status, longueur) => {
    const e = { lu: false, abandonne: false };
    e.reponse = { ok: status < 300, status, headers: new Headers(longueur ? { 'content-length': String(longueur) } : {}),
                  body: { getReader() { e.lu = true; throw new Error('lu'); }, async cancel() { e.abandonne = true; } },
                  async text() { e.lu = true; return ''; } };
    return e;
  };
  const e1 = espion(200, 5 * 1024 * 1024);
  await assert.rejects(OA.modeleOpenAI({ cle: CLE, modele: 'gpt-6-luna', fetch: async () => e1.reponse })
    .repondre({ systeme: '', messages: [{ role: 'utilisateur', contenu: 'x' }], outils: [] }),
                       (e) => e.code === 'MODEL_UNAVAILABLE' && /trop grande/.test(e.detail));
  assert.deepEqual([e1.lu, e1.abandonne], [false, true]);
  const e2 = espion(400);
  await assert.rejects(A.modeleAnthropic({ cle: CLE, modele: 'claude-haiku-5-5', fetch: async () => e2.reponse })
    .repondre({ systeme: '', messages: [{ role: 'utilisateur', contenu: 'x' }], outils: [] }),
                       (e) => e.code === 'MODEL_UNAVAILABLE' && e.detail === 'Anthropic a répondu 400');
  assert.deepEqual([e2.lu, e2.abandonne], [false, true]);
});

// ---------------------------------------------------------------------------
test('6. branchement : pile locale seulement, jamais un projet hébergé, la clé jamais au journal', async () => {
  const journal = [];
  const avec = (env) => modeleDepuisEnv(env, { consigner: (e) => journal.push(e) });
  for (const [nom, f] of Object.entries(FOURNISSEURS)) {
    assert.equal(avec(envEssai(nom)).nom, `${nom}:${f.modele}`);
    assert.equal(avec(envEssai(nom, { SUPABASE_URL: 'http://kong:8000' })).nom, `${nom}:${f.modele}`, 'pile Docker');
  }
  const cas = [
    [envEssai('anthropic', { SUPABASE_URL: PROJET_HEBERGE }), 'HOSTED_PROJECT_REFUSED'],
    [envEssai('openai', { SUPABASE_URL: PROJET_HEBERGE }), 'HOSTED_PROJECT_REFUSED'],
    [envEssai('gemini', { SUPABASE_URL: PROJET_HEBERGE }), 'HOSTED_PROJECT_REFUSED'],
    [envEssai('gemini', { SUPABASE_URL: '' }), 'HOSTED_PROJECT_REFUSED'],
    [envEssai('anthropic', { SUPABASE_URL: 'https://localhost.supabase.co' }), 'HOSTED_PROJECT_REFUSED'],
    [envEssai('anthropic', { GOSHIP_AI_MODELE: 'claude-opus-5-5' }), 'PROVIDER_MODEL_REFUSED'],
    [envEssai('openai', { GOSHIP_AI_MODELE: '' }), 'PROVIDER_MODEL_REFUSED'],
    [envEssai('gemini', { GOSHIP_AI_CLE: '' }), 'PROVIDER_KEY_MISSING'],
    [envEssai('openai', { GOSHIP_AI_DELAI: '300' }), 'PROVIDER_TIMEOUT_INVALID'],
    [envEssai('anthropic', { GOSHIP_AI_EFFORT: 'max' }), 'PROVIDER_EFFORT_INVALID'],
    [envEssai('anthropic', { GOSHIP_AI_FOURNISSEUR: 'mistral' }), 'PROVIDER_REFUSED']
  ];
  for (const [env, code] of cas) {
    journal.length = 0;
    assert.equal(avec(env).nom, 'aucun', code);
    assert.deepEqual(journal, [{ evenement: 'configuration', resultat: code }], code);
  }
  journal.length = 0;
  for (const [env] of cas) avec(env);
  assert.ok(!JSON.stringify(journal).includes(CLE), 'la clé n\'apparaît jamais au journal');
  // Ollama n'a pas changé
  assert.equal(avec({ SUPABASE_URL: SUPABASE_LOCAL, GOSHIP_AI_FOURNISSEUR: 'ollama', GOSHIP_AI_OLLAMA_MODELE: 'qwen3' }).nom, 'ollama:qwen3');

  // Projet hébergé, clé posée : 503, aucun appel vers le fournisseur
  const faux = fauxFournisseur(A.ADRESSE_ANTHROPIC);
  faux.suite = [{ json: reponses.anthropic.texte('ne doit pas être appelé') }];
  const base = doublureBase();
  const gerer = creerGestionnaire({ contexte: 'equipe', consigner: () => {},
    env: envEssai('anthropic', { SUPABASE_URL: PROJET_HEBERGE, GOSHIP_AI_ESSAI_JETONS: '1' }),
    fetch: (url, options) => (String(url) === A.ADRESSE_ANTHROPIC ? faux.fetch(url, options) : base.fetch(url, options)) });
  const r = await gerer(requete({ message: 'Bonjour' }));
  const corps = await r.json();
  assert.equal(r.status, 503);
  assert.equal(corps.erreur.code, 'MODEL_UNAVAILABLE');
  assert.equal(faux.recus.length, 0, 'aucun appel au fournisseur avec un projet hébergé');
  assert.ok(!('essai' in corps));

  // Les jetons ne sortent que sur demande
  const faux2 = fauxFournisseur(A.ADRESSE_ANTHROPIC);
  faux2.suite = [{ json: reponses.anthropic.texte('Bonjour.') }];
  const base2 = doublureBase();
  const gerer2 = creerGestionnaire({ contexte: 'equipe', consigner: () => {}, env: envEssai('anthropic'),
    fetch: (url, options) => (String(url) === A.ADRESSE_ANTHROPIC ? faux2.fetch(url, options) : base2.fetch(url, options)) });
  const r2 = await gerer2(requete({ message: 'Bonjour' }));
  const c2 = await r2.json();
  assert.equal(r2.status, 200);
  assert.ok(!('essai' in c2), 'sans GOSHIP_AI_ESSAI_JETONS=1, rien de plus dans la réponse');

  // Pile Docker : kong présenté en localhost pour ces modèles comme pour Ollama ; un objet quelconque, non
  const chercher = () => {};
  assert.equal(baseLocale('http://kong:8000', { nom: 'openai:gpt-6-luna', pile_locale: true }, chercher).url, 'http://localhost:8000/');
  assert.equal(baseLocale('http://kong:8000', { nom: 'openai:gpt-6-luna' }, chercher).url, 'http://kong:8000');
});

// ---------------------------------------------------------------------------
test('7. code : une adresse fixe par adaptateur, aucune clé écrite, fonctions Edge inchangées', () => {
  const attendues = { 'anthropic.mjs': ['https://api.anthropic.com/v1/messages'],
                      'openai.mjs': ['https://api.openai.com/v1/responses'],
                      'gemini.mjs': ['https://generativelanguage.googleapis.com/v1beta/interactions'],
                      'hebergeur.mjs': [] };
  for (const [fichier, adresses] of Object.entries(attendues)) {
    // Les commentaires seulement (un « // » en début de ligne ou après un blanc), pas celui des adresses
    const source = readFileSync(join(PARTAGE, fichier), 'utf8').replace(/(^|\s)\/\/.*$/gm, '$1');
    assert.deepEqual([...source.matchAll(/https?:\/\/[^\s'"`)]+/g)].map((m) => m[0]), adresses, fichier);
    assert.ok(!/sk-[A-Za-z0-9]|AIza[0-9A-Za-z_-]{10}|sk-ant-/.test(source), `${fichier} : aucune clé écrite`);
    assert.ok(!/Deno\.env|process\.env/.test(source), `${fichier} : la clé vient de serveur.mjs, pas de l'environnement lu ici`);
  }
  for (const f of ['assistant-client/index.ts', 'assistant-equipe/index.ts']) {
    const deno = readFileSync(join(EDGE, f), 'utf8');
    assert.deepEqual([...deno.matchAll(/from "([^"]+)"/g)].map((m) => m[1]), ['../_shared/serveur.mjs']);
    assert.ok(!/anthropic|openai|gemini/i.test(deno), `${f} ne nomme aucun fournisseur`);
  }
});
