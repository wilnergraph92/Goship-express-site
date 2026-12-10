/* ==========================================================================
   Goship Express — App Intelligence (onglet réservé au propriétaire)
   --------------------------------------------------------------------------
   docs/app-intelligence/CONCEPTION.md, §10 (Phase F) : rendre visible ce que la
   base tient déjà (outils/supabase-app-intelligence.sql, lectures ai_*).

   Cette page ne calcule RIEN : chaque chiffre, chaque variation, chaque taux vient
   de la base, qui vérifie aussi, à chaque lecture, que le compte est titulaire
   (app_proprietaires) et que la session est celle du reste du tableau de bord
   (son code s'il a vérifié un appareil : session_double_auth_ok).
   L'onglet n'apparaît que si la base a dit oui (admin.js, verifierProprietaire) ;
   ce n'est qu'un masquage.

   Règles d'affichage (§9.3 de la conception) :
   - une donnée que la base ne suit pas (« suivi: false ») dit « Non suivi » et sa
     raison, jamais zéro ;
   - un taux calculé sur moins de 5 comptes est masqué par la base : on le dit ;
   - une variation contre zéro vaut null : on écrit « — », jamais l'infini ;
   - chaque carte dit sa source, sa mise à jour et sa fiabilité ;
   - une métrique d'un store garde son nom natif (Google Play, App Store).

   Les chiffres se relisent toutes les 60 secondes tant que l'onglet est ouvert et
   la page visible ; aucune connexion permanente. Le mode démonstration n'a pas de
   copie (aucun chiffre inventé) : chaque lecture y refuse, et l'onglet le dit.

   Les phrases fixes sont chacune un nœud de texte à elles : la langue du tableau
   de bord (tableau-langue.js) les traduit ; nombres et dates sont des nœuds à part.
   ========================================================================== */
(function () {
  'use strict';

  var API = window.GoshipAPI;
  var vue = document.querySelector('[data-vue="app-intelligence"]');
  if (!API || !vue || !API.admin || !API.admin.appIntelligence) return;
  var AI = API.admin.appIntelligence;
  var O = API.outils;

  var corps = vue.querySelector('[data-ai-corps]');
  var message = vue.querySelector('[data-ai-message]');
  var choixPlateforme = vue.querySelector('[data-ai-plateforme]');
  var choixPeriode = vue.querySelector('[data-ai-periode]');
  var majTexte = vue.querySelector('[data-ai-maj]');
  var boutonsOnglets = Array.prototype.slice.call(vue.querySelectorAll('[data-ai-onglet]'));

  function el(balise, classe, texte) {
    var n = document.createElement(balise);
    if (classe) n.className = classe;
    if (texte !== undefined && texte !== null) n.textContent = texte;
    return n;
  }
  // Un texte fait de morceaux : chaque phrase fixe est un nœud à elle (voir l'en-tête)
  function ecrire(noeud, morceaux) {
    noeud.textContent = '';
    (function ajouter(liste) {
      (Array.isArray(liste) ? liste : [liste]).forEach(function (m) {
        if (m === null || m === undefined || m === '') return;
        if (Array.isArray(m)) { ajouter(m); return; }
        noeud.appendChild(m.nodeType ? m : document.createTextNode(String(m)));
      });
    })(morceaux);
    return noeud;
  }
  function toast(texte, erreur) {
    document.dispatchEvent(new CustomEvent('goship:toast', { detail: { message: texte, erreur: !!erreur } }));
  }

  /* ---- Les mots de la base, en phrases --------------------------------------- */
  var PLATEFORMES = { toutes: 'Consolidé', android: 'Android', ios: 'iOS', web: 'Web', inconnue: 'Inconnue' };
  var SOURCES = { goship: 'Base GoShip', app: 'Événements de l’application', google_play: 'Google Play Console',
                  app_store: 'App Store Connect' };
  var FIABILITES = { temps_reel: 'Temps réel', quart_heure: 'Toutes les 15 minutes',
                     en_constitution: 'En constitution (moins de 30 jours de données)', indisponible: 'Indisponible' };
  var STORES = { google_play: 'Google Play', app_store: 'App Store' };
  var STATUTS_SYNCHRO = { en_cours: 'En cours', reussie: 'Réussie', partielle: 'Partielle', echec: 'Échec' };
  var IGNORES = { equipe: 'Gestes de l’équipe (jamais mesurés)', plafond: 'Plafond de l’installation atteint', plafond_global: 'Plafond global des visiteurs atteint',
                  illisible: 'Événement illisible', inconnu: 'Événement inconnu', anonyme: 'Événement refusé sans compte',
                  horloge: 'Heure de l’appareil invraisemblable' };
  var REGLES = { baisse_actifs: 'Baisse des comptes actifs dans l’app', baisse_inscriptions: 'Baisse des inscriptions',
                 baisse_commandes: 'Baisse des commandes', baisse_conversion: 'Baisse de la conversion en commande',
                 synchro_en_retard: 'Rapports des stores en retard', evenements_ignores: 'Événements ignorés' };
  var COMPARAISONS = { baisse_pct: 'Baisse de', hausse_pct: 'Hausse de', sous: 'Sous', au_dessus: 'Au-dessus de' };
  var VOLUMES = { app_evenements: 'Événements bruts (90 jours)', app_activite_jour: 'Activité agrégée (25 mois)',
                  base: 'Base entière' };

  var MESSAGES = {
    DEMO_APP_INTELLIGENCE: 'App Intelligence ne fonctionne qu’avec la vraie base de données : le mode démonstration n’en a pas de copie, pour ne jamais montrer de chiffres inventés.',
    absent: 'La base n’a pas encore App Intelligence : la migration supabase-app-intelligence.sql n’y est pas installée.',
    'non-autorise': 'Vue réservée au propriétaire, en session avec code de vérification. Reconnectez-vous si la session a expiré.',
    reseau: 'Connexion impossible. Vérifiez la connexion Internet, puis réessayez.'
  };
  function messageErreur(err) {
    if (err && err.metier && err.detail) return err.detail;
    return MESSAGES[err && err.code] || 'Une erreur est survenue. Réessayez.';
  }

  /* ---- Mise en forme ------------------------------------------------------------ */
  function nombre(v) { return v === null || v === undefined || v === '' ? '—' : O.nombre(Number(v)); }
  // 0,1234 → « 12,3 % » : la base donne une fraction, la page l'écrit en pourcentage
  function pourcent(v, signe) {
    if (v === null || v === undefined) return '—';
    var x = Math.round(Number(v) * 1000) / 10;
    return (signe && x > 0 ? '+' : x < 0 ? '−' : '') + O.nombre(Math.abs(x)) + ' %';
  }
  function jour(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ''));
    return m ? m[3] + '/' + m[2] + '/' + m[1] : '—';
  }
  function moment(iso) { return iso ? O.date(iso, true) : '—'; }
  function octets(n) {
    if (n === null || n === undefined) return '—';
    return O.nombre(Math.round(Number(n) / 1048576 * 10) / 10) + ' Mo';
  }
  // Aujourd'hui, en jours de Santo Domingo (UTC−4, sans heure d'été), et n jours avant
  function jourSD(decalage) {
    return new Date(Date.now() - 4 * 36e5 - (decalage || 0) * 864e5).toISOString().slice(0, 10);
  }
  function fiabilite(code) {
    if (!code) return null;
    var j = /^j(\d+)$/.exec(code);
    if (j) return Number(j[1]) === 0 ? ['Rapport du jour'] : ['Rapport d’il y a', ' ' + j[1] + ' ', 'jour(s)'];
    return [FIABILITES[code] || code];
  }

  /* ---- Briques d'affichage ------------------------------------------------------ */
  function bloc(titre, actions) {
    var s = el('section', 'gs-sv__bloc');
    var tete = el('div', 'gs-sv__tete');
    tete.appendChild(ecrire(el('h2'), titre));
    if (actions && actions.length) {
      var a = el('div', 'gs-sv__actions');
      actions.forEach(function (b) { a.appendChild(b); });
      tete.appendChild(a);
    }
    s.appendChild(tete);
    return s;
  }
  function note(morceaux) { return ecrire(el('p', 'gs-champ__aide'), morceaux); }
  function vide(texte) { return el('p', 'gs-admin-vide', texte); }
  function grille() { return el('div', 'gs-ai__cartes'); }

  /* ---- Les graphiques ------------------------------------------------------------
     Ils ne font que DESSINER les séries que la base rend jour par jour (par_jour) :
     aucune somme, aucune moyenne, aucun taux n'est calculé ici. La hauteur d'un point
     ou d'une barre est sa valeur rapportée à la graduation du haut, pour la place à
     l'écran ; les nombres affichés sont ceux de la base (infobulle, tableau « Voir les
     chiffres »).
     Couleurs par rôle (tableau.css, .gs-ai) : is-s1 violet, is-s2 jaune, is-s3 turquoise,
     palette vérifiée pour les daltonismes en clair et en sombre ; le texte garde les
     couleurs du texte, jamais celle de la série. Une seule échelle par graphique. */
  var SVG = 'http://www.w3.org/2000/svg';
  function svg(balise, attributs) {
    var n = document.createElementNS(SVG, balise);
    Object.keys(attributs || {}).forEach(function (k) { n.setAttribute(k, attributs[k]); });
    return n;
  }
  function serieValide(points) { return Array.isArray(points) && points.length > 0; }
  function valeurDe(p, cle) { return Number(p && p[cle]) || 0; }
  function plusGrand(series) {
    var max = 0;
    series.forEach(function (s) { s.points.forEach(function (p) { max = Math.max(max, valeurDe(p, s.cle)); }); });
    return max;
  }
  // Des graduations rondes (1, 2 ou 5 × 10ⁿ), quatre au plus, de 0 au-dessus du plus grand
  function graduations(max) {
    if (!max) return [0, 1];
    var brut = max / 4, puissance = Math.pow(10, Math.floor(Math.log(brut) / Math.LN10)), pas = puissance;
    [1, 2, 5, 10].some(function (m) { pas = m * puissance; return pas >= brut; });
    pas = Math.max(1, pas);
    var g = [];
    for (var v = 0; v < max + pas; v += pas) g.push(v);
    return g;
  }
  function jourCourt(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ''));
    return m ? m[3] + '/' + m[2] : '—';
  }
  // La légende : une pastille de la couleur de la série, le nom dans la couleur du texte
  function legende(series) {
    var l = el('ul', 'gs-ai__legende');
    series.forEach(function (s) {
      var li = el('li');
      li.appendChild(el('span', 'gs-ai__pastille ' + s.classe));
      li.appendChild(el('span', null, s.nom));
      l.appendChild(li);
    });
    return l;
  }
  // La vue en tableau d'un graphique : chaque jour et ses valeurs, repliée par défaut
  function vueTableau(series) {
    var d = el('details', 'gs-ai__chiffres');
    d.appendChild(el('summary', null, 'Voir les chiffres'));
    var colonnes = ['Jour'].concat(series.map(function (s) { return s.nom; }));
    d.appendChild(tableau(colonnes, series[0].points.map(function (p, i) {
      return [jour(p.jour)].concat(series.map(function (s) { return nombre(s.points[i] ? s.points[i][s.cle] : null); }));
    }), 'gs-ai__tableau-vue'));
    return d;
  }
  // L'axe vertical : les graduations, écrites à gauche, et leurs lignes fines derrière
  function axeVertical(zone, g) {
    var axe = el('div', 'gs-ai__axe-y');
    var haut = g[g.length - 1];
    g.forEach(function (v) {
      var pct = v / haut * 100;
      var t = el('span', null, nombre(v));
      t.style.bottom = pct + '%';
      axe.appendChild(t);
      var ligne = el('span', 'gs-ai__grille');
      ligne.style.bottom = pct + '%';
      zone.appendChild(ligne);
    });
    return axe;
  }
  // Trois dates sous le graphique : la première, celle du milieu, la dernière
  function axeHorizontal(points) {
    var axe = el('div', 'gs-ai__axe-x');
    var n = points.length;
    (n === 1 ? [0] : n === 2 ? [0, 1] : [0, Math.floor((n - 1) / 2), n - 1]).forEach(function (i) {
      var t = el('span', null, jourCourt(points[i].jour));
      t.style.left = (n === 1 ? 50 : i / (n - 1) * 100) + '%';
      axe.appendChild(t);
    });
    return axe;
  }
  // L'infobulle et le survol par indice de jour : souris, doigt et flèches du clavier.
  // montrer(i, gauchePct) remplit la bulle ; cacher() l'efface.
  function survol(zone, n, positions, remplir, colonnesEgales) {
    var bulle = el('div', 'gs-ai__bulle');
    bulle.hidden = true;
    bulle.setAttribute('role', 'status');
    zone.appendChild(bulle);
    var courant = -1;
    function montrer(i) {
      courant = Math.max(0, Math.min(n - 1, i));
      var x = positions(courant);
      ecrire(bulle, remplir(courant));
      bulle.hidden = false;
      bulle.style.left = x + '%';
      bulle.classList.toggle('is-gauche', x > 55);
      zone.classList.add('is-survol');
      zone.dispatchEvent(new CustomEvent('gs-ai:survol', { detail: courant }));
    }
    function cacher() {
      courant = -1;
      bulle.hidden = true;
      zone.classList.remove('is-survol');
      zone.dispatchEvent(new CustomEvent('gs-ai:survol', { detail: -1 }));
    }
    function indice(e) {
      var r = zone.getBoundingClientRect();
      var f = r.width ? (e.clientX - r.left) / r.width : 0;
      // Des colonnes occupent chacune 1/n de la largeur ; des points de courbe vont du bord au bord
      if (colonnesEgales) return Math.floor(f * n);
      return n === 1 ? 0 : Math.round(f * (n - 1));
    }
    zone.tabIndex = 0;
    zone.addEventListener('pointermove', function (e) { montrer(indice(e)); });
    zone.addEventListener('pointerdown', function (e) { montrer(indice(e)); });
    zone.addEventListener('pointerleave', cacher);
    zone.addEventListener('blur', cacher);
    zone.addEventListener('keydown', function (e) {
      var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (e.key === 'Escape') { cacher(); return; }
      if (!d) return;
      e.preventDefault();
      montrer(courant < 0 ? (d > 0 ? 0 : n - 1) : courant + d);
    });
  }
  // Le contenu de la bulle : la date, puis chaque série (pastille, nom, valeur de la base)
  function contenuBulle(series, i) {
    var lignes = [el('strong', null, jour(series[0].points[i].jour))];
    series.forEach(function (s) {
      var l = el('span', 'gs-ai__bulle-ligne');
      l.appendChild(el('span', 'gs-ai__pastille ' + s.classe));
      l.appendChild(el('span', null, s.nom));
      l.appendChild(el('b', null, nombre(s.points[i] ? s.points[i][s.cle] : null)));
      lignes.push(l);
    });
    return lignes;
  }

  // Courbes : une ou plusieurs séries de même unité, sur une seule échelle.
  // series : [{ nom, classe, points: [{ jour, <cle> }], cle }]
  function courbes(series, titre) {
    series = series.filter(function (s) { return serieValide(s.points); });
    if (!series.length) return vide('Aucune donnée sur la période.');
    var n = series[0].points.length;
    var g = graduations(plusGrand(series));
    var haut = g[g.length - 1];
    var cadre = el('div', 'gs-ai__graphique');
    if (series.length > 1) cadre.appendChild(legende(series));
    var trace = el('div', 'gs-ai__trace');
    var zone = el('div', 'gs-ai__zone');
    zone.setAttribute('role', 'group');
    zone.setAttribute('aria-label', titre);
    trace.appendChild(axeVertical(zone, g));
    function x(i) { return n === 1 ? 50 : i / (n - 1) * 100; }
    function y(v) { return 100 - v / haut * 100; }
    var dessin = svg('svg', { viewBox: '0 0 100 100', preserveAspectRatio: 'none', class: 'gs-ai__svg',
                              'aria-hidden': 'true', focusable: 'false' });
    series.forEach(function (s) {
      var pts = s.points.map(function (p, i) { return x(i).toFixed(3) + ',' + y(valeurDe(p, s.cle)).toFixed(3); });
      if (n === 1) pts = ['0,' + pts[0].split(',')[1], '100,' + pts[0].split(',')[1]];
      dessin.appendChild(svg('polygon', { points: '0,100 ' + pts.join(' ') + ' 100,100', class: 'gs-ai__aire ' + s.classe }));
      dessin.appendChild(svg('polyline', { points: pts.join(' '), class: 'gs-ai__ligne ' + s.classe }));
    });
    zone.appendChild(dessin);
    // Le dernier point de chaque série : une pastille cerclée de la couleur du fond
    series.forEach(function (s) {
      var p = el('span', 'gs-ai__point ' + s.classe);
      p.style.left = x(n - 1) + '%';
      p.style.top = y(valeurDe(s.points[n - 1], s.cle)) + '%';
      zone.appendChild(p);
    });
    // Le repère vertical et les points du jour survolé
    var repere = el('span', 'gs-ai__repere');
    zone.appendChild(repere);
    var marques = series.map(function (s) {
      var m = el('span', 'gs-ai__point is-survol ' + s.classe);
      zone.appendChild(m);
      return m;
    });
    zone.addEventListener('gs-ai:survol', function (e) {
      var i = e.detail;
      repere.hidden = i < 0;
      marques.forEach(function (m, k) {
        m.hidden = i < 0;
        if (i < 0) return;
        m.style.left = x(i) + '%';
        m.style.top = y(valeurDe(series[k].points[i], series[k].cle)) + '%';
      });
      if (i >= 0) repere.style.left = x(i) + '%';
    });
    repere.hidden = true;
    marques.forEach(function (m) { m.hidden = true; });
    survol(zone, n, x, function (i) { return contenuBulle(series, i); });
    trace.appendChild(zone);
    cadre.appendChild(trace);
    cadre.appendChild(axeHorizontal(series[0].points));
    cadre.appendChild(vueTableau(series));
    return cadre;
  }

  // Colonnes : une série, une colonne par jour (24 px au plus, bout arrondi). Au-delà
  // d'un mois, des colonnes seraient trop fines pour se lire : la série passe en courbe.
  function colonnes(serie, titre) {
    if (!serieValide(serie.points)) return vide('Aucune donnée sur la période.');
    if (serie.points.length > 31) return courbes([serie], titre);
    var n = serie.points.length;
    var g = graduations(plusGrand([serie]));
    var haut = g[g.length - 1];
    var cadre = el('div', 'gs-ai__graphique');
    var trace = el('div', 'gs-ai__trace');
    var zone = el('div', 'gs-ai__zone gs-ai__colonnes');
    zone.setAttribute('role', 'group');
    zone.setAttribute('aria-label', titre);
    trace.appendChild(axeVertical(zone, g));
    var barres = serie.points.map(function (p) {
      var col = el('span', 'gs-ai__col');
      var b = el('span', 'gs-ai__col-barre ' + serie.classe);
      var v = valeurDe(p, serie.cle);
      b.style.height = (v ? Math.max(v / haut * 100, 1.5) : 0) + '%';
      col.appendChild(b);
      zone.appendChild(col);
      return col;
    });
    function x(i) { return (i + 0.5) / n * 100; }
    zone.addEventListener('gs-ai:survol', function (e) {
      barres.forEach(function (c, k) { c.classList.toggle('is-actif', k === e.detail); });
    });
    survol(zone, n, x, function (i) { return contenuBulle([serie], i); }, true);
    trace.appendChild(zone);
    cadre.appendChild(trace);
    cadre.appendChild(axeHorizontal(serie.points));
    cadre.appendChild(vueTableau([serie]));
    return cadre;
  }

  // Une petite tendance pour une carte : la courbe et sa nappe, sans axe (les chiffres
  // sont sur la carte, et dans les graphiques de la rubrique).
  function tendance(points, cle, classe) {
    if (!Array.isArray(points) || points.length < 2) return null;
    var max = plusGrand([{ points: points, cle: cle }]) || 1, n = points.length;
    var pts = points.map(function (p, i) {
      return (i / (n - 1) * 100).toFixed(3) + ',' + (96 - valeurDe(p, cle) / max * 88).toFixed(3);
    });
    var cadre = el('div', 'gs-ai__tendance');
    cadre.setAttribute('aria-hidden', 'true');
    var dessin = svg('svg', { viewBox: '0 0 100 100', preserveAspectRatio: 'none', class: 'gs-ai__svg', focusable: 'false' });
    dessin.appendChild(svg('polygon', { points: '0,100 ' + pts.join(' ') + ' 100,100', class: 'gs-ai__aire ' + classe }));
    dessin.appendChild(svg('polyline', { points: pts.join(' '), class: 'gs-ai__ligne ' + classe }));
    cadre.appendChild(dessin);
    var p = el('span', 'gs-ai__point ' + classe);
    p.style.left = '100%';
    p.style.top = (96 - valeurDe(points[n - 1], cle) / max * 88) + '%';
    cadre.appendChild(p);
    return cadre;
  }

  // L'anneau d'un taux : la fraction que rend la base, dessinée ; le pourcentage écrit au centre
  function anneau(mesure, classe) {
    var cadre = el('div', 'gs-ai__anneau');
    var f = mesure && !mesure.masque && mesure.valeur !== null && mesure.valeur !== undefined
      ? Math.max(0, Math.min(1, Number(mesure.valeur))) : 0;
    var dessin = svg('svg', { viewBox: '0 0 120 120', 'aria-hidden': 'true', focusable: 'false' });
    var c = 2 * Math.PI * 50;
    dessin.appendChild(svg('circle', { cx: 60, cy: 60, r: 50, class: 'gs-ai__anneau-piste ' + classe }));
    if (f > 0) {
      dessin.appendChild(svg('circle', { cx: 60, cy: 60, r: 50, class: 'gs-ai__anneau-arc ' + classe,
        'stroke-dasharray': (f * c).toFixed(2) + ' ' + c.toFixed(2), transform: 'rotate(-90 60 60)' }));
    }
    cadre.appendChild(dessin);
    return cadre;
  }

  // Le calendrier : les cinq dernières semaines de la série, une case par jour, du lundi
  // au dimanche ; la teinte dit l'ordre de grandeur (cinq niveaux), le nombre est dans la bulle.
  var JOURS_SEMAINE = ['lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.', 'dim.'];
  function calendrier(serie, titre) {
    if (!serieValide(serie.points)) return vide('Aucune donnée sur la période.');
    var points = serie.points.slice(-35);
    var max = plusGrand([{ points: points, cle: serie.cle }]);
    var cadre = el('div', 'gs-ai__graphique');
    var grille = el('div', 'gs-ai__calendrier');
    grille.setAttribute('role', 'group');
    grille.setAttribute('aria-label', titre);
    JOURS_SEMAINE.forEach(function (j) { grille.appendChild(el('span', 'gs-ai__cal-tete', j)); });
    var premier = new Date(String(points[0].jour).slice(0, 10) + 'T12:00:00Z').getUTCDay();
    for (var k = 0; k < (premier + 6) % 7; k++) grille.appendChild(el('span', 'gs-ai__cal-vide'));
    var cases = points.map(function (p) {
      var v = valeurDe(p, serie.cle);
      var niveau = !v || !max ? 0 : Math.max(1, Math.ceil(v / max * 5));
      var c = el('span', 'gs-ai__cal-jour niveau-' + niveau, String(Number(String(p.jour).slice(8, 10))));
      grille.appendChild(c);
      return c;
    });
    var bulle = el('div', 'gs-ai__bulle');
    bulle.hidden = true;
    bulle.setAttribute('role', 'status');
    var zone = el('div', 'gs-ai__zone-cal');
    zone.appendChild(grille);
    zone.appendChild(bulle);
    var courant = -1;
    function montrer(i) {
      courant = Math.max(0, Math.min(cases.length - 1, i));
      cases.forEach(function (c, k) { c.classList.toggle('is-actif', k === courant); });
      var c = cases[courant], z = zone.getBoundingClientRect(), r = c.getBoundingClientRect();
      ecrire(bulle, contenuBulle([{ nom: serie.nom, classe: serie.classe, cle: serie.cle, points: points }], courant));
      bulle.hidden = false;
      var gauche = z.width ? (r.left + r.width / 2 - z.left) / z.width * 100 : 50;
      bulle.style.left = gauche + '%';
      bulle.style.top = (r.top - z.top) + 'px';
      bulle.classList.toggle('is-gauche', gauche > 55);
    }
    function cacher() { courant = -1; bulle.hidden = true; cases.forEach(function (c) { c.classList.remove('is-actif'); }); }
    cases.forEach(function (c, i) { c.addEventListener('pointerenter', function () { montrer(i); }); });
    grille.tabIndex = 0;
    grille.addEventListener('pointerleave', cacher);
    grille.addEventListener('blur', cacher);
    grille.addEventListener('keydown', function (e) {
      var d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 7, ArrowUp: -7 }[e.key];
      if (e.key === 'Escape') { cacher(); return; }
      if (!d) return;
      e.preventDefault();
      montrer(courant < 0 ? cases.length - 1 : courant + d);
    });
    cadre.appendChild(zone);
    var l = el('div', 'gs-ai__cal-legende');
    l.appendChild(el('span', null, 'Moins'));
    [0, 1, 2, 3, 4, 5].forEach(function (k) { l.appendChild(el('span', 'gs-ai__cal-jour niveau-' + k)); });
    l.appendChild(el('span', null, 'Plus'));
    cadre.appendChild(l);
    return cadre;
  }

  // Un panneau de graphique : son titre, ce qu'il montre, sa source
  function panneau(titre, contenu, o) {
    o = o || {};
    var p = el('article', 'gs-ai__panneau' + (o.classe ? ' ' + o.classe : ''));
    var tete = el('div', 'gs-ai__panneau-tete');
    tete.appendChild(ecrire(el('h3', 'gs-ai__panneau-titre'), titre));
    if (o.sous) tete.appendChild(ecrire(el('p', 'gs-ai__panneau-sous'), o.sous));
    p.appendChild(tete);
    p.appendChild(contenu);
    if (o.source) {
      var meta = el('dl', 'gs-ai__meta');
      var d = el('div');
      d.appendChild(el('dt', null, 'Source'));
      d.appendChild(ecrire(el('dd'), [SOURCES[o.source] || o.source]));
      meta.appendChild(d);
      if (o.fiabilite) {
        var d2 = el('div');
        d2.appendChild(el('dt', null, 'Fiabilité'));
        d2.appendChild(ecrire(el('dd'), fiabilite(o.fiabilite)));
        meta.appendChild(d2);
      }
      p.appendChild(meta);
    }
    return p;
  }

  // Les pictogrammes des cartes (traits, couleur du texte de la pastille). Des chaînes fixes
  // de ce fichier : rien de la base ni de l'utilisateur n'entre dans ce HTML.
  var ICONES = {
    inscription: '<circle cx="9" cy="8" r="4"/><path d="M2 21v-1a6 6 0 0 1 6-6h2a6 6 0 0 1 6 6v1"/><path d="M19 8v6M16 11h6"/>',
    commande: '<path d="M21 8l-9-5-9 5 9 5 9-5z"/><path d="M3 8v8l9 5 9-5V8"/><path d="M12 13v8"/>',
    prealerte: '<path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10 20a2 2 0 0 0 4 0"/>',
    activite: '<path d="M3 12h4l3-8 4 16 3-8h4"/>',
    ouverture: '<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/>',
    personnes: '<circle cx="9" cy="8" r="4"/><path d="M2 21v-1a6 6 0 0 1 6-6h2a6 6 0 0 1 6 6v1"/><path d="M17 4a4 4 0 0 1 0 8M22 21v-1a6 6 0 0 0-4-5.6"/>',
    sommeil: '<path d="M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10z"/>',
    conversion: '<path d="M4 4h16l-6 8v6l-4 2v-8z"/>',
    store: '<path d="M4 7h16l-1 13H5z"/><path d="M9 7a3 3 0 0 1 6 0"/>'
  };
  function icone(nom, classe) {
    var c = el('span', 'gs-ai__icone ' + (classe || ''));
    c.setAttribute('aria-hidden', 'true');
    c.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" '
      + 'stroke-linecap="round" stroke-linejoin="round" focusable="false">' + (ICONES[nom] || '') + '</svg>';
    return c;
  }

  // Une carte. m est :
  //  - une mesure de la base ({ valeur, precedente, variation, source, mis_a_jour_le, fiabilite, suivi }) ;
  //  - une donnée non suivie ({ suivi: false, raison, source }) ;
  //  - un taux ({ valeur, masque }) avec o.taux ;
  //  - un nombre simple, avec o.source.
  // o : { taux, source, fiabilite, serie, cle, note, alerte, icone, classe, anneau, large }
  //   icone : le pictogramme de la carte ; classe : la couleur de sa série (is-s1…) ;
  //   anneau : le taux dessiné en anneau, le pourcentage au centre.
  function carte(titre, m, o) {
    o = o || {};
    var c = el('article', 'gs-ai__carte' + (o.alerte ? ' is-alerte' : '') + (o.large ? ' ' + o.large : '')
                          + (o.anneau ? ' gs-ai__carte--anneau' : ''));
    var tete = el('div', 'gs-ai__carte-tete');
    if (o.icone) tete.appendChild(icone(o.icone, o.classe));
    tete.appendChild(ecrire(el('h3', 'gs-ai__titre'), titre));
    c.appendChild(tete);
    var mesure = m !== null && typeof m === 'object' ? m : { valeur: m };
    var suivi = mesure.suivi !== false && m !== undefined;
    var valeur = el('p', 'gs-ai__valeur');
    if (!suivi) {
      c.classList.add('is-non-suivi');
      valeur.textContent = 'Non suivi';
    } else if (o.taux) {
      valeur.textContent = mesure.masque ? 'Masqué' : pourcent(mesure.valeur);
    } else {
      valeur.textContent = nombre(mesure.valeur);
    }
    if (o.anneau && suivi) {
      var a = anneau(mesure, o.classe || 'is-s3');
      a.appendChild(valeur);
      c.appendChild(a);
    } else {
      c.appendChild(valeur);
    }
    if (!suivi && mesure.raison) c.appendChild(ecrire(el('p', 'gs-ai__raison'), [mesure.raison]));
    if (suivi && o.taux && mesure.masque) c.appendChild(note(['Moins de 5 comptes : le taux n’est pas montré.']));
    if (suivi && 'variation' in mesure) {
      var v = el('p', 'gs-ai__variation');
      if (mesure.variation === null || mesure.variation === undefined) {
        ecrire(v, [el('span', 'gs-ai__delta', '—'), ' ', 'contre la période précédente', ' (', nombre(mesure.precedente), ')']);
      } else {
        v.classList.add(mesure.variation > 0 ? 'is-hausse' : mesure.variation < 0 ? 'is-baisse' : 'is-stable');
        ecrire(v, [el('span', 'gs-ai__delta', pourcent(mesure.variation, true)), ' ', 'contre la période précédente',
                   ' (', nombre(mesure.precedente), ')']);
      }
      c.appendChild(v);
    }
    var g = suivi && o.serie ? tendance(o.serie, o.cle || 'valeur', o.classe || 'is-s1') : null;
    if (g) c.appendChild(g);
    if (o.note) c.appendChild(note(o.note));
    // Source, mise à jour, fiabilité : toujours dites
    var meta = el('dl', 'gs-ai__meta');
    function ligne(t, morceaux) {
      if (!morceaux) return;
      var d = el('div');
      d.appendChild(el('dt', null, t));
      d.appendChild(ecrire(el('dd'), morceaux));
      meta.appendChild(d);
    }
    var source = mesure.source || o.source;
    ligne('Source', source ? [SOURCES[source] || source] : null);
    if (mesure.mis_a_jour_le) ligne('Mise à jour', [moment(mesure.mis_a_jour_le)]);
    ligne('Fiabilité', fiabilite(mesure.fiabilite || o.fiabilite));
    if (meta.childNodes.length) c.appendChild(meta);
    return c;
  }

  // Un tableau simple : colonnes [titre], lignes [[cellule]] (texte, morceaux ou nœud)
  function tableau(colonnes, lignes, classe) {
    var cadre = el('div', 'gs-tableau-cadre');
    var t = el('table', 'gs-tableau ' + (classe || 'gs-ai__tableau'));
    var thead = el('thead'), tr = el('tr');
    colonnes.forEach(function (c) { var th = el('th', null, c); th.scope = 'col'; tr.appendChild(th); });
    thead.appendChild(tr);
    t.appendChild(thead);
    var tb = el('tbody');
    lignes.forEach(function (l) {
      var r = el('tr');
      l.forEach(function (v, j) {
        var td = el('td');
        td.setAttribute('data-libelle', colonnes[j]);
        // Une ligne d'un tableau ne s'ouvre pas dans la fiche générique (admin.js)
        if (v && v.nodeType) td.appendChild(v);
        else if (Array.isArray(v)) ecrire(td, v);
        else td.textContent = v === null || v === undefined ? '—' : String(v);
        r.appendChild(td);
      });
      r.setAttribute('data-fiche-ignorer', '');
      tb.appendChild(r);
    });
    t.appendChild(tb);
    cadre.appendChild(t);
    return cadre;
  }
  // { android: 3, ios: 1 } → lignes du tableau « par plateforme »
  function parPlateforme(o) {
    var cles = Object.keys(o || {});
    if (!cles.length) return vide('Aucune donnée sur la période.');
    return tableau(['Plateforme', 'Nombre'], cles.sort().map(function (k) { return [[PLATEFORMES[k] || k], nombre(o[k])]; }));
  }

  /* ---- L'état de l'onglet ---------------------------------------------------- */
  var rubrique = 'synthese';
  var minuterie = null;
  var generation = 0;     // une réponse d'une demande dépassée (filtre changé entre-temps) est jetée

  function filtres() {
    var n = Number(choixPeriode.value) || 30;
    return { du: jourSD(n - 1), au: jourSD(0), plateforme: choixPlateforme.value || 'toutes' };
  }
  function montrerMessage(texte) {
    message.textContent = texte || '';
    message.hidden = !texte;
  }

  /* ---- Les rubriques ------------------------------------------------------------ */
  var RUBRIQUES = {
    // La vue d'ensemble : la synthèse de la base pour les chiffres, et les séries par jour des
    // lectures de chaque rubrique pour les graphiques (la synthèse n'en rend pas).
    synthese: function (f) {
      return Promise.all([AI.synthese(f), AI.alertes(), AI.inscriptions(f), AI.commandes(f), AI.prealertes(f),
                          AI.activite(f), AI.funnel(f)]).then(function (r) {
        var s = r[0] || {}, a = r[1] || {}, ins = r[2] || {}, cmd = r[3] || {}, pa = r[4] || {},
            act = r[5] || {}, fun = r[6] || {};
        var bento = el('div', 'gs-ai__bento');
        bento.setAttribute('data-ai-ensemble', '');
        // 1. Les quatre chiffres de tête, chacun avec sa tendance
        bento.appendChild(carte(['Inscriptions'], s.inscriptions,
          { icone: 'inscription', classe: 'is-s1', serie: ins.par_jour, large: 'gs-ai__l3' }));
        bento.appendChild(carte(['Commandes'], s.commandes,
          { icone: 'commande', classe: 'is-s2', serie: cmd.par_jour, large: 'gs-ai__l3' }));
        bento.appendChild(carte(['Pré-alertes'], s.prealertes,
          { icone: 'prealerte', classe: 'is-s3', serie: pa.par_jour, large: 'gs-ai__l3' }));
        bento.appendChild(carte(['Actifs dans l’app (30 jours)'], s.mau,
          { icone: 'activite', classe: 'is-s1', serie: act.par_jour, cle: 'actifs', large: 'gs-ai__l3',
            note: s.mau ? null : ['Voir la rubrique Activité.'] }));
        // 2. Inscriptions et commandes jour par jour, et la conversion
        bento.appendChild(panneau(['Inscriptions et commandes par jour'], courbes([
          { nom: 'Inscriptions', classe: 'is-s1', points: ins.par_jour, cle: 'valeur' },
          { nom: 'Commandes', classe: 'is-s2', points: cmd.par_jour, cle: 'valeur' }
        ], 'Inscriptions et commandes par jour'), { classe: 'gs-ai__l8', source: 'goship', fiabilite: 'temps_reel' }));
        bento.appendChild(carte(['Conversion inscription → commande'], s.conversion_inscription_commande,
          { icone: 'conversion', classe: 'is-s3', taux: true, anneau: true, large: 'gs-ai__l4', source: 'goship',
            fiabilite: 'temps_reel', note: ['Clients inscrits sur la période qui ont au moins une commande.'] }));
        // 3. L'activité dans l'app, et le calendrier des commandes
        var actifsSuivis = !(act.actifs && act.actifs.suivi === false) && serieValide(act.par_jour);
        bento.appendChild(panneau(['Clients actifs dans l’app par jour'], actifsSuivis
          ? colonnes({ nom: 'Clients actifs', classe: 'is-s1', points: act.par_jour, cle: 'actifs' },
                     'Clients actifs dans l’app par jour')
          : ecrire(el('p', 'gs-ai__raison'), ['Non suivi', act.actifs && act.actifs.raison ? [' : ', act.actifs.raison] : '']),
          { classe: 'gs-ai__l7', source: 'app', fiabilite: act.fiabilite }));
        bento.appendChild(panneau(['Calendrier des commandes'], calendrier(
          { nom: 'Commandes', classe: 'is-s2', points: cmd.par_jour, cle: 'valeur' }, 'Calendrier des commandes'),
          { classe: 'gs-ai__l5', sous: ['Les cinq dernières semaines de la période.'], source: 'goship', fiabilite: 'temps_reel' }));
        // 4. L'app vue par ses installations et ses clients
        var fiabApp = (s.mau && s.mau.fiabilite) || 'quart_heure';
        bento.appendChild(carte(['Premières ouvertures de l’app'], s.installations_app,
          { icone: 'ouverture', classe: 'is-s3', large: 'gs-ai__l4',
            note: ['Vues par GoShip : ce ne sont pas les installations des stores.'] }));
        // Les deux comptes de clients sont de simples nombres : ils partagent la fiabilité
        // des événements de l'application, portée par la mesure « mau ».
        bento.appendChild(carte(['Clients actifs dans l’app'], s.actifs_dans_l_app === undefined || s.actifs_dans_l_app === null
          ? { suivi: false, source: 'app' } : s.actifs_dans_l_app,
          { icone: 'personnes', classe: 'is-s1', large: 'gs-ai__l4', source: 'app', fiabilite: fiabApp,
            note: ['Activité dans les 30 derniers jours.'] }));
        bento.appendChild(carte(['Clients inactifs'], s.inactifs === undefined || s.inactifs === null
          ? { suivi: false, source: 'app' } : s.inactifs,
          { icone: 'sommeil', classe: 'is-s2', large: 'gs-ai__l4', source: 'app', fiabilite: fiabApp,
            note: ['Aucune activité depuis 30 jours.'] }));
        // 5. Le funnel et les alertes
        bento.appendChild(panneau(['Funnel de l’application'], funnelListe(fun.app || {}),
          { classe: 'gs-ai__l6', sous: ['Installations ouvertes pour la première fois sur la période, suivies étape par étape.'],
            source: 'app' }));
        var al = blocAlertes(a, s.alertes_non_vues);
        al.classList.add('gs-ai__l6');
        bento.appendChild(al);
        // 6. Les chiffres des stores, sur toute la largeur
        var st = storesCarte(s.installations);
        st.classList.add('gs-ai__l12');
        bento.appendChild(st);
        return bento;
      });
    },

    installations: function (f) {
      return AI.installations(f).then(function (r) {
        r = r || {};
        var b = bloc(['Installations']);
        var g = grille();
        g.appendChild(carte(['Premières ouvertures de l’app'], r.installations_app,
          { note: r.note_installations_app ? [r.note_installations_app] : null }));
        g.appendChild(carte(['Téléphones connus'], r.telephones_connus,
          { source: 'goship', fiabilite: 'temps_reel', note: r.note_telephones ? [r.note_telephones] : null }));
        b.appendChild(g);
        b.appendChild(storesCarte(r.familles));
        return b;
      });
    },

    activite: function (f) {
      return AI.activite(f).then(function (r) {
        r = r || {};
        var b = bloc(['Activité dans l’app']);
        if (r.actifs && r.actifs.suivi === false) {
          var g0 = grille();
          g0.appendChild(carte(['Clients actifs'], r.actifs));
          b.appendChild(g0);
          return b;
        }
        var g = grille();
        g.appendChild(carte(['Actifs le dernier jour'], r.dau, { icone: 'activite', classe: 'is-s1', serie: r.par_jour, cle: 'actifs' }));
        g.appendChild(carte(['Actifs sur 7 jours'], r.wau, { icone: 'personnes', classe: 'is-s1' }));
        g.appendChild(carte(['Actifs sur 30 jours'], r.mau, { icone: 'personnes', classe: 'is-s1' }));
        g.appendChild(carte(['Installations ouvertes'], r.ont_ouvert,
          { icone: 'ouverture', classe: 'is-s3', serie: r.par_jour, cle: 'ouvertures' }));
        g.appendChild(carte(['Sessions'], r.sessions));
        g.appendChild(carte(['Clients actifs dans l’app'], r.actifs_dans_l_app,
          { source: 'app', fiabilite: r.fiabilite, note: ['Activité dans les 30 jours qui finissent la période.'] }));
        g.appendChild(carte(['Clients inactifs'], r.inactifs,
          { source: 'app', fiabilite: r.fiabilite, note: ['Déjà vus dans l’app, sans activité depuis 30 jours.'] }));
        g.appendChild(carte(['Clients jamais vus dans l’app'], r.jamais_vus,
          { source: 'app', fiabilite: r.fiabilite }));
        b.appendChild(g);
        var graphes = el('div', 'gs-ai__bento');
        graphes.appendChild(panneau(['Clients actifs dans l’app par jour'],
          colonnes({ nom: 'Clients actifs', classe: 'is-s1', points: r.par_jour, cle: 'actifs' }, 'Clients actifs dans l’app par jour'),
          { classe: 'gs-ai__l6', source: 'app', fiabilite: r.fiabilite }));
        graphes.appendChild(panneau(['Ouvertures de l’app par jour'],
          courbes([{ nom: 'Ouvertures', classe: 'is-s3', points: r.par_jour, cle: 'ouvertures' }], 'Ouvertures de l’app par jour'),
          { classe: 'gs-ai__l6', source: 'app', fiabilite: r.fiabilite }));
        b.appendChild(graphes);
        if (r.debut_instrumentation) {
          b.appendChild(note(['Premier événement reçu le', ' ', moment(r.debut_instrumentation),
                              '. ', 'Avant, l’application n’envoyait rien : aucune activité n’existe pour cette époque.']));
        }
        var ret = bloc(['Rétention par mois de première ouverture']);
        if (!r.retention || !r.retention.length) ret.appendChild(vide('Aucune première ouverture sur la période.'));
        else {
          var taux = function (t) { return !t ? '—' : t.masque ? ['Masqué'] : pourcent(t.valeur); };
          ret.appendChild(tableau(['Mois', 'Installations', 'Revenus le lendemain', 'Revenus à 7 jours', 'Revenus à 30 jours'],
            r.retention.map(function (x) { return [x.cohorte, nombre(x.taille), taux(x.j1), taux(x.j7), taux(x.j30)]; })));
          ret.appendChild(note(['Un taux sur moins de 5 installations est masqué.']));
        }
        var frag = document.createDocumentFragment();
        frag.appendChild(b);
        frag.appendChild(ret);
        return frag;
      });
    },

    store: function (f) {
      return AI.store(f).then(function (r) {
        r = r || {};
        var frag = document.createDocumentFragment();
        var sources = r.sources || {};
        var cles = Object.keys(sources);
        if (!cles.length) {
          var b0 = bloc(['Stores']);
          b0.appendChild(vide('Aucun store pour cette plateforme.'));
          frag.appendChild(b0);
        }
        cles.sort().forEach(function (k) {
          var s = sources[k] || {};
          var b = bloc([STORES[k] || k]);
          if (!s.suivi) {
            var g = grille();
            g.appendChild(carte(['Rapports importés'], { suivi: false, source: k,
              raison: 'Aucun rapport du store n’est encore importé.' }));
            b.appendChild(g);
          } else {
            b.appendChild(note(['Dernier jour couvert', ' : ', jour(s.dernier_jour_couvert), ' · ',
                                'Fiabilité', ' : ', fiabilite(s.fiabilite)]));
            if (!s.metriques || !s.metriques.length) b.appendChild(vide('Aucune ligne sur la période.'));
            else b.appendChild(tableau(['Jour', 'Métrique (nom du store)', 'Dimension', 'Valeur', 'Rapport'],
              s.metriques.map(function (m) { return [jour(m.jour), m.metrique, m.dimension || '—', nombre(m.valeur), m.rapport]; })));
          }
          frag.appendChild(b);
        });
        frag.appendChild(blocSynchros(r.synchronisations));
        return frag;
      });
    },

    inscriptions: function (f) {
      return AI.inscriptions(f).then(function (r) {
        r = r || {};
        var b = bloc(['Inscriptions']);
        var g = grille();
        g.appendChild(carte(['Inscriptions'], r.inscriptions, { icone: 'inscription', classe: 'is-s1', serie: r.par_jour }));
        g.appendChild(carte(['Comptes supprimés'], r.supprimes));
        g.appendChild(carte(['Clients inscrits (cumul)'], r.cumul, { source: 'goship', fiabilite: 'temps_reel' }));
        g.appendChild(carte(['Profils incomplets'], r.incomplets,
          { source: 'goship', fiabilite: 'temps_reel', note: ['Nom, téléphone, pays ou ville manquant : pas de pré-alerte possible.'] }));
        b.appendChild(g);
        b.appendChild(panneau(['Inscriptions par jour'],
          courbes([{ nom: 'Inscriptions', classe: 'is-s1', points: r.par_jour, cle: 'valeur' }], 'Inscriptions par jour'),
          { source: 'goship', fiabilite: 'temps_reel' }));
        var p = bloc(['Par plateforme d’inscription']);
        p.appendChild(parPlateforme(r.par_plateforme));
        p.appendChild(note(['« Inconnue » : inscription faite avant que l’application ne l’annonce.']));
        var frag = document.createDocumentFragment();
        frag.appendChild(b);
        frag.appendChild(p);
        return frag;
      });
    },

    commandes: function (f) {
      return AI.commandes(f).then(function (r) {
        r = r || {};
        var b = bloc(['Commandes']);
        var g = grille();
        g.appendChild(carte(['Commandes'], r.commandes, { icone: 'commande', classe: 'is-s2', serie: r.par_jour }));
        g.appendChild(carte(['Premières commandes'], r.premieres_commandes));
        g.appendChild(carte(['Clients ayant commandé'], r.clients_ayant_commande, { source: 'goship', fiabilite: 'temps_reel' }));
        g.appendChild(carte(['Clients sans commande'], r.clients_jamais_commande, { source: 'goship', fiabilite: 'temps_reel' }));
        g.appendChild(carte(['Clients récurrents'], r.clients_recurrents,
          { source: 'goship', fiabilite: 'temps_reel', note: ['Deux commandes ou plus.'] }));
        g.appendChild(carte(['Délai médian avant la 1re commande (jours)'], r.delai_median_jours,
          { source: 'goship', fiabilite: 'temps_reel' }));
        g.appendChild(carte(['Conversion inscription → commande'], r.conversion_inscription_commande,
          { taux: true, source: 'goship', fiabilite: 'temps_reel' }));
        b.appendChild(g);
        var graphes = el('div', 'gs-ai__bento');
        graphes.appendChild(panneau(['Commandes par jour'],
          courbes([{ nom: 'Commandes', classe: 'is-s2', points: r.par_jour, cle: 'valeur' }], 'Commandes par jour'),
          { classe: 'gs-ai__l7', source: 'goship', fiabilite: 'temps_reel' }));
        graphes.appendChild(panneau(['Calendrier des commandes'],
          calendrier({ nom: 'Commandes', classe: 'is-s2', points: r.par_jour, cle: 'valeur' }, 'Calendrier des commandes'),
          { classe: 'gs-ai__l5', sous: ['Les cinq dernières semaines de la période.'], source: 'goship', fiabilite: 'temps_reel' }));
        b.appendChild(graphes);
        b.appendChild(note(['Une commande est un colis rattaché à un client, compté au jour de sa réception.']));
        if (r.note_plateforme) b.appendChild(note([r.note_plateforme]));
        return b;
      });
    },

    prealertes: function (f) {
      return AI.prealertes(f).then(function (r) {
        r = r || {};
        var b = bloc(['Pré-alertes']);
        var g = grille();
        g.appendChild(carte(['Pré-alertes'], r.prealertes, { icone: 'prealerte', classe: 'is-s3', serie: r.par_jour }));
        g.appendChild(carte(['Clients avec une pré-alerte'], r.clients_avec_prealerte, { source: 'goship', fiabilite: 'temps_reel' }));
        g.appendChild(carte(['Devenues des colis'], r.devenues_colis, { source: 'goship', fiabilite: 'temps_reel' }));
        g.appendChild(carte(['Créées dans l’app puis supprimées'], r.creees_dans_l_app_puis_supprimees,
          { source: 'app', fiabilite: 'quart_heure' }));
        b.appendChild(g);
        b.appendChild(panneau(['Pré-alertes par jour'],
          courbes([{ nom: 'Pré-alertes', classe: 'is-s3', points: r.par_jour, cle: 'valeur' }], 'Pré-alertes par jour'),
          { source: 'goship', fiabilite: 'temps_reel' }));
        if (r.note) b.appendChild(note([r.note]));
        var p = bloc(['Par plateforme']);
        p.appendChild(parPlateforme(r.par_plateforme));
        var frag = document.createDocumentFragment();
        frag.appendChild(b);
        frag.appendChild(p);
        return frag;
      });
    },

    funnel: function (f) {
      return AI.funnel(f).then(function (r) {
        r = r || {};
        var a = r.app || {};
        var b = bloc(['Funnel de l’application']);
        b.appendChild(funnelListe(a));
        b.appendChild(note(['Installations ouvertes pour la première fois sur la période, suivies étape par étape.']));
        if (a.note) b.appendChild(note([a.note]));
        var s = bloc(['Stores']);
        var sources = r.store || {};
        var cles = Object.keys(sources);
        if (!cles.length) s.appendChild(vide('Aucun store pour cette plateforme.'));
        cles.sort().forEach(function (k) {
          s.appendChild(note([STORES[k] || k, ' : ', sources[k] && sources[k].suivi ? 'rapports importés' : 'Non suivi']));
        });
        if (r.note) s.appendChild(note([r.note]));
        var frag = document.createDocumentFragment();
        frag.appendChild(b);
        frag.appendChild(s);
        return frag;
      });
    },

    sante: function () {
      return Promise.all([AI.sante(), AI.alertes()]).then(function (r) {
        var s = r[0] || {}, a = r[1] || {};
        var frag = document.createDocumentFragment();
        var b = bloc(['Santé du module']);
        var d = el('dl', 'gs-sv__chiffres');
        function chiffre(t, v, alerte) {
          var x = el('div', 'gs-sv__chiffre' + (alerte ? ' is-alerte' : ''));
          x.appendChild(el('dt', null, t));
          var dd = el('dd');
          dd.appendChild(el('span', 'gs-sv__valeur', v));
          x.appendChild(dd);
          d.appendChild(x);
        }
        chiffre('Dernier événement reçu', moment(s.dernier_evenement_recu));
        chiffre('Dernière agrégation', moment(s.derniere_agregation));
        var vol = s.volumes || {};
        Object.keys(VOLUMES).forEach(function (k) { chiffre(VOLUMES[k], octets(vol[k])); });
        b.appendChild(d);
        frag.appendChild(b);

        var ig = bloc(['Événements ignorés (7 jours)']);
        var cles = Object.keys(s.ignores_7_jours || {});
        if (!cles.length) ig.appendChild(vide('Aucun événement ignoré.'));
        else ig.appendChild(tableau(['Raison', 'Nombre'], cles.sort().map(function (k) {
          return [[IGNORES[k] || k], nombre(s.ignores_7_jours[k])];
        })));
        frag.appendChild(ig);

        var sy = bloc(['Synchronisation des stores']);
        var src = s.synchronisations || {};
        var ks = Object.keys(src);
        if (!ks.length) sy.appendChild(vide('Aucune synchronisation : les stores ne sont pas encore branchés.'));
        else sy.appendChild(tableau(['Store', 'Statut', 'Terminée le', 'Dernier jour couvert', 'Erreur'],
          ks.sort().map(function (k) {
            var x = src[k] || {};
            return [[STORES[k] || k], [STATUTS_SYNCHRO[x.statut] || x.statut || '—'], moment(x.terminee_le),
                    jour(x.dernier_jour_couvert), x.code_erreur || '—'];
          })));
        frag.appendChild(sy);

        var rg = bloc(['Règles des alertes']);
        var regles = a.regles || [];
        if (!regles.length) rg.appendChild(vide('Aucune règle.'));
        else rg.appendChild(tableau(['Règle', 'État', 'Seuil', 'Fenêtre', 'Plateforme'], regles.map(function (x) {
          return [[REGLES[x.code] || x.code], [x.active ? 'Allumée' : 'Éteinte'],
                  x.seuil === null || x.seuil === undefined ? ['Aucun seuil']
                    : [COMPARAISONS[x.comparaison] || x.comparaison, ' ', nombre(x.seuil),
                       /pct$/.test(x.comparaison) ? ' %' : ''],
                  [nombre(x.fenetre_jours), ' ', 'jour(s)'], [PLATEFORMES[x.plateforme] || x.plateforme]];
        })));
        rg.appendChild(note(['Les règles naissent éteintes et sans seuil : elles attendent une décision du propriétaire.']));
        frag.appendChild(rg);
        return frag;
      });
    }
  };

  // Le funnel de l'application : cinq étapes, numérotées, et leur nombre au bout de la barre
  function funnelListe(a) {
    var etapes = [['Première ouverture', a.premiere_ouverture], ['Début d’inscription', a.debut_inscription],
                  ['Inscription', a.inscription], ['Première pré-alerte', a.premiere_prealerte],
                  ['Première commande', a.premiere_commande]];
    var max = 0;
    etapes.forEach(function (e) { max = Math.max(max, Number(e[1]) || 0); });
    var liste = el('ol', 'gs-ai__funnel');
    etapes.forEach(function (e, i) {
      var li = el('li');
      li.appendChild(el('span', 'gs-ai__funnel-rang', String(i + 1)));
      li.appendChild(el('span', 'gs-ai__funnel-nom', e[0]));
      var piste = el('span', 'gs-ai__funnel-piste');
      var barre = el('span', 'gs-ai__funnel-barre');
      // La largeur ne fait que dessiner le nombre : aucun taux n'est calculé ici
      barre.style.width = (max ? Math.max((Number(e[1]) || 0) / max * 100, e[1] ? 2 : 0) : 0) + '%';
      piste.appendChild(barre);
      li.appendChild(piste);
      li.appendChild(el('span', 'gs-ai__funnel-n', nombre(e[1])));
      liste.appendChild(li);
    });
    return liste;
  }

  // Les familles des stores (installations, désinstallations…) : nom natif, jamais additionnées
  function storesCarte(familles) {
    var s = el('div', 'gs-ai__stores');
    s.appendChild(ecrire(el('h3', 'gs-ai__sous-titre'), ['Chiffres des stores']));
    if (!familles || !familles.length) {
      var g = grille();
      g.appendChild(carte(['Installations des stores'], { suivi: false, source: 'google_play',
        raison: 'Aucune métrique des stores n’est encore rattachée à une famille (installations, désinstallations…) : rien n’est additionné sans elle.' },
        { icone: 'store', classe: 'is-s2' }));
      s.appendChild(g);
      return s;
    }
    s.appendChild(tableau(['Famille', 'Store', 'Métrique (nom du store)', 'Valeur'], familles.map(function (x) {
      return [x.famille, [STORES[x.source] || x.source], x.metrique, nombre(x.valeur)];
    })));
    return s;
  }

  function blocSynchros(liste) {
    var b = bloc(['Dernières synchronisations']);
    if (!liste || !liste.length) {
      b.appendChild(vide('Aucune synchronisation : les stores ne sont pas encore branchés.'));
      return b;
    }
    b.appendChild(tableau(['Store', 'Démarrée le', 'Statut', 'Lignes', 'Dernier jour couvert', 'Erreur'], liste.map(function (x) {
      return [[STORES[x.source] || x.source], moment(x.demarree_le), [STATUTS_SYNCHRO[x.statut] || x.statut],
              nombre(x.lignes), jour(x.dernier_jour_couvert), x.code_erreur || '—'];
    })));
    return b;
  }

  // Les alertes non vues ; « Marquer comme vues » est le seul geste de l'onglet
  function blocAlertes(a, nonVues) {
    var alertes = (a && a.alertes) || [];
    var actions = [];
    if (alertes.length) {
      var bouton = el('button', 'gs-bouton gs-bouton--petit gs-bouton--contour', 'Marquer comme vues');
      bouton.type = 'button';
      bouton.setAttribute('data-ai-vues', '');
      bouton.addEventListener('click', function () {
        bouton.disabled = true;
        AI.marquerAlertesVues(alertes.map(function (x) { return x.id; })).then(function () {
          toast('Alertes marquées comme vues.');
          charger();
        }, function (err) {
          bouton.disabled = false;
          toast(messageErreur(err), true);
        });
      });
      actions.push(bouton);
    }
    var b = bloc(['Alertes', nonVues ? ' (' + nombre(nonVues) + ')' : ''], actions);
    if (!alertes.length) {
      b.appendChild(vide('Aucune alerte non vue.'));
      b.appendChild(note(['Les règles naissent éteintes et sans seuil : elles attendent une décision du propriétaire.']));
      return b;
    }
    b.appendChild(tableau(['Règle', 'Jour', 'Valeur', 'Référence', 'Levée le'], alertes.map(function (x) {
      return [[REGLES[x.regle] || x.regle], jour(x.jour), nombre(x.valeur), nombre(x.reference), moment(x.levee_le)];
    })));
    return b;
  }

  /* ---- Chargement ------------------------------------------------------------- */
  function charger() {
    var ma = ++generation;
    var f = filtres();
    vue.setAttribute('aria-busy', 'true');
    return RUBRIQUES[rubrique](f).then(function (contenu) {
      if (ma !== generation) return;
      montrerMessage('');
      corps.textContent = '';
      corps.appendChild(contenu);
      ecrire(majTexte, ['Lu à', ' ', moment(new Date().toISOString())]);
    }, function (err) {
      if (ma !== generation) return;
      corps.textContent = '';
      majTexte.textContent = '';
      montrerMessage(messageErreur(err));
    }).then(function () {
      if (ma === generation) vue.removeAttribute('aria-busy');
    });
  }

  function choisir(nom) {
    if (!RUBRIQUES[nom]) nom = 'synthese';
    rubrique = nom;
    boutonsOnglets.forEach(function (b) {
      var actif = b.getAttribute('data-ai-onglet') === nom;
      b.setAttribute('aria-selected', String(actif));
      b.tabIndex = actif ? 0 : -1;
    });
    // La santé ne dépend ni de la plateforme ni de la période
    choixPlateforme.disabled = choixPeriode.disabled = nom === 'sante';
    charger();
  }

  boutonsOnglets.forEach(function (b, i) {
    b.addEventListener('click', function () { choisir(b.getAttribute('data-ai-onglet')); });
    b.addEventListener('keydown', function (e) {
      var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      var n = boutonsOnglets[(i + d + boutonsOnglets.length) % boutonsOnglets.length];
      n.focus();
      choisir(n.getAttribute('data-ai-onglet'));
    });
  });
  choixPlateforme.addEventListener('change', charger);
  choixPeriode.addEventListener('change', charger);
  vue.querySelector('[data-ai-actualiser]').addEventListener('click', charger);

  // Toutes les 60 secondes tant que l'onglet est ouvert et la page visible ; rien sinon
  function arreter() { clearInterval(minuterie); minuterie = null; }
  function demarrer() {
    arreter();
    minuterie = setInterval(function () {
      if (vue.hidden || document.hidden) return;
      charger();
    }, 60000);
  }
  window.addEventListener('goship:vue', function (e) {
    if (e.detail !== 'app-intelligence') { arreter(); return; }
    choisir(rubrique);
    demarrer();
  });

  // Pour les essais automatiques et la console
  window.GoshipAppIntelligence = { charger: charger, choisir: choisir, filtres: filtres };
})();
