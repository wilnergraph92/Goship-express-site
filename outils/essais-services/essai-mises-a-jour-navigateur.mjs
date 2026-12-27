// Éprouve les bandeaux de mise à jour du tableau de bord (admin.js, « Les mises à jour ») dans un
// vrai navigateur, en mode démonstration : version.json (publié par deploy.yml,
// outils/production/version_publiee.py) est servi par l'essai, qui le change en cours de route.
//   1. Navigateur : pas de version.json → rien ; même site → rien ; site remis en ligne → « Actualiser »
//      (refusé tant qu'une fenêtre a une saisie), et jamais « Télécharger » hors de l'application.
//   2. Application de bureau (window.GoshipBureau simulé) : version publiée plus récente →
//      « Télécharger 1.0.2 » vers la page de la publication (Mac) ou le .exe (Windows) ; même
//      version ou plus ancienne → rien ; adresse hors de GitHub → rien.
//   3. Les textes en anglais.
// Rien ne touche la base de production : config.js est remplacé, *.supabase.co coupé (et compté).
//
//     cd <racine du site> && python3 -m http.server 8765 --bind 127.0.0.1 &
//     node outils/essais-services/essai-mises-a-jour-navigateur.mjs
//
// CAPTURES=<dossier> enregistre les captures. GOSHIP_PLAYWRIGHT : chemin de Playwright.
import { createRequire } from 'node:module';

const exiger = createRequire(import.meta.url);
const { chromium } = exiger(process.env.GOSHIP_PLAYWRIGHT || 'playwright');
const SITE = process.env.SITE || 'http://127.0.0.1:8765';
const CAPTURES = process.env.CAPTURES || '';
const resultats = [];
let appelsProduction = 0;
const erreursJs = [];

function verifier(titre, obtenu, attendu) {
  const bon = JSON.stringify(obtenu) === JSON.stringify(attendu);
  console.log('  ' + (bon ? 'OK  ' : 'RATÉ') + ' ' + titre.padEnd(78) + ' ' + (bon ? '' : JSON.stringify(obtenu)));
  if (!bon) console.log('       attendu : ' + JSON.stringify(attendu));
  resultats.push(bon);
}
async function capture(page, nom) {
  if (CAPTURES) await page.screenshot({ path: `${CAPTURES}/${nom}.png` });
}
const visible = (page, sel) => page.$eval(sel, (n) => !n.hidden && !n.closest('[hidden]'));
const texte = (page, sel) => page.$eval(sel, (n) => n.textContent.replace(/\s+/g, ' ').trim());

const PAGE_PUB = 'https://github.com/wilnergraph92/Goship-express-site/releases/tag/bureau-v1.0.2';
const EXE = 'https://github.com/wilnergraph92/Goship-express-site/releases/download/bureau-v1.0.2/GoShip-Express-Setup-1.0.2-windows-x64.exe';
function versionJson(site, bureau) {
  return JSON.stringify({ site, publie_le: '2026-12-02T23:00:00Z', bureau: bureau === undefined ? null : bureau });
}
const PUBLIEE = { version: '1.0.2', page: PAGE_PUB, fichiers: { 'windows-x64': EXE,
  'macos-x64': 'https://github.com/wilnergraph92/Goship-express-site/releases/download/bureau-v1.0.2/GoShip-Express-1.0.2-macos-x64.dmg' } };

// Un poste de travail simulé : le pont de bureau/src/pont.js, sans Electron
function pont(version, plateforme) {
  return `(() => {
    const memoire = {};
    window.GoshipBureau = {
      contrat: 1, version: ${JSON.stringify(version)}, plateforme: ${JSON.stringify(plateforme)}, environnement: 'production',
      stockageSession: {
        getItem: (c) => Promise.resolve(Object.prototype.hasOwnProperty.call(memoire, c) ? memoire[c] : null),
        setItem: (c, v) => { memoire[c] = String(v); return Promise.resolve(); },
        removeItem: (c) => { delete memoire[c]; return Promise.resolve(); }
      },
      sessionChiffree: () => Promise.resolve(true),
      imprimer: () => Promise.resolve({ ok: true }),
      journal: () => {},
      surCommande: () => {}
    };
  })();`;
}

const navigateur = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--no-sandbox'] });
try {
  // reponse : ce que sert version.json (null = 404, comme le dépôt ouvert en local)
  async function ouvrir(reponse, { bureau = null, langue = 'fr' } = {}) {
    const ctx = await navigateur.newContext({ viewport: { width: 1440, height: 900 }, locale: 'fr-FR', bypassCSP: true,
                                              deviceScaleFactor: CAPTURES ? 2 : 1 });
    await ctx.route('**/assets/js/config.js', (r) => r.fulfill({ contentType: 'application/javascript', body: 'window.GOSHIP_CONFIG={};' }));
    await ctx.route(/supabase\.co/, (r) => { appelsProduction++; return r.abort(); });
    const etat = { reponse, lectures: 0 };
    await ctx.route('**/version.json', (r) => {
      etat.lectures++;
      return etat.reponse === null ? r.fulfill({ status: 404, body: 'absent' })
        : r.fulfill({ contentType: 'application/json', body: etat.reponse });
    });
    if (bureau) await ctx.addInitScript(pont(bureau.version, bureau.plateforme));
    const page = await ctx.newPage();
    page.on('pageerror', (e) => erreursJs.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) erreursJs.push(m.text()); });
    await page.goto(SITE + '/admin.html');
    await page.evaluate((l) => { try { localStorage.setItem('gse-tableau-langue', l); } catch (e) { /* rien */ } }, langue);
    await page.reload();
    await page.waitForSelector('[data-form="admin-connexion"]', { state: 'visible' });
    await page.fill('#adm-email', 'admin@goship.demo');
    await page.fill('#adm-mdp', 'demo1234');
    await page.click('[data-form="admin-connexion"] [data-envoyer]');
    await page.waitForSelector('[data-ecran="tableau"]:not([hidden])');
    await page.waitForFunction((n) => n >= 1, etat.lectures).catch(() => {});
    await page.waitForTimeout(300);
    // Revenir sur la fenêtre relit version.json (au plus une fois par minute, sauf retour du réseau)
    const relire = async () => {
      await page.evaluate(() => window.dispatchEvent(new Event('online')));
      await page.waitForTimeout(400);
    };
    return { ctx, page, etat, relire };
  }

  console.log('1. Dans un navigateur');
  let o = await ouvrir(null);
  verifier('pas de version.json (dépôt, démo) : aucun bandeau',
           [await visible(o.page, '[data-site-nouveau]'), await visible(o.page, '[data-bureau-nouveau]')], [false, false]);
  await o.ctx.close();

  o = await ouvrir(versionJson('aaaaaaaaaaaa', PUBLIEE));
  verifier('version.json lu à l\'ouverture', o.etat.lectures >= 1, true);
  verifier('même site : rien ; « Télécharger » jamais dans un navigateur',
           [await visible(o.page, '[data-site-nouveau]'), await visible(o.page, '[data-bureau-nouveau]')], [false, false]);
  o.etat.reponse = versionJson('bbbbbbbbbbbb', PUBLIEE);
  await o.relire();
  verifier('le site est remis en ligne : « Actualiser »', await visible(o.page, '[data-site-nouveau]'), true);
  verifier('… avec sa phrase', await texte(o.page, '[data-site-nouveau]'),
           'Le tableau de bord a été mis à jour. Actualisez la page pour utiliser la nouvelle version. Actualiser');
  await capture(o.page, '1-actualiser');
  // Une saisie en cours dans une fenêtre : « Actualiser » ne la jette pas
  await o.page.evaluate(() => {
    const d = document.querySelector('dialog[data-dialogue="fiche"]') || document.querySelector('dialog');
    d.show(); d.setAttribute('data-saisie', '');
  });
  await o.page.evaluate(() => { window.__marque = 1; });
  await o.page.click('[data-action="site-actualiser"]', { force: true });
  await o.page.waitForTimeout(300);
  verifier('une fenêtre a une saisie : la page n\'est pas rechargée', await o.page.evaluate(() => window.__marque), 1);
  await o.page.evaluate(() => { const d = document.querySelector('dialog[open]'); d.removeAttribute('data-saisie'); d.close(); });
  await Promise.all([o.page.waitForNavigation(), o.page.click('[data-action="site-actualiser"]')]);
  verifier('sinon « Actualiser » recharge la page', await o.page.evaluate(() => window.__marque === undefined), true);
  await o.page.waitForSelector('[data-ecran="tableau"]:not([hidden])');
  await o.page.waitForTimeout(400);
  verifier('rechargée sur le nouveau site : plus de bandeau', await visible(o.page, '[data-site-nouveau]'), false);
  await o.ctx.close();

  console.log('\n2. Dans l\'application de bureau');
  o = await ouvrir(versionJson('aaaaaaaaaaaa', PUBLIEE), { bureau: { version: '1.0.1', plateforme: 'macos' } });
  verifier('Mac, 1.0.1 installée, 1.0.2 publiée : « Télécharger 1.0.2 »',
           [await visible(o.page, '[data-bureau-nouveau]'), await texte(o.page, '[data-bureau-telecharger]')],
           [true, 'Télécharger 1.0.2']);
  verifier('… vers la page de la publication (Intel et Apple Silicon y sont nommés)',
           await o.page.$eval('[data-bureau-telecharger]', (a) => [a.href, a.target]), [PAGE_PUB, '_blank']);
  await capture(o.page, '2-telecharger');
  o.etat.reponse = versionJson('aaaaaaaaaaaa', { version: '1.0.1', page: PAGE_PUB, fichiers: {} });
  await o.relire();
  verifier('la version publiée est celle installée : plus rien', await visible(o.page, '[data-bureau-nouveau]'), false);
  o.etat.reponse = versionJson('aaaaaaaaaaaa', { version: '1.0.0', page: PAGE_PUB, fichiers: {} });
  await o.relire();
  verifier('une version publiée plus ancienne : rien', await visible(o.page, '[data-bureau-nouveau]'), false);
  o.etat.reponse = versionJson('aaaaaaaaaaaa', { version: '1.0.10', page: 'https://ailleurs.example/piege', fichiers: {} });
  await o.relire();
  verifier('1.0.10 > 1.0.1, mais une adresse hors de GitHub : rien', await visible(o.page, '[data-bureau-nouveau]'), false);
  o.etat.reponse = versionJson('aaaaaaaaaaaa', { version: '1.1.0', page: PAGE_PUB, fichiers: {} });
  await o.relire();
  verifier('1.1.0 : « Télécharger 1.1.0 »', await texte(o.page, '[data-bureau-telecharger]'), 'Télécharger 1.1.0');
  await o.ctx.close();

  o = await ouvrir(versionJson('aaaaaaaaaaaa', PUBLIEE), { bureau: { version: '1.0.1', plateforme: 'windows' } });
  verifier('Windows : le lien mène droit au .exe',
           await o.page.$eval('[data-bureau-telecharger]', (a) => a.href), EXE);
  await o.ctx.close();

  console.log('\n3. En anglais');
  o = await ouvrir(versionJson('aaaaaaaaaaaa', PUBLIEE), { bureau: { version: '1.0.1', plateforme: 'macos' }, langue: 'en' });
  o.etat.reponse = versionJson('cccccccccccc', PUBLIEE);
  await o.relire();
  verifier('les deux bandeaux traduits',
           [await texte(o.page, '[data-site-nouveau]'), await texte(o.page, '[data-bureau-nouveau]')],
           ['The dashboard has been updated. Refresh the page to use the new version. Refresh',
            'A new version of the GoShip Express app is available. Download it, then install it over the current one: you stay signed in. Download 1.0.2']);
  await capture(o.page, '3-anglais');
  await o.ctx.close();
} finally {
  await navigateur.close();
}

verifier('aucune requête vers la base de production', appelsProduction, 0);
verifier('aucune erreur JavaScript', erreursJs, []);
const bons = resultats.filter(Boolean).length;
console.log('\n' + resultats.length + ' vérifications, ' + (resultats.length - bons) + ' ratée(s)');
process.exit(bons === resultats.length ? 0 : 1);
