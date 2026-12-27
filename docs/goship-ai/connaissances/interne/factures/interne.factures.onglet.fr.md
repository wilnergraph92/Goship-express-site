---
id: interne.factures.onglet
categorie: tableau_de_bord
module: factures
audience: interne
permission_requise: invoices.view
sensibilite: guide
langue: fr
titre: L'onglet Factures : la liste, les états, la fiche d'une facture, les actions et les liens
source: fichier_code:assets/js/admin.js
decision_requise: non
dependances:
  - onglet: factures
  - fonction: public.creer_facture
  - fonction: public.enregistrer_paiement
  - permission: invoices.view
---
À quoi il sert : suivre ce que chaque client doit, encaisser, regrouper, corriger et envoyer les
factures. Qui peut quoi : voir (invoices.view), créer (invoices.create), modifier (invoices.edit),
annuler une facture (permission d'annuler les factures), encaisser (payments.create), annuler un
paiement (permission d'annuler les paiements), contrôler la facturation (reports.view). En pratique :
l'administration et la gérance ; un employé n'encaisse pas.

Comment naît une facture : à l'enregistrement d'un colis, la base crée sa facture elle-même, sans frais
de service. « Nouvelle facture » sert à facturer des colis sans facture active (après une annulation)
ou à faire une facture libre. Un colis déjà sur une facture active est refusé : jamais deux fois.

Les attributs d'une facture : numéro, client, lignes (un colis par ligne, avec son prix et son tarif ;
aucun tarif par livre si le prix a été fixé à la main), frais de service (zéro ou appliqués une seule
fois), balance (montant dû en plus, compris dans le total), grand total (arrêté à la création), payé,
reste à payer, état, échéance, note pour le client, lien de paiement (PayPal automatique ou Azul),
devise de paiement (USD, HTG ou DOP, avec son taux), marque « rectifiée » si un montant a été corrigé,
lien vers la facture qui la remplace après un regroupement.

Les états : trois stockés (à payer, payée, annulée) et deux déduits (« payée en partie » si un acompte
est reçu, « en retard » si l'échéance est passée avec un reste). Payé, reste et état sont calculés par
la base ; écran, papier et espace du client montrent les mêmes montants.

La liste : filtre (à payer, payées en partie, en retard, toutes, payées, annulées) et « Afficher plus de
factures ». Avec le droit de voir les rapports : trois chiffres en haut (à encaisser, en retard,
encaissé ce mois-ci). Le chiffre à côté de « Factures » dans le menu compte les factures à suivre.

La fiche (clic sur la ligne) : lignes, paiements et montants. Boutons selon l'état et le rôle :
« Encaisser », « Imprimer », « Détails » (échéance, note, lien, montant d'une facture libre, paiements
et leur annulation), « WhatsApp » (message déjà écrit dans la langue du client, que l'on envoie soi-même),
« Regrouper avec d'autres factures de ce client », « Sortir des colis », « Ajouter / Retirer le frais de
service », « Annuler ». Les gestes détaillés sont dans les fiches « Créer », « Encaisser », « Regrouper »
et « Corriger ».

Les règles : une facture remise ne se supprime ni ne se recalcule ; chaque correction a un motif gardé
au journal ; un paiement ne se modifie jamais, il s'annule ; une facture qui a reçu de l'argent ne
s'annule pas ; le frais de service n'est jamais appliqué deux fois ; un trop-payé est refusé.

Les liens : les colis viennent de l'onglet Colis (« Voir la facture » dans la fiche d'un colis) ; les
paiements nourrissent « Encaissements » (Analytics, module Finances), les rapports, la Vue générale
(facturé, derniers paiements) et la comptabilité (créance à la facture, revenu à l'encaissement) ; le
taux d'une devise de paiement vient des taux vérifiés de la Comptabilité ; le client voit ses factures
dans son espace et l'application, et peut les payer par le lien.

Questions types :
- Comment fonctionne l'onglet Factures ?
- Comment lire la fiche d'une facture ?
- Quels sont les attributs d'une facture ?
- Pourquoi la facture du colis existe déjà ?
- Que veut dire payée en partie ?
- Qui peut encaisser une facture ?
- Où voir les paiements d'une facture ?
- Comment imprimer une facture ?
- La facture apparaît-elle dans la comptabilité ?
- Que veulent dire les trois chiffres en haut des factures ?
