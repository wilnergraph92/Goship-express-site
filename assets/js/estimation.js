/* ==========================================================================
   Goship Express — l'estimation du prix d'un envoi (section [data-estimation])
   Sur l'accueil et la page Tarifs (demande du propriétaire du 28/12/2026). Le
   visiteur choisit le pays (Haïti, République dominicaine), puis une ville de
   ce pays (lieux.js), la catégorie et le poids : la page dit le prix estimé.

   Aucune requête, aucune donnée gardée. Le calcul est celui des exemples de la
   page Tarifs : poids exact × tarif à la livre (arrondi au centime, comme
   prix_transport dans la base) + frais de service. Les deux chiffres viennent
   de API.tarifs (gelés dans api.js) : la page n'en écrit aucun. Le prix est le
   même pour toutes les villes (décision du propriétaire) ; le fret maritime est
   sur devis, la page ne l'estime pas. Une promotion allumée dans le tableau de
   bord n'est pas lue ici (la base ne l'ouvre qu'aux comptes connectés) : la
   note le dit, le prix définitif est celui de l'enregistrement du colis.

   Les phrases affichées sont dans la page ([data-estim-texte], cachées) pour
   être traduites avec elle ; les montants s'écrivent selon la langue de la page
   (API.outils.argent).
   ========================================================================== */
(function () {
  'use strict';

  // Les bornes du poids sont celles de la base (supabase-corrections.sql) : > 0 et ≤ 10 000 lb
  var POIDS_MAX = 10000;

  function texte(section, cle) {
    var el = section.querySelector('[data-estim-texte="' + cle + '"]');
    return el ? el.textContent.replace(/\s+/g, ' ').trim() : '';
  }

  // « 4,5 », « 4.5 », « 4 lb » : un nombre de livres, ou null s'il n'y en a pas
  function lirePoids(brut) {
    var s = String(brut || '').replace(/\s+/g, '').replace(/lbs?$/i, '').replace(',', '.');
    if (!/^\d+(\.\d+)?$|^\.\d+$/.test(s)) return null;
    var n = Number(s);
    return isFinite(n) ? n : null;
  }

  // Le nombre de livres écrit selon la langue de la page (4,5 en français, 4.5 en anglais)
  function nombre(n) {
    var langue = (document.documentElement.lang || 'fr').slice(0, 2).toLowerCase();
    var locales = { fr: 'fr-FR', en: 'en-US', es: 'es-DO', ht: 'fr-HT' };
    try { return new Intl.NumberFormat(locales[langue] || 'fr-FR', { maximumFractionDigits: 2 }).format(n); }
    catch (e) { return String(n); }
  }

  function vider(el) { while (el.firstChild) el.removeChild(el.firstChild); }

  function option(valeur, libelle) {
    var o = document.createElement('option');
    o.value = valeur;
    o.textContent = libelle;
    return o;
  }

  function installer(section) {
    var API = window.GoshipAPI;
    var LIEUX = window.GoshipLieux;
    var form = section.querySelector('[data-estim-form]');
    if (!form || !API || !API.tarifs || !API.outils || !LIEUX) return;
    var pays = form.elements.pays, ville = form.elements.ville;
    var categorie = form.elements.categorie, poids = form.elements.poids;
    var erreur = section.querySelector('[data-estim-erreur]');
    var resultat = section.querySelector('[data-estim-resultat]');
    var maritime = section.querySelector('[data-estim-maritime]');

    function montrerErreur(cle, champ) {
      erreur.textContent = texte(section, cle);
      erreur.hidden = false;
      resultat.hidden = true;
      if (champ) { champ.setAttribute('aria-invalid', 'true'); champ.focus(); }
    }

    function effacer() {
      erreur.hidden = true;
      [pays, ville, poids].forEach(function (c) { c.removeAttribute('aria-invalid'); });
    }

    // Les villes du pays choisi, rangées par département (Haïti) ou province (Rép. dominicaine)
    function remplirVilles() {
      var code = pays.value;
      vider(ville);
      if (!LIEUX.REGIONS[code]) {
        ville.appendChild(option('', texte(section, 'choisir-pays')));
        ville.disabled = true;
      } else {
        ville.appendChild(option('', texte(section, 'choisir-ville')));
        var regions = LIEUX.REGIONS[code];
        Object.keys(regions).forEach(function (region) {
          var groupe = document.createElement('optgroup');
          groupe.label = region;
          regions[region].forEach(function (nom) { groupe.appendChild(option(nom, nom)); });
          ville.appendChild(groupe);
        });
        ville.disabled = false;
      }
      // La route dessinée au-dessus du titre suit le pays choisi
      [].forEach.call(section.querySelectorAll('[data-estim-arrivee]'), function (el) {
        el.hidden = el.getAttribute('data-estim-arrivee') !== (code || 'HT');
      });
    }

    // Le maritime n'a pas de prix au poids : ni poids ni bouton, l'invitation à demander un devis
    function suivreCategorie() {
      var mer = categorie.value === 'maritime';
      [].forEach.call(section.querySelectorAll('[data-estim-avion]'), function (el) { el.hidden = mer; });
      maritime.hidden = !mer;
      if (mer) { resultat.hidden = true; effacer(); }
    }

    pays.addEventListener('change', function () { effacer(); resultat.hidden = true; remplirVilles(); });
    ville.addEventListener('change', function () { effacer(); });
    categorie.addEventListener('change', suivreCategorie);
    poids.addEventListener('input', function () { poids.removeAttribute('aria-invalid'); });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      effacer();
      if (categorie.value === 'maritime') return;
      if (!pays.value) return montrerErreur('erreur-pays', pays);
      if (!ville.value) return montrerErreur('erreur-ville', ville);
      var lb = lirePoids(poids.value);
      if (lb === null || lb <= 0 || lb > POIDS_MAX) return montrerErreur('erreur-poids', poids);

      var tarif = API.tarifs.parLivre, frais = API.tarifs.fraisService;
      var transport = Math.round(lb * tarif * 100) / 100;
      var total = Math.round((transport + frais) * 100) / 100;
      var argent = API.outils.argent;
      section.querySelector('[data-estim-total]').textContent = argent(total);
      section.querySelector('[data-estim-calcul]').textContent = nombre(lb) + ' lb × ' + argent(tarif);
      section.querySelector('[data-estim-transport]').textContent = argent(transport);
      section.querySelector('[data-estim-frais]').textContent = argent(frais);
      resultat.hidden = false;
      // Une nouvelle estimation rejoue la petite entrée du montant
      resultat.classList.remove('is-nouveau');
      void resultat.offsetWidth;
      resultat.classList.add('is-nouveau');
    });

    remplirVilles();
    suivreCategorie();
  }

  function demarrer() {
    [].forEach.call(document.querySelectorAll('[data-estimation]'), installer);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', demarrer);
  else demarrer();
})();
