/* ==========================================================================
   Goship Express — les fiches de l'assistant (onglet « Fiches de l'assistant »)
   --------------------------------------------------------------------------
   GoShip AI ne répond qu'avec des fiches VÉRIFIÉES (outils/goship-ai/sql/
   goship-ai-connaissances.sql). Une fiche importée du dépôt arrive « en attente »
   (PENDING_VALIDATION) : une personne habilitée doit la lire en entier et
   l'approuver, ou la refuser. Cet onglet sert à cela, et à rien d'autre.

   Il ne décide de rien :
     - la liste vient de connaissances_a_revoir, le texte de connaissance_fiche ;
     - « Approuver » appelle connaissance_approuver, « Refuser » connaissance_refuser ;
     - « Modifier » n'écrit jamais par-dessus une version (le contenu d'une version ne change
       pas, la base le refuse) : il en rédige une NOUVELLE (connaissance_rediger, la personne
       connectée en est l'auteur), la soumet aux contrôles automatiques
       (connaissance_soumettre), puis refuse l'ancienne si elle était en attente, pour
       qu'elle ne puisse plus être approuvée par erreur. La nouvelle attend qu'une AUTRE
       personne habilitée l'approuve : la base refuse l'auto-approbation, sauf au titulaire
       propriétaire (décision du 26/12/2026).
       La base vérifie le droit (administration pour une fiche ordinaire ; titulaire
       propriétaire pour une fiche sensible, sans code en plus depuis le 26/12/2026), le motif,
       la référence de décision, les contrôles automatiques, l'auto-approbation, et
       journalise. Un refus de la base est affiché tel qu'elle le dit ;
     - « Versions approuvées » montre, fiche par fiche, les versions VÉRIFIÉES : celle que
       l'assistant sert (le numéro le plus élevé de chaque langue, comme la recherche de la base)
       et celles qu'une version plus récente a remplacées. « Retirer » appelle
       connaissance_deprecier (motif obligatoire, journalisé ; fiche sensible : le titulaire
       propriétaire). Aucune lecture de la base ne liste toutes les fiches : la liste réunit
       celles que la santé et la file d'attente nomment, plus celles qu'on demande par leur
       identifiant ;
     - « Mises à jour du site » (demande du propriétaire du 27/12/2026, « préparer puis approuver ») :
       à chaque ouverture, le lot publié avec le site (assets/js/connaissances-lot.js, écrit par
       outils/goship-ai/connaissances.py) est comparé à la base (connaissances_ecarts_lot) ; les
       fiches nouvelles ou changées sont cochées, une fiche rédigée à l'écran ne l'est pas (l'import
       remplacerait son texte). « Importer » (connaissances_importer_equipe, motif obligatoire) les
       place EN ATTENTE dans la liste : l'approbation reste celle d'une personne ;
     - les champs demandés (motif, référence) suivent ce que la base exigera, pour
       éviter un aller-retour inutile, jamais pour remplacer son contrôle.
   L'onglet n'est montré qu'avec settings.manage (simple masquage).
   ========================================================================== */
(function () {
  'use strict';

  var API = window.GoshipAPI;
  var vue = document.querySelector('[data-vue="connaissances"]');
  var C = API && API.admin && API.admin.connaissances;
  if (!vue || !C) return;
  var O = API.outils;

  function $(sel, scope) { return (scope || document).querySelector(sel); }
  function el(balise, classe, texte) {
    var n = document.createElement(balise);
    if (classe) n.className = classe;
    if (texte !== undefined && texte !== null) n.textContent = texte;
    return n;
  }

  // Les mots de la base, dits en clair. La logique ne lit jamais ces textes (ils sont traduits
  // à l'écran par tableau-langue.js) : elle lit les codes.
  var AUDIENCES = { public: 'Visiteurs', client: 'Clients connectés', interne: 'Équipe' };
  var CLASSES = { guide: 'Guide', procedure: 'Procédure', client: 'Données du client', sensible: 'Sensible' };
  var LANGUES = { fr: 'Français', en: 'Anglais', es: 'Espagnol', ht: 'Créole' };
  var STATUTS = { DRAFT: 'Brouillon', PENDING_VALIDATION: 'En attente', VERIFIED: 'Approuvée',
                  REJECTED: 'Refusée', DEPRECATED: 'Retirée' };
  var COULEURS = { DRAFT: 'gs-badge--facture-annulee', PENDING_VALIDATION: 'gs-badge--distribution',
                   VERIFIED: 'gs-badge--livre', REJECTED: 'gs-badge--facture-annulee', DEPRECATED: 'gs-badge--facture-annulee' };

  // Les refus de la base : elle joint sa phrase (prioritaire) ; ces textes servent au
  // mode démonstration et en dernier recours
  var REFUS = {
    REASON_REQUIRED: 'Motif obligatoire (5 caractères au moins).',
    DECISION_REQUIRED: 'Référence d\'une décision écrite du propriétaire obligatoire (fiche sensible ou règle métier).',
    SELF_APPROVAL: 'L\'auteur d\'une version ne l\'approuve pas.',
    VALIDATION_FAILED: 'Les contrôles automatiques ne passent plus : renvoyez une nouvelle version.',
    KNOWLEDGE_NOT_FOUND: 'Cette fiche n’existe plus : actualisez la liste.',
    INVALID_TRANSITION: 'Cette version n’est plus en attente : actualisez la liste.',
    INVALID_KNOWLEDGE: 'Titre de 3 à 200 signes, texte de 20 à 20 000 signes.',
    REFERENCE_FORMAT: 'Référence : 5 à 200 signes, lettres sans accents, chiffres, espaces et . / _ - : # seulement.',
    'non-autorise': 'Votre rôle ne permet pas de relire les fiches de l’assistant.',
    reseau: 'Connexion impossible : vérifiez le réseau, puis réessayez.'
  };
  // Un refus de permission arrive comme « non-autorise », avec la phrase de la base en détail
  // (erreurSupabase) : la phrase passe toujours avant les textes d'ici
  function messageRefus(err) {
    if (err && err.detail) return err.detail;
    return REFUS[err && err.code] || 'L’opération n’a pas abouti. Réessayez.';
  }
  function messageLecture(err) {
    if (err && err.code === 'absent') return 'La base de connaissances de l’assistant n’est pas installée sur cette base.';
    if (err && err.code === 'reseau') return REFUS.reseau;
    if (err && err.detail) return err.detail;
    if (err && err.code === 'non-autorise') return REFUS['non-autorise'];
    return 'Les fiches de l’assistant n’ont pas pu être lues.';
  }
  function annoncer(message, erreur) {
    document.dispatchEvent(new CustomEvent('goship:toast', { detail: { message: message, erreur: !!erreur } }));
  }
  function date(iso) { return iso && O.date ? O.date(iso) : (iso ? String(iso).slice(0, 10) : '—'); }

  /* ---- La liste ----------------------------------------------------------- */
  var corps = $('[data-lignes="connaissances"]', vue);
  var zoneVide = $('[data-vide="connaissances"]', vue);
  var zoneTableau = $('[data-connaissances-zone]', vue);
  var ligneSante = $('[data-connaissances-sante]', vue);
  var requete = 0;

  function badge(statut) {
    return el('span', 'gs-badge ' + (COULEURS[statut] || ''), STATUTS[statut] || statut);
  }

  function ligne(v) {
    var tr = document.createElement('tr');
    tr.setAttribute('data-version', String(v.version));
    var td = el('td');
    td.setAttribute('data-libelle', 'Fiche');
    td.appendChild(el('strong', null, v.titre));
    td.appendChild(el('span', 'gs-connaissance__id', v.fiche + ' · v' + v.numero));
    tr.appendChild(td);
    [['Pour qui', AUDIENCES[v.audience] || v.audience],
     ['Classe', (CLASSES[v.sensibilite] || v.sensibilite) + (v.decision_requise ? ' · décision requise' : '')],
     ['Langue', LANGUES[v.langue] || v.langue],
     ['Soumise le', date(v.soumis_le || v.cree_le)]].forEach(function (c) {
      var cellule = el('td', null, c[1]);
      cellule.setAttribute('data-libelle', c[0]);
      tr.appendChild(cellule);
    });
    var tdEtat = el('td');
    tdEtat.setAttribute('data-libelle', 'État');
    tdEtat.appendChild(badge(v.statut));
    if (v.echecs && v.echecs.length) tdEtat.appendChild(el('span', 'gs-connaissance__id', 'Contrôle en échec'));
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

  function afficherSante(s) {
    if (!s || !s.par_statut) { ligneSante.textContent = ''; return; }
    var p = s.par_statut;
    ligneSante.textContent = [
      (p.VERIFIED || 0) + ' approuvée(s)',
      (p.PENDING_VALIDATION || 0) + ' en attente',
      (p.REJECTED || 0) + ' refusée(s)',
      (s.fiches || 0) + ' fiche(s) en tout'
    ].join(' · ');
  }

  function charger() {
    var n = ++requete;
    zoneVide.hidden = true;
    C.aRevoir().then(function (r) {
      if (n !== requete) return;
      var versions = (r && r.versions) || [];
      corps.textContent = '';
      versions.forEach(function (v) { corps.appendChild(ligne(v)); });
      zoneTableau.hidden = !versions.length;
      if (!versions.length) {
        zoneVide.textContent = 'Aucune fiche n’attend votre décision.';
        zoneVide.hidden = false;
      }
    }).catch(function (err) {
      if (n !== requete) return;
      corps.textContent = '';
      zoneTableau.hidden = true;
      zoneVide.textContent = messageLecture(err);
      zoneVide.hidden = false;
    });
    C.sante().then(afficherSante, function () { ligneSante.textContent = ''; });
  }

  /* ---- La fiche : lire, approuver, refuser -------------------------------- */
  // Les fenêtres ne se ferment que sur demande (admin.js, bloc des dialogues) ;
  // d.close() appelé ici ferme sans question.
  var dlg = document.querySelector('[data-dialogue="connaissance"]');
  var form = dlg && $('form[data-form="connaissance"]', dlg);
  var enCours = null;

  function erreurDe(texte) {
    var n = $('[data-form-erreur]', form);
    n.textContent = texte || '';
    n.hidden = !texte;
  }
  function attendre(bouton, texte) {
    if (texte) { bouton.setAttribute('data-texte', bouton.textContent); bouton.textContent = texte; bouton.disabled = true; }
    else { bouton.textContent = bouton.getAttribute('data-texte') || bouton.textContent; bouton.disabled = false; }
  }
  function boutons(actifs, modifiable) {
    $('[data-envoyer]', form).disabled = !actifs;
    $('[data-connaissance-refuser]', form).disabled = !actifs;
    $('[data-connaissance-modifier]', form).disabled = !modifiable;
  }
  // La forme que la colonne reference_decision accepte (contrainte de la base) : vérifiée ici
  // pour dire tout de suite ce qui ne va pas, au lieu du refus général de la base
  var FORME_REFERENCE = /^[A-Za-z0-9_./#: -]{5,200}$/;

  // Deux modes dans la même fenêtre : lire et décider, ou écrire une nouvelle version
  function mode(edition) {
    enCours.edition = !!edition;
    Array.prototype.forEach.call(dlg.querySelectorAll('[data-connaissance-lecture]'), function (b) { b.hidden = !!edition; });
    $('[data-connaissance-annuler]', form).hidden = !edition;
    $('[data-connaissance-enregistrer]', form).hidden = !edition;
    $('[data-connaissance-edition]', dlg).hidden = !edition;
    $('[data-connaissance-texte]', dlg).hidden = !!edition;
    $('[data-connaissance-decision]', dlg).hidden = !!edition;
    erreurDe('');
  }

  // Ce que la base exigera pour cette version : le motif (fiche sensible, et toujours pour
  // refuser) et la référence d'une décision écrite (fiche sensible ou règle métier)
  function exigences(v) {
    var sensible = v.sensibilite === 'sensible';
    return { motif: sensible, reference: sensible || !!v.decision_requise, sensible: sensible };
  }

  function ouvrir(v) {
    if (!dlg) return;
    enCours = { liste: v, version: null, fiche: null, edition: false };
    form.reset();
    mode(false);
    erreurDe('');
    var ex = exigences(v);
    $('[data-connaissance-titre]', dlg).textContent = v.titre;
    $('[data-connaissance-resume]', dlg).textContent = [v.fiche, 'v' + v.numero, LANGUES[v.langue] || v.langue,
      AUDIENCES[v.audience] || v.audience, CLASSES[v.sensibilite] || v.sensibilite].join(' · ');
    var avis = $('[data-connaissance-avis]', dlg);
    avis.hidden = !ex.sensible;
    avis.textContent = ex.sensible
      ? 'Fiche sensible : seul le propriétaire l’approuve. La base refusera toute autre session.'
      : '';
    $('[data-connaissance-motif-libelle]', dlg).textContent = ex.motif
      ? 'Motif (obligatoire, gardé au journal)' : 'Motif (facultatif pour approuver, obligatoire pour refuser)';
    $('[data-connaissance-reference]', dlg).hidden = !ex.reference;
    var texte = $('[data-connaissance-texte]', dlg);
    texte.textContent = 'Lecture de la fiche…';
    $('[data-connaissance-source]', dlg).textContent = '';
    var controles = $('[data-connaissance-controles]', dlg);
    controles.textContent = '';
    controles.hidden = true;
    boutons(false, false);
    dlg.showModal();
    var attendue = enCours;
    C.fiche(v.fiche).then(function (r) {
      if (enCours !== attendue) return;
      var trouvee = ((r && r.versions) || []).filter(function (x) { return x.id === v.version; })[0];
      if (!trouvee) { texte.textContent = ''; erreurDe(REFUS.KNOWLEDGE_NOT_FOUND); return; }
      enCours.version = trouvee;
      enCours.fiche = (r && r.fiche) || { id: v.fiche };
      // Le texte tel que l'assistant le répétera, mot pour mot. Les fiches du dépôt sont coupées
      // à 100 signes : une coupure seule devient une espace, pour lire des phrases entières ; les
      // paragraphes (ligne vide) et les listes (« - ») gardent leur retour à la ligne.
      texte.textContent = String(trouvee.contenu || '').replace(/([^\n])\n(?!\n|- )/g, '$1 ');
      // « Source : » et sa valeur dans deux nœuds : le premier se traduit, la valeur reste telle quelle
      var s = trouvee.source, zoneSource = $('[data-connaissance-source]', dlg);
      if (s) {
        zoneSource.appendChild(el('strong', null, 'Source :'));
        zoneSource.appendChild(document.createTextNode(' ' + [s.type, s.reference].filter(Boolean).join(' · ')));
      }
      (trouvee.validations || []).forEach(function (x) {
        if (x.verdict === 'ok') return;
        controles.appendChild(el('li', null, x.controle + ' : ' + (x.detail || x.verdict)));
      });
      controles.hidden = !controles.children.length;
      boutons(trouvee.statut === 'PENDING_VALIDATION',
              trouvee.statut === 'PENDING_VALIDATION' || trouvee.statut === 'DRAFT');
      if (trouvee.statut !== 'PENDING_VALIDATION') erreurDe(REFUS.INVALID_TRANSITION);
    }).catch(function (err) {
      if (enCours !== attendue) return;
      texte.textContent = '';
      erreurDe(messageLecture(err));
    });
  }

  function decider(approuver) {
    if (!enCours || !enCours.version) return;
    var v = enCours.liste, ex = exigences(v), f = form.elements;
    var motif = f.motif.value.trim(), reference = f.reference.value.trim();
    if ((approuver ? ex.motif : true) && motif.length < 5) { erreurDe(REFUS.REASON_REQUIRED); f.motif.focus(); return; }
    if (approuver && ex.reference && !reference) { erreurDe(REFUS.DECISION_REQUIRED); f.reference.focus(); return; }
    if (approuver && reference && !FORME_REFERENCE.test(reference)) {
      erreurDe(REFUS.REFERENCE_FORMAT); f.reference.focus(); return;
    }
    erreurDe('');
    var bouton = approuver ? $('[data-envoyer]', form) : $('[data-connaissance-refuser]', form);
    attendre(bouton, approuver ? 'Approbation…' : 'Refus…');
    var appel = approuver
      ? C.approuver(v.version, motif || null, ex.reference ? reference : (reference || null))
      : C.refuser(v.version, motif);
    appel.then(function () {
      attendre(bouton);
      dlg.close();
      annoncer(approuver ? 'Fiche approuvée : l’assistant peut la servir.' : 'Fiche refusée.');
      chargerTout();
    }).catch(function (err) {
      attendre(bouton);
      erreurDe(messageRefus(err));
    });
  }

  /* ---- Modifier : une nouvelle version ----------------------------------- */
  // Le texte proposé est celui qu'on lit (coupures du dépôt jointes) : la nouvelle version
  // garde les paragraphes et les listes, sans les retours à la ligne de mise en page.
  function modifier() {
    if (!enCours || !enCours.version) return;
    var v = enCours.version, f = form.elements;
    f.titre_edite.value = v.titre || '';
    f.contenu_edite.value = String(v.contenu || '').replace(/([^\n])\n(?!\n|- )/g, '$1 ');
    $('[data-connaissance-edition-sensible]', dlg).hidden = enCours.liste.sensibilite !== 'sensible';
    mode(true);
    f.contenu_edite.focus();
  }

  // La fiche telle que la base la connaît : connaissance_identite refuse toute autre clé, et
  // une identité changée (audience, classe…) ; les dépendances ne sont pas envoyées (inchangées)
  function identite(fiche) {
    var o = {};
    ['id', 'categorie', 'module', 'audience', 'permission_requise', 'sensibilite'].forEach(function (k) {
      if (fiche && fiche[k] !== undefined) o[k] = fiche[k];
    });
    return o;
  }

  function enregistrer() {
    if (!enCours || !enCours.version) return;
    var ancienne = enCours.version, liste = enCours.liste, f = form.elements;
    var titre = f.titre_edite.value.trim(), contenu = f.contenu_edite.value.trim();
    if (titre.length < 3 || titre.length > 200 || contenu.length < 20 || contenu.length > 20000) {
      erreurDe(REFUS.INVALID_KNOWLEDGE); return;
    }
    if (titre === String(ancienne.titre || '').trim()
        && contenu === String(ancienne.contenu || '').replace(/([^\n])\n(?!\n|- )/g, '$1 ').trim()) {
      erreurDe('Rien n’a changé : modifiez le titre ou le texte avant d’enregistrer.'); return;
    }
    var nouvelle = { langue: ancienne.langue, titre: titre, contenu: contenu,
                     decision_requise: !!ancienne.decision_requise };
    // La source reste celle de la fiche ; une traduction garde sa version française
    if (ancienne.source && ancienne.source.type && ancienne.source.reference) {
      nouvelle.source = { type: ancienne.source.type, reference: ancienne.source.reference };
    }
    if (ancienne.version_source) nouvelle.version_source = ancienne.version_source;
    if (ancienne.fin_le) nouvelle.fin_le = ancienne.fin_le;
    erreurDe('');
    var bouton = $('[data-connaissance-enregistrer]', form);
    attendre(bouton, 'Enregistrement…');
    var creee = null;
    C.rediger(identite(enCours.fiche), nouvelle).then(function (r) {
      creee = r;
      return C.soumettre(r.version);
    }).then(function (s) {
      if (!s || !s.ok) {
        // Les contrôles automatiques n'ont pas passé : la nouvelle version reste brouillon et
        // l'ancienne n'est pas touchée
        var echecs = ((s && s.echecs) || []).map(function (x) { return x.detail || x.controle; });
        throw { code: 'brouillon', detail: 'La version ' + creee.numero + ' reste en brouillon : '
          + (echecs.join(' ; ') || 'les contrôles automatiques n’ont pas passé.') };
      }
      if (ancienne.statut !== 'PENDING_VALIDATION') return { remplacee: false, brouillon: true };
      return C.refuser(ancienne.id, 'Remplacée par la version ' + creee.numero + ' (modification).')
        .then(function () { return { remplacee: true }; }, function () { return { remplacee: false }; });
    }).then(function (fin) {
      attendre(bouton);
      dlg.close();
      annoncer(fin.brouillon
        ? 'Version ' + creee.numero + ' soumise. Une autre personne habilitée doit l’approuver.'
        : fin.remplacee
        ? 'Version ' + creee.numero + ' soumise ; l’ancienne est refusée. Une autre personne habilitée doit l’approuver.'
        : 'Version ' + creee.numero + ' soumise. L’ancienne reste en attente : refusez-la. Une autre personne habilitée doit approuver la nouvelle.');
      chargerTout();
    }).catch(function (err) {
      attendre(bouton);
      erreurDe(messageRefus(err));
      if (creee) chargerTout();
    });
  }

  if (form) {
    $('[data-connaissance-modifier]', form).addEventListener('click', modifier);
    $('[data-connaissance-annuler]', form).addEventListener('click', function () { mode(false); });
    $('[data-connaissance-enregistrer]', form).addEventListener('click', enregistrer);
    // Une nouvelle saisie efface le refus précédent : il ne parle plus de ce qui est écrit
    form.addEventListener('input', function () { erreurDe(''); });
    // Entrée dans un champ envoie le formulaire : en écriture, rien ne doit s'approuver
    form.addEventListener('submit', function (e) { e.preventDefault(); if (!enCours || !enCours.edition) decider(true); });
    $('[data-connaissance-refuser]', form).addEventListener('click', function () { decider(false); });
  }

  /* ---- Les versions approuvées : voir laquelle est servie, retirer les autres ---- */
  var zoneApprouvees = $('[data-approuvees-zone]', vue);
  var corpsApprouvees = $('[data-lignes="approuvees"]', vue);
  var videApprouvees = $('[data-vide="approuvees"]', vue);
  var formOuvrir = $('form[data-connaissances-ouvrir]', vue);
  var demandees = [];          // fiches demandées par leur identifiant, gardées jusqu'au rechargement
  var requeteApprouvees = 0;

  // Les fiches que la base nomme : celles qui ont une version approuvée (santé) et celles qui
  // attendent une décision. Une fiche entièrement traduite n'apparaît pas dans la santé : on la
  // demande par son identifiant.
  function fichesConnues(sante, attente) {
    var ids = {};
    ((sante && sante.sans_traduction) || []).forEach(function (x) { if (x && x.fiche) ids[x.fiche] = true; });
    ((sante && sante.suspendues_ici) || []).forEach(function (id) { if (id) ids[id] = true; });
    ((attente && attente.versions) || []).forEach(function (v) { if (v && v.fiche) ids[v.fiche] = true; });
    demandees.forEach(function (id) { ids[id] = true; });
    return Object.keys(ids).sort();
  }

  // La version servie : la plus récente approuvée de sa langue (même règle que la recherche,
  // row_number() … order by numero desc)
  function servies(versions) {
    var plusHaute = {};
    versions.forEach(function (v) {
      if (v.statut !== 'VERIFIED') return;
      if (!plusHaute[v.langue] || v.numero > plusHaute[v.langue].numero) plusHaute[v.langue] = v;
    });
    return plusHaute;
  }

  function ligneApprouvee(fiche, v, servie) {
    var tr = document.createElement('tr');
    tr.setAttribute('data-version-approuvee', String(v.id));
    var td = el('td');
    td.setAttribute('data-libelle', 'Fiche');
    td.appendChild(el('strong', null, v.titre));
    td.appendChild(el('span', 'gs-connaissance__id', v.fiche + ' · v' + v.numero));
    tr.appendChild(td);
    [['Langue', LANGUES[v.langue] || v.langue], ['Approuvée le', date(v.verifie_le)]].forEach(function (c) {
      var cellule = el('td', null, c[1]);
      cellule.setAttribute('data-libelle', c[0]);
      tr.appendChild(cellule);
    });
    var tdEtat = el('td');
    tdEtat.setAttribute('data-libelle', 'État');
    tdEtat.appendChild(badge('VERIFIED'));
    var etat = el('span', 'gs-connaissance__id', servie ? 'Servie par l’assistant' : 'Remplacée : plus servie');
    etat.setAttribute('data-servie', servie ? 'oui' : 'non');
    tdEtat.appendChild(etat);
    tr.appendChild(tdEtat);
    var tdAction = el('td');
    tdAction.setAttribute('data-libelle', 'Action');
    var bouton = el('button', 'gs-bouton gs-bouton--contour gs-bouton--petit', 'Retirer');
    bouton.type = 'button';
    bouton.setAttribute('data-retirer-version', String(v.id));
    bouton.addEventListener('click', function () { ouvrirRetrait(fiche, v, servie); });
    tdAction.appendChild(bouton);
    tr.appendChild(tdAction);
    return tr;
  }

  function chargerApprouvees(sante, attente) {
    var n = ++requeteApprouvees;
    var ids = fichesConnues(sante, attente);
    if (!ids.length) {
      corpsApprouvees.textContent = '';
      zoneApprouvees.hidden = true;
      videApprouvees.textContent = 'Aucune version approuvée à afficher.';
      videApprouvees.hidden = false;
      return Promise.resolve();
    }
    return Promise.all(ids.map(function (id) {
      return C.fiche(id).then(function (r) { return r; }, function () { return null; });
    })).then(function (reponses) {
      if (n !== requeteApprouvees) return;
      corpsApprouvees.textContent = '';
      var lignes = 0;
      reponses.forEach(function (r) {
        if (!r || !r.versions) return;
        var fiche = r.fiche || {};
        var parLangue = servies(r.versions);
        r.versions.filter(function (v) { return v.statut === 'VERIFIED'; })
          .sort(function (a, b) { return a.langue < b.langue ? -1 : (a.langue > b.langue ? 1 : b.numero - a.numero); })
          .forEach(function (v) {
            corpsApprouvees.appendChild(ligneApprouvee(fiche, v, parLangue[v.langue] && parLangue[v.langue].id === v.id));
            lignes++;
          });
      });
      zoneApprouvees.hidden = !lignes;
      videApprouvees.textContent = lignes ? '' : 'Aucune version approuvée à afficher.';
      videApprouvees.hidden = !!lignes;
    });
  }

  /* ---- Les fiches mises à jour avec le site --------------------------------- */
  var LOT = 'assets/js/connaissances-lot.js';
  var zoneMaj = $('[data-connaissances-maj]', vue);
  var listeMaj = $('[data-maj-liste]', vue);
  var resumeMaj = $('[data-maj-resume]', vue);
  var boutonMaj = $('[data-maj-importer]', vue);
  var lotPublie = null, ecartsEnCours = [];
  var ETATS_MAJ = {
    nouvelle: 'Nouvelle fiche',
    modifiee: 'Texte changé dans le site',
    modifiee_ici: 'Modifiée à l’écran : importer remplacerait ce texte par celui du site'
  };

  // Le lot tel qu'il est publié, relu à chaque fois (un script, pas une requête à la base)
  function lireLot() {
    return new Promise(function (ok, ko) {
      var ancien = document.querySelector('script[data-connaissances-lot]');
      if (ancien) ancien.parentNode.removeChild(ancien);
      try { delete window.GoshipConnaissancesLot; } catch (e) { window.GoshipConnaissancesLot = undefined; }
      var sc = document.createElement('script');
      sc.src = LOT + '?t=' + Date.now();
      sc.setAttribute('data-connaissances-lot', '');
      sc.onload = function () {
        var lot = window.GoshipConnaissancesLot;
        if (!lot || !Array.isArray(lot.fiches) || !lot.fiches.length) { ko({ code: 'lot' }); return; }
        ok(lot);
      };
      sc.onerror = function () { ko({ code: 'lot' }); };
      document.head.appendChild(sc);
    });
  }

  function cleLigne(l) { return l.fiche + '|' + l.langue; }

  function afficherMaj(ecarts) {
    ecartsEnCours = ((ecarts && ecarts.lignes) || []).filter(function (l) { return l.etat !== 'identique'; });
    listeMaj.textContent = '';
    zoneMaj.hidden = !ecartsEnCours.length;
    if (!ecartsEnCours.length) return;
    resumeMaj.textContent = ecartsEnCours.length + ' fiche(s) du site diffèrent de la base. Cochez celles à importer : elles arriveront en attente dans la liste ci-dessous, pour votre approbation.';
    ecartsEnCours.forEach(function (l) {
      var li = document.createElement('li');
      li.setAttribute('data-maj-fiche', cleLigne(l));
      var id = 'maj-' + cleLigne(l).replace(/[^a-z0-9]/gi, '-');
      var c = document.createElement('input');
      c.type = 'checkbox';
      c.id = id;
      c.checked = l.etat !== 'modifiee_ici';
      c.setAttribute('data-maj-cocher', cleLigne(l));
      c.setAttribute('data-etat', l.etat);
      var lab = document.createElement('label');
      lab.htmlFor = id;
      lab.appendChild(el('strong', null, l.titre));
      lab.appendChild(document.createTextNode(' '));
      lab.appendChild(el('span', 'gs-connaissance__id', l.fiche + ' · ' + (LANGUES[l.langue] || l.langue)
        + (l.sensibilite === 'sensible' ? ' · Sensible' : '')));
      lab.appendChild(el('span', 'gs-connaissances-maj__etat', ETATS_MAJ[l.etat] || l.etat));
      li.appendChild(c);
      li.appendChild(lab);
      listeMaj.appendChild(li);
    });
    majBouton();
  }
  function cochees() {
    return Array.prototype.filter.call(listeMaj.querySelectorAll('[data-maj-cocher]'), function (c) { return c.checked; })
      .map(function (c) { return c.getAttribute('data-maj-cocher'); });
  }
  function majBouton() { boutonMaj.disabled = !cochees().length; }
  listeMaj.addEventListener('change', majBouton);

  // Le lot réduit aux fiches et aux langues cochées
  function lotChoisi(cles) {
    var fiches = [];
    lotPublie.fiches.forEach(function (f) {
      var versions = (f.versions || []).filter(function (v) { return cles.indexOf(f.id + '|' + v.langue) >= 0; });
      if (!versions.length) return;
      var copie = {};
      for (var k in f) if (Object.prototype.hasOwnProperty.call(f, k)) copie[k] = f[k];
      copie.versions = versions;
      fiches.push(copie);
    });
    return { fiches: fiches, depot: lotPublie.depot || {} };
  }

  function chargerMaj() {
    if (!C.ecartsLot || !zoneMaj) return Promise.resolve();
    return lireLot().then(function (lot) {
      lotPublie = lot;
      return C.ecartsLot(lot);
    }).then(afficherMaj, function () {
      // Lot absent ou base sans la fonction (pas encore installée) : l'encart reste caché
      zoneMaj.hidden = true;
    });
  }

  var dlgImport = document.querySelector('[data-dialogue="connaissances-import"]');
  var formImport = dlgImport && $('form[data-form="connaissances-import"]', dlgImport);
  function erreurImport(texte) {
    var n = $('[data-form-erreur]', formImport);
    n.textContent = texte || '';
    n.hidden = !texte;
  }
  if (boutonMaj && dlgImport) {
    boutonMaj.addEventListener('click', function () {
      var cles = cochees();
      if (!cles.length || !lotPublie) return;
      formImport.reset();
      erreurImport('');
      var liste = $('[data-import-liste]', dlgImport);
      liste.textContent = '';
      ecartsEnCours.filter(function (l) { return cles.indexOf(cleLigne(l)) >= 0; }).forEach(function (l) {
        var li = el('li');
        li.appendChild(el('strong', null, l.titre));
        li.appendChild(el('span', 'gs-connaissances-maj__etat', ETATS_MAJ[l.etat] || l.etat));
        liste.appendChild(li);
      });
      dlgImport.showModal();
    });
    formImport.addEventListener('input', function () { erreurImport(''); });
    formImport.addEventListener('submit', function (e) {
      e.preventDefault();
      var motif = formImport.elements.motif.value.trim();
      if (motif.length < 5) { erreurImport(REFUS.REASON_REQUIRED); formImport.elements.motif.focus(); return; }
      var bouton = $('[data-envoyer]', formImport);
      attendre(bouton, 'Import…');
      C.importerLot(lotChoisi(cochees()), motif).then(function (r) {
        attendre(bouton);
        dlgImport.close();
        annoncer((r && r.creees || 0) + ' fiche(s) importée(s) : elles attendent votre approbation dans la liste.');
        chargerTout();
      }).catch(function (err) {
        attendre(bouton);
        erreurImport(messageRefus(err));
      });
    });
  }

  // Relire santé et attente ensemble, pour la liste des versions approuvées
  function chargerTout() {
    chargerMaj();
    charger();
    var sante = C.sante().then(function (s) { return s; }, function () { return null; });
    var attente = C.aRevoir().then(function (r) { return r; }, function () { return null; });
    return Promise.all([sante, attente]).then(function (x) { return chargerApprouvees(x[0], x[1]); });
  }

  if (formOuvrir) {
    formOuvrir.addEventListener('submit', function (e) {
      e.preventDefault();
      var id = String(formOuvrir.elements.fiche.value || '').trim();
      if (!id) return;
      C.fiche(id).then(function () {
        if (demandees.indexOf(id) < 0) demandees.push(id);
        formOuvrir.reset();
        chargerTout();
      }, function (err) {
        annoncer(err && err.code === 'KNOWLEDGE_NOT_FOUND' ? 'Aucune fiche ne porte cet identifiant.' : messageLecture(err), true);
      });
    });
  }

  // La fenêtre « Retirer cette version » : motif obligatoire, la base décide du droit
  var dlgRetrait = document.querySelector('[data-dialogue="connaissance-retrait"]');
  var formRetrait = dlgRetrait && $('form[data-form="connaissance-retrait"]', dlgRetrait);
  var retraitEnCours = null;

  function erreurRetrait(texte) {
    var n = $('[data-form-erreur]', formRetrait);
    n.textContent = texte || '';
    n.hidden = !texte;
  }

  function ouvrirRetrait(fiche, v, servie) {
    if (!dlgRetrait) return;
    retraitEnCours = { fiche: fiche, version: v };
    formRetrait.reset();
    erreurRetrait('');
    $('[data-retrait-resume]', dlgRetrait).textContent = [v.titre, v.fiche, 'v' + v.numero, LANGUES[v.langue] || v.langue].join(' · ');
    $('[data-retrait-avis]', dlgRetrait).textContent = servie
      ? 'C’est la version que l’assistant sert aujourd’hui. Retirée, elle laisse la place à la version approuvée précédente de cette langue s’il y en a une ; sinon, l’assistant ne sert plus cette fiche dans cette langue. Elle reste dans l’historique.'
      : 'Une version plus récente la remplace déjà : l’assistant ne la sert plus. La retirer l’empêche de revenir si la version récente était retirée. Elle reste dans l’historique.';
    $('[data-retrait-sensible]', dlgRetrait).hidden = fiche.sensibilite !== 'sensible';
    dlgRetrait.showModal();
  }

  if (formRetrait) {
    formRetrait.addEventListener('input', function () { erreurRetrait(''); });
    formRetrait.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!retraitEnCours) return;
      var motif = formRetrait.elements.motif.value.trim();
      if (motif.length < 5) { erreurRetrait(REFUS.REASON_REQUIRED); formRetrait.elements.motif.focus(); return; }
      var bouton = $('[data-envoyer]', formRetrait);
      attendre(bouton, 'Retrait…');
      C.deprecier(retraitEnCours.version.id, motif).then(function () {
        attendre(bouton);
        dlgRetrait.close();
        annoncer('Version retirée : elle reste dans l’historique.');
        chargerTout();
      }).catch(function (err) {
        attendre(bouton);
        erreurRetrait(err && err.code === 'INVALID_TRANSITION' && !err.detail
          ? 'Cette version n’est plus approuvée : actualisez la liste.' : messageRefus(err));
      });
    });
  }

  $('[data-connaissances-relire]', vue).addEventListener('click', chargerTout);

  // L'onglet s'ouvre (admin.js, choisirVue) : la liste se relit
  window.addEventListener('goship:vue', function (e) {
    if (e.detail === 'connaissances') chargerTout();
  });

  // Pour les essais automatiques et la console
  window.GoshipConnaissances = { charger: chargerTout, ouvrir: ouvrir };
})();
