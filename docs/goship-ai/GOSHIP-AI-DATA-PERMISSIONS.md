# GoShip AI — permissions des données (Phase 3)

> **Statut : Phase 3, à revoir.** Base jetable seulement (autorisation du 15/12/2026). Ce document
> décrit ce que le code fait ; il n'autorise aucune action. `permissions_du_role` (`supabase.sql`) et
> ses recopies ne sont **pas** modifiées : l'assistant lit avec les permissions que chaque rôle a déjà
> dans le tableau de bord.

## 1. Principe

L'assistant ne donne **aucun droit**. Il lit avec les permissions de la session de l'employé, double
authentification comprise, et chaque refus vient de la **base**, pas seulement de l'Edge :

1. l'Edge ne propose au modèle que les outils des permissions réelles de la session (lues par
   `assistant_ouvrir_tour`) ;
2. la fonction de la base revérifie le contexte et la permission (`assistant_d_exiger`) ;
3. la lecture existante revérifie sa propre permission (`exiger_permission`).

Un employé qui demande « quel est le revenu de ce mois ? » sans `reports.view` : l'outil ne lui est
pas proposé ; si le modèle le demande quand même, l'Edge rend `TOOL_NOT_ALLOWED` sans appeler la
base ; s'il contourne l'Edge, la base rend `PERMISSION_DENIED` (HTTP 403).

## 2. Qui lit quoi

Permissions des rôles d'après `permissions_du_role` (état du dépôt au 15/12/2026).

| Outil | Permission | Administrateur | Gérant | Employé | Client |
|---|---|:---:|:---:|:---:|:---:|
| `colis_situation` | `shipments.view` | oui | oui | oui | non |
| `colis_a_traiter` | `shipments.view` | oui | oui | oui | non |
| `clients_situation` | `clients.view` | oui | oui | oui, sans les actifs ni les segments | non |
| `factures_impayees` | `invoices.view` | oui | oui | oui | non |
| `finances_periode` | `reports.view` | oui | oui | **non** | non |
| `comparer_periodes` | `reports.view` | oui | oui | **non** | non |
| `comptabilite` | `accounting.view` | oui | oui | **non** | non |
| `activite_periode` | `reports.view` | oui | oui | **non** | non |

Éprouvé rôle par rôle par `essai-goship-ai-donnees.py` (section C) et par le banc Node (sections 1 à
4).

### Les refus, par cas

| Cas | Réponse | Où |
|---|---|---|
| Permission absente (employé et finances) | `PERMISSION_DENIED` (403) | base (`assistant_d_exiger`) ; l'Edge ne propose pas l'outil |
| Client avec l'en-tête de l'équipe | `PERMISSION_DENIED` | base (`assistant_exiger` : entrée de l'équipe) |
| Client dans son contexte | `TOOL_NOT_ALLOWED` | base ; l'Edge ne propose aucun de ces outils au client |
| En-tête « client », contexte « equipe » demandé | `CONTEXT_MISMATCH` | base |
| Compte connecté sans l'en-tête de l'assistant | `permission denied for function` (42501) | PostgreSQL : l'outil n'est ouvert qu'à `goship_assistant` |
| Visiteur | `permission denied for function` | PostgreSQL |
| Membre de l'équipe avec un appareil vérifié, session `aal1` | `PERMISSION_DENIED` | `peut()` (double authentification) ; lit en `aal2` |
| Compte supprimé | `PERMISSION_DENIED` | `assistant_refus` (Phase 1) |

## 3. Parties masquées

Une réponse ne contient que ce que la permission du compte ouvre ; ce qui est retiré est **nommé**
dans `parties_masquees`, pour que l'assistant dise « votre rôle ne donne pas accès à … » plutôt que
de laisser croire à un zéro.

| Outil | Partie | Permission qui l'ouvre |
|---|---|---|
| `clients_situation` | actifs, inactifs, segments | `reports.view` |
| `colis_a_traiter` | client (code et nom) | `clients.view` |
| `factures_impayees` | client (code et nom) | `clients.view` |
| `activite_periode` | lignes du journal par entité | celles de `rapport_donnees` (`shipments.view_history`, `invoices.view`, `payments.view`, `clients.view`, `users.view`, `audit_logs.view`) |

## 4. Données personnelles rendues

| Donnée | Rendue ? |
|---|---|
| Téléphone, e-mail, adresse, document d'identité, date de naissance | **jamais** |
| Code et nom du client | seulement avec `clients.view`, et seulement dans les listes de colis et de factures |
| Liste nominative des clients | **jamais** (aucun outil) |
| Nom de l'employé auteur d'une étape ou d'une modification | oui, dans `activite_periode` (comme l'onglet Rapports) |
| Contenu avant / après d'une modification (journal d'audit) | **jamais** |
| Notes et lieux saisis | oui, nettoyés (caractères de contrôle retirés) et coupés à 200 signes |

Le journal de l'assistant ne garde ni chiffre ni nom : outil, empreinte, durée, nombre de lignes.

## 5. Ce qui reste à décider

| N° | Question | Proposition | Qui décide |
|---|---|---|---|
| D3-1 | L'entrée de l'assistant de l'équipe reste-t-elle `shipments.view` (provisoire, K2) ou devient-elle une permission `assistant.use` ? | Garder `shipments.view` tant que l'assistant n'est pas en service ; `assistant.use` demande de toucher `permissions_du_role` et ses recopies | propriétaire |
| D3-2 | « Colis en retard » : la base n'a pas de date de livraison promise. | Garder « sans mouvement depuis N jours » (7 par défaut), dit dans chaque réponse | propriétaire |
| D3-3 | « Revenu » : encaissé (Analytics, USD) ou produits comptables (DOP) ? | Les deux, chacun sous sa permission ; la réponse dit lequel | propriétaire, avec le comptable |
| D3-4 | Un employé doit-il voir les noms des clients dans les factures impayées ? | Oui, comme dans le tableau de bord (`invoices.view` et `clients.view`) | propriétaire |
| D3-5 | Faut-il des outils de plus (Analytics des opérations, scanner, suivi des transporteurs) ? | Après la Phase 4, selon les vraies questions des employés | propriétaire |

Aucune de ces décisions ne bloque les essais sur base jetable.
