/* ==========================================================================
   Goship Express — la promotion sur le transport en mode démonstration
   ==========================================================================
   Rejoue sur la copie démo (assets/js/api.js : tarifEnVigueur, reglerPromotion,
   arreterPromotion, reglesColis) les cas de essai-compta-tarifs.py
   (outils/supabase-compta-tarifs.sql) : mêmes prix, mêmes refus, mêmes codes.

     node outils/essais-services/essai-compta-tarifs.js
   ========================================================================== */
'use strict';

var fs = require('fs');
var path = require('path');

var memoire = {};
global.window = { GOSHIP_CONFIG: {}, addEventListener: function () {} };
global.location = { protocol: 'file:', hostname: '', href: 'file:///site/admin.html', hash: '', search: '',
                    pathname: '/site/admin.html' };
global.document = { currentScript: null, documentElement: { lang: 'fr' }, querySelector: function () { return null; } };
global.localStorage = {
  getItem: function (k) { return Object.prototype.hasOwnProperty.call(memoire, k) ? memoire[k] : null; },
  setItem: function (k, v) { memoire[k] = String(v); },
  removeItem: function (k) { delete memoire[k]; }
};
global.history = { replaceState: function () {} };
var attendre = global.setTimeout;
global.setTimeout = function (f) { return setImmediate(f); };
new Function(fs.readFileSync(path.join(__dirname, '..', '..', 'assets', 'js', 'api.js'), 'utf8'))();
var API = global.window.GoshipAPI;
global.setTimeout = attendre;

var resultats = [];
function verifier(titre, obtenu, attendu) {
  var bon = JSON.stringify(obtenu) === JSON.stringify(attendu);
  var montre = JSON.stringify(obtenu);
  console.log('  ' + (bon ? 'OK  ' : 'RATÉ') + ' ' + (titre + ' '.repeat(62)).slice(0, 62) + ' ' +
              (montre.length > 60 ? montre.slice(0, 57) + '…' : montre));
  if (!bon) console.log('       attendu : ' + JSON.stringify(attendu));
  resultats.push(bon);
}
function code(p) { return p.then(function () { return 'aucune'; }, function (e) { return e.code; }); }
var EQUIPE = { admin: 'admin@goship.demo', gerant: 'gerant@goship.demo', employe: 'employe@goship.demo' };
function comme(role) { return API.deconnecter().then(function () { return API.connecter(EQUIPE[role], 'demo1234'); }); }
// Le jour de Santo Domingo, décalé de n jours (AAAA-MM-JJ)
function jour(n) {
  return new Date(Date.now() - 4 * 36e5 + (n || 0) * 864e5).toISOString().slice(0, 10);
}

(async function () {
  var A = API.admin;
  await API.connecter('admin@goship.demo', 'demo1234');
  await A.exemples();
  var marie = (await A.clients({ parPage: 50 })).lignes.filter(function (c) { return c.email === 'marie-ange@exemple.com'; })[0].id;
  function colis(poids, x) {
    return A.creerColis(Object.assign({ client_id: marie, description: 'Robe', poids_lb: poids, service: 'aerien',
                                        pays_destination: 'DO', destination: 'Santo Domingo', lieu: 'Miami' }, x || {}));
  }

  console.log('1. Sans promotion : 5 $/lb, comme avant');
  var t = await A.tarifEnVigueur();
  verifier('tarif en vigueur 5, normal 5, aucune promotion, réglable', [t.par_livre, t.normal, t.promotion, t.reglable],
           [5, 5, null, true]);
  verifier('10,3 lb = 51,50 $ (poids gardé tel quel)', (await colis(10.3)).colis.prix_usd, 51.5);

  console.log('\n2. Allumer : administrateur seulement, mêmes refus que la base');
  for (var role of ['gerant', 'employe']) {
    await comme(role);
    verifier(role + ' : ne règle pas la promotion', await code(A.reglerPromotion(4.90, null, 'x')), 'non-autorise');
  }
  await comme('admin');
  verifier('les refus : 0 $, 3 décimales, plus de 1 000 $, dernier jour passé',
           [await code(A.reglerPromotion(0)), await code(A.reglerPromotion(4.905)), await code(A.reglerPromotion(1000.01)),
            await code(A.reglerPromotion(4.90, jour(-1)))],
           ['INVALID_RATE', 'INVALID_RATE', 'INVALID_RATE', 'INVALID_DATE']);
  var r = await A.reglerPromotion(4.90, jour(30), 'Promotion de fin d\'année');
  verifier('allumée : 4,90 $, dernier jour gardé, normal 5', [r.par_livre, r.promotion.dernier_jour, r.normal],
           [4.9, jour(30), 5]);

  console.log('\n3. Les nouveaux colis prennent la promotion');
  await comme('employe');
  verifier('l\'employé lit le tarif en vigueur (le formulaire le préremplit)', (await A.tarifEnVigueur()).par_livre, 4.9);
  var p1 = await colis(10.3);
  verifier('sans tarif saisi : 4,90 $/lb, 10,3 lb = 50,47 $', [p1.colis.tarif_lb_usd, p1.colis.prix_usd], [4.9, 50.47]);
  verifier('10 lb à 4,90 envoyé par la page = 49 $', (await colis(10, { tarif_lb_usd: 4.9 })).colis.prix_usd, 49);
  verifier('pendant la promotion, l\'employé ne met pas 5 $ (tarif particulier)',
           await code(colis(2, { tarif_lb_usd: 5 })), 'non-autorise');
  await comme('admin');
  verifier('l\'administrateur, si : 10 lb à 5 $ = 50 $', (await colis(10, { tarif_lb_usd: 5 })).colis.prix_usd, 50);

  console.log('\n4. Changer, éteindre');
  var r2 = await A.reglerPromotion(4.75, null, 'Black Friday');
  verifier('changée : 4,75 $ sans fin', [r2.par_livre, r2.promotion.dernier_jour], [4.75, null]);
  verifier('le colis pris à 4,90 garde son prix', (await A.colis({ parPage: 500 })).lignes.filter(function (c) {
    return c.id === p1.colis.id; })[0].prix_usd, 50.47);
  var r3 = await A.arreterPromotion('fin');
  verifier('éteinte : 5 $ pour les nouveaux colis', [r3.par_livre, r3.promotion, (await colis(10)).colis.prix_usd], [5, null, 50]);
  verifier('éteindre deux fois : aucune promotion', await code(A.arreterPromotion('encore')), 'NO_PROMOTION');
  await comme('gerant');
  verifier('le gérant n\'éteint pas', await code(A.arreterPromotion('x')), 'non-autorise');

  var n = resultats.filter(Boolean).length;
  console.log('\n' + resultats.length + ' vérifications, ' + n + ' réussies.');
  process.exit(n === resultats.length ? 0 : 1);
})().catch(function (e) { console.error(e); process.exit(1); });
