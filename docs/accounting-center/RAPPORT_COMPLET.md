# Rapport complet — Centre comptable de GoShip Express

*État au 01/12/2026. Il s'appuie sur le code du dépôt (branche `main`, fusion `3a82b05`), sur la documentation
`docs/accounting-center/` et sur une lecture seule de la base de production faite le 01/12/2026.*

---

## 1. En bref

| Élément | État |
|---|---|
| Cahier des charges | Phases 0 à 8 réalisées (`ACCOUNTING_CENTER_MASTER_PROMPTS.md`) |
| Base de production | 7 migrations (n° 40 à 46) exécutées le 01/12/2026, après une sauvegarde à la demande |
| Site | Onglet « Comptabilité » en ligne depuis le 01/12/2026, après 47 vérifications automatiques vertes |
| Contrôles de production (lecture seule) | **0 alerte**, 46 migrations reconnues, 76 colonnes présentes |
| Comptabilité démarrée | **Oui, au 01/12/2026**, par l'administrateur, motif : « Ouverture du système comptable de l'Entreprise Goship express SRL » |
| Écriture d'ouverture (caisse, banques) | **Pas encore passée** : la Trésorerie affiche donc 0,00 DOP |
| Devise de la comptabilité | Peso dominicain (DOP) |
| Mode démonstration | Aucune copie : l'onglet dit qu'il n'a pas de données, pour ne jamais montrer de chiffres inventés |

---

## 2. Les principes, et pourquoi

1. **Partie double.** Chaque écriture a des débits et des crédits égaux en DOP. Une écriture déséquilibrée est refusée.
2. **DOP comme devise de la comptabilité.** Une ligne garde son montant et sa devise d'origine (USD, DOP, HTG). À la
   publication, elle reçoit l'**instantané** du taux vérifié du jour. Cet instantané ne change plus jamais, même si le
   taux est corrigé plus tard.
3. **Aucun taux deviné.** Sans taux **vérifié** pour le jour, une écriture en devise reste en brouillon
   (`RATE_MISSING`). Elle est publiée dès qu'un taux est vérifié.
4. **Écart d'arrondi.** La conversion arrondit au centime par ligne. Un écart d'au plus 1 centime par ligne étrangère va
   sur le compte 6910 « Écarts d'arrondi ».
5. **Rien ne se modifie ni ne s'efface.** Une écriture publiée, une ligne, un relevé bancaire, un NCF annulé et le
   journal sont protégés par des déclencheurs, même depuis le SQL Editor de Supabase. On corrige par une **extourne**
   (écriture inverse, motif obligatoire, mêmes taux), puis par une nouvelle écriture.
6. **Mois clôturé = fermé.** Un mois clôturé ne reçoit plus d'écriture. On le rouvre avec un motif, et c'est journalisé.
7. **Pas de doublon.** Une écriture née d'une opération (facture, paiement…) porte une clé de source unique
   (`cle_source`). Rejouée, elle rend la même écriture. Les saisies à l'écran portent une clé d'idempotence : un
   double-clic n'écrit qu'une fois.
8. **Jamais d'échec d'une opération à cause de la comptabilité.** Si une facture ou un paiement ne peut pas être
   comptabilisé, l'opération réussit quand même. Le problème va dans `compta_anomalies`, et « Rattraper » le refait.
9. **Tout chiffre vient de la base.** La page n'additionne rien : chaque total, solde et état est calculé par une
   fonction SQL.
10. **Droits vérifiés par la base.** Cacher un bouton n'est qu'un confort : la base refuse d'elle-même une action non
    permise.
11. **Pas de clé étrangère vers les colis, factures, paiements et clients.** Ces tables suivent la suppression d'un
    compte en cascade, ce qui ferait disparaître des écritures : la comptabilité garde donc seulement leurs identifiants.

---

## 3. Les décisions comptables prises (à faire valider par le comptable)

Ces points sont listés un par un dans `ACCOUNTANT_REVIEW.md` (23 points, plus la liste fiscale).

| # | Sujet | Ce qui est fait |
|---|---|---|
| 1 | Plan comptable | 21 comptes de départ, numérotation simple. **Ce n'est pas un plan officiel dominicain.** |
| 2 | Devise | DOP ; USD et HTG restent les devises d'origine |
| 3 | Taux | Saisis à la main et vérifiés avec une source citée (BCRD, banque), au sens « DOP pour 1 unité » |
| 4 | Arrondis | Au centime par ligne ; écart sur 6910 |
| 5 | Numérotation | Séquentielle ; un numéro peut sauter si une publication est annulée |
| 6 | Revenu | **Reconnu à l'encaissement** (décision du propriétaire) ; la créance est suivie dès la facture (1200 / 2160) |
| 7 | Répartition d'un paiement | Au prorata de la facture : transport, frais de service, autres ; la dernière part prend le reste |
| 8 | Coûts | Dette à la facture fournisseur (1390 / 2100), **charge au paiement** (miroir du revenu) |
| 9 | Dépenses | Comptées à l'approbation (elles sont déjà payées) ; la personne qui saisit peut aussi approuver |
| 10 | Créances et dettes en devise | Gardées et soldées à leur valeur historique |
| 11 | Change réalisé | L'écart du règlement va sur 6900 (gain ou perte) |
| 12 | Change latent (réévaluation de fin de mois) | **Non calculé** — à définir |
| 13 | Revenu en DOP | Au taux du jour de la **facture**, pas du paiement |
| 14 | Coût du transporteur | 169 DOP/lb (Haïti et République dominicaine, aérien) ; maritime sur devis ; instantané pris à la facture du client |
| 15 | Soldes d'ouverture | Une écriture « Ouverture » au démarrage réel |
| 16 | Fiscalité | Préparation pour le comptable seulement, **rien n'est transmis à la DGII** |
| 17 | Rapprochement | Une ligne de banque = une ou plusieurs lignes comptables de **somme exacte** ; aucun écart absorbé ; automatique seulement si un candidat unique existe (même montant, ±3 jours) |
| 18 | Compte de résultat | Produits et charges des écritures publiées de la période |
| 19 | Bilan | Le résultat non affecté est montré à part ; **aucune écriture de clôture d'exercice vers 3200** (à définir) |
| 20 | Flux de trésorerie | Méthode directe, classés par la contrepartie de l'écriture |
| 21 | Séparation des tâches | Approuver sa propre dépense est signalé par les contrôles, pas interdit |
| 22 | Gains de change | 6900 est un compte de charge : un gain y apparaît en **charge négative**. Un compte de produit séparé serait peut-être préférable |
| 23 | Saisie à la main | 4 lignes au plus par écriture depuis l'écran ; nature « Ouverture » réservée à l'administrateur |

---

## 4. Le plan comptable posé

| Code | Intitulé | Classe | Rôle |
|---|---|---|---|
| 1100 | Caisse | Actif | Espèces |
| 1110 | Banques | Actif | Banque, Azul, transfert |
| 1120 | Portefeuilles électroniques (PayPal, MonCash, NatCash) | Actif | |
| 1190 | Encaissements à classer | Actif | Moyen « autre » |
| 1200 | Clients — créances | Actif | Ce que les clients doivent |
| 1390 | Charges facturées à décaisser | Actif | Contrepartie des factures fournisseurs |
| 2100 | Fournisseurs — transporteur | Passif | Dettes fournisseurs |
| 2110 | Coûts du transporteur à recevoir | Passif | |
| 2150 | Avances et trop-perçus des clients | Passif | |
| 2160 | Revenus facturés à encaisser | Passif | Contrepartie de la créance jusqu'au paiement |
| 2400 | Taxes à payer (à valider par le comptable) | Passif | |
| 3100 | Capital | Capitaux | |
| 3200 | Résultats reportés | Capitaux | |
| 3900 | Soldes d'ouverture | Capitaux | Contrepartie de l'écriture d'ouverture |
| 4100 | Produits — transport de colis | Produit | |
| 4200 | Produits — frais de service | Produit | |
| 4900 | Autres produits | Produit | |
| 5100 | Coût du transporteur | Charge | |
| 6100 | Charges d'exploitation | Charge | Dépenses |
| 6900 | Pertes et gains de change | Charge | |
| 6910 | Écarts d'arrondi | Charge | |

Règles du plan :
- Le code et la classe d'un compte qui a déjà servi ne changent plus.
- Le rôle système d'un compte ne change jamais.
- Un compte ne s'efface pas : on le désactive.
- On peut en créer d'autres (« Plan comptable », administrateur).

**Moyens de paiement et comptes de trésorerie**

| Moyen | Compte |
|---|---|
| espèces | 1100 |
| banque, azul, transfert | 1110 |
| paypal, moncash, natcash | 1120 |
| autre | 1190 |

Ce rattachement se change avec `compta_regler_moyen`, et le changement est journalisé.

---

## 5. Ce qui s'écrit tout seul

Rien ne s'écrit avant « Démarrer la comptabilité ». Après le démarrage :

| Événement | Écriture automatique |
|---|---|
| Facture émise ou modifiée | **Débit 1200 Clients / Crédit 2160** par **écart** entre ce qui doit y être et ce qui y est (une facture annulée ramène à 0) |
| Factures encore dues au démarrage | Entrent pour leur **reste dû**, avec le libellé « reste dû au démarrage » |
| Paiement d'un client | **Débit trésorerie** (selon le moyen) / **Crédit 1200** ; puis **2160 → produits** 4100 / 4200 / 4900 au prorata |
| Paiement annulé | Extourne de son écriture |
| « Devise reçue » (MonCash en HTG, Azul ou espèces en DOP) | L'écriture du paiement est refaite dans la devise réellement reçue ; l'écart va sur 6900 |
| Facture fournisseur | **Débit 1390 / Crédit 2100** |
| Paiement fournisseur | **Débit 2100 / Crédit trésorerie** ; 1390 → charge (5100 ou 6100). Jamais de trop-payé |
| Dépense approuvée | **Débit 6100 / Crédit trésorerie** |
| Première facture d'un colis | Note dans `compta_envois` l'**instantané** de l'envoi : poids exact, tarif, promotion, produit USD, coût DOP du transporteur. Immuable, sauf la facture qui le porte (regroupements) |

Ce qui est volontairement **laissé de côté** :
- Un paiement daté **d'avant** le démarrage, sur une facture d'avant, n'entre pas en comptabilité. Cet argent fait
  partie de la caisse comptée à l'ouverture.
- Les colis facturés avant le 01/12/2026 n'ont pas d'instantané d'envoi (pas de rattrapage).

Les déclencheurs sur `factures` et `paiements` sont **différés** jusqu'à la fin de la transaction. Ils voient donc la
facture complète (lignes et frais compris) avant d'écrire.

---

## 6. L'écran — onglet « Comptabilité » (`admin.html#comptabilite`)

Fichier `assets/js/compta.js` (1 716 lignes), 14 rubriques :

| Rubrique | Ce qu'elle montre | Ce qu'on y fait |
|---|---|---|
| **Vue d'ensemble** | État (démarrée ou non, depuis quand), brouillons en attente, anomalies, trésorerie, créances et dettes par ancienneté, change réalisé, **marge brute** (« pas le bénéfice net ») | « Démarrer la comptabilité » (une seule fois, date définitive), « Publier ce qui attend », « Rattraper » |
| **Écritures** | Liste par période, statut, recherche, 50 par page ; fiche d'une écriture avec ses lignes dans leur devise et en DOP | « Nouvelle écriture » (nature Saisie ou Ouverture, 4 lignes, publier ou brouillon), extourner, publier un brouillon, export CSV / Excel |
| **Balance** | Balance de vérification sur la période, badge « Équilibrée » / « Déséquilibrée », totaux | Export CSV |
| **États financiers** | Compte de résultat, bilan, flux de trésorerie, grand livre d'un compte (100 lignes par page) | Export CSV |
| **Clients** | Compte d'un client : reste dû, solde comptable, « concorde / ne concorde pas », factures et paiements | « Devise reçue » sur un paiement |
| **Fournisseurs** | Fournisseurs, leurs factures, dettes par ancienneté, écarts du transporteur | Créer un fournisseur, enregistrer une facture (colis par colis pour le transporteur), payer, annuler (motif) |
| **Dépenses** | Dépenses soumises, approuvées, rejetées | Soumettre (avec référence du reçu), approuver, rejeter, annuler |
| **Trésorerie** | Solde de chaque compte 11xx, dans ses devises et en DOP, plus « en attente » | Lecture seule |
| **Rapprochement** | Relevés importés, lignes rapprochées ou non, candidats, écart inexpliqué | Importer un relevé CSV, rapprocher automatiquement, rapprocher à la main, écarter (motif), défaire (motif) |
| **Taux de change** | Taux par devise et par jour, statut (saisi, vérifié, retiré), source | Saisir, vérifier (avec référence), retirer un taux qui n'a pas servi |
| **Périodes** | Mois ouverts et clôturés ; « avant clôture » : ce qui reste | Clôturer ou rouvrir (motif obligatoire) |
| **Contrôles** | 11 contrôles (voir section 9), chacun « Rien à signaler », « À vérifier » ou « À corriger » | Lecture |
| **Plan comptable** | Les comptes, classes, rôles système | Créer, modifier, désactiver un compte |
| **Fiscalité** | Voir section 7 ; visible seulement avec `tax.view` (administrateur) | |

Autres détails de l'écran :
- Une seule fenêtre de saisie, commune (`compta-formulaire`), et une fiche d'écriture (`compta-ecriture`).
- Les montants sont alignés à droite.
- Mode sombre complet.
- Tous les textes sont traduits en anglais, espagnol et créole (`tableau.txt` → `tableau-textes.js`).
- La fenêtre ne se ferme pas sur un clic à côté ; quitter une saisie en cours demande « Fermer sans enregistrer ? ».

**Ce qui est ailleurs dans le tableau de bord :**
- **Équipe** : la promotion sur le transport (tarif, dernier jour, motif ; allumer, changer, éteindre). Tant qu'elle
  est allumée, tout nouveau colis prend son tarif ; les colis déjà enregistrés gardent le leur.
- **Le menu « Encaissements »** n'appartient pas au centre comptable. C'est un raccourci, créé le 27/09/2026, vers
  Analytics > Finances (facturé, encaissé, créances).
- **Enregistrer le paiement d'un client** se fait toujours depuis **Factures** > la facture > « Encaisser ». Le bouton
  n'apparaît que s'il reste un montant à payer.

---

## 7. Le centre fiscal (Phase 6)

**Mention affichée partout : « Brouillon — préparation pour le comptable, non transmise à la DGII ».**

- **Règles fiscales** (`fiscal_regles`) : datées, vérifiées, avec leur source. **Aucune valeur n'est écrite dans le
  code ni posée par la migration** : pas de taux d'ITBIS, pas de retenue, rien d'inventé. Le comptable les saisit.
- **Séquences NCF autorisées** (`fiscal_sequences_ncf`) : saisies pour **contrôler** les NCF. Aucune fonction ne tire,
  ne fabrique ni n'invente un NCF.
- **Données fiscales des achats et des ventes** (`fiscal_achats`, `fiscal_ventes`) : RNC / cédula, NCF, type, montants,
  ITBIS, retenues.
- **NCF annulés** (`fiscal_ncf_annules`) : immuables.
- **Rapports 606, 607, 608, 609** (`fiscal_rapport`) avec avertissements : NCF mal formé, hors séquence, doublon,
  identifiant manquant, règle manquante…
- **Export** (`fiscal_exporter`) : CSV, journalisé.
- **Revue du comptable par mois** (`fiscal_mois`) : un mois revu est fermé aux saisies, et sa réouverture demande un
  motif.
- **612 et 613 : non préparés.**

---

## 8. Rapprochement bancaire et états (Phase 7)

**Relevés**
- Le fichier CSV de la banque (date, libellé, référence, montant — ou débit et crédit) est lu par la page, puis
  **vérifié par la base**.
- Un relevé importé est **immuable**.
- Les doublons sont écartés par **empreinte**.

**Rapprocher**
- `banque_rapprocher` lie une ligne de banque à une ou plusieurs lignes comptables publiées de **somme exacte**. Un
  écart est **refusé**, jamais absorbé.
- Aucune écriture ni ligne de relevé n'est modifiée.
- « Rapprocher automatiquement » ne lie que les cas sans ambiguïté : un seul candidat, même montant, ±3 jours.
- « Défaire » et « Écarter » demandent un motif et sont journalisés.

**États**
- `compta_resultat`, `compta_bilan`, `compta_flux_tresorerie`, `compta_grand_livre`.
- Ils lisent les écritures **publiées**, en DOP. Les brouillons sont comptés à part.
- Les flux sont vérifiés : ouverture + variation = clôture.

---

## 9. Les contrôles (`compta_controles`)

| Code | Ce qu'il surveille |
|---|---|
| `ECRITURES_DESEQUILIBREES` | Une écriture publiée dont débits ≠ crédits |
| `BROUILLONS_ANCIENS` | Des brouillons qui attendent depuis longtemps |
| `ANOMALIES` | Des opérations non comptabilisées (30 derniers jours) |
| `PAIEMENTS_SANS_ECRITURE` | Un paiement après le démarrage sans écriture |
| `CREANCES_CONCORDANCE` | Le compte 1200 ≠ ce que disent les factures |
| `MOIS_NON_CLOTURES` | Des mois passés encore ouverts |
| `DEPENSES_AUTO_APPROUVEES` | Une dépense approuvée par la personne qui l'a soumise |
| `TRANSPORTEUR_ECARTS` | La facture du transporteur ≠ le coût prévu des colis |
| `TRANSPORTEUR_NON_FACTURE` | Des colis envoyés que le transporteur n'a pas encore facturés |
| `BANQUE_NON_RAPPROCHEES` | Des lignes de banque non rapprochées |
| `BANQUE_DOUBLONS_POSSIBLES` | Des lignes de banque qui ressemblent à un doublon |

`compta_avant_cloture` liste ce qui reste avant de clôturer un mois.

---

## 10. Droits par rôle

| Permission | Administrateur | Gérant | Employé | Client |
|---|---|---|---|---|
| `accounting.view` — lire | ✔ | ✔ | — | — |
| `accounting.post` — saisir, publier, extourner | ✔ | — | — | — |
| `accounting.manage` — plan, taux, ouverture, démarrage | ✔ | — | — | — |
| `accounting.close` — clôturer / rouvrir | ✔ | — | — | — |
| `expenses.create` — soumettre une dépense | ✔ | ✔ | — | — |
| `expenses.approve` — approuver / rejeter | ✔ | — | — | — |
| `bank.reconcile` — rapprocher | ✔ | — | — | — |
| `tax.view` / `tax.manage` — fiscalité | ✔ | — | — | — |

- **Il n'existe pas de rôle « comptable ».** Un comptable externe peut recevoir les exports, ou un compte gérant, qui
  lit tout sauf la fiscalité — à décider.
- La double authentification s'applique à ces permissions comme aux autres. Elle n'est **pas encore activée** sur le
  compte administrateur (bandeau « Protégez votre compte »).

---

## 11. La base de données

7 migrations, à exécuter dans cet ordre (`outils/migrations.txt`, n° 40 à 46) :

| N° | Fichier | Lignes | Tables | Rôle |
|---|---|---|---|---|
| 40 | `supabase-compta.sql` | 1 464 | `compta_devises`, `compta_taux_change`, `compta_comptes`, `compta_periodes`, `compta_ecritures`, `compta_lignes` | Le grand livre, les taux, les périodes, la partie double, l'immuabilité |
| 41 | `supabase-compta-tarifs.sql` | 611 | `tarifs_livre`, `compta_envois`, `compta_anomalies` | Promotions, tarif du transporteur, instantané des envois |
| 42 | `supabase-compta-clients.sql` | 738 | `compta_reglages`, `compta_moyens` | Démarrage, créances, revenu à l'encaissement |
| 43 | `supabase-compta-fournisseurs.sql` | 1 073 | `fournisseurs`, `factures_fournisseurs`, `factures_fournisseurs_colis`, `paiements_fournisseurs`, `depenses` | Fournisseurs, transporteur, dépenses, trésorerie |
| 44 | `supabase-compta-devises.sql` | 910 | `compta_paiements_devises` | Valeur historique, change réalisé, devise reçue, marge brute |
| 45 | `supabase-compta-fiscal.sql` | 1 389 | `fiscal_regles`, `fiscal_sequences_ncf`, `fiscal_achats`, `fiscal_ventes`, `fiscal_ncf_annules`, `fiscal_mois` | Centre fiscal |
| 46 | `supabase-compta-rapprochement.sql` | 1 004 | `banque_releves`, `banque_lignes`, `banque_rapprochements`, `banque_rapprochement_lignes` | Rapprochement, états, contrôles |

**Au total :** environ 7 200 lignes de SQL, 31 tables et environ 180 fonctions.
- Toutes les tables sont **fermées** (RLS sans règle) : on n'y accède que par des fonctions `security definer` qui
  demandent une permission.
- Les aides internes (`*_interne`) ne sont ouvertes à personne.
- Les fichiers sont rejouables sans risque.

**Pièges de maintenance** (aussi dans `CLAUDE.md`) :
- Relancer `supabase-services.sql` remet `tarifs()` à 5 $ fixes : il faut ensuite relancer `supabase-compta-tarifs.sql`.
- `supabase-compta-fournisseurs.sql` redéfinit `compta_rattraper_interne` : relancer le fichier 42 impose de relancer
  le 43.
- `supabase-compta-devises.sql` redéfinit sept fonctions des fichiers 40, 42 et 43 : relancer l'un d'eux impose de
  relancer le 44.
- Relancer une migration impose de relancer toutes celles qui la suivent.

**Côté page :**
- `assets/js/api.js` : la table `COMPTA_FONCTIONS` relie chaque méthode `API.admin.compta.*` à sa fonction SQL. La
  copie démo refuse tout (`DEMO_COMPTA`).
- `admin.html` est généré depuis `outils/generateur/pages/admin.html`.

---

## 12. Les essais

| Banc | Résultat |
|---|---|
| `essai-compta.py` (installation, droits, écritures, immuabilité, taux, extourne, périodes, idempotence, balance, journal) | **85 / 85** |
| `essai-compta-tarifs.py` (10 / 10,3 / 10,75 / 11 lb, promotion, coût 169 DOP/lb) | **54 / 54** |
| `essai-compta-clients.py` (démarrage, créances, paiements, rattrapage) | **40 / 40** |
| `essai-compta-fournisseurs.py` | **43 / 43** |
| `essai-compta-devises.py` (gain de change de 103, MonCash en HTG…) | **39 / 39** |
| `essai-compta-fiscal.py` (aucune règle posée, aucun appel extérieur) | **55 / 55** |
| `essai-compta-rapprochement.py` | **43 / 43** |
| `essai-compta-recette.py` — les 17 parcours du cahier, de bout en bout, sur les 46 migrations, **aucune requête sortante** | **32 / 32** |
| `essai-compta-navigateur.mjs` — l'onglet dans Chromium contre une vraie base d'essai | **62 / 62** |
| `essai-production.py` — sauvegarde puis restauration d'une base qui contient de la comptabilité | Vert |
| Toute la suite du dépôt (40 bancs) | **3 203 / 3 204** (seul raté : un outil absent du conteneur d'essai, vert sur GitHub) |

Les essais n'ont jamais touché la base de production : `config.js` est remplacé et `*.supabase.co` est coupé.

Vérification du 01/12/2026, après la mise en production : l'encaissement d'une facture depuis sa fiche (« Encaisser » →
Espèces → Enregistrer) a été rejoué dans un navigateur contre une base d'essai locale, avec le code en ligne. Il passe,
avec et sans comptabilité démarrée.

---

## 13. Sauvegarde et sécurité

- La comptabilité est dans la **sauvegarde quotidienne chiffrée**, avec la même rétention. Sa restauration est éprouvée.
- Le contrôle de sécurité de production vérifie qu'aucune fonction comptable n'est ouverte aux visiteurs
  (`fiscal_rapport`, `banque_rapprocher`…). La sonde de surveillance lit `fiscal_etat` et `compta_controles`.
- Chaque action sensible est inscrite dans `journal_audit`, avec son motif : démarrage, taux, extourne, clôture,
  réouverture, rapprochement, export fiscal, devise reçue.

---

## 14. État réel en production (lu le 01/12/2026, en lecture seule)

**Démarrage** : le 01/12/2026, à 15:24 UTC.

**Taux de change**

| Devise | Taux (DOP pour 1) | Statut | Source | Saisi à |
|---|---|---|---|---|
| USD | 60,44 | Retiré | banque_centrale | 15:10 UTC |
| USD | **61,30** | **Vérifié** | banque_centrale | 15:28 UTC |
| HTG | **0,46** | **Vérifié** | manuel | 15:50 UTC |

**Écritures (6)**

| N° | Libellé | Nature | Lignes | Statut |
|---|---|---|---|---|
| 1 | Facture 2026-10-6791 — reste dû au démarrage | Automatique | D 1200 / C 2160 : 135 USD | Publiée |
| 2 | Facture 2026-10-8885 — reste dû au démarrage | Automatique | D 1200 / C 2160 : 343 USD | Publiée |
| 3 | Facture 2026-11-3554 — reste dû au démarrage | Automatique | D 1200 / C 2160 : 60 USD | Publiée |
| 4 | Facture 2026-12-1307 — émise | Automatique | D 1200 / C 2160 : 20 USD | Publiée |
| 5 | Client GSE-4103 | Saisie | D 1200 / C 1120 : 186,40 USD | Publiée |
| 6 | Extourne n° 5 — Client GSE-4103 | Extourne | Inverse de la n° 5 | Publiée |

- **Écritures 1 à 4** : 558 USD de créances clients au démarrage.
- **Écritures 5 et 6** : la n° 5 n'était pas la bonne écriture pour cette facture. Elle a été extournée par la n° 6,
  donc **effet nul**.
- **4 anomalies `RATE_MISSING`** à 15:24 : les écritures 1 à 4 ont attendu un taux vérifié, puis ont été publiées.
  Rien n'est à corriger ; elles resteront « À vérifier » dans Contrôles pendant 30 jours.
- **Trésorerie : 0,00 DOP**, parce que l'écriture d'ouverture n'est pas passée.
- **Données opérationnelles** au moment de la migration : 48 colis, 82 factures, 16 paiements. Le 01/12/2026,
  4 factures ont un solde.

---

## 15. Ce qui reste à faire

**Pour le propriétaire, maintenant**
1. **L'écriture d'ouverture** : Écritures > Nouvelle écriture > nature **Ouverture**, datée du 01/12/2026.
   - Débit **1100 Caisse** : le liquide réellement compté.
   - Débit **1110 Banques** : le solde du relevé.
   - Débit **1120** : PayPal ou MonCash, s'il y a un solde.
   - Crédit **3900 Soldes d'ouverture** : le total.
   - L'argent des factures payées avant le 01/12, comme les 186,40 $ de la facture 2026-11-8724, en fait partie s'il
     est encore dans la caisse.
   - La partie des 200 000 RD$ déjà dépensée **n'y entre pas** : son classement (3100 Capital, matériel) se fait avec
     le comptable.
2. Puis **Contrôles**.
3. **Activer la double authentification** sur le compte administrateur : il a accès à toute la comptabilité.

**À valider avec le comptable**
- Les 23 points de `ACCOUNTANT_REVIEW.md`, surtout le plan comptable, le revenu à l'encaissement, le compte de gains de
  change et la clôture d'exercice.
- Les règles fiscales (ITBIS, retenues) et les séquences NCF à saisir dans Fiscalité.

**Pas encore construit (limites connues)**
- Change latent (réévaluation de fin de mois).
- Écriture de clôture d'exercice vers 3200.
- Rapports 612 et 613.
- Rôle « comptable ».
- Saisie de plus de 4 lignes par écriture à l'écran.
- Transmission à la DGII — volontairement jamais.
- Import bancaire autre que CSV.
- Copie démo de la comptabilité — volontairement aucune.
- Rattrapage des instantanés d'envoi des colis facturés avant le 01/12.
- Une liste dédiée des paiements reçus : aujourd'hui le menu « Encaissements » ouvre Analytics > Finances.

---

## 16. Les documents de référence (dans le dépôt)

| Fichier | Contenu |
|---|---|
| `docs/accounting-center/ACCOUNTING_CENTER_MASTER_PROMPTS.md` | Le cahier des charges, phases 0 à 8 |
| `INTEGRATION_MAP.md` | Carte d'intégration avec l'existant (Phase 0) |
| `PLAN_DE_TRAVAIL.md` | Plan de réalisation |
| `IMPLEMENTATION_STATUS.md` | Rapport de préparation : fait, éprouvé, non éprouvé, à valider, à autoriser, mise en production |
| `TEST_RESULTS.md` | Tous les résultats d'essais |
| `ACCOUNTANT_REVIEW.md` | Les points à faire valider par le comptable |
| `OPERATIONS_GUIDE.md` | Quoi faire chaque jour, semaine et mois ; que faire quand ça ne va pas |
| `RAPPORT_COMPLET.md` | Ce rapport |
