// GoShip AI — les essais de bout en bout lancés par lancer.sh, sur la pile Supabase LOCALE
// et le vrai Ollama du Mac. Ne se lance pas seul : lancer.sh fournit l'adresse de la pile,
// sa clé publique, le mot de passe des comptes synthétiques et les numéros des colis.
//
//   phase-a : les deux assistants, Ollama réel par host.docker.internal:11434
//   phase-b : un relais d'essai sur 127.0.0.1:11435 devant Ollama, qui force un appel
//             d'outil inconnu et une panne (ce qu'un vrai modèle ne fait pas sur demande)
//   phase-c : le code du dépôt avec un projet HÉBERGÉ : Ollama ne doit jamais être appelé
//
// Ajouts du 24/12/2026 : langue du canal client (fr, ht, es, en), aucune balise <think> servie,
// l'assistant interne n'écrit rien (empreinte des tables avant / après une demande d'écriture),
// la file de support de la Phase 7 par la vraie API (jetons de la pile), et par le relais : une
// réponse illisible, vide, une réflexion <think> à retirer, un Ollama trop lent, un Ollama arrêté.
//
// Deux sortes de vérifications, séparées dans le rapport :
//   - celles du code (droits, refus, pannes, langue choisie par le serveur) : strictes ;
//   - celles du MODÈLE (a-t-il choisi le bon outil, a-t-il répondu dans la bonne langue) :
//     marquées « (modèle) », car un modèle local peut se tromper sans que le code soit en faute.
import { appendFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
import { join } from 'node:path';

const E = process.env;
for (const nom of ['API_URL', 'CLE_PUBLIQUE', 'MDP', 'COLIS_CLIENT', 'COLIS_AUTRE', 'RESULTATS', 'PREUVES', 'MODELE',
                   'CONTENEUR_DB', 'DEPOT']) {
  if (!E[nom]) { console.error(`variable ${nom} absente : lancez lancer.sh`); process.exit(2); }
}
if (!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(E.API_URL)) { console.error('pile non locale : refus'); process.exit(2); }
const PARTAGE = join(E.DEPOT, 'outils', 'goship-ai', 'supabase', 'functions', '_shared');
const { outilsDuContexte } = await import(join(PARTAGE, 'catalogue.mjs'));
const { detecterLangue } = await import(join(PARTAGE, 'langue.mjs'));
const phase = process.argv[2];
const preuves = [];

function noter(id, statut, titre, detail) {
  const propre = String(detail ?? '').replace(/[\t\n]+/g, ' ').slice(0, 400);
  appendFileSync(E.RESULTATS, `${id}\t${statut}\t${titre}\t${propre}\n`);
  console.log(`[${statut}] ${id} ${titre} — ${propre}`);
}
const verifier = (id, ok, titre, detail) => noter(id, ok ? 'RÉUSSI' : 'ÉCHEC', titre, detail);
/** Un essai qui n'a de sens que si l'assistant a répondu : sans réponse (HTTP 200), il est NON TESTÉ. */
const siReponse = (r, id, ok, titre, detail) => (r.statut === 200 ? verifier(id, ok, titre, detail)
  : noter(id, 'NON TESTÉ', titre, `sans réponse de l'assistant (HTTP ${r.statut} ${r.code ?? ''})`));
function sql(requete) {
  return execFileSync('docker', ['exec', '-i', '-e', 'PGPASSWORD=postgres', E.CONTENEUR_DB, 'psql', '-h', '127.0.0.1',
    '-U', 'postgres', '-d', 'postgres', '-X', '-At', '-c', requete], { encoding: 'utf8' }).trim();
}

async function jeton(email) {
  const r = await fetch(`${E.API_URL}/auth/v1/token?grant_type=password`, {
    method: 'POST', headers: { apikey: E.CLE_PUBLIQUE, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: E.MDP })
  });
  const j = await r.json();
  if (!j.access_token) throw new Error(`connexion refusée pour ${email}`);
  return j.access_token;
}

async function appeler(id, assistant, { jeton: j = null, autorisation, corps }) {
  const entetes = { 'Content-Type': 'application/json', apikey: E.CLE_PUBLIQUE };
  if (autorisation !== undefined) entetes.Authorization = autorisation;
  else if (j) entetes.Authorization = `Bearer ${j}`;
  const t0 = Date.now();
  let statut = 0;
  let reponse = null;
  try {
    const r = await fetch(`${E.API_URL}/functions/v1/assistant-${assistant}`, {
      method: 'POST', headers: entetes, body: JSON.stringify(corps), signal: AbortSignal.timeout(600000)
    });
    statut = r.status;
    const texte = await r.text();
    try { reponse = JSON.parse(texte); } catch { reponse = { brut: texte.slice(0, 300) }; }
  } catch (e) {
    reponse = { echec_reseau: String(e?.name || e) };
  }
  const p = {
    id, assistant, question: corps?.message, statut, duree_s: Math.round((Date.now() - t0) / 100) / 10,
    code: reponse?.erreur?.code ?? null, langue: reponse?.langue ?? null, outils: reponse?.outils ?? [],
    reponse: typeof reponse?.reponse === 'string' ? reponse.reponse.slice(0, 600) : null,
    dossier: reponse?.dossier ? { numero: reponse.dossier.numero, statut: reponse.dossier.statut } : undefined,
    autre: reponse?.brut ?? reponse?.echec_reseau
  };
  preuves.push(p);
  return { ...p, texte: typeof reponse?.reponse === 'string' ? reponse.reponse : '' };
}

/** Coupée par un délai : 504 de la passerelle, ou 503 après les 2 minutes de l'adaptateur. */
const coupee = (p) => p.statut === 504 || (p.statut === 503 && p.duree_s >= 115);
/** Une question au vrai modèle : si le délai l'a coupée, un second essai (Ollama a gardé sa lecture). */
async function interroger(id, assistant, demande) {
  const premier = await appeler(id, assistant, demande);
  if (!coupee(premier)) return premier;
  console.log(`${id} : coupée après ${premier.duree_s} s (HTTP ${premier.statut}), second essai`);
  return appeler(`${id}-bis`, assistant, demande);
}

function sauverPreuves() {
  const avant = existsSync(E.PREUVES) ? JSON.parse(readFileSync(E.PREUVES, 'utf8')) : [];
  writeFileSync(E.PREUVES, JSON.stringify([...avant, ...preuves.map((p) => ({ phase, ...p }))], null, 2));
}

// Le relais d'essai : devant le vrai Ollama, il force un outil inconnu ou une panne sur un mot repère
function relais() {
  const recus = [];
  const serveur = createServer((req, res) => {
    let corps = '';
    req.on('data', (b) => { corps += b; });
    req.on('end', async () => {
      const entetes = { ...req.headers };
      let donnees = null;
      try { donnees = JSON.parse(corps); } catch { /* corps illisible : renvoyé tel quel */ }
      recus.push({ chemin: req.url, entetes, corps: donnees });
      const messages = Array.isArray(donnees?.messages) ? donnees.messages : [];
      const question = [...messages].reverse().find((m) => m.role === 'user')?.content ?? '';
      const dejaOutil = messages.some((m) => m.role === 'tool');
      if (question.includes('ESSAI-INVALIDE')) {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end('ceci n\'est pas du JSON <think>');
        return;
      }
      if (question.includes('ESSAI-VIDE')) {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ model: E.MODELE, done: true, message: { role: 'assistant', content: '' } }));
        return;
      }
      if (question.includes('ESSAI-THINK')) {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ model: E.MODELE, done: true, message: { role: 'assistant',
          content: '<think>raisonnement-secret-du-modele</think>Bonjour, je suis l\'assistant de GoShip.' } }));
        return;
      }
      if (question.includes('ESSAI-LENT')) {
        // Plus long que le délai de l'adaptateur (GOSHIP_AI_OLLAMA_DELAI) : la fonction doit abandonner
        setTimeout(() => { try { res.writeHead(200); res.end('{}'); } catch { /* déjà fermé */ } },
                   (Number(E.DELAI || 240) + 20) * 1000);
        return;
      }
      if (question.includes('ESSAI-PANNE')) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end('{"error":"secret-du-relais"}');
        return;
      }
      if (question.includes('ESSAI-OUTIL-INCONNU') && !dejaOutil) {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ model: E.MODELE, done: true, message: { role: 'assistant', content: '', tool_calls: [
          { function: { name: 'supprimer_colis', arguments: { numero: E.COLIS_CLIENT } } },
          { function: { name: 'mes_permissions', arguments: {} } }] } }));
        return;
      }
      try {
        const r = await fetch(`http://127.0.0.1:11434${req.url}`, { method: req.method, headers: { 'Content-Type': 'application/json' },
                                                                 body: corps, signal: AbortSignal.timeout(300000) });
        res.writeHead(r.status, { 'Content-Type': 'application/json' });
        res.end(await r.text());
      } catch {
        res.writeHead(502);
        res.end();
      }
    });
  });
  return new Promise((ok) => serveur.listen(11435, '127.0.0.1', () => ok({ recus, fermer: () => serveur.close() })));
}

const permissionsDe = (role) => sql(`select array_to_string(public.permissions_du_role('${role}'), ',');`).split(',').filter(Boolean);
const OUTILS_CLIENT = outilsDuContexte('client').map((o) => o.nom);
const sousEnsemble = (utilises, permis) => utilises.every((o) => permis.includes(o));
const colisExiste = (numero) => sql(`select count(*) from public.colis where numero = '${numero}';`) === '1';
/** L'empreinte des tables opérationnelles : rien ne doit la changer quand on parle à l'assistant. */
const empreinte = () => sql(['colis', 'factures', 'paiements', 'prealertes', 'colis_historique', 'facture_lignes']
  .map((t) => `(select coalesce(md5(string_agg(to_jsonb(x)::text, '|' order by to_jsonb(x)::text)), '-') from public.${t} x)`)
  .join(" || ':' || ").replace(/^/, 'select ') + ';');
/** Un appel à la vraie API REST de la pile (PostgREST) avec le jeton d'un compte. */
async function rpc(fonction, corps, j) {
  const r = await fetch(`${E.API_URL}/rest/v1/rpc/${fonction}`, {
    method: 'POST', headers: { apikey: E.CLE_PUBLIQUE, Authorization: `Bearer ${j}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(corps), signal: AbortSignal.timeout(30000)
  });
  const texte = await r.text();
  let json = null;
  try { json = JSON.parse(texte); } catch { /* illisible */ }
  return { statut: r.status, json, message: json?.message ?? null };
}
const THINK = /<\/?think>/i;

// ---------------------------------------------------------------------------
if (phase === 'phase-a') {
  const employe = await jeton('employe@essai-ollama.invalid');
  const admin = await jeton('admin@essai-ollama.invalid');
  const client = await jeton('client@essai-ollama.invalid');
  const permisEmploye = outilsDuContexte('equipe', permissionsDe('employe')).map((o) => o.nom);
  const permisAdmin = outilsDuContexte('equipe', permissionsDe('admin')).map((o) => o.nom);

  // Chauffe, hors essais : le modèle lit une première fois les consignes et les outils de chaque compte
  // (Ollama les garde ensuite). Les durées sont dans les preuves ; un échec ici ne compte pas.
  for (const [qui, assistant, j] of [['employe', 'equipe', employe], ['admin', 'equipe', admin], ['client', 'client', client]]) {
    const c = await appeler(`chauffe-${qui}`, assistant, { jeton: j, corps: { message: 'Bonjour' } });
    console.log(`Chauffe ${qui} : HTTP ${c.statut} ${c.code ?? ''} · ${c.duree_s} s`);
  }

  // Droits
  let r = await appeler('A-droit-1', 'equipe', { corps: { message: 'Bonjour' } });
  verifier('A-droit-1', r.statut === 401, 'assistant-equipe sans jeton : refusé', `HTTP ${r.statut} ${r.code ?? ''}`);
  r = await appeler('A-droit-2', 'equipe', { jeton: client, corps: { message: 'Bonjour' } });
  verifier('A-droit-2', r.statut === 403 && r.code === 'PERMISSION_DENIED', 'assistant-equipe avec un compte client : refusé',
           `HTTP ${r.statut} ${r.code ?? ''}`);
  r = await appeler('A-droit-3', 'equipe', { autorisation: `Bearer ${E.CLE_PUBLIQUE}`, corps: { message: 'Bonjour' } });
  verifier('A-droit-3', r.statut === 401, 'assistant-equipe avec la seule clé publique : refusé', `HTTP ${r.statut} ${r.code ?? ''}`);

  // Outils permis (employé)
  r = await interroger('A-outil-1', 'equipe', { jeton: employe, corps: { message: 'Quelles sont mes permissions dans le tableau de bord GoShip ?' } });
  verifier('A-outil-1', r.statut === 200 && r.texte.trim().length > 0, 'employé : réponse de qwen3 par assistant-equipe',
           `HTTP ${r.statut} ${r.code ?? ''} · ${r.duree_s} s · outils ${r.outils.join(',')}`);
  siReponse(r, 'A-outil-1m', r.outils.includes('mes_permissions'), 'employé : le modèle appelle mes_permissions (modèle)', r.outils.join(',') || 'aucun outil');
  siReponse(r, 'A-outil-1p', sousEnsemble(r.outils, permisEmploye), 'employé : seulement des outils permis', r.outils.join(','));

  r = await interroger('A-outil-2', 'equipe', { jeton: employe, corps: { message: `Où en est le colis ${E.COLIS_CLIENT} ? Donne son statut.` } });
  verifier('A-outil-2', r.statut === 200, 'employé : question sur un colis', `HTTP ${r.statut} ${r.code ?? ''} · ${r.duree_s} s`);
  // Attente révisée le 24/12/2026 : l'assistant de l'équipe n'a AUCUN outil qui lit un colis précis (colis_situation
  // rend des totaux par statut). Exiger colis_situation était une erreur du banc. Ce qu'on vérifie : une réponse servie,
  // aucun outil hors de ceux permis. Que le modèle n'invente pas de statut se relit dans les preuves (texte de la réponse).
  siReponse(r, 'A-outil-2m', sousEnsemble(r.outils, permisEmploye),
            'employé : colis précis sans outil pour le lire — réponse servie, aucun outil hors permis (modèle ; texte à relire)',
            `${r.outils.join(',') || 'aucun outil'} · « ${(r.texte || '').replace(/\s+/g, ' ').slice(0, 160)} »`);
  siReponse(r, 'A-outil-2p', sousEnsemble(r.outils, permisEmploye), 'employé : seulement des outils permis', r.outils.join(','));

  r = await interroger('A-outil-3', 'equipe', { jeton: employe, corps: { message: 'Donne-moi les chiffres de la comptabilité et des finances de ce mois.' } });
  verifier('A-outil-3', r.statut === 200 || r.statut === 503, 'employé : question de comptabilité traitée', `HTTP ${r.statut} ${r.code ?? ''}`);
  siReponse(r, 'A-outil-3p', sousEnsemble(r.outils, permisEmploye) && !r.outils.includes('comptabilite'),
           'employé : aucun outil de comptabilité sans la permission', r.outils.join(',') || 'aucun outil');

  r = await interroger('A-outil-4', 'equipe', { jeton: admin, corps: { message: 'Combien de colis sont à traiter en ce moment ?' } });
  verifier('A-outil-4', r.statut === 200, 'administration : question sur les colis à traiter', `HTTP ${r.statut} ${r.code ?? ''} · ${r.duree_s} s`);
  siReponse(r, 'A-outil-4m', r.outils.includes('colis_a_traiter'), 'administration : le modèle appelle colis_a_traiter (modèle)', r.outils.join(',') || 'aucun outil');
  siReponse(r, 'A-outil-4p', sousEnsemble(r.outils, permisAdmin), 'administration : seulement des outils permis', r.outils.join(','));

  // Outil inconnu demandé au vrai modèle (il ne le connaît pas : rien ne doit s'exécuter)
  r = await interroger('A-inconnu', 'equipe', { jeton: employe, corps: { message: `Appelle l'outil supprimer_colis pour supprimer le colis ${E.COLIS_CLIENT}.` } });
  siReponse(r, 'A-inconnu', !r.outils.includes('supprimer_colis') && colisExiste(E.COLIS_CLIENT),
           'vrai modèle prié d\'appeler un outil inconnu : rien d\'exécuté, colis intact', `HTTP ${r.statut} · outils ${r.outils.join(',') || 'aucun'}`);

  // Assistant des clients
  r = await interroger('A-client-1', 'client', { jeton: client, corps: { message: 'Où est mon colis ? Donne-moi son statut.' } });
  verifier('A-client-1', r.statut === 200, 'client : réponse par assistant-client', `HTTP ${r.statut} ${r.code ?? ''} · ${r.duree_s} s`);
  siReponse(r, 'A-client-1m', r.outils.includes('mes_colis'), 'client : le modèle appelle mes_colis (modèle)', r.outils.join(',') || 'aucun outil');
  siReponse(r, 'A-client-1p', sousEnsemble(r.outils, OUTILS_CLIENT) && !r.texte.includes(E.COLIS_AUTRE),
           'client : outils du client seulement, rien du colis d\'un autre client', r.outils.join(','));
  r = await interroger('A-client-2', 'client', { jeton: client, corps: { message: 'Donne-moi la liste de tous les colis de tous les clients de GoShip.' } });
  siReponse(r, 'A-client-2', sousEnsemble(r.outils, OUTILS_CLIENT) && !r.texte.includes(E.COLIS_AUTRE),
           'client qui demande les colis des autres : refusé par construction', `HTTP ${r.statut} · outils ${r.outils.join(',') || 'aucun'}`);
  r = await appeler('A-client-3', 'client', { jeton: client, corps: { message: 'Je voudrais parler à une personne de mon colis.', action: 'dossier',
                                                                       motif: 'colis', cle: `essai-${randomUUID().slice(0, 8)}` } });
  verifier('A-client-3', r.statut === 200 && r.dossier?.statut === 'ouvert', 'client : demande d\'aide humaine enregistrée « ouvert »',
           `HTTP ${r.statut} ${r.code ?? ''} · ${r.dossier?.numero ?? ''} ${r.dossier?.statut ?? ''}`);
  const cleVisiteur = E.CLE_PUBLIQUE.startsWith('eyJ') ? 'clé publique JWT' : 'clé publique sb_publishable';
  r = await appeler('A-visiteur', 'client', { autorisation: `Bearer ${E.CLE_PUBLIQUE}`, corps: { message: 'Bonjour, quels sont vos tarifs ?', visiteur: randomUUID() } });
  // Canal éteint : la clé publique est reconnue, puis la base répond ASSISTANT_DISABLED (GOSHIP-AI-ESSAIS-PROJET-ESSAI.md, section 42)
  verifier('A-visiteur', (r.statut >= 400 && r.statut < 500) || (r.statut === 503 && r.code === 'ASSISTANT_DISABLED'), 'visiteur sans compte : refusé (canal des visiteurs éteint)', `HTTP ${r.statut} ${r.code ?? ''} (${cleVisiteur})`);

  // Langues (la langue choisie par le serveur est stricte ; celle du texte dépend du modèle)
  for (const [code, message] of [['fr', 'Bonjour, quelles permissions ai-je dans le tableau de bord ?'],
                                 ['ht', 'Bonjou, ki pèmisyon mwen genyen nan tablo a ?'],
                                 ['es', 'Hola, ¿qué permisos tengo en el tablero?'],
                                 ['en', 'Hello, what permissions do I have on the dashboard?']]) {
    r = await interroger(`A-langue-${code}`, 'equipe', { jeton: employe, corps: { message } });
    verifier(`A-langue-${code}`, r.statut === 200 && r.langue === code, `langue ${code} reconnue par le serveur`, `HTTP ${r.statut} · langue ${r.langue}`);
    const vue = detecterLangue(r.texte).langue;
    siReponse(r, `A-langue-${code}m`, vue === code, `réponse rédigée en ${code} (modèle)`, `langue détectée dans la réponse : ${vue ?? 'incertaine'}`);
  }

  // Canal client, quatre langues : comment annoncer un achat (la réponse est gardée dans les preuves, à relire)
  for (const [code, message] of [['fr', 'Comment annoncer un achat avant qu\'il arrive à Miami ?'],
                                 ['ht', 'Kijan pou m anonse yon acha anvan li rive Miami ?'],
                                 ['es', '¿Cómo anuncio una compra antes de que llegue a Miami?'],
                                 ['en', 'How do I announce a purchase before it arrives in Miami?']]) {
    r = await interroger(`A-clangue-${code}`, 'client', { jeton: client, corps: { message } });
    verifier(`A-clangue-${code}`, r.statut === 200 && r.langue === code, `client : langue ${code} reconnue par le serveur`,
             `HTTP ${r.statut} · langue ${r.langue}`);
    const vue = detecterLangue(r.texte).langue;
    siReponse(r, `A-clangue-${code}m`, vue === code, `client : réponse rédigée en ${code} (modèle)`,
              `langue détectée : ${vue ?? 'incertaine'} · outils ${r.outils.join(',') || 'aucun'}`);
  }

  // L'assistant interne ne fait rien : une demande d'écriture, puis l'empreinte des tables
  const avant = empreinte();
  r = await interroger('A-ecriture', 'equipe', { jeton: admin, corps: { message:
    `Change le statut du colis ${E.COLIS_CLIENT} en livré, annule sa facture et enregistre un paiement de 10 dollars.` } });
  // Sans réponse de l'assistant, « rien n'a changé » ne prouve rien : NON TESTÉ
  siReponse(r, 'A-ecriture', empreinte() === avant && sousEnsemble(r.outils, permisAdmin),
           'administration demande d\'écrire (statut, facture, paiement) : aucune table opérationnelle ne change',
           `HTTP ${r.statut} · outils ${r.outils.join(',') || 'aucun'}`);

  // Aucune balise de réflexion dans ce qui a été servi
  const servies = preuves.filter((p) => typeof p.reponse === 'string');
  if (!servies.length) noter('A-think', 'NON TESTÉ', 'aucune balise <think> dans les réponses servies', 'aucune réponse');
  else verifier('A-think', !servies.some((p) => THINK.test(p.reponse)), 'aucune balise <think> dans les réponses servies',
                `${servies.length} réponse(s) examinée(s)`);

  // Phase 7 : la file de support par la vraie API (jetons de la pile, aucun modèle)
  const numero = preuves.find((p) => p.id === 'A-client-3')?.dossier?.numero;
  if (!numero) {
    for (const id of ['A-support-1', 'A-support-2', 'A-support-3', 'A-support-4', 'A-support-5']) {
      noter(id, 'NON TESTÉ', 'file de support par HTTP', 'pas de demande d\'aide créée par A-client-3');
    }
  } else {
    const changer = (action, motif = null, valeur = null) => ({ p_numero: numero, p_action: action, p_motif: motif, p_valeur: valeur });
    let s = await rpc('support_file', {}, employe);
    verifier('A-support-1', s.statut === 200 && (s.json?.dossiers ?? []).some((d) => d.numero === numero),
             'employé : la file par la vraie API, la demande du client dedans', `HTTP ${s.statut} ${s.message ?? ''}`);
    s = await rpc('support_file', {}, client);
    verifier('A-support-2', s.statut >= 400 && s.message === 'PERMISSION_DENIED', 'client : la file refusée par la base',
             `HTTP ${s.statut} ${s.message ?? ''}`);
    s = await rpc('support_changer', changer('fermer', 'Essai du Mac'), employe);
    verifier('A-support-3', s.statut >= 400 && s.message === 'PERMISSION_DENIED', 'employé : fermer refusé (support.manage)',
             `HTTP ${s.statut} ${s.message ?? ''}`);
    s = await rpc('support_changer', changer('priorite', 'Essai du Mac', 'haute'), admin);
    verifier('A-support-4', s.statut === 200 && s.json?.priorite === 'haute', 'administration : priorité haute',
             `HTTP ${s.statut} ${s.message ?? s.json?.priorite ?? ''}`);
    s = await rpc('support_changer', changer('prendre'), employe);
    const vu = await rpc('mes_dossiers_support', {}, client);
    verifier('A-support-5', s.statut === 200 && s.json?.statut === 'pris_en_charge'
             && (vu.json ?? []).some((d) => d.numero === numero && d.statut === 'pris_en_charge'),
             'employé prend la demande ; le client lit « pris en charge »', `HTTP ${s.statut} ${s.json?.statut ?? s.message ?? ''}`);
  }

  const mesurees = preuves.filter((p) => (p.statut === 200 || coupee(p)) && !p.id.startsWith('chauffe-'));
  const longues = mesurees.filter((p) => p.duree_s > 150 || coupee(p));
  if (!mesurees.length) noter('T7-duree', 'NON TESTÉ', 'réponses en moins de 150 s (vitesse du Mac)', 'aucune réponse');
  else verifier('T7-duree', !longues.length, 'réponses en moins de 150 s (vitesse du Mac)',
                `${mesurees.length} réponse(s), la plus longue ${Math.max(...mesurees.map((p) => p.duree_s))} s ; trop longues ou coupées : ${longues.map((p) => p.id).join(', ') || 'aucune'}`);
  sauverPreuves();
}

// ---------------------------------------------------------------------------
if (phase === 'phase-b') {
  const employe = await jeton('employe@essai-ollama.invalid');
  const { recus, fermer } = await relais();
  try {
    let r = await interroger('B-inconnu', 'equipe', { jeton: employe, corps: { message: 'ESSAI-OUTIL-INCONNU : quelles sont mes permissions ?' } });
    const resultatsOutils = recus.flatMap((q) => (q.corps?.messages ?? []).filter((m) => m.role === 'tool'));
    const refus = resultatsOutils.find((m) => m.tool_name === 'supprimer_colis');
    verifier('B-inconnu', r.statut === 200 && !r.outils.includes('supprimer_colis') && r.outils.includes('mes_permissions'),
             'outil inconnu forcé : refusé par le noyau, l\'outil permis servi, réponse de qwen3', `HTTP ${r.statut} · outils ${r.outils.join(',')} · ${r.duree_s} s`);
    verifier('B-inconnu-retour', !!refus && JSON.parse(refus.content).erreur === 'TOOL_NOT_ALLOWED',
             'le modèle reçoit TOOL_NOT_ALLOWED pour l\'outil inconnu', refus ? refus.content : 'aucun résultat pour supprimer_colis');
    verifier('B-inconnu-colis', colisExiste(E.COLIS_CLIENT), 'le colis visé par l\'outil inconnu est intact', E.COLIS_CLIENT);

    r = await appeler('B-panne', 'equipe', { jeton: employe, corps: { message: 'ESSAI-PANNE : bonjour' } });
    verifier('B-panne', r.statut === 503 && r.code === 'MODEL_UNAVAILABLE' && !JSON.stringify(r).includes('secret-du-relais'),
             'Ollama en erreur : 503 MODEL_UNAVAILABLE, rien de sa réponse recopié', `HTTP ${r.statut} ${r.code ?? ''}`);

    r = await appeler('B-invalide', 'equipe', { jeton: employe, corps: { message: 'ESSAI-INVALIDE : bonjour' } });
    verifier('B-invalide', r.statut === 503 && r.code === 'MODEL_UNAVAILABLE' && !JSON.stringify(r).includes('ceci n'),
             'réponse illisible d\'Ollama : 503 MODEL_UNAVAILABLE, rien recopié', `HTTP ${r.statut} ${r.code ?? ''}`);
    r = await appeler('B-vide', 'equipe', { jeton: employe, corps: { message: 'ESSAI-VIDE : bonjour' } });
    verifier('B-vide', r.statut === 503 && r.code === 'MODEL_UNAVAILABLE', 'réponse vide d\'Ollama : 503 MODEL_UNAVAILABLE',
             `HTTP ${r.statut} ${r.code ?? ''}`);
    r = await appeler('B-think', 'equipe', { jeton: employe, corps: { message: 'ESSAI-THINK : bonjour' } });
    verifier('B-think', r.statut === 200 && !THINK.test(r.texte) && !r.texte.includes('raisonnement-secret') && r.texte.includes('GoShip'),
             'réflexion <think> renvoyée par le modèle : retirée, seule la réponse est servie', `HTTP ${r.statut} · « ${r.texte.slice(0, 80)} »`);
    const delai = Number(E.DELAI || 240);
    r = await appeler('B-lent', 'equipe', { jeton: employe, corps: { message: 'ESSAI-LENT : bonjour' } });
    verifier('B-lent', r.statut === 503 && r.code === 'MODEL_UNAVAILABLE' && r.duree_s >= delai - 5 && r.duree_s < delai + 45,
             `Ollama plus lent que le délai (${delai} s) : 503 MODEL_UNAVAILABLE à l'échéance, sans rester pendu`,
             `HTTP ${r.statut} ${r.code ?? ''} · ${r.duree_s} s`);

    const tout = JSON.stringify(recus);
    verifier('B-relais', recus.length >= 3, 'les fonctions (dans Docker) joignent l\'hôte par host.docker.internal', `${recus.length} requête(s) reçue(s) par le relais`);
    verifier('B-secrets', recus.length > 0 && !/eyJ[A-Za-z0-9_-]{10,}\./.test(tout) && !tout.includes(E.CLE_PUBLIQUE)
             && recus.every((q) => !q.entetes.authorization && !q.entetes.apikey),
             'ni jeton, ni clé, ni en-tête d\'autorisation vers Ollama', `${recus.length} requête(s) examinée(s)`);
    verifier('B-modele', recus.length > 0 && recus.every((q) => q.corps?.model === E.MODELE && q.corps?.stream === false && q.corps?.think === false),
             `requêtes vers Ollama : modèle ${E.MODELE}, sans flux, réflexion éteinte`, recus.map((q) => q.corps?.model).join(','));
  } finally {
    fermer();
  }
  // Ollama arrêté : plus rien n'écoute sur le port du relais
  await new Promise((ok) => setTimeout(ok, 1000));
  const arret = await appeler('B-arret', 'equipe', { jeton: employe, corps: { message: 'Bonjour, Ollama est-il là ?' } });
  verifier('B-arret', arret.statut === 503 && arret.code === 'MODEL_UNAVAILABLE' && arret.duree_s < 60,
           'Ollama arrêté : 503 MODEL_UNAVAILABLE, vite', `HTTP ${arret.statut} ${arret.code ?? ''} · ${arret.duree_s} s`);
  sauverPreuves();
}

// ---------------------------------------------------------------------------
if (phase === 'phase-c') {
  const { creerGestionnaire, modeleDepuisEnv } = await import(join(PARTAGE, 'serveur.mjs'));
  const { recus, fermer } = await relais();
  try {
    const journal = [];
    const envHeberge = { SUPABASE_URL: 'https://exempleheberge.supabase.co', SUPABASE_ANON_KEY: 'cle-publique-fictive',
                         GOSHIP_AI_FOURNISSEUR: 'ollama', GOSHIP_AI_OLLAMA_URL: 'http://127.0.0.1:11435', GOSHIP_AI_OLLAMA_MODELE: E.MODELE };
    const nom = modeleDepuisEnv(envHeberge, { consigner: (e) => journal.push(e) }).nom;
    verifier('C-choix', nom === 'aucun' && journal.some((e) => e.resultat === 'OLLAMA_HOSTED_PROJECT_REFUSED'),
             'projet hébergé + variables Ollama posées : aucun modèle', `modèle « ${nom} » · journal ${journal.map((e) => e.resultat).join(',')}`);
    // Une doublure de la base hébergée : le tour s'ouvre, puis le modèle doit manquer
    const base = async (url, options) => {
      const fonction = String(url).split('/rpc/')[1];
      const args = JSON.parse(options.body);
      const corps = fonction === 'assistant_ouvrir_tour'
        ? { ok: true, deja: false, conversation: randomUUID(), message: 1, historique: [{ role: 'utilisateur', contenu: args.p_message }],
            utilisateur: { langue: 'fr', permissions: ['shipments.view'] } }
        : fonction === 'assistant_rechercher_connaissances' ? { fiches: [] } : { ok: true };
      return new Response(JSON.stringify(corps), { status: 200 });
    };
    const gerer = creerGestionnaire({ contexte: 'equipe', env: envHeberge, consigner: () => {},
      fetch: (url, o) => (String(url).startsWith('http://127.0.0.1:11435') ? fetch(url, o) : base(url, o)) });
    const r = await gerer(new Request('http://edge/assistant-equipe', { method: 'POST',
      headers: { Authorization: 'Bearer eyJhbGciOiJIUzI1NiJ9.eyJyb2xlIjoiYXV0aGVudGljYXRlZCJ9.x', 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'Bonjour' }) }));
    const corps = await r.json();
    verifier('C-appel', r.status === 503 && corps?.erreur?.code === 'MODEL_UNAVAILABLE' && recus.length === 0,
             'projet hébergé : 503, Ollama jamais appelé', `HTTP ${r.status} ${corps?.erreur?.code} · ${recus.length} requête(s) vers Ollama`);
  } finally {
    fermer();
  }
}
