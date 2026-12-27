// Éprouve, dans un vrai navigateur, la section « Modules de formation » de l'onglet « Fiches de
// l'assistant » (assets/js/formation-modules.js, décision du propriétaire du 26/12/2026) : qui la voit,
// le mode démonstration (qui ne simule pas cette gouvernance et le dit), l'import du lot publié avec le
// site (assets/js/formation-lot.js), la liste des brouillons, la lecture d'un module entier (bonne
// réponse comprise), l'approbation et le refus avec motif, les refus de la base, l'anglais, l'apparence
// sombre et le téléphone.
//
// Les réponses de la base sont les VRAIES réponses de formation_importer, formation_a_valider et
// formation_approuver : essai-goship-ai-formation.py les obtient sur sa base jetable, au nom d'une
// session d'administration, et les garde dans
// <dossier temporaire>/goship-essais-services/reponses-formation.json (clé « gouvernance »). Lancez-le
// d'abord. Les droits eux-mêmes (settings.manage, motif, transitions, journal) sont éprouvés par ce banc
// Python ; ici, le mode démonstration sert de fond (comptes, onglets) et API.admin.formation est
// remplacée, avant que la page ne s'en serve, par une doublure qui rend ces réponses.
//
// Aucun appel à Supabase : config.js est remplacé par une configuration vide et toute requête vers
// supabase.co est coupée (et comptée).
//
//     python3 outils/essais-services/essai-goship-ai-formation.py        # les réponses réelles
//     cd <racine du site> && python3 -m http.server 8765 --bind 127.0.0.1 &
//     node outils/essais-services/essai-formation-modules-navigateur.mjs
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

let R;
try {
  R = JSON.parse(readFileSync(FICHIER, 'utf-8')).gouvernance;
  if (!R) throw new Error('clé gouvernance absente');
} catch (e) {
  console.error('Réponses introuvables (' + FICHIER + ') : lancez d\'abord essai-goship-ai-formation.py.');
  process.exit(2);
}

function verifier(titre, obtenu, attendu) {
  const bon = JSON.stringify(obtenu) === JSON.stringify(attendu);
  console.log('  ' + (bon ? 'OK  ' : 'RATÉ') + ' ' + titre.padEnd(78) + ' ' + (bon ? '' : JSON.stringify(obtenu)));
  if (!bon) console.log('       attendu : ' + JSON.stringify(attendu));
  resultats.push(bon);
}
async function capture(page, nom) {
  if (CAPTURES) await page.screenshot({ path: `${CAPTURES}/${nom}.png` });
}

// La doublure : posée au moment où api.js publie window.GoshipAPI, avant que les scripts de la page ne
// démarrent. Elle tient l'état d'une base (brouillons, modules servis) à partir des réponses réelles.
// o : { reponses, refus: { approuver, retirer, importer } }
function doublure(o) {
  const R = o.reponses;
  const etat = window.__fm = { appels: [], brouillons: [], servis: 0 };
  const copie = (x) => JSON.parse(JSON.stringify(x));
  const plusTard = (x) => new Promise((ok) => setTimeout(() => ok(copie(x)), 30));
  let api;
  Object.defineProperty(window, 'GoshipAPI', {
    configurable: true,
    get() { return api; },
    set(v) {
      api = v;
      const demo = v.admin.formation;
      const f = Object.assign({}, demo);
      f.catalogue = (onglet, langue) => {
        etat.appels.push(['catalogue', onglet, langue]);
        return plusTard({ modules: new Array(etat.servis).fill({ code: 'servi' }) });
      };
      f.aValider = () => { etat.appels.push(['aValider']); return plusTard(etat.brouillons); };
      f.importer = (lot, motif) => {
        etat.appels.push(['importer', lot, motif]);
        if (o.refus && o.refus.importer) return Promise.reject(o.refus.importer);
        const deja = etat.brouillons.length > 0;
        if (!deja) etat.brouillons = copie(R.a_valider);
        return plusTard(deja ? R.import_deja : R.import);
      };
      const decider = (cle, statut) => (id, motif) => {
        etat.appels.push([cle, id, motif]);
        if (o.refus && o.refus[cle]) return Promise.reject(o.refus[cle]);
        etat.brouillons = etat.brouillons.filter((b) => b.id !== id);
        if (statut === 'VERIFIE') etat.servis++;
        return plusTard(cle === 'approuver' ? Object.assign({}, R.approuver, { id: id }) : { ok: true, id: id, statut: statut });
      };
      f.approuver = decider('approuver', 'VERIFIE');
      f.retirer = decider('retirer', 'RETIRE');
      v.admin.formation = f;
    }
  });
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
  // La doublure ne se pose qu'au rechargement, une fois connecté (la connexion de démo lit l'API)
  if (options.doublure) await ctx.addInitScript(doublure, options.doublure);
  await page.goto(SITE + '/admin.html');
  await page.waitForSelector('[data-ecran="tableau"]:not([hidden])');
  return page;
}

const ONGLET = '[data-onglet-vue="connaissances"]';
const ZONE = '[data-formation-gouvernance]';
const DLG = '[data-dialogue="formation-module"]';
const IMP = '[data-dialogue="formation-import"]';
const visible = (page, sel) => page.evaluate((s) => {
  const n = document.querySelector(s);
  return !!n && !n.closest('[hidden]') && !n.hasAttribute('data-interdit') && getComputedStyle(n).display !== 'none';
}, sel);
const texte = (page, sel) => page.evaluate((s) => { const n = document.querySelector(s); return n ? n.textContent.replace(/\s+/g, ' ').trim() : null; }, sel);
const lignes = (page) => page.evaluate(() => Array.from(document.querySelectorAll('[data-lignes="formation-brouillons"] tr'))
  .map((tr) => +tr.getAttribute('data-formation-id')));
const appels = (page, cle) => page.evaluate((c) => window.__fm.appels.filter((a) => a[0] === c), cle);
async function attendreListe(page) {
  await page.waitForFunction(() => document.querySelectorAll('[data-lignes="formation-brouillons"] tr').length > 0 ||
                                   !document.querySelector('[data-vide="formation"]').hidden);
  await page.waitForTimeout(150);
}
async function ouvrirOnglet(page) {
  await page.click(ONGLET);
  await attendreListe(page);
}
async function ecouterAnnonces(page) {
  await page.evaluate(() => {
    window.__annonces = [];
    document.addEventListener('goship:toast', (e) => window.__annonces.push(e.detail.message));
  });
}
const annonces = (page) => page.evaluate(() => window.__annonces.slice());
async function attendreErreur(page, d) {
  await page.waitForFunction((s) => !document.querySelector(s + ' [data-form-erreur]').hidden, d);
  return texte(page, d + ' [data-form-erreur]');
}
async function attendreFermeture(page, d) {
  await page.waitForFunction((s) => !document.querySelector(s).open, d);
  await attendreListe(page);
}
async function ouvrirModule(page, code) {
  await page.evaluate((c) => {
    Array.from(document.querySelectorAll('[data-lignes="formation-brouillons"] tr'))
      .filter((x) => x.textContent.indexOf(c + ' ·') >= 0)[0].click();
  }, code);
  await page.waitForSelector(DLG + '[open]');
}
const ids = Object.fromEntries(R.a_valider.map((v) => [v.code, v.id]));
const titres = R.lot.modules.map((m) => m.titre);

const navigateur = await chromium.launch();
try {
  // -------------------------------------------------------------------------
  console.log('A. Qui voit la section, et le mode démonstration');
  {
    const emp = await nouvellePage(navigateur, { email: 'employe@goship.demo' });
    verifier('employé : l\'onglet (et la section) sont cachés', await visible(emp, ONGLET), false);
    await emp.context().close();
  }
  {
    const demo = await nouvellePage(navigateur);
    await ouvrirOnglet(demo);
    verifier('administration : la section est visible sous les fiches', await visible(demo, ZONE), true);
    verifier('titre de la section', await texte(demo, '#formation-gouv-titre'), 'Modules de formation');
    verifier('démonstration : la section dit que la gouvernance se fait sur la vraie base',
             await texte(demo, '[data-vide="formation"]'),
             'Pas disponible en démonstration : les modules s’importent et s’approuvent sur la vraie base.');
    verifier('… et « Importer les modules » est désactivé', await demo.evaluate(() =>
      document.querySelector('[data-formation-importer]').disabled), true);
    await capture(demo, 'formation-demo');
    await demo.context().close();
  }

  // -------------------------------------------------------------------------
  console.log('B. La base vide : rien en attente, rien de servi');
  const page = await nouvellePage(navigateur, { doublure: { reponses: R } });
  await ecouterAnnonces(page);
  await ouvrirOnglet(page);
  verifier('état : 0 module servi, 0 en attente', await texte(page, '[data-formation-etat]'),
           '0 module(s) servis à l’équipe · 0 en attente de votre décision');
  verifier('aucun brouillon : le message le dit', await texte(page, '[data-vide="formation"]'), 'Aucun module n’attend votre décision.');
  verifier('… le catalogue est lu en français, tous onglets', (await appels(page, 'catalogue')).slice(-1)[0], ['catalogue', null, 'fr']);

  // -------------------------------------------------------------------------
  console.log('C. Importer le lot publié avec le site');
  await page.click('[data-formation-importer]');
  await page.waitForSelector(IMP + '[open]');
  verifier('la fenêtre liste les modules du lot publié', await page.evaluate((d) =>
    Array.from(document.querySelectorAll(d + ' [data-formation-import-liste] li strong')).map((x) => x.textContent), IMP), titres);
  const idsImport = await page.evaluate((d) =>
    Array.from(document.querySelectorAll(d + ' [data-formation-import-liste] li .gs-connaissance__id')).map((x) => x.textContent), IMP);
  verifier('… avec leur code, leur onglet et pour qui', idsImport.find((t) => t.startsWith('colis.enregistrer ')),
           'colis.enregistrer · Colis · Qui enregistre les colis');
  // Chaque onglet et chaque permission du lot ont leur nom en clair : aucun code ne reste à l'écran.
  verifier('… en clair pour tous les modules du lot', idsImport.filter((t) => /\s[a-z]+\.[a-z_]+$|· [a-z]+ ·/.test(t)), []);
  verifier('le motif est déjà proposé', await page.inputValue(IMP + ' [name="motif"]'), 'Import des modules publiés avec le site');
  await capture(page, 'formation-import');
  await page.fill(IMP + ' [name="motif"]', 'abc');
  await page.click(IMP + ' [data-envoyer]');
  verifier('motif trop court : refusé avant tout envoi', await attendreErreur(page, IMP), 'Motif obligatoire (5 caractères au moins).');
  verifier('… rien n\'est envoyé à la base', (await appels(page, 'importer')).length, 0);
  await page.fill(IMP + ' [name="motif"]', 'Import des modules publiés avec le site');
  await page.click(IMP + ' [data-envoyer]');
  await attendreFermeture(page, IMP);
  const imp = (await appels(page, 'importer'))[0];
  verifier('formation_importer reçoit le lot publié tel quel, et le motif', [JSON.stringify(imp[1]) === JSON.stringify(R.lot), imp[2]],
           [true, 'Import des modules publiés avec le site']);
  verifier('annonce : les modules importés en brouillon', (await annonces(page)).slice(-1)[0],
           R.import.resultats.length + ' module(s) importé(s) en brouillon · 0 déjà à jour');
  verifier('la liste montre les brouillons de la base', await lignes(page), R.a_valider.map((v) => v.id));
  verifier('état : 0 servi, tous en attente', await texte(page, '[data-formation-etat]'),
           '0 module(s) servis à l’équipe · ' + R.a_valider.length + ' en attente de votre décision');
  verifier('une ligne : titre, code et version, onglet, pour qui, état', await page.evaluate(() =>
    Array.from(document.querySelector('[data-lignes="formation-brouillons"] tr').children).map((td) =>
      td.getAttribute('data-libelle'))), ['Module', 'Onglet', 'Pour qui', 'Importé le', 'État']);
  await capture(page, 'formation-liste');
  // Un second import : la base répond « déjà » pour chaque module identique
  await page.click('[data-formation-importer]');
  await page.waitForSelector(IMP + '[open]');
  await page.click(IMP + ' [data-envoyer]');
  await attendreFermeture(page, IMP);
  verifier('un second import : tout est « déjà à jour »', (await annonces(page)).slice(-1)[0],
           '0 module(s) importé(s) en brouillon · ' + R.import_deja.resultats.length + ' déjà à jour');

  // -------------------------------------------------------------------------
  console.log('D. Lire un module en entier');
  const colis = R.a_valider.filter((v) => v.code === 'colis.enregistrer')[0];
  await ouvrirModule(page, 'colis.enregistrer');
  verifier('titre de la fenêtre', await texte(page, DLG + ' [data-formation-titre]'), colis.titre);
  verifier('résumé : code, version, onglet, pour qui, seuil', await texte(page, DLG + ' [data-formation-resume]'),
           'colis.enregistrer · v' + colis.version + ' · Colis · Qui enregistre les colis · Seuil de réussite : ' + colis.seuil + ' %');
  verifier('les rubriques, dans l\'ordre', await page.evaluate((d) =>
    Array.from(document.querySelectorAll(d + ' [data-formation-contenu] h3')).map((h) => h.textContent), DLG),
           ['Résumé', 'Leçons', 'Étapes guidées', 'Cas pratique', 'Questions']);
  verifier('chaque leçon, chaque étape (et sa raison), chaque question', await page.evaluate((d) => {
    const z = document.querySelector(d + ' [data-formation-contenu]');
    const ol = z.querySelectorAll(':scope > ol');
    return [z.querySelectorAll('h4').length, ol[0].children.length, ol[0].querySelectorAll('.gs-formation-gouv__note').length,
            ol[1].children.length];
  }, DLG), [colis.contenu.lecons.length + 1, colis.contenu.etapes.length,
            colis.contenu.etapes.filter((e) => e.pourquoi).length, colis.contenu.questions.length]);
  verifier('la bonne réponse de chaque question est marquée, et seulement elle', await page.evaluate((d) =>
    Array.from(document.querySelectorAll(d + ' [data-formation-contenu] > ol:last-of-type > li')).map((li) =>
      Array.from(li.querySelectorAll('[data-bonne]')).map((x) => x.firstChild.textContent)), DLG),
           colis.contenu.questions.map((q) => [q.choix[q.bonne]]));
  verifier('… avec l\'étiquette « Bonne réponse » et l\'explication', await page.evaluate((d) => {
    const li = document.querySelector(d + ' [data-formation-contenu] > ol:last-of-type > li');
    return [li.querySelector('[data-bonne] .gs-badge').textContent, li.querySelector('.gs-formation-gouv__note strong').textContent];
  }, DLG), ['Bonne réponse', 'Explication :']);
  verifier('la source du module', await texte(page, DLG + ' [data-formation-source]'), 'Source : ' + colis.source);
  await capture(page, 'formation-module');

  // -------------------------------------------------------------------------
  console.log('E. Approuver, refuser, et les refus de la base');
  await page.click(DLG + ' [data-envoyer]');
  verifier('approuver sans motif : refusé avant tout envoi', await attendreErreur(page, DLG), 'Motif obligatoire (5 caractères au moins).');
  verifier('… rien n\'est envoyé', (await appels(page, 'approuver')).length, 0);
  await page.fill(DLG + ' [name="motif"]', 'Relu en entier, conforme');
  await page.click(DLG + ' [data-envoyer]');
  await attendreFermeture(page, DLG);
  verifier('formation_approuver reçoit l\'identifiant de la version et le motif', (await appels(page, 'approuver'))[0],
           ['approuver', ids['colis.enregistrer'], 'Relu en entier, conforme']);
  verifier('annonce : le module est servi', (await annonces(page)).slice(-1)[0], 'Module approuvé : l’équipe le voit dans l’assistant.');
  verifier('la liste se relit : il n\'y est plus', (await lignes(page)).includes(ids['colis.enregistrer']), false);
  verifier('état : 1 servi', await texte(page, '[data-formation-etat]'),
           '1 module(s) servis à l’équipe · ' + (R.a_valider.length - 1) + ' en attente de votre décision');
  await ouvrirModule(page, 'factures.encaisser');
  await page.click(DLG + ' [data-formation-refuser]');
  verifier('refuser sans motif : refusé avant tout envoi', await attendreErreur(page, DLG), 'Motif obligatoire (5 caractères au moins).');
  await page.fill(DLG + ' [name="motif"]', 'À revoir avant de le servir');
  await page.click(DLG + ' [data-formation-refuser]');
  await attendreFermeture(page, DLG);
  verifier('formation_retirer reçoit l\'identifiant et le motif', (await appels(page, 'retirer'))[0],
           ['retirer', ids['factures.encaisser'], 'À revoir avant de le servir']);
  verifier('annonce : le module refusé ne sera pas servi', (await annonces(page)).slice(-1)[0], 'Module refusé : il ne sera pas servi.');
  verifier('il quitte la liste ; les modules servis ne changent pas', [(await lignes(page)).includes(ids['factures.encaisser']),
           await texte(page, '[data-formation-etat]')], [false, '1 module(s) servis à l’équipe · ' + (R.a_valider.length - 2)
           + ' en attente de votre décision']);
  await page.context().close();

  // La base refuse : sa phrase est dite, la fenêtre reste ouverte, rien ne quitte la liste
  for (const [nom, refus, attendu] of [
    ['une version qui n\'est plus en brouillon', { code: R.refus.deux_fois }, 'Ce module n’est plus en brouillon : actualisez la liste.'],
    ['un rôle sans settings.manage (phrase de la base)', { code: 'non-autorise', detail: 'Approuver la formation demande settings.manage.' },
     'Approuver la formation demande settings.manage.'],
    ['un motif refusé par la base', { code: R.refus.motif }, 'Motif obligatoire (5 caractères au moins).']]) {
    const p = await nouvellePage(navigateur, { doublure: { reponses: R, refus: { approuver: refus } } });
    await ouvrirOnglet(p);
    await p.click('[data-formation-importer]');
    await p.waitForSelector(IMP + '[open]');
    await p.click(IMP + ' [data-envoyer]');
    await attendreFermeture(p, IMP);
    await ouvrirModule(p, 'prealertes.traiter');
    await p.fill(DLG + ' [name="motif"]', 'Relu en entier, conforme');
    await p.click(DLG + ' [data-envoyer]');
    verifier('refus de la base (' + nom + ') : dit dans la fenêtre', await attendreErreur(p, DLG), attendu);
    verifier('… la fenêtre reste ouverte, le module reste en attente', [await p.evaluate((d) => document.querySelector(d).open, DLG),
             (await lignes(p)).includes(ids['prealertes.traiter'])], [true, true]);
    await p.context().close();
  }
  {
    const p = await nouvellePage(navigateur, { doublure: { reponses: R, refus: { importer: { code: 'INVALID_TRAINING' } } } });
    await ouvrirOnglet(p);
    await p.click('[data-formation-importer]');
    await p.waitForSelector(IMP + '[open]');
    await p.click(IMP + ' [data-envoyer]');
    verifier('un lot refusé par la base : dit dans la fenêtre d\'import', await attendreErreur(p, IMP),
             'Le fichier des modules n’a pas la forme attendue : rien n’a été importé.');
    await p.context().close();
  }
  {
    const p = await nouvellePage(navigateur, { doublure: { reponses: R } });
    await ecouterAnnonces(p);
    await ouvrirOnglet(p);
    const erreursAvant = erreursJs.length;
    await p.route(/formation-lot\.js/, (r) => r.fulfill({ status: 404, body: '' }));
    await p.click('[data-formation-importer]');
    await p.waitForFunction(() => window.__annonces.length > 0);
    verifier('le fichier publié introuvable : annoncé, aucune fenêtre, aucun envoi', [(await annonces(p))[0],
             await p.evaluate((d) => document.querySelector(d).open, IMP), (await appels(p, 'importer')).length],
             ['Le fichier des modules n’a pas pu être lu : actualisez la page, puis réessayez.', false, 0]);
    // Le 404 voulu ici, que le navigateur signale dans sa console, n'est pas une erreur de la page
    erreursJs.splice(erreursAvant).filter((x) => !/status of 404/.test(x)).forEach((x) => erreursJs.push(x));
    await p.context().close();
  }

  // -------------------------------------------------------------------------
  console.log('F. Anglais, apparence sombre, téléphone');
  {
    const p = await nouvellePage(navigateur, { doublure: { reponses: R }, langue: 'en' });
    await ouvrirOnglet(p);
    await p.click('[data-formation-importer]');
    await p.waitForSelector(IMP + '[open]');
    await p.click(IMP + ' [data-envoyer]');
    await attendreFermeture(p, IMP);
    await ouvrirModule(p, 'colis.enregistrer');
    await p.waitForTimeout(300);
    verifier('anglais : titre de la section, bouton, rubriques et étiquette', [await texte(p, '#formation-gouv-titre'),
             await texte(p, '[data-formation-importer]'), await texte(p, DLG + ' [data-formation-contenu] h3'),
             await texte(p, DLG + ' [data-bonne] .gs-badge')], ['Training modules', 'Import the modules', 'Summary', 'Correct answer']);
    verifier('anglais : l\'état et le résumé se traduisent, le contenu du module reste tel quel',
             [await texte(p, '[data-formation-etat]'), (await texte(p, DLG + ' [data-formation-resume]')).split(' · ').slice(2),
              await texte(p, DLG + ' [data-formation-titre]')],
             ['0 module(s) served to the team · ' + R.a_valider.length + ' awaiting your decision',
              ['Packages', 'Those who register packages', 'Pass mark: ' + colis.seuil + ' %'], colis.titre]);
    await capture(p, 'formation-anglais');
    await p.context().close();
  }
  {
    const p = await nouvellePage(navigateur, { doublure: { reponses: R }, sombre: true });
    await ouvrirOnglet(p);
    await p.click('[data-formation-importer]');
    await p.waitForSelector(IMP + '[open]');
    await p.click(IMP + ' [data-envoyer]');
    await attendreFermeture(p, IMP);
    await ouvrirModule(p, 'colis.enregistrer');
    verifier('sombre : la bonne réponse et la zone de lecture ont leurs couleurs sombres', await p.evaluate((d) => [
      getComputedStyle(document.querySelector(d + ' .gs-formation-gouv__bonne')).color,
      getComputedStyle(document.querySelector(d + ' [data-formation-contenu]')).backgroundColor], DLG),
             ['rgb(74, 222, 128)', 'rgb(14, 24, 48)']);
    await capture(p, 'formation-sombre');
    await p.context().close();
  }
  {
    const p = await nouvellePage(navigateur, { doublure: { reponses: R }, largeur: 390, hauteur: 844 });
    await p.evaluate(() => { const b = document.querySelector('[data-onglet-vue="connaissances"]'); b.click(); });
    await attendreListe(p);
    await p.evaluate(() => document.querySelector('[data-formation-importer]').click());
    await p.waitForSelector(IMP + '[open]');
    await p.click(IMP + ' [data-envoyer]');
    await attendreFermeture(p, IMP);
    await ouvrirModule(p, 'colis.enregistrer');
    verifier('téléphone : la fenêtre du module tient dans l\'écran', await p.evaluate((d) => {
      const r = document.querySelector(d).getBoundingClientRect();
      return r.left >= 0 && r.right <= window.innerWidth + 1;
    }, DLG), true);
    await capture(p, 'formation-telephone');
    await p.context().close();
  }

  // -------------------------------------------------------------------------
  console.log('G. Rien d\'autre');
  verifier('aucune requête vers Supabase', appelsSupabase, 0);
  verifier('aucune erreur JavaScript', erreursJs, []);
} finally {
  await navigateur.close();
}
console.log('\n' + resultats.length + ' vérifications, ' + resultats.filter(Boolean).length + ' réussies.');
process.exit(resultats.every(Boolean) ? 0 : 1);
