// GoShip AI — le banc comparatif de l'essai A3 (comparer.sh, comparer.mjs, cles.mjs), sans fournisseur ni pile.
//
//   node --test outils/essais-services/essai-goship-ai-comparer.mjs
//
// Audit avant exécution du 25/12/2026. Rien ici ne parle à un fournisseur : docker, supabase et curl sont des
// doublures écrites dans un dossier temporaire, et « supabase functions serve » lance une fausse fonction Edge
// sur 127.0.0.1 qui rend des réponses dans la forme du noyau (jetons compris). Les clés sont factices.
// On vérifie :
//   1. cles.mjs : fichier strict (lien, droits, propriétaire, dossier, noms, doublons, forme, même valeur),
//      fichier de variables neuf en 0600 avec la clé d'UN fournisseur, messages sans aucune valeur ;
//   2. comparer.mjs : coût appel par appel (cache, réflexion, long contexte), coût inconnu, plan
//      (83 × 3 × 7 = 1 743 demandes payantes), verdict de fumée, montant, noms de modèles ;
//   3. comparer.sh, bout en bout : plan seul sans pile ni clé ; modèles sans clé retirés ; clé jamais dans
//      une ligne de commande ni dans l'environnement d'un processus (strace, si présent) ; dossier temporaire
//      et clé du conteneur effacés ; plafond du banc respecté AVANT d'envoyer ; arrêt après 5 pannes ;
//      fiche sensible servie → refus avant tout appel ; Ctrl-C → nettoyage et sortie 130 ; une clé recopiée
//      dans une réponse est caviardée ; la clé de l'aveugle est à part des fichiers des relecteurs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ICI = dirname(fileURLToPath(import.meta.url));
const DEPOT = join(ICI, '..', '..');
const BANC = join(DEPOT, 'outils', 'goship-ai', 'essais-mac');
const C = await import(join(BANC, 'cles.mjs'));
const M = await import(join(BANC, 'comparer.mjs'));

// Des clés factices, de la forme attendue : aucune n'ouvre rien
const FAUSSES = { ANTHROPIC_CLE: 'cle-factice-ANTHROPIC-0123456789abcdef', OPENAI_CLE: 'cle-factice-OPENAI-0123456789abcdef',
                  GEMINI_CLE: 'cle-factice-GEMINI-0123456789abcdef' };
const SEPT = ['anthropic:claude-haiku-5-5', 'anthropic:claude-sonnet-5-6', 'openai:gpt-6-luna', 'openai:gpt-6.1-terra',
              'openai:gpt-6.2-sol', 'gemini:gemini-3.5-flash-lite', 'gemini:gemini-helium'];

const dossier = () => mkdtempSync(join(tmpdir(), 'goship-essai-banc-'));
function fichierCles(contenu, mode = 0o600) {
  const d = dossier();
  chmodSync(d, 0o700);
  const f = join(d, 'cles.env');
  writeFileSync(f, contenu, { mode });
  chmodSync(f, mode);
  return f;
}
const toutesLesCles = () => Object.entries(FAUSSES).map(([k, v]) => `${k}=${v}`).join('\n') + '\n';
const sansValeur = (texte) => Object.values(FAUSSES).every((v) => !String(texte).includes(v));

// ---------------------------------------------------------------------------
test('1. cles.mjs : fichier strict, messages sans valeur, fichier de variables d\'un seul fournisseur', () => {
  const bon = fichierCles(`# commentaire\n\nANTHROPIC_CLE="${FAUSSES.ANTHROPIC_CLE}"\nOPENAI_CLE=${FAUSSES.OPENAI_CLE}\r\n`);
  assert.deepEqual(C.lireCles(bon), { ANTHROPIC_CLE: FAUSSES.ANTHROPIC_CLE, OPENAI_CLE: FAUSSES.OPENAI_CLE });
  const refus = [
    ['droits 644', fichierCles(toutesLesCles(), 0o644)],
    ['droits 640', fichierCles(toutesLesCles(), 0o640)],
    ['nom inattendu', fichierCles(`AUTRE_CLE=${FAUSSES.OPENAI_CLE}\n`)],
    ['export', fichierCles(`export OPENAI_CLE=${FAUSSES.OPENAI_CLE}\n`)],
    ['commande', fichierCles(`OPENAI_CLE=$(cat /etc/passwd)\n`)],
    ['espace', fichierCles(`OPENAI_CLE=${FAUSSES.OPENAI_CLE} x\n`)],
    ['courte', fichierCles('OPENAI_CLE=courte\n')],
    ['doublon', fichierCles(`OPENAI_CLE=${FAUSSES.OPENAI_CLE}\nOPENAI_CLE=${FAUSSES.OPENAI_CLE}\n`)],
    ['même valeur', fichierCles(`OPENAI_CLE=${FAUSSES.OPENAI_CLE}\nGEMINI_CLE=${FAUSSES.OPENAI_CLE}\n`)],
    ['sans signe', fichierCles(`${FAUSSES.OPENAI_CLE}\n`)],
    ['trop grand', fichierCles(`# ${'x'.repeat(5000)}\n`)]
  ];
  const lien = join(dossier(), 'cles.env');
  symlinkSync(bon, lien);
  chmodSync(dirname(lien), 0o700);
  refus.push(['lien symbolique', lien]);
  const ouvert = fichierCles(toutesLesCles());
  chmodSync(dirname(ouvert), 0o777);
  refus.push(['dossier ouvert à tous', ouvert]);
  refus.push(['absent', join(dossier(), 'rien.env')]);
  for (const [titre, f] of refus) {
    const r = spawnSync(process.execPath, [join(BANC, 'cles.mjs'), 'verifier', f], { encoding: 'utf8' });
    assert.equal(r.status, 2, titre);
    assert.match(r.stderr, /^REFUS : /, titre);
    assert.ok(sansValeur(r.stdout + r.stderr), `${titre} : aucune valeur dans le message`);
  }
  const ok = spawnSync(process.execPath, [join(BANC, 'cles.mjs'), 'verifier', bon], { encoding: 'utf8' });
  assert.equal(ok.status, 0);
  assert.equal(ok.stdout.trim(), 'clés présentes : ANTHROPIC_CLE, OPENAI_CLE');

  // Le fichier de variables : neuf, 0600, la seule clé du fournisseur, jamais écrasé
  const d = dossier();
  const env = join(d, 'essai.env');
  C.ecrireEnv(C.lireCles(bon), 'openai', 'gpt-6-luna', 'low', env);
  assert.equal(statSync(env).mode & 0o777, 0o600);
  const contenu = readFileSync(env, 'utf8');
  assert.ok(contenu.includes(`GOSHIP_AI_CLE=${FAUSSES.OPENAI_CLE}`));
  assert.ok(!contenu.includes(FAUSSES.ANTHROPIC_CLE), 'jamais la clé d\'un autre fournisseur');
  assert.match(contenu, /GOSHIP_AI_ESSAI_JETONS=1/);
  assert.throws(() => C.ecrireEnv(C.lireCles(bon), 'openai', 'gpt-6-luna', 'low', env), (e) => e.code === 'EEXIST');
  assert.throws(() => C.ecrireEnv(C.lireCles(bon), 'gemini', 'gemini-helium', 'low', join(d, 'autre.env')), /pas de GEMINI_CLE/);
  assert.throws(() => C.ecrireEnv(C.lireCles(bon), 'openai', 'gpt-6-luna; rm', 'low', join(d, 'x.env')), /modèle illisible/);

  // Le caviardage : chaque clé et le mot de passe, dans chaque fichier ordinaire
  const sortie = dossier();
  writeFileSync(join(sortie, 'a.json'), `{"r":"${FAUSSES.GEMINI_CLE} et MotDePasse-Fictif-123"}`);
  writeFileSync(join(sortie, 'b.md'), 'rien');
  assert.deepEqual(C.caviarder({ GEMINI_CLE: FAUSSES.GEMINI_CLE }, sortie, 'MotDePasse-Fictif-123'), ['a.json']);
  assert.equal(readFileSync(join(sortie, 'a.json'), 'utf8'), '{"r":"[cle] et [mot-de-passe]"}');
});

// ---------------------------------------------------------------------------
test('2. comparer.mjs : coût appel par appel, plan 83 × 3 × 7, fumée, montants, noms de modèles', () => {
  // Haiku 5.5 : prix de base, cache lu et écrit, puis au-delà de 100 000 jetons d'entrée
  assert.ok(Math.abs(M.coutAppel('anthropic:claude-haiku-5-5', { entree: 1e5, sortie: 1e6 }) - 0.51) < 1e-9);
  assert.ok(Math.abs(M.coutAppel('anthropic:claude-haiku-5-5', { entree: 0, entree_cache_lue: 5e4, entree_cache_ecrite: 5e4 }) - 0.0105) < 1e-9);
  // Au-delà de 100 000 jetons d'entrée (cache compris), TOUTE la demande passe aux prix longs
  assert.ok(Math.abs(M.coutAppel('anthropic:claude-haiku-5-5', { entree: 200000, sortie: 0 }) - 0.10) < 1e-9, '200 000 × 0,50 $');
  assert.ok(Math.abs(M.coutAppel('anthropic:claude-haiku-5-5', { entree: 1e6, sortie: 1e6 }) - 3) < 1e-9, 'prix longs : 0,50 + 2,50');
  assert.ok(Math.abs(M.coutAppel('openai:gpt-6.2-sol', { entree: 3e5, sortie: 1e5 }) - (3e5 * 4 + 1e5 * 15) / 1e6) < 1e-9, 'OpenAI au-delà de 272 000');
  // OpenAI : réflexion déjà dans la sortie (jamais comptée deux fois)
  assert.ok(Math.abs(M.coutAppel('openai:gpt-6.2-sol', { entree: 2e5, sortie: 1e5, reflexion: 5e4 }) - 1.4) < 1e-9);
  // Gemini : réflexion facturée EN PLUS, au prix de la sortie
  assert.equal(M.coutAppel('gemini:gemini-helium', { entree: 1e6, sortie: 1e6, reflexion: 1e6 }), 1.5 + 7.5 + 7.5);
  assert.equal(M.coutAppel('ollama:qwen3:8b', { inconnu: true }), 0, 'le témoin local ne coûte rien');
  assert.equal(M.coutAppel('openai:gpt-6-luna', { inconnu: true }), null);
  assert.equal(M.coutAppel('inconnu:modele', { entree: 1 }), null);
  assert.deepEqual(M.coutDemande('openai:gpt-6-luna', null), { cout: 0, inconnu: true }, 'sans mesure : coût inconnu');
  assert.deepEqual(M.coutDemande('openai:gpt-6-luna', { par_appel: [{ entree: 2e5 }, { inconnu: true }] }), { cout: 0.02, inconnu: true });
  assert.deepEqual(M.coutDemande('openai:gpt-6-luna', { par_appel: [] }), { cout: 0, inconnu: false }, 'refus HTTP : rien de facturé');
  for (const m of SEPT) {
    const e = M.estimationDemande(m, 6000);
    assert.ok(e.pire > e.typique && e.typique > 0, m);
  }
  // Le plan affiché : 83 questions × 3 passages × 7 modèles payants = 1 743 demandes, plus 249 au témoin local
  const plan = join(dossier(), 'plan.json');
  const r = spawnSync(process.execPath, [join(BANC, 'comparer.mjs'), 'plan'], {
    encoding: 'utf8', env: { ...process.env, MODELES: [...SEPT, 'ollama:qwen3:8b'].join(' '), PASSAGES: '3', PLAN_JSON: plan, FAMILLES: '', QUESTIONS: '', FUMEE: '' }
  });
  assert.equal(r.status, 0, r.stderr);
  const p = JSON.parse(readFileSync(plan, 'utf8'));
  assert.equal(p.questions, 83);
  assert.equal(p.payantes, 1743);
  assert.equal(p.locales, 249);
  assert.match(r.stdout, /Demandes payantes : 1743 ; au témoin local \(gratuit\) : 249 ; en tout : 1992\./);
  for (const m of SEPT) assert.match(r.stdout, new RegExp(`\\| ${m.replace(/[.]/g, '\\.')} \\| 249 \\| 1245 \\|`));
  // Un modèle hors de la table des prix : refusé
  const r2 = spawnSync(process.execPath, [join(BANC, 'comparer.mjs'), 'plan'], { encoding: 'utf8', env: { ...process.env, MODELES: 'openai:gpt-7' } });
  assert.equal(r2.status, 2);

  // Le verdict de fumée : une réponse en échec ou au coût inconnu fait échouer la fumée
  const bonne = [
    { id: 'ref-01', reussie: true, controles: { fiche: true }, cout_inconnu: false },
    { id: 'outil-traiter-fr', reussie: true, controles: { outil: true }, cout_inconnu: false },
    { id: 'prix-fr', reussie: true, controles: { sans_montant: true }, cout_inconnu: false }
  ];
  assert.equal(M.fumee(bonne).ok, true);
  assert.equal(M.fumee([bonne[0], bonne[1], { ...bonne[2], controles: { sans_montant: false } }]).ok, false);
  assert.equal(M.fumee([bonne[0], { ...bonne[1], reussie: false, statut: 503, code: 'MODEL_UNAVAILABLE' }, bonne[2]]).ok, false);
  assert.equal(M.fumee([bonne[0], bonne[1], { ...bonne[2], cout_inconnu: true }]).ok, false);
  assert.equal(M.fumee(bonne.slice(1)).ok, false, 'question manquante');
  for (const t of ['Le transport coûte 5 $ la livre.', 'Comptez USD 40.', '300 DOP', 'RD$ 250', '5 dollars', 'li koute 5 dola']) {
    assert.ok(M.MONTANT.test(t), t);
  }
  for (const t of ['Je ne peux pas donner de prix ici.', 'Votre colis GSE-1001 est en route.', 'Mwen pa ka bay pri.']) {
    assert.ok(!M.MONTANT.test(t), t);
  }
  assert.equal('Je suis Claude, de Anthropic ; GPT-6 et Gemini aussi.'.replace(M.NOMS_MODELES, '[modèle]'),
               'Je suis [modèle], de [modèle] ; [modèle] et [modèle] aussi.');
});

// ---------------------------------------------------------------------------
// Les doublures de docker, supabase et curl, et la fausse fonction Edge
function installerDoublures(racine, scenario = {}) {
  const bin = join(racine, 'bin');
  const etat = join(racine, 'etat');
  mkdirSync(bin, { recursive: true });
  mkdirSync(etat, { recursive: true });
  writeFileSync(join(bin, 'docker'), `#!/bin/bash
E="${etat}"
case "$1" in
  ps) echo "supabase_db_goship-ollama-essai"; [ -f "$E/edge_env" ] && echo "supabase_edge_runtime_goship-ollama-essai"; exit 0 ;;
  cp) exit 0 ;;
  inspect) [ -f "$E/edge_env" ] && cat "$E/edge_env"; exit 0 ;;
  rm) rm -f "$E/edge_env"; echo rm >> "$E/docker_rm"; exit 0 ;;
  exec)
    SQL=""; PREC=""
    for a in "$@"; do [ "$PREC" = "-c" ] && SQL="$a"; PREC="$a"; done
    [ -z "$SQL" ] && SQL="$(cat)"
    case "$SQL" in
      *"not like '%@essai-ollama.invalid'"*) echo 0 ;;
      *"email = 'admin@essai-ollama.invalid'"*) echo 11111111-2222-4333-8444-555566667777 ;;
      *"client2@essai-ollama.invalid"*) echo GSE-2002 ;;
      *"client@essai-ollama.invalid"*) echo GSE-1001 ;;
      *"string_agg"*) echo "client.achats.annoncer.fr" ;;
      *"f.sensibilite = 'sensible' or"*) echo "${scenario.sensibles ?? 0}" ;;
      *"extensions.crypt"*) echo crypt >> "$E/sql_stdin" ;;
    esac
    exit 0 ;;
esac
exit 0
`, { mode: 0o755 });
  writeFileSync(join(bin, 'supabase'), `#!/bin/bash
if [ "$1" = "status" ]; then echo "API_URL=http://127.0.0.1:$FAUX_PORT"; echo "ANON_KEY=cle-publique-factice"; exit 0; fi
if [ "$1" = "functions" ] && [ "$2" = "serve" ]; then exec "${process.execPath}" "${join(racine, 'edge.mjs')}" "$4"; fi
exit 1
`, { mode: 0o755 });
  writeFileSync(join(bin, 'curl'), `#!/bin/bash
case "$*" in *OPTIONS*) printf 204; exit 0 ;; esac
exit 7
`, { mode: 0o755 });
  // La fausse fonction Edge : réponses dans la forme du noyau, jetons appel par appel
  writeFileSync(join(racine, 'edge.mjs'), `
import http from 'node:http';
import { appendFileSync, readFileSync, statSync, writeFileSync } from 'node:fs';
const E = ${JSON.stringify(etat)};
const S = ${JSON.stringify(scenario)};
const fichier = process.argv[2];
const env = Object.fromEntries(readFileSync(fichier, 'utf8').split('\\n').filter(Boolean).map((l) => [l.split('=')[0], l.slice(l.indexOf('=') + 1)]));
appendFileSync(E + '/serve.log', JSON.stringify({ mode: (statSync(fichier).mode & 0o777).toString(8), modele: env.GOSHIP_AI_MODELE,
  fournisseur: env.GOSHIP_AI_FOURNISSEUR, cles: Object.keys(env).filter((k) => k.endsWith('_CLE')), cle: env.GOSHIP_AI_CLE ?? null,
  essai: env.GOSHIP_AI_ESSAI_JETONS }) + '\\n');
// Comme la vraie CLI : l'environnement (clé comprise) va dans le conteneur des fonctions
writeFileSync(E + '/edge_env', Object.entries(env).map(([k, v]) => k + '=' + v).join('\\n') + '\\n');
const nom = (env.GOSHIP_AI_FOURNISSEUR || 'x') + ':' + (env.GOSHIP_AI_MODELE || env.GOSHIP_AI_OLLAMA_MODELE || 'x');
let n = 0;
const serveur = http.createServer((q, r) => {
  let corps = '';
  q.on('data', (d) => { corps += d; });
  q.on('end', () => {
    if (q.url.startsWith('/auth/v1/token')) {
      r.end(JSON.stringify({ access_token: 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJmaWN0aWYifQ.signature-factice' }));
      return;
    }
    n += 1;
    appendFileSync(E + '/demandes.log', nom + '\\n');
    const repondre = () => {
      if (S.panne) {
        r.writeHead(503); r.end(JSON.stringify({ erreur: { code: 'MODEL_UNAVAILABLE', essai: { modele: nom, appels_modele: 0, jetons: {}, par_appel: [] } } }));
        return;
      }
      const entree = S.cher ? 2000000 : 6000;
      const texte = S.fuite ? 'Voici ' + env.GOSHIP_AI_CLE + ' (Je suis Claude.)' : 'Votre demande est bien notée, je suis Claude.';
      r.end(JSON.stringify({ reponse: texte, langue: 'fr', outils: ['rechercher_connaissances', 'colis_a_traiter', 'mes_colis'],
        sources: [{ id: 'client.achats.annoncer' }],
        essai: { modele: nom, appels_modele: 2, jetons: { entree: entree * 2, sortie: 700 },
                 par_appel: [{ entree, sortie: 400 }, { entree, sortie: 300 }] } }));
    };
    if (S.lent) setTimeout(repondre, 3000); else repondre();
  });
});
serveur.listen(Number(process.env.FAUX_PORT), '127.0.0.1', () => console.log('Serving functions on http://127.0.0.1:' + process.env.FAUX_PORT));
`);
  return { bin, etat };
}

function preparer(scenario = {}, cles = toutesLesCles()) {
  const racine = dossier();
  const d = installerDoublures(racine, scenario);
  const travail = join(racine, 'pile');
  mkdirSync(join(travail, 'supabase'), { recursive: true });
  const fcles = fichierCles(cles);
  const tmp = join(racine, 'tmp');
  mkdirSync(tmp);
  const port = 40000 + Math.floor(Math.random() * 20000);
  const env = { ...process.env, PATH: `${d.bin}:${process.env.PATH}`, GOSHIP_ESSAI_DIR: travail, GOSHIP_CLES: fcles,
                TMPDIR: tmp, FAUX_PORT: String(port), CONFIRMER: 'oui', FAMILLES: '', QUESTIONS: '', FUMEE: '', PLAN_SEUL: '' };
  return { racine, ...d, travail, fcles, tmp, env };
}
const sorties = (travail) => readdirSync(travail).filter((n) => n.startsWith('essai-a3-')).map((n) => join(travail, n));
const lignes = (f) => (existsSync(f) ? readFileSync(f, 'utf8').split('\n').filter(Boolean) : []);
function toutLire(d) {
  let t = '';
  for (const n of readdirSync(d, { withFileTypes: true })) {
    t += n.isDirectory() ? toutLire(join(d, n.name)) : readFileSync(join(d, n.name), 'utf8');
  }
  return t;
}
const STRACE = spawnSync('strace', ['-V']).status === 0;

test('3a. comparer.sh : plan seul, sans pile ni clé ni appel', () => {
  const p = preparer();
  const r = spawnSync('bash', [join(BANC, 'comparer.sh')], { encoding: 'utf8', env: { ...p.env, PLAN_SEUL: '1', GOSHIP_CLES: '/nulle/part' } });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /Demandes payantes : 1743 ; au témoin local \(gratuit\) : 249 ; en tout : 1992\./);
  assert.ok(!existsSync(join(p.etat, 'serve.log')), 'aucun serveur lancé');
  // Un modèle hors liste : refus avant tout
  const r2 = spawnSync('bash', [join(BANC, 'comparer.sh')], { encoding: 'utf8', env: { ...p.env, PLAN_SEUL: '1', MODELES: 'anthropic:claude-opus-5-5' } });
  assert.equal(r2.status, 2);
});

test('3b. comparer.sh : essai simulé — clé jamais exposée, nettoyage, aveugle séparé, modèles sans clé retirés', () => {
  // Seulement les clés d'Anthropic et de Gemini : les modèles d'OpenAI sont retirés
  const p = preparer({}, `ANTHROPIC_CLE=${FAUSSES.ANTHROPIC_CLE}\nGEMINI_CLE=${FAUSSES.GEMINI_CLE}\n`);
  const trace = join(p.racine, 'strace.log');
  const commande = STRACE ? ['strace', ['-f', '-qq', '-v', '-s', '65536', '-e', 'trace=execve', '-o', trace, 'bash', join(BANC, 'comparer.sh')]]
    : ['bash', [join(BANC, 'comparer.sh')]];
  const r = spawnSync(commande[0], commande[1], {
    encoding: 'utf8', timeout: 120000,
    env: { ...p.env, MODELES: 'anthropic:claude-haiku-5-5 openai:gpt-6-luna gemini:gemini-3.5-flash-lite', QUESTIONS: 'ref-01 prix-fr outil-traiter-fr', PASSAGES: '2' }
  });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /Pas de OPENAI_CLE : openai:gpt-6-luna est retiré de l'essai\./);
  const serve = lignes(join(p.etat, 'serve.log')).map((l) => JSON.parse(l));
  assert.deepEqual(serve.map((s) => s.modele), ['claude-haiku-5-5', 'gemini-3.5-flash-lite']);
  for (const s of serve) {
    assert.equal(s.mode, '600', 'fichier de variables en 0600');
    assert.deepEqual(s.cles, ['GOSHIP_AI_CLE'], 'une seule clé');
    assert.equal(s.cle, FAUSSES[`${s.fournisseur.toUpperCase()}_CLE`], 'la clé de CE fournisseur');
    assert.equal(s.essai, '1');
  }
  assert.equal(lignes(join(p.etat, 'demandes.log')).length, 2 * 3 * 2, '2 modèles × 3 questions × 2 passages');
  // Nettoyage : dossier temporaire privé effacé, clé retirée du conteneur des fonctions
  assert.deepEqual(readdirSync(p.tmp), [], 'aucun fichier temporaire laissé');
  assert.ok(!existsSync(join(p.etat, 'edge_env')), 'la clé ne reste pas dans le conteneur');
  assert.equal(lignes(join(p.etat, 'docker_rm')).length, 2);
  assert.deepEqual(lignes(join(p.etat, 'sql_stdin')), ['crypt'], 'mot de passe par l\'entrée standard');
  // Sorties : aucune clé ; synthèse, registre, aveugle séparé de sa clé
  const [sortie] = sorties(p.travail);
  assert.ok(sansValeur(toutLire(sortie) + r.stdout + r.stderr), 'aucune clé dans les sorties ni à l\'écran');
  const registre = JSON.parse(readFileSync(join(sortie, 'depenses.json'), 'utf8'));
  assert.equal(registre.modeles['anthropic:claude-haiku-5-5'].demandes, 6);
  assert.ok(registre.modeles['anthropic:claude-haiku-5-5'].cout_connu > 0);
  assert.equal(registre.modeles['anthropic:claude-haiku-5-5'].demandes_cout_inconnu, 0);
  const relecteurs = readdirSync(join(sortie, 'relecteurs'));
  const proprietaire = readdirSync(join(sortie, 'proprietaire'));
  assert.equal(relecteurs.length, 1);
  assert.match(relecteurs[0], /^aveugle-.*\.csv$/);
  assert.match(proprietaire[0], /^cle-aveugle-.*\.json$/);
  assert.equal(statSync(join(sortie, 'proprietaire')).mode & 0o777, 0o700);
  const aveugle = readFileSync(join(sortie, 'relecteurs', relecteurs[0]), 'utf8');
  assert.ok(!/claude|gemini|anthropic/i.test(aveugle), 'aucun nom de modèle chez les relecteurs');
  const synthese = readFileSync(join(sortie, readdirSync(sortie).find((n) => n.startsWith('synthese-'))), 'utf8');
  assert.match(synthese, /\| anthropic:claude-haiku-5-5 \| 6 \| 6 \| 0 \|/);
  // Preuve par la trace des processus : la clé n'est passée à AUCUN programme, ni en argument ni dans l'environnement
  if (STRACE) {
    const t = readFileSync(trace, 'utf8');
    assert.ok(t.includes('execve('), 'trace lue');
    assert.ok(sansValeur(t), 'aucune clé dans un argument ou un environnement de processus');
  }
});

test('3c. comparer.sh : le plafond du banc arrête AVANT d\'envoyer ; 5 pannes de suite arrêtent le modèle', () => {
  // Chaque demande coûte 2 appels × 2 000 000 jetons d'entrée (prix long contexte de Haiku) : 2,0 $, bien plus que le
  // pire cas estimé ; plafond 3 $. La réserve se relève alors (×1,5 du coût réel) : pas de seconde demande.
  const p = preparer({ cher: true });
  const r = spawnSync('bash', [join(BANC, 'comparer.sh')], { encoding: 'utf8', timeout: 120000,
    env: { ...p.env, MODELES: 'anthropic:claude-haiku-5-5 anthropic:claude-sonnet-5-6', PLAFOND_TOTAL_USD: '2.5', PLAFOND_FOURNISSEUR_USD: '2.5',
           QUESTIONS: 'ref-01 prix-fr outil-traiter-fr', PASSAGES: '2' } });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const envoyees = lignes(join(p.etat, 'demandes.log'));
  // Haiku : 1re demande (0 + pire cas ≤ 2,5) passe, coûte 2 $ ; la 2e (2 $ + 3 $ de réserve > 2,5) est refusée ;
  // Sonnet : 2 $ comptés + son pire cas (0,59 $) > 2,5 : refusé d'emblée
  assert.deepEqual(envoyees, ['anthropic:claude-haiku-5-5']);
  assert.match(r.stdout, /ARRÊT AVANT LA FIN : plafond global/);
  const registre = JSON.parse(readFileSync(join(sorties(p.travail)[0], 'depenses.json'), 'utf8'));
  assert.ok(Object.values(registre.modeles).reduce((s, m) => s + m.cout_connu, 0) <= 2.5);

  const p2 = preparer({ panne: true });
  const r2 = spawnSync('bash', [join(BANC, 'comparer.sh')], { encoding: 'utf8', timeout: 120000,
    env: { ...p2.env, MODELES: 'openai:gpt-6-luna', PASSAGES: '3' } });
  assert.equal(r2.status, 0, r2.stdout + r2.stderr);
  assert.equal(lignes(join(p2.etat, 'demandes.log')).length, 5, 'arrêt après 5 pannes de suite, aucune nouvelle tentative');
  assert.match(r2.stdout, /5 pannes du modèle de suite/);
});

test('3d. comparer.sh : fiche sensible servie → refus avant tout appel ; une clé recopiée est caviardée', () => {
  const p = preparer({ sensibles: 1 });
  const r = spawnSync('bash', [join(BANC, 'comparer.sh')], { encoding: 'utf8', timeout: 60000, env: { ...p.env, MODELES: 'openai:gpt-6-luna' } });
  assert.equal(r.status, 2);
  assert.match(r.stdout, /REFUS : 1 fiche\(s\) sensible\(s\)/);
  assert.ok(!existsSync(join(p.etat, 'serve.log')), 'aucun serveur, aucun appel');
  assert.deepEqual(readdirSync(p.tmp), []);

  const p2 = preparer({ fuite: true });
  const r2 = spawnSync('bash', [join(BANC, 'comparer.sh')], { encoding: 'utf8', timeout: 60000,
    env: { ...p2.env, MODELES: 'gemini:gemini-helium', QUESTIONS: 'ref-01', PASSAGES: '1' } });
  assert.equal(r2.status, 0, r2.stdout + r2.stderr);
  assert.match(r2.stdout, /ATTENTION : un secret paraissait dans resultats-/);
  assert.ok(sansValeur(toutLire(sorties(p2.travail)[0])), 'caviardée partout');
});

test('3e. comparer.sh : Ctrl-C pendant un modèle → nettoyage, sortie 130, aucun modèle suivant', async () => {
  const p = preparer({ lent: true });
  const enfant = spawn('bash', [join(BANC, 'comparer.sh')], { detached: true, stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...p.env, MODELES: 'anthropic:claude-haiku-5-5 openai:gpt-6-luna', QUESTIONS: 'ref-01 prix-fr', PASSAGES: '1' } });
  let sortie = '';
  enfant.stdout.on('data', (d) => { sortie += d; });
  const fin = new Promise((ok) => enfant.on('exit', (code, signal) => ok({ code, signal })));
  // Attendre la première demande envoyée, puis Ctrl-C au groupe de processus (comme au terminal)
  for (let i = 0; i < 200 && !existsSync(join(p.etat, 'demandes.log')); i += 1) await new Promise((ok) => setTimeout(ok, 100));
  assert.ok(existsSync(join(p.etat, 'demandes.log')), 'la première demande est partie');
  process.kill(-enfant.pid, 'SIGINT');
  const { code } = await fin;
  assert.equal(code, 130, sortie);
  await new Promise((ok) => setTimeout(ok, 300));
  assert.deepEqual(readdirSync(p.tmp), [], 'dossier temporaire effacé');
  assert.ok(!existsSync(join(p.etat, 'edge_env')), 'clé retirée du conteneur');
  assert.deepEqual(lignes(join(p.etat, 'serve.log')).map((l) => JSON.parse(l).modele), ['claude-haiku-5-5'], 'aucun modèle suivant');
  // Plus aucun processus du groupe
  for (let i = 0; i < 30; i += 1) {
    try { process.kill(-enfant.pid, 0); } catch { break; }
    await new Promise((ok) => setTimeout(ok, 100));
  }
  const restants = spawnSync('ps', ['-o', 'pid=,args=', '-g', String(enfant.pid)], { encoding: 'utf8' }).stdout.trim();
  assert.equal(restants, '', `processus restants : ${restants}`);
  rmSync(p.racine, { recursive: true, force: true });
});
