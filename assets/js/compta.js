/* ==========================================================================
   Goship Express — le centre comptable (onglet « Comptabilité »)
   --------------------------------------------------------------------------
   Cahier des charges du propriétaire (docs/accounting-center/), Phase 5 : rendre
   visible et utilisable ce que la base tient déjà (outils/supabase-compta*.sql).

   Cette page ne calcule RIEN : chaque chiffre, chaque total, chaque solde vient
   d'une fonction de la base (API.admin.compta, voir COMPTA_FONCTIONS dans api.js),
   qui vérifie aussi chaque permission. Masquer un bouton ici n'est qu'un confort.
   Les montants s'affichent toujours avec leur devise ; la comptabilité tient en
   pesos (DOP) ; la marge brute n'est jamais appelée bénéfice net.

   Le mode démonstration n'a pas de copie de la comptabilité (aucun chiffre inventé) :
   l'onglet le dit et s'arrête là.
   ========================================================================== */
(function () {
  'use strict';

  var API = window.GoshipAPI;
  var vue = document.querySelector('[data-vue="comptabilite"]');
  if (!API || !vue || !API.admin || !API.admin.compta) return;
  var C = API.admin.compta;

  function $(sel, scope) { return (scope || document).querySelector(sel); }
  function $$(sel, scope) { return Array.prototype.slice.call((scope || document).querySelectorAll(sel)); }
  function el(balise, classe, texte) {
    var n = document.createElement(balise);
    if (classe) n.className = classe;
    if (texte !== undefined && texte !== null) n.textContent = texte;
    return n;
  }
  // Un texte fait de morceaux : chaque phrase fixe est un nœud à elle (la langue du tableau de
  // bord, tableau-langue.js, traduit un nœud entier) ; nombres, dates et noms à part
  function ecrire(noeud, morceaux) {
    noeud.textContent = '';
    (function ajouter(liste) {
      (Array.isArray(liste) ? liste : [liste]).forEach(function (m) {
        if (m === null || m === undefined || m === '') return;
        if (Array.isArray(m)) { ajouter(m); return; }   // des morceaux dans des morceaux : aplatis, jamais « a,b »
        noeud.appendChild(m.nodeType ? m : document.createTextNode(String(m)));
      });
    })(morceaux);
    return noeud;
  }
  function toast(message, erreur) {
    document.dispatchEvent(new CustomEvent('goship:toast', { detail: { message: message, erreur: !!erreur } }));
  }

  /* ---- Les mots de la base, en phrases --------------------------------------- */
  var STATUTS = { brouillon: 'Brouillon', publiee: 'Publiée' };
  var ORIGINES = { manuelle: 'Saisie', automatique: 'Automatique', ouverture: 'Ouverture', extourne: 'Extourne' };
  var CLASSES = { actif: 'Actif', passif: 'Passif', capitaux: 'Capitaux', produit: 'Produit', charge: 'Charge' };
  var STATUTS_TAUX = { a_verifier: 'À vérifier', verifie: 'Vérifié', retire: 'Retiré' };
  var SOURCES_TAUX = { manuel: 'Manuel', banque_centrale: 'Banque centrale', banque: 'Banque', fournisseur: 'Fournisseur' };
  var STATUTS_DEPENSE = { soumise: 'Soumise', approuvee: 'Approuvée', rejetee: 'Rejetée', annulee: 'Annulée' };
  var STATUTS_FF = { a_payer: 'À payer', payee: 'Payée', annulee: 'Annulée' };
  var STATUTS_PERIODE = { ouverte: 'Ouverte', cloturee: 'Clôturée' };
  var TYPES_FOURNISSEUR = { transporteur: 'Transporteur', autre: 'Autre' };
  var STATUTS_FACTURE = { a_payer: 'À payer', payee: 'Payée', annulee: 'Annulée' };
  var COULEURS = { publiee: 'gs-badge--facture-payee', brouillon: 'gs-badge--facture-partielle',
                   verifie: 'gs-badge--facture-payee', a_verifier: 'gs-badge--facture-partielle', retire: 'gs-badge--facture-annulee',
                   approuvee: 'gs-badge--facture-payee', soumise: 'gs-badge--facture-partielle', rejetee: 'gs-badge--incident',
                   annulee: 'gs-badge--facture-annulee', a_payer: 'gs-badge--facture-partielle', payee: 'gs-badge--facture-payee',
                   ouverte: 'gs-badge--facture-payee', cloturee: 'gs-badge--facture-annulee', en_retard: 'gs-badge--incident' };

  var MESSAGES = {
    DEMO_COMPTA: 'La comptabilité ne fonctionne qu’avec la vraie base de données : le mode démonstration n’en a pas de copie, pour ne jamais montrer de chiffres inventés.',
    absent: 'La base n’a pas encore le centre comptable : installez les migrations supabase-compta (outils/migrations.txt).',
    'non-autorise': 'Action réservée : votre rôle ne le permet pas, ou la session a expiré.',
    reseau: 'Connexion impossible. Vérifiez la connexion Internet, puis réessayez.'
  };
  function messageErreur(err) {
    if (err && err.metier && err.detail) return err.detail;
    return MESSAGES[err && err.code] || 'Une erreur est survenue. Réessayez.';
  }

  /* ---- Mise en forme ----------------------------------------------------------- */
  // 1234.5 → « 1 234,50 DOP » : la devise toujours écrite
  function montant(n, devise) {
    if (n === null || n === undefined || n === '') return '—';
    var x = Number(n);
    var p = Math.abs(x).toFixed(2).split('.');
    p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    return (x < 0 ? '−' : '') + p[0] + ',' + p[1] + (devise ? ' ' + devise : '');
  }
  // { DOP: 10, USD: 5 } → « 10,00 DOP · 5,00 USD »
  function parDevise(o) {
    var cles = Object.keys(o || {});
    return cles.length ? cles.map(function (d) { return montant(o[d], d); }).join(' · ') : '—';
  }
  function jour(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ''));
    return m ? m[3] + '/' + m[2] + '/' + m[1] : '—';
  }
  // Aujourd'hui, en jours de Santo Domingo (UTC−4, sans heure d'été)
  function aujourdhui() { return new Date(Date.now() - 4 * 36e5).toISOString().slice(0, 10); }
  function debutMois() { return aujourdhui().slice(0, 8) + '01'; }
  function badge(code, mots) { return el('span', 'gs-badge ' + (COULEURS[code] || ''), (mots && mots[code]) || code || '—'); }
  function nouvelleCle() {
    var o = new Uint8Array(12);
    if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(o);
    else for (var i = 0; i < 12; i++) o[i] = Math.floor(Math.random() * 256);
    return Array.prototype.map.call(o, function (x) { return (x < 16 ? '0' : '') + x.toString(16); }).join('');
  }

  /* ---- Briques d'affichage ------------------------------------------------------ */
  function bloc(titre, actions, compte) {
    var s = el('section', 'gs-sv__bloc');
    var tete = el('div', 'gs-sv__tete');
    var morceaux = Array.isArray(titre) ? titre.slice() : [titre];
    if (compte !== undefined) morceaux.push(' (' + compte + ')');
    tete.appendChild(ecrire(el('h2'), morceaux));
    var a = el('div', 'gs-sv__actions');
    (actions || []).forEach(function (b) { if (b) a.appendChild(b); });
    if (a.childNodes.length) tete.appendChild(a);
    s.appendChild(tete);
    return s;
  }
  function bouton(texte, action, plein) {
    var b = el('button', 'gs-bouton gs-bouton--petit ' + (plein ? 'gs-bouton--plein' : 'gs-bouton--contour'), texte);
    b.type = 'button';
    b.addEventListener('click', function (e) { e.stopPropagation(); action(b); });
    return b;
  }
  function aide(morceaux) { return ecrire(el('p', 'gs-champ__aide'), morceaux); }
  // Des chiffres : [{ titre, valeur, detail, alerte }]
  function chiffres(liste) {
    var dl = el('dl', 'gs-sv__chiffres');
    liste.forEach(function (c) {
      var d = el('div', 'gs-sv__chiffre' + (c.alerte ? ' is-alerte' : ''));
      d.appendChild(el('dt', null, c.titre));
      var dd = el('dd');
      dd.appendChild(el('span', 'gs-sv__valeur', c.valeur));
      if (c.detail) dd.appendChild(ecrire(el('span', 'gs-sv__detail'), c.detail));
      if (c.action) dd.appendChild(c.action);
      d.appendChild(dd);
      dl.appendChild(d);
    });
    return dl;
  }
  // Un tableau : colonnes [titre], lignes [[cellule]] (texte ou nœud) ; surLigne(i) ouvre
  // Un montant (« 1 089,00 DOP »), un taux (« 60,5 ») ou un nombre : pas un texte
  function estNombre(v) {
    return typeof v === 'number' || (typeof v === 'string' && /^[-−]?[\d\s\u00a0\u202f.,]+( [A-Z]{3})?$/.test(v));
  }

  function tableau(colonnes, lignes, surLigne, pied) {
    var cadre = el('div', 'gs-tableau-cadre');
    var t = el('table', 'gs-tableau gs-cpt__tableau');
    var tr = el('tr');
    colonnes.forEach(function (c) { var th = el('th', null, c); th.scope = 'col'; tr.appendChild(th); });
    var thead = el('thead');
    thead.appendChild(tr);
    t.appendChild(thead);
    var tb = el('tbody');
    lignes.forEach(function (l, i) {
      var r = el('tr');
      l.forEach(function (v, j) {
        var td = el('td');
        td.setAttribute('data-libelle', colonnes[j]);
        if (v && v.nodeType) td.appendChild(v);
        else if (Array.isArray(v)) ecrire(td, v);
        else td.textContent = v === null || v === undefined ? '—' : String(v);
        // Un montant ou un taux ne se coupe pas en deux lignes (« 3,00 » puis « USD ») :
        // il reste d'un bloc, aligné à droite pour que les chiffres se lisent en colonne
        if (estNombre(v)) td.className = 'gs-cpt__nombre';
        r.appendChild(td);
      });
      if (surLigne) {
        // Une ligne qui ouvre sa propre fenêtre : la fiche générique du tableau de bord
        // (admin.js, ligneCliquable) ne s'ouvre pas en plus
        r.tabIndex = 0;
        r.className = 'gs-cpt__ligne';
        r.setAttribute('data-fiche-ignorer', '');
        r.addEventListener('click', function () { surLigne(i); });
        r.addEventListener('keydown', function (e) {
          if (e.key !== 'Enter') return;
          e.preventDefault();
          e.stopPropagation();
          surLigne(i);
        });
      }
      tb.appendChild(r);
    });
    t.appendChild(tb);
    if (pied) {
      var tf = el('tfoot');
      var rp = el('tr');
      pied.forEach(function (v) {
        var td = el('td', null, v === null || v === undefined ? '' : String(v));
        if (estNombre(v)) td.className = 'gs-cpt__nombre';
        rp.appendChild(td);
      });
      tf.appendChild(rp);
      t.appendChild(tf);
    }
    cadre.appendChild(t);
    return cadre;
  }
  function vide(texte) { return el('p', 'gs-admin-vide', texte); }
  function actionsLigne(boutons) {
    var d = el('div', 'gs-cpt__gestes');
    boutons.forEach(function (b) { if (b) d.appendChild(b); });
    return d;
  }

  // Une période (du … au), appliquée à la demande
  function barrePeriode(du, au, appliquer, plus) {
    var barre = el('div', 'gs-apercu__barre gs-ai__barre');
    function champ(libelle, valeur) {
      var l = el('label', 'gs-apercu__choix');
      l.appendChild(el('span', null, libelle));
      var i = el('input', 'gs-admin-date');
      i.type = 'date';
      i.value = valeur;
      l.appendChild(i);
      barre.appendChild(l);
      return i;
    }
    var iDu = champ('Du', du), iAu = champ('Au', au);
    barre.appendChild(bouton('Appliquer', function () { appliquer(iDu.value, iAu.value); }, true));
    (plus || []).forEach(function (b) { barre.appendChild(b); });
    return barre;
  }

  // Un fichier CSV des lignes déjà lues dans la base (rien n'est recalculé)
  function telechargerCsv(nom, entetes, lignes) {
    function cellule(v) {
      var t = typeof v === 'number' ? String(v).replace('.', ',') : String(v == null ? '' : v);
      return /[;"\n\r]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t;
    }
    var texte = '﻿' + [entetes].concat(lignes).map(function (l) { return l.map(cellule).join(';'); }).join('\r\n');
    var a = el('a');
    a.href = URL.createObjectURL(new Blob([texte], { type: 'text/csv;charset=utf-8' }));
    a.download = 'goship-comptabilite-' + nom + '-' + aujourdhui() + '.csv';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }

  /* ---- La fenêtre des formulaires ---------------------------------------------- */
  var dlgForm = $('[data-dialogue="compta-formulaire"]');
  var form = $('form[data-form="compta"]', dlgForm);
  var formEnCours = null;
  function erreurForm(texte) {
    var p = $('[data-form-erreur]', form);
    p.textContent = texte || '';
    p.hidden = !texte;
  }
  // o : { titre, sousTitre, aide, bouton, champs: [{ nom, libelle, type, options, valeur, requis, aide }],
  //       envoyer(valeurs) → Promise du message de réussite }
  function formulaire(o) {
    formEnCours = o;
    form.reset();
    erreurForm('');
    ecrire($('[data-cpt-titre]', dlgForm), o.titre);
    ecrire($('[data-cpt-sous-titre]', dlgForm), o.sousTitre || '');
    ecrire($('[data-cpt-aide]', dlgForm), o.aide || '');
    $('[data-cpt-aide]', dlgForm).hidden = !o.aide;
    $('[data-cpt-valider]', dlgForm).textContent = o.bouton;
    var zone = $('[data-cpt-champs]', dlgForm);
    zone.textContent = '';
    o.champs.forEach(function (c, i) {
      var id = 'cpt-champ-' + i;
      var bloc = el('div', c.type === 'case' ? 'gs-case' : 'gs-champ');
      var champ;
      if (c.type === 'select') {
        champ = el('select');
        (c.options || []).forEach(function (op) {
          var opt = el('option', null, op[1]);
          opt.value = op[0];
          champ.appendChild(opt);
        });
      } else if (c.type === 'texte-long') {
        champ = el('textarea');
        champ.rows = 3;
        champ.maxLength = 300;
      } else {
        champ = el('input');
        champ.type = c.type === 'case' ? 'checkbox' : (c.type || 'text');
        if (c.type === 'montant') { champ.type = 'text'; champ.inputMode = 'decimal'; champ.autocomplete = 'off'; }
      }
      champ.id = id;
      champ.name = c.nom;
      if (c.valeur !== undefined && c.valeur !== null) {
        if (c.type === 'case') champ.checked = !!c.valeur; else champ.value = c.valeur;
      }
      if (c.type === 'case') {
        bloc.appendChild(champ);
        bloc.appendChild(ecrire(el('span'), c.libelle));
      } else {
        var lab = ecrire(el('label'), c.libelle);
        lab.htmlFor = id;
        if (!c.requis) { lab.appendChild(document.createTextNode(' ')); lab.appendChild(el('span', 'gs-facultatif', '(facultatif)')); }
        bloc.appendChild(lab);
        bloc.appendChild(champ);
      }
      if (c.aide) bloc.appendChild(aide(c.aide));
      zone.appendChild(bloc);
    });
    dlgForm.showModal();
    var premier = $('input, select, textarea', zone);
    if (premier) premier.focus();
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!formEnCours) return;
    erreurForm('');
    var valeurs = {}, manque = null;
    formEnCours.champs.forEach(function (c) {
      var champ = form.elements[c.nom];
      var v = c.type === 'case' ? champ.checked : String(champ.value || '').trim();
      if (c.type === 'montant' && v) v = v.replace(/\s/g, '').replace(',', '.');
      if (c.requis && v === '' && !manque) manque = c.libelle;
      valeurs[c.nom] = v;
    });
    if (manque) { erreurForm('Remplissez tous les champs obligatoires.'); return; }
    var b = $('[data-cpt-valider]', dlgForm);
    b.disabled = true;
    formEnCours.envoyer(valeurs).then(function (message) {
      dlgForm.close();
      if (message) toast(message);
      afficher();
    }).catch(function (err) {
      erreurForm(messageErreur(err));
    }).then(function () { b.disabled = false; });
  });
  // Un motif seul (clôturer, extourner, rejeter…)
  function demanderMotif(titre, aideTexte, boutonTexte, envoyer, avecDate) {
    var champs = [{ nom: 'motif', libelle: 'Motif', type: 'texte-long', requis: true, aide: 'Au moins 5 caractères, gardé au journal.' }];
    if (avecDate) champs.push({ nom: 'date', libelle: 'Date', type: 'date', aide: 'Vide : aujourd’hui.' });
    formulaire({ titre: titre, aide: aideTexte, bouton: boutonTexte, champs: champs, envoyer: envoyer });
  }

  /* ---- Une écriture -------------------------------------------------------------- */
  var dlgEcr = $('[data-dialogue="compta-ecriture"]');
  function ouvrirEcriture(id) {
    C.ecriture(id).then(function (e) {
      if (!e) { toast('Écriture introuvable.', true); return; }
      ecrire($('[data-cpt-ecriture-titre]', dlgEcr), e.numero ? ['Écriture n°', ' ' + e.numero] : 'Brouillon');
      ecrire($('[data-cpt-ecriture-sous-titre]', dlgEcr),
        [jour(e.date), ' · ', ORIGINES[e.origine] || e.origine, ' · ', STATUTS[e.statut] || e.statut]);
      var corps = $('[data-cpt-ecriture-corps]', dlgEcr);
      corps.textContent = '';
      corps.appendChild(el('p', 'gs-cpt__libelle', e.libelle));
      if (e.motif) corps.appendChild(aide(['Motif :', ' ', e.motif]));
      if (e.extourne_de) corps.appendChild(aide('Extourne d’une écriture précédente.'));
      if (e.extournee_par) corps.appendChild(aide('Cette écriture a été extournée.'));
      corps.appendChild(tableau(
        ['Compte', 'Libellé', 'Devise', 'Débit', 'Crédit', 'Taux (DOP pour 1)', 'Débit DOP', 'Crédit DOP'],
        (e.lignes || []).map(function (l) {
          return [[l.compte, ' · ', l.compte_nom], l.libelle || '', l.devise,
                  Number(l.debit) ? montant(l.debit, l.devise) : '', Number(l.credit) ? montant(l.credit, l.devise) : '',
                  l.dop_par_unite === null || l.dop_par_unite === undefined ? '—' : String(l.dop_par_unite).replace('.', ','),
                  l.debit_dop === null ? '—' : (Number(l.debit_dop) ? montant(l.debit_dop) : ''),
                  l.credit_dop === null ? '—' : (Number(l.credit_dop) ? montant(l.credit_dop) : '')];
        }), null, e.total_dop !== null ? ['', '', '', '', '', 'Total', montant(e.total_dop), montant(e.total_dop)] : null));
      if (e.statut === 'brouillon') corps.appendChild(aide('Un brouillon n’entre dans aucun total. Il se publie quand son taux de change vérifié existe et que sa période est ouverte.'));
      var actions = $('[data-cpt-ecriture-actions]', dlgEcr);
      actions.textContent = '';
      if (peut('accounting.post') && e.statut === 'brouillon') {
        actions.appendChild(bouton('Publier', function (b) {
          b.disabled = true;
          C.publier(e.id).then(function () { toast('Écriture publiée.'); dlgEcr.close(); afficher(); })
            .catch(function (err) { toast(messageErreur(err), true); b.disabled = false; });
        }, true));
      }
      if (peut('accounting.post') && e.statut === 'publiee' && e.origine !== 'extourne' && !e.extournee_par) {
        actions.appendChild(bouton('Extourner', function () {
          dlgEcr.close();
          demanderMotif(['Extourner l’écriture n°', ' ' + e.numero],
            'Une écriture publiée ne se modifie pas : son extourne passe l’écriture inverse, aux mêmes taux. Corrigez ensuite par une nouvelle écriture.',
            'Extourner', function (v) {
              return C.extourner(e.id, v.motif, v.date || undefined).then(function () { return 'Écriture extournée.'; });
            }, true);
        }));
      }
      // Créé ici, après le chargement : admin.js n'a pas branché ce bouton, il ferme lui-même
      // (rien n'est saisi dans cette fenêtre, aucune question à poser)
      var fermer = el('button', 'gs-bouton gs-bouton--contour', 'Fermer');
      fermer.type = 'button';
      fermer.setAttribute('data-cpt-fermer', '');
      fermer.addEventListener('click', function () { dlgEcr.close(); });
      actions.appendChild(fermer);
      if (!dlgEcr.open) dlgEcr.showModal();
    }).catch(function (err) { toast(messageErreur(err), true); });
  }

  /* ---- L'état de l'onglet ------------------------------------------------------- */
  var droits = [];
  function peut(p) { return droits.indexOf(p) >= 0; }
  var etat = { onglet: 'synthese', du: debutMois(), au: aujourdhui(), filtres: { statut: '', texte: '' }, page: 1,
               pageFF: 1, statutDepense: '', annee: Number(aujourdhui().slice(0, 4)), client: null, requete: 0 };
  var corps = $('[data-cpt-corps]', vue);
  var message = $('[data-cpt-message]', vue);
  var plan = null;   // le plan comptable, lu une fois par ouverture (listes des formulaires)

  function dire(texte) { message.textContent = texte || ''; message.hidden = !texte; }

  function comptesDe(filtre) {
    return (plan || []).filter(function (c) { return c.actif && filtre(c); })
      .map(function (c) { return [c.code, c.code + ' · ' + c.nom + (c.devise ? ' (' + c.devise + ')' : '')]; });
  }
  function lirePlan() {
    return plan ? Promise.resolve(plan) : C.plan().then(function (p) { plan = p || []; return plan; });
  }

  var ONGLETS = {};
  function afficher() {
    var n = ++etat.requete;
    dire('');
    vue.setAttribute('aria-busy', 'true');
    return (ONGLETS[etat.onglet] || ONGLETS.synthese)().then(function (noeuds) {
      if (n !== etat.requete) return;
      corps.textContent = '';
      noeuds.forEach(function (x) { if (x) corps.appendChild(x); });
    }).catch(function (err) {
      if (n !== etat.requete) return;
      corps.textContent = '';
      dire(messageErreur(err));
    }).then(function () { if (n === etat.requete) vue.removeAttribute('aria-busy'); });
  }

  /* ---- Vue d'ensemble ------------------------------------------------------------ */
  ONGLETS.synthese = function () {
    return C.etat().then(function (s) {
      if (s && s.demo) throw { code: 'DEMO_COMPTA' };
      var noeuds = [barrePeriode(etat.du, etat.au, function (du, au) { etat.du = du; etat.au = au; afficher(); })];
      if (!s.demarre_le) {
        var b = bloc('La comptabilité n’est pas démarrée', [peut('accounting.manage') ? bouton('Démarrer la comptabilité', function () {
          formulaire({
            titre: 'Démarrer la comptabilité',
            aide: 'À partir de cette date, chaque facture et chaque paiement passent leurs écritures d’eux-mêmes. Les factures encore dues à cette date entrent pour leur reste dû. La date se fixe une fois pour toutes.',
            bouton: 'Démarrer',
            champs: [{ nom: 'date', libelle: 'Date de démarrage', type: 'date', requis: true, valeur: aujourdhui() },
                     { nom: 'motif', libelle: 'Motif', type: 'texte-long', requis: true }],
            envoyer: function (v) { return C.demarrer(v.date, v.motif).then(function () { return 'Comptabilité démarrée.'; }); }
          });
        }, true) : null]);
        b.appendChild(aide('Tant qu’elle n’est pas démarrée, aucune écriture automatique n’est passée : factures et paiements continuent sans rien changer.'));
        noeuds.push(b);
        return noeuds;
      }
      // Le tableau en cartes (outils/supabase-compta-tableau.sql) ; une base qui n'a pas encore
      // compta_tableau garde l'ancienne vue d'ensemble, sans rien perdre
      return tableauDeBord(s, noeuds).catch(function (err) {
        if (err && err.code === 'absent') return syntheseClassique(s, noeuds);
        throw err;
      });
    });
  };

  // L'estimation par colis facturés (compta_envois) : une estimation, jamais une écriture
  function blocEstimation(env) {
    var b = bloc('Estimation par colis facturés');
    b.appendChild(aide('Une estimation, pas une écriture : produit des colis facturés sur la période, converti au taux du jour de leur facture, moins leur coût calculé chez le transporteur.'));
    b.appendChild(chiffres([
      { titre: 'Colis', valeur: String(env.colis),
        detail: env.cout_a_saisir ? ['Coûts à saisir (maritime…) :', ' ' + env.cout_a_saisir] : '', alerte: env.cout_a_saisir > 0 },
      { titre: 'Produit', valeur: montant(env.produit_usd, 'USD'),
        detail: env.sans_taux ? [montant(env.produit_dop, 'DOP') + ' · ', 'Sans taux :', ' ' + env.sans_taux] : montant(env.produit_dop, 'DOP') },
      { titre: 'Coût calculé', valeur: montant(env.cout_dop, 'DOP') },
      { titre: 'Marge brute estimée', valeur: montant(env.marge_brute_estimee_dop, 'DOP') }
    ]));
    return b;
  }

  // L'état de la comptabilité : démarrage, écritures en attente, anomalies, et les deux gestes
  function blocEtat(s) {
    var b = bloc('État', [
      s.en_attente && peut('accounting.post') ? bouton('Publier ce qui attend', function (b) {
        b.disabled = true;
        C.publierEnAttente().then(function () { toast('Publication terminée.'); afficher(); })
          .catch(function (err) { toast(messageErreur(err), true); b.disabled = false; });
      }) : null,
      peut('accounting.manage') ? bouton('Rattraper', function (b) {
        b.disabled = true;
        C.rattraper().then(function () { toast('Rattrapage terminé.'); afficher(); })
          .catch(function (err) { toast(messageErreur(err), true); b.disabled = false; });
      }) : null]);
    b.appendChild(chiffres([
      { titre: 'Démarrée le', valeur: jour(s.demarre_le), detail: ['Devise de la comptabilité :', ' ' + s.devise] },
      { titre: 'En attente', valeur: String(s.en_attente), detail: 'Écritures en brouillon (taux de change ou période)', alerte: s.en_attente > 0 },
      { titre: 'Anomalies notées', valeur: String(s.anomalies), detail: 'Rien n’a bloqué une facture ni un paiement', alerte: s.anomalies > 0 }
    ]));
    return b;
  }

  // L'ancienne vue d'ensemble, en blocs de chiffres : pour une base qui n'a pas encore
  // compta_tableau (outils/supabase-compta-tableau.sql)
  function syntheseClassique(s, noeuds) {
    return Promise.all([C.margeBrute(etat.du, etat.au), C.changeRealise(etat.du, etat.au), C.creances(), C.dettes(), C.tresorerie()])
      .then(function (r) {
        var mb = r[0], ch = r[1], cr = r[2], de = r[3], tr = r[4], k = mb.comptabilisee, env = mb.envois;
        var etatB = blocEtat(s);
        var resB = bloc(mb.libelle);
        resB.appendChild(aide(['Du', ' ' + jour(mb.du) + ' ', 'au', ' ' + jour(mb.au) + ' · ' + mb.devise + ' · ', 'Écritures publiées.', ' ',
                               'Revenu compté à l’encaissement, coût du transporteur au paiement.', ' ',
                               'Ni loyers, ni salaires, ni taxes : ce n’est pas le bénéfice net.']));
        resB.appendChild(chiffres([
          { titre: 'Produits', valeur: montant(k.produits, 'DOP'),
            detail: ['Transport', ' ' + montant(k.produits_transport, 'DOP') + ' · ', 'Frais de service', ' ' + montant(k.produits_frais_service, 'DOP')] },
          { titre: 'Coût du transporteur', valeur: montant(k.cout_transporteur, 'DOP') },
          { titre: 'Marge brute', valeur: montant(k.marge_brute, 'DOP'), detail: k.marge_pct === null ? '' : String(k.marge_pct).replace('.', ',') + ' %' },
          { titre: 'Change réalisé', valeur: montant(ch.net, 'DOP'),
            detail: ['Gains', ' ' + montant(ch.gains, 'DOP') + ' · ', 'Pertes', ' ' + montant(ch.pertes, 'DOP')] }
        ]));
        var estB = blocEstimation(env);
        var argentB = bloc('Argent et dettes');
        argentB.appendChild(chiffres([
          { titre: 'Trésorerie disponible', valeur: montant(tr.total_dop, 'DOP'), detail: 'Caisse, banques, portefeuilles (publié). Les créances n’en font pas partie.' },
          { titre: 'Les clients doivent', valeur: montant(cr.total, 'USD'), detail: cr.concorde ? 'Concorde avec le compte Clients' : 'Ne concorde pas avec le compte Clients', alerte: !cr.concorde },
          { titre: 'Dû aux fournisseurs', valeur: parDevise(de.totaux) }
        ]));
        return noeuds.concat([etatB, resB, estB, argentB]);
      });
  }

  /* ---- Le tableau en cartes (vue d'ensemble) ------------------------------------------
     Une lecture, compta_tableau (outils/supabase-compta-tableau.sql), donne les chiffres de
     tête, leurs séries jour par jour, la marge brute, les échéances et les dernières écritures,
     avec les définitions des états financiers (écritures publiées, DOP). La page ne fait que
     les dessiner (graphiques.js) : aucune somme, aucune moyenne, aucun taux calculé ici. */
  var G = window.GoshipGraphiques;
  var ICONES = {
    tresorerie: '<rect x="2" y="6" width="20" height="14" rx="3"/><path d="M2 10h20"/><path d="M16 15h2"/>',
    produits: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
    charges: '<path d="M3 7l6 6 4-4 8 8"/><path d="M15 17h6v-6"/>',
    resultat: '<path d="M12 3v18"/><path d="M5 7h14"/><path d="M5 7l-3 7a3.5 3.5 0 0 0 6 0z"/><path d="M19 7l-3 7a3.5 3.5 0 0 0 6 0z"/>',
    creances: '<circle cx="9" cy="8" r="4"/><path d="M2 21v-1a6 6 0 0 1 6-6h2a6 6 0 0 1 6 6v1"/><path d="M19 8v6M16 11h6"/>',
    dettes: '<path d="M3 7h11v9H3z"/><path d="M14 10h4l3 3v3h-7"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>'
  };
  function icone(nom, classe) {
    var c = el('span', 'gs-ai__icone ' + (classe || ''));
    c.setAttribute('aria-hidden', 'true');
    c.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" '
      + 'stroke-linecap="round" stroke-linejoin="round" focusable="false">' + (ICONES[nom] || '') + '</svg>';
    return c;
  }
  // 0,1234 → « +12,3 % » (la variation reçue de la base, déjà une fraction)
  function pourcent(f, signe) {
    if (f === null || f === undefined) return '—';
    var t = Math.abs(f * 100).toFixed(1).replace('.', ',') + ' %';
    return (f > 0 && signe ? '+' : f < 0 ? '−' : '') + t;
  }
  // L'échelle d'un axe : 12 500 → « 12,5 k », 2 000 000 → « 2 M » (place à l'écran seulement)
  function compact(v) {
    var a = Math.abs(v), s = v < 0 ? '−' : '';
    if (a >= 1e6) return s + String(+(a / 1e6).toFixed(1)).replace('.', ',') + ' M';
    if (a >= 1e3) return s + String(+(a / 1e3).toFixed(1)).replace('.', ',') + ' k';
    return s + String(+a.toFixed(0));
  }
  function dop(n) { return montant(n, 'DOP'); }

  // Une carte de chiffre : pictogramme, titre, valeur, variation contre la période précédente,
  // petite tendance. o.inverse : une hausse est une mauvaise nouvelle (charges, dettes).
  function carteChiffre(titre, mesure, o) {
    var c = el('article', 'gs-ai__carte gs-ai__l3' + (o.alerte ? ' is-alerte' : ''));
    c.setAttribute('data-cpt-carte', o.cle);
    var tete = el('div', 'gs-ai__carte-tete');
    tete.appendChild(icone(o.icone, o.classe));
    tete.appendChild(ecrire(el('h3', 'gs-ai__titre'), titre));
    c.appendChild(tete);
    c.appendChild(el('p', 'gs-ai__valeur', dop(mesure.valeur)));
    var v = el('p', 'gs-ai__variation' + (o.inverse ? ' is-inverse' : ''));
    if (mesure.variation === null || mesure.variation === undefined) {
      ecrire(v, [el('span', 'gs-ai__delta', '—'), ' ', 'contre la période précédente', ' (' + dop(mesure.precedente) + ')']);
    } else {
      v.classList.add(mesure.variation > 0 ? 'is-hausse' : mesure.variation < 0 ? 'is-baisse' : 'is-stable');
      ecrire(v, [el('span', 'gs-ai__delta', pourcent(mesure.variation, true)), ' ', 'contre la période précédente',
                 ' (' + dop(mesure.precedente) + ')']);
    }
    c.appendChild(v);
    var t = G.tendance(o.serie, o.cle, o.classe);
    if (t) c.appendChild(t);
    if (o.note) c.appendChild(ecrire(el('p', 'gs-ai__raison'), o.note));
    return c;
  }
  function lienRubrique(texte, nom) {
    return bouton(texte, function () { choisir(nom); });
  }

  function tableauDeBord(s, noeuds) {
    if (!G) return Promise.reject({ code: 'absent' });
    return Promise.all([C.tableau(etat.du, etat.au), C.margeBrute(etat.du, etat.au), C.changeRealise(etat.du, etat.au),
                        C.creances(), C.dettes()])
      .then(function (r) {
        var t = r[0], mb = r[1], ch = r[2], cr = r[3], de = r[4], k = t.cles, jours = t.jours || [];
        var periode = ['Du', ' ' + jour(t.du) + ' ', 'au', ' ' + jour(t.au)];
        var precedente = ['Période précédente :', ' ' + jour(t.precedente.du) + ' – ' + jour(t.precedente.au)];
        var bento = el('div', 'gs-ai__bento gs-cpt__tableau-de-bord');

        // 1. Les chiffres de tête
        bento.appendChild(carteChiffre('Trésorerie disponible', k.tresorerie, { cle: 'tresorerie', icone: 'tresorerie', classe: 'is-s3',
          serie: jours, note: 'Caisse, banques, portefeuilles (publié). Les créances n’en font pas partie.' }));
        bento.appendChild(carteChiffre('Produits', k.produits, { cle: 'produits', icone: 'produits', classe: 'is-s1', serie: jours }));
        bento.appendChild(carteChiffre('Charges', k.charges, { cle: 'charges', icone: 'charges', classe: 'is-s2', serie: jours, inverse: true }));
        bento.appendChild(carteChiffre('Résultat', k.resultat, { cle: 'resultat', icone: 'resultat', classe: 'is-s1', serie: jours,
          note: 'Produits moins charges, écritures publiées : ce n’est pas encore le bénéfice net.' }));

        // 2. Produits et charges, jour par jour ; la marge brute en anneau
        bento.appendChild(G.panneau('Produits et charges, jour par jour', G.courbes([
          { nom: 'Produits', classe: 'is-s1', cle: 'produits', points: jours },
          { nom: 'Charges', classe: 'is-s2', cle: 'charges', points: jours }
        ], { titre: 'Produits et charges, jour par jour', format: dop, formatAxe: compact }),
          { classe: 'gs-ai__l8', sous: [periode, ' · DOP · ', 'Écritures publiées.'] }));

        var m = t.marge;
        var anneau = G.anneau(m.taux, 'is-s3');
        anneau.appendChild(el('p', 'gs-ai__valeur', m.taux === null ? '—' : pourcent(m.taux)));
        var detailMarge = el('dl', 'gs-cpt__liste-chiffres');
        [['Produits du transport', dop(m.produits_transport)], ['Coût du transporteur', dop(m.cout_transporteur)],
         ['Marge brute', dop(m.marge_brute)], ['Change réalisé', dop(ch.net)]].forEach(function (x) {
          var d = el('div');
          d.appendChild(el('dt', null, x[0]));
          d.appendChild(el('dd', null, x[1]));
          detailMarge.appendChild(d);
        });
        bento.appendChild(G.panneau(m.libelle, [anneau, detailMarge,
          ecrire(el('p', 'gs-ai__raison'), m.taux === null ? 'Aucun produit du transport sur la période.'
            : 'Part du produit du transport qui reste après le coût du transporteur. Ni loyers, ni salaires, ni taxes : ce n’est pas le bénéfice net.')],
          { classe: 'gs-ai__l4 gs-cpt__marge', gestes: [lienRubrique('États financiers', 'etats')] }));

        // 3. Ce que les clients doivent, ce qui est dû aux fournisseurs ; les produits par compte
        bento.appendChild(carteChiffre('Les clients doivent', k.creances, { cle: 'creances', icone: 'creances', classe: 'is-s1', serie: jours,
          inverse: true, alerte: !cr.concorde,
          note: [montant(cr.total, 'USD') + ' · ', cr.concorde ? 'Concorde avec le compte Clients' : 'Ne concorde pas avec le compte Clients'] }));
        bento.appendChild(carteChiffre('Dû aux fournisseurs', k.dettes, { cle: 'dettes', icone: 'dettes', classe: 'is-s2', serie: jours,
          inverse: true, note: ['En devise d’origine :', ' ' + parDevise(de.totaux)] }));
        var prod = (t.produits_par_compte || []).map(function (p, i) {
          return { nom: p.code + ' · ' + p.nom, valeur: p.montant, classe: ['is-s1', 'is-s2', 'is-s3'][i] || 'is-neutre' };
        });
        bento.appendChild(G.panneau('Produits par compte', prod.length ? G.repartition(prod, { format: dop }) : vide('Aucun produit sur la période.'),
          { classe: 'gs-ai__l6', sous: [periode, ' · DOP'] }));

        // 4. L'argent qui entre et qui sort ; la trésorerie et sa répartition
        bento.appendChild(G.panneau('Entrées et sorties de trésorerie', G.colonnes([
          { nom: 'Entrées', classe: 'is-s3', cle: 'entrees', points: jours },
          { nom: 'Sorties', classe: 'is-s2', cle: 'sorties', points: jours }
        ], { titre: 'Entrées et sorties de trésorerie', format: dop, formatAxe: compact }),
          { classe: 'gs-ai__l6', sous: ['Débits et crédits des comptes de caisse, de banque et de portefeuille (virements entre eux compris).'] }));
        var treso = (t.tresorerie_par_compte || []).map(function (p, i) {
          return { nom: p.code + ' · ' + p.nom, valeur: p.solde, classe: ['is-s3', 'is-s1', 'is-s2'][i] || 'is-neutre' };
        });
        bento.appendChild(G.panneau('Trésorerie, jour par jour', [
          G.courbes([{ nom: 'Trésorerie', classe: 'is-s3', cle: 'tresorerie', points: jours }],
                    { titre: 'Trésorerie, jour par jour', format: dop, formatAxe: compact }),
          treso.length ? G.repartition(treso, { format: dop }) : null],
          { classe: 'gs-ai__l6', sous: ['Solde en fin de journée, puis par compte au', ' ' + jour(t.au)],
            gestes: [lienRubrique('Trésorerie', 'tresorerie')] }));

        // 5. Les échéances des fournisseurs : le calendrier du mois, puis la liste
        var ech = t.echeances || [];
        var marques = {};
        ech.forEach(function (e) {
          var texte = e.fournisseur + ' · ' + e.numero + ' · ' + montant(e.reste, e.devise);
          marques[e.echeance] = marques[e.echeance] ? marques[e.echeance] + ' ; ' + texte : texte;
        });
        var liste = el('ul', 'gs-cpt__echeances');
        ech.forEach(function (e) {
          var li = el('li', 'gs-cpt__echeance' + (e.en_retard ? ' is-retard' : ''));
          li.setAttribute('data-jour', e.echeance);
          li.tabIndex = -1;
          var date = el('span', 'gs-cpt__echeance-date', G.jourCourt(e.echeance));
          var qui = el('span', 'gs-cpt__echeance-qui');
          qui.appendChild(el('b', null, e.fournisseur));
          qui.appendChild(el('span', null, e.numero));
          li.appendChild(date);
          li.appendChild(qui);
          if (e.en_retard) li.appendChild(badge('en_retard', { en_retard: 'En retard' }));
          li.appendChild(el('b', 'gs-cpt__echeance-reste', montant(e.reste, e.devise)));
          liste.appendChild(li);
        });
        var calendrier = G.calendrierMois(t.au.slice(0, 7), marques, {
          titre: 'Échéances des fournisseurs', aujourdhui: aujourdhui(),
          surJour: function (iso) {
            var choisis = $$('[data-jour="' + iso + '"]', liste);
            $$('.gs-cpt__echeance', liste).forEach(function (n) { n.classList.toggle('is-choisi', choisis.indexOf(n) >= 0); });
            if (choisis[0]) { choisis[0].focus(); choisis[0].scrollIntoView({ block: 'nearest' }); }
          }
        });
        bento.appendChild(G.panneau('Échéances des fournisseurs', [calendrier,
          ech.length ? liste : vide('Aucune facture fournisseur à payer d’ici 45 jours.')],
          { classe: 'gs-ai__l6 gs-cpt__echeancier', sous: ['En retard, puis jusqu’à 45 jours après le', ' ' + jour(t.au) + '. ', 'Reste dû dans la devise de la facture.'],
            gestes: [lienRubrique('Fournisseurs', 'fournisseurs')] }));

        // 6. Les dernières écritures publiées : une frise, chaque étape ouvre sa fiche
        var COULEURS_ORIGINE = { automatique: 'is-s1', manuelle: 'is-s2', ouverture: 'is-s3', extourne: 'is-s3' };
        bento.appendChild(G.panneau('Dernières écritures', G.frise((t.dernieres_ecritures || []).map(function (e) {
          return { date: G.jourCourt(e.date), titre: e.libelle, classe: COULEURS_ORIGINE[e.origine] || 'is-s1',
                   detail: [e.numero + ' · ', ORIGINES[e.origine] || e.origine, ' · ' + dop(e.total_dop)],
                   surClic: function () { ouvrirEcriture(e.id); } };
        }), { vide: 'Aucune écriture publiée sur la période.' }),
          { classe: 'gs-ai__l6', sous: [periode, ' · ', 'Écritures publiées.'], gestes: [lienRubrique('Toutes les écritures', 'ecritures')] }));

        var tete = el('p', 'gs-cpt__periode');
        ecrire(tete, [periode, ' · ', precedente, ' · DOP · ', 'Écritures publiées.',
                      t.brouillons_en_attente ? [' ', 'Brouillons non comptés :', ' ' + t.brouillons_en_attente] : '']);
        return noeuds.concat([blocEtat(s), tete, bento, blocEstimation(mb.envois)]);
      });
  }

  /* ---- Écritures ----------------------------------------------------------------- */
  // Une écriture saisie à la main : frais bancaires, correction, soldes d'ouverture… Quatre lignes au
  // plus ici (une écriture plus longue se fait en deux). L'équilibre, les comptes et le taux de change sont
  // vérifiés par la base ; sans taux vérifié, l'écriture reste en brouillon.
  function formulaireEcriture() {
    var comptes = [['', '—']].concat(comptesDe(function () { return true; }));
    var devises = [['DOP', 'DOP'], ['USD', 'USD'], ['HTG', 'HTG']];
    var champs = [
      { nom: 'date', libelle: 'Date', type: 'date', requis: true, valeur: aujourdhui() },
      { nom: 'libelle', libelle: 'Libellé', requis: true },
      { nom: 'origine', libelle: 'Nature', type: 'select', valeur: 'manuelle',
        options: peut('accounting.manage') ? [['manuelle', 'Saisie'], ['ouverture', 'Ouverture']] : [['manuelle', 'Saisie']] }];
    [1, 2, 3, 4].forEach(function (n) {
      champs.push({ nom: 'l' + n + '_compte', libelle: ['Ligne', ' ' + n + ' · ', 'Compte'], type: 'select', options: comptes, requis: n <= 2 });
      champs.push({ nom: 'l' + n + '_devise', libelle: ['Ligne', ' ' + n + ' · ', 'Devise'], type: 'select', options: devises });
      champs.push({ nom: 'l' + n + '_debit', libelle: ['Ligne', ' ' + n + ' · ', 'Débit'], type: 'montant' });
      champs.push({ nom: 'l' + n + '_credit', libelle: ['Ligne', ' ' + n + ' · ', 'Crédit'], type: 'montant' });
    });
    champs.push({ nom: 'publier', libelle: 'Publier tout de suite (sinon : brouillon)', type: 'case', valeur: true });
    formulaire({
      titre: 'Nouvelle écriture',
      aide: 'Chaque ligne a un débit OU un crédit. Le total des débits doit égaler celui des crédits en DOP, au taux vérifié du jour. Une écriture publiée ne se modifie plus : on l’extourne.',
      bouton: 'Enregistrer', champs: champs,
      envoyer: function (v) {
        var lignesE = [];
        [1, 2, 3, 4].forEach(function (n) {
          if (!v['l' + n + '_compte']) return;
          var l = { compte: v['l' + n + '_compte'], devise: v['l' + n + '_devise'] || 'DOP' };
          if (v['l' + n + '_debit']) l.debit = v['l' + n + '_debit'];
          if (v['l' + n + '_credit']) l.credit = v['l' + n + '_credit'];
          lignesE.push(l);
        });
        return C.creerEcriture({ date: v.date, libelle: v.libelle, origine: v.origine, lignes: lignesE }, !!v.publier, nouvelleCle())
          .then(function (e) { return e && e.statut === 'publiee' ? 'Écriture publiée.' : 'Brouillon enregistré.'; });
      }
    });
  }

  ONGLETS.ecritures = function () {
    var f = { statut: etat.filtres.statut, texte: etat.filtres.texte, du: etat.du, au: etat.au };
    return C.ecritures(f, etat.page).then(function (r) {
      var barre = barrePeriode(etat.du, etat.au, function (du, au) { etat.du = du; etat.au = au; etat.page = 1; afficher(); });
      var sel = el('select', 'gs-admin-filtre');
      sel.setAttribute('aria-label', 'Statut');
      [['', 'Tous les statuts'], ['publiee', 'Publiées'], ['brouillon', 'Brouillons']].forEach(function (o) {
        var opt = el('option', null, o[1]); opt.value = o[0]; sel.appendChild(opt);
      });
      sel.value = etat.filtres.statut;
      sel.addEventListener('change', function () { etat.filtres.statut = sel.value; etat.page = 1; afficher(); });
      barre.insertBefore(sel, barre.lastChild);
      var cherche = el('input', 'gs-admin-filtre');
      cherche.type = 'search';
      cherche.placeholder = 'Libellé ou numéro';
      cherche.value = etat.filtres.texte;
      cherche.addEventListener('change', function () { etat.filtres.texte = cherche.value; etat.page = 1; afficher(); });
      barre.insertBefore(cherche, barre.lastChild);
      var lignes = r.ecritures || [];
      var b = bloc('Écritures', [peut('accounting.post') ? bouton('Nouvelle écriture', function () {
        lirePlan().then(formulaireEcriture);
      }, true) : null, bouton('CSV / Excel', function () {
        telechargerCsv('ecritures', ['Numéro', 'Date', 'Libellé', 'Origine', 'Statut', 'Total DOP'],
          lignes.map(function (e) { return [e.numero || '', e.date, e.libelle, ORIGINES[e.origine] || e.origine, STATUTS[e.statut] || e.statut, e.total_dop]; }));
      })], r.total);
      b.appendChild(aide(['Devise :', ' ' + r.devise_comptable + ' · ', 'Cliquez une écriture pour voir ses lignes dans leur devise et en DOP.']));
      if (!lignes.length) b.appendChild(vide('Aucune écriture pour ces critères.'));
      else b.appendChild(tableau(['N°', 'Date', 'Libellé', 'Origine', 'Statut', 'Total DOP'], lignes.map(function (e) {
        var st = badge(e.statut, STATUTS);
        if (e.extournee) { var d = el('span'); d.appendChild(st); d.appendChild(document.createTextNode(' ')); d.appendChild(el('span', 'gs-badge gs-badge--facture-annulee', 'Extournée')); st = d; }
        return [e.numero || '—', jour(e.date), e.libelle, ORIGINES[e.origine] || e.origine, st, montant(e.total_dop)];
      }), function (i) { ouvrirEcriture(lignes[i].id); }));
      var pages = Math.max(1, Math.ceil(r.total / r.par_page));
      if (pages > 1) {
        b.appendChild(actionsLigne([
          etat.page > 1 ? bouton('Précédente', function () { etat.page--; afficher(); }) : null,
          ecrire(el('span', 'gs-champ__aide'), ['Page', ' ' + etat.page + ' / ' + pages]),
          etat.page < pages ? bouton('Suivante', function () { etat.page++; afficher(); }) : null]));
      }
      return [barre, b];
    });
  };

  /* ---- Balance -------------------------------------------------------------------- */
  ONGLETS.balance = function () {
    return C.balance(etat.du, etat.au).then(function (r) {
      var lignes = r.comptes || [];
      var b = bloc('Balance de vérification', [bouton('CSV / Excel', function () {
        telechargerCsv('balance', ['Compte', 'Intitulé', 'Classe', 'Débit DOP', 'Crédit DOP', 'Solde DOP'],
          lignes.map(function (c) { return [c.code, c.nom, CLASSES[c.classe] || c.classe, c.debit, c.credit, c.solde]; }));
      })]);
      var et = el('span', 'gs-badge ' + (r.equilibree ? 'gs-badge--facture-payee' : 'gs-badge--incident'), r.equilibree ? 'Équilibrée' : 'Déséquilibrée');
      var p = aide(['Du', ' ' + jour(r.du) + ' ', 'au', ' ' + jour(r.au) + ' · ' + r.devise + ' · ', 'Écritures publiées seulement.', ' ']);
      p.appendChild(et);
      b.appendChild(p);
      if (!lignes.length) b.appendChild(vide('Aucune écriture publiée sur cette période.'));
      else b.appendChild(tableau(['Compte', 'Intitulé', 'Classe', 'Débit', 'Crédit', 'Solde'], lignes.map(function (c) {
        return [c.code, c.nom, CLASSES[c.classe] || c.classe, montant(c.debit), montant(c.credit), montant(c.solde)];
      }), null, ['', 'Total', '', montant(r.total_debit), montant(r.total_credit), '']));
      return [barrePeriode(etat.du, etat.au, function (du, au) { etat.du = du; etat.au = au; afficher(); }), b];
    });
  };

  /* ---- Clients -------------------------------------------------------------------- */
  function compteClient(id) {
    return C.compteClient(id).then(function (r) {
      var b = bloc('Compte du client');
      b.appendChild(el('p', 'gs-cpt__libelle', (r.client && ((r.client.code ? r.client.code + ' · ' : '') + (r.client.nom || ''))) || '—'));
      b.appendChild(chiffres([
        { titre: 'Reste dû (factures)', valeur: montant(r.reste_du_usd, 'USD') },
        { titre: 'Solde du compte Clients', valeur: montant(r.solde_comptable_usd, 'USD'),
          detail: r.concorde ? 'Concorde avec les factures' : 'Ne concorde pas avec les factures', alerte: !r.concorde }
      ]));
      b.appendChild(el('h3', 'gs-cpt__sous-titre', 'Factures'));
      b.appendChild((r.factures || []).length ? tableau(['Facture', 'Date', 'Montant', 'Payé', 'Reste dû', 'Statut'],
        r.factures.map(function (f) { return [f.numero || '—', jour(f.date), montant(f.montant_usd, 'USD'), montant(f.paye_usd, 'USD'), montant(f.reste_usd, 'USD'), STATUTS_FACTURE[f.statut] || f.statut]; }))
        : vide('Aucune facture.'));
      b.appendChild(el('h3', 'gs-cpt__sous-titre', 'Paiements'));
      b.appendChild(aide('Un paiement MonCash, NatCash ou Azul reçu en gourdes ou en pesos : notez la devise réellement reçue, l’écriture est refaite (gain ou perte de change à part).'));
      b.appendChild((r.paiements || []).length ? tableau(['Date', 'Montant', 'Moyen', 'Annulé', ''],
        r.paiements.map(function (p) {
          return [jour(p.date), montant(p.montant_usd, 'USD'), p.moyen, p.annule ? 'Oui' : 'Non',
                  !p.annule && peut('payments.create') ? bouton('Devise reçue', function () {
                    formulaire({
                      titre: 'Devise reçue', sousTitre: [montant(p.montant_usd, 'USD') + ' · ', p.moyen],
                      aide: 'Ce qui est vraiment entré en caisse. Une seule fois par paiement ; pour corriger, annulez le paiement et enregistrez-le de nouveau.',
                      bouton: 'Enregistrer',
                      champs: [{ nom: 'devise', libelle: 'Devise', type: 'select', requis: true, options: [['HTG', 'HTG — gourde'], ['DOP', 'DOP — peso']] },
                               { nom: 'montant', libelle: 'Montant reçu', type: 'montant', requis: true },
                               { nom: 'note', libelle: 'Note', type: 'text' }],
                      envoyer: function (v) {
                        return C.noterDeviseRecue(p.id, v.devise, Number(v.montant), v.note).then(function () { etat.client = id; return 'Devise reçue notée.'; });
                      }
                    });
                  }) : ''];
        })) : vide('Aucun paiement.'));
      return b;
    });
  }
  ONGLETS.clients = function () {
    return C.creances().then(function (r) {
      var b = bloc('Ce que doivent les clients');
      var et = el('span', 'gs-badge ' + (r.concorde ? 'gs-badge--facture-payee' : 'gs-badge--incident'), r.concorde ? 'Concorde avec le compte Clients' : 'Ne concorde pas avec le compte Clients');
      var p = aide(['Au', ' ' + jour(r.au) + ' · ' + r.devise + ' · ', 'Par ancienneté de la facture.', ' ',
                    'Total :', ' ' + montant(r.total, 'USD') + ' · ', 'Compte Clients :', ' ' + montant(r.compte_clients_usd, 'USD') + ' ']);
      p.appendChild(et);
      b.appendChild(p);
      var lignes = r.clients || [];
      b.appendChild(lignes.length ? tableau(['Client', '0–30 j', '31–60 j', '61–90 j', 'Plus de 90 j', 'Total'], lignes.map(function (c) {
        return [(c.code ? c.code + ' · ' : '') + (c.nom || ''), montant(c.j0_30), montant(c.j31_60), montant(c.j61_90), montant(c.j90_plus), montant(c.total, 'USD')];
      }), function (i) { etat.client = lignes[i].client_id; afficher(); }) : vide('Aucune créance.'));
      var noeuds = [b];
      // Un client précis : par sa ligne ci-dessus, ou par une recherche
      var rech = bloc('Le compte d’un client');
      var ligne = el('div', 'gs-apercu__barre');
      var champ = el('input', 'gs-admin-filtre');
      champ.type = 'search';
      champ.placeholder = 'Code GSE, nom, téléphone…';
      ligne.appendChild(champ);
      var choix = el('div', 'gs-cpt__gestes');
      ligne.appendChild(bouton('Chercher', function () {
        API.admin.clients({ recherche: champ.value, parPage: 8 }).then(function (x) {
          choix.textContent = '';
          (x.lignes || []).forEach(function (c) {
            choix.appendChild(bouton((c.code || '') + ' · ' + (c.nom_complet || ''), function () { etat.client = c.id; afficher(); }));
          });
          if (!(x.lignes || []).length) choix.appendChild(el('span', 'gs-champ__aide', 'Aucun client trouvé.'));
        }).catch(function (err) { toast(messageErreur(err), true); });
      }, true));
      rech.appendChild(ligne);
      rech.appendChild(choix);
      noeuds.push(rech);
      if (!etat.client) return noeuds;
      return compteClient(etat.client).then(function (x) { return noeuds.concat([x]); });
    });
  };

  /* ---- Fournisseurs --------------------------------------------------------------- */
  function nouvelleFacture(fournisseurs) {
    lirePlan().then(function () {
      formulaire({
        titre: 'Nouvelle facture fournisseur',
        aide: 'La dette est notée maintenant ; la charge le sera au paiement. Le même numéro chez le même fournisseur est refusé (doublon).',
        bouton: 'Enregistrer la facture',
        champs: [
          { nom: 'fournisseur', libelle: 'Fournisseur', type: 'select', requis: true,
            options: fournisseurs.filter(function (s) { return s.actif; }).map(function (s) { return [s.id, s.nom + ' · ' + s.devise]; }) },
          { nom: 'numero', libelle: 'Numéro de la facture du fournisseur', requis: true },
          { nom: 'date', libelle: 'Date de la facture', type: 'date', requis: true, valeur: aujourdhui() },
          { nom: 'echeance', libelle: 'Échéance', type: 'date' },
          { nom: 'devise', libelle: 'Devise', type: 'select', options: [['', 'Celle du fournisseur'], ['DOP', 'DOP'], ['USD', 'USD'], ['HTG', 'HTG']] },
          { nom: 'montant', libelle: 'Montant', type: 'montant', requis: true },
          { nom: 'compte_charge', libelle: 'Compte de charge', type: 'select',
            options: [['', 'Celui du fournisseur']].concat(comptesDe(function (c) { return c.classe === 'charge'; })) },
          { nom: 'description', libelle: 'Description' },
          { nom: 'piece', libelle: 'Pièce jointe (lien ou nom du fichier)' }
        ],
        envoyer: function (v) {
          var cle = nouvelleCle();
          return C.enregistrerFactureFournisseur(v, cle).then(function () { return 'Facture enregistrée.'; });
        }
      });
    });
  }
  ONGLETS.fournisseurs = function () {
    return Promise.all([C.fournisseurs(), C.facturesFournisseurs({}, etat.pageFF), C.dettes()]).then(function (r) {
      var fournisseurs = r[0] || [], ff = r[1], de = r[2];
      var b1 = bloc('Fournisseurs', [
        peut('accounting.post') ? bouton('Nouveau fournisseur', function () {
          lirePlan().then(function () {
            formulaire({
              titre: 'Nouveau fournisseur', bouton: 'Créer',
              champs: [{ nom: 'nom', libelle: 'Nom', requis: true },
                       { nom: 'type', libelle: 'Type', type: 'select', options: [['autre', 'Autre'], ['transporteur', 'Transporteur']] },
                       { nom: 'devise', libelle: 'Devise de ses factures', type: 'select', options: [['DOP', 'DOP'], ['USD', 'USD'], ['HTG', 'HTG']] },
                       { nom: 'identifiant_fiscal', libelle: 'RNC ou identifiant fiscal', aide: 'Tel qu’il figure sur ses factures : jamais inventé.' },
                       { nom: 'compte_charge', libelle: 'Compte de charge par défaut', type: 'select',
                         options: [['', 'Automatique (transporteur : 5100)']].concat(comptesDe(function (c) { return c.classe === 'charge'; })) }],
              envoyer: function (v) { return C.creerFournisseur(v).then(function () { return 'Fournisseur créé.'; }); }
            });
          });
        }) : null,
        peut('accounting.post') && fournisseurs.length ? bouton('Nouvelle facture', function () { nouvelleFacture(fournisseurs); }, true) : null]);
      b1.appendChild(fournisseurs.length ? tableau(['Fournisseur', 'Type', 'Devise', 'Factures à payer', 'Reste dû'], fournisseurs.map(function (s) {
        return [s.nom, TYPES_FOURNISSEUR[s.type] || s.type, s.devise, String(s.factures_a_payer), parDevise(s.reste_du)];
      })) : vide('Aucun fournisseur.'));
      var lignes = ff.factures || [];
      var b2 = bloc('Factures fournisseurs', [], ff.total);
      b2.appendChild(lignes.length ? tableau(['Fournisseur', 'Numéro', 'Date', 'Montant', 'Payé', 'Reste', 'Statut', ''], lignes.map(function (f) {
        var gestes = [];
        if (peut('accounting.post') && f.statut === 'a_payer') {
          gestes.push(bouton('Payer', function () {
            lirePlan().then(function () {
              formulaire({
                titre: ['Payer la facture', ' ' + f.numero], sousTitre: [f.fournisseur + ' · ', 'Reste :', ' ' + montant(f.reste, f.devise)],
                aide: 'La charge est comptée au paiement. Jamais plus que le reste dû.',
                bouton: 'Enregistrer le paiement',
                champs: [{ nom: 'montant', libelle: 'Montant', type: 'montant', requis: true, valeur: String(f.reste).replace('.', ','),
                           aide: f.devise },
                         { nom: 'compte_tresorerie', libelle: 'Payé depuis', type: 'select', requis: true,
                           options: comptesDe(function (c) { return c.classe === 'actif' && /^11/.test(c.code) && (!c.devise || c.devise === f.devise); }) },
                         { nom: 'paye_le', libelle: 'Date du paiement', type: 'date', requis: true, valeur: aujourdhui() },
                         { nom: 'reference', libelle: 'Référence (virement, chèque…)' }],
                envoyer: function (v) {
                  return C.payerFactureFournisseur(f.id, v, nouvelleCle()).then(function () { return 'Paiement enregistré.'; });
                }
              });
            });
          }, true));
        }
        if (peut('accounting.post') && f.statut === 'a_payer' && !Number(f.paye)) {
          gestes.push(bouton('Annuler', function () {
            demanderMotif(['Annuler la facture', ' ' + f.numero], 'Sa dette est extournée. Une facture qui a reçu un paiement ne s’annule pas.',
              'Annuler la facture', function (v) { return C.annulerFactureFournisseur(f.id, v.motif).then(function () { return 'Facture annulée.'; }); });
          }));
        }
        return [f.fournisseur, f.numero, jour(f.date), montant(f.montant, f.devise), montant(f.paye, f.devise),
                montant(f.reste, f.devise), badge(f.statut, STATUTS_FF), actionsLigne(gestes)];
      })) : vide('Aucune facture fournisseur.'));
      var pages = Math.max(1, Math.ceil(ff.total / ff.par_page));
      if (pages > 1) {
        b2.appendChild(actionsLigne([
          etat.pageFF > 1 ? bouton('Précédente', function () { etat.pageFF--; afficher(); }) : null,
          ecrire(el('span', 'gs-champ__aide'), ['Page', ' ' + etat.pageFF + ' / ' + pages]),
          etat.pageFF < pages ? bouton('Suivante', function () { etat.pageFF++; afficher(); }) : null]));
      }
      var b3 = bloc('Dettes par ancienneté');
      b3.appendChild(aide(['Au', ' ' + jour(de.au) + ' · ', 'Total dû :', ' ' + parDevise(de.totaux)]));
      b3.appendChild((de.lignes || []).length ? tableau(['Fournisseur', 'Devise', '0–30 j', '31–60 j', '61–90 j', 'Plus de 90 j', 'Total'],
        de.lignes.map(function (x) {
          return [x.fournisseur, x.devise, montant(x.j0_30), montant(x.j31_60), montant(x.j61_90), montant(x.j90_plus), montant(x.total, x.devise)];
        })) : vide('Aucune dette.'));
      return [b1, b2, b3];
    });
  };

  /* ---- Dépenses ------------------------------------------------------------------- */
  ONGLETS.depenses = function () {
    return C.depenses({ statut: etat.statutDepense }, 1).then(function (r) {
      var lignes = r.depenses || [];
      var sel = el('select', 'gs-admin-filtre');
      sel.setAttribute('aria-label', 'Statut');
      [['', 'Tous les statuts'], ['soumise', 'Soumises'], ['approuvee', 'Approuvées'], ['rejetee', 'Rejetées'], ['annulee', 'Annulées']]
        .forEach(function (o) { var opt = el('option', null, o[1]); opt.value = o[0]; sel.appendChild(opt); });
      sel.value = etat.statutDepense;
      sel.addEventListener('change', function () { etat.statutDepense = sel.value; afficher(); });
      var b = bloc('Dépenses', [sel,
        peut('expenses.create') ? bouton('Nouvelle dépense', function () {
          lirePlan().then(function () {
            formulaire({
              titre: 'Nouvelle dépense',
              aide: 'Une dépense déjà payée. Elle est comptée quand l’administrateur l’approuve. La même dépense (bénéficiaire, référence, montant, date) n’entre pas deux fois.',
              bouton: 'Soumettre',
              champs: [{ nom: 'date', libelle: 'Date', type: 'date', requis: true, valeur: aujourdhui() },
                       { nom: 'beneficiaire', libelle: 'Bénéficiaire', requis: true },
                       { nom: 'montant', libelle: 'Montant', type: 'montant', requis: true },
                       { nom: 'devise', libelle: 'Devise', type: 'select', options: [['DOP', 'DOP'], ['USD', 'USD'], ['HTG', 'HTG']] },
                       { nom: 'compte_charge', libelle: 'Catégorie', type: 'select', requis: true, options: comptesDe(function (c) { return c.classe === 'charge'; }) },
                       { nom: 'compte_tresorerie', libelle: 'Payée depuis', type: 'select', requis: true,
                         options: comptesDe(function (c) { return c.classe === 'actif' && /^11/.test(c.code); }) },
                       { nom: 'reference', libelle: 'Référence (NCF, reçu…)' },
                       { nom: 'description', libelle: 'Description' },
                       { nom: 'piece', libelle: 'Pièce jointe (lien ou nom du fichier)' }],
              envoyer: function (v) { return C.soumettreDepense(v, nouvelleCle()).then(function () { return 'Dépense soumise.'; }); }
            });
          });
        }, true) : null], r.total);
      b.appendChild(lignes.length ? tableau(['Date', 'Bénéficiaire', 'Catégorie', 'Montant', 'Statut', 'Référence', ''], lignes.map(function (d) {
        var gestes = [];
        if (peut('expenses.approve') && d.statut === 'soumise') {
          gestes.push(bouton('Approuver', function (bt) {
            bt.disabled = true;
            C.deciderDepense(d.id, true, '').then(function () { toast('Dépense approuvée.'); afficher(); })
              .catch(function (err) { toast(messageErreur(err), true); bt.disabled = false; });
          }, true));
          gestes.push(bouton('Rejeter', function () {
            demanderMotif('Rejeter la dépense', [d.beneficiaire + ' · ' + montant(d.montant, d.devise)], 'Rejeter',
              function (v) { return C.deciderDepense(d.id, false, v.motif).then(function () { return 'Dépense rejetée.'; }); });
          }));
        }
        if (peut('expenses.approve') && (d.statut === 'soumise' || d.statut === 'approuvee')) {
          gestes.push(bouton('Annuler', function () {
            demanderMotif('Annuler la dépense', 'Une dépense approuvée est extournée.', 'Annuler la dépense',
              function (v) { return C.annulerDepense(d.id, v.motif).then(function () { return 'Dépense annulée.'; }); });
          }));
        }
        return [jour(d.date_depense), d.beneficiaire, d.compte_charge, montant(d.montant, d.devise), badge(d.statut, STATUTS_DEPENSE),
                d.reference || '', actionsLigne(gestes)];
      })) : vide('Aucune dépense.'));
      var b2 = bloc('Dépenses approuvées par catégorie');
      b2.appendChild((r.par_categorie || []).length ? tableau(['Catégorie', 'Devise', 'Montant'], r.par_categorie.map(function (x) {
        return [[x.compte, ' · ', x.nom], x.devise, montant(x.montant, x.devise)];
      })) : vide('Aucune dépense approuvée.'));
      return [b, b2];
    });
  };

  /* ---- Trésorerie ------------------------------------------------------------------ */
  ONGLETS.tresorerie = function () {
    return C.tresorerie().then(function (r) {
      var b = bloc('Trésorerie');
      b.appendChild(aide(['Au', ' ' + jour(r.au) + ' · ', 'Écritures publiées.', ' ', 'Chaque compte dans ses devises et en DOP.', ' ',
                          'Ce que doivent les clients n’est pas de la trésorerie.']));
      b.appendChild(chiffres([{ titre: 'Disponible', valeur: montant(r.total_dop, r.devise_comptable) }]));
      var lignes = r.comptes || [];
      b.appendChild(lignes.length ? tableau(['Compte', 'Intitulé', 'Soldes', 'Solde DOP', 'En attente'], lignes.map(function (c) {
        return [c.code, c.nom, parDevise(c.soldes), montant(c.solde_dop), c.en_attente ? String(c.en_attente) : ''];
      })) : vide('Aucun compte de trésorerie.'));
      return [b];
    });
  };

  /* ---- Taux de change -------------------------------------------------------------- */
  ONGLETS.taux = function () {
    return C.taux(null, 200).then(function (lignes) {
      lignes = lignes || [];
      var b = bloc('Taux de change', [peut('accounting.manage') ? bouton('Nouveau taux', function () {
        formulaire({
          titre: 'Nouveau taux de change',
          aide: 'Combien de pesos vaut une unité de la devise. Un taux « à vérifier » ne sert jamais : vérifié, il cite sa source. Un taux ne se modifie pas : on le retire (s’il n’a jamais servi) et on en saisit un autre.',
          bouton: 'Enregistrer',
          champs: [{ nom: 'devise', libelle: 'Devise', type: 'select', requis: true, options: [['USD', 'USD'], ['HTG', 'HTG']] },
                   { nom: 'taux', libelle: 'DOP pour 1 unité', type: 'montant', requis: true },
                   { nom: 'effet', libelle: 'En vigueur à partir du', type: 'date', requis: true, valeur: aujourdhui() },
                   { nom: 'source', libelle: 'Source', type: 'select', options: [['banque_centrale', 'Banque centrale'], ['banque', 'Banque'], ['manuel', 'Manuel']] },
                   { nom: 'reference', libelle: 'Référence de la source', aide: 'Obligatoire pour un taux vérifié (par exemple « BCRD, taux du jour »).' },
                   { nom: 'verifie', libelle: 'Je l’ai vérifié contre cette source', type: 'case' }],
          envoyer: function (v) {
            // Le jour d'effet commence à minuit à Santo Domingo
            return C.saisirTaux(v.devise, Number(v.taux), v.effet + 'T00:00:00-04:00', v.source, v.reference, !!v.verifie, nouvelleCle())
              .then(function () { return 'Taux enregistré.'; });
          }
        });
      }, true) : null]);
      b.appendChild(lignes.length ? tableau(['Devise', 'DOP pour 1 unité', 'En vigueur le', 'Source', 'Référence', 'Statut', 'A servi', ''], lignes.map(function (t) {
        var gestes = [];
        if (peut('accounting.manage') && t.statut === 'a_verifier') {
          gestes.push(bouton('Vérifier', function () {
            formulaire({ titre: 'Vérifier le taux', sousTitre: [t.devise + ' · ' + String(t.dop_par_unite).replace('.', ',')],
                         bouton: 'Vérifier', champs: [{ nom: 'reference', libelle: 'Source qui confirme ce taux', requis: true, valeur: t.reference }],
                         envoyer: function (v) { return C.verifierTaux(t.id, v.reference).then(function () { return 'Taux vérifié.'; }); } });
          }, true));
        }
        if (peut('accounting.manage') && t.statut !== 'retire' && !t.utilise) {
          gestes.push(bouton('Retirer', function () {
            demanderMotif('Retirer le taux', 'Un taux qui a servi ne se retire pas.', 'Retirer',
              function (v) { return C.retirerTaux(t.id, v.motif).then(function () { return 'Taux retiré.'; }); });
          }));
        }
        return [t.devise, String(t.dop_par_unite).replace('.', ','), jour(t.effectif_le),
                SOURCES_TAUX[t.source] || t.source, t.reference || '', badge(t.statut, STATUTS_TAUX), t.utilise ? 'Oui' : 'Non', actionsLigne(gestes)];
      })) : vide('Aucun taux de change : les écritures en dollars ou en gourdes attendront en brouillon.'));
      return [b];
    });
  };

  /* ---- Périodes -------------------------------------------------------------------- */
  ONGLETS.periodes = function () {
    return C.periodes(etat.annee).then(function (mois) {
      var sel = el('select', 'gs-admin-filtre');
      sel.setAttribute('aria-label', 'Année');
      var a = Number(aujourdhui().slice(0, 4));
      [a, a - 1, a - 2].forEach(function (x) { var o = el('option', null, String(x)); o.value = String(x); sel.appendChild(o); });
      sel.value = String(etat.annee);
      sel.addEventListener('change', function () { etat.annee = Number(sel.value); afficher(); });
      var b = bloc('Périodes', [sel]);
      b.appendChild(aide('Un mois clôturé ne reçoit plus aucune écriture. Clôturez vers le 30 de chaque mois, une fois les écritures du mois vérifiées.'));
      b.appendChild(tableau(['Mois', 'Statut', 'Brouillons', 'Publiées', 'Motif', ''], (mois || []).map(function (m) {
        var g = [];
        if (peut('accounting.close') && m.mois <= aujourdhui()) {
          var clore = m.statut !== 'cloturee';
          g.push(bouton(clore ? 'Clôturer' : 'Rouvrir', function () {
            var envoyer = function (v) {
              return C.changerPeriode(m.mois, clore ? 'cloturee' : 'ouverte', v.motif).then(function () { return clore ? 'Mois clôturé.' : 'Mois rouvert.'; });
            };
            var titre = [clore ? 'Clôturer' : 'Rouvrir', ' ' + m.mois.slice(5, 7) + '/' + m.mois.slice(0, 4)];
            if (!clore) { demanderMotif(titre, 'Le mois rouvert reçoit de nouveau des écritures.', 'Rouvrir', envoyer); return; }
            // Avant de clôturer : ce qui reste à faire dans ce mois (la base le compte ; la personne décide)
            C.avantCloture(m.mois).then(function (ac) {
              demanderMotif(titre, ['Plus aucune écriture ne pourra être datée de ce mois.', ' ',
                                    'Brouillons :', ' ' + ac.brouillons + ' · ', 'Lignes de banque non rapprochées :', ' ' + ac.banque_non_rapprochees + ' · ',
                                    'Dépenses en attente :', ' ' + ac.depenses_soumises + ' · ', 'Anomalies :', ' ' + ac.anomalies + ' · ',
                                    'Écritures déséquilibrées :', ' ' + ac.desequilibrees], 'Clôturer', envoyer);
            }).catch(function (err) { toast(messageErreur(err), true); });
          }));
        }
        return [m.mois.slice(5, 7) + '/' + m.mois.slice(0, 4), badge(m.statut, STATUTS_PERIODE), String(m.brouillons), String(m.publiees),
                m.motif || '', actionsLigne(g)];
      })));
      return [b];
    });
  };

  /* ---- Plan comptable -------------------------------------------------------------- */
  ONGLETS.plan = function () {
    plan = null;
    return lirePlan().then(function (comptes) {
      var b = bloc('Plan comptable', [peut('accounting.manage') ? bouton('Nouveau compte', function () {
        formulaire({
          titre: 'Nouveau compte', bouton: 'Créer',
          aide: 'Un compte qui a servi garde son numéro, sa classe et sa devise. Un compte ne s’efface pas : on le désactive.',
          champs: [{ nom: 'code', libelle: 'Numéro (3 à 8 chiffres)', requis: true },
                   { nom: 'nom', libelle: 'Intitulé', requis: true },
                   { nom: 'classe', libelle: 'Classe', type: 'select', requis: true,
                     options: [['actif', 'Actif'], ['passif', 'Passif'], ['capitaux', 'Capitaux'], ['produit', 'Produit'], ['charge', 'Charge']] },
                   { nom: 'devise', libelle: 'Réservé à une devise', type: 'select', options: [['', 'Toute devise'], ['DOP', 'DOP'], ['USD', 'USD'], ['HTG', 'HTG']] },
                   { nom: 'parent', libelle: 'Compte parent (numéro)' }],
          envoyer: function (v) { return C.creerCompte(v).then(function () { return 'Compte créé.'; }); }
        });
      }, true) : null]);
      b.appendChild(aide('Plan de départ à faire valider par le comptable. Soldes en DOP, écritures publiées.'));
      b.appendChild(tableau(['Compte', 'Intitulé', 'Classe', 'Devise', 'Actif', 'Solde DOP'], comptes.map(function (c) {
        return [c.code, c.nom, CLASSES[c.classe] || c.classe, c.devise || 'Toutes', c.actif ? 'Oui' : 'Non', montant(c.solde_dop)];
      })));
      return [b];
    });
  };

  /* ---- Fiscalité (Phase 6) --------------------------------------------------------- */
  // Préparation des données fiscales POUR LE COMPTABLE : rien n'est transmis à la DGII, aucun
  // NCF n'est tiré d'une séquence, aucun taux n'est connu de la page. Les avertissements et
  // les montants viennent de la base (fiscal_rapport) ; la page ne fait que les montrer.
  var FORMATS_FISCAUX = { '606': 'Formulaire 606 — achats', '607': 'Formulaire 607 — ventes',
                          '608': 'Formulaire 608 — NCF annulés', '609': 'Formulaire 609 — paiements à l’étranger' };
  // Les colonnes, dans l'ordre que donne la base (clés) ; les libellés vivent ici pour être traduits
  var COLONNES_FISCALES = {
    rnc_fournisseur: 'RNC ou cédula', identifiant_client: 'RNC ou cédula du client', type_identifiant: 'Type d’identifiant',
    type_bien_service: 'Type de bien ou service', ncf: 'NCF', ncf_modifie: 'NCF modifié', date_comprobante: 'Date du comprobante',
    date_paiement: 'Date du paiement', date_annulation: 'Date d’annulation', type_annulation: 'Type d’annulation',
    montant_services_dop: 'Services (DOP)', montant_biens_dop: 'Biens (DOP)', total_dop: 'Total (DOP)',
    montant_facture_dop: 'Montant facturé (DOP)', itbis_facture_dop: 'ITBIS facturé (DOP)', itbis_retenu_dop: 'ITBIS retenu (DOP)',
    isr_type: 'Type de retenue ISR', isr_retenu_dop: 'ISR retenu (DOP)', forme_paiement: 'Forme de paiement',
    fournisseur: 'Fournisseur', pays: 'Pays', document: 'Document', devise: 'Devise', montant: 'Montant', facture: 'Facture',
    client: 'Client', montant_usd: 'Total (USD)', classification: 'Classement', note: 'Note'
  };
  var CLASSEMENTS = { gravable: 'Taxable', exonere: 'Exonéré', non_assujetti: 'Non assujetti' };
  var AVERTISSEMENTS = {
    DATA_MISSING: 'Données fiscales pas encore notées', RATE_MISSING: 'Pas de taux de change vérifié : montants en DOP vides',
    NCF_MISSING: 'NCF non noté', NCF_FORMAT: 'NCF de forme inattendue', TAX_ID_MISSING: 'RNC ou cédula manquant',
    TAX_ID_FORMAT: 'RNC ou cédula de forme inattendue', CODE_MISSING: 'Type de bien ou service non noté',
    AMOUNT_MISMATCH: 'Services + biens + ITBIS ne font pas le total du document',
    ITBIS_DIFFERS: 'ITBIS différent de la règle vérifiée', COUNTRY_MISSING: 'Pays du fournisseur étranger non noté',
    NCF_OUT_OF_SEQUENCE: 'NCF hors de toute séquence autorisée enregistrée', NCF_SEQUENCE_EXPIRED: 'NCF émis après l’échéance de sa séquence',
    ITBIS_ZERO: 'Facture taxable sans ITBIS noté', NCF_GAP: 'Numéros de la séquence sautés (ni vendus ni annulés)',
    NCF_ANNULATION_MISSING: 'Facture annulée : l’annulation de son NCF n’est pas notée',
    ITBIS_RULE_MISSING: 'Aucune règle « ITBIS » vérifiée pour ce mois : l’ITBIS n’est pas contrôlé',
    NOT_REVIEWED: 'Ce mois n’a pas encore été revu par le comptable'
  };
  var GRAVITES = { bloquant: 'À corriger', attention: 'À vérifier', info: 'Information' };
  var STATUTS_REGLE = { a_verifier: 'À vérifier', verifiee: 'Vérifiée', retiree: 'Retirée' };
  var STATUTS_FISCAUX = { brouillon: 'Brouillon', revu: 'Revu par le comptable' };
  COULEURS.verifiee = 'gs-badge--facture-payee';
  COULEURS.retiree = 'gs-badge--facture-annulee';
  COULEURS.revu = 'gs-badge--facture-payee';
  COULEURS.active = 'gs-badge--facture-payee';
  COULEURS.bloquant = 'gs-badge--incident';
  COULEURS.attention = 'gs-badge--facture-partielle';
  COULEURS.info = '';
  var BROUILLON_FISCAL = 'Brouillon — préparation pour le comptable, non transmise à la DGII. Ce n’est pas une déclaration officielle.';
  var NON_TRANSMIS = 'Préparation pour le comptable, non transmise à la DGII. Ce n’est pas une déclaration officielle.';

  // La mention d'un mois : jamais « officiel », même revu
  function mentionFiscale(m) {
    var p = el('p', 'gs-cpt__mention');
    p.setAttribute('data-cpt-mention', m && m.statut === 'revu' ? 'revu' : 'brouillon');
    if (m && m.statut === 'revu') return ecrire(p, ['Revu par', ' ' + m.comptable + ' · ' + jour(m.revu_le) + ' · ', NON_TRANSMIS]);
    return ecrire(p, BROUILLON_FISCAL);
  }
  function valeurFiscale(cle, v) {
    if (v === null || v === undefined || v === '') return /_dop$/.test(cle) ? '—' : '';
    if (/_dop$/.test(cle) || cle === 'montant_usd') return montant(v);
    if (cle === 'montant') return montant(v);
    if (/^date_/.test(cle)) return jour(v);
    if (cle === 'classification') return CLASSEMENTS[v] || v;
    return String(v);
  }
  function moisFiscal() { return (etat.moisFiscal || aujourdhui().slice(0, 7)) + '-01'; }

  function formulaireAchat(l) {
    var deja = !!l.saisie;
    var champs = [
      { nom: 'ncf', libelle: 'NCF du fournisseur', valeur: l.ncf, aide: 'Tel qu’il figure sur le document : jamais inventé.' },
      { nom: 'ncf_modifie', libelle: 'NCF modifié', valeur: l.ncf_modifie, aide: 'Pour une note de crédit ou de débit.' },
      { nom: 'rnc_fournisseur', libelle: 'RNC ou cédula du fournisseur', valeur: l.rnc_fournisseur },
      { nom: 'type_bien_service', libelle: 'Type de bien ou service', valeur: l.type_bien_service,
        aide: 'Code à 2 chiffres du formulaire, à confirmer avec le comptable.' },
      { nom: 'montant_services', libelle: 'Services', type: 'montant', valeur: l.montant_services ? String(l.montant_services) : '' },
      { nom: 'montant_biens', libelle: 'Biens', type: 'montant', valeur: l.montant_biens ? String(l.montant_biens) : '' },
      { nom: 'itbis_facture', libelle: 'ITBIS facturé', type: 'montant', valeur: l.itbis_facture ? String(l.itbis_facture) : '' },
      { nom: 'itbis_retenu', libelle: 'ITBIS retenu', type: 'montant', valeur: l.itbis_retenu ? String(l.itbis_retenu) : '' },
      { nom: 'isr_type', libelle: 'Type de retenue ISR', valeur: l.isr_type },
      { nom: 'isr_retenu', libelle: 'ISR retenu', type: 'montant', valeur: l.isr_retenu ? String(l.isr_retenu) : '' },
      { nom: 'forme_paiement', libelle: 'Forme de paiement', valeur: l.forme_paiement, aide: 'Code à 2 chiffres du formulaire.' },
      { nom: 'classification', libelle: 'Classement', type: 'select', valeur: l.classification || 'gravable',
        options: [['gravable', 'Taxable'], ['exonere', 'Exonéré'], ['non_assujetti', 'Non assujetti']] },
      { nom: 'exterieur', libelle: 'Fournisseur à l’étranger (609, pas 606)', type: 'case', valeur: l.exterieur },
      { nom: 'pays', libelle: 'Pays du fournisseur', valeur: l.pays },
      { nom: 'note', libelle: 'Note', type: 'texte-long' }];
    if (deja) champs.push({ nom: 'motif', libelle: 'Motif de la correction', type: 'texte-long', requis: true,
                            aide: 'Au moins 5 caractères, gardé au journal.' });
    formulaire({
      titre: 'Données fiscales de l’achat', sousTitre: [l.fournisseur, ' · ', l.document || '', ' · ', montant(l.montant, l.devise)],
      aide: ['Montants dans la devise du document', ' (' + l.devise + '). ', 'La base les convertit en DOP au taux vérifié du jour du document.'],
      bouton: 'Enregistrer', champs: champs,
      envoyer: function (v) {
        var motif = v.motif; delete v.motif;
        return C.fiscalNoterAchat(l.source_type, l.source_id, v, motif || null).then(function () { return 'Données fiscales enregistrées.'; });
      }
    });
  }
  function formulaireVente(l) {
    var deja = !!l.saisie;
    var champs = [
      { nom: 'ncf', libelle: 'NCF émis pour cette facture', valeur: l.ncf,
        aide: 'Celui qui a vraiment été émis : la page n’en attribue jamais.' },
      { nom: 'ncf_modifie', libelle: 'NCF modifié', valeur: l.ncf_modifie },
      { nom: 'type_identifiant', libelle: 'Type d’identifiant du client', type: 'select', valeur: l.type_identifiant_nom || '',
        options: [['', 'Aucun'], ['rnc', 'RNC'], ['cedula', 'Cédula'], ['passeport', 'Passeport']] },
      { nom: 'identifiant_client', libelle: 'RNC ou cédula du client', valeur: l.identifiant_client,
        aide: 'Obligatoire pour un NCF de crédit fiscal.' },
      { nom: 'itbis_facture', libelle: 'ITBIS facturé (USD)', type: 'montant', valeur: l.itbis_facture ? String(l.itbis_facture) : '' },
      { nom: 'classification', libelle: 'Classement', type: 'select', valeur: l.classification || 'gravable',
        options: [['gravable', 'Taxable'], ['exonere', 'Exonéré'], ['non_assujetti', 'Non assujetti']] },
      { nom: 'note', libelle: 'Note', type: 'texte-long' }];
    if (deja) champs.push({ nom: 'motif', libelle: 'Motif de la correction', type: 'texte-long', requis: true,
                            aide: 'Au moins 5 caractères, gardé au journal.' });
    formulaire({
      titre: 'Données fiscales de la facture', sousTitre: [l.facture || '', ' · ', l.client || '', ' · ', montant(l.montant_usd, 'USD')],
      bouton: 'Enregistrer', champs: champs,
      envoyer: function (v) {
        var motif = v.motif; delete v.motif;
        return C.fiscalNoterVente(l.source_id, v, motif || null).then(function () { return 'Données fiscales enregistrées.'; });
      }
    });
  }

  ONGLETS.fiscal = function () {
    var fmt = etat.formatFiscal || '606';
    var mois = moisFiscal();
    return Promise.all([C.fiscalEtat(), C.fiscalRapport(fmt, mois), C.fiscalMois(Number(mois.slice(0, 4))),
                        C.fiscalRegles(), C.fiscalSequences()]).then(function (r) {
      var fe = r[0], rap = r[1], lesMois = r[2] || [], regles = r[3] || [], seqs = r[4] || [];
      var gerer = peut('tax.manage');
      var leMois = lesMois.filter(function (m) { return m.mois === mois; })[0] || { statut: rap.statut };
      var noeuds = [];

      // Le choix : mois et formulaire, et l'export
      var barre = el('div', 'gs-apercu__barre');
      var lm = el('label', 'gs-apercu__choix');
      lm.appendChild(el('span', null, 'Mois'));
      var iMois = el('input', 'gs-admin-date');
      iMois.type = 'month';
      iMois.value = mois.slice(0, 7);
      iMois.setAttribute('data-cpt-fiscal-mois', '');
      lm.appendChild(iMois);
      barre.appendChild(lm);
      var lf = el('label', 'gs-apercu__choix');
      lf.appendChild(el('span', null, 'Formulaire'));
      var sf = el('select', 'gs-admin-filtre');
      sf.setAttribute('data-cpt-fiscal-format', '');
      Object.keys(FORMATS_FISCAUX).forEach(function (k) { var o = el('option', null, FORMATS_FISCAUX[k]); o.value = k; sf.appendChild(o); });
      sf.value = fmt;
      lf.appendChild(sf);
      barre.appendChild(lf);
      barre.appendChild(bouton('Appliquer', function () {
        if (iMois.value) etat.moisFiscal = iMois.value;
        etat.formatFiscal = sf.value;
        afficher();
      }, true));
      barre.appendChild(bouton('Exporter (CSV)', function (b) {
        b.disabled = true;
        // L'export passe par la base : elle note qui a exporté quoi, et quand
        C.fiscalExporter(fmt, mois).then(function (x) {
          var cles = (x.colonnes || []).map(function (c) { return c[0]; });
          var lignes = [[], cles.map(function (k) { return COLONNES_FISCALES[k] || k; })];
          (x.lignes || []).forEach(function (l) { lignes.push(cles.map(function (k) { return l[k] === null || l[k] === undefined ? '' : l[k]; })); });
          lignes.push([], ['Avertissements', String((x.avertissements || []).length)]);
          (x.avertissements || []).forEach(function (a) { lignes.push([GRAVITES[a.gravite] || a.gravite, a.code, a.message]); });
          telechargerCsv('fiscal-' + fmt + '-' + mois.slice(0, 7), [x.mention], lignes);
          toast('Export enregistré au journal.');
        }).catch(function (err) { toast(messageErreur(err), true); }).then(function () { b.disabled = false; });
      }));
      noeuds.push(barre);

      // Le mois et sa revue
      var bm = bloc('Revue du comptable', [
        gerer && leMois.statut !== 'revu' ? bouton('Noter la revue du comptable', function () {
          formulaire({
            titre: ['Revue du comptable', ' · ' + mois.slice(5, 7) + '/' + mois.slice(0, 4)],
            aide: 'Notez ici que le comptable a revu ce mois. Le mois ne reçoit plus de données fiscales ; rien n’est transmis à la DGII.',
            bouton: 'Noter la revue',
            champs: [{ nom: 'comptable', libelle: 'Nom du comptable', requis: true },
                     { nom: 'revu_le', libelle: 'Date de la revue', type: 'date', valeur: aujourdhui() },
                     { nom: 'note', libelle: 'Note', type: 'texte-long' }],
            envoyer: function (v) {
              return C.fiscalMarquerRevu(mois, v.comptable, v.revu_le || null, v.note || '').then(function () { return 'Revue notée.'; });
            }
          });
        }, true) : null,
        gerer && leMois.statut === 'revu' ? bouton('Rouvrir', function () {
          demanderMotif(['Rouvrir', ' ' + mois.slice(5, 7) + '/' + mois.slice(0, 4)],
            'Le mois redevient un brouillon et reçoit de nouveau des données fiscales.', 'Rouvrir',
            function (v) { return C.fiscalRouvrirMois(mois, v.motif).then(function () { return 'Mois rouvert.'; }); });
        }) : null]);
      bm.appendChild(chiffres([
        { titre: 'Statut du mois', valeur: STATUTS_FISCAUX[leMois.statut] || leMois.statut },
        { titre: 'Règles vérifiées', valeur: String(fe.regles_verifiees) },
        { titre: 'Séquences NCF actives', valeur: String(fe.sequences_actives) }]));
      noeuds.push(bm);

      // Le rapport du formulaire choisi
      var avert = rap.avertissements || [];
      var br = bloc(FORMATS_FISCAUX[fmt], [gerer && fmt === '608' ? bouton('Noter un NCF annulé', function () {
        formulaire({
          titre: 'Noter un NCF annulé',
          aide: 'Un NCF annulé ne se modifie ni ne s’efface. Un NCF encore porté par une facture active ne s’annule pas.',
          bouton: 'Enregistrer',
          champs: [{ nom: 'ncf', libelle: 'NCF', requis: true },
                   { nom: 'date_annulation', libelle: 'Date d’annulation', type: 'date', valeur: aujourdhui() },
                   { nom: 'type_annulation', libelle: 'Type d’annulation', requis: true, aide: 'Code à 2 chiffres du formulaire 608.' },
                   { nom: 'note', libelle: 'Note', type: 'texte-long' }],
          envoyer: function (v) { return C.fiscalAnnulerNcf(v).then(function () { return 'NCF annulé noté.'; }); }
        });
      }, true) : null], rap.nb_lignes);
      br.appendChild(mentionFiscale(leMois));
      var bloquants = avert.filter(function (a) { return a.gravite === 'bloquant'; }).length;
      br.appendChild(chiffres([
        { titre: 'Lignes', valeur: String(rap.nb_lignes) },
        { titre: 'À corriger', valeur: String(bloquants), alerte: bloquants > 0 },
        { titre: 'À vérifier', valeur: String(avert.length - bloquants - avert.filter(function (a) { return a.gravite === 'info'; }).length) }]));
      // Le geste d'une ligne (Compléter ou Corriger), là où l'on en a besoin : en tête de sa ligne du
      // tableau, et à côté de chaque avertissement qui la désigne. Le tableau a une vingtaine de
      // colonnes : posé au bout, le bouton restait hors de l'écran.
      var lignes = rap.lignes || [];
      var avecGeste = gerer && fmt !== '608' && leMois.statut !== 'revu';
      function geste(l) {
        return bouton(l.saisie ? 'Corriger' : 'Compléter', function () {
          if (fmt === '607') formulaireVente(l); else formulaireAchat(l);
        }, !l.saisie);
      }
      function ligneDe(a) {
        if (!a.source_type || a.source_id === undefined) return null;
        return lignes.filter(function (l) {
          return l.source_type === a.source_type && String(l.source_id) === String(a.source_id);
        })[0] || null;
      }
      if (avert.length) {
        var ul = el('ul', 'gs-cpt__avertissements');
        ul.setAttribute('data-cpt-avertissements', '');
        avert.slice(0, 40).forEach(function (a) {
          var li = el('li');
          li.setAttribute('data-code', a.code);
          li.title = a.message || '';
          li.appendChild(badge(a.gravite, GRAVITES));
          li.appendChild(document.createTextNode(' '));
          li.appendChild(el('span', null, AVERTISSEMENTS[a.code] || a.code));
          if (a.reference) li.appendChild(el('span', 'gs-cpt__reference', ' · ' + a.reference));
          // Sans numéro de document (une dépense), rien ne disait de quelle ligne il s'agit : le
          // fournisseur (ou le client), la date et le montant de la ligne la nomment
          var l = ligneDe(a);
          if (l) {
            var qui = l.fournisseur || l.client || l.facture || '';
            var quand = l.date_comprobante || '';
            var combien = l.montant !== undefined ? montant(l.montant, l.devise) : (l.montant_usd !== undefined ? montant(l.montant_usd, 'USD') : '');
            var desc = [qui, quand ? jour(quand) : '', combien].filter(function (x) { return x; }).join(' · ');
            if (desc) li.appendChild(el('span', 'gs-cpt__reference', ' · ' + desc));
            if (avecGeste) li.appendChild(geste(l));
          }
          ul.appendChild(li);
        });
        br.appendChild(ul);
        if (avert.length > 40) br.appendChild(aide(['Et', ' ' + (avert.length - 40) + ' ', 'autres : l’export les contient tous.']));
      }
      // À l'écran, d'abord ce qui reconnaît la ligne (fournisseur, document, montant) ; l'export garde
      // l'ordre du formulaire
      var DEVANT = ['fournisseur', 'document', 'facture', 'client', 'devise', 'montant', 'montant_usd'];
      var toutes = (rap.colonnes || []).map(function (c) { return c[0]; });
      var cles = DEVANT.filter(function (k) { return toutes.indexOf(k) >= 0; })
        .concat(toutes.filter(function (k) { return DEVANT.indexOf(k) < 0; }));
      br.appendChild(lignes.length ? tableau(
        (avecGeste ? [''] : []).concat(cles.map(function (k) { return COLONNES_FISCALES[k] || k; })),
        lignes.map(function (l) {
          var cells = cles.map(function (k) { return valeurFiscale(k, l[k]); });
          return avecGeste ? [actionsLigne([geste(l)])].concat(cells) : cells;
        }), null,
        (avecGeste ? [''] : []).concat(cles.map(function (k, i) {
          if (i === 0) return 'Total';
          return rap.totaux && rap.totaux[k] !== undefined ? montant(rap.totaux[k]) : '';
        }))) : vide('Rien pour ce mois.'));
      noeuds.push(br);

      // Les règles fiscales
      var codes = (fe.codes || []).map(function (c) { return [c.code, c.code + ' · ' + c.libelle]; });
      var bRegles = bloc('Règles fiscales', [gerer ? bouton('Nouvelle règle', function () {
        formulaire({
          titre: 'Nouvelle règle fiscale',
          aide: 'Aucun taux n’est écrit dans le logiciel : chaque règle est saisie avec sa source et sa période, puis vérifiée. Une règle ne se modifie pas : on la retire et on en saisit une autre.',
          bouton: 'Enregistrer',
          champs: [{ nom: 'code', libelle: 'Code', type: 'select', requis: true, options: codes },
                   { nom: 'libelle', libelle: 'Libellé', requis: true },
                   { nom: 'nature', libelle: 'Nature', type: 'select', options: [['pourcent', 'Pourcentage'], ['montant_dop', 'Montant en DOP']] },
                   { nom: 'valeur', libelle: 'Valeur', type: 'montant', requis: true },
                   { nom: 'du', libelle: 'En vigueur à partir du', type: 'date', requis: true, valeur: aujourdhui() },
                   { nom: 'au', libelle: 'Jusqu’au', type: 'date' },
                   { nom: 'source', libelle: 'Source (loi, norme, avis de la DGII…)', requis: true },
                   { nom: 'reference', libelle: 'Où elle a été vérifiée', aide: 'Obligatoire pour une règle vérifiée.' },
                   { nom: 'verifiee', libelle: 'Je l’ai vérifiée contre cette source', type: 'case' }],
          envoyer: function (v) { return C.fiscalSaisirRegle(v).then(function () { return 'Règle enregistrée.'; }); }
        });
      }, true) : null], regles.length);
      bRegles.appendChild(aide('Seule la règle « ITBIS » sert aux contrôles des formulaires. Sans règle vérifiée, le contrôle le dit au lieu de deviner.'));
      bRegles.appendChild(regles.length ? tableau(['Code', 'Libellé', 'Valeur', 'Du', 'Au', 'Source', 'Statut', ''], regles.map(function (x) {
        var g = [];
        if (gerer && x.statut === 'a_verifier') {
          g.push(bouton('Vérifier', function () {
            formulaire({ titre: 'Vérifier la règle', sousTitre: [x.code], bouton: 'Vérifier',
                         champs: [{ nom: 'reference', libelle: 'Où elle a été vérifiée', requis: true, valeur: x.reference }],
                         envoyer: function (v) { return C.fiscalVerifierRegle(x.id, v.reference).then(function () { return 'Règle vérifiée.'; }); } });
          }, true));
        }
        if (gerer && x.statut !== 'retiree') {
          g.push(bouton('Retirer', function () {
            demanderMotif(['Retirer la règle', ' ' + x.code], 'Retirée, elle reste lisible mais ne sert plus aux contrôles.', 'Retirer',
              function (v) { return C.fiscalRetirerRegle(x.id, v.motif).then(function () { return 'Règle retirée.'; }); });
          }));
        }
        return [x.code, x.libelle, x.nature === 'pourcent' ? String(x.valeur).replace('.', ',') + ' %' : montant(x.valeur, 'DOP'),
                jour(x.du), x.au ? jour(x.au) : '—', x.source, badge(x.statut, STATUTS_REGLE), actionsLigne(g)];
      })) : vide('Aucune règle fiscale : l’ITBIS n’est pas contrôlé tant qu’aucune n’est saisie et vérifiée.'));
      noeuds.push(bRegles);

      // Les séquences NCF autorisées
      var bSeq = bloc('Séquences NCF autorisées', [gerer ? bouton('Nouvelle séquence', function () {
        formulaire({
          titre: 'Nouvelle séquence NCF',
          aide: 'Telle que l’autorisation de la DGII la donne. Elle sert à contrôler les NCF notés ; la page n’en tire jamais.',
          bouton: 'Enregistrer',
          champs: [{ nom: 'type_ncf', libelle: 'Type (par exemple B01)', requis: true },
                   { nom: 'debut', libelle: 'Premier numéro', requis: true },
                   { nom: 'fin', libelle: 'Dernier numéro', requis: true },
                   { nom: 'expire_le', libelle: 'Échéance', type: 'date' },
                   { nom: 'autorisation', libelle: 'Référence de l’autorisation', requis: true },
                   { nom: 'note', libelle: 'Note', type: 'texte-long' }],
          envoyer: function (v) { return C.fiscalAjouterSequence(v).then(function () { return 'Séquence enregistrée.'; }); }
        });
      }, true) : null], seqs.length);
      bSeq.appendChild(seqs.length ? tableau(['Type', 'Premier NCF', 'Dernier NCF', 'Échéance', 'Employés', 'Restants', 'Sautés', 'Dernier employé', 'Autorisation', 'Statut', ''],
        seqs.map(function (s) {
          var g = [];
          if (gerer && s.statut === 'active') {
            g.push(bouton('Retirer', function () {
              demanderMotif(['Retirer la séquence', ' ' + s.premier_ncf], 'Retirée, elle ne sert plus aux contrôles.', 'Retirer',
                function (v) { return C.fiscalRetirerSequence(s.id, v.motif).then(function () { return 'Séquence retirée.'; }); });
            }));
          }
          return [s.type_ncf, s.premier_ncf, s.dernier_ncf_autorise, s.expire_le ? jour(s.expire_le) : '—', String(s.utilises),
                  String(s.restants), String(s.sautes), s.dernier_utilise || '—', s.autorisation, badge(s.statut, { active: 'Active', retiree: 'Retirée' }),
                  actionsLigne(g)];
        })) : vide('Aucune séquence enregistrée.'));
      noeuds.push(bSeq);

      var bNon = bloc('Non préparés');
      bNon.appendChild(aide(['612, 613 : ', 'contenu et applicabilité à confirmer par le comptable. Rien n’est préparé.']));
      noeuds.push(bNon);
      return noeuds;
    });
  };

  /* ---- Rapprochement bancaire (Phase 7) --------------------------------------------- */
  // La page lit le fichier CSV de la banque et envoie ses lignes ; la base les vérifie, écarte
  // les doublons, et seule décide d'un rapprochement (somme exacte, sinon refus). Rien ici ne
  // modifie une écriture ni une ligne du relevé.
  var STATUTS_BANQUE = { non_rapprochee: 'Non rapprochée', rapprochee: 'Rapprochée', ignoree: 'Écartée' };
  COULEURS.non_rapprochee = 'gs-badge--facture-partielle';
  COULEURS.rapprochee = 'gs-badge--facture-payee';
  COULEURS.ignoree = 'gs-badge--facture-annulee';
  COULEURS.ok = 'gs-badge--facture-payee';
  COULEURS.alerte = 'gs-badge--incident';

  function sansAccents(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim(); }
  // « 1.234,56 », « 1,234.56 », « (12,50) », « -12.5 USD » → nombre ; null si illisible
  function lireMontantBanque(t) {
    var s = String(t || '').trim();
    if (!s) return null;
    var negatif = /^\(.*\)$/.test(s) || /^-/.test(s) || /-$/.test(s);
    s = s.replace(/[^\d.,]/g, '');
    if (!s) return null;
    var p = Math.max(s.lastIndexOf(','), s.lastIndexOf('.'));
    if (p >= 0 && s.length - p - 1 <= 2) s = s.slice(0, p).replace(/[.,]/g, '') + '.' + s.slice(p + 1);
    else s = s.replace(/[.,]/g, '');
    var n = Number(s);
    return isFinite(n) ? (negatif ? -n : n) : null;
  }
  // « 30/11/2026 », « 2026-11-30 », « 30-11-2026 » → « 2026-11-30 » ; null si illisible
  function lireDateBanque(t) {
    var s = String(t || '').trim(), m;
    if ((m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s))) return m[1] + '-' + m[2] + '-' + m[3];
    if ((m = /^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})/.exec(s))) {
      return m[3] + '-' + (m[2].length < 2 ? '0' : '') + m[2] + '-' + (m[1].length < 2 ? '0' : '') + m[1];
    }
    return null;
  }
  function decouperCsv(ligne, sep) {
    var cases = [], cur = '', guillemets = false;
    for (var i = 0; i < ligne.length; i++) {
      var c = ligne[i];
      if (c === '"') { if (guillemets && ligne[i + 1] === '"') { cur += '"'; i++; } else guillemets = !guillemets; }
      else if (c === sep && !guillemets) { cases.push(cur); cur = ''; }
      else cur += c;
    }
    cases.push(cur);
    return cases;
  }
  // Un relevé CSV : une ligne d'en-tête (date, libellé, référence, montant — ou débit et crédit)
  function lireReleveCsv(texte) {
    var lignes = String(texte || '').replace(/^﻿/, '').split(/\r?\n/).filter(function (l) { return l.trim(); });
    if (lignes.length < 2) return { erreur: 'Le fichier doit avoir une ligne d’en-tête et au moins une opération.' };
    var sep = [';', '\t', ','].sort(function (a, b) { return lignes[0].split(b).length - lignes[0].split(a).length; })[0];
    var tete = decouperCsv(lignes[0], sep).map(sansAccents);
    function col(noms) {
      for (var i = 0; i < tete.length; i++) for (var j = 0; j < noms.length; j++) if (tete[i].indexOf(noms[j]) === 0) return i;
      return -1;
    }
    var cDate = col(['date', 'fecha']), cLib = col(['libelle', 'description', 'descripcion', 'concepto', 'detalle']);
    var cRef = col(['reference', 'referencia', 'ref', 'numero', 'no.']), cMt = col(['montant', 'monto', 'amount', 'importe', 'valor']);
    var cDeb = col(['debit', 'debito', 'retiro', 'sortie']), cCre = col(['credit', 'credito', 'deposito', 'entree']);
    if (cDate < 0 || (cMt < 0 && cDeb < 0 && cCre < 0)) {
      return { erreur: 'Colonnes introuvables : il faut au moins « date » et « montant » (ou « débit » et « crédit »).' };
    }
    var sortie = [], mauvaises = [];
    lignes.slice(1).forEach(function (l, i) {
      var c = decouperCsv(l, sep);
      var d = lireDateBanque(c[cDate]);
      var m = cMt >= 0 ? lireMontantBanque(c[cMt])
            : (lireMontantBanque(c[cCre]) || 0) - Math.abs(lireMontantBanque(c[cDeb]) || 0);
      if (!d || m === null || m === 0) { mauvaises.push(i + 2); return; }
      sortie.push({ date: d, libelle: cLib >= 0 ? (c[cLib] || '').trim() : '', reference: cRef >= 0 ? (c[cRef] || '').trim() : '',
                    montant: m.toFixed(2) });
    });
    if (mauvaises.length) return { erreur: 'Lignes illisibles (date ou montant) : ' + mauvaises.slice(0, 8).join(', ') + (mauvaises.length > 8 ? '…' : '') };
    return { lignes: sortie };
  }

  var fichierReleve = el('input');
  fichierReleve.type = 'file';
  fichierReleve.accept = '.csv,text/csv,text/plain';
  fichierReleve.hidden = true;
  fichierReleve.setAttribute('data-cpt-fichier-releve', '');
  vue.appendChild(fichierReleve);
  fichierReleve.addEventListener('change', function () {
    var f = fichierReleve.files && fichierReleve.files[0];
    if (!f) return;
    var lecteur = new FileReader();
    lecteur.onload = function () {
      fichierReleve.value = '';
      var lu = lireReleveCsv(lecteur.result);
      if (lu.erreur) { toast(lu.erreur, true); return; }
      var dates = lu.lignes.map(function (x) { return x.date; }).sort();
      var r = etat.rap || {};
      lirePlan().then(function () {
        formulaire({
          titre: 'Importer un relevé',
          sousTitre: [f.name],
          aide: [String(lu.lignes.length), ' ', 'opérations', ' · ', jour(dates[0]), ' → ', jour(dates[dates.length - 1]), ' · ',
                 'Une ligne déjà importée est reconnue et écartée.'],
          bouton: 'Importer',
          champs: [{ nom: 'compte', libelle: 'Compte de trésorerie', type: 'select', requis: true, valeur: r.compte,
                     options: comptesDe(function (c) { return c.classe === 'actif' && /^11/.test(c.code); }) },
                   { nom: 'devise', libelle: 'Devise du relevé', type: 'select', requis: true, valeur: r.devise,
                     options: [['DOP', 'DOP'], ['USD', 'USD'], ['HTG', 'HTG']] },
                   { nom: 'solde_cloture', libelle: 'Solde de fin du relevé', type: 'montant',
                     aide: 'Tel que la banque le donne : il sert à mesurer l’écart.' }],
          envoyer: function (v) {
            return C.banqueImporter(v.compte, { devise: v.devise, fichier: f.name, solde_cloture: v.solde_cloture || null, au: dates[dates.length - 1],
                                                lignes: lu.lignes }, nouvelleCle())
              .then(function (x) {
                etat.rap = { compte: v.compte, devise: v.devise };
                etat.dernierImport = x;
                return 'Relevé importé.';
              });
          }
        });
      });
    };
    lecteur.readAsText(f);
  });

  function formulaireRapprocher(b) {
    var r = etat.rap;
    C.banqueCandidats(r.compte, r.devise, b.id, 30).then(function (cands) {
      cands = cands || [];
      var memes = cands.filter(function (c) { return c.meme_montant; });
      var champs = cands.map(function (c) {
        return { nom: 'l' + c.id, type: 'case', valeur: memes.length === 1 && memes[0].id === c.id,
                 libelle: jour(c.date) + ' · n° ' + (c.numero || '—') + ' · ' + c.libelle + ' · ' + montant(c.montant, r.devise) };
      });
      champs.push({ nom: 'note', libelle: 'Note', type: 'texte-long' });
      formulaire({
        titre: 'Rapprocher une ligne du relevé',
        sousTitre: [jour(b.date), ' · ', b.libelle || '', ' · ', montant(b.montant, b.devise)],
        aide: cands.length ? 'Cochez les lignes comptables qui font ensemble exactement ce montant. Un écart est refusé : corrigez-le d’abord par une écriture (frais bancaires…).'
                           : 'Aucune ligne comptable libre sur ce compte : passez d’abord l’écriture qui manque (frais bancaires…).',
        bouton: 'Rapprocher', champs: champs,
        envoyer: function (v) {
          var ids = cands.filter(function (c) { return v['l' + c.id]; }).map(function (c) { return c.id; });
          if (!ids.length) return Promise.reject({ metier: true, detail: 'Choisissez au moins une ligne comptable.' });
          return C.banqueRapprocher(b.id, ids, v.note || '').then(function () { return 'Ligne rapprochée.'; });
        }
      });
    }).catch(function (err) { toast(messageErreur(err), true); });
  }

  ONGLETS.rapprochement = function () {
    return C.tresorerieRapprochee().then(function (t) {
      var comptes = (t && t.comptes) || [];
      if (!etat.rap || !comptes.some(function (c) { return c.code === etat.rap.compte && c.devise === etat.rap.devise; })) {
        var avecReleve = comptes.filter(function (c) { return c.etat && (c.etat.releve || c.etat.banque_non_rapprochees.nombre); })[0];
        var premier = avecReleve || comptes.filter(function (c) { return c.code !== '1100'; })[0] || comptes[0];
        etat.rap = etat.rap || (premier ? { compte: premier.code, devise: premier.devise } : { compte: '1110', devise: 'DOP' });
      }
      var r = etat.rap;
      return Promise.all([C.banqueEtat(r.compte, r.devise, aujourdhui()),
                          C.banqueLignes({ compte: r.compte, devise: r.devise, statut: etat.statutBanque || '' }, 1),
                          C.banqueCandidats(r.compte, r.devise, null, 100)]).then(function (x) {
        var e = x[0], lb = x[1], libres = x[2] || [];
        var gerer = peut('bank.reconcile');
        var noeuds = [];
        var barre = el('div', 'gs-apercu__barre');
        var lc = el('label', 'gs-apercu__choix');
        lc.appendChild(el('span', null, 'Compte'));
        var sc = el('select', 'gs-admin-filtre');
        sc.setAttribute('data-cpt-rap-compte', '');
        comptes.forEach(function (c) {
          var o = el('option', null, c.code + ' · ' + c.nom + ' · ' + c.devise);
          o.value = c.code + '|' + c.devise;
          sc.appendChild(o);
        });
        sc.value = r.compte + '|' + r.devise;
        sc.addEventListener('change', function () {
          var p = sc.value.split('|');
          etat.rap = { compte: p[0], devise: p[1] };
          afficher();
        });
        lc.appendChild(sc);
        barre.appendChild(lc);
        if (gerer) {
          barre.appendChild(bouton('Importer un relevé (CSV)', function () { fichierReleve.click(); }, true));
          barre.appendChild(bouton('Rapprocher automatiquement', function (b) {
            b.disabled = true;
            C.banqueRapprocherAuto(r.compte, r.devise, 3).then(function (a) {
              toast(a.rapprochees ? 'Rapprochement automatique terminé.' : 'Rien d’évident à rapprocher automatiquement.');
              afficher();
            }).catch(function (err) { toast(messageErreur(err), true); b.disabled = false; });
          }));
        }
        noeuds.push(barre);

        var be = bloc('État du rapprochement');
        var ecart = e.ecart;
        be.appendChild(chiffres([
          { titre: 'Solde comptable', valeur: montant(e.solde_comptable, e.devise), detail: 'Écritures publiées.' },
          { titre: 'Solde du relevé', valeur: e.releve ? montant(e.releve.solde_cloture, e.devise) : '—',
            detail: e.releve ? ['Au', ' ' + jour(e.releve.au)] : 'Aucun relevé avec son solde de fin.' },
          { titre: 'En comptabilité, pas encore à la banque', valeur: montant(e.compta_non_rapprochees.montant, e.devise),
            detail: [String(e.compta_non_rapprochees.nombre), ' ', 'lignes'] },
          { titre: 'À la banque, pas encore en comptabilité', valeur: montant(e.banque_non_rapprochees.montant, e.devise),
            detail: [String(e.banque_non_rapprochees.nombre), ' ', 'lignes'], alerte: e.banque_non_rapprochees.nombre > 0 },
          { titre: 'Écart inexpliqué', valeur: ecart === null || ecart === undefined ? '—' : montant(ecart, e.devise),
            detail: ecart === null || ecart === undefined ? 'À mesurer avec le solde du relevé du jour.' : (e.rapproche ? 'Rapproché.' : 'À rapprocher.'),
            alerte: !!ecart }]));
        be.appendChild(aide('Solde du relevé = solde comptable − ce qui n’est pas encore à la banque + ce que la banque a passé et que la comptabilité n’a pas encore. Ce qui reste est l’écart : il se corrige par une écriture, jamais tout seul.'));
        if (etat.dernierImport) {
          be.appendChild(aide(['Dernier import :', ' ' + etat.dernierImport.importees + ' ', 'lignes', ' · ', 'doublons écartés :',
                               ' ' + etat.dernierImport.doublons]));
        }
        noeuds.push(be);

        var sel = el('select', 'gs-admin-filtre');
        sel.setAttribute('aria-label', 'Statut');
        [['', 'Toutes'], ['non_rapprochee', 'Non rapprochées'], ['rapprochee', 'Rapprochées'], ['ignoree', 'Écartées']].forEach(function (o) {
          var op = el('option', null, o[1]); op.value = o[0]; sel.appendChild(op);
        });
        sel.value = etat.statutBanque || '';
        sel.addEventListener('change', function () { etat.statutBanque = sel.value; afficher(); });
        var bl = bloc('Lignes du relevé', [sel], lb.total);
        bl.appendChild(lb.lignes.length ? tableau(['Date', 'Libellé', 'Référence', 'Montant', 'Statut', 'Rapprochée avec', ''],
          lb.lignes.map(function (b) {
            var g = [];
            if (gerer && b.statut === 'non_rapprochee') {
              g.push(bouton('Rapprocher', function () { formulaireRapprocher(b); }, true));
              g.push(bouton('Écarter', function () {
                demanderMotif('Écarter la ligne du relevé', 'Une opération qui ne concerne pas la comptabilité de Goship. Elle reste au relevé et au journal.',
                  'Écarter', function (v) { return C.banqueIgnorer(b.id, v.motif).then(function () { return 'Ligne écartée.'; }); });
              }));
            }
            if (gerer && b.statut !== 'non_rapprochee') {
              g.push(bouton('Défaire', function () {
                demanderMotif('Défaire', 'Le lien est annulé (il reste au journal) ; la ligne redevient à rapprocher.', 'Défaire',
                  function (v) { return C.banqueDefaire(b.id, v.motif).then(function () { return 'Rapprochement défait.'; }); });
              }));
            }
            var statut = el('span');
            statut.appendChild(badge(b.statut, STATUTS_BANQUE));
            if (b.doublon_possible) { statut.appendChild(document.createTextNode(' ')); statut.appendChild(badge('alerte', { alerte: 'Doublon possible' })); }
            var lien = b.rapprochement ? (b.rapprochement.lignes || []).map(function (l) { return 'n° ' + l.numero; }).join(', ')
                     : (b.statut === 'ignoree' ? b.motif : (b.candidats ? b.candidats + ' ' : ''));
            return [jour(b.date), b.libelle || '', b.reference || '', montant(b.montant, b.devise), statut,
                    b.statut === 'non_rapprochee' && b.candidats ? [String(b.candidats), ' ', 'suggestions'] : lien, actionsLigne(g)];
          })) : vide('Aucune ligne de relevé : importez un relevé de la banque (CSV).'));
        noeuds.push(bl);

        var bc = bloc('En comptabilité, pas encore à la banque', null, libres.length);
        bc.appendChild(libres.length ? tableau(['Date', 'N°', 'Libellé', 'Montant'], libres.map(function (l) {
          return [jour(l.date), String(l.numero || '—'), l.libelle, montant(l.montant, r.devise)];
        })) : vide('Tout ce qui est en comptabilité sur ce compte est rapproché.'));
        noeuds.push(bc);
        return noeuds;
      });
    });
  };

  /* ---- États financiers (Phase 7) ---------------------------------------------------- */
  var ETATS = { resultat: 'Compte de résultat', bilan: 'Bilan', flux: 'Flux de trésorerie', grand_livre: 'Grand livre' };
  var CATEGORIES_FLUX = { clients: 'Encaissements des clients', fournisseurs: 'Paiements aux fournisseurs', depenses: 'Dépenses',
                          virements_internes: 'Virements entre comptes', capitaux: 'Apports et retraits de capital', autres: 'Autres mouvements' };
  function mentionEtat(x, periode) {
    var p = el('p', 'gs-cpt__mention');
    p.setAttribute('data-cpt-mention', 'etat');
    return ecrire(p, ['Écritures publiées', ' · DOP · '].concat(periode, [
                      x.brouillons_en_attente ? ' · ' : '', x.brouillons_en_attente ? 'Brouillons non comptés :' : '',
                      x.brouillons_en_attente ? ' ' + x.brouillons_en_attente : '']));
  }
  function tableauComptes(titre, lignes, total, libelleTotal) {
    var b = el('div');
    b.appendChild(el('h3', 'gs-cpt__sous-titre', titre));
    b.appendChild(lignes.length ? tableau(['Compte', 'Intitulé', 'Montant DOP'], lignes.map(function (l) {
      return [l.code, l.nom, montant(l.montant)];
    }), null, ['', libelleTotal || 'Total', montant(total)]) : vide('Aucun mouvement.'));
    return b;
  }

  ONGLETS.etats = function () {
    var quoi = etat.etatFinancier || 'resultat';
    var promesse = quoi === 'resultat' ? C.resultat(etat.du, etat.au)
                 : quoi === 'bilan' ? C.bilan(etat.au)
                 : quoi === 'flux' ? C.flux(etat.du, etat.au)
                 : lirePlan().then(function () { return C.grandLivre(etat.compteGL || '1110', etat.du, etat.au, etat.pageGL || 1); });
    return promesse.then(function (x) {
      var choix = el('select', 'gs-admin-filtre');
      choix.setAttribute('data-cpt-etat', '');
      choix.setAttribute('aria-label', 'État financier');
      Object.keys(ETATS).forEach(function (k) { var o = el('option', null, ETATS[k]); o.value = k; choix.appendChild(o); });
      choix.value = quoi;
      choix.addEventListener('change', function () { etat.etatFinancier = choix.value; etat.pageGL = 1; afficher(); });
      var plus = [choix];
      if (quoi === 'grand_livre') {
        var sc = el('select', 'gs-admin-filtre');
        sc.setAttribute('aria-label', 'Compte');
        comptesDe(function () { return true; }).forEach(function (o) { var op = el('option', null, o[1]); op.value = o[0]; sc.appendChild(op); });
        sc.value = x.compte;
        sc.addEventListener('change', function () { etat.compteGL = sc.value; etat.pageGL = 1; afficher(); });
        plus.push(sc);
      }
      var noeuds = [barrePeriode(etat.du, etat.au, function (du, au) { etat.du = du; etat.au = au; etat.pageGL = 1; afficher(); }, plus)];
      var periode = quoi === 'bilan' ? ['Au', ' ' + jour(x.au)] : [jour(x.du), ' → ', jour(x.au)];
      var b, csv;
      if (quoi === 'resultat') {
        b = bloc(ETATS.resultat);
        b.appendChild(mentionEtat(x, periode));
        b.appendChild(chiffres([
          { titre: 'Produits', valeur: montant(x.total_produits, 'DOP') },
          { titre: 'Charges', valeur: montant(x.total_charges, 'DOP') },
          { titre: x.resultat >= 0 ? 'Bénéfice de la période' : 'Perte de la période', valeur: montant(x.resultat, 'DOP'), alerte: x.resultat < 0 }]));
        b.appendChild(aide('Revenu compté à l’encaissement (décision du propriétaire). Le résultat n’est ni la marge brute ni l’argent disponible. À faire valider par le comptable.'));
        b.appendChild(tableauComptes('Produits', x.produits, x.total_produits, 'Total des produits'));
        b.appendChild(tableauComptes('Charges', x.charges, x.total_charges, 'Total des charges'));
        csv = [['Produits']].concat(x.produits.map(function (l) { return [l.code, l.nom, l.montant]; }))
          .concat([['', 'Total des produits', x.total_produits], ['Charges']])
          .concat(x.charges.map(function (l) { return [l.code, l.nom, l.montant]; }))
          .concat([['', 'Total des charges', x.total_charges], ['', 'Résultat', x.resultat]]);
      } else if (quoi === 'bilan') {
        b = bloc(ETATS.bilan);
        b.appendChild(mentionEtat(x, periode));
        b.appendChild(chiffres([
          { titre: 'Actif', valeur: montant(x.total_actif, 'DOP') },
          { titre: 'Passif et capitaux', valeur: montant(x.total_passif_capitaux, 'DOP') },
          { titre: 'Équilibre', valeur: x.equilibre ? 'Équilibré' : 'Déséquilibré', alerte: !x.equilibre }]));
        b.appendChild(tableauComptes('Actif', x.actif, x.total_actif, 'Total de l’actif'));
        b.appendChild(tableauComptes('Passif', x.passif, x.total_passif, 'Total du passif'));
        b.appendChild(tableauComptes('Capitaux', x.capitaux.concat([{ code: '', nom: 'Résultat non affecté', montant: x.resultat_non_affecte }]),
                                     x.total_capitaux + x.resultat_non_affecte, 'Total des capitaux'));
        b.appendChild(aide('Les créances des clients sont à l’actif, pas dans la trésorerie. Plan de départ à faire valider par le comptable.'));
        csv = [['Actif']].concat(x.actif.map(function (l) { return [l.code, l.nom, l.montant]; }))
          .concat([['', 'Total de l’actif', x.total_actif], ['Passif']]).concat(x.passif.map(function (l) { return [l.code, l.nom, l.montant]; }))
          .concat([['Capitaux']]).concat(x.capitaux.map(function (l) { return [l.code, l.nom, l.montant]; }))
          .concat([['', 'Résultat non affecté', x.resultat_non_affecte], ['', 'Total du passif et des capitaux', x.total_passif_capitaux]]);
      } else if (quoi === 'flux') {
        b = bloc(ETATS.flux);
        b.appendChild(mentionEtat(x, periode));
        b.appendChild(chiffres([
          { titre: 'Trésorerie au début', valeur: montant(x.ouverture, 'DOP') },
          { titre: 'Variation', valeur: montant(x.variation, 'DOP') },
          { titre: 'Trésorerie à la fin', valeur: montant(x.cloture, 'DOP'), detail: x.verifie ? 'Vérifié : début + variation = fin.' : 'Ne concorde pas.',
            alerte: !x.verifie }]));
        b.appendChild(aide('Caisse, banques et portefeuilles seulement. Un bénéfice ne veut pas dire de l’argent disponible ; les créances ne sont pas de la trésorerie.'));
        b.appendChild(x.categories.length ? tableau(['Catégorie', 'Entrées', 'Sorties', 'Net'], x.categories.map(function (c) {
          return [CATEGORIES_FLUX[c.categorie] || c.categorie, montant(c.entrees), montant(c.sorties), montant(c.net)];
        }), null, ['Total', '', '', montant(x.variation)]) : vide('Aucun mouvement de trésorerie sur la période.'));
        csv = [['Trésorerie au début', x.ouverture]].concat(x.categories.map(function (c) {
          return [CATEGORIES_FLUX[c.categorie] || c.categorie, c.entrees, c.sorties, c.net];
        })).concat([['Variation', x.variation], ['Trésorerie à la fin', x.cloture]]);
      } else {
        b = bloc([ETATS.grand_livre, ' · ' + x.compte + ' · ' + x.nom]);
        b.appendChild(mentionEtat(x, periode));
        b.appendChild(chiffres([
          { titre: 'Solde au début', valeur: montant(x.solde_ouverture, 'DOP') },
          { titre: 'Débits', valeur: montant(x.total_debit, 'DOP') },
          { titre: 'Crédits', valeur: montant(x.total_credit, 'DOP') },
          { titre: 'Solde à la fin', valeur: montant(x.solde_cloture, 'DOP') }]));
        b.appendChild(x.lignes.length ? tableau(['Date', 'N°', 'Libellé', 'Devise', 'Débit', 'Crédit', 'Débit DOP', 'Crédit DOP', 'Solde DOP'],
          x.lignes.map(function (l) {
            return [jour(l.date), String(l.numero), l.libelle, l.devise, Number(l.debit) ? montant(l.debit, l.devise) : '',
                    Number(l.credit) ? montant(l.credit, l.devise) : '', Number(l.debit_dop) ? montant(l.debit_dop) : '',
                    Number(l.credit_dop) ? montant(l.credit_dop) : '', montant(l.solde)];
          })) : vide('Aucune écriture publiée sur ce compte pendant la période.'));
        if (x.pages > 1) {
          b.appendChild(actionsLigne([
            x.page > 1 ? bouton('Page précédente', function () { etat.pageGL = x.page - 1; afficher(); }) : null,
            el('span', 'gs-cpt__reference', x.page + ' / ' + x.pages),
            x.page < x.pages ? bouton('Page suivante', function () { etat.pageGL = x.page + 1; afficher(); }) : null]));
        }
        csv = [['Solde au début', x.solde_ouverture]].concat(x.lignes.map(function (l) {
          return [l.date, l.numero, l.libelle, l.devise, l.debit, l.credit, l.debit_dop, l.credit_dop, l.solde];
        })).concat([['Solde à la fin', x.solde_cloture]]);
      }
      var tete = $('.gs-sv__tete', b);
      var exp = bouton('CSV / Excel', function () {
        telechargerCsv(quoi + '-' + (x.du || x.au) + (x.du ? '-' + x.au : ''), [ETATS[quoi], 'DOP', 'Écritures publiées'], csv);
      });
      var actions = $('.gs-sv__actions', tete);
      if (!actions) { actions = el('div', 'gs-sv__actions'); tete.appendChild(actions); }
      actions.appendChild(exp);
      noeuds.push(b);
      return noeuds;
    });
  };

  /* ---- Contrôles (Phase 7) ----------------------------------------------------------- */
  var CONTROLES = {
    ECRITURES_DESEQUILIBREES: 'Écritures publiées déséquilibrées en DOP',
    BROUILLONS_ANCIENS: 'Brouillons de plus de 30 jours',
    ANOMALIES: 'Anomalies notées ces 30 derniers jours',
    PAIEMENTS_SANS_ECRITURE: 'Paiements de clients sans écriture depuis le démarrage',
    CREANCES_CONCORDANCE: 'Le compte Clients ne concorde pas avec le reste dû des factures',
    MOIS_NON_CLOTURES: 'Mois passés pas encore clôturés',
    DEPENSES_AUTO_APPROUVEES: 'Dépenses approuvées par la personne qui les a soumises',
    TRANSPORTEUR_ECARTS: 'Colis facturés par le transporteur à un autre montant que le coût calculé',
    TRANSPORTEUR_NON_FACTURE: 'Colis facturés aux clients depuis plus de 30 jours sans facture du transporteur',
    BANQUE_NON_RAPPROCHEES: 'Lignes de relevé de plus de 30 jours non rapprochées',
    BANQUE_DOUBLONS_POSSIBLES: 'Lignes de relevé de même date et même montant (doublons possibles)'
  };
  var STATUTS_CONTROLE = { ok: 'Rien à signaler', alerte: 'À corriger', info: 'À vérifier' };
  ONGLETS.controles = function () {
    return C.controles().then(function (x) {
      var b = bloc('Contrôles', null, (x.controles || []).length);
      b.appendChild(aide('Ce que la comptabilité doit vérifier régulièrement. Rien n’est corrigé tout seul : chaque correction passe par une écriture, une extourne ou un rapprochement, au journal.'));
      b.appendChild(tableau(['Contrôle', 'Nombre', 'Statut'], (x.controles || []).map(function (c) {
        return [CONTROLES[c.code] || c.code, String(c.nombre), badge(c.statut, STATUTS_CONTROLE)];
      })));
      return [b];
    });
  };

  /* ---- Les rubriques --------------------------------------------------------------- */
  var boutonsOnglets = $$('[data-cpt-onglet]', vue);
  function choisir(nom) {
    etat.onglet = nom;
    boutonsOnglets.forEach(function (b) {
      var oui = b.getAttribute('data-cpt-onglet') === nom;
      b.setAttribute('aria-selected', oui ? 'true' : 'false');
      b.tabIndex = oui ? 0 : -1;
    });
    afficher();
  }
  boutonsOnglets.forEach(function (b, i) {
    b.addEventListener('click', function () { choisir(b.getAttribute('data-cpt-onglet')); });
    b.addEventListener('keydown', function (e) {
      var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!d) return;
      var n = boutonsOnglets[(i + d + boutonsOnglets.length) % boutonsOnglets.length];
      n.focus();
      choisir(n.getAttribute('data-cpt-onglet'));
    });
  });

  // L'onglet s'ouvre (admin.js, choisirVue) : les droits, puis la rubrique, relus à chaque fois
  window.addEventListener('goship:vue', function (e) {
    if (e.detail !== 'comptabilite') return;
    plan = null;
    API.permissions().then(function (p) { droits = (p && p.permissions) || []; }, function () { droits = []; })
      .then(afficher);
  });
})();
