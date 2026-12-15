// Éprouve, dans un vrai navigateur et en mode démonstration, l'assistant des clients
// (GoShip AI, Phase 5 : assets/js/assistant-client.js) et sa copie démo (api.js, assistantClientDemo).
//
//   A. qui voit le bouton : rien sur un site configuré sans assistantClient ; en démonstration, sur la
//      page Support (visiteur) et sur Mon compte (cliente connectée), jamais sur les autres pages ;
//   B. le visiteur : la question reçoit la phrase MODEL_UNAVAILABLE (aucun modèle, rien d'inventé) ;
//      « Parler à une personne » l'invite à se connecter, rien n'est enregistré ;
//   C. la cliente : refus (résumé trop court, colis d'un autre client), dossier « ouvert » à son
//      numéro, jamais « pris en charge », liste « Mes demandes d'aide », la même demande rejouée,
//      le plafond de trois demandes en cours ;
//   D. la copie démo contre la base : mêmes clés que les VRAIES réponses d'assistant_demander_dossier
//      et de mes_dossiers_support (essai-goship-ai-client.py les écrit dans
//      <dossier temporaire>/goship-essais-services/reponses-client.json : lancez-le d'abord) ;
//   E. l'anglais, le téléphone, le clavier (Échap) ;
//   F. rien d'opérationnel n'a changé, aucune requête vers Supabase, aucune erreur JavaScript.
//
// Aucun appel à Supabase : config.js est remplacé par une configuration vide (mode démonstration),
// et toute requête vers supabase.co est coupée (et comptée).
//
//     python3 outils/essais-services/essai-goship-ai-client.py         # les réponses réelles
//     cd <racine du site> && python3 -m http.server 8765 --bind 127.0.0.1 &
//     node outils/essais-services/essai-assistant-client-navigateur.mjs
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
const FICHIER = process.env.REPONSES || join(tmpdir(), 'goship-essais-services', 'reponses-client.json');
const resultats = [];
let appelsSupabase = 0;
const erreursJs = [];

let REEL;
try {
  REEL = JSON.parse(readFileSync(FICHIER, 'utf-8'));
} catch (e) {
  console.error('Réponses introuvables (' + FICHIER + ') : lancez d\'abord essai-goship-ai-client.py.');
  process.exit(2);
}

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
// Les clés seulement (une date d'un côté, null de l'autre : même champ)
function cles(v) {
  if (Array.isArray(v)) return v.length ? [cles(v[0])] : [];
  if (v && typeof v === 'object') {
    const o = {};
    Object.keys(v).sort().forEach((k) => { o[k] = cles(v[k]); });
    return o;
  }
  return '·';
}
async function capture(page, nom) {
  if (CAPTURES) await page.screenshot({ path: `${CAPTURES}/${nom}.png` });
}

async function contexte(navigateur, options) {
  options = options || {};
  const ctx = await navigateur.newContext({ viewport: { width: options.largeur || 1280, height: options.hauteur || 900 },
                                            locale: 'fr-FR', deviceScaleFactor: CAPTURES ? 2 : 1 });
  await ctx.route('**/assets/js/config.js', (r) => r.fulfill({ contentType: 'application/javascript',
                                                               body: options.config || 'window.GOSHIP_CONFIG={};' }));
  await ctx.route(/supabase\.co/, (r) => { appelsSupabase++; return r.abort(); });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  return ctx;
}
async function nouvellePage(ctx) {
  const page = await ctx.newPage();
  page.on('pageerror', (e) => erreursJs.push(String(e)));
  page.on('console', (m) => {
    if (m.type() === 'error' && !/supabase|fonts|ERR_FAILED/.test(m.text())) erreursJs.push(m.text());
  });
  return page;
}

const BOUTON = '[data-assistant-client="ouvrir"]';
const FENETRE = '[data-assistant-client="fenetre"]';
const visible = (page, sel) => page.evaluate((s) => {
  const n = document.querySelector(s);
  return !!n && !n.closest('[hidden]') && getComputedStyle(n).display !== 'none';
}, sel);
const texte = (page, sel) => page.evaluate((s) => { const n = document.querySelector(s); return n ? n.textContent.replace(/\s+/g, ' ').trim() : null; }, sel);
const dernierMessage = (page) => page.evaluate(() => {
  const l = document.querySelectorAll('[data-assistant-client="fil"] .gs-aide__message p');
  return l.length ? l[l.length - 1].textContent : null;
});
const code = (page, corps) => page.evaluate((c) => window.GoshipAPI.assistantClient.demander(c).then(() => 'aucune erreur', (e) => e.code), corps);

async function poser(page, question) {
  const n = await page.$$eval('[data-assistant-client="fil"] .gs-aide__message', (l) => l.length);
  await page.fill('#assistant-client-message', question);
  await page.click('[data-assistant-client="question"] button[type="submit"]');
  await page.waitForFunction((k) => document.querySelectorAll('[data-assistant-client="fil"] .gs-aide__message').length >= k + 2, n);
}
async function demanderPersonne(page, motif, reference, resume) {
  await page.click('[data-assistant-client="humain"]');
  await page.waitForSelector('[data-assistant-client="formulaire-dossier"]');
  await page.selectOption('#assistant-client-motif', motif);
  await page.fill('#assistant-client-reference', reference || '');
  await page.fill('#assistant-client-resume', resume);
  await page.click('[data-assistant-client="formulaire-dossier"] button[type="submit"]');
  await page.waitForFunction(() => document.querySelector('[data-assistant-client="dossier-enregistre"]') ||
                                   (document.querySelector('.gs-aide__retour--erreur') || {}).textContent);
}

const navigateur = await chromium.launch();
try {
  // -------------------------------------------------------------------------
  console.log('A. Qui voit le bouton');
  {
    const ctx = await contexte(navigateur, {
      config: 'window.GOSHIP_CONFIG={supabaseUrl:"https://exemple-essai.supabase.co",supabaseKey:"cle-publique-essai"};'
    });
    const p = await nouvellePage(ctx);
    await p.goto(SITE + '/support.html');
    await p.waitForFunction(() => window.GoshipAPI);
    await p.waitForTimeout(300);
    verifier('site configuré sans assistantClient : aucun bouton, rien d\'appelé',
             [await p.evaluate(() => window.GoshipAPI.mode), await p.evaluate(() => window.GoshipAPI.assistantClient.actif),
              await visible(p, BOUTON)], ['supabase', false, false]);
    await ctx.close();
  }
  appelsSupabase = 0;

  const ctx = await contexte(navigateur);
  const page = await nouvellePage(ctx);
  // Les données d'exemple, comme les autres bancs du mode démonstration
  await page.goto(SITE + '/admin.html');
  await page.waitForSelector('[data-form="admin-connexion"]', { state: 'visible' });
  await page.fill('#adm-email', 'admin@goship.demo');
  await page.fill('#adm-mdp', 'demo1234');
  await page.click('[data-form="admin-connexion"] [data-envoyer]');
  await page.waitForSelector('[data-ecran="tableau"]:not([hidden])');
  await page.evaluate(() => window.GoshipAPI.admin.exemples());
  // Se déconnecter depuis l'accueil : le tableau de bord recharge la page quand sa session part
  await page.goto(SITE + '/index.html');
  await page.waitForFunction(() => window.GoshipAPI);
  await page.evaluate(() => window.GoshipAPI.deconnecter());
  const avant = await page.evaluate(() => localStorage.getItem('gse-demo-donnees'));
  await page.waitForTimeout(300);
  verifier('l\'accueil n\'a pas d\'assistant (page Support et Mon compte seulement)', await visible(page, BOUTON), false);

  // -------------------------------------------------------------------------
  console.log('\nB. Le visiteur (page Support)');
  await page.goto(SITE + '/support.html');
  await page.waitForSelector(BOUTON);
  verifier('démonstration : le bouton est là, la fenêtre fermée', [await visible(page, BOUTON), await visible(page, FENETRE),
                                                                   await page.getAttribute(BOUTON, 'aria-expanded')],
           [true, false, 'false']);
  await page.click(BOUTON);
  await page.waitForFunction(() => document.querySelector('[data-assistant-client="intro"]').textContent);
  verifier('la fenêtre s\'ouvre, le titre a la main, le visiteur sait ce qu\'il peut demander',
           [await visible(page, FENETRE), await page.evaluate(() => document.activeElement.id),
            await texte(page, '[data-assistant-client="intro"]')],
           [true, 'assistant-client-titre', 'Sans compte, l\'assistant répond sur nos services et sur le suivi d\'un numéro de colis. '
            + 'Connectez-vous pour parler de vos colis et de vos factures.']);
  verifier('… et que la démonstration n\'a aucun modèle', await texte(page, '.gs-aide__demo'),
           'Démonstration : aucun modèle d\'IA n\'est branché ici.');
  await poser(page, 'Combien coûte un envoi vers Haïti ?');
  verifier('une question : la phrase MODEL_UNAVAILABLE, rien d\'inventé', await dernierMessage(page),
           'L\'assistant ne répond pas encore aux questions : aucun modèle d\'IA n\'est branché. Vous pouvez parler à une personne.');
  await page.click('[data-assistant-client="humain"]');
  verifier('« Parler à une personne » : se connecter ou la page Contact, aucun formulaire',
           [await texte(page, '[data-assistant-client="dossier"] p'), await page.$$eval('[data-assistant-client="dossier"] a',
             (l) => l.map((a) => a.getAttribute('href'))), await page.$('[data-assistant-client="formulaire-dossier"]') === null],
           ['Pour parler à une personne, connectez-vous à votre compte, ou écrivez-nous depuis la page Contact.',
            ['connexion.html', 'contacts.html'], true]);
  verifier('… et l\'API refuse la demande d\'un visiteur (ESCALATION_REQUIRES_ACCOUNT)',
           await code(page, { message: 'Bonjour, aidez-moi', action: 'dossier', motif: 'autre' }), 'ESCALATION_REQUIRES_ACCOUNT');
  verifier('rien n\'est enregistré pour un visiteur', await page.evaluate(() => localStorage.getItem('gse-assistant-dossiers-demo')),
           null);
  await capture(page, 'assistant-client-visiteur');
  await page.keyboard.press('Escape');
  verifier('Échap ferme la fenêtre et rend la main au bouton',
           [await visible(page, FENETRE), await page.evaluate(() => document.activeElement.getAttribute('data-assistant-client'))],
           [false, 'ouvrir']);

  // -------------------------------------------------------------------------
  console.log('\nC. La cliente connectée (Mon compte)');
  await page.evaluate(() => window.GoshipAPI.connecter('marie-ange@exemple.com', 'demo1234'));
  const ids = await page.evaluate(() => {
    const d = JSON.parse(localStorage.getItem('gse-demo-donnees'));
    const moi = d.comptes.filter((c) => c.email === 'marie-ange@exemple.com')[0];
    return { sien: d.colis.filter((c) => c.client_id === moi.id)[0].numero,
             autre: d.colis.filter((c) => c.client_id && c.client_id !== moi.id)[0].numero };
  });
  await page.goto(SITE + '/mon-compte.html');
  await page.waitForSelector(BOUTON);
  await page.click(BOUTON);
  await page.waitForSelector('[data-assistant-client="demandes"]:not([hidden])');
  verifier('Mon compte : l\'intro du client, « Mes demandes d\'aide » vide',
           [await texte(page, '[data-assistant-client="intro"]'), await texte(page, '[data-assistant-client="demandes"] h3'),
            await texte(page, '[data-assistant-client="demandes"] p')],
           ['Posez votre question sur nos services, vos colis ou vos factures. L\'assistant ne répond qu\'avec des informations '
            + 'vérifiées et ne modifie rien dans votre compte.', 'Mes demandes d\'aide', 'Aucune demande pour l\'instant.']);
  await demanderPersonne(page, 'colis', '', 'Oui');
  verifier('un résumé trop court est refusé (INVALID_SUMMARY)', await texte(page, '.gs-aide__retour--erreur'),
           'Décrivez votre demande en 5 à 1 000 caractères.');
  await page.click('[data-assistant-client="formulaire-dossier"] .gs-aide__annuler');
  await demanderPersonne(page, 'colis', ids.autre, 'Où est ce colis, s\'il vous plaît ?');
  verifier('le colis d\'un autre client : « aucun colis à ce numéro dans votre compte »', await texte(page, '.gs-aide__retour--erreur'),
           'Aucun colis ni aucune facture à ce numéro dans votre compte.');
  await page.click('[data-assistant-client="formulaire-dossier"] .gs-aide__annuler');
  await demanderPersonne(page, 'livraison', ids.sien.toLowerCase(), 'Mon colis n\'est pas encore arrivé, merci de vérifier.');
  verifier('son colis : demande AS-000001 « ouverte », personne ne l\'a prise en charge',
           await texte(page, '[data-assistant-client="dossier-enregistre"]'),
           'Demande AS-000001 enregistrée. Statut : ouverte — personne ne l\'a encore prise en charge ; l\'équipe vous répondra.');
  await page.waitForSelector('[data-assistant-client="demandes"] li[data-dossier="AS-000001"]');
  verifier('« Mes demandes d\'aide » : le statut que la copie de la base rend', await texte(page, '[data-assistant-client="demandes"] li'),
           'AS-000001 · Une livraison · Ouverte — en attente de l\'équipe');
  const enregistre = await page.evaluate(() => window.GoshipAPI.assistantClient.mesDossiers());
  verifier('… avec sa référence (numéro en majuscules) et pris_en_charge à false',
           [enregistre[0].reference, enregistre[0].pris_en_charge, enregistre[0].statut], [{ type: 'colis', numero: ids.sien }, false, 'ouvert']);
  await capture(page, 'assistant-client-mon-compte');
  const rejoue = await page.evaluate(() => {
    const A = window.GoshipAPI.assistantClient;
    const c = { message: 'Ma facture est-elle payée ?', action: 'dossier', motif: 'facture', cle: 'essai-rejeu-0001' };
    return A.demander(c).then((a) => A.demander(c).then((b) => [a.deja, b.deja, a.dossier.numero === b.dossier.numero]));
  });
  verifier('la même demande rejouée (même clé) rend le même dossier', rejoue, [false, true, true]);
  verifier('trois demandes en cours au plus (SUPPORT_LIMIT)', [
    await code(page, { message: 'Une troisième demande.', action: 'dossier', motif: 'autre' }),
    await code(page, { message: 'Une quatrième demande.', action: 'dossier', motif: 'autre' })], ['aucune erreur', 'SUPPORT_LIMIT']);
  verifier('un motif inconnu est refusé comme par la fonction (INVALID_REQUEST)',
           await code(page, { message: 'Bonjour à vous', action: 'dossier', motif: 'piratage' }), 'INVALID_REQUEST');
  verifier('une question libre reste MODEL_UNAVAILABLE pour la cliente aussi', await code(page, { message: 'Où est mon colis ?' }),
           'MODEL_UNAVAILABLE');

  // -------------------------------------------------------------------------
  console.log('\nD. La copie démo contre la base (mêmes clés)');
  const demo = await page.evaluate(() => {
    const A = window.GoshipAPI.assistantClient;
    return A.mesDossiers().then((l) => ({ mes: l }));
  });
  verifier('un dossier : mêmes clés que celui d\'assistant_demander_dossier', cles(demo.mes[0]), cles(REEL.dossier));
  const avecRef = (l) => l.filter((x) => x.reference)[0];
  const sansRef = (l) => l.filter((x) => !x.reference)[0];
  verifier('« Mes demandes d\'aide » : mêmes clés que mes_dossiers_support (avec et sans référence)',
           [cles(avecRef(demo.mes)), cles(sansRef(demo.mes)), demo.mes.length > 1],
           [cles(avecRef(REEL.mes_dossiers)), cles(sansRef(REEL.mes_dossiers)), REEL.mes_dossiers.length > 1]);
  verifier('les deux côtés : « ouvert », jamais pris en charge à la création', [REEL.dossier.statut, REEL.dossier.pris_en_charge],
           [demo.mes[demo.mes.length - 1].statut, demo.mes[demo.mes.length - 1].pris_en_charge]);

  // -------------------------------------------------------------------------
  console.log('\nE. L\'anglais, le téléphone');
  await page.evaluate(() => window.GoshipAPI.deconnecter());
  {
    const ctxEn = await contexte(navigateur, { largeur: 390, hauteur: 844 });
    const p = await nouvellePage(ctxEn);
    await p.goto(SITE + '/en/support.html');
    await p.waitForSelector(BOUTON);
    verifier('en/support.html : le bouton en anglais', await texte(p, BOUTON), 'A question?');
    await p.click(BOUTON);
    await p.waitForFunction(() => document.querySelector('[data-assistant-client="intro"]').textContent);
    await poser(p, 'How much to Haiti?');
    verifier('… la réponse sans modèle, en anglais', await dernierMessage(p),
             'The assistant does not answer questions yet: no AI model is connected. You can talk to a person.');
    const boite = await p.evaluate(() => {
      const r = document.querySelector('[data-assistant-client="fenetre"]').getBoundingClientRect();
      return [r.left >= 0, r.right <= window.innerWidth, r.top >= 0];
    });
    verifier('téléphone (390 px) : la fenêtre tient dans l\'écran', boite, [true, true, true]);
    await capture(p, 'assistant-client-telephone-en');
    await ctxEn.close();
  }

  // -------------------------------------------------------------------------
  console.log('\nF. Rien d\'autre');
  const apres = await page.evaluate(() => localStorage.getItem('gse-demo-donnees'));
  // « prog » : les programmes de la démonstration, créés à leur première lecture par « Mes avantages »
  // de Mon compte (programmesDemo), pas par l'assistant
  const differences = Object.keys(JSON.parse(apres)).filter((k) => k !== 'prog' &&
    JSON.stringify(JSON.parse(apres)[k]) !== JSON.stringify(JSON.parse(avant)[k]));
  verifier('aucune donnée opérationnelle n\'a changé (colis, factures, comptes de la démonstration)', differences, []);
  verifier('aucune requête vers Supabase', appelsSupabase, 0);
  verifier('aucune erreur JavaScript', erreursJs, []);
  await ctx.close();
} finally {
  await navigateur.close();
}

console.log('\n' + resultats.length + ' vérifications, ' + resultats.filter(Boolean).length + ' réussies.');
process.exit(resultats.every(Boolean) ? 0 : 1);
