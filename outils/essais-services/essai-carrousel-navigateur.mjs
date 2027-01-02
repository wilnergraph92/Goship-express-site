// Banc d'essai du carrousel de l'accueil (section [data-une], assets/js/carrousel.js) et de la
// carte des accès rapides, en français et dans les trois traductions.
//
// Il vérifie que les trois diapositives se relaient (flèches, points, clavier, défilement
// automatique à l'horloge simulée), que le défilement s'arrête au survol, avec le bouton pause
// et pour un visiteur qui demande moins d'animation, que les diapositives cachées ne se lisent
// pas, que le champ de suivi envoie son numéro à « Où est mon colis ? », et que les liens mènent
// à des pages qui existent.
//
// Aucun appel à Supabase : config.js est remplacé et toute requête vers supabase.co est coupée.
//
// Lancement (depuis la racine du site) :
//     python3 -m http.server 8765 --bind 127.0.0.1 &
//     node outils/essais-services/essai-carrousel-navigateur.mjs
import { createRequire } from 'module';
import { existsSync } from 'fs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const SITE = process.env.SITE || 'http://127.0.0.1:8765';
const HORS_SAISON = new Date('2026-11-15T12:00:00-04:00');
let total = 0, ratees = 0;
function verifier(ok, libelle) {
  total += 1;
  if (!ok) ratees += 1;
  console.log((ok ? '  OK   ' : '  RATÉ ') + libelle);
}

const navigateur = await chromium.launch();
async function ouvrir(page, options = {}) {
  const ctx = await navigateur.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: options.moins ? 'reduce' : 'no-preference' });
  await ctx.route('**/assets/js/config.js*', (r) => r.fulfill({ contentType: 'application/javascript', body: 'window.GOSHIP_CONFIG = {};' }));
  await ctx.route(/supabase\.co|googletagmanager|google-analytics|challenges\.cloudflare/, (r) => r.abort());
  const p = await ctx.newPage();
  // Une date hors des saisons (fêtes, vœux du 1er au 15 janvier) : le banc compte les trois
  // diapositives ordinaires, quel que soit le jour où il tourne
  if (options.horloge) await p.clock.install({ time: HORS_SAISON });
  else await p.clock.setFixedTime(HORS_SAISON);
  p.erreurs = [];
  p.on('pageerror', (e) => p.erreurs.push(e.message));
  await p.goto(SITE + '/' + page, { waitUntil: 'load' });
  await p.waitForFunction(() => {
    const c = document.querySelector('[data-une-commandes]');
    return c && !c.hidden;
  });
  return p;
}
// Le numéro de la diapositive affichée (1 à 3), ou 0 s'il n'y en a pas exactement une
const active = (p) => p.evaluate(() => {
  const d = [...document.querySelectorAll('[data-une-diapo]')];
  const a = d.filter((x) => x.classList.contains('is-active'));
  return a.length === 1 ? d.indexOf(a[0]) + 1 : 0;
});

console.log('\n1. La structure');
let p = await ouvrir('index.html');
verifier(await p.locator('[data-une-diapo]').count() === 3 && await p.locator('[data-une-photo]').count() === 3, 'trois diapositives et trois photos');
verifier(await p.locator('main h1').count() === 1 && (await p.locator('main h1').innerText()).includes('Haïti et en République dominicaine'), 'un seul titre principal, dans la première diapositive');
verifier(await active(p) === 1, 'la première diapositive est affichée');
const cachees = await p.evaluate(() => [...document.querySelectorAll('[data-une-diapo]:not(.is-active)')]
  .every((d) => d.getAttribute('aria-hidden') === 'true' && d.hasAttribute('inert')));
verifier(cachees, 'les diapositives cachées ne se lisent pas et ne se parcourent pas au clavier');
verifier(await p.locator('[data-une] [data-store="android"]').count() === 1 && await p.locator('[data-une] [data-store="ios"]').count() === 1,
         'les boutons Google Play et App Store sont dans la grande image');
verifier(await p.locator('link[rel="preload"][as="image"][href*="accueil-livreuse"]').count() === 1, 'la première photo est préchargée');

console.log('\n2. Flèches, points et clavier');
await p.click('[data-une-suivante]');
verifier(await active(p) === 2, 'flèche suivante : diapositive 2');
await p.click('[data-une-suivante]'); await p.click('[data-une-suivante]');
verifier(await active(p) === 1, 'après la troisième, on revient à la première');
await p.click('[data-une-precedente]');
verifier(await active(p) === 3, 'flèche précédente depuis la première : diapositive 3');
await p.click('[data-une-point] >> nth=1');
verifier(await active(p) === 2 && await p.locator('[data-une-point] >> nth=1').getAttribute('aria-current') === 'true', 'point 2 : diapositive 2, point marqué');
await p.keyboard.press('ArrowRight');
verifier(await active(p) === 3, 'flèche droite du clavier sur les commandes : diapositive suivante');
verifier(p.erreurs.length === 0, 'aucune erreur JavaScript');

console.log('\n3. Le défilement automatique');
p = await ouvrir('index.html', { horloge: true });
await p.mouse.move(5, 890);   // hors du carrousel
await p.clock.runFor(7200);
verifier(await active(p) === 2, 'au bout de 7 secondes, la diapositive suivante');
await p.clock.runFor(7200);
verifier(await active(p) === 3, 'puis la troisième');
await p.hover('[data-une] h2 >> nth=1');
await p.clock.runFor(16000);
verifier(await active(p) === 3, 'la souris sur le carrousel arrête le défilement');
await p.mouse.move(5, 890);
await p.clock.runFor(7200);
verifier(await active(p) === 1, 'la souris partie, il reprend');
await p.click('[data-une-pause]');
await p.mouse.move(5, 890);
await p.evaluate(() => document.activeElement && document.activeElement.blur());
await p.clock.runFor(16000);
verifier(await active(p) === 1, 'le bouton pause l\'arrête pour de bon');
verifier(await p.locator('[data-une-pause]').getAttribute('aria-label') === 'Reprendre le défilement', 'le bouton dit alors « Reprendre le défilement »');
await p.click('[data-une-pause]');
await p.mouse.move(5, 890);
await p.evaluate(() => document.activeElement && document.activeElement.blur());
await p.clock.runFor(7200);
verifier(await active(p) === 2, 'remis en route, il reprend');
const q = await ouvrir('index.html', { horloge: true, moins: true });
await q.mouse.move(5, 890);
await q.clock.runFor(30000);
verifier(await active(q) === 1, 'moins d\'animation demandée : pas de défilement automatique');
await q.click('[data-une-suivante]');
verifier(await active(q) === 2, '… mais les flèches marchent');

console.log('\n4. Le champ de suivi de la première diapositive');
p = await ouvrir('index.html');
await p.click('[data-une-suivi] button');
verifier(await p.evaluate(() => document.activeElement && document.activeElement.name === 'ref' && !!document.activeElement.closest('[data-une-suivi]')),
         'vide : le curseur revient dans le champ, rien n\'est envoyé');
await p.fill('[data-une-suivi] input', '1Z999AA10123456784');
await p.click('[data-une-suivi] button');
await p.waitForFunction(() => !document.querySelector('#suivi [data-track-result]').hidden);
verifier(await p.inputValue('#suivi form[data-form="track"] input[name="ref"]') === '1Z999AA10123456784', 'le numéro est passé à « Où est mon colis ? »');
verifier(await p.locator('#suivi [data-track-result]').isVisible(), 'la réponse s\'affiche dans « Où est mon colis ? »');
verifier(p.erreurs.length === 0, 'aucune erreur JavaScript');

console.log('\n5. Les liens');
const liens = await p.evaluate(() => [...document.querySelectorAll('[data-une] a.gs-une__bouton, .gs-raccourcis a')].map((a) => a.getAttribute('href')));
verifier(liens.length === 6, 'six liens (deux diapositives, quatre accès rapides)');
for (const href of liens) {
  const ok = href.startsWith('#') ? await p.locator(href).count() === 1 : existsSync(href.split('#')[0]);
  verifier(ok, `« ${href} » mène quelque part`);
}

console.log('\n6. Les traductions');
const attendus = { en: 'From the United States to Haiti', es: 'De Estados Unidos a Haití', ht: 'Soti Etazini rive Ayiti' };
for (const langue of Object.keys(attendus)) {
  p = await ouvrir(langue + '/index.html');
  verifier((await p.locator('main h1').innerText()).startsWith(attendus[langue]), `${langue} : titre traduit`);
  await p.click('[data-une-suivante]');
  verifier(await active(p) === 2 && p.erreurs.length === 0, `${langue} : le carrousel tourne, aucune erreur JavaScript`);
  verifier(await p.locator('link[rel="preload"][href^="../assets/img/photos/accueil-livreuse"]').count() === 1, `${langue} : photo préchargée au bon chemin`);
}

await navigateur.close();
console.log(`\n${total} vérifications, ${total - ratees} réussies.`);
process.exit(ratees ? 1 : 0);
