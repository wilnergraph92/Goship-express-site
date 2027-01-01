/* ==========================================================================
   Goship Express — les fêtes de fin d'année sur la page d'accueil
   Une guirlande lumineuse en haut de la grande image, une neige légère qui
   tombe derrière le texte, et les vœux de l'équipe. Tout cela n'existe que
   pendant la saison des fêtes, du 1er décembre au 6 janvier (jour des Rois,
   fêté en République dominicaine comme en Haïti), d'après le calendrier de
   Santo Domingo : le reste de l'année, ce script ne fait rien et la page
   reste exactement celle de tous les jours.

   Les vœux sont écrits dans la page (build.py), cachés : ils sont traduits
   avec elle dans les quatre langues, et ce script ne fait que les montrer.
   Aucune donnée, aucun appel réseau, aucune image venue d'ailleurs.

   Le visiteur garde la main :
   - « Arrêter les animations » coupe la neige et le clignotement, et s'en
     souvient (gse-noel dans le navigateur) ; « Remettre les animations » les
     rallume ;
   - qui demande moins d'animation à son appareil (prefers-reduced-motion)
     voit la guirlande et les vœux, immobiles, sans neige.

   Deux messages sont écrits dans la page : « Joyeuses fêtes ! » en décembre,
   « Bonne année 2027 ! » du 1er au 6 janvier 2027 (demande du propriétaire du
   31/12/2026). Le second porte son année : les années suivantes, c'est le
   premier qui reste, jusqu'à ce que les vœux de la nouvelle année soient écrits.

   Pour voir les effets hors saison (ou les cacher pendant), l'adresse
   accepte ?noel=1 (ou ?noel=0) ; ?voeux=1 montre le message de la nouvelle
   année (et la diapositive des vœux du carrousel, carrousel.js).
   ========================================================================== */
(function () {
  'use strict';

  var PREFERENCE = 'gse-noel';
  var section = document.getElementById('top');
  var elements = document.querySelectorAll('[data-noel]');
  if (!section || !elements.length) return;

  // Le jour, le mois et l'année à Santo Domingo, quel que soit le fuseau de l'appareil
  function aujourdhui() {
    try {
      var parties = new Intl.DateTimeFormat('en-US', {
        timeZone: 'America/Santo_Domingo', year: 'numeric', month: 'numeric', day: 'numeric'
      }).formatToParts(new Date());
      var r = {};
      for (var i = 0; i < parties.length; i++) r[parties[i].type] = parseInt(parties[i].value, 10);
      if (r.year && r.month && r.day) return { annee: r.year, mois: r.month, jour: r.day };
    } catch (e) { /* navigateur sans fuseaux : l'heure de l'appareil suffit */ }
    var d = new Date();
    return { annee: d.getFullYear(), mois: d.getMonth() + 1, jour: d.getDate() };
  }

  var VOEUX_FORCES = /[?&]voeux=1(?:&|$)/.test(window.location.search);

  function enSaison() {
    if (VOEUX_FORCES) return true;
    var force = /[?&]noel=([01])(?:&|$)/.exec(window.location.search);
    if (force) return force[1] === '1';
    var j = aujourdhui();
    return j.mois === 12 || (j.mois === 1 && j.jour <= 6);
  }

  if (!enSaison()) return;

  // Le message du jour : la nouvelle année en janvier 2027, les fêtes sinon
  var j0 = aujourdhui();
  var messageVoulu = VOEUX_FORCES || (j0.annee === 2027 && j0.mois === 1) ? 'annee' : 'noel';
  var messages = document.querySelectorAll('[data-noel-message]');
  for (var m = 0; m < messages.length; m++) {
    messages[m].hidden = messages[m].getAttribute('data-noel-message') !== messageVoulu;
  }

  function lirePreference() {
    try { return window.localStorage.getItem(PREFERENCE); } catch (e) { return null; }
  }
  function ecrirePreference(valeur) {
    try {
      if (valeur) window.localStorage.setItem(PREFERENCE, valeur);
      else window.localStorage.removeItem(PREFERENCE);
    } catch (e) { /* navigation privée : le choix vaut pour cette visite */ }
  }

  var moinsDeMouvement = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var arrete = lirePreference() === 'arret';

  for (var i = 0; i < elements.length; i++) elements[i].hidden = false;
  document.documentElement.classList.add('gs-noel');

  /* ---------------- La guirlande ---------------- */
  // Des ampoules accrochées à un fil qui pend en festons ; leurs places se
  // recalculent quand la largeur change.
  var guirlande = section.querySelector('[data-noel-guirlande]');
  var COULEURS = ['rouge', 'or', 'vert', 'bleu'];
  var PAS = 44;           // distance entre deux ampoules (px)
  var PAR_FESTON = 6;     // ampoules par feston
  var CREUX = 14;         // profondeur d'un feston (px)
  var SVG = 'http://www.w3.org/2000/svg';

  function poserGuirlande() {
    if (!guirlande) return;
    var largeur = guirlande.clientWidth;
    if (!largeur) return;
    var nombre = Math.max(6, Math.round(largeur / PAS));
    var pas = largeur / nombre;
    while (guirlande.firstChild) guirlande.removeChild(guirlande.firstChild);

    var fil = document.createElementNS(SVG, 'svg');
    fil.setAttribute('class', 'gs-noel-fil');
    fil.setAttribute('width', largeur);
    fil.setAttribute('height', CREUX + 8);
    fil.setAttribute('viewBox', '0 0 ' + largeur + ' ' + (CREUX + 8));
    fil.setAttribute('focusable', 'false');
    var chemin = '';
    var largeurFeston = pas * PAR_FESTON;
    for (var x = 0; x < largeur + largeurFeston; x += largeurFeston) {
      // une courbe par feston, de pointe en pointe
      chemin += (x === 0 ? 'M0 2' : '') + ' Q' + (x + largeurFeston / 2) + ' ' + (CREUX * 2 + 2) +
                ' ' + (x + largeurFeston) + ' 2';
    }
    var trace = document.createElementNS(SVG, 'path');
    trace.setAttribute('d', chemin);
    fil.appendChild(trace);
    guirlande.appendChild(fil);

    for (var n = 0; n < nombre; n++) {
      var cx = pas / 2 + n * pas;
      // hauteur du fil à cet endroit : la courbe ci-dessus (Bézier quadratique, t = position dans le feston)
      var t = (cx % largeurFeston) / largeurFeston;
      var cy = 2 + 2 * t * (1 - t) * CREUX * 2;
      var ampoule = document.createElement('span');
      ampoule.className = 'gs-noel-ampoule gs-noel-ampoule--' + COULEURS[n % COULEURS.length];
      ampoule.style.left = cx.toFixed(1) + 'px';
      ampoule.style.top = cy.toFixed(1) + 'px';
      // chaque ampoule clignote à son rythme : la guirlande ne bat pas d'un seul bloc
      ampoule.style.animationDelay = (-((n * 0.37) % 2.4)).toFixed(2) + 's';
      guirlande.appendChild(ampoule);
    }
  }

  /* ---------------- La neige ---------------- */
  var toile = section.querySelector('[data-noel-neige]');
  var ctx = toile && toile.getContext && toile.getContext('2d');
  var flocons = [];
  var largeurNeige = 0, hauteurNeige = 0, densite = 1;
  var visible = true, enBoucle = false, dernier = 0;

  function hasard(min, max) { return min + Math.random() * (max - min); }

  function nouveauFlocon(partout) {
    return {
      x: hasard(0, largeurNeige),
      y: partout ? hasard(0, hauteurNeige) : hasard(-30, -4),
      r: hasard(1, 3.2),
      vitesse: hasard(18, 52),          // px par seconde
      derive: hasard(6, 20),            // amplitude du balancement (px)
      phase: hasard(0, Math.PI * 2),
      rythme: hasard(0.4, 1.1),
      alpha: hasard(0.45, 0.95)
    };
  }

  function dimensionnerNeige() {
    if (!ctx) return;
    densite = Math.min(window.devicePixelRatio || 1, 2);
    largeurNeige = section.clientWidth;
    hauteurNeige = section.clientHeight;
    toile.width = Math.round(largeurNeige * densite);
    toile.height = Math.round(hauteurNeige * densite);
    ctx.setTransform(densite, 0, 0, densite, 0, 0);
    // assez de flocons pour la surface, jamais trop : un téléphone en dessine une quarantaine
    var voulu = Math.max(24, Math.min(110, Math.round(largeurNeige * hauteurNeige / 11000)));
    while (flocons.length < voulu) flocons.push(nouveauFlocon(true));
    flocons.length = voulu;
    for (var i = 0; i < flocons.length; i++) {
      if (flocons[i].x > largeurNeige) flocons[i].x = hasard(0, largeurNeige);
    }
  }

  function dessinerNeige(maintenant) {
    enBoucle = false;
    if (!ctx || arrete || !visible || document.hidden) {
      if (ctx) ctx.clearRect(0, 0, largeurNeige, hauteurNeige);
      return;
    }
    // le temps écoulé, borné : un onglet revenu de l'arrière-plan ne fait pas sauter la neige
    var dt = dernier ? Math.min((maintenant - dernier) / 1000, 0.05) : 0.016;
    dernier = maintenant;
    ctx.clearRect(0, 0, largeurNeige, hauteurNeige);
    ctx.fillStyle = '#ffffff';
    for (var i = 0; i < flocons.length; i++) {
      var f = flocons[i];
      f.y += f.vitesse * dt;
      f.phase += f.rythme * dt;
      if (f.y - f.r > hauteurNeige) { flocons[i] = f = nouveauFlocon(false); }
      var x = f.x + Math.sin(f.phase) * f.derive;
      ctx.globalAlpha = f.alpha;
      ctx.beginPath();
      ctx.arc(x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    relancer();
  }

  function relancer() {
    if (enBoucle || arrete || !visible || document.hidden || !ctx) return;
    enBoucle = true;
    window.requestAnimationFrame(dessinerNeige);
  }

  /* ---------------- Le bouton du visiteur ---------------- */
  var boutonArret = document.querySelector('[data-noel-arret]');
  var boutonReprise = document.querySelector('[data-noel-reprise]');

  function appliquer() {
    document.documentElement.classList.toggle('gs-noel--immobile', arrete || moinsDeMouvement);
    if (toile) toile.hidden = arrete || moinsDeMouvement;
    // sans mouvement demandé par l'appareil, il n'y a rien à arrêter : pas de bouton
    if (boutonArret) boutonArret.hidden = arrete || moinsDeMouvement;
    if (boutonReprise) boutonReprise.hidden = !arrete || moinsDeMouvement;
    if (!arrete && !moinsDeMouvement) { dernier = 0; relancer(); }
    else if (ctx) ctx.clearRect(0, 0, largeurNeige, hauteurNeige);
  }

  if (boutonArret) boutonArret.addEventListener('click', function () {
    arrete = true;
    ecrirePreference('arret');
    appliquer();
    if (boutonReprise) boutonReprise.focus();
  });
  if (boutonReprise) boutonReprise.addEventListener('click', function () {
    arrete = false;
    ecrirePreference(null);
    appliquer();
    if (boutonArret) boutonArret.focus();
  });

  /* ---------------- Mise en route ---------------- */
  poserGuirlande();
  if (moinsDeMouvement) ctx = null;   // pas de neige du tout : rien ne tourne
  dimensionnerNeige();
  appliquer();

  var attente = null;
  window.addEventListener('resize', function () {
    window.clearTimeout(attente);
    attente = window.setTimeout(function () { poserGuirlande(); dimensionnerNeige(); }, 150);
  });
  document.addEventListener('visibilitychange', function () { dernier = 0; relancer(); });
  // La neige ne tombe que quand la grande image est à l'écran
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entrees) {
      visible = entrees[0].isIntersecting;
      dernier = 0;
      relancer();
    }).observe(section);
  }
})();
