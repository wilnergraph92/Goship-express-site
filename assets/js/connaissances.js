/* ==========================================================================
   Goship Express — les fiches de l'assistant (onglet « Fiches de l'assistant »)
   --------------------------------------------------------------------------
   GoShip AI ne répond qu'avec des fiches VÉRIFIÉES (outils/goship-ai/sql/
   goship-ai-connaissances.sql). Une fiche importée du dépôt arrive « en attente »
   (PENDING_VALIDATION) : une personne habilitée doit la lire en entier et
   l'approuver, ou la refuser. Cet onglet sert à cela, et à rien d'autre.

   Il ne décide de rien :
     - la liste vient de connaissances_a_revoir, le texte de connaissance_fiche ;
     - « Approuver » appelle connaissance_approuver, « Refuser » connaissance_refuser.
       La base vérifie le droit (administration pour une fiche ordinaire ; titulaire
       propriétaire avec son code, session aal2, pour une fiche sensible), le motif,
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
  function boutons(actifs) {
    $('[data-envoyer]', form).disabled = !actifs;
    $('[data-connaissance-refuser]', form).disabled = !actifs;
  }

  // Ce que la base exigera pour cette version : le motif (fiche sensible, et toujours pour
  // refuser) et la référence d'une décision écrite (fiche sensible ou règle métier)
  function exigences(v) {
    var sensible = v.sensibilite === 'sensible';
    return { motif: sensible, reference: sensible || !!v.decision_requise, sensible: sensible };
  }

  function ouvrir(v) {
    if (!dlg) return;
    enCours = { liste: v, version: null };
    form.reset();
    erreurDe('');
    var ex = exigences(v);
    $('[data-connaissance-titre]', dlg).textContent = v.titre;
    $('[data-connaissance-resume]', dlg).textContent = [v.fiche, 'v' + v.numero, LANGUES[v.langue] || v.langue,
      AUDIENCES[v.audience] || v.audience, CLASSES[v.sensibilite] || v.sensibilite].join(' · ');
    var avis = $('[data-connaissance-avis]', dlg);
    avis.hidden = !ex.sensible;
    avis.textContent = ex.sensible
      ? 'Fiche sensible : seul le propriétaire l’approuve, connecté avec son code de double authentification. La base refusera toute autre session.'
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
    boutons(false);
    dlg.showModal();
    var attendue = enCours;
    C.fiche(v.fiche).then(function (r) {
      if (enCours !== attendue) return;
      var trouvee = ((r && r.versions) || []).filter(function (x) { return x.id === v.version; })[0];
      if (!trouvee) { texte.textContent = ''; erreurDe(REFUS.KNOWLEDGE_NOT_FOUND); return; }
      enCours.version = trouvee;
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
      boutons(trouvee.statut === 'PENDING_VALIDATION');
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

  if (form) {
    // Une nouvelle saisie efface le refus précédent : il ne parle plus de ce qui est écrit
    form.addEventListener('input', function () { erreurDe(''); });
    form.addEventListener('submit', function (e) { e.preventDefault(); decider(true); });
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
