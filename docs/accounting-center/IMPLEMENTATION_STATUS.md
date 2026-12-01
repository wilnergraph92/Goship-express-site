# Centre comptable — état d'avancement

Mis à jour à chaque phase. Validation : **base jetable locale et CI seulement** ; rien
n'a été exécuté sur la base de production, rien n'est publié.

| Phase | État | Date |
|---|---|---|
| 0 — Carte d'intégration | **faite** (`INTEGRATION_MAP.md`) | 01/12/2026 |
| 1 — Fondation comptable (+ taux de change) | **faite, éprouvée en local** (`essai-compta.py`, 85/85) | 01/12/2026 |
| 2 — Moteur produit / coût transporteur | à faire — la promotion 4,90 $ attend l'accord écrit du propriétaire | |
| 3 — Factures, encaissements, fournisseurs, dépenses | à faire | |
| 4 — Multi-devise complet (devise d'origine des paiements) | à faire | |
| 5 — Interface du tableau de bord | à faire | |
| 6 — Centre fiscal | à faire | |
| 7 — Rapprochement, clôture, contrôles | à faire | |
| 8 — Recette complète | à faire | |

## Phase 1 — ce qui a été fait (01/12/2026)

**Fichiers**
- `outils/supabase-compta.sql` (nouveau, 40e de la chaîne `outils/migrations.txt`).
- `outils/supabase.sql`, `supabase-naissance.sql`, `supabase-suivi-externe.sql`,
  `assets/js/api.js` : permissions ajoutées à `permissions_du_role` / `PERMISSIONS_DES_ROLES`
  (quatre copies identiques, vérifiées par les bancs).
- `outils/production/controle-securite.sql` (témoin de la migration 40), `outils/production/sonder.sh`
  (témoin `compta_plan_comptable`), `docs/production/database.md` (ligne 40, « non exécutée en
  production »), `README.md` et `CLAUDE.md` (ordre de la chaîne, section du centre comptable).
- `outils/essais-services/essai-compta.py` (nouveau) ; job `compta` dans `.github/workflows/essais.yml`.

**Ce que fait la base**
- Devises `compta_devises` : DOP (devise de la comptabilité), USD, HTG.
- Taux `compta_taux_change` : « DOP pour 1 unité », date d'effet, source (manuel, banque_centrale,
  banque, fournisseur), statut (à vérifier, vérifié, retiré), référence obligatoire pour vérifier.
  Immuables ; un taux qui a servi ne se retire pas.
- Plan comptable `compta_comptes` : 18 comptes système de départ (**à valider par un comptable**),
  comptes ajoutés par `compta_creer_compte`, réservés ou non à une devise ; jamais effacés.
- Périodes `compta_periodes` (mois de Santo Domingo) : clôture / réouverture motivées.
- Écritures `compta_ecritures` / `compta_lignes` : brouillon → publiée (numéro, taux recopié, montant
  DOP, équilibre, arrondi) ; immuables une fois publiées ; extourne liée, une seule fois.
- Clé de source unique (`cle_source`) : la même opération ne donne jamais deux écritures, même en
  simultané.
- Lectures : `compta_plan_comptable`, `compta_ecriture`, `compta_ecritures` (filtres, 50 par page),
  `compta_balance` (publiées seulement, en DOP), `compta_taux_change`, `compta_periodes`.
- Journal : `compta.ecriture.*`, `compta.taux.*`, `compta.compte.*`, `compta.periode.*`.

**Limites connues**
- Aucune écriture automatique encore (factures, paiements : Phase 3 ; colis : Phase 2).
- Aucun écran : le module n'est utilisable que par les fonctions (Phase 5).
- Pas de copie démo : aucune méthode `API.admin` n'a été ajoutée.
- Un numéro d'écriture peut sauter (séquence PostgreSQL : une publication annulée consomme un
  numéro). À signaler au comptable ; une numérotation sans trou demanderait un compteur verrouillé.
- La date d'une écriture doit être aujourd'hui ou avant (jours de Santo Domingo).

**Prochaine étape** : Phase 2. Décisions attendues du propriétaire (voir `PLAN_DE_TRAVAIL.md` § 2) :
promotion 4,90 $ (accord, date qui compte, destinations), coût 169 DOP/lb (Haïti, maritime, mode de
facturation du transporteur), moment de constatation du produit, date de bascule.
