# Centre comptable — avis et plan de travail

Rédigé le 01/12/2026, avant toute ligne de code. Cahier des charges :
`ACCOUNTING_CENTER_MASTER_PROMPTS.md` (même dossier, copie mot pour mot du fichier
remis par le propriétaire). Ce plan dit **comment** chaque phase sera construite dans
ce dépôt et **comment** elle sera vérifiée. Il ne remplace pas le cahier des charges.

Le dossier `docs/` n'est jamais publié (`deploy.yml`, `--exclude 'docs'`).

---

## 1. Ce que le dépôt a déjà (relevé du 01/12/2026)

| Besoin du cahier | Existant | Fichier |
|---|---|---|
| Clients | `clients` (code `GSE-…`, rôle) | `supabase.sql` |
| Colis, poids exact | `colis.poids`, `prix_usd`, `tarif_lb_usd`, `prix_fixe_usd` | `supabase-services.sql` |
| Calcul du prix | `prix_transport(poids, tarif)` = `round(poids × tarif, 2)` — **aucun arrondi du poids** (pas de `ceil`) | `supabase-services.sql` l. 140 |
| Tarif | `tarifs()` **fixe** : 5 $/lb, frais de service 10 $ — pas de tarif daté, pas de promotion 4,90 $ | `supabase-services.sql` l. 128 ; copie `api.js` (`TARIF_LB_DEFAUT`) |
| Factures | `factures`, `facture_lignes`, `evenements_facturation`, numéros, annulation, regroupement, frais de service | `supabase-facturation.sql`, `-finances`, `-regroupement`, `-frais-service`, `-corrections` |
| Paiements | `paiements` : une ligne par encaissement, idempotence, annulation motivée — **en USD seulement** (`montant_usd`), même pour MonCash, NatCash, Azul | `supabase-finances.sql` l. 134 |
| Rôles | `client`, `employe`, `gerant`, `admin` ; permissions par `permissions_du_role` / `peut()` ; double authentification de l'équipe | `supabase.sql` partie 4, `supabase-double-auth.sql` |
| Journal d'audit | `journal_audit`, immuable (`journal_immuable`), motif | `supabase-corrections.sql` |
| Tableau de bord | onglets `data-onglet-vue`, groupe « Finance » (Factures, Analytics, Rapport) | `admin.html`, `admin.js`, `tableau.css` |
| Rapports, périodes | jours de Santo Domingo (`bornes_periode`, `rapport_bornes`) | `supabase-tableau-de-bord.sql`, `-rapports` |
| Sauvegarde / restauration | `pg_dump` quotidien + épreuve de restauration sur base jetable | `sauvegarde.yml`, `outils/production/` |
| Bancs d'essai | Postgres jetable (`pgserver`), aucun accès à la base de production | `outils/essais-services/` |

**N'existe pas encore** : plan comptable, écritures en partie double, devises autres
que l'USD, taux de change, fournisseurs / transporteur, factures fournisseurs,
dépenses, comptes de banque, rapprochement, clôture de période, NCF / ITBIS.

Banc de référence lancé le 01/12/2026 : `essai-finances.py` → **151 vérifications,
151 réussies** (Python 3.12 + `pgserver` dans un environnement virtuel, historique git
complet requis : le banc relit une ancienne version des migrations).

---

## 2. Avis sur le cahier des charges

**Solide.** Les règles de fond sont justes et rejoignent celles du projet : la base
fait foi, rien ne se supprime (on extourne), idempotence, poids exact, montants
figés, pas d'envoi réel, pas de production sans accord. Le module peut s'y greffer
sans créer de doublon : il **lit** colis, factures et paiements et **écrit** ses
propres écritures.

**Points à corriger ou à décider avant de coder** (aucun ne bloque la Phase 1) :

1. **La devise fonctionnelle DOP arrive trop tard (Phase 4).** Toute écriture postée
   doit être équilibrée en DOP ; or les factures sont en USD. Sans taux, rien ne
   peut être posté. → La table des taux et l'instantané de taux passent en
   **Phase 1** ; une écriture USD sans taux vérifié reste « en attente de taux »,
   jamais postée avec un taux deviné.
2. **Les paiements ne gardent pas la devise réellement reçue.** Un paiement MonCash
   ou Azul est saisi en USD. Pour la trésorerie et le rapprochement bancaire, il faut
   la devise et le montant d'origine. → Phase 3/4 : colonnes ajoutées à `paiements`
   (facultatives, l'existant garde sa forme), jamais de réécriture des anciens.
3. **La promotion 4,90 $/lb change le prix facturé aux clients** — ce n'est pas de la
   comptabilité, c'est la facturation en production. Elle est dans le cahier
   jusqu'au 31/12/2026 (aujourd'hui : 01/12). Questions : est-elle déjà appliquée à la
   main (tarif colis par colis) ? Quelle date compte : réception du colis ou création
   de la facture ? Toutes destinations et tous modes (aérien, maritime) ?
4. **Le frais de service de 10 $** n'apparaît pas dans le cahier ; il existe et doit
   avoir son compte de produit.
5. **Le coût transporteur 169 DOP/lb** : vaut-il pour Haïti comme pour Santo Domingo,
   en aérien comme en maritime ? Le transporteur facture-t-il colis par colis ou au
   poids total d'un envoi (souvent arrondi chez lui) ? → On propose : coût **estimé**
   par colis à la réception (provision), puis rapproché de la vraie facture du
   transporteur ; l'écart est une écriture visible, jamais un recalcul.
6. **Moment de constatation du produit** (à valider par le comptable) : à l'émission
   de la facture (comptabilité d'engagement) plutôt qu'au paiement. Le module doit le
   rendre réglable, pas le coder en dur.
7. **Date de bascule et soldes d'ouverture** : les factures et paiements antérieurs ne
   sont pas repassés un par un ; une écriture d'ouverture contrôlée, à une date
   choisie, puis tout ce qui suit est posté automatiquement.
8. **Rôles** : il n'existe pas de rôle « comptable ». Proposition : de nouvelles
   permissions `accounting.*` (voir § 4) données à `admin` ; `gerant` en lecture ;
   `employe` rien. Un rôle `comptable` peut être ajouté plus tard sans rien casser.
9. **Mode démo** : la règle du projet veut chaque méthode `API.admin` en double. Un
   moteur comptable complet en `localStorage` serait une seconde comptabilité à
   maintenir. Proposition : copie démo **en lecture** (formes de réponse comparées par
   un banc), écritures démo simples, et un bandeau « données de démonstration ».
10. **Fiscalité DGII** : NCF, ITBIS, 606/607 seront des **brouillons pour le
    comptable**, taux et règles en table datée, jamais transmis. Goship Express SRL
    émet-il déjà des NCF ? Sinon la Phase 6 se limite à préparer les données.
11. Détail : la liste du § 6 du cahier répète sept lignes (754 à 760) ; sans effet.

---

## 3. Conventions de construction (celles du dépôt)

- Migrations `outils/supabase-compta*.sql`, ajoutées en fin de `outils/migrations.txt`,
  **rejouables** (`if not exists`, aucune suppression), commentées en français.
- Tables comptables fermées (RLS sans règle directe) ; lecture et écriture par des
  fonctions `security definer` qui appellent `exiger_permission`. Erreurs
  `erreur_metier('CODE', 'phrase')`.
- Montants `numeric` (jamais `float`), arrondi au centime par devise, poids `numeric`
  intact.
- Écritures postées immuables (déclencheur, comme `journal_immuable`) ; correction =
  extourne liée + nouvelle écriture.
- Chaque source opérationnelle (facture, paiement, colis, dépense) a une **clé
  unique** `source_type + source_id + nature` : rejouer ne double rien.
- Page : `assets/js/compta.js` (ES5, IIFE, `var`), onglet `admin.html#comptabilite`
  dans le groupe Finance, textes dans `outils/traductions/tableau.txt` + trois
  traductions + `traduire.py`, ligne sombre pour chaque couleur ajoutée.
- `api.js` : `API.compta.*`, dans les deux implémentations.
- Bancs : `essai-compta*.py` (base) et `essai-compta.js` (démo), sur Postgres jetable.
  **Jamais** la base de production, jamais d'envoi réel.
- Branche de travail, une phase = un ou plusieurs commits ; rien ne part sur `main`
  (donc en ligne) sans accord.

---

## 4. Permissions proposées

| Permission | admin | gerant | employe | client |
|---|---|---|---|---|
| `accounting.view` (rapports, grand livre, soldes) | oui | oui | — | — |
| `accounting.post` (créer, poster, extourner une écriture manuelle) | oui | — | — | — |
| `accounting.manage` (plan comptable, tarifs datés, taux de change) | oui | — | — | — |
| `accounting.close` (clôturer / rouvrir une période) | oui | — | — | — |
| `expenses.create` (saisir une dépense) | oui | oui | — | — |
| `expenses.approve` (approuver, poster une dépense) | oui | — | — | — |
| `bank.reconcile` (rapprochement bancaire) | oui | — | — | — |
| `tax.view` / `tax.manage` (centre fiscal) | oui | — / — | — | — |

Ajoutées à `permissions_du_role` (`supabase.sql` fait foi), à `PERMISSIONS_DES_ROLES`
(`api.js`) et éprouvées par `essai-permissions.py` / `.js`. Toutes sous double
authentification (règle de `peut()` déjà en place).

---

## 5. Les phases, et comment chacune est vérifiée

Chaque phase suit : **construire → tester → corriger → retester**. Une phase n'est
« faite » que si ses essais ont tourné et réussi ; le résultat est écrit dans
`TEST_RESULTS.md` avec la date et le nombre de vérifications.

### Phase 0 — Carte d'intégration
- **Livrable** : `INTEGRATION_MAP.md` (le § 1 ci-dessus, complété : clés, colonnes,
  déclencheurs à écouter).
- **Vérification** : bancs existants relancés comme référence (`essai-services`,
  `-finances`, `-frais`, `-permissions`, `-tableau`, `-rapports`) ; résultats notés.

### Phase 1 — Fondation comptable (+ taux de change de base)
- **Livrable** : `supabase-compta.sql` — devises (USD, DOP, HTG), taux de change datés
  (sens « DOP pour 1 USD », source, vérifié oui/non), plan comptable (classes,
  comptes de départ à valider par le comptable), exercices et périodes (ouverte,
  clôturée), écritures et lignes (brouillon, postée, extournée), clé de source unique,
  `poster_ecriture`, `extourner_ecriture`, journal.
- **Essais** (`essai-compta.py`) :
  - écriture déséquilibrée refusée ; équilibrée postée ;
  - écriture postée : `UPDATE` / `DELETE` refusés, même par un administrateur ;
  - extourne : lignes inversées, lien vers l'originale, double extourne refusée ;
  - période clôturée : aucune écriture ordinaire ;
  - même clé de source deux fois → une seule écriture (et deux appels simultanés) ;
  - montant USD sans taux vérifié → refusé à la publication, jamais deviné ;
  - chaque rôle : client, employé, gérant, admin, visiteur (`anon`) — lecture et
    écriture refusées ou permises selon § 4 ; lecture directe des tables refusée ;
  - migration rejouée deux fois sans erreur ni doublon.

### Phase 2 — Moteur produit / coût transporteur
- **Livrable** : `supabase-compta-tarifs.sql` — grille de tarifs datée (client : 5,00
  $/lb ; promotion 4,90 $/lb jusqu'au 31/12/2026 inclus ; transporteur : 169 DOP/lb),
  par destination et mode si le propriétaire le confirme ; instantané du tarif choisi
  sur la facture / le colis ; écritures automatiques au bon événement.
  **Le branchement de la promotion sur le prix réel des colis attend l'accord écrit
  du propriétaire** (il change ce que paient les clients).
- **Essais** (`essai-compta-tarifs.py`, `.js` pour l'aperçu démo) :
  - 10 lb : 50,00 $ / 1 690,00 DOP ; promo 49,00 $ ;
  - 10,3 lb : 51,50 $ / 1 740,70 DOP ; promo 50,47 $ ;
  - 10,75 lb et 11 lb restent tels quels ;
  - 31/12/2026 23:59 (Santo Domingo) → promo ; 01/01/2027 00:00 → 5,00 $ ;
  - recherche dans le code : aucun `ceil` / `Math.ceil` sur le chemin du prix ;
  - un tarif modifié ne change aucune facture existante ;
  - même colis traité deux fois → un seul produit, un seul coût ;
  - devises d'origine gardées (USD pour le produit, DOP pour le coût).

### Phase 3 — Factures, encaissements, fournisseurs, dépenses
- **Livrable** : `supabase-compta-operations.sql` — écritures nées des factures et
  paiements existants (déclencheurs AFTER sur `evenements_facturation` / `paiements`,
  aucune page ne poste) ; fournisseurs (dont le transporteur), factures fournisseurs,
  paiements fournisseurs ; dépenses (catégorie, devise, pièce jointe = référence,
  approbation) ; comptes de trésorerie (caisse, banques, MonCash, PayPal…).
- **Essais** (`essai-compta-operations.py`) :
  - paiement partiel puis solde : créance client = factures − paiements ;
  - paiement annulé (`annuler_paiement`) → extourne, jamais suppression ;
  - facture annulée → extourne du produit ;
  - regroupement / sortie de regroupement : aucun produit compté deux fois ;
  - frais de service : un seul produit, même ajouté puis retiré puis remis ;
  - dépense en double (même référence) refusée ; dépense non approuvée non postée ;
  - toutes les écritures produites sont équilibrées ;
  - **rien ne change dans `factures` ni `paiements`** (comparaison avant / après) ;
  - `essai-finances.py`, `essai-frais.py` toujours verts.

### Phase 4 — Multi-devise complet
- **Livrable** : saisie des taux (permission), devise et montant d'origine sur les
  paiements (colonnes facultatives), conversion en DOP par l'instantané, marge brute
  en DOP.
- **Essais** : conversion et sens du taux (USD→DOP, HTG→DOP, aller-retour) ; arrondi au
  centime ; un taux changé après coup ne modifie aucune écriture postée ; marge brute
  = produit DOP − coût DOP, jamais USD − DOP ; libellé « marge brute », jamais
  « bénéfice net ».

### Phase 5 — Interface dans le tableau de bord
- **Livrable** : onglet « Comptabilité » (groupe Finance) — vue d'ensemble, produits et
  coûts, marge brute, dépenses, créances / dettes, trésorerie, plan comptable, grand
  livre, rapports, export CSV (fonction de la base, pas un `reduce` de page).
- **Essais** : `essai-compta-navigateur.mjs` (Playwright, `config.js` vide, aucun appel
  `*.supabase.co`) — onglet visible selon le rôle, états vide / chargement / erreur /
  accès refusé, téléphone et ordinateur, clair et sombre, quatre langues ; formes démo
  = formes base ; bancs du tableau de bord existants toujours verts.

### Phase 6 — Centre fiscal (brouillon pour le comptable)
- **Livrable** : règles fiscales datées (ITBIS, retenues), séquences NCF **saisies**
  (jamais inventées), préparation 606 / 607 / 608 (et 609, 612, 613 si applicables),
  export marqué « Brouillon — à faire valider par un comptable ».
- **Essais** : aucun taux codé en dur (recherche) ; NCF manquant → avertissement, pas
  de valeur inventée ; export refusé sans `tax.view` ; mention « brouillon » présente ;
  aucun appel extérieur.

### Phase 7 — Rapprochement, clôture, contrôles
- **Livrable** : import de relevé bancaire (CSV), rapprochement (rapproché, non
  rapproché, doublon, écart), clôture / réouverture motivée de période, approbations,
  procédure de sauvegarde étendue aux tables comptables.
- **Essais** : rapprochement qui ne modifie ni le relevé ni l'écriture ; écart visible
  jusqu'à résolution ; période clôturée refusée ; trésorerie disponible ≠ créances ;
  `essai-production.py` (sauvegarde + restauration sur base jetable) avec des
  écritures comptables dedans, comptées avant / après.

### Phase 8 — Recette complète
- Les 17 parcours du cahier, de bout en bout, sur base jetable ; tous les bancs du
  dépôt ; documents `IMPLEMENTATION_STATUS.md`, `TEST_RESULTS.md`,
  `OPERATIONS_GUIDE.md`, `ACCOUNTANT_REVIEW.md` ; rapport final séparant : fait,
  éprouvé localement, non éprouvé, à faire valider par le comptable, à autoriser par
  le propriétaire, blocages de mise en production.

---

## 6. Ce qui reste interdit sans accord écrit du propriétaire

Migration sur la base de production, publication sur `main`, changement du prix réel
des colis (promotion), paiement ou remboursement réel, envoi d'un message ou d'une
facture, dépôt fiscal, suppression de données.
