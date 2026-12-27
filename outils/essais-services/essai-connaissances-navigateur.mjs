// Éprouve, dans un vrai navigateur et en mode démonstration, l'onglet « Fiches de l'assistant »
// (assets/js/connaissances.js) et la copie démo de la relecture des fiches (api.js, connaissancesDemo).
//
//   A. qui voit l'onglet : l'administration (settings.manage) oui, l'employé non ; la copie démo
//      refuse l'employé comme la base (non-autorise, phrase de connaissance_exiger) ;
//   B. la liste : les fiches en attente de la copie démo (visiteurs et clients), les sensibles
//      d'abord, la ligne de santé ;
//   C. une fiche qui porte une règle (decision_requise) : sans référence, la phrase de la base
//      (DECISION_REQUIRED) ; avec, elle est approuvée et quitte la liste ;
//   D. une fiche ordinaire : approuvée sans motif ; puis une autre refusée (motif obligatoire) ;
//   E. une fiche sensible : l'avis, le motif et la référence demandés ; la copie démo n'a pas de
//      propriétaire, donc la décision est refusée avec la phrase de la base, et rien ne change ;
//   F. « Modifier » : le texte se lit et s'écrit dans la fenêtre ; une nouvelle version est rédigée
//      et soumise (l'ancienne, en attente, est refusée) ; son auteur ne peut pas l'approuver
//      (SELF_APPROVAL) ; une fiche sensible garde son ancienne version en attente (seul le
//      propriétaire la refuse) ;
//   G. l'anglais, l'apparence sombre, le téléphone ;
//   H. aucune donnée d'exploitation touchée, aucune requête vers Supabase, aucune erreur JavaScript.
//
// Aucun appel à Supabase : config.js est remplacé par une configuration vide (mode démonstration),
// et toute requête vers supabase.co est coupée (et comptée).
//
//     cd <racine du site> && python3 -m http.server 8765 --bind 127.0.0.1 &
//     node outils/essais-services/essai-connaissances-navigateur.mjs
//
// CAPTURES=<dossier> enregistre les captures. GOSHIP_PLAYWRIGHT : chemin de Playwright.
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
  console.log('  ' + (bon ? 'OK  ' : 'RATÉ') + ' ' + titre.padEnd(78) + ' ' + (bon ? '' : JSON.stringify(obtenu)));
  if (!bon) console.log('       attendu : ' + JSON.stringify(attendu));
  resultats.push(bon);
}
async function capture(page, nom) {
  if (CAPTURES) await page.screenshot({ path: `${CAPTURES}/${nom}.png` });
}

async function nouvellePage(navigateur, options) {
  options = options || {};
  const ctx = await navigateur.newContext({ viewport: { width: options.largeur || 1280, height: options.hauteur || 900 },
                                            locale: 'fr-FR', deviceScaleFactor: CAPTURES ? 2 : 1 });
  await ctx.route('**/assets/js/config.js', (r) => r.fulfill({ contentType: 'application/javascript',
                                                               body: 'window.GOSHIP_CONFIG={};' }));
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
  await page.evaluate((email) => window.GoshipAPI.deconnecter().then(() => window.GoshipAPI.connecter(email, 'demo1234')),
                      options.email || 'admin@goship.demo');
  await page.goto(SITE + '/admin.html');
  await page.waitForSelector('[data-ecran="tableau"]:not([hidden])');
  return page;
}

const ONGLET = '[data-onglet-vue="connaissances"]';
const DLG = '[data-dialogue="connaissance"]';
const visible = (page, sel) => page.evaluate((s) => {
  const n = document.querySelector(s);
  return !!n && !n.closest('[hidden]') && !n.hasAttribute('data-interdit') && getComputedStyle(n).display !== 'none';
}, sel);
const texte = (page, sel) => page.evaluate((s) => { const n = document.querySelector(s); return n ? n.textContent.replace(/\s+/g, ' ').trim() : null; }, sel);
const lignes = (page) => page.evaluate(() => Array.from(document.querySelectorAll('[data-lignes="connaissances"] tr'))
  .map((tr) => ({ version: +tr.getAttribute('data-version'), texte: tr.textContent.replace(/\s+/g, ' ').trim() })));
async function ouvrirOnglet(page) {
  await page.click(ONGLET);
  await page.waitForFunction(() => document.querySelectorAll('[data-lignes="connaissances"] tr').length > 0 ||
                                   !document.querySelector('[data-vide="connaissances"]').hidden);
}
async function ouvrirFiche(page, fiche) {
  await page.evaluate((f) => {
    const tr = Array.from(document.querySelectorAll('[data-lignes="connaissances"] tr')).filter((x) => x.textContent.indexOf(f + ' ·') >= 0)[0];
    tr.click();
  }, fiche);
  await page.waitForSelector(DLG + '[open]');
  await page.waitForFunction((d) => document.querySelector(d + ' [data-connaissance-texte]').textContent !== 'Lecture de la fiche…', DLG);
}
async function ouvrirVersion(page, fiche, numero) {
  await page.evaluate((c) => {
    Array.from(document.querySelectorAll('[data-lignes="connaissances"] tr'))
      .filter((x) => x.textContent.indexOf(c) >= 0)[0].click();
  }, fiche + ' · v' + numero);
  await page.waitForSelector(DLG + '[open]');
  await page.waitForFunction((d) => document.querySelector(d + ' [data-connaissance-texte]').textContent !== 'Lecture de la fiche…', DLG);
}
// Les messages passés au bandeau (événement goship:toast d'admin.js)
async function ecouterAnnonces(page) {
  await page.evaluate(() => {
    window.__annonces = [];
    document.addEventListener('goship:toast', (e) => window.__annonces.push(e.detail.message));
  });
}
const erreurFenetre = (page) => texte(page, DLG + ' [data-form-erreur]');
async function attendreErreur(page) {
  await page.waitForFunction((d) => !document.querySelector(d + ' [data-form-erreur]').hidden, DLG);
  return erreurFenetre(page);
}
async function attendreFermeture(page) {
  await page.waitForFunction((d) => !document.querySelector(d).open, DLG);
  await page.waitForTimeout(500);
}

const navigateur = await chromium.launch();
try {
  // -------------------------------------------------------------------------
  console.log('A. Qui voit l\'onglet');
  {
    const emp = await nouvellePage(navigateur, { email: 'employe@goship.demo' });
    verifier('employé : l\'onglet est caché', await visible(emp, ONGLET), false);
    const refus = await emp.evaluate(() => window.GoshipAPI.admin.connaissances.aRevoir().then(
      () => 'accepté', (e) => [e.code, e.detail]));
    verifier('employé : la copie démo refuse comme la base', refus,
             ['non-autorise', 'Réservé à l\'administration de la base de connaissances.']);
    await emp.context().close();
  }

  const page = await nouvellePage(navigateur);
  const avant = await page.evaluate(() => localStorage.getItem('gse-demo-donnees'));
  verifier('administration : l\'onglet est visible', await visible(page, ONGLET), true);

  // -------------------------------------------------------------------------
  console.log('B. La liste des fiches en attente');
  await ouvrirOnglet(page);
  verifier('titre de la vue', await texte(page, '[data-titre-vue]'), 'Fiches de l\'assistant');
  const fichesDemo = await page.evaluate(() => (window.GoshipConnaissancesDemo.fiches || []).length);
  let liste = await lignes(page);
  verifier('une ligne par fiche de la copie démo', liste.length, fichesDemo);
  verifier('les fiches sensibles d\'abord', liste.slice(0, 3).every((l) => /Sensible/.test(l.texte)), true);
  await page.waitForFunction(() => document.querySelector('[data-connaissances-sante]').textContent.length > 0);
  verifier('ligne de santé', await texte(page, '[data-connaissances-sante]'),
           '0 approuvée(s) · ' + fichesDemo + ' en attente · 0 refusée(s) · ' + fichesDemo + ' fiche(s) en tout');
  await capture(page, 'connaissances-liste');

  // -------------------------------------------------------------------------
  console.log('C. Une fiche qui porte une règle (decision_requise)');
  await ouvrirFiche(page, 'public.delais.envoi');
  verifier('le texte complet est affiché', (await texte(page, DLG + ' [data-connaissance-texte]')).length > 100, true);
  verifier('la référence est demandée, pas l\'avis sensible',
           [await visible(page, DLG + ' [data-connaissance-reference]'), await visible(page, DLG + ' [data-connaissance-avis]')],
           [true, false]);
  await page.evaluate((d) => { document.querySelector(d + ' [name="reference"]').removeAttribute('maxlength'); }, DLG);
  // Sans référence, la page ne l'envoie même pas : la phrase est celle de la base
  await page.click(DLG + ' [data-envoyer]');
  verifier('sans référence : la phrase de DECISION_REQUIRED', await attendreErreur(page),
           'Référence d\'une décision écrite du propriétaire obligatoire (fiche sensible ou règle métier).');
  // La copie démo refuse d'elle-même, comme la base, si on contourne la page
  const direct = await page.evaluate(() => {
    const v = Array.from(document.querySelectorAll('[data-lignes="connaissances"] tr'))
      .filter((x) => x.textContent.indexOf('public.delais.envoi ·') >= 0)[0].getAttribute('data-version');
    return window.GoshipAPI.admin.connaissances.approuver(+v, null, null).then(() => 'accepté', (e) => e.code);
  });
  verifier('copie démo, sans référence : DECISION_REQUIRED', direct, 'DECISION_REQUIRED');
  // La colonne reference_decision n'accepte ni accents ni guillemets : la page le dit avant l'envoi
  await page.fill(DLG + ' [name="reference"]', 'Décision du propriétaire du 26/12/2026');
  await page.click(DLG + ' [data-envoyer]');
  verifier('référence avec accents : refusée avant l\'envoi, la forme est expliquée', await attendreErreur(page),
           'Référence : 5 à 200 signes, lettres sans accents, chiffres, espaces et . / _ - : # seulement.');
  const accents = await page.evaluate(() => {
    const v = Array.from(document.querySelectorAll('[data-lignes="connaissances"] tr'))
      .filter((x) => x.textContent.indexOf('public.delais.envoi ·') >= 0)[0].getAttribute('data-version');
    return window.GoshipAPI.admin.connaissances.approuver(+v, null, 'Décision du 26/12').then(() => 'accepté', (e) => e.code);
  });
  verifier('copie démo, référence avec accents : refusée comme par la contrainte de la base', accents, 'INVALID_TRANSITION');
  await page.fill(DLG + ' [name="reference"]', 'Decision proprietaire 26/12/2026');
  await capture(page, 'connaissances-fiche-regle');
  await page.click(DLG + ' [data-envoyer]');
  await attendreFermeture(page);
  liste = await lignes(page);
  verifier('approuvée : elle quitte la liste', [liste.length, liste.some((l) => /public\.delais\.envoi ·/.test(l.texte))],
           [fichesDemo - 1, false]);

  // -------------------------------------------------------------------------
  console.log('D. Une fiche ordinaire, approuvée puis une autre refusée');
  await ouvrirFiche(page, 'public.contact.joindre');
  verifier('ni référence ni avis', [await visible(page, DLG + ' [data-connaissance-reference]'),
                                    await visible(page, DLG + ' [data-connaissance-avis]')], [false, false]);
  await page.click(DLG + ' [data-envoyer]');
  await attendreFermeture(page);
  verifier('approuvée sans motif', (await lignes(page)).length, fichesDemo - 2);
  await ouvrirFiche(page, 'public.suivi.colis');
  await page.click(DLG + ' [data-connaissance-refuser]');
  verifier('refuser sans motif : REASON_REQUIRED', await attendreErreur(page), 'Motif obligatoire (5 caractères au moins).');
  await page.fill(DLG + ' [name="motif"]', 'Texte à revoir avec le propriétaire');
  await page.click(DLG + ' [data-connaissance-refuser]');
  await attendreFermeture(page);
  verifier('refusée : elle quitte la liste', (await lignes(page)).length, fichesDemo - 3);
  await page.waitForFunction(() => /2 approuvée/.test(document.querySelector('[data-connaissances-sante]').textContent));
  verifier('santé après les décisions', await texte(page, '[data-connaissances-sante]'),
           '2 approuvée(s) · ' + (fichesDemo - 3) + ' en attente · 1 refusée(s) · ' + fichesDemo + ' fiche(s) en tout');

  // -------------------------------------------------------------------------
  console.log('E. Une fiche sensible');
  await ouvrirFiche(page, 'public.tarifs.prix');
  verifier('l\'avis, le motif obligatoire et la référence', [
    await visible(page, DLG + ' [data-connaissance-avis]'),
    await texte(page, DLG + ' [data-connaissance-motif-libelle]'),
    await visible(page, DLG + ' [data-connaissance-reference]')], [true, 'Motif (obligatoire, gardé au journal)', true]);
  await page.click(DLG + ' [data-envoyer]');
  verifier('sans motif : REASON_REQUIRED (avant tout appel)', await attendreErreur(page), 'Motif obligatoire (5 caractères au moins).');
  await page.fill(DLG + ' [name="motif"]', 'Prix vérifié sur la page Tarifs');
  await page.fill(DLG + ' [name="reference"]', 'Decision proprietaire 26/12/2026');
  await capture(page, 'connaissances-fiche-sensible');
  await page.click(DLG + ' [data-envoyer]');
  await page.waitForFunction((d) => /propriétaire, avec son code/.test(document.querySelector(d + ' [data-form-erreur]').textContent), DLG);
  verifier('sans propriétaire : la phrase de la base', await erreurFenetre(page),
           'Une fiche sensible ne s\'approuve que par le propriétaire, avec son code.');
  await page.click(DLG + ' [data-connaissance-refuser]');
  await page.waitForTimeout(600);
  verifier('refuser une fiche sensible demande aussi le propriétaire', await erreurFenetre(page),
           'Une fiche sensible ne s\'approuve que par le propriétaire, avec son code.');
  // Une saisie a eu lieu : la fermeture demande confirmation (règle commune des fenêtres)
  await page.evaluate((d) => document.querySelector(d).close(), DLG);
  verifier('rien n\'a changé pour la fiche sensible', (await lignes(page)).length, fichesDemo - 3);

  // -------------------------------------------------------------------------
  console.log('F. Modifier une fiche : une nouvelle version');
  await ecouterAnnonces(page);
  const FICHE = 'public.adresse_miami.fonctionnement';
  await ouvrirVersion(page, FICHE, 1);
  verifier('« Modifier » est proposé et actif', [await visible(page, DLG + ' [data-connaissance-modifier]'),
    await page.evaluate((d) => document.querySelector(d + ' [data-connaissance-modifier]').disabled, DLG)], [true, false]);
  await page.click(DLG + ' [data-connaissance-modifier]');
  verifier('mode écriture : la zone d\'écriture remplace le texte et les décisions', [
    await visible(page, DLG + ' [data-connaissance-edition]'), await visible(page, DLG + ' [data-connaissance-texte]'),
    await visible(page, DLG + ' [data-envoyer]'), await visible(page, DLG + ' [data-connaissance-refuser]'),
    await visible(page, DLG + ' [data-connaissance-enregistrer]')], [true, false, false, false, true]);
  const ecrit = await page.evaluate((d) => document.querySelector(d + ' [name="contenu_edite"]').value, DLG);
  verifier('le texte proposé est la fiche entière, sans coupures de mise en page',
           [ecrit.length > 100, /[^\n]\n(?!\n|- )/.test(ecrit)], [true, false]);
  verifier('la fiche n\'est pas sensible : pas d\'avis du propriétaire', await visible(page, DLG + ' [data-connaissance-edition-sensible]'), false);
  await page.click(DLG + ' [data-connaissance-enregistrer]');
  verifier('rien de changé : rien n\'est envoyé', await attendreErreur(page),
           'Rien n’a changé : modifiez le titre ou le texte avant d’enregistrer.');
  await page.click(DLG + ' [data-connaissance-annuler]');
  verifier('« Annuler la modification » revient à la lecture',
           [await visible(page, DLG + ' [data-connaissance-texte]'), await visible(page, DLG + ' [data-envoyer]'),
            await visible(page, DLG + ' [data-connaissance-edition]')], [true, true, false]);
  await page.click(DLG + ' [data-connaissance-modifier]');
  await page.fill(DLG + ' [name="titre_edite"]', 'ab');
  await page.click(DLG + ' [data-connaissance-enregistrer]');
  verifier('titre trop court : refusé avant l\'envoi', await attendreErreur(page),
           'Titre de 3 à 200 signes, texte de 20 à 20 000 signes.');
  await page.fill(DLG + ' [name="titre_edite"]', 'Votre adresse à Miami, version revue');
  await page.fill(DLG + ' [name="contenu_edite"]', ecrit + '\n\nTexte ajouté pour l’essai de modification.');
  await capture(page, 'connaissances-modifier');
  await page.click(DLG + ' [data-connaissance-enregistrer]');
  await attendreFermeture(page);
  liste = await lignes(page);
  verifier('la v1 a quitté la liste, la v2 attend, avec son nouveau titre', [
    liste.some((l) => l.texte.indexOf(FICHE + ' · v1') >= 0),
    liste.filter((l) => l.texte.indexOf(FICHE + ' · v2') >= 0).map((l) => /Votre adresse à Miami, version revue/.test(l.texte) && /En attente/.test(l.texte))],
    [false, [true]]);
  verifier('le nombre de fiches en attente ne change pas', liste.length, fichesDemo - 3);
  verifier('le message dit que l\'ancienne est refusée', await page.evaluate(() => window.__annonces.slice(-1)[0]),
           'Version 2 soumise ; l’ancienne est refusée. Une autre personne habilitée doit l’approuver.');
  await ouvrirVersion(page, FICHE, 2);
  verifier('la v2 porte le texte écrit', /Texte ajouté pour l’essai de modification\./.test(await texte(page, DLG + ' [data-connaissance-texte]')), true);
  await page.click(DLG + ' [data-envoyer]');
  await page.waitForFunction((d) => !document.querySelector(d + ' [data-form-erreur]').hidden, DLG);
  verifier('son auteur ne peut pas l\'approuver (SELF_APPROVAL)', await erreurFenetre(page), 'L\'auteur d\'une version ne l\'approuve pas.');
  await page.evaluate((d) => document.querySelector(d).close(), DLG);

  // Une fiche sensible : l'ancienne version reste en attente (refuser demande le propriétaire)
  await ouvrirVersion(page, 'public.tarifs.prix', 1);
  await page.click(DLG + ' [data-connaissance-modifier]');
  verifier('fiche sensible : l\'avis du propriétaire en écriture', await visible(page, DLG + ' [data-connaissance-edition-sensible]'), true);
  await page.fill(DLG + ' [name="contenu_edite"]',
                  (await page.evaluate((d) => document.querySelector(d + ' [name="contenu_edite"]').value, DLG)) + ' Phrase ajoutée.');
  await page.click(DLG + ' [data-connaissance-enregistrer]');
  await attendreFermeture(page);
  liste = await lignes(page);
  verifier('fiche sensible : la v1 et la v2 attendent toutes les deux', [
    liste.some((l) => l.texte.indexOf('public.tarifs.prix · v1') >= 0),
    liste.some((l) => l.texte.indexOf('public.tarifs.prix · v2') >= 0), liste.length], [true, true, fichesDemo - 2]);
  verifier('le message demande de refuser l\'ancienne', await page.evaluate(() => window.__annonces.slice(-1)[0]),
           'Version 2 soumise. L’ancienne reste en attente : refusez-la. Une autre personne habilitée doit approuver la nouvelle.');
  const ecritureEmploye = await (async () => {
    const emp = await nouvellePage(navigateur, { email: 'employe@goship.demo' });
    const r = await emp.evaluate(() => window.GoshipAPI.admin.connaissances.rediger(
      { id: 'public.contact.joindre' }, { langue: 'fr', titre: 'Titre', contenu: 'Un texte assez long pour passer.',
                                          source: { type: 'documentation', reference: 'essai' } })
      .then(() => 'accepté', (e) => e.code));
    await emp.context().close();
    return r;
  })();
  verifier('employé : la copie démo refuse d\'écrire une version', ecritureEmploye, 'non-autorise');

  // -------------------------------------------------------------------------
  console.log('F bis. Les versions approuvées : laquelle est servie, retirer une version');
  const RET = '[data-dialogue="connaissance-retrait"]';
  const approuvees = (pg) => pg.evaluate(() => Array.from(document.querySelectorAll('[data-lignes="approuvees"] tr'))
    .map((tr) => ({ version: +tr.getAttribute('data-version-approuvee'), texte: tr.textContent.replace(/\s+/g, ' ').trim(),
                    servie: (tr.querySelector('[data-servie]') || {}).getAttribute ? tr.querySelector('[data-servie]').getAttribute('data-servie') : null })));
  await page.click('[data-connaissances-relire]');
  await page.waitForFunction(() => document.querySelectorAll('[data-lignes="approuvees"] tr').length >= 2);
  let app = await approuvees(page);
  verifier('les deux fiches approuvées sont listées, chacune servie', [
    app.length, app.every((l) => l.servie === 'oui'),
    app.some((l) => l.texte.indexOf('public.delais.envoi · v1') >= 0), app.some((l) => l.texte.indexOf('public.contact.joindre · v1') >= 0)],
    [2, true, true, true]);
  // Une v2 approuvée par une AUTRE personne remplace la v1 : la copie démo retire la v1 comme la base
  const remplacee = await page.evaluate(() => {
    const C = window.GoshipAPI.admin.connaissances;
    return C.rediger({ id: 'public.contact.joindre' }, { langue: 'fr', titre: 'Nous joindre, version deux',
      contenu: 'Un texte assez long pour passer les contrôles de la copie démo.', source: { type: 'documentation', reference: 'essai' } })
      .then((r) => {
        const cle = 'gse-connaissances-demo-versions';
        const liste = JSON.parse(localStorage.getItem(cle));
        liste.forEach((x) => { if (x.id === r.version) x.auteur = 'une-autre-personne'; });
        localStorage.setItem(cle, JSON.stringify(liste));
        return C.soumettre(r.version).then(() => C.approuver(r.version, null, null)).then(() => C.fiche('public.contact.joindre'));
      })
      .then((f) => f.versions.map((v) => v.numero + ':' + v.statut));
  });
  verifier('copie démo : approuver la v2 retire la v1', remplacee, ['1:DEPRECATED', '2:VERIFIED']);
  // Remettre la v1 approuvée pour voir « Remplacée » à l'écran (décision posée à la main, démo seulement)
  await page.evaluate(() => {
    const dec = JSON.parse(localStorage.getItem('gse-connaissances-demo')) || {};
    Object.keys(dec).forEach((k) => { if (dec[k].statut === 'DEPRECATED') dec[k].statut = 'VERIFIED'; });
    localStorage.setItem('gse-connaissances-demo', JSON.stringify(dec));
  });
  await page.click('[data-connaissances-relire]');
  await page.waitForFunction(() => document.querySelectorAll('[data-lignes="approuvees"] tr').length >= 3);
  app = await approuvees(page);
  const v1 = app.filter((l) => l.texte.indexOf('public.contact.joindre · v1') >= 0)[0];
  const v2 = app.filter((l) => l.texte.indexOf('public.contact.joindre · v2') >= 0)[0];
  verifier('deux versions approuvées : la v2 est servie, la v1 remplacée', [v2 && v2.servie, v1 && v1.servie,
    /Remplacée : plus servie/.test(v1 && v1.texte)], ['oui', 'non', true]);
  await capture(page, 'connaissances-approuvees');
  await page.click('[data-retirer-version="' + v1.version + '"]');
  await page.waitForSelector(RET + '[open]');
  verifier('la fenêtre dit que la version n\'est plus servie, sans avis sensible', [
    /Une version plus récente la remplace déjà/.test(await texte(page, RET + ' [data-retrait-avis]')),
    await visible(page, RET + ' [data-retrait-sensible]')], [true, false]);
  await page.click(RET + ' [data-envoyer]');
  await page.waitForFunction((d) => !document.querySelector(d + ' [data-form-erreur]').hidden, RET);
  verifier('sans motif : REASON_REQUIRED avant tout appel', await texte(page, RET + ' [data-form-erreur]'),
           'Motif obligatoire (5 caractères au moins).');
  await page.fill(RET + ' [name="motif"]', 'Remplacee par la version deux');
  await page.click(RET + ' [data-envoyer]');
  await page.waitForFunction((d) => !document.querySelector(d).open, RET);
  await page.waitForFunction(() => document.querySelectorAll('[data-lignes="approuvees"] tr').length === 2);
  app = await approuvees(page);
  verifier('la v1 a quitté la liste, la v2 reste servie', [
    app.some((l) => l.texte.indexOf('public.contact.joindre · v1') >= 0),
    (app.filter((l) => l.texte.indexOf('public.contact.joindre · v2') >= 0)[0] || {}).servie], [false, 'oui']);
  verifier('le message dit qu\'elle reste dans l\'historique', await page.evaluate(() => window.__annonces.slice(-1)[0]),
           'Version retirée : elle reste dans l’historique.');
  // La copie démo refuse comme la base : une version en attente, une fiche sensible
  const refusRetrait = await page.evaluate(() => {
    const C = window.GoshipAPI.admin.connaissances;
    return C.aRevoir().then((r) => {
      const attente = r.versions.filter((v) => v.sensibilite !== 'sensible')[0];
      const sensible = r.versions.filter((v) => v.sensibilite === 'sensible')[0];
      return Promise.all([
        C.deprecier(attente.version, 'Motif assez long').then(() => 'accepté', (e) => e.code),
        C.deprecier(sensible.version, 'Motif assez long').then(() => 'accepté', (e) => e.code)]);
    });
  });
  verifier('copie démo : retrait refusé pour une version en attente et une fiche sensible', refusRetrait,
           ['INVALID_TRANSITION', 'non-autorise']);
  // Une fiche demandée par son identifiant
  await page.fill('[data-connaissances-ouvrir] [name="fiche"]', 'fiche.qui.nexiste.pas');
  await page.click('[data-connaissances-ouvrir] [type="submit"]');
  await page.waitForFunction(() => window.__annonces.slice(-1)[0] === 'Aucune fiche ne porte cet identifiant.');
  verifier('identifiant inconnu : la page le dit', await page.evaluate(() => window.__annonces.slice(-1)[0]),
           'Aucune fiche ne porte cet identifiant.');

  // -------------------------------------------------------------------------
  console.log('F ter. Les fiches mises à jour avec le site (lot publié, « préparer puis approuver »)');
  // Le lot servi est celui du dépôt, un texte changé : public.delais.envoi
  await page.route('**/assets/js/connaissances-lot.js*', async (route) => {
    const rep = await route.fetch();
    const corps = await rep.text();
    const debut = corps.indexOf('window.GoshipConnaissancesLot = ') + 'window.GoshipConnaissancesLot = '.length;
    const lot = JSON.parse(corps.slice(debut, corps.lastIndexOf(';')));
    lot.fiches.forEach((f) => { if (f.id === 'public.delais.envoi') f.versions[0].contenu += '\n\nPhrase changée dans le site.'; });
    await route.fulfill({ contentType: 'application/javascript', body: 'window.GoshipConnaissancesLot = ' + JSON.stringify(lot) + ';' });
  });
  await page.click('[data-connaissances-relire]');
  // Le rechargement est asynchrone : on attend la ligne du texte changé
  await page.waitForFunction(() => !document.querySelector('[data-connaissances-maj]').hidden
                                   && document.querySelector('[data-maj-cocher="public.delais.envoi|fr"]'));
  const maj = () => page.evaluate(() => Array.from(document.querySelectorAll('[data-maj-cocher]'))
    .map((c) => c.getAttribute('data-maj-cocher').split('|')[0] + ':' + c.getAttribute('data-etat') + ':' + (c.checked ? 'cochée' : 'non')).sort());
  let lignesMaj = await maj();
  verifier('le texte changé dans le site est proposé, coché', lignesMaj.includes('public.delais.envoi:modifiee:cochée'), true);
  verifier('la fiche modifiée à l\'écran est signalée, pas cochée', lignesMaj.includes('public.contact.joindre:modifiee_ici:non'), true);
  verifier('les fiches absentes de la base sont « nouvelle », cochées',
           lignesMaj.includes('interne.scanner.poste:nouvelle:cochée'), true);
  verifier('une fiche dont la seule version a été refusée (section D) revient « nouvelle »',
           lignesMaj.includes('public.suivi.colis:nouvelle:cochée'), true);
  verifier('les fiches identiques ne sont pas proposées', lignesMaj.some((l) => /public\.livraison\.zones/.test(l)), false);
  await capture(page, 'connaissances-mises-a-jour');
  const aImporter = lignesMaj.filter((l) => /cochée$/.test(l)).length;
  const attenteAvant = (await lignes(page)).length;
  const IMP = '[data-dialogue="connaissances-import"]';
  await page.click('[data-maj-importer]');
  await page.waitForSelector(IMP + '[open]');
  verifier('la fenêtre liste les fiches cochées', await page.evaluate((d) => document.querySelectorAll(d + ' [data-import-liste] li').length, IMP),
           aImporter);
  await page.click(IMP + ' [data-envoyer]');
  await page.waitForFunction((d) => !document.querySelector(d + ' [data-form-erreur]').hidden, IMP);
  verifier('sans motif : REASON_REQUIRED avant tout appel', await texte(page, IMP + ' [data-form-erreur]'),
           'Motif obligatoire (5 caractères au moins).');
  await page.fill(IMP + ' [name="motif"]', 'Fiches mises a jour avec le site');
  await page.click(IMP + ' [data-envoyer]');
  await page.waitForFunction((d) => !document.querySelector(d).open, IMP);
  await page.waitForFunction((n) => document.querySelectorAll('[data-lignes="connaissances"] tr').length === n, attenteAvant + aImporter - 1)
    .catch(() => {});
  const apresImport = await lignes(page);
  verifier('le message dit combien attendent l\'approbation', await page.evaluate(() => window.__annonces.slice(-1)[0]),
           aImporter + ' fiche(s) importée(s) : elles attendent votre approbation dans la liste.');
  verifier('la nouvelle version du texte changé attend dans la liste (v2), en attente',
           apresImport.some((l) => l.texte.indexOf('public.delais.envoi · v2') >= 0 && /En attente/.test(l.texte)), true);
  await page.waitForFunction(() => !document.querySelector('[data-maj-cocher="public.delais.envoi|fr"]'));
  verifier('après l\'import, ne restent que les fiches modifiées à l\'écran (sections E, F, F bis), jamais cochées',
           await maj(), ['public.adresse_miami.fonctionnement:modifiee_ici:non', 'public.contact.joindre:modifiee_ici:non',
                         'public.tarifs.prix:modifiee_ici:non']);
  verifier('le bouton d\'import est inactif tant que rien n\'est coché',
           await page.evaluate(() => document.querySelector('[data-maj-importer]').disabled), true);
  await page.unroute('**/assets/js/connaissances-lot.js*');
  const refusLot = await (async () => {
    const emp = await nouvellePage(navigateur, { email: 'employe@goship.demo' });
    const r = await emp.evaluate(() => window.GoshipAPI.admin.connaissances.ecartsLot({ fiches: [{ id: 'x', versions: [] }] })
      .then(() => 'accepté', (e) => e.code));
    await emp.context().close();
    return r;
  })();
  verifier('employé : la copie démo refuse de comparer le lot', refusLot, 'non-autorise');

  // -------------------------------------------------------------------------
  console.log('G. Anglais, apparence sombre, téléphone');
  {
    const en = await nouvellePage(navigateur, { langue: 'en' });
    await ouvrirOnglet(en);
    await en.waitForTimeout(400);
    verifier('anglais : titre et en-têtes traduits', [await texte(en, '[data-vue="connaissances"] .gs-rapports__titre'),
      await texte(en, '[data-vue="connaissances"] thead th:nth-child(2)')], ['Assistant knowledge sheets', 'For whom']);
    await ouvrirFiche(en, 'public.tarifs.prix');
    await en.waitForTimeout(300);
    verifier('anglais : l\'avis sensible traduit', /^Sensitive sheet: only the owner/.test(await texte(en, DLG + ' [data-connaissance-avis]')), true);
    await capture(en, 'connaissances-anglais');
    await en.click(DLG + ' [data-connaissance-modifier]');
    await en.waitForTimeout(300);
    verifier('anglais : les boutons d\'écriture traduits', [await texte(en, DLG + ' [data-connaissance-annuler]'),
      await texte(en, DLG + ' [data-connaissance-enregistrer]')], ['Cancel the change', 'Save and submit']);
    verifier('anglais : la section des versions approuvées traduite', [
      await texte(en, '#connaissances-approuvees-titre'), await texte(en, '[data-connaissances-ouvrir] [type="submit"]')],
      ['Approved versions', 'Show its versions']);
    await en.waitForFunction(() => !document.querySelector('[data-connaissances-maj]').hidden);
    verifier('anglais : l\'encart des mises à jour traduit', [await texte(en, '#connaissances-maj-titre'),
      await texte(en, '[data-maj-importer]')], ['Site updates', 'Import the ticked sheets']);
    await en.context().close();

    const sombre = await nouvellePage(navigateur, { sombre: true });
    await ouvrirOnglet(sombre);
    await ouvrirFiche(sombre, 'public.tarifs.prix');
    const fond = await sombre.evaluate((d) => getComputedStyle(document.querySelector(d + ' [data-connaissance-texte]')).backgroundColor, DLG);
    verifier('sombre : le texte de la fiche a son fond sombre', fond, 'rgb(14, 24, 48)');
    await capture(sombre, 'connaissances-sombre');
    await sombre.context().close();

    const tel = await nouvellePage(navigateur, { largeur: 390, hauteur: 844 });
    await tel.evaluate(() => { const b = document.querySelector('[data-onglet-vue="connaissances"]'); b.click(); });
    await tel.waitForFunction(() => document.querySelectorAll('[data-lignes="connaissances"] tr').length > 0);
    const deborde = await tel.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    verifier('téléphone : la page ne déborde pas en largeur', deborde, false);
    await capture(tel, 'connaissances-telephone');
    await tel.context().close();
  }

  // -------------------------------------------------------------------------
  console.log('H. Rien d\'autre n\'a changé');
  const apres = await page.evaluate(() => localStorage.getItem('gse-demo-donnees'));
  verifier('données d\'exploitation de la démo inchangées', apres === avant, true);
  verifier('aucune requête vers Supabase', appelsSupabase, 0);
  verifier('aucune erreur JavaScript', erreursJs, []);
  await page.context().close();
} finally {
  await navigateur.close();
}
console.log(resultats.filter(Boolean).length + ' / ' + resultats.length + ' vérifications réussies.');
process.exit(resultats.every(Boolean) ? 0 : 1);
