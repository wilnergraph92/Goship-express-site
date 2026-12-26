/* ==========================================================================
   Goship Express — réglages du site
   ==========================================================================
   whatsapp      Numéro WhatsApp au format international, chiffres uniquement.

   formEndpoint  Adresse d'un service de formulaires (ex. Formspree :
                 'https://formspree.io/f/xxxxxxx') pour recevoir les demandes
                 de devis et les inscriptions aux conseils par e-mail.
                 Laissé vide, elles sont préparées dans WhatsApp.

   supabaseUrl   Espace client (comptes, codes GSE, suivi des colis) :
   supabaseKey   adresse du projet Supabase et sa clé publique
                 (« Publishable key » ou « anon public »), dans Supabase >
                 Project Settings > API Keys. Voir README.md, « Espace client ».
                 Tant qu'ils sont vides, l'espace client fonctionne en mode
                 démonstration sur votre ordinateur, et reste fermé en ligne.

   carteLien     Paiement des factures par carte (Visa, Mastercard).
   carteEmail    • Avec Azul (ou un autre encaisseur) : collez votre lien de
   carteDevise     paiement dans carteLien. C'est lui qui sera utilisé partout,
                   et carteEmail devient inutile.
                 • Sans lien : le tableau de bord fabrique un lien PayPal avec
                   carteEmail et le montant de la facture.
                 carteDevise est la devise de ces paiements (USD par défaut).

   appStoreLien  Adresses de l'application mobile sur les deux boutiques, une
   googlePlayLien fois publiée. Tant qu'elles sont vides, la section « Vos colis
                 dans votre poche » de l'accueil affiche « Bientôt sur » et les
                 boutons ne mènent nulle part. Dès qu'une adresse est collée
                 (elle doit commencer par https://) et build.py puis
                 traduire.py relancés, le bouton devient un vrai lien. Pensez
                 alors aux badges officiels : voir README, « Section
                 application mobile ».

   siteUrl       Adresse publique du site, une fois en ligne (ex.
                 'https://www.goshipexpress.com'). Le bouton « Suivre mon colis »
                 des e-mails et le lien des messages WhatsApp y mènent. Laissée
                 vide, c'est l'adresse du tableau de bord qui sert, sauf sur votre
                 ordinateur : les messages partent alors sans ce lien.
                 C'est aussi l'adresse donnée à Google (balises canonical,
                 sitemap.xml) : après l'avoir changée, relancez build.py puis
                 traduire.py.

   googleAnalytics  Identifiant de mesure Google Analytics 4 (« G-XXXXXXXXXX »,
                 dans Analytics > Admin > Flux de données). Vide : aucune
                 mesure. Rempli : les pages publiques le chargent, seulement sur
                 siteUrl (jamais en local ni sur la copie GitHub Pages), jamais
                 sur l'espace client ni le tableau de bord. Après l'avoir changé,
                 relancez build.py puis traduire.py : la politique de sécurité
                 des pages doit autoriser Google.

   deconnexionTableauMinutes  Déconnexion après un moment sans activité
   deconnexionCompteMinutes   (souris, clavier, toucher, défilement), en
                 minutes : le tableau de bord, puis « Mon compte » de l'espace
                 client. 1 à 240 ; vide ou absent : 10. Un avertissement
                 « Toujours là ? » paraît une minute avant. Tous les onglets
                 du site partagent le même compteur, et un ordinateur rouvert
                 après une longue veille se déconnecte aussitôt. Rien à
                 relancer : la page lit le réglage à son ouverture.

   mesureUsage   Mesure de l'usage de l'espace client (App Intelligence,
                 docs/app-intelligence/CONCEPTION.md §17) : false, rien ne part
                 et l'interrupteur de « Mon compte » est caché ; true, « Mon
                 compte », la connexion et l'inscription envoient de courts
                 événements d'usage à la base (assets/js/usage.js), seulement sur
                 siteUrl, jamais si le navigateur demande à ne pas être suivi, ni
                 si le client a éteint l'interrupteur. À allumer le jour où la
                 nouvelle version de l'application est publiée, et pas avant que
                 outils/supabase-app-intelligence.sql soit passé en production ;
                 puis relancer build.py et traduire.py : la politique de
                 confidentialité gagne alors sa section « Mesure de l'usage ».
   ========================================================================== */
window.GOSHIP_CONFIG = {
  whatsapp: '18495386262',
  formEndpoint: '',
  supabaseUrl: 'https://gpfdyslysqjmojgzggib.supabase.co',
  supabaseKey: 'sb_publishable_zdlM4FPqlwq-145lrVeYpw_rHqB7Drt',
  carteLien: '',
  carteEmail: 'goshipexpressllc@gmail.com',
  carteDevise: 'USD',
  appStoreLien: '',
  googlePlayLien: 'https://play.google.com/store/apps/details?id=com.goshipexpress.app',
  siteUrl: 'https://goshipexpress.net',
  googleAnalytics: 'G-KLV2HSF91C',
  deconnexionTableauMinutes: 5,
  deconnexionCompteMinutes: 5,
  mesureUsage: true,
  // GoShip AI, Phase 5 : le chat des clients connectés (assistant-client.js).
  // Les visiteurs ne le voient pas tant que assistantVisiteurs n'est pas posé.
  assistantClient: true,
  // Les visiteurs non connectés voient aussi le chat (décision du propriétaire du 26/12/2026,
  // canal des visiteurs allumé dans la base).
  assistantVisiteurs: true,
  // L'anti-robot du chat des visiteurs (Cloudflare Turnstile, décision du 26/12/2026,
  // docs/goship-ai/GOSHIP-AI-ANTI-ROBOT.md). Clé PUBLIQUE du widget : elle n'a rien de secret.
  // La clé secrète vit dans les secrets de la fonction Edge (GOSHIP_TURNSTILE_SECRET), jamais ici.
  turnstileSiteKey: '0x4AAAAAAHC9bL7xemfDnyL3',
  // GoShip AI, Phase 4 : l'assistant de l'équipe dans le tableau de bord (assistant.js), décision du
  // propriétaire du 26/12/2026. Bouton visible pour les comptes de l'équipe seulement ; la base revérifie.
  assistantEquipe: true
};
