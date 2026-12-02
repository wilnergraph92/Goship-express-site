/* ==========================================================================
   Goship Express — la balance et la devise de paiement du mode démonstration
   ==========================================================================
   Rejoue sur la copie démo (assets/js/api.js) les cas de essai-balance-devise.py
   (outils/supabase-balance-devise.sql) : mêmes montants, mêmes refus, mêmes codes,
   et les totaux que montrent l'écran et la facture imprimée (totauxFacture).
   La démo n'a pas de comptabilité : aucun taux du jour, le taux se saisit.

     node outils/essais-services/essai-balance-devise.js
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

(async function () {
  var A = API.admin, O = API.outils;
  await API.connecter('admin@goship.demo', 'demo1234');
  await A.exemples();
  var clients = {};
  (await A.clients({ parPage: 50 })).lignes.forEach(function (c) { clients[c.email] = c.id; });
  var marie = clients['marie-ange@exemple.com'];
  async function colis(poids) {
    return A.creerColis({ client_id: marie, description: 'Colis', poids_lb: poids, service: 'aerien',
                          pays_destination: 'HT', destination: 'Jacmel', lieu: 'Miami' });
  }
  async function lire(id) { return (await A.factures({ parPage: 1000 })).lignes.filter(function (f) { return f.id === id; })[0]; }
  function resume(f) { return [f.montant_usd, f.balance_usd, f.paye_usd, f.etat_paiement, f.solde_usd]; }

  console.log('1. La balance');
  var f1 = (await colis(4)).facture;                                    // 20 $
  verifier('une facture neuve : balance 0, aucune devise', [f1.balance_usd, f1.devise_paiement || null], [0, null]);
  var r = await A.changerBalance(f1.id, 35, 'Ancien solde de novembre');
  verifier('balance 35 $ : total 20 + 35 = 55, reste 55', resume(r.facture), [55, 35, 0, 'a_payer', 55]);
  var t = O.totauxFacture(r.facture);
  verifier('totauxFacture : colis 20, frais 0, balance ajoutée 35, grand total 55',
           [t.colis, t.frais, t.balanceAjoutee, t.grandTotal, t.balance], [20, 0, 35, 55, 55]);
  verifier('la même balance renvoyée : rien ne change', (await A.changerBalance(f1.id, 35, 'Ancien solde')).deja, true);
  verifier('refus : sans motif, négative, au-delà de 100 000',
           [await code(A.changerBalance(f1.id, 10, 'non')), await code(A.changerBalance(f1.id, -1, 'Ancien solde')),
            await code(A.changerBalance(f1.id, 100001, 'Ancien solde'))],
           ['REASON_REQUIRED', 'INVALID_AMOUNT', 'INVALID_AMOUNT']);
  await A.enregistrerPaiement(f1.id, { montant_usd: 40, moyen: 'especes' }, 'bal-1');
  verifier('payé 40 : la balance ne descend pas sous le payé (total 20 + 10 = 30 < 40)',
           await code(A.changerBalance(f1.id, 10, 'Remise sur le solde')), 'INVALID_AMOUNT');
  r = await A.changerBalance(f1.id, 25, 'Remise sur le solde');
  verifier('balance ramenée à 25 : total 45, payé 40, reste 5 (partielle)', resume(r.facture), [45, 25, 40, 'partielle', 5]);
  await A.enregistrerPaiement(f1.id, { montant_usd: 5, moyen: 'especes' }, 'bal-2');
  verifier('payée : sa balance ne change plus', await code(A.changerBalance(f1.id, 0, 'Remise sur le solde')),
           'INVOICE_ALREADY_PAID');
  var f2 = (await colis(2)).facture;
  await A.annulerFacture(f2.id, 'Facture en double (essai)');
  verifier('annulée : sa balance ne change plus', await code(A.changerBalance(f2.id, 5, 'Ancien solde')),
           'INVOICE_CANCELLED');

  console.log('\n2. Facture libre');
  var libre = (await A.creerFacture({ client_id: marie, montant_usd: 40 }, [], 'libre-1')).facture;
  r = await A.changerBalance(libre.id, 25, 'Ancien solde de novembre');
  verifier('facture libre : 40 + balance 25 = 65', resume(r.facture), [65, 25, 0, 'a_payer', 65]);
  verifier('la corriger sous sa balance : refusé',
           await code(A.modifierFacture(libre.id, { montant_usd: 20 }, 'Remise accordée')), 'INVALID_AMOUNT');

  console.log('\n3. Regroupement et sortie : la balance n\'est jamais perdue');
  var ga = (await colis(2)).facture, gb = (await colis(4)).facture;   // 10 $, 20 $
  await A.changerBalance(ga.id, 12, 'Ancien solde de novembre');
  await A.reglerDevise(ga.id, 'HTG', 131, null);
  await A.reglerDevise(gb.id, 'HTG', 131, null);
  var g = (await A.regrouper([ga.id, gb.id], [], true, 'reg-bal')).facture;
  verifier('regroupées : 10 + 20 + frais 10 + balance 12 = 52', [g.montant_usd, g.frais_service_usd, g.balance_usd],
           [52, 10, 12]);
  verifier('même devise et même taux des deux côtés : la nouvelle les garde',
           [g.devise_paiement, Number(g.taux_paiement), g.taux_source], ['HTG', 131, 'manuel']);
  var ligne = (g.facture_lignes || g.lignes || []).filter(function (l) { return l.colis_id; })[0];
  var so = await A.sortirDuRegroupement(g.id, [ligne.colis_id], 'sortie-bal');
  verifier('un colis sorti : la balance va à la facture qui remplace l\'ancienne (les autres colis)',
           [Number(so.facture.balance_usd) || 0, Number(so.reste.balance_usd)], [0, 12]);
  verifier('… avec son total (frais et balance compris) et sa devise',
           [so.reste.montant_usd - (so.reste.frais_service_usd || 0) - so.reste.balance_usd > 0, so.reste.devise_paiement],
           [true, 'HTG']);
  var gc = (await colis(2)).facture, gd = (await colis(2)).facture;
  await A.reglerDevise(gc.id, 'HTG', 131, null);
  await A.reglerDevise(gd.id, 'DOP', 61, null);
  var h = (await A.regrouper([gc.id, gd.id], [], false, 'reg-dev')).facture;
  verifier('deux devises différentes : la nouvelle reste en dollars', h.devise_paiement || null, null);

  console.log('\n4. La devise de paiement');
  var e1 = (await colis(4)).facture;
  verifier('la démo n\'a pas de taux du jour', await A.tauxDuJour().then(function (x) { return [x.HTG, x.DOP]; }), [null, null]);
  verifier('sans taux saisi : RATE_MISSING', await code(A.reglerDevise(e1.id, 'HTG', null, null)), 'RATE_MISSING');
  r = await A.reglerDevise(e1.id, 'HTG', 132.82614, 'Taux de la caisse');
  verifier('HTG à 132,8261 (4 décimales) : saisi à la main', [r.facture.devise_paiement, r.facture.taux_paiement,
           r.facture.taux_source, !!r.facture.taux_le], ['HTG', 132.8261, 'manuel', true]);
  t = O.totauxFacture(r.facture);
  verifier('totauxFacture : 20 $ = 2 656,52 HTG (total et reste)',
           [t.devise.code, t.devise.taux, t.devise.total, t.devise.reste], ['HTG', 132.8261, 2656.52, 2656.52]);
  await A.enregistrerPaiement(e1.id, { montant_usd: 5, moyen: 'especes' }, 'dev-1');
  t = O.totauxFacture(await lire(e1.id));
  verifier('payé 5 $ : reste 15 $ = 1 992,39 HTG', [t.balance, t.devise.reste], [15, 1992.39]);
  verifier('refus : devise inconnue, taux nul', [await code(A.reglerDevise(e1.id, 'EUR', 1, null)),
           await code(A.reglerDevise(e1.id, 'DOP', 0, null))], ['INVALID_CURRENCY', 'INVALID_RATE']);
  r = await A.reglerDevise(e1.id, 'USD', null, null);
  verifier('USD : la devise est retirée', [r.facture.devise_paiement, r.facture.taux_paiement, O.totauxFacture(r.facture).devise],
           [null, null, null]);
  verifier('enDevise : le dollar au centime (10,01), puis la devise au centime', O.enDevise(10.005, 132.8261), 1329.59);

  var bons = resultats.filter(Boolean).length;
  console.log('\n' + resultats.length + ' vérifications, ' + (resultats.length - bons) + ' ratée(s)');
  process.exit(bons === resultats.length ? 0 : 1);
})().catch(function (e) { console.error(e); process.exit(1); });
