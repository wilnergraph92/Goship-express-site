/* ==========================================================================
   Goship Express — GoShip AI, Phase 4 : l'assistant de l'équipe et la formation
   --------------------------------------------------------------------------
   Un panneau à droite du tableau de bord, ouvert par le bouton de la barre du
   haut. Quatre façons d'aider, sur le module (l'onglet) que l'employé regarde :

   - Demander : une question libre, envoyée à la fonction assistant-equipe
     (API.assistant.demander). Sans fournisseur d'IA, elle répond
     MODEL_UNAVAILABLE, et le panneau le dit tel quel : rien n'est inventé ici.
   - Apprendre : les leçons du module de formation (API.admin.formation.module).
   - Guider : les étapes, une par ligne, avec leur « pourquoi » ; cocher une
     étape ne fait que noter la progression (formation_noter_etape).
   - S'entraîner : un cas pratique et ses questions ; c'est la base qui corrige
     (formation_repondre), les bonnes réponses ne quittent jamais la base.

   L'assistant EXPLIQUE : il n'appuie sur aucun bouton, ne remplit aucun
   formulaire, ne touche ni colis, ni facture, ni paiement. Les modules viennent
   de la base, versions VÉRIFIÉES par l'administration seulement, filtrés par la
   permission de chacun ; la page ne fait que les dessiner. Aucun chiffre n'est
   calculé ici (une note est celle que la base a rendue).

   Le bouton n'apparaît que si le panneau est autorisé sur ce site — en mode
   démonstration, ou si config.js porte assistantEquipe: true (décision écrite à
   part) — et seulement pour un compte de l'équipe (shipments.view, comme la base).
   Ce n'est qu'un masquage : chaque lecture revérifie le compte.

   Les phrases fixes sont chacune un nœud de texte : la langue du tableau de bord
   (tableau-langue.js) les traduit ; le contenu des modules arrive déjà dans la
   langue demandée (ou en français, et le panneau le signale).
   ========================================================================== */
(function () {
  'use strict';

  var API = window.GoshipAPI;
  var CFG = window.GOSHIP_CONFIG || {};
  var panneau = document.querySelector('[data-assistant]');
  var bouton = document.querySelector('[data-action="assistant"]');
  if (!API || !panneau || !bouton || !API.assistant || !API.admin || !API.admin.formation) return;
  if (!(API.mode === 'demo' || CFG.assistantEquipe === true)) return;

  var F = API.admin.formation;
  var corps = panneau.querySelector('[data-assistant-corps]');
  var nomModule = panneau.querySelector('[data-assistant-module]');
  var bandeauDemo = panneau.querySelector('[data-assistant-demo]');
  var formulaire = panneau.querySelector('[data-assistant-form]');
  var zoneMessage = panneau.querySelector('[data-assistant-message]');
  var boutonEnvoyer = panneau.querySelector('[data-assistant-envoyer]');
  var reponses = panneau.querySelector('[data-assistant-reponses]');
  var onglets = Array.prototype.slice.call(panneau.querySelectorAll('[data-assistant-onglet]'));

  var etat = {
    vue: 'apercu',          // l'onglet du tableau de bord (goship:vue)
    onglet: 'demander',     // la façon d'aider
    code: null,             // le module de formation choisi
    catalogue: null,        // la dernière réponse de formation_catalogue
    conversation: null,     // la conversation de l'assistant (rendue par la fonction)
    reponsesEntrainement: {},
    equipe: false,
    jeton: 0                // une lecture plus ancienne que la dernière ne dessine rien
  };

  // Les codes d'erreur que le panneau sait dire (textes dans outils/traductions/tableau.txt)
  var ERREURS = {
    MODEL_UNAVAILABLE: 'Aucun modèle d\'IA n\'est branché pour l\'instant : l\'assistant ne répond pas encore aux questions libres. Utilisez Apprendre, Guider ou S\'entraîner, ou demandez à un gérant ou à l\'administrateur.',
    RATE_LIMITED: 'Trop de questions d\'affilée : réessayez dans un moment.',
    ASSISTANT_DISABLED: 'L\'assistant est éteint par l\'administration.',
    MESSAGE_REQUIRED: 'Écrivez votre question.',
    MESSAGE_TOO_LONG: 'La question est trop longue.',
    'non-autorise': 'Votre rôle ne donne pas accès à cela.',
    NOT_AUTHENTICATED: 'Votre session a expiré : reconnectez-vous.',
    absent: 'La formation n\'est pas installée sur cette base.',
    reseau: 'Connexion impossible : vérifiez le réseau.',
    TRAINING_NOT_FOUND: 'Ce module de formation n\'est plus disponible.',
    ANSWERS_INCOMPLETE: 'Répondez à toutes les questions avant de corriger.',
    TOO_MANY_ATTEMPTS: 'Trente tentatives par jour pour ce module : reprenez demain.',
    DEMO_FORMATION: 'Pas disponible en démonstration.'
  };
  var ERREUR_INCONNUE = 'Une erreur est survenue. Réessayez.';

  function el(balise, classe, texte) {
    var n = document.createElement(balise);
    if (classe) n.className = classe;
    if (texte !== undefined && texte !== null) n.textContent = texte;
    return n;
  }
  // Un texte fait de morceaux : chaque phrase fixe est un nœud à elle (voir l'en-tête)
  function morceaux(noeud, liste) {
    liste.forEach(function (m) {
      if (m === null || m === undefined || m === '') return;
      noeud.appendChild(m.nodeType ? m : document.createTextNode(String(m)));
    });
    return noeud;
  }
  function vider(n) { while (n.firstChild) n.removeChild(n.firstChild); }
  function texteErreur(e) { return ERREURS[e && e.code] || ERREUR_INCONNUE; }
  function messageErreur(e) { return el('p', 'gs-assistant__erreur', texteErreur(e)); }

  // La langue du tableau de bord (tableau-langue.js) : celle des modules demandés
  function langue() {
    var choix = document.querySelector('[data-langue-tableau]');
    var v = choix && choix.value;
    return ['fr', 'en', 'es', 'ht'].indexOf(v) >= 0 ? v : 'fr';
  }

  // Le nom affiché de l'onglet ouvert : celui du menu (déjà traduit par la page)
  function libelleVue(vue) {
    var b = document.querySelector('[data-onglet-vue="' + vue + '"] .gs-td__libelle');
    return b ? b.textContent : vue;
  }

  /* ---- Ouvrir, fermer ------------------------------------------------------ */
  function ouvrir() {
    panneau.hidden = false;
    bouton.setAttribute('aria-expanded', 'true');
    document.documentElement.classList.add('gs-assistant-ouvert');
    afficher();
    var titre = panneau.querySelector('#assistant-titre');
    if (titre) { titre.setAttribute('tabindex', '-1'); titre.focus(); }
  }
  function fermer() {
    panneau.hidden = true;
    bouton.setAttribute('aria-expanded', 'false');
    document.documentElement.classList.remove('gs-assistant-ouvert');
    bouton.focus();
  }
  bouton.addEventListener('click', function () { if (panneau.hidden) ouvrir(); else fermer(); });
  panneau.querySelector('[data-assistant-fermer]').addEventListener('click', fermer);
  panneau.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { e.preventDefault(); fermer(); }
  });

  /* ---- Les quatre façons d'aider -------------------------------------------- */
  function choisirOnglet(nom) {
    etat.onglet = nom;
    onglets.forEach(function (b) {
      var actif = b.getAttribute('data-assistant-onglet') === nom;
      b.setAttribute('aria-selected', String(actif));
      b.tabIndex = actif ? 0 : -1;
    });
    afficher();
  }
  onglets.forEach(function (b, i) {
    b.addEventListener('click', function () { choisirOnglet(b.getAttribute('data-assistant-onglet')); });
    b.addEventListener('keydown', function (e) {
      var pas = e.key === 'ArrowRight' ? 1 : (e.key === 'ArrowLeft' ? -1 : 0);
      if (!pas) return;
      e.preventDefault();
      var suivant = onglets[(i + pas + onglets.length) % onglets.length];
      suivant.focus();
      choisirOnglet(suivant.getAttribute('data-assistant-onglet'));
    });
  });

  function afficher() {
    nomModule.textContent = libelleVue(etat.vue);
    if (panneau.hidden) return;
    var jeton = ++etat.jeton;
    vider(corps);
    if (etat.onglet === 'demander') { afficherDemander(); return; }
    corps.appendChild(el('p', 'gs-assistant__attente', 'Chargement…'));
    F.catalogue(etat.vue, langue()).then(function (cat) {
      if (jeton !== etat.jeton) return;
      etat.catalogue = cat;
      bandeauDemo.hidden = !(cat && cat.demo);
      var modules = (cat && cat.modules) || [];
      // Le module de l'onglet ouvert d'abord (la base les range ainsi), sinon celui qu'on a choisi
      if (!modules.some(function (m) { return m.code === etat.code; })) etat.code = modules.length ? modules[0].code : null;
      vider(corps);
      if (!modules.length) {
        corps.appendChild(el('p', 'gs-assistant__vide', 'Aucun module de formation vérifié pour votre rôle.'));
        return;
      }
      corps.appendChild(choixModule(modules));
      if (!modules.some(function (m) { return m.onglet === etat.vue; })) {
        corps.appendChild(el('p', 'gs-assistant__note', 'Aucun module de formation pour cet onglet : voici les autres.'));
      }
      var zone = el('div', 'gs-assistant__module-corps');
      corps.appendChild(zone);
      afficherModule(zone, jeton);
    }, function (e) {
      if (jeton !== etat.jeton) return;
      vider(corps);
      corps.appendChild(messageErreur(e));
    });
  }

  function afficherDemander() {
    corps.appendChild(morceaux(el('p', 'gs-assistant__intro'), [
      'Posez une question sur ce module : comment faire, pourquoi la base refuse, quelle règle s\'applique.'
    ]));
    corps.appendChild(el('p', 'gs-assistant__note',
      'Si aucune fiche vérifiée ne couvre votre question, l\'assistant vous le dira : demandez alors à un gérant ou à l\'administrateur.'));
  }

  function choixModule(modules) {
    var bloc = el('label', 'gs-assistant__choix');
    bloc.appendChild(el('span', null, 'Module de formation'));
    var select = el('select');
    select.setAttribute('data-assistant-choix-module', '');
    modules.forEach(function (m) {
      var o = el('option', null, m.titre);
      o.value = m.code;
      o.selected = m.code === etat.code;
      select.appendChild(o);
    });
    select.addEventListener('change', function () {
      etat.code = select.value;
      etat.reponsesEntrainement = {};
      afficher();
    });
    bloc.appendChild(select);
    return bloc;
  }

  // Où en est l'employé : ce que la base a rendu (formation_etat), rien de calculé ici
  function progression(et) {
    var p = el('p', 'gs-assistant__progression');
    if (!et) return p;
    morceaux(p, ['Étapes :', ' ', String((et.etapes_faites || []).length), ' / ', String(et.etapes_total)]);
    if (et.meilleur_score !== null && et.meilleur_score !== undefined) {
      morceaux(p, [' · ', 'Meilleure note :', ' ', String(et.meilleur_score), ' %']);
    }
    if (et.reussie) morceaux(p, [' · ', el('strong', null, 'Réussi')]);
    return p;
  }

  function afficherModule(zone, jeton) {
    if (!etat.code) return;
    zone.appendChild(el('p', 'gs-assistant__attente', 'Chargement…'));
    F.module(etat.code, langue()).then(function (m) {
      if (jeton !== etat.jeton) return;
      vider(zone);
      zone.appendChild(el('h3', 'gs-assistant__module-titre', m.titre));
      if (m.resume) zone.appendChild(el('p', 'gs-assistant__resume', m.resume));
      if (m.langue_de_repli) zone.appendChild(el('p', 'gs-assistant__note', 'Contenu en français : pas encore traduit.'));
      var prog = progression(m.etat);
      prog.setAttribute('data-assistant-progression', '');
      zone.appendChild(prog);
      if (etat.onglet === 'apprendre') afficherLecons(zone, m);
      if (etat.onglet === 'guider') afficherEtapes(zone, m, prog);
      if (etat.onglet === 'entrainer') afficherEntrainement(zone, m, prog);
      var source = morceaux(el('p', 'gs-assistant__source'), ['Source :', ' ', m.source || '']);
      if (m.verifie_le) morceaux(source, [' · ', 'vérifié le', ' ', API.outils.date(m.verifie_le)]);
      zone.appendChild(source);
    }, function (e) {
      if (jeton !== etat.jeton) return;
      vider(zone);
      zone.appendChild(messageErreur(e));
    });
  }

  function afficherLecons(zone, m) {
    (m.contenu.lecons || []).forEach(function (l) {
      var s = el('section', 'gs-assistant__lecon');
      s.appendChild(el('h4', null, l.titre));
      s.appendChild(el('p', null, l.texte));
      zone.appendChild(s);
    });
  }

  function afficherEtapes(zone, m, prog) {
    var faites = (m.etat && m.etat.etapes_faites) || [];
    var liste = el('ol', 'gs-assistant__etapes');
    (m.contenu.etapes || []).forEach(function (e, i) {
      var n = i + 1;
      var li = el('li', 'gs-assistant__etape');
      var etiquette = el('label');
      var coche = el('input');
      coche.type = 'checkbox';
      coche.checked = faites.indexOf(n) >= 0;
      coche.setAttribute('data-assistant-etape', String(n));
      coche.addEventListener('change', function () {
        coche.disabled = true;
        F.noterEtape(m.code, n, coche.checked, langue()).then(function (et) {
          coche.disabled = false;
          var nouvelle = progression(et);
          nouvelle.setAttribute('data-assistant-progression', '');
          prog.parentNode.replaceChild(nouvelle, prog);
          prog = nouvelle;
        }, function (err) {
          coche.disabled = false;
          coche.checked = !coche.checked;
          li.appendChild(messageErreur(err));
        });
      });
      etiquette.appendChild(coche);
      etiquette.appendChild(el('span', null, e.texte));
      li.appendChild(etiquette);
      if (e.pourquoi) li.appendChild(morceaux(el('p', 'gs-assistant__pourquoi'), [el('strong', null, 'Pourquoi :'), ' ', e.pourquoi]));
      liste.appendChild(li);
    });
    zone.appendChild(liste);
  }

  function afficherEntrainement(zone, m, prog) {
    var sc = m.contenu.scenario;
    if (sc) {
      var cas = el('section', 'gs-assistant__cas');
      cas.appendChild(el('h4', null, sc.titre));
      cas.appendChild(el('p', null, sc.texte));
      zone.appendChild(cas);
    }
    var form = el('form', 'gs-assistant__quiz');
    form.noValidate = true;
    form.setAttribute('data-assistant-quiz', '');
    var choisies = etat.reponsesEntrainement[m.code] = etat.reponsesEntrainement[m.code] || {};
    (m.contenu.questions || []).forEach(function (q) {
      var f = el('fieldset', 'gs-assistant__q');
      f.setAttribute('data-assistant-question', q.id);
      f.appendChild(el('legend', null, q.question));
      q.choix.forEach(function (c, i) {
        var l = el('label');
        var r = el('input');
        r.type = 'radio';
        r.name = 'q-' + q.id;
        r.value = String(i);
        r.checked = choisies[q.id] === i;
        r.addEventListener('change', function () { choisies[q.id] = i; });
        l.appendChild(r);
        l.appendChild(el('span', null, c));
        f.appendChild(l);
      });
      form.appendChild(f);
    });
    var pied = el('div', 'gs-assistant__quiz-pied');
    var corriger = el('button', 'gs-bouton gs-bouton--plein gs-bouton--petit', 'Corriger');
    corriger.type = 'submit';
    pied.appendChild(corriger);
    form.appendChild(pied);
    var resultat = el('div', 'gs-assistant__resultat');
    resultat.setAttribute('aria-live', 'polite');
    form.appendChild(resultat);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      corriger.disabled = true;
      vider(resultat);
      F.repondre(m.code, choisies, langue()).then(function (r) {
        corriger.disabled = false;
        var tete = morceaux(el('p', r.reussie ? 'gs-assistant__reussi' : 'gs-assistant__echoue'), [
          'Note :', ' ', String(r.score), ' % (', String(r.bonnes), ' / ', String(r.total), ')', ' · ',
          r.reussie ? 'Réussi' : 'Pas encore : relisez les explications et recommencez.'
        ]);
        resultat.appendChild(tete);
        (r.corrections || []).forEach(function (c) {
          var f = form.querySelector('[data-assistant-question="' + c.id + '"]');
          if (!f) return;
          f.classList.remove('gs-assistant__q--juste', 'gs-assistant__q--faux');
          f.classList.add(c.juste ? 'gs-assistant__q--juste' : 'gs-assistant__q--faux');
          var ancienne = f.querySelector('.gs-assistant__explication');
          if (ancienne) ancienne.remove();
          f.appendChild(morceaux(el('p', 'gs-assistant__explication'), [
            el('strong', null, c.juste ? 'Juste.' : 'Faux.'), ' ', c.explication || ''
          ]));
        });
        var nouvelle = progression(r.etat);
        nouvelle.setAttribute('data-assistant-progression', '');
        prog.parentNode.replaceChild(nouvelle, prog);
        prog = nouvelle;
      }, function (err) {
        corriger.disabled = false;
        resultat.appendChild(messageErreur(err));
      });
    });
    zone.appendChild(form);
  }

  /* ---- La question libre ------------------------------------------------------ */
  function cle() {
    return 'k' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  }
  formulaire.addEventListener('submit', function (e) {
    e.preventDefault();
    var texte = zoneMessage.value.trim();
    if (!texte) { zoneMessage.focus(); return; }
    var bulle = el('div', 'gs-assistant__bulle gs-assistant__bulle--moi', texte);
    bulle.setAttribute('translate', 'no');
    reponses.appendChild(bulle);
    var attente = el('p', 'gs-assistant__attente', 'L\'assistant réfléchit…');
    reponses.appendChild(attente);
    boutonEnvoyer.disabled = true;
    API.assistant.demander({
      message: texte, conversation: etat.conversation, langue: langue(),
      module: /^[a-z][a-z0-9_-]{0,39}$/.test(etat.vue) ? etat.vue : null, cle: cle(),
      mode: etat.onglet === 'demander' ? null : etat.onglet
    }).then(function (r) {
      boutonEnvoyer.disabled = false;
      attente.remove();
      zoneMessage.value = '';
      if (r.conversation) etat.conversation = r.conversation;
      var rep = el('div', 'gs-assistant__bulle', r.reponse || '');
      rep.setAttribute('translate', 'no');
      reponses.appendChild(rep);
      if (r.sources && r.sources.length) {
        var s = el('ul', 'gs-assistant__sources');
        r.sources.forEach(function (f) { s.appendChild(el('li', null, f.titre + (f.verifie_le ? ' · ' + API.outils.date(f.verifie_le) : ''))); });
        reponses.appendChild(morceaux(el('div', 'gs-assistant__source'), [el('span', null, 'Fiches utilisées :'), s]));
      }
    }, function (err) {
      boutonEnvoyer.disabled = false;
      attente.remove();
      reponses.appendChild(messageErreur(err));
    });
  });

  /* ---- L'onglet ouvert et le compte ------------------------------------------- */
  window.addEventListener('goship:vue', function (ev) {
    var vue = String(ev.detail || 'apercu');
    if (vue !== etat.vue) { etat.code = null; etat.reponsesEntrainement = {}; }
    etat.vue = vue;
    if (!etat.equipe) verifierEquipe();
    afficher();
  });
  var choixLangue = document.querySelector('[data-langue-tableau]');
  if (choixLangue) choixLangue.addEventListener('change', function () { afficher(); });

  // Le bouton ne se montre qu'à un compte de l'équipe (la base revérifie chaque lecture)
  function verifierEquipe() {
    API.permissions().then(function (p) {
      etat.equipe = !!(p && p.equipe && (p.permissions || []).indexOf('shipments.view') >= 0);
      bouton.hidden = !etat.equipe;
      if (!etat.equipe && !panneau.hidden) fermer();
    }, function () {
      etat.equipe = false;
      bouton.hidden = true;
    });
  }
})();
