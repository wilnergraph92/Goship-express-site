// Éprouve la mesure de l'usage du site (assets/js/usage.js, App Intelligence Phase C) dans un vrai
// navigateur, contre une VRAIE base locale : la chaîne complète des migrations, PostgREST et la
// doublure de l'authentification de essai-mobile.py --serveur (http://localhost:54321). Ce qui
// compte est ce que la base a reçu (app_evenements, app_attributions), lu par /essai/sql. Rien ne
// touche la base de production : config.js est remplacé, toute requête vers *.supabase.co est
// coupée (et comptée).
//
//     POSTGREST=… python3 outils/essais-services/essai-mobile.py --serveur &    # la base d'essai
//     cd <racine du site> && python3 -m http.server 8765 --bind 127.0.0.1 &
//     node outils/essais-services/essai-usage-navigateur.mjs
//
// CAPTURES=<dossier> enregistre les captures. GOSHIP_PLAYWRIGHT : chemin de Playwright.
import { createRequire } from 'node:module';

const exiger = createRequire(import.meta.url);
const { chromium } = exiger(process.env.GOSHIP_PLAYWRIGHT || 'playwright');
const SITE = process.env.SITE || 'http://127.0.0.1:8765';
const BASE = process.env.BASE_ESSAI || 'http://localhost:54321';
const CAPTURES = process.env.CAPTURES || '';
const resultats = [];
let appelsProduction = 0;
const erreursJs = [];
const lots = [];            // chaque lot envoyé à enregistrer_evenements_app

function verifier(titre, obtenu, attendu) {
  const bon = JSON.stringify(obtenu) === JSON.stringify(attendu);
  console.log('  ' + (bon ? 'OK  ' : 'RATÉ') + ' ' + titre.padEnd(76) + ' ' + (bon ? '' : JSON.stringify(obtenu)));
  if (!bon) console.log('       attendu : ' + JSON.stringify(attendu));
  resultats.push(bon);
}
// Le panneau de l'interrupteur seul : la page entière cache l'essentiel sous l'en-tête fixe
async function capture(page, nom) {
  if (!CAPTURES) return;
  const panneau = page.locator('[data-panneau-usage]');
  await panneau.scrollIntoViewIfNeeded();
  await attendre(600);
  await panneau.screenshot({ path: `${CAPTURES}/${nom}.png` });
}
async function sql(requete) {
  const r = await fetch(BASE + '/essai/sql', { method: 'POST', body: JSON.stringify({ requete }) });
  return String((await r.json()).sortie || '').trim();
}
// Les événements reçus par la base depuis le début du banc, dans l'ordre : « nom » ou « nom:compte »
async function recus(depuis) {
  const s = await sql(`select string_agg(e.nom || coalesce(':' || c.email, '') || coalesce(' ' || e.proprietes::text, ''), '|' order by e.recu_le, e.survenu_le)
                         from app_evenements e left join clients c on c.id = e.client_id
                        where e.plateforme = 'web' and e.recu_le > '${depuis}'`);
  return s ? s.split('|') : [];
}
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
// La file part 2 s après le dernier événement noté : on attend qu'elle soit vide
async function fileVide(page) {
  await page.waitForFunction(() => !localStorage.getItem('gse-usage-file'), null, { timeout: 15000 });
  await attendre(300);
}

const PROPRIETES = {
  app_opened: { froid: [true, false] }, session_started: {}, registration_started: { methode: ['email', 'google'] },
  registration_completed: { methode: ['email', 'google'] }, login_completed: { methode: ['email', 'google'] },
  prealert_created: { prealerte_id: 'uuid' }, tracking_viewed: { ecran: ['colis', 'suivi'] },
  invoice_viewed: { ecran: ['liste', 'detail'] }
};

async function contexte(navigateur, config, options = {}) {
  // bypassCSP : la politique du site n'autorise que le vrai projet Supabase ; la base d'essai
  // est sur localhost. Rien d'autre ne change.
  const ctx = await navigateur.newContext({ viewport: { width: 1280, height: 900 }, locale: 'fr-FR', bypassCSP: true,
                                            deviceScaleFactor: CAPTURES ? 2 : 1 });
  if (options.gpc) await ctx.addInitScript(() => Object.defineProperty(Navigator.prototype, 'globalPrivacyControl', { get: () => true }));
  await ctx.route('**/assets/js/config.js', (r) => r.fulfill({ contentType: 'application/javascript', body: config }));
  await ctx.route(/supabase\.co/, (r) => { appelsProduction++; return r.abort(); });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com|googletagmanager|google-analytics/, (r) => r.abort());
  ctx.on('request', (req) => {
    if (req.url().includes('/rest/v1/rpc/enregistrer_evenements_app')) {
      try { lots.push(JSON.parse(req.postData() || '{}').p_lot); } catch (e) { lots.push(null); }
    }
  });
  return ctx;
}
function suivrePage(page) {
  page.on('pageerror', (e) => erreursJs.push(String(e)));
  page.on('console', (m) => {
    if (m.type() === 'error' && !/supabase\.co|fonts|ERR_FAILED|storage\/v1|Failed to load resource|realtime|websocket|WebSocket/.test(m.text())) erreursJs.push(m.text());
  });
  return page;
}
async function connecter(page, email, mdp) {
  await page.goto(SITE + '/connexion.html');
  await page.waitForSelector('form[data-form="connexion"]');
  await page.fill('form[data-form="connexion"] [name="email"]', email);
  await page.fill('form[data-form="connexion"] [name="mot_de_passe"]', mdp);
  await page.click('form[data-form="connexion"] [type="submit"]');
}
async function monCompte(page) {
  await page.waitForURL(/mon-compte\.html/);
  await page.waitForFunction(() => document.querySelector('[data-code]') && document.querySelector('[data-code]').textContent.trim() !== '');
  await page.waitForFunction(() => !document.querySelector('[data-liste-colis]').hasAttribute('aria-busy'));
}
async function deconnecter(page) {
  await page.click('[data-action="deconnexion"]');
  await page.waitForURL(/connexion\.html/);
}

// Une adresse neuve à chaque passage : le banc peut tourner deux fois sur la même base d'essai
const NOUVEAU = `usage.${Date.now()}@exemple.com`;
const configBase = (extra) => `window.GOSHIP_CONFIG=Object.assign({supabaseUrl:${JSON.stringify(BASE)},supabaseKey:'cle-publique-essai'},${JSON.stringify(extra)});`;
const navigateur = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--no-sandbox'] });
const debut = await sql("select to_char(now(), 'YYYY-MM-DD HH24:MI:SS.US')");
try {
  // Les essais de l'application peuvent avoir laissé des événements : on part de « maintenant »
  console.log('1. Interrupteur éteint (mesureUsage absent) : rien ne part');
  {
    const ctx = await contexte(navigateur, configBase({ siteUrl: SITE }));
    const page = suivrePage(await ctx.newPage());
    await page.goto(SITE + '/inscription.html');
    await attendre(500);
    await connecter(page, 'marie@exemple.com', 'marie-essai-1');
    await monCompte(page);
    await page.click('.gs-colis__historique summary');
    await attendre(2800);
    verifier('aucun lot envoyé', lots.length, 0);
    verifier('rien d\'attente dans le navigateur', await page.evaluate(() => localStorage.getItem('gse-usage-file')), null);
    verifier('l\'interrupteur de « Mon compte » reste caché', await page.$eval('[data-panneau-usage]', (n) => n.hidden), true);
    verifier('la base n\'a rien reçu', await recus(debut), []);
    await ctx.close();
  }

  console.log('\n2. Allumé, mais la page n\'est pas servie par siteUrl : rien ne part');
  {
    const ctx = await contexte(navigateur, configBase({ siteUrl: 'https://goshipexpress.net', mesureUsage: true }));
    const page = suivrePage(await ctx.newPage());
    await connecter(page, 'marie@exemple.com', 'marie-essai-1');
    await monCompte(page);
    await attendre(2800);
    verifier('aucun lot envoyé, interrupteur caché',
      [lots.length, await page.$eval('[data-panneau-usage]', (n) => n.hidden)], [0, true]);
    await ctx.close();
  }

  const allume = configBase({ siteUrl: SITE, mesureUsage: true });
  const ctx = await contexte(navigateur, allume);
  const page = suivrePage(await ctx.newPage());

  console.log('\n3. Inscription : le début sans compte, la fin avec le compte créé');
  await page.goto(SITE + '/inscription.html');
  await fileVide(page);
  verifier('« registration_started » reçu, sans compte', await recus(debut), ['registration_started {}']);
  const installation = await page.evaluate(() => localStorage.getItem('gse-usage-installation'));
  verifier('un numéro d\'installation tiré au hasard (UUID v4)', /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(installation || ''), true);
  const choix = await page.$('[data-action="methode-formulaire"]');
  if (choix && await choix.isVisible()) await choix.click();
  const F = 'form[data-form="inscription"] ';
  await page.fill(F + '[name="nom_complet"]', 'Usage Essai');
  await page.fill(F + '[name="date_naissance"]', '15/06/1990');
  await page.selectOption(F + '[name="sexe"]', 'F');
  await page.selectOption(F + '[name="type_document"]', 'passeport');
  await page.fill(F + '[name="numero_document"]', 'AB123456');
  await page.selectOption(F + '[name="pays"]', 'HT');
  await page.waitForFunction((f) => document.querySelector(f + '[name="region"]').options.length > 1, F);
  await page.selectOption(F + '[name="region"]', { index: 1 });
  await page.waitForFunction((f) => document.querySelector(f + '[name="ville"]').options.length > 1, F);
  await page.selectOption(F + '[name="ville"]', { index: 1 });
  await page.fill(F + '[name="adresse"]', '12 rue des Essais');
  await page.fill(F + '[name="telephone"]', '+509 3712 3456');
  await page.fill(F + '[name="email"]', NOUVEAU);
  await page.fill(F + '[name="mot_de_passe"]', 'usage-essai-1');
  await page.click(F + '[type="submit"]');
  await monCompte(page);
  await fileVide(page);
  verifier('à l\'arrivée : inscription (e-mail), session, ouverture — rattachées au nouveau compte',
    (await recus(debut)).slice(1),
    [`registration_completed:${NOUVEAU} {"methode": "email"}`, `session_started:${NOUVEAU} {}`,
     `app_opened:${NOUVEAU} {"froid": true}`]);
  verifier('l\'inscription est attribuée à la plateforme « web »',
    await sql(`select plateforme from app_attributions a join clients c on c.id = a.fait_id where a.fait = 'inscription' and c.email = '${NOUVEAU}'`), 'web');
  verifier('l\'installation est « web », rattachée au compte',
    await sql(`select i.plateforme || ':' || c.email from app_installations i join clients c on c.id = i.client_id where i.id = '${installation}'`),
    'web:' + NOUVEAU);
  verifier('l\'interrupteur est montré, allumé d\'office',
    await page.$eval('[data-panneau-usage]', (p) => [p.hidden, p.querySelector('[data-usage-choix]').checked, p.querySelector('[data-usage-choix]').disabled]),
    [false, true, false]);
  await page.$eval('[data-panneau-usage]', (p) => p.scrollIntoView());
  await capture(page, '1-interrupteur');

  console.log('\n4. Déconnexion, puis connexion d\'un autre client sur le même navigateur');
  await deconnecter(page);
  const avant = (await recus(debut)).length;
  await connecter(page, 'marie@exemple.com', 'marie-essai-1');
  await monCompte(page);
  await fileVide(page);
  // Une ouverture (app_opened) peut s'y ajouter si plus de 30 s ont passé : elle n'est pas le sujet ici
  verifier('connexion (e-mail) rattachée à Marie, sans nouvelle session (moins de 30 min)',
    (await recus(debut)).slice(avant).filter((x) => !x.startsWith('app_opened')), ['login_completed:marie@exemple.com {"methode": "email"}']);
  verifier('même numéro d\'installation', await page.evaluate(() => localStorage.getItem('gse-usage-installation')), installation);

  console.log('\n5. Suivi, factures et pré-alerte');
  let n = (await recus(debut)).length;
  await page.click('.gs-colis__historique summary');
  await page.click('.gs-colis__historique summary');
  await page.click('.gs-colis__historique summary');
  await fileVide(page);
  verifier('le détail d\'un colis ouvert trois fois : un seul « suivi consulté »',
    (await recus(debut)).slice(n), ['tracking_viewed:marie@exemple.com {"ecran": "colis"}']);
  n = (await recus(debut)).length;
  const aFactures = await page.$$eval('.gs-facture', (l) => l.length);
  await page.$eval('.gs-panneau--factures', (p) => p.scrollIntoView());
  await attendre(400);
  if (aFactures) {
    await page.click('.gs-facture [data-champ="imprimer"]').catch(() => {});
    await fileVide(page);
    verifier('les factures à l\'écran, puis une imprimée : liste et détail',
      (await recus(debut)).slice(n), ['invoice_viewed:marie@exemple.com {"ecran": "liste"}', 'invoice_viewed:marie@exemple.com {"ecran": "detail"}']);
  } else {
    verifier('Marie a des factures dans la base d\'essai', aFactures > 0, true);
  }
  n = (await recus(debut)).length;
  await page.click('[data-action="annoncer-achat"]');
  await page.fill('#form-achat [name="magasin"]', 'Amazon');
  // Sans numéro de suivi (facultatif) et avec une description neuve : le banc peut tourner deux fois
  const achat = 'Chaussures ' + Date.now();
  await page.fill('#form-achat [name="description"]', achat);
  await page.click('#form-achat [type="submit"]');
  await page.waitForSelector('[data-achat-ok]:not([hidden])');
  await fileVide(page);
  const prealerte = await sql(`select id from prealertes where client_id = (select id from clients where email = 'marie@exemple.com') and description = '${achat}' order by cree_le desc limit 1`);
  verifier('pré-alerte créée : son identifiant seul', (await recus(debut)).slice(n),
    [`prealert_created:marie@exemple.com {"prealerte_id": "${prealerte}"}`]);
  verifier('la pré-alerte est attribuée à la plateforme « web »',
    await sql(`select plateforme from app_attributions where fait = 'prealerte' and fait_id = '${prealerte}'`), 'web');

  console.log('\n6. L\'interrupteur éteint : plus rien ne part de ce navigateur');
  await page.$eval('[data-panneau-usage]', (p) => p.scrollIntoView());
  await page.click('[data-usage-choix]');
  verifier('le choix est gardé, la phrase le dit',
    [await page.evaluate(() => localStorage.getItem('gse-mesure-usage')), await page.$eval('[data-usage-ok]', (x) => !x.hidden && x.textContent)],
    ['non', 'Mesure de l\'usage éteinte : plus rien n\'est envoyé depuis ce navigateur.']);
  const lotsAvant = lots.length;
  n = (await recus(debut)).length;
  await page.reload();
  await monCompte(page);
  const details = await page.$$('.gs-colis__historique summary');
  if (details[0]) await details[0].click();
  await attendre(3000);
  verifier('rien n\'est envoyé, rien n\'attend', [lots.length - lotsAvant, await page.evaluate(() => localStorage.getItem('gse-usage-file'))], [0, null]);
  verifier('l\'interrupteur relu éteint', await page.$eval('[data-usage-choix]', (c) => c.checked), false);
  await page.click('[data-usage-choix]');
  verifier('rallumé : le choix est effacé', await page.evaluate(() => localStorage.getItem('gse-mesure-usage')), null);
  verifier('la base n\'a rien reçu pendant ce temps', (await recus(debut)).length, n);

  console.log('\n7. Un compte de l\'équipe : sa connexion n\'est pas notée');
  await deconnecter(page);
  const lotsEquipe = lots.length;
  await connecter(page, 'equipe@goship.test', 'admin-essai-1');
  await page.waitForURL(/admin\.html/);
  await attendre(2500);
  verifier('aucun lot', lots.length - lotsEquipe, 0);
  await ctx.close();

  console.log('\n8. Le navigateur demande à ne pas être suivi (Global Privacy Control)');
  {
    const c2 = await contexte(navigateur, allume, { gpc: true });
    const p2 = suivrePage(await c2.newPage());
    const l0 = lots.length;
    await p2.goto(SITE + '/inscription.html');
    await connecter(p2, 'jean@exemple.com', 'jean-essai-1');
    await monCompte(p2);
    await attendre(2800);
    verifier('aucun lot envoyé', lots.length - l0, 0);
    verifier('l\'interrupteur montré, éteint, bloqué, avec la raison',
      await p2.$eval('[data-panneau-usage]', (p) => [p.hidden, p.querySelector('[data-usage-choix]').checked,
        p.querySelector('[data-usage-choix]').disabled, !p.querySelector('[data-usage-refus]').hidden]),
      [false, false, true, true]);
    await p2.$eval('[data-panneau-usage]', (p) => p.scrollIntoView());
    await capture(p2, '2-gpc');
    await c2.close();
  }

  console.log('\n9. Ce qui est parti, lot par lot');
  const cles = new Set();
  let formeBonne = true, proprietesBonnes = true;
  for (const lot of lots) {
    if (!lot) { formeBonne = false; continue; }
    Object.keys(lot).forEach((k) => cles.add(k));
    if (lot.plateforme !== 'web' || lot.version_app !== '' || lot.installation_id !== installation || lot.evenements.length > 50) formeBonne = false;
    for (const e of lot.evenements) {
      const permis = PROPRIETES[e.nom];
      if (!permis || Object.keys(e).sort().join() !== 'id,nom,proprietes,survenu_le') { proprietesBonnes = false; continue; }
      for (const [k, v] of Object.entries(e.proprietes || {})) {
        const regle = permis[k];
        if (!regle || (regle === 'uuid' ? !/^[0-9a-f-]{36}$/.test(v) : regle.indexOf(v) < 0)) proprietesBonnes = false;
      }
    }
  }
  verifier('un lot : installation, plateforme « web », version vide, événements — rien d\'autre',
    [[...cles].sort(), formeBonne], [['evenements', 'installation_id', 'plateforme', 'version_app'], true]);
  verifier('chaque événement : id, nom, heure, propriétés de la liste fermée seulement', proprietesBonnes, true);
  verifier('aucun événement ignoré ni compté en double par la base',
    await sql(`select coalesce(sum(nombre), 0) from app_ignores_jour where jour = jour_sd(now()) and raison in ('inconnu', 'illisible', 'horloge', 'anonyme')`), '0');
} finally {
  await navigateur.close();
}

console.log('\nAppels vers *.supabase.co : ' + appelsProduction);
verifier('aucun appel à la base de production', appelsProduction, 0);
verifier('aucune erreur JavaScript', erreursJs, []);
const rates = resultats.filter((b) => !b).length;
console.log(`\n${resultats.length - rates}/${resultats.length} vérifications réussies`);
process.exit(rates ? 1 : 0);
