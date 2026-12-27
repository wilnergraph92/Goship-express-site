# GoShip App Intelligence — Conception (Phase B)

- Date : 10/12/2026
- Statut : **conception approuvée par écrit par le propriétaire le 10/12/2026**. La **Phase E a été
  autorisée le même jour sur une base jetable seulement** : la migration et son banc existent
  (§15) ; rien n'a été exécuté en préproduction ni en production. La **Phase F** (l'onglet du
  tableau de bord) a été autorisée le même jour, éprouvée sur base jetable et en mode démo
  seulement (§16).
- Autorisation : le propriétaire a autorisé le 10/12/2026 la **Phase B seule** : rédiger ce
  document et un SQL brouillon, faire un commit et un push sur la branche
  `claude/serene-turing-yzmi11`, puis ouvrir une pull request en brouillon. Cette autorisation ne
  couvre **aucune** exécution SQL, aucune base (même jetable), aucun test, aucun changement de
  l'application mobile, aucun fournisseur (Google, Apple), aucune fusion et aucun déploiement.
- Ce qui précède : le rapport d'audit de la Phase A (10/12/2026), publié sur une page privée du
  propriétaire. Ce document reprend ce qu'il faut pour construire ; il ne remplace pas le rapport.
- Production : fiche d'exécution [`PRODUCTION.md`](PRODUCTION.md) (§17).
- Brouillon SQL : [`brouillons-sql/supabase-app-intelligence.sql`](brouillons-sql/supabase-app-intelligence.sql),
  gardé pour mémoire et **remplacé** par `outils/supabase-app-intelligence.sql` (Phase E, §15).
- Le Communication Center reste hors sujet : sa Phase 1.3.1 est NON VALIDÉE, sa Phase 2 NON
  AUTORISÉE. Ce module n'en dépend pas et n'y touche pas.

---

## 1. Décisions du propriétaire

Rendues par écrit le 10/12/2026, en acceptant les recommandations du rapport de la Phase A :

| # | Décision retenue |
|---|---|
| D1 | Accès « propriétaire » par une **table fermée** (`app_proprietaires`) et la **même session que le reste du tableau de bord** (`session_double_auth_ok`) : le code de double authentification (`aal2`) est demandé si le titulaire a vérifié un appareil, ou si la double authentification est obligatoire pour l'équipe. La matrice des rôles (`permissions_du_role`) n'est pas touchée. *Révisée le 10/12/2026 à la demande écrite du propriétaire* : la première version exigeait `aal2` dans tous les cas ; le propriétaire ne veut pas que l'accès dépende d'un seul téléphone, qui peut se perdre. |
| D2 | Une **commande** est un **colis rattaché à un client** (`colis.client_id` non vide). Une pré-alerte n'est pas une commande. |
| D3 | L'**activité significative** est celle du §13 du rapport, précisée au §3.3 ci-dessous. |
| D4 | Le site web (« Mon compte ») est une **3e plateforme**, libellée « Web ». L'historique sans attribution est « Inconnue ». |
| D5 | Des **événements anonymes** sont admis avant la connexion, en nombre limité et **sans identifiant matériel**. |
| D8 | Événements bruts gardés **90 jours** ; agrégats gardés **25 mois**. |
| D11 | ~~La future migration se place **à la fin** de `outils/migrations.txt`, après les candidates du Communication Center.~~ **Corrigée le 10/12/2026 (Phase E)** : `appliquer-chaine.sh` s'arrête avant les candidates, hors essais ; à la fin, le fichier ne serait jamais appliqué en production. Il se place donc **juste après `supabase-courriels-bloques.sql` et avant les candidates**, sans les modifier, sans toucher à leur garde et sans dépendre d'elles (choix du propriétaire). |
| D13 | Les jours sont ceux de **Santo Domingo** (`America/Santo_Domingo`) ; tout est stocké en **UTC**. |

Décisions officielles de départ (mission du propriétaire), rappelées sans changement : Android et
iOS avec vues consolidée et par plateforme ; seuil d'inactivité de 30 jours ; accès réservé au
propriétaire ; temps réel quand c'est techniquement possible ; source principale = système GoShip,
sources externes = Google Play Console et App Store Connect ; architecture de base préservée ;
langue et apparence alignées sur le tableau de bord.

Décisions **encore ouvertes** (aucune n'est tranchée ici) :

| # | Sujet | Ce qui en dépend |
|---|---|---|
| D6 | Synchroniseur des stores : Edge Function Supabase ou GitHub Actions ; garde des clés — **décidée le 14/12/2026 : GitHub Actions** (§20) | Phase D ; forme de l'écrivain de `importer_metriques_store` (§7) |
| D7 | Compte Apple Developer ; piste Google Play ; compte de service Google et clé App Store Connect créés par le propriétaire — Google Play : application publiée (1.0.2, 10/12/2026), compte de service à créer par le propriétaire (§20) ; App Store : après la publication iOS | Phase D |
| D9 | Politique de confidentialité et formulaires des stores mis à jour — brouillon : [`D9-CONFIDENTIALITE.md`](D9-CONFIDENTIALITE.md) ; D9-a à D9-d décidées (oui, 10/12/2026), relecture juridique et approbation du texte en attente | **avant toute collecte** (Phase C) |
| D10 | Suivi publié par EAS Update ou par une nouvelle version store — **décidée le 10/12/2026 : nouvelle version store**, après mise à jour des formulaires (§17) | Phase C |
| D12 | Préproduction `goship-staging` (ou projet d'essai autorisé pour ce module) — **décidée le 10/12/2026 : exception écrite**, production sans préproduction pour ce seul module, après une sauvegarde du jour restaurée avec succès (§17) | avant toute production |
| D14 | Seuils des alertes | Phase E ; les règles naissent éteintes (§9) |

---

## 2. Principes

1. **Aucune métrique inventée.** Une donnée qui n'existe pas n'a pas de case (ou porte
   `suivi: false`), jamais un zéro. Une métrique d'un store garde son **nom natif**.
2. **Une seule source par fait.** Inscriptions, commandes, pré-alertes et suppressions de compte se
   lisent dans les tables métier existantes ; l'événement de l'application ne sert qu'à
   **attribuer la plateforme**. Rien n'est compté deux fois.
3. **Chaque chiffre dit d'où il vient** : `source`, `mis_a_jour_le`, `fiabilite`.
4. **Le propriétaire seul lit.** Le vrai verrou est dans la base (fonctions `security definer`) ;
   l'interface ne fait que masquer.
5. **Aucune donnée personnelle dans les événements.** Ni nom, ni e-mail, ni téléphone, ni adresse,
   ni numéro de colis, de suivi, de facture ou de document, ni mot de passe, ni donnée bancaire.
6. **Rien vers un tiers.** Aucun SDK d'analytics ; tout reste dans Supabase.
7. **Pas de temps réel inventé.** Les données GoShip et les événements de l'application sont
   relus à la demande ; les stores sont quotidiens et le disent.
8. **Rejouable et réversible**, comme toutes les migrations du dépôt : `if not exists`, aucune
   suppression de donnée existante, aucune fonction existante redéfinie.

---

## 3. Définitions figées

### 3.1 Temps et périodes

- Un **jour** est un jour civil de Santo Domingo : `public.jour_sd(instant)` (existe déjà,
  `supabase-analytics.sql`).
- Une **période** est `[du, au]`, deux jours inclus. La **période précédente** a la même
  longueur et se termine la veille de `du`, comme dans l'onglet Analytics.
- Une **variation** contre une période précédente à zéro vaut `null`, jamais l'infini.

### 3.2 Plateformes

| Code | Libellé | D'où elle vient |
|---|---|---|
| `android` | Android | événement de l'application, installation Android |
| `ios` | iOS | événement de l'application, installation iOS |
| `web` | Web | événement envoyé par le site (« Mon compte », inscription) — Phase C |
| `inconnue` | Inconnue | tout fait métier **sans** événement d'attribution, dont tout l'historique |

- La plateforme d'une inscription, d'une pré-alerte ou d'une connexion est **celle de
  l'événement** qui l'accompagne. Sans événement, elle est « Inconnue », **même après** le début de
  l'instrumentation : un événement perdu (téléphone hors ligne, application fermée) ne se devine
  pas.
- Une **commande** (colis) est créée par l'équipe : elle n'a **pas** de plateforme. La vue
  « Commandes » se découpe par la plateforme **d'inscription** du client, et le dit.
- Vue **consolidée** = somme des quatre codes. Une vue par plateforme n'additionne jamais deux
  plateformes.

### 3.3 Activité

| Terme | Définition |
|---|---|
| Installation | une copie de l'application identifiée par un UUID tiré au premier lancement, gardé dans SecureStore. **Aucun identifiant matériel ni publicitaire.** Réinstaller = nouvelle installation. |
| Session | commence par `session_started`, envoyé par l'application quand elle revient au premier plan après **plus de 30 minutes** en arrière-plan, ou au démarrage à froid. |
| Ouverture | `app_opened` (passage au premier plan ; au plus un toutes les 30 secondes). |
| **Activité significative** (D3) | dans une session, au moins un de : `tracking_viewed` (détail d'un colis ou écran de suivi), `invoice_viewed` (liste ou détail des factures), `scanner_opened` (écran de scan), `prealert_created`. **N'en sont pas** : une notification reçue, l'enregistrement du jeton push, un rafraîchissement de jeton, une ouverture sans action, une connexion seule. |
| **Actif dans l'app** | un compte client (non supprimé) avec **au moins un jour d'activité significative** dans les 30 derniers jours. Nom réservé : l'onglet Analytics appelle déjà « actifs » les clients qui ont reçu un colis ; ici on écrit toujours « actifs dans l'app ». |
| **Inactif** | un compte client (non supprimé), **déjà vu** dans l'application, **sans** activité significative depuis 30 jours ou plus. |
| Jamais vu dans l'app | un compte client sans aucun événement associé. Compté à part : ce n'est pas un inactif. |
| DAU / WAU / MAU | comptes distincts avec activité significative sur 1, 7, 30 jours (fin de période incluse). Les ouvertures seules forment une mesure distincte : « ont ouvert l'app ». |

Tant que l'instrumentation a moins de 30 jours, « actifs », « inactifs » et MAU portent
`fiabilite: 'en_constitution'`.

### 3.4 Faits métier

| Fait | Source de vérité | Remarque |
|---|---|---|
| Inscription | `clients.cree_le`, `role = 'client'` | même définition que `analytics_clients.nouveaux` |
| Compte supprimé | `clients.supprime_le` | |
| Profil incomplet | `profil_complet(client)` | |
| Commande (D2) | `colis` avec `client_id` non vide ; date = `colis.recu_le` (réception à l'entrepôt) | même date que l'onglet Analytics |
| Première commande | le premier colis d'un client | délai = premier colis − inscription |
| Client récurrent | au moins 2 commandes | définition affichée à côté du chiffre |
| Pré-alerte | `prealertes.cree_le` | les pré-alertes supprimées par le client avant l'instrumentation sont perdues ; après, l'événement `prealert_created` en garde la trace |
| Pré-alerte devenue colis | `prealertes.colis_id` non vide | une pré-alerte n'est jamais une commande |

---

## 4. Modèle de données

Toutes les tables sont **fermées** : RLS activé, **aucune règle**, `revoke all` pour `anon` et
`authenticated`. On n'y lit et on n'y écrit que par les fonctions du §6 à §8.

### 4.1 `app_proprietaires`

| Colonne | Type | Règle |
|---|---|---|
| `user_id` | uuid, clé primaire | référence `clients(id)`, `on delete cascade` |
| `ajoute_le` | timestamptz | `now()` |
| `motif` | text | 5 caractères au moins |

- **Aucune fonction n'y écrit.** Le propriétaire s'y ajoute lui-même depuis le SQL Editor
  (commande fournie en commentaire dans le brouillon, avec un identifiant à remplacer).
- Au plus **deux** lignes (titulaire et secours), garanti par un déclencheur.
- Chaque ajout ou retrait est écrit dans `journal_audit` (`app_proprietaire.ajout` /
  `.retrait`).

### 4.2 `app_installations`

| Colonne | Type | Règle |
|---|---|---|
| `id` | uuid, clé primaire | tiré par l'application |
| `plateforme` | text | `android`, `ios`, `web` |
| `version_app` | text | 20 signes au plus |
| `premiere_vue_le`, `derniere_vue_le` | timestamptz | heure de réception (serveur) |
| `client_id` | uuid, nullable | dernier compte connecté vu ; `on delete set null` |

Une installation ne change jamais de plateforme : un lot qui le prétend est refusé.

### 4.3 `app_evenements` (brut, 90 jours)

| Colonne | Type | Règle |
|---|---|---|
| `id` | uuid, clé primaire | tiré par l'application : clé de dédoublonnage (`on conflict do nothing`) |
| `installation_id` | uuid | référence `app_installations` |
| `client_id` | uuid, nullable | **lu par la base** (`auth.uid()`), jamais dans le lot |
| `nom` | text | liste blanche (§5) |
| `plateforme` | text | celle de l'installation |
| `version_app` | text | |
| `survenu_le` | timestamptz | horloge de l'appareil, bornée (§6.2) |
| `recu_le` | timestamptz | `now()` |
| `proprietes` | jsonb | seulement les clés permises pour ce nom (§5) |

Index : `(recu_le)`, `(client_id, survenu_le)`, `(installation_id, recu_le)`, `(nom, survenu_le)`.

### 4.4 `app_activite_jour` (agrégat, 25 mois)

Une ligne par **jour × installation × compte** (compte vide pour l'anonyme) :
`jour`, `installation_id`, `client_id` (nullable), `plateforme`, `ouvertures`, `sessions`,
`activite_significative` (booléen), `premier_le`, `dernier_le`, `calcule_le`.

C'est la seule source des DAU/WAU/MAU, actifs et inactifs, et de la rétention par cohorte.

### 4.5 `app_attributions`

Une ligne par fait métier attribué à une plateforme : `fait` (`inscription`, `prealerte`),
`fait_id` (uuid du client ou de la pré-alerte), `plateforme`, `evenement_id`, `attribue_le`.
Clé unique `(fait, fait_id)` : **le premier événement gagne**, un second est ignoré. Gardée
25 mois (comme les agrégats), effacée avec le compte.

Pourquoi une table : les événements bruts disparaissent après 90 jours ; sans elle, la plateforme
des inscriptions et des pré-alertes anciennes serait perdue.

### 4.6 `store_metriques_jour`

`source` (`google_play`, `app_store`), `jour`, `metrique` (**nom natif** du rapport), `dimension`
(texte, `''` si aucune : pays, version, appareil… selon le rapport), `valeur` (numeric),
`rapport` (nom natif du rapport), `importe_le`, `empreinte` (SHA-256 de la ligne source).
Clé unique `(source, jour, metrique, dimension)` ; un ré-import met à jour la ligne
(idempotent).

### 4.7 `store_correspondances`

Ce que l'écran appelle « Installations », « Désinstallations », « Visites de la fiche »… est une
**famille** : `famille`, `source`, `metrique` (nom natif), `note`. Elle est remplie en Phase D
**d'après les vrais fichiers**, jamais devinée ici. Une famille sans correspondance n'a pas de
case.

### 4.8 `store_synchronisations`

Journal **immuable** des passages : `id`, `source`, `demarree_le`, `terminee_le`, `statut`
(`en_cours`, `reussie`, `partielle`, `echec`), `code_erreur` (code seulement, jamais une clé ni une
réponse brute), `lignes`, `dernier_jour_couvert`, `prochain_essai_le`.

### 4.9 `ai_alertes_regles` et `ai_alertes`

Règles : `code`, `mesure`, `plateforme`, `comparaison` (`baisse_pct`, `hausse_pct`, `sous`,
`au_dessus`), `seuil`, `fenetre_jours`, `active` (**faux à la naissance**, D14), `modifiee_le`,
`modifiee_par`. Alertes : `regle`, `levee_le`, `valeur`, `reference`, `vue_le`. Une alerte ne
s'affiche qu'au propriétaire, dans la vue : **aucun message** à un client ni à l'équipe.

### 4.10 `app_ignores_jour`

Un compteur par jour et par raison des événements ignorés (`plafond`, `illisible`, `inconnu`,
`anonyme`, `horloge`, `equipe`) : jamais l'événement lui-même. Lu par `ai_sante`, gardé 90 jours.

---

## 5. Catalogue des événements

Règles communes : `id` UUID v4 ; `survenu_le` UTC ; `installation_id` ; `plateforme` ;
`version_app`. Une propriété hors de la liste est **ignorée** (pas d'erreur : une ancienne
version ne doit pas tout perdre). Une valeur de propriété est un booléen ou un texte de la liste
fermée indiquée, jamais un texte libre.

| Événement | Quand | Propriétés permises | Anonyme permis (D5) | Activité significative |
|---|---|---|---|---|
| `app_opened` | premier plan (au plus 1 / 30 s) | `froid` (booléen) | **oui** | non |
| `session_started` | retour après > 30 min, ou démarrage à froid | — | **oui** | non |
| `registration_started` | écran d'inscription ouvert | `methode` : `email`, `google` | **oui** | non |
| `registration_completed` | inscription réussie | `methode` | non (le compte vient d'être créé : la session existe) | non |
| `login_completed` | connexion réussie | `methode` | non | non |
| `prealert_created` | réponse positive de `creer_prealerte` | `prealerte_id` (uuid) | non | **oui** |
| `tracking_viewed` | détail d'un colis ou écran de suivi | `ecran` : `colis`, `suivi` | non | **oui** |
| `invoice_viewed` | liste ou détail des factures | `ecran` : `liste`, `detail` | non | **oui** |
| `scanner_opened` | écran de scan | — | non | **oui** |
| `notification_opened` | toucher une notification | `type` : un `type` de `notification_regles` | non | non |

`invoice_viewed` et `scanner_opened` ne sont pas des décisions nouvelles : ce sont les deux
événements qu'il faut pour mesurer « consultation des factures » et « scanner », déjà nommés dans
la définition de l'activité significative (D3).

Pas d'événement client pour `order_created` ni `account_deleted` : ces faits se lisent dans la
base (§3.4).

Contrôles de l'attribution :
- `registration_completed` n'attribue l'inscription que si `auth.uid()` est un compte créé il y a
  moins de 24 heures ;
- `prealert_created` n'attribue la pré-alerte que si `prealerte_id` appartient à `auth.uid()`.

---

## 6. Ingestion : `enregistrer_evenements_app(p_lot jsonb)`

### 6.1 Contrat

Appelée par l'application (et par le site, plateforme `web`) avec un lot :

```json
{
  "installation_id": "uuid",
  "plateforme": "android",
  "version_app": "1.0.2",
  "evenements": [
    { "id": "uuid", "nom": "app_opened", "survenu_le": "2026-12-10T14:03:22Z",
      "proprietes": { "froid": true } }
  ]
}
```

Réponse : `{ "recus": 3, "ignores": 1, "doublons": 0 }`. Elle ne renvoie **aucune** donnée et ne
dit pas pourquoi un événement est ignoré, pour ne rien apprendre à un appelant malveillant.

### 6.2 Règles

- Ouverte à `authenticated` **et** à `anon` (D5). Sans session, seuls `app_opened`,
  `session_started` et `registration_started` sont acceptés ; les autres sont ignorés.
- L'identité vient du jeton (`auth.uid()`), jamais du lot. Un compte de l'équipe
  (`peut('clients.view')`) n'est **pas** mesuré : ses événements sont ignorés, pour ne pas
  mélanger l'équipe et les clients.
- Lot : 50 événements au plus, 32 Ko au plus ; au-delà, refus entier (`BATCH_TOO_LARGE`).
- `survenu_le` refusé s'il est plus de 10 minutes dans le futur ou plus de 7 jours dans le passé
  (file locale de l'application) : l'événement est ignoré.
- Limite par installation : **500 événements reçus sur 24 heures glissantes** (300 pour une
  installation sans compte) ; au-delà, ignorés et comptés par raison (`app_ignores_jour`).
  Protège le stockage gratuit (500 Mo) contre une boucle — un incident de ce genre a déjà eu
  lieu avec le jeton push (24–26/10/2026).
- **Plafond global des visiteurs** (ajouté le 10/12/2026, avant la Phase C) : sur 24 heures
  glissantes, au plus **2 000 nouvelles installations sans compte** et **10 000 événements sans
  compte** (environ 2 Mo) ; au-delà, le lot d'un visiteur est ignoré sans rien créer, compté
  `plafond_global`. Un client connecté n'est jamais concerné.
- `installation_id` déjà connu avec une autre plateforme : lot refusé
  (`INSTALLATION_PLATFORM_MISMATCH`).
- Aucune écriture dans `journal_audit` (ce n'est pas une action de gestion, et le volume le
  noierait).

### 6.3 Exposition

Comme elle est ouverte aux visiteurs, elle doit être ajoutée à la liste des fonctions attendues
de `outils/production/controle-securite.sql` (section 6) dans la même migration, sinon le contrôle
la signale.

---

## 7. Stores : `importer_metriques_store(p_source text, p_lignes jsonb, p_synchro jsonb)`

- Seul écrivain de `store_metriques_jour` et `store_synchronisations`. Ouverte à **personne**
  d'autre que l'identité d'import choisie en D6 :
  - D6 = Edge Function : `service_role` (clés dans les secrets Supabase) ;
  - D6 = GitHub Actions : un rôle de connexion dédié qui n'a **que** le droit d'exécuter cette
    fonction (ni lecture, ni `SUPABASE_DB_URL`).
  Le brouillon ne donne ce droit à personne : la ligne `grant` est commentée en attendant D6.
  (D6 décidée le 14/12/2026 : GitHub Actions ; le droit est donné par `supabase-import-stores.sql`, §20.)
- Une ligne : `{ "jour", "metrique", "dimension", "valeur", "rapport", "empreinte" }`. Une
  `valeur` non numérique, un jour futur ou une source inconnue fait ignorer la ligne et passer le
  passage en `partielle`.
- Réimporter les mêmes fichiers ne change rien (même empreinte) ; un fichier corrigé par le store
  met à jour la valeur.
- Rythme : **une fois par jour** (les rapports ne changent pas plus vite). En cas d'échec,
  `prochain_essai_le` dit quand réessayer.
- Google Play : rapports CSV mensuels cumulés (UTF-16) du bucket Cloud Storage du compte
  développeur, lus par un compte de service invité dans la Play Console. Apple : Analytics Reports
  API (« Installations and Deletions », « Discovery and Engagement », « App Sessions »), première
  demande de rapport faite avec un rôle Admin. Ni l'un ni l'autre n'est disponible tant que l'app
  n'est pas publique (Android) ou publiée (iOS) : **Phase D, après D6 et D7**.

---

## 8. Agrégation, conservation, effacement

- Tâche planifiée `goship-app-intelligence` (pg_cron), **toutes les 15 minutes** :
  `agreger_activite_app()` recalcule `app_activite_jour` pour **aujourd'hui et hier** (jours de
  Santo Domingo) à partir de `app_evenements`. Recalculer est idempotent.
- Une fois par nuit (même tâche, premier passage après 03:00 à Santo Domingo) : purge de
  `app_evenements` de plus de **90 jours**, de `app_activite_jour` et `app_attributions` de plus de
  **25 mois** (D8), puis évaluation des règles d'alerte actives.
- Les chiffres du jour sont donc **à 15 minutes près** pour l'activité ; les faits métier
  (inscriptions, commandes, pré-alertes) sont lus **directement** et sont à jour à chaque lecture.
- **Effacement avec le compte** : un déclencheur sur `clients` (quand `supprime_le` passe de vide
  à rempli) efface les événements bruts et les attributions du compte, et vide `client_id` dans
  `app_installations` et `app_activite_jour` (les lignes d'agrégat restent, sans personne
  derrière). `supprimer_mon_compte` n'est **pas** redéfinie.

---

## 9. Lecture : fonctions `ai_*`

Toutes : `security definer`, `set search_path = ''`, appellent d'abord `exiger_proprietaire()`,
ouvertes à `authenticated` seulement (le contrôle est dedans).

### 9.1 Le verrou

- `est_proprietaire()` : vrai si `auth.uid()` est dans `app_proprietaires`, si son compte n'est
  pas supprimé, **et** si `session_double_auth_ok()` (`supabase-double-auth.sql`) dit oui : jeton
  `aal = 'aal2'`, ou bien aucun appareil vérifié pour ce compte et double authentification non
  obligatoire (D1 révisée le 10/12/2026).
- `exiger_proprietaire()` : sinon, erreur `PERMISSION_DENIED` (forme habituelle
  `message = code`, `detail = phrase`, `hint = 'goship'`), avec une phrase qui ne dit pas si le
  compte est propriétaire (« Cette vue est réservée. »).
- Ce que cela refuse : visiteur, client, employé, gérant, **administrateur**, et le propriétaire
  lui-même sans son code s'il a vérifié un appareil (ou si la double authentification est
  obligatoire).
- Ce que cela accepte depuis la révision : un titulaire **sans appareil vérifié**, connecté par son
  mot de passe, tant que la double authentification n'est pas obligatoire. Le compte ne tient alors
  qu'à son mot de passe : il doit être long et propre à ce compte.
- Limite assumée (D1) : une personne qui a accès au **projet Supabase** (SQL Editor,
  `service_role`) contourne toute règle. « Propriétaire uniquement » suppose que le propriétaire
  soit seul membre de l'organisation Supabase.

### 9.2 Paramètres communs

`p_filtres jsonb` : `{ "du": "AAAA-MM-JJ", "au": "AAAA-MM-JJ", "plateforme": "toutes" }`
(`toutes`, `android`, `ios`, `web`, `inconnue`). Sans dates : les 30 derniers jours.
Au plus 400 jours (`PERIOD_TOO_LONG`).

### 9.3 Forme d'une mesure

```json
{ "valeur": 42, "precedente": 35, "variation": 0.2,
  "source": "goship", "mis_a_jour_le": "2026-12-10T14:05:00Z",
  "fiabilite": "temps_reel", "suivi": true }
```

- `source` : `goship` (tables métier), `app` (événements), `google_play`, `app_store`.
- `fiabilite` : `temps_reel` (lu à l'instant), `quart_heure` (agrégat de 15 min), `j1`, `j2`…
  (store, jours de retard du dernier jour couvert), `en_constitution`, `indisponible`.
- `suivi: false` quand la donnée n'existe pas (ex. : iOS tant que l'app n'est pas publiée) ; alors
  `valeur` est `null`.
- Un **taux** (conversion, rétention) calculé sur **moins de 5** comptes est masqué
  (`valeur: null`, `masque: true`) : on ne déduit rien d'un si petit groupe.

### 9.4 Les fonctions

| Fonction | Rend |
|---|---|
| `ai_synthese(f)` | les cartes de la vue d'ensemble : installations (store), actifs dans l'app, inactifs, inscriptions, commandes, pré-alertes, conversion inscription → commande, état des synchronisations |
| `ai_installations(f)` | familles d'installation des stores (§4.7) par jour et par plateforme ; « téléphones connus » (`appareils`) en mesure séparée, jamais appelée « installations » |
| `ai_activite(f)` | DAU, WAU, MAU, ont ouvert l'app, sessions, actifs, inactifs, jamais vus, rétention J1/J7/J30 par cohorte de première ouverture |
| `ai_store(f)` | métriques natives par source, dernier jour couvert, journal des synchronisations |
| `ai_inscriptions(f)` | inscriptions par jour et par plateforme, comptes incomplets, comptes supprimés |
| `ai_commandes(f)` | commandes par jour, clients ayant commandé / jamais commandé, premières commandes, délai inscription → 1re commande, récurrents — par plateforme d'inscription |
| `ai_prealertes(f)` | pré-alertes par jour et par plateforme, clients avec pré-alerte, pré-alertes devenues colis |
| `ai_funnel(f)` | partie **app** (par compte) : première ouverture → début d'inscription → inscription → 1re pré-alerte → 1re commande ; partie **store** (agrégats) à côté, **sans taux** entre les deux |
| `ai_sante()` | dernière agrégation, retard, volume des tables, nombre d'événements ignorés par raison, synchronisations |
| `ai_alertes()` | alertes levées non vues |
| `regler_alerte_ai(code, champs, motif)` | change une règle (propriétaire, journalisé `ai_alerte.reglage`) |
| `marquer_alertes_ai_vues(ids)` | marque des alertes vues |

Aucune fonction ne rend une liste nominative de clients : seulement des agrégats.

---

## 10. Interface (Phase F, rappel)

- Onglet « App Intelligence » de `admin.html`, groupe Gestion, visible **seulement** si
  `ai_est_proprietaire()` (petite fonction qui répond oui ou non, sans erreur) répond oui :
  attribut `data-proprietaire`, simple masquage. Le menu ne montre rien aux autres.
- Rubriques : Vue d'ensemble, Installations, Activité, Stores, Inscriptions, Commandes,
  Pré-alertes, Funnel, Santé. Sélecteur de plateforme (Consolidé, Android, iOS, Web) et de
  période.
- Chaque carte : valeur, variation, petit graphique (graphiques SVG d'`admin.js`), **source**,
  **mise à jour**, **fiabilité**. Rafraîchissement toutes les **60 secondes** pendant que l'onglet
  est ouvert ; aucune connexion permanente (pas de Realtime).
- Mode démo : refuse tout et le dit, comme la comptabilité (aucun chiffre inventé).
- Textes : lignes dans `outils/traductions/tableau.txt` avec leurs trois traductions, puis
  `traduire.py`. Thème sombre : une ligne sombre pour chaque nouvelle règle claire de
  `tableau.css`.

---

## 11. Place dans le dépôt (phases suivantes)

| Fichier | Phase | Changement |
|---|---|---|
| `outils/supabase-app-intelligence.sql` | E | le brouillon, **sans** sa garde, avec la garde habituelle « base incomplète » |
| `outils/migrations.txt` | E | une ligne, après `supabase-courriels-bloques.sql`, avant les candidates (D11 corrigée) |
| `outils/production/controle-securite.sql` | E | `enregistrer_evenements_app` dans les fonctions attendues (section 6) |
| `outils/essais-services/essai-app-intelligence.py` | E | banc (refus par rôle, dédoublonnage, limites, effacement, agrégation) |
| `assets/js/api.js` | F | `API.admin.appIntelligence` (lecture `ai_*`) des deux côtés, la copie démo refusant (§16) |
| `assets/js/app-intelligence.js`, `assets/css/tableau.css`, `outils/generateur/pages/admin.html` | F | l'onglet |
| `outils/traductions/tableau.txt` et `*.json` | F | les textes |
| `assets/js/compte.js` | C | événements `web` (inscription, pré-alerte) |
| dépôt `goship-express-app` : `lib/analytics.js` et appels | C | file locale, lots, événements du §5 |
| `confidentialite.html` et ses traductions, formulaires des stores | C | **avant** toute collecte (D9) |

Aucun fichier existant de `outils/*.sql` n'est redéfini par ce module. Il dépend seulement de
`supabase.sql` (`clients`, `colis`, `prealertes`, `appareils`, `erreur_metier`, `peut`),
`supabase-analytics.sql` (`jour_sd`), `supabase-corrections.sql` (`auditer`, `journal_audit.motif`)
et `supabase-double-auth.sql` (rien d'autre que le jeton `aal`).

---

## 12. Risques et points à vérifier en Phase E

| Risque | Réponse prévue |
|---|---|
| Stockage gratuit (500 Mo) | limites par installation (§6.2), purge à 90 jours, `ai_sante` montre les volumes ; mesurer le volume réel avant la production |
| Appels anonymes abusifs (la clé publique est dans l'application) | 3 événements seulement, plafond par installation ; un plafond global quotidien des événements anonymes est à fixer en Phase E |
| Horloge de l'appareil fausse | bornes de `survenu_le` ; `recu_le` serveur conservé |
| Mauvaise lecture des chiffres (« actifs ») | libellé « actifs dans l'app », définition affichée sur la carte |
| Performance des lectures sur `colis` et `clients` | mesuré en Phase E (§15) : aucun index de plus n'est demandé à ce volume |
| Formats des rapports des stores | correspondances remplies d'après de vrais fichiers (Phase D), jamais devinées |
| Écart entre stores et tableau de bord d'Apple | connu ; la carte dit « d'après les rapports exportés » |
| Effacement d'un compte : deux lignes de `app_activite_jour` du même jour et de la même installation peuvent entrer en collision quand le compte est vidé | fusionnées avant la mise à jour (`effacer_traces_app`), éprouvé en Phase E |

---

## 13. Ce que la Phase B n'a pas fait

- Aucun SQL exécuté, aucune base touchée (même jetable), aucun test, aucune vérification de
  syntaxe du brouillon par un outil : le brouillon n'est relu qu'à l'œil.
- Aucun changement à l'application mobile, au site, au tableau de bord ou à la production.
- Aucune action chez Google, Apple, Expo ou Supabase.

## 14. Passage à la phase suivante

Critère de la Phase B : **cette conception approuvée par écrit** — fait le 10/12/2026, sans
correction.

Chaque phase suivante demande sa propre autorisation écrite, avec son périmètre et son
environnement. Les plus proches :

- **Phase C (suivi dans l'application et le site)** : demande D9 et D10 ; ne publie rien sans une
  autorisation distincte.
- **Phase E (base et synchronisation)** : demande une base jetable autorisée ; la production
  demande en plus D12 et une autorisation nommée (action, cible, fenêtre).
- **Phase D (stores)** : demande D6, D7 et des applications publiques.

---

## 15. Phase E — base jetable (10/12/2026)

Autorisation écrite du propriétaire, 10/12/2026 : « j'autorise la Phase E sur une base jetable ».
Périmètre : créer la migration et son banc, les intégrer à la chaîne, les éprouver sur un PostgreSQL
local jetable (pgserver, dans le conteneur de travail). **Hors périmètre** : le projet Supabase
d'essai, la préproduction, la production, tout fournisseur (Google, Apple, Expo), l'application
mobile, le site et le tableau de bord.

### 15.1 Ce qui a été fait

| Fichier | Changement |
|---|---|
| `outils/supabase-app-intelligence.sql` | le brouillon devenu migration : garde « base incomplète » (fonctions de `supabase-courriels-bloques.sql` et des fichiers dont il dépend), tâche `goship-app-intelligence` si pg_cron est là, contrôle final |
| `outils/migrations.txt` | une ligne, à la place de la D11 corrigée |
| `outils/production/controle-securite.sql` | `enregistrer_evenements_app` ouverte aux visiteurs (attendue) ; `ai_est_proprietaire` ouverte aux comptes connectés (attendue : ne dit que si l'appelant est titulaire) ; `exiger_proprietaire(` reconnu comme contrôle de l'appelant ; témoin n° 50, candidates renumérotées 51 à 62 ; colonne « objet » en `text` (elle était coupée à 63 octets, défaut antérieur révélé par la liste qui s'allonge) |
| `outils/production/sonder.sh`, `outils/essais-supabase-reel/verifier.py`, `essai-production.py` | les mêmes listes attendues |
| `outils/essais-services/essai-app-intelligence.py`, `essais.yml`, `LISEZ-MOI.md` | le banc et sa place dans la CI |
| `essai-communication-center.py`, `outils/migrations-candidates/README.md` | le banc du Centre attend 50 fichiers officiels au lieu de 49 (même usage qu'à l'arrivée de `supabase-courriels-bloques.sql`) ; **aucune candidate ni leur garde n'est modifiée** |
| `README.md`, `CLAUDE.md`, `docs/production/database.md` | la liste de la chaîne et le statut (non exécutée) |

### 15.2 Corrections par rapport au brouillon approuvé

1. Premier lot d'une installation : insertion `on conflict do nothing` **avant** le verrou, pour que
   deux premiers lots simultanés ne se gênent pas.
2. `ai_prealertes` : un événement sans `prealerte_id` n'est plus lu comme une pré-alerte disparue.
3. `ai_activite` : rétention réécrite (indicateurs j1, j7, j30 par installation).
4. `effacer_traces_app` : la ligne du compte est **fusionnée** dans la ligne anonyme du même jour et
   de la même installation (sinon, collision sur l'index unique et échec de `supprimer_mon_compte`).
5. **Équipe jamais mesurée** : le brouillon testait `peut('clients.view')`, qui répond non à un membre
   de l'équipe connecté sans son code (session `aal1`) quand il a un appareil vérifié ; ses gestes
   auraient été comptés comme ceux d'un client. On lit désormais la liste de permissions de son rôle.
6. **Une période passée garde ses chiffres** : « actifs, inactifs, jamais vus » lisaient aussi
   l'activité postérieure à la fin de la période et comptaient des clients inscrits après elle.

Les corrections 5 et 6 sont protégées par le banc : remis dans leur ancienne forme, le banc échoue
(3 vérifications, puis 1 pour la seule clause des clients).

### 15.3 Essais (base jetable, 10/12/2026)

| Banc | Résultat |
|---|---|
| `essai-app-intelligence.py` (nouveau) | 124 / 124 |
| `essai-production.py` | 85 / 86 — le seul écart : `rclone` absent du conteneur de travail (la CI l'installe) |
| `essai-mobile.py` (avec PostgREST 12.2.3, celui de la CI ; section Z : `sonder.sh`) | 139 / 139 |
| `essai-notifications.py` | 87 / 87 |
| `essai-double-auth.py` | 45 / 45 |
| `essai-courriels-bloques.py` | 43 / 43 |
| `essai-communication-center.py` | 770 / 770 |
| `essai-communication-non-regression.py` | réussi (programmes 374 / 374, accusés, suivi des e-mails) |
| `essai-communication-concurrence.py` | 27 / 27 |
| `essai-communication-complements.py` | 55 / 55 |

Mesure du volume (critère de la Phase E), sur 100 000 événements bruts et 2 000 installations :
**environ 215 octets par événement, index compris** (21,5 Mo), soit environ 4,3 Mo par mois à
20 000 événements par mois et 19 Mo au plus pour 90 jours à 1 000 événements par jour, sur les
500 Mo de l'offre gratuite. Agrégation de 31 jours : **0,3 à 0,6 s** ; synthèse lue en **0,07 s**.
C'est une base locale : la mesure sur Supabase reste à faire avant la production.

### 15.4 Ce qui reste fermé

- Aucune exécution en préproduction ni en production : il faut D12 et une autorisation écrite
  nommée (action, cible, fenêtre), plus une sauvegarde à la demande comme pour les autres migrations.
- `importer_metriques_store` n'est ouverte à **aucun** rôle : D6 (Edge Function ou GitHub Actions)
  n'est pas tranchée. Aucune clé Google ou Apple n'est demandée.
- Les seuils des alertes (D14) : les six règles sont éteintes et sans seuil.
- ~~Un plafond global quotidien des événements anonymes (§12) n'est pas posé.~~ **Posé le
  10/12/2026** (§6.2) : 2 000 nouvelles installations et 10 000 événements sans compte par 24 h.
- Décisions encore ouvertes : D6, D7, D9, D10, D12, D14. Phases C, D, G, H, I : non autorisées
  (la Phase F l'a été ensuite, §16).

---

## 16. Phase F — l'onglet du tableau de bord (10/12/2026)

Autorisation écrite du propriétaire, 10/12/2026 (« je vous donne l'autorisation de continuer », puis
le choix « Phase F : l'onglet ») : construire l'onglet « App Intelligence » réservé au propriétaire,
l'éprouver sur base jetable et en mode démo seulement, commit et push sur la branche de la pull
request. **Hors périmètre** : toute base réelle (essai Supabase, préproduction, production), la
fusion, le déploiement, l'application mobile, les fournisseurs.

### 16.1 Ce qui a été fait

| Fichier | Changement |
|---|---|
| `assets/js/api.js` | `API.admin.appIntelligence` dans les deux implémentations (table `AI_FONCTIONS` → fonctions `ai_*`, `marquer_alertes_ai_vues`, `ai_est_proprietaire`) ; la copie démo refuse toute lecture (`DEMO_APP_INTELLIGENCE`) et répond « pas titulaire » |
| `assets/js/admin.js` | `verifierProprietaire()` à l'ouverture : retire `data-interdit` des éléments `[data-proprietaire]` si `ai_est_proprietaire()` répond oui ; titre de la vue |
| `outils/generateur/pages/admin.html`, `admin.html` | bouton du menu (groupe Gestion) et vue `data-vue="app-intelligence"`, tous deux `data-proprietaire data-interdit` d'office ; filtres plateforme et période, neuf rubriques |
| `assets/js/app-intelligence.js` (nouveau) | l'onglet : cartes (valeur, variation, source, mise à jour, fiabilité, petit graphique SVG), tableaux, funnel, santé, alertes ; relecture toutes les 60 s seulement onglet visible et page au premier plan |
| `assets/css/tableau.css` | classes `gs-ai__*`, et leur contrepartie sombre |
| `outils/traductions/tableau.txt`, `en.json`, `es.json`, `ht.json`, `assets/js/tableau-textes.js` | 153 textes, dont les phrases que les lectures `ai_*` renvoient (`note*`, `raison`) |
| `outils/essais-services/essai-app-intelligence.py` | section J : lit chaque réponse comme le fait l'onglet, vérifie les clés lues et les formes, écrit ces réponses pour le banc du navigateur |
| `outils/essais-services/essai-app-intelligence-navigateur.mjs` (nouveau) | l'onglet dans Chromium, nourri des réponses **réelles** de la base jetable |

### 16.2 Ce que l'onglet ne fait pas

- **Il ne décide d'aucun accès** : le masquage n'est qu'un confort ; la base refuse d'elle-même tout
  compte qui n'est pas titulaire, ou titulaire sans son code alors qu'il en faut un (§9.1). Un refus s'affiche comme tel.
- **Aucun calcul** : chaque chiffre, variation et taux vient de la base ; un taux masqué (moins de
  5 comptes) reste « Masqué », une donnée non suivie dit « Non suivi » et sa raison, jamais un zéro.
  Les barres du funnel n'ont qu'une largeur visuelle.
- **Une seule écriture** : « Marquer comme vues » (`marquer_alertes_ai_vues`). Les règles des alertes
  et leurs seuils (D14) se lisent, ne se modifient pas ; l'import des stores (D6) n'a pas de bouton.
- Le mode démo n'invente rien : l'onglet y reste caché, et ses lectures y refusent.
- Les graphiques sont dessinés par `app-intelligence.js` (SVG, une barre par jour, titre par barre) :
  `admin.js` n'en exposait pas qu'un autre fichier puisse reprendre (§10 corrigé).

### 16.3 Essais (base jetable et mode démo, 10/12/2026)

| Banc | Résultat |
|---|---|
| `essai-app-intelligence.py` (section J ajoutée) | 128 / 128 (134 / 134 avec le plafond global, §17) |
| `essai-app-intelligence-navigateur.mjs` (nouveau : démo, propriétaire, filtres, rubriques, relecture 60 s, taux masqué, « Inconnue », refus, anglais, sombre, téléphone 390 px) | 40 / 40, aucune erreur JavaScript, aucune requête vers Supabase |
| bancs démo de la CI (`essai-demo`, `-scanner`, `-finances`, `-permissions`, `-tableau`, `-analytics`, `-rapports`, `-frais`, `-corrections`, `-programmes`, `-identite`, `-prealertes`, `-compta-tarifs`, `-balance-devise`) | tous réussis |

### 16.4 Ce qui reste fermé

La préparation de D9 (texte de la politique en quatre langues, réponses des formulaires des stores,
décisions D9-a à D9-e) est un brouillon : [`D9-CONFIDENTIALITE.md`](D9-CONFIDENTIALITE.md). Le
propriétaire a répondu oui à D9-a (interrupteur « Mesure de l'usage » dans l'application et « Mon
compte »), D9-b (site : rien n'est envoyé sous « Global Privacy Control » ou « Ne pas me suivre »),
D9-c (événements avant connexion mentionnés) et D9-d (jamais pour la publicité ni les offres), le
10/12/2026 ; D9-a et D9-b deviennent des exigences de la Phase C.
Aucune page n'est modifiée. Rien ne change au §15.4 : aucune exécution hors base jetable, D6, D7, D9, D10, D12, D14 ouvertes,
Phases C, D, G, H, I non autorisées. L'onglet n'affichera de chiffres réels qu'après la migration en
production (D12, autorisation nommée) et un titulaire inscrit dans `app_proprietaires`.

---

## 17. Vers la production : décisions du 10/12/2026

Autorisation écrite du propriétaire, 10/12/2026 : « je vous donne l'autorisation de continuer et
poursuivre les autres étapes jusqu'en production et publication sur le site », puis ses réponses :

| Décision | Réponse du propriétaire |
|---|---|
| D12 — préproduction | **Exception écrite** : pour ce seul module, la migration passe en production **sans préproduction**, après une sauvegarde du jour **restaurée avec succès** (`sauvegarde.yml`, les deux jobs verts). L'exception ne vaut pour aucune autre migration : `docs/production/deployment.md` § 1 (« jamais directement en production ») reste la règle. |
| D10 — publication dans l'application | **Nouvelle version store** (Google Play, App Store), soumise après la mise à jour des formulaires de confidentialité des deux stores. |
| D9-e — relecture juridique | **Non** : le propriétaire approuve le texte de [`D9-CONFIDENTIALITE.md`](D9-CONFIDENTIALITE.md) §4 tel qu'il est ; le créole est relu par un locuteur natif. |
| Exécutant de la migration | **Le propriétaire**, à la main (SQL Editor), en suivant [`PRODUCTION.md`](PRODUCTION.md). Claude n'a aucun accès à la base de production et n'en demande pas. |

Ce que cette autorisation **ne** couvre pas, et qui reste à demander ou à faire par le propriétaire
lui-même :

- l'exécution SQL en production (une personne, à la main, dans une fenêtre qu'elle choisit) ;
- les formulaires de Google Play Console et d'App Store Connect, la construction et la soumission de
  la nouvelle version de l'application (comptes du propriétaire) ;
- l'inscription d'un titulaire dans `app_proprietaires` (SQL Editor, journalisée) ;
- les décisions encore ouvertes : D6, D7, D14 ; Phases D, G, H, I non autorisées.

Ordre de mise en ligne (`docs/production/deployment.md` : base → site → mobile) :

1. **Base** : la migration, par le propriétaire, avec `PRODUCTION.md`. Elle ne collecte rien seule :
   aucune page ni aucune application n'envoie encore d'événement.
2. **Site** : fusion de la pull request, **interrupteur `mesureUsage` éteint** — l'onglet du
   propriétaire apparaît, rien n'est mesuré, la politique de confidentialité ne change pas.
3. **Application** : nouvelle version soumise après la mise à jour des formulaires des stores.
4. **Le jour où la nouvelle version est publiée** : `mesureUsage` allumé dans `config.js`, puis
   `build.py` et `traduire.py` : la section « Mesure de l'usage » de la politique et l'envoi depuis
   « Mon compte » démarrent ensemble.

---

## 18. Phase C — le site (10/12/2026)

Fait sous l'autorisation du §17, **interrupteur éteint** : rien n'est mesuré tant que `mesureUsage`
n'est pas `true` dans `config.js` (étape 4 du §17).

- `assets/js/usage.js` (`window.GoshipUsage`), chargé par « Mon compte », la connexion, l'inscription
  et le nouveau mot de passe (avant `compte.js`). Il n'envoie rien si `mesureUsage` n'est pas `true`,
  si la page n'est pas servie par `siteUrl`, si le navigateur active « Global Privacy Control » ou
  « Ne pas me suivre » (D9-b), ou si le client a éteint l'interrupteur (D9-a).
- Événements du site (plateforme `web`, version vide) : `registration_started` (écran
  d'inscription, sans compte), `registration_completed` et `login_completed` (`email` ; `google`
  au retour de Google, d'après la page d'où le client est parti), `session_started` et `app_opened`
  (« Mon compte » ouvert ou revenu au premier plan ; mêmes règles de 30 min et 30 s que
  l'application ; l'inscription et la connexion ne prolongent pas la session), `tracking_viewed`
  (`colis` : le parcours d'un colis ouvert ; `suivi` : ce qu'en dit le transporteur, pour un achat
  annoncé), `invoice_viewed` (`liste` : la liste à l'écran ; `detail` : une facture imprimée),
  `prealert_created` (l'identifiant rendu par `creer_prealerte` / `annoncer_achat`). Un même écran
  n'est compté qu'une fois par page. L'équipe n'est pas notée à la connexion (la base l'ignore de
  toute façon).
- File d'attente dans le navigateur (`gse-usage-file`, 50 événements et 7 jours au plus), envoyée
  par lots 2 s après le dernier événement et au chargement de chaque page : un événement noté juste
  avant un changement de page part depuis la suivante, avec sa session. Vidée à la déconnexion (pour
  ne pas partir avec le compte suivant) et quand le client éteint l'interrupteur. Numéro
  d'installation : UUID v4 tiré par le navigateur (`gse-usage-installation`).
- Une inscription confirmée par e-mail (pas de session à l'inscription) n'a pas d'événement
  `registration_completed` : elle reste « Inconnue » (§3.2).
- L'interrupteur « Mesure de l'usage » (panneau `data-panneau-usage` de « Mon compte ») n'est montré
  que si le site mesure vraiment ; il est bloqué, avec la raison, quand le navigateur demande à ne
  pas être suivi.
- `API.envoyerUsage(lot)` → `enregistrer_evenements_app` ; la copie démo ne garde rien, le mode
  « off » refuse.
- Politique de confidentialité : `confidentialite_usage()` (ancre `#usage`) et la puce changée de
  `confidentialite_application()`, posées par `build.py` **seulement** si `mesureUsage` est `true`
  (`mesure_usage_active()`) ; textes de D9-CONFIDENTIALITE §4 dans les quatre langues, déjà dans
  `outils/traductions/*.json` (le créole reste à relire par un locuteur natif).
- Banc : `essai-usage-navigateur.mjs` (30 vérifications, contre la base jetable de
  `essai-mobile.py --serveur` : ce que la base a reçu, attributions comprises ; éteint, mauvaise
  adresse, interrupteur, « Ne pas me suivre », compte de l'équipe ; aucun appel à la production).

L'application mobile : §19.

---

## 19. Phase C — l'application mobile (10/12/2026)

Fait sous l'autorisation du §17, dans le dépôt `goship-express-app` (branche
`claude/serene-turing-yzmi11`, pull request en brouillon) ; rien n'est construit ni soumis.

- `lib/usage.js` (branchement : stockage, premier plan, envoi) et `lib/usage-regles.js` (les règles,
  sans import, éprouvées par `npm run essai`) ; `lib/api.js` → `enregistrer_evenements_app`.
- Mêmes événements et mêmes propriétés que le §5 ; le catalogue de l'application est comparé à
  `app_proprietes_permises` de la migration. Plateforme `android` ou `ios` ; la version navigateur
  de l'application ne mesure que sur la base d'essai (`web`), jamais en production.
- Numéro d'installation : UUID v4 dans le coffre-fort du téléphone (§3.3). File d'attente de
  50 événements et 7 jours au plus, envoyée 2 s après le dernier et au passage en arrière-plan.
  Un événement ne part qu'avec la session qui l'a noté (sinon il est jeté) ; file vidée à la
  déconnexion ; l'équipe n'est pas mesurée.
- Google : un compte créé il y a moins de 10 minutes donne `registration_completed`, sinon
  `login_completed` (plus juste que le site, qui se fie à la page de départ).
- Interrupteur **Compte > Mesure de l'usage** (D9-a), allumé d'office ; éteint, la file est vidée
  et plus rien ne part. `mesureUsage` dans `config.js` de l'application (`true`) coupe tout.
- Base sans la fonction : le premier envoi reçoit « fonction absente », la file est jetée, plus
  rien ne part jusqu'au prochain lancement, rien n'est montré au client.
- **Version 1.0.2** (D10) : `runtimeVersion` suit la version, si bien qu'aucune mise à jour à
  distance (EAS Update) ne porte la mesure aux téléphones en 1.0.1 ; elle n'arrive que par la
  nouvelle version des boutiques.
- Essais : `npm run essai` (160, dont 21 de la mesure), `essai-web.mjs` (161, inchangé sauf le
  numéro de version et les signaux d'usage écartés du compte des requêtes de données),
  `essai-usage-web.mjs` (27, ce que la base jetable a reçu : sans compte puis connecté,
  interrupteur, déconnexion, équipe, base sans la fonction, aucun contenu d'écran),
  `controle:production` (paquets Android et iOS : vraie base, aucun secret) — tous réussis le
  10/12/2026 contre la base de `essai-mobile.py --serveur` de cette branche.

Reste au propriétaire : la migration en production (`PRODUCTION.md`), les formulaires des deux
stores (`D9-CONFIDENTIALITE.md` §5), la construction et la soumission de la version 1.0.2, puis
`mesureUsage` du site allumé le jour de sa publication (§17, étape 4).

---

## 20. Phase D — les rapports de Google Play par GitHub Actions (14/12/2026)

Demande du propriétaire du 14/12/2026 : « oui GitHub Actions, prépare la Phase D ». **D6 est
décidée : GitHub Actions.** Autorisation reçue : préparer le code, éprouvé sur base jetable, **sans
rien changer en production** (branche `claude/serene-turing-yzmi11`, pull request en brouillon).
L'exécution en production est faite par le propriétaire, pas à pas : `PRODUCTION.md`, « Phase D ».

### 20.1 Ce qui a été fait

- **`outils/supabase-import-stores.sql`** (n° 52 de `outils/migrations.txt`, après `supabase-compta-tableau.sql`) : le rôle de base de
  données `goship_import_stores`, né **sans connexion** et sans mot de passe (le dépôt n'en contient
  aucun), `noinherit`, deux connexions au plus, 60 s par requête, `search_path` vide. Son **seul**
  droit : `execute` sur `importer_metriques_store` (security definer : c'est la fonction qui écrit).
  Ce qu'il aurait reçu par erreur lui est repris objet par objet (le SQL Editor n'est pas
  super-utilisateur et PostgreSQL refuse un `revoke` à qui n'a aucun droit sur l'objet). Aucune
  table, aucune donnée. Relancé, il réaffirme les interdictions sans refermer la connexion. Garde :
  « Base incomplète » sans la migration n° 50. Contrôle final :
  `rôle | connexion_ouverte | peut_importer | tables | fonctions_de_plus_qu_un_visiteur | pouvoirs`.
- **`outils/stores/google_play.py`** : télécharge les rapports **d'installations**
  (`stats/installs/installs_<paquet>_<aaaamm>[_<dimension>].csv`) du bucket de la Play Console avec
  un compte de service en lecture seule (`devstorage.read_only`), les lit (UTF-16), garde les **noms
  natifs** des colonnes (une ligne par jour, par dimension et par colonne), et les remet à la base
  par `importer_metriques_store`, connecté **seulement** avec `goship_import_stores` (toute autre
  identité : `MAUVAIS_ROLE`). Empreinte SHA-256 par valeur (fichier, jour, dimension, colonne,
  valeur) : un rejeu ne réécrit rien, une valeur corrigée par Google ne touche que sa ligne. Par
  défaut le fichier des totaux seul ; `--dimensions` en ajoute (pays, version…). Un échec est noté
  au journal (`code_erreur` seulement, jamais une adresse, une clé ou une réponse brute) et rend le
  workflow rouge. `--essai` lit sans rien écrire.
- **`.github/workflows/stores.yml`** : chaque jour à 11 h 37 UTC **si** la variable
  `SYNCHRO_STORES` vaut `oui` (éteint d'office), et à la main (« derniers » mois ou « tous »).
  Environnement `production` ; secrets `STORES_DB_URL` et `GOOGLE_PLAY_CLE`, variables
  `GOOGLE_PLAY_BUCKET`, `GOOGLE_PLAY_PAQUET`. Jamais `SUPABASE_DB_URL`. Adresse contrôlée par
  `verifier-adresse.sh` (Session pooler, 5432), actions épinglées, jeton GitHub en lecture seule,
  dépendances épinglées (`google-auth` 2.40.3, `requests` 2.32.4).
- **Surveillance et reprise** : `controle-securite.sql` dit le rôle (section 14 : INFO connexion
  fermée, OK ouverte, **ALERTE** au moindre droit de plus) ; `sonder.sh` le compte « sans témoin »
  (rien de visible avec la clé publique) ; `restaurer.sh` le recrée **sans connexion** avant le
  schéma public (un rôle n'est pas dans la sauvegarde, son droit si : sans cela, la restauration
  d'épreuve quotidienne serait tombée dès le premier passage en production).
- Rien au site ni à l'onglet : « Stores » montre déjà les lignes importées (§16).

### 20.2 Essais (base jetable, 14/12/2026)

`essai-import-stores.py` : **81 vérifications, 81 réussies**, deux passages de suite — place dans
la chaîne ; passage sous un compte `CREATEROLE` non super-utilisateur, comme `postgres` chez
Supabase ; le rôle ne lit ni n'écrit aucune table et n'appelle rien d'autre ; le script sur des
rapports UTF-16 construits d'après les colonnes documentées par Google ; la doublure de Cloud
Storage (pages, mois, refus) ; le workflow ; la section 14 ; une restauration dans une base qui n'a
jamais vu le rôle. `essai-app-intelligence.py` : 141/141. `essai-production.py` : 85/86 (seul
manque : `rclone`, absent de ce conteneur, présent en CI). **Aucune requête n'est sortie** : ni
Google, ni Supabase.

### 20.3 Ce qui reste à vérifier ou à décider

- Le Session pooler avec un rôle autre que `postgres` (`goship_import_stores.<ref>`) : prévu par
  Supabase, jamais éprouvé ici (la base jetable n'a pas de pooler). Premier passage à la main.
- La forme réelle des fichiers : les colonnes sont celles de l'aide de Google ; un en-tête
  différent donne `FORMAT_INCONNU` et rien n'est importé, plutôt qu'une ligne devinée.
- `store_correspondances` : remplie **après** le premier import, d'après les noms réellement lus,
  sur proposition de Claude et accord écrit du propriétaire (§4.7).
- App Store (Apple Analytics Reports API) : après la publication iOS (D7).
- Rapports d'avis, de plantages et d'acquisition de Google : non lus (pas demandés).

