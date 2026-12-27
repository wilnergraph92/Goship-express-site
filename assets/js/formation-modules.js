/* ==========================================================================
   Goship Express — les modules de formation (onglet « Fiches de l'assistant »)
   --------------------------------------------------------------------------
   L'assistant de l'équipe (assistant.js) ne sert, dans Apprendre, Guider et
   S'entraîner, que des modules VÉRIFIÉS (outils/goship-ai/sql/goship-ai-formation.sql).
   Les modules s'écrivent dans le dépôt (docs/goship-ai/formation/) ; l'atelier
   outils/goship-ai/formation.py en publie le lot avec le site, dans
   assets/js/formation-lot.js (window.GoshipFormationLot : un script et non un
   .json, que le .htaccess du site refuse). Cette section, décidée par le propriétaire le
   26/12/2026, sert à trois gestes, et à rien d'autre :
     - « Importer les modules » : lit ce lot et le transmet tel quel à
       formation_importer ; chaque module devient une version BROUILLON (un module
       identique à sa dernière version n'est pas recréé : la base répond « déjà ») ;
     - la liste des brouillons vient de formation_a_valider, contenu ENTIER, bonnes
       réponses comprises, pour qu'on lise ce qu'on approuve ;
     - « Approuver » appelle formation_approuver (la version est servie, l'ancienne
       version vérifiée du même module est retirée), « Refuser » formation_retirer.
   Elle ne décide de rien : la base vérifie le droit (settings.manage, et l'équipe),
   le motif (5 caractères au moins), la forme du lot et la transition, et journalise
   (formation.import, .approbation, .retrait). Un refus de la base est affiché tel
   qu'elle le dit. Le motif est demandé ici pour éviter un aller-retour, jamais pour
   remplacer son contrôle. Rien n'y touche un colis, une facture ni un paiement.
   La copie démo ne simule pas cette gouvernance (api.js, DEMO_FORMATION) : la
   section le dit. L'onglet n'est montré qu'avec settings.manage (simple masquage).
   ========================================================================== */
(function () {
  'use strict';

  var API = window.GoshipAPI;
  var vue = document.querySelector('[data-vue="connaissances"]');
  var zone = vue && vue.querySelector('[data-formation-gouvernance]');
  var F = API && API.admin && API.admin.formation;
  if (!zone || !F) return;
  var O = API.outils;
  // Le lot publié avec le site (outils/goship-ai/formation.py demo l'écrit ; formation.py verifier,
  // en CI, refuse qu'il diffère des modules du dépôt). Chargé à la demande seulement, et relu à
  // chaque import (sans cache) : un site remis en ligne entre-temps donne le lot du jour.
  var LOT = 'assets/js/formation-lot.js';

  function $(sel, scope) { return (scope || document).querySelector(sel); }
  function el(balise, classe, texte) {
    var n = document.createElement(balise);
    if (classe) n.className = classe;
    if (texte !== undefined && texte !== null) n.textContent = texte;
    return n;
  }

  // Les mots de la base, dits en clair. La logique ne lit jamais ces textes (ils sont traduits
  // à l'écran par tableau-langue.js) : elle lit les codes.
  // Une ligne par onglet du tableau de bord (le nom de sa vue) et par permission qu'un module
  // demande : un module d'un onglet ou d'une permission absents d'ici montrerait son code.
  var ONGLETS = { apercu: 'Vue générale', colis: 'Colis', scanner: 'Scanner', prealertes: 'Pré-alertes',
                  suivi: 'Suivi transporteurs', clients: 'Clients', factures: 'Factures',
                  comptabilite: 'Comptabilité', analytics: 'Analytics', rapports: 'Rapport',
                  programmes: 'Programmes', equipe: 'Équipe', connaissances: 'Fiches de l\'assistant' };
  var POUR_QUI = { 'shipments.view': 'Toute l’équipe', 'shipments.create': 'Qui enregistre les colis',
                   'shipments.change_status': 'Qui met à jour les statuts', 'shipments.edit': 'Qui modifie les colis',
                   'shipments.scan': 'Qui travaille au poste de scan', 'tracking.view': 'Qui suit les transporteurs',
                   'clients.view': 'Qui consulte les clients', 'invoices.create': 'Qui crée les factures',
                   'invoices.edit': 'Qui corrige les factures', 'payments.create': 'Qui encaisse les paiements',
                   'reports.view': 'Qui lit les rapports', 'accounting.view': 'Qui consulte la comptabilité',
                   'programs.view': 'Qui suit les programmes', 'users.view': 'Qui voit l’équipe',
                   'settings.manage': 'L’administration' };

  // Les refus de la base : elle joint sa phrase (prioritaire) ; ces textes servent au mode
  // démonstration et en dernier recours
  var REFUS = {
    REASON_REQUIRED: 'Motif obligatoire (5 caractères au moins).',
    INVALID_TRANSITION: 'Ce module n’est plus en brouillon : actualisez la liste.',
    TRAINING_NOT_FOUND: 'Ce module n’existe plus : actualisez la liste.',
    INVALID_TRAINING: 'Le fichier des modules n’a pas la forme attendue : rien n’a été importé.',
    DEMO_FORMATION: 'Pas disponible en démonstration : les modules s’importent et s’approuvent sur la vraie base.',
    'non-autorise': 'Votre rôle ne permet pas de gérer les modules de formation.',
    reseau: 'Connexion impossible : vérifiez le réseau, puis réessayez.'
  };
  function messageRefus(err) {
    if (err && err.code === 'DEMO_FORMATION') return REFUS.DEMO_FORMATION;
    if (err && err.detail) return err.detail;
    return REFUS[err && err.code] || 'L’opération n’a pas abouti. Réessayez.';
  }
  function messageLecture(err) {
    if (err && err.code === 'absent') return 'La formation de l’assistant n’est pas installée sur cette base.';
    if (err && err.code === 'DEMO_FORMATION') return REFUS.DEMO_FORMATION;
    if (err && err.code === 'reseau') return REFUS.reseau;
    if (err && err.detail) return err.detail;
    if (err && err.code === 'non-autorise') return REFUS['non-autorise'];
    return 'Les modules de formation n’ont pas pu être lus.';
  }
  function annoncer(message, erreur) {
    document.dispatchEvent(new CustomEvent('goship:toast', { detail: { message: message, erreur: !!erreur } }));
  }
  function date(iso) { return iso && O.date ? O.date(iso) : (iso ? String(iso).slice(0, 10) : '—'); }
  function attendre(bouton, texte) {
    if (texte) { bouton.setAttribute('data-texte', bouton.textContent); bouton.textContent = texte; bouton.disabled = true; }
    else { bouton.textContent = bouton.getAttribute('data-texte') || bouton.textContent; bouton.disabled = false; }
  }

  /* ---- La liste des brouillons ------------------------------------------- */
  var corps = $('[data-lignes="formation-brouillons"]', zone);
  var zoneVide = $('[data-vide="formation"]', zone);
  var zoneTableau = $('[data-formation-zone]', zone);
  var ligneEtat = $('[data-formation-etat]', zone);
  var boutonImporter = $('[data-formation-importer]', zone);
  var requete = 0;

  function ligne(v) {
    var tr = document.createElement('tr');
    tr.setAttribute('data-formation-id', String(v.id));
    var td = el('td');
    td.setAttribute('data-libelle', 'Module');
    td.appendChild(el('strong', null, v.titre));
    td.appendChild(el('span', 'gs-connaissance__id', v.code + ' · v' + v.version));
    tr.appendChild(td);
    [['Onglet', ONGLETS[v.onglet] || v.onglet],
     ['Pour qui', POUR_QUI[v.permission] || v.permission],
     ['Importé le', date(v.importe_le)]].forEach(function (c) {
      var cellule = el('td', null, c[1]);
      cellule.setAttribute('data-libelle', c[0]);
      tr.appendChild(cellule);
    });
    var tdEtat = el('td');
    tdEtat.setAttribute('data-libelle', 'État');
    tdEtat.appendChild(el('span', 'gs-badge gs-badge--distribution', 'En attente'));
    tr.appendChild(tdEtat);
    // La fiche d'une ligne s'ouvre au clic ou à Entrée, comme partout ailleurs (admin.js
    // ouvre sa fiche générique sur les lignes sans gestionnaire ; celle-ci a le sien)
    tr.tabIndex = 0;
    tr.setAttribute('data-ligne-propre', '');
    tr.addEventListener('click', function () { ouvrir(v); });
    tr.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); ouvrir(v); }
    });
    return tr;
  }

  // Les modules servis : ceux que le catalogue rend à la personne connectée (l'administration a
  // toutes les permissions, donc tous les modules vérifiés). Une lecture qui échoue n'efface rien.
  function afficherEtat(servis, enAttente) {
    var morceaux = [];
    if (servis !== null) morceaux.push(servis + ' module(s) servis à l’équipe');
    morceaux.push(enAttente + ' en attente de votre décision');
    ligneEtat.textContent = morceaux.join(' · ');
  }

  function charger() {
    var n = ++requete;
    zoneVide.hidden = true;
    ligneEtat.textContent = '';
    var catalogue = F.catalogue(null, 'fr').then(function (r) {
      return (r && r.modules) ? r.modules.length : null;
    }, function () { return null; });
    F.aValider().then(function (liste) {
      if (n !== requete) return;
      var versions = Array.isArray(liste) ? liste : [];
      boutonImporter.disabled = false;
      corps.textContent = '';
      versions.forEach(function (v) { corps.appendChild(ligne(v)); });
      zoneTableau.hidden = !versions.length;
      if (!versions.length) {
        zoneVide.textContent = 'Aucun module n’attend votre décision.';
        zoneVide.hidden = false;
      }
      catalogue.then(function (servis) { if (n === requete) afficherEtat(servis, versions.length); });
    }).catch(function (err) {
      if (n !== requete) return;
      corps.textContent = '';
      zoneTableau.hidden = true;
      zoneVide.textContent = messageLecture(err);
      zoneVide.hidden = false;
      // Sans la formation, ou en démonstration, importer n'aboutirait pas
      boutonImporter.disabled = !!(err && (err.code === 'absent' || err.code === 'DEMO_FORMATION'));
    });
  }

  /* ---- Un module : le lire en entier, l'approuver, le refuser -------------- */
  // Les fenêtres ne se ferment que sur demande (admin.js, bloc des dialogues) ;
  // d.close() appelé ici ferme sans question.
  var dlg = document.querySelector('[data-dialogue="formation-module"]');
  var form = dlg && $('form[data-form="formation-module"]', dlg);
  var enCours = null;

  function erreurDe(f, texte) {
    var n = $('[data-form-erreur]', f);
    n.textContent = texte || '';
    n.hidden = !texte;
  }

  // Un libellé et sa valeur dans deux nœuds : le premier se traduit, la valeur (le contenu du
  // module, en français) reste telle quelle
  function paire(classe, libelle, valeur) {
    var p = el('p', classe);
    p.appendChild(el('strong', null, libelle));
    p.appendChild(document.createTextNode(' ' + valeur));
    return p;
  }

  // Le contenu tel que l'équipe le verra : leçons (Apprendre), étapes et leur raison (Guider),
  // le cas et les questions avec la bonne réponse et l'explication (S'entraîner)
  function contenu(v) {
    var c = v.contenu || {}, racine = document.createDocumentFragment();
    racine.appendChild(el('h3', null, 'Résumé'));
    racine.appendChild(el('p', null, v.resume));
    if ((c.lecons || []).length) {
      racine.appendChild(el('h3', null, 'Leçons'));
      c.lecons.forEach(function (l) {
        racine.appendChild(el('h4', null, l.titre));
        racine.appendChild(el('p', null, l.texte));
      });
    }
    if ((c.etapes || []).length) {
      racine.appendChild(el('h3', null, 'Étapes guidées'));
      var ol = el('ol');
      c.etapes.forEach(function (e) {
        var li = el('li');
        li.appendChild(el('p', null, e.texte));
        if (e.pourquoi) li.appendChild(paire('gs-formation-gouv__note', 'Pourquoi :', e.pourquoi));
        ol.appendChild(li);
      });
      racine.appendChild(ol);
    }
    if (c.scenario) {
      racine.appendChild(el('h3', null, 'Cas pratique'));
      racine.appendChild(el('h4', null, c.scenario.titre));
      racine.appendChild(el('p', null, c.scenario.texte));
    }
    if ((c.questions || []).length) {
      racine.appendChild(el('h3', null, 'Questions'));
      var oq = el('ol');
      c.questions.forEach(function (q) {
        var li = el('li');
        li.appendChild(el('p', 'gs-formation-gouv__question', q.question));
        var choix = el('ul', 'gs-formation-gouv__choix');
        (q.choix || []).forEach(function (texte, i) {
          var item = el('li', i === q.bonne ? 'gs-formation-gouv__bonne' : null, texte);
          if (i === q.bonne) {
            item.setAttribute('data-bonne', '');
            item.appendChild(document.createTextNode(' '));
            item.appendChild(el('span', 'gs-badge gs-badge--livre', 'Bonne réponse'));
          }
          choix.appendChild(item);
        });
        li.appendChild(choix);
        if (q.explication) li.appendChild(paire('gs-formation-gouv__note', 'Explication :', q.explication));
        oq.appendChild(li);
      });
      racine.appendChild(oq);
    }
    return racine;
  }

  function ouvrir(v) {
    if (!dlg) return;
    enCours = v;
    form.reset();
    erreurDe(form, '');
    $('[data-formation-titre]', dlg).textContent = v.titre;
    $('[data-formation-resume]', dlg).textContent = [v.code, 'v' + v.version, ONGLETS[v.onglet] || v.onglet,
      POUR_QUI[v.permission] || v.permission, 'Seuil de réussite : ' + v.seuil + ' %'].join(' · ');
    var zoneContenu = $('[data-formation-contenu]', dlg);
    zoneContenu.textContent = '';
    zoneContenu.appendChild(contenu(v));
    zoneContenu.scrollTop = 0;
    var zoneSource = $('[data-formation-source]', dlg);
    zoneSource.textContent = '';
    if (v.source) {
      zoneSource.appendChild(el('strong', null, 'Source :'));
      zoneSource.appendChild(document.createTextNode(' ' + v.source));
    }
    $('[data-envoyer]', form).disabled = false;
    $('[data-formation-refuser]', form).disabled = false;
    dlg.showModal();
  }

  function decider(approuver) {
    if (!enCours) return;
    var v = enCours, motif = form.elements.motif.value.trim();
    // La base exige un motif pour approuver comme pour refuser (formation_motif)
    if (motif.length < 5) { erreurDe(form, REFUS.REASON_REQUIRED); form.elements.motif.focus(); return; }
    erreurDe(form, '');
    var bouton = approuver ? $('[data-envoyer]', form) : $('[data-formation-refuser]', form);
    attendre(bouton, approuver ? 'Approbation…' : 'Refus…');
    (approuver ? F.approuver(v.id, motif) : F.retirer(v.id, motif)).then(function () {
      attendre(bouton);
      dlg.close();
      annoncer(approuver ? 'Module approuvé : l’équipe le voit dans l’assistant.' : 'Module refusé : il ne sera pas servi.');
      charger();
    }).catch(function (err) {
      attendre(bouton);
      erreurDe(form, messageRefus(err));
    });
  }

  if (form) {
    form.addEventListener('input', function () { erreurDe(form, ''); });
    form.addEventListener('submit', function (e) { e.preventDefault(); decider(true); });
    $('[data-formation-refuser]', form).addEventListener('click', function () { decider(false); });
  }

  /* ---- Importer le lot publié ---------------------------------------------- */
  var dlgImport = document.querySelector('[data-dialogue="formation-import"]');
  var formImport = dlgImport && $('form[data-form="formation-import"]', dlgImport);
  var lotEnCours = null;

  // Le lot est lu tel qu'il est publié : la base vérifie chaque module (clés, permission, forme
  // du contenu) ; ici, seulement de quoi montrer la liste avant l'envoi
  function lireLot() {
    return new Promise(function (ok, ko) {
      var ancien = document.querySelector('script[data-formation-lot]');
      if (ancien) ancien.parentNode.removeChild(ancien);
      try { delete window.GoshipFormationLot; } catch (e) { window.GoshipFormationLot = undefined; }
      var s = document.createElement('script');
      s.src = LOT + '?t=' + Date.now();
      s.setAttribute('data-formation-lot', '');
      s.onload = function () {
        var lot = window.GoshipFormationLot;
        if (!lot || !Array.isArray(lot.modules) || !lot.modules.length) { ko({ code: 'lot' }); return; }
        ok(lot);
      };
      s.onerror = function () { ko({ code: 'lot' }); };
      document.head.appendChild(s);
    });
  }

  function preparerImport() {
    if (!dlgImport) return;
    attendre(boutonImporter, 'Lecture…');
    lireLot().then(function (lot) {
      attendre(boutonImporter);
      lotEnCours = lot;
      var liste = $('[data-formation-import-liste]', dlgImport);
      liste.textContent = '';
      lot.modules.forEach(function (m) {
        var li = el('li');
        li.appendChild(el('strong', null, m.titre));
        li.appendChild(el('span', 'gs-connaissance__id', m.code + ' · ' + (ONGLETS[m.onglet] || m.onglet) + ' · '
          + (POUR_QUI[m.permission] || m.permission)));
        liste.appendChild(li);
      });
      erreurDe(formImport, '');
      formImport.elements.motif.value = formImport.elements.motif.defaultValue;
      $('[data-envoyer]', formImport).disabled = false;
      dlgImport.showModal();
    }).catch(function () {
      attendre(boutonImporter);
      annoncer('Le fichier des modules n’a pas pu être lu : actualisez la page, puis réessayez.', true);
    });
  }

  function importer() {
    if (!lotEnCours) return;
    var motif = formImport.elements.motif.value.trim();
    if (motif.length < 5) { erreurDe(formImport, REFUS.REASON_REQUIRED); formImport.elements.motif.focus(); return; }
    erreurDe(formImport, '');
    var bouton = $('[data-envoyer]', formImport);
    attendre(bouton, 'Import…');
    F.importer(lotEnCours, motif).then(function (r) {
      attendre(bouton);
      dlgImport.close();
      var resultats = (r && r.resultats) || [];
      var importes = resultats.filter(function (x) { return x.resultat === 'importe'; }).length;
      var deja = resultats.length - importes;
      annoncer(importes + ' module(s) importé(s) en brouillon · ' + deja + ' déjà à jour');
      charger();
    }).catch(function (err) {
      attendre(bouton);
      erreurDe(formImport, messageRefus(err));
    });
  }

  if (formImport) {
    formImport.addEventListener('input', function () { erreurDe(formImport, ''); });
    formImport.addEventListener('submit', function (e) { e.preventDefault(); importer(); });
  }
  boutonImporter.addEventListener('click', preparerImport);
  $('[data-formation-relire]', zone).addEventListener('click', charger);

  // L'onglet s'ouvre (admin.js, choisirVue) : la liste se relit
  window.addEventListener('goship:vue', function (e) {
    if (e.detail === 'connaissances') charger();
  });

  // Pour les essais automatiques et la console
  window.GoshipFormationModules = { charger: charger, ouvrir: ouvrir };
})();
