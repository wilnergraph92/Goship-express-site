// Éprouve, dans un vrai navigateur et en mode démonstration, l'assistant des clients
// (GoShip AI, Phase 5 : assets/js/assistant-client.js) et sa copie démo (api.js, assistantClientDemo).
//
//   A. qui voit le bouton : rien sur un site configuré sans assistantClient ; avec assistantClient mais sans
//      assistantVisiteurs, seulement pour un client connecté (canal des visiteurs fermé) ; en démonstration, sur
//      toutes les pages du site (décision du propriétaire du 26/12/2026 : d'abord Support et Mon compte seuls),
//      l'accueil compris, et jamais sur le tableau de bord ;
//   B. le visiteur : la question reçoit la réponse du répondeur sans IA (une fiche PUBLIQUE de
//      démonstration, son titre au-dessus du texte, rien d'inventé) ; « Parler à une personne »
//      l'invite à se connecter, rien n'est enregistré ;
//   C. la cliente : refus (résumé trop court, colis d'un autre client), dossier « ouvert » à son
//      numéro, jamais « pris en charge », liste « Mes demandes d'aide », la même demande rejouée,
//      le plafond de trois demandes en cours ;
//   D. la copie démo contre la base : mêmes clés que les VRAIES réponses d'assistant_demander_dossier
//      et de mes_dossiers_support (essai-goship-ai-client.py les écrit dans
//      <dossier temporaire>/goship-essais-services/reponses-client.json : lancez-le d'abord) ;
//   E. l'anglais, le téléphone, le clavier (Échap) ;
//   G. le répondeur sans IA dans la fenêtre : des choix (boutons) qui posent leur titre, aucune réponse
//      (« Parler à une personne » mis en avant), le lien vers la page de suivi d'un numéro de colis ;
//   H. l'anti-robot des visiteurs (Cloudflare Turnstile) : rien de Cloudflare sans la clé publique ni avant
//      l'ouverture de la fenêtre ; le jeton accompagne la première question seulement ; refus et panne du
//      défi dits dans la fenêtre, un nouveau défi préparé. Mode « en ligne » simulé : la fonction Edge et le
//      script de Cloudflare sont des doublures (aucun réseau) ; la politique de sécurité de la page reçoit
//      l'adresse de Cloudflare comme build.py la pose quand turnstileSiteKey est réglé ;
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
// La dernière réponse du répondeur : son genre, le titre de la fiche, le texte, les choix, le lien de suivi
const derniereReponse = (page) => page.evaluate(() => {
  const l = document.querySelectorAll('[data-assistant-client="fil"] .gs-aide__message[data-repondeur]');
  const m = l[l.length - 1];
  if (!m) return null;
  const lien = m.querySelector('a[data-suivi]');
  return { genre: m.getAttribute('data-repondeur'), titre: (m.querySelector('.gs-aide__fiche') || {}).textContent || null,
           texte: m.querySelector('p:not(.gs-aide__fiche)').textContent,
           choix: Array.from(m.querySelectorAll('[data-choix]')).map((b) => b.getAttribute('data-choix')),
           suivi: lien ? [lien.getAttribute('href'), lien.textContent] : null };
});
const code = (page, corps) => page.evaluate((c) => window.GoshipAPI.assistantClient.demander(c).then(() => 'aucune erreur', (e) => e.code), corps);

async function poser(page, question) {
  const n = await page.$$eval('[data-assistant-client="fil"] .gs-aide__message', (l) => l.length);
  await page.fill('#assistant-client-message', question);
  await page.click('[data-assistant-client="question"] button[type="submit"]');
  // La question et sa réponse ; le message « Vérification anti-robot en cours… » (section H) n'en est pas une
  await page.waitForFunction((k) => document.querySelectorAll('[data-assistant-client="fil"] .gs-aide__message').length >= k + 2
    && !document.querySelector('[data-assistant-client="verification-attente"]'), n);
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
  // Site configuré avec assistantClient : le bouton n'apparaît qu'à un client connecté, tant que
  // assistantVisiteurs n'est pas posé (canal des visiteurs fermé en attendant l'anti-robot). La session est
  // simulée (API.session remplacée avant le chargement d'assistant-client.js) : aucune requête vers Supabase.
  for (const [cas, visiteurs, session, attendu] of [
    ['visiteur, canal des visiteurs fermé : aucun bouton', false, false, [true, false, false]],
    ['client connecté, canal des visiteurs fermé : le bouton', false, true, [true, false, true]],
    ['visiteur, canal des visiteurs ouvert (assistantVisiteurs) : le bouton', true, false, [true, true, true]]
  ]) {
    const ctx = await contexte(navigateur, {
      config: 'window.GOSHIP_CONFIG={supabaseUrl:"https://exemple-essai.supabase.co",supabaseKey:"cle-publique-essai",'
        + 'assistantClient:true' + (visiteurs ? ',assistantVisiteurs:true' : '') + '};'
    });
    await ctx.addInitScript((connecte) => {
      let api;
      Object.defineProperty(window, 'GoshipAPI', {
        configurable: true,
        get() { return api; },
        set(v) { v.session = () => Promise.resolve(connecte ? { user: { id: 'essai' } } : null); api = v; }
      });
    }, session);
    const p = await nouvellePage(ctx);
    await p.goto(SITE + '/support.html');
    await p.waitForFunction(() => window.GoshipAPI);
    await p.waitForTimeout(400);
    verifier('site configuré avec assistantClient, ' + cas,
             [await p.evaluate(() => window.GoshipAPI.assistantClient.actif),
              await p.evaluate(() => window.GoshipAPI.assistantClient.visiteurs), await visible(p, BOUTON)], attendu);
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
  verifier('le tableau de bord n\'a pas l\'assistant des clients', await visible(page, BOUTON), false);
  await page.evaluate(() => window.GoshipAPI.admin.exemples());
  // Se déconnecter depuis l'accueil : le tableau de bord recharge la page quand sa session part
  await page.goto(SITE + '/index.html');
  await page.waitForFunction(() => window.GoshipAPI);
  await page.evaluate(() => window.GoshipAPI.deconnecter());
  const avant = await page.evaluate(() => localStorage.getItem('gse-demo-donnees'));
  await page.waitForTimeout(300);
  // Le bouton est sur toutes les pages du site depuis le 26/12/2026 (demande du propriétaire), l'accueil compris
  verifier('l\'accueil a aussi l\'assistant (toutes les pages du site)', await visible(page, BOUTON), true);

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
  verifier('… et que la démonstration n\'a aucun modèle, ses fiches pas toutes validées', await texte(page, '.gs-aide__demo'),
           'Démonstration : aucun modèle d\'IA n\'est branché ici. Les réponses viennent des fiches de démonstration, '
           + 'qui ne sont pas toutes validées.');
  await poser(page, 'Comment avoir une adresse à Miami ?');
  const fichePublique = await page.evaluate(() => window.GoshipConnaissancesDemo.fiches
    .filter((f) => f.id === 'public.adresse_miami.fonctionnement')[0]);
  {
    const r = await derniereReponse(page);
    verifier('une question : le texte de la fiche publique, son titre au-dessus, sans ses questions types',
             [r.genre, r.titre, r.texte, /Questions types/.test(r.texte)],
             ['reponse', fichePublique.titre, fichePublique.contenu.split('\n\nQuestions types :')[0], false]);
  }
  await poser(page, 'Comment annoncer un achat ?');
  verifier('une fiche des clients n\'est jamais montrée au visiteur', await page.evaluate(() =>
    window.GoshipAPI.assistantClient.demander({ message: 'Comment annoncer un achat ?', langue: 'fr' })
      .then((r) => (r.repondeur.fiche ? [r.repondeur.fiche] : (r.repondeur.choix || []).map((c) => c.id))
        .every((id) => id.indexOf('public.') === 0))), true);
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
  verifier('une question libre reçoit le répondeur (aucun MODEL_UNAVAILABLE en démonstration)',
           await code(page, { message: 'Où est mon colis ?' }), 'aucune erreur');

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
    await poser(p, 'How do I get a Miami address?');
    {
      const r = await derniereReponse(p);
      verifier('… la fiche (en français, seule langue écrite) pour une question en anglais', [r.genre, r.titre],
               ['reponse', 'Votre adresse à Miami : comment acheter aux États-Unis avec GoShip']);
    }
    await poser(p, 'What will the weather be tomorrow?');
    verifier('… « aucune réponse » dans la langue de la page', await dernierMessage(p),
             'I don\'t have an answer to this question yet. Try other words, or ask to talk to a person from the GoShip Express team.');
    const boite = await p.evaluate(() => {
      const r = document.querySelector('[data-assistant-client="fenetre"]').getBoundingClientRect();
      return [r.left >= 0, r.right <= window.innerWidth, r.top >= 0];
    });
    verifier('téléphone (390 px) : la fenêtre tient dans l\'écran', boite, [true, true, true]);
    await capture(p, 'assistant-client-telephone-en');
    await ctxEn.close();
  }

  // -------------------------------------------------------------------------
  console.log('\nG. Le répondeur sans IA dans la fenêtre (cliente connectée)');
  await page.evaluate(() => window.GoshipAPI.connecter('marie-ange@exemple.com', 'demo1234'));
  await page.goto(SITE + '/mon-compte.html');
  await page.waitForSelector(BOUTON);
  await page.click(BOUTON);
  await page.waitForFunction(() => document.querySelector('[data-assistant-client="intro"]').textContent);
  await poser(page, 'colis');
  const choix = await derniereReponse(page);
  verifier('une question vague : la phrase et deux ou trois fiches à choisir (boutons)',
           [choix.genre, choix.texte, choix.choix.length >= 2 && choix.choix.length <= 3],
           ['choix', 'Votre question peut correspondre à plusieurs sujets. Lequel vous intéresse ?', true]);
  await capture(page, 'assistant-client-choix');
  // Le premier bouton de la dernière réponse à choix : son titre, puis un clic
  const premierChoix = (cliquer) => page.evaluate((c) => {
    const l = document.querySelectorAll('[data-repondeur="choix"]');
    const b = l[l.length - 1].querySelector('[data-choix]');
    if (c) b.click();
    return b.textContent;
  }, cliquer);
  const premierTitre = await premierChoix(false);
  {
    const n = await page.$$eval('[data-assistant-client="fil"] .gs-aide__message', (l) => l.length);
    await premierChoix(true);
    await page.waitForFunction((k) => document.querySelectorAll('[data-assistant-client="fil"] .gs-aide__message').length >= k + 2, n);
  }
  {
    const r = await derniereReponse(page);
    verifier('un clic sur un choix pose son titre, et la fiche répond',
             [await page.evaluate(() => { const l = document.querySelectorAll('.gs-aide__message--vous p'); return l[l.length - 1].textContent; }),
              r.genre, r.titre], [premierTitre, 'reponse', premierTitre]);
  }
  await poser(page, 'Pouvez-vous me prêter de l\'argent ?');
  verifier('rien ne correspond : la phrase honnête, « Parler à une personne » mis en avant',
           [(await derniereReponse(page)).genre, await dernierMessage(page),
            await page.evaluate(() => document.querySelector('[data-assistant-client="humain"]').classList.contains('gs-aide__humain--avant'))],
           ['aucune', 'Je n\'ai pas encore de réponse à cette question. Essayez avec d\'autres mots, ou demandez à parler à une '
            + 'personne de l\'équipe GoShip Express.', true]);
  await capture(page, 'assistant-client-aucune');
  await poser(page, 'Où en est le colis GSE-1000123-HT ?');
  {
    const r = await derniereReponse(page);
    verifier('un numéro de colis : le lien vers la page de suivi du site, plus de mise en avant',
             [r.genre, r.suivi, await page.evaluate(() =>
               document.querySelector('[data-assistant-client="humain"]').classList.contains('gs-aide__humain--avant'))],
             ['suivi', ['index.html?suivi=GSE-1000123-HT', 'Voir le suivi du colis'], false]);
  }
  await poser(page, 'Quels sont vos tarifs ?');
  {
    const r = await derniereReponse(page);
    verifier('les tarifs : la fiche (sensible, de démonstration) avec les tarifs de la démonstration remplis',
             [r.genre, /\{\{|information non disponible/.test(r.texte), / USD par livre/.test(r.texte)], ['reponse', false, true]);
  }
  await page.evaluate(() => window.GoshipAPI.deconnecter());

  // -------------------------------------------------------------------------
  console.log('\nH. L\'anti-robot des visiteurs (Cloudflare Turnstile simulé)');
  {
    const CLE_ESSAI = '1x00000000000000000000AA';
    // La doublure du script de Cloudflare : render et reset rendent un jeton (ou un refus, ou une erreur)
    const FAUX_TURNSTILE = `(function () {
      var ts = window.__ts = { rendus: [], resets: 0, n: 0, o: null };
      function emettre() {
        var mode = window.__tsMode || 'ok';
        if (mode === 'erreur') return ts.o['error-callback']();
        ts.o.callback(mode === 'refuse' ? 'jeton-refuse' : 'jeton-' + (++ts.n));
      }
      window.turnstile = {
        render: function (el, o) { ts.o = o; ts.rendus.push({ sitekey: o.sitekey, appearance: o.appearance,
          language: o.language, dansLaFenetre: !!el.closest('[data-assistant-client="fenetre"]') });
          setTimeout(emettre, 30); return 'w1'; },
        reset: function () { ts.resets++; setTimeout(emettre, 30); },
        remove: function () {}
      };
    })();`;
    async function contexteEnLigne(config) {
      const c = await contexte(navigateur, { config: 'window.GOSHIP_CONFIG=' + JSON.stringify(config) + ';' });
      const etat = { scripts: 0, envois: [] };
      await c.route('https://challenges.cloudflare.com/**', (r) => { etat.scripts++;
        return r.fulfill({ contentType: 'application/javascript', body: FAUX_TURNSTILE }); });
      // La politique de sécurité telle que build.py la pose avec turnstileSiteKey (script-src et frame-src)
      await c.route(/\/(en\/|ht\/)?support\.html$/, async (r) => {
        const rep = await r.fetch();
        // Une page construite avec la clé publique dans config.js porte déjà ces règles : on ne les double pas
        let corps = await rep.text();
        if (!corps.includes('https://challenges.cloudflare.com')) {
          corps = corps.replace("script-src 'self'", "script-src 'self' https://challenges.cloudflare.com")
            .replace(/(<meta http-equiv="Content-Security-Policy" content="[^"]*)"/, "$1; frame-src 'self' https://challenges.cloudflare.com\"");
        }
        return r.fulfill({ response: rep, body: corps });
      });
      // La fonction Edge : la règle du noyau (turnstile.mjs) — première question d'un visiteur avec un jeton
      await c.route('**/functions/v1/assistant-client', (r) => {
        const b = JSON.parse(r.request().postData() || '{}');
        etat.envois.push(b);
        const repondre = (statut, corps) => r.fulfill({ status: statut, contentType: 'application/json', body: JSON.stringify(corps) });
        if (config.turnstileSiteKey && !b.conversation && !b.verification) {
          return repondre(403, { erreur: { code: 'BOT_CHECK_REQUIRED', message: 'x' } });
        }
        if (b.verification === 'jeton-refuse') return repondre(403, { erreur: { code: 'BOT_CHECK_FAILED', message: 'x' } });
        return repondre(200, { reponse: 'Réponse de la doublure.', conversation: '6f1c2a7e-1111-4222-8333-944455556666', langue: 'fr' });
      });
      return { c, etat };
    }
    const enLigne = { supabaseUrl: SITE, supabaseKey: 'sb_publishable_essai', assistantClient: true, assistantVisiteurs: true };

    // 1. Avec la clé publique : rien de Cloudflare avant l'ouverture ; le défi dans la fenêtre ; jeton à la 1re question
    let { c, etat } = await contexteEnLigne({ ...enLigne, turnstileSiteKey: CLE_ESSAI });
    let p = await nouvellePage(c);
    await p.goto(SITE + '/support.html');
    await p.waitForSelector(BOUTON);
    verifier('avec la clé : aucun script de Cloudflare avant l\'ouverture de la fenêtre', etat.scripts, 0);
    await p.click(BOUTON);
    await p.waitForFunction(() => window.__ts && window.__ts.rendus.length === 1);
    verifier('à l\'ouverture par un visiteur : le script chargé une fois, le défi rendu dans la fenêtre, invisible sauf doute',
             [etat.scripts, await p.evaluate(() => window.__ts.rendus[0])],
             [1, { sitekey: CLE_ESSAI, appearance: 'interaction-only', language: 'fr', dansLaFenetre: true }]);
    await poser(p, 'Quels sont vos services ?');
    await poser(p, 'Et vos horaires ?');
    verifier('le jeton accompagne la première question seulement, la suite porte la conversation',
             etat.envois.map((b) => [b.verification || null, b.conversation || null, b.visiteur ? 'visiteur' : null]),
             [['jeton-1', null, 'visiteur'], [null, '6f1c2a7e-1111-4222-8333-944455556666', 'visiteur']]);
    verifier('les deux réponses affichées, aucun message d\'attente qui reste', [await dernierMessage(p),
             await p.$$eval('[data-assistant-client="verification-attente"]', (l) => l.length)], ['Réponse de la doublure.', 0]);
    await capture(p, 'assistant-client-anti-robot');
    await c.close();

    // 2. Jeton refusé par la fonction : la phrase du refus, un nouveau défi préparé
    ({ c, etat } = await contexteEnLigne({ ...enLigne, turnstileSiteKey: CLE_ESSAI }));
    p = await nouvellePage(c);
    await p.addInitScript(() => { window.__tsMode = 'refuse'; });
    await p.goto(SITE + '/support.html');
    await p.click(BOUTON);
    await poser(p, 'Bonjour');
    verifier('jeton refusé : la phrase du refus, un nouveau défi lancé, aucune conversation retenue',
             [await dernierMessage(p), await p.evaluate(() => window.__ts.resets), etat.envois.length],
             ['La vérification anti-robot n\'a pas abouti. Réessayez, ou écrivez-nous depuis la page Contact.', 1, 1]);
    // Le défi suivant réussit : la question repart avec le jeton neuf
    await p.evaluate(() => { window.__tsMode = 'ok'; window.turnstile.reset('w1'); });
    await p.waitForTimeout(100);
    await poser(p, 'Bonjour');
    verifier('après un nouveau défi réussi : la question repart avec un jeton neuf (pas le refusé)',
             /^jeton-\d+$/.test(etat.envois.at(-1).verification), true);
    await c.close();

    // 3. Le défi échoue (erreur de Cloudflare) : rien ne part vers la fonction, la fenêtre le dit
    ({ c, etat } = await contexteEnLigne({ ...enLigne, turnstileSiteKey: CLE_ESSAI }));
    p = await nouvellePage(c);
    await p.addInitScript(() => { window.__tsMode = 'erreur'; });
    await p.goto(SITE + '/support.html');
    await p.click(BOUTON);
    await p.waitForFunction(() => window.__ts && window.__ts.rendus.length === 1);
    await poser(p, 'Bonjour');
    verifier('défi en erreur : la phrase du refus, aucune question envoyée à la fonction',
             [await dernierMessage(p), etat.envois.length],
             ['La vérification anti-robot n\'a pas abouti. Réessayez, ou écrivez-nous depuis la page Contact.', 0]);
    await c.close();

    // 4. Sans la clé publique : rien de Cloudflare, pas de jeton (comme avant l'anti-robot)
    ({ c, etat } = await contexteEnLigne(enLigne));
    p = await nouvellePage(c);
    await p.goto(SITE + '/support.html');
    await p.click(BOUTON);
    await poser(p, 'Bonjour');
    verifier('sans clé publique : aucun script de Cloudflare, aucune vérification envoyée',
             [etat.scripts, etat.envois.map((b) => b.verification || null)], [0, [null]]);
    // Une clé de forme inconnue est ignorée (api.js) : pas de script non plus
    await c.close();
    ({ c, etat } = await contexteEnLigne({ ...enLigne, turnstileSiteKey: 'pas-une-cle' }));
    p = await nouvellePage(c);
    await p.goto(SITE + '/support.html');
    await p.click(BOUTON);
    await p.waitForTimeout(200);
    verifier('clé de forme inconnue : ignorée, aucun script de Cloudflare', [etat.scripts,
             await p.evaluate(() => window.GoshipAPI.assistantClient.antiRobot)], [0, '']);
    await c.close();

    // 5. La page en créole : le défi (s'il se montre) parle français, Cloudflare n'ayant pas le créole
    ({ c, etat } = await contexteEnLigne({ ...enLigne, turnstileSiteKey: CLE_ESSAI }));
    p = await nouvellePage(c);
    await p.goto(SITE + '/ht/support.html');
    await p.click(BOUTON);
    await p.waitForFunction(() => window.__ts && window.__ts.rendus.length === 1);
    verifier('page en créole : le défi en français', await p.evaluate(() => window.__ts.rendus[0].language), 'fr');
    await c.close();
    // Les refus voulus de la doublure (403) sont notés par le navigateur dans sa console : ce ne sont pas des
    // erreurs de la page
    for (let i = erreursJs.length - 1; i >= 0; i--) if (/status of 403/.test(erreursJs[i])) erreursJs.splice(i, 1);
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
