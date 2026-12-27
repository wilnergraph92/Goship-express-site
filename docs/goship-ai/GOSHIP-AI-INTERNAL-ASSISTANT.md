# GoShip AI — l'assistant interne de l'équipe (Phase 4)

> **Statut : candidat de développement.** Autorisation du propriétaire du 15/12/2026 : Phase 4
> « base jetable et mode démo » (code, essais sur base jetable, interface éprouvée en mode
> démonstration dans un navigateur d'essai ; aucun fournisseur d'IA ; rien en préproduction ni en
> production). Le SQL de la formation et la fonction `assistant-equipe` (champ `mode`) sont installés
> depuis le 16/12/2026 sur le projet d'essai E (`GOSHIP-AI-ESSAIS-PROJET-ESSAI.md` sections 25 à 32) ; le panneau n'y est pas branché. Ce document décrit ce qui est fait et ce qui reste à autoriser.

## 1. Ce que l'employé voit

Un bouton dans la barre du haut du tableau de bord (`[data-action="assistant"]`, icône de message)
ouvre un panneau à droite (`<aside data-assistant>`, source `outils/generateur/pages/admin.html`,
logique `assets/js/assistant.js`, style `assets/css/tableau.css`, apparence sombre comprise). Le
panneau rappelle le **module ouvert**, c'est-à-dire l'onglet du tableau de bord que l'employé
regarde (événement `goship:vue` d'`admin.js`), et offre quatre façons d'aider :

| Onglet | Ce qu'il fait | D'où vient la réponse |
|---|---|---|
| **Demander** | une question libre | fonction Edge `assistant-equipe` (`API.assistant.demander`) ; sans fournisseur : `MODEL_UNAVAILABLE`, dit tel quel |
| **Apprendre** | les leçons du module de formation | `formation_module` (base) |
| **Guider** | les étapes, une par ligne, avec leur « pourquoi » ; une case par étape | `formation_module`, `formation_noter_etape` |
| **S'entraîner** | un cas pratique et ses questions ; « Corriger » | `formation_repondre` : **la base corrige** |

Sous les onglets, une zone « Votre question » envoie la question avec le **mode** de l'onglet ouvert
(`apprendre`, `guider`, `entrainer`, rien pour « Demander ») et le module ouvert.

## 2. Ce que l'assistant ne fait jamais

- Il **n'exécute rien** : il n'appuie sur aucun bouton, ne remplit aucun formulaire, ne crée, ne
  modifie, n'approuve, n'envoie ni ne paie rien. Les consignes du modèle le disent
  (`consignes.mjs`, `FORMATION_EQUIPE`), mais la vraie garantie est ailleurs : le rôle
  `goship_assistant` n'a que des lectures (Phase 1), et les fonctions de formation n'écrivent que la
  progression de l'employé (tables séparées, aucune table opérationnelle).
- Il **n'invente pas** une procédure : sans fiche vérifiée, il le dit en une phrase et renvoie à un
  gérant ou à l'administrateur. En démonstration et tant qu'aucun fournisseur n'est branché,
  « Demander » ne rend aucune réponse : le panneau affiche la phrase `MODEL_UNAVAILABLE`.
- Il **ne donne aucun droit** : le catalogue de formation est filtré par la permission de chaque
  module (`peut()`), et la base revérifie chaque lecture. Un employé sans `payments.create` ne voit
  pas, et ne peut pas ouvrir, le module de l'encaissement.
- Il **ne change aucune règle** : prix, tarifs, frais, règles légales, fiscales, de sécurité ou
  d'affaires restent dans la base ; un module de formation ne contient aucun montant (refusé par
  `formation.py verifier`).

## 3. Le contrat de l'Edge (champ `mode`)

`docs/goship-ai/GOSHIP-AI-API-SPECIFICATION.md`, §2 : le corps accepte un champ facultatif `mode`
(`apprendre`, `guider`, `entrainer` ou `null`), **pour l'équipe seulement**. Une autre valeur, ou un
mode envoyé à `assistant-client`, rend 400 `INVALID_REQUEST` avant tout appel à la base. Le mode change
les consignes données au modèle (`MODES_EQUIPE`), **jamais** les outils proposés ni les droits
(`essai-goship-ai-noyau.mjs`, « Phase 4 : le mode de formation… »). Le champ `module` (existant)
porte l'onglet ouvert.

## 4. Quand le bouton apparaît

`assistant.js` ne fait rien, et le bouton reste caché, sauf si :

1. le site est en **mode démonstration** (`API.mode === 'demo'`), **ou** `config.js` porte
   `assistantEquipe: true` — **posé en production le 26/12/2026** (décision écrite du propriétaire ; formation
   installée et fonctions Edge déployées sur ce projet ; les trois modules importés et approuvés par le
   propriétaire le même jour, depuis l'écran « Modules de formation », voir § 4 bis) ;
2. **et** le compte connecté est de l'équipe (`API.permissions()` : `equipe` et `shipments.view`, la
   même condition que `formation_exiger_equipe` dans la base).

Ce n'est qu'un masquage : chaque lecture est revérifiée par la base.

### 4 bis. Importer et approuver les modules depuis le tableau de bord (26/12/2026)

Apprendre, Guider et S'entraîner ne servent que des modules **VÉRIFIÉS**. Depuis le 26/12/2026
(demande du propriétaire), l'onglet « Fiches de l'assistant » (`settings.manage`) a une section
**« Modules de formation »** (`assets/js/formation-modules.js`) :

1. **« Importer les modules »** lit le lot publié avec le site, `assets/js/formation-lot.js`
   (écrit par `outils/goship-ai/formation.py demo`, contrôlé par `formation.py verifier` en CI : il
   doit égaler les modules de `docs/goship-ai/formation/`, sans brouillon de traduction), montre la
   liste et le transmet tel quel à `formation_importer` avec un motif ; chaque module devient une
   version **BROUILLON** (un module identique à sa dernière version : « déjà à jour ») ;
2. la liste vient de `formation_a_valider` ; un clic ouvre le module **entier** (résumé, leçons,
   étapes et leur raison, cas pratique, questions avec la bonne réponse marquée et l'explication,
   source) ;
3. **« Approuver »** (`formation_approuver`) ou **« Refuser »** (`formation_retirer`), motif
   obligatoire (5 caractères au moins) dans les deux cas, journalisés par la base.

La page ne décide de rien (droit, motif, forme du lot, transition : la base). Le lot publié rend
les bonnes réponses lisibles en ligne, comme dans le dépôt public : elles ne sont pas un secret, la
base corrige. En démonstration, la section dit que cette gouvernance se fait sur la vraie base
(`DEMO_FORMATION`). Bancs : `essai-goship-ai-formation.py` (il vérifie que le lot publié est le lot
importé et écrit les vraies réponses, clé `gouvernance`), puis `essai-formation-modules-navigateur.mjs`.

**Fait en production le 26/12/2026.** Le propriétaire a importé le lot depuis cet écran, puis approuvé
les trois modules (`colis.enregistrer`, `factures.encaisser`, `prealertes.traiter`, version 1,
VERIFIE). Le journal de la base garde l'import et les trois approbations (`formation.import`,
`formation.approbation`), avec leur motif. Une relecture de la base de production, en lecture
seule, a montré que les empreintes des trois versions servies sont identiques à celles du lot
du dépôt, calculées sur la base jetable des bancs.

**Le 27/12/2026**, même chemin pour les 18 modules écrits le 26/12/2026 (un ou plusieurs par onglet,
liste dans `GOSHIP-AI-EMPLOYEE-TRAINING.md` § 1) : publiés avec le site (PR 147), importés puis approuvés
un par un par le propriétaire (VERIFIE, version 1). Les trois premiers modules n'ont pas changé. Relecture
de la base de production en lecture seule : les 21 empreintes servies sont identiques à celles du contenu
du dépôt.

## 5. Les données : `API.admin.formation` et `API.assistant`

`assets/js/api.js` :

- `FORMATION_FONCTIONS` / `formationBase(appelBase)` : `catalogue(onglet, langue)`,
  `module(code, langue)`, `noterEtape(code, etape, faite, langue)`, `repondre(code, reponses, langue)`,
  et pour l'administration `suivi()`, `importer(lot, motif)`, `aValider()`, `approuver(id, motif)`,
  `retirer(id, motif)` — un appel par fonction `formation_*` de
  `outils/goship-ai/sql/goship-ai-formation.sql`.
- `formationDemo(...)` : la **copie démo**, règle par règle (permission du module, langue de repli,
  ordre du catalogue, contenu sans bonnes réponses, correction, seuil, 30 tentatives par jour, mêmes
  codes d'erreur). Elle lit `outils/goship-ai/formation-demo.js` (généré par
  `outils/goship-ai/formation.py demo`, jamais publié) et garde la progression dans ce navigateur
  (`gse-formation-demo`). La gouvernance (suivi, import, relecture, approbation, retrait) n'y est pas
  simulée : `DEMO_FORMATION`. Le catalogue démo porte `demo: true` et le panneau affiche « Ces modules
  de formation ne sont pas encore validés par le propriétaire ».
- `assistantBase()` : `demander(corps)` envoie seulement les champs du contrat à
  `<supabaseUrl>/functions/v1/assistant-equipe`, avec le jeton de la session et la clé publique ;
  jamais une autre clé. `assistantDemo` répond `MODEL_UNAVAILABLE` (aucun modèle en démonstration) ;
  `offAPI` refuse.

## 6. Langues

Les phrases fixes du panneau sont dans `outils/traductions/tableau.txt` (45 lignes) avec leurs trois
traductions (`en.json`, `es.json`, `ht.json`), puis `traduire.py`. Les modules sont demandés dans la
langue du tableau de bord ; sans traduction approuvée, la base rend le français avec
`langue_de_repli: true`, et le panneau dit « Contenu en français : pas encore traduit ». Les trois
modules du dépôt n'existent qu'en français.

## 7. Ce qui reste à autoriser

| Étape | État |
|---|---|
| Installer `goship-ai-formation.sql` sur le projet d'essai E | fait le 16/12/2026 |
| Poser `assistantEquipe: true` sur un site configuré | **fait en production le 26/12/2026** (décision du propriétaire) |
| Valider le contenu des trois modules (propriétaire) | validé par écrit le 23/12/2026 |
| Importer et approuver les trois modules en production | **fait le 26/12/2026** par le propriétaire, depuis l'écran « Modules de formation » (§ 4 bis) |
| Importer et approuver les 18 modules de chaque onglet en production | **fait le 27/12/2026** par le propriétaire, même écran (§ 4 bis) |
| Traduire les modules (anglais, espagnol, créole) | brouillons dans le dépôt, à relire ; le créole par une personne de langue maternelle |
| Brancher un fournisseur d'IA (questions libres) | non autorisé |
| Préproduction | non autorisé |

Voir aussi `GOSHIP-AI-EMPLOYEE-TRAINING.md` (les modules et leur gouvernance) et
`GOSHIP-AI-TRAINING-TESTS.md` (les bancs).
