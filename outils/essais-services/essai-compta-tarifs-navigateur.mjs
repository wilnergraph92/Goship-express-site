// Éprouve, dans un vrai navigateur et en mode démonstration, la promotion sur le transport
// (outils/supabase-compta-tarifs.sql, copie démo dans api.js) : le bloc « Tarif du
// transport » de l'onglet Équipe (administrateur seulement), la fenêtre pour l'allumer,
// le formulaire « Nouveau colis » prérempli avec le tarif de la promotion, l'arrêt, et la
// traduction anglaise de ces textes.
//
// Aucun appel à Supabase : config.js est remplacé par une configuration vide (le mode démo
// s'active tout seul) et toute requête vers supabase.co est coupée (et comptée).
//
//     cd <racine du site> && python3 -m http.server 8765 --bind 127.0.0.1 &
//     node outils/essais-services/essai-compta-tarifs-navigateur.mjs
//
// CAPTURES=<dossier> enregistre les captures d'écran. GOSHIP_PLAYWRIGHT : chemin de Playwright.
import { createRequire } from 'node:module';

const exiger = createRequire(import.meta.url);
const { chromium } = exiger(process.env.GOSHIP_PLAYWRIGHT || 'playwright');
const SITE = process.env.SITE || 'http://127.0.0.1:8765';
const CAPTURES = process.env.CAPTURES || '';
const resultats = [];
let appelsSupabase = 0;
const erreursJs = [];

function verifier(titre, obtenu, attendu) {
  const bon = JSON.stringify(obtenu) === JSON.stringify(attendu);
  console.log('  ' + (bon ? 'OK  ' : 'RATÉ') + ' ' + titre.padEnd(76) + ' ' + (bon ? '' : JSON.stringify(obtenu)));
  if (!bon) console.log('       attendu : ' + JSON.stringify(attendu));
  resultats.push(bon);
}

async function capture(page, nom) {
  if (CAPTURES) await page.screenshot({ path: `${CAPTURES}/${nom}.png`, fullPage: false });
}

async function connecter(page, email) {
  await page.goto(SITE + '/admin.html');
  await page.waitForSelector('[data-form="admin-connexion"]', { state: 'visible' });
  await page.fill('#adm-email', email);
  await page.fill('#adm-mdp', 'demo1234');
  await page.click('[data-form="admin-connexion"] [data-envoyer]');
  await page.waitForSelector('[data-ecran="tableau"]:not([hidden])');
}

async function onglet(page, vue) {
  await page.click(`[data-onglet-vue="${vue}"]`);
  await page.waitForSelector(`[data-vue="${vue}"]:not([hidden])`);
}

const texte = (page, sel) => page.$eval(sel, (n) => n.innerText.replace(/\s+/g, ' ').trim());
const visible = (page, sel) => page.$eval(sel, (n) => !n.closest('[hidden]') && n.offsetParent !== null);

// Le jour de Santo Domingo dans n jours, AAAA-MM-JJ
function jour(n) { return new Date(Date.now() - 4 * 36e5 + n * 864e5).toISOString().slice(0, 10); }
function jjmmaaaa(iso) { return iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4); }

const navigateur = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--no-sandbox'] });
try {
  const ctx = await navigateur.newContext({ viewport: { width: 1440, height: 960 }, locale: 'fr-FR',
                                            deviceScaleFactor: CAPTURES ? 2 : 1 });
  await ctx.route('**/assets/js/config.js', (r) => r.fulfill({ contentType: 'application/javascript', body: 'window.GOSHIP_CONFIG={};' }));
  await ctx.route(/supabase\.co/, (r) => { appelsSupabase++; return r.abort(); });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  const page = await ctx.newPage();
  page.on('pageerror', (e) => erreursJs.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !/supabase|fonts|ERR_FAILED/.test(m.text())) erreursJs.push(m.text()); });

  console.log('1. L\'onglet Équipe (administrateur) : aucune promotion');
  await connecter(page, 'admin@goship.demo');
  await page.evaluate(() => window.GoshipAPI.admin.exemples());
  await page.reload();
  await page.waitForSelector('[data-ecran="tableau"]:not([hidden])');
  await onglet(page, 'equipe');
  await page.waitForSelector('[data-promotion]:not([hidden])');
  verifier('le bloc dit le tarif normal et « Aucune promotion »', await texte(page, '[data-promotion] p'),
    'Tarif du transport : 5,00 $ / lb (tarif normal) · Aucune promotion');
  verifier('le bouton « Éteindre » est caché', await visible(page, '[data-action="promotion-arreter"]'), false);
  await capture(page, '1-equipe-sans-promotion');

  console.log('\n2. Allumer la promotion');
  await page.click('[data-action="promotion-regler"]');
  await page.waitForSelector('[data-dialogue="promotion"][open]');
  await page.fill('#promotion-tarif', 'abc');
  await page.click('[data-form="promotion"] button[type="submit"]');
  verifier('un tarif illisible est refusé dans la fenêtre', await visible(page, '[data-form="promotion"] [data-form-erreur]'), true);
  await page.fill('#promotion-tarif', '4,90');
  await page.fill('#promotion-fin', jour(30));
  await page.fill('#promotion-motif', 'Promotion de fin d\'année');
  await capture(page, '2-fenetre-promotion');
  await page.click('[data-form="promotion"] button[type="submit"]');
  await page.waitForSelector('[data-dialogue="promotion"]', { state: 'hidden' });
  await page.waitForSelector('[data-promotion-allumee]:not([hidden])');
  verifier('le bloc dit la promotion et son dernier jour', await texte(page, '[data-promotion] p'),
    `Tarif du transport : 5,00 $ / lb (tarif normal) · Promotion 4,90 $ / lb jusqu’au ${jjmmaaaa(jour(30))} inclus`);
  verifier('le bouton « Éteindre » apparaît', await visible(page, '[data-action="promotion-arreter"]'), true);
  await capture(page, '3-equipe-promotion');

  console.log('\n3. « Nouveau colis » prend le tarif de la promotion');
  await onglet(page, 'colis');
  await page.click('[data-action="nouveau-colis"]');
  await page.waitForSelector('[data-dialogue="colis"][open]');
  await page.waitForFunction(() => !document.querySelector('[data-aide-promotion]').hidden);
  verifier('le tarif est prérempli à 4,90', await page.inputValue('[data-tarif-lb]'), '4,90');
  verifier('l\'aide dit la promotion en cours', await texte(page, '[data-aide-promotion]'),
    `Promotion en cours : 4,90 $ / lb jusqu’au ${jjmmaaaa(jour(30))} inclus`);
  await page.fill('#col-poids', '10,3');
  await page.waitForTimeout(150);
  verifier('aperçu du prix : 10,3 lb × 4,90 = 50,47', await page.inputValue('[data-prix-colis]'), '50,47');
  await capture(page, '4-nouveau-colis-promotion');
  await page.click('[data-dialogue="colis"] [data-action="fermer"]');
  if (await page.$('[data-dialogue="abandon"][open]')) await page.click('[data-abandon-confirmer]');
  await page.waitForSelector('[data-dialogue="colis"]', { state: 'hidden' });

  console.log('\n4. En anglais');
  await page.selectOption('[data-langue-tableau]', 'en');
  await onglet(page, 'equipe');
  await page.waitForTimeout(200);
  verifier('le bloc est traduit', await texte(page, '[data-promotion] p'),
    `Shipping rate: 5,00 $ / lb (standard rate) · Promotion 4,90 $ / lb until ${jjmmaaaa(jour(30))} inclusive`);
  verifier('les boutons sont traduits', [await texte(page, '[data-action="promotion-regler"]'), await texte(page, '[data-action="promotion-arreter"]')],
    ['Start or change the promotion', 'End the promotion']);
  await page.selectOption('[data-langue-tableau]', 'fr');

  console.log('\n5. Le gérant ne voit pas le réglage');
  // Même navigateur, mêmes données démo : on se déconnecte et on revient en gérant
  await page.evaluate(() => window.GoshipAPI.deconnecter());
  await connecter(page, 'gerant@goship.demo');
  await onglet(page, 'equipe');
  await page.waitForTimeout(300);
  verifier('gérant : le bloc « Tarif du transport » reste caché', await page.$eval('[data-promotion]', (n) => n.hidden), true);
  await onglet(page, 'colis');
  await page.click('[data-action="nouveau-colis"]');
  await page.waitForSelector('[data-dialogue="colis"][open]');
  await page.waitForFunction(() => !document.querySelector('[data-aide-promotion]').hidden);
  verifier('gérant : le formulaire prend quand même 4,90', await page.inputValue('[data-tarif-lb]'), '4,90');
  await page.click('[data-dialogue="colis"] [data-action="fermer"]');
  if (await page.$('[data-dialogue="abandon"][open]')) await page.click('[data-abandon-confirmer]');
  await page.evaluate(() => window.GoshipAPI.deconnecter());
  await connecter(page, 'admin@goship.demo');

  console.log('\n6. Éteindre');
  await onglet(page, 'equipe');
  await page.click('[data-action="promotion-arreter"]');
  await page.waitForSelector('[data-dialogue="motif"][open]');
  await page.fill('#motif-texte', 'fin de la promotion');
  await page.click('[data-motif-valider]');
  await page.waitForSelector('[data-promotion-aucune]:not([hidden])');
  verifier('le bloc redit « Aucune promotion »', await texte(page, '[data-promotion] p'),
    'Tarif du transport : 5,00 $ / lb (tarif normal) · Aucune promotion');
  await onglet(page, 'colis');
  await page.click('[data-action="nouveau-colis"]');
  await page.waitForSelector('[data-dialogue="colis"][open]');
  await page.waitForTimeout(500);
  verifier('le formulaire reprend 5 $', [await page.inputValue('[data-tarif-lb]'),
    await page.$eval('[data-aide-promotion]', (n) => n.hidden)], ['5', true]);

  verifier('aucune requête vers Supabase', appelsSupabase, 0);
  verifier('aucune erreur JavaScript', erreursJs, []);
} finally {
  await navigateur.close();
}
const n = resultats.filter(Boolean).length;
console.log('\n' + resultats.length + ' vérifications, ' + n + ' réussies.');
process.exit(n === resultats.length ? 0 : 1);
