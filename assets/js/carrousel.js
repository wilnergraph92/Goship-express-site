/* ==========================================================================
   Goship Express — le carrousel de la grande image de l'accueil ([data-une])
   Trois diapositives qui passent en boucle (demande du propriétaire du 28/12/2026) :
   une photo en fond, un titre, une phrase et une action. Les points, les flèches,
   le bouton pause, le clavier et le glissé du doigt changent de diapositive.

   Le défilement s'arrête tant que la souris est dessus ou qu'un élément du carrousel a
   le focus (on ne fait pas disparaître ce qu'on est en train de lire ou de taper), quand
   l'onglet est caché, et pour de bon avec le bouton pause. Un visiteur qui demande moins
   d'animation n'a pas de défilement automatique : il change de diapositive lui-même.

   La première diapositive a un champ de suivi : il ne cherche rien lui-même, il remplit
   le formulaire « Où est mon colis ? » plus bas et l'envoie, pour que la réponse s'affiche
   au même endroit qu'avant (site.js). Aucune requête ici, aucune donnée gardée.
   ========================================================================== */
(function () {
  'use strict';

  var DUREE = 7000;   // temps d'affichage d'une diapositive (ms) ; la barre du point actif suit la même durée

  function installer(une) {
    var diapos = [].slice.call(une.querySelectorAll('[data-une-diapo]'));
    var photos = [].slice.call(une.querySelectorAll('[data-une-photo]'));
    var points = [].slice.call(une.querySelectorAll('[data-une-point]'));
    var commandes = une.querySelector('[data-une-commandes]');
    var pause = une.querySelector('[data-une-pause]');
    if (diapos.length < 2 || !commandes) return;

    var moinsDAnimation = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var actuelle = 0;
    var minuterie = null;
    var arretVoulu = moinsDAnimation;   // le bouton pause (ou la préférence du visiteur)
    var survol = false, focus = false;

    function texte(cle) {
      var el = une.querySelector('[data-une-texte="' + cle + '"]');
      return el ? el.textContent.trim() : '';
    }

    function montrer(i, depuisLeVisiteur) {
      actuelle = (i + diapos.length) % diapos.length;
      diapos.forEach(function (d, n) {
        var active = n === actuelle;
        d.hidden = false;
        d.classList.toggle('is-active', active);
        // Une diapositive cachée ne se lit ni ne se parcourt au clavier
        if (active) { d.removeAttribute('aria-hidden'); d.removeAttribute('inert'); }
        else { d.setAttribute('aria-hidden', 'true'); d.setAttribute('inert', ''); }
      });
      photos.forEach(function (p, n) { p.classList.toggle('is-active', n === actuelle); });
      points.forEach(function (p, n) {
        p.classList.toggle('is-active', n === actuelle);
        if (n === actuelle) p.setAttribute('aria-current', 'true'); else p.removeAttribute('aria-current');
      });
      // La barre du point actif repart de zéro
      une.classList.remove('is-relance');
      void une.offsetWidth;
      une.classList.add('is-relance');
      if (depuisLeVisiteur) relancer();
    }

    function tourne() { return !arretVoulu && !survol && !focus && !document.hidden; }

    function relancer() {
      clearTimeout(minuterie);
      une.setAttribute('data-une-lecture', tourne() ? 'oui' : 'non');
      if (tourne()) minuterie = setTimeout(function () { montrer(actuelle + 1); relancer(); }, DUREE);
    }

    function majPause() {
      pause.setAttribute('aria-label', texte(arretVoulu ? 'lecture' : 'pause'));
      pause.classList.toggle('is-arrete', arretVoulu);
    }

    points.forEach(function (p, n) { p.addEventListener('click', function () { montrer(n, true); }); });
    une.querySelector('[data-une-precedente]').addEventListener('click', function () { montrer(actuelle - 1, true); });
    une.querySelector('[data-une-suivante]').addEventListener('click', function () { montrer(actuelle + 1, true); });
    pause.addEventListener('click', function () { arretVoulu = !arretVoulu; majPause(); relancer(); });

    // Flèches gauche et droite quand le focus est sur les commandes
    commandes.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { e.preventDefault(); montrer(actuelle - 1, true); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); montrer(actuelle + 1, true); }
    });

    une.addEventListener('mouseenter', function () { survol = true; relancer(); });
    une.addEventListener('mouseleave', function () { survol = false; relancer(); });
    une.addEventListener('focusin', function () { focus = true; relancer(); });
    une.addEventListener('focusout', function (e) {
      if (!une.contains(e.relatedTarget)) { focus = false; relancer(); }
    });
    document.addEventListener('visibilitychange', relancer);

    // Un glissé du doigt vers la gauche ou la droite (pas un défilement de la page)
    var depart = null;
    une.addEventListener('touchstart', function (e) {
      depart = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
    }, { passive: true });
    une.addEventListener('touchend', function (e) {
      if (!depart || !e.changedTouches.length) return;
      var dx = e.changedTouches[0].clientX - depart.x, dy = e.changedTouches[0].clientY - depart.y;
      depart = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) montrer(actuelle + (dx < 0 ? 1 : -1), true);
    }, { passive: true });

    commandes.hidden = false;
    majPause();
    montrer(0);
    relancer();
  }

  // Le champ de suivi de la première diapositive envoie le numéro à « Où est mon colis ? »
  function installerSuivi(form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var champ = form.elements.ref;
      var ref = String(champ.value || '').trim();
      if (!ref) { champ.focus(); return; }
      var cible = document.querySelector('#suivi form[data-form="track"]');
      if (!cible) { window.location.hash = 'suivi'; return; }
      cible.elements.ref.value = ref;
      document.getElementById('suivi').scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (cible.requestSubmit) cible.requestSubmit();
      else cible.dispatchEvent(new Event('submit', { cancelable: true }));
    });
  }

  function demarrer() {
    [].forEach.call(document.querySelectorAll('[data-une]'), installer);
    [].forEach.call(document.querySelectorAll('[data-une-suivi]'), installerSuivi);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', demarrer);
  else demarrer();
})();
