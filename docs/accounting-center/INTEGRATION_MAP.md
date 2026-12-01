# Centre comptable — carte d'intégration (Phase 0)

Relevé du 01/12/2026, branche `claude/inspiring-hamilton-gqnyst`, d'après le code du dépôt
(pas d'après la base de production, jamais consultée). Le module **lit** les tables
opérationnelles et **écrit seulement les siennes**.

## 1. Entités réutilisées (sources de vérité)

| Entité | Table, clé | Colonnes utiles à la comptabilité | Définie dans |
|---|---|---|---|
| Client | `clients.id` (uuid = `auth.users.id`), `code` `GSE-…` | `role`, `pays`, `supprime_le` | `supabase.sql` |
| Colis | `colis.id`, `numero` | `poids_lb numeric(8,2)` (précision 0,01 lb, jamais arrondie à la livre), `service` (aerien, maritime, terrestre), `pays_destination` (HT, DO, US), `destination`, `recu_le`, `prix_usd`, `tarif_lb_usd`, `prix_fixe_usd` | `supabase.sql`, `-services` |
| Facture | `factures.id`, `numero` `FAC-AAAA-…` | `client_id`, `montant_usd` (arrêté à la création), `frais_service_usd`, `montant_paye_usd`, `statut` (a_payer, payee, annulee), `annulee_le`, `remplacee_par`, `rectifiee_le`, `cree_le` | `supabase.sql`, `-finances`, `-frais-service`, `-corrections` |
| Ligne de facture | `facture_lignes.id` | `facture_id`, `colis_id`, `montant_usd` | `supabase.sql` |
| Paiement | `paiements.id` | `facture_id`, `client_id`, `montant_usd`, `moyen` (paypal, banque, azul, moncash, natcash, especes…), `reference`, `paye_le`, `origine`, `cle_idempotence`, `annule_le`, `motif_annulation` | `supabase-finances.sql` |
| Événement de facturation | `evenements_facturation.id` | `type` : FACTURE_CREEE, FACTURE_ANNULEE, FACTURE_PAYEE, PAIEMENT_ENREGISTRE, PAIEMENT_ANNULE ; `facture_id`, `paiement_id`, `client_id`, `donnees` | `supabase-finances.sql` |
| Journal d'audit | `journal_audit.id` | `auteur_id`, `action`, `entite`, `entite_id`, `avant`, `apres`, `motif` ; immuable (`journal_immuable`) ; écrit par `auditer()` | `supabase-services.sql`, `-corrections` |

**Attention** : `factures.client_id` et `paiements.client_id` suivent `clients` en cascade
(`on delete cascade`). Les écritures comptables ne portent donc **aucune clé étrangère** vers
ces tables : elles gardent l'identifiant (référence stable) et une copie des montants. Une
ligne opérationnelle effacée par un administrateur Supabase n'efface jamais la comptabilité.

## 2. Ce qui existe en finances

- Prix : `prix_transport(poids, tarif)` = `round(poids × tarif, 2)` ; aucun `ceil` dans le
  chemin du prix (vérifié par recherche, base et `api.js`).
- Tarif : `tarifs()` fixe (5 $/lb, frais de service 10 $), copie démo `TARIF_LB_DEFAUT`.
  Pas de tarif daté ni de promotion : la Phase 2 les ajoutera **à côté**.
- Paiements en USD seulement, idempotents, annulables avec motif ; factures annulables, regroupables.
- Aucune notion de devise, de taux, de compte, de dépense, de fournisseur, de banque.

## 3. Modèles du dépôt suivis par le module

- Migrations `outils/supabase-*.sql` rejouables, listées dans `outils/migrations.txt` ;
  le module ajoute `supabase-compta.sql` en fin de chaîne.
- Tables fermées (RLS sans règle, `revoke all`), fonctions `security definer` avec
  `set search_path = ''`, `exiger_permission`, erreurs `erreur_metier(CODE, phrase)`.
- Permissions : `permissions_du_role` (`supabase.sql` fait foi), recopiée mot pour mot dans
  `supabase-naissance.sql`, `supabase-suivi-externe.sql` et `supabase-compta.sql` ; copie démo
  `PERMISSIONS_DES_ROLES` (`api.js`) ; bancs `essai-permissions.py`, `essai-programmes.py`,
  `essai-suivi-externe.py`, `essai-compta.py` comparent les copies. `peut()` exige la double
  authentification pour toute permission de l'équipe (`supabase-double-auth.sql`).
- Calendrier : jours de Santo Domingo (`America/Santo_Domingo`).
- Bancs : `outils/essais-services/`, Postgres jetable (`pgserver` 0.1.4, Python 3.12), un
  job par banc dans `.github/workflows/essais.yml`.

## 4. Correspondance des rôles

| Cahier des charges | Rôle GoShip | Permissions comptables (Phase 1) |
|---|---|---|
| Propriétaire / super-administrateur | `admin` | toutes |
| Administrateur comptable | `admin` (pas de rôle dédié pour l'instant) | toutes |
| Comptable | *à créer si besoin* (`comptable`) | — |
| Gérant / lecteur financier | `gerant` | `accounting.view`, `expenses.create` |
| Employé des opérations | `employe` | aucune |
| Client | `client` | aucune |

## 5. Points d'accroche de l'interface (Phase 5)

`admin.html` : onglets `data-onglet-vue` du groupe « Finance » (Factures, Analytics, Rapport),
`data-permission` pour masquer ; logique dans un nouveau `assets/js/compta.js` ; textes dans
`outils/traductions/tableau.txt` ; fiche commune `data-dialogue="fiche"`.

## 6. Conflits d'architecture relevés

1. Devise fonctionnelle DOP / facturation en USD : les taux de change entrent en Phase 1.
2. Paiements sans devise d'origine (MonCash, Azul) : colonnes facultatives en Phase 3/4.
3. Promotion 4,90 $/lb : change le prix réel des colis, attend l'accord écrit du propriétaire.
4. Mode démo : la Phase 1 n'ajoute aucune méthode à `API.admin` (rien à doubler) ; la copie
   démo viendra avec l'interface (Phase 5).
