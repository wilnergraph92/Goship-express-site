// Banc d'essai des animations de l'étape 1 (site.js et site.css, demande du propriétaire du
// 02/01/2027) : titres de section découpés en mots, reflet des boutons principaux, texte qui
// roule dans le menu, barre de lecture des pages guides.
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
async function ouvrir(page, options = {}) {
  const ctx = await navigateur.newContext({
    viewport: options.taille || { width: 1440, height: 900 },
    reducedMotion: options.calme ? 'reduce' : 'no-preference',
    hasTouch: !!options.tactile, isMobile: !!options.tactile,
  });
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

await navigateur.close();
console.log(`\n${total} vérifications, ${total - ratees} réussies.`);
process.exit(ratees ? 1 : 0);
