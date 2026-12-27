---
id: interne.factures.encaisser
categorie: tableau_de_bord
module: factures
audience: interne
permission_requise: payments.create
sensibilite: guide
langue: fr
titre: Encaisser un paiement
source: fichier_code:assets/js/admin.js
decision_requise: non
dependances:
  - onglet: factures
  - fonction: public.encaisser_facture
  - permission: payments.create
---
Enregistrer un paiement sur une facture : le frais de service, l'acompte, ce qui ne se modifie plus et comment corriger une erreur.

Un paiement, une ligne : Chaque encaissement est une ligne de paiement, écrite seulement par la base. Un acompte suffit : la facture reste « à payer » pour le reste. Un trop-payé est refusé. Le statut de la facture, le montant payé et la date de paiement suivent les paiements : aucune page ne les écrit.

Le frais de service à l'encaissement : La fenêtre « Encaisser » demande « Ajouter le frais de service ? » (Oui / Non) avant de confirmer. Avec Oui, les frais puis le paiement sont enregistrés dans la même opération. Si les frais sont déjà sur la facture, la fenêtre le dit : ils ne s'ajoutent jamais une seconde fois.

Corriger une erreur : Un paiement enregistré ne se modifie ni ne se supprime. En cas d'erreur, on l'annule avec un motif, puis on saisit le bon : les deux restent visibles. Une facture qui a reçu de l'argent ne s'annule pas.

Pas à pas :
1. Ouvrez la facture (onglet Factures, clic sur la ligne) et cliquez sur « Encaisser ».
2. Répondez à « Ajouter le frais de service ? » par Oui ou Non.
3. Vérifiez le récapitulatif : total, déjà payé, reste à payer.
4. Saisissez le montant reçu, le moyen de paiement et la date de réception.
5. Ajoutez la référence (n° de reçu, de transaction) si vous l'avez.
6. Cliquez sur « Enregistrer le paiement ».

Questions types :
- Comment encaisser un paiement ?
- Comment enregistrer un acompte ?
- Faut-il ajouter le frais de service à l'encaissement ?
- Comment corriger un paiement faux ?
- Peut-on modifier un paiement ?
- Pourquoi la base refuse un trop-payé ?
