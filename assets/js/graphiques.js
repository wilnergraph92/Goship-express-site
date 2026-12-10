/* ==========================================================================
   Goship Express — les graphiques des tableaux en cartes (window.GoshipGraphiques)
   --------------------------------------------------------------------------
   Courbes, colonnes, petite tendance, anneau, barre de répartition, calendrier et
   frise, dans le style des cartes arrondies né avec App Intelligence (tableau.css,
   classes gs-ai__*). Utilisé par l'onglet Comptabilité (compta.js).

   Ces fonctions ne font que DESSINER ce qu'on leur donne : aucune somme, aucune
   moyenne, aucun taux n'est calculé ici. La hauteur d'un point ou d'une barre est sa
   valeur rapportée à la graduation du haut, pour la place à l'écran ; les nombres
   écrits sont ceux reçus (infobulle, tableau « Voir les chiffres »), mis en forme par
   la fonction `format` de l'appelant.

   Couleurs par rôle (tableau.css, .gs-ai) : is-s1 violet, is-s2 jaune, is-s3 turquoise,
   vérifiées pour les daltonismes en clair et en sombre ; le texte garde les couleurs du
   texte, jamais celle de la série. Une seule échelle par graphique, jamais deux axes.
   Chaque graphique a sa légende (dès deux séries), son infobulle (souris, doigt,
   flèches du clavier) et sa vue en tableau.
   ========================================================================== */
(function () {
  'use strict';

  function el(balise, classe, texte) {
    var n = document.createElement(balise);
    if (classe) n.className = classe;
    if (texte !== undefined && texte !== null) n.textContent = texte;
    return n;
  }
  // Des morceaux de texte : chaque phrase fixe est un nœud à elle (tableau-langue.js traduit
  // un nœud entier) ; nombres, dates et noms à part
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
  var SVG = 'http://www.w3.org/2000/svg';
  function svg(balise, attributs) {
    var n = document.createElementNS(SVG, balise);
    Object.keys(attributs || {}).forEach(function (k) { n.setAttribute(k, attributs[k]); });
    return n;
  }
  function vide(texte) { return el('p', 'gs-admin-vide', texte); }
  function nombreSimple(v) {
    if (v === null || v === undefined || v === '') return '—';
    var x = Math.round(Number(v));
    return (x < 0 ? '−' : '') + String(Math.abs(x)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  }
  function jourLong(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ''));
    return m ? m[3] + '/' + m[2] + '/' + m[1] : '—';
  }
  function jourCourt(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ''));
    return m ? m[3] + '/' + m[2] : '—';
  }
  function valeurDe(p, cle) { return Number(p && p[cle]) || 0; }
  function serieValide(points) { return Array.isArray(points) && points.length > 0; }
  // Le plus grand et le plus petit (zéro compris) de toutes les séries : une seule échelle
  function bornes(series) {
    var max = 0, min = 0;
    series.forEach(function (s) {
      s.points.forEach(function (p) { var v = valeurDe(p, s.cle); max = Math.max(max, v); min = Math.min(min, v); });
    });
    return { max: max, min: min };
  }
  // Des graduations rondes (1, 2 ou 5 × 10ⁿ), de la plus basse à la plus haute, zéro compris
  function graduations(b) {
    var etendue = b.max - b.min;
    if (!etendue) return b.max > 0 ? [0, b.max] : b.min < 0 ? [b.min, 0] : [0, 1];
    var brut = etendue / 4, puissance = Math.pow(10, Math.floor(Math.log(brut) / Math.LN10)), pas = puissance;
    [1, 2, 5, 10].some(function (m) { pas = m * puissance; return pas >= brut; });
    var bas = Math.floor(b.min / pas) * pas, g = [];
    for (var v = bas; v < b.max + pas; v += pas) g.push(Math.round(v * 1e6) / 1e6);
    return g;
  }

  // La légende : une pastille de la couleur de la série, le nom dans la couleur du texte
  function legende(series) {
    var l = el('ul', 'gs-ai__legende');
    series.forEach(function (s) {
      var li = el('li');
      li.appendChild(el('span', 'gs-ai__pastille ' + s.classe));
      li.appendChild(ecrire(el('span'), s.nom));
      l.appendChild(li);
    });
    return l;
  }
  // Un tableau simple : colonnes [titre], lignes [[cellule]]
  function tableau(colonnes, lignes) {
    var cadre = el('div', 'gs-tableau-cadre');
    var t = el('table', 'gs-tableau gs-ai__tableau-vue');
    var thead = el('thead'), tr = el('tr');
    colonnes.forEach(function (c) { var th = ecrire(el('th'), c); th.scope = 'col'; tr.appendChild(th); });
    thead.appendChild(tr);
    t.appendChild(thead);
    var tb = el('tbody');
    lignes.forEach(function (l) {
      var r = el('tr');
      l.forEach(function (v, j) {
        var td = el('td');
        td.setAttribute('data-libelle', typeof colonnes[j] === 'string' ? colonnes[j] : '');
        ecrire(td, v === null || v === undefined ? '—' : v);
        r.appendChild(td);
      });
      tb.appendChild(r);
    });
    t.appendChild(tb);
    cadre.appendChild(t);
    return cadre;
  }
  // La vue en tableau d'un graphique : chaque point et ses valeurs, repliée par défaut
  function vueTableau(series, o) {
    var d = el('details', 'gs-ai__chiffres');
    d.appendChild(el('summary', null, 'Voir les chiffres'));
    var colonnes = [o.colonneX || 'Jour'].concat(series.map(function (s) { return s.nom; }));
    d.appendChild(tableau(colonnes, series[0].points.map(function (p, i) {
      return [o.etiquette(p)].concat(series.map(function (s) { return o.format(s.points[i] ? s.points[i][s.cle] : null); }));
    })));
    return d;
  }
  // L'axe vertical : les graduations, écrites à gauche, et leurs lignes fines derrière ;
  // la ligne du zéro un peu plus marquée quand des valeurs passent dessous
  function axeVertical(zone, g, formatAxe) {
    var axe = el('div', 'gs-ai__axe-y');
    var bas = g[0], haut = g[g.length - 1];
    g.forEach(function (v) {
      var pct = (v - bas) / (haut - bas) * 100;
      var t = el('span', null, formatAxe(v));
      t.style.bottom = pct + '%';
      axe.appendChild(t);
      var ligne = el('span', 'gs-ai__grille' + (v === 0 && bas < 0 ? ' is-zero' : ''));
      ligne.style.bottom = pct + '%';
      zone.appendChild(ligne);
    });
    return axe;
  }
  // Trois étiquettes sous le graphique : la première, celle du milieu, la dernière
  function axeHorizontal(points, etiquette, colonnesEgales) {
    var axe = el('div', 'gs-ai__axe-x');
    var n = points.length;
    (n === 1 ? [0] : n === 2 ? [0, 1] : [0, Math.floor((n - 1) / 2), n - 1]).forEach(function (i) {
      var t = el('span', null, etiquette(points[i]));
      t.style.left = (colonnesEgales ? (i + 0.5) / n * 100 : n === 1 ? 50 : i / (n - 1) * 100) + '%';
      axe.appendChild(t);
    });
    return axe;
  }
  // L'infobulle et le survol par indice : souris, doigt et flèches du clavier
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
      zone.dispatchEvent(new CustomEvent('gs-graph:survol', { detail: courant }));
    }
    function cacher() {
      courant = -1;
      bulle.hidden = true;
      zone.classList.remove('is-survol');
      zone.dispatchEvent(new CustomEvent('gs-graph:survol', { detail: -1 }));
    }
    function indice(e) {
      var r = zone.getBoundingClientRect();
      var f = r.width ? (e.clientX - r.left) / r.width : 0;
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
  // Le contenu de la bulle : l'étiquette du point, puis chaque série (pastille, nom, valeur reçue)
  function contenuBulle(series, i, o) {
    var lignes = [el('strong', null, o.titreBulle(series[0].points[i]))];
    series.forEach(function (s) {
      var l = el('span', 'gs-ai__bulle-ligne');
      l.appendChild(el('span', 'gs-ai__pastille ' + s.classe));
      l.appendChild(ecrire(el('span'), s.nom));
      l.appendChild(el('b', null, o.format(s.points[i] ? s.points[i][s.cle] : null)));
      lignes.push(l);
    });
    return lignes;
  }
  // Les réglages communs : comment écrire une valeur, un point (jour), l'axe
  function reglages(o) {
    o = o || {};
    return {
      titre: o.titre || '',
      format: o.format || nombreSimple,
      formatAxe: o.formatAxe || nombreSimple,
      etiquette: o.etiquette || function (p) { return jourCourt(p.jour); },
      titreBulle: o.titreBulle || function (p) { return jourLong(p.jour); },
      colonneX: o.colonneX,
      aire: o.aire !== false
    };
  }

  // Courbes : une ou plusieurs séries de même unité, sur une seule échelle.
  // series : [{ nom, classe, points: [{ jour, <cle> }], cle }]
  function courbes(series, options) {
    var o = reglages(options);
    series = series.filter(function (s) { return serieValide(s.points); });
    if (!series.length) return vide('Aucune donnée sur la période.');
    var n = series[0].points.length;
    var g = graduations(bornes(series));
    var bas = g[0], haut = g[g.length - 1];
    var cadre = el('div', 'gs-ai__graphique');
    if (series.length > 1) cadre.appendChild(legende(series));
    var trace = el('div', 'gs-ai__trace');
    var zone = el('div', 'gs-ai__zone');
    zone.setAttribute('role', 'group');
    zone.setAttribute('aria-label', o.titre);
    trace.appendChild(axeVertical(zone, g, o.formatAxe));
    function x(i) { return n === 1 ? 50 : i / (n - 1) * 100; }
    function y(v) { return 100 - (v - bas) / (haut - bas) * 100; }
    var dessin = svg('svg', { viewBox: '0 0 100 100', preserveAspectRatio: 'none', class: 'gs-ai__svg',
                              'aria-hidden': 'true', focusable: 'false' });
    var zero = y(0).toFixed(3);
    series.forEach(function (s) {
      var pts = s.points.map(function (p, i) { return x(i).toFixed(3) + ',' + y(valeurDe(p, s.cle)).toFixed(3); });
      if (n === 1) pts = ['0,' + pts[0].split(',')[1], '100,' + pts[0].split(',')[1]];
      if (o.aire) dessin.appendChild(svg('polygon', { points: '0,' + zero + ' ' + pts.join(' ') + ' 100,' + zero, class: 'gs-ai__aire ' + s.classe }));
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
    // Le repère vertical et les points survolés
    var repere = el('span', 'gs-ai__repere');
    repere.hidden = true;
    zone.appendChild(repere);
    var marques = series.map(function (s) {
      var m = el('span', 'gs-ai__point is-survol ' + s.classe);
      m.hidden = true;
      zone.appendChild(m);
      return m;
    });
    zone.addEventListener('gs-graph:survol', function (e) {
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
    survol(zone, n, x, function (i) { return contenuBulle(series, i, o); });
    trace.appendChild(zone);
    cadre.appendChild(trace);
    cadre.appendChild(axeHorizontal(series[0].points, o.etiquette));
    cadre.appendChild(vueTableau(series, o));
    return cadre;
  }

  // Colonnes groupées : une à trois séries de même unité, un groupe par point, séparées
  // de 2 px (couleur du fond) ; bout arrondi du côté de la valeur ; les négatives
  // descendent sous la ligne du zéro. Au-delà d'un mois, des colonnes seraient trop
  // fines pour se lire : les séries passent en courbes.
  function colonnes(series, options) {
    var o = reglages(options);
    series = series.filter(function (s) { return serieValide(s.points); });
    if (!series.length) return vide('Aucune donnée sur la période.');
    if (series[0].points.length > 31) return courbes(series, options);
    var n = series[0].points.length;
    var g = graduations(bornes(series));
    var bas = g[0], haut = g[g.length - 1];
    var cadre = el('div', 'gs-ai__graphique');
    if (series.length > 1) cadre.appendChild(legende(series));
    var trace = el('div', 'gs-ai__trace');
    var zone = el('div', 'gs-ai__zone gs-ai__colonnes gs-ai__colonnes--axe');
    zone.setAttribute('role', 'group');
    zone.setAttribute('aria-label', o.titre);
    trace.appendChild(axeVertical(zone, g, o.formatAxe));
    var zeroPct = (0 - bas) / (haut - bas) * 100;
    var groupes = series[0].points.map(function (p, i) {
      // Une place par série (côte à côte, 2 px entre elles) ; la barre part de la ligne du zéro
      var col = el('span', 'gs-ai__col');
      series.forEach(function (s) {
        var v = valeurDe(s.points[i], s.cle);
        var h = v ? Math.max(Math.abs(v) / (haut - bas) * 100, 1.5) : 0;
        var place = el('span', 'gs-ai__col-place');
        var b = el('span', 'gs-ai__col-barre ' + s.classe + (v < 0 ? ' is-negatif' : ''));
        b.style.height = h + '%';
        b.style.bottom = (v < 0 ? zeroPct - h : zeroPct) + '%';
        place.appendChild(b);
        col.appendChild(place);
      });
      zone.appendChild(col);
      return col;
    });
    function x(i) { return (i + 0.5) / n * 100; }
    zone.addEventListener('gs-graph:survol', function (e) {
      groupes.forEach(function (c, k) { c.classList.toggle('is-actif', k === e.detail); });
    });
    survol(zone, n, x, function (i) { return contenuBulle(series, i, o); }, true);
    trace.appendChild(zone);
    cadre.appendChild(trace);
    cadre.appendChild(axeHorizontal(series[0].points, o.etiquette, true));
    cadre.appendChild(vueTableau(series, o));
    return cadre;
  }

  // Une petite tendance pour une carte : la courbe et sa nappe, sans axe (les chiffres
  // sont sur la carte et dans les graphiques)
  function tendance(points, cle, classe) {
    if (!Array.isArray(points) || points.length < 2) return null;
    var b = bornes([{ points: points, cle: cle }]), n = points.length;
    var etendue = (b.max - b.min) || 1;
    function y(v) { return 96 - (v - b.min) / etendue * 88; }
    var pts = points.map(function (p, i) { return (i / (n - 1) * 100).toFixed(3) + ',' + y(valeurDe(p, cle)).toFixed(3); });
    var cadre = el('div', 'gs-ai__tendance');
    cadre.setAttribute('aria-hidden', 'true');
    var dessin = svg('svg', { viewBox: '0 0 100 100', preserveAspectRatio: 'none', class: 'gs-ai__svg', focusable: 'false' });
    dessin.appendChild(svg('polygon', { points: '0,100 ' + pts.join(' ') + ' 100,100', class: 'gs-ai__aire ' + classe }));
    dessin.appendChild(svg('polyline', { points: pts.join(' '), class: 'gs-ai__ligne ' + classe }));
    cadre.appendChild(dessin);
    var p = el('span', 'gs-ai__point ' + classe);
    p.style.left = '100%';
    p.style.top = y(valeurDe(points[n - 1], cle)) + '%';
    cadre.appendChild(p);
    return cadre;
  }

  // L'anneau d'une fraction reçue (0 à 1) ; null ou absente : la piste seule. Le texte du
  // centre est ajouté par l'appelant.
  function anneau(fraction, classe) {
    var cadre = el('div', 'gs-ai__anneau');
    var f = fraction === null || fraction === undefined ? 0 : Math.max(0, Math.min(1, Number(fraction)));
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

  // Une barre de répartition : des parts POSITIVES d'un même tout (montants reçus), côte à
  // côte, séparées de 2 px ; la légende dit chaque part et sa valeur. Une part négative ne
  // se dessine pas en barre : la liste seule le dit.
  // parts : [{ nom, valeur, classe }]
  function repartition(parts, options) {
    var o = reglages(options);
    var cadre = el('div', 'gs-ai__repartition');
    var positives = parts.filter(function (p) { return Number(p.valeur) > 0; });
    var negatives = parts.some(function (p) { return Number(p.valeur) < 0; });
    if (positives.length && !negatives) {
      var barre = el('div', 'gs-ai__repartition-barre');
      barre.setAttribute('aria-hidden', 'true');
      positives.forEach(function (p) {
        var seg = el('span', 'gs-ai__repartition-part ' + p.classe);
        seg.style.flexGrow = String(Number(p.valeur));
        barre.appendChild(seg);
      });
      cadre.appendChild(barre);
    }
    var l = el('ul', 'gs-ai__repartition-legende');
    parts.forEach(function (p) {
      var li = el('li');
      li.appendChild(el('span', 'gs-ai__pastille ' + p.classe));
      li.appendChild(ecrire(el('span', 'gs-ai__repartition-nom'), p.nom));
      li.appendChild(el('b', null, o.format(p.valeur)));
      l.appendChild(li);
    });
    cadre.appendChild(l);
    return cadre;
  }

  // Le calendrier d'un mois : les jours, du lundi au dimanche ; un jour marqué porte un
  // point (marques : { 'AAAA-MM-JJ': texte de la bulle }) ; aujourd'hui est cerclé. Les
  // flèches passent d'un mois à l'autre ; o.surJour(iso) reçoit le jour choisi.
  var JOURS_SEMAINE = ['lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.', 'dim.'];
  var MOIS = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];
  function calendrierMois(mois, marques, options) {
    options = options || {};
    var cadre = el('div', 'gs-ai__mois');
    var tete = el('div', 'gs-ai__mois-tete');
    var precedent = el('button', 'gs-ai__mois-fleche', '‹');
    var suivant = el('button', 'gs-ai__mois-fleche', '›');
    precedent.type = suivant.type = 'button';
    precedent.setAttribute('aria-label', 'Mois précédent');
    suivant.setAttribute('aria-label', 'Mois suivant');
    var titre = el('strong', 'gs-ai__mois-titre');
    titre.setAttribute('aria-live', 'polite');
    tete.appendChild(precedent);
    tete.appendChild(titre);
    tete.appendChild(suivant);
    cadre.appendChild(tete);
    var grille = el('div', 'gs-ai__mois-grille');
    grille.setAttribute('role', 'group');
    cadre.appendChild(grille);
    var courant = mois;
    function dessiner() {
      var a = Number(courant.slice(0, 4)), m = Number(courant.slice(5, 7));
      ecrire(titre, [MOIS[m - 1], ' ' + a]);
      grille.setAttribute('aria-label', options.titre || '');
      grille.textContent = '';
      JOURS_SEMAINE.forEach(function (j) { grille.appendChild(el('span', 'gs-ai__cal-tete', j)); });
      var premier = new Date(Date.UTC(a, m - 1, 1)).getUTCDay();
      for (var k = 0; k < (premier + 6) % 7; k++) grille.appendChild(el('span', 'gs-ai__cal-vide'));
      var dernier = new Date(Date.UTC(a, m, 0)).getUTCDate();
      for (var d = 1; d <= dernier; d++) {
        var iso = courant + '-' + (d < 10 ? '0' : '') + d;
        var marque = marques && marques[iso];
        var b = el(marque ? 'button' : 'span', 'gs-ai__mois-jour' + (marque ? ' is-marque' : '') + (iso === options.aujourdhui ? ' is-aujourdhui' : ''),
                   String(d));
        if (marque) {
          b.type = 'button';
          b.title = marque;
          b.setAttribute('aria-label', d + ' ' + MOIS[m - 1] + ' : ' + marque);
          (function (jourIso) { b.addEventListener('click', function () { if (options.surJour) options.surJour(jourIso); }); })(iso);
        }
        grille.appendChild(b);
      }
    }
    function decaler(n) {
      var a = Number(courant.slice(0, 4)), m = Number(courant.slice(5, 7)) - 1 + n;
      a += Math.floor(m / 12);
      m = ((m % 12) + 12) % 12 + 1;
      courant = a + '-' + (m < 10 ? '0' : '') + m;
      dessiner();
    }
    precedent.addEventListener('click', function () { decaler(-1); });
    suivant.addEventListener('click', function () { decaler(1); });
    dessiner();
    return cadre;
  }

  // Une frise : des étapes datées, de gauche à droite (de haut en bas sur un téléphone)
  // items : [{ date, titre, detail, classe, surClic }]
  function frise(items, options) {
    options = options || {};
    if (!items.length) return vide(options.vide || 'Rien sur la période.');
    var l = el('ol', 'gs-ai__frise');
    items.forEach(function (it) {
      var li = el('li', 'gs-ai__frise-etape');
      var corps = el(it.surClic ? 'button' : 'div', 'gs-ai__frise-corps');
      if (it.surClic) { corps.type = 'button'; corps.addEventListener('click', it.surClic); }
      corps.appendChild(el('span', 'gs-ai__frise-point ' + (it.classe || 'is-s1')));
      corps.appendChild(el('span', 'gs-ai__frise-date', it.date));
      corps.appendChild(ecrire(el('span', 'gs-ai__frise-titre'), it.titre));
      if (it.detail) corps.appendChild(ecrire(el('span', 'gs-ai__frise-detail'), it.detail));
      li.appendChild(corps);
      l.appendChild(li);
    });
    return l;
  }

  // Un panneau : son titre, ce qu'il montre, son contenu, ses gestes en pied
  function panneau(titre, contenu, o) {
    o = o || {};
    var p = el('article', 'gs-ai__panneau' + (o.classe ? ' ' + o.classe : ''));
    var tete = el('div', 'gs-ai__panneau-tete');
    tete.appendChild(ecrire(el('h3', 'gs-ai__panneau-titre'), titre));
    if (o.sous) tete.appendChild(ecrire(el('p', 'gs-ai__panneau-sous'), o.sous));
    p.appendChild(tete);
    (Array.isArray(contenu) ? contenu : [contenu]).forEach(function (c) { if (c) p.appendChild(c); });
    if (o.gestes && o.gestes.length) {
      var g = el('div', 'gs-ai__gestes');
      o.gestes.forEach(function (b) { if (b) g.appendChild(b); });
      p.appendChild(g);
    }
    return p;
  }

  window.GoshipGraphiques = {
    courbes: courbes,
    colonnes: colonnes,
    tendance: tendance,
    anneau: anneau,
    repartition: repartition,
    calendrierMois: calendrierMois,
    frise: frise,
    panneau: panneau,
    legende: legende,
    jourCourt: jourCourt,
    jourLong: jourLong
  };
})();
