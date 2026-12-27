# GoShip AI — feuille de route de mise en œuvre

> **Statut : proposition de Phase 0, à approuver.** Rédigée le 15/12/2026. Suit l'ordre des phases du
> cahier (`GOSHIP-AI-MASTER-PROJECT.md` §12) et les règles de `AGENTS.md` : **chaque phase demande sa
> propre autorisation écrite**, qui nomme son périmètre et son environnement. Une phase terminée en
> développement n'autorise ni la préproduction ni la production.

Légende des environnements : **J** = base PostgreSQL jetable locale et CI ; **E** = projet Supabase
d'essai (`goship-repetition-essai`, si vous l'autorisez pour GoShip AI) ; **S** = préproduction
(`goship-staging`, n'existe pas encore) ; **P** = production.

---

## Préalables (avant la Phase 1)

| # | Action | Qui | Bloque |
|---|---|---|---|
| A1 | ~~Fusionner le déplacement du cahier hors de la racine~~ — **fait** (PR 103) | propriétaire | toute mise en ligne |
| A2 | Réparer la copie externe des sauvegardes (`docs/audit-2026-12-14.md` §2.1) | propriétaire | toute nouvelle donnée en production |
| A3 | Choisir le fournisseur d'IA, ouvrir le compte, plafonner la dépense ; me dire où la clé sera rangée (jamais dans le dépôt ni le chat) | propriétaire | essais réels du modèle |
| A4 | Relever l'offre Supabase, les quotas des fonctions Edge et l'état des clés de signature JWT | propriétaire (ou moi avec une autorisation de lecture nommée) | choix final de la couche 2 |
| A5 | ~~Autoriser l'usage du projet d'essai pour GoShip AI~~ — **fait** pour la Phase 1 et pour la Phase 2 (15/12/2026) ; chaque phase suivante demande sa propre autorisation sur E | propriétaire | essais E |
| A6 | Durée de conservation des conversations et des dossiers ; ajout du fournisseur d'IA à la politique de confidentialité | propriétaire (avis juridique conseillé) | toute donnée client réelle |

---

## Phase 1 — Noyau central  *(J, puis E si autorisé)*

> **Faite** (PR 104, essais sur le projet d'essai PR 105, durcissement PR 106). Ce qui a été construit
> diffère sur quelques points du plan ci-dessous (dossier `outils/goship-ai/`, SQL hors de
> `migrations.txt`, descente de rôle par la fonction avant requête au lieu d'un jeton signé, droits
> d'entrée provisoires) : voir `GOSHIP-AI-ARCHITECTURE.md` §6 et `GOSHIP-AI-RAPPORT-PHASES-0-1.md`.

Incréments, chacun testé avant le suivant :
1. Projet Edge `outils/goship-ai-edge/` (hors publication), deux fonctions `assistant-client` et
   `assistant-equipe`, noyau commun ; modèle **simulé** dans les bancs (aucun appel réel en CI).
2. Migration `supabase-assistant.sql` (ajoutée à `migrations.txt`, rejouable, sans suppression) :
   rôle `goship_assistant`, tables `assistant_conversations`, `assistant_messages`, `assistant_journal`
   (fermées), permissions `assistant.*` dans `permissions_du_role` **et ses recopies**, lignes dans
   `controle-securite.sql`.
3. Vérification du jeton, signature du jeton court (couche 2), refus de tout outil hors catalogue
   (couche 1), quotas, journal, erreurs.
4. Détection et choix de la langue.
5. Interface de recherche de connaissances (vide à ce stade, branchée en Phase 2).

Essais bloquants : un client ne voit que ses données ; un employé sans permission est refusé par la
**base** ; le rôle `goship_assistant` ne peut écrire dans aucune table ni appeler aucune fonction
d'écriture ; aucun secret dans les réponses ni le journal ; aucun appel sortant hors du fournisseur.

Livrables : `GOSHIP-AI-ARCHITECTURE.md`, `GOSHIP-AI-SECURITY-MODEL.md`, `GOSHIP-AI-API-SPECIFICATION.md`.

---

## Phase 2 — Base de connaissances vivante  *(J/E)*

> **Révisée le 15/12/2026** pour l'exigence « base de connaissances vivante + moteur de
> synchronisation ». Détail, critères P2-1 à P2-10 et décisions K1–K8 :
> `GOSHIP-AI-LIVING-KNOWLEDGE-PLAN.md`. **K1 donnée le 15/12/2026 : « j'autorise la phase 2 sur base
> jetable ».** Construit sur base jetable et CI : incréments 1 à 5 et 7 ; l'incrément 6 (écran de revue)
> attend K3 ; portes provisoires tant que K2 n'est pas décidée ; la table `_changements` est reportée
> à la Phase 6 (six tables au lieu de sept). État : `GOSHIP-AI-KNOWLEDGE-ARCHITECTURE.md`.
> **Essais sur E autorisés et faits le 15/12/2026** (« j'autorise la phase 2 sur le projet d'essai ») :
> `GOSHIP-AI-ESSAIS-PROJET-ESSAI.md` §9–16 ; App Intelligence rendue facultative.

Réutilise la Phase 1 : outil `rechercher_connaissances` et fonction `assistant_rechercher_connaissances`
(même signature, la liste cesse d'être vide), lecture seule forcée, garde de contexte, journal, bancs et
job CI `goship-ai`. Aucune seconde recherche, aucun droit nouveau pour `goship_assistant`.

1. *Schéma et gouvernance* : `outils/goship-ai/sql/goship-ai-connaissances.sql` — tables
   `connaissances`, `_versions` (immuables), `_sources` (hiérarchie), `_dependances`, `_faits`,
   `_changements`, `_validations`, toutes fermées (`service_role` compris) ; statuts `DRAFT`,
   `PENDING_VALIDATION`, `VERIFIED`, `DEPRECATED`, `REJECTED` ; classes `guide`, `procedure`,
   `client`, `sensible` ; fonctions de transition ; rôle d'import qui ne peut jamais poser `VERIFIED`.
2. *Recherche* : audiences par contexte, permission requise par `peut()`, statut, date d'effet,
   conditions de mise en service, langue et repli, plein texte, module courant.
3. *Faits vivants* : registre, résolution par `tarifs()` ; refus d'une fiche qui recopie une donnée vivante.
4. *Atelier du dépôt* : fiches Markdown `docs/goship-ai/connaissances/**`, contrôle CI, import en base jetable.
5. *Inventaire et premières fiches*, **soumises à votre validation** : côté client (services, adresse de
   Miami, pré-alerte, suivi, douane, livraison), côté équipe (guide de chaque onglet) ; aucune fiche
   `sensible` publiée sans votre décision.
6. *Écran minimal de revue* dans le tableau de bord (décision K3).
7. *Jeu de questions de référence* dans les 4 langues, client et équipe.

Essais : statuts et transitions, immuabilité, approbation par classe, séparation client / interne (y
compris par appel direct), permission requise, date d'effet, dépendance absente, faits vivants, retour
arrière, non-régression des 148 + 23 vérifications de la Phase 1.

Livrables : `GOSHIP-AI-KNOWLEDGE-ARCHITECTURE.md`, `-KNOWLEDGE-INVENTORY.md`, `-KNOWLEDGE-GOVERNANCE.md`.

---

## Phase 3 — Lecture des données en temps réel  *(J/E)*

> **État au 15/12/2026** : autorisée « sans fournisseur d'IA, sur base jetable » et construite sur base
> jetable (J) : `outils/goship-ai/sql/goship-ai-donnees.sql`, huit outils dans `catalogue.mjs`, banc
> `essai-goship-ai-donnees.py` (126/126). Installée sur le projet d'essai (E) le même jour, sans
> fournisseur : SQL 33/33, HTTP 31/31, noyau local 9/9 (`GOSHIP-AI-ESSAIS-PROJET-ESSAI.md`, sections 17
> à 24). Préproduction : attend `goship-staging` et une autorisation nommée. Voir
> `GOSHIP-AI-READ-ONLY-ARCHITECTURE.md`, `-DATA-PERMISSIONS.md`, `-QUERY-CATALOG.md`.

1. Catalogue `assistant_*` : une fonction par question supportée, qui pose la transaction en lecture
   seule (couche 3) puis appelle la lecture existante ; vérification une à une que chaque fonction
   appelée n'écrit pas.
2. Réponses avec source, période, heure de lecture, filtres, `suivi: false`.
3. Questions de départ (cahier, objectif D) : clients actifs, colis reçus aujourd'hui / ce mois,
   colis en attente de livraison, colis en retard, factures impayées, revenus d'une période, états
   comptables existants, comparaison mois contre mois, activité d'une période.
4. Essais d'attaque : tentative d'écriture par chaque outil, paramètres hors bornes, injection
   d'instructions dans des données (un nom de client contenant une consigne), employé sans
   `accounting.view` qui demande le chiffre d'affaires.

Livrables : `GOSHIP-AI-READ-ONLY-ARCHITECTURE.md`, `-DATA-PERMISSIONS.md`, `-QUERY-CATALOG.md`.

---

## Phase 4 — Assistant interne et formation  *(J, mode démo pour l'interface, E pour le reste)*

Panneau du tableau de bord (`assistant.js`, source `outils/generateur/pages/admin.html`), module
courant, modes Apprendre / Guider / S'entraîner, tables de formation séparées, textes dans
`tableau.txt` et ses traductions, apparence sombre, banc navigateur.

Livrables : `GOSHIP-AI-INTERNAL-ASSISTANT.md`, `-EMPLOYEE-TRAINING.md`, `-TRAINING-TESTS.md`.

**État au 15/12/2026** : autorisée « base jetable et mode démo » ; faite (SQL, contenu, panneau, champ
`mode`, bancs 83/83, 31/31, 34/34).

**État au 16/12/2026** : installée sur le projet d'essai E (autorisation du 16/12/2026) ; les trois
modules du dépôt, entrés en BROUILLON, y sont **approuvés depuis le 23/12/2026** (validation écrite du propriétaire
après relecture ; sections 33 à 40) ; un défaut corrigé (compteurs de la formation
ouverts aux rôles de l'API par Supabase ; banc 84/84) ; essais SQL et HTTP
(`GOSHIP-AI-ESSAIS-PROJET-ESSAI.md`, sections 25 à 32). Restent à autoriser : `assistantEquipe` sur un
site configuré, validation des modules par le propriétaire, fournisseur d'IA.

---

## Phase 5 — Assistant client  *(J/E ; le mobile sur le profil d'essai)*

Widget du site et de « Mon compte », écran de l'application mobile, séparation stricte public / connecté,
quotas des visiteurs, demande de dossier de support.

Livrables : `GOSHIP-AI-CUSTOMER-ASSISTANT.md`, `-HUMAN-ESCALATION.md`, `-CUSTOMER-SECURITY.md`.

**État au 15/12/2026** : faite sur base jetable et en mode démo (`goship-ai-client.sql`, canal des
visiteurs né éteint, champs de l'Edge, widget de la page Support et de Mon compte ; bancs 144/144, 34/34,
29/29). Pas faits : l'écran mobile, l'anti-robot.

**État au 16/12/2026** : installée sur le projet d'essai E, fonctions Edge redéployées (version 2) ;
demande d'aide éprouvée de bout en bout par la vraie API (« ouvert », rejeu idempotent, colis d'un autre
client refusé), canal des visiteurs **éteint** sur E ; 31/31 en HTTP (`GOSHIP-AI-ESSAIS-PROJET-ESSAI.md`,
sections 25 à 32). Restent à autoriser : `visiteurs_actif`, `assistantClient` sur un site configuré, décisions C1 à C6
(`GOSHIP-AI-CUSTOMER-SECURITY.md` §6), la file de l'équipe et les notifications (Phase 7).

---

## Phase 6 — Synchronisation continue  *(CI, puis E sur autorisation)*

> **Révisée le 15/12/2026.** Détail et critères P6-1 à P6-6 : `GOSHIP-AI-LIVING-KNOWLEDGE-PLAN.md` §9–§12.
> La **détection seule** peut être avancée juste après la Phase 2 (décision K8).

1. *Détection* (workflow `connaissances.yml`, sur chaque PR et chaque poussée sur `main`) : onglets,
   attributs et textes du tableau de bord ; catalogue PostgreSQL comparé avant / après sur base
   jetable (fonctions, tables, colonnes, droits) ; API ; règles métier ; procédures, politiques, guides.
2. *Fiches touchées* par la carte des dépendances ; *analyse d'impact* (aucun, technique, procédure,
   règle métier, suppression).
3. *Propositions* `DRAFT` traçables (sans fournisseur : structurées ; avec fournisseur après A3 :
   rédigées et marquées `ia_proposee`, jamais approuvables sans relecture humaine).
4. *Validation automatique* puis *soumission* ; approbation humaine selon la classe ; **un changement
   de règle métier pose `decision_requise` et ne publie rien sans décision écrite**.
5. *Publication alignée* : servie seulement quand le changement est fusionné **et** installé dans
   l'environnement ; une dépendance disparue suspend la fiche.
6. *Historique et retour arrière* éprouvés ; *surveillance* des fiches périmées, suspendues, en conflit.

Le moteur n'écrit hors de la base jetable que sur autorisation (import éteint par défaut), ne pose
jamais `VERIFIED`, n'écrit dans aucune table opérationnelle et ne contacte aucun fournisseur en CI.

Livrables : `GOSHIP-AI-CONTINUOUS-SYNC.md`, `-KNOWLEDGE-VERSIONING.md`, `-CHANGE-DETECTION.md`,
`-ROLLBACK-PROCEDURE.md`.

**État au 16/12/2026** : commencée (« puis commencer la Phase 6 »), sur la CI et des bases jetables
seulement. **Incrément 1 (détection) fait** : moteur `outils/goship-ai/synchro.py`, workflow
`.github/workflows/connaissances.yml` (lecture seule, sans secret, catalogue PostgreSQL avant / après sur
deux bases jetables), banc `essai-goship-ai-synchro.py` 52/52 ; critères P6-1, P6-2 et P6-5 éprouvés pour la
détection (`GOSHIP-AI-CHANGE-DETECTION.md`, `GOSHIP-AI-CONTINUOUS-SYNC.md`). **Incrément 2 (changements et
propositions dans la base) fait** le même jour (« Continuer la Phase 6 ») sur base jetable seulement :
`outils/goship-ai/sql/goship-ai-synchro.sql` (tables immuables, rôle technique sans connexion, décision requise
jamais baissée), `synchro.py --lot`, banc 88/88 (`GOSHIP-AI-KNOWLEDGE-VERSIONING.md`). **Incrément 3 fait** le
même jour (« Finir la Phase 6 ») : une proposition ne se ferme qu'avec une version qui passe les contrôles
automatiques, la lecture dit si la fiche est servie ici, non-régression de la recherche avant / après dans le job,
envoi vers le projet d'essai écrit mais éteint (`noter_changement.py`, `connaissances-envoi.yml`), banc 112/112.
**Incrément 4 fait** le même jour : `connaissances_surveillance` (suspendues ici, en conflit, propositions
anciennes, décisions en attente, non revues), retour arrière éprouvé, banc 127/127
(`GOSHIP-AI-ROLLBACK-PROCEDURE.md`). **Phase 6 terminée sur la CI et les bases jetables.** Restent, sur
autorisation nommée : allumer l'envoi (`goship-ai-synchro.sql` est **installé sur E** depuis le 23/12/2026,
`GOSHIP-AI-ESSAIS-PROJET-ESSAI.md` sections 33 à 40) ; la ligne de
`controle-integrite.sql` (décision) ; l'écran de revue (K3).

---

## Phase 7 — Support humain et alertes  *(J/E ; e-mail seulement après autorisation du Centre de communication en production)*

Dossiers, priorités, routage, file dans le tableau de bord, notification de l'équipe sans doublon,
reprise après panne d'un fournisseur.

Livrables : `GOSHIP-AI-SUPPORT-WORKFLOW.md`, `-NOTIFICATION-ARCHITECTURE.md`, `-ESCALATION-SECURITY.md`.

**État (16/12/2026)** : incrément 1 fait sur les bases jetables et la CI — la file de l'équipe
(`goship-ai-support.sql`, banc `essai-goship-ai-support.py`, `GOSHIP-AI-SUPPORT-WORKFLOW.md`). Décisions P7-D1
à P7-D5 accordées le 24/12/2026 : `support.view` et `support.manage` dans `permissions_du_role` (dépôt ; banc 42/42 ;
`outils/supabase-permissions-support.sql` en fin de chaîne), appliqué sur le projet d'essai E le 24/12/2026 à la demande du propriétaire (`GOSHIP-AI-ESSAIS-PROJET-ESSAI.md`, section 43). Restent : les notifications (après l'audit du Centre de communication, aucun
envoi réel), l'écran du tableau de bord, les deux autres documents. **Installé sur le projet d'essai E** le
23/12/2026 (`GOSHIP-AI-ESSAIS-PROJET-ESSAI.md` sections 33 à 40) ; ni préproduction, ni production.

---

## Phase 8 — Recette, audit de sécurité, préparation  *(J/E/S)*

Tous les essais du cahier §13, régression de toute la suite du dépôt (`essais.yml`), revue de
sécurité, plan de déploiement et de retour arrière, rapport pour la CEO.
**Le passage en production exige une autorisation écrite de la CEO** qui nomme la cible, la fenêtre et
le retour arrière.

Livrables : `GOSHIP-AI-FINAL-QA-REPORT.md`, `-SECURITY-AUDIT.md`, `-DEPLOYMENT-PLAN.md`,
`-OPERATIONS-MANUAL.md`.

---

## Ce qui change dans les fichiers existants (prévisible)

| Fichier | Changement | Phase |
|---|---|---|
| `outils/migrations.txt` | nouvelles migrations `supabase-assistant*.sql` à la fin (avant les candidates du Centre, à décider) | 1 |
| `outils/goship-ai/sql/goship-ai-connaissances.sql` (nouveau) | tables, statuts, transitions, rôle d'import, recherche ; hors de `migrations.txt` jusqu'à décision, comme le noyau | 2 |
| `outils/goship-ai/sql/goship-ai-noyau.sql` | corps de `assistant_rechercher_connaissances` (signature inchangée), ou redéfinition dans le fichier de la Phase 2 | 2 |
| `.github/workflows/essais.yml`, nouveau `connaissances.yml` | banc de la connaissance ; détection et rapport d'impact | 2, 6 |
| `outils/production/restaurer.sh` | recréer le rôle d'import des fiches sans connexion | 2 |
| `outils/supabase.sql`, `-naissance.sql`, `-suivi-externe.sql`, `-compta.sql` (+ candidats du Centre de communication, accord du CEO) | permissions `assistant.*`, `knowledge.*`, `support.*`, `training.view` dans `permissions_du_role` (recopies) | 1, 2, 4, 7 |
| `outils/production/controle-securite.sql` | listes blanches et contrôles du rôle `goship_assistant`, puis du rôle d'import des fiches | 1, 2 |
| `outils/generateur/pages/admin.html`, `build.py` | panneau et widget | 4, 5 |
| `outils/traductions/*` | textes de l'interface | 4, 5 |
| `confidentialite.html` (+ traductions) | fournisseur d'IA, conservation | avant 5 |
| `assets/js/api.js` | **aucun ajout à `API.admin` prévu** : l'assistant parle à sa fonction Edge, pas à la double implémentation démo / Supabase | — |
