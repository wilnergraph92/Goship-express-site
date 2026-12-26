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
      charger();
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
      charger();
    }).catch(function (err) {
      attendre(bouton);
      erreurDe(messageRefus(err));
      if (creee) charger();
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

  $('[data-connaissances-relire]', vue).addEventListener('click', charger);

  // L'onglet s'ouvre (admin.js, choisirVue) : la liste se relit
  window.addEventListener('goship:vue', function (e) {
    if (e.detail === 'connaissances') charger();
  });

  // Pour les essais automatiques et la console
  window.GoshipConnaissances = { charger: charger, ouvrir: ouvrir };
})();
