# Le code SMS des clients : Twilio Verify dans Supabase

Pour la confirmation du numéro de téléphone (comptes uniques, `outils/supabase-comptes-uniques.sql`,
migration 49 ; conception : `docs/comptes-uniques.md`, § 6). Le site et l'application ne parlent
jamais à Twilio : **Supabase Auth** envoie et vérifie le code (`updateUser({ phone })`, puis
`verifyOtp({ type: 'phone_change' })`). Aucune clé Twilio dans le dépôt, ni dans `config.js`.

Sources vérifiées le 03/12/2026 : guide « Phone sign-in » de Supabase (section Twilio Verify,
mise à jour du 16/11/2026) et documentation de Twilio Verify.

## Tant que ce n'est pas fait

Rien ne casse : les deux réglages de l'onglet Équipe (« Numéro des nouveaux clients »,
« Changement de numéro ») sont **éteints** à l'installation. Le client peut toujours écrire son
numéro dans son profil ; l'unicité (un numéro, une adresse par compte) s'applique déjà. Le bouton
« Confirmer mon numéro » de « Mon compte » répond seulement que l'envoi de SMS n'est pas ouvert.

## 1. Chez Twilio

1. Créer un compte Twilio (ou utiliser celui de l'entreprise), puis, dans **Verify > Services**,
   un service de vérification nommé « GoShip Express ».
2. Dans ce service : longueur du code **6**, durée de validité (10 minutes par défaut chez
   Twilio : la garder), canal **SMS**. Ces réglages sont ceux de Twilio, pas de Supabase : avec
   Twilio Verify, Supabase ne règle ni la durée ni le texte du message.
3. Relever trois valeurs : **Account SID**, **Auth Token**, **Verify Service SID** (commence par
   `VA`). Les garder dans le gestionnaire de mots de passe, jamais dans un fichier du dépôt.
4. Vérifier les pays autorisés (**Verify > Settings > Geo permissions**) : Haïti (+509),
   République dominicaine et États-Unis (+1). Couper les autres limite la fraude aux SMS.

## 2. Dans Supabase (projet de production)

1. **Authentication > Sign In / Providers > Phone** : activer le fournisseur Phone.
2. **SMS provider : Twilio Verify**. Coller Account SID, Auth Token et Verify Service SID.
   Enregistrer.
3. Le site ne propose **pas** de connexion par SMS seul. Si la page offre un interrupteur pour
   l'inscription par téléphone (« phone signup », `auth.sms.enable_signup`), le laisser éteint.
4. **Authentication > Rate Limits** : garder une limite basse pour l'envoi de SMS (chaque SMS
   coûte). La base ajoute ses propres limites : 3 demandes par heure et 6 par jour et par compte
   (`preparer_telephone`), et vérifie le numéro avant d'envoyer quoi que ce soit.

## 3. Essayer avant d'allumer

1. Avec son propre compte client (pas un compte de l'équipe) : « Mon compte » > « Confirmer mon
   numéro » > « Envoyer le code ». Le SMS arrive ; taper le code : « Votre numéro de téléphone
   est confirmé. »
2. Un mauvais code : « Ce code n'est pas le bon, ou il a expiré. »
3. « Changer de numéro » vers un numéro déjà utilisé par un autre compte : le message neutre,
   aucun SMS envoyé.
4. Côté base : `select public.mon_telephone();` (connecté) montre `verifie_le`.

Twilio Verify garde **le même code** pendant toute sa durée de validité : « Renvoyer le code »
renvoie le même. C'est normal.

## 4. Allumer

Onglet **Équipe** (administrateur, `settings.manage`), chaque bouton demande un motif gardé au
journal :

- « Rendre la confirmation obligatoire » : les comptes **créés à partir de ce moment** doivent
  confirmer leur numéro avant leur première pré-alerte ; leurs points de bienvenue attendent la
  confirmation. Les comptes existants ne sont pas bloqués.
- « Exiger un code pour changer de numéro » : le client ne change plus son numéro dans son profil,
  seulement par « Changer de numéro » (code envoyé au nouveau numéro, reconnexion si la session a
  plus de 10 minutes). L'équipe garde la main depuis le tableau de bord, journalisée.

Revenir en arrière : les mêmes boutons (« Rendre la confirmation facultative », « Permettre le
changement sans code »). Couper Twilio : remettre d'abord les deux réglages à l'état éteint.

## L'application mobile

Elle utilise le même chemin (Supabase Auth) : rien à configurer de plus. Les versions déjà
installées, qui ne connaissent pas l'écran du code, continuent de fonctionner tant que
`verification_obligatoire` est éteint ; l'allumer seulement quand la version de l'application qui
sait confirmer le numéro est publiée et majoritaire.
