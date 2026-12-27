/* ==========================================================================
   Goship Express — mesure de l'usage de l'espace client (App Intelligence)
   De courts événements (« Mon compte » ouvert, suivi consulté, factures
   consultées, pré-alerte créée, connexion, inscription) envoyés à NOTRE base,
   jamais à un outil tiers : enregistrer_evenements_app, plateforme « web »
   (outils/supabase-app-intelligence.sql, docs/app-intelligence/CONCEPTION.md §5).
   La base décide de tout : l'identité vient du jeton, les noms et les propriétés
   sont ceux de sa liste blanche, l'équipe n'est jamais mesurée, les plafonds
   sont les siens. Cette page ne compte rien.

   Rien ne part si :
     • mesureUsage n'est pas true dans config.js (l'interrupteur général) ;
     • la page n'est pas servie par siteUrl (ordinateur, copie GitHub Pages) ;
     • le navigateur demande à ne pas être suivi (Global Privacy Control,
       « Ne pas me suivre ») — décision D9-b ;
     • le client a éteint « Mesure de l'usage » dans « Mon compte » sur cet
       appareil — décision D9-a (allumé d'office).

   Ce qui part : le nom de l'événement, son heure, une propriété de la liste
   fermée (« email » ou « google », « colis » ou « suivi », « liste » ou
   « detail », l'identifiant d'une pré-alerte que la base vérifie), et un
   numéro d'installation tiré au hasard, gardé dans ce navigateur. Jamais un
   numéro de colis, un montant, une adresse, ce qui est saisi.

   Les événements attendent dans ce navigateur (gse-usage-file, 50 au plus,
   7 jours au plus) et partent par lots : un événement noté juste avant de
   changer de page (connexion, inscription) part depuis la page suivante, avec
   la session qu'elle a. Éteindre l'interrupteur vide la file.
   ========================================================================== */
(function () {
  'use strict';

  var CFG = window.GOSHIP_CONFIG || {};
  var API = window.GoshipAPI;

  var CLE_FILE = 'gse-usage-file';
  var CLE_INSTALLATION = 'gse-usage-installation';
  var CLE_CHOIX = 'gse-mesure-usage';           // « non » : éteint par le client
  var CLE_DERNIER = 'gse-usage-dernier';        // heure du dernier événement noté
  var CLE_OUVERTURE = 'gse-usage-ouverture';    // heure du dernier app_opened
  var CLE_GOOGLE = 'gse-usage-google';          // sessionStorage : départ vers Google

  var SESSION_MS = 30 * 60 * 1000;              // une session : plus de 30 min sans rien (§3.3)
  var OUVERTURE_MS = 30 * 1000;                 // app_opened : au plus un toutes les 30 s
  var GARDE_MS = 7 * 24 * 3600 * 1000 - 3600 * 1000; // la base refuse au-delà de 7 jours
  var FILE_MAX = 50;                            // un lot : 50 événements au plus
  var DELAI_ENVOI = 2000;
  // Notés hors de « Mon compte » (inscription, connexion) : ils ne prolongent pas la session,
  // sinon l'arrivée dans « Mon compte » juste après ne compterait pas comme une session.
  var HORS_SESSION = ['registration_started', 'registration_completed', 'login_completed'];

  function lire(cle, stock) {
    try { return (stock || window.localStorage).getItem(cle); } catch (e) { return null; }
  }
  function ecrire(cle, valeur, stock) {
    try {
      if (valeur == null) (stock || window.localStorage).removeItem(cle);
      else (stock || window.localStorage).setItem(cle, valeur);
    } catch (e) { /* stockage plein ou refusé : la mesure s'en passe */ }
  }

  // Ce que le site permet, avant le choix du client : réglage, vrai site, navigateur
  function siteAutorise() {
    if (CFG.mesureUsage !== true || !API || API.mode !== 'supabase' || typeof API.envoyerUsage !== 'function') return false;
    var site = String(CFG.siteUrl || '').trim().replace(/\/+$/, '');
    return !!site && window.location.origin === site;
  }
  function navigateurRefuse() {
    var nav = window.navigator || {};
    return nav.globalPrivacyControl === true || nav.doNotTrack === '1' || window.doNotTrack === '1';
  }
  function choixClient() { return lire(CLE_CHOIX) !== 'non'; }
  function actif() { return siteAutorise() && !navigateurRefuse() && choixClient(); }

  // UUID v4, tiré par le navigateur (crypto) : jamais d'identifiant de l'appareil
  function uuid() {
    var c = window.crypto || window.msCrypto;
    if (!c || !c.getRandomValues) return null;
    var o = new Uint8Array(16);
    c.getRandomValues(o);
    o[6] = (o[6] & 0x0f) | 0x40;
    o[8] = (o[8] & 0x3f) | 0x80;
    var h = Array.prototype.map.call(o, function (x) { return (x < 16 ? '0' : '') + x.toString(16); }).join('');
    return h.slice(0, 8) + '-' + h.slice(8, 12) + '-' + h.slice(12, 16) + '-' + h.slice(16, 20) + '-' + h.slice(20);
  }
  var FORME_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

  function installation() {
    var id = lire(CLE_INSTALLATION);
    if (!id || !FORME_UUID.test(id)) {
      id = uuid();
      if (id) ecrire(CLE_INSTALLATION, id);
    }
    return id;
  }

  // La file : les événements encore à envoyer, du plus ancien au plus récent
  function lireFile() {
    var liste;
    try { liste = JSON.parse(lire(CLE_FILE) || '[]'); } catch (e) { liste = []; }
    if (!Array.isArray(liste)) liste = [];
    var limite = Date.now() - GARDE_MS;
    return liste.filter(function (e) {
      return e && FORME_UUID.test(e.id || '') && typeof e.nom === 'string' && Date.parse(e.survenu_le) > limite;
    }).slice(-FILE_MAX);
  }
  function ecrireFile(liste) { ecrire(CLE_FILE, liste.length ? JSON.stringify(liste.slice(-FILE_MAX)) : null); }

  var minuterie = null;
  var enCours = false;

  function planifier() {
    if (minuterie) clearTimeout(minuterie);
    minuterie = setTimeout(envoyer, DELAI_ENVOI);
  }

  function envoyer() {
    minuterie = null;
    if (enCours || !actif()) return;
    var lot = lireFile();
    var id = installation();
    if (!lot.length || !id) return;
    enCours = true;
    var ids = lot.map(function (e) { return e.id; });
    var retirer = function () {
      // Relue : un autre onglet a pu en ajouter pendant l'envoi. La base écarte un
      // événement reçu deux fois (même id), un double envoi ne compte pas double.
      ecrireFile(lireFile().filter(function (e) { return ids.indexOf(e.id) < 0; }));
    };
    API.envoyerUsage({ installation_id: id, plateforme: 'web', version_app: '', evenements: lot })
      .then(function () {
        retirer();
      }, function (err) {
        // Le réseau : on réessaiera plus tard. Tout autre refus (lot illisible,
        // installation d'une autre plateforme, base sans la fonction) : le lot est
        // abandonné, et une installation refusée est retirée.
        if (err && err.code === 'reseau') return;
        retirer();
        if (err && err.code === 'INSTALLATION_PLATFORM_MISMATCH') ecrire(CLE_INSTALLATION, null);
      })
      .then(function () {
        enCours = false;
        if (lireFile().length && actif()) planifier();
      });
  }

  // Note un événement. Le nom et les propriétés sont ceux du catalogue (§5) : la base
  // ignore tout le reste, sans erreur.
  function noter(nom, proprietes) {
    if (!actif()) return;
    var id = uuid();
    if (!id || !installation()) return;
    var maintenant = new Date();
    var liste = lireFile();
    liste.push({ id: id, nom: nom, survenu_le: maintenant.toISOString(), proprietes: proprietes || {} });
    ecrireFile(liste);
    if (HORS_SESSION.indexOf(nom) < 0) ecrire(CLE_DERNIER, String(maintenant.getTime()));
    planifier();
  }

  // « Mon compte » ouvert, ou revenu au premier plan : session_started après plus de
  // 30 minutes sans rien, app_opened au plus toutes les 30 secondes (même sens que
  // dans l'application, CONCEPTION §3.3).
  function ouverture() {
    if (!actif()) return;
    var maintenant = Date.now();
    var dernier = Number(lire(CLE_DERNIER)) || 0;
    var froid = !dernier || maintenant - dernier > SESSION_MS;
    if (froid) noter('session_started');
    var derniereOuverture = Number(lire(CLE_OUVERTURE)) || 0;
    if (froid || maintenant - derniereOuverture > OUVERTURE_MS) {
      ecrire(CLE_OUVERTURE, String(maintenant));
      noter('app_opened', { froid: froid });
    }
  }

  // Continuer avec Google : le départ est noté dans l'onglet (sessionStorage), le
  // retour se lit à l'arrivée dans « Mon compte », la seule page où la session existe.
  function departGoogle(depuis) {
    if (!actif()) return;
    ecrire(CLE_GOOGLE, depuis === 'inscription' ? 'inscription' : 'connexion', window.sessionStorage);
  }
  function retourGoogle() {
    var depuis = lire(CLE_GOOGLE, window.sessionStorage);
    if (!depuis) return;
    ecrire(CLE_GOOGLE, null, window.sessionStorage);
    noter(depuis === 'inscription' ? 'registration_completed' : 'login_completed', { methode: 'google' });
  }

  // L'interrupteur de « Mon compte » (D9-a). Éteint : la file est vidée, rien ne part
  // plus de ce navigateur ; le numéro d'installation est gardé pour qu'un retour ne
  // compte pas une installation de plus.
  function choisir(oui) {
    ecrire(CLE_CHOIX, oui ? null : 'non');
    if (!oui) {
      oublier();
    } else {
      planifier();
    }
  }

  // Déconnexion : ce qui attend encore ne doit pas partir avec la session du compte
  // suivant sur ce navigateur. Le numéro d'installation, lui, est gardé.
  function oublier() {
    ecrireFile([]);
    if (minuterie) { clearTimeout(minuterie); minuterie = null; }
  }

  window.GoshipUsage = {
    // L'interrupteur se montre seulement quand le site mesure vraiment
    disponible: siteAutorise,
    navigateurRefuse: navigateurRefuse,
    choix: choixClient,
    choisir: choisir,
    actif: actif,
    noter: noter,
    ouverture: ouverture,
    departGoogle: departGoogle,
    retourGoogle: retourGoogle,
    oublier: oublier
  };

  // Ce qui attendait (page précédente, réseau coupé) part depuis cette page
  if (actif() && lireFile().length) planifier();
})();
