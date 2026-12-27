---
id: interne.comptabilite.vue_ensemble
categorie: tableau_de_bord
module: comptabilite
audience: interne
permission_requise: accounting.view
sensibilite: guide
langue: fr
titre: La rubrique Vue d'ensemble de la comptabilité
source: fichier_code:assets/js/compta.js
decision_requise: non
dependances:
  - onglet: comptabilite
  - fonction: public.compta_etat
  - fonction: public.compta_tableau
  - fonction: public.compta_demarrer
  - fonction: public.compta_publier_en_attente
  - fonction: public.compta_rattraper
  - permission: accounting.view
  - fichier: assets/js/compta.js
---
La Vue d'ensemble est la première rubrique de « Comptabilité ». Elle montre la période choisie
(« Du », « Au », puis « Appliquer », une année au plus) comparée à la période précédente de même
longueur. Tous les chiffres viennent des écritures publiées, en pesos (DOP).

Si la comptabilité n'est pas encore démarrée, la rubrique le dit. L'administration voit alors
« Démarrer la comptabilité » : on choisit la date de démarrage et on écrit un motif. À partir de cette
date, chaque facture et chaque paiement passent leurs écritures tout seuls ; les factures encore dues à
cette date entrent pour leur reste dû. La date se fixe une fois pour toutes. Avant le démarrage, rien ne
change pour les factures et les paiements.

Les cartes de tête, chacune avec sa variation contre la période précédente :
- Trésorerie disponible : caisse, banques et portefeuilles. Ce que doivent les clients n'en fait pas
  partie.
- Produits et Charges de la période.
- Résultat : produits moins charges. Ce n'est pas encore le bénéfice net.
- Les clients doivent : les créances, avec l'indication « Concorde » ou « Ne concorde pas » avec le
  compte Clients.
- Dû aux fournisseurs : les dettes, rappelées aussi dans leur devise d'origine.

Les panneaux :
- Produits et charges, jour par jour (courbes).
- La marge brute : produits du transport, coût du transporteur, marge brute et change réalisé. Le taux
  de marge est la part du produit du transport qui reste après le coût du transporteur. Ce n'est pas le
  bénéfice net : ni loyers, ni salaires, ni taxes.
- Produits par compte.
- Entrées et sorties de trésorerie (virements entre comptes compris), puis la trésorerie jour par jour
  et par compte à la fin de la période.
- Échéances des fournisseurs : les factures en retard, puis celles à payer dans les 45 jours, avec leur
  reste dû dans la devise de la facture.
- Dernières écritures : les six dernières publiées ; un clic ouvre leur fiche.

Le bloc « État » donne la date de démarrage, le nombre d'écritures en attente (des brouillons, faute de
taux de change ou parce que le mois est clôturé) et le nombre d'anomalies notées (rien n'a bloqué une
facture ni un paiement). Deux boutons :
- « Publier ce qui attend » (quand des brouillons attendent) : publie tous les brouillons qui peuvent
  l'être maintenant, par exemple après la saisie d'un taux vérifié.
- « Rattraper » (administration) : repasse les écritures automatiques qui manquent, par exemple après
  une anomalie corrigée.

Le bloc « Estimation par colis facturés » est une estimation, pas une écriture : produit des colis
facturés sur la période, converti au taux du jour de leur facture, moins leur coût calculé chez le
transporteur. Il signale les coûts encore à saisir (maritime) et les colis sans taux.

En haut de la rubrique, une ligne rappelle la période, la période précédente et le nombre de brouillons
non comptés.
