# GoShip AI — catalogue des questions et des lectures (Phase 3)

> **Statut : Phase 3, à revoir.** Base jetable seulement (autorisation du 15/12/2026). Source :
> `outils/goship-ai/sql/goship-ai-donnees.sql` (base) et
> `outils/goship-ai/supabase/functions/_shared/catalogue.mjs` (Edge). Les deux listes sont
> comparées par les bancs : un outil de l'Edge appelle toujours `assistant_<nom>`.

## 1. Les questions du cahier et leur outil

| Question (objectif D) | Outil | Réponse |
|---|---|---|
| Combien de clients actifs ? | `clients_situation` | `actifs` : clients avec au moins un colis reçu pendant la période (définition d'Analytics), comparés à la période précédente ; demande `reports.view` |
| Combien de colis reçus aujourd'hui / ce mois ? | `colis_situation` (`periode` = `aujourdhui` / `mois`) | `recus_periode`, `poids_recu_periode_lb` |
| Combien de colis en attente de livraison ? | `colis_situation` | `maintenant.en_cours_non_livres` et `par_statut` |
| Quels colis sont en retard ? | `colis_a_traiter` (`liste` = `sans_mouvement`) | colis non livrés sans événement depuis N jours, les plus anciens d'abord ; la définition est dans la réponse |
| Quelles factures restent impayées ? | `factures_impayees` | nombre, reste dû, en retard, partielles, les plus urgentes |
| Quel est le revenu d'une période ? | `finances_periode` (USD, Analytics) ; `comptabilite` `resultat` (DOP, écritures publiées) | facturé, encaissé, reste ; ou produits, charges, résultat |
| Que disent les états comptables ? | `comptabilite` (`resultat`, `bilan`, `tresorerie`) | les états du centre comptable, tels quels |
| Comment ce mois se compare-t-il au précédent ? | `comparer_periodes` | chaque mesure : `actuel`, `precedent`, `ecart`, `variation_pct`, `tendance` |
| Que s'est-il passé pendant une période ? | `activite_periode` | étapes des colis et journal des modifications, totaux et plus récentes |

Une question qu'aucun outil ne couvre (prévision, classement du personnel, donnée d'un fournisseur,
requête libre) reçoit « je n'ai pas cette information ».

## 2. Paramètres communs

- `p_contexte` : toujours `equipe` (posé par l'Edge, jamais par le modèle).
- **Période** : `aujourdhui`, `7j`, `30j`, `mois` (du 1er à aujourd'hui), `mois_precedent`, `annee`
  (du 1er janvier à aujourd'hui), `personnalise` (avec `debut` et `fin`, 367 jours au plus, fin après
  début). Jours de Santo Domingo (`bornes_periode`, la règle du tableau de bord). Des dates avec un
  autre code que `personnalise` sont refusées (`INVALID_PERIOD`) ; `3m`, `6m`, `12m` d'Analytics ne
  sont pas ouverts à l'assistant.
- **Dates** : `AAAA-MM-JJ` (schéma de l'Edge, type `date` de la base).
- **Limites de liste** : 1 à 25 (`INVALID_INPUT` au-delà).
- **Période précédente** (comparaisons) : `mois` → le mois précédent jusqu'au même jour ; `annee` →
  l'année précédente jusqu'au même jour ; sinon le même nombre de jours, juste avant
  (`bornes_analytics`).

## 3. Les huit outils

### 3.1 `colis_situation` — `assistant_colis_situation(p_contexte, p_periode = 'aujourdhui', p_debut, p_fin)`

- Permission : `shipments.view`. Source : `vue_generale` (`supabase-tableau-de-bord.sql`), partie
  `colis`, la même que la vue générale du tableau de bord.
- `donnees` : `recus_periode`, `poids_recu_periode_lb`, `livres_periode`, `maintenant` {`total`,
  `en_cours_non_livres`, `par_statut` (huit statuts), `action_requise`, `sans_mouvement_7_jours`},
  `definitions`.
- Limite rendue : le détail jour par jour n'est pas rendu.

### 3.2 `colis_a_traiter` — `assistant_colis_a_traiter(p_contexte, p_liste = 'sans_mouvement', p_jours = 7, p_limite = 10)`

- Permission : `shipments.view`. Source : `colis_a_traiter` (`supabase-tableau-de-bord.sql`).
- `p_liste` : `sans_mouvement` (non livrés, sans événement depuis `p_jours`, 1 à 365) ou
  `action_requise` (statut incident). Les plus anciens d'abord.
- `donnees.colis[]` : `numero`, `statut`, `lieu`, `destination`, `pays_destination`, `poids_lb`,
  `recu_le`, `dernier_mouvement`, `depuis`, `jours`, `note` (200 signes), `client` {`code`, `nom`}
  avec `clients.view` seulement. Jamais le téléphone.
- Limites : « Liste tronquée : 10 sur 42 colis, les plus anciens d'abord. »

### 3.3 `clients_situation` — `assistant_clients_situation(p_contexte, p_periode = 'mois', p_debut, p_fin)`

- Permission : `clients.view`. Sources : `vue_generale` (partie `clients`) ; avec `reports.view`,
  `analytics_clients` sans ses lignes.
- `donnees` : `inscrits`, `nouveaux_periode`, `avec_colis_en_cours` ; avec `reports.view` : `actifs`,
  `inactifs`, `segments` (1 colis, 2 à 4, 5 ou plus), `colis_par_client_actif`.
- Sans `reports.view` : `parties_masquees` = `actifs, inactifs, segments (reports.view)`.
- Aucune liste nominative.

### 3.4 `factures_impayees` — `assistant_factures_impayees(p_contexte, p_tri = 'echeance', p_limite = 10)`

- Permission : `invoices.view`. Source : `factures` lues par les définitions de
  `supabase-finances.sql` (`etat_paiement`, `paye_usd`, `solde_usd`) ; maintenant, pas de période.
- Ouverte = non annulée et solde > 0. `p_tri` : `echeance` (la plus proche ou dépassée d'abord, sans
  échéance à la fin), `solde` (la plus grosse d'abord), `anciennete` (la plus ancienne d'abord).
- `donnees` : `factures_ouvertes`, `reste_du`, `par_etat` {`a_payer`, `partielle`, `en_retard`},
  `montant_en_retard`, `factures[]` {`numero`, `etat`, `montant`, `paye`, `solde`, `emise_le`,
  `echeance_le`, `client` avec `clients.view`}.

### 3.5 `finances_periode` — `assistant_finances_periode(p_contexte, p_periode = 'mois', p_debut, p_fin)`

- Permission : `reports.view`. Source : `analytics_finances` (`supabase-analytics.sql`), en USD.
- `donnees` : `facture`, `encaisse`, `reste`, `factures_emises` (comparés à la période précédente),
  `frais_service`, `transport`, `par_moyen`, `creances` (dont âge 0–30, 31–60, 61–90, 90+),
  `creances_fin`, et `depenses`, `dettes`, `resultat` = `{"suivi": false}`.
- Limite rendue : dépenses, dettes et résultat ne sont pas suivis par Analytics ; la comptabilité les
  tient (outil `comptabilite`).

### 3.6 `comparer_periodes` — `assistant_comparer_periodes(p_contexte, p_periode = 'mois', p_debut, p_fin)`

- Permission : `reports.view`. Source : `analytics_synthese`.
- `donnees` : `mesures` (reçus, poids, expédiés, disponibles, livrés, actions requises, nouveaux
  clients, factures émises, facturé, reste, paiements, encaissé, scans), `moyennes`, `clients_total`,
  `creances_fin`, `colis_maintenant`. Chaque mesure : `actuel`, `precedent`, `ecart`, `variation_pct`
  (`null` contre zéro), `tendance`.

### 3.7 `comptabilite` — `assistant_comptabilite(p_contexte, p_etat, p_du, p_au)`

- Permission : `accounting.view`. Montants en **DOP**, écritures publiées seulement.
- `resultat` : `compta_resultat(du, au)` ; par défaut du 1er du mois de `au` à `au` ; 367 jours au plus.
- `bilan` : `compta_bilan(au)` ; `au` seulement (aujourd'hui par défaut).
- `tresorerie` : `compta_tresorerie()` ; aucune date.
- Limites rendues : DOP, brouillons comptés à part, plan comptable de départ à valider par un
  comptable. Sans le module comptable : `{"suivi": false}`.

### 3.8 `activite_periode` — `assistant_activite_periode(p_contexte, p_periode = 'aujourdhui', p_debut, p_fin, p_limite = 10)`

- Permission : `reports.view`. Source : `rapport_donnees` (`supabase-rapports.sql`), sections
  `evenements` et `activite`, avec ses filtres de lecture du journal.
- `donnees` : `statistiques` {`etapes_des_colis`, `journal`}, `etapes_des_colis` {`total`, `lignes[]`
  : `le`, `colis`, `type`, `de`, `vers`, `lieu`, `note`, `auteur`, `annule`}, `journal` {`total`,
  `lignes[]` : `le`, `action`, `entite`, `reference`, `auteur`, `auteur_role`}. Les plus récentes
  d'abord ; jamais le contenu avant / après.

## 4. Codes d'erreur

| Code | Quand |
|---|---|
| `INVALID_PERIOD` | code de période inconnu, dates avec un code autre que `personnalise`, dates manquantes, fin avant début, plus de 367 jours ; bilan avec `du` ; trésorerie avec une date |
| `INVALID_INPUT` | liste, tri ou état inconnu ; limite hors de 1 à 25 ; jours hors de 1 à 365 |
| `PERMISSION_DENIED` | permission du module absente, client sur l'assistant de l'équipe, double authentification manquante |
| `TOOL_NOT_ALLOWED` | contexte `client` |
| `CONTEXT_MISMATCH` | contexte demandé différent de l'en-tête |
| `INVALID_TOOL_INPUT` | (Edge) entrée du modèle hors du schéma, avant tout appel |

## 5. Ajouter un outil

1. Une fonction `assistant_<nom>` dans `goship-ai-donnees.sql` : `assistant_d_exiger(p_contexte,
   '<permission>')` en premier, puis une lecture **existante** et `assistant_d_reponse(...)`. Aucun
   SQL dynamique, aucun paramètre texte libre.
2. Ses droits (section 4 du fichier) et le contrôle (`8` → `9`).
3. Son entrée dans `catalogue.mjs` (`contextes: ['equipe']`, permission, schéma strict).
4. Ses essais : banc Python (droits, lecture seule, bornes, chiffres égaux à la lecture existante) et
   test Node.
5. Ce catalogue, `GOSHIP-AI-DATA-PERMISSIONS.md`, et une autorisation écrite pour toute installation
   ailleurs que sur une base jetable.
