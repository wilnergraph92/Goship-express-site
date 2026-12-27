// Éprouve, dans un vrai navigateur, l'onglet « App Intelligence » du tableau de bord (Phase F,
// assets/js/app-intelligence.js) : visible du seul propriétaire, chaque rubrique, les graphiques
// (courbes, colonnes, anneau, calendrier : ils dessinent les séries de la base, rien d'autre), les filtres,
// « Non suivi », les taux masqués, la variation contre zéro, « Marquer comme vues », la relecture
// toutes les 60 secondes (et seulement onglet ouvert), les refus, le mode démonstration,
// l'anglais, l'apparence sombre et le téléphone.
//
// Les réponses affichées sont les VRAIES réponses des lectures ai_* : essai-app-intelligence.py les
// lit, en propriétaire (session aal2), sur sa base jetable, et les garde dans
// <dossier temporaire>/goship-essais-services/reponses-app-intelligence.json. Lancez-le d'abord.
// Le verrou lui-même (titulaire, code de double authentification, refus par rôle) est éprouvé par ce banc Python ; ici, le mode
// démonstration sert de fond (comptes, onglets) et API.admin.appIntelligence est remplacée, avant
// que la page ne s'en serve, par une doublure qui rend ces réponses.
//
// Aucun appel à Supabase : config.js est remplacé par une configuration vide et toute requête
// vers supabase.co est coupée (et comptée).
//
//     python3 outils/essais-services/essai-app-intelligence.py        # les réponses réelles
//     cd <racine du site> && python3 -m http.server 8765 --bind 127.0.0.1 &
//     node outils/essais-services/essai-app-intelligence-navigateur.mjs
//
// REPONSES=<fichier> : un autre fichier de réponses. CAPTURES=<dossier> enregistre les captures.
// GOSHIP_PLAYWRIGHT : chemin de Playwright.
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const exiger = createRequire(import.meta.url);
const { chromium } = exiger(process.env.GOSHIP_PLAYWRIGHT || 'playwright');
const SITE = process.env.SITE || 'http://127.0.0.1:8765';
const CAPTURES = process.env.CAPTURES || '';
const FICHIER = process.env.REPONSES || join(tmpdir(), 'goship-essais-services', 'reponses-app-intelligence.json');
const resultats = [];
let appelsSupabase = 0;
const erreursJs = [];

let REPONSES;
try {
  REPONSES = JSON.parse(readFileSync(FICHIER, 'utf-8'));
} catch (e) {
  console.error('Réponses introuvables (' + FICHIER + ') : lancez d\'abord essai-app-intelligence.py.');
  process.exit(2);
}

function verifier(titre, obtenu, attendu) {
  const bon = JSON.stringify(obtenu) === JSON.stringify(attendu);
  console.log('  ' + (bon ? 'OK  ' : 'RATÉ') + ' ' + titre.padEnd(76) + ' ' + (bon ? '' : JSON.stringify(obtenu)));
  if (!bon) console.log('       attendu : ' + JSON.stringify(attendu));
  resultats.push(bon);
}
async function capture(page, nom, pleinePage = false) {
  if (CAPTURES) await page.screenshot({ path: `${CAPTURES}/${nom}.png`, fullPage: pleinePage });
}
// Le jour de Santo Domingo il y a n jours (AAAA-MM-JJ), comme la page le calcule
function jour(n) { return new Date(Date.now() - 4 * 36e5 - (n || 0) * 864e5).toISOString().slice(0, 10); }

// La doublure : posée au moment où api.js publie window.GoshipAPI, avant que admin.js et
// app-intelligence.js ne démarrent. o : { proprietaire, refus, lecturesDemo, reponses }
function doublure(o) {
  const etat = window.__ai = { appels: [], vues: [] };
  let api;
  Object.defineProperty(window, 'GoshipAPI', {
    configurable: true,
    get() { return api; },
    set(v) {
      api = v;
      if (o.aucune) return;
      const demo = v.admin.appIntelligence;
      const R = o.reponses;
      const copie = (x) => JSON.parse(JSON.stringify(x));
      const rendre = (cle, valeur, f) => {
        etat.appels.push([cle, f === undefined ? null : f]);
        if (o.refus) return Promise.reject(o.refus);
        return new Promise((ok) => setTimeout(() => ok(copie(valeur)), 30));
      };
      const lire = (cle) => (f) => {
        const p = (f && f.plateforme) || 'toutes';
        return rendre(cle, ((R[p] && R[p][cle]) ? R[p] : R.toutes)[cle], f);
      };
      const ai = { estProprietaire: () => Promise.resolve(!!o.proprietaire) };
      ['synthese', 'inscriptions', 'commandes', 'prealertes', 'activite', 'installations', 'store', 'funnel']
        .forEach((cle) => { ai[cle] = lire(cle); });
      ai.sante = () => rendre('sante', R.sante);
      ai.alertes = () => rendre('alertes', R.alertes);
      ai.marquerAlertesVues = (ids) => {
        etat.vues.push(ids);
        R.alertes.alertes = [];
        R.toutes.synthese.alertes_non_vues = 0;
        return Promise.resolve(ids.length);
      };
      if (o.lecturesDemo) { Object.keys(demo).forEach((k) => { if (k !== 'estProprietaire') ai[k] = demo[k]; }); }
      v.admin.appIntelligence = ai;
    }
  });
}

async function nouvellePage(navigateur, etat, options) {
  options = options || {};
  const ctx = await navigateur.newContext({ viewport: { width: options.largeur || 1280, height: options.hauteur || 900 },
                                            locale: 'fr-FR', deviceScaleFactor: CAPTURES ? 2 : 1 });
  await ctx.route('**/assets/js/config.js', (r) => r.fulfill({ contentType: 'application/javascript', body: 'window.GOSHIP_CONFIG={};' }));
  await ctx.route(/supabase\.co/, (r) => { appelsSupabase++; return r.abort(); });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  if (options.langue) await ctx.addInitScript((l) => { try { localStorage.setItem('gse-tableau-langue', l); } catch (e) {} }, options.langue);
  if (options.sombre) await ctx.addInitScript(() => { try { localStorage.setItem('gse-tableau-reglages', '{"apparence":"sombre"}'); } catch (e) {} });
  await ctx.addInitScript(doublure, Object.assign({ reponses: JSON.parse(JSON.stringify(REPONSES)) }, etat));
  const page = await ctx.newPage();
  if (options.horloge) await page.clock.install();
  page.on('pageerror', (e) => erreursJs.push(String(e)));
  // « Blocked script execution in 'about:blank' » : l'horloge simulée (section E) tente de s'installer
  // aussi dans l'iframe de l'aperçu d'e-mail, isolée sans scripts (sandbox) — c'est l'essai, pas le site
  // (même cas que essai-inactivite-navigateur.mjs)
  page.on('console', (msg) => {
    if (msg.type() === 'error' && !/supabase|fonts|ERR_FAILED|Blocked script execution in 'about:blank'/.test(msg.text())) erreursJs.push(msg.text());
  });
  // Connexion de démonstration, puis la page telle qu'un administrateur l'ouvre
  await page.goto(SITE + '/admin.html');
  await page.waitForFunction(() => window.GoshipAPI);
  await page.evaluate(() => window.GoshipAPI.deconnecter().then(() => window.GoshipAPI.connecter('admin@goship.demo', 'demo1234')));
  await page.goto(SITE + '/admin.html');
  await page.waitForSelector('[data-ecran="tableau"]:not([hidden])');
  return page;
}

const ONGLET = '[data-onglet-vue="app-intelligence"]';
const VUE = '[data-vue="app-intelligence"]';
const visible = (page, sel) => page.evaluate((s) => {
  const n = document.querySelector(s);
  return !!n && !n.closest('[hidden]') && getComputedStyle(n).display !== 'none';
}, sel);
const texte = (page, sel) => page.evaluate((s) => { const n = document.querySelector(s); return n ? n.textContent.replace(/\s+/g, ' ').trim() : null; }, sel);
const textes = (page, sel) => page.evaluate((s) => Array.from(document.querySelectorAll(s)).map((n) => n.textContent.replace(/\s+/g, ' ').trim()), sel);
const appels = (page) => page.evaluate(() => window.__ai.appels.slice());
async function pret(page) {
  await page.waitForFunction((v) => {
    const n = document.querySelector(v);
    return n && !n.hasAttribute('aria-busy') && (n.querySelector('[data-ai-corps]').childNodes.length || !n.querySelector('[data-ai-message]').hidden);
  }, VUE);
}
async function ouvrir(page) {
  await page.waitForSelector(ONGLET + ':not([data-interdit])');
  await page.click(ONGLET);
  await pret(page);
}
async function rubrique(page, nom) {
  await page.click(`[data-ai-onglet="${nom}"]`);
  await page.waitForFunction(() => document.querySelector('[data-vue="app-intelligence"]').hasAttribute('aria-busy') === false);
  await pret(page);
}
// La carte dont le titre est t : sa valeur affichée
const carteValeur = (page, t) => page.evaluate((titre) => {
  const c = Array.from(document.querySelectorAll('[data-vue="app-intelligence"] .gs-ai__carte'))
    .find((x) => x.querySelector('.gs-ai__titre').textContent.trim() === titre);
  return c ? c.querySelector('.gs-ai__valeur').textContent.trim() : null;
}, t);

async function main() {
  const navigateur = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--no-sandbox'] });
  const T = REPONSES.toutes;

  console.log('A. Mode démonstration, sans doublure : aucun propriétaire, l\'onglet n\'existe pas');
  let page = await nouvellePage(navigateur, { aucune: true });
  await page.waitForTimeout(600);
  verifier('le bouton du menu garde data-interdit et ne se voit pas',
           [await page.$eval(ONGLET, (n) => n.hasAttribute('data-interdit')), await visible(page, ONGLET)], [true, false]);
  verifier('le reste du groupe « Gestion » reste là', await visible(page, '[data-onglet-vue="analytics"]'), true);
  await page.close();

  console.log('\nB. Le propriétaire : vue d\'ensemble');
  page = await nouvellePage(navigateur, { proprietaire: true }, { horloge: true });
  verifier('la base a dit oui : l\'onglet apparaît', await visible(page, ONGLET), true);
  await ouvrir(page);
  verifier('titre de la vue', await texte(page, '[data-titre-vue]'), 'App Intelligence');
  let a = await appels(page);
  const F30 = { du: jour(29), au: jour(0), plateforme: 'toutes' };
  verifier('la synthèse, les alertes et les séries par jour sont lues, sur 30 jours finissant aujourd\'hui, toutes plateformes',
           a.slice(0, 7), [['synthese', F30], ['alertes', null], ['inscriptions', F30], ['commandes', F30], ['prealertes', F30],
                           ['activite', F30], ['funnel', F30]]);
  verifier('les cartes de la vue d\'ensemble',
           await textes(page, VUE + ' [data-ai-ensemble] .gs-ai__carte .gs-ai__titre'),
           ['Inscriptions', 'Commandes', 'Pré-alertes', 'Actifs dans l’app (30 jours)', 'Conversion inscription → commande',
            'Premières ouvertures de l’app', 'Clients actifs dans l’app', 'Clients inactifs', 'Installations des stores']);
  verifier('les quatre chiffres de tête ont leur tendance (la série par jour de la base)',
           await page.$$eval(VUE + ' [data-ai-ensemble] .gs-ai__carte .gs-ai__tendance', (t) => t.length), 4);
  verifier('les panneaux de graphique',
           await textes(page, VUE + ' [data-ai-ensemble] .gs-ai__panneau-titre'),
           ['Inscriptions et commandes par jour', 'Clients actifs dans l’app par jour', 'Calendrier des commandes', 'Funnel de l’application']);
  verifier('les courbes : deux séries, une légende, un tracé chacune',
           await page.$eval(VUE + ' [data-ai-ensemble] .gs-ai__panneau', (p) =>
             [Array.from(p.querySelectorAll('.gs-ai__legende li')).map((l) => l.textContent.trim()),
              p.querySelectorAll('polyline.gs-ai__ligne').length]),
           [['Inscriptions', 'Commandes'], 2]);
  verifier('« Voir les chiffres » : un jour par ligne, les valeurs de la base telles quelles',
           await page.$eval(VUE + ' [data-ai-ensemble] .gs-ai__panneau .gs-ai__tableau-vue', (t) =>
             Array.from(t.querySelectorAll('tbody tr')).map((r) => [r.children[1].textContent, r.children[2].textContent])),
           T.inscriptions.par_jour.map((p, i) => [String(p.valeur), String(T.commandes.par_jour[i].valeur)]));
  const zoneCourbes = await page.$(VUE + ' [data-ai-ensemble] .gs-ai__panneau .gs-ai__zone');
  await zoneCourbes.scrollIntoViewIfNeeded();
  const boite = await zoneCourbes.boundingBox();
  await page.mouse.move(boite.x + boite.width - 1, boite.y + boite.height / 2);
  const dernier = T.inscriptions.par_jour[T.inscriptions.par_jour.length - 1];
  verifier('le survol du dernier jour : sa date et ses deux valeurs dans la bulle',
           await page.$eval(VUE + ' [data-ai-ensemble] .gs-ai__panneau .gs-ai__bulle', (b) => [b.hidden,
             b.querySelector('strong').textContent, Array.from(b.querySelectorAll('.gs-ai__bulle-ligne b')).map((x) => x.textContent)]),
           [false, dernier.jour.slice(8, 10) + '/' + dernier.jour.slice(5, 7) + '/' + dernier.jour.slice(0, 4),
            [String(dernier.valeur), String(T.commandes.par_jour[T.commandes.par_jour.length - 1].valeur)]]);
  await page.mouse.move(0, 0);
  verifier('la conversion se dessine en anneau, le taux de la base au centre',
           await page.$eval(VUE + ' .gs-ai__carte--anneau', (c) => [!!c.querySelector('.gs-ai__anneau svg'),
             c.querySelector('.gs-ai__anneau .gs-ai__valeur') !== null]), [true, true]);
  verifier('le calendrier : une case par jour des cinq dernières semaines',
           await page.$$eval(VUE + ' [data-ai-ensemble] .gs-ai__calendrier .gs-ai__cal-jour', (c) => c.length),
           Math.min(35, T.commandes.par_jour.length));
  verifier('les colonnes de l\'activité : une par jour',
           await page.$$eval(VUE + ' [data-ai-ensemble] .gs-ai__colonnes .gs-ai__col', (c) => c.length), T.activite.par_jour.length);
  verifier('les valeurs sont celles de la base, telles quelles',
           [await carteValeur(page, 'Inscriptions'), await carteValeur(page, 'Commandes'), await carteValeur(page, 'Pré-alertes'),
            await carteValeur(page, 'Clients inactifs')],
           [String(T.synthese.inscriptions.valeur), String(T.synthese.commandes.valeur), String(T.synthese.prealertes.valeur),
            String(T.synthese.inactifs)]);
  verifier('un taux de la base (fraction) s\'écrit en pourcentage', await carteValeur(page, 'Conversion inscription → commande'),
           (T.synthese.conversion_inscription_commande.valeur * 100).toLocaleString('fr-FR', { maximumFractionDigits: 1 }) + ' %');
  verifier('une variation contre zéro (null) s\'écrit « — », jamais l\'infini',
           await page.evaluate(() => Array.from(document.querySelectorAll('[data-vue="app-intelligence"] .gs-ai__variation'))
             .every((n) => /^— contre la période précédente/.test(n.textContent.trim()) || /%/.test(n.textContent))), true);
  verifier('chaque carte dit sa source', await page.evaluate(() => Array.from(document.querySelectorAll('[data-vue="app-intelligence"] .gs-ai__carte'))
             .every((c) => /Source/.test(c.textContent))), true);
  verifier('les familles des stores, vides : « Non suivi » et sa raison, pas zéro',
           await carteValeur(page, 'Installations des stores'), 'Non suivi');
  verifier('l\'alerte non vue de la base', await textes(page, VUE + ' .gs-ai__tableau tbody tr td:first-child'), ['Baisse des inscriptions']);
  await capture(page, 'app-intelligence-ensemble', true);
  await page.click('[data-ai-vues]');
  await page.waitForFunction(() => /Aucune alerte non vue/.test(document.querySelector('[data-vue="app-intelligence"]').textContent));
  verifier('« Marquer comme vues » envoie les identifiants de la base, puis relit',
           await page.evaluate(() => window.__ai.vues), [REPONSES.alertes.alertes.map((x) => x.id)]);

  console.log('\nC. Les filtres');
  await page.selectOption('[data-ai-plateforme]', 'android');
  await pret(page);
  a = await appels(page);
  verifier('Android : la plateforme part dans les filtres', a.filter((x) => x[0] === 'synthese').pop()[1].plateforme, 'android');
  await page.selectOption('[data-ai-periode]', '7');
  await pret(page);
  a = await appels(page);
  verifier('7 derniers jours : du = il y a 6 jours', a.filter((x) => x[0] === 'synthese').pop()[1],
           { du: jour(6), au: jour(0), plateforme: 'android' });
  await page.selectOption('[data-ai-plateforme]', 'toutes');
  await pret(page);
  await page.selectOption('[data-ai-periode]', '30');
  await pret(page);

  console.log('\nD. Les rubriques');
  await rubrique(page, 'installations');
  verifier('Installations : téléphones connus, avec la phrase de la base',
           [await carteValeur(page, 'Téléphones connus'), (await texte(page, VUE)).includes(T.installations.note_telephones)],
           [String(T.installations.telephones_connus), true]);
  await rubrique(page, 'activite');
  verifier('Activité : DAU, WAU, MAU et la rétention',
           [await carteValeur(page, 'Actifs sur 30 jours'), (await texte(page, VUE)).includes('Rétention par mois de première ouverture')],
           [String(T.activite.mau.valeur), true]);
  verifier('… les colonnes des clients actifs, une par jour de la période',
           await page.$$eval(VUE + ' .gs-ai__colonnes', (g) => g.length ? g[0].querySelectorAll('.gs-ai__col').length : 0), T.activite.par_jour.length);
  await rubrique(page, 'store');
  const blocsStore = await textes(page, VUE + ' .gs-sv__bloc h2');
  verifier('Stores : un bloc par store, puis les synchronisations', blocsStore, ['App Store', 'Google Play', 'Dernières synchronisations']);
  verifier('App Store sans rapport : « Non suivi »', await carteValeur(page, 'Rapports importés'), 'Non suivi');
  verifier('Google Play : la métrique garde son nom natif',
           (await texte(page, VUE)).includes(T.store.sources.google_play.metriques[0].metrique), true);
  verifier('la synchronisation en échec et son code', [(await texte(page, VUE)).includes('Échec'),
           (await texte(page, VUE)).includes(T.store.synchronisations[0].code_erreur)], [true, true]);
  await rubrique(page, 'inscriptions');
  verifier('Inscriptions : par plateforme (Inconnue comprise)',
           await textes(page, VUE + ' .gs-ai__tableau tbody td:first-child'),
           Object.keys(T.inscriptions.par_plateforme).sort().map((k) => ({ ios: 'iOS', android: 'Android', web: 'Web', inconnue: 'Inconnue' })[k]));
  await rubrique(page, 'commandes');
  verifier('Commandes : clients récurrents, délai médian', [await carteValeur(page, 'Clients récurrents'),
           await carteValeur(page, 'Délai médian avant la 1re commande (jours)')],
           [String(T.commandes.clients_recurrents), T.commandes.delai_median_jours === null ? '—' : String(T.commandes.delai_median_jours).replace('.', ',')]);
  await rubrique(page, 'prealertes');
  verifier('Pré-alertes : devenues des colis', await carteValeur(page, 'Devenues des colis'), String(T.prealertes.devenues_colis));
  await rubrique(page, 'funnel');
  verifier('Funnel : cinq étapes, les nombres de la base',
           await textes(page, VUE + ' .gs-ai__funnel-n'),
           ['premiere_ouverture', 'debut_inscription', 'inscription', 'premiere_prealerte', 'premiere_commande'].map((k) => String(T.funnel.app[k])));
  await rubrique(page, 'sante');
  verifier('Santé : les filtres ne servent pas et sont désactivés',
           [await page.$eval('[data-ai-plateforme]', (n) => n.disabled), await page.$eval('[data-ai-periode]', (n) => n.disabled)], [true, true]);
  verifier('… les raisons des événements ignorés, en phrases',
           (await textes(page, VUE + ' .gs-sv__bloc:nth-child(2) tbody td:first-child')).length, Object.keys(REPONSES.sante.ignores_7_jours).length);
  verifier('… les six règles des alertes', (await textes(page, VUE + ' .gs-sv__bloc:last-child tbody tr')).length, REPONSES.alertes.regles.length);
  await capture(page, 'app-intelligence-sante', true);

  console.log('\nE. Toutes les 60 secondes, et seulement onglet ouvert');
  await rubrique(page, 'synthese');
  let n = (await appels(page)).length;
  await page.clock.fastForward(61000);
  await pret(page);
  await page.waitForFunction((k) => window.__ai.appels.length > k, n);
  verifier('une minute plus tard : synthèse, alertes et séries relues', (await appels(page)).slice(n).map((x) => x[0]),
           ['synthese', 'alertes', 'inscriptions', 'commandes', 'prealertes', 'activite', 'funnel']);
  await page.click('[data-onglet-vue="colis"]');
  n = (await appels(page)).length;
  await page.clock.fastForward(125000);
  await page.waitForTimeout(200);
  verifier('onglet quitté : plus rien n\'est relu', (await appels(page)).length, n);
  await page.close();

  console.log('\nF. Masqué, non suivi, refus, démonstration');
  const masque = JSON.parse(JSON.stringify(REPONSES));
  masque.toutes.synthese.conversion_inscription_commande = { valeur: null, masque: true };
  page = await nouvellePage(navigateur, { proprietaire: true, reponses: masque });
  await ouvrir(page);
  verifier('un taux sur moins de 5 comptes : « Masqué », et pourquoi',
           [await carteValeur(page, 'Conversion inscription → commande'), (await texte(page, VUE)).includes('Moins de 5 comptes')], ['Masqué', true]);
  await page.selectOption('[data-ai-plateforme]', 'inconnue');
  await pret(page);
  await rubrique(page, 'activite');
  verifier('« Inconnue » : l\'activité n\'est pas suivie, la raison de la base est dite',
           [await carteValeur(page, 'Clients actifs'), (await texte(page, VUE)).includes(REPONSES.inconnue.activite.actifs.raison)], ['Non suivi', true]);
  await page.close();

  page = await nouvellePage(navigateur, { proprietaire: true, refus: { code: 'non-autorise' } });
  await ouvrir(page);
  verifier('la base refuse (session sans code, titulaire retiré) : la page le dit, rien d\'autre',
           [await texte(page, '[data-ai-message]'), await page.$eval('[data-ai-corps]', (c) => c.childNodes.length)],
           ['Vue réservée au propriétaire, en session avec code de vérification. Reconnectez-vous si la session a expiré.', 0]);
  await page.close();

  page = await nouvellePage(navigateur, { proprietaire: true, lecturesDemo: true });
  await ouvrir(page);
  verifier('mode démonstration : aucune copie, aucun chiffre inventé', await texte(page, '[data-ai-message]'),
           'App Intelligence ne fonctionne qu’avec la vraie base de données : le mode démonstration n’en a pas de copie, pour ne jamais montrer de chiffres inventés.');
  await page.close();

  console.log('\nG. Anglais, apparence sombre, téléphone');
  page = await nouvellePage(navigateur, { proprietaire: true }, { langue: 'en' });
  await ouvrir(page);
  await page.waitForTimeout(300);
  verifier('en anglais : rubriques et cartes traduites',
           [await texte(page, '[data-ai-onglet="inscriptions"]'), await carteValeur(page, 'First app opens') !== null,
            (await texte(page, VUE)).includes('Not tracked')],
           ['Sign-ups', true, true]);
  await page.close();

  page = await nouvellePage(navigateur, { proprietaire: true }, { sombre: true });
  await ouvrir(page);
  verifier('apparence sombre : les cartes prennent leur fond sombre',
           await page.$eval(VUE + ' .gs-ai__carte', (c) => getComputedStyle(c).backgroundColor), 'rgb(11, 20, 41)');
  await capture(page, 'app-intelligence-sombre', true);
  await page.close();

  page = await nouvellePage(navigateur, { proprietaire: true }, { largeur: 390, hauteur: 844 });
  await page.click('[data-action="ouvrir-menu"]');
  await ouvrir(page);
  verifier('téléphone : rien ne déborde en largeur',
           await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
  await capture(page, 'app-intelligence-telephone', true);
  await page.close();

  await navigateur.close();
  verifier('aucune erreur JavaScript', erreursJs, []);
  verifier('aucune requête vers Supabase', appelsSupabase, 0);
  console.log('\n' + resultats.length + ' vérifications, ' + resultats.filter(Boolean).length + ' réussies.');
  process.exit(resultats.every(Boolean) ? 0 : 1);
}

main().catch((e) => { console.error(e); process.exit(1); });
