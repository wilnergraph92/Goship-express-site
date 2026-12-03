// Éprouve les comptes uniques (outils/supabase-comptes-uniques.sql) dans un vrai navigateur, en
// mode démonstration (config vide) : l'inscription (numéro invalide, numéro ou adresse déjà pris →
// message neutre et ses trois boutons), « Mon compte » (état du numéro, changement par code SMS,
// reconnexion exigée, numéro déjà pris), puis le tableau de bord : « Gestion des doublons »,
// comparaison, fusion confirmée (motif, code du compte archivé), fiche du client, réglages de
// l'onglet Équipe, et le tout en anglais.
// Rien ne touche la base de production : config.js est remplacé, *.supabase.co coupé (et compté).
//
//     cd <racine du site> && python3 -m http.server 8765 --bind 127.0.0.1 &
//     node outils/essais-services/essai-comptes-uniques-navigateur.mjs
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

const PHRASE = 'Ce numéro de téléphone ou cette adresse email est peut-être déjà associé à un compte GoShip Express. ' +
  'Veuillez vous connecter ou récupérer votre compte existant.';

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

async function contexte(navigateur, largeur, hauteur) {
  const ctx = await navigateur.newContext({ viewport: { width: largeur, height: hauteur }, locale: 'fr-FR', bypassCSP: true,
                                            deviceScaleFactor: CAPTURES ? 2 : 1 });
  await ctx.route('**/assets/js/config.js', (r) => r.fulfill({ contentType: 'application/javascript', body: 'window.GOSHIP_CONFIG={};' }));
  await ctx.route(/supabase\.co/, (r) => { appelsProduction++; return r.abort(); });
  return ctx;
}
function surveiller(page) {
  page.on('pageerror', (e) => erreursJs.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) erreursJs.push(m.text()); });
}

// Le formulaire d'inscription rempli (sans l'envoyer)
async function remplir(page, nom, telephone, email) {
  await page.goto(SITE + '/inscription.html');
  await page.click('[data-action="methode-formulaire"]').catch(() => {});
  await page.fill('#ins-nom', nom);
  await page.fill('#ins-naissance', '15/05/1990');
  await page.selectOption('#ins-sexe', 'F');
  await page.selectOption('#ins-document', 'passeport');
  await page.fill('#ins-numero-document', 'AB123456');
  await page.selectOption('#ins-pays', 'HT');
  await page.selectOption('#ins-region', { index: 1 });
  await page.selectOption('#ins-ville', { index: 1 });
  await page.fill('#ins-adresse', '12 rue Capois');
  await page.fill('#ins-tel', telephone);
  await page.fill('#ins-email', email);
  await page.fill('#ins-mdp', 'motdepasse1');
}

const navigateur = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--no-sandbox'] });
try {
  console.log('1. L\'inscription (téléphone, 390 px)');
  const cc = await contexte(navigateur, 390, 844);
  const pc = await cc.newPage();
  surveiller(pc);
  await remplir(pc, 'Rose Pierre', '12', 'rose@exemple.com');
  await pc.click('[data-envoyer]');
  verifier('un numéro invalide est refusé avant l\'envoi, avec l\'indicatif demandé',
           [await texte(pc, '#erreur-ins-tel'), await pc.evaluate(() => document.activeElement.id)],
           ['Entrez un numéro de téléphone valide, avec l\'indicatif du pays (par exemple +509 3412 3456).', 'ins-tel']);
  await pc.fill('#ins-tel', '3712 3456');
  await pc.click('[data-envoyer]');
  await pc.waitForURL(/mon-compte\.html/, { timeout: 15000, waitUntil: 'load' });
  await pc.waitForTimeout(500);
  const rose = await pc.evaluate(() => window.GoshipAPI.profil());
  verifier('le compte est créé, le numéro local enregistré au format international',
           [rose && rose.telephone], ['+50937123456']);
  await pc.evaluate(() => window.GoshipAPI.deconnecter());

  await remplir(pc, 'Rose Autre', '+509 37 12 34 56', 'rose.autre@exemple.com');
  await pc.click('[data-envoyer]');
  await pc.waitForSelector('[data-compte-existe]:not([hidden])', { timeout: 10000 });
  verifier('même numéro, autre écriture : le message neutre, sans dire lequel est pris',
           [await texte(pc, '[data-compte-existe] p'), pc.url().indexOf('inscription.html') >= 0], [PHRASE, true]);
  verifier('ses trois boutons : se connecter, récupérer, contacter',
           await pc.$$eval('[data-compte-existe] a', (as) => as.map((a) => [a.textContent.trim(), a.getAttribute('href')])),
           [['Se connecter', 'connexion.html'], ['Récupérer mon compte', 'connexion.html#oubli'],
            ['Contacter le service client', 'contacts.html']]);
  verifier('aucune autre erreur affichée en même temps', await pc.$eval('[data-form="inscription"] [data-form-erreur]',
           (n) => n.hidden || !n.textContent.trim()), true);
  await capture(pc, '1-inscription-compte-existe');
  await remplir(pc, 'Rose Bis', '+509 3799 1111', 'ROSE@exemple.com');
  await pc.click('[data-envoyer]');
  await pc.waitForSelector('[data-compte-existe]:not([hidden])', { timeout: 10000 });
  verifier('même adresse (majuscules) : le même message neutre', await texte(pc, '[data-compte-existe] p'), PHRASE);
  const nombre = await pc.evaluate(() => JSON.parse(localStorage.getItem('gse-demo-donnees')).comptes
    .filter((c) => /rose/i.test(c.email || '')).length);
  verifier('aucun second compte n\'a été créé', nombre, 1);

  console.log('2. « Mon compte » : le numéro et son changement par code');
  await pc.goto(SITE + '/connexion.html');
  await pc.evaluate(() => window.GoshipAPI.connecter('rose@exemple.com', 'motdepasse1'));
  // Un second compte, pour le numéro déjà pris
  await pc.evaluate(() => {
    const d = JSON.parse(localStorage.getItem('gse-demo-donnees'));
    const r = d.comptes.filter((c) => c.email === 'rose@exemple.com')[0];
    const autre = JSON.parse(JSON.stringify(r));
    autre.id = 'cccccccc-0000-4000-8000-00000000c0de'; autre.code = 'GSE-7777';
    autre.email = 'jean@exemple.com'; autre.telephone = '+50937445566'; autre.telephone_e164 = '+50937445566';
    autre.nom_complet = 'Jean Louis';
    d.comptes.push(autre);
    localStorage.setItem('gse-demo-donnees', JSON.stringify(d));
  });
  await pc.goto(SITE + '/mon-compte.html');
  await pc.waitForSelector('[data-tel-etat]:not([hidden])', { timeout: 10000 });
  verifier('l\'état du numéro : pas encore confirmé, bouton « Confirmer mon numéro »',
           [await texte(pc, '[data-tel-etat-texte]'), await texte(pc, '[data-tel-bouton]')],
           ['Numéro pas encore confirmé.', 'Confirmer mon numéro']);
  await pc.click('[data-tel-bouton]');
  const ft = '[data-form="telephone"]';
  await pc.waitForSelector(`${ft}:not([hidden])`);
  await pc.fill('#tel-numero', '+509 3744 5566');
  await pc.click(`${ft} [data-envoyer]`);
  await pc.waitForSelector(`${ft} [data-form-erreur]:not([hidden])`, { timeout: 10000 });
  verifier('le numéro d\'un autre compte : message neutre, pas de code envoyé',
           [await texte(pc, `${ft} [data-form-erreur]`), await visible(pc, `${ft} [data-tel-etape="code"]`)],
           ['Ce numéro de téléphone est peut-être déjà associé à un compte GoShip Express. ' +
            'Utilisez un autre numéro ou contactez le service client.', false]);
  // Plus de dix minutes depuis la connexion : la reconnexion est demandée
  await pc.evaluate(() => localStorage.setItem('gse-demo-connecte-le', String(Date.now() - 3600e3)));
  await pc.fill('#tel-numero', '+509 3798 7654');
  await pc.click(`${ft} [data-envoyer]`);
  await pc.waitForSelector(`${ft} [data-tel-mdp]:not([hidden])`, { timeout: 10000 });
  verifier('connexion ancienne : le mot de passe est demandé',
           await texte(pc, `${ft} [data-form-erreur]`), 'Pour changer de numéro, tapez d\'abord votre mot de passe. ' +
           'Compte ouvert avec Google : déconnectez-vous, reconnectez-vous avec Google, puis recommencez.');
  await pc.fill(`${ft} [data-tel-mdp] input`, 'motdepasse1');
  await pc.click(`${ft} [data-envoyer]`);
  await pc.waitForSelector(`${ft} [data-tel-etape="code"]:not([hidden])`, { timeout: 10000 });
  verifier('le code est envoyé au nouveau numéro, écrit lisiblement',
           (await texte(pc, `${ft} [data-tel-envoye]`)).indexOf('+509 3798 7654') >= 0, true);
  verifier('« Renvoyer le code » attend un moment', await pc.$eval(`${ft} [data-action="renvoyer-code"]`, (b) => b.disabled), true);
  await capture(pc, '2-mon-compte-code');
  await pc.fill('#tel-code', '000000');
  await pc.click(`${ft} [data-envoyer]`);
  await pc.waitForSelector(`${ft} [data-form-erreur]:not([hidden])`);
  verifier('un mauvais code est refusé', await texte(pc, `${ft} [data-form-erreur]`),
           'Ce code n\'est pas le bon, ou il a expiré. Vérifiez-le, ou demandez-en un nouveau.');
  await pc.fill('#tel-code', '123456');
  await pc.click(`${ft} [data-envoyer]`);
  await pc.waitForFunction(() => /confirmé par SMS/.test(document.querySelector('[data-tel-etat-texte]').textContent), null, { timeout: 10000 });
  const tel = await pc.evaluate(() => window.GoshipAPI.monTelephone());
  verifier('le bon code : numéro changé et confirmé, formulaire refermé',
           [await texte(pc, '[data-tel-etat-texte]'), tel.telephone, !!tel.verifie_le, await visible(pc, ft)],
           ['Numéro confirmé par SMS.', '+50937987654', true, false]);
  await capture(pc, '2-mon-compte-confirme');
  await cc.close();

  console.log('3. Le tableau de bord : gestion des doublons');
  const ctx = await contexte(navigateur, 1440, 960);
  const page = await ctx.newPage();
  surveiller(page);
  await page.goto(SITE + '/admin.html');
  await page.evaluate(() => { try { localStorage.setItem('gse-tableau-langue', 'fr'); } catch (e) { /* rien */ } });
  await page.waitForSelector('[data-form="admin-connexion"]', { state: 'visible' });
  await page.fill('#adm-email', 'admin@goship.demo');
  await page.fill('#adm-mdp', 'demo1234');
  await page.click('[data-form="admin-connexion"] [data-envoyer]');
  await page.waitForSelector('[data-ecran="tableau"]:not([hidden])');
  await page.evaluate(() => window.GoshipAPI.admin.exemples());
  // Un doublon d'avant : la copie d'un client des exemples, même numéro, inscrite plus tard
  const paire = await page.evaluate(() => {
    const d = JSON.parse(localStorage.getItem('gse-demo-donnees'));
    const m = d.comptes.filter((c) => c.email === 'marie-ange@exemple.com')[0];
    const x = JSON.parse(JSON.stringify(m));
    x.id = 'dddddddd-0000-4000-8000-00000000d0b1'; x.code = 'GSE-9999'; x.email = 'marie.double@exemple.com';
    x.cree_le = new Date().toISOString(); x.doublon_a_revoir = true;
    d.comptes.push(x);
    localStorage.setItem('gse-demo-donnees', JSON.stringify(d));
    return { principal: m.code, secondaire: x.code, id: x.id, mid: m.id };
  });
  await page.reload();
  await page.waitForSelector('[data-ecran="tableau"]:not([hidden])');
  await page.click('[data-onglet-vue="clients"]');
  await page.waitForFunction(() => { const b = document.querySelector('[data-action="doublons"]');
    return b && !b.hidden && b.querySelector('[data-doublons-total]').textContent; }, null, { timeout: 10000 });
  verifier('le bouton « Gestion des doublons » montre le nombre à revoir',
           await texte(page, '[data-action="doublons"]'), 'Gestion des doublons 1');
  await page.click('[data-action="doublons"]');
  const dd = '[data-dialogue="doublons"]';
  await page.waitForSelector(`${dd}[open] [data-doublons-groupes] section`, { timeout: 10000 });
  const groupe = await texte(page, `${dd} [data-doublons-groupes] section h3`);
  verifier('un groupe « Même numéro », numéro masqué', /^Même numéro \+509 •+ •+\d{2}$/.test(groupe), true);
  verifier('le résumé', await texte(page, `${dd} [data-doublons-resume]`), '1 groupe · 1 compte marqué à revoir');
  await capture(page, '3-doublons');
  await page.click(`${dd} button:has-text("Comparer ${paire.principal} et ${paire.secondaire}")`);
  const df = '[data-dialogue="fusion"]';
  await page.waitForSelector(`${df}[open] [data-fusion-comptes] section`, { timeout: 10000 });
  verifier('la comparaison : le plus ancien gardé, l\'autre archivé',
           await page.$$eval(`${df} [data-fusion-comptes] h3`, (hs) => hs.map((h) => h.textContent)),
           [`Gardé · ${paire.principal}`, `Archivé · ${paire.secondaire}`]);
  verifier('cinq lignes disent ce que fait la fusion ; rien ne l\'empêche',
           [await page.$$eval(`${df} [data-fusion-effets] li`, (l) => l.length), await visible(page, `${df} [data-fusion-empechements]`),
            await page.$eval(`${df} [data-fusion-valider]`, (b) => b.disabled)], [5, false, false]);
  verifier('le code à taper est celui du compte archivé', await texte(page, `${df} [data-fusion-code]`), paire.secondaire);
  await page.click(`${df} [data-fusion-valider]`);
  verifier('sans motif : refusé avant de partir', await texte(page, `${df} [data-form-erreur]`),
           'Indiquez le motif de la fusion (10 caractères au moins).');
  await page.fill('#fusion-motif', 'Même cliente, inscrite deux fois');
  await page.fill('#fusion-confirmation', paire.principal);
  await page.click(`${df} [data-fusion-valider]`);
  await page.waitForFunction((s) => document.querySelector(s + ' [data-form-erreur]').textContent.indexOf('Pour confirmer') === 0,
                             df, { timeout: 10000 });
  verifier('le code du mauvais compte : refusé par la règle', await texte(page, `${df} [data-form-erreur]`),
           `Pour confirmer, tapez le code du compte à archiver (${paire.secondaire}).`);
  await capture(page, '3-fusion');
  await page.fill('#fusion-confirmation', paire.secondaire.toLowerCase());
  await page.click(`${df} [data-fusion-valider]`);
  await page.waitForFunction((s) => !document.querySelector(s).open, df, { timeout: 15000 });
  const lies = await page.evaluate((p) => Promise.all([window.GoshipAPI.admin.comptesLies(p.id),
                                                        window.GoshipAPI.admin.comptesLies(p.mid)]), paire);
  verifier('fusionné : l\'autre compte est archivé dans le principal, qui le connaît',
           [lies[0].fusionne_dans && lies[0].fusionne_dans.code, (lies[1].fusionnes || []).map((f) => f.code)],
           [paire.principal, [paire.secondaire]]);
  await page.waitForFunction((s) => /Aucun doublon/.test(document.querySelector(s + ' [data-doublons-resume]').textContent),
                             dd, { timeout: 10000 });
  verifier('la liste des doublons se vide', await texte(page, `${dd} [data-doublons-groupes]`),
           'Aucun compte ne partage un numéro ou une adresse.');
  const archive = await page.evaluate((id) => {
    const c = JSON.parse(localStorage.getItem('gse-demo-donnees')).comptes.filter((x) => x.id === id)[0];
    return [!!c, !c.mdp, /@goship\.invalid$/.test(c.email)];
  }, paire.id);
  verifier('le compte archivé n\'est pas effacé, mais ne peut plus se connecter', archive, [true, true, true]);
  await page.keyboard.press('Escape');

  console.log('4. La fiche du client et les réglages de l\'équipe');
  await page.waitForFunction((c) => Array.from(document.querySelectorAll('[data-lignes="clients"] tr'))
    .some((tr) => tr.textContent.indexOf(c) >= 0), paire.principal, { timeout: 10000 });
  await page.locator(`[data-lignes="clients"] tr:has-text("${paire.principal}") td:nth-child(2)`).click();
  await page.waitForSelector('[data-dialogue="fiche"][open]');
  await page.waitForFunction(() => /Compte fusionné ici/.test(document.querySelector('[data-dialogue="fiche"]').textContent),
                             null, { timeout: 10000 });
  const fiche = await texte(page, '[data-dialogue="fiche"][open]');
  verifier('la section « Compte » : numéro pas confirmé, compte fusionné ici',
           [fiche.indexOf('Pas confirmé par SMS') >= 0, fiche.indexOf(`Compte fusionné ici${paire.secondaire}`) >= 0], [true, true]);
  await page.keyboard.press('Escape');
  await page.click('[data-onglet-vue="equipe"]');
  const bc = '[data-comptes-reglages]';
  await page.waitForSelector(`${bc}:not([hidden])`, { timeout: 10000 });
  verifier('les deux réglages, éteints au départ',
           [await texte(page, `${bc} [data-reglage-verification]`), await texte(page, `${bc} [data-reglage-code]`)],
           ['confirmation par SMS facultative', 'libre (le client l’écrit dans son profil)']);
  await page.click(`${bc} [data-action="reglage-verification"]`);
  await page.waitForSelector('[data-dialogue="motif"][open]');
  await page.fill('[data-dialogue="motif"] textarea', 'Twilio Verify est réglé');
  await page.click('[data-dialogue="motif"] [type="submit"]');
  await page.waitForFunction((s) => /obligatoire/.test(document.querySelector(s + ' [data-reglage-verification]').textContent),
                             bc, { timeout: 10000 });
  verifier('allumé, avec sa date', /^confirmation par SMS obligatoire \(comptes créés depuis le .+\)$/
           .test(await texte(page, `${bc} [data-reglage-verification]`)), true);
  await capture(page, '4-reglages');

  console.log('5. Le tableau de bord en anglais');
  await page.evaluate(() => { localStorage.setItem('gse-tableau-langue', 'en'); });
  await page.reload();
  await page.waitForSelector('[data-ecran="tableau"]:not([hidden])');
  await page.click('[data-onglet-vue="equipe"]');
  await page.waitForSelector(`${bc}:not([hidden])`, { timeout: 10000 });
  await page.waitForTimeout(400);
  verifier('les réglages traduits', [await texte(page, `${bc} p:first-child strong`),
           /^SMS confirmation required \(accounts created since .+\)$/.test(await texte(page, `${bc} [data-reglage-verification]`)),
           await texte(page, `${bc} [data-action="reglage-code"]`)],
           ['New customers’ number:', true, 'Require a code to change number']);
  await page.click('[data-onglet-vue="clients"]');
  await page.click('[data-action="doublons"]');
  await page.waitForSelector(`${dd}[open]`);
  await page.waitForTimeout(400);
  verifier('la fenêtre traduite', [await texte(page, '#dlg-doublons-titre'), await texte(page, `${dd} [data-doublons-resume]`),
           await page.$eval(`${dd} [data-doublons-recherche]`, (c) => c.placeholder)],
           ['Duplicate accounts', 'No duplicates', 'Customer code, name, last 4 digits of the number, email…']);
  await page.fill(`${dd} [data-doublons-recherche]`, paire.secondaire);
  await page.waitForSelector(`${dd} [data-doublons-resultats] li`, { timeout: 10000 });
  await page.waitForTimeout(300);
  verifier('la recherche trouve le compte archivé, dit « archived »',
           (await texte(page, `${dd} [data-doublons-resultats]`)).indexOf('archived') >= 0, true);
  await capture(page, '5-anglais');
  await ctx.close();
} finally {
  await navigateur.close();
}

console.log('\nErreurs JavaScript : ' + (erreursJs.length ? erreursJs.join(' | ') : 'aucune'));
verifier('aucune erreur JavaScript', erreursJs, []);
verifier('aucune requête vers la base de production', appelsProduction, 0);
console.log(`\n${resultats.length} vérifications, ${resultats.filter(Boolean).length} réussies.`);
process.exit(resultats.every(Boolean) ? 0 : 1);
