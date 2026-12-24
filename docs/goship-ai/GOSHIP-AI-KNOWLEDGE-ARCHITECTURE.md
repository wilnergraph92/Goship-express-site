# GoShip AI — Architecture de la base de connaissances (Phase 2)

> **Candidat de développement.** Autorisation du propriétaire du 15/12/2026 : « j'autorise la phase 2
> sur base jetable » (décision K1 du plan). Tout ce qui est décrit ici s'installe **seulement** sur une
> base PostgreSQL jetable, par le banc `essai-goship-ai-connaissances.py` et la CI. Rien sur le projet
> d'essai E, rien en préproduction, rien en production, aucun fournisseur d'IA contacté. Le fichier SQL
> n'est pas dans `outils/migrations.txt`.
>
> Plan de référence : `GOSHIP-AI-LIVING-KNOWLEDGE-PLAN.md`. Gouvernance : `GOSHIP-AI-KNOWLEDGE-GOVERNANCE.md`.
> Inventaire des fiches : `GOSHIP-AI-KNOWLEDGE-INVENTORY.md`.

## 1. Ce qui a été construit

| Élément | Fichier | Rôle |
|---|---|---|
| Schéma et gouvernance | `outils/goship-ai/sql/goship-ai-connaissances.sql` | six tables fermées, machine à états, fonctions de l'équipe, import, recherche |
| Atelier du dépôt | `outils/goship-ai/connaissances.py` | vérifie les fiches Markdown (`verifier`), prépare le lot d'import (`lot`) |
| Premières fiches | `docs/goship-ai/connaissances/` | cinq fiches en français, à valider par le propriétaire |
| Jeu de questions | `docs/goship-ai/connaissances/questions-reference.json` | 38 questions (client, employé, administrateur ; fr, ht, en, es) |
| Banc | `outils/essais-services/essai-goship-ai-connaissances.py` | 185 vérifications, base jetable + vraie API PostgREST (section L : sans App Intelligence) |
| Noyau Edge | `outils/goship-ai/supabase/functions/_shared/noyau.mjs` | les sources de la réponse portent aussi la langue, le repli et la date de vérification |
| CI | `.github/workflows/essais.yml` | banc `goship-ai-connaissances` (avec PostgREST) ; `connaissances.py verifier` dans le job « Démonstration » |

L'écran de revue (incrément 6 du plan) **n'est pas construit** : la décision K3 n'est pas prise.
Aujourd'hui, approuver une fiche se fait en appelant les fonctions de l'équipe (sur base jetable : par
le banc).

## 2. Le modèle de données

Six tables, toutes avec RLS activé, **aucune règle**, aucun droit pour `anon`, `authenticated`,
`service_role`, `goship_assistant` ni le rôle d'import. On n'y entre que par les fonctions.

| Table | Contenu | Remarques |
|---|---|---|
| `connaissances_sources` | type de source, référence, **rang** (1 à 5, calculé), empreinte | hiérarchie du cahier §8.1 : décision du propriétaire (1), migration ou fonction SQL (2), code (3), documentation (4), page publique et traduction approuvée (5) |
| `connaissances` | l'**identité** d'une fiche : id, catégorie, module, audience, permission requise, sensibilité | immuable ; une audience changée = une autre fiche |
| `connaissances_versions` | chaque version : langue, numéro, titre, contenu, statut, origine, dates, auteur, relecteur, approbateur, référence de décision, motif | le contenu ne change jamais ; seul le statut avance |
| `connaissances_dependances` | ce dont la fiche dépend : fonction, table, colonne, permission, fichier, onglet, texte, réglage | obligatoire ou facultative ; `presente` relevé à l'import pour ce qui vit dans le dépôt |
| `connaissances_faits` | registre des **repères vivants** `{{...}}` | trois repères : `tarif_par_livre`, `tarif_normal`, `frais_service`, tous lus par `tarifs()` |
| `connaissances_validations` | verdicts des contrôles automatiques | immuable |

**Le plan prévoyait sept tables.** La septième, `connaissances_changements` (les changements détectés
dans le code), appartient au moteur de synchronisation : elle est reportée à la Phase 6.

Contraintes notables (tenues par la base, pas par une page) :

- une fiche `interne` a toujours une permission requise, et une fiche non interne n'en a jamais ;
- les catégories `tarifs`, `legal`, `fiscal`, `securite`, `permissions`, `politique` et
  `confidentialite` sont **toujours** `sensible` ;
- une `procedure` n'est jamais lue par un client (audience `interne` obligatoire) ;
- auteur ≠ approbateur ; une version `decision_requise` n'est approuvée qu'avec une référence de
  décision ; une version proposée par une IA (`ia_proposee`) n'est approuvée qu'après relecture par
  une personne (`relu_par`) ;
- une traduction désigne la version française dont elle part (`version_source`).

## 3. La machine à états

```
DRAFT ──soumettre──▶ PENDING_VALIDATION ──approuver──▶ VERIFIED ──déprécier──▶ DEPRECATED
                              │
                              └──refuser──▶ REJECTED
```

- Une version **naît toujours** en `DRAFT` (déclencheur `connaissance_version_nouvelle`), quel que soit
  ce que demande l'appelant.
- Une transition n'est acceptée que si la fonction de service a posé le drapeau de transaction
  `goship.connaissance_transition` (seule `connaissance_poser` le pose). Une écriture directe, même
  depuis le SQL Editor, est refusée (`KNOWLEDGE_RECORD_LOCKED`).
- Le contenu, le titre, la langue, l'auteur et l'empreinte d'une version ne changent jamais. Une
  approbation passée ne se réécrit pas.
- Approuver une nouvelle version déprécie l'ancienne version VERIFIED de la même fiche et de la même
  langue, au moment où la nouvelle entre en vigueur.
- **Revenir en arrière** (`connaissance_revenir`) crée une nouvelle version d'origine `retour`, qui
  suit la règle d'approbation de sa classe. On ne ressuscite jamais une version dépréciée.

## 4. Les fonctions

**Fonctions de l'équipe** (ouvertes à `authenticated` ; chacune vérifie sa porte, voir la gouvernance) :

| Fonction | Rôle |
|---|---|
| `connaissance_rediger(fiche, version)` | crée la fiche (première fois) et une version `DRAFT` |
| `connaissance_soumettre(version)` | lance les contrôles automatiques ; s'ils passent, `PENDING_VALIDATION` ; sinon rend `{ok: false, echecs}` |
| `connaissance_approuver(version, motif, reference_decision)` | `VERIFIED`, après avoir relancé les contrôles |
| `connaissance_refuser(version, motif)` | `REJECTED`, motif obligatoire |
| `connaissance_deprecier(version, motif)` | `DEPRECATED`, motif obligatoire |
| `connaissance_revenir(fiche, langue, numero, motif)` | nouvelle version `retour` du contenu choisi, puis soumission |
| `connaissances_a_revoir()` | versions soumises et brouillons, avec leurs échecs (sans le contenu) |
| `connaissance_fiche(fiche)` | une fiche, ses versions, leurs verdicts, sa source et son rang |
| `connaissances_sante()` | nombre par statut, fiches suspendues ici, traductions manquantes |

Chaque écriture est journalisée dans `journal_audit` (`connaissance.redaction`, `.soumission`,
`.approbation`, `.refus`, `.depreciation`, `.retour`, `.import`), avec le motif.

**Fonction d'import** : `connaissances_importer(lot)`, ouverte au seul rôle
`goship_connaissances_import` (voir §6).

**Recherche** : `assistant_rechercher_connaissances(contexte, question, langue, module, limite)` —
même signature qu'en Phase 1, ouverte au seul rôle `goship_assistant` (voir §5).

## 5. La recherche gouvernée

`goship-ai-connaissances.sql` **redéfinit** la fonction de recherche du noyau. Relancer
`goship-ai-noyau.sql` remet la version vide de la Phase 1 : il faut alors relancer ce fichier.

Ce qui est rendu, dans l'ordre des filtres :

1. **Audience** : contexte `client` → fiches `public` et `client` ; contexte `equipe` → aussi `interne`.
   Le contexte vient de l'en-tête vérifié par `assistant_exiger` (Phase 1) : un client qui envoie
   l'en-tête de l'équipe est refusé par la base (`PERMISSION_DENIED`).
2. **Permission** : une fiche `interne` n'est rendue que si `peut(permission_requise)` est vrai pour ce
   compte — double authentification comprise.
3. **Statut et date** : seules les versions `VERIFIED`, déjà en vigueur et pas encore finies ; pour
   chaque fiche et chaque langue, la dernière en vigueur.
4. **Conditions de service** : une fiche dont une dépendance obligatoire manque dans **cette** base
   est suspendue ici (`connaissance_servable`). Fonctions, tables, colonnes et permissions sont
   vérifiées en direct ; fichiers, onglets, textes et réglages d'après le relevé de l'import.
5. **Langue** : la langue demandée ; à défaut, le français, signalé par `langue_de_repli: true`.
6. **Plein texte** : configuration `simple` sur un texte normalisé (minuscules, sans accents) ;
   requête « OU » par préfixes, mots vides retirés. Une fiche doit couvrir **au moins deux mots
   utiles** de la question dès que celle-ci en compte trois (un seul mot commun ramenait des fiches
   sans rapport). En anglais et en espagnol, chaque mot de la question est aussi cherché par son
   équivalent français littéral (`connaissance_mots_francais`, un lexique fermé, ouvert à personne) :
   il sert à **trouver** la fiche, jamais à la traduire ; deux mots de même sens comptent pour un. Le
   créole n'a pas encore de lexique. Classement : rang plein texte + part des mots couverts + 0,5 pour le module courant.
7. **Faits vivants** : chaque `{{repere}}` est remplacé par la valeur lue **à cet instant** par
   `tarifs()` (« 5.00 USD »), et la fiche porte la liste des faits avec leur source et l'heure de
   lecture. Un repère inconnu, ou interdit pour ce contexte, devient « [information non disponible] ».

La fonction tourne dans la transaction en lecture seule imposée par le noyau : elle n'écrit rien
(pas de table temporaire ; une CTE).

Forme de réponse :

```json
{
  "etat": "ok | aucune_fiche | base_vide",
  "audience": "client",
  "source": "connaissances_versions",
  "lu_le": "2026-12-15T…",
  "fiches": [{
    "id": "client.achats.annoncer", "titre": "…", "extrait": "… (4 000 signes au plus)",
    "source": {"type": "fichier_code", "reference": "…", "rang": 3},
    "categorie": "prealerte", "audience": "client", "langue": "fr", "langue_de_repli": false,
    "version": 1, "statut": "VERIFIED", "verifie_le": "…", "en_vigueur_le": "…",
    "faits": [{"repere": "tarif_par_livre", "valeur": "5.00", "unite": "USD", "source": "tarifs()", "lu_le": "…"}]
  }]
}
```

## 6. L'import depuis le dépôt

Les fiches s'écrivent en Markdown dans `docs/goship-ai/connaissances/` et se relisent par pull request.

- `python3 outils/goship-ai/connaissances.py verifier` : contrôle chaque fiche (en-tête complet, mêmes
  expressions que la base, aucune donnée personnelle, repères connus, dépendances présentes dans le
  dépôt). Il refuse un en-tête qui contient `statut` : **le dépôt ne pose jamais un statut**. Il ne lit
  jamais `config.js`.
- `python3 outils/goship-ai/connaissances.py lot` : écrit le lot JSON (fiches, relevé du dépôt,
  commit, empreinte de la source).
- `connaissances_importer(lot)` : sous le rôle `goship_connaissances_import` (sans connexion, sans
  héritage, deux connexions au plus, 60 s par requête). Français d'abord, puis traductions ; une
  version dont l'empreinte n'a pas changé est sautée (rejouer le même lot ne crée rien) ; les
  contrôles passent → `PENDING_VALIDATION`, sinon le brouillon reste avec ses échecs. **Le rôle
  d'import ne peut jamais poser `VERIFIED`.**

## 7. Ordre et rejeu

- Ordre : toute la chaîne de `migrations.txt`, puis `goship-ai-noyau.sql`, puis
  `goship-ai-connaissances.sql`.
- Rejouable : `create … if not exists`, `create or replace`, aucune suppression. Le banc l'installe
  deux fois et vérifie que rien ne change.
- Le fichier ne touche **ni** `permissions_du_role` **ni** ses recopies, ni aucune table
  opérationnelle (le banc compare la matrice des permissions et les tables existantes avant et après).

## 8. Ce qui reste à faire avant tout autre environnement

- Ajouter le rôle `goship_connaissances_import` à `controle-securite.sql` (section des rôles
  techniques, comme `goship_import_stores`) et à `restaurer.sh` (recréé sans connexion). Non fait :
  ces deux fichiers sont partagés avec la production, et leur changement demande sa propre étape.
- Ajouter les fonctions de l'équipe à la liste du contrôle de sécurité, le jour où le fichier entre
  dans la chaîne.
- Décider K2 (permissions `knowledge.*`) : seule `connaissance_droit()` changera.
- Décider K3 (écran de revue).
