# GoShip AI — la formation des employés (Phase 4)

> **Statut : candidat de développement**, base jetable et mode démo seulement (autorisation du
> 15/12/2026). `outils/goship-ai/sql/goship-ai-formation.sql` n'est **pas** dans
> `outils/migrations.txt` ; il est installé sur les bases jetables des bancs et, depuis le 16/12/2026,
> sur le projet d'essai E (autorisation de ce jour, `GOSHIP-AI-ESSAIS-PROJET-ESSAI.md` sections 25 à 32), puis, le 26/12/2026,
> en production (aucune préproduction). Les trois modules du dépôt ont été **validés par écrit par le propriétaire le 23/12/2026**,
> après relecture de `GOSHIP-AI-RELECTURE-PROPRIETAIRE.md`, et **approuvés sur le projet d'essai E** (VERIFIE, empreintes
> contrôlées, `GOSHIP-AI-ESSAIS-PROJET-ESSAI.md` sections 33 à 40), puis **en production le 26/12/2026** par le propriétaire,
> depuis l'écran « Modules de formation » du tableau de bord (`GOSHIP-AI-INTERNAL-ASSISTANT.md` § 4 bis : mêmes empreintes que le
> lot du dépôt). Toute autre base demandera sa propre approbation, avec les mêmes empreintes.

## 1. Les modules

Un module de formation correspond à une tâche d'un onglet du tableau de bord. Il vit dans
`docs/goship-ai/formation/<code>.json` :

| Champ | Règle |
|---|---|
| `code` | `onglet.tache` (ex. `colis.enregistrer`), le nom du fichier |
| `langue` | `fr`, `en`, `es` ou `ht` |
| `onglet` | l'onglet du tableau de bord (`data-onglet-vue`) |
| `permission` | une permission de `permissions_du_role('admin')` : seuls les rôles qui l'ont voient le module |
| `titre`, `resume`, `source` | textes ; `source` dit d'où vient chaque règle (CLAUDE.md, migration, formulaire) |
| `seuil` | note de réussite, 50 à 100 (80 par défaut) |
| `contenu.lecons` | leçons (titre, texte) — mode « Apprendre » |
| `contenu.etapes` | étapes (texte, pourquoi) — mode « Guider » |
| `contenu.scenario` | cas pratique (titre, texte) — mode « S'entraîner » |
| `contenu.questions` | questions (id, question, choix, bonne, explication) |

Aucun **montant** n'est écrit dans un module : un tarif ou un frais change dans la base, pas dans la
formation (`formation.py verifier` le refuse). Aucun champ `statut` : un module naît toujours en
brouillon.

Modules du dépôt (français ; validés le 23/12/2026, approuvés sur E, puis en production le 26/12/2026) :

| Code | Onglet | Permission | Leçons | Étapes | Questions |
|---|---|---|---|---|---|
| `colis.enregistrer` | colis | `shipments.create` | 4 | 8 | 5 |
| `factures.encaisser` | factures | `payments.create` | 3 | 6 | 5 |
| `prealertes.traiter` | prealertes | `shipments.view` | 4 | 4 | 4 |

Modules du dépôt écrits le 26/12/2026 à la demande du propriétaire (un ou plusieurs par onglet du
tableau de bord, chacun relu contre l'écran et les règles de la base), publiés avec le site le même
jour : **importés et approuvés en production par le propriétaire le 27/12/2026**, dans sa session,
depuis l'écran « Modules de formation » (VERIFIE, version 1). Une relecture de la base de production,
en lecture seule, a montré que les empreintes des 21 versions servies sont identiques à celles que donne
le contenu du dépôt. App Intelligence (réservé au titulaire
propriétaire, sans permission de rôle) et le Communication Center (pas en production) n'ont pas de
module.

| Code | Onglet | Permission | Leçons | Étapes | Questions |
|---|---|---|---|---|---|
| `analytics.lire` | analytics | `reports.view` | 5 | 6 | 6 |
| `apercu.lire` | apercu | `shipments.view` | 6 | 7 | 6 |
| `clients.consulter` | clients | `clients.view` | 6 | 6 | 6 |
| `colis.corriger` | colis | `shipments.edit` | 6 | 8 | 7 |
| `colis.statut` | colis | `shipments.change_status` | 6 | 8 | 7 |
| `colis.trouver` | colis | `shipments.view` | 6 | 7 | 6 |
| `comptabilite.consulter` | comptabilite | `accounting.view` | 7 | 7 | 7 |
| `connaissances.gouverner` | connaissances | `settings.manage` | 5 | 7 | 6 |
| `equipe.gerer` | equipe | `users.view` | 5 | 7 | 6 |
| `factures.corriger` | factures | `invoices.edit` | 7 | 8 | 7 |
| `factures.creer` | factures | `invoices.create` | 8 | 9 | 7 |
| `factures.regrouper` | factures | `invoices.create` | 6 | 8 | 6 |
| `prealertes.gerer` | prealertes | `shipments.edit` | 5 | 7 | 6 |
| `programmes.gerer` | programmes | `programs.view` | 6 | 6 | 6 |
| `rapports.produire` | rapports | `reports.view` | 6 | 7 | 6 |
| `scanner.poste` | scanner | `shipments.scan` | 7 | 9 | 8 |
| `suivi.transporteurs` | suivi | `tracking.view` | 5 | 6 | 5 |
| `tableau.prise_en_main` | apercu | `shipments.view` | 8 | 8 | 8 |

## 2. L'atelier : `outils/goship-ai/formation.py`

    python3 outils/goship-ai/formation.py verifier   # forme, permissions, montants, copie démo à jour (CI)
    python3 outils/goship-ai/formation.py lot        # le lot à importer (formation_importer)
    python3 outils/goship-ai/formation.py demo       # régénère outils/goship-ai/formation-demo.js

`verifier` refait en Python les contrôles de la base (`formation_verifier_contenu`) et y ajoute ceux
du dépôt (nom du fichier = code, aucun montant, copie démo à jour).

## 3. La gouvernance dans la base

Trois tables **séparées** des données opérationnelles, fermées (RLS sans règle, aucun accès pour
`anon`, `authenticated`, `service_role` ni `goship_assistant`) :

- `formation_modules` : une ligne par **version** (`code`, `langue`, `numero`), contenu et empreinte
  SHA-256 figés à l'insertion ; statut `BROUILLON` → `VERIFIE` → `RETIRE`, par les seules fonctions de
  service. Rien ne s'efface (`TRAINING_RECORD_LOCKED`, même depuis le SQL Editor).
- `formation_progression` : par compte et module, les étapes cochées. Suit le compte en cascade.
- `formation_tentatives` : chaque questionnaire corrigé, **immuable**.

| Fonction | Qui | Ce qu'elle fait |
|---|---|---|
| `formation_importer(lot, motif)` | `settings.manage` | crée des BROUILLON ; un contenu identique rend `deja` ; journal `formation.import` |
| `formation_a_valider()` | `settings.manage` | les brouillons, **bonnes réponses comprises**, pour la relecture |
| `formation_approuver(id, motif)` | `settings.manage` | BROUILLON → VERIFIE ; l'ancienne version passe RETIRE ; journal `formation.approbation` |
| `formation_retirer(id, motif)` | `settings.manage` | → RETIRE ; journal `formation.retrait` |
| `formation_catalogue(onglet, langue)` | équipe (`shipments.view`) | les modules VERIFIE que le compte peut ouvrir, l'onglet ouvert d'abord, avec sa progression |
| `formation_module(code, langue)` | équipe + permission du module | leçons, étapes, scénario, questions **sans** bonne réponse ni explication |
| `formation_noter_etape(code, etape, faite, langue)` | idem | coche ou décoche une étape |
| `formation_repondre(code, reponses, langue)` | idem | la base corrige, note, garde la tentative ; 30 par module et par jour |
| `formation_suivi()` | `users.view` | qui a suivi quoi dans l'équipe (rôles qui ont `shipments.view`) |

Aucune note de formation n'entre dans `journal_audit` ni dans un dossier du personnel : le journal ne
garde que l'administration du contenu. `permissions_du_role` n'est pas touchée ; aucune fonction ne
teste un nom de rôle. Double authentification : celle du reste du tableau de bord (`peut()`).

## 4. Le parcours d'un module, du dépôt à l'employé

1. Écrire ou modifier `docs/goship-ai/formation/<code>.json` ; `formation.py verifier` puis `demo`.
2. Le propriétaire relit le contenu : `GOSHIP-AI-RELECTURE-PROPRIETAIRE.md` (`outils/goship-ai/relecture.py`), remis le
   16/12/2026 ; aucune décision n'est encore donnée pour les trois modules.
3. Sur une base autorisée : `formation_importer` avec le lot (`formation.py lot`), motif obligatoire.
4. L'administration relit (`formation_a_valider`) puis approuve (`formation_approuver`, motif).
5. L'employé voit le module dans le panneau de l'assistant (`GOSHIP-AI-INTERNAL-ASSISTANT.md`).

Une version révisée suit le même chemin ; la précédente reste servie jusqu'à l'approbation de la
nouvelle.
