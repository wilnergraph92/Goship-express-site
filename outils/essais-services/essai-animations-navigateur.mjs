// Banc d'essai des animations du plan du 02/01/2027 (site.js et site.css). Étape 1 : titres de
// section découpés en mots, reflet des boutons principaux, texte qui roule dans le menu, barre de
// lecture des pages guides. Étape 2 : le trajet du colis sur l'accueil (route dessinée au
// défilement, colis qui avance, étapes qui s'allument) et les cartes de services empilées.
// Étape 3 : les cartes qui suivent la souris (reflet et inclinaison), le flou progressif sous
// l'en-tête et le fond animé de la section « Entreprises », arrêté hors de l'écran. Étape 4 : le
// bouton « Copier l'adresse » qui passe au vert avec une coche, l'anneau orange des champs et leur
// tremblement quand la saisie est refusée, les icônes qui bougent au survol, la frise du suivi qui
// se remplit étape par étape.
//
// Il vérifie que chaque effet se pose là où il doit, qu'un titre reprend exactement son contenu
// d'origine après l'animation, que rien ne bouge quand le visiteur demande moins d'animation
// (sauf la barre de lecture, qui ne fait que suivre son défilement), que le téléphone n'a pas le
// roulement du menu (pas de souris), et qu'aucune page n'a d'erreur, dans les quatre langues.
//
// Aucun appel à Supabase : config.js est remplacé et toute requête vers supabase.co est coupée.
//
// Lancement (depuis la racine du site) :
//     python3 -m http.server 8765 --bind 127.0.0.1 &
//     node outils/essais-services/essai-animations-navigateur.mjs
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const SITE = process.env.SITE || 'http://127.0.0.1:8765';
let total = 0, ratees = 0;
function verifier(ok, libelle) {
  total += 1;
  if (!ok) ratees += 1;
  console.log((ok ? '  OK   ' : '  RATÉ ') + libelle);
}

const navigateur = await chromium.launch();
// Une seule page d'essai ouverte à la fois : avec une vingtaine de pages laissées ouvertes, le
// navigateur ne dessine plus que quelques images par seconde et les contrôles liés au
// défilement deviennent aléatoires
let contexteOuvert = null;
async function ouvrir(page, options = {}) {
  if (contexteOuvert) await contexteOuvert.close();
  const ctx = contexteOuvert = await navigateur.newContext({
    viewport: options.taille || { width: 1440, height: 900 },
    reducedMotion: options.calme ? 'reduce' : 'no-preference',
    hasTouch: !!options.tactile, isMobile: !!options.tactile,
    permissions: ['clipboard-read', 'clipboard-write'],
  });
  // Économie de données demandée par le visiteur (navigator.connection.saveData)
  if (options.economie) await ctx.addInitScript(() => Object.defineProperty(navigator, 'connection', { value: { saveData: true } }));
  await ctx.route('**/assets/js/config.js*', (r) => r.fulfill({ contentType: 'application/javascript', body: 'window.GOSHIP_CONFIG = {};' }));
  await ctx.route(/supabase\.co|googletagmanager|google-analytics|challenges\.cloudflare/, (r) => r.abort());
  const p = await ctx.newPage();
  p.erreurs = [];
  p.on('pageerror', (e) => p.erreurs.push(e.message));
  await p.goto(SITE + '/' + page, { waitUntil: 'load' });
  await p.waitForTimeout(300);
  return p;
}
// Le premier titre découpé de la page, avec son contenu tel que le serveur l'a envoyé
async function premierTitreDecoupe(p, page) {
  const html = await (await fetch(SITE + '/' + page)).text();
  return p.evaluate((source) => {
    const t = document.querySelector('h2[data-mots]');
    if (!t) return null;
    const tous = Array.from(document.querySelectorAll('h2'));
    const doc = new DOMParser().parseFromString(source, 'text/html');
    return { rang: tous.indexOf(t), mots: t.querySelectorAll('.gs-mot').length, original: doc.querySelectorAll('h2')[tous.indexOf(t)].innerHTML };
  }, html);
}

console.log('\n1. Accueil sur ordinateur : titres découpés en mots');
let p = await ouvrir('index.html');
let t = await premierTitreDecoupe(p, 'index.html');
verifier(!!t && t.mots >= 2, `un titre plus bas dans la page est découpé en mots (${t && t.mots} mots)`);
verifier(await p.evaluate(() => Array.from(document.querySelectorAll('h2')).filter((h) => h.getBoundingClientRect().top < innerHeight * 0.9).every((h) => !h.hasAttribute('data-mots'))),
  'les titres déjà à l\'écran au chargement ne sont pas touchés (aucun clignotement)');
verifier(await p.evaluate(() => Array.from(document.querySelectorAll('.gs-mots:not(.gs-mots--in) .gs-mot')).every((m) => getComputedStyle(m).opacity === '0')),
  'avant leur tour, les mots sont cachés');
await p.evaluate((rang) => document.querySelectorAll('h2')[rang].scrollIntoView({ block: 'center' }), t.rang);
await p.waitForFunction((rang) => document.querySelectorAll('h2')[rang].classList.contains('gs-mots--in'), t.rang, { timeout: 4000 });
verifier(true, 'arrivé à l\'écran, le titre lance l\'animation de ses mots');
await p.waitForFunction((rang) => !document.querySelectorAll('h2')[rang].hasAttribute('data-mots'), t.rang, { timeout: 6000 });
verifier(await p.evaluate((rang) => document.querySelectorAll('h2')[rang].innerHTML, t.rang) === t.original,
  'l\'animation finie, le titre a exactement son contenu d\'origine');
verifier(await p.evaluate(() => document.querySelectorAll('h2 .gs-mot').length === 0 || document.querySelectorAll('h2[data-mots]').length > 0),
  'aucun mot isolé ne reste hors d\'un titre en cours d\'animation');

console.log('\n2. Menu : le texte roule au survol');
const liens = await p.evaluate(() => Array.from(document.querySelectorAll('.gs-nav > a')).map((a) => ({ texte: a.textContent.trim(), roule: !!a.querySelector('.gs-roule__t[data-texte]') })));
verifier(liens.length >= 4 && liens.every((l) => l.roule), `les ${liens.length} liens du menu ont leur roulement`);
verifier(liens.map((l) => l.texte).join('|') === 'Accueil|À propos|Nos Services|Blog|Contacts', 'le texte des liens ne change pas (une seule fois chacun)');
const avant = await p.evaluate(() => getComputedStyle(document.querySelector('.gs-nav > a:nth-child(2) .gs-roule__t')).translate);
await p.hover('.gs-nav > a:nth-child(2)');
await p.waitForTimeout(600);
const apres = await p.evaluate(() => getComputedStyle(document.querySelector('.gs-nav > a:nth-child(2) .gs-roule__t')).translate);
verifier(avant !== apres && /-/.test(apres), `au survol, le mot monte (${avant || 'aucun'} → ${apres})`);
const hauteurLien = await p.evaluate(() => document.querySelector('.gs-nav > a:nth-child(2) .gs-roule').getBoundingClientRect().height);
verifier(hauteurLien > 14 && hauteurLien < 30, `la fenêtre du mot garde la hauteur d'une ligne (${hauteurLien.toFixed(1)} px)`);

console.log('\n3. Boutons principaux : reflet au survol');
const bouton = '.gs-cta';
const reflet = () => p.evaluate((s) => { const e = document.querySelector(s); const st = getComputedStyle(e, '::before'); return { contenu: st.content, pos: getComputedStyle(e).position, deplace: st.translate }; }, bouton);
let r = await reflet();
verifier(r.contenu === '""' && r.pos === 'relative', 'le bouton « Espace client / Devis » porte son reflet, caché au repos');
await p.hover(bouton);
await p.waitForTimeout(900);
const r2 = await reflet();
verifier(r.deplace !== r2.deplace, `au survol, le reflet traverse le bouton (${r.deplace} → ${r2.deplace})`);
verifier(p.erreurs.length === 0, 'aucune erreur sur l\'accueil' + (p.erreurs.length ? ' : ' + p.erreurs.join(' / ') : ''));

console.log('\n4. Pages guides : barre de lecture');
for (const page of ['tarifs.html', 'faq.html', 'adresse-miami.html']) {
  p = await ouvrir(page);
  const debut = await p.evaluate(() => { const b = document.querySelector('[data-header] .gs-lecture'); return b && getComputedStyle(b).transform; });
  await p.evaluate(() => scrollTo(0, (document.documentElement.scrollHeight - innerHeight) / 2));
  await p.waitForTimeout(200);
  const milieu = await p.evaluate(() => +document.querySelector('.gs-lecture').style.getPropertyValue('--gs-lecture'));
  await p.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await p.waitForTimeout(200);
  const fin = await p.evaluate(() => +document.querySelector('.gs-lecture').style.getPropertyValue('--gs-lecture'));
  verifier(!!debut && Math.abs(milieu - 0.5) < 0.05 && fin > 0.99, `${page} : la barre suit la lecture (0 → ${milieu.toFixed(2)} → ${fin.toFixed(2)})`);
  verifier(p.erreurs.length === 0, `${page} : aucune erreur`);
}
p = await ouvrir('index.html');
verifier(await p.locator('.gs-lecture').count() === 0, 'l\'accueil n\'a pas de barre de lecture');

console.log('\n5. Moins d\'animation demandée');
p = await ouvrir('index.html', { calme: true });
verifier(await p.locator('h2[data-mots], .gs-mot').count() === 0, 'aucun titre découpé');
verifier(await p.locator('.gs-roule').count() === 0, 'aucun roulement dans le menu');
verifier(await p.evaluate(() => getComputedStyle(document.querySelector('.gs-cta'), '::before').content) === 'none', 'aucun reflet sur les boutons');
p = await ouvrir('tarifs.html', { calme: true });
verifier(await p.locator('.gs-lecture').count() === 1, 'la barre de lecture reste (elle suit seulement le défilement)');

console.log('\n6. Téléphone (écran tactile, 390 px)');
p = await ouvrir('index.html', { taille: { width: 390, height: 844 }, tactile: true });
verifier(await p.locator('.gs-roule').count() === 0, 'pas de roulement dans le menu (pas de souris)');
verifier(await p.locator('h2[data-mots]').count() > 0, 'les titres se dévoilent aussi sur téléphone');
verifier(await p.evaluate(() => getComputedStyle(document.querySelector('.gs-cta'), '::before').content) === 'none', 'pas de reflet sans souris');
verifier(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'aucun débordement horizontal');
verifier(p.erreurs.length === 0, 'aucune erreur');

console.log('\n7. Les traductions');
for (const langue of ['en', 'es', 'ht']) {
  p = await ouvrir(langue + '/index.html');
  const premier = await p.evaluate(() => { const a = document.querySelector('.gs-nav > a'); return { texte: a.textContent.trim(), copie: a.querySelector('.gs-roule__t') && a.querySelector('.gs-roule__t').getAttribute('data-texte') }; });
  verifier(premier.copie === premier.texte && premier.texte.length > 0, `${langue} : le menu roule avec son propre mot (« ${premier.texte} »)`);
  t = await premierTitreDecoupe(p, langue + '/index.html');
  verifier(!!t && t.mots >= 2, `${langue} : les titres se découpent en mots`);
  verifier(p.erreurs.length === 0, `${langue} : aucune erreur`);
}

console.log('\n8. Étape 2 : le trajet du colis (accueil)');
p = await ouvrir('index.html');
const trajet = () => p.evaluate(() => {
  const t = document.querySelector('[data-trajet-parcours] .gs-trajet__route-trace');
  const c = document.querySelector('.gs-trajet__colis');
  return {
    vivant: !!document.querySelector('.gs-trajet--vivant'),
    d: t ? t.getAttribute('d') : '', longueur: t ? t.getTotalLength() : 0,
    decalage: t ? parseFloat(t.style.strokeDashoffset) : NaN,
    colis: c ? c.getAttribute('transform') : null,
    allumees: document.querySelectorAll('[data-trajet-etape].is-atteinte').length,
    etapes: document.querySelectorAll('[data-trajet-etape]').length,
    ordre: Array.from(document.querySelectorAll('main > section')).map((x) => x.id).join(','),
  };
});
let tr = await trajet();
verifier(tr.etapes === 5 && /pourquoi,trajet,services/.test(tr.ordre), 'la section est posée entre « Pourquoi choisir » et « Nos services », avec ses 5 étapes');
verifier(tr.vivant && (tr.d.match(/C/g) || []).length === 6 && tr.longueur > 300, `la route passe par les 7 repères (Miami, 5 étapes, arrivée) : ${Math.round(tr.longueur)} px`);
verifier(tr.allumees === 0 && Math.abs(tr.decalage - tr.longueur) < 2, 'avant la section, rien n\'est dessiné ni allumé');
// On attend que la route ait suivi le défilement (une image du navigateur au moins), sans délai fixe
const attendre = (condition) => p.waitForFunction(condition, null, { timeout: 5000 }).catch(() => {});
await p.evaluate(() => { const r = document.querySelector('[data-trajet-parcours]').getBoundingClientRect(); scrollTo({ top: r.top + scrollY + r.height * 0.45 - innerHeight * 0.62, behavior: 'instant' }); });
await attendre(() => document.querySelectorAll('[data-trajet-etape].is-atteinte').length > 0);
const milieu = await trajet();
verifier(milieu.allumees >= 2 && milieu.allumees <= 3 && milieu.decalage > 0 && milieu.decalage < milieu.longueur, `à mi-lecture, la route est à moitié dessinée et ${milieu.allumees} étapes sont allumées`);
verifier(milieu.colis && milieu.colis !== tr.colis, 'le colis a avancé sur la route (' + milieu.colis + ')');
// Le calque du colis ne prend pas la souris (pointer-events: none) : on compare les calques
const dessus = await p.evaluate(() => {
  const z = (s) => parseInt(getComputedStyle(document.querySelector(s)).zIndex, 10) || 0;
  return z('.gs-trajet__route--colis') > z('.gs-trajet__point') && z('.gs-trajet__point') > z('.gs-trajet__route:not(.gs-trajet__route--colis)');
});
verifier(dessus, 'le colis passe au-dessus des pastilles des étapes');
await p.evaluate(() => { const r = document.querySelector('[data-trajet-parcours]').getBoundingClientRect(); scrollTo({ top: r.bottom + scrollY, behavior: 'instant' }); });
await attendre(() => document.querySelectorAll('[data-trajet-etape].is-atteinte').length === 5);
tr = await trajet();
verifier(tr.allumees === 5 && tr.decalage < 1, 'la section lue, la route est entière et les 5 étapes allumées');
verifier(p.erreurs.length === 0, 'aucune erreur');

p = await ouvrir('index.html', { calme: true });
tr = await trajet();
verifier(tr.vivant && tr.allumees === 5 && tr.decalage < 1 && tr.colis === null, 'moins d\'animation : route entière dès l\'arrivée, étapes allumées, pas de colis');
p = await ouvrir('index.html', { taille: { width: 390, height: 844 }, tactile: true });
tr = await trajet();
const gauche = await p.evaluate(() => { const r = document.querySelector('.gs-trajet__route').getBBox ? document.querySelector('.gs-trajet__route-fond').getBBox() : null; return r && r.x; });
verifier(tr.vivant && tr.longueur > 300 && gauche >= 0, 'téléphone : la route reste dans l\'écran, à gauche des étapes');
verifier(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'téléphone : aucun débordement horizontal');
for (const [langue, titre] of [['en', 'From your cart to your door'], ['es', 'De su carrito a su puerta'], ['ht', 'Soti nan panye w rive devan pòt ou']]) {
  p = await ouvrir(langue + '/index.html');
  tr = await trajet();
  const h = await p.evaluate(() => document.querySelector('#trajet-titre').textContent.trim());
  verifier(h === titre && tr.vivant && tr.longueur > 300 && p.erreurs.length === 0, `${langue} : le trajet est traduit (« ${h} ») et se dessine`);
}

console.log('\n9. Étape 2 : les cartes de services empilées (téléphone)');
const pile = () => p.evaluate(() => {
  const g = document.querySelector('#services [style*="display:grid"]');
  return { pile: g.classList.contains('gs-pile'), position: getComputedStyle(g.children[0]).position, tops: Array.from(g.children).map((c) => c.style.top) };
});
p = await ouvrir('index.html', { taille: { width: 390, height: 844 }, tactile: true });
let pl = await pile();
verifier(pl.pile && pl.position === 'sticky' && pl.tops.every((t, i) => i === 0 || parseFloat(t) > parseFloat(pl.tops[i - 1])), `sur une colonne, les cartes s'accrochent en escalier (${pl.tops.join(', ')})`);
await p.evaluate(() => { const g = document.querySelector('#services [style*="display:grid"]'); scrollTo({ top: g.getBoundingClientRect().top + scrollY + 700, behavior: 'instant' }); });
await p.waitForFunction(() => !!document.querySelector('#services [style*="display:grid"] > *').style.scale, null, { timeout: 5000 }).catch(() => {});
const recul = await p.evaluate(() => Array.from(document.querySelectorAll('#services [style*="display:grid"] > *')).map((c) => c.style.scale));
verifier(parseFloat(recul[0]) < 1 && parseFloat(recul[0]) >= 0.94, `la carte recouverte recule un peu (échelle ${recul[0]})`);
p = await ouvrir('index.html');
pl = await pile();
verifier(!pl.pile && pl.position !== 'sticky', 'sur ordinateur (plusieurs colonnes), la grille ne change pas');
p = await ouvrir('index.html', { taille: { width: 390, height: 844 }, tactile: true, calme: true });
pl = await pile();
verifier(!pl.pile, 'moins d\'animation : pas d\'empilement');
p = await ouvrir('nos-services.html', { taille: { width: 390, height: 844 }, tactile: true });
pl = await pile();
verifier(pl.pile && p.erreurs.length === 0, 'même empilement sur la page Nos services, sans erreur');

console.log('\n10. Étape 3 : les cartes suivent la souris');
const carte = () => p.evaluate(() => {
  const c = document.querySelector('#services .hv-card');
  return { actif: c.classList.contains('gs-projecteur--actif'), rotate: c.style.rotate, sx: c.style.getPropertyValue('--gs-sx'), parent: c.parentElement.classList.contains('gs-perspective'),
    transition: c.style.transition, reflet: getComputedStyle(c, '::after').opacity };
});
p = await ouvrir('index.html');
await p.evaluate(() => { const g = document.querySelector('#services .hv-card'); scrollTo({ top: g.getBoundingClientRect().top + scrollY - 200, behavior: 'instant' }); });
let boite = await (await p.$('#services .hv-card')).boundingBox();
await p.mouse.move(boite.x + boite.width * 0.85, boite.y + boite.height * 0.2, { steps: 6 });
await p.waitForFunction(() => !!document.querySelector('#services .hv-card').style.rotate, null, { timeout: 4000 }).catch(() => {});
let ca = await carte();
const degres = parseFloat((ca.rotate.match(/([\d.]+)deg/) || [])[1]);
verifier(ca.actif && ca.sx === '85.0%' && degres > 0 && degres <= 4, `sous la souris, la carte reçoit le reflet et s'incline de ${degres}° (4° au plus)`);
verifier(ca.parent && /transform/.test(ca.transition) && /rotate/.test(ca.transition), 'la profondeur vient du parent et la transition d\'origine (survol) est gardée');
await p.mouse.move(5, 300, { steps: 4 });
await p.waitForFunction(() => !document.querySelector('#services .hv-card').classList.contains('gs-projecteur--actif'), null, { timeout: 4000 }).catch(() => {});
ca = await carte();
verifier(!ca.actif && ca.rotate === '', 'la souris partie, la carte se remet droite et le reflet s\'éteint');
const autres = async (page, classe) => { p = await ouvrir(page); return p.evaluate((k) => document.querySelectorAll('.' + k).length > 0 && Array.from(document.querySelectorAll('.' + k)).every((c) => c.classList.contains('gs-projecteur')), classe); };
verifier(await autres('a-propos.html', 'hv-card-accent') && await autres('blog.html', 'hv-card-soft'), 'les cartes d\'À propos et du Blog suivent aussi la souris');
p = await ouvrir('index.html', { taille: { width: 390, height: 844 }, tactile: true });
verifier(await p.evaluate(() => !document.querySelector('.gs-projecteur')), 'téléphone (pas de souris) : aucune carte ne suit le doigt');
p = await ouvrir('index.html', { calme: true });
verifier(await p.evaluate(() => !document.querySelector('.gs-projecteur')), 'moins d\'animation : aucune carte ne bouge');

console.log('\n11. Étape 3 : le flou progressif sous l\'en-tête');
const entete = () => p.evaluate(() => {
  const h = document.querySelector('.gs-header');
  return { defile: h.classList.contains('is-scrolled'), bande: getComputedStyle(h, '::after').opacity, flouBande: getComputedStyle(h, '::after').backdropFilter,
    flouBarre: getComputedStyle(h, '::before').backdropFilter, propre: getComputedStyle(h).backdropFilter };
});
p = await ouvrir('index.html');
let en = await entete();
verifier(!en.defile && en.bande === '0', 'en haut de page, pas de bande floue');
verifier(en.propre === 'none' && /blur\(16px\)/.test(en.flouBarre), 'la barre garde son flou, porté par son calque ::before');
await p.evaluate(() => scrollTo({ top: 1200, behavior: 'instant' }));
await p.waitForFunction(() => getComputedStyle(document.querySelector('.gs-header'), '::after').opacity === '1', null, { timeout: 4000 }).catch(() => {});
en = await entete();
verifier(en.defile && en.bande === '1' && /blur/.test(en.flouBande), 'après défilement, une bande floue s\'efface sous la barre');

console.log('\n12. Étape 3 : le fond animé de la section « Entreprises »');
const aurore = () => p.evaluate(() => {
  const z = document.getElementById('entreprises');
  return { pose: z.classList.contains('gs-aurore'), active: z.classList.contains('gs-aurore--active'), nom: getComputedStyle(z, '::before').animationName, etat: getComputedStyle(z, '::before').animationPlayState };
});
p = await ouvrir('index.html');
let au = await aurore();
verifier(au.pose && !au.active && au.etat === 'paused', 'hors de l\'écran, les lueurs sont à l\'arrêt');
await p.evaluate(() => document.getElementById('entreprises').scrollIntoView({ behavior: 'instant' }));
await p.waitForFunction(() => document.getElementById('entreprises').classList.contains('gs-aurore--active'), null, { timeout: 4000 }).catch(() => {});
au = await aurore();
verifier(au.active && au.nom === 'gs-aurore' && au.etat === 'running', 'la section à l\'écran, les lueurs dérivent');
await p.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
await p.waitForFunction(() => !document.getElementById('entreprises').classList.contains('gs-aurore--active'), null, { timeout: 4000 }).catch(() => {});
verifier(!(await aurore()).active && p.erreurs.length === 0, 'la section quittée, elles s\'arrêtent, sans erreur de page');
p = await ouvrir('index.html', { calme: true });
verifier(!(await aurore()).pose, 'moins d\'animation : la section garde son fond uni');
p = await ouvrir('index.html', { taille: { width: 390, height: 844 }, tactile: true, economie: true });
const eco = await p.evaluate(() => ({ aurore: document.getElementById('entreprises').classList.contains('gs-aurore'), pile: !!document.querySelector('.gs-pile'), colis: !!document.querySelector('.gs-trajet__route--colis') }));
verifier(!eco.aurore && !eco.pile && !eco.colis, 'économie de données : ni fond animé, ni cartes empilées, ni colis sur la route');

console.log('\n13. Étape 4 : le bouton « Copier l\'adresse »');
p = await ouvrir('index.html');
await p.evaluate(() => document.querySelector('[data-action="copy-address"]').scrollIntoView({ block: 'center', behavior: 'instant' }));
await p.click('[data-action="copy-address"]');
// Le fond change par une transition : on attend sa couleur finale
await p.waitForFunction(() => { const b = document.querySelector('[data-action="copy-address"]'); return b.classList.contains('gs-copie-faite') && getComputedStyle(b).backgroundColor === 'rgb(21, 128, 61)'; }, null, { timeout: 3000 }).catch(() => {});
const copie = await p.evaluate(() => { const b = document.querySelector('[data-action="copy-address"]'); return { fait: b.classList.contains('gs-copie-faite'), fond: getComputedStyle(b).backgroundColor, coche: getComputedStyle(b, '::after').content, fleche: getComputedStyle(b.querySelector('span')).display }; });
verifier(copie.fait && copie.fond === 'rgb(21, 128, 61)' && copie.coche === '""' && copie.fleche === 'none', 'la copie réussie, le bouton passe au vert et sa flèche devient une coche');
await p.waitForFunction(() => !document.querySelector('[data-action="copy-address"]').classList.contains('gs-copie-faite'), null, { timeout: 4000 }).catch(() => {});
verifier(await p.evaluate(() => !document.querySelector('[data-action="copy-address"]').classList.contains('gs-copie-faite')), 'moins de deux secondes après, il reprend son aspect');

console.log('\n14. Étape 4 : les champs de formulaire');
const anneau = (sel) => p.evaluate((s) => { const i = document.querySelector(s); i.focus(); return new Promise((ok) => setTimeout(() => ok(getComputedStyle(i).boxShadow), 400)); }, sel);
verifier(/rgba\(244, 96, 13, 0\.22\) 0px 0px 0px 4px/.test(await anneau('#suivi input[name="ref"]')), 'le champ du suivi reçoit un anneau orange quand on y écrit');
verifier(await p.evaluate(() => document.documentElement.classList.contains('gs-vif')), 'la page porte la classe gs-vif (jamais le tableau de bord, qui ne charge pas site.js)');
await p.evaluate(() => { document.querySelector('#suivi input[name="ref"]').value = ''; document.querySelector('#suivi form[data-form="track"]').requestSubmit(); });
verifier(await p.evaluate(() => document.querySelector('#suivi input[name="ref"]').classList.contains('gs-secoue')), 'suivi envoyé vide : le champ tremble');
p = await ouvrir('contacts.html');
await p.evaluate(() => document.querySelector('form[data-form="quote"]').requestSubmit());
verifier(await p.evaluate(() => !!document.querySelector('form[data-form="quote"] .gs-secoue')) && p.erreurs.length === 0, 'devis envoyé incomplet : le champ refusé par le navigateur tremble');
p = await ouvrir('contacts.html', { calme: true });
await p.evaluate(() => document.querySelector('form[data-form="quote"]').requestSubmit());
verifier(await p.evaluate(() => !document.querySelector('.gs-secoue')) && /rgba\(244, 96, 13/.test(await anneau('form[data-form="quote"] input[name="nom"]')),
  'moins d\'animation : pas de tremblement, mais l\'anneau reste (il dit où l\'on écrit)');

console.log('\n15. Étape 4 : les icônes des liens');
p = await ouvrir('index.html');
await p.evaluate(() => document.querySelector('.gs-joindre__btn').scrollIntoView({ block: 'center', behavior: 'instant' }));
await p.hover('.gs-joindre__btn');
verifier(await p.evaluate(() => document.documentElement.classList.contains('gs-icones-vives') && getComputedStyle(document.querySelector('.gs-joindre__btn > .gs-ico')).animationName === 'gs-ico-vive'),
  'au survol du bouton « Appeler », son icône bouge');
p = await ouvrir('index.html', { taille: { width: 390, height: 844 }, tactile: true });
const telIco = await p.evaluate(() => document.documentElement.classList.contains('gs-icones-vives'));
p = await ouvrir('index.html', { calme: true });
verifier(!telIco && !(await p.evaluate(() => document.documentElement.classList.contains('gs-icones-vives'))), 'téléphone ou moins d\'animation : les icônes restent immobiles');

console.log('\n16. Étape 4 : la frise du suivi se remplit');
const suivreFaux = () => p.evaluate(() => {
  const h = (s) => ({ statut: s, cree_le: new Date().toISOString(), lieu: 'Miami' });
  window.GoshipAPI.suivre = () => Promise.resolve({ numero: 'GSX-2027-0001', statut: 'distribution', maj_le: new Date().toISOString(), historique: [h('recu'), h('emballe'), h('embarque'), h('distribution')] });
  const f = document.querySelector('#suivi form[data-form="track"]');
  f.elements.ref.value = 'GSX-2027-0001';
  f.requestSubmit();
});
const frise = () => p.evaluate(() => Array.from(document.querySelectorAll('#suivi [data-track-etapes] li')).map((li) => ({ fait: li.classList.contains('is-fait'), trait: getComputedStyle(li, '::after').backgroundSize, delai: getComputedStyle(li, '::after').transitionDelay })));
p = await ouvrir('index.html');
await suivreFaux();
await p.waitForFunction(() => document.querySelectorAll('#suivi [data-track-etapes] li.is-fait').length === 4, null, { timeout: 4000 }).catch(() => {});
let fr = await frise();
verifier(fr.filter((e) => e.fait).length === 4 && fr[3].delai === '0.6s' && fr[3].trait !== '100% 100%', `le colis au centre de distribution : 4 étapes, la 4e attend encore son tour (${fr[3].trait}, délai ${fr[3].delai})`);
await p.waitForFunction(() => getComputedStyle(document.querySelectorAll('#suivi [data-track-etapes] li')[3], '::after').backgroundSize === '100% 100%', null, { timeout: 4000 }).catch(() => {});
fr = await frise();
verifier(fr.slice(1, 4).every((e) => e.trait === '100% 100%') && fr.slice(4).every((e) => e.trait !== '100% 100%'), 'le trait est rempli jusqu\'à la 4e étape, pas au-delà');
p = await ouvrir('index.html', { calme: true });
await suivreFaux();
await p.waitForFunction(() => document.querySelectorAll('#suivi [data-track-etapes] li.is-fait').length === 4, null, { timeout: 4000 }).catch(() => {});
fr = await frise();
verifier(fr[3].delai === '0s' && p.erreurs.length === 0, 'moins d\'animation : la frise s\'affiche remplie, sans délai ni erreur');

await navigateur.close();
console.log(`\n${total} vérifications, ${total - ratees} réussies.`);
process.exit(ratees ? 1 : 0);
