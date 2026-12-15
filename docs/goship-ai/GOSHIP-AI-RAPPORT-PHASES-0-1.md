# GoShip AI — Rapport complet des Phases 0 et 1

> Rapport de synthèse rédigé le 15/12/2026 à la demande du propriétaire. Il résume ce qui a été fait,
> prouvé, décidé et laissé ouvert pendant la Phase 0 (audit) et la Phase 1 (noyau central), d'après
> les documents de `docs/goship-ai/`, les bancs d'essai et l'historique Git. Les détails restent dans
> les documents cités ; en cas d'écart, ces documents et le code font foi.

---

## Sommaire

1. Résumé pour la direction
2. Chronologie et autorisations
3. Phase 0 — audit de l'existant
4. Phase 1 — noyau central (base jetable)
5. Phase 1 — essais sur le projet Supabase d'essai
6. Durcissement : retrait de `service_role`
7. Preuves : ce que les bancs vérifient
8. Ce qui reste en place, et comment le retirer
9. Risques résiduels et constats ouverts
10. Décisions attendues avant la suite
11. Index des documents et des fichiers

---

## 1. Résumé pour la direction

- **Phase 0 (audit) : terminée et fusionnée** (PR 103). L'écosystème GoShip a été cartographié en
  lecture seule ; une architecture, une feuille de route en 8 phases et un registre de 26 risques ont
  été proposés. L'audit a trouvé un **blocage réel de la mise en ligne** (le cahier GoShip AI déposé à
  la racine du site faisait échouer `deploy.yml`) ; il a été corrigé par la même fusion.
- **Phase 1 (noyau central) : terminée et fusionnée** (PR 104). Les deux assistants (client et équipe)
  partagent un noyau commun, **sans fournisseur d'IA**. L'assistant ne peut **rien écrire** dans les
  données opérationnelles : trois couches de protection indépendantes l'en empêchent, et chacune est
  prouvée.
- **Essais sur le projet Supabase d'essai : faits et fusionnés** (PR 105). Sur la vraie plateforme,
  tout se comporte comme sur la base jetable : 25/25 vérifications de bout en bout, les deux fonctions
  Edge déployées répondent correctement, **aucune donnée opérationnelle n'a bougé, aucune requête
  sortante**.
- **Durcissement demandé : fait et fusionné** (PR 106). La clé de service de Supabase n'ouvre plus
  rien de l'assistant.
- **Rien n'a touché la préproduction ni la production. Aucun fournisseur d'IA n'a été contacté.**
- **Prochain verrou** : le choix du fournisseur d'IA (décision A3). Sans lui, l'assistant répond
  poliment « indisponible » dans la langue de l'utilisateur.

---

## 2. Chronologie et autorisations

Toutes les dates sont du 15/12/2026 (heure UTC).

| Étape | Autorisation écrite du propriétaire | Résultat |
|---|---|---|
| Phase 0 | « Lis GOSHIP-AI-MASTER-PROJECT.md … commence par la Phase 0 SEULEMENT » | 5 documents d'audit ; PR 103 |
| Question | « pourquoi aurai-je besoin d'un fournisseur d'IA ? » | réponse : le fournisseur fournit le modèle de langage qui comprend et rédige ; tout le reste (droits, données, règles) reste dans GoShip |
| Fusion Phase 0 | « oui, fusionne la PR 103 » | fusion `07b32de` ; mise en ligne débloquée |
| Phase 1 | « j'autorise la phase 1 sans fournisseur d'IA, sur base jetable » | noyau, SQL, deux fonctions Edge, bancs ; commit `7f54098` |
| Fusion Phase 1 | « oui, fusionne la PR 104 » | CI 54/54 verte ; fusion `3efac6e` |
| Essais E | « j'autorise les essais de la phase 1 sur le projet d'essai » | SQL installé, `db-pre-request` déclaré, deux fonctions Edge déployées ; rapport ; PR 105 |
| Fusion des essais | « oui, fusionne la PR 105 » | CI 54/54 verte ; fusion `76a0b67` |
| Durcissement | « retire l'accès de service_role aux objets de l'assistant » | SQL, banc, projet d'essai ; PR 106 |
| Fusion du durcissement | « oui, fusionne la PR 106 » | CI 54/54 verte ; fusion `3800185` |

Chaque étape a eu sa propre autorisation, conformément à `AGENTS.md` : l'autorisation d'une étape ne
vaut pas pour la suivante.

---

## 3. Phase 0 — audit de l'existant

### 3.1 Méthode

Audit **en lecture seule** : code du site, du tableau de bord, du bureau, des migrations ; dépôt de
l'application mobile cloné en lecture seule ; journaux des workflows GitHub. **Aucune connexion** à
Supabase, aucun SQL, aucun banc lancé. Non vérifié faute d'autorisation : contenu réel des tables,
offre et quotas Supabase, extensions, réglages Auth, coffre Vault, fournisseurs.

### 3.2 Constat bloquant

Le cahier `GOSHIP-AI-MASTER-PROJECT.md` avait été déposé **à la racine** de `main`. La garde de
`deploy.yml` refuse tout `.md` publié : la mise en ligne était en échec (run `49479987248`), et toute
fusion suivante aurait échoué aussi. Le site en ligne n'a subi aucun dommage (la garde a joué son
rôle). **Correction** : le cahier a été déplacé dans `docs/goship-ai/` (exclu de la publication) et
fusionné avec la PR 103.

### 3.3 Ce que l'audit a établi

- **Architecture** : site statique sans build (Hostinger + GitHub Pages), tableau de bord
  `admin.html`, coquille de bureau Electron, application mobile Expo ; **tout le « backend » est
  Supabase** (PostgreSQL, PostgREST, Auth) ; aucun serveur d'application.
- **Modules** : correspondance faite entre les 13 modules du cahier et le code (colis, suivi,
  pré-alertes, facturation, comptabilité, notifications, analytics, rapports, rôles…). **Absent** :
  aucun système de dossiers de support (tickets) ; le contact humain passe par WhatsApp (`wa.me`) et
  l'e-mail.
- **Droits** : quatre rôles (`client`, `employe`, `gerant`, `admin`) qui ne servent qu'à lire une liste
  de permissions ; `peut()` décide dans la base d'après `auth.uid()` ; double authentification pour
  l'équipe. **Conséquence** : l'assistant doit interroger la base **avec l'identité de l'utilisateur**,
  jamais avec une clé de service, pour hériter de ces contrôles.
- **Matière réutilisable** : lectures existantes (`mon_resume`, `mes_factures`, `vue_generale`,
  `tarifs()`…), moteur de notifications, traductions approuvées, journal d'audit, outillage de
  contrôle (`controle-securite.sql`, `essais.yml`).
- **Manquant** : orchestration, fournisseur d'IA et sa clé, base de connaissances gouvernée, dossiers
  de support, stockage des conversations, préproduction, permissions `assistant.*`.

### 3.4 Architecture proposée

- **Fonctions Edge Supabase** pour l'orchestration (pas de nouveau serveur).
- **Deux assistants, deux contextes** : client (son compte seulement) et équipe (selon ses
  permissions).
- **Lecture seule par trois couches indépendantes** : catalogue fermé d'outils dans le code, rôle de
  base sans droit d'écriture, transaction forcée en lecture seule.
- **Base de connaissances gouvernée** (fiches vérifiées, datées, sourcées), escalade vers un humain,
  quatre langues (fr, en, es, ht), quotas et plafond de dépense.
- **Coût estimé** (à mesurer) : environ 0,03 $ par message avec Claude Opus 5.5, soit ~30 $ pour 1 000
  messages par mois ; un modèle moins cher pourra convenir pour l'assistant client, choisi sur un jeu
  d'essais mesuré.

### 3.5 Feuille de route et risques

- **8 phases** : 1 noyau, 2 connaissances, 3 lectures en temps réel, 4 assistant interne et formation,
  5 assistant client, 6 synchronisation continue, 7 support humain et alertes, 8 recette et
  préparation.
- **Préalables A1 à A6** : débloquer la mise en ligne (fait), réparer la copie externe des sauvegardes,
  choisir le fournisseur d'IA, relever l'offre Supabase, autoriser le projet d'essai (fait), décider
  la conservation des conversations.
- **Registre de 26 risques** (R01 à R36) : sécurité et données, exactitude (prix inventés ou périmés,
  fiches contradictoires), exploitation (quotas, coût, dépendance au fournisseur). Les quatre risques
  ouverts dès l'audit : mise en ligne bloquée (**résolu**), sauvegardes externes en échec, absence de
  préproduction, clés de production dans `config.js`.

### 3.6 Livrables (PR 103, 6 fichiers, 1 751 lignes)

`GOSHIP-AI-PHASE-0-AUDIT.md`, `GOSHIP-AI-ARCHITECTURE-ASSESSMENT.md`,
`GOSHIP-AI-IMPLEMENTATION-ROADMAP.md`, `GOSHIP-AI-RISK-REGISTER.md`, `README.md`, et le cahier
`GOSHIP-AI-MASTER-PROJECT.md` déplacé.

---

## 4. Phase 1 — noyau central (base jetable)

### 4.1 Périmètre autorisé

« Sans fournisseur d'IA, sur base jetable. » Donc : code, base PostgreSQL jetable locale, CI ; aucun
projet Supabase, aucune clé, aucun appel sortant.

### 4.2 Ce qui a été construit

```text
Navigateur / application  ──POST + jeton de session──▶  Fonction Edge assistant-client
                                                         ou assistant-equipe (Deno)
                                                                │  noyau commun (_shared/*.mjs)
                                                                │  catalogue fermé (couche 1)
                                                                ▼
                         PostgREST  + en-tête x-goship-assistant: client|equipe
                                                                │  fonction « avant requête »
                                                                ▼  descente vers goship_assistant (couche 2)
                         PostgreSQL : 5 fonctions du catalogue, lectures en lecture seule (couche 3)
```

- **Noyau commun** (`outils/goship-ai/supabase/functions/_shared/`) : lecture et validation de la
  demande, détection de la langue, ouverture du tour dans la base, recherche de fiches, boucle du
  modèle avec ses outils, journal, clôture. Indépendant de Deno et de Node (testé par `node --test`).
- **Interface de modèle neutre** (`modele.mjs`) : `modeleAbsent()` en service (répond
  `MODEL_UNAVAILABLE`), `modeleSimule()` dans les bancs. L'adaptateur du fournisseur sera écrit après
  la décision A3.
- **Deux fonctions Edge** de 8 lignes chacune, qui ne font que brancher le noyau avec leur contexte.
- **Catalogue de deux outils** : `rechercher_connaissances` (les deux contextes) et `mes_permissions`
  (équipe seulement), chacun avec un schéma strict. Aucun outil « requête » : aucun texte du modèle ne
  devient du SQL.
- **SQL** (`outils/goship-ai/sql/goship-ai-noyau.sql`, hors de `migrations.txt`) :
  - rôle `goship_assistant` sans connexion ni héritage, atteint seulement par la fonction
    « avant requête » de PostgREST et l'en-tête `x-goship-assistant` ;
  - 4 tables fermées (RLS sans règle) : `assistant_reglages`, `assistant_conversations`,
    `assistant_messages` (jamais modifiés), `assistant_journal` (**aucun contenu**, immuable) ;
  - 5 fonctions de catalogue : ouvrir et clore un tour, journaliser, chercher des fiches, lire ses
    permissions ;
  - santé (`audit_logs.view`) et réglages (`settings.manage`, motif, journal d'audit) pour l'équipe ;
  - effacement des conversations avec le compte (`supprimer_mon_compte` n'est pas redéfinie).
- **Limites** : par heure et par jour pour chaque contexte, longueur des messages, nombre
  d'allers-retours d'outils, interrupteur général ; idempotence par clé.
- **Droits d'entrée provisoires** : assistant client = tout compte qui voit son propre profil ;
  assistant de l'équipe = `shipments.view` (à remplacer par une permission `assistant.use`).
- **Langues** : fr, en, es, ht ; la réponse suit la langue choisie, puis celle du message, puis celle
  du profil. Les messages espagnols et créoles sont à faire relire.

### 4.3 Résultats

- Banc de la base (`essai-goship-ai.py`, base jetable + vraie API PostgREST 12.2.3) : **145/145**
  à la fusion, **148/148** après le durcissement.
- Banc du noyau (`essai-goship-ai-noyau.mjs`, `node --test`) : **23/23**.
- Ajoutés à la CI (`essais.yml`) ; CI de la PR 104 : **54/54**.
- Livrables (PR 104, 22 fichiers, 3 398 lignes) : SQL, noyau, fonctions Edge, bancs,
  `GOSHIP-AI-ARCHITECTURE.md`, `GOSHIP-AI-SECURITY-MODEL.md`, `GOSHIP-AI-API-SPECIFICATION.md`.

---

## 5. Phase 1 — essais sur le projet Supabase d'essai

Projet `goship-repetition-essai` (`omrtsyfmnswdpvlmvkmr`), nommé par la décision du CEO du 14/12/2026.
Détail complet : `GOSHIP-AI-ESSAIS-PROJET-ESSAI.md`.

| Étape | Résultat |
|---|---|
| Relevé en lecture seule | PostgreSQL 17.12 ; SQL exécuté en `postgres` (pas super-utilisateur) ; aucune clé de fournisseur dans le coffre |
| Installation du SQL | contrôle final `t\|f\|5\|0\|5\|0\|0` ; les 15 fonctions identiques au dépôt (empreintes comparées) |
| Déclaration de `db-pre-request` | active ; le site répond toujours normalement (200 sans l'en-tête) |
| Deux comptes synthétiques | un client (créole), un employé ; jetons réels |
| Bout en bout contre l'API hébergée | **25/25** : écritures et lectures hors catalogue refusées après la descente, jeton forgé refusé, client refusé sur l'assistant de l'équipe, contexte croisé refusé |
| Fonctions Edge déployées | client → 503 « indisponible » en créole ; employé sur l'assistant de l'équipe → 503 en français ; client sur l'assistant de l'équipe → 403 ; sans jeton → 401 ; GET → 405 ; champ inconnu → 400 |
| Contrôles finaux | seulement +2 comptes et leurs 3 lignes de journal d'audit ; colis, factures, paiements, notifications, comptabilité **inchangés** ; **0 requête sortante** |
| Nettoyage | mots de passe des comptes d'essai retirés, sessions fermées, connexion refusée |

---

## 6. Durcissement : retrait de `service_role`

**Constat des essais** : sur Supabase, les privilèges par défaut du schéma public donnaient au rôle de
service (`service_role`) les 4 tables et toutes les fonctions de l'assistant, et les compteurs
d'identifiants (séquences) aussi aux visiteurs et aux comptes connectés. Rien n'était exposé à un
utilisateur, mais le propriétaire a demandé le retrait.

**Correction** (PR 106, fusionnée) :
- tables, compteurs et fonctions de l'assistant retirés à `service_role` ;
- compteurs fermés à tous les rôles d'API ;
- seule la fonction « avant requête » reste ouverte à tous : PostgREST l'appelle avant **chaque**
  requête, et la retirer casserait les appels du rôle de service ; elle refuse ce rôle quand il se
  présente avec l'en-tête de l'assistant ;
- la garde du fichier vérifie que les trois rôles d'API existent.

**Preuve** : le banc reproduit désormais les privilèges par défaut de Supabase. Sur l'ancien fichier,
ses 3 nouvelles vérifications échouent (145/148, le constat est reproduit) ; sur le nouveau, 148/148.
Les mêmes retraits ont été appliqués sur le projet d'essai, vérifiés, et l'API répond toujours.

---

## 7. Preuves : ce que les bancs vérifient

| Section du banc | Vérif. | Ce qui est prouvé |
|---|---|---|
| A | 14 | hors de la chaîne officielle ; refuse de s'installer seul ; passe sous un compte comme `postgres` chez Supabase et reprend ce que ses privilèges par défaut donnent ; rejouable ; aucune table existante changée ; permissions de chaque rôle inchangées |
| B | 38 | le rôle : descente seulement avec l'en-tête ; visiteurs, rôle de service et contextes inconnus refusés ; tables et fonctions opérationnelles refusées ; catalogue exact |
| C | 5 | lecture seule : écriture refusée même au super-utilisateur après une lecture du catalogue |
| D | 15 | contextes, permissions, double authentification obligatoire |
| E | 17 | conversations : idempotence, historique, isolement entre comptes et entre contextes |
| F | 7 | limites, concurrence (4 tours simultanés pour une place : un seul passe), interrupteur |
| G | 10 | réglages et santé |
| H | 4 | immuabilité du journal et des messages, même au SQL Editor |
| I | 5 | suppression du compte |
| J | 2 | aucune donnée opérationnelle changée |
| K | 31 | bout en bout : noyau + vraie API PostgREST + base ; contournements refusés |
| **Total** | **148** | |

Plus 23 essais du noyau (couche 1 : demandes mal formées refusées sans appel à la base, outils hors
contexte refusés et journalisés, erreurs localisées, aucune fuite de détail interne, transport limité
aux 5 fonctions), et 25 vérifications sur le projet d'essai.

---

## 8. Ce qui reste en place, et comment le retirer

**Sur le projet d'essai** (périmètre autorisé) : le SQL de l'assistant, le réglage `db-pre-request`,
les deux fonctions Edge (qui répondent 503 sans fournisseur), deux comptes d'essai sans mot de passe,
quelques conversations d'essai.

**Retour arrière**, si vous le demandez :

```sql
alter role authenticator reset pgrst.db_pre_request;
notify pgrst, 'reload config';
```

puis supprimer `assistant-client` et `assistant-equipe` dans Supabase > Edge Functions. Sans le
réglage, l'en-tête de l'assistant n'a plus d'effet et ses objets restent inertes.

**En préproduction et en production : rien.**

---

## 9. Risques résiduels et constats ouverts

1. **Réglage de tout le projet** : `db-pre-request` s'applique à chaque requête PostgREST. Prouvé sans
   effet sur le site du projet d'essai ; une erreur dans cette fonction bloquerait l'API entière.
   **Non éprouvé en préproduction ni en production.**
2. **Descente volontaire** : un utilisateur peut poser lui-même l'en-tête ; il ne gagne aucun droit
   (il en perd) et reste soumis aux mêmes limites.
3. **Fonctions ouvertes à tous** : hors catalogue, le rôle de l'assistant peut appeler les quelques
   fonctions que PostgreSQL ouvre déjà à tout le monde (9 sur le projet d'essai, 13 sur la base
   jetable), toutes en lecture.
4. **Un employé est admis par l'assistant des clients** (sans aucune donnée de client en Phase 1) : à
   trancher en Phase 5.
5. **Droits d'entrée provisoires** : `shipments.view` pour l'assistant de l'équipe ; une permission
   `assistant.use` est préférable avant la mise en service.
6. **Traductions** espagnoles et créoles des messages à faire relire par un locuteur natif.
7. **Visiteurs non connectés** : refusés ; leur ouverture (Phase 5) demandera anti-robot, quotas par
   adresse et plafond de dépense.
8. **Hors GoShip AI, toujours ouverts** : copie externe des sauvegardes en échec (préalable A2),
   absence de préproduction.

---

## 10. Décisions attendues avant la suite

| Réf. | Décision | Débloque |
|---|---|---|
| A2 | réparer la copie externe des sauvegardes | toute nouvelle donnée en production |
| A3 | fournisseur d'IA, compte, plafond de dépense, emplacement de la clé (secret de fonction Edge) | tout essai réel du modèle, Phase 2 |
| A4 | relever l'offre Supabase et les quotas des fonctions Edge | dimensionnement |
| A6 | durée de conservation des conversations ; mention du fournisseur dans la politique de confidentialité | toute donnée client réelle |
| — | créer les permissions `assistant.*` | remplacer les droits d'entrée provisoires |
| — | inscrire le SQL dans `migrations.txt` et `controle-securite.sql` | toute installation hors base jetable et projet d'essai |
| — | créer la préproduction (`goship-staging`) | Phase 8 |
| — | autoriser la Phase 2 (base de connaissances vivante), avec son périmètre — plan révisé et décisions K1–K8 : `GOSHIP-AI-LIVING-KNOWLEDGE-PLAN.md` | suite du projet |

---

## 11. Index des documents et des fichiers

| Document | Contenu |
|---|---|
| `GOSHIP-AI-MASTER-PROJECT.md` | le cahier des charges (fait foi) |
| `GOSHIP-AI-PHASE-0-AUDIT.md` | audit de l'existant |
| `GOSHIP-AI-ARCHITECTURE-ASSESSMENT.md` | architecture proposée, coûts |
| `GOSHIP-AI-IMPLEMENTATION-ROADMAP.md` | phases 1 à 8, préalables |
| `GOSHIP-AI-RISK-REGISTER.md` | registre des risques |
| `GOSHIP-AI-ARCHITECTURE.md` | architecture du noyau tel qu'il est écrit |
| `GOSHIP-AI-SECURITY-MODEL.md` | trois couches, droits, risques résiduels, preuves |
| `GOSHIP-AI-API-SPECIFICATION.md` | contrat des fonctions Edge et de la base |
| `GOSHIP-AI-ESSAIS-PROJET-ESSAI.md` | essais sur le projet d'essai, constats, retour arrière |

| Fichier | Rôle |
|---|---|
| `outils/goship-ai/sql/goship-ai-noyau.sql` | rôle, tables, catalogue, réglages, santé, fonction avant requête |
| `outils/goship-ai/supabase/functions/_shared/*.mjs` | noyau commun (8 modules) |
| `outils/goship-ai/supabase/functions/assistant-client/index.ts`, `assistant-equipe/index.ts` | les deux fonctions Edge |
| `outils/essais-services/essai-goship-ai.py` | banc de la base et bout en bout (148) |
| `outils/essais-services/essai-goship-ai-noyau.mjs` | banc du noyau (23) |
| `outils/essais-services/essai-goship-ai-bout-en-bout.mjs` | bout en bout, local ou projet d'essai |

| PR | Contenu | État |
|---|---|---|
| [103](https://github.com/wilnergraph92/Goship-express-site/pull/103) | Phase 0 | fusionnée |
| [104](https://github.com/wilnergraph92/Goship-express-site/pull/104) | Phase 1, noyau | fusionnée |
| [105](https://github.com/wilnergraph92/Goship-express-site/pull/105) | essais sur le projet d'essai | fusionnée |
| [106](https://github.com/wilnergraph92/Goship-express-site/pull/106) | retrait de `service_role` | fusionnée |
