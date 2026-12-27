/* ===========================================================================
   GoShip Express — offres marketing du client (candidates 003 et 012).
   - Mon compte : le client lit le texte d'accord en vigueur et accepte ou retire,
     canal par canal (e-mail ; WhatsApp avec un code à 6 chiffres).
   - desabonnement.html : le lien de chaque e-mail marketing, sans connexion.
   Toutes les règles (texte attesté, adresse confirmée, numéro partagé, limites de
   demandes, jeton du lien) sont vérifiées par la base. Rien n'est supposé ici.
   =========================================================================== */
(function (racine) {
  'use strict';

  function API() { return racine.GoshipAPI; }
  function t(cle) {
    var a = API();
    return (a && a.outils && typeof a.outils.texte === 'function' && a.outils.texte(cle)) || '';
  }
  function $(sel, base) { return (base || document).querySelector(sel); }
  function langue() {
    var l = (document.documentElement.lang || 'fr').slice(0, 2);
    return ['fr', 'en', 'es', 'ht'].indexOf(l) >= 0 ? l : 'fr';
  }

  var ERREURS = {
    EMAIL_NOT_CONFIRMED: 'offres-err-email',
    CONTACT_UNAVAILABLE: 'offres-err-contact',
    INVALID_INPUT: 'offres-err-contact',
    REQUEST_RATE_LIMITED: 'offres-err-trop',
    'trop-de-tentatives': 'offres-err-trop',
    SHARED_TARGET_BLOCKED: 'offres-err-partage',
    SHARED_TARGET_POLICY_REQUIRED: 'offres-err-partage',
    POLICY_UNCONFIGURED: 'offres-err-indisponible',
    CONSENT_TEXT_NOT_APPROVED: 'offres-err-indisponible',
    SECURE_CONFIGURATION_UNAVAILABLE: 'offres-err-indisponible',
    absent: 'offres-err-indisponible'
  };
  function cleErreur(e) {
    if (!e) return 'offres-err-generique';
    return ERREURS[e.code] || ERREURS[e.detail] || 'offres-err-generique';
  }

  /* ---- Mon compte -------------------------------------------------------- */
  function messages(ok, erreur) {
    var nOk = $('[data-offres-ok]'), nErr = $('[data-offres-erreur]');
    if (nOk) { nOk.textContent = ok || ''; nOk.hidden = !ok; }
    if (nErr) { nErr.textContent = erreur || ''; nErr.hidden = !erreur; }
  }

  var LIRE = { email: 'marketingCourriel', whatsapp: 'marketingWhatsapp' };

  // Canaux que le client peut accepter ici. Décision de la CEO du 14/12/2026 : le
  // Centre de communication démarre avec l'e-mail seul ; WhatsApp attend une décision
  // séparée (compte Meta, modèles, avis juridique sur D2 et les mots d'arrêt). Tant que
  // le canal est fermé, on ne propose ni d'accepter ni de recevoir un code WhatsApp :
  // la page ne laisse pas croire qu'il fonctionne. Rien n'est effacé dans la base. Un
  // client qui aurait déjà un accord WhatsApp actif garde le seul moyen de le retirer
  // (un retrait doit toujours rester possible). Ouvrir WhatsApp demande une décision
  // écrite, puis le changement de cette ligne et de son essai
  // (essai-communication-ecrans.mjs).
  var CANAUX_OUVERTS = Object.freeze({ email: true, whatsapp: false });

  function afficherCanal(canal, etat, texte) {
    var bloc = $('[data-offre="' + canal + '"]');
    if (!bloc) return false;
    var actif = !!(etat && etat.actif);
    if (!CANAUX_OUVERTS[canal]) {
      // Canal fermé : aucun texte d'accord, aucun bouton « accepter », aucun formulaire
      // de code. Seul un accord déjà actif montre son état et le bouton de retrait.
      texte = null;
      var code = $('[data-offre-code]', bloc);
      if (code) code.hidden = true;
      if (!actif) { bloc.hidden = true; return false; }
    }
    // Sans texte d'accord attesté, on ne propose pas d'accepter ; un client déjà inscrit
    // garde toujours le moyen de retirer son accord.
    if (!texte && !actif) { bloc.hidden = true; return false; }
    bloc.hidden = false;
    $('[data-offre-etat]', bloc).textContent = t(actif ? 'offres-etat-actif' : 'offres-etat-inactif');
    var citation = $('[data-offre-texte]', bloc);
    citation.textContent = texte && !actif ? String(texte.texte || '') : '';
    citation.hidden = !(texte && !actif);
    var accepter = $('[data-offre-accepter]', bloc);
    accepter.hidden = actif || !texte;
    accepter.setAttribute('data-version', texte ? String(texte.version) : '');
    $('[data-offre-retirer]', bloc).hidden = !actif;
    var form = $('[data-offre-code]', bloc);
    if (form && actif) form.hidden = true;
    return true;
  }

  function chargerCanal(canal) {
    var api = API();
    return Promise.all([
      api[LIRE[canal]]().catch(function () { return null; }),
      // Canal fermé : son texte d'accord n'est même pas demandé.
      CANAUX_OUVERTS[canal] ? api.marketingTexte(canal, langue()).catch(function () { return null; }) : null
    ]).then(function (r) { return afficherCanal(canal, r[0], r[1]); });
  }

  function chargerOffres() {
    var panneau = $('[data-offres]');
    if (!panneau) return;
    Promise.all([chargerCanal('email'), chargerCanal('whatsapp')]).then(function (vus) {
      panneau.hidden = !(vus[0] || vus[1]);
    });
  }

  function brancherMonCompte() {
    var panneau = $('[data-offres]');
    if (!panneau) return;
    var api = API();
    if (!api || typeof api.marketingTexte !== 'function') return;
    api.session().then(function (s) { if (s) chargerOffres(); }, function () {});

    panneau.addEventListener('click', function (ev) {
      var bouton = ev.target && ev.target.closest && ev.target.closest('[data-offre-accepter],[data-offre-retirer]');
      if (!bouton) return;
      var canal = bouton.closest('[data-offre]').getAttribute('data-offre');
      messages('', '');
      bouton.disabled = true;
      var appel;
      if (bouton.hasAttribute('data-offre-retirer')) {
        appel = (canal === 'email' ? api.marketingCourrielRetirer() : api.marketingWhatsappRetirer())
          .then(function () { messages(t('offres-ok-retire'), ''); });
      } else if (canal === 'email') {
        appel = api.marketingCourrielAccorder(bouton.getAttribute('data-version'), langue())
          .then(function () { messages(t('offres-ok-accepte'), ''); });
      } else {
        appel = api.marketingWhatsappDemander(bouton.getAttribute('data-version'), langue()).then(function () {
          var form = $('[data-offre="whatsapp"] [data-offre-code]');
          form.hidden = false;
          messages(t('offres-code-envoye'), '');
          var champ = form.querySelector('input');
          if (champ) champ.focus();
        });
      }
      appel.then(function () {
        bouton.disabled = false;
        if (!(canal === 'whatsapp' && bouton.hasAttribute('data-offre-accepter'))) chargerOffres();
      }, function (e) { bouton.disabled = false; messages('', t(cleErreur(e))); });
    });

    var form = $('[data-offre="whatsapp"] [data-offre-code]');
    if (form) form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var code = String(form.elements.code.value || '').replace(/\s+/g, '');
      if (!/^[0-9]{6}$/.test(code)) { messages('', t('offres-code-faux')); return; }
      api.marketingWhatsappConfirmer(code).then(function (r) {
        if (r && r.ok) {
          form.reset();
          form.hidden = true;
          messages(t('offres-ok-accepte'), '');
          chargerOffres();
        } else {
          messages('', t('offres-code-faux'));
        }
      }, function (e) { messages('', t(cleErreur(e))); });
    });
  }

  /* ---- Page de désinscription -------------------------------------------- */
  // La base attend au plus 3 s le verrou du compte (lock_timeout de la candidate 012,
  // point F-02) : si un envoi déjà autorisé le tient encore, l'appel échoue sans rien
  // écrire. Une désinscription doit aboutir : on réessaie alors, deux fois, 4 s plus tard
  // (au-delà de ces 3 s). La fonction est idempotente (exclusion « on conflict do
  // nothing », retrait seulement s'il n'est pas déjà fait). Une réponse { ok: false }
  // (lien faux ou expiré) n'est jamais réessayée.
  var REPRISES_DESABONNEMENT = 2, DELAI_REPRISE_MS = 4000;
  function desabonnerAvecReprise(api, d, j, attendre) {
    attendre = attendre || function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
    function essai(reste) {
      return api.desabonnerCourriel(d, j).then(function (r) { return !!(r && r.ok); }, function (e) {
        if (reste <= 0) throw e;
        return attendre(DELAI_REPRISE_MS).then(function () { return essai(reste - 1); });
      });
    }
    return essai(REPRISES_DESABONNEMENT);
  }

  function brancherDesabonnement() {
    var carte = $('[data-desabonnement]');
    if (!carte) return;
    var attente = $('[data-desabo-attente]'), ok = $('[data-desabo-ok]'), invalide = $('[data-desabo-invalide]');
    function fin(reussi) {
      attente.hidden = true;
      ok.hidden = !reussi;
      invalide.hidden = reussi;
      if (reussi) ok.focus();
    }
    var params = new URLSearchParams(racine.location.search);
    var d = params.get('d'), j = params.get('j');
    // Le jeton ne quitte pas la page : il est retiré de l'adresse affichée et de l'historique.
    try { racine.history.replaceState(null, '', racine.location.pathname); } catch (e) { /* rien */ }
    if (!/^[0-9]{1,18}$/.test(d || '') || !/^[0-9a-f]{64}$/.test(j || '')) { fin(false); return; }
    var api = API();
    if (!api || typeof api.desabonnerCourriel !== 'function') { fin(false); return; }
    desabonnerAvecReprise(api, d, j).then(fin, function () { fin(false); });
  }

  function init() {
    brancherMonCompte();
    brancherDesabonnement();
  }
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
  }

  racine.GoshipOffres = { afficherCanal: afficherCanal, cleErreur: cleErreur, canauxOuverts: CANAUX_OUVERTS,
    desabonnerAvecReprise: desabonnerAvecReprise };
})(typeof window !== 'undefined' ? window : this);
