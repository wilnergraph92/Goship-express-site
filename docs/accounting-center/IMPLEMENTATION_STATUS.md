# Centre comptable — état d'avancement

Mis à jour à chaque phase. Validation : **base jetable locale et CI seulement** ; rien
n'a été exécuté sur la base de production, rien n'est publié.

| Phase | État | Date |
|---|---|---|
| 0 — Carte d'intégration | **faite** (`INTEGRATION_MAP.md`) | 01/12/2026 |
| 1 — Fondation comptable (+ taux de change) | **faite, éprouvée en local** (`essai-compta.py`, 85/85) | 01/12/2026 |
| 2 — Moteur produit / coût transporteur (+ promotion réglable) | **faite, éprouvée en local** (`essai-compta-tarifs.py`, `.js`, `-navigateur.mjs`) | 01/12/2026 |
| 3a — Clients : créances, encaissements, revenu | **faite, éprouvée en local** (`essai-compta-clients.py`, 40/40) | 01/12/2026 |
| 3b — Fournisseurs, transporteur, dépenses, trésorerie | **faite, éprouvée en local** (`essai-compta-fournisseurs.py`, 43/43) | 01/12/2026 |
| 4 — Multi-devise complet (devise reçue, change réalisé, marge brute) | **faite, éprouvée en local** (`essai-compta-devises.py`, 39/39) | 01/12/2026 |
| 5 — Interface du tableau de bord | **faite, éprouvée en local** (`essai-compta-navigateur.mjs`, 32/32) | 01/12/2026 |
| 6 — Centre fiscal (préparation pour le comptable) | **faite, éprouvée en local** (`essai-compta-fiscal.py`, 55/55 ; navigateur 45/45) | 01/12/2026 |
| 7 — Rapprochement, états financiers, contrôles, clôture | **faite, éprouvée en local** (`essai-compta-rapprochement.py`, 43/43 ; navigateur 60/60 ; sauvegarde et restauration avec comptabilité) | 01/12/2026 |
| 8 — Recette complète, rapport de préparation | **faite, éprouvée en local** (`essai-compta-recette.py`, 32/32 ; toute la suite du dépôt, voir `TEST_RESULTS.md`) | 01/12/2026 |

## Rapport de préparation (Phase 8, 01/12/2026)

Tout ce qui suit a été vérifié sur des **bases jetables** (locales, et la CI de GitHub). **Aucune migration n'a été
exécutée sur la base de production, rien n'a été publié, aucun paiement, remboursement, message ni déclaration
fiscale n'a été envoyé** : la recette le vérifie (aucune requête HTTP sortante pendant tout le parcours).

### Fait
- Comptabilité en partie double en DOP, devises d'origine USD / DOP / HTG, taux vérifiés et figés à la publication,
  écritures immuables, extourne, périodes, idempotence (Phase 1).
- Promotion réglable, coût du transporteur 169 DOP/lb, instantané par colis au poids exact (Phase 2).
- Créances dès la facture, revenu à l'encaissement ; fournisseurs, transporteur, dépenses, trésorerie (Phase 3).
- Valeur historique, devise reçue, change réalisé, marge brute (« pas le bénéfice net ») (Phase 4).
- Onglet Comptabilité du tableau de bord, en quatre langues, sur téléphone ; démonstration sans aucun chiffre (Phase 5).
- Centre fiscal : préparation pour le comptable, jamais transmise (Phase 6).
- Rapprochement bancaire, compte de résultat, bilan, flux de trésorerie, grand livre, contrôles, avant clôture ;
  sauvegarde et restauration avec la comptabilité (Phase 7).
- Recette de bout en bout, « Nouvelle écriture » à l'écran (manque trouvé par la recette), guide d'exploitation (Phase 8).

### Éprouvé (bases jetables)
Les 17 parcours du cahier : `essai-compta-recette.py` (32/32) ; chaque phase a son banc ; tous les bancs du dépôt
relancés (`TEST_RESULTS.md`, 01/12/2026). Sauvegarde chiffrée → restauration d'une base qui contient de la
comptabilité : identique, équilibrée, toujours verrouillée (`essai-production.py`, et la CI avec rclone).

### Non éprouvé
- Rien sur la vraie base Supabase (volumes réels, temps de réponse, PostgREST de production, double authentification réelle).
- Un vrai relevé de banque dominicaine (Banco Popular, BHD…) : le lecteur CSV est éprouvé sur un fichier d'essai ;
  les colonnes d'une vraie banque sont à vérifier sur un premier export.
- `essai-programmes-navigateur.mjs` (il demande les dépendances de l'application mobile, absentes du conteneur ;
  sans lien avec la comptabilité).

### À faire valider par le comptable (`ACCOUNTANT_REVIEW.md`, 21 points + la liste fiscale)
Plan comptable ; revenu à l'encaissement et charge au paiement ; valeur historique et change réalisé (change latent
non fait) ; présentation du gain de change dans 6900 ; résultat non affecté (pas de clôture d'exercice vers 3200) ;
classement des flux ; séparation des tâches ; tout le centre fiscal (NCF émis ou non, ITBIS, 606 à 609, 612 / 613).

### Mise en production (01/12/2026, accord écrit du propriétaire)
- Sauvegarde à la demande de la production (`sauvegarde.yml`, copie chiffrée stockée et restauration d'épreuve
  réussies), **puis** migrations 40 à 46 exécutées une à une : chaque fichier lu par la base au commit `34af542`,
  exécuté seulement si son empreinte md5 est celle de la branche vérifiée, en une transaction ; chaque contrôle de fin
  de fichier conforme. Données opérationnelles inchangées (48 colis, 82 factures, 16 paiements) ; 0 écriture : la
  comptabilité n'est pas démarrée.
- Démarrage (01/12/2026), taux du jour et soldes d'ouverture : **saisis par le propriétaire** depuis l'onglet
  (décision du 01/12/2026), pour que le journal le nomme.

### À autoriser par le propriétaire (porte d'approbation du cahier, § 10)
1. Exécuter les migrations 40 à 46 sur la base de production (après une sauvegarde à la demande).
2. Publier le site (fusionner la branche sur `main`).
3. Fixer la date de démarrage de la comptabilité et saisir les soldes d'ouverture avec le comptable.

### Ce qui bloque la mise en production
- **L'accord écrit du propriétaire** pour les trois points ci-dessus (aucun blocage technique connu).
- **Avant de se fier aux chiffres** : la validation du plan comptable et des règles de constatation par un comptable,
  et un taux USD vérifié chaque jour (sans lui, les écritures en dollars attendent en brouillon — c'est voulu).
- **Avant tout usage fiscal** : la revue d'un comptable dominicain ; le logiciel ne déclare rien.

### Liste du propriétaire (« must-haves »)

| Exigence | État | Preuve |
|---|---|---|
| Livres et journaux | fait, éprouvé | `essai-compta.py`, grand livre (`essai-compta-rapprochement.py`) |
| Toutes les opérations enregistrées | fait, éprouvé | `essai-compta-clients.py`, `-fournisseurs.py`, recette |
| Revenus et dépenses | fait, éprouvé | recette (parcours 3, 6, 8) |
| Entrées et sorties d'argent | fait, éprouvé | flux de trésorerie (recette 11) |
| Compte de résultat | fait, éprouvé | `compta_resultat` = somme directe du grand livre |
| Flux de trésorerie | fait, éprouvé | ouverture + variation = clôture ; distinct du résultat |
| Trésorerie disponible par compte | fait, éprouvé | `compta_tresorerie_rapprochee` (sans créances, non rapproché visible) |
| Comptes clients, soldes, dettes | fait, éprouvé | créances par ancienneté, compte d'un client, concordance |
| Rapprochement bancaire | fait, éprouvé | rapproché, non rapproché, écart (recette 13) |
| Rapports fiscaux pour le comptable | fait, éprouvé (brouillon) | `essai-compta-fiscal.py` ; revue du comptable à faire |
| Journal d'audit (qui, quoi, quand) | fait, éprouvé | chaque geste au journal avec son auteur (recette 17) |
| Sécurité des données financières | fait, éprouvé | tables fermées, permissions, accès croisés refusés |
| Sauvegarde et restauration éprouvées | fait, éprouvé | `essai-production.py` (section F) |

### Liste croisée du cahier (§ 6)

| Point | Preuve |
|---|---|
| Poids exact, aucun arrondi à la livre | recette 1 (10,3 lb → 10,30 lb, 51,50 $) ; `essai-compta-tarifs.py` (aucun `ceil`) |
| 5,00 $/lb ; promotion 4,90 $/lb | recette 1 et 2 |
| Fin de promotion incluse le 31/12/2026 | recette 2 (23:59:59 → 4,90 ; 01/01/2027 → 5,00) |
| Coût transporteur 169 DOP/lb | recette 4 |
| Calculs décimaux | `numeric` partout ; montants au centime vérifiés dans chaque banc |
| DOP devise de la comptabilité ; USD, DOP, HTG gardés | `essai-compta.py`, `essai-compta-devises.py` |
| Sens et instantané du taux | recette 5 (62, taux vérifié référencé) |
| Un nouveau taux ne change pas le passé | recette 5 (empreinte identique après un taux à 65) |
| Chaque écriture publiée équilibrée | recette 17 ; contrôle `ECRITURES_DESEQUILIBREES` |
| Écriture publiée intouchable ; extourne | recette 9 et 17 ; `essai-compta.py` |
| Reprises sans doublon | recette 16 |
| Paiements partiels | recette 6 |
| Remboursement / annulation journalisés | recette 9 |
| Créances et dettes justes | recette 3, 6, 7 ; concordance |
| Marge brute après conversion, jamais « bénéfice net » | recette 11 |
| Résultat = grand livre de la période | `essai-compta-rapprochement.py` (somme directe) |
| Flux distincts du résultat | recette 11 |
| Trésorerie sans créances, non rapproché identifié | `essai-compta-rapprochement.py` (F) |
| Soldes clients = factures, paiements, annulations | concordance (recette 17) |
| Rapprochement : rapproché, non rapproché, écart | `essai-compta-rapprochement.py` (D, E) |
| Journal : auteur, date, action, changements | recette 17 ; `journal_audit` |
| Sauvegarde et restauration | `essai-production.py` |
| Fiscal réglable, marqué pour le comptable | `essai-compta-fiscal.py` |
| Autorisation côté base | chaque banc (section droits) ; recette 15 |
| Opérations GoShip intactes | toute la suite des bancs du dépôt |
| Aucune modification de production | aucun accès aux clés ; bases jetables ; aucune requête sortante |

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

## Décisions du propriétaire (01/12/2026)

1. Tarif normal 5 $/lb. La promotion (4,90 $/lb ou autre) **n'a pas de date fixée** : l'administrateur
   l'allume, la change ou l'éteint quand c'est nécessaire, réglage global (choisi parmi deux options).
2. Transporteur : 169 DOP/lb, **Haïti et République dominicaine**, colis par colis. Maritime : sur demande
   ou devis (aucun coût automatique).
3. ~~Revenu compté à la facture~~ — **remplacé le même jour** : le revenu se compte **à l'encaissement** ; la
   créance du client est suivie dès la facture (choix « créances suivies, revenu au paiement »).
4. Périodes : les **mois civils**, clôturés vers le 30 de chaque mois. La comptabilité démarre à une date que
   l'administrateur fixe (`compta_demarrer`), une seule fois.

## Phase 2 — ce qui a été fait (01/12/2026)

**Fichiers** : `outils/supabase-compta-tarifs.sql` (41e de la chaîne) ; `assets/js/api.js`
(`tarifEnVigueur`, `reglerPromotion`, `arreterPromotion` des deux côtés ; `reglesColis` démo prend le tarif
en vigueur) ; `assets/js/admin.js` (formulaire colis prérempli, aide « Promotion en cours », bloc « Tarif du
transport » de l'onglet Équipe, fenêtre `promotion`) ; `outils/generateur/pages/admin.html` → `admin.html` ;
22 textes dans `outils/traductions/` (en, es, ht) → `assets/js/tableau-textes.js` ; témoins de production
(`controle-securite.sql` 41, `sonder.sh`, `docs/production/database.md`) ; CI (jobs `compta-tarifs` et démo).

**Ce que fait la base**
- `tarifs_livre` : promotions (USD, globales) et tarifs du transporteur (DOP, par destination et mode),
  datés, jamais modifiés ni effacés (on arrête et on recrée), sans chevauchement.
- `tarifs()` rend le tarif en vigueur : la promotion allumée, sinon 5 $. `regles_colis` n'a pas changé.
- `calcul_envoi(poids, tarif client, tarif transporteur)` : produit et coût au poids exact.
- `compta_envois` : à la première facture d'un colis, instantané (poids, tarif, promotion, produit USD,
  tarif et coût du transporteur en DOP, date de facturation) ; regroupement = seule la facture suit ;
  immuable ; jamais d'échec de facture (`compta_anomalies`).
- Lectures : `historique_tarifs`, `compta_envois_liste` (accounting.view).

**Limites connues**
- Pas de rattrapage : les colis facturés avant l'installation n'ont pas d'instantané (date de bascule à fixer).
- Coût « à saisir » (maritime, destination sans tarif, poids absent) : sa saisie arrive en Phase 3.
- Aucune écriture comptable publiée encore : c'est la Phase 3 (produit, créance, coût, frais de service,
  annulations, regroupements, paiements).
- La page publique « Tarifs » dit toujours 5 $/lb : l'annonce d'une promotion sur le site est une décision
  du propriétaire, non faite ici.

## Phase 3a — ce qui a été fait (01/12/2026)

**Fichiers** : `outils/supabase-compta-clients.sql` (42e de la chaîne) ; banc `essai-compta-clients.py` ; témoins
de production (`controle-securite.sql` 42, `sonder.sh`, `docs/production/database.md`) ; job CI `compta-clients`.

**Ce que fait la base**
- Comptes ajoutés : 1190 Encaissements à classer, 2160 Revenus facturés à encaisser (à valider).
- `compta_reglages` : date de démarrage (`compta_demarrer`, accounting.manage, motif, fixée dès la première
  écriture automatique). Avant le démarrage, les déclencheurs ne font **rien**.
- `compta_moyens` : moyen de paiement → compte (espèces 1100 ; banque, Azul, transfert 1110 ; PayPal,
  MonCash, NatCash 1120 ; autre 1190), réglable (`compta_regler_moyen`).
- Facture (déclencheur différé) : créance par écart — débit 1200 / crédit 2160 ; annulée ou réduite : l'inverse.
  Factures d'avant le démarrage : leur reste dû, daté du démarrage.
- Paiement (déclencheur différé) : débit trésorerie / crédit 1200, et débit 2160 / crédit 4100, 4200, 4900
  au prorata (le dernier produit prend le reste : aucun centime perdu). Annulé : extourne au même taux.
- Écriture automatique sans taux vérifié ou dans un mois clôturé : brouillon, publié dès que possible (un taux
  vérifié déclenche `compta_publier_en_attente_interne` ; sinon `compta_publier_en_attente`).
- Jamais d'échec d'une facture ni d'un paiement : erreurs dans `compta_anomalies`, `compta_rattraper` répare.
- Lectures : `compta_etat`, `compta_compte_client` (reste dû = solde comptable), `compta_creances_agees`
  (0–30, 31–60, 61–90, > 90 jours ; total = compte 1200), `compta_anomalies_liste`.

**Limites connues**
- Les montants sont en USD ; la devise réellement reçue (MonCash en HTG, Azul en DOP) n'est pas encore
  saisie : Phase 4.
- Pas de remboursement (le système n'en a pas : un paiement s'annule).
- Le coût du transporteur, les dépenses et les banques : Phase 3b.

## Phase 3b — ce qui a été fait (01/12/2026)

**Fichiers** : `outils/supabase-compta-fournisseurs.sql` (43e de la chaîne) ; banc `essai-compta-fournisseurs.py` ;
témoins de production (`controle-securite.sql` 43, `sonder.sh`, `docs/production/database.md`) ; job CI.

**Règle des coûts** (miroir de la décision sur les revenus, **à faire valider par le comptable**) : facture
fournisseur = dette (débit 1390 Charges facturées à décaisser / crédit 2100), aucune charge ; paiement = débit
2100 / crédit trésorerie et débit charge / crédit 1390 ; dépense approuvée (déjà payée) = débit charge / crédit
trésorerie ; annulations = extourne.

**Ce que fait la base**
- `fournisseurs` (dont le transporteur : charge 5100 par défaut ; RNC saisi, jamais inventé).
- `factures_fournisseurs` : numéro du fournisseur unique par fournisseur (doublon refusé), clé d'idempotence,
  pièce jointe (référence), échéance ; colis du transporteur (`factures_fournisseurs_colis`, somme = facture,
  un colis sur une seule facture active) ; `compta_ecarts_transporteur` compare au coût calculé.
- `paiements_fournisseurs` : partiels, jamais de trop-payé, compte de trésorerie 11xx de la bonne devise ;
  annulation = extourne.
- `depenses` : soumises (`expenses.create`, gérant compris), approuvées ou rejetées avec motif
  (`expenses.approve`, administrateur), annulées ; doublon (bénéficiaire, référence, montant, date, devise) refusé.
- Rien ne s'efface (`RECORD_LOCKED`) ; `compta_rattraper_interne` reprend aussi ces documents.
- Lectures : `fournisseurs_liste`, `factures_fournisseurs_liste`, `compta_dettes_agees`, `depenses_liste`
  (par catégorie), `compta_tresorerie` (comptes 11xx, publié, par devise et en DOP, attentes).

**Limites connues**
- Un document daté d'avant le démarrage n'a pas d'écriture ; payé après, seule la charge est passée.
- L'approbation d'une dépense par la personne qui l'a soumise est permise (petite équipe) ; à revoir avec le
  comptable si une séparation stricte est voulue.
- Soldes d'ouverture de trésorerie (caisse, banques) : par une écriture « ouverture » saisie à la main
  (`compta_creer_ecriture`, origine `ouverture`) — à faire au démarrage réel.

## Phase 4 — ce qui a été fait (01/12/2026)

**Fichiers** : `outils/supabase-compta-devises.sql` (44e de la chaîne) ; banc `essai-compta-devises.py` ; témoins de
production (`controle-securite.sql` 44 et ses deux colonnes, `sonder.sh`, `docs/production/database.md`) ; job CI.

**Règles** (à faire valider par le comptable, voir `ACCOUNTANT_REVIEW.md`)
- Une créance ou une dette en devise garde sa **valeur historique** en DOP (taux du jour de la facture). La ligne
  qui la solde porte cette valeur (`dop_fixe`), au prorata ; le dernier règlement prend tout le reste : la créance
  d'une facture payée retombe à 0 en USD **et** en DOP.
- L'argent reçu ou versé est converti au taux vérifié du jour du paiement, dans la devise réellement reçue ; l'écart
  en DOP est un **gain ou une perte de change réalisé** (compte 6900, écritures `solde_change`).
- Revenu (et charge) à la valeur historique : le change n'entre jamais dans le chiffre d'affaires.
- `noter_devise_recue(paiement, devise, montant, note)` (`payments.create`) : MonCash en HTG, Azul en DOP ; l'écriture
  du paiement est extournée et refaite (`paiement:<id>:devise`), jamais modifiée ; une seule fois par paiement.
- Change **latent** (réévaluation des créances ouvertes en fin de mois) : **non fait**, la politique n'est pas définie.
- Un montant DOP fixé n'est accepté que des écritures de la base (drapeau `goship.compta_interne`) : une écriture
  saisie passe toujours par un taux vérifié.

**Lectures** : `compta_convertir` (par le DOP, sens et taux rendus, refus sans taux), `compta_change_realise`,
`compta_marge_brute` (en DOP, « Marge brute (pas le bénéfice net) » : comptabilisée sur les écritures publiées, et
estimation par colis facturés, dite comme telle).

**Redéfinies** (copies des précédentes + ces règles) : `compta_ecrire_lignes`, `compta_creer_interne`,
`compta_publier_interne`, `compta_extourner_interne` (fichier 40), `compta_ecrire_auto`,
`compta_comptabiliser_paiement` (42), `compta_ecrire_paiement_fournisseur` (43). Relancer 40, 42 ou 43 impose de
relancer 44.

## Phase 5 — ce qui a été fait (01/12/2026)

**Fichiers** : `assets/js/compta.js` (nouveau), onglet et deux fenêtres dans `outils/generateur/pages/admin.html`
(→ `admin.html`), styles `gs-cpt__*` dans `tableau.css` (clair et sombre), `API.admin.compta` dans `api.js` (les deux
côtés), textes dans `outils/traductions/tableau.txt` et leurs trois traductions ; banc `essai-compta-navigateur.mjs`.

**L'onglet « Comptabilité »** (`admin.html#comptabilite`, groupe Finance, `accounting.view` : administrateur et
gérant) : dix rubriques.
- *Vue d'ensemble* : démarrage (date fixée une fois, `compta_demarrer`), écritures en attente (« Publier ce qui
  attend »), anomalies (« Rattraper »), marge brute « pas le bénéfice net » (comptabilisée et estimation par colis
  facturés, dite comme telle), change réalisé, trésorerie disponible, ce que doivent les clients (avec la
  concordance du compte 1200), ce qui est dû aux fournisseurs.
- *Écritures* : période, statut, recherche, export CSV ; la fiche d'une écriture montre ses lignes dans leur devise,
  le taux et les montants en DOP ; « Publier » (brouillon) ou « Extourner » (motif) selon le statut.
- *Balance* (équilibrée ou non, en DOP), *Clients* (créances par ancienneté, compte d'un client, « devise reçue »
  d'un paiement MonCash / Azul), *Fournisseurs* (fournisseurs, leurs factures, payer, annuler, dettes par
  ancienneté), *Dépenses* (soumettre, approuver, rejeter, annuler ; par catégorie), *Trésorerie*, *Taux de change*
  (saisir, vérifier, retirer), *Périodes* (clôturer, rouvrir), *Plan comptable* (créer un compte).
- Chaque bouton n'apparaît qu'avec sa permission (`accounting.post`, `.manage`, `.close`, `expenses.*`,
  `payments.create`) ; la base refuse d'elle-même de toute façon (vérifié avec le compte employé).
- **Aucun chiffre ne se calcule dans la page** : tout vient des fonctions `compta_*`. Deux lectures ont été
  complétées pour cela dans `supabase-compta-fournisseurs.sql` : `compta_dettes_agees` rend ses `totaux` par devise,
  `compta_tresorerie` son `total_dop`.
- **Mode démonstration : aucune copie** de la comptabilité. L'onglet le dit (« le mode démonstration n'en a pas de
  copie, pour ne jamais montrer de chiffres inventés ») ; toutes les méthodes démo refusent avec `DEMO_COMPTA`.
  `API.admin.compta` existe bien des deux côtés.
- Traduit en anglais, espagnol et créole par `tableau-langue.js` ; utilisable sur téléphone (aucun défilement
  horizontal de la page, les tableaux défilent dans leur cadre).

## Phase 6 — ce qui a été fait (01/12/2026)

**Fichiers** : `outils/supabase-compta-fiscal.sql` (45e de la chaîne) ; rubrique « Fiscalité » de l'onglet Comptabilité
(`compta.js`, `admin.html`, `tax.view`) ; `API.admin.compta.fiscal*` (les deux côtés : la démo refuse) ; textes et
traductions ; bancs `essai-compta-fiscal.py` et section 6b de `essai-compta-navigateur.mjs` ; témoins de production
(`controle-securite.sql` 45, `sonder.sh`, `docs/production/database.md`) ; job CI ; liste de contrôle du comptable dans
`ACCOUNTANT_REVIEW.md`.

**Ce que fait le centre fiscal** (préparation pour le comptable, jamais une déclaration)
- **Règles fiscales datées** (`fiscal_regles`) : code, valeur, période, **source** ; vérifiées avec une référence ;
  deux règles vérifiées du même code ne se chevauchent pas ; retirées avec un motif, jamais effacées. **Aucune règle
  posée par le fichier** (le banc le vérifie). Seule « ITBIS » sert aux contrôles ; sans elle, le rapport le dit.
- **Séquences NCF autorisées** (`fiscal_sequences_ncf`) : saisies telles que l'autorisation de la DGII les donne,
  pour contrôler (hors séquence, échue, numéros sautés) ; **aucune fonction ne tire un NCF**.
- **Données fiscales des achats** (`fiscal_achats`, factures fournisseurs et dépenses approuvées : NCF du fournisseur,
  RNC repris de sa fiche, type de bien ou service, services, biens, ITBIS facturé et retenu, ISR, forme de paiement,
  étranger → 609) et **des ventes** (`fiscal_ventes` : NCF réellement émis, identifiant du client, ITBIS, classement).
  Corriger demande un motif ; l'identifiant du client n'entre au journal que masqué.
- **NCF annulés** (`fiscal_ncf_annules`, 608) : un NCF encore porté par une facture active ne s'annule pas ; rien ne se
  modifie ni ne s'efface.
- **Rapports** `fiscal_rapport(format, mois)` : 606, 607, 608, 609, montants convertis en DOP au taux vérifié du jour
  du document, totaux, **avertissements** (à corriger / à vérifier / information) ; 612 et 613 refusés
  (`FORMAT_NOT_PREPARED`). **Export** `fiscal_exporter` : même rapport, journalisé (auteur, format, mois, lignes).
- **Revue du comptable** (`fiscal_mois`) : un mois revu (nom du comptable, date) ne reçoit plus rien ; il se rouvre
  avec un motif. La mention dit toujours « non transmise à la DGII ».
- Permissions `tax.view` / `tax.manage` : administrateur seulement. Aucune écriture comptable, aucun appel extérieur.

## Phase 7 — ce qui a été fait (01/12/2026)

**Fichiers** : `outils/supabase-compta-rapprochement.sql` (46e de la chaîne) ; rubriques « Rapprochement », « États
financiers » et « Contrôles » de l'onglet Comptabilité, et la liste « avant clôture » dans « Périodes » (`compta.js`) ;
`API.admin.compta.*` (les deux côtés : la démo refuse) ; textes et traductions ; bancs `essai-compta-rapprochement.py`,
section 6c de `essai-compta-navigateur.mjs`, et `essai-production.py` (section F : la sauvegarde contient de la
comptabilité) ; témoins de production (`controle-securite.sql` 46, `sonder.sh`, `docs/production/database.md`) ; job CI ;
`outils/README-backup.md` (la comptabilité dans la sauvegarde).

**Rapprochement bancaire** (`bank.reconcile` pour agir, `accounting.view` pour lire)
- Relevé CSV lu par la page (date, libellé, référence, montant — ou débit et crédit ; séparateur `;` `,` ou tabulation ;
  dates `jj/mm/aaaa` ou `aaaa-mm-jj`), vérifié par la base : une ligne illisible et rien n'entre. Une ligne de relevé
  **ne se modifie ni ne s'efface** ; un même relevé importé deux fois n'ajoute rien (empreinte) ; deux lignes identiques
  d'un même fichier restent deux.
- Rapprocher = lier une ligne de banque à des lignes comptables **publiées** du même compte et de la même devise, dont
  la somme est **exactement** le montant : un écart est refusé, jamais absorbé ; il se corrige par une écriture ordinaire.
  Une ligne comptable n'est rapprochée qu'une fois. Automatique : seulement le candidat unique de même montant, à 3 jours
  près, dans les deux sens. Défaire et écarter demandent un motif ; rien ne s'efface ; tout est au journal.
- Le rapprochement **ne touche aucune écriture ni aucune ligne du relevé** (vérifié par empreintes).
- État du compte : solde comptable, solde du relevé, ce qui est en comptabilité et pas encore à la banque, ce qui est à
  la banque et pas encore en comptabilité, **écart inexpliqué**. Trésorerie rapprochée compte par compte.

**États financiers** (écritures publiées, DOP ; brouillons comptés à part, jamais additionnés ; export CSV)
- Compte de résultat (produits, charges, bénéfice ou perte de la période) ; bilan (actif, passif, capitaux, résultat
  non affecté ; équilibre vérifié) ; flux de trésorerie (méthode directe, classés par la contrepartie : clients,
  fournisseurs, dépenses, virements, capitaux ; ouverture + variation = clôture vérifié) ; grand livre d'un compte (solde
  courant calculé par la base, 100 lignes par page).

**Contrôles et clôture**
- `compta_controles()` : écritures déséquilibrées, brouillons anciens, anomalies, paiements sans écriture, concordance
  des créances, mois non clôturés, dépenses approuvées par la personne qui les a soumises, écarts et retards du
  transporteur, lignes de banque anciennes, doublons possibles. Rien n'est corrigé tout seul.
- `compta_avant_cloture(mois)` : la fenêtre « Clôturer » dit ce qui reste (brouillons, banque, dépenses, anomalies,
  écritures déséquilibrées). Mois clôturé : aucune écriture (inchangé) ; le rapprochement reste possible (il n'écrit rien).

**Prochaine étape** : Phase 8 (recette complète et rapport de préparation).
