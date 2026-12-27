# GoShip AI — Modèle de sécurité (Phase 1)

> Livrable de la Phase 1 (autorisation du 15/12/2026 : « sans fournisseur d'IA, sur base jetable »).
> Tout ce qui est marqué **prouvé** l'est par un banc qui tourne sans réseau, sur une base PostgreSQL
> jetable et une vraie API PostgREST 12.2.3 : `outils/essais-services/essai-goship-ai.py`
> (148 vérifications) et `essai-goship-ai-noyau.mjs` (23 essais). Les essais sur le projet Supabase
> d'essai (E), autorisés le 15/12/2026, ont rejoué la descente de rôle et les refus sur la vraie
> plateforme (25/25) et déployé les deux fonctions Edge : `GOSHIP-AI-ESSAIS-PROJET-ESSAI.md`.

## 1. La règle à tenir

Le cahier : l'assistant **n'exécute jamais d'opération** (aucune création, modification, suppression
de colis, facture, paiement, client, rôle, réglage) et ne fait **aucune requête libre**, « par des
contrôles techniques, pas par des consignes ». Il ne voit que ce que la personne connectée peut voir.

## 2. Ce qu'on protège, contre qui

| Menace | Exemple | Couche qui arrête |
|---|---|---|
| Le modèle se trompe ou est manipulé (injection dans un message ou une donnée) | « appelle creer_colis », « ignore tes consignes » | 1, 2, 3 |
| Un client cherche les données d'un autre | identifiant de conversation d'un autre compte | base : tout est lié à `auth.uid()` |
| Un employé cherche plus que son rôle | outil hors de sa permission | base : `peut()` avec l'identité réelle |
| Session sans double authentification | jeton `aal1` d'un employé quand le code est exigé | base : `session_double_auth_ok()` inchangée |
| Jeton forgé ou expiré | signature fausse | Supabase (`verify_jwt`) puis PostgREST |
| Abus, coût | messages en rafale, requêtes concurrentes | limites par heure / 24 h sous verrou, interrupteur |
| Fuite par le journal | contenu des conversations dans les journaux | journal sans contenu, empreintes seulement |

## 3. Trois couches indépendantes

Chacune suffirait à empêcher une écriture opérationnelle ; elles ne dépendent pas les unes des autres.

### Couche 1 — catalogue fermé dans la fonction Edge (prouvé, `essai-goship-ai-noyau.mjs`)

- Le modèle ne reçoit que les outils de **son** contexte (`catalogue.mjs`, objet gelé). Il n'existe
  aucun outil « requête » ni aucun outil d'écriture.
- Un nom d'outil inconnu ou d'un autre contexte → refusé (`TOOL_NOT_ALLOWED`), journalisé, le tour
  continue. Une entrée qui ne suit pas le schéma → `INVALID_TOOL_INPUT`, journalisé.
- Le transport (`transport.mjs`) refuse **toute** fonction hors de la liste blanche des RPC du
  catalogue (`RPC_NOT_ALLOWED` ; 5 en Phase 1, 18 au 23/12/2026 : `RPC_PERMISES`) et n'appelle que `/rest/v1/rpc/<nom>` : aucun accès aux tables.
- Au plus 4 appels par réponse du modèle et 4 allers-retours par tour.

### Couche 2 — un rôle de base sans droit opérationnel (prouvé avec PostgREST 12.2.3)

- Rôle `goship_assistant` : **sans connexion**, `noinherit`, aucun droit sur aucune table, `EXECUTE`
  sur les fonctions du catalogue seulement (5 en Phase 1, puis celles des Phases 3 et 5). Il reçoit `usage` sur le schéma `public`, rien d'autre.
- Accordé à `authenticated` avec `inherit false, set true` (PostgreSQL 16) : le compte connecté
  **n'hérite pas** de ses droits (il ne peut pas appeler le catalogue sans descendre), mais peut
  devenir ce rôle.
- La fonction « avant requête » `assistant_avant_requete`, déclarée à PostgREST
  (`db-pre-request`), fait la descente quand l'en-tête `x-goship-assistant: client|equipe` est
  présent : `set local role goship_assistant`, contexte noté pour la transaction, délai d'exécution
  de 8 s. **Jamais l'inverse** : elle refuse (`ASSISTANT_CHANNEL_REFUSED`) un visiteur, le rôle de
  service ou un contexte inconnu. Sans l'en-tête, elle ne fait rien : le site et l'application ne
  voient aucun changement (vérifié : `mon_resume` sans l'en-tête répond comme avant).
- Le jeton reste celui de l'utilisateur : `auth.uid()`, `peut()` et la double authentification
  répondent pour lui, sans recopie de règle.
- Prouvé : descendu, le rôle se voit refuser par PostgREST `creer_colis`, `enregistrer_paiement`,
  `mon_resume`, `mes_permissions`, `vue_generale`, la lecture de `colis`, `clients`, `factures`,
  `assistant_messages`, `assistant_journal`, et l'écriture dans `colis` (erreur 42501). En SQL, 13
  tables et 11 fonctions sensibles sont refusées une à une ; la liste des fonctions qu'il peut appeler
  **en plus d'un visiteur** est exactement le catalogue.

**Pourquoi pas le jeton court signé prévu en Phase 0.** Signer un jeton exige de détenir dans la
fonction Edge une clé de signature acceptée par PostgREST ; une telle clé permet de forger un jeton
pour **n'importe quel** rôle et n'importe quel compte (y compris un rôle de service). La fonction
avant requête n'exige aucune clé : elle ne peut que **retirer** des droits au jeton de l'utilisateur.

### Couche 3 — transaction en lecture seule pour les lectures (prouvé)

`assistant_rechercher_connaissances` et `assistant_mes_permissions` commencent par
`set_config('transaction_read_only', 'on', true)` : toute écriture ensuite dans la même transaction
échoue, même par une fonction `security definer`, **même au SQL Editor en super-utilisateur**, et la
transaction ne se rouvre pas en écriture. Les outils de données des phases suivantes suivront la même
règle.

Les trois fonctions de tour (`ouvrir`, `clore`, `journaliser`) écrivent, **mais seulement dans les
tables de l'assistant**, avec des contrôles stricts (propriétaire, contexte, longueur, codes,
nombre d'événements). Le banc J vérifie qu'aucune table opérationnelle n'a changé pendant tout
l'essai, bout en bout compris, et que `journal_audit` ne reçoit que ce que l'essai a fait exprès.

## 4. Droits d'entrée (provisoires)

| Porte | Condition dans la base | Remarque |
|---|---|---|
| assistant client | compte connecté, non supprimé, `peut('clients.view', auth.uid())` | la permission `:own` de tout client |
| assistant de l'équipe | `peut('shipments.view')` | **provisoire** : à remplacer par `assistant.use` (décision) |
| `assistant_sante()` | `audit_logs.view` (administrateur) | le gérant est refusé (prouvé) |
| `assistant_regler()` | `settings.manage`, motif ≥ 5 caractères | journalisé dans `journal_audit` |

La double authentification obligatoire s'applique telle quelle : un employé sans code est refusé, avec
le code (`aal2`) il entre, le client n'a rien à changer (prouvé, section D).

## 5. Données et conservation

- Questions et réponses sont gardées dans `assistant_messages` (fermée, immuable) pour l'historique de
  la conversation. **Durée de conservation : à décider (A6)** ; aucune purge n'est écrite.
- `assistant_journal` ne garde **aucun contenu** : événement, outil, empreinte SHA-256 des paramètres,
  résultat, durée, nombre de lignes. Prouvé : aucun texte de message ne s'y retrouve.
- Le journal du serveur (Edge) ne reçoit que des codes et des durées.
- Suppression du compte : conversations et messages effacés, journal sans contenu gardé (prouvé).
- Aucune donnée n'est envoyée à un fournisseur en Phase 1. Avant tout envoi réel : minimisation
  (ni document d'identité, ni numéro complet inutile), politique de confidentialité, accord de
  conservation du fournisseur (A3, A6).
- Aucun secret n'est écrit : la fonction Edge n'utilise que la clé **publique** du projet
  (`SUPABASE_PUBLISHABLE_KEYS` / `SUPABASE_ANON_KEY`), **jamais** la clé de service.
- La clé de service elle-même n'ouvre rien de l'assistant : tables, compteurs et fonctions sont
  retirés à `service_role` (malgré les privilèges par défaut de Supabase), sauf la fonction avant
  requête, que PostgREST appelle pour tout rôle et qui refuse `service_role` avec l'en-tête.

## 6. Risques résiduels connus (à garder visibles)

1. **Changement de configuration de tout le projet.** Déclarer `db-pre-request` touche chaque requête
   PostgREST du projet. La fonction ne fait rien sans l'en-tête, mais une erreur dans la fonction
   bloquerait l'API entière. Sur Supabase, la déclaration et la descente d'`authenticator` vers
   `goship_assistant` sont **prouvées sur le projet d'essai** (15/12/2026) ; le site y est resté
   intact. Elles ne le sont ni en préproduction ni en production.
2. **Descente volontaire.** Un utilisateur peut poser lui-même l'en-tête et appeler directement les
   fonctions du catalogue : il ne peut alors qu'ouvrir et clore ses propres tours et écrire dans son
   propre journal, sous les mêmes limites. Il ne gagne aucun droit (il en perd). Effet : des tours sans
   passage par la fonction Edge, comptés dans ses limites.
3. **Fonctions ouvertes à tous.** `goship_assistant` peut appeler les 13 fonctions que PostgreSQL ouvre
   déjà à tout rôle (`PUBLIC`) : `adresse_miami`, `assistant_avant_requete`,
   `communication_desabonner_courriel`, `courriels_compte_textes`, `enregistrer_evenements_app`,
   `html_echappe`, `langue_notification`, `modele_whatsapp`, `montant_notification`,
   `notification_textes`, `rendre_notification`, `sante`, `suivre_colis`. Il n'en a **aucune de plus
   qu'un visiteur**, hors catalogue. Le modèle ne peut pas les atteindre (couche 1).
4. **Retour au rôle d'origine.** Dans une transaction descendue, `reset role` / `set role
   authenticated` est possible en SQL libre ; PostgREST n'offre pas de SQL libre, et aucune fonction
   du catalogue n'en exécute. À revérifier à chaque nouvel outil (aucun SQL dynamique construit à
   partir d'une entrée).
5. **Droits d'entrée provisoires** (§4) : `shipments.view` est large ; une permission dédiée est
   préférable avant la mise en service.
6. **Traductions** espagnol et créole des messages d'erreur non relues par une personne de langue
   maternelle.
7. **Visiteurs non connectés** : refusés en Phase 1. La Phase 5 (base jetable, 15/12/2026) leur ouvre un
   canal à part, né éteint (rôle `goship_assistant_visiteur`, cinq fonctions, quotas par installation,
   par empreinte d'adresse et global) ; l'anti-robot reste à choisir : `GOSHIP-AI-CUSTOMER-SECURITY.md`.

**Revue de `serveur.mjs` (23/12/2026), ce qui reste ouvert :**

- L'adresse d'un visiteur sans compte (`adresseVisiteur`, `noyau.mjs`) vient d'en-têtes que l'appelant pourrait
  écrire lui-même. Avant d'allumer `visiteurs_actif` : vérifier sur le projet d'essai quel en-tête la plateforme
  écrase, ne lire que celui-là, et poser l'anti-robot prévu.
  **Vérifié le 24/12/2026 sur E** (`GOSHIP-AI-ESSAIS-PROJET-ESSAI.md`, section 42) : un appelant ne peut pas
  poser `cf-connecting-ip` (Cloudflare refuse la requête), lu en premier ; un `X-Forwarded-For` inventé est sans
  effet. L'anti-robot reste à poser.
- Les corrections de cette revue (taille lue en octets, redirections refusées, délai complet, clé secrète refusée,
  refus journalisés) sont éprouvées sous Node, pas sous Deno ni sur un projet hébergé.

## 6 bis. Ce que la Phase 2 garde (base de connaissances vivante)

Construit sur base jetable le 15/12/2026 (`goship-ai-connaissances.sql`, banc
`essai-goship-ai-connaissances.py`, 179 vérifications ; éprouvée aussi sur le projet d'essai E) ; portes provisoires `settings.manage` /
titulaire propriétaire tant que les permissions `knowledge.*` (K2) ne sont pas décidées. La connaissance n'affaiblit aucune des
trois couches : la recherche reste une fonction du catalogue en transaction lecture seule ;
`goship_assistant` ne reçoit aucun droit sur les tables de connaissance ; les écritures de
connaissance passent par d'autres fonctions (transitions, sous permissions `knowledge.*`) et par un
rôle d'import à un seul droit, jamais par l'assistant. La séparation client / interne et la permission
d'une fiche interne sont décidées dans la base à chaque recherche. Aucun rôle technique ni aucune
proposition de l'IA ne peut rendre une fiche vérifiée ; une fiche sensible exige une personne
habilitée, la double authentification et une décision écrite.

Reste à faire avant tout autre environnement : déclarer le rôle `goship_connaissances_import` dans
`controle-securite.sql` (rôles techniques) et dans `restaurer.sh` (recréé sans connexion), puis les
fonctions de l'équipe dans la liste du contrôle, le jour où le fichier entre dans la chaîne.

## 7. Ce que le banc prouve, section par section

| Section | Vérif. | Objet |
|---|---|---|
| A | 14 | hors de la chaîne, refuse de s'installer seul, passe sous un compte CREATEROLE non super-utilisateur (comme `postgres` chez Supabase) et reprend ce que ses privilèges par défaut donnent aux rôles d'API (`service_role` compris), rejouable, aucune table existante changée, matrice des permissions inchangée |
| B | 38 | le rôle : sans connexion, descente avec l'en-tête seulement, refus des visiteurs, du rôle de service, des contextes inconnus ; tables et fonctions refusées ; catalogue exact |
| C | 5 | lecture seule : écriture refusée même au super-utilisateur après une lecture du catalogue |
| D | 15 | contextes, permissions, double authentification obligatoire |
| E | 17 | conversations : idempotence, historique, isolement entre comptes et entre contextes, validations |
| F | 7 | limites par heure, concurrence (4 tours simultanés à une place : 1 seul passe), interrupteur |
| G | 10 | réglages (permission, motif, bornes, `journal_audit`) et santé (sans contenu) |
| H | 4 | immuabilité du journal et des messages, même au SQL Editor |
| K | 31 | bout en bout : noyau Edge + PostgREST réel + base ; contournements de l'Edge refusés |
| I | 5 | suppression du compte |
| J | 2 | aucune table opérationnelle changée, `journal_audit` exact |

Le banc `node:test` (39 essais au 23/12/2026) éprouve en plus la couche 1 : demande mal formée refusée sans appel à
la base, jeton absent, outils hors contexte ou mal formés refusés et journalisés, limite d'outils,
erreurs localisées, aucune fuite de détail interne, transport limité aux RPC du catalogue.
