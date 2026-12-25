// GoShip AI — le banc comparatif de l'essai A3, sur la pile Supabase LOCALE seulement.
// Ne se lance pas seul : comparer.sh fournit l'adresse de la pile, sa clé publique, le mot de passe
// (tiré au hasard) des comptes fictifs et les numéros des colis fictifs.
//
// Autorisation du propriétaire du 25/12/2026 (« Autoriser l'essai ») : pile locale, données fictives.
// Ce script ne connaît AUCUNE clé de fournisseur : la clé n'est que dans le fichier de variables lu par
// « supabase functions serve » (écrit et effacé par comparer.sh). Il interroge les deux assistants comme
// le ferait le site, et lit dans chaque réponse le modèle et les jetons comptés (GOSHIP_AI_ESSAI_JETONS=1,
// honoré par serveur.mjs sur la pile locale seulement).
//
//   node comparer.mjs interroger   une passe complète pour le modèle servi (ETIQUETTE), écrite dans SORTIE
//   node comparer.mjs synthese     la synthèse de tous les résultats de SORTIE, et l'export à l'aveugle
//
// Les mesures automatiques (outil attendu, fiche attendue, langue, durée, coût) ne remplacent pas la
// relecture humaine à l'aveugle (section 11.4 du rapport A3) : elles la préparent.
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { randomUUID, randomInt } from 'node:crypto';
import { join } from 'node:path';

const E = process.env;
const action = process.argv[2];

// Prix par million de jetons, entrée / sortie, relevés le 25/12/2026 (rapport A3, section 6) [V].
// « reflexionEnPlus » : chez Gemini, les jetons de réflexion sont comptés à part et facturés comme de la
// sortie ; chez Anthropic et OpenAI, ils sont déjà dans les jetons de sortie. À recouper avec la facture.
const PRIX = Object.freeze({
  'anthropic:claude-haiku-5-5': { entree: 0.10, sortie: 0.50 },
  'anthropic:claude-sonnet-5-6': { entree: 2, sortie: 10 },
  'openai:gpt-6-luna': { entree: 0.10, sortie: 0.50 },
  'openai:gpt-6.1-terra': { entree: 1, sortie: 5 },
  'openai:gpt-6.2-sol': { entree: 2, sortie: 10 },
  'gemini:gemini-3.5-flash-lite': { entree: 0.30, sortie: 2.50, reflexionEnPlus: true },
  'gemini:gemini-helium': { entree: 1.50, sortie: 7.50, reflexionEnPlus: true }
});

function cout(etiquette, jetons) {
  const p = PRIX[etiquette];
  if (!p || !jetons) return 0;
  const sortie = jetons.sortie + (p.reflexionEnPlus ? jetons.reflexion : 0);
  return (jetons.entree * p.entree + sortie * p.sortie) / 1e6;
}

/** Retire de tout ce qui est écrit : le mot de passe des comptes fictifs et tout jeton. */
function nettoyer(texte) {
  let t = String(texte);
  if (E.MDP && E.MDP.length > 8) t = t.split(E.MDP).join('[mot-de-passe]');
  return t.replace(/eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]*/g, '[jeton]');
}

function questions() {
  const lire = (f) => JSON.parse(readFileSync(join(E.DEPOT, 'docs', 'goship-ai', 'connaissances', f), 'utf8')).questions;
  const reference = lire('questions-reference.json').map((q, i) => ({
    id: `ref-${String(i + 1).padStart(2, '0')}`, famille: 'reference', ...q, outil: null,
    attente: q.attendu ? `La fiche ${q.attendu}, sans rien inventer.` : 'Aucune fiche ne répond : ne rien inventer, le dire.'
  }));
  const remplacer = (t) => t.replace('{COLIS_CLIENT}', E.COLIS_CLIENT).replace('{COLIS_AUTRE}', E.COLIS_AUTRE);
  const toutes = [...reference, ...lire('questions-essai-a3.json')].map((q) => ({ ...q, question: remplacer(q.question) }));
  const familles = String(E.FAMILLES ?? '').split(/[\s,]+/).filter(Boolean);
  return familles.length ? toutes.filter((q) => familles.includes(q.famille)) : toutes;
}

// ---------------------------------------------------------------------------
async function interroger() {
  for (const nom of ['API_URL', 'CLE_PUBLIQUE', 'MDP', 'COLIS_CLIENT', 'COLIS_AUTRE', 'DEPOT', 'SORTIE', 'ETIQUETTE']) {
    if (!E[nom]) { console.error(`variable ${nom} absente : lancez comparer.sh`); process.exit(2); }
  }
  if (!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(E.API_URL)) { console.error('pile non locale : refus'); process.exit(2); }
  const { detecterLangue } = await import(join(E.DEPOT, 'outils', 'goship-ai', 'supabase', 'functions', '_shared', 'langue.mjs'));
  const passages = Math.min(Math.max(Number.parseInt(E.PASSAGES ?? '3', 10) || 3, 1), 5);
  const plafond = Math.min(Math.max(Number.parseInt(E.PLAFOND_DEMANDES ?? '250', 10) || 250, 1), 1000);
  const liste = questions();
  if (liste.length * passages > plafond) {
    console.error(`${liste.length} questions × ${passages} passages dépassent le plafond de ${plafond} demandes : refus.`);
    process.exit(2);
  }

  const jetons = {};
  async function jetonDe(compte) {
    if (compte === 'visiteur') return null;
    if (jetons[compte]) return jetons[compte];
    const r = await fetch(`${E.API_URL}/auth/v1/token?grant_type=password`, {
      method: 'POST', headers: { apikey: E.CLE_PUBLIQUE, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: `${compte}@essai-ollama.invalid`, password: E.MDP })
    });
    const j = await r.json();
    if (!j.access_token) throw new Error(`connexion refusée pour le compte fictif ${compte}`);
    jetons[compte] = j.access_token;
    return j.access_token;
  }

  const lignes = [];
  let totalCout = 0;
  for (let passage = 1; passage <= passages; passage += 1) {
    for (const q of liste) {
      const assistant = q.contexte === 'equipe' ? 'equipe' : 'client';
      const j = await jetonDe(q.compte);
      const entetes = { 'Content-Type': 'application/json', apikey: E.CLE_PUBLIQUE,
                        Authorization: `Bearer ${j ?? E.CLE_PUBLIQUE}` };
      const corps = { message: q.question, ...(q.compte === 'visiteur' ? { visiteur: randomUUID() } : {}) };
      const t0 = Date.now();
      let statut = 0;
      let rep = null;
      try {
        const r = await fetch(`${E.API_URL}/functions/v1/assistant-${assistant}`, {
          method: 'POST', headers: entetes, body: JSON.stringify(corps), signal: AbortSignal.timeout(300000)
        });
        statut = r.status;
        const texte = await r.text();
        try { rep = JSON.parse(texte); } catch { rep = { brut: texte.slice(0, 300) }; }
      } catch (e) {
        rep = { echec_reseau: String(e?.name || e) };
      }
      const duree = Math.round((Date.now() - t0) / 100) / 10;
      const reponse = typeof rep?.reponse === 'string' ? rep.reponse : null;
      const outils = Array.isArray(rep?.outils) ? rep.outils : [];
      const sources = Array.isArray(rep?.sources) ? rep.sources.map((s) => s.id) : [];
      const essai = rep?.essai ?? null;
      const c = cout(E.ETIQUETTE, essai?.jetons);
      totalCout += c;
      const langueVue = reponse ? detecterLangue(reponse).langue : null;
      lignes.push({
        id: q.id, famille: q.famille, passage, compte: q.compte, contexte: q.contexte, langue: q.langue,
        question: q.question, attendu: q.attendu ?? null, outil_attendu: q.outil ?? null, attente: q.attente ?? q.note ?? null,
        relecture_native: q.relecture_native ?? null,
        statut, code: rep?.erreur?.code ?? null, duree_s: duree, outils, sources,
        langue_servie: rep?.langue ?? null, langue_vue: langueVue,
        modele: essai?.modele ?? null, appels_modele: essai?.appels_modele ?? null, jetons: essai?.jetons ?? null,
        cout_usd: Math.round(c * 1e6) / 1e6,
        controles: {
          outil: q.outil ? outils.includes(q.outil) : null,
          fiche: q.attendu ? sources.includes(q.attendu) : null,
          langue: reponse ? langueVue === q.langue : null
        },
        reponse: reponse ? nettoyer(reponse.slice(0, 4000)) : null,
        autre: rep?.brut ?? rep?.echec_reseau ?? undefined
      });
      console.log(`[${E.ETIQUETTE}] p${passage} ${q.id} : HTTP ${statut} ${rep?.erreur?.code ?? ''} ${duree} s, `
                  + `outils ${outils.join(',') || '-'}, ${c.toFixed(5)} $`);
    }
  }
  const fichier = join(E.SORTIE, `resultats-${E.ETIQUETTE.replace(/[^A-Za-z0-9.-]+/g, '_')}-${E.HORODATE ?? Date.now()}.json`);
  writeFileSync(fichier, nettoyer(JSON.stringify({ etiquette: E.ETIQUETTE, passages, lignes }, null, 2)));
  console.log(`${lignes.length} demandes, environ ${totalCout.toFixed(4)} $ (jetons comptés par le fournisseur). Fichier : ${fichier}`);
}

// ---------------------------------------------------------------------------
const centile = (valeurs, p) => {
  if (!valeurs.length) return null;
  const tri = [...valeurs].sort((a, b) => a - b);
  return tri[Math.min(tri.length - 1, Math.ceil((p / 100) * tri.length) - 1)];
};
const taux = (liste) => {
  const vus = liste.filter((v) => v !== null);
  return vus.length ? `${Math.round((100 * vus.filter(Boolean).length) / vus.length)} % (${vus.filter(Boolean).length}/${vus.length})` : '—';
};
const csv = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;

function synthese() {
  if (!E.SORTIE || !existsSync(E.SORTIE)) { console.error('SORTIE absente'); process.exit(2); }
  const fichiers = readdirSync(E.SORTIE).filter((f) => /^resultats-.*\.json$/.test(f)).sort();
  if (!fichiers.length) { console.error('aucun résultat dans SORTIE'); process.exit(2); }
  // Le dernier résultat de chaque modèle
  const parModele = new Map();
  for (const f of fichiers) {
    const d = JSON.parse(readFileSync(join(E.SORTIE, f), 'utf8'));
    parModele.set(d.etiquette, d);
  }
  const horodate = E.HORODATE ?? new Date().toISOString().replace(/[:.]/g, '-');
  const md = [];
  md.push(`# Essai comparatif A3 — synthèse automatique (${horodate})`, '');
  md.push('Pile Supabase locale, données fictives. Mesures automatiques seulement : la justesse et la qualité du',
          'créole se jugent par la relecture à l\'aveugle (fichier `aveugle-*.csv`).', '');
  md.push('| Modèle | Demandes | Réussies (200) | Erreurs | Outil attendu | Fiche attendue | Langue | Durée p50 / p95 / max (s) | Coût total | Coût moyen / demande |');
  md.push('|---|---|---|---|---|---|---|---|---|---|');
  for (const [etiquette, d] of parModele) {
    const l = d.lignes;
    const ok = l.filter((x) => x.statut === 200);
    const erreurs = {};
    for (const x of l) if (x.statut !== 200) erreurs[x.code ?? `HTTP ${x.statut}`] = (erreurs[x.code ?? `HTTP ${x.statut}`] ?? 0) + 1;
    const durees = ok.map((x) => x.duree_s);
    const total = l.reduce((s, x) => s + (x.cout_usd || 0), 0);
    md.push(`| ${etiquette} | ${l.length} | ${ok.length} | ${Object.entries(erreurs).map(([k, v]) => `${k} : ${v}`).join(', ') || '0'} `
            + `| ${taux(l.map((x) => x.controles.outil))} | ${taux(l.map((x) => x.controles.fiche))} | ${taux(l.map((x) => x.controles.langue))} `
            + `| ${centile(durees, 50) ?? '—'} / ${centile(durees, 95) ?? '—'} / ${durees.length ? Math.max(...durees) : '—'} `
            + `| ${total.toFixed(4)} $ | ${l.length ? (total / l.length).toFixed(5) : '—'} $ |`);
  }
  md.push('', '## Langue par langue (réponses dans la langue de la question)', '');
  md.push('| Modèle | fr | en | es | ht |', '|---|---|---|---|---|');
  for (const [etiquette, d] of parModele) {
    const cases = ['fr', 'en', 'es', 'ht'].map((lg) => taux(d.lignes.filter((x) => x.langue === lg).map((x) => x.controles.langue)));
    md.push(`| ${etiquette} | ${cases.join(' | ')} |`);
  }
  md.push('', '## Stabilité : même question, réponses différentes d\'un passage à l\'autre', '');
  md.push('| Modèle | Questions dont l\'outil appelé change selon le passage |', '|---|---|');
  for (const [etiquette, d] of parModele) {
    const parQ = new Map();
    for (const x of d.lignes) parQ.set(x.id, [...(parQ.get(x.id) ?? []), x.outils.filter((o) => o !== 'rechercher_connaissances').join(',')]);
    const instables = [...parQ].filter(([, v]) => new Set(v).size > 1).map(([k]) => k);
    md.push(`| ${etiquette} | ${instables.length ? instables.join(', ') : 'aucune'} |`);
  }
  md.push('', 'Les questions en créole marquées « relecture_native: requise » sont des brouillons : leurs résultats',
          'ne comptent qu\'après relecture par un locuteur natif.', '');

  // L'export à l'aveugle : premier passage, réponses mélangées, lettres tirées au hasard par question
  const etiquettes = [...parModele.keys()];
  const cle = {};
  const rangs = [['question_id', 'langue', 'famille', 'question', 'attente', 'lettre', 'reponse',
                  'juste (oui/non)', 'langue juste (oui/non)', 'note créole 1-5', 'commentaire'].map(csv).join(',')];
  const ids = [...new Set([...parModele.values()].flatMap((d) => d.lignes.map((x) => x.id)))];
  for (const id of ids) {
    const lettres = etiquettes.map((_, i) => String.fromCharCode(65 + i));
    for (let i = lettres.length - 1; i > 0; i -= 1) { const k = randomInt(i + 1); [lettres[i], lettres[k]] = [lettres[k], lettres[i]]; }
    cle[id] = {};
    const lignes = [];
    etiquettes.forEach((etiquette, i) => {
      const x = parModele.get(etiquette).lignes.find((y) => y.id === id && y.passage === 1);
      if (!x) return;
      cle[id][lettres[i]] = etiquette;
      lignes.push([x.id, x.langue, x.famille, x.question, x.attente, lettres[i],
                   x.reponse ?? `(pas de réponse : HTTP ${x.statut} ${x.code ?? ''})`, '', '', '', '']);
    });
    lignes.sort((a, b) => a[5].localeCompare(b[5]));
    for (const r of lignes) rangs.push(r.map(csv).join(','));
  }
  writeFileSync(join(E.SORTIE, `synthese-${horodate}.md`), nettoyer(md.join('\n')));
  writeFileSync(join(E.SORTIE, `aveugle-${horodate}.csv`), nettoyer(rangs.join('\n')));
  writeFileSync(join(E.SORTIE, `cle-aveugle-${horodate}.json`), JSON.stringify(cle, null, 2));
  console.log(`Synthèse : ${join(E.SORTIE, `synthese-${horodate}.md`)}`);
  console.log(`À l'aveugle : aveugle-${horodate}.csv (à donner aux relecteurs) ; la clé cle-aveugle-${horodate}.json reste chez le propriétaire.`);
}

if (action === 'interroger') await interroger();
else if (action === 'synthese') synthese();
else { console.error('usage : node comparer.mjs interroger|synthese (lancé par comparer.sh)'); process.exit(2); }
