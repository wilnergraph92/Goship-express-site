# Centre comptable — points à faire valider par le comptable

Liste tenue à jour à chaque phase. Rien de ceci n'a été validé par un comptable ; c'est ce que le module fait
aujourd'hui, en local seulement (rien n'est en production).

| # | Point | Ce que fait le module | Phase |
|---|---|---|---|
| 1 | Plan comptable | 21 comptes de départ (1100 Caisse … 6910 Écarts d'arrondi, 1190, 1390, 2160) : numérotation simple, pas un plan officiel dominicain | 1, 3 |
| 2 | Devise de la comptabilité | DOP ; USD et HTG en devises d'origine | 1 |
| 3 | Taux de change | Saisis à la main, vérifiés avec une source citée (BCRD, banque) ; « DOP pour 1 unité » ; taux du jour comptable | 1 |
| 4 | Arrondis de conversion | Au centime par ligne ; écart d'au plus 1 centime par ligne étrangère sur 6910 | 1 |
| 5 | Numérotation des écritures | Séquence : un numéro peut sauter si une publication est annulée | 1 |
| 6 | Constatation du revenu | **À l'encaissement** (décision du propriétaire) ; créance suivie dès la facture (1200 / 2160) | 3a |
| 7 | Répartition du revenu d'un paiement | Au prorata de la facture : transport, frais de service, autres ; le dernier prend le reste | 3a |
| 8 | Constatation des coûts | Dette à la facture fournisseur (1390 / 2100), **charge au paiement** (miroir du revenu) | 3b |
| 9 | Dépenses | Comptées à l'approbation (déjà payées) ; la personne qui saisit peut approuver | 3b |
| 10 | Créances et dettes en devise | Gardées à leur valeur historique ; soldées à cette valeur | 4 |
| 11 | Change réalisé | Écart du règlement sur 6900 (gain ou perte) | 4 |
| 12 | Change latent | **Non calculé** : réévaluation de fin de mois à définir | 4 |
| 13 | Revenu en DOP | À la valeur historique de la facture (taux du jour de la facture), pas du paiement | 4 |
| 14 | Coût du transporteur | 169 DOP/lb (HT, DO, aérien), maritime sur devis ; instantané à la facture du client | 2 |
| 15 | Soldes d'ouverture | Une écriture « ouverture » à saisir au démarrage réel (caisse, banques, capital) | 3 |
| 16 | Fiscalité (ITBIS, NCF, 606/607…) | Centre fiscal en **préparation pour le comptable** (Phase 6) : voir la liste ci-dessous | 6 |
| 17 | Rapprochement bancaire | Une ligne de banque = une ou plusieurs lignes comptables de somme exacte ; aucun écart absorbé ; automatique pour le candidat unique (même montant, 3 jours) | 7 |
| 18 | Compte de résultat | Produits et charges des écritures publiées de la période (revenu à l'encaissement) ; « bénéfice / perte de la période » | 7 |
| 19 | Bilan | Résultat non affecté montré à part (aucune écriture de clôture d'exercice vers 3200 : à définir) | 7 |
| 20 | Flux de trésorerie | Méthode directe, classés par la contrepartie de l'écriture (clients avant fournisseurs, puis dépenses, virements, capitaux) ; gains et pertes de change classés avec leur paiement | 7 |
| 21 | Séparation des tâches | Une personne peut approuver sa propre dépense : signalé par les contrôles, pas interdit | 7 |
| 22 | Gains de change au compte de résultat | Le compte 6900 « Pertes et gains de change » est de classe charge : un gain y apparaît en charge négative (la recette le montre : charges 3 137,70 = 1 740,70 + 1 500 − 103 de gain). Un compte de produit séparé pour les gains est peut-être préférable | 8 |
| 23 | Écritures saisies à la main | Quatre lignes au plus par écriture depuis l'écran ; « ouverture » réservée à `accounting.manage` | 8 |
| 24 | Balance ajoutée à une facture (02/12/2026) | Montant inscrit à la main sur une facture (ancien solde…), **compris dans son total** : créance 1200 / 2160 avec le reste ; à l'encaissement, part au prorata vers **4900 « autres produits »** (ni colis ni frais). Un ancien solde déjà compté ailleurs serait compté deux fois : à confirmer. Les analyses « transport » (montant − frais) l'incluent | balance |
| 25 | Devise de paiement du client (02/12/2026) | Facture toujours en USD ; montant **indicatif** en HTG ou DOP au taux figé sur la facture (taux vérifié de Comptabilité > Taux, ou taux saisi à la main). Ce taux n'entre dans **aucune écriture** ; l'argent reçu en devise se note comme avant (`noter_devise_recue`, change réalisé 6900) | devise |

## Centre fiscal (Phase 6) — liste de contrôle du comptable

Rien ici n'a été revu par un comptable dominicain. Le module **prépare et organise** ; il ne transmet rien à la DGII,
n'émet aucun comprobante, ne tire aucun NCF et ne connaît aucun taux tant qu'on ne l'a pas saisi et vérifié. Chaque
écran et chaque export portent « Brouillon — préparation pour le comptable, non transmise à la DGII ».

**À confirmer d'abord**
- [ ] Goship Express SRL émet-il des NCF (ou des e-CF) pour ses factures clients ? Lesquels (B01, B02, E31, E32…) ?
  Sans NCF émis, le 607 signale chaque facture « NCF non noté » : c'est la situation actuelle, pas une erreur du module.
- [ ] Les formulaires qui s'appliquent à Goship : 606, 607, 608, 609 sont préparés ; **612 et 613 ne le sont pas**
  (contenu et applicabilité à confirmer).
- [ ] Le classement des ventes de transport (taxable, exonéré, non assujetti) et le traitement de l'ITBIS sur le fret
  international.

**Règles à saisir et vérifier dans l'écran « Fiscalité »** (aucune n'est posée par le logiciel)
- [ ] ITBIS — taux général, avec sa source et sa date de début (seule règle utilisée par les contrôles).
- [ ] Retenues d'ITBIS et d'ISR qui s'appliquent (codes ITBIS_RETENU, ISR_RETENU, ISR_EXTERIEUR) : notées pour
  référence ; les contrôles ne les emploient pas encore.

**Hypothèses du module, à confirmer** (toutes donnent un avertissement, jamais un refus)
- [ ] Forme d'un NCF : B + 2 chiffres de type + 8 chiffres ; e-CF : E + 2 + 10 chiffres.
- [ ] RNC : 9 chiffres ; cédula : 11 chiffres.
- [ ] Le montant d'une facture fournisseur ou d'une dépense est son total ITBIS compris (services + biens + ITBIS).
- [ ] Le montant facturé du 607 est le total de la facture moins l'ITBIS noté.
- [ ] Conversion en DOP au taux de change vérifié de la fin du jour du document.
- [ ] Un NCF de crédit fiscal (B01, E31) demande l'identifiant du client.
- [ ] Un fournisseur noté « à l'étranger » va au 609, pas au 606.
- [ ] Les codes saisis tels quels (type de bien ou service, forme de paiement, type de retenue ISR, type d'annulation)
  sont ceux des formulaires de la DGII : le module ne vérifie que leur forme (2 chiffres).

**L'export** est un CSV (séparateur « ; ») pour travailler et vérifier, **pas** le fichier au format officiel de la
DGII ; son format officiel, s'il faut le produire, est à fournir par le comptable.

**La revue** : quand le comptable a revu un mois, l'administrateur le note (nom du comptable, date) ; le mois ne reçoit
plus de données fiscales et la mention devient « Revu par … — non transmise à la DGII ». Rien n'est déclaré pour autant.
