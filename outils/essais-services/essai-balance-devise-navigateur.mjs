// Éprouve la Balance d'une facture et la devise de paiement (outils/supabase-balance-devise.sql)
// dans un vrai navigateur, en mode démonstration (config vide) : le formulaire « Enregistrer un
// colis » (devise HTG, taux saisi à la main : la démo n'a pas de comptabilité), la fenêtre de
// la facture (balance et motif, aperçu du total), sa fiche, la fenêtre « Encaisser », la facture
// imprimée (français et anglais) et la traduction des phrases à trous à l'écran.
// Rien ne touche la base de production : config.js est remplacé, *.supabase.co coupé (et compté).
//
//     cd <racine du site> && python3 -m http.server 8765 --bind 127.0.0.1 &
//     node outils/essais-services/essai-balance-devise-navigateur.mjs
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
const texte = (page, sel) => page.$eval(sel, (n) => n.textContent.replace(/\s+/g, ' ').trim());
const visible = (page, sel) => page.$eval(sel, (n) => !n.hidden && !n.closest('[hidden]'));

const navigateur = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--no-sandbox'] });
try {
  const ctx = await navigateur.newContext({ viewport: { width: 1440, height: 960 }, locale: 'fr-FR', bypassCSP: true,
                                            deviceScaleFactor: CAPTURES ? 2 : 1 });
  await ctx.route('**/assets/js/config.js', (r) => r.fulfill({ contentType: 'application/javascript', body: 'window.GOSHIP_CONFIG={};' }));
  await ctx.route(/supabase\.co/, (r) => { appelsProduction++; return r.abort(); });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => erreursJs.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) erreursJs.push(m.text()); });

  await page.goto(SITE + '/admin.html');
  await page.evaluate(() => { try { localStorage.setItem('gse-tableau-langue', 'fr'); } catch (e) { /* rien */ } });
  await page.waitForSelector('[data-form="admin-connexion"]', { state: 'visible' });
  await page.fill('#adm-email', 'admin@goship.demo');
  await page.fill('#adm-mdp', 'demo1234');
  await page.click('[data-form="admin-connexion"] [data-envoyer]');
  await page.waitForSelector('[data-ecran="tableau"]:not([hidden])');
  await page.evaluate(() => window.GoshipAPI.admin.exemples());
  await page.reload();
  await page.waitForSelector('[data-ecran="tableau"]:not([hidden])');
  const client = await page.evaluate(() => window.GoshipAPI.admin.clients({ parPage: 50 })
    .then((r) => r.lignes.filter((c) => c.email === 'marie-ange@exemple.com')[0].code));

  console.log('1. Enregistrer un colis payé en gourdes');
  await page.click('[data-onglet-vue="colis"]');
  await page.evaluate((c) => document.dispatchEvent(new CustomEvent('goship:nouveau-colis', { detail: { code: c } })), client);
  const f = '[data-form="colis"]';
  await page.waitForSelector(`${f} [data-bloc-devise="colis"]:not([hidden])`);
  verifier('le choix de la devise est là, en dollars par défaut',
           await page.$eval(`${f} [data-devise-choix]`, (s) => s.value), 'USD');
  await page.fill(`${f} [name="description"]`, 'Chaussures');
  await page.fill(`${f} [name="poids_lb"]`, '4');
  await page.fill(`${f} [name="lieu"]`, 'Miami (Medley), FL');
  await page.fill(`${f} [name="destination"]`, 'Jacmel');
  if (await page.$(`${f} [name="prevenir"]:checked`)) await page.uncheck(`${f} [name="prevenir"]`);
  await page.selectOption(`${f} [data-devise-choix]`, 'HTG');
  verifier('HTG sans taux vérifié (démo) : la case « à la main » se coche, l\'aide le dit',
           [await page.$eval(`${f} [data-devise-manuel]`, (c) => c.checked), await texte(page, `${f} [data-devise-aide]`)],
           [true, 'Aucun taux vérifié pour HTG dans Comptabilité > Taux : saisissez le taux à la main.']);
  await page.click(`${f} [data-envoyer]`);
  verifier('sans taux : l\'enregistrement ne part pas', await texte(page, `${f} [data-form-erreur]`),
           'Indiquez le taux de change : combien de HTG pour 1 USD (ex. 132,50).');
  await page.fill(`${f} [data-devise-taux-saisi]`, '132,8261');
  verifier('l\'équivalent du prix (4 lb × 5 $ = 20 $) s\'affiche',
           await texte(page, `${f} [data-devise-equivalent]`), 'Soit 2 656,52 HTG pour 20,00 $ (1 USD = 132,8261 HTG).');
  await capture(page, '1-colis-devise');
  await page.click(`${f} [data-envoyer]`);
  await page.waitForFunction(() => !document.querySelector('[data-dialogue="colis"]').open
    || !document.querySelector('[data-form="colis"] [data-form-erreur]').hidden, null, { timeout: 15000 });
  verifier('le colis est enregistré', await page.$eval('[data-dialogue="colis"]', (d) => d.open
    ? d.querySelector('[data-form-erreur]').textContent : ''), '');
  await page.waitForTimeout(600);
  const fa = await page.evaluate(() => window.GoshipAPI.admin.factures({ parPage: 1000 })
    .then((r) => r.lignes.filter((x) => x.devise_paiement === 'HTG')[0]));
  verifier('sa facture : 20 $, devise HTG au taux saisi, source manuel',
           [fa && fa.montant_usd, fa && fa.taux_paiement, fa && fa.taux_source], [20, 132.8261, 'manuel']);

  console.log('2. La balance, depuis la fenêtre de la facture');
  await page.click('[data-onglet-vue="factures"]');
  await page.waitForFunction((n) => Array.from(document.querySelectorAll('[data-lignes="factures"] tr'))
    .some((tr) => tr.textContent.indexOf(n) >= 0), fa.numero, { timeout: 10000 });
  await (await (await page.$(`[data-lignes="factures"] tr:has-text("${fa.numero}")`)).$('td:nth-child(2)')).click();
  await page.waitForSelector('[data-dialogue="fiche"][open]');
  await page.click('[data-dialogue="fiche"][open] button:has-text("Détails")');
  const ff = '[data-form="facture"]';
  await page.waitForSelector(`${ff} [data-bloc-balance]:not([hidden])`);
  verifier('la devise de la facture est reprise, figée', [await page.$eval(`${ff} [data-devise-choix]`, (s) => s.value),
           /^Taux figé sur la facture le .+ : 1 USD = 132,8261 HTG \(saisi à la main\)\.$/.test(await texte(page, `${ff} [data-devise-aide]`))],
           ['HTG', true]);
  await page.fill(`${ff} [data-balance]`, '25');
  verifier('aperçu : balance ajoutée 25 $, total 45 $, reste en HTG au taux figé',
           [await texte(page, '[data-recap="ajoutee"]'), await texte(page, '[data-recap="grand"]'),
            await texte(page, '[data-recap-devise-libelle]'), await texte(page, '[data-recap="devise"]')],
           ['25,00 $', '45,00 $', 'Reste à payer en HTG (1 USD = 132,8261)', '5 977,17 HTG']);
  await page.click(`${ff} button[type="submit"]`);
  verifier('sans motif : refusé avant de partir', await texte(page, `${ff} [data-form-erreur]`),
           'Indiquez le motif de la balance (5 caractères au moins) : il est gardé au journal.');
  await page.fill(`${ff} [data-balance-motif]`, 'Solde impayé de novembre');
  await capture(page, '2-facture-balance');
  await page.click(`${ff} button[type="submit"]`);
  await page.waitForFunction(() => !document.querySelector('[data-dialogue="facture"]').open, null, { timeout: 15000 });
  const fb = await page.evaluate((id) => window.GoshipAPI.admin.factures({ parPage: 1000 })
    .then((r) => r.lignes.filter((x) => x.id === id)[0]), fa.id);
  verifier('enregistrée : total 45 $, balance 25 $, devise gardée', [fb.montant_usd, fb.balance_usd, fb.devise_paiement],
           [45, 25, 'HTG']);

  console.log('3. La fiche, « Encaisser », l\'impression');
  // La liste rechargée : la ligne porte le nouveau total
  await page.waitForFunction((n) => Array.from(document.querySelectorAll('[data-lignes="factures"] tr'))
    .some((tr) => tr.textContent.indexOf(n) >= 0 && tr.textContent.indexOf('45,00') >= 0), fa.numero, { timeout: 10000 });
  await (await (await page.$(`[data-lignes="factures"] tr:has-text("${fa.numero}")`)).$('td:nth-child(2)')).click();
  await page.waitForSelector('[data-dialogue="fiche"][open]');
  const fiche = await texte(page, '[data-dialogue="fiche"][open]');
  verifier('la fiche montre la balance ajoutée et le reste en HTG',
           [fiche.indexOf('Balance ajoutée') >= 0, fiche.indexOf('Devise du client') >= 0, fiche.indexOf('5 977,17 HTG') >= 0],
           [true, true, true]);
  await page.click('[data-dialogue="fiche"][open] button:has-text("Encaisser")');
  await page.waitForSelector('[data-dialogue="paiement"][open]');
  verifier('« Encaisser » : la balance ajoutée et le reste en HTG',
           [await visible(page, '[data-paiement-ajoutee]'), await texte(page, '[data-paiement-recap="ajoutee"]'),
            await texte(page, '[data-paiement-recap="devise"]')], [true, '25,00 $', '5 977,17 HTG']);
  await capture(page, '3-encaisser');
  await page.keyboard.press('Escape');

  const papier = await page.evaluate((id) => window.GoshipAPI.admin.factures({ parPage: 1000 }).then((r) => {
    const x = r.lignes.filter((y) => y.id === id)[0];
    const lire = (langue) => Array.from(window.GoshipImpression.facture(x, null, { langue }).querySelectorAll('.fa__totaux tr'))
      .map((tr) => tr.textContent.replace(/\s+/g, ' ').trim());
    return { fr: lire('fr'), en: lire('en') };
  }), fa.id);
  verifier('facture imprimée (fr) : colis, frais, balance ajoutée, total, reste, en HTG, le taux',
           papier.fr.map((l) => l.replace(/\d{1,2} \S+ \d{4}/, 'DATE')),
           ['Total colis20,00 $US', 'Frais de service0,00 $US', 'Balance ajoutée25,00 $US', 'Grand total45,00 $US',
            'Balance45,00 $US', 'À payer en HTG5 977,17 HTG', '1 USD = 132,8261 HTG, taux du DATE'].map((l) => l.replace(/ /g, ' ')));
  verifier('facture imprimée (en) : « Added balance », « Amount due in HTG »',
           [papier.en[2].indexOf('Added balance') === 0, papier.en[5].indexOf('Amount due in HTG') === 0], [true, true]);

  console.log('4. Le tableau de bord en anglais');
  await page.evaluate(() => { localStorage.setItem('gse-tableau-langue', 'en'); });
  await page.reload();
  await page.waitForSelector('[data-ecran="tableau"]:not([hidden])');
  await page.click('[data-onglet-vue="colis"]');
  await page.evaluate((c) => document.dispatchEvent(new CustomEvent('goship:nouveau-colis', { detail: { code: c } })), client);
  await page.waitForSelector(`${f} [data-bloc-devise="colis"]:not([hidden])`);
  await page.fill(`${f} [name="poids_lb"]`, '2');
  await page.selectOption(`${f} [data-devise-choix]`, 'DOP');
  await page.fill(`${f} [data-devise-taux-saisi]`, '61,1');
  await page.waitForTimeout(300);
  verifier('les phrases à trous sont traduites', [await texte(page, `${f} label[for="col-devise"]`),
           await texte(page, `${f} [data-devise-taux-libelle]`), await texte(page, `${f} [data-devise-equivalent]`)],
           ['Client\'s payment currency', 'Rate (DOP per 1 USD)', 'That is 611,00 DOP for 10,00 $ (1 USD = 61,1 DOP).']);
  await capture(page, '4-anglais');
  await ctx.close();
} finally {
  await navigateur.close();
}

console.log('\nErreurs JavaScript : ' + (erreursJs.length ? erreursJs.join(' | ') : 'aucune'));
verifier('aucune erreur JavaScript', erreursJs, []);
verifier('aucune requête vers la base de production', appelsProduction, 0);
console.log(`\n${resultats.length} vérifications, ${resultats.filter(Boolean).length} réussies.`);
process.exit(resultats.every(Boolean) ? 0 : 1);
