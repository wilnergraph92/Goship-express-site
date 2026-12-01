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
| 16 | Fiscalité (ITBIS, NCF, 606/607…) | Pas encore fait : Phase 6, en brouillon pour le comptable | 6 |
