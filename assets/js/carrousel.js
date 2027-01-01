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

   Une diapositive de saison (sa photo, son texte et son point portent data-une-du et
   data-une-au, dates de Santo Domingo) est cachée dans la page : pendant ses dates, elle
   passe en premier ; le reste du temps, elle est retirée et le carrousel reste celui de
   tous les jours. Les numéros « 1 / 4 » et « Diapositive 1 » sont recalculés. Pour la voir
   hors saison (ou la cacher pendant), l'adresse accepte ?voeux=1 (ou ?voeux=0).

   Une diapositive peut avoir sa propre durée (data-une-duree, en ms). Une vidéo de fond
   ([data-une-video]) n'a pas d'adresse dans la page : elle n'est branchée que si sa diapositive
   est en saison, ne joue que quand elle est affichée, et reste une image fixe si le visiteur
   demande moins d'animation ou économise ses données. Sur un téléphone, « Regarder la vidéo »
   ouvre la version verticale.
   ========================================================================== */
(function () {
  'use strict';

  var DUREE = 7000;   // temps d'affichage d'une diapositive (ms) ; la barre du point actif suit la même durée

  // La date du jour à Santo Domingo, au format 2027-01-15, quel que soit le fuseau de l'appareil
  function dateDuJour() {
    try {
      // en-CA écrit les dates à l'ISO (AAAA-MM-JJ)
      var d = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'America/Santo_Domingo', year: 'numeric', month: '2-digit', day: '2-digit'
      }).format(new Date());
      if (/^\d{4}-\d{2}-\d{2}$/.test(d)) return d;
    } catch (e) { /* navigateur sans fuseaux : l'heure de l'appareil suffit */ }
    var j = new Date();
    function deux(n) { return (n < 10 ? '0' : '') + n; }
    return j.getFullYear() + '-' + deux(j.getMonth() + 1) + '-' + deux(j.getDate());
  }

  // Les éléments de saison : montrés pendant leurs dates, retirés sinon
  function saisons(une) {
    var force = /[?&]voeux=([01])(?:&|$)/.exec(window.location.search);
    var jour = dateDuJour();
    [].forEach.call(une.querySelectorAll('[data-une-du]'), function (el) {
      var enSaison = force ? force[1] === '1'
        : jour >= el.getAttribute('data-une-du') && jour <= (el.getAttribute('data-une-au') || '9999-12-31');
      if (enSaison) { el.hidden = false; brancherVideos(el); }
      else el.parentNode.removeChild(el);
    });
  }

  // La vidéo de saison : l'image d'attente toujours, la boucle seulement si on peut l'animer
  function brancherVideos(el) {
    var calme = (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) ||
      (navigator.connection && navigator.connection.saveData);
    [].forEach.call(el.querySelectorAll('[data-une-video]'), function (v) {
      v.poster = v.getAttribute('data-poster');
      if (!calme) { v.preload = 'auto'; v.src = v.getAttribute('data-src'); v.setAttribute('data-une-anime', ''); }
    });
    [].forEach.call(el.querySelectorAll('[data-une-video-complete]'), function (a) {
      if (window.matchMedia && window.matchMedia('(max-width: 760px)').matches) {
        a.setAttribute('href', a.getAttribute('href').replace(/\.mp4$/, '-vertical.mp4'));
      }
    });
  }

  // Une vidéo de fond ne joue que quand sa photo est affichée
  function jouer(photo, oui) {
    var v = photo.querySelector('[data-une-anime]');
    if (!v) return;
    if (oui) { var p = v.play(); if (p && p.catch) p.catch(function () { /* lecture refusée : l'image reste */ }); }
    else v.pause();
  }

  // Les numéros des diapositives et des points, d'après ce qui reste (le texte autour,
  // peut-être traduit, ne change pas)
  function renumeroter(diapos, points) {
    diapos.forEach(function (d, n) {
      var l = d.getAttribute('aria-label') || '';
      d.setAttribute('aria-label', l.replace(/\d+\s*\/\s*\d+/, (n + 1) + ' / ' + diapos.length));
    });
    points.forEach(function (p, n) {
      var l = p.getAttribute('aria-label') || '';
      p.setAttribute('aria-label', l.replace(/\d+/, String(n + 1)));
    });
  }

  function installer(une) {
    saisons(une);
    var diapos = [].slice.call(une.querySelectorAll('[data-une-diapo]'));
    var photos = [].slice.call(une.querySelectorAll('[data-une-photo]'));
    var points = [].slice.call(une.querySelectorAll('[data-une-point]'));
    var commandes = une.querySelector('[data-une-commandes]');
    var pause = une.querySelector('[data-une-pause]');
    if (diapos.length < 2 || !commandes) return;
    renumeroter(diapos, points);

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
      photos.forEach(function (p, n) { p.classList.toggle('is-active', n === actuelle); jouer(p, n === actuelle); });
      une.style.setProperty('--une-duree', duree() + 'ms');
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

    function duree() { return +diapos[actuelle].getAttribute('data-une-duree') || DUREE; }

    function tourne() { return !arretVoulu && !survol && !focus && !document.hidden; }

    function relancer() {
      clearTimeout(minuterie);
      une.setAttribute('data-une-lecture', tourne() ? 'oui' : 'non');
      if (tourne()) minuterie = setTimeout(function () { montrer(actuelle + 1); relancer(); }, duree());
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
