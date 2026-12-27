# GoShip AI — noyau central (Phase 1), connaissances (Phase 2), lecture des données (Phase 3), formation (Phase 4), assistant des clients (Phase 5), synchronisation (Phase 6), support humain (Phase 7)

> **Candidat de développement.** Autorisation du propriétaire du 15/12/2026 : « Phase 1 sans
> fournisseur d'IA, sur base jetable », puis essais sur le projet d'essai (E) autorisés et faits le
> même jour pour la Phase 1, puis pour les Phases 2 et 3, et le 16/12/2026 pour les Phases 4 et 5
> (`docs/goship-ai/GOSHIP-AI-ESSAIS-PROJET-ESSAI.md`). Rien ici ne s'installe ni ne se
> déploie en préproduction ou en production. Le SQL n'est **pas** dans
> `outils/migrations.txt`. Ce dossier n'est pas publié (`deploy.yml` exclut `outils/`).

- `sql/goship-ai-noyau.sql` — rôle `goship_assistant`, tables fermées, catalogue, santé, réglages,
  fonction « avant requête » de PostgREST, effacement avec le compte.
- `sql/goship-ai-connaissances.sql` — **Phase 2** (autorisée le 15/12/2026 « sur base jetable ») : la base
  de connaissances gouvernée (six tables fermées, statuts, validation, import, recherche réelle). À
  installer après le noyau ; relancer le noyau impose de le relancer. Base jetable et projet d'essai E
  (autorisé le 15/12/2026) seulement. App Intelligence y est facultative : sans elle, aucune fiche
  sensible ne s'approuve.
- `sql/goship-ai-donnees.sql` — **Phase 3** (autorisée le 15/12/2026 « sans fournisseur d'IA, sur base
  jetable ») : huit outils de lecture de l'assistant de l'équipe (colis, clients, factures, argent,
  comparaisons, comptabilité, activité), chacun sous la permission de son module, en lecture seule,
  qui appellent les lectures existantes. À installer après le noyau (avec ou sans la Phase 2). Base
  jetable, et projet d'essai E (installé le 15/12/2026) ; ni préproduction, ni production.
- `sql/goship-ai-formation.sql` — **Phase 4** (autorisée le 15/12/2026 « base jetable et mode démo ») :
  la formation des employés (modules versionnés BROUILLON → VERIFIE → RETIRE, progression, tentatives
  immuables, tables séparées des données opérationnelles), corrigée par la base. À installer après le
  noyau. Base jetable, et projet d'essai E (installé le 16/12/2026 ; les trois modules du dépôt, validés
  par le propriétaire le 23/12/2026, y sont approuvés) ; ni préproduction, ni production.
- `sql/goship-ai-client.sql` — **Phase 5** (base jetable et mode démo, 15/12/2026) : les outils de
  lecture du client (ses colis, ses factures, ses demandes, le suivi public), la demande d'aide humaine
  (`support_dossiers`, statut honnête « ouvert ») et « Mon compte » (`mes_dossiers_support`). À installer
  après le noyau, les connaissances et les données ; le canal des visiteurs est dans le noyau, né éteint.
  Base jetable, et projet d'essai E (installé le 16/12/2026, canal des visiteurs éteint) ; ni
  préproduction, ni production.
- `formation.py` — l'atelier des modules de formation (`docs/goship-ai/formation/`) : `verifier`
  (CI), `lot` (pour `formation_importer`), `demo` (écrit `formation-demo.js`, la copie lue par le mode
  démonstration d'`api.js` ; jamais publiée).
- `relecture.py` — écrit `docs/goship-ai/GOSHIP-AI-RELECTURE-PROPRIETAIRE.md` : tout le contenu des fiches et
  des modules (bonnes réponses comprises) et l'empreinte SHA-256 de chaque fichier, pour que le propriétaire
  le lise avant de valider ; `verifier` (CI) dit s'il est à jour. Ne valide rien, n'écrit dans aucune base.
- `sql/goship-ai-synchro.sql` — **Phase 6, incréments 2 à 4** (16/12/2026, base jetable seulement) : les changements notés
  et les propositions (`connaissances_changements`, `connaissances_propositions`, immuables), le rôle technique
  `goship_connaissances_synchro` (sans connexion, une seule fonction : `connaissances_noter_changement`), la lecture
  et le traitement par l'équipe ; depuis l'incrément 3, la version qui répond doit passer les contrôles automatiques
  (`VALIDATION_FAILED` sinon) ; l'incrément 4 ajoute la lecture `connaissances_surveillance`
  (`docs/goship-ai/GOSHIP-AI-ROLLBACK-PROCEDURE.md`). Après tous les autres fichiers ; n'écrit aucune version, ne pose jamais `VERIFIED`.
  Base jetable, et projet d'essai E (installé le 23/12/2026, vide, envoi éteint) ; ni préproduction, ni
  production (`docs/goship-ai/GOSHIP-AI-KNOWLEDGE-VERSIONING.md`).
- `sql/goship-ai-support.sql` — **Phase 7, incrément 1** (16/12/2026, base jetable seulement) : la file de l'équipe
  pour les demandes d'aide de la Phase 5 — `support_file`, `support_fiche`, `support_changer` (prendre pour soi,
  résoudre, fermer, rouvrir, priorité, affecter, noter ; motif obligatoire sauf pour prendre), table immuable
  `support_interventions`, journal sans texte. Après `goship-ai-client.sql` ; portes provisoires sur `clients.view` /
  `clients.edit` (P7-D1). Base jetable, et projet d'essai E (installé le 23/12/2026) ; ni préproduction, ni
  production (`docs/goship-ai/GOSHIP-AI-SUPPORT-WORKFLOW.md`).
- `noter_changement.py` — **Phase 6, incrément 3, ÉTEINT** : remet le lot à `connaissances_noter_changement` d'une
  base, connecté avec le rôle technique seulement (jamais `postgres`), dans l'environnement « essai » seulement
  (`ENVIRONNEMENTS_PERMIS`) ; adresse jamais affichée. Lancé par `.github/workflows/connaissances-envoi.yml`, qui ne
  part que si `SYNCHRO_CONNAISSANCES` vaut « oui ». Jamais lancé à ce jour.
- `synchro.py` — **Phase 6, incréments 1 à 3** (16/12/2026, CI et base jetable) ; `--recherche-avant` /
  `--recherche-apres` comparent deux relevés du jeu de questions de référence (non-régression) ; `--lot` écrit le lot de
  `connaissances_noter_changement` dans un fichier, sans l'envoyer à aucune base : la détection des changements de
  connaissance entre deux états du dépôt (onglets, textes, fonctions, tables, permissions, règles métier,
  procédures, pages légales, fonctions Edge, fiches), la carte des dépendances des fiches et des modules, le
  classement de l'impact et une proposition DRAFT par fiche touchée, dans un rapport seulement. Lancé par
  `.github/workflows/connaissances.yml` ; aucune base, aucun réseau, jamais `VERIFIED`, jamais `config.js`.
- `connaissances.py` — l'atelier des fiches du dépôt (`docs/goship-ai/connaissances/`) : `verifier`
  (lancé par la CI ; il dit aussi si le lot publié est à jour), `lot` (lot d'import pour le rôle
  `goship_connaissances_import`), `demo` (écrit `connaissances-demo.js`, la copie du mode démonstration, et
  `assets/js/connaissances-lot.js`, le lot publié avec le site). Le lot publié (27/12/2026, « préparer puis
  approuver ») : l'onglet « Fiches de l'assistant » le compare à la base à chaque ouverture
  (`connaissances_ecarts_lot`) et importe les fiches cochées EN ATTENTE (`connaissances_importer_equipe`,
  `settings.manage`, motif obligatoire, journal `connaissance.import_equipe`) ; une personne les approuve
  ensuite. Une fiche ajoutée ou changée : `connaissances.py demo` puis `relecture.py`, dans la même PR.
- `supabase/` — projet Supabase des deux fonctions Edge `assistant-client` et `assistant-equipe`
  (Deno), qui ne font qu'appeler le noyau commun `supabase/functions/_shared/*.mjs`. Sans variable posée, le
  modèle est « aucun » (`MODEL_UNAVAILABLE`). `_shared/ollama.mjs` (23/12/2026) : un modèle Ollama **local**,
  pris seulement avec `GOSHIP_AI_FOURNISSEUR=ollama` et une pile Supabase locale, jamais avec un projet
  hébergé (`docs/goship-ai/GOSHIP-AI-OLLAMA-LOCAL.md`, banc `essai-goship-ai-ollama.mjs`).

Documentation : `docs/goship-ai/GOSHIP-AI-ARCHITECTURE.md`, `GOSHIP-AI-SECURITY-MODEL.md`,
`GOSHIP-AI-API-SPECIFICATION.md`, et pour la Phase 2 `GOSHIP-AI-KNOWLEDGE-ARCHITECTURE.md`,
`GOSHIP-AI-KNOWLEDGE-GOVERNANCE.md`, `GOSHIP-AI-KNOWLEDGE-INVENTORY.md`, et pour la Phase 3
`GOSHIP-AI-READ-ONLY-ARCHITECTURE.md`, `GOSHIP-AI-DATA-PERMISSIONS.md`, `GOSHIP-AI-QUERY-CATALOG.md`, et pour la
Phase 4 `GOSHIP-AI-INTERNAL-ASSISTANT.md`, `GOSHIP-AI-EMPLOYEE-TRAINING.md`, `GOSHIP-AI-TRAINING-TESTS.md`, et pour la Phase 5 `GOSHIP-AI-CUSTOMER-ASSISTANT.md`,
`GOSHIP-AI-HUMAN-ESCALATION.md`, `GOSHIP-AI-CUSTOMER-SECURITY.md`, et pour la Phase 6 `GOSHIP-AI-CONTINUOUS-SYNC.md`,
`GOSHIP-AI-CHANGE-DETECTION.md`, et pour la Phase 7 `GOSHIP-AI-SUPPORT-WORKFLOW.md`. Bancs : `outils/essais-services/LISEZ-MOI.md`, section GoShip AI.

**Relancer le noyau** retire à `goship_assistant` (et à `goship_assistant_visiteur`) tous leurs droits
sur les fonctions, et remet la recherche de connaissances de la Phase 1 : il impose de relancer ensuite,
dans l'ordre, `goship-ai-connaissances.sql`, `goship-ai-donnees.sql` et `goship-ai-client.sql` (la
formation ne donne aucun droit à l'assistant).

Avant toute installation ailleurs que sur une base jetable, il faut une autorisation écrite nommée,
avec son environnement : installer le SQL, déclarer `db-pre-request` (configuration de tout le
projet), déployer les fonctions, brancher un fournisseur d'IA sont quatre étapes distinctes.
