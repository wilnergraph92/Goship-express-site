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
| A1 | Fusionner le déplacement du cahier hors de la racine (mise en ligne débloquée) | propriétaire | toute mise en ligne |
| A2 | Réparer la copie externe des sauvegardes (`docs/audit-2026-12-14.md` §2.1) | propriétaire | toute nouvelle donnée en production |
| A3 | Choisir le fournisseur d'IA, ouvrir le compte, plafonner la dépense ; me dire où la clé sera rangée (jamais dans le dépôt ni le chat) | propriétaire | essais réels du modèle |
| A4 | Relever l'offre Supabase, les quotas des fonctions Edge et l'état des clés de signature JWT | propriétaire (ou moi avec une autorisation de lecture nommée) | choix final de la couche 2 |
| A5 | Autoriser l'usage du projet d'essai pour GoShip AI, ou décider de créer `goship-staging` | propriétaire | essais E |
| A6 | Durée de conservation des conversations et des dossiers ; ajout du fournisseur d'IA à la politique de confidentialité | propriétaire (avis juridique conseillé) | toute donnée client réelle |

---

## Phase 1 — Noyau central  *(J, puis E si autorisé)*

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

## Phase 2 — Base de connaissances  *(J/E)*

1. Tables `connaissances`, `connaissances_versions` ; statuts `VERIFIE`, `EN_VALIDATION`, `DEPRECIE`.
2. Script de synchronisation des fiches Markdown → table (refuse une fiche sans source ni statut).
3. Premières fiches, **rédigées puis soumises à votre validation** : services, adresse de Miami,
   pré-alerte, suivi, douane, livraison, facturation côté client (matière : pages publiques et base
   WhatsApp), puis un guide de chaque onglet du tableau de bord (le manque principal de l'audit).
4. Faits vivants (`{{tarif_par_livre}}` → `tarifs()`).
5. Détection des conflits et des manques ; recherche filtrée par audience, permission, langue, module.

Essais : une fiche `EN_VALIDATION` ou `DEPRECIE` n'est jamais citée comme actuelle ; une question sans
fiche donne « je n'ai pas cette information » ; jeu d'essais de questions dans les 4 langues.

Livrables : `GOSHIP-AI-KNOWLEDGE-ARCHITECTURE.md`, `-KNOWLEDGE-INVENTORY.md`, `-KNOWLEDGE-GOVERNANCE.md`.

---

## Phase 3 — Lecture des données en temps réel  *(J/E)*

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

---

## Phase 5 — Assistant client  *(J/E ; le mobile sur le profil d'essai)*

Widget du site et de « Mon compte », écran de l'application mobile, séparation stricte public / connecté,
quotas des visiteurs, demande de dossier de support.

Livrables : `GOSHIP-AI-CUSTOMER-ASSISTANT.md`, `-HUMAN-ESCALATION.md`, `-CUSTOMER-SECURITY.md`.

---

## Phase 6 — Synchronisation continue  *(CI)*

Contrôle sur chaque pull request : modules touchés → fiches à revoir passées `EN_VALIDATION` ;
proposition de mise à jour rédigée ; publication alignée sur l'installation en production ; retour à
la version précédente d'une fiche ; surveillance des fiches périmées.

Livrables : `GOSHIP-AI-CONTINUOUS-SYNC.md`, `-KNOWLEDGE-VERSIONING.md`, `-CHANGE-DETECTION.md`,
`-ROLLBACK-PROCEDURE.md`.

---

## Phase 7 — Support humain et alertes  *(J/E ; e-mail seulement après autorisation du Centre de communication en production)*

Dossiers, priorités, routage, file dans le tableau de bord, notification de l'équipe sans doublon,
reprise après panne d'un fournisseur.

Livrables : `GOSHIP-AI-SUPPORT-WORKFLOW.md`, `-NOTIFICATION-ARCHITECTURE.md`, `-ESCALATION-SECURITY.md`.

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
| `outils/supabase.sql`, `-naissance.sql`, `-suivi-externe.sql`, `-compta.sql` | permissions `assistant.*`, `support.*`, `training.view` dans `permissions_du_role` (recopies) | 1, 4, 7 |
| `outils/production/controle-securite.sql` | listes blanches et contrôles du rôle `goship_assistant` | 1 |
| `outils/generateur/pages/admin.html`, `build.py` | panneau et widget | 4, 5 |
| `outils/traductions/*` | textes de l'interface | 4, 5 |
| `confidentialite.html` (+ traductions) | fournisseur d'IA, conservation | avant 5 |
| `assets/js/api.js` | **aucun ajout à `API.admin` prévu** : l'assistant parle à sa fonction Edge, pas à la double implémentation démo / Supabase | — |
