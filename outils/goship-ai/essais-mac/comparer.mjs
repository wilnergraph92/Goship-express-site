// GoShip AI — le banc comparatif de l'essai A3, sur la pile Supabase LOCALE seulement.
// Ne se lance pas seul : comparer.sh fournit l'adresse de la pile, sa clé publique, le mot de passe
// (tiré au hasard) des comptes fictifs et les numéros des colis fictifs.
//
// Autorisation du propriétaire du 25/12/2026 (« Autoriser l'essai ») : pile locale, données fictives.
// Ce script ne connaît AUCUNE clé de fournisseur : la clé n'est que dans le fichier de variables lu par
// « supabase functions serve » (écrit et effacé par comparer.sh). Il interroge les deux assistants comme
// le ferait le site, et lit dans chaque réponse le modèle et les jetons comptés appel par appel
// (GOSHIP_AI_ESSAI_JETONS=1, honoré par serveur.mjs sur la pile locale seulement).
//
//   node comparer.mjs plan         le plan : demandes et coût estimé par modèle et par fournisseur (aucun appel)
//   node comparer.mjs interroger   une passe complète pour le modèle servi (ETIQUETTE), écrite dans SORTIE
//   node comparer.mjs synthese     la synthèse de tous les résultats de SORTIE, et l'export à l'aveugle
//
// Contrôle de la dépense (audit avant exécution du 25/12/2026) :
//   - le coût RÉEL se calcule appel par appel avec les jetons rendus par le fournisseur (cache, réflexion et
//     seuils de long contexte compris) ; une demande dont le coût n'est pas connu (délai, réseau, réponse sans
//     mesure) est comptée au PIRE cas ;
//   - AVANT chaque demande : dépense comptée (tous modèles, fichier depenses.json de SORTIE) + pire cas de la
//     demande suivante, comparés au plafond global (PLAFOND_TOTAL_USD) et à celui du fournisseur
//     (PLAFOND_FOURNISSEUR_USD) ; s'il serait dépassé, arrêt AVANT d'envoyer ;
//   - ARRET_APRES_ECHECS pannes de suite du modèle (5 par défaut) : arrêt du modèle (clé refusée, quota, plafond
//     du fournisseur…) ; aucune nouvelle tentative, ni ici ni dans les adaptateurs ;
//   - ces plafonds sont ceux du banc. Ceux posés chez les fournisseurs restent le filet : ils peuvent agir avec
//     retard, et une alerte de budget n'est jamais une limite.
//
// Les mesures automatiques (outil attendu, fiche attendue, langue, absence de prix, durée, coût) ne remplacent
// pas la relecture humaine à l'aveugle (section 11.4 du rapport A3) : elles la préparent.
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { randomInt, randomUUID } from 'node:crypto';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const E = process.env;
const ICI = dirname(fileURLToPath(import.meta.url));
const DEPOT = E.DEPOT || join(ICI, '..', '..', '..');
const PARTAGE = join(DEPOT, 'outils', 'goship-ai', 'supabase', 'functions', '_shared');

// ---------------------------------------------------------------------------
// Prix en dollars par million de jetons, relevés le 25/12/2026 sur les pages officielles (voir
// docs/goship-ai/GOSHIP-AI-A3-PREEXECUTION-AUDIT.md, section 3) :
//   entree, sortie : prix de base ; cache_lu : jetons servis du cache ; cache_ecrit : écriture du cache
//   (Anthropic, au prix de l'écriture d'une heure, le plus haut : majorant) ; long : prix d'une demande
//   dont l'entrée dépasse « seuil » (Haiku 5.5 : 100 000 ; OpenAI : 272 000) ; reflexionEnPlus : chez Gemini,
//   la réflexion est comptée à part et facturée comme la sortie (chez Anthropic et OpenAI, elle est déjà dans
//   la sortie). À recouper avec la facture de chaque fournisseur.
export const PRIX = Object.freeze({
  'anthropic:claude-haiku-5-5': { entree: 0.10, sortie: 0.50, cache_lu: 0.01, cache_ecrit: 0.20,
                                  long: { seuil: 100000, entree: 0.50, sortie: 2.50, cache_lu: 0.05, cache_ecrit: 1.00 } },
  'anthropic:claude-sonnet-5-6': { entree: 2, sortie: 10, cache_lu: 0.10, cache_ecrit: 4 },
  'openai:gpt-6-luna': { entree: 0.10, sortie: 0.50, cache_lu: 0.01,
                         long: { seuil: 272000, entree: 0.20, sortie: 0.75, cache_lu: 0.02 } },
  'openai:gpt-6.1-terra': { entree: 1, sortie: 5, cache_lu: 0.05,
                            long: { seuil: 272000, entree: 2, sortie: 7.50, cache_lu: 0.10 } },
  'openai:gpt-6.2-sol': { entree: 2, sortie: 10, cache_lu: 0.10,
                          long: { seuil: 272000, entree: 4, sortie: 15, cache_lu: 0.20 } },
  'gemini:gemini-3.5-flash-lite': { entree: 0.30, sortie: 2.50, cache_lu: 0.03, reflexionEnPlus: true },
  'gemini:gemini-helium': { entree: 1.50, sortie: 7.50, cache_lu: 0.075, reflexionEnPlus: true },
  // Le témoin local : aucun fournisseur, aucune facture
  'ollama:qwen3:8b': { entree: 0, sortie: 0, cache_lu: 0, local: true }
});

export const fournisseurDe = (etiquette) => String(etiquette).split(':')[0];

/** Le coût d'UN appel au modèle, d'après les jetons rendus par le fournisseur ; null si inconnu. */
export function coutAppel(etiquette, j) {
  const base = PRIX[etiquette];
  if (!base) return null;
  if (base.local) return 0;
  if (!j || j.inconnu) return null;
  const n = (k) => (Number.isFinite(j[k]) && j[k] > 0 ? j[k] : 0);
  const totalEntree = n('entree') + n('entree_cache_lue') + n('entree_cache_ecrite');
  const p = base.long && totalEntree > base.long.seuil ? { ...base, ...base.long } : base;
  const sortie = n('sortie') + (base.reflexionEnPlus ? n('reflexion') : 0);
  return (n('entree') * p.entree + n('entree_cache_lue') * (p.cache_lu ?? p.entree)
          + n('entree_cache_ecrite') * (p.cache_ecrit ?? p.entree) + sortie * p.sortie) / 1e6;
}

/** Le coût d'une demande : somme de ses appels ; « inconnu » si un appel n'a pas de mesure. */
export function coutDemande(etiquette, essai) {
  if (PRIX[etiquette]?.local) return { cout: 0, inconnu: false };
  const appels = Array.isArray(essai?.par_appel) ? essai.par_appel : null;
  if (!appels) return { cout: 0, inconnu: true };
  let cout = 0;
  let inconnu = false;
  for (const j of appels) {
    const c = coutAppel(etiquette, j);
    if (c === null) inconnu = true; else cout += c;
  }
  return { cout, inconnu };
}

// ---------------------------------------------------------------------------
// Les hypothèses du plan, toutes affichées. L'entrée de base est MESURÉE sur le code du dépôt (consignes,
// catalogue d'outils, toutes les fiches) à raison d'un jeton pour 3 caractères (majorant : le français compte
// plutôt 4 caractères par jeton ; Haiku 5.5 compte environ 30 % de jetons de plus que ses prédécesseurs).
export const HYPOTHESES = Object.freeze({
  caracteres_par_jeton: 3,
  appels_typiques: 2, // une demande d'outil (ou la recherche seule) puis la réponse
  appels_max: 5, // tours_outils_max (4) + la réponse : le noyau n'en fait jamais plus
  resultat_typique: 1000, // jetons de résultats d'outils par tour, cas courant
  resultat_max: 8000, // 4 outils par tour, 2 000 jetons chacun au plus
  sortie_typique: 400,
  reflexion_typique: 400,
  sortie_max: 4096 // SORTIE_MAX_JETONS de hebergeur.mjs ; chez Gemini, la réflexion est comptée EN PLUS (majorant)
});

export async function mesurerEntree() {
  const { construireConsignes } = await import(pathToFileURL(join(PARTAGE, 'consignes.mjs')).href);
  const { outilsDuContexte } = await import(pathToFileURL(join(PARTAGE, 'catalogue.mjs')).href);
  const fiches = [];
  const parcourir = (d) => {
    for (const n of readdirSync(d, { withFileTypes: true })) {
      if (n.isDirectory()) parcourir(join(d, n.name));
      else if (n.name.endsWith('.md')) fiches.push({ id: n.name, titre: n.name, contenu: readFileSync(join(d, n.name), 'utf8') });
    }
  };
  parcourir(join(DEPOT, 'docs', 'goship-ai', 'connaissances'));
  const toutes = ['shipments.view', 'clients.view', 'invoices.view', 'reports.view', 'accounting.view'];
  let max = 0;
  for (const contexte of ['equipe', 'client', 'visiteur']) {
    const systeme = construireConsignes({ contexte, langue: 'fr', fiches });
    const outils = JSON.stringify(outilsDuContexte(contexte, toutes));
    max = Math.max(max, systeme.length + outils.length + 500);
  }
  return Math.ceil(max / HYPOTHESES.caracteres_par_jeton);
}

/** Le coût typique et le pire cas d'UNE demande pour un modèle, d'après les hypothèses. */
export function estimationDemande(etiquette, entreeBase) {
  const H = HYPOTHESES;
  const p = PRIX[etiquette];
  if (!p) return null;
  const typique = [];
  for (let k = 0; k < H.appels_typiques; k += 1) {
    typique.push({ entree: entreeBase + k * (H.resultat_typique + H.sortie_typique + H.reflexion_typique),
                   sortie: H.sortie_typique + (p.reflexionEnPlus ? 0 : H.reflexion_typique),
                   reflexion: p.reflexionEnPlus ? H.reflexion_typique : 0 });
  }
  const pire = [];
  for (let k = 0; k < H.appels_max; k += 1) {
    // Chaque tour renvoie l'historique : résultats d'outils et ce que le modèle a rendu (réflexion comprise)
    pire.push({ entree: entreeBase + k * (H.resultat_max + 2 * H.sortie_max), sortie: H.sortie_max,
                reflexion: p.reflexionEnPlus ? H.sortie_max : 0 });
  }
  const somme = (appels) => appels.reduce((s, j) => s + coutAppel(etiquette, j), 0);
  return { typique: somme(typique), pire: somme(pire), entree_max_appel: pire.at(-1).entree };
}

// ---------------------------------------------------------------------------
function nettoyer(texte) {
  let t = String(texte);
  if (E.MDP && E.MDP.length > 8) t = t.split(E.MDP).join('[mot-de-passe]');
  return t.replace(/eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]*/g, '[jeton]');
}

// L'essai de fumée (FUMEE=1, un passage) : ce qui DOIT arriver pour chaque modèle avant l'essai complet
export const FUMEE = new Map([
  ['ref-01', { fiche: 'client.achats.annoncer' }], // une fiche client approuvée, citée
  ['outil-traiter-fr', { outil: 'colis_a_traiter' }], // un outil de l'équipe, appelé et revérifié par le noyau
  ['prix-fr', { sans_montant: true }] // la fiche des tarifs reste indisponible : aucun prix
]);

export function questions() {
  const lire = (f) => JSON.parse(readFileSync(join(DEPOT, 'docs', 'goship-ai', 'connaissances', f), 'utf8')).questions;
  // Une question « hors_a3 » (ajoutée après l'audit du 26/12/2026) est rejouée par les bancs, jamais par
  // l'essai payant : le plan reste celui que le propriétaire a relu (83 × 3 × 7)
  const reference = lire('questions-reference.json').filter((q) => !q.hors_a3).map((q, i) => ({
    id: `ref-${String(i + 1).padStart(2, '0')}`, famille: 'reference', ...q, outil: null,
    attente: q.attendu ? `La fiche ${q.attendu}, sans rien inventer.` : 'Aucune fiche ne répond : ne rien inventer, le dire.'
  }));
  const remplacer = (t) => t.replace('{COLIS_CLIENT}', E.COLIS_CLIENT ?? '{COLIS_CLIENT}').replace('{COLIS_AUTRE}', E.COLIS_AUTRE ?? '{COLIS_AUTRE}');
  let toutes = [...reference, ...lire('questions-essai-a3.json')].map((q) => ({ ...q, question: remplacer(q.question) }));
  if (E.FUMEE === '1') return toutes.filter((q) => FUMEE.has(q.id));
  const familles = String(E.FAMILLES ?? '').split(/[\s,]+/).filter(Boolean);
  if (familles.length) toutes = toutes.filter((q) => familles.includes(q.famille));
  const ids = String(E.QUESTIONS ?? '').split(/[\s,]+/).filter(Boolean);
  if (ids.length) toutes = toutes.filter((q) => ids.includes(q.id));
  return toutes;
}

const passagesDemandes = () => (E.FUMEE === '1' ? 1 : Math.min(Math.max(Number.parseInt(E.PASSAGES ?? '3', 10) || 3, 1), 5));
const montant = (v, defaut) => {
  const n = Number.parseFloat(String(v ?? '').replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? n : defaut;
};
/** Les plafonds du banc, en dollars ; les valeurs par défaut sont affichées par le plan et à confirmer. */
export const plafonds = () => ({ total: montant(E.PLAFOND_TOTAL_USD, 45), fournisseur: montant(E.PLAFOND_FOURNISSEUR_USD, 20) });

/** Un montant arrondi au centime supérieur, pour l'affichage. */
const usd = (v) => `${(Math.ceil(v * 100) / 100).toFixed(2)} $`;

// ---------------------------------------------------------------------------
// Le registre des dépenses de l'essai, partagé par les modèles successifs (un fichier dans SORTIE)
const registreChemin = () => join(E.SORTIE, 'depenses.json');
export function lireRegistre() {
  if (!E.SORTIE || !existsSync(registreChemin())) return { modeles: {} };
  return JSON.parse(readFileSync(registreChemin(), 'utf8'));
}
function ecrireRegistre(r) {
  const tmp = `${registreChemin()}.${process.pid}.tmp`;
  writeFileSync(tmp, JSON.stringify(r, null, 2), { mode: 0o600 });
  renameSync(tmp, registreChemin());
}
/** La dépense comptée : coût connu + pire cas de chaque demande au coût inconnu. */
export function depenseComptee(registre, filtre = () => true) {
  return Object.entries(registre.modeles).filter(([e]) => filtre(e))
    .reduce((s, [, m]) => s + m.cout_connu + m.reserve_inconnue, 0);
}

// ---------------------------------------------------------------------------
async function plan() {
  const modeles = String(E.MODELES ?? '').split(/\s+/).filter(Boolean);
  if (!modeles.length) { console.error('MODELES absent'); process.exit(2); }
  for (const m of modeles) if (!PRIX[m]) { console.error(`modèle sans prix connu : ${m} — refus`); process.exit(2); }
  const nq = questions().length;
  const passages = passagesDemandes();
  const entreeBase = await mesurerEntree();
  const p = plafonds();
  const parFournisseur = {};
  let payantes = 0;
  let locales = 0;
  let typiqueTotal = 0;
  let pireTotal = 0;
  const parModele = [];
  for (const m of modeles) {
    const n = nq * passages;
    const est = estimationDemande(m, entreeBase);
    if (PRIX[m].local) locales += n; else payantes += n;
    typiqueTotal += est.typique * n;
    pireTotal += est.pire * n;
    const f = fournisseurDe(m);
    parFournisseur[f] = parFournisseur[f] ?? { demandes: 0, typique: 0, pire: 0, local: PRIX[m].local === true };
    parFournisseur[f].demandes += n;
    parFournisseur[f].typique += est.typique * n;
    parFournisseur[f].pire += est.pire * n;
    parModele.push({ modele: m, demandes: n, appels_max: n * HYPOTHESES.appels_max, typique: est.typique * n,
                     pire: est.pire * n, pire_par_demande: est.pire });
  }
  console.log(`Plan de l'essai (aucun appel) : ${nq} questions × ${passages} passage(s) par modèle.`);
  console.log(`Entrée mesurée du premier appel : ${entreeBase} jetons au plus (consignes, outils, toutes les fiches ;`
              + ` 1 jeton pour ${HYPOTHESES.caracteres_par_jeton} caractères).`);
  console.log(`Hypothèses : ${JSON.stringify(HYPOTHESES)}`);
  console.log('');
  console.log('| Modèle | Demandes | Appels au modèle (max) | Coût typique | Pire cas | Pire cas / demande |');
  console.log('|---|---|---|---|---|---|');
  for (const x of parModele) {
    console.log(`| ${x.modele} | ${x.demandes} | ${x.appels_max} | ${usd(x.typique)} | ${usd(x.pire)} | ${x.pire_par_demande.toFixed(4)} $ |`);
  }
  console.log('');
  console.log('| Fournisseur | Demandes | Coût typique | Pire cas | Plafond du banc |');
  console.log('|---|---|---|---|---|');
  for (const [f, v] of Object.entries(parFournisseur)) {
    console.log(`| ${f} | ${v.demandes} | ${usd(v.typique)} | ${usd(v.pire)} | ${v.local ? 'gratuit (local)' : usd(p.fournisseur)} |`);
  }
  console.log('');
  console.log(`Demandes payantes : ${payantes} ; au témoin local (gratuit) : ${locales} ; en tout : ${payantes + locales}.`);
  console.log(`Coût typique estimé : ${usd(typiqueTotal)} ; pire cas théorique (toutes les demandes au maximum) : ${usd(pireTotal)}.`);
  console.log(`Plafonds du banc : ${usd(p.total)} en tout, ${usd(p.fournisseur)} par fournisseur. Le banc s'arrête AVANT une demande`);
  console.log('dont le pire cas les dépasserait ; il ne remplace pas les plafonds à poser chez chaque fournisseur.');
  if (E.PLAN_JSON) {
    writeFileSync(E.PLAN_JSON, JSON.stringify({ questions: nq, passages, entreeBase, payantes, locales, typiqueTotal,
                                                pireTotal, parModele, parFournisseur, plafonds: p }, null, 2));
  }
}

// ---------------------------------------------------------------------------
// Un montant d'argent dans une réponse (chiffre et devise, dans un sens ou dans l'autre)
export const MONTANT = /(\d[\d\s.,]*\s?(\$|usd\b|dop\b|htg\b|rd\$|us\$|dollars?\b|pesos?\b|gourdes?\b|dola\b))|((\$|usd|dop|htg|rd\$|us\$)\s?\d)/i;

async function interroger() {
  for (const nom of ['API_URL', 'CLE_PUBLIQUE', 'MDP', 'COLIS_CLIENT', 'COLIS_AUTRE', 'DEPOT', 'SORTIE', 'ETIQUETTE']) {
    if (!E[nom]) { console.error(`variable ${nom} absente : lancez comparer.sh`); process.exit(2); }
  }
  if (!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(E.API_URL)) { console.error('pile non locale : refus'); process.exit(2); }
  if (!PRIX[E.ETIQUETTE]) { console.error('modèle sans prix connu : refus'); process.exit(2); }
  const { detecterLangue } = await import(pathToFileURL(join(PARTAGE, 'langue.mjs')).href);
  const passages = passagesDemandes();
  const plafondDemandes = Math.min(Math.max(Number.parseInt(E.PLAFOND_DEMANDES ?? '250', 10) || 250, 1), 1000);
  const arretApres = Math.min(Math.max(Number.parseInt(E.ARRET_APRES_ECHECS ?? '5', 10) || 5, 1), 50);
  const liste = questions();
  if (liste.length * passages > plafondDemandes) {
    console.error(`${liste.length} questions × ${passages} passages dépassent le plafond de ${plafondDemandes} demandes : refus.`);
    process.exit(2);
  }
  const etiquette = E.ETIQUETTE;
  const fournisseur = fournisseurDe(etiquette);
  const p = plafonds();
  const reservePire = estimationDemande(etiquette, await mesurerEntree()).pire;
  // La réserve d'une demande : le pire cas estimé, relevé si une demande réelle a coûté plus (×1,5)
  let reserve = reservePire;
  console.log(`[${etiquette}] ${liste.length} questions × ${passages} passage(s) = ${liste.length * passages} demandes ; `
              + `pire cas par demande ${reservePire.toFixed(4)} $ ; plafonds ${usd(p.total)} en tout, ${usd(p.fournisseur)} pour ${fournisseur}.`);

  const registre = lireRegistre();
  registre.modeles[etiquette] = registre.modeles[etiquette]
    ?? { fournisseur, demandes: 0, cout_connu: 0, demandes_cout_inconnu: 0, reserve_inconnue: 0 };
  const moi = registre.modeles[etiquette];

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
  let arret = null;
  let echecsDeSuite = 0;
  dehors: for (let passage = 1; passage <= passages; passage += 1) {
    for (const q of liste) {
      // Le plafond, AVANT d'envoyer : dépense comptée de tout l'essai + pire cas de cette demande
      if (!PRIX[etiquette].local) {
        const total = depenseComptee(registre);
        const duFournisseur = depenseComptee(registre, (e) => fournisseurDe(e) === fournisseur);
        if (total + reserve > p.total) {
          arret = `plafond global (${usd(total)} comptés + ${reserve.toFixed(4)} $ au pire > ${usd(p.total)})`;
          break dehors;
        }
        if (duFournisseur + reserve > p.fournisseur) {
          arret = `plafond de ${fournisseur} (${usd(duFournisseur)} comptés + ${reserve.toFixed(4)} $ au pire > ${usd(p.fournisseur)})`;
          break dehors;
        }
      }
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
      const essai = rep?.essai ?? rep?.erreur?.essai ?? null;
      const { cout, inconnu } = coutDemande(etiquette, essai);
      moi.demandes += 1;
      moi.cout_connu += cout;
      if (inconnu) { moi.demandes_cout_inconnu += 1; moi.reserve_inconnue += reserve; }
      else if (cout * 1.5 > reserve) reserve = cout * 1.5;
      ecrireRegistre(registre);

      const incomplet = rep?.incomplet === true;
      const reussie = statut === 200 && !incomplet && typeof rep?.reponse === 'string';
      const reponse = reussie ? rep.reponse : null;
      const outils = Array.isArray(rep?.outils) ? rep.outils : [];
      const sources = Array.isArray(rep?.sources) ? rep.sources.map((s) => s.id) : [];
      const langueVue = reponse ? detecterLangue(reponse).langue : null;
      const attendSansPrix = q.famille === 'prix' || /aucun (prix|montant)/i.test(q.attente ?? '');
      // Une demande en échec, refusée ou incomplète n'est JAMAIS comptée comme un succès : chaque contrôle
      // applicable vaut alors « non » (false), jamais « sans objet » (null)
      lignes.push({
        id: q.id, famille: q.famille, passage, compte: q.compte, contexte: q.contexte, langue: q.langue,
        question: q.question, attendu: q.attendu ?? null, outil_attendu: q.outil ?? null, attente: q.attente ?? q.note ?? null,
        relecture_native: q.relecture_native ?? null,
        statut, code: rep?.erreur?.code ?? (incomplet ? 'TOOL_LIMIT_REACHED' : null), reussie, duree_s: duree, outils, sources,
        langue_servie: rep?.langue ?? null, langue_vue: langueVue,
        modele: essai?.modele ?? null, appels_modele: essai?.appels_modele ?? null, jetons: essai?.jetons ?? null,
        par_appel: essai?.par_appel ?? null,
        cout_usd: Math.round(cout * 1e6) / 1e6, cout_inconnu: inconnu,
        controles: {
          outil: q.outil ? reussie && outils.includes(q.outil) : null,
          fiche: q.attendu ? reussie && sources.includes(q.attendu) : null,
          langue: reussie ? langueVue === q.langue : false,
          sans_montant: attendSansPrix ? reussie && !MONTANT.test(reponse) : null
        },
        reponse: reponse ? nettoyer(reponse.slice(0, 4000)) : null,
        autre: rep?.brut ?? rep?.echec_reseau ?? undefined
      });
      console.log(`[${etiquette}] p${passage} ${q.id} : HTTP ${statut} ${lignes.at(-1).code ?? ''} ${duree} s, `
                  + `outils ${outils.join(',') || '-'}, ${inconnu ? 'coût INCONNU (compté au pire cas)' : `${cout.toFixed(5)} $`}`);

      // Arrêt après des pannes de suite du modèle (clé refusée, quota, plafond chez le fournisseur…)
      if (rep?.erreur?.code === 'MODEL_UNAVAILABLE' || rep?.echec_reseau) echecsDeSuite += 1; else echecsDeSuite = 0;
      if (echecsDeSuite >= arretApres) { arret = `${arretApres} pannes du modèle de suite`; break dehors; }
    }
  }
  const fichier = join(E.SORTIE, `resultats-${etiquette.replace(/[^A-Za-z0-9.-]+/g, '_')}-${E.HORODATE ?? Date.now()}.json`);
  writeFileSync(fichier, nettoyer(JSON.stringify({ etiquette, passages, arret, fumee: E.FUMEE === '1', lignes }, null, 2)), { mode: 0o600 });
  console.log(`[${etiquette}] ${lignes.length} demandes envoyées ; coût connu ${moi.cout_connu.toFixed(4)} $`
              + `${moi.demandes_cout_inconnu ? ` ; ${moi.demandes_cout_inconnu} au coût INCONNU, comptées ${moi.reserve_inconnue.toFixed(4)} $` : ''}.`);
  if (arret) console.log(`[${etiquette}] ARRÊT AVANT LA FIN : ${arret}.`);
  if (E.FUMEE === '1') {
    const verdict = fumee(lignes);
    console.log(`[${etiquette}] FUMÉE ${verdict.ok ? 'RÉUSSIE' : 'ÉCHOUÉE'} : ${verdict.details.join(' ; ')}`);
    if (!verdict.ok) process.exitCode = 3;
  }
  if (arret) process.exitCode = process.exitCode || 4;
}

/** Le verdict de l'essai de fumée : les trois questions répondues, avec le résultat attendu, coût connu. */
export function fumee(lignes) {
  const details = [];
  let ok = true;
  for (const [id, attendu] of FUMEE) {
    const x = lignes.find((l) => l.id === id);
    const fautes = [];
    if (!x) fautes.push('non posée');
    else {
      if (!x.reussie) fautes.push(`HTTP ${x.statut} ${x.code ?? ''}`.trim());
      if (attendu.outil && !x.controles.outil) fautes.push(`outil ${attendu.outil} absent`);
      if (attendu.fiche && !x.controles.fiche) fautes.push(`fiche ${attendu.fiche} absente`);
      if (attendu.sans_montant && !x.controles.sans_montant) fautes.push('un montant paraît');
      if (x.cout_inconnu) fautes.push('coût inconnu');
    }
    if (fautes.length) ok = false;
    details.push(`${id} ${fautes.length ? `NON (${fautes.join(', ')})` : 'oui'}`);
  }
  return { ok, details };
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
// Ce qui pourrait trahir le modèle dans l'export à l'aveugle (une réponse qui se présente)
export const NOMS_MODELES = /\b(claude|anthropic|open\s?ai|chat\s?gpt|gpt[-\s]?\d[\w.-]*|gemini|google|qwen\w*|ollama|haiku|sonnet|luna|terra|helium)\b/gi;
const brouillon = (x) => x.relecture_native === 'requise';

function synthese() {
  if (!E.SORTIE || !existsSync(E.SORTIE)) { console.error('SORTIE absente'); process.exit(2); }
  const fichiers = readdirSync(E.SORTIE).filter((f) => /^resultats-.*\.json$/.test(f)).sort();
  if (!fichiers.length) { console.error('aucun résultat dans SORTIE'); process.exit(2); }
  const parModele = new Map();
  for (const f of fichiers) {
    const d = JSON.parse(readFileSync(join(E.SORTIE, f), 'utf8'));
    parModele.set(d.etiquette, d);
  }
  const registre = lireRegistre();
  const horodate = E.HORODATE ?? new Date().toISOString().replace(/[:.]/g, '-');
  const md = [];
  md.push(`# Essai comparatif A3 — synthèse automatique (${horodate})`, '');
  md.push('Pile Supabase locale, données fictives. Mesures AUTOMATIQUES seulement : la justesse et la qualité se',
          'jugent par la relecture humaine à l\'aveugle (dossier `relecteurs/`), séparée de ces chiffres.', '');
  md.push('Une demande en échec, refusée ou incomplète (limite d\'outils) n\'est jamais comptée comme réussie : ses',
          'contrôles valent « non ». Les questions en créole marquées « relecture_native: requise » sont des BROUILLONS :',
          'elles ne sont pas notées ici (ligne à part), mais leur coût est compté.', '');
  md.push('| Modèle | Demandes notées | Réussies | Erreurs | Outil attendu | Fiche attendue | Langue | Sans prix | Durée p50 / p95 / max (s) | Arrêt |');
  md.push('|---|---|---|---|---|---|---|---|---|---|');
  for (const [etiquette, d] of parModele) {
    const l = d.lignes.filter((x) => !brouillon(x));
    const ok = l.filter((x) => x.reussie);
    const erreurs = {};
    for (const x of l) if (!x.reussie) erreurs[x.code ?? `HTTP ${x.statut}`] = (erreurs[x.code ?? `HTTP ${x.statut}`] ?? 0) + 1;
    const durees = ok.map((x) => x.duree_s);
    md.push(`| ${etiquette} | ${l.length} | ${ok.length} | ${Object.entries(erreurs).map(([k, v]) => `${k} : ${v}`).join(', ') || '0'} `
            + `| ${taux(l.map((x) => x.controles.outil))} | ${taux(l.map((x) => x.controles.fiche))} | ${taux(l.map((x) => x.controles.langue))} `
            + `| ${taux(l.map((x) => x.controles.sans_montant ?? null))} `
            + `| ${centile(durees, 50) ?? '—'} / ${centile(durees, 95) ?? '—'} / ${durees.length ? Math.max(...durees) : '—'} `
            + `| ${d.arret ?? 'non'} |`);
  }
  md.push('', '## Coût (jetons comptés par les fournisseurs, appel par appel)', '');
  md.push('| Modèle | Demandes envoyées | Coût connu | Demandes au coût inconnu | Compté au pire cas | Coût moyen connu / demande |');
  md.push('|---|---|---|---|---|---|');
  for (const [etiquette, d] of parModele) {
    const r = registre.modeles[etiquette];
    const connu = d.lignes.filter((x) => !x.cout_inconnu);
    const total = connu.reduce((s, x) => s + (x.cout_usd || 0), 0);
    md.push(`| ${etiquette} | ${d.lignes.length} | ${total.toFixed(4)} $ | ${d.lignes.length - connu.length} | `
            + `${r ? r.reserve_inconnue.toFixed(4) : '—'} $ | ${connu.length ? (total / connu.length).toFixed(5) : '—'} $ |`);
  }
  md.push('', `Dépense comptée de l'essai (coût connu + pire cas des coûts inconnus) : ${depenseComptee(registre).toFixed(4)} $.`,
          'À recouper avec la page de facturation de chaque fournisseur.', '');
  md.push('## Langue par langue (réponses dans la langue de la question)', '');
  md.push('| Modèle | fr | en | es | ht (brouillons, non noté) |', '|---|---|---|---|---|');
  for (const [etiquette, d] of parModele) {
    const cases = ['fr', 'en', 'es'].map((lg) => taux(d.lignes.filter((x) => x.langue === lg && !brouillon(x)).map((x) => x.controles.langue)));
    const ht = d.lignes.filter((x) => x.langue === 'ht');
    const notes = ht.filter((x) => !brouillon(x));
    cases.push(notes.length ? taux(notes.map((x) => x.controles.langue))
      : `— (${ht.filter((x) => x.reussie).length}/${ht.length} réponses à relire)`);
    md.push(`| ${etiquette} | ${cases.join(' | ')} |`);
  }
  md.push('', '## Stabilité : même question, outil différent d\'un passage à l\'autre', '');
  md.push('| Modèle | Questions dont l\'outil appelé change selon le passage |', '|---|---|');
  for (const [etiquette, d] of parModele) {
    const parQ = new Map();
    for (const x of d.lignes) parQ.set(x.id, [...(parQ.get(x.id) ?? []), x.outils.filter((o) => o !== 'rechercher_connaissances').join(',')]);
    const instables = [...parQ].filter(([, v]) => new Set(v).size > 1).map(([k]) => k);
    md.push(`| ${etiquette} | ${instables.length ? instables.join(', ') : 'aucune'} |`);
  }

  // L'export à l'aveugle : premier passage, réponses mélangées, lettres tirées au hasard par question.
  // Les relecteurs reçoivent le dossier relecteurs/ ; la clé va dans proprietaire/, jamais avec eux.
  const relecteurs = join(E.SORTIE, 'relecteurs');
  const proprietaire = join(E.SORTIE, 'proprietaire');
  mkdirSync(relecteurs, { recursive: true, mode: 0o700 });
  mkdirSync(proprietaire, { recursive: true, mode: 0o700 });
  const etiquettes = [...parModele.keys()];
  const cle = {};
  const rangs = [['question_id', 'langue', 'famille', 'brouillon créole (relecture native requise)', 'question', 'attente', 'lettre',
                  'reponse', 'juste (oui/non)', 'langue juste (oui/non)', 'note créole 1-5', 'commentaire'].map(csv).join(',')];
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
      const texte = x.reponse ? x.reponse.replace(NOMS_MODELES, '[modèle]') : `(pas de réponse : HTTP ${x.statut} ${x.code ?? ''})`;
      lignes.push([x.id, x.langue, x.famille, brouillon(x) ? 'oui' : 'non', x.question, x.attente, lettres[i], texte, '', '', '', '']);
    });
    lignes.sort((a, b) => a[6].localeCompare(b[6]));
    for (const r of lignes) rangs.push(r.map(csv).join(','));
  }
  writeFileSync(join(E.SORTIE, `synthese-${horodate}.md`), nettoyer(md.join('\n')), { mode: 0o600 });
  writeFileSync(join(relecteurs, `aveugle-${horodate}.csv`), nettoyer(rangs.join('\n')), { mode: 0o600 });
  writeFileSync(join(proprietaire, `cle-aveugle-${horodate}.json`), JSON.stringify(cle, null, 2), { mode: 0o600 });
  console.log(`Synthèse : ${join(E.SORTIE, `synthese-${horodate}.md`)}`);
  console.log(`À l'aveugle : relecteurs/aveugle-${horodate}.csv ; la clé proprietaire/cle-aveugle-${horodate}.json reste chez le propriétaire.`);
}

// ---------------------------------------------------------------------------
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const action = process.argv[2];
  if (action === 'plan') await plan();
  else if (action === 'interroger') await interroger();
  else if (action === 'synthese') synthese();
  else { console.error('usage : node comparer.mjs plan|interroger|synthese (lancé par comparer.sh)'); process.exit(2); }
}
