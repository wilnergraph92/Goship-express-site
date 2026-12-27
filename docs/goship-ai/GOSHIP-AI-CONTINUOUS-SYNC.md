# GoShip AI — La synchronisation continue (Phase 6)

> **Statut : candidat de développement, commencé et terminé le 16/12/2026 sur la CI et des bases jetables
> (incréments 1 à 4).** Autorisation du propriétaire :
> « installer la Phase 4 et la Phase 5 sur le projet d'essai E, puis commencer la Phase 6 ». Périmètre
> de la feuille de route : **CI et bases jetables** ; le projet d'essai E seulement sur autorisation
> nommée ; jamais la préproduction ni la production sans autorisation écrite. Plan détaillé :
> `GOSHIP-AI-LIVING-KNOWLEDGE-PLAN.md` §9 à §12 (critères P6-1 à P6-6).

## 1. Le but

La base de connaissances ne doit pas prendre de retard sur le code. Quand un onglet, une fonction, une
permission, une règle métier, une procédure ou une page légale change, les fiches qui en parlent doivent
être retrouvées, relues et, si besoin, réécrites — **par une personne**, avec la décision écrite du
propriétaire quand c'est une règle métier. Le moteur prépare ; il ne publie jamais.

## 2. Les règles que le moteur ne franchit pas (plan §9.3)

- Il ne pose jamais `VERIFIED`, ne change jamais une fiche `sensible`, n'arbitre jamais un conflit.
- Un changement de code n'est jamais une décision : une règle métier changée pose `decision_requise`
  et rien n'est publié sans la référence de la décision du propriétaire.
- Il n'écrit dans aucune table opérationnelle, n'appelle aucune fonction d'écriture métier, ne lit
  aucune donnée de client.
- Il ne contacte aucun fournisseur en CI ; il n'écrit hors d'une base jetable que sur autorisation
  (import éteint par défaut).

## 3. Les incréments

| # | Incrément | État au 16/12/2026 | Livrable |
|---|---|---|---|
| 1 | **Détection** : relevé du dépôt, catalogue PostgreSQL avant / après sur base jetable, carte des dépendances, classement, propositions DRAFT, résumé et avis de la CI | **fait** (CI et base jetable) : `synchro.py`, `connaissances.yml`, banc 52/52 | `GOSHIP-AI-CHANGE-DETECTION.md` |
| 2 | Analyse d'impact et propositions dans la base : tables `connaissances_changements` et `connaissances_propositions`, `connaissances_noter_changement` (rôle technique `goship_connaissances_synchro`), versions traçables, `decision_requise` jamais baissée | **fait** (base jetable ; « Continuer la Phase 6 », 16/12/2026) : `goship-ai-synchro.sql`, `synchro.py --lot`, banc 88/88 | `GOSHIP-AI-KNOWLEDGE-VERSIONING.md` |
| 3 | Validation et publication alignée : contrôles automatiques d'une proposition (§10.5), non-régression de la recherche, mise en service selon l'environnement, import éteint par défaut | **fait** (base jetable et CI ; « Finir la Phase 6 », 16/12/2026) : `VALIDATION_FAILED` dans `goship-ai-synchro.sql`, `--recherche` du banc et `--recherche-avant/-apres` du moteur (job `connaissances.yml`), `noter_changement.py` et `connaissances-envoi.yml` **éteints**, banc 112/112 | `GOSHIP-AI-KNOWLEDGE-VERSIONING.md` §4 |
| 4 | Surveillance et retour arrière : fiches suspendues, périmées, en conflit ; procédure éprouvée | **fait** (base jetable ; même jour) : `connaissances_surveillance` dans `goship-ai-synchro.sql`, banc 127/127 (section G) | `GOSHIP-AI-ROLLBACK-PROCEDURE.md` |

Ce que les incréments couvrent des critères du plan :

| Critère | État |
|---|---|
| P6-1 — un changement de chaque catégorie produit une proposition traçable vers sa cause et ses fiches | **éprouvé** (banc, section C ; catalogue, section D) ; depuis l'incrément 2, la proposition est aussi notée dans une base jetable, liée à la version du moment et à la version qui y répond (section E) |
| P6-2 — une règle métier ne publie rien et pose `decision_requise` | **éprouvé** (tarifs dans la base et dans la copie démo, permission d'un rôle, droit d'exécution, règle d'accès) ; dans la base, `decision_requise` n'est jamais baissée et la proposition ne se ferme qu'avec une version « décision requise » ou la référence d'une décision écrite (section E) |
| P6-3 — seule une connaissance validée et alignée devient active ; une dépendance disparue suspend la fiche | **éprouvé** : la suspension et la mise en service par environnement sont dans la base depuis la Phase 2 (`connaissance_servable`, banc des connaissances) ; le moteur **signale** une dépendance disparue (classe `suppression`) ; depuis l'incrément 3, une proposition ne se ferme qu'avec une version qui passe les contrôles automatiques, et la lecture de l'équipe dit si la fiche est servie ici (section E) ; la recherche ne régresse pas d'un état à l'autre (section F, job) |
| P6-4 — historique et retour arrière | **éprouvé** (section G) : retour à une version antérieure par une nouvelle version, approuvée par une autre personne, rien d'effacé, tout au journal ; suspension puis retour du code ; procédure écrite (`GOSHIP-AI-ROLLBACK-PROCEDURE.md`) |
| P6-5 — rien hors de la base jetable sans autorisation, aucun fournisseur en CI, aucune permission | **éprouvé** pour la détection (banc, section A ; workflow `contents: read`, sans secret) et pour l'incrément 2 (le moteur écrit le lot dans un fichier, ne l'envoie à aucune base ; le rôle technique est né sans connexion ; `permissions_du_role` non touchée) ; l'envoi de l'incrément 3 est **éteint** (variable non posée), jamais sur une pull request, rôle technique seulement, environnement « essai » seulement (sections A et E) |
| P6-6 — fiches périmées, suspendues ou en conflit signalées | **éprouvé** : le job signale les fiches touchées, les règles sans fiche et les reculs de la recherche ; la base, par `connaissances_surveillance`, les fiches suspendues ici (et ce qui leur manque), en conflit, non revues, les propositions anciennes et les décisions en attente (section G). La ligne de `controle-integrite.sql` reste une décision |

## 4. Comment s'en servir aujourd'hui

- **Dans une pull request** : ouvrir le résumé du job « Connaissances de GoShip AI ». S'il liste des fiches,
  les relire dans la même pull request (ou en ouvrir une) ; pour une règle métier, demander la décision
  écrite du propriétaire avant de soumettre la fiche dans la base.
- **En local** : `python3 outils/goship-ai/synchro.py detecter --avant origin/main` (le dépôt seul), ou
  avec `--catalogue-avant` / `--catalogue-apres` les relevés faits par
  `python3 outils/essais-services/essai-goship-ai-synchro.py --catalogue REF F.json` (base jetable), et
  `--recherche-avant` / `--recherche-apres` ceux de `… --recherche REF F.json` (questions de référence).
- **La carte** des dépendances : `python3 outils/goship-ai/synchro.py carte`.
- **Après la mise en ligne** (27/12/2026, demande du propriétaire « préparer puis approuver ») : les fiches
  changées dans la pull request partent avec le site (`assets/js/connaissances-lot.js`, écrit par
  `connaissances.py demo`). À l'ouverture de l'onglet « Fiches de l'assistant », l'encart « Mises à jour du
  site » liste celles qui diffèrent de la base (`connaissances_ecarts_lot` : nouvelle, texte changé, ou
  modifiée à l'écran — celle-ci n'est jamais cochée d'office, l'import remplacerait son texte). « Importer
  les fiches cochées » (`connaissances_importer_equipe`, motif obligatoire) les place EN ATTENTE ; rien
  n'est servi avant l'approbation d'une personne, qui retire d'office l'ancienne version. Les valeurs qui
  changent (tarif, frais) restent des repères lus en direct : elles n'ont pas besoin d'une nouvelle version.

## 5. Les décisions qui restent au propriétaire

- L'envoi vers le projet d'essai E (écrit, éteint) : installer `goship-ai-synchro.sql` sur E, ouvrir la
  connexion du rôle technique, poser le secret `CONNAISSANCES_DB_URL` (environnement GitHub `goship-ai-essai`)
  et la variable `SYNCHRO_CONNAISSANCES` — autorisation nommée pour chaque geste. La préproduction et la
  production : une autorisation écrite, puis une pull request qui ajoute l'environnement à
  `ENVIRONNEMENTS_PERMIS` (plan §10.4).
- Une ligne de `controle-integrite.sql` pour les fiches suspendues (plan §9.2, étape 9) : décision.
- La rédaction par un fournisseur d'IA d'un texte proposé (`ia_proposee`) : après la décision A3,
  jamais approuvable sans relecture humaine.
