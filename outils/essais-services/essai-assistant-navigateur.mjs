// Éprouve, dans un vrai navigateur et en mode démonstration, le panneau de l'assistant de l'équipe
// (GoShip AI, Phase 4 : assets/js/assistant.js) et la copie démo de la formation (api.js, formationDemo).
//
//   A. qui voit le bouton : compte de l'équipe en démonstration ; rien sur un site configuré sans
//      assistantEquipe ; le panneau s'ouvre, suit l'onglet du tableau de bord, se ferme (Échap) ;
//   B. la copie démo contre la base : mêmes formes, même correction, mêmes refus que les VRAIES
//      réponses de formation_* (essai-goship-ai-formation.py les écrit dans
//      <dossier temporaire>/goship-essais-services/reponses-formation.json : lancez-le d'abord) ;
//   C. Apprendre, Guider (étapes cochées), S'entraîner (corrigé par la copie de la base), Demander
//      (aucun modèle : la phrase MODEL_UNAVAILABLE, rien d'inventé) ;
//   D. l'employé ne voit pas le module de l'encaissement (payments.create) ;
//   E. l'anglais, l'apparence sombre, le téléphone ;
//   F. rien d'opérationnel n'a changé, aucune requête vers Supabase, aucune erreur JavaScript.
//
// Aucun appel à Supabase : config.js est remplacé par une configuration vide (mode démonstration),
// et toute requête vers supabase.co est coupée (et comptée).
//
//     python3 outils/essais-services/essai-goship-ai-formation.py      # les réponses réelles
//     cd <racine du site> && python3 -m http.server 8765 --bind 127.0.0.1 &
//     node outils/essais-services/essai-assistant-navigateur.mjs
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
const FICHIER = process.env.REPONSES || join(tmpdir(), 'goship-essais-services', 'reponses-formation.json');
const resultats = [];
let appelsSupabase = 0;
const erreursJs = [];

let REEL;
try {
  REEL = JSON.parse(readFileSync(FICHIER, 'utf-8'));
} catch (e) {
  console.error('Réponses introuvables (' + FICHIER + ') : lancez d\'abord essai-goship-ai-formation.py.');
  process.exit(2);
}

// Deux objets égaux le sont quel que soit l'ordre de leurs clés (jsonb de la base, objet de la copie démo)
function canon(v) {
  if (Array.isArray(v)) return v.map(canon);
  if (v && typeof v === 'object') {
    const o = {};
    Object.keys(v).sort().forEach((k) => { o[k] = canon(v[k]); });
    return o;
  }
  return v;
}
function verifier(titre, obtenu, attendu) {
  const bon = JSON.stringify(canon(obtenu)) === JSON.stringify(canon(attendu));
  console.log('  ' + (bon ? 'OK  ' : 'RATÉ') + ' ' + titre.padEnd(78) + ' ' + (bon ? '' : JSON.stringify(obtenu)));
  if (!bon) console.log('       attendu : ' + JSON.stringify(attendu));
  resultats.push(bon);
}
async function capture(page, nom) {
  if (CAPTURES) await page.screenshot({ path: `${CAPTURES}/${nom}.png` });
}

// Les clés seulement (une date en texte d'un côté, null de l'autre : même champ)
function cles(v) {
  if (Array.isArray(v)) return v.length ? [cles(v[0])] : [];
  if (v && typeof v === 'object') {
    const o = {};
    Object.keys(v).sort().forEach((k) => { o[k] = cles(v[k]); });
    return o;
  }
  return '·';
}
// La copie démo ajoute « demo: true » (le panneau le dit) : la seule clé de plus permise
const sansDemo = (v) => { const c = JSON.parse(JSON.stringify(v)); delete c.demo; return c; };
const sansDate = (et) => { const c = JSON.parse(JSON.stringify(et)); delete c.derniere; return c; };
// Le code que le site reçoit : la page lit PERMISSION_DENIED comme « non-autorise » (erreurSupabase)
const codeSite = (c) => (c === 'PERMISSION_DENIED' ? 'non-autorise' : c);

async function nouvellePage(navigateur, options) {
  options = options || {};
  const ctx = await navigateur.newContext({ viewport: { width: options.largeur || 1280, height: options.hauteur || 900 },
                                            locale: 'fr-FR', deviceScaleFactor: CAPTURES ? 2 : 1 });
  await ctx.route('**/assets/js/config.js', (r) => r.fulfill({ contentType: 'application/javascript',
                                                               body: options.config || 'window.GOSHIP_CONFIG={};' }));
  await ctx.route(/supabase\.co/, (r) => { appelsSupabase++; return r.abort(); });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  if (options.langue) await ctx.addInitScript((l) => { try { localStorage.setItem('gse-tableau-langue', l); } catch (e) {} }, options.langue);
  if (options.sombre) await ctx.addInitScript(() => { try { localStorage.setItem('gse-tableau-reglages', '{"apparence":"sombre"}'); } catch (e) {} });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => erreursJs.push(String(e)));
  page.on('console', (msg) => {
    if (msg.type() === 'error' && !/supabase|fonts|ERR_FAILED|Blocked script execution in 'about:blank'/.test(msg.text())) erreursJs.push(msg.text());
  });
  await page.goto(SITE + '/admin.html');
  await page.waitForFunction(() => window.GoshipAPI);
  if (options.sansConnexion) return page;
  await page.evaluate((email) => window.GoshipAPI.deconnecter().then(() => window.GoshipAPI.connecter(email, 'demo1234')),
                      options.email || 'admin@goship.demo');
  await page.goto(SITE + '/admin.html');
  await page.waitForSelector('[data-ecran="tableau"]:not([hidden])');
  return page;
}

const BOUTON = '[data-action="assistant"]';
const PANNEAU = '[data-assistant]';
const visible = (page, sel) => page.evaluate((s) => {
  const n = document.querySelector(s);
  return !!n && !n.closest('[hidden]') && getComputedStyle(n).display !== 'none';
}, sel);
const texte = (page, sel) => page.evaluate((s) => { const n = document.querySelector(s); return n ? n.textContent.replace(/\s+/g, ' ').trim() : null; }, sel);
const textes = (page, sel) => page.evaluate((s) => Array.from(document.querySelectorAll(s)).map((n) => n.textContent.replace(/\s+/g, ' ').trim()), sel);
async function onglet(page, nom) {
  await page.click('[data-assistant-onglet="' + nom + '"]');
  if (nom !== 'demander') await page.waitForSelector('[data-assistant-progression]');
}
async function vue(page, nom) {
  await page.click('[data-onglet-vue="' + nom + '"]');
}

const navigateur = await chromium.launch();
try {
  // -------------------------------------------------------------------------
  console.log('A. Qui voit le bouton');
  {
    const p = await nouvellePage(navigateur, {
      sansConnexion: true,
      config: 'window.GOSHIP_CONFIG={supabaseUrl:"https://exemple-essai.supabase.co",supabaseKey:"cle-publique-essai"};'
    });
    await p.waitForTimeout(400);
    verifier('site configuré sans assistantEquipe : le bouton reste caché', [await p.evaluate(() => window.GoshipAPI.mode),
                                                                             await visible(p, BOUTON)], ['supabase', false]);
    await p.context().close();
  }
  appelsSupabase = 0;   // la page configurée ci-dessus a essayé de joindre Supabase (coupé) : on repart de zéro

  const page = await nouvellePage(navigateur);
  const avant = await page.evaluate(() => localStorage.getItem('gse-demo-donnees'));
  await page.waitForSelector(BOUTON + ':not([hidden])');
  verifier('démonstration, administrateur : le bouton est là, le panneau fermé', [await visible(page, BOUTON), await visible(page, PANNEAU)],
           [true, false]);
  await page.click(BOUTON);
  await page.waitForSelector(PANNEAU + ':not([hidden])');
  verifier('le panneau s\'ouvre sur « Demander », avec le module ouvert', [
    await page.getAttribute(BOUTON, 'aria-expanded'),
    await page.getAttribute('[data-assistant-onglet="demander"]', 'aria-selected'),
    await texte(page, '[data-assistant-module]')], ['true', 'true', 'Vue générale']);
  await page.keyboard.press('Escape');
  verifier('Échap le ferme et rend la main au bouton', [await visible(page, PANNEAU),
                                                        await page.evaluate(() => document.activeElement.getAttribute('data-action'))],
           [false, 'assistant']);

  // -------------------------------------------------------------------------
  console.log('\nB. La copie démo contre la base (mêmes appels, même contenu)');
  const demo = await page.evaluate((cas) => {
    const F = window.GoshipAPI.admin.formation;
    const code = (p) => p.then(() => 'aucune erreur', (e) => e.code);
    const r = {};
    return F.catalogue('colis', 'fr').then((x) => { r.catalogue = x; return F.module('colis.enregistrer', 'fr'); })
      .then((x) => { r.module = x; return F.noterEtape('colis.enregistrer', 3, true, 'fr'); })
      .then((x) => { r.etape = x; return F.repondre('colis.enregistrer', cas.une_faute, 'fr'); })
      .then((x) => { r.une_faute = x; return F.repondre('colis.enregistrer', cas.justes, 'fr'); })
      .then((x) => {
        r.justes = x;
        const premier = Object.keys(cas.justes)[0];
        const hors = Object.assign({}, cas.justes); hors[premier] = 9;
        return Promise.all([
          code(F.repondre('colis.enregistrer', {}, 'fr')),
          code(F.repondre('colis.enregistrer', Object.assign({ inventee: 0 }, cas.justes), 'fr')),
          code(F.repondre('colis.enregistrer', hors, 'fr')),
          code(F.module('colis.inexistant', 'fr')),
          code(F.catalogue(null, 'de')),
          code(F.catalogue('Colis; drop', 'fr')),
          code(F.noterEtape('colis.enregistrer', 99, true, 'fr')),
          code(F.suivi()), code(F.importer({ modules: [] }, 'Essai démo')), code(F.approuver(1, 'Essai démo'))
        ]);
      }).then((codes) => { r.refus = codes; return r; });
  }, REEL.cas);
  // L'ordre de la base : la première clé du premier élément de chaque liste suffit pour la forme
  verifier('formation_catalogue : même forme (clés), le module de l\'onglet en premier',
           [cles(sansDemo(demo.catalogue)), demo.catalogue.modules[0].code], [cles(REEL.catalogue), REEL.catalogue.modules[0].code]);
  verifier('… mêmes modules pour l\'administrateur', demo.catalogue.modules.map((m) => m.code), REEL.catalogue.modules.map((m) => m.code));
  verifier('formation_module : même forme', cles(sansDemo(demo.module)), cles(REEL.module));
  verifier('… même contenu montré (leçons, étapes, scénario, questions SANS réponse)', demo.module.contenu, REEL.module.contenu);
  verifier('… ni bonne réponse ni explication dans la copie démo',
           [/"bonne"/.test(JSON.stringify(demo.module)), /"explication"/.test(JSON.stringify(demo.module))], [false, false]);
  verifier('formation_noter_etape : même état', sansDate(demo.etape), sansDate(REEL.etape));
  const corr = (r) => [r.bonnes, r.total, r.score, r.seuil, r.reussie,
                       r.corrections.map((c) => [c.id, c.juste, c.choisie, c.bonne, c.explication])];
  verifier('formation_repondre, une faute : même note, même correction', corr(demo.une_faute), corr(REEL.une_faute));
  verifier('… tout juste : même note, même état (tentatives, meilleure note, réussite)',
           [corr(demo.justes), sansDate(demo.justes.etat)], [corr(REEL.justes), sansDate(REEL.justes.etat)]);
  verifier('… même forme de réponse', cles(demo.justes), cles(REEL.justes));
  const R = REEL.refus;
  verifier('mêmes refus : incomplet, question inconnue, choix hors bornes, module inconnu, langue, onglet, étape',
           demo.refus.slice(0, 7),
           [R.incomplet, R.inconnue, R.hors_bornes, R.module_inconnu, R.langue, R.onglet, R.etape].map(codeSite));
  verifier('la gouvernance n\'est pas simulée en démonstration : suivi, import, approbation refusés',
           demo.refus.slice(7), ['DEMO_FORMATION', 'DEMO_FORMATION', 'DEMO_FORMATION']);

  // -------------------------------------------------------------------------
  console.log('\nC. Apprendre, Guider, S\'entraîner, Demander');
  await page.evaluate(() => localStorage.removeItem('gse-formation-demo'));
  await vue(page, 'colis');
  await page.click(BOUTON);
  await page.waitForSelector(PANNEAU + ':not([hidden])');
  verifier('le panneau suit l\'onglet du tableau de bord', await texte(page, '[data-assistant-module]'), 'Colis');
  await onglet(page, 'apprendre');
  // L'onglet Colis a plusieurs modules : le panneau ouvre l'un d'eux (le premier de la base),
  // puis on choisit celui que la copie de la base a relu en entier (REEL.module).
  verifier('Apprendre : un module de l\'onglet est choisi d\'office', (await page.inputValue('[data-assistant-choix-module]')).startsWith('colis.'), true);
  await page.selectOption('[data-assistant-choix-module]', REEL.module.code);
  await page.waitForFunction((n) => document.querySelectorAll('.gs-assistant__lecon h4').length === n, REEL.module.contenu.lecons.length);
  verifier('Apprendre : le module choisi, ses leçons, le bandeau de démonstration', [
    await page.inputValue('[data-assistant-choix-module]'),
    (await textes(page, '.gs-assistant__lecon h4')).length,
    await visible(page, '[data-assistant-demo]')], [REEL.module.code, REEL.module.contenu.lecons.length, true]);
  await capture(page, 'assistant-apprendre');
  await onglet(page, 'guider');
  verifier('Guider : une ligne par étape, chacune avec son pourquoi', [
    (await textes(page, '.gs-assistant__etape')).length, (await textes(page, '.gs-assistant__pourquoi')).length],
  [REEL.module.contenu.etapes.length, REEL.module.contenu.etapes.length]);
  await page.check('[data-assistant-etape="1"]');
  await page.waitForFunction(() => /Étapes : 1 \//.test(document.querySelector('[data-assistant-progression]').textContent));
  verifier('… cocher une étape la note (la progression vient de la copie de la base)',
           await texte(page, '[data-assistant-progression]'), 'Étapes : 1 / ' + REEL.module.contenu.etapes.length);
  await capture(page, 'assistant-guider');
  await onglet(page, 'entrainer');
  verifier('S\'entraîner : le cas pratique et ses questions', [
    await visible(page, '.gs-assistant__cas'), (await textes(page, '[data-assistant-question]')).length],
  [true, REEL.module.contenu.questions.length]);
  await page.click('[data-assistant-quiz] button[type="submit"]');
  await page.waitForSelector('.gs-assistant__resultat .gs-assistant__erreur');
  verifier('… corriger sans tout répondre : la base (sa copie) refuse, le panneau le dit',
           await texte(page, '.gs-assistant__resultat'), 'Répondez à toutes les questions avant de corriger.');
  for (const [id, i] of Object.entries(REEL.cas.une_faute)) {
    await page.check('[data-assistant-question="' + id + '"] input[value="' + i + '"]');
  }
  await page.click('[data-assistant-quiz] button[type="submit"]');
  await page.waitForSelector('.gs-assistant__resultat .gs-assistant__reussi, .gs-assistant__resultat .gs-assistant__echoue');
  verifier('… une faute : la note, la question fausse marquée, son explication',
           [await texte(page, '.gs-assistant__resultat p'), (await textes(page, '.gs-assistant__q--faux')).length,
            (await textes(page, '.gs-assistant__explication')).length],
           ['Note : ' + REEL.une_faute.score + ' % (' + REEL.une_faute.bonnes + ' / ' + REEL.une_faute.total + ') · ' +
            (REEL.une_faute.reussie ? 'Réussi' : 'Pas encore : relisez les explications et recommencez.'), 1,
            REEL.module.contenu.questions.length]);
  await capture(page, 'assistant-entrainer');
  await onglet(page, 'demander');
  await page.fill('[data-assistant-message]', 'Comment enregistrer un colis sans poids ?');
  await page.click('[data-assistant-envoyer]');
  await page.waitForSelector('[data-assistant-reponses] .gs-assistant__erreur');
  verifier('Demander : la question reste affichée, la réponse dit qu\'aucun modèle n\'est branché', [
    await texte(page, '.gs-assistant__bulle--moi'), await texte(page, '[data-assistant-reponses] .gs-assistant__erreur')],
  ['Comment enregistrer un colis sans poids ?', 'Aucun modèle d\'IA n\'est branché pour l\'instant : l\'assistant ne répond '
   + 'pas encore aux questions libres. Utilisez Apprendre, Guider ou S\'entraîner, ou demandez à un gérant ou à l\'administrateur.']);
  verifier('… aucune réponse inventée (aucune bulle de l\'assistant)', (await textes(page, '.gs-assistant__bulle:not(.gs-assistant__bulle--moi)')).length, 0);
  await capture(page, 'assistant-demander');
  verifier('rien d\'opérationnel n\'a changé (données de démonstration identiques)',
           await page.evaluate(() => localStorage.getItem('gse-demo-donnees')), avant);
  await page.context().close();

  // -------------------------------------------------------------------------
  console.log('\nD. L\'employé');
  const emp = await nouvellePage(navigateur, { email: 'employe@goship.demo' });
  await emp.waitForSelector(BOUTON + ':not([hidden])');
  await vue(emp, 'factures');
  await emp.click(BOUTON);
  await onglet(emp, 'apprendre');
  const options = await emp.evaluate(() => Array.from(document.querySelectorAll('[data-assistant-choix-module] option')).map((o) => o.value));
  verifier('ni le module de l\'encaissement (payments.create), comme la base le rend', options.slice().sort(),
           REEL.catalogue_employe.slice().sort());
  verifier('… et le panneau dit qu\'aucun module ne couvre cet onglet', (await textes(emp, '.gs-assistant__note')).includes(
    'Aucun module de formation pour cet onglet : voici les autres.'), true);
  verifier('… et ne peut pas l\'ouvrir', await emp.evaluate(() => window.GoshipAPI.admin.formation.module('factures.encaisser', 'fr')
    .then(() => 'ouvert', (e) => e.code)), codeSite(R.permission));
  await emp.context().close();

  // -------------------------------------------------------------------------
  console.log('\nE. Anglais, apparence sombre, téléphone');
  const en = await nouvellePage(navigateur, { langue: 'en' });
  await en.waitForSelector(BOUTON + ':not([hidden])');
  await vue(en, 'colis');
  await en.click(BOUTON);
  await onglet(en, 'apprendre');
  verifier('anglais : onglets et repli signalé (aucun module traduit)', [
    await textes(en, '[data-assistant-onglet]'), (await textes(en, '.gs-assistant__note')).includes('Content in French: not translated yet.')],
  [['Ask', 'Learn', 'Guide', 'Practice'], true]);
  await onglet(en, 'demander');
  await en.fill('[data-assistant-message]', 'How do I record a package?');
  await en.click('[data-assistant-envoyer]');
  await en.waitForSelector('[data-assistant-reponses] .gs-assistant__erreur');
  verifier('… la phrase « aucun modèle » en anglais', await texte(en, '[data-assistant-reponses] .gs-assistant__erreur'),
           'No AI model is connected yet: the assistant cannot answer open questions. Use Learn, Guide or Practice, or ask a manager or the administrator.');
  await en.context().close();

  const sombre = await nouvellePage(navigateur, { sombre: true });
  await sombre.waitForSelector(BOUTON + ':not([hidden])');
  await sombre.click(BOUTON);
  await onglet(sombre, 'entrainer');
  verifier('apparence sombre : le panneau a son fond sombre', await sombre.evaluate(() =>
    getComputedStyle(document.querySelector('[data-assistant]')).backgroundColor), 'rgb(14, 24, 48)');
  await capture(sombre, 'assistant-sombre');
  await sombre.context().close();

  const tel = await nouvellePage(navigateur, { largeur: 390, hauteur: 844 });
  await tel.waitForSelector(BOUTON + ':not([hidden])');
  await tel.click(BOUTON);
  await onglet(tel, 'guider');
  verifier('téléphone : le panneau prend toute la largeur, sans défilement horizontal', await tel.evaluate(() => [
    Math.round(document.querySelector('[data-assistant]').getBoundingClientRect().width),
    document.querySelector('[data-assistant]').scrollWidth <= document.querySelector('[data-assistant]').clientWidth]), [390, true]);
  await capture(tel, 'assistant-telephone');
  await tel.context().close();

  // -------------------------------------------------------------------------
  console.log('\nF. Aucune requête, aucune erreur');
  verifier('aucune requête vers Supabase (configuration vide)', appelsSupabase, 0);
  verifier('aucune erreur JavaScript', erreursJs, []);
} finally {
  await navigateur.close();
}
console.log('\n' + resultats.length + ' vérifications, ' + resultats.filter(Boolean).length + ' réussies.');
process.exit(resultats.every(Boolean) ? 0 : 1);
