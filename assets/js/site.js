/* ==========================================================================
   Goship Express — interactions du site
   ========================================================================== */
(function () {
  'use strict';

  /* ---- Réglages : voir assets/js/config.js ------------------------------- */
  var REGLAGES = window.GOSHIP_CONFIG || {};
  var CONFIG = {
    whatsapp: String(REGLAGES.whatsapp || '18495386262').replace(/\D/g, ''),
    formEndpoint: REGLAGES.formEndpoint || ''
  };

  /* ---- Textes affichés par le script, dans chaque langue du site ---------- */
  var TEXTES = {
    fr: {
      menuOuvrir: 'Ouvrir le menu',
      menuFermer: 'Fermer le menu',
      copie: 'Adresse copiée ✓',
      copieChamp: 'Copié ✓',
      copierChamp: 'Copier',
      adresseManquante: 'Complétez votre profil (nom et code client) pour obtenir votre adresse complète : nous ne pouvons pas la composer sans eux.',
      copieEchec: 'Copie impossible : sélectionnez l’adresse à la main',
      suivi: 'Bonjour Goship Express, je souhaite connaître le statut de mon colis. Référence : ',
      devis: 'Bonjour Goship Express, je souhaite un devis.',
      champs: { nom: 'Nom', entreprise: 'Entreprise', email: 'E-mail', telephone: 'Téléphone / WhatsApp',
                corridor: 'Corridor', type_envoi: "Type d'envoi", besoin: 'Besoin' },
      devisWaTitre: 'Demande prête dans WhatsApp.',
      devisWaTexte: 'Appuyez sur « Envoyer » dans WhatsApp pour nous la transmettre. Un responsable corridor vous répond sous 2 heures ouvrées avec un tarif et un délai fermes.',
      devisOkTitre: 'Demande envoyée.',
      devisOkTexte: 'Merci ! Un responsable corridor vous répond sous 2 heures ouvrées avec un tarif et un délai fermes.',
      lettre: "Bonjour Goship Express, je souhaite recevoir vos conseils d'expédition par e-mail : ",
      lettreWa: 'Merci ! Envoyez le message préparé dans WhatsApp pour confirmer votre inscription.',
      lettreOk: 'Merci ! Votre inscription est bien enregistrée.',
      lettreErreur: 'Envoi impossible pour le moment. Réessayez ou écrivez-nous sur WhatsApp.'
    },
    en: {
      menuOuvrir: 'Open menu',
      menuFermer: 'Close menu',
      copie: 'Address copied ✓',
      copieChamp: 'Copied ✓',
      copierChamp: 'Copy',
      adresseManquante: 'Complete your profile (name and customer code) to get your full address: we cannot build it without them.',
      copieEchec: 'Copy failed: please select the address manually',
      suivi: 'Hello Goship Express, I would like to know the status of my package. Reference: ',
      devis: 'Hello Goship Express, I would like a quote.',
      champs: { nom: 'Name', entreprise: 'Company', email: 'Email', telephone: 'Phone / WhatsApp',
                corridor: 'Route', type_envoi: 'Shipment type', besoin: 'Details' },
      devisWaTitre: 'Your request is ready in WhatsApp.',
      devisWaTexte: 'Tap “Send” in WhatsApp to pass it on to us. A route manager will reply within 2 business hours with a firm price and delivery time.',
      devisOkTitre: 'Request sent.',
      devisOkTexte: 'Thank you! A route manager will reply within 2 business hours with a firm price and delivery time.',
      lettre: 'Hello Goship Express, I would like to receive your shipping tips by email: ',
      lettreWa: 'Thank you! Send the prepared message in WhatsApp to confirm your subscription.',
      lettreOk: 'Thank you! Your subscription has been recorded.',
      lettreErreur: 'Unable to send right now. Please try again or message us on WhatsApp.'
    },
    es: {
      menuOuvrir: 'Abrir el menú',
      menuFermer: 'Cerrar el menú',
      copie: 'Dirección copiada ✓',
      copieChamp: 'Copiado ✓',
      copierChamp: 'Copiar',
      adresseManquante: 'Complete su perfil (nombre y código de cliente) para obtener su dirección completa: no podemos componerla sin ellos.',
      copieEchec: 'No se pudo copiar: seleccione la dirección manualmente',
      suivi: 'Hola Goship Express, quisiera saber el estado de mi paquete. Referencia: ',
      devis: 'Hola Goship Express, quisiera una cotización.',
      champs: { nom: 'Nombre', entreprise: 'Empresa', email: 'Correo', telephone: 'Teléfono / WhatsApp',
                corridor: 'Ruta', type_envoi: 'Tipo de envío', besoin: 'Detalles' },
      devisWaTitre: 'Su solicitud está lista en WhatsApp.',
      devisWaTexte: 'Pulse «Enviar» en WhatsApp para hacérnosla llegar. Un encargado de ruta le responderá en menos de 2 horas hábiles con un precio y un plazo firmes.',
      devisOkTitre: 'Solicitud enviada.',
      devisOkTexte: '¡Gracias! Un encargado de ruta le responderá en menos de 2 horas hábiles con un precio y un plazo firmes.',
      lettre: 'Hola Goship Express, quisiera recibir sus consejos de envío por correo: ',
      lettreWa: '¡Gracias! Envíe el mensaje preparado en WhatsApp para confirmar su suscripción.',
      lettreOk: '¡Gracias! Su suscripción ha quedado registrada.',
      lettreErreur: 'No se pudo enviar por ahora. Inténtelo de nuevo o escríbanos por WhatsApp.'
    },
    ht: {
      menuOuvrir: 'Louvri meni an',
      menuFermer: 'Fèmen meni an',
      copie: 'Adrès la kopye ✓',
      copieChamp: 'Kopye ✓',
      copierChamp: 'Kopye',
      adresseManquante: 'Ranpli pwofil ou (non ak kòd kliyan) pou w jwenn adrès konplè ou a : nou pa ka konpoze l san yo.',
      copieEchec: 'Nou pa rive kopye l : seleksyone adrès la ak men ou',
      suivi: 'Bonjou Goship Express, mwen ta renmen konnen ki kote koli mwen an ye. Referans : ',
      devis: 'Bonjou Goship Express, mwen ta renmen yon devi.',
      champs: { nom: 'Non', entreprise: 'Konpayi', email: 'Imèl', telephone: 'Telefòn / WhatsApp',
                corridor: 'Wout', type_envoi: 'Kalite koli', besoin: 'Detay' },
      devisWaTitre: 'Demann ou an pare nan WhatsApp.',
      devisWaTexte: 'Peze « Voye » nan WhatsApp pou voye l ba nou. Yon responsab wout ap reponn ou nan 2 èdtan travay, ak yon pri ak yon dele ki fiks.',
      devisOkTitre: 'Demann lan pati.',
      devisOkTexte: 'Mèsi ! Yon responsab wout ap reponn ou nan 2 èdtan travay, ak yon pri ak yon dele ki fiks.',
      lettre: 'Bonjou Goship Express, mwen ta renmen resevwa konsèy ekspedisyon nou yo pa imèl : ',
      lettreWa: 'Mèsi ! Voye mesaj ki pare nan WhatsApp la pou konfime enskripsyon ou.',
      lettreOk: 'Mèsi ! Enskripsyon ou anrejistre.',
      lettreErreur: 'Nou pa rive voye l kounye a. Eseye ankò oswa ekri nou sou WhatsApp.'
    }
  };
  var LANGUE = (document.documentElement.lang || 'fr').slice(0, 2).toLowerCase();
  var T = TEXTES[LANGUE] || TEXTES.fr;

  function whatsappUrl(text) {
    return 'https://wa.me/' + CONFIG.whatsapp + '?text=' + encodeURIComponent(text);
  }

  // Ouvre WhatsApp dans un nouvel onglet (ou l'application sur mobile).
  function openWhatsApp(text) {
    var link = document.createElement('a');
    link.href = whatsappUrl(text);
    link.target = '_blank';
    link.rel = 'noopener';
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  // Les e-mails reçus par Goship ont un objet en français, avec la langue du visiteur.
  function sendToEndpoint(form, subject) {
    var data = new FormData(form);
    data.append('_subject', subject + ' [' + LANGUE.toUpperCase() + ']');
    data.append('langue', LANGUE);
    return fetch(CONFIG.formEndpoint, {
      method: 'POST',
      body: data,
      headers: { Accept: 'application/json' }
    }).then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
    });
  }

  function field(form, name) {
    var el = form.elements[name];
    return el ? String(el.value || '').trim() : '';
  }

  /* ---- Sélecteur de langue ------------------------------------------------- */
  var langMenus = Array.prototype.slice.call(document.querySelectorAll('[data-lang-menu]'));
  function closeLangMenus(except) {
    langMenus.forEach(function (d) { if (d !== except) d.open = false; });
  }

  /* ---- Menu mobile ------------------------------------------------------- */
  var header = document.querySelector('[data-header]');
  var toggle = document.querySelector('[data-menu-toggle]');
  var setOpen = function () {};
  if (header && toggle) {
    setOpen = function (open) {
      header.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? T.menuFermer : T.menuOuvrir);
      if (open) closeLangMenus();
    };
    toggle.addEventListener('click', function () {
      setOpen(!header.classList.contains('is-open'));
    });
    header.addEventListener('click', function (e) {
      if (e.target.closest('.gs-nav a, .gs-actions a')) setOpen(false);
    });
    var desktop = window.matchMedia('(min-width: 1024px)');
    var onChange = function () { if (desktop.matches) setOpen(false); };
    if (desktop.addEventListener) desktop.addEventListener('change', onChange);
    else if (desktop.addListener) desktop.addListener(onChange);
  }

  langMenus.forEach(function (menu) {
    menu.addEventListener('toggle', function () {
      if (menu.open) {
        closeLangMenus(menu);
        if (header && header.classList.contains('is-open')) setOpen(false);
      }
    });
  });
  document.addEventListener('click', function (e) {
    if (!e.target.closest('[data-lang-menu]')) closeLangMenus();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var openMenu = langMenus.filter(function (d) { return d.open; })[0];
    if (openMenu) {
      openMenu.open = false;
      openMenu.querySelector('summary').focus();
    } else if (header && header.classList.contains('is-open')) {
      setOpen(false);
      toggle.focus();
    }
  });

  /* ---- Copier l'adresse de réception USA --------------------------------- */
  // Une ligne vide dans le tableau (le nom et le code d'un client dont le profil est incomplet)
  // ne doit jamais produire une adresse fausse : le tableau porte alors data-incomplet.
  function addressText(table) {
    var v = {};
    Array.prototype.forEach.call(table.children, function (row) {
      var cells = row.children;
      if (cells.length >= 2) v[cells[0].textContent.trim()] = cells[1].textContent.trim();
    });
    return [
      v['Name'],
      v['Address 1'],
      v['Address 2'],
      [v['City'], [v['State'], v['Zip Code']].filter(Boolean).join(' ')].filter(Boolean).join(', '),
      v['Country'],
      v['Phone']
    ].filter(Boolean).join('\n');
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).catch(function () { return legacyCopy(text); });
    }
    return legacyCopy(text);
  }

  function legacyCopy(text) {
    return new Promise(function (resolve, reject) {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      ta.remove();
      if (ok) resolve(); else reject(new Error('copy failed'));
    });
  }

  // Étape 4 du plan d'animation (02/01/2027) : une copie réussie se voit sur le bouton même
  // (il passe au vert et une coche se dessine, site.css .gs-copie-faite), pas seulement dans le
  // message. La couleur reste quand le visiteur demande moins d'animation : c'est une information.
  function marquerCopie(bouton) {
    bouton.classList.remove('gs-copie-faite');
    void bouton.offsetWidth; // relance l'animation sur un second clic rapproché
    bouton.classList.add('gs-copie-faite');
    clearTimeout(bouton.gsCopie);
    bouton.gsCopie = setTimeout(function () { bouton.classList.remove('gs-copie-faite'); }, 1800);
  }

  document.querySelectorAll('[data-action="copy-address"]').forEach(function (btn) {
    var scope = btn.closest('section, aside') || document;
    var table = scope.querySelector('[data-address-table]');
    var feedback = scope.querySelector('[data-copy-feedback]');
    if (!table) return;
    var timer;
    function dire(texte, erreur, bouton) {
      if (bouton && !erreur) marquerCopie(bouton);
      if (!feedback) return;
      feedback.textContent = texte;
      feedback.hidden = false;
      feedback.classList.toggle('gs-copie-ok--erreur', !!erreur);
      clearTimeout(timer);
      if (!erreur) timer = setTimeout(function () { feedback.hidden = true; }, 2600);
    }
    // Un bouton par ligne du tableau : le nom, l'adresse, la ville, le code postal, le téléphone…
    // se copient séparément, pour les formulaires des magasins qui les demandent champ par champ.
    Array.prototype.forEach.call(table.querySelectorAll('[data-copier-champ]'), function (b) {
      var rang = b.parentNode;
      var libelle = rang.children[0].textContent.trim();
      b.setAttribute('aria-label', T.copierChamp + ' ' + libelle);
      b.setAttribute('title', T.copierChamp + ' ' + libelle);
      b.addEventListener('click', function () {
        if (table.hasAttribute('data-incomplet') && rang.children[1].hasAttribute('data-nom-adresse')) {
          dire(T.adresseManquante, true);
          return;
        }
        var valeur = rang.children[1].textContent.trim();
        if (!valeur) { dire(T.adresseManquante, true); return; }
        copyText(valeur).then(function () { dire(T.copieChamp + ' ' + libelle, false, b); },
                              function () { dire(T.copieEchec, true); });
      });
    });
    btn.addEventListener('click', function () {
      // Sans nom ni code client, l'adresse ne serait pas celle du client : on n'en compose pas.
      if (table.hasAttribute('data-incomplet')) { dire(T.adresseManquante, true); return; }
      copyText(addressText(table)).then(function () { dire(T.copie, false, btn); },
                                        function () { dire(T.copieEchec, true); });
    });
  });

  /* ---- Espace client : « Créer un compte » devient « Mon compte » ---------- */
  var DEMO = !(REGLAGES.supabaseUrl && REGLAGES.supabaseKey);
  function sessionOuverte() {
    try {
      if (DEMO) return !!localStorage.getItem('gse-demo-session');
      for (var i = 0; i < localStorage.length; i++) {
        if (/^sb-.+-auth-token$/.test(localStorage.key(i) || '')) return true;
      }
    } catch (e) { /* stockage indisponible */ }
    return false;
  }
  function majSession() {
    var connecte = sessionOuverte();
    document.querySelectorAll('[data-session]').forEach(function (el) {
      el.hidden = (el.getAttribute('data-session') === 'oui') !== connecte;
    });
  }
  majSession();
  window.addEventListener('storage', majSession);
  document.addEventListener('goship:session', majSession);

  /* Les boutons Google Play et App Store sont écrits par build.py selon config.js
     (« Bientôt sur » ou un vrai lien « Disponible sur ») : rien à faire ici. Une
     adresse de boutique ajoutée demande de relancer build.py puis traduire.py. */

  /* ---- Suivi de colis ------------------------------------------------------
     Espace client actif : recherche du colis (numéro GSE ou suivi du vendeur)
     et affichage de ses étapes. Sinon : demande de suivi préparée dans WhatsApp. */
  document.querySelectorAll('form[data-form="track"]').forEach(function (form) {
    var scope = form.closest('section') || document;
    var result = scope.querySelector('[data-track-result]');
    var bouton = form.querySelector('[type="submit"]');
    var API = null;
    if (!result) return;

    function montrer(etat) {
      result.querySelectorAll('[data-track-etat]').forEach(function (bloc) {
        bloc.hidden = bloc.getAttribute('data-track-etat') !== etat;
      });
      result.hidden = false;
    }

    function viaWhatsApp(ref) {
      openWhatsApp(T.suivi + ref);
      montrer('whatsapp');
    }

    function afficherColis(colis) {
      var O = API.outils;
      var badge = result.querySelector('[data-track-statut]');
      badge.textContent = O.texte('statut-' + colis.statut);
      badge.className = 'gs-badge gs-badge--' + colis.statut;
      result.querySelector('[data-track-maj]').textContent = O.texte('maj', { date: O.date(colis.maj_le, true) });
      O.remplirHistorique(result.querySelector('[data-track-historique]'), colis.historique);
      result.querySelectorAll('[data-track-ref]').forEach(function (el) { el.textContent = colis.numero; });
      // Étape 4 : la frise part de zéro une fois à l'écran, puis se remplit étape par étape
      // (délais dans site.css). Remplie pendant qu'elle était cachée, elle apparaîtrait d'un coup.
      var frise = result.querySelector('[data-track-etapes]');
      Array.prototype.forEach.call(frise.children, function (li) { li.classList.remove('is-fait', 'is-actuel'); });
      montrer('trouve');
      void frise.offsetWidth;
      O.remplirEtapes(frise, colis.statut, colis.historique);
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var input = form.elements.ref;
      var ref = String(input.value || '').trim().toUpperCase();
      if (!ref) { secouer(input); input.focus(); return; }
      result.querySelectorAll('[data-track-ref]').forEach(function (el) { el.textContent = ref; });
      result.querySelectorAll('[data-track-link]').forEach(function (a) { a.href = whatsappUrl(T.suivi + ref); });

      API = window.GoshipAPI; // chargé après ce script (api.js)
      if (!API || API.mode === 'off') { viaWhatsApp(ref); return; }
      if (/^GSE-?\d{6,}$/.test(ref.replace(/\s+/g, ''))) { montrer('code-client'); return; }
      // Un numéro de commande Amazon ne se suit nulle part : on le dit sans rien chercher
      if (/^\d{3}-\d{7}-\d{7}$/.test(ref.replace(/\s+/g, ''))) { montrer('commande'); return; }

      bouton.disabled = true;
      form.setAttribute('aria-busy', 'true');
      API.suivre(ref).then(function (colis) {
        if (colis) { afficherColis(colis); return; }
        // Pas encore chez nous. Un numéro qui a la forme d'un suivi de transporteur (des lettres
        // et au moins six chiffres, sans le préfixe GSE) : la page publique ne montre RIEN du
        // suivi externe (décision du CEO, Phase 4) ; elle dit où le suivre, une fois connecté.
        var n = ref.replace(/\s+/g, '');
        montrer(!/^GSE/.test(n) && /^[A-Z0-9-]{8,40}$/.test(n) && (n.match(/\d/g) || []).length >= 6
          ? 'transporteur' : 'introuvable');
      }, function () {
        viaWhatsApp(ref);
      }).then(function () {
        bouton.disabled = false;
        form.removeAttribute('aria-busy');
        if (result.getBoundingClientRect().top > window.innerHeight * 0.8) {
          result.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      });
    });
  });

  /* ---- Demande de devis (page Contacts) ----------------------------------- */
  document.querySelectorAll('form[data-form="quote"]').forEach(function (form) {
    var scope = form.parentElement;
    var success = scope.querySelector('[data-form-success]');
    var title = success && success.querySelector('[data-success-title]');
    var text = success && success.querySelector('[data-success-text]');
    var link = success && success.querySelector('[data-success-link]');
    var error = form.querySelector('[data-form-error]');
    var submit = form.querySelector('[type="submit"]');

    function showSuccess(viaWhatsApp, message) {
      if (viaWhatsApp) {
        title.textContent = T.devisWaTitre;
        text.textContent = T.devisWaTexte;
        link.href = whatsappUrl(message);
        link.hidden = false;
      } else {
        title.textContent = T.devisOkTitre;
        text.textContent = T.devisOkTexte;
        link.hidden = true;
      }
      form.hidden = true;
      success.hidden = false;
      success.focus();
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (field(form, '_gotcha')) return;
      if (error) error.hidden = true;

      var lines = [T.devis, ''];
      ['nom', 'entreprise', 'email', 'telephone', 'corridor', 'type_envoi', 'besoin'].forEach(function (name) {
        var value = field(form, name);
        if (value) lines.push(T.champs[name] + ' : ' + value);
      });
      if (LANGUE === 'en' || LANGUE === 'es') {
        lines = lines.map(function (l) { return l.replace(' : ', ': '); });
      }
      var message = lines.join('\n');

      if (!CONFIG.formEndpoint) {
        openWhatsApp(message);
        showSuccess(true, message);
        return;
      }
      submit.disabled = true;
      sendToEndpoint(form, 'Demande de devis — ' + field(form, 'nom')).then(function () {
        showSuccess(false);
      }, function () {
        if (error) error.hidden = false;
      }).then(function () {
        submit.disabled = false;
      });
    });

    scope.querySelectorAll('[data-action="form-reset"]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        form.reset();
        success.hidden = true;
        form.hidden = false;
        var first = form.querySelector('input:not(.gs-hp)');
        if (first) first.focus();
      });
    });
  });

  /* ---- Inscription aux conseils (page Blog) -------------------------------- */
  document.querySelectorAll('form[data-form="newsletter"]').forEach(function (form) {
    var note = form.querySelector('[data-form-note]');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (field(form, '_gotcha')) return;
      var email = field(form, 'email');

      function done(msg) {
        Array.prototype.forEach.call(form.children, function (el) {
          if (el !== note) el.hidden = true;
        });
        note.textContent = msg;
        note.hidden = false;
      }

      if (!CONFIG.formEndpoint) {
        openWhatsApp(T.lettre + email);
        done(T.lettreWa);
        return;
      }
      sendToEndpoint(form, 'Inscription aux conseils — ' + email).then(function () {
        done(T.lettreOk);
      }, function () {
        note.textContent = T.lettreErreur;
        note.hidden = false;
      });
    });
  });

  /* ---- Animations -----------------------------------------------------------
     Discrètes et cohérentes : les sections apparaissent au défilement, les
     éléments flottants se décalent légèrement (parallaxe), un halo suit la
     souris sur les bandeaux sombres et les boutons principaux s'attirent vers
     le curseur. Rien ne bouge si le visiteur a demandé à réduire les animations. */
  function media(requete) {
    return window.matchMedia ? window.matchMedia(requete) : { matches: false };
  }
  var mouvementReduit = media('(prefers-reduced-motion: reduce)').matches;
  var souris = media('(hover: hover) and (pointer: fine)').matches;
  // Le visiteur économise ses données (réglage du navigateur ou du téléphone)
  var economie = !!(navigator.connection && navigator.connection.saveData);

  // En-tête : ombre plus marquée dès que la page défile
  if (header) {
    var defile = null;
    var majEntete = function () {
      var d = window.scrollY > 8;
      if (d !== defile) { defile = d; header.classList.toggle('is-scrolled', d); }
    };
    majEntete();
    window.addEventListener('scroll', majEntete, { passive: true });
  }

  // Titres de section : les mots montent un à un quand le titre arrive à l'écran
  // (idée reprise des « textes découpés » des bibliothèques d'animation, refaite ici
  // sans dépendance). À la fin, le titre reprend son contenu d'origine : lecteurs
  // d'écran et recherche dans la page le lisent d'un seul tenant, comme avant.
  function decouperTitre(titre) {
    if (titre.hasAttribute('data-mots')) return;
    var original = titre.innerHTML, n = 0, refus = false;
    var parcourir = function (noeud) {
      Array.prototype.slice.call(noeud.childNodes).forEach(function (enfant) {
        if (refus) return;
        if (enfant.nodeType === 3) {
          if (!/\S/.test(enfant.nodeValue)) return;
          var frag = document.createDocumentFragment();
          enfant.nodeValue.split(/(\s+)/).forEach(function (m) {
            if (!m) return;
            if (!/\S/.test(m)) { frag.appendChild(document.createTextNode(m)); return; }
            var mot = document.createElement('span');
            mot.className = 'gs-mot';
            mot.style.setProperty('--i', n++);
            mot.textContent = m;
            frag.appendChild(mot);
          });
          noeud.replaceChild(frag, enfant);
        } else if (enfant.nodeType === 1) {
          // un texte en dégradé ou une image dans le titre : on ne le découpe pas
          var st = getComputedStyle(enfant);
          if (/text/.test(st.webkitBackgroundClip || st.backgroundClip || '') || /^(IMG|SVG|PICTURE|VIDEO)$/i.test(enfant.tagName)) refus = true;
          else if (enfant.tagName !== 'BR') parcourir(enfant);
        }
      });
    };
    parcourir(titre);
    if (refus || !n || n > 24) { titre.innerHTML = original; return; }
    titre.setAttribute('data-mots', '');
    titre.classList.add('gs-mots');
    var finis = 0;
    titre.addEventListener('animationend', function fin(ev) {
      if (!ev.target.classList || !ev.target.classList.contains('gs-mot')) return;
      if (++finis < n) return;
      titre.removeEventListener('animationend', fin);
      titre.innerHTML = original;
      titre.classList.remove('gs-mots', 'gs-mots--in');
      titre.removeAttribute('data-mots');
    });
  }

  // Apparition au défilement : titres de section, colonnes et cartes
  function initApparitions() {
    var main = document.querySelector('main');
    if (!main || !('IntersectionObserver' in window)) return;
    var cibles = [];
    var marque = function (el) { return cibles.indexOf(el) >= 0; };
    var dansCible = function (el) {
      for (var p = el.parentElement; p && p !== main; p = p.parentElement) if (marque(p)) return true;
      return false;
    };
    var enfants = function (el) {
      return Array.prototype.filter.call(el.children, function (c) {
        return !/^(BR|SCRIPT|TEMPLATE|STYLE|INPUT)$/.test(c.tagName) && !c.hidden &&
          !c.hasAttribute('data-parallax') && getComputedStyle(c).position !== 'absolute';
      });
    };
    var ajouter = function (el) { if (!marque(el) && !dansCible(el)) cibles.push(el); };
    var titresDe = function (el) {
      return el.tagName === 'H2' ? [el] : Array.prototype.slice.call(el.querySelectorAll('h2'));
    };

    Array.prototype.forEach.call(main.children, function (bloc) {
      if (bloc.id === 'top' || bloc.hasAttribute('data-no-reveal') || /^(TEMPLATE|SCRIPT)$/.test(bloc.tagName)) return;
      // Grilles : chaque colonne ou carte
      bloc.querySelectorAll('[style*="display:grid"]').forEach(function (grille) {
        if (marque(grille) || dansCible(grille)) return;
        var k = enfants(grille);
        if (k.length >= 2 && k.length <= 24) k.forEach(ajouter);
      });
      // Titres de section, avec leur surtitre, leur texte et leurs boutons
      bloc.querySelectorAll('h2').forEach(function (titre) {
        if (dansCible(titre)) return;
        var groupe = titre.parentElement;
        var k = enfants(groupe);
        if (k.length <= 2 && groupe !== bloc && enfants(groupe.parentElement).length <= 4) {
          groupe = groupe.parentElement;
          k = enfants(groupe);
        }
        if (k.length <= 8) k.forEach(ajouter);
      });
    });

    var observateur = new IntersectionObserver(function (entrees) {
      var visibles = entrees.filter(function (e) { return e.isIntersecting; }).map(function (e) { return e.target; });
      visibles.sort(function (a, b) { return a.compareDocumentPosition(b) & 4 ? -1 : 1; });
      visibles.forEach(function (el, i) {
        observateur.unobserve(el);
        el.style.setProperty('--gs-delai', Math.min(i * 90, 450) + 'ms');
        el.classList.add('gs-reveal--in');
        titresDe(el).forEach(function (t) {
          if (!t.classList.contains('gs-mots')) return;
          t.style.setProperty('--gs-delai', Math.min(i * 90, 450) + 'ms');
          t.classList.add('gs-mots--in');
        });
        el.addEventListener('animationend', function fin(ev) {
          if (ev.target !== el) return;
          el.removeEventListener('animationend', fin);
          el.classList.remove('gs-reveal', 'gs-reveal--in');
          el.style.removeProperty('--gs-delai');
        });
      });
    }, { rootMargin: '0px 0px -10% 0px' });

    // Ce qui est déjà à l'écran au chargement reste en place (aucun clignotement)
    var hauteur = window.innerHeight;
    cibles.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < hauteur * 0.92 && r.bottom > 0) return;
      el.classList.add('gs-reveal');
      titresDe(el).forEach(decouperTitre);
      observateur.observe(el);
    });
  }

  // Parallaxe : photo de fond des bandeaux et éléments flottants [data-parallax]
  function initParallaxe() {
    var elements = [];
    var fond = document.querySelector('main > section#top > img:first-child');
    if (fond) elements.push({ el: fond, zone: fond.parentElement, vitesse: 0.22, fond: true });
    document.querySelectorAll('[data-parallax]').forEach(function (el) {
      elements.push({ el: el, zone: el.parentElement, vitesse: parseFloat(el.getAttribute('data-parallax')) || 0 });
    });
    if (!elements.length) return;
    var ecranLarge = media('(min-width: 768px)');
    var prevu = false;
    var maj = function () {
      prevu = false;
      var h = window.innerHeight;
      elements.forEach(function (it) {
        if (!ecranLarge.matches) {
          if (it.actif) { it.el.style.translate = ''; it.actif = false; }
          return;
        }
        var r = it.zone.getBoundingClientRect();
        if (r.bottom < -200 || r.top > h + 200) return;
        var y = it.fond ? Math.max(0, -r.top) * it.vitesse : -(r.top + r.height / 2 - h / 2) * it.vitesse;
        it.el.style.translate = '0 ' + y.toFixed(1) + 'px';
        it.actif = true;
      });
    };
    var demander = function () {
      if (!prevu) { prevu = true; requestAnimationFrame(maj); }
    };
    window.addEventListener('scroll', demander, { passive: true });
    window.addEventListener('resize', demander);
    maj();
  }

  // Halo orange qui suit la souris sur les bandeaux sombres
  function initHalo() {
    document.querySelectorAll('main > section#top, .gs-espace-tete, .gs-carte-auth__tete').forEach(function (zone) {
      var x = 0, y = 0, prevu = false;
      zone.classList.add('gs-halo');
      zone.addEventListener('pointermove', function (e) {
        var r = zone.getBoundingClientRect();
        x = e.clientX - r.left;
        y = e.clientY - r.top;
        if (prevu) return;
        prevu = true;
        requestAnimationFrame(function () {
          prevu = false;
          zone.style.setProperty('--gs-x', x + 'px');
          zone.style.setProperty('--gs-y', y + 'px');
        });
      }, { passive: true });
      zone.addEventListener('pointerenter', function () { zone.classList.add('gs-halo--actif'); });
      zone.addEventListener('pointerleave', function () { zone.classList.remove('gs-halo--actif'); });
    });
  }

  // Boutons principaux légèrement « aimantés » par le curseur
  function initAimant() {
    document.querySelectorAll('.hv-fill-cta-lift, .gs-cta').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        if (e.pointerType && e.pointerType !== 'mouse') return;
        var r = el.getBoundingClientRect();
        var dx = (e.clientX - r.left) / r.width - 0.5;
        var dy = (e.clientY - r.top) / r.height - 0.5;
        el.style.translate = (dx * 10).toFixed(1) + 'px ' + (dy * 6).toFixed(1) + 'px';
      });
      el.addEventListener('pointerleave', function () { el.style.translate = ''; });
    });
  }

  // Menu principal : au survol, le mot roule vers le haut et sa copie prend sa place
  // (idée reprise du « texte qui roule » des menus animés). La copie n'est qu'un
  // dessin en CSS (::after), que les lecteurs d'écran ne lisent pas deux fois.
  function initRoulement() {
    document.querySelectorAll('.gs-nav > a').forEach(function (lien) {
      if (lien.children.length || !/\S/.test(lien.textContent)) return;
      var texte = lien.textContent.trim();
      var cadre = document.createElement('span');
      var ligne = document.createElement('span');
      cadre.className = 'gs-roule';
      ligne.className = 'gs-roule__t';
      ligne.setAttribute('data-texte', texte);
      ligne.textContent = texte;
      cadre.appendChild(ligne);
      lien.textContent = '';
      lien.appendChild(cadre);
    });
  }

  // Pages guides (Tarifs, FAQ, Adresse Miami…) : une fine barre orange sous l'en-tête
  // dit où l'on en est de la lecture. Elle suit seulement le défilement du visiteur ;
  // elle reste donc aussi quand il demande moins d'animation (sans aucune transition).
  function initLecture() {
    if (!header || !document.querySelector('.gs-guide-tete')) return;
    var barre = document.createElement('div');
    barre.className = 'gs-lecture';
    barre.setAttribute('aria-hidden', 'true');
    header.appendChild(barre);
    var prevu = false;
    var maj = function () {
      prevu = false;
      var total = document.documentElement.scrollHeight - window.innerHeight;
      var p = total > 0 ? Math.min(1, Math.max(0, window.scrollY / total)) : 0;
      barre.style.setProperty('--gs-lecture', p.toFixed(4));
    };
    var demander = function () { if (!prevu) { prevu = true; requestAnimationFrame(maj); } };
    window.addEventListener('scroll', demander, { passive: true });
    window.addEventListener('resize', demander);
    maj();
  }

  // Accueil, « Le trajet de votre colis » (étape 2 du plan d'animation, idée reprise des routes
  // SVG qui suivent le défilement) : la route passe par chaque repère de la liste (Miami, les cinq
  // étapes, Haïti et la République dominicaine) ; la part dessinée suit la lecture de la section
  // et un colis la parcourt, allumant chaque étape qu'il atteint. La route est recalculée d'après
  // la place réelle des repères : elle suit la mise en page, quelle que soit la langue.
  // Moins d'animation demandée ou économie de données : route entière, étapes allumées, pas de colis.
  function initTrajet() {
    var bloc = document.querySelector('[data-trajet]');
    var parcours = bloc && bloc.querySelector('[data-trajet-parcours]');
    if (!parcours || !document.createElementNS) return;
    var reperes = Array.prototype.slice.call(parcours.querySelectorAll('[data-trajet-repere]'));
    var etapes = Array.prototype.slice.call(parcours.querySelectorAll('[data-trajet-etape]'));
    if (reperes.length < 2) return;
    var calme = mouvementReduit || economie;
    var NS = 'http://www.w3.org/2000/svg';
    var creer = function (nom, attributs, parent) {
      var el = document.createElementNS(NS, nom);
      for (var k in attributs) el.setAttribute(k, attributs[k]);
      if (parent) parent.appendChild(el);
      return el;
    };
    var svg = creer('svg', { 'class': 'gs-trajet__route', 'aria-hidden': 'true', focusable: 'false' });
    var fond = creer('path', { 'class': 'gs-trajet__route-fond' }, svg);
    var trace = creer('path', { 'class': 'gs-trajet__route-trace' }, svg);
    // Le colis a son propre calque, au-dessus des pastilles des étapes, que la route passe dessous
    var calque = creer('svg', { 'class': 'gs-trajet__route gs-trajet__route--colis', 'aria-hidden': 'true', focusable: 'false' });
    var colis = creer('g', { 'class': 'gs-trajet__colis' }, calque);
    creer('circle', { 'class': 'gs-trajet__halo', r: '19' }, colis);
    var boite = creer('g', { transform: 'translate(-11 -11)' }, colis);
    creer('path', { 'class': 'gs-trajet__boite', d: 'M2 6.5 11 2l9 4.5v9L11 20l-9-4.5z' }, boite);
    creer('path', { 'class': 'gs-trajet__ruban', d: 'M2 6.5 11 11l9-4.5M11 11v9' }, boite);
    parcours.insertBefore(svg, parcours.firstChild);
    if (!calme) parcours.appendChild(calque);
    bloc.classList.add('gs-trajet--vivant');

    var longueur = 0, seuils = [], prevu = false;
    var dessiner = function () {
      var cadre = parcours.getBoundingClientRect();
      if (!cadre.width || !cadre.height) return;
      [svg, calque].forEach(function (s) {
        s.setAttribute('width', cadre.width);
        s.setAttribute('height', cadre.height);
        s.setAttribute('viewBox', '0 0 ' + cadre.width + ' ' + cadre.height);
      });
      var pts = reperes.map(function (r) {
        var b = r.getBoundingClientRect();
        return { x: b.left + b.width / 2 - cadre.left, y: b.top + b.height / 2 - cadre.top };
      });
      // Entre deux repères, la route s'écarte d'un côté puis de l'autre : une route qui serpente
      var ampleur = Math.min(cadre.width * 0.09, 56);
      if (cadre.width < 600) ampleur = Math.min(ampleur, pts[0].x - 4);
      var d = 'M' + pts[0].x.toFixed(1) + ' ' + pts[0].y.toFixed(1);
      for (var i = 1; i < pts.length; i++) {
        var a = pts[i - 1], b = pts[i], dy = b.y - a.y, cote = i % 2 ? 1 : -1;
        d += ' C' + (a.x + ampleur * cote).toFixed(1) + ' ' + (a.y + dy * 0.5).toFixed(1) +
          ' ' + (b.x + ampleur * cote).toFixed(1) + ' ' + (b.y - dy * 0.5).toFixed(1) +
          ' ' + b.x.toFixed(1) + ' ' + b.y.toFixed(1);
      }
      fond.setAttribute('d', d);
      trace.setAttribute('d', d);
      longueur = trace.getTotalLength();
      trace.style.strokeDasharray = longueur + ' ' + longueur;
      // La longueur de route où se trouve chaque repère : la route descend toujours, on la
      // cherche donc par dichotomie sur la hauteur
      seuils = pts.map(function (p) {
        var bas = 0, haut = longueur;
        for (var n = 0; n < 24; n++) {
          var m = (bas + haut) / 2;
          if (trace.getPointAtLength(m).y < p.y) bas = m; else haut = m;
        }
        return haut;
      });
      avancer();
    };
    var avancer = function () {
      prevu = false;
      if (!longueur) return;
      var cadre = parcours.getBoundingClientRect();
      var part = calme ? 1 : Math.min(1, Math.max(0, (window.innerHeight * 0.62 - cadre.top) / cadre.height));
      var l = longueur * part;
      trace.style.strokeDashoffset = (longueur - l).toFixed(1);
      var pt = trace.getPointAtLength(l);
      colis.setAttribute('transform', 'translate(' + pt.x.toFixed(1) + ' ' + pt.y.toFixed(1) + ')');
      etapes.forEach(function (e, i) { e.classList.toggle('is-atteinte', l >= seuils[i + 1] - 2); });
    };
    var demander = function () { if (!prevu) { prevu = true; requestAnimationFrame(avancer); } };
    dessiner();
    if (!calme) window.addEventListener('scroll', demander, { passive: true });
    if ('ResizeObserver' in window) new ResizeObserver(function () { dessiner(); }).observe(parcours);
    else window.addEventListener('resize', dessiner);
    window.addEventListener('load', dessiner);
  }

  // Accueil, « Nos services » sur une seule colonne (téléphone) : chaque carte reste accrochée
  // sous l'en-tête et la suivante glisse par-dessus, la précédente reculant un peu (idée reprise
  // des cartes empilées au défilement). Sur plusieurs colonnes, rien ne change. Une carte plus
  // haute que l'écran ne s'accroche pas : on ne pourrait plus la lire en entier.
  function initPile() {
    var section = document.getElementById('services');
    var grille = section && section.querySelector('[style*="display:grid"]');
    if (!grille) return;
    var cartes = Array.prototype.filter.call(grille.children, function (c) { return !c.hidden; });
    if (cartes.length < 2) return;
    var actif = false, prevu = false;
    var maj = function () {
      prevu = false;
      if (!actif) return;
      for (var i = 0; i < cartes.length - 1; i++) {
        var r = cartes[i].getBoundingClientRect(), s = cartes[i + 1].getBoundingClientRect();
        var p = Math.min(1, Math.max(0, (r.bottom - s.top) / r.height));
        cartes[i].style.scale = p ? (1 - 0.06 * p).toFixed(4) : '';
        cartes[i].style.filter = p ? 'brightness(' + (1 - 0.16 * p).toFixed(3) + ')' : '';
      }
    };
    var mesurer = function () {
      var entete = 0;
      if (header && /sticky|fixed/.test(getComputedStyle(header).position)) entete = header.offsetHeight;
      var colonne = cartes.every(function (c) { return c.offsetLeft === cartes[0].offsetLeft; });
      var plusHaute = Math.max.apply(null, cartes.map(function (c) { return c.offsetHeight; }));
      actif = colonne && plusHaute + entete + 24 + cartes.length * 14 < window.innerHeight;
      grille.classList.toggle('gs-pile', actif);
      cartes.forEach(function (c, i) {
        c.style.top = actif ? (entete + 24 + i * 14) + 'px' : '';
        if (!actif) { c.style.scale = ''; c.style.filter = ''; }
      });
      maj();
    };
    mesurer();
    window.addEventListener('scroll', function () { if (actif && !prevu) { prevu = true; requestAnimationFrame(maj); } }, { passive: true });
    window.addEventListener('resize', mesurer);
    window.addEventListener('load', mesurer);
  }

  // Étape 3 (02/01/2027) : les cartes suivent la souris. Un reflet orange très doux se pose
  // sous le curseur (le « projecteur ») et la carte s'incline de quelques degrés vers lui.
  // Souris seulement et jamais avec moins d'animation : l'appel est dans le bloc plus bas.
  // L'inclinaison passe par la propriété rotate, qui s'ajoute aux transform (survol),
  // translate (apparition) et scale (pile) déjà posés sans les remplacer.
  function initCartes() {
    var INCLINAISON_MAX = 4;
    document.querySelectorAll('.hv-card, .hv-card-soft, .hv-card-accent').forEach(function (carte) {
      var x = 0.5, y = 0.5, prevu = false;
      carte.classList.add('gs-projecteur');
      // La profondeur vient du parent : sans elle, une carte inclinée paraît seulement écrasée
      if (carte.parentElement) carte.parentElement.classList.add('gs-perspective');
      // La transition d'origine est écrite dans la page : on y ajoute celle de l'inclinaison
      var origine = getComputedStyle(carte).transition;
      carte.style.transition = (origine && origine !== 'all 0s ease 0s' ? origine + ', ' : '') + 'rotate .35s cubic-bezier(.2,.7,.3,1)';
      carte.addEventListener('pointermove', function (e) {
        if (e.pointerType && e.pointerType !== 'mouse') return;
        var r = carte.getBoundingClientRect();
        if (!r.width || !r.height) return;
        x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
        y = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
        if (prevu) return;
        prevu = true;
        requestAnimationFrame(function () {
          prevu = false;
          var dx = x - 0.5, dy = y - 0.5;
          var angle = Math.min(1, Math.sqrt(dx * dx + dy * dy) * 2) * INCLINAISON_MAX;
          carte.style.setProperty('--gs-sx', (x * 100).toFixed(1) + '%');
          carte.style.setProperty('--gs-sy', (y * 100).toFixed(1) + '%');
          // Axe perpendiculaire au curseur : le bord qu'il survole s'enfonce un peu
          carte.style.rotate = angle < 0.05 ? '' : (-dy).toFixed(3) + ' ' + dx.toFixed(3) + ' 0 ' + angle.toFixed(2) + 'deg';
        });
      }, { passive: true });
      carte.addEventListener('pointerenter', function (e) {
        if (e.pointerType && e.pointerType !== 'mouse') return;
        carte.classList.add('gs-projecteur--actif');
      });
      carte.addEventListener('pointerleave', function () {
        carte.classList.remove('gs-projecteur--actif');
        carte.style.rotate = '';
      });
    });
  }

  // Étape 3 : un fond animé discret sur la section « Entreprises » (accueil), refait d'après
  // les fonds animés de React Bits : trois lueurs qui dérivent lentement, dessinées en CSS
  // (site.css, .gs-aurore). L'animation ne tourne que quand la section est à l'écran.
  // Jamais avec moins d'animation ni en économie de données : la section garde alors son fond uni.
  function initAurore() {
    var zone = document.getElementById('entreprises');
    if (!zone) return;
    zone.classList.add('gs-aurore');
    if (!('IntersectionObserver' in window)) { zone.classList.add('gs-aurore--active'); return; }
    new IntersectionObserver(function (entrees) {
      entrees.forEach(function (e) { zone.classList.toggle('gs-aurore--active', e.isIntersecting); });
    }).observe(zone);
  }

  // Étape 4 : des champs de formulaire plus vivants. La classe gs-vif ne vit que sur les pages
  // qui chargent site.js (jamais le tableau de bord) : un anneau orange entoure le champ en cours
  // (site.css), même avec moins d'animation, car il dit seulement où l'on écrit.
  document.documentElement.classList.add('gs-vif');

  // Un champ refusé par le navigateur (obligatoire vide, adresse mal formée…) tremble un instant
  function secouer(champ) {
    if (mouvementReduit || !champ || !champ.classList) return;
    champ.classList.remove('gs-secoue');
    void champ.offsetWidth;
    champ.classList.add('gs-secoue');
    setTimeout(function () { champ.classList.remove('gs-secoue'); }, 500);
  }
  document.addEventListener('invalid', function (e) { secouer(e.target); }, true);

  initLecture();
  initTrajet();
  // Étape 4 : les icônes des liens (téléphone, WhatsApp, e-mail, « Se connecter »…) bougent un
  // peu au survol (site.css, .gs-icones-vives). Souris seulement, jamais avec moins d'animation.
  if (souris && !mouvementReduit) document.documentElement.classList.add('gs-icones-vives');
  if (!mouvementReduit && !economie) initAurore();
  if (!mouvementReduit && !economie) initPile();
  if (!mouvementReduit) {
    initApparitions();
    initParallaxe();
    if (souris) {
      initHalo();
      initAimant();
      initRoulement();
      initCartes();
    }
  }
})();
