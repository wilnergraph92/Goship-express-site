---
id: interne.comptabilite.etats_financiers
categorie: tableau_de_bord
module: comptabilite
audience: interne
permission_requise: accounting.view
sensibilite: guide
langue: fr
titre: La rubrique États financiers : résultat, bilan, flux de trésorerie, grand livre
source: fichier_code:assets/js/compta.js
decision_requise: non
dependances:
  - onglet: comptabilite
  - fonction: public.compta_resultat
  - fonction: public.compta_bilan
  - fonction: public.compta_flux_tresorerie
  - fonction: public.compta_grand_livre
  - permission: accounting.view
  - fichier: assets/js/compta.js
---
La rubrique « États financiers » de « Comptabilité » prépare quatre états, choisis dans la liste en haut.
Tous partent des écritures publiées, en pesos (DOP), sur la période choisie (« Du », « Au »). Une ligne
rappelle combien de brouillons ne sont pas comptés. Chaque état se télécharge avec « CSV / Excel ».
Ce sont des états de travail, à faire valider par le comptable.

Compte de résultat :
- Les produits et les charges de la période, compte par compte, avec leurs totaux.
- Le résultat : « Bénéfice de la période » ou « Perte de la période ».
- Le revenu est compté à l'encaissement (décision du propriétaire). Le résultat n'est ni la marge brute
  ni l'argent disponible.

Bilan (à la date « Au ») :
- L'actif, le passif et les capitaux, compte par compte, et le total de l'actif contre le total du
  passif et des capitaux.
- « Équilibré » quand les deux totaux sont égaux, « Déséquilibré » sinon.
- Les créances des clients sont à l'actif, pas dans la trésorerie.

Flux de trésorerie :
- La trésorerie au début, la variation et la trésorerie à la fin, avec « Vérifié : début + variation =
  fin » (ou « Ne concorde pas »).
- Les mouvements par nature : encaissements des clients, paiements aux fournisseurs, dépenses,
  virements entre comptes, apports et retraits de capital, autres mouvements.
- Caisse, banques et portefeuilles seulement : un bénéfice ne veut pas dire de l'argent disponible.

Grand livre :
- Choisissez le compte dans la seconde liste. On voit le solde au début, le total des débits et des
  crédits, le solde à la fin, puis chaque ligne de la période (date, numéro de l'écriture, libellé,
  débit, crédit, solde). Les lignes s'affichent par pages (« Page précédente », « Page suivante »).
