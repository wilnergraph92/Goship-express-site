# Les notifications de Goship Express

Ce document décrit le système de notifications mis en place en Phase 11 :
comment un événement métier devient un message pour le client, par quels
canaux, avec quelles garanties, et comment comprendre pourquoi un client n'a
rien reçu. Il n'est pas publié avec le site (`docs/` est exclu par
`.github/workflows/deploy.yml`).

Tout vit dans la base : `outils/supabase-notifications.sql`, à exécuter après
`supabase-mobile.sql`. Aucune page (site, tableau de bord, application de
bureau, application mobile) n'envoie de message elle-même.

## 1. Architecture

```
Action métier (scanner, tableau de bord, paiement…)
      │  même transaction
      ▼
Événement déjà écrit par la base
   · colis_historique        (moteur d'événements, Phase 3)
   · evenements_facturation  (file de la facturation, Phase 5)
      │  déclencheur
      ▼
Règle (notification_regles) ── coupée ? rien
      │
      ▼
Notification (table notifications, canal « app »)  ← ce que le client lit
      │  même transaction
      ▼
Envois (notification_envois) : un par canal et par cible
   · téléphone (un par appareil), e-mail, WhatsApp, SMS
   · ou « annule » avec la raison (non configuré, préférence, pas d'adresse)
      │  commit
      ▼
Travailleur (pg_cron, chaque minute) : traiter_notifications()
   1. lit les réponses des fournisseurs (net._http_response)
   2. envoie les envois dus, par lots, les prioritaires d'abord (pg_net)
      │
      ▼
Statut de chaque envoi · journal · centre des envois (tableau de bord)
```

La transaction métier ne fait **jamais** d'appel à un fournisseur : elle écrit
l'événement, la notification et les envois, puis se termine. Si elle est
annulée, rien n'existe ; si un fournisseur est en panne, le colis est quand
même enregistré. Si le moteur de notifications lui-même échouait, le
déclencheur l'attrape : l'opération métier passe, sans notification
(`essai-notifications.py`, partie F).

## 2. Événements utilisés

Seuls des événements qui existaient déjà :

| Source | Événement | Notification (type stable) |
|---|---|---|
| `colis_historique` | `COLIS_RECU` | `shipment_received` |
| | `COLIS_EMBALLE` | `shipment_packed` |
| | `COLIS_EXPEDIE` | `shipment_shipped` |
| | `COLIS_ARRIVE` | `shipment_arrived` |
| | `COLIS_TRANSFERE` | `shipment_transferred` |
| | `COLIS_DISPONIBLE` | `shipment_available` (prioritaire) |
| | `COLIS_LIVRE` | `shipment_delivered` |
| | `ACTION_REQUISE` | `action_required` (prioritaire) |
| | `ACTION_RESOLUE` | `action_resolved` |
| `evenements_facturation` | `FACTURE_CREEE` | `invoice_created` |
| | `PAIEMENT_ENREGISTRE` | `payment_received` |
| | `FACTURE_PAYEE` | `invoice_paid` |
| planificateur (chaque matin) | facture échue | `invoice_overdue` |

Ne notifient jamais : les étapes internes (`COLIS_INSPECTE`, `COLIS_CONSOLIDE`,
`COLIS_CHARGE`), les corrections (`CORRECTION`), les annulations de paiement
ou de facture, et tout ce qui est écrit pendant une reprise de données
(`contexte_reprise()`).

## 3. Règles et matrice des canaux

Une règle par type (`notification_regles`) : active ou non, priorité, canaux
extérieurs, « sensible » (texte neutre sur l'écran verrouillé). La
notification dans l'espace client part toujours quand la règle est active.
Réglages de départ :

| Notification | Espace client | Téléphone | E-mail | WhatsApp | SMS |
|---|---|---|---|---|---|
| Colis reçu | ✓ | ✓ | ✓ | ✓ (modèle `colis_recu`) | — |
| Emballé, expédié, arrivé, transféré, livré | ✓ | ✓ | — | — | — |
| Colis disponible | ✓ | ✓ | ✓ | ✓ (modèle `colis_disponible`) | — |
| Action requise | ✓ | ✓ (texte neutre) | ✓ | — | — |
| Action résolue | ✓ | ✓ | — | — | — |
| Nouvelle facture | ✓ | ✓ (texte neutre) | — (coupé le 19/10/2026) | — | — |
| Paiement enregistré | ✓ | ✓ (texte neutre) | — (coupé le 19/10/2026) | — | — |
| Facture payée | ✓ | ✓ (texte neutre) | — | — | — |
| Facture en retard | ✓ | ✓ (texte neutre) | — (coupé le 19/10/2026) | — | — |

Un canal coché ne part que s'il est **configuré** (section 6). Aucun SMS :
le projet n'a pas de fournisseur SMS. WhatsApp ne part que pour les types qui
ont un modèle approuvé par Meta (`modele_whatsapp()`).

L'administrateur (`settings.manage`) coupe une règle ou change ses canaux
depuis le tableau de bord, onglet **Notifications** ; chaque changement est
journalisé (`journal_audit`, action `notification.regle`). Relancer la
migration ne remet pas les règles à leur valeur de départ.

### Les icônes des réseaux sociaux dans le pied

`outils/supabase-courriel-reseaux.sql` : entre les boutons Google Play / App Store et la phrase « Vous
recevez ce message… », une ligne « Suivez-nous » avec quatre icônes rondes cliquables (Facebook, Instagram,
TikTok, WhatsApp). Ce sont les images `assets/img/email/*.png` du site, à l'adresse du réglage
`courriel_icones_url` (en https ; posé par la migration à l'adresse où le site est publié), à défaut
`site_url` ; sans aucune adresse, quatre liens de texte. Après la bascule du domaine :
`select public.definir_reglage('courriel_icones_url', 'https://goshipexpress.net/');`. Les adresses des comptes sont dans `courriel_reseaux`.

### Le lieu de réception dans l'e-mail « Colis reçu »

`outils/supabase-lieu-reception.sql` : le lieu de réception est obligatoire à l'enregistrement d'un colis
(`creer_colis`, `LOCATION_REQUIRED`) et c'est lui que dit l'e-mail « Colis reçu » : « Colis reçu à Miami »,
« … à Port-au-Prince », « … en République dominicaine » (sujet, titre, phrase d'ouverture, ligne Statut),
en français, anglais, espagnol et créole. Le lieu est celui de l'**événement de réception**
(`notifications.historique_id`), pas le lieu actuel du colis. « Miami (Medley), FL » et « Port de Miami »
se lisent « Miami ». Un colis dont l'événement n'a pas de lieu garde l'ancienne phrase. Le message court de
l'espace client, du push et de WhatsApp n'est pas concerné.

### Le pied des e-mails et la fin des e-mails de facturation

`outils/supabase-courriel-pied.sql` : (1) le pied de **tous** les e-mails envoyés par la base
n'a plus l'adresse de Medley ni le numéro WhatsApp ; à leur place, deux boutons, **Google Play**
et **App Store**, puis la phrase « Vous recevez ce message car… ». Leurs adresses sont deux
réglages du coffre : `store_android_url` (posé par la migration : fiche `com.goshipexpress.app`) et
`store_ios_url` (aucune fiche n'existe avant le compte Apple Developer). Une adresse absente, vide
ou qui n'est pas en https affiche « Bientôt sur », sans lien ; pour retirer un lien :
`select public.definir_reglage('store_android_url', '-');`. (2) « Nouvelle facture », « Paiement
enregistré » et « Facture en retard » n'ont plus le canal e-mail (le téléphone et l'espace client
gardent leur message) ; un e-mail de ces types qui attendait est annulé (`REGLE_COUPEE`). On en
rallume un dans le tableau de bord, onglet Notifications. Essai : `essai-courriel-pied.py`.

### L'e-mail d'un colis reçu ou disponible

`outils/supabase-courriel-colis.sql` : pour ces deux messages seulement
(`shipment_received`, `shipment_available`), l'e-mail garde la phrase et ajoute
un tableau : **Statut**, **Code client**, **N° de colis**, **Expéditeur**,
**Service**, **Contenu**, **Suivi vendeur** (masqué sauf les quatre derniers
signes) et **Poids**, dans la langue du compte. Une valeur vide n'a pas de ligne.
Les valeurs sont lues dans la base au moment de l'envoi et échappées. Les autres
e-mails (facture, paiement, action requise) gardent leur phrase seule ; emballé,
expédié, arrivé, transféré et livré n'ont pas d'e-mail. Le téléphone, l'espace
client et WhatsApp gardent leur court message. Les libellés viennent de
`courriel_colis_textes()` (ceux du message préparé « à la main » dans
`assets/js/notifications.js`, plus « Statut »). Essai : `essai-courriel-colis.py`.

## 4. Textes et langues

`notification_textes()` : titre et message de chaque type en français,
anglais, espagnol et créole. Variables permises : `{{numero}}` (colis),
`{{facture}}`, `{{montant}}` — lues dans la base, jamais tapées par un
client ; toute autre `{{…}}` est effacée. Le montant est mis en forme par la
base (`40,00 $`, `$40.00`).

Langue : celle de l'écran quand le client lit (site, application), celle de
son compte (`clients.langue`) pour le téléphone, l'e-mail et WhatsApp, le
français à défaut. Le mode démo (`assets/js/api.js`) n'a pas de copie du
moteur : seul `essai-notifications.py` éprouve ces textes, sur la vraie chaîne.

## 5. Idempotence, doublons, regroupement

- Une notification par clé unique (`notifications.cle`, index unique) :
  `etape:<id de l'étape>:<type>`, `facture:<id>`, `paiement:<id>`,
  `retard:<id de facture>`. Rejouer un événement, deux traitements en même
  temps : une seule notification.
- Un envoi par (notification, canal, cible) : contrainte unique.
- Le travailleur prend ses envois avec `for update skip locked` : deux
  passages simultanés n'envoient jamais la même ligne deux fois.
- Un paiement qui solde la facture ne donne que « Facture payée » (pas deux
  messages dans la même seconde).
- Un rappel de retard par facture, jamais pour une échéance antérieure à la
  mise en service (`notification_moteur.actives_depuis`), jamais sans échéance.

## 6. Canaux et fournisseurs

Les clés restent dans le coffre-fort de Supabase (Vault), posées dans le SQL
Editor ; aucune ne sort vers une page (le tableau de bord ne voit que
« configuré / non configuré »).

| Canal | Fournisseur | Réglages (SQL Editor) | État |
|---|---|---|---|
| Espace client | la base | aucun | toujours actif |
| Téléphone | Expo Push (`exp.host`) | aucun ; il faut l'application mobile avec un `projectId` EAS et les clés FCM / APNs chez Expo | configuré côté base ; livraison réelle non vérifiable sans ces clés |
| E-mail | Brevo ou Resend | `definir_reglage('email_fournisseur', 'brevo')`, `('email_cle_api', …)`, `('email_expediteur', …)`, `('email_nom', …)` | déjà prévu par `supabase.sql` ; actif dès que les clés sont posées |
| WhatsApp | API WhatsApp Cloud (Meta) | `definir_reglage('whatsapp_jeton', …)`, `('whatsapp_numero_id', …)`, modèles `colis_recu` et `colis_disponible` approuvés | inactif sans jeton |
| SMS | — | aucun fournisseur choisi | non configuré |

Lien des e-mails : `definir_reglage('site_url', 'https://…')`. Seule une adresse
`https://` d'un domaine est acceptée ; sinon l'e-mail part sans bouton.

## 7. File, nouveaux essais, échecs

Statuts d'un envoi (`notification_envois.statut`) :

| Statut | Sens |
|---|---|
| `attente` | à envoyer à `prochain_essai_le` |
| `envoi` | remis à pg_net, réponse pas encore lue |
| `envoye` | **accepté** par le fournisseur (identifiant gardé dans `message_id`) — pas « lu », ni forcément « reçu » |
| `livre` | remise confirmée par le fournisseur — aucun retour branché aujourd'hui (section 9) |
| `echec` | refus définitif, ou trois essais ratés |
| `annule` | jamais parti : `NON_CONFIGURE`, `PREFERENCE`, `SANS_APPAREIL`, `SANS_DESTINATAIRE`, `SANS_MODELE` |

Erreur **temporaire** (délai dépassé, pas de réponse en 10 minutes, 408, 425,
429, 5xx, `MessageRateExceeded`) : nouvel essai 30 s, puis 2 min, puis 10 min
plus tard ; au troisième échec, `echec` avec le code `ABANDON_…`. Erreur
**définitive** (400, 401, 403, 404, 422 : adresse, numéro, jeton ou modèle
invalide) : `echec` tout de suite, jamais réessayé. Un téléphone qu'Expo ne
connaît plus (`DeviceNotRegistered`) est retiré de `appareils`.

Débit : au plus `notification_moteur.lot` envois par passage (50 par défaut),
un passage par minute. Priorité : les règles `haute` passent d'abord.

Conservation : les envois terminés depuis plus de 180 jours sont supprimés
chaque matin (`notifications_quotidiennes`) ; les notifications, historique du
client, restent.

## 8. Préférences, transactionnel et commercial

Le client coupe un canal par catégorie (colis, factures, paiements) dans
« Mon compte » ; sans réglage, tout est actif. La notification dans son
espace ne se coupe pas. Tout est **transactionnel** : il n'y a aucun message
commercial dans le projet. Un futur envoi commercial aurait son propre
consentement et sa propre désinscription, jamais ceux-ci.

## 9. Webhooks (non branchés)

Brevo, Resend et Meta savent signaler la remise réelle d'un message par un
webhook. Ce n'est pas branché : un webhook doit vérifier une signature sur le
corps brut de la requête, ce que PostgREST ne permet pas — il faudrait une
Supabase Edge Function (vérification de la signature et de l'horodatage,
refus des rejeux, puis `update notification_envois set statut = 'livre'`).
En attendant, aucun message WhatsApp n'est marqué « livré » ; les e-mails de
Brevo le sont par le suivi décrit plus bas, sans webhook.

**Push : les accusés de réception d'Expo** (`outils/supabase-accuses.sql`,
28e migration). Expo n'a pas besoin de webhook : il garde 24 heures, pour chaque
push accepté, un accusé que la base vient chercher. Toutes les 5 minutes,
`lire_accuses_push` demande ceux des push acceptés il y a plus de 15 minutes
(`getReceipts`, 300 par requête au plus), puis lit les réponses au passage
suivant :
- accusé « ok » → l'envoi passe à **« livre »** : remis au service de
  notifications de Google ou d'Apple (pas une preuve que le client l'a lu) ;
- accusé d'erreur → **« echec »** avec le code d'Expo ; pour
  `DeviceNotRegistered` (application désinstallée ou réinstallée), le téléphone
  est supprimé de `appareils`, comme quand Expo refuse le push d'emblée ;
- pas encore d'accusé → redemandé au passage suivant, clos sans changer le
  statut après 24 heures.

Seuls les push envoyés après l'installation du fichier sont lus
(`notification_moteur.accuses_depuis`). Le message d'Expo n'est pas recopié : il
cite l'identifiant du téléphone. Le jour de l'installation, les téléphones
désinstallés de longue date passent en échec : les alertes « TAUX_ECHEC » ou
« APPAREILS_OUBLIES » de l'onglet Notifications peuvent s'allumer quelques jours,
puis s'éteignent d'elles-mêmes.

**E-mails : le suivi chez Brevo** (`outils/supabase-suivi-courriels.sql`,
29e migration). Brevo répond « 201 » dès qu'il **accepte** un e-mail, et la base
le marque alors « envoye ». Mais il peut le **refuser quelques secondes plus
tard** : du 26/10 à 10 h 16 au 27/10 à 6 h 44 UTC, l'adresse d'expédition
infos@goshipexpress.net n'était pas validée chez Brevo, tous les e-mails ont été
refusés, et l'onglet Notifications les montrait « envoyés ». Brevo n'a pas besoin
de webhook pour le dire : il garde les événements de chaque e-mail, que la base
vient lire (`GET /v3/smtp/statistics/events?messageId=…`). Toutes les 5 minutes
(tâche `goship-suivi-courriels`, décalée de deux minutes sur celle des push),
`lire_suivi_courriels` demande ceux des e-mails acceptés il y a plus de
2 minutes (une requête par e-mail, 50 par passage), puis lit les réponses au
passage suivant :
- « delivered » → **« livre »** : remis au serveur de messagerie du client (pas
  une preuve de lecture) ;
- refus définitif → **« echec »** avec un code : `BREVO_EXPEDITEUR` (adresse
  d'expédition non validée : **tous** les e-mails échouent, c'est Brevo >
  Expéditeurs, domaines à reprendre), `BREVO_REFUS` (autre refus de Brevo),
  `ADRESSE_INEXISTANTE` (rejet définitif), `ADRESSE_INVALIDE`,
  `ADRESSE_BLOQUEE` ;
- rien de définitif (accepté, retardé, rejet temporaire) → redemandé de moins en
  moins souvent (un sixième de l'âge de l'e-mail, entre 2 minutes et 1 heure),
  clos sans changer le statut après 72 heures.

Seuls les e-mails envoyés après l'installation du fichier sont lus
(`notification_moteur.suivi_courriels_depuis`), et seulement ceux de Brevo (un
e-mail de Resend garde « envoye »). Le texte de Brevo n'est pas recopié (il peut
citer l'adresse du client) : seul le code est gardé. La demande en cours a sa
propre colonne, `suivi_requete` : `lire_accuses_push` relit toute ligne qui a une
`accuse_requete`, quel que soit le canal, et effacerait celles des e-mails. Avec
assez d'e-mails, l'alerte « ECHECS_ANORMAUX » de l'onglet Notifications s'allume
quand plus d'un sur cinq échoue en 24 heures.

**Pourquoi une adresse est bloquée** (`outils/supabase-courriels-bloques.sql`,
49e migration, 07/12/2026). L'événement « blocked » d'un e-mail ne dit pas
pourquoi Brevo bloque l'adresse : la cause est un événement **plus ancien** de la
même adresse (le 07/12/2026, un avis « Colis reçu » a été bloqué parce que l'e-mail
de confirmation de l'inscription, le 02/12, avait été rejeté par Gmail : « cette
adresse n'existe pas »). Toutes les 5 minutes (tâche `goship-causes-blocages`,
deux minutes après le suivi), `lire_causes_blocages` demande à Brevo les
événements de l'**adresse** de la fiche du client sur 90 jours
(`GET /v3/smtp/statistics/events?email=…`), pour chaque e-mail « ADRESSE_BLOQUEE »
des 30 derniers jours, et garde la cause du dernier événement définitif d'avant le
blocage, avec sa date (`notification_envois.blocage_cause`, `blocage_le`) :
`inexistante` (rejet définitif), `invalide`, `plainte` (signalé comme
indésirable), `desinscription`, ou `inconnue` (rien sur 90 jours, ou blocage posé
à la main dans Brevo). Le code et le statut ne changent pas ; `envois_colis`
rend la cause, et le tableau de bord dit quoi faire (« adresse e-mail
inexistante, refusée définitivement le 2 déc. 2026 : demandez au client sa bonne
adresse »). **Rien n'est débloqué chez Brevo** : écrire de nouveau à une boîte qui
n'existe pas abîme la réputation de l'expéditeur. Banc :
`essai-courriels-bloques.py`.

## 10. Plateformes

- **Site** (« Mon compte ») : liste, badge des non lues, filtres, « tout
  marquer comme lu », réglages des canaux. Mise à jour en direct (table
  `notifications` dans la publication `supabase_realtime`).
- **Tableau de bord** (et l'application de bureau, qui l'affiche) : onglet
  **Notifications** (`reports.view`) — chiffres, alertes, envois filtrés,
  suivi d'une notification, canaux, règles et essai (`settings.manage`). À
  l'enregistrement d'un colis, le dialogue montre ce que la base a prévu ; il
  n'envoie plus rien. Le lien « Envoyer depuis mon WhatsApp » reste pour
  l'envoi à la main quand l'API WhatsApp n'est pas configurée.
- **Application mobile** : la notification du téléphone porte `colis_id` (ou
  `facture_id` et `route`) ; les versions installées ouvrent le colis ou
  l'onglet Factures. `mon_resume` garde sa forme : les versions installées
  voient les envois partis dans « Messages ».

## 11. Sécurité

| Qui | Peut |
|---|---|
| Visiteur | rien |
| Client | lire ses notifications (`mes_notifications`, et la table filtrée par RLS), les marquer lues, régler ses canaux — jamais celles d'un autre |
| Employé | voir les envois d'un colis (`envois_colis`) |
| Gérant (`reports.view`) | centre des envois, suivi, règles en lecture |
| Administrateur (`settings.manage`) | changer une règle, envoyer un essai **à son propre compte**, une fois par minute |

Personne ne peut créer une notification, lancer le travailleur ou choisir le
contenu d'un message depuis une page : `creer_notification`,
`traiter_notifications` et les fonctions des fournisseurs ne sont ouvertes à
aucun compte. `envoyer_email_client` et `envoyer_whatsapp_client`, qui
prenaient le HTML d'une page, ne sont plus ouvertes aux comptes. Les tables
`notification_envois`, `notification_regles`, `notification_preferences` et
`notification_moteur` n'ont aucun accès direct.

Données minimisées : un envoi garde une cible (`appareil:<id>`, `email`,
`whatsapp`), jamais l'adresse, le numéro ou le jeton ; l'erreur gardée est un
code et un texte court du fournisseur. Écran verrouillé : pour une règle
« sensible », le téléphone n'affiche que « Une mise à jour concernant votre
compte est disponible ». Contenus échappés dans l'e-mail (`html_echappe`).

## 12. Mise en service

1. Exécuter `outils/supabase-notifications.sql` (après `supabase-mobile.sql`).
   Contrôle attendu : `regles 13 | declencheurs 2 | ancien_push 0 |
   ouvertes_aux_visiteurs false | planificateur 2`.
2. Si `planificateur` vaut 0 : Database > Extensions > **pg_cron**, puis
   relancer le fichier. Sans lui, les envois attendent (rien n'est perdu).
3. E-mail : poser les réglages de la section 6. WhatsApp : jeton, numéro,
   modèles approuvés.
4. Tableau de bord > Notifications > « Essai vers mon compte » sur chaque
   canal configuré.

## 13. Dépannage : « pourquoi ce client n'a-t-il rien reçu ? »

Tableau de bord > Notifications > « Suivi » sur la ligne : événement → règle →
notification → chaque envoi (statut, essais, code). Ou, dans le SQL Editor :

```sql
select * from notifications where client_id = '<id>' and canal = 'app' order by envoye_le desc limit 5;
select canal, statut, code_erreur, tentative, erreur, prochain_essai_le
  from notification_envois where notification_id = <id>;
select * from cron.job_run_details order by start_time desc limit 5;   -- le travailleur tourne-t-il ?
```

| Symptôme | Cause probable |
|---|---|
| aucune notification | règle coupée, étape interne, colis sans client |
| `annule / NON_CONFIGURE` | clé du fournisseur absente du coffre-fort |
| `annule / SANS_APPAREIL` | le client n'a pas l'application, ou a refusé les notifications |
| `attente` qui dure | pg_cron absent ou arrêté (alerte « file bloquée » au tableau de bord) |
| `echec / HTTP_401` | clé ou jeton du fournisseur invalide |
| `echec / DeviceNotRegistered` | application désinstallée (le téléphone est oublié) |

## 14. Essais

- `outils/essais-services/essai-suivi-courriels.py` — le suivi des e-mails chez
  Brevo : une demande par e-mail, « livre », les cinq codes d'échec (dont
  l'expéditeur non validé du 26/10), rien de définitif et redemandes espacées,
  pannes de Brevo, clôture après 72 h, e-mails d'avant l'installation jamais
  touchés, push et e-mails qui ne se mêlent pas, Resend ignoré, droits.
- `outils/essais-services/essai-accuses.py` — les accusés de réception des push :
  demande par lot, « livre », `DeviceNotRegistered` et téléphone oublié, pannes
  d'Expo, abandon après 24 h, push d'avant l'installation jamais touchés, droits.
- `outils/essais-services/essai-notifications.py` — base jetable, toute la
  chaîne de `outils/migrations.txt` ; fournisseurs simulés (réponses écrites dans
  `net._http_response`) : règles, idempotence et concurrence, nouveaux essais
  et abandon, multi-canal, panne de pg_net, préférences, sécurité par compte,
  rappels, échappement, volume (10 000 envois, quatre travailleurs en
  parallèle). Lancé par la CI (`essais.yml`) à chaque push.
- `outils/essais-services/essai-mobile.py` — l'application mobile sur la
  même base (les notifications incluses).

Impossibles ici : une vraie livraison (clés Expo/FCM/APNs, Brevo, Meta), un
vrai téléphone, un webhook de fournisseur.
