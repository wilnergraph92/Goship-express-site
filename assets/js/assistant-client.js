/* ==========================================================================
   Goship Express — GoShip AI, Phase 5 : l'assistant des clients
   --------------------------------------------------------------------------
   Un bouton en bas de page (Support, Mon compte) qui ouvre une petite fenêtre :

   - Une question libre, envoyée à la fonction assistant-client
     (API.assistantClient.demander). Client connecté : sa session ; visiteur :
     le canal des visiteurs (fiches publiques et suivi public d'un numéro, rien
     d'autre). Sans fournisseur d'IA, elle répond MODEL_UNAVAILABLE, et la
     fenêtre le dit : rien n'est inventé ici. Avec le répondeur sans IA
     (repondeur.mjs), la réponse porte « repondeur » : la fiche montrée (son
     titre au-dessus du texte), ou les fiches proposées (des boutons : un clic
     pose leur titre comme question), ou le lien vers la page de suivi d'un
     numéro de colis ; sans réponse, le bouton « Parler à une personne » est
     mis en avant.
   - « Parler à une personne » : le client connecté décrit sa demande (sujet,
     numéro de colis ou de facture s'il veut) ; la base enregistre un dossier
     « ouvert » et le dit tel quel. Personne ne l'a pris tant que la base ne
     dit pas « pris en charge » (Phase 7 : la file de l'équipe). Un visiteur
     est invité à se connecter ou à écrire depuis la page Contact.
   - « Mes demandes d'aide » (client connecté) : la liste et le statut que la
     base rend (mes_dossiers_support).

   L'assistant n'écrit rien d'autre : ni colis, ni facture, ni compte. Aucun
   chiffre n'est calculé ici. Le bouton n'apparaît qu'en démonstration ou si
   config.js porte assistantClient: true (décision écrite à part) ; les visiteurs non connectés, en plus,
   assistantVisiteurs: true (le canal des visiteurs, décidé avec l'anti-robot). Les textes
   viennent de la page (<template data-textes>, clés « assistant-… »), traduite
   comme le reste du site.
   ========================================================================== */
(function () {
  'use strict';

  var API = window.GoshipAPI;
  if (!API || !API.assistantClient || !API.assistantClient.actif || !API.outils) return;
  var A = API.assistantClient;
  var t = API.outils.texte;
  // Sans ses textes (page qui ne les porte pas), le bouton ne s'installe pas
  if (!t('assistant-bouton')) return;

  var LANGUES = ['fr', 'en', 'es', 'ht'];
  var MOTIFS = ['colis', 'livraison', 'facture', 'paiement', 'compte', 'pre_alerte', 'reclamation', 'autre'];
  var ERREURS = ['MODEL_UNAVAILABLE', 'RATE_LIMITED', 'ASSISTANT_DISABLED', 'MESSAGE_REQUIRED', 'MESSAGE_TOO_LONG',
                 'ESCALATION_REQUIRES_ACCOUNT', 'REFERENCE_NOT_FOUND', 'INVALID_SUMMARY', 'SUPPORT_LIMIT',
                 'PERMISSION_DENIED', 'NOT_AUTHENTICATED', 'reseau'];
  var langue = (document.documentElement.lang || 'fr').slice(0, 2).toLowerCase();
  if (LANGUES.indexOf(langue) < 0) langue = 'fr';

  var etat = { connecte: false, conversation: null, derniere: '', envoi: false };

  function el(balise, classe, texte) {
    var n = document.createElement(balise);
    if (classe) n.className = classe;
    if (texte !== undefined && texte !== null) n.textContent = texte;
    return n;
  }
  function vider(n) { while (n.firstChild) n.removeChild(n.firstChild); }
  function texteErreur(e) {
    var code = e && e.code;
    return (ERREURS.indexOf(code) >= 0 && t('assistant-erreur-' + code)) || t('assistant-erreur-inconnu');
  }
  // Une clé de requête par demande : rejouée (double clic, réseau), la base rend le même dossier
  function nouvelleCle() {
    var o = new Uint8Array(12);
    (window.crypto || window.msCrypto).getRandomValues(o);
    return 'aide-' + Array.prototype.map.call(o, function (x) { return (x < 16 ? '0' : '') + x.toString(16); }).join('');
  }

  /* ---- La fenêtre ---------------------------------------------------------- */
  var bouton = el('button', 'gs-aide__bouton', t('assistant-bouton'));
  bouton.type = 'button';
  bouton.setAttribute('data-assistant-client', 'ouvrir');
  bouton.setAttribute('aria-expanded', 'false');
  bouton.setAttribute('aria-controls', 'assistant-client');

  var fenetre = el('section', 'gs-aide');
  fenetre.id = 'assistant-client';
  fenetre.hidden = true;
  fenetre.setAttribute('role', 'dialog');
  fenetre.setAttribute('aria-labelledby', 'assistant-client-titre');
  fenetre.setAttribute('data-assistant-client', 'fenetre');

  var entete = el('div', 'gs-aide__entete');
  var titre = el('h2', 'gs-aide__titre', t('assistant-titre'));
  titre.id = 'assistant-client-titre';
  titre.setAttribute('tabindex', '-1');
  var fermer = el('button', 'gs-aide__fermer', '×');
  fermer.type = 'button';
  fermer.setAttribute('aria-label', t('assistant-fermer'));
  fermer.setAttribute('data-assistant-client', 'fermer');
  entete.appendChild(titre);
  entete.appendChild(fermer);

  var intro = el('p', 'gs-aide__intro');
  intro.setAttribute('data-assistant-client', 'intro');
  var demo = API.mode === 'demo' ? el('p', 'gs-aide__demo', t('assistant-demo')) : null;
  var fil = el('div', 'gs-aide__fil');
  fil.setAttribute('aria-live', 'polite');
  fil.setAttribute('data-assistant-client', 'fil');

  var form = el('form', 'gs-aide__form');
  form.setAttribute('data-assistant-client', 'question');
  var lab = el('label', 'gs-aide__label', t('assistant-question'));
  lab.setAttribute('for', 'assistant-client-message');
  var zone = el('textarea', 'gs-aide__zone');
  zone.id = 'assistant-client-message';
  zone.rows = 3;
  zone.maxLength = 2000;
  var envoyer = el('button', 'gs-aide__envoyer', t('assistant-envoyer'));
  envoyer.type = 'submit';
  form.appendChild(lab);
  form.appendChild(zone);
  form.appendChild(envoyer);

  var humain = el('button', 'gs-aide__humain', t('assistant-humain'));
  humain.type = 'button';
  humain.setAttribute('data-assistant-client', 'humain');
  var aide = el('div', 'gs-aide__dossier');
  aide.hidden = true;
  aide.setAttribute('data-assistant-client', 'dossier');
  var demandes = el('div', 'gs-aide__demandes');
  demandes.hidden = true;
  demandes.setAttribute('data-assistant-client', 'demandes');

  [entete, intro, demo, fil, form, humain, aide, demandes].forEach(function (n) { if (n) fenetre.appendChild(n); });
  // Un visiteur non connecté ne voit le bouton que si son canal est ouvert (A.visiteurs : assistantVisiteurs
  // dans config.js, décidé avec l'anti-robot). Sinon il verrait l'assistant et ne recevrait que « assistant
  // arrêté » : le bouton n'est alors posé que pour un client connecté, et pas du tout si la session est illisible.
  function installer() {
    if (bouton.parentNode) return;
    document.body.appendChild(bouton);
    document.body.appendChild(fenetre);
  }
  if (A.visiteurs) installer();
  else API.session().then(function (s) { if (s) installer(); }, function () {});

  function ajouter(qui, texte, classe) {
    var b = el('div', 'gs-aide__message' + (classe ? ' ' + classe : ''));
    b.appendChild(el('strong', 'gs-aide__qui', qui));
    b.appendChild(el('p', null, texte));
    fil.appendChild(b);
    fil.scrollTop = fil.scrollHeight;
    return b;
  }

  // La réponse du répondeur sans IA : seulement ce que la fonction a rendu (titres et numéros de la base)
  function ajouterReponse(r) {
    var rep = r && r.repondeur;
    var texte = r && r.reponse ? String(r.reponse) : t('assistant-erreur-inconnu');
    if (!rep || typeof rep.genre !== 'string') return ajouter(t('assistant-reponse'), texte);
    // Les choix : la phrase (première ligne) et un bouton par fiche proposée, plutôt que la liste numérotée
    var b = ajouter(t('assistant-reponse'), rep.genre === 'choix' ? texte.split('\n')[0] : texte);
    b.setAttribute('data-repondeur', rep.genre);
    humain.classList.toggle('gs-aide__humain--avant', rep.genre === 'aucune');
    if (rep.genre === 'reponse' && rep.titre) {
      b.insertBefore(el('p', 'gs-aide__fiche', String(rep.titre)), b.lastChild);
    } else if (rep.genre === 'choix' && rep.choix && rep.choix.length) {
      var liste = el('div', 'gs-aide__choix');
      rep.choix.slice(0, 3).forEach(function (c) {
        var bc = el('button', 'gs-aide__choix-bouton', String(c.titre));
        bc.type = 'button';
        bc.setAttribute('data-choix', String(c.id));
        bc.addEventListener('click', function () { poser(String(c.titre)); });
        liste.appendChild(bc);
      });
      b.appendChild(liste);
    } else if (rep.genre === 'suivi' && /^GSE-\d{4,12}-(HT|DO|US)$/.test(String(rep.numero))) {
      var a = el('a', 'gs-aide__suivi', t('assistant-voir-suivi'));
      a.href = 'index.html?suivi=' + encodeURIComponent(rep.numero);
      a.setAttribute('data-suivi', rep.numero);
      var p = el('p', null);
      p.appendChild(a);
      b.appendChild(p);
    }
    fil.scrollTop = fil.scrollHeight;
    return b;
  }

  /* ---- Ouvrir, fermer -------------------------------------------------------- */
  function ouvrir() {
    fenetre.hidden = false;
    bouton.setAttribute('aria-expanded', 'true');
    titre.focus();
    API.session().then(function (s) {
      // Déconnecté entre-temps (autre onglet) et canal des visiteurs fermé : le bouton s'en va
      if (!s && !A.visiteurs) {
        fermerFenetre();
        bouton.hidden = true;
        return;
      }
      etat.connecte = !!s;
      intro.textContent = t(etat.connecte ? 'assistant-intro' : 'assistant-intro-visiteur');
      if (etat.connecte) lireDemandes();
    }, function () { intro.textContent = t('assistant-intro-visiteur'); });
  }
  function fermerFenetre() {
    fenetre.hidden = true;
    bouton.setAttribute('aria-expanded', 'false');
    bouton.focus();
  }
  bouton.addEventListener('click', function () { if (fenetre.hidden) ouvrir(); else fermerFenetre(); });
  fermer.addEventListener('click', fermerFenetre);
  fenetre.addEventListener('keydown', function (e) { if (e.key === 'Escape') fermerFenetre(); });

  /* ---- Une question ------------------------------------------------------------- */
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    poser(zone.value.trim());
  });
  function poser(message) {
    if (etat.envoi) return;
    if (!message) { ajouter(t('assistant-reponse'), t('assistant-erreur-MESSAGE_REQUIRED'), 'gs-aide__message--erreur'); return; }
    etat.envoi = true;
    envoyer.disabled = true;
    etat.derniere = message;
    ajouter(t('assistant-vous'), message, 'gs-aide__message--vous');
    zone.value = '';
    var corps = { message: message, langue: langue, cle: nouvelleCle() };
    if (etat.conversation) corps.conversation = etat.conversation;
    A.demander(corps).then(function (r) {
      if (r && r.conversation) etat.conversation = r.conversation;
      ajouterReponse(r);
    }, function (err) {
      ajouter(t('assistant-reponse'), texteErreur(err), 'gs-aide__message--erreur');
    }).then(function () { etat.envoi = false; envoyer.disabled = false; });
  }

  /* ---- Parler à une personne ------------------------------------------------------ */
  function champ(libelle, controle, id) {
    var p = el('p', 'gs-aide__champ');
    var l = el('label', 'gs-aide__label', libelle);
    l.setAttribute('for', id);
    controle.id = id;
    p.appendChild(l);
    p.appendChild(controle);
    return p;
  }
  function formulaireDossier() {
    vider(aide);
    aide.hidden = false;
    if (!etat.connecte) {
      aide.appendChild(el('p', null, t('assistant-erreur-ESCALATION_REQUIRES_ACCOUNT')));
      var liens = el('p', 'gs-aide__liens');
      var a1 = el('a', null, t('assistant-connexion'));
      a1.href = 'connexion.html';
      var a2 = el('a', null, t('assistant-contact'));
      a2.href = 'contacts.html';
      liens.appendChild(a1);
      liens.appendChild(document.createTextNode(' · '));
      liens.appendChild(a2);
      aide.appendChild(liens);
      return;
    }
    var f = el('form', 'gs-aide__form');
    f.setAttribute('data-assistant-client', 'formulaire-dossier');
    f.appendChild(el('p', 'gs-aide__intro', t('assistant-humain-intro')));
    var motif = el('select', 'gs-aide__zone');
    MOTIFS.forEach(function (m) {
      var o = el('option', null, t('assistant-motif-' + m));
      o.value = m;
      motif.appendChild(o);
    });
    var reference = el('input', 'gs-aide__zone');
    reference.type = 'text';
    reference.maxLength = 60;
    reference.autocomplete = 'off';
    var resume = el('textarea', 'gs-aide__zone');
    resume.rows = 3;
    resume.maxLength = 1000;
    resume.value = etat.derniere;
    f.appendChild(champ(t('assistant-motif'), motif, 'assistant-client-motif'));
    f.appendChild(champ(t('assistant-reference'), reference, 'assistant-client-reference'));
    f.appendChild(champ(t('assistant-resume'), resume, 'assistant-client-resume'));
    var actions = el('p', 'gs-aide__actions');
    var transmettre = el('button', 'gs-aide__envoyer', t('assistant-transmettre'));
    transmettre.type = 'submit';
    var annuler = el('button', 'gs-aide__annuler', t('assistant-annuler'));
    annuler.type = 'button';
    actions.appendChild(transmettre);
    actions.appendChild(annuler);
    f.appendChild(actions);
    var retour = el('p', 'gs-aide__retour');
    retour.setAttribute('aria-live', 'polite');
    f.appendChild(retour);
    aide.appendChild(f);
    var cle = nouvelleCle();
    annuler.addEventListener('click', function () { aide.hidden = true; humain.focus(); });
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (etat.envoi) return;
      etat.envoi = true;
      transmettre.disabled = true;
      retour.textContent = '';
      retour.className = 'gs-aide__retour';
      var corps = { message: resume.value, action: 'dossier', motif: motif.value, langue: langue, cle: cle };
      if (reference.value.trim()) corps.reference = reference.value.trim();
      if (etat.conversation) corps.conversation = etat.conversation;
      A.demander(corps).then(function (r) {
        var numero = r && r.dossier ? r.dossier.numero : '';
        vider(aide);
        var ok = el('p', 'gs-aide__retour gs-aide__retour--ok',
                    t(r && r.deja ? 'assistant-dossier-deja' : 'assistant-dossier-ouvert', { numero: numero }));
        ok.setAttribute('data-assistant-client', 'dossier-enregistre');
        aide.appendChild(ok);
        lireDemandes();
      }, function (err) {
        retour.textContent = texteErreur(err);
        retour.className = 'gs-aide__retour gs-aide__retour--erreur';
        // Le texte corrigé est une autre demande : une autre clé
        if (err && ['INVALID_SUMMARY', 'REFERENCE_NOT_FOUND', 'INVALID_REQUEST'].indexOf(err.code) >= 0) cle = nouvelleCle();
      }).then(function () { etat.envoi = false; transmettre.disabled = false; });
    });
    motif.focus();
  }
  humain.addEventListener('click', formulaireDossier);

  /* ---- Mes demandes d'aide : la liste et le statut que la base rend ---------------- */
  function lireDemandes() {
    A.mesDossiers().then(function (liste) {
      vider(demandes);
      demandes.hidden = false;
      demandes.appendChild(el('h3', 'gs-aide__sous-titre', t('assistant-mes-demandes')));
      if (!liste || !liste.length) { demandes.appendChild(el('p', null, t('assistant-aucune-demande'))); return; }
      var ul = el('ul', 'gs-aide__liste');
      liste.forEach(function (d) {
        var li = el('li', null);
        li.setAttribute('data-dossier', d.numero);
        li.setAttribute('data-statut', d.statut);
        li.appendChild(el('strong', null, d.numero));
        li.appendChild(document.createTextNode(' · ' + (t('assistant-motif-' + d.motif) || d.motif) + ' · '));
        li.appendChild(el('span', 'gs-aide__statut gs-aide__statut--' + d.statut, t('assistant-statut-' + d.statut) || d.statut));
        ul.appendChild(li);
      });
      demandes.appendChild(ul);
    }, function () { demandes.hidden = true; });
  }
})();
