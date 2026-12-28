// Banc d'essai de l'estimation du prix (section [data-estimation], assets/js/estimation.js),
// sur l'accueil et la page Tarifs, en français et dans les trois traductions.
//
// Il vérifie que le pays fait la liste des villes (celles de lieux.js, et seulement elles), que
// le calcul est celui des exemples de la page Tarifs (poids exact × tarif + frais de service,
// avec les chiffres d'API.tarifs), que les saisies fausses sont refusées avec leur phrase, que le
// maritime ne donne aucun prix, et que les montants suivent la langue de la page.
//
// Aucun appel à Supabase : config.js est remplacé et toute requête vers supabase.co est coupée.
//
// Lancement (depuis la racine du site) :
//     python3 -m http.server 8765 --bind 127.0.0.1 &
//     node outils/essais-services/essai-estimation-navigateur.mjs
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const SITE = process.env.SITE || 'http://127.0.0.1:8765';
const S = '[data-estimation] ';
let total = 0, ratees = 0;
function verifier(ok, libelle) {
  total += 1;
  if (!ok) ratees += 1;
  console.log((ok ? '  OK   ' : '  RATÉ ') + libelle);
}

const navigateur = await chromium.launch();
async function ouvrir(page, largeur = 1280, hauteur = 900) {
  const ctx = await navigateur.newContext({ viewport: { width: largeur, height: hauteur } });
  await ctx.route('**/assets/js/config.js*', (r) => r.fulfill({ contentType: 'application/javascript', body: 'window.GOSHIP_CONFIG = {};' }));
  await ctx.route(/supabase\.co|googletagmanager|google-analytics|challenges\.cloudflare/, (r) => r.abort());
  const p = await ctx.newPage();
  p.erreurs = [];
  p.on('pageerror', (e) => p.erreurs.push(e.message));
  await p.goto(SITE + '/' + page, { waitUntil: 'load' });
  await p.waitForFunction(() => !!document.querySelector('[data-estimation] select[name=ville] option'));
  return p;
}
async function estimer(p, pays, ville, poids) {
  await p.selectOption(S + 'select[name=pays]', pays);
  if (ville) await p.selectOption(S + 'select[name=ville]', ville);
  await p.fill(S + 'input[name=poids]', poids);
  await p.click(S + 'button[type=submit]');
}
// Les montants en français ont des espaces insécables (« 30,00 $US ») : ramenés à des espaces simples
const texte = async (p, sel) => (await p.locator(sel).innerText()).replace(/\s/g, ' ');
const visible = (p, sel) => p.locator(sel).isVisible();

console.log('\n1. L\'accueil : pays, villes et calcul');
let p = await ouvrir('index.html');
verifier(await p.locator('[data-estimation]').count() === 1, 'une section d\'estimation sur l\'accueil');
verifier(await p.locator(S + 'select[name=ville]').isDisabled(), 'sans pays, la ville est fermée');
const lieux = await p.evaluate(() => {
  const R = window.GoshipLieux.REGIONS, compter = (c) => Object.keys(R[c]).reduce((n, k) => n + R[c][k].length, 0);
  return { HT: compter('HT'), DO: compter('DO'), tarifs: window.GoshipAPI.tarifs };
});
await p.selectOption(S + 'select[name=pays]', 'HT');
verifier(await p.locator(S + 'select[name=ville] option[value]:not([value=""])').count() === lieux.HT, `Haïti : les ${lieux.HT} villes de lieux.js`);
verifier(await p.locator(S + 'select[name=ville] option[value="Santiago de los Caballeros"]').count() === 0, 'Haïti : aucune ville dominicaine');
await p.selectOption(S + 'select[name=pays]', 'DO');
verifier(await p.locator(S + 'select[name=ville] option[value]:not([value=""])').count() === lieux.DO, `République dominicaine : les ${lieux.DO} villes de lieux.js`);
verifier(await visible(p, '[data-estim-arrivee="DO"]') && !(await visible(p, '[data-estim-arrivee="HT"]')), 'la route mène à la République dominicaine');
verifier(lieux.tarifs.parLivre === 5 && lieux.tarifs.fraisService === 10, 'les chiffres viennent d\'API.tarifs (5 $ la livre, 10 $ de frais)');

await estimer(p, 'HT', 'Port-au-Prince', '4');
verifier(await texte(p, '[data-estim-total]') === '30,00 $US', '4 lb : 30,00 $US, comme l\'exemple de la page Tarifs');
verifier(await texte(p, '[data-estim-transport]') === '20,00 $US' && await texte(p, '[data-estim-frais]') === '10,00 $US', 'le détail : transport 20,00 $US, frais de service 10,00 $US');
await estimer(p, 'HT', 'Port-au-Prince', '12');
verifier(await texte(p, '[data-estim-total]') === '70,00 $US', '12 lb : 70,00 $US, comme l\'exemple de la page Tarifs');
await estimer(p, 'DO', 'Santiago de los Caballeros', '4,5');
verifier(await texte(p, '[data-estim-total]') === '32,50 $US', '4,5 lb (virgule) : 32,50 $US, même prix en République dominicaine');
await estimer(p, 'DO', 'Santiago de los Caballeros', '2.25 lb');
verifier(await texte(p, '[data-estim-total]') === '21,25 $US' && (await texte(p, '[data-estim-calcul]')).startsWith('2,25 lb'), '2.25 lb (point et unité) : poids exact, 21,25 $US');

console.log('\n2. Les saisies refusées');
p = await ouvrir('index.html', 390, 844);
await p.click(S + 'button[type=submit]');
verifier(await texte(p, '[data-estim-erreur]') === 'Choisissez le pays de destination.', 'sans pays : la phrase du pays');
await p.selectOption(S + 'select[name=pays]', 'HT');
await p.click(S + 'button[type=submit]');
verifier(await texte(p, '[data-estim-erreur]') === 'Choisissez la ville de livraison.', 'sans ville : la phrase de la ville');
for (const poids of ['', '0', '-3', 'abc', '10001']) {
  await estimer(p, 'HT', 'Jacmel', poids);
  verifier((await texte(p, '[data-estim-erreur]')).startsWith('Entrez un poids') && !(await visible(p, '[data-estim-resultat]')),
           `poids « ${poids} » refusé, aucun prix`);
}
await estimer(p, 'HT', 'Jacmel', '10000');
verifier(await texte(p, '[data-estim-total]') === '50 010,00 $US' && !(await visible(p, '[data-estim-erreur]')), '10 000 lb, la borne de la base : accepté');
verifier(p.erreurs.length === 0, 'aucune erreur JavaScript');

console.log('\n3. Le fret maritime : sur devis');
p = await ouvrir('tarifs.html');
verifier(await p.locator('[data-estimation]').count() === 1, 'une section d\'estimation sur la page Tarifs');
await estimer(p, 'HT', 'Les Cayes', '5');
await p.selectOption(S + 'select[name=categorie]', 'maritime');
verifier(!(await visible(p, S + 'input[name=poids]')) && !(await visible(p, S + 'button[type=submit]')), 'ni poids ni bouton');
verifier(!(await visible(p, '[data-estim-resultat]')) && await visible(p, '[data-estim-maritime]'), 'aucun prix, l\'invitation à demander un devis');
verifier((await p.locator('[data-estim-maritime] a').getAttribute('href')) === 'contacts.html#contact', 'le lien mène au formulaire de devis');
await p.selectOption(S + 'select[name=categorie]', 'avion');
verifier(await visible(p, S + 'input[name=poids]') && !(await visible(p, '[data-estim-maritime]')), 'retour à l\'avion : le poids revient');
verifier(p.erreurs.length === 0, 'aucune erreur JavaScript');

console.log('\n4. Les traductions');
const attendus = { en: ['$30.00', 'Choose a city'], es: ['US$30.00', 'Elija una ciudad'], ht: ['30,00 $US', 'Chwazi yon vil'] };
for (const langue of Object.keys(attendus)) {
  p = await ouvrir(langue + '/index.html');
  await estimer(p, 'HT', 'Jacmel', '4');
  verifier(await texte(p, '[data-estim-total]') === attendus[langue][0], `${langue} : 4 lb = ${attendus[langue][0]}`);
  verifier(await p.locator(S + 'select[name=ville] option').first().innerText() === attendus[langue][1], `${langue} : « ${attendus[langue][1]} » traduit`);
  verifier(p.erreurs.length === 0, `${langue} : aucune erreur JavaScript`);
}

await navigateur.close();
console.log(`\n${total} vérifications, ${total - ratees} réussies.`);
process.exit(ratees ? 1 : 0);
