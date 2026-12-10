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

  // Un petit graphique de la série par jour : [{ jour, <cle> }]. Barres, sans axe :
  // il montre une forme, les chiffres sont sur la carte (et dans l'infobulle).
  var SVG = 'http://www.w3.org/2000/svg';
  function svg(balise, attributs) {
    var n = document.createElementNS(SVG, balise);
    Object.keys(attributs || {}).forEach(function (k) { n.setAttribute(k, attributs[k]); });
    return n;
  }
  function graphe(serie, cle) {
    if (!Array.isArray(serie) || serie.length < 2) return null;
    var L = 240, H = 44, max = 0;
    serie.forEach(function (p) { max = Math.max(max, Number(p[cle]) || 0); });
    var dessin = svg('svg', { viewBox: '0 0 ' + L + ' ' + H, preserveAspectRatio: 'none', class: 'gs-ai__graphe',
                              role: 'img', 'aria-hidden': 'true', focusable: 'false' });
    var pas = L / serie.length;
    serie.forEach(function (p, i) {
      var v = Number(p[cle]) || 0;
      var h = max ? Math.max(v ? 2 : 0, v / max * (H - 2)) : 0;
      var r = svg('rect', { x: (i * pas + pas * 0.15).toFixed(2), y: (H - h).toFixed(2),
                            width: Math.max(pas * 0.7, 0.6).toFixed(2), height: h.toFixed(2), class: 'gs-ai__colonne' });
      var t = svg('title');
      t.textContent = jour(p.jour) + ' : ' + nombre(v);
      r.appendChild(t);
      dessin.appendChild(r);
    });
    dessin.appendChild(svg('line', { x1: 0, x2: L, y1: H - 0.5, y2: H - 0.5, class: 'gs-ai__axe' }));
    return dessin;
  }

  // Une carte. m est :
  //  - une mesure de la base ({ valeur, precedente, variation, source, mis_a_jour_le, fiabilite, suivi }) ;
  //  - une donnée non suivie ({ suivi: false, raison, source }) ;
  //  - un taux ({ valeur, masque }) avec o.taux ;
  //  - un nombre simple, avec o.source.
  // o : { taux, source, fiabilite, serie, cle, note, alerte }
  function carte(titre, m, o) {
    o = o || {};
    var c = el('article', 'gs-ai__carte' + (o.alerte ? ' is-alerte' : ''));
    c.appendChild(ecrire(el('h3', 'gs-ai__titre'), titre));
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
    c.appendChild(valeur);
    if (!suivi && mesure.raison) c.appendChild(ecrire(el('p', 'gs-ai__raison'), [mesure.raison]));
    if (suivi && o.taux && mesure.masque) c.appendChild(note(['Moins de 5 comptes : le taux n’est pas montré.']));
    if (suivi && 'variation' in mesure) {
      var v = el('p', 'gs-ai__variation');
      if (mesure.variation === null || mesure.variation === undefined) {
        ecrire(v, ['—', ' ', 'contre la période précédente', ' (', nombre(mesure.precedente), ')']);
      } else {
        v.classList.add(mesure.variation > 0 ? 'is-hausse' : mesure.variation < 0 ? 'is-baisse' : 'is-stable');
        ecrire(v, [pourcent(mesure.variation, true), ' ', 'contre la période précédente', ' (', nombre(mesure.precedente), ')']);
      }
      c.appendChild(v);
    }
    var g = suivi && o.serie ? graphe(o.serie, o.cle || 'valeur') : null;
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
  function tableau(colonnes, lignes) {
    var cadre = el('div', 'gs-tableau-cadre');
    var t = el('table', 'gs-tableau gs-ai__tableau');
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
    synthese: function (f) {
      return Promise.all([AI.synthese(f), AI.alertes()]).then(function (r) {
        var s = r[0] || {}, a = r[1] || {};
        var frag = document.createDocumentFragment();
        var b = bloc(['Vue d\'ensemble']);
        var g = grille();
        g.appendChild(carte(['Premières ouvertures de l’app'], s.installations_app,
          { note: ['Vues par GoShip : ce ne sont pas les installations des stores.'] }));
        g.appendChild(carte(['Actifs dans l’app (30 jours)'], s.mau,
          { note: s.mau ? null : ['Voir la rubrique Activité.'] }));
        // Les deux comptes de clients sont de simples nombres : ils partagent la fiabilité
        // des événements de l'application, portée par la mesure « mau ».
        var fiabApp = (s.mau && s.mau.fiabilite) || 'quart_heure';
        g.appendChild(carte(['Clients actifs dans l’app'], s.actifs_dans_l_app === undefined || s.actifs_dans_l_app === null
          ? { suivi: false, source: 'app' } : s.actifs_dans_l_app, { source: 'app', fiabilite: fiabApp, note: ['Activité dans les 30 derniers jours.'] }));
        g.appendChild(carte(['Clients inactifs'], s.inactifs === undefined || s.inactifs === null
          ? { suivi: false, source: 'app' } : s.inactifs, { source: 'app', fiabilite: fiabApp, note: ['Aucune activité depuis 30 jours.'] }));
        g.appendChild(carte(['Inscriptions'], s.inscriptions));
        g.appendChild(carte(['Commandes'], s.commandes));
        g.appendChild(carte(['Pré-alertes'], s.prealertes));
        g.appendChild(carte(['Conversion inscription → commande'], s.conversion_inscription_commande,
          { taux: true, source: 'goship', fiabilite: 'temps_reel', note: ['Clients inscrits sur la période qui ont au moins une commande.'] }));
        b.appendChild(g);
        b.appendChild(storesCarte(s.installations));
        frag.appendChild(b);
        frag.appendChild(blocAlertes(a, s.alertes_non_vues));
        return frag;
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
        g.appendChild(carte(['Actifs le dernier jour'], r.dau, { serie: r.par_jour, cle: 'actifs' }));
        g.appendChild(carte(['Actifs sur 7 jours'], r.wau));
        g.appendChild(carte(['Actifs sur 30 jours'], r.mau));
        g.appendChild(carte(['Installations ouvertes'], r.ont_ouvert, { serie: r.par_jour, cle: 'ouvertures' }));
        g.appendChild(carte(['Sessions'], r.sessions));
        g.appendChild(carte(['Clients actifs dans l’app'], r.actifs_dans_l_app,
          { source: 'app', fiabilite: r.fiabilite, note: ['Activité dans les 30 jours qui finissent la période.'] }));
        g.appendChild(carte(['Clients inactifs'], r.inactifs,
          { source: 'app', fiabilite: r.fiabilite, note: ['Déjà vus dans l’app, sans activité depuis 30 jours.'] }));
        g.appendChild(carte(['Clients jamais vus dans l’app'], r.jamais_vus,
          { source: 'app', fiabilite: r.fiabilite }));
        b.appendChild(g);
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
        g.appendChild(carte(['Inscriptions'], r.inscriptions, { serie: r.par_jour }));
        g.appendChild(carte(['Comptes supprimés'], r.supprimes));
        g.appendChild(carte(['Clients inscrits (cumul)'], r.cumul, { source: 'goship', fiabilite: 'temps_reel' }));
        g.appendChild(carte(['Profils incomplets'], r.incomplets,
          { source: 'goship', fiabilite: 'temps_reel', note: ['Nom, téléphone, pays ou ville manquant : pas de pré-alerte possible.'] }));
        b.appendChild(g);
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
        g.appendChild(carte(['Commandes'], r.commandes, { serie: r.par_jour }));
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
        g.appendChild(carte(['Pré-alertes'], r.prealertes, { serie: r.par_jour }));
        g.appendChild(carte(['Clients avec une pré-alerte'], r.clients_avec_prealerte, { source: 'goship', fiabilite: 'temps_reel' }));
        g.appendChild(carte(['Devenues des colis'], r.devenues_colis, { source: 'goship', fiabilite: 'temps_reel' }));
        g.appendChild(carte(['Créées dans l’app puis supprimées'], r.creees_dans_l_app_puis_supprimees,
          { source: 'app', fiabilite: 'quart_heure' }));
        b.appendChild(g);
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
        var etapes = [['Première ouverture', a.premiere_ouverture], ['Début d’inscription', a.debut_inscription],
                      ['Inscription', a.inscription], ['Première pré-alerte', a.premiere_prealerte],
                      ['Première commande', a.premiere_commande]];
        var max = 0;
        etapes.forEach(function (e) { max = Math.max(max, Number(e[1]) || 0); });
        var liste = el('ol', 'gs-ai__funnel');
        etapes.forEach(function (e) {
          var li = el('li');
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
        b.appendChild(liste);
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

  // Les familles des stores (installations, désinstallations…) : nom natif, jamais additionnées
  function storesCarte(familles) {
    var s = el('div', 'gs-ai__stores');
    s.appendChild(ecrire(el('h3', 'gs-ai__sous-titre'), ['Chiffres des stores']));
    if (!familles || !familles.length) {
      var g = grille();
      g.appendChild(carte(['Installations des stores'], { suivi: false, source: 'google_play',
        raison: 'Aucune métrique des stores n’est encore rattachée à une famille (installations, désinstallations…) : rien n’est additionné sans elle.' }));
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
