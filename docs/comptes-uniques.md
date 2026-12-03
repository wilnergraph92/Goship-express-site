# Comptes uniques — un téléphone et un e-mail par compte client

Demande du propriétaire du 03/12/2026 (« Sécurisation des comptes clients et prévention des
doublons »). Migration `outils/supabase-comptes-uniques.sql` (n° 49), banc
`outils/essais-services/essai-comptes-uniques.py`. Ce document dit ce qui est fait, pourquoi, ce qui
reste à régler par le propriétaire, et comment revenir en arrière.

## 1. L'audit (état au 03/12/2026, avant la migration)

| Chemin | Ce qui crée ou change un téléphone | Contrôle d'unicité avant |
|---|---|---|
| Inscription du site (`inscription.html`, `compte.js` → `API.inscrire` → Supabase Auth `signUp`) | `creer_profil_client` (déclencheur sur `auth.users`) recopie `telephone` des métadonnées dans `clients` | aucun |
| Inscription de l'application mobile (même `signUp`) | idem | aucun |
| Connexion Google (`signInWithOAuth`) | profil sans téléphone, complété ensuite dans « Mon compte » | aucun |
| « Mon compte » et « Mes informations » de l'application | `update clients set telephone` (droit de colonne `telephone`, règle « son propre profil ») | aucun |
| Fiche client du tableau de bord | même `update`, sous `clients.edit` | aucun |
| Application de bureau | charge `admin.html` du site : mêmes chemins | aucun |
| E-mail | Supabase Auth refuse déjà deux comptes de même adresse (`auth.users.email`) ; `clients.email` en est la copie | Auth seulement |

Le téléphone était un texte libre (`+509 3000 0000`, `30000000`, `509-3000-0000`… pour le même
numéro) : aucune comparaison n'était possible. Rien ne protégeait non plus deux inscriptions
envoyées au même instant.

## 2. Le téléphone normalisé

`normaliser_telephone(telephone, pays)` rend le numéro au format E.164 (`+50930000000`), ou
`null` s'il est illisible. Mêmes règles que `libphonenumber-js` pour nos pays :

- un `+` ou `00` en tête : l'indicatif est dans le numéro ;
- sinon le pays du profil : Haïti (`HT`) 8 chiffres → `+509…` ; République dominicaine et
  États-Unis (`DO`, `US`) 10 chiffres → `+1…` ; `509` + 8 chiffres ou `1` + 10 chiffres sont acceptés ;
- Haïti : 8 chiffres, le premier de 2 à 9 ; plan nord-américain : indicatif et central ne
  commencent ni par 0 ni par 1 ; tout autre indicatif : 8 à 15 chiffres au total (norme E.164).

La colonne `clients.telephone_e164` est **calculée** (`generated always … stored`) : aucune page
ne l'écrit, et l'ajouter ne réécrit aucune ligne du journal. Le numéro saisi (`telephone`) reste
tel quel. Les pages valident d'abord avec `libphonenumber-js` (copie dans `assets/js/vendor/`),
la base revérifie toujours.

## 3. L'unicité, dans la base

- Le déclencheur `garder_compte_unique` (avant insertion ou modification du téléphone, du pays,
  de l'e-mail) prend un verrou de transaction par numéro et par adresse
  (`pg_advisory_xact_lock`) : deux inscriptions simultanées avec le même numéro passent l'une
  après l'autre, et la seconde est refusée.
- Il ne compare que les **comptes clients actifs** : rôle `client`, pas supprimé
  (`supprime_le`), pas archivé par une fusion (`fusionne_dans`). Les comptes de l'équipe ne
  sont pas concernés (le téléphone de l'agence peut être sur plusieurs).
- Refus : `ACCOUNT_MAYBE_EXISTS` à la création (la phrase neutre demandée, qui ne dit pas si
  c'est le numéro ou l'adresse, ni à qui), `PHONE_ALREADY_USED` sur un changement,
  `PHONE_INVALID` pour un numéro illisible saisi ou changé.
- Deux index uniques partiels (`clients_telephone_unique`, `clients_email_unique`) tiennent la
  même règle pour les comptes non marqués : même un `update` lancé depuis le SQL Editor ne crée
  pas de doublon.

Supabase Auth ne rend pas le motif d'un refus de la base pendant `signUp` (« Database error
saving new user ») : la page vérifie la date de naissance et le numéro avant d'envoyer, donc un
refus restant est un compte peut-être existant, et elle affiche le message neutre avec
« Se connecter », « Récupérer mon compte » et « Contacter le service client ». Une adresse déjà
inscrite (Auth répond sans identité) reçoit le même message.

## 4. Les doublons qui existent déjà

À l'installation, chaque compte actif qui partage son numéro normalisé ou son adresse avec un
autre est **marqué** `doublon_a_revoir = true` (décision du propriétaire : on marque, on bloque
les nouveaux, on fusionne un par un avec son accord). Un compte marqué fonctionne comme avant ;
il échappe seulement à l'index unique, pas au déclencheur : personne ne peut s'inscrire avec son
numéro. Le marquage passe au journal (`motif` : « Doublon possible repéré à l'installation »).
La marque tombe d'elle-même quand le doublon disparaît (fusion, changement de numéro).

**En production, le 03/12/2026** (une requête en lecture seule, `begin read only`, qui ne rend que
des totaux, aucun nom ni numéro ; normalisation simplifiée, la même règle que
`normaliser_telephone`) :

| | Nombre |
|---|---|
| Comptes (tous actifs, aucun supprimé) | 82, dont 80 clients |
| Comptes avec un téléphone | 76 |
| Téléphone illisible (laissé tel quel, jamais bloqué) | 1 |
| Groupes de comptes au **même numéro** | **2 groupes, 6 comptes** (le plus grand : 3) |
| Groupes de comptes à la **même adresse e-mail** | 0 (Supabase Auth l'interdisait déjà) |

Ces 6 comptes seront marqués à l'installation, et rien d'autre ne changera pour eux. La liste nominative
se lit ensuite dans « Gestion des doublons » (administrateur), qui est le seul endroit où elle s'affiche.

## 5. La gestion des doublons (tableau de bord, administrateur seulement)

Permission nouvelle **`clients.merge`**, donnée au seul rôle `admin` (recopiée dans les quatre
copies de `permissions_du_role` et dans `PERMISSIONS_DES_ROLES`). Session à double
authentification exigée comme toute permission de l'équipe.

- `doublons_comptes()` : les groupes (même numéro ou même adresse), avec pour chaque compte ce
  qu'il faut pour décider (code, nom, date d'inscription, nombre de colis, de factures, solde,
  points, téléphone vérifié ou non). Le numéro et l'adresse sont **masqués** (`+509 ••• ••34`).
- `chercher_comptes(texte)` : par code, nom, fin de téléphone ou début d'adresse.
- `comparer_comptes(a, b)` : les deux fiches côte à côte et ce que la fusion ferait.
- `fusionner_comptes(principal, secondaire, motif, confirmation)` : jamais automatique.
  `confirmation` doit être le **code du compte secondaire**, tapé par l'administrateur ; motif
  de 10 caractères au moins. Une seule transaction :
  - **refusée** (`MERGE_BLOCKED`) si le secondaire a une facture avec un solde, un colis pas
    encore livré, ou un paiement en cours : on règle d'abord, on fusionne ensuite ;
  - ses pré-alertes en attente passent au principal ; son solde de points passe par deux
    mouvements du registre (débit chez lui, crédit au principal, même motif) ;
  - ses appareils (jetons push) sont effacés ; sa connexion est bloquée comme
    « Supprimer mon compte » (e-mail remplacé, mot de passe retiré, `banned_until`, sessions
    fermées) ;
  - le compte n'est **jamais effacé** : `fusionne_dans`, `fusionne_le`, ligne dans
    `comptes_fusions` (avant / après, motif, auteur), journal `client.fusion` ;
  - ses colis, factures, paiements et écritures comptables **ne bougent pas** :
    `regles_facture` interdit de changer le client d'une facture et la comptabilité est rangée par
    client ; les déplacer réécrirait l'historique. La fiche client du principal liste les comptes
    fusionnés en lui, et la fiche de l'ancien compte reste lisible par l'équipe.
- `defaire_fusion` n'existe pas : l'ancien compte peut être rouvert par la procédure de
  restauration (§ 9), à la main, avec un motif.

## 6. Le téléphone vérifié par code (OTP) — Twilio Verify

Le code est envoyé et vérifié par **Supabase Auth** (fournisseur SMS : Twilio Verify) :
`updateUser({ phone })` puis `verifyOtp({ phone, token, type: 'phone_change' })`. Aucune clé
Twilio dans le dépôt : elle se règle dans Supabase > Authentication > Providers > Phone.
Expiration du code, nombre d'essais (5) et délai avant renvoi sont ceux de Twilio Verify et de
Supabase Auth (guide : `docs/production/twilio-verify.md`). La base ajoute ses propres limites.

- `preparer_telephone(telephone)` (compte connecté) : avant tout envoi de SMS (qui coûte), dit
  si le numéro est lisible et libre — avec la phrase neutre s'il ne l'est pas — et note la
  demande (`telephones_demandes`, 15 minutes). **3 demandes par heure, 6 par jour** et par
  compte. Changer un numéro (et non vérifier celui du profil) exige une **connexion de moins de
  10 minutes** (`amr` du jeton) : la page redemande le mot de passe sinon.
- Le déclencheur `synchroniser_telephone_auth` (sur `auth.users`, après la vérification) recopie
  le numéro vérifié dans `clients` et pose `telephone_verifie_le`. Les règles d'unicité
  s'appliquent : un numéro pris entre-temps fait échouer la vérification.
- `telephones_historique` garde chaque changement (ancien, nouveau, source : client, équipe,
  vérification), immuable ; lu par l'équipe (`clients.edit`) dans la fiche.
- Notification `phone_changed` (push et e-mail, quatre langues), qui ne montre que les deux
  derniers chiffres : si ce n'est pas le client, il le voit.

Réglages (`comptes_reglage`, `regler_comptes`, `settings.manage`, journalisé), **éteints à
l'installation** tant que Twilio Verify n'est pas configuré :

- `verification_obligatoire` : un compte créé après l'allumage doit vérifier son numéro avant
  sa première pré-alerte (`PHONE_NOT_VERIFIED`) ; les comptes existants ne sont pas bloqués ;
- `changement_par_code` : le client ne change plus son numéro qu'avec un code
  (`PHONE_CHANGE_NEEDS_CODE` pour un `update` direct ; l'équipe garde la main, journalisée).

## 7. Les programmes (Welcome, parrainage)

Un numéro ne gagne les points de bienvenue (`account_created`) et n'ouvre un parrainage
qu'**une fois**, même si le compte est supprimé puis recréé : `avantages_telephone` garde
l'**empreinte** du numéro (SHA-256, jamais le numéro) et le programme. Quand
`verification_obligatoire` est allumé, les points de bienvenue d'un nouveau compte attendent la
vérification du numéro. `programmes_compte_cree` est redéfinie ici : relancer
`supabase-campagnes.sql` impose de relancer ce fichier.

## 8. Ce qui reste au propriétaire

1. Lire ce document et le rapport des doublons (`doublons_comptes()` après installation).
2. Autoriser par écrit la migration en production (après sauvegarde), puis la publication du site.
3. Configurer Twilio Verify dans Supabase (guide), essayer avec son propre numéro, puis allumer
   `verification_obligatoire` et `changement_par_code` depuis l'onglet Équipe.
4. Approuver **chaque** fusion, une par une.

## 9. Restauration

- Avant la migration : sauvegarde à la demande (`sauvegarde.yml`, ou `sauvegarder.sh`).
- Revenir en arrière sans perdre de donnée : `outils/production/comptes-uniques-retour.sql` (non publié)
  retire les déclencheurs et les deux index, et laisse les colonnes et les tables (neutres).
  Les marques `doublon_a_revoir` peuvent rester : elles ne bloquent rien sans le déclencheur.
- Rouvrir un compte archivé par une fusion : procédure manuelle du même fichier (section 2),
  avec un motif ; les pré-alertes et les points déplacés le restent (mouvements du registre,
  qu'on contre-passe par `points.adjust` si nécessaire).
