// Éprouve l'onglet « Comptabilité » (assets/js/compta.js) dans un vrai navigateur, contre une VRAIE
// base locale : la chaîne complète des migrations, PostgREST et la doublure de l'authentification de
// essai-mobile.py --serveur (http://localhost:54321). Rien ne touche la base de production : le
// config.js du site est remplacé, toute requête vers *.supabase.co est coupée (et comptée).
//
//     POSTGREST=… python3 outils/essais-services/essai-mobile.py --serveur &    # la base d'essai
//     cd <racine du site> && python3 -m http.server 8765 --bind 127.0.0.1 &
//     node outils/essais-services/essai-compta-navigateur.mjs
//
// Puis, en mode démonstration (config vide) : l'onglet dit qu'il n'a pas de copie démo.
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

function verifier(titre, obtenu, attendu) {
  const bon = JSON.stringify(obtenu) === JSON.stringify(attendu);
  console.log('  ' + (bon ? 'OK  ' : 'RATÉ') + ' ' + titre.padEnd(76) + ' ' + (bon ? '' : JSON.stringify(obtenu)));
  if (!bon) console.log('       attendu : ' + JSON.stringify(attendu));
  resultats.push(bon);
}
async function capture(page, nom, pleinePage = false) {
  if (CAPTURES) await page.screenshot({ path: `${CAPTURES}/${nom}.png`, fullPage: pleinePage });
}
// Le jour de Santo Domingo dans n jours (AAAA-MM-JJ) et son affichage JJ/MM/AAAA
function jour(n) { return new Date(Date.now() - 4 * 36e5 + (n || 0) * 864e5).toISOString().slice(0, 10); }

async function contexte(navigateur, config, largeur = 1440, hauteur = 960) {
  // bypassCSP : la politique du site n'autorise que le vrai projet Supabase ; la base d'essai
  // est sur localhost. Rien d'autre ne change.
  const ctx = await navigateur.newContext({ viewport: { width: largeur, height: hauteur }, locale: 'fr-FR', bypassCSP: true,
                                            deviceScaleFactor: CAPTURES ? 2 : 1 });
  await ctx.route('**/assets/js/config.js', (r) => r.fulfill({ contentType: 'application/javascript', body: config }));
  await ctx.route(/supabase\.co/, (r) => { appelsProduction++; return r.abort(); });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  return ctx;
}
async function connecter(page, email, mdp) {
  await page.goto(SITE + '/admin.html');
  await page.waitForSelector('[data-form="admin-connexion"]', { state: 'visible' });
  await page.fill('#adm-email', email);
  await page.fill('#adm-mdp', mdp);
  await page.click('[data-form="admin-connexion"] [data-envoyer]');
  await page.waitForSelector('[data-ecran="tableau"]:not([hidden])');
}
async function rubrique(page, nom) {
  await page.click(`[data-cpt-onglet="${nom}"]`);
  await page.waitForFunction(() => !document.querySelector('[data-vue="comptabilite"]').hasAttribute('aria-busy'));
}
const texte = (page, sel) => page.$eval(sel, (n) => n.innerText.replace(/\s+/g, ' ').trim());
async function remplir(page, valeurs) {
  for (const [nom, v] of Object.entries(valeurs)) {
    const sel = `[data-form="compta"] [name="${nom}"]`;
    const type = await page.$eval(sel, (n) => n.tagName === 'SELECT' ? 'select' : n.type);
    if (type === 'select') await page.selectOption(sel, v);
    else if (type === 'checkbox') { if (v) await page.check(sel); }
    else await page.fill(sel, v);
  }
}
async function envoyer(page) {
  await page.click('[data-cpt-valider]');
  await page.waitForFunction(() => {
    const d = document.querySelector('[data-dialogue="compta-formulaire"]');
    const err = d.querySelector('[data-form-erreur]');
    return !d.open || (err && !err.hidden);
  });
  const erreur = await page.$eval('[data-dialogue="compta-formulaire"]', (d) => d.open ? d.querySelector('[data-form-erreur]').textContent : '');
  await page.waitForFunction(() => !document.querySelector('[data-vue="comptabilite"]').hasAttribute('aria-busy'));
  return erreur;
}

const navigateur = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--no-sandbox'] });
try {
  const config = `window.GOSHIP_CONFIG={supabaseUrl:${JSON.stringify(BASE)},supabaseKey:'cle-publique-essai'};`;
  const ctx = await contexte(navigateur, config);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => erreursJs.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !/supabase\.co|fonts|ERR_FAILED|storage\/v1|Failed to load resource|400|403|404/.test(m.text())) erreursJs.push(m.text()); });

  console.log('1. L\'administrateur ouvre l\'onglet');
  await connecter(page, 'equipe@goship.test', 'admin-essai-1');
  verifier('l\'onglet « Comptabilité » est dans le menu Finance, après Factures',
    await page.$$eval('[aria-labelledby="menu-finance"] [data-onglet-vue]', (b) => b.map((x) => x.getAttribute('data-onglet-vue'))),
    ['factures', 'comptabilite']);
  await page.click('[data-onglet-vue="comptabilite"]');
  await page.waitForSelector('[data-vue="comptabilite"]:not([hidden])');
  // Les droits sont lus avant la rubrique : attendre que le corps ait reçu quelque chose
  await page.waitForFunction(() => !document.querySelector('[data-vue="comptabilite"]').hasAttribute('aria-busy')
    && document.querySelector('[data-cpt-corps]').childElementCount > 0);
  verifier('pas encore démarrée : le bloc le dit, avec le bouton « Démarrer »',
    [await texte(page, '[data-cpt-corps] .gs-sv__bloc h2'), (await page.$$('text=Démarrer la comptabilité')).length > 0],
    ['La comptabilité n’est pas démarrée', true]);
  await capture(page, '1-non-demarree');

  console.log('\n2. Un taux, puis démarrer');
  await rubrique(page, 'taux');
  verifier('aucun taux : le message le dit', (await texte(page, '[data-cpt-corps]')).includes('Aucun taux de change'), true);
  await page.click('text=Nouveau taux');
  await remplir(page, { devise: 'USD', taux: '60,50', effet: jour(-60), source: 'banque_centrale', reference: 'BCRD, taux du jour', verifie: true });
  verifier('un taux vérifié s\'enregistre', await envoyer(page), '');
  verifier('la liste le montre : USD, 60,5 DOP pour 1 unité, vérifié',
    await page.$$eval('[data-cpt-corps] tbody tr', (trs) => trs.map((tr) => [tr.cells[0].innerText, tr.cells[1].innerText, tr.cells[5].innerText.trim()])),
    [['USD', '60,5', 'Vérifié']]);
  await rubrique(page, 'synthese');
  await page.click('text=Démarrer la comptabilité');
  await remplir(page, { date: jour(-30), motif: 'Démarrage de la comptabilité' });
  verifier('démarrer : accepté', await envoyer(page), '');
  const etat = await texte(page, '[data-cpt-corps]');
  verifier('la vue d\'ensemble : démarrée, marge brute « pas le bénéfice net », trésorerie, créances',
    ['Démarrée le', 'Marge brute (pas le bénéfice net)', 'Trésorerie disponible', 'Les clients doivent', 'Dû aux fournisseurs']
      .map((m) => etat.includes(m)), [true, true, true, true, true]);
  verifier('aucune écriture en attente, aucune anomalie',
    await page.$$eval('[data-cpt-corps] .gs-sv__chiffre', (d) => d.slice(1, 3).map((x) => x.querySelector('.gs-sv__valeur').innerText)), ['0', '0']);
  await capture(page, '2-vue-ensemble');

  console.log('\n3. Les écritures');
  await rubrique(page, 'ecritures');
  const nb = await page.$$eval('[data-cpt-corps] tbody tr', (t) => t.length);
  verifier('les factures et paiements des clients ont leurs écritures, publiées', nb > 0 && (await texte(page, '[data-cpt-corps] tbody')).includes('Publiée'), true);
  await page.click('[data-cpt-corps] tbody tr');
  await page.waitForSelector('[data-dialogue="compta-ecriture"][open]');
  verifier('la fiche d\'une écriture : ses lignes en devise d\'origine et en DOP, le bouton « Extourner »',
    [(await page.$eval('[data-dialogue="compta-ecriture"] thead', (n) => n.textContent)).includes('Débit DOP'),
     (await texte(page, '[data-dialogue="compta-ecriture"] tbody')).includes('USD'),
     (await page.$$('[data-dialogue="compta-ecriture"] [data-cpt-ecriture-actions] >> text=Extourner')).length], [true, true, 1]);
  await capture(page, '3-ecriture');
  await page.click('[data-dialogue="compta-ecriture"] [data-cpt-fermer]');
  await page.waitForSelector('[data-dialogue="compta-ecriture"]', { state: 'hidden' });

  console.log('\n4. Balance, clients, trésorerie, périodes, plan');
  await rubrique(page, 'balance');
  await page.fill('[data-cpt-corps] .gs-apercu__barre input[type="date"]', jour(-60));
  await page.click('[data-cpt-corps] .gs-apercu__barre >> text=Appliquer');
  await page.waitForFunction(() => !document.querySelector('[data-vue="comptabilite"]').hasAttribute('aria-busy'));
  verifier('la balance est équilibrée, en DOP', (await texte(page, '[data-cpt-corps]')).includes('Équilibrée'), true);
  await rubrique(page, 'clients');
  verifier('les créances concordent avec le compte Clients', (await texte(page, '[data-cpt-corps]')).includes('Concorde avec le compte Clients'), true);
  const lignesClients = await page.$$('[data-cpt-corps] .gs-sv__bloc:first-child tbody tr');
  if (lignesClients.length) {
    await lignesClients[0].click();
    await page.waitForFunction(() => !document.querySelector('[data-vue="comptabilite"]').hasAttribute('aria-busy'));
    verifier('le compte d\'un client concorde avec ses factures', (await texte(page, '[data-cpt-corps]')).includes('Concorde avec les factures'), true);
  }
  await rubrique(page, 'tresorerie');
  verifier('trésorerie : le total disponible et la mise en garde sur les créances',
    (await texte(page, '[data-cpt-corps]')).includes('n’est pas de la trésorerie'), true);
  await rubrique(page, 'periodes');
  verifier('périodes : les 12 mois de l\'année', await page.$$eval('[data-cpt-corps] tbody tr', (t) => t.length), 12);
  await rubrique(page, 'plan');
  verifier('plan comptable : 21 comptes de départ', await page.$$eval('[data-cpt-corps] tbody tr', (t) => t.length), 21);

  console.log('\n5. Une dépense, soumise puis approuvée');
  await rubrique(page, 'depenses');
  await page.click('text=Nouvelle dépense');
  await remplir(page, { beneficiaire: 'Papelería Central', montant: '1 500,00', devise: 'DOP', compte_charge: '6100',
                        compte_tresorerie: '1100', reference: 'NCF-B0100000123' });
  verifier('soumise', await envoyer(page), '');
  verifier('la ligne dit « Soumise »', (await texte(page, '[data-cpt-corps] tbody')).includes('Soumise'), true);
  await page.click('[data-cpt-corps] tbody button >> text="Approuver"');
  await page.waitForFunction(() => document.querySelector('[data-cpt-corps] tbody') && document.querySelector('[data-cpt-corps] tbody').innerText.includes('Approuvée'));
  verifier('approuvée, et comptée par catégorie (6100, 1 500,00 DOP)',
    (await texte(page, '[data-cpt-corps]')).includes('1 500,00 DOP'), true);
  await page.click('text=Nouvelle dépense');
  await remplir(page, { beneficiaire: 'Papelería Central', montant: '1500', devise: 'DOP', compte_charge: '6100',
                        compte_tresorerie: '1100', reference: 'NCF-B0100000123' });
  verifier('la même dépense une seconde fois : la base la refuse, la fenêtre le dit',
    (await envoyer(page)).includes('déjà enregistrée'), true);
  await page.click('[data-dialogue="compta-formulaire"] .gs-dialogue__pied [data-action="fermer"]');
  if (await page.$('[data-dialogue="abandon"][open]')) await page.click('[data-abandon-confirmer]');
  await capture(page, '4-depenses');

  console.log('\n6. Un fournisseur, sa facture, son paiement');
  await rubrique(page, 'fournisseurs');
  await page.click('text=Nouveau fournisseur');
  await remplir(page, { nom: 'Transportes Caribe', type: 'transporteur', devise: 'DOP' });
  verifier('fournisseur créé', await envoyer(page), '');
  await page.click('text=Nouvelle facture');
  await remplir(page, { numero: 'TC-001', montant: '3 440,70' });
  verifier('facture enregistrée', await envoyer(page), '');
  verifier('elle est à payer, 3 440,70 DOP', (await texte(page, '[data-cpt-corps]')).includes('3 440,70 DOP'), true);
  await page.click('[data-cpt-corps] tbody button >> text="Payer"');
  await remplir(page, { compte_tresorerie: '1110' });
  verifier('payée en entier', await envoyer(page), '');
  verifier('la facture dit « Payée »', (await texte(page, '[data-cpt-corps]')).includes('Payée'), true);
  await capture(page, '5-fournisseurs');

  console.log('\n6b. Fiscalité (préparation pour le comptable)');
  await rubrique(page, 'fiscal');
  verifier('la mention « brouillon, non transmise à la DGII » est affichée',
    [await page.$eval('[data-cpt-corps] [data-cpt-mention]', (n) => n.getAttribute('data-cpt-mention')),
     (await texte(page, '[data-cpt-corps] [data-cpt-mention]')).includes('non transmise à la DGII')], ['brouillon', true]);
  verifier('aucune règle fiscale au départ : la page le dit', (await texte(page, '[data-cpt-corps]')).includes('Aucune règle fiscale'), true);
  await page.click('text=Nouvelle règle');
  await remplir(page, { code: 'ITBIS', libelle: 'ITBIS — taux général', valeur: '18', du: '2026-01-01',
                        source: 'Code fiscal (valeur de l’essai)', reference: 'Vérifié par l’essai', verifiee: true });
  verifier('une règle saisie avec sa source, vérifiée', await envoyer(page), '');
  await page.click('text=Nouvelle séquence');
  await remplir(page, { type_ncf: 'B01', debut: '1', fin: '100', autorisation: 'Autorisation d’essai n° 1' });
  verifier('une séquence NCF autorisée, saisie telle quelle', await envoyer(page), '');
  await page.selectOption('[data-cpt-fiscal-format]', '607');
  await page.click('[data-cpt-corps] .gs-apercu__barre >> text=Appliquer');
  await page.waitForFunction(() => !document.querySelector('[data-vue="comptabilite"]').hasAttribute('aria-busy'));
  const manquants = async () => page.$$eval('[data-cpt-avertissements] li[data-code="NCF_MISSING"]', (l) => l.length);
  const avant607 = await manquants();
  verifier('607 : les factures du mois, chacune « NCF non noté »', avant607 > 0, true);
  await page.click('[data-cpt-corps] tbody button >> text="Compléter"');
  await remplir(page, { ncf: 'B0100000001', type_identifiant: 'rnc', identifiant_client: '131-12345-6' });
  verifier('un NCF émis est noté (jamais tiré par la page)', await envoyer(page), '');
  verifier('… un avertissement de moins, le NCF dans le tableau',
    [await manquants(), (await texte(page, '[data-cpt-corps] tbody')).includes('B0100000001')], [avant607 - 1, true]);
  const [telechargement] = await Promise.all([page.waitForEvent('download'), page.click('text=Exporter (CSV)')]);
  const csv = (await import('node:fs')).readFileSync(await telechargement.path(), 'utf8');
  verifier('l\'export CSV porte la mention « brouillon » et les colonnes du 607',
    [csv.includes('Brouillon') && csv.includes('non transmis'), csv.includes('NCF'), telechargement.suggestedFilename().includes('fiscal-607')],
    [true, true, true]);
  await page.selectOption('[data-cpt-fiscal-format]', '606');
  await page.click('[data-cpt-corps] .gs-apercu__barre >> text=Appliquer');
  await page.waitForFunction(() => !document.querySelector('[data-vue="comptabilite"]').hasAttribute('aria-busy'));
  verifier('606 : la facture du transporteur attend ses données fiscales',
    (await page.$$('[data-cpt-avertissements] li[data-code="DATA_MISSING"]')).length > 0, true);
  // Le geste d'une ligne du 606 : visible sans défiler (en tête de ligne), et à côté de son avertissement
  const geste606 = await page.$eval('[data-cpt-corps] tbody tr', (r) => {
    const b = r.querySelector('button');
    const x = b.getBoundingClientRect();
    return [b.textContent, r.firstElementChild.contains(b), x.right <= innerWidth];
  });
  verifier('606 : « Compléter » en tête de la ligne, à l\'écran sans défiler', geste606, ['Compléter', true, true]);
  verifier('606 : l\'avertissement nomme le fournisseur et porte son bouton',
    await page.$eval('[data-cpt-avertissements] li[data-code="DATA_MISSING"]', (li) =>
      [/Papeler/.test(li.textContent), !!li.querySelector('button')]), [true, true]);
  await capture(page, '8a-fiscal-606', true);
  const sansDonnees = (await page.$$('[data-cpt-avertissements] li[data-code="DATA_MISSING"]')).length;
  await page.click('[data-cpt-avertissements] li[data-code="DATA_MISSING"] button');
  verifier('… le bouton de l\'avertissement ouvre les données fiscales de l\'achat',
    await page.$eval('[data-dialogue="compta-formulaire"]', (d) => d.open && /fiscales de l/.test(d.textContent)), true);
  await remplir(page, { ncf: 'B0100000777', rnc_fournisseur: '131234567', type_bien_service: '02',
                        montant_services: '1500', forme_paiement: '01', classification: 'non_assujetti' });
  verifier('606 : les données fiscales d\'un achat s\'enregistrent', await envoyer(page), '');
  verifier('… un « données pas notées » de moins, la ligne dit « Corriger »',
    [(await page.$$('[data-cpt-avertissements] li[data-code="DATA_MISSING"]')).length,
     (await texte(page, '[data-cpt-corps] tbody')).includes('B0100000777'),
     (await page.$$('[data-cpt-corps] tbody button >> text="Corriger"')).length > 0], [sansDonnees - 1, true, true]);
  await page.click('text=Noter la revue du comptable');
  await remplir(page, { comptable: 'Lic. Ana Pérez' });
  verifier('la revue du comptable se note', await envoyer(page), '');
  verifier('mois revu : la mention nomme le comptable, dit toujours « non transmise », plus de saisie',
    [await page.$eval('[data-cpt-corps] [data-cpt-mention]', (n) => n.getAttribute('data-cpt-mention')),
     (await texte(page, '[data-cpt-corps] [data-cpt-mention]')).includes('Lic. Ana Pérez'),
     (await texte(page, '[data-cpt-corps] [data-cpt-mention]')).includes('non transmise'),
     (await page.$$('[data-cpt-corps] tbody button >> text="Compléter"')).length], ['revu', true, true, 0]);
  await capture(page, '8-fiscal', true);
  await page.click('[data-cpt-corps] button >> text="Rouvrir"');
  await remplir(page, { motif: 'Une facture à compléter' });
  verifier('rouvert avec un motif : redevenu un brouillon', [await envoyer(page),
    await page.$eval('[data-cpt-corps] [data-cpt-mention]', (n) => n.getAttribute('data-cpt-mention'))], ['', 'brouillon']);

  console.log('\n6c. Rapprochement bancaire, états financiers, contrôles, avant clôture');
  await rubrique(page, 'rapprochement');
  if ((await page.$$eval('[data-cpt-rap-compte] option', (o) => o.map((x) => x.value))).includes('1110|DOP')) {
    await page.selectOption('[data-cpt-rap-compte]', '1110|DOP');
    await page.waitForFunction(() => !document.querySelector('[data-vue="comptabilite"]').hasAttribute('aria-busy'));
  }
  const fs = await import('node:fs');
  const csvBanque = '/tmp/goship-releve-essai.csv';
  const j = jour(0).split('-').reverse().join('/');
  fs.writeFileSync(csvBanque, `Fecha;Descripción;Referencia;Monto\n${j};Pago suplidor;TC-001;-3.440,70\n${j};Comisión bancaria;;-150,00\n`);
  await page.setInputFiles('[data-cpt-fichier-releve]', csvBanque);
  await page.waitForSelector('[data-dialogue="compta-formulaire"][open]');
  verifier('le CSV de la banque est lu : 2 opérations annoncées avant l\'import',
    (await texte(page, '[data-dialogue="compta-formulaire"] [data-cpt-aide]')).startsWith('2 opérations'), true);
  await remplir(page, { compte: '1110', devise: 'DOP', solde_cloture: '-3 590,70' });
  verifier('relevé importé', await envoyer(page), '');
  verifier('deux lignes au relevé, non rapprochées',
    await page.$$eval('[data-cpt-corps] tbody tr', (t) => t.filter((r) => /Pago suplidor|Comisión/.test(r.innerText)
      && r.innerText.includes('Non rapprochée')).length), 2);
  await page.click('[data-cpt-corps] tbody tr:has-text("Pago suplidor") button >> text="Rapprocher"');
  await page.waitForSelector('[data-dialogue="compta-formulaire"][open]');
  verifier('la suggestion de même montant est cochée d\'office',
    await page.$$eval('[data-form="compta"] input[type="checkbox"]', (c) => c.filter((x) => x.checked).length), 1);
  verifier('rapprochée', await envoyer(page), '');
  const chiffre = (titre) => page.$$eval('[data-cpt-corps] .gs-sv__chiffre', (d, t) => {
    const x = d.find((n) => n.querySelector('dt').innerText.trim() === t);
    return x ? x.querySelector('.gs-sv__valeur').innerText.trim() : null;
  }, titre);
  verifier('écart inexpliqué 0 : la commission est « à la banque, pas encore en comptabilité »',
    [await chiffre('Écart inexpliqué'), await chiffre('À la banque, pas encore en comptabilité')], ['0,00 DOP', '−150,00 DOP']);
  await page.setInputFiles('[data-cpt-fichier-releve]', csvBanque);
  await page.waitForSelector('[data-dialogue="compta-formulaire"][open]');
  await remplir(page, { compte: '1110', devise: 'DOP' });
  await envoyer(page);
  verifier('le même relevé une seconde fois : 0 ligne, 2 doublons écartés',
    (await texte(page, '[data-cpt-corps]')).includes('Dernier import : 0 lignes · doublons écartés : 2'), true);
  await page.click('[data-cpt-corps] tbody tr:has-text("Comisión") button >> text="Écarter"');
  await remplir(page, { motif: 'Commission à vérifier avec la banque' });
  await envoyer(page);
  verifier('écartée avec un motif', (await texte(page, '[data-cpt-corps] tbody tr:has-text("Comisión")')).includes('Écartée'), true);
  await page.click('[data-cpt-corps] tbody tr:has-text("Comisión") button >> text="Défaire"');
  await remplir(page, { motif: 'Finalement à passer en frais' });
  await envoyer(page);
  verifier('… puis défaite : de nouveau à rapprocher', (await texte(page, '[data-cpt-corps] tbody tr:has-text("Comisión")')).includes('Non rapprochée'), true);
  // L'écart s'explique par une écriture saisie à la main (« Nouvelle écriture »), puis se rapproche
  await rubrique(page, 'ecritures');
  await page.click('[data-cpt-corps] button >> text="Nouvelle écriture"');
  await remplir(page, { libelle: 'Commission bancaire', l1_compte: '6100', l1_devise: 'DOP', l1_debit: '150',
                        l2_compte: '1110', l2_devise: 'DOP', l2_credit: '150' });
  verifier('« Nouvelle écriture » : la commission bancaire est publiée', await envoyer(page), '');
  await rubrique(page, 'rapprochement');
  await page.click('[data-cpt-corps] tbody tr:has-text("Comisión") button >> text="Rapprocher"');
  await page.waitForSelector('[data-dialogue="compta-formulaire"][open]');
  verifier('… et se rapproche de la commission du relevé : écart 0, rapproché',
    [await envoyer(page), await chiffre('Écart inexpliqué'), await chiffre('À la banque, pas encore en comptabilité')],
    ['', '0,00 DOP', '0,00 DOP']);
  await capture(page, '9-rapprochement', true);

  await rubrique(page, 'etats');
  verifier('compte de résultat : « écritures publiées, DOP », produits, charges, bénéfice ou perte',
    [(await texte(page, '[data-cpt-corps] [data-cpt-mention]')).startsWith('Écritures publiées'),
     (await chiffre('Produits')) !== null, (await chiffre('Charges')) !== null], [true, true, true]);
  await page.selectOption('[data-cpt-etat]', 'bilan');
  await page.waitForFunction(() => !document.querySelector('[data-vue="comptabilite"]').hasAttribute('aria-busy'));
  verifier('bilan : équilibré', await chiffre('Équilibre'), 'Équilibré');
  await page.selectOption('[data-cpt-etat]', 'flux');
  await page.waitForFunction(() => !document.querySelector('[data-vue="comptabilite"]').hasAttribute('aria-busy'));
  verifier('flux de trésorerie : début + variation = fin, vérifié par la base',
    (await texte(page, '[data-cpt-corps]')).includes('Vérifié : début + variation = fin.'), true);
  await page.selectOption('[data-cpt-etat]', 'grand_livre');
  await page.waitForFunction(() => !document.querySelector('[data-vue="comptabilite"]').hasAttribute('aria-busy'));
  verifier('grand livre du compte 1110 : ses lignes et leur solde', (await page.$$('[data-cpt-corps] tbody tr')).length > 0, true);
  await capture(page, '10-etats', true);

  await rubrique(page, 'controles');
  verifier('contrôles : 11 lignes, aucune écriture déséquilibrée',
    [await page.$$eval('[data-cpt-corps] tbody tr', (t) => t.length),
     (await texte(page, '[data-cpt-corps] tbody tr:has-text("déséquilibrées")')).includes('Rien à signaler')], [11, true]);
  await rubrique(page, 'periodes');
  await page.click('[data-cpt-corps] tbody button >> text="Clôturer"');
  await page.waitForSelector('[data-dialogue="compta-formulaire"][open]');
  const avantClore = await texte(page, '[data-dialogue="compta-formulaire"] [data-cpt-aide]');
  verifier('avant de clôturer, la fenêtre dit ce qui reste (brouillons, banque, dépenses, anomalies)',
    ['Brouillons :', 'Lignes de banque non rapprochées :', 'Dépenses en attente :', 'Anomalies :'].map((m) => avantClore.includes(m)),
    [true, true, true, true]);
  await page.click('[data-dialogue="compta-formulaire"] .gs-dialogue__pied [data-action="fermer"]');
  if (await page.$('[data-dialogue="abandon"][open]')) await page.click('[data-abandon-confirmer]');

  console.log('\n6d. La vue d\'ensemble en cartes (compta_tableau)');
  await rubrique(page, 'synthese');
  await page.waitForSelector('.gs-cpt__tableau-de-bord');
  // Chaque carte montre la valeur de la base, telle quelle (aucun total fait par la page)
  const lu = await page.evaluate(() => {
    const du = document.querySelectorAll('[data-cpt-corps] .gs-apercu__barre input')[0].value;
    const au = document.querySelectorAll('[data-cpt-corps] .gs-apercu__barre input')[1].value;
    return window.GoshipAPI.admin.compta.tableau(du, au);
  });
  const cartes = await page.$$eval('[data-cpt-carte]', (cs) => cs.map((c) => [c.getAttribute('data-cpt-carte'),
    c.querySelector('.gs-ai__valeur').innerText]));
  verifier('six cartes : trésorerie, produits, charges, résultat, créances, dettes',
    cartes.map((c) => c[0]), ['tresorerie', 'produits', 'charges', 'resultat', 'creances', 'dettes']);
  const nombre = (t) => Number(t.replace('−', '-').replace(/\s|DOP/g, '').replace(',', '.'));
  verifier('… chacune avec la valeur rendue par la base',
    cartes.map((c) => nombre(c[1])), cartes.map((c) => Number(lu.cles[c[0]].valeur)));
  verifier('les panneaux : courbes, marge brute, produits, entrées et sorties, trésorerie, échéances, écritures',
    await page.$$eval('.gs-cpt__tableau-de-bord .gs-ai__panneau-titre', (t) => t.map((x) => x.innerText)),
    ['Produits et charges, jour par jour', 'Marge brute (pas le bénéfice net)', 'Produits par compte',
     'Entrées et sorties de trésorerie', 'Trésorerie, jour par jour', 'Échéances des fournisseurs', 'Dernières écritures']);
  verifier('chaque graphique a sa vue en tableau (« Voir les chiffres »), une ligne par jour',
    await page.$$eval('.gs-cpt__tableau-de-bord .gs-ai__chiffres', (d) => d.map((x) => x.querySelectorAll('tbody tr').length)),
    [lu.jours.length, lu.jours.length, lu.jours.length]);
  verifier('la frise : les dernières écritures publiées de la base, dans l\'ordre',
    await page.$$eval('.gs-ai__frise-titre', (t) => t.map((x) => x.innerText)), lu.dernieres_ecritures.map((e) => e.libelle));
  await page.click('.gs-ai__frise-corps');
  await page.waitForSelector('[data-dialogue="compta-ecriture"][open]');
  verifier('… une étape ouvre la fiche de son écriture',
    (await texte(page, '[data-dialogue="compta-ecriture"]')).includes(String(lu.dernieres_ecritures[0].numero)), true);
  await page.click('[data-dialogue="compta-ecriture"] [data-cpt-fermer]');
  const moisAvant = await texte(page, '.gs-ai__mois-titre');
  await page.click('.gs-ai__mois-fleche[aria-label="Mois suivant"]');
  verifier('le calendrier des échéances passe au mois suivant', (await texte(page, '.gs-ai__mois-titre')) !== moisAvant, true);
  await page.click('.gs-ai__panneau .gs-ai__gestes >> text=États financiers');
  await page.waitForFunction(() => !document.querySelector('[data-vue="comptabilite"]').hasAttribute('aria-busy'));
  verifier('« États financiers » ouvre sa rubrique',
    await page.$eval('[data-cpt-onglet="etats"]', (b) => b.getAttribute('aria-selected')), 'true');
  await capture(page, '11-tableau-cartes', true);
  // Une base sans compta_tableau (migration pas encore passée) : l'ancienne vue d'ensemble
  await page.route('**/rpc/compta_tableau', (r) => r.fulfill({ status: 404, contentType: 'application/json',
    body: JSON.stringify({ code: 'PGRST202', message: 'Could not find the function public.compta_tableau', details: null, hint: null }) }));
  await rubrique(page, 'synthese');
  const ancienne = await texte(page, '[data-cpt-corps]');
  verifier('sans compta_tableau : l\'ancienne vue d\'ensemble, sans message d\'erreur',
    [ancienne.includes('Argent et dettes'), ancienne.includes('Trésorerie disponible'), !!(await page.$('.gs-cpt__tableau-de-bord')),
     await page.$eval('[data-cpt-message]', (m) => m.hidden)], [true, true, false, true]);
  await page.unroute('**/rpc/compta_tableau');

  console.log('\n7. En anglais, sur téléphone');
  await page.selectOption('[data-langue-tableau]', 'en');
  await rubrique(page, 'synthese');
  const en = await texte(page, '[data-vue="comptabilite"]');
  verifier('les textes de l\'onglet sont traduits', ['Accounting', 'Overview', 'Gross margin (not net profit)', 'Available cash']
    .map((m) => en.includes(m)), [true, true, true, true]);
  await rubrique(page, 'fiscal');
  const enFiscal = await texte(page, '[data-vue="comptabilite"]');
  verifier('la rubrique fiscale aussi (mention « not sent to the DGII »)',
    ['Taxes', 'Accountant review', 'not sent to the DGII'].map((m) => enFiscal.includes(m)), [true, true, true]);
  await page.selectOption('[data-langue-tableau]', 'fr');
  await page.setViewportSize({ width: 390, height: 844 });
  await rubrique(page, 'ecritures');
  verifier('sur téléphone : pas de défilement horizontal de la page',
    await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), true);
  await capture(page, '6-telephone');
  await page.setViewportSize({ width: 1440, height: 960 });

  console.log('\n8. L\'employé ne voit pas la comptabilité');
  await page.evaluate(() => window.GoshipAPI.deconnecter());
  await connecter(page, 'employe@goship.test', 'employe-essai-1');
  verifier('employé : l\'onglet est caché', await page.$eval('[data-onglet-vue="comptabilite"]', (b) => b.hidden || b.offsetParent === null), true);
  verifier('… et la base le refuse de toute façon',
    await page.evaluate(() => window.GoshipAPI.admin.compta.etat().then(() => 'accepte', (e) => e.code)), 'non-autorise');
  await ctx.close();

  console.log('\n9. En mode démonstration');
  const ctxDemo = await contexte(navigateur, 'window.GOSHIP_CONFIG={};');
  const demo = await ctxDemo.newPage();
  demo.on('pageerror', (e) => erreursJs.push(String(e)));
  await connecter(demo, 'admin@goship.demo', 'demo1234');
  await demo.click('[data-onglet-vue="comptabilite"]');
  await demo.waitForSelector('[data-cpt-message]:not([hidden])');
  verifier('démo : aucun chiffre, le message dit pourquoi', (await texte(demo, '[data-cpt-message]')).includes('mode démonstration n’en a pas de copie'), true);
  await capture(demo, '7-demo');
  await ctxDemo.close();

  verifier('aucune requête vers la base de production (*.supabase.co)', appelsProduction, 0);
  verifier('aucune erreur JavaScript', erreursJs, []);
} finally {
  await navigateur.close();
}
const n = resultats.filter(Boolean).length;
console.log('\n' + resultats.length + ' vérifications, ' + n + ' réussies.');
process.exit(n === resultats.length ? 0 : 1);
