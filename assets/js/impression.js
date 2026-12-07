/* ==========================================================================
   Goship Express — étiquettes d'expédition et factures imprimables
   ==========================================================================
   Deux documents, construits dans la page à partir des données du colis ou de
   la facture :

     GoshipImpression.etiquette(colis)        étiquette 4 × 6 pouces, avec son
                                              code-barres et son QR code
     GoshipImpression.facture(facture, cl)    facture sur une page A4, dans la
                                              langue du client
     GoshipImpression.imprimer(noeuds, o)     envoie à l'imprimante

   L'impression se fait dans un cadre (iframe) à part, avec sa propre feuille
   de style (assets/css/impression.css). C'est ce qui permet de fixer la taille
   du papier — 4 × 6 pouces pour une étiquette, A4 pour une facture — et
   d'imprimer exactement le document, sans que le style du site ni une fenêtre
   ouverte ne s'en mêlent. La fenêtre d'impression du navigateur sert d'aperçu.

   Rien n'est assemblé par morceaux de HTML : chaque texte est posé avec
   textContent. Un nom de client contenant des chevrons reste donc du texte.

   L'étiquette est écrite en français : c'est un papier interne, imprimé à
   Miami et lu par nos transporteurs. La facture, elle, part chez le client :
   elle suit sa langue, comme les e-mails (voir assets/js/notifications.js).
   Pour modifier un texte de la facture, changez-le ici dans chaque langue.
   ========================================================================== */
(function () {
  'use strict';

  // L'émetteur de la facture : l'établissement dominicain, avec son RNC.
  // C'est lui qui facture, et non la société américaine — celle-ci ne fait que
  // recevoir à Miami les achats des clients.
  var SANTO_DOMINGO = {
    nom: 'Goship Express S.R.L',
    ligne1: 'Calle 25 de Febrero, La Caleta',
    ligne2: 'Santo Domingo Este 11500',
    telephone: '809 317-6686',
    rnc: '1-33-79976-6'
  };

  // Les moyens de paiement imprimés sur une facture à payer : un titre, sa
  // valeur, puis une ligne par information. Ce sont des coordonnées
  // d'entreprise — elles ne se traduisent pas, seuls leurs libellés le sont.
  // « Cuenta Ahorro » est le terme de la banque. Une ligne sans libellé
  // s'imprime telle quelle : le bénéficiaire d'un transfert d'argent n'a pas
  // besoin d'être annoncé deux fois.
  var PAIEMENTS = [
    { cle: 'banque', valeur: 'Banco BHD León RD',
      lignes: [['nom', 'Wilner Delisnord'], ['compte', '39396350014'], ['typeCompte', 'Cuenta Ahorro']] },
    { cle: 'paypal', valeur: 'goshipexpressllc@gmail.com', lignes: [] },
    { cle: 'transfert', valeur: 'Western Union, Unitransfer, Ria…',
      lignes: [['', 'Immacula Delisnord'], ['', '809 317-6686'], ['', 'Santo Domingo']] }
  ];

  // Le site vit à la racine en français, et dans en/, es/ et ht/ pour les
  // autres langues : le chemin vers assets/ n'est donc pas le même partout.
  // On le déduit de l'adresse de ce fichier au lieu de l'écrire — et il faut
  // ici une adresse complète, car le document imprimé est construit dans un
  // cadre « about:blank », où un chemin relatif ne mènerait nulle part.
  var BASE = (function () {
    var script = document.currentScript;
    var url = script ? script.src : '';
    var i = url.indexOf('assets/js/impression.js');
    return i >= 0 ? url.slice(0, i) : '';
  })();

  var TEXTES = {
    fr: {
      titre: 'Facture', etablie: 'Établie le', rectifiee: 'Rectifiée le', echeance: 'À payer avant le', payeeLe: 'Payée le',
      statuts: { a_payer: 'À payer', partielle: 'Payée en partie', en_retard: 'En retard', payee: 'Payée', annulee: 'Annulée' },
      factureA: 'Facturé à', codeClient: 'Code client {code}',
      colonnes: { quantite: 'Quantité', poids: 'Poids / lbs', description: 'Description', colis: 'Colis', montant: 'Total' },
      totalColis: 'Total colis', fraisService: 'Frais de service', balance: 'Balance', grandTotal: 'Grand total',
      balanceAjoutee: 'Balance ajoutée', aPayerEn: 'À payer en {devise}', tauxFige: '1 USD = {taux} {devise}, taux du {date}',
      dejaPaye: 'Déjà payé', recus: 'Paiements reçus', parLivre: '/lb',
      signature: 'Signature autorisée', pourGoship: 'Pour Goship Express',
      total: 'Total à payer', paiement: 'Paiement',
      reglee: 'Facture réglée, merci !', regleePar: 'Payée par {moyen}', regleeLe: 'Payée le {date}',
      annulee: 'Cette facture a été annulée : rien n\'est dû.',
      parCarte: 'Par carte Visa ou Mastercard, à cette adresse :',
      parCode: 'Par carte Visa ou Mastercard : scannez le code ci-contre.',
      parWhatsApp: 'Écrivez-nous sur WhatsApp pour régler cette facture.',
      scanner: 'Scannez pour payer', transport: 'Transport', transportColis: 'Transport de colis',
      moyens: { paypal: 'PayPal', banque: 'Compte bancaire', azul: 'Azul',
                moncash: 'MonCash', natcash: 'NatCash', especes: 'Espèces',
                transfert: 'Transfert d\'argent', autre: 'Autre moyen' },
      moyensTitres: { banque: 'Virement bancaire', paypal: 'PayPal', transfert: 'Transfert d\'argent' },
      champs: { nom: 'Nom', compte: 'N° de compte', typeCompte: 'Type de compte',
                telephone: 'Téléphone', ville: 'Ville' },
      merci: 'Merci pour votre confiance !',
      pays: { HT: 'Haïti', DO: 'République dominicaine', US: 'États-Unis' }
    },
    en: {
      titre: 'Invoice', etablie: 'Issued on', rectifiee: 'Corrected on', echeance: 'Due by', payeeLe: 'Paid on',
      statuts: { a_payer: 'Unpaid', partielle: 'Partly paid', en_retard: 'Overdue', payee: 'Paid', annulee: 'Cancelled' },
      factureA: 'Billed to', codeClient: 'Customer code {code}',
      colonnes: { quantite: 'Qty', poids: 'Weight / lbs', description: 'Description', colis: 'Package', montant: 'Total' },
      totalColis: 'Packages total', fraisService: 'Service fee', balance: 'Balance', grandTotal: 'Grand total',
      balanceAjoutee: 'Added balance', aPayerEn: 'Amount due in {devise}', tauxFige: '1 USD = {taux} {devise}, rate of {date}',
      dejaPaye: 'Already paid', recus: 'Payments received', parLivre: '/lb',
      signature: 'Authorised signature', pourGoship: 'For Goship Express',
      total: 'Total due', paiement: 'Payment',
      reglee: 'Invoice paid — thank you!', regleePar: 'Paid by {moyen}', regleeLe: 'Paid on {date}',
      annulee: 'This invoice has been cancelled: nothing is due.',
      parCarte: 'By Visa or Mastercard, at this address:',
      parCode: 'By Visa or Mastercard: scan the code opposite.',
      parWhatsApp: 'Message us on WhatsApp to settle this invoice.',
      scanner: 'Scan to pay', transport: 'Shipping', transportColis: 'Package shipping',
      moyens: { paypal: 'PayPal', banque: 'Bank account', azul: 'Azul',
                moncash: 'MonCash', natcash: 'NatCash', especes: 'Cash',
                transfert: 'Money transfer', autre: 'Other method' },
      moyensTitres: { banque: 'Bank transfer', paypal: 'PayPal', transfert: 'Money transfer' },
      champs: { nom: 'Name', compte: 'Account number', typeCompte: 'Account type',
                telephone: 'Phone', ville: 'City' },
      merci: 'Thank you for your trust!',
      pays: { HT: 'Haiti', DO: 'Dominican Republic', US: 'United States' }
    },
    es: {
      titre: 'Factura', etablie: 'Emitida el', rectifiee: 'Rectificada el', echeance: 'A pagar antes del', payeeLe: 'Pagada el',
      statuts: { a_payer: 'Por pagar', partielle: 'Pagada en parte', en_retard: 'Vencida', payee: 'Pagada', annulee: 'Anulada' },
      factureA: 'Facturado a', codeClient: 'Código de cliente {code}',
      colonnes: { quantite: 'Cant.', poids: 'Peso / lbs', description: 'Descripción', colis: 'Paquete', montant: 'Total' },
      totalColis: 'Total paquetes', fraisService: 'Cargo por servicio', balance: 'Balance', grandTotal: 'Gran total',
      balanceAjoutee: 'Balance agregado', aPayerEn: 'A pagar en {devise}', tauxFige: '1 USD = {taux} {devise}, tasa del {date}',
      dejaPaye: 'Ya pagado', recus: 'Pagos recibidos', parLivre: '/lb',
      signature: 'Firma autorizada', pourGoship: 'Por Goship Express',
      total: 'Total a pagar', paiement: 'Pago',
      reglee: '¡Factura pagada, gracias!', regleePar: 'Pagada con {moyen}', regleeLe: 'Pagada el {date}',
      annulee: 'Esta factura fue anulada: no hay nada que pagar.',
      parCarte: 'Con tarjeta Visa o Mastercard, en esta dirección:',
      parCode: 'Con tarjeta Visa o Mastercard: escanee el código al lado.',
      parWhatsApp: 'Escríbanos por WhatsApp para pagar esta factura.',
      scanner: 'Escanee para pagar', transport: 'Transporte', transportColis: 'Transporte de paquetes',
      moyens: { paypal: 'PayPal', banque: 'Cuenta bancaria', azul: 'Azul',
                moncash: 'MonCash', natcash: 'NatCash', especes: 'Efectivo',
                transfert: 'Transferencia de dinero', autre: 'Otro medio' },
      moyensTitres: { banque: 'Transferencia bancaria', paypal: 'PayPal', transfert: 'Transferencia de dinero' },
      champs: { nom: 'Nombre', compte: 'N.º de cuenta', typeCompte: 'Tipo de cuenta',
                telephone: 'Teléfono', ville: 'Ciudad' },
      merci: '¡Gracias por su confianza!',
      pays: { HT: 'Haití', DO: 'República Dominicana', US: 'Estados Unidos' }
    },
    ht: {
      titre: 'Fakti', etablie: 'Fèt le', rectifiee: 'Korije le', echeance: 'Pou peye anvan', payeeLe: 'Peye le',
      statuts: { a_payer: 'Pou peye', partielle: 'Peye an pati', en_retard: 'An reta', payee: 'Peye', annulee: 'Anile' },
      factureA: 'Faktire pou', codeClient: 'Kòd kliyan {code}',
      colonnes: { quantite: 'Kantite', poids: 'Pwa / lbs', description: 'Deskripsyon', colis: 'Koli', montant: 'Total' },
      totalColis: 'Total kolis', fraisService: 'Frè sèvis', balance: 'Balans', grandTotal: 'Gran total',
      balanceAjoutee: 'Balans ajoute', aPayerEn: 'Pou peye an {devise}', tauxFige: '1 USD = {taux} {devise}, to {date}',
      dejaPaye: 'Deja peye', recus: 'Peman resevwa', parLivre: '/lb',
      signature: 'Siyati otorize', pourGoship: 'Pou Goship Express',
      total: 'Total pou peye', paiement: 'Peman',
      reglee: 'Fakti peye, mèsi !', regleePar: 'Peye ak {moyen}', regleeLe: 'Peye le {date}',
      annulee: 'Fakti sa a anile : ou pa dwe anyen.',
      parCarte: 'Ak kat Visa oswa Mastercard, nan adrès sa a :',
      parCode: 'Ak kat Visa oswa Mastercard : eskane kòd ki akote a.',
      parWhatsApp: 'Ekri nou sou WhatsApp pou peye fakti sa a.',
      scanner: 'Eskane pou peye', transport: 'Transpò', transportColis: 'Transpò koli',
      moyens: { paypal: 'PayPal', banque: 'Kont labank', azul: 'Azul',
                moncash: 'MonCash', natcash: 'NatCash', especes: 'Kach',
                transfert: 'Transfè lajan', autre: 'Lòt mwayen' },
      moyensTitres: { banque: 'Vire labank', paypal: 'PayPal', transfert: 'Voye lajan' },
      champs: { nom: 'Non', compte: 'Nimewo kont', typeCompte: 'Kalite kont',
                telephone: 'Telefòn', ville: 'Vil' },
      merci: 'Mèsi pou konfyans ou !',
      pays: { HT: 'Ayiti', DO: 'Repiblik Dominikèn', US: 'Etazini' }
    }
  };

  // Le créole n'est pas connu des navigateurs : ses mois sont écrits à la main,
  // comme dans assets/js/api.js et assets/js/notifications.js.
  var LOCALES = { fr: 'fr-FR', en: 'en-US', es: 'es-DO', ht: 'fr-FR' };
  var MOIS_HT = ['janvye', 'fevriye', 'mas', 'avril', 'me', 'jen',
                 'jiyè', 'out', 'septanm', 'oktòb', 'novanm', 'desanm'];

  // Étiquette : document interne, en français (voir l'en-tête du fichier)
  var SERVICES = { aerien: 'Aérien', maritime: 'Maritime', terrestre: 'Terrestre' };

  /* ---- Petits outils ---------------------------------------------------- */
  function langueDe(valeur) {
    return TEXTES[valeur] ? valeur : 'fr';
  }

  function remplacer(modele, valeurs) {
    var t = String(modele || '');
    Object.keys(valeurs || {}).forEach(function (k) {
      t = t.split('{' + k + '}').join(valeurs[k]);
    });
    return t;
  }

  function el(balise, classe, texte) {
    var n = document.createElement(balise);
    if (classe) n.className = classe;
    if (texte !== undefined && texte !== null && texte !== '') n.textContent = String(texte);
    return n;
  }

  function bloc(parent, balise, classe, texte) {
    return parent.appendChild(el(balise, classe, texte));
  }

  // Le logo. « alt » n'est pas décoratif ici : si l'image manque, c'est lui
  // qui s'imprime, et le papier porte quand même le nom de l'entreprise.
  function logo(parent, fichier, classe, largeur, hauteur) {
    var img = document.createElement('img');
    img.src = BASE + 'assets/img/' + fichier;
    img.alt = 'Goship Express';
    img.width = largeur;
    img.height = hauteur;
    img.className = classe;
    return parent.appendChild(img);
  }

  // La signature manuscrite. Contrairement au logo, son absence ne doit rien
  // imprimer du tout : mieux vaut une facture sans signature qu'un mot à la
  // place d'un paraphe.
  function signature(parent, classe) {
    var img = document.createElement('img');
    img.src = BASE + 'assets/img/signature-goship.png';
    img.alt = '';
    img.setAttribute('aria-hidden', 'true');
    img.width = 1231;
    img.height = 382;
    img.className = classe;
    img.onerror = function () { if (img.parentNode) img.parentNode.removeChild(img); };
    return parent.appendChild(img);
  }

  // Les quatre montants d'une facture. Le calcul vit dans api.js : la facture
  // imprimée et l'écran doivent toujours afficher la même chose.
  function totauxDe(facture) {
    var API = window.GoshipAPI;
    return API && API.outils && API.outils.totauxFacture
      ? API.outils.totauxFacture(facture)
      : { colis: Number(facture.montant_usd) || 0, frais: 0,
          grandTotal: Number(facture.montant_usd) || 0, paye: 0,
          balance: Number(facture.montant_usd) || 0, etat: facture.statut || 'a_payer' };
  }

  function nombreLb(n) {
    var v = Number(n);
    if (!isFinite(v)) return '—';
    return (Math.round(v * 100) / 100).toString().replace('.', ',');
  }

  // Une échéance (« 2026-11-20 », jour civil sans fuseau) lue telle quelle serait
  // minuit UTC, donc la veille sur une facture imprimée en Haïti ou en République
  // dominicaine : on la pose à midi, heure de l'appareil, comme API.outils.date.
  function date(valeur, langue) {
    if (!valeur) return '';
    var d = new Date(typeof valeur === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(valeur) ? valeur + 'T12:00:00' : valeur);
    if (isNaN(d.getTime())) return '';
    if (langue === 'ht') return d.getDate() + ' ' + MOIS_HT[d.getMonth()] + ' ' + d.getFullYear();
    try {
      return new Intl.DateTimeFormat(LOCALES[langue] || 'fr-FR',
                                     { day: 'numeric', month: 'long', year: 'numeric' }).format(d);
    } catch (e) {
      return d.toLocaleDateString();
    }
  }

  function argent(n, langue) {
    var v = Number(n) || 0;
    try {
      return new Intl.NumberFormat(LOCALES[langue] || 'fr-FR',
                                   { style: 'currency', currency: 'USD' }).format(v);
    } catch (e) {
      return v.toFixed(2) + ' USD';
    }
  }

  // Un montant dans la devise du client (HTG, DOP), au format de la langue
  function argentDevise(n, code, langue) {
    var v = Number(n) || 0;
    try {
      return new Intl.NumberFormat(LOCALES[langue] || 'fr-FR',
                                   { style: 'currency', currency: code, currencyDisplay: 'code' }).format(v);
    } catch (e) {
      return v.toFixed(2) + ' ' + code;
    }
  }

  // Un taux de change, quatre décimales au plus (132,8261)
  function nombreTaux(n, langue) {
    var v = Number(n) || 0;
    try {
      return new Intl.NumberFormat(LOCALES[langue] || 'fr-FR', { maximumFractionDigits: 4 }).format(v);
    } catch (e) {
      return String(Math.round(v * 10000) / 10000);
    }
  }

  function ligneTexte(parent, classe, morceaux) {
    var vus = {};
    var t = morceaux.filter(function (m) {
      if (m === undefined || m === null || m === '') return false;
      // Chez beaucoup de clients, la ville et la région portent le même nom :
      // l'écrire deux fois coûterait une ligne entière sur l'étiquette.
      var cle = String(m).trim().toLowerCase();
      if (vus[cle]) return false;
      vus[cle] = true;
      return true;
    }).join(' · ');
    return t ? bloc(parent, 'p', classe, t) : null;
  }

  // Les deux codes sont facultatifs : si codes.js n'est pas chargé, ou si un
  // texte lui déplaît, le document s'imprime sans eux plutôt que de ne pas
  // s'imprimer du tout.
  function dessinerCode(parent, quoi, texte, titre) {
    var C = window.GoshipCodes;
    if (!C || !texte) return null;
    try {
      return parent.appendChild(quoi === 'qr'
        ? C.qr(texte, { titre: titre, marge: 2 })
        : C.code128(texte, { titre: titre, hauteur: 28 }));
    } catch (e) {
      return null;
    }
  }

  // Adresse publique du site, pour le lien que porte le QR code
  function siteUrl() {
    var cfg = window.GOSHIP_CONFIG || {};
    var u = String(cfg.siteUrl || '').trim().replace(/\/+$/, '');
    if (u) return u;
    if (/^https?:$/.test(location.protocol)) {
      return location.origin + location.pathname.replace(/\/[^/]*$/, '');
    }
    return '';
  }

  // Ce que porte le QR code de l'étiquette : le lien de suivi si le site est en
  // ligne, sinon le numéro du colis tout court — un scanner lit alors le
  // numéro, ce qui suffit à retrouver le colis.
  function lienSuivi(numero) {
    var base = siteUrl();
    return base ? base + '/index.html?suivi=' + encodeURIComponent(numero) : numero;
  }

  /* ======================================================================
     L'étiquette d'expédition
     ======================================================================
     4 × 6 pouces : le format des imprimantes d'étiquettes, et celui qu'on
     découpe dans une feuille ordinaire.
     ====================================================================== */
  // Ce que l'étiquette a le droit de lire, et rien d'autre. Le colis qu'on lui
  // donne vient de la vue colis_details, qui porte aussi l'adresse personnelle du
  // client (adresse, ville, région, pays de son compte) : elle ne doit jamais
  // finir sur un carton. On ne la cache pas, on ne la lit pas — seuls les champs
  // de cette liste passent. La destination est celle du colis (pays, ville,
  // adresse de livraison), saisie à l'enregistrement.
  var CHAMPS_ETIQUETTE = ['numero', 'service', 'nom_client', 'code_client', 'telephone_client',
                          'pays_destination', 'destination', 'adresse_livraison', 'description',
                          'poids_lb', 'expediteur', 'suivi_transporteur', 'cree_le',
                          // Les autres numéros de suivi actifs (supabase-suivis-associes.sql) : numéro,
                          // transporteur, type — rien du client
                          'suivis_associes'];
  var TYPES_SUIVI_ETIQUETTE = { initial: 'Suivi initial', intermediaire: 'Suivi intermédiaire',
                                dernier_km: 'Suivi dernier km' };

  function donneesEtiquette(colis) {
    var c = {};
    CHAMPS_ETIQUETTE.forEach(function (k) { if (colis && colis[k] !== undefined) c[k] = colis[k]; });
    if (c.suivis_associes) {
      c.suivis_associes = [].concat(c.suivis_associes).map(function (x) {
        return { numero: x && x.numero, transporteur: x && x.transporteur, type: x && x.type };
      });
    }
    return c;
  }

  // La date d'enregistrement du colis (cree_le, posée par la base et jamais
  // modifiée depuis), au calendrier de Santo Domingo comme le reste du tableau de
  // bord : imprimée trois jours plus tard, l'étiquette dit toujours le bon jour.
  function dateEnregistrement(valeur) {
    if (!valeur) return '';
    var d = new Date(valeur);
    if (isNaN(d.getTime())) return '';
    try {
      return new Intl.DateTimeFormat('fr-FR', { timeZone: 'America/Santo_Domingo', day: '2-digit',
                                                month: '2-digit', year: 'numeric' }).format(d);
    } catch (e) {
      return date(valeur, 'fr');
    }
  }

  function etiquette(colis) {
    var c = donneesEtiquette(colis);
    var numero = c.numero || '';
    var fr = TEXTES.fr;
    var page = el('article', 'et');

    // Bandeau
    var tete = bloc(page, 'header', 'et__tete');
    var marque = bloc(tete, 'div', 'et__marque');
    // Logo noir : une thermique n'imprime qu'en noir pur, et le logo en
    // couleurs y sortirait en pointillés.
    logo(marque, 'logo-goship-noir.png', 'et__logo', 420, 147);
    bloc(marque, 'span', 'et__sous', 'Miami → Haïti · Rép. dominicaine');
    bloc(tete, 'span', 'et__service', (SERVICES[c.service] || c.service || '').toUpperCase());

    // Le numéro et son code-barres, puis la date d'enregistrement
    var bande = bloc(page, 'div', 'et__bande');
    dessinerCode(bande, 'barre', numero, 'Code-barres du colis ' + numero);
    bloc(bande, 'strong', 'et__numero', numero);
    var enregistre = dateEnregistrement(c.cree_le);
    if (enregistre) bloc(bande, 'span', 'et__date', 'Enregistré le ' + enregistre);

    // Destinataire, avec le QR de suivi : son nom, son code, son téléphone pour
    // le joindre à la livraison. Pas son adresse personnelle.
    var dest = bloc(page, 'section', 'et__dest');
    var qui = bloc(dest, 'div', 'et__qui');
    bloc(qui, 'span', 'et__libelle', 'Destinataire');
    var personne = bloc(qui, 'strong', 'et__personne et__coupe', c.nom_client || '');
    if (c.code_client) {
      // Dans son propre élément, insécable : un code coupé en deux
      // (« GSE- » sur une ligne, « 1204 » sur la suivante) ne se lit pas.
      personne.appendChild(document.createTextNode('  '));
      bloc(personne, 'span', 'et__code', c.code_client);
    }
    if (c.adresse_livraison) {
      bloc(qui, 'span', 'et__libelle', 'Livrer à');
      bloc(qui, 'p', 'et__adresse et__coupe', c.adresse_livraison);
    }
    if (c.telephone_client) bloc(qui, 'p', 'et__tel', c.telephone_client);

    var cote = bloc(dest, 'div', 'et__qr');
    if (dessinerCode(cote, 'qr', lienSuivi(numero), 'Suivre le colis ' + numero)) {
      bloc(cote, 'span', 'et__qr-texte', 'Scannez-moi');
    }

    // La destination en très gros : c'est ce qu'on lit en triant les sacs. Le
    // pays et la ville sont ceux du colis — deux champs distincts, obligatoires
    // depuis le 12/10/2026. Un ancien colis enregistré sans ville le dit au lieu
    // d'en recevoir une au hasard.
    var vers = bloc(page, 'section', 'et__vers');
    bloc(vers, 'strong', 'et__pays', c.pays_destination || '');
    var lieu = bloc(vers, 'div', 'et__lieu');
    bloc(lieu, 'span', 'et__ville' + (c.destination ? '' : ' et__ville--manque'),
         c.destination ? c.destination.toUpperCase() : 'VILLE À COMPLÉTER');
    var nomPays = fr.pays[c.pays_destination];
    if (nomPays) bloc(lieu, 'span', 'et__pays-nom', nomPays);

    // Le contenu du colis, à la place de l'adresse de l'expéditeur : celle-ci
    // était toujours la même — la nôtre — et n'apprenait rien à personne,
    // alors que ce qu'il y a dans le carton se vérifie à chaque étape.
    var pied = bloc(page, 'footer', 'et__pied');
    var contenu = bloc(pied, 'div', 'et__contenu');
    if (c.description) bloc(contenu, 'p', 'et__desc et__coupe', c.description);
    ligneTexte(contenu, 'et__meta', [
      c.poids_lb !== null && c.poids_lb !== undefined && c.poids_lb !== ''
        ? String(c.poids_lb).replace('.', ',') + ' lb' : '',
      c.expediteur ? 'Acheté chez ' + c.expediteur : ''
    ]);
    // Un seul numéro : comme toujours. Plusieurs (colis passé d'un transporteur à
    // l'autre) : chacun dit ce qu'il est, pour qu'on ne confonde pas le numéro du
    // premier transporteur avec celui du dernier. Trois autres au plus (la place).
    var autres = (c.suivis_associes || []).filter(function (x) { return x && x.numero; }).slice(0, 3);
    if (c.suivi_transporteur) {
      bloc(contenu, 'p', 'et__meta', (autres.length ? 'Suivi reçu : ' : 'Suivi vendeur : ') + c.suivi_transporteur);
    }
    autres.forEach(function (x) {
      bloc(contenu, 'p', 'et__meta et__meta--suivi', (TYPES_SUIVI_ETIQUETTE[x.type] || 'Autre suivi') +
           (x.transporteur ? ' (' + x.transporteur + ')' : '') + ' : ' + x.numero);
    });
    return page;
  }

  /* ======================================================================
     La facture
     ====================================================================== */
  function lignesDe(facture) {
    return facture.lignes || facture.facture_lignes || [];
  }

  // Les lignes viennent soit du tableau de bord (colis : { numero }), soit de
  // la fonction mes_factures de la base (colis : « GSE-1001-HT »).
  function numeroColis(ligne) {
    var c = ligne.colis;
    if (!c) return '';
    return typeof c === 'string' ? c : (c.numero || '');
  }

  function facture(f, client, options) {
    var fa = f || {};
    var cl = client || fa.clients || {};
    var langue = langueDe((options || {}).langue || cl.langue);
    var T = TEXTES[langue];
    var lignes = lignesDe(fa);
    var totaux = totauxDe(fa);
    var page = el('article', 'fa');
    page.lang = langue;

    // Bandeau : logo, numéro, dates
    var tete = bloc(page, 'header', 'fa__tete');
    var gauche = bloc(tete, 'div', 'fa__marque');
    logo(gauche, 'logo-goship.png', 'fa__logo', 360, 120);
    bloc(gauche, 'p', 'fa__emetteur',
         SANTO_DOMINGO.nom + '\n' + SANTO_DOMINGO.ligne1 + '\n' + SANTO_DOMINGO.ligne2 + '\n' +
         'Tél. ' + SANTO_DOMINGO.telephone + '\nRNC ' + SANTO_DOMINGO.rnc);

    var droite = bloc(tete, 'div', 'fa__titre');
    bloc(droite, 'h1', null, T.titre);
    bloc(droite, 'strong', 'fa__numero', fa.numero || '');
    var dl = bloc(droite, 'dl', 'fa__dates');
    function ligneDate(libelle, valeur) {
      if (!valeur) return;
      bloc(dl, 'dt', null, libelle);
      bloc(dl, 'dd', null, valeur);
    }
    // L'état vient de la base (payée, en partie, en retard…) : totauxFacture
    // le reprend tel quel, comme à l'écran.
    var ouverte = totaux.etat === 'a_payer' || totaux.etat === 'partielle' || totaux.etat === 'en_retard';
    ligneDate(T.etablie, date(fa.cree_le, langue));
    // Un montant corrigé après l'émission (factures.rectifiee_le, supabase-corrections.sql) :
    // le papier le dit, au lieu de se présenter comme le document d'origine
    ligneDate(T.rectifiee, date(fa.rectifiee_le, langue));
    ligneDate(T.echeance, ouverte ? date(fa.echeance_le, langue) : '');
    ligneDate(T.payeeLe, totaux.etat === 'payee' ? date(fa.payee_le, langue) : '');
    var etat = bloc(droite, 'span', 'fa__etat fa__etat--' + totaux.etat, T.statuts[totaux.etat] || totaux.etat);
    etat.setAttribute('role', 'status');

    // Le client
    var qui = bloc(page, 'section', 'fa__client');
    bloc(qui, 'span', 'fa__libelle', T.factureA);
    bloc(qui, 'strong', 'fa__personne', cl.nom_complet || '');
    if (cl.code) bloc(qui, 'p', 'fa__code', remplacer(T.codeClient, { code: cl.code }));
    if (cl.adresse) bloc(qui, 'p', null, cl.adresse);
    ligneTexte(qui, null, [cl.ville, cl.region, T.pays[cl.pays] || cl.pays]);
    ligneTexte(qui, null, [cl.telephone, cl.email]);

    // Le détail : une ligne par colis, quantité, poids, description et total
    var table = bloc(page, 'table', 'fa__lignes');
    var tr = bloc(bloc(table, 'thead'), 'tr');
    [['quantite', 'fa__centre'], ['poids', 'fa__centre'], ['description', null], ['montant', 'fa__droite']]
      .forEach(function (col) {
        bloc(tr, 'th', col[1], T.colonnes[col[0]]).setAttribute('scope', 'col');
      });
    var tbody = bloc(table, 'tbody');
    function ligneDetail(quantite, poids, libelle, numero, montant, tarif) {
      var r = bloc(tbody, 'tr');
      bloc(r, 'td', 'fa__centre', String(quantite || 1));
      bloc(r, 'td', 'fa__centre', poids != null && poids !== '' ? nombreLb(poids) : '—');
      var d = bloc(r, 'td');
      bloc(d, 'span', 'fa__desc', libelle);
      // Le tarif du jour de la facture, recopié sur la ligne : il explique le
      // montant sans qu'on le recalcule
      var sous = [numero, tarif != null && tarif !== '' ? argent(tarif, langue) + T.parLivre : ''].filter(Boolean);
      if (sous.length) bloc(d, 'span', 'fa__colis', sous.join(' · '));
      bloc(r, 'td', 'fa__droite', argent(montant, langue));
    }
    if (lignes.length) {
      lignes.forEach(function (l) {
        // Le poids facturé est recopié sur la ligne au moment de la facture.
        // Les factures d'avant cette recopie n'en ont pas : on prend alors
        // celui du colis, plutôt que d'imprimer un tiret.
        var poids = l.poids_lb;
        if (poids === null || poids === undefined || poids === '') {
          poids = l.colis && typeof l.colis === 'object' ? l.colis.poids_lb : null;
        }
        ligneDetail(l.quantite || 1, poids, l.libelle || T.transport, numeroColis(l), l.montant_usd, l.tarif_lb_usd);
      });
    } else {
      // Facture d'un seul montant, sans détail : la note en tient lieu
      ligneDetail(1, null, fa.note || T.transportColis, '', totaux.colis);
    }

    // Le bas de la facture : comment payer à gauche, les totaux, le code à
    // scanner et notre paraphe à droite. Deux colonnes côte à côte, parce que
    // les moyens de paiement écrits en toutes lettres prennent de la hauteur
    // et que la place laissée libre à côté des totaux était perdue.
    var reglement = bloc(page, 'section', 'fa__reglement');
    var paiement = bloc(reglement, 'div', 'fa__paiement');
    var cote = bloc(reglement, 'div', 'fa__cote');

    // Les totaux : colis, frais de service une seule fois, balance, grand total
    var recap = bloc(cote, 'table', 'fa__totaux');
    var corpsRecap = bloc(recap, 'tbody');
    function ligneTotal(libelle, montant, classe) {
      var r = bloc(corpsRecap, 'tr', classe);
      var t = bloc(r, 'th', null, libelle);
      t.setAttribute('scope', 'row');
      bloc(r, 'td', 'fa__droite', argent(montant, langue));
    }
    ligneTotal(T.totalColis, totaux.colis);
    ligneTotal(T.fraisService, totaux.frais);
    // Une balance ajoutée à la main (changer_balance_facture) : sa propre ligne
    if (totaux.balanceAjoutee > 0) ligneTotal(T.balanceAjoutee, totaux.balanceAjoutee);
    ligneTotal(T.grandTotal, totaux.grandTotal, 'fa__totaux--grand');
    if (totaux.paye > 0 && totaux.etat !== 'annulee') ligneTotal(T.dejaPaye, totaux.paye);
    ligneTotal(T.balance, totaux.balance, 'fa__totaux--balance');
    // La devise du client : le reste à payer converti au taux FIGÉ sur la facture
    // (jamais un taux du jour de l'impression), avec ce taux et sa date
    if (totaux.devise && ouverte) {
      var d = totaux.devise;
      var r = bloc(corpsRecap, 'tr', 'fa__totaux--devise');
      var t = bloc(r, 'th', null, T.aPayerEn.replace('{devise}', d.code));
      t.setAttribute('scope', 'row');
      bloc(r, 'td', 'fa__droite', argentDevise(d.reste, d.code, langue));
      var rt = bloc(corpsRecap, 'tr', 'fa__totaux--taux');
      var c = bloc(rt, 'td', null, T.tauxFige.replace('{taux}', nombreTaux(d.taux, langue))
        .replace('{devise}', d.code).replace('{date}', date(d.le, langue)));
      c.setAttribute('colspan', '2');
    }

    // Le paiement. Le code à scanner est dessiné d'abord, car c'est lui qui
    // décide de la formulation : le lien en toutes lettres tenait quatre
    // lignes sur le papier. Il ne s'imprime donc plus que si le code n'a pas
    // pu être produit — sans quoi le client n'aurait aucun moyen de payer.
    var qr = null, codeDessine = false;
    if (ouverte && fa.lien_paiement) {
      qr = el('div', 'fa__qr');
      codeDessine = !!dessinerCode(qr, 'qr', fa.lien_paiement, T.scanner + ' — ' + (fa.numero || ''));
      if (codeDessine) bloc(qr, 'span', 'fa__qr-texte', T.scanner);
    }
    bloc(paiement, 'span', 'fa__libelle', T.paiement);
    if (totaux.etat === 'payee') {
      bloc(paiement, 'p', null, T.reglee);
      ligneTexte(paiement, null, [
        T.moyens[fa.moyen] ? remplacer(T.regleePar, { moyen: T.moyens[fa.moyen] }) : '',
        fa.payee_le ? remplacer(T.regleeLe, { date: date(fa.payee_le, langue) }) : ''
      ]);
    } else if (totaux.etat === 'annulee') {
      bloc(paiement, 'p', null, T.annulee);
    } else if (fa.lien_paiement) {
      bloc(paiement, 'p', null, codeDessine ? T.parCode : T.parCarte);
      if (!codeDessine) bloc(paiement, 'p', 'fa__lien', fa.lien_paiement);
    } else {
      bloc(paiement, 'p', null, T.parWhatsApp);
    }
    if (fa.note && lignes.length) bloc(paiement, 'p', 'fa__note', fa.note);

    // Les paiements reçus, quand il y en a eu plusieurs ou qu'il reste à
    // payer : date, moyen, montant. Les paiements annulés n'y figurent pas.
    var recus = (fa.paiements || []).filter(function (p) { return !p.annule_le; });
    if (recus.length && totaux.etat !== 'annulee' && (ouverte || recus.length > 1)) {
      var groupeRecus = bloc(paiement, 'div', 'fa__moyen');
      bloc(bloc(groupeRecus, 'p', 'fa__moyen-tete'), 'strong', null, T.recus);
      recus.forEach(function (p) {
        bloc(groupeRecus, 'p', 'fa__moyen-ligne', [date(p.paye_le, langue), T.moyens[p.moyen] || p.moyen,
                                                   argent(p.montant_usd, langue)].filter(Boolean).join(' · '));
      });
    }

    // Les autres moyens de paiement, en texte simple : ni cadre, ni colonnes.
    // Seulement sur une facture à payer — les rappeler sur une facture déjà
    // réglée n'aiderait personne.
    if (ouverte) {
      PAIEMENTS.forEach(function (m) {
        var groupe = bloc(paiement, 'div', 'fa__moyen');
        var tete = bloc(groupe, 'p', 'fa__moyen-tete');
        bloc(tete, 'strong', null, T.moyensTitres[m.cle]);
        tete.appendChild(document.createTextNode(' : ' + m.valeur));
        m.lignes.forEach(function (ligne) {
          bloc(groupe, 'p', 'fa__moyen-ligne',
               (ligne[0] ? T.champs[ligne[0]] + ' : ' : '') + ligne[1]);
        });
      });
    }

    // Sous les totaux : le code à scanner, puis notre signature. Celle du
    // client a été retirée : une facture n'a pas à être contresignée pour
    // être due.
    var paraphes = bloc(cote, 'div', 'fa__paraphes');
    if (codeDessine) paraphes.appendChild(qr);
    var nous = bloc(paraphes, 'div', 'fa__paraphe');
    signature(nous, 'fa__signature');
    bloc(nous, 'span', 'fa__paraphe-trait');
    bloc(nous, 'span', 'fa__paraphe-titre', T.signature);
    bloc(nous, 'span', 'fa__paraphe-sous', T.pourGoship);

    bloc(page, 'footer', 'fa__pied', T.merci);
    return page;
  }

  /* ======================================================================
     L'envoi à l'imprimante
     ====================================================================== */
  // On attend la feuille de style et les images : sans cela, la fenêtre
  // d'impression s'ouvrirait sur une page encore nue.
  function attendre(doc, style) {
    var promesses = [];
    if (style && !style.sheet) {
      promesses.push(new Promise(function (ok) {
        style.addEventListener('load', ok);
        style.addEventListener('error', ok);
      }));
    }
    Array.prototype.forEach.call(doc.images || [], function (img) {
      if (img.complete) return;
      promesses.push(new Promise(function (ok) {
        img.addEventListener('load', ok);
        img.addEventListener('error', ok);
      }));
    });
    // Une image ou une feuille de style qui ne répond pas ne doit pas empêcher
    // d'imprimer : au bout de trois secondes, on imprime.
    return Promise.race([
      Promise.all(promesses),
      new Promise(function (ok) { setTimeout(ok, 3000); })
    ]);
  }

  // Dans l'application de bureau (bureau/), le même document part dans sa
  // fenêtre « Imprimer » : aperçu exact, choix de l'imprimante retenu par
  // format (thermique pour l'étiquette, bureau pour la facture), PDF, et un
  // vrai message si l'imprimante refuse. Même HTML, même impression.css,
  // même @page : aucun second format de facture ni d'étiquette.
  // La règle @page : format, marges et, pour un rapport, le pied de page imprimé dans la
  // marge du bas de CHAQUE page (options.pied à gauche, « Page 2 / 5 » à droite si
  // options.numeroter donne le mot « Page » dans la langue voulue). Les navigateurs qui
  // n'impriment pas encore les marges de page (@bottom-left…) gardent le pied écrit à la
  // fin du document lui-même.
  function chaineCss(t) {
    // « < » et « > » s'écrivent en codes CSS : un nom de compte ne peut pas fermer la balise <style>
    return '"' + String(t == null ? '' : t).replace(/[\\"]/g, '\\$&').replace(/[\r\n]+/g, ' ')
      .replace(/</g, '\\3c ').replace(/>/g, '\\3e ') + '"';
  }
  function reglePage(papier, marge, options) {
    var marges = '';
    if (options.pied) {
      marges += '@bottom-left{content:' + chaineCss(options.pied) + ';font:8pt Arial,sans-serif;color:#5b6478}';
    }
    if (options.numeroter) {
      marges += '@bottom-right{content:' + chaineCss(options.numeroter + ' ') + ' counter(page) " / " counter(pages);' +
                'font:8pt Arial,sans-serif;color:#5b6478}';
    }
    return '@page{size:' + papier + ';margin:' + marge + ';' + marges + '}';
  }

  function texteHtml(t) {
    return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function imprimerBureau(bureau, liste, options) {
    var papier = /^[\w .]{1,20}$/.test(options.papier || '') ? options.papier : 'A4';
    var marge = /^[\w .]{1,20}$/.test(options.marge || '') ? options.marge : '0';
    var html = '<!doctype html><html lang="' + texteHtml(options.langue || 'fr') + '"><head><meta charset="utf-8">' +
      '<base href="' + texteHtml(BASE) + '"><title>' + texteHtml(options.titre || 'Goship Express') + '</title>' +
      '<link rel="stylesheet" href="' + texteHtml(BASE + 'assets/css/impression.css') + '">' +
      '<style>' + reglePage(papier, marge, options) + '</style></head><body>' +
      liste.map(function (n) { return n.outerHTML; }).join('') + '</body></html>';
    return bureau.imprimer({ html: html, titre: options.titre || 'Goship Express', papier: papier }).then(function (r) {
      return !!r && (r.etat === 'imprime' || r.etat === 'pdf');
    });
  }

  function imprimer(noeuds, options) {
    options = options || {};
    var liste = noeuds && noeuds.length === undefined ? [noeuds] : Array.prototype.slice.call(noeuds || []);
    if (!liste.length) return Promise.resolve(false);
    var bureau = window.GoshipBureau;
    if (bureau && bureau.contrat >= 1 && typeof bureau.imprimer === 'function') return imprimerBureau(bureau, liste, options);

    var cadre = document.createElement('iframe');
    cadre.className = 'gs-cadre-impression';
    cadre.title = options.titre || 'Document à imprimer';
    cadre.setAttribute('aria-hidden', 'true');
    document.body.appendChild(cadre);

    var doc = cadre.contentDocument;
    doc.documentElement.lang = options.langue || 'fr';
    doc.head.appendChild(el('meta')).setAttribute('charset', 'utf-8');
    bloc(doc.head, 'title', null, options.titre || 'Goship Express');
    var style = doc.createElement('link');
    style.rel = 'stylesheet';
    style.href = BASE + 'assets/css/impression.css';
    doc.head.appendChild(style);
    // Le format du papier : seule une règle @page peut le fixer, et elle ne
    // peut pas dépendre d'une classe — d'où cette ligne posée ici.
    var papier = doc.createElement('style');
    papier.textContent = reglePage(options.papier || 'A4', options.marge || '0', options);
    doc.head.appendChild(papier);
    liste.forEach(function (n) { doc.body.appendChild(doc.importNode(n, true)); });

    return attendre(doc, style).then(function () {
      var fenetre = cadre.contentWindow;
      var nettoyer = function () {
        if (cadre.parentNode) cadre.parentNode.removeChild(cadre);
      };
      // Safari ne déclenche pas toujours afterprint : le minuteur ferme le
      // cadre dans tous les cas.
      fenetre.addEventListener('afterprint', function () { setTimeout(nettoyer, 200); });
      setTimeout(nettoyer, 60000);
      try {
        fenetre.focus();
        fenetre.print();
      } catch (e) {
        nettoyer();
        throw e;
      }
      return true;
    });
  }

  window.GoshipImpression = {
    etiquette: etiquette,
    facture: facture,
    imprimer: imprimer,
    lienSuivi: lienSuivi
  };
})();
