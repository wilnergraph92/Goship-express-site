# GoShip AI — dossier du projet

Ce dossier (exclu de la publication par `deploy.yml`) rassemble le projet GoShip AI.

| Document | Rôle | Statut |
|---|---|---|
| `GOSHIP-AI-MASTER-PROJECT.md` | cahier des charges du propriétaire (version 1.0, 15/12/2026), déplacé ici depuis la racine | référence |
| `GOSHIP-AI-PHASE-0-AUDIT.md` | audit de l'existant | Phase 0, à revoir |
| `GOSHIP-AI-ARCHITECTURE-ASSESSMENT.md` | architecture proposée, choix à décider | Phase 0, révisé le 15/12/2026 (base vivante) |
| `GOSHIP-AI-IMPLEMENTATION-ROADMAP.md` | phases 1 à 8, préalables, fichiers touchés | Phase 0, révisé le 15/12/2026 (base vivante) |
| `GOSHIP-AI-RISK-REGISTER.md` | risques et frontières de production | Phase 0, révisé le 15/12/2026 (base vivante) |
| `GOSHIP-AI-ARCHITECTURE.md` | architecture du noyau central tel qu'il est écrit | Phase 1, à revoir |
| `GOSHIP-AI-SECURITY-MODEL.md` | les trois couches, droits d'entrée, risques résiduels, preuves | Phase 1, à revoir |
| `GOSHIP-AI-API-SPECIFICATION.md` | contrat des deux fonctions Edge et des fonctions de la base | Phase 1, à revoir |
| `GOSHIP-AI-ESSAIS-PROJET-ESSAI.md` | essais de la Phase 1 sur le projet Supabase d'essai (E) : preuves, constats, retour arrière | Phase 1, à revoir |
| `GOSHIP-AI-LIVING-KNOWLEDGE-PLAN.md` | base de connaissances vivante et moteur de synchronisation : plan des Phases 2 et 6, critères d'acceptation, décisions K1–K8 | approuvé pour la Phase 2 (K1, 15/12/2026) ; K2–K8 en attente |
| `GOSHIP-AI-KNOWLEDGE-ARCHITECTURE.md` | base de connaissances : tables, statuts, fonctions, recherche, import | Phase 2, à revoir |
| `GOSHIP-AI-KNOWLEDGE-GOVERNANCE.md` | qui rédige, soumet, approuve ; contrôles automatiques ; portes provisoires | Phase 2, à revoir |
| `GOSHIP-AI-KNOWLEDGE-INVENTORY.md` | fiches rédigées (à valider), fiches manquantes, mesure du jeu de questions | Phase 2, à valider |
| `connaissances/` | les fiches Markdown et le jeu de questions de référence | Phase 2, propositions |
| `GOSHIP-AI-RAPPORT-PHASES-0-1.md` | rapport de synthèse des Phases 0 et 1 (chronologie, preuves, constats, décisions attendues) | Phase 1 |
| `GOSHIP-AI-RAPPORT-PHASE-2.md` | rapport complet de la Phase 2 (construction, gouvernance, preuves, projet d'essai, critères, décisions attendues) | Phase 2 |
| `GOSHIP-AI-RAPPORT-VALIDATION-ET-OLLAMA-2026-12-24.md` | rapport complet des 24-25/12/2026 : PR 124 et 125, preuves, essais réels d'Ollama `qwen3:8b` sur le Mac, défauts corrigés, travail restant, décisions | 25/12/2026 |
| `GOSHIP-AI-A3-ESSAI.md` | essai comparatif A3 autorisé le 25/12/2026 (pile locale, données fictives) : adaptateurs Anthropic, OpenAI, Gemini, banc `comparer.sh`, comptes, plafonds et clés côté propriétaire, relecture à l'aveugle | 25/12/2026 |
| `GOSHIP-AI-A3-INFRASTRUCTURE-DECISION.md` | décision A3 (étude seulement) : fournisseurs hébergés, GPU dédiés, créole haïtien, coûts sur trois volumes, confidentialité, matrice pondérée, plan d'essai comparatif, décisions du propriétaire | 25/12/2026 |
| `GOSHIP-AI-VALIDATION-2026-12-24.md` | validation d'ensemble du 24/12/2026 : résumé, preuves (simulé, HTTP local, E, vrai modèle), travail restant, état réel des Phases 1 à 7, décisions du propriétaire | 24/12/2026, local seulement |
| `GOSHIP-AI-RAPPORT-PHASE-7.md` | rapport complet de la Phase 7 (file de l'équipe, P7-D1, preuves, projet d'essai, tâches et critères, décisions attendues) ; la Phase 7 n'est pas finie (notifications) | Phase 7, 24/12/2026 |
| `formation/brouillons/` | brouillons de traduction (en, es, ht) des 3 modules : jamais importés, contrôlés par `formation.py verifier` (mêmes questions, mêmes bonnes réponses que le français) | 24/12/2026, à relire par des locuteurs |
| `GOSHIP-AI-READ-ONLY-ARCHITECTURE.md` | lecture des données en temps réel : chemin d'une question, trois couches de la lecture seule, enveloppe des réponses, données personnelles | Phase 3, à revoir |
| `GOSHIP-AI-DATA-PERMISSIONS.md` | qui lit quoi, refus par cas, parties masquées, décisions D3-1 à D3-5 | Phase 3, à revoir |
| `GOSHIP-AI-OLLAMA-LOCAL.md` | un modèle Ollama local sur l'ordinateur du propriétaire : garanties, essais réels sur le Mac (59 réussis, 3 échecs : 2 du modèle, 1 de lenteur) | 23/12/2026, éprouvé sur le Mac |
| `GOSHIP-AI-REPONDEUR-SANS-IA.md` | le répondeur sans IA (sans budget de fournisseur) : le chat répond avec le texte des fiches par mots-clés et questions types, propose des choix ou renvoie vers une personne ; règle, branchement, preuves, limites | 26/12/2026, local et mode démo seulement |
| `GOSHIP-AI-QUERY-CATALOG.md` | les questions du cahier, les huit outils, paramètres, définitions, codes d'erreur | Phase 3, à revoir |

**Phase 0** : fusionnée (PR 103). **Phase 1** : autorisée le 15/12/2026 « sans fournisseur d'IA, sur
base jetable » ; code dans `outils/goship-ai/` (hors de `migrations.txt`, hors publication), bancs
`essai-goship-ai.py` et `essai-goship-ai-noyau.mjs`. **Essais sur le projet d'essai (E)** : autorisés
le 15/12/2026 et faits (SQL installé, `db-pre-request` déclaré, deux fonctions Edge déployées, sans
fournisseur) ; rien en préproduction ni en production ; aucun fournisseur d'IA n'est contacté.

**Ollama local** (23/12/2026, « l'adaptateur Ollama en local ») : `_shared/ollama.mjs`, branché par l'environnement
seulement avec une pile Supabase locale et une adresse locale ; jamais avec le projet d'essai, la préproduction ou la
production ; banc `essai-goship-ai-ollama.mjs` 8/8 (délai réglable par `GOSHIP_AI_OLLAMA_DELAI`, 24/12/2026) ; essais réels sur le Mac avec `qwen3:8b` le 23/12/2026 : 59 réussis, 3 échecs (2 du modèle, 1 de lenteur), section 5 de `GOSHIP-AI-OLLAMA-LOCAL.md`.
Le choix d'un fournisseur pour le service (A3) reste ouvert.

**Répondeur sans IA** (26/12/2026, étape 1 « en local et en mode démo ») : `_shared/repondeur.mjs`
(`GOSHIP_AI_FOURNISSEUR=repondeur`), copie démo dans `api.js`, fiches de démo générées
(`connaissances.py demo`), questions types en fin de fiche ; banc `essai-goship-ai-repondeur.mjs` 18/18,
banc navigateur 36/36. Rien sur E ni en production (`GOSHIP-AI-REPONDEUR-SANS-IA.md`).

**Phase 2** : autorisée le 15/12/2026 « sur base jetable » (K1) ; code dans
`outils/goship-ai/sql/goship-ai-connaissances.sql` et `outils/goship-ai/connaissances.py`, banc
`essai-goship-ai-connaissances.py`. Portes provisoires (K2 non décidée), pas d'écran de revue (K3 non
décidée), fiches en français à valider. **Essais de la Phase 2 sur E** : autorisés le 15/12/2026 et
faits (`GOSHIP-AI-ESSAIS-PROJET-ESSAI.md`, sections 9 à 16) ; App Intelligence rendue facultative
(sans elle, aucune fiche sensible ne peut être approuvée) ; les vraies fiches restent en attente.

**Phase 3** : autorisée le 15/12/2026 « sans fournisseur d'IA, sur base jetable » ; code dans
`outils/goship-ai/sql/goship-ai-donnees.sql` (huit outils de lecture de l'équipe) et
`outils/goship-ai/supabase/functions/_shared/catalogue.mjs`, banc `essai-goship-ai-donnees.py`.
**Installée sur le projet d'essai E** le 15/12/2026 (choix du propriétaire « Projet d'essai E
seulement ») : essais SQL 33/33, HTTP 31/31, noyau local 9/9 (`GOSHIP-AI-ESSAIS-PROJET-ESSAI.md`,
sections 17 à 24). Rien en préproduction (`goship-staging` n'existe pas) ni en production.

**Phase 4** : autorisée le 15/12/2026 sur base jetable et en mode démo seulement ; code dans
`outils/goship-ai/sql/goship-ai-formation.sql` (formation des employés, tables séparées),
`outils/goship-ai/formation.py` et `docs/goship-ai/formation/` (trois modules, **validés le 23/12/2026**),
`assets/js/assistant.js` (panneau du tableau de bord : Demander, Apprendre, Guider, S'entraîner) et
le champ `mode` de l'Edge. Bancs : formation 84/84, noyau 31/31, navigateur en démonstration 34/34
(`GOSHIP-AI-TRAINING-TESTS.md`). Le bouton n'apparaît qu'en démonstration (ou avec
`assistantEquipe: true`, posé en production le 26/12/2026). Documents : `GOSHIP-AI-INTERNAL-ASSISTANT.md`,
`GOSHIP-AI-EMPLOYEE-TRAINING.md`, `GOSHIP-AI-TRAINING-TESTS.md`. **Installée sur le projet d'essai E**
le 16/12/2026 ; les trois modules, validés par le propriétaire le 23/12/2026, y sont approuvés. **En production
le 26/12/2026** : `assistantEquipe: true` posé, et les trois modules importés puis approuvés par le propriétaire
depuis l'écran « Modules de formation » (`formation-modules.js`), avec les mêmes empreintes que le lot du dépôt.
Le 27/12/2026, les 18 modules écrits pour chaque onglet du tableau de bord (PR 147) y sont importés et
approuvés par le propriétaire : 21 modules servis, mêmes empreintes que le contenu du dépôt.

**Phase 5** : construite le 15/12/2026 sur base jetable et en mode démo seulement (« si tout est bon
passer à la phase suivante », même périmètre que la Phase 4) ; code dans
`outils/goship-ai/sql/goship-ai-client.sql` (outils du client, dossiers de support), le canal des
visiteurs dans `goship-ai-noyau.sql` (né éteint), les champs `visiteur`, `action`, `motif`, `reference`
de l'Edge, `assets/js/assistant-client.js` (toutes les pages du site depuis le 26/12/2026 ; d'abord Support et Mon compte). Bancs : client 144/144, noyau
34/34, navigateur en démonstration 29/29. L'écran mobile n'est pas fait. Documents :
`GOSHIP-AI-CUSTOMER-ASSISTANT.md`, `GOSHIP-AI-HUMAN-ESCALATION.md`, `GOSHIP-AI-CUSTOMER-SECURITY.md`.
**Installée sur le projet d'essai E** le 16/12/2026 avec la Phase 4 (autorisation de ce jour), fonctions
Edge redéployées, canal des visiteurs éteint : HTTP 31/31 (`GOSHIP-AI-ESSAIS-PROJET-ESSAI.md`, sections
25 à 32).

**Phase 6** : commencée le 16/12/2026 sur la CI et des bases jetables seulement ; incrément 1 (détection des
changements de connaissance) fait : `outils/goship-ai/synchro.py`, `.github/workflows/connaissances.yml`, banc
`essai-goship-ai-synchro.py` 52/52. Documents : `GOSHIP-AI-CONTINUOUS-SYNC.md`, `GOSHIP-AI-CHANGE-DETECTION.md`.
Incrément 2 (changements et propositions dans la base) fait le même jour, sur base jetable seulement :
`outils/goship-ai/sql/goship-ai-synchro.sql`, `synchro.py --lot`, banc 88/88 ; document
`GOSHIP-AI-KNOWLEDGE-VERSIONING.md`. Incrément 3 (« Finir la Phase 6 », même jour, même périmètre) : contrôles
automatiques avant de clore une proposition, non-régression de la recherche dans le job de la CI, envoi au projet
d'essai **écrit mais éteint** (`noter_changement.py`, `connaissances-envoi.yml`, variable `SYNCHRO_CONNAISSANCES`
non posée, rôle sans connexion), banc 112/112. Incrément 4 (même jour) : surveillance
(`connaissances_surveillance`) et retour arrière éprouvés, banc 127/127, procédure
`GOSHIP-AI-ROLLBACK-PROCEDURE.md`. **La Phase 6 est terminée sur la CI et les bases jetables** ;
`goship-ai-synchro.sql` est **installé sur le projet d'essai E** depuis le 23/12/2026 (vide, envoi éteint) ;
rien ailleurs.

**Phase 7** : commencée le 16/12/2026 (« Finir la Phase 6, puis la Phase 7 si tout est bon »), sur les bases
jetables et la CI seulement. Incrément 1 (la file de l'équipe pour les demandes d'aide) fait :
`outils/goship-ai/sql/goship-ai-support.sql` (`support_file`, `support_fiche`, `support_changer`, table immuable
`support_interventions`), banc `essai-goship-ai-support.py` 42/42. Permissions `support.view` et `support.manage`
(décision P7-D1 du 24/12/2026, `outils/supabase-permissions-support.sql` en fin de chaîne ; appliquées sur E le
24/12/2026, `GOSHIP-AI-ESSAIS-PROJET-ESSAI.md` section 43), aucune notification,
aucune page. Document :
`GOSHIP-AI-SUPPORT-WORKFLOW.md`. **Installé sur le projet d'essai E** le 23/12/2026 (« toute installation sur
E ») : parcours complet en sessions simulées, corps et droits identiques à une base jetable
(`GOSHIP-AI-ESSAIS-PROJET-ESSAI.md` sections 33 à 40) ; ni préproduction, ni production.

**Relecture du propriétaire** (16/12/2026) : `GOSHIP-AI-RELECTURE-PROPRIETAIRE.md`, généré par
`outils/goship-ai/relecture.py`, rassemble les 5 fiches et les 3 modules (bonnes réponses comprises) avec
l'empreinte de chaque fichier. Le propriétaire a choisi de les relire avant toute validation ; le canal des
visiteurs reste éteint (même jour) tant que l'anti-robot et un fournisseur d'IA ne sont pas en place. **Le
23/12/2026, le propriétaire a validé par écrit les trois modules** relus (« validation pour des modules après
relecture ») : ils sont **approuvés sur le projet d'essai E seulement**, empreintes contrôlées. Les **cinq fiches
ne sont pas validées**.

Aucune autre étape (approbation des vraies fiches, approbation des modules hors de E, fournisseur d'IA en
ligne, préproduction, production, canal des visiteurs allumé, envoi de la synchronisation, notifications
de la Phase 7, Phase 8) n'est autorisée tant que le propriétaire ne l'a pas écrit.
