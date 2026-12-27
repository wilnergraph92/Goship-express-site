// Éprouve « plusieurs numéros de suivi pour un même colis » (outils/supabase-suivis-associes.sql)
// dans un vrai navigateur : la fiche du colis, la fenêtre d'un numéro, le formulaire d'enregistrement,
// la recherche rapide, l'onglet Pré-alertes, l'étiquette, et le formulaire « Annoncer un achat » de
// « Mon compte ». Deux fois : contre une VRAIE base locale (essai-mobile.py --serveur, toute la chaîne
// des migrations), puis en mode démonstration (config vide) — les deux doivent se conduire pareil.
// Rien ne touche la base de production : config.js est remplacé, *.supabase.co coupé (et compté).
//
//     POSTGREST=… python3 outils/essais-services/essai-mobile.py --serveur &    # la base d'essai
//     cd <racine du site> && python3 -m http.server 8765 --bind 127.0.0.1 &
//     node outils/essais-services/essai-suivis-associes-navigateur.mjs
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

const YT = 'YT2632001001404730', GOFO = 'GFUS01084459470467', COMMANDE = 'TMSC26111503190730';

function verifier(titre, obtenu, attendu) {
  const bon = JSON.stringify(obtenu) === JSON.stringify(attendu);
  console.log('  ' + (bon ? 'OK  ' : 'RATÉ') + ' ' + titre.padEnd(78) + ' ' + (bon ? '' : JSON.stringify(obtenu)));
  if (!bon) console.log('       attendu : ' + JSON.stringify(attendu));
  resultats.push(bon);
}
async function capture(page, nom) {
  if (CAPTURES) await page.screenshot({ path: `${CAPTURES}/${nom}.png` });
}

async function contexte(navigateur, config) {
  const ctx = await navigateur.newContext({ viewport: { width: 1440, height: 960 }, locale: 'fr-FR', bypassCSP: true,
                                            deviceScaleFactor: CAPTURES ? 2 : 1 });
  await ctx.route('**/assets/js/config.js', (r) => r.fulfill({ contentType: 'application/javascript', body: config }));
  await ctx.route(/supabase\.co/, (r) => { appelsProduction++; return r.abort(); });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  return ctx;
}
function surveiller(page) {
  page.on('pageerror', (e) => erreursJs.push(String(e)));
  page.on('console', (m) => {
    if (m.type() === 'error' && !/supabase|fonts|ERR_FAILED|realtime|storage\/v1|CORS|Failed to load resource/.test(m.text())) {
      erreursJs.push(m.text());
    }
  });
}
async function connecterEquipe(page, email, mdp) {
  await page.goto(SITE + '/admin.html');
  await page.waitForSelector('[data-form="admin-connexion"]', { state: 'visible' });
  await page.fill('#adm-email', email);
  await page.fill('#adm-mdp', mdp);
  await page.click('[data-form="admin-connexion"] [data-envoyer]');
  await page.waitForSelector('[data-ecran="tableau"]:not([hidden])');
}
// La fiche d'un colis, depuis l'onglet Colis ; rend les lignes de la section « Numéros de suivi »
async function ouvrirFiche(page, numero) {
  if (await page.$('[data-dialogue="fiche"][open]')) await page.keyboard.press('Escape');
  await page.click('[data-onglet-vue="colis"]');
  await page.fill('[data-recherche="colis"]', numero);
  await page.waitForFunction((n) => Array.from(document.querySelectorAll('[data-lignes="colis"] tr'))
    .some((tr) => tr.textContent.indexOf(n) >= 0), numero, { timeout: 10000 });
  const tr = await page.$(`[data-lignes="colis"] tr:has-text("${numero}")`);
  await (await tr.$('td:nth-child(3)')).click();
  await page.waitForSelector('[data-dialogue="fiche"][open] [data-fiche-suivis]');
  await page.waitForFunction(() => {
    const s = document.querySelector('[data-fiche-suivis]');
    return s && !s.querySelector('.gs-fiche__attente:not(:empty)')?.textContent.includes('Chargement');
  });
  return lignesFiche(page);
}
async function lignesFiche(page) {
  return page.$$eval('[data-fiche-suivis] [data-suivi-ligne]', (ls) => ls.map((l) => ({
    numero: l.getAttribute('data-suivi-ligne'), retire: l.classList.contains('gs-suivis__ligne--retire'),
    details: Array.from(l.querySelectorAll('.gs-fiche__sous')).map((s) => s.textContent.trim())
  })));
}
async function dialogueSuivi(page, champs) {
  await page.waitForSelector('[data-dialogue="suivi-colis"][open]');
  for (const [nom, v] of Object.entries(champs)) {
    const sel = `[data-form="suivi-colis"] [name="${nom}"]`;
    if (nom === 'type') await page.selectOption(sel, v); else await page.fill(sel, v);
  }
  await page.click('[data-form="suivi-colis"] [data-envoyer]');
  await page.waitForFunction(() => {
    const d = document.querySelector('[data-dialogue="suivi-colis"]');
    const e = d.querySelector('[data-form-erreur]');
    return !d.open || (e && !e.hidden && e.textContent.trim());
  }, null, { timeout: 10000 });
  return page.$eval('[data-dialogue="suivi-colis"]', (d) => d.open ? d.querySelector('[data-form-erreur]').textContent : '');
}
async function bouton(page, texte) {
  const b = await page.$(`[data-dialogue="fiche"][open] button:text-is("${texte}")`);
  await b.click();
}
async function boutonDeLigne(page, numero, texte) {
  const l = await page.$(`[data-fiche-suivis] [data-suivi-ligne="${numero}"]`);
  await (await l.$(`button:text-is("${texte}")`)).click();
}

// Le même parcours, base locale ou démonstration
async function parcours(page, mode, colisA, colisB, client) {
  console.log(`\n[${mode}] 1. La fiche du colis : ajouter un numéro`);
  let l = await ouvrirFiche(page, colisA);
  verifier('la section « Numéros de suivi » s\'ouvre, sans numéro retiré', l.every((x) => !x.retire), true);
  await bouton(page, 'Ajouter un numéro de suivi');
  let err = await dialogueSuivi(page, { numero: YT.toLowerCase(), transporteur: 'Yun Express', type: 'initial' });
  verifier('ajouter le numéro Yun Express : accepté', err, '');
  await page.waitForSelector('[data-dialogue="fiche"][open] [data-fiche-suivis]');
  await page.waitForFunction((n) => document.querySelector(`[data-fiche-suivis] [data-suivi-ligne="${n}"]`), YT);
  l = await lignesFiche(page);
  const yt = l.filter((x) => x.numero === YT)[0];
  verifier('… la fiche le montre : rangé, type, transporteur, origine, auteur et date',
           [!!yt, yt && yt.details[0], yt && /^Ajouté le .+ par /.test(yt.details[1])],
           [true, 'Initial · Yun Express · Ajouté par l’équipe', true]);
  await capture(page, `${mode}-fiche`);

  console.log(`[${mode}] 2. Un numéro déjà porté par un autre colis`);
  await ouvrirFiche(page, colisB);
  await bouton(page, 'Ajouter un numéro de suivi');
  await page.fill('[data-form="suivi-colis"] [name="numero"]', YT);
  await page.dispatchEvent('[data-form="suivi-colis"] [name="numero"]', 'change');
  await page.waitForSelector('[data-suivi-controle]:not([hidden])');
  verifier('la fenêtre prévient avant même d\'envoyer',
           await page.$eval('[data-suivi-controle]', (n) => n.textContent), `Déjà le numéro du colis ${colisA} : il ne sera pas ajouté ici.`);
  err = await dialogueSuivi(page, {});
  verifier('… et la base refuse (jamais un deuxième colis)', /déjà celui du colis/.test(err), true);
  await page.click('[data-dialogue="suivi-colis"] [data-action="fermer"]');
  // Une saisie était en cours : « Fermer sans enregistrer ? » (comme toute fenêtre du tableau de bord)
  if (await page.$('[data-dialogue="abandon"][open]')) await page.click('[data-abandon-confirmer]');

  console.log(`[${mode}] 3. La recherche rapide par le numéro associé`);
  await page.keyboard.press('Escape');
  await page.fill('[data-rapide-texte]', YT);
  await page.press('[data-rapide-texte]', 'Enter');
  await page.waitForSelector('[data-rapide-resultats]:not([hidden])');
  await page.waitForFunction((n) => document.querySelector('[data-rapide-resultats]').textContent.indexOf(n) >= 0, colisA,
                             { timeout: 10000 });
  verifier('le colis sort en tête', await page.$eval('[data-rapide-resultats]', (r, n) => r.textContent.indexOf(n) >= 0, colisA), true);
  await page.keyboard.press('Escape');

  console.log(`[${mode}] 4. Modifier, retirer`);
  await ouvrirFiche(page, colisA);
  await boutonDeLigne(page, YT, 'Modifier');
  err = await dialogueSuivi(page, { type: 'intermediaire', transporteur: 'YunExpress' });
  verifier('modifier le type et le transporteur', err, '');
  await page.waitForFunction((n) => document.querySelector(`[data-fiche-suivis] [data-suivi-ligne="${n}"]`), YT);
  l = await lignesFiche(page);
  verifier('… la fiche dit « Modifié le … »', (l.filter((x) => x.numero === YT)[0] || { details: [] }).details
    .some((d) => /^Modifié le .+ par /.test(d)), true);
  await boutonDeLigne(page, YT, 'Retirer');
  err = await dialogueSuivi(page, { motif: 'non' });
  verifier('retirer sans vrai motif : refusé', err, 'Indiquez pourquoi ce numéro est retiré (5 caractères au moins).');
  err = await dialogueSuivi(page, { motif: 'Erreur de colis à la réception' });
  verifier('retirer avec un motif : accepté', err, '');
  await page.waitForFunction((n) => document.querySelector(`[data-fiche-suivis] [data-suivi-ligne="${n}"].gs-suivis__ligne--retire`), YT);
  l = await lignesFiche(page);
  const r = l.filter((x) => x.numero === YT)[0];
  verifier('… il reste, barré, avec qui, quand et le motif', [r.retire, r.details.some((d) => /^Retiré le .+ : Erreur de colis/.test(d))],
           [true, true]);
  verifier('… sans bouton Modifier ni Retirer', await page.$$eval(`[data-fiche-suivis] [data-suivi-ligne="${YT}"] button`, (b) => b.length), 0);
  await page.keyboard.press('Escape');

  console.log(`[${mode}] 5. Enregistrer un colis avec sa commande et ses autres numéros`);
  await page.click('[data-onglet-vue="colis"]');
  await page.evaluate((c) => document.dispatchEvent(new CustomEvent('goship:nouveau-colis', { detail: { code: c, suivi: 'GFUS' + Date.now() } })),
                      client);
  await page.waitForSelector('[data-dialogue="colis"][open] [data-suivis-autres]:not([hidden])');
  const f = '[data-form="colis"]';
  await page.fill(`${f} [name="description"]`, 'Robes SHEIN');
  await page.fill(`${f} [name="poids_lb"]`, '2');
  await page.fill(`${f} [name="lieu"]`, 'Miami (Medley), FL');
  await page.fill(`${f} [name="destination"]`, 'Pétion-Ville');
  await page.fill(`${f} [name="numero_commande"]`, COMMANDE);
  // Ne pas ouvrir la fenêtre « Prévenir le client » (rien n'est envoyé dans ce banc)
  if (await page.$(`${f} [name="prevenir"]:checked`)) await page.uncheck(`${f} [name="prevenir"]`);
  await page.click(`${f} [data-suivi-ajouter-ligne]`);
  await page.fill(`${f} [data-suivi-numero]`, colisB);   // le numéro GoShip d'un autre colis n'est pas un suivi déjà porté
  await page.fill(`${f} [data-suivi-numero]`, '');
  // Un numéro déjà porté par un autre colis : la ligne prévient, l'envoi est refusé
  const dejaPorte = mode === 'base' ? await page.evaluate(() => window.GoshipAPI.admin.trouverColis('GSE-1001-HT').then((c) => c && c.suivi_transporteur))
                                    : null;
  if (dejaPorte) {
    await page.fill(`${f} [data-suivi-numero]`, dejaPorte);
    await page.dispatchEvent(`${f} [data-suivi-numero]`, 'change');
    await page.waitForSelector(`${f} [data-suivi-alerte]:not([hidden])`);
    await page.click(`${f} [data-envoyer]`);
    await page.waitForSelector(`${f} [data-form-erreur]:not([hidden])`);
    verifier('un numéro déjà porté : la ligne prévient et l\'enregistrement ne part pas',
             await page.$eval(`${f} [data-form-erreur]`, (e) => /Déjà le numéro du colis GSE-1001-HT/.test(e.textContent)), true);
  }
  await page.fill(`${f} [data-suivi-numero]`, GOFO);
  await page.dispatchEvent(`${f} [data-suivi-numero]`, 'change');
  await page.fill(`${f} [data-suivi-transporteur]`, 'GOFO');
  await page.selectOption(`${f} [data-suivi-type]`, 'dernier_km');
  await page.waitForTimeout(400);
  await page.click(`${f} [data-envoyer]`);
  await page.waitForFunction(() => !document.querySelector('[data-dialogue="colis"]').open
    || !document.querySelector('[data-form="colis"] [data-form-erreur]').hidden, null, { timeout: 15000 });
  verifier('le colis est enregistré', await page.$eval('[data-dialogue="colis"]', (d) => d.open
    ? d.querySelector('[data-form-erreur]').textContent : ''), '');
  await page.waitForTimeout(800);
  const nouveau = await page.evaluate((n) => window.GoshipAPI.admin.trouverColis(n).then((c) => c && c.numero), GOFO);
  verifier('le nouveau colis se retrouve par son numéro GOFO (associé)', /^GSE-/.test(nouveau || ''), true);
  l = await ouvrirFiche(page, nouveau);
  verifier('sa fiche : le numéro GOFO en dernier kilomètre, et la commande à part',
           [l.filter((x) => x.numero === GOFO).map((x) => x.details[0])[0],
            await page.$eval('[data-fiche-suivis] dl', (d) => d.textContent.indexOf('TMSC26111503190730') >= 0)],
           ['Dernier kilomètre · GOFO · Ajouté par l’équipe', true]);
  await page.keyboard.press('Escape');

  console.log(`[${mode}] 6. L'étiquette`);
  const et = await page.evaluate(() => {
    const n = window.GoshipImpression.etiquette({ numero: 'GSE-9999-HT', suivi_transporteur: 'GFUS01084459470467',
      suivis_associes: [{ numero: 'YT2632001001404730', transporteur: 'Yun Express', type: 'initial' }],
      nom_client: 'X', adresse_client: 'ADRESSE PERSONNELLE' });
    const seul = window.GoshipImpression.etiquette({ numero: 'GSE-9998-HT', suivi_transporteur: 'TBA123456789' });
    return { plusieurs: Array.from(n.querySelectorAll('.et__meta')).map((m) => m.textContent),
             seul: Array.from(seul.querySelectorAll('.et__meta')).map((m) => m.textContent).filter((t) => /Suivi/.test(t)),
             adresse: n.textContent.indexOf('ADRESSE PERSONNELLE') >= 0 };
  });
  verifier('plusieurs numéros : chacun dit ce qu\'il est (reçu, initial)',
           et.plusieurs.filter((t) => /Suivi/.test(t)),
           ['Suivi reçu : GFUS01084459470467', 'Suivi initial (Yun Express) : YT2632001001404730']);
  verifier('un seul numéro : l\'étiquette de toujours', et.seul, ['Suivi vendeur : TBA123456789']);
  verifier('jamais l\'adresse personnelle du client', et.adresse, false);
}

const navigateur = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--no-sandbox'] });
try {
  // ---- Contre la base locale --------------------------------------------------------------
  const config = `window.GOSHIP_CONFIG={supabaseUrl:${JSON.stringify(BASE)},supabaseKey:'cle-publique-essai'};`;
  const ctx = await contexte(navigateur, config);
  const page = await ctx.newPage();
  surveiller(page);
  await connecterEquipe(page, 'equipe@goship.test', 'admin-essai-1');
  const codeMarie = await page.evaluate(() => window.GoshipAPI.admin.trouverColis('GSE-1002-HT').then((c) => c.code_client));
  await parcours(page, 'base', 'GSE-1002-HT', 'GSE-1026-HT', codeMarie);

  console.log('\n[base] 7. « Annoncer un achat » (Mon compte) avec la commande et le numéro GOFO');
  // Une session à part : dans le même navigateur, la cliente remplacerait la session de l'équipe
  const ctxClient = await contexte(navigateur, config);
  const cl = await ctxClient.newPage();
  surveiller(cl);
  await cl.goto(SITE + '/index.html');
  await cl.waitForFunction(() => window.GoshipAPI);
  await cl.evaluate(() => window.GoshipAPI.connecter('jean@exemple.com', 'jean-essai-1'));
  await cl.goto(SITE + '/mon-compte.html');
  await cl.waitForSelector('[data-panneau-achats]:not([hidden])');
  await cl.click('[data-action="annoncer-achat"]');
  const suiviClient = 'YT' + String(Date.now()).slice(-12);
  const gofoClient = 'GFUS' + String(Date.now()).slice(-12);
  await cl.fill('[data-form="achat"] [name="magasin"]', 'SHEIN');
  await cl.fill('[data-form="achat"] [name="description"]', 'Robes');
  await cl.fill('[data-form="achat"] [name="suivi"]', suiviClient);
  await cl.fill('[data-form="achat"] [name="numero_commande"]', COMMANDE);
  await cl.click('[data-achat-autre] summary');
  await cl.fill('[data-form="achat"] [name="suivi2"]', gofoClient);
  await cl.fill('[data-form="achat"] [name="transporteur2"]', 'GOFO');
  await capture(cl, 'base-annoncer');
  await cl.click('[data-form="achat"] [data-envoyer]');
  await cl.waitForSelector('[data-achat-ok]:not([hidden])', { timeout: 10000 });
  verifier('l\'achat est annoncé', await cl.$eval('[data-achat-ok]', (n) => n.textContent.trim().length > 0), true);
  await ctxClient.close();

  await page.click('[data-onglet-vue="prealertes"]');
  await page.waitForFunction((n) => document.querySelector('[data-vue="prealertes"]').textContent.indexOf(n) >= 0, gofoClient,
                             { timeout: 10000 });
  const cellule = await page.$eval('[data-vue="prealertes"]', (v, n) => {
    const tr = Array.from(v.querySelectorAll('tr')).filter((t) => t.textContent.indexOf(n) >= 0)[0];
    return tr ? tr.cells[0].textContent : '';
  }, suiviClient);
  verifier('l\'onglet Pré-alertes montre le numéro GOFO, son type et la commande',
           [cellule.indexOf(gofoClient + ' · GOFO · Dernier kilomètre') >= 0, cellule.indexOf('Commande ' + COMMANDE) >= 0], [true, true]);
  const scan = await page.evaluate((n) => window.GoshipAPI.admin.prealertesDuSuivi(n).then((l) => l.length), gofoClient);
  verifier('le poste de scan trouve la pré-alerte par le numéro GOFO', scan, 1);

  console.log('\n[base] 8. L\'équipe complète une pré-alerte (onglet Pré-alertes > Modifier)');
  await page.click('[data-onglet-vue="prealertes"]');
  await page.waitForSelector(`[data-vue="prealertes"] tr:has-text("${suiviClient}") [data-prealerte-modifier]`, { timeout: 10000 });
  // La liste se recharge en ouvrant l'onglet : un « locator » retrouve la ligne redessinée
  await page.locator(`[data-vue="prealertes"] tr:has-text("${suiviClient}") [data-prealerte-modifier]`).click();
  await page.waitForSelector('[data-dialogue="prealerte-modifier"][open] [data-suivis-autres]:not([hidden])');
  const dm = '[data-dialogue="prealerte-modifier"]';
  verifier('la fenêtre reprend la commande et le numéro GOFO',
           [await page.$eval(`${dm} [name="numero_commande"]`, (i) => i.value),
            await page.$$eval(`${dm} [data-suivi-numero]`, (l) => l.map((i) => i.value))], [COMMANDE, [gofoClient]]);
  await page.click(`${dm} [data-suivi-ajouter-ligne]`);
  const champs = await page.$$(`${dm} [data-suivi-numero]`);
  await champs[1].fill('CNXX' + String(Date.now()).slice(-8));
  await page.fill(`${dm} [name="numero_commande"]`, 'TMSC-CORRIGE-1');
  await page.click(`${dm} [data-envoyer]`);
  await page.waitForFunction(() => !document.querySelector('[data-dialogue="prealerte-modifier"]').open, null, { timeout: 10000 });
  const pa = await page.evaluate((n) => window.GoshipAPI.admin.prealertesDuSuivi(n).then((l) => l[0]), gofoClient);
  verifier('… enregistré : la commande corrigée et deux autres numéros',
           [pa.numero_commande, pa.suivis_associes.length], ['TMSC-CORRIGE-1', 2]);
  await ctx.close();

  // ---- En démonstration --------------------------------------------------------------------
  const ctxDemo = await contexte(navigateur, 'window.GOSHIP_CONFIG={};');
  const demo = await ctxDemo.newPage();
  surveiller(demo);
  await connecterEquipe(demo, 'admin@goship.demo', 'demo1234');
  await demo.evaluate(() => window.GoshipAPI.admin.exemples());
  const ex = await demo.evaluate(() => window.GoshipAPI.admin.colis({ parPage: 50 }).then((r) => r.lignes.map((c) => ({ n: c.numero, code: c.code_client }))));
  await demo.reload();
  await demo.waitForSelector('[data-ecran="tableau"]:not([hidden])');
  await parcours(demo, 'demo', ex[0].n, ex[1].n, ex[0].code);
  await ctxDemo.close();
} finally {
  await navigateur.close();
}

console.log('\nErreurs JavaScript : ' + (erreursJs.length ? erreursJs.join(' | ') : 'aucune'));
verifier('aucune erreur JavaScript', erreursJs, []);
verifier('aucune requête vers la base de production', appelsProduction, 0);
console.log(`\n${resultats.length} vérifications, ${resultats.filter(Boolean).length} réussies.`);
process.exit(resultats.every(Boolean) ? 0 : 1);
