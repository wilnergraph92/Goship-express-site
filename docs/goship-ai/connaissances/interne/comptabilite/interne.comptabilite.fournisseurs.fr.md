---
id: interne.comptabilite.fournisseurs
categorie: tableau_de_bord
module: comptabilite
audience: interne
permission_requise: accounting.view
sensibilite: guide
langue: fr
titre: La rubrique Fournisseurs : fournisseurs, factures, paiements et dettes
source: fichier_code:assets/js/compta.js
decision_requise: non
dependances:
  - onglet: comptabilite
  - fonction: public.fournisseurs_liste
  - fonction: public.creer_fournisseur
  - fonction: public.factures_fournisseurs_liste
  - fonction: public.enregistrer_facture_fournisseur
  - fonction: public.payer_facture_fournisseur
  - fonction: public.annuler_facture_fournisseur
  - fonction: public.compta_dettes_agees
  - permission: accounting.view
  - fichier: assets/js/compta.js
---
La rubrique « Fournisseurs » de « Comptabilité » tient les fournisseurs (dont le transporteur), leurs
factures et ce qu'on leur doit. La dette est notée à la facture ; la charge est comptée au paiement.

Le bloc « Fournisseurs » liste chaque fournisseur : nom, type (transporteur ou autre), devise de ses
factures, nombre de factures à payer et reste dû.
- « Nouveau fournisseur » (administration) : nom, type, devise de ses factures, RNC ou identifiant
  fiscal tel qu'il figure sur ses factures (jamais inventé), compte de charge par défaut (automatique
  pour le transporteur). Cliquez sur « Créer ».
- « Nouvelle facture » (administration) : le fournisseur, le numéro de sa facture, la date, l'échéance,
  la devise (celle du fournisseur par défaut), le montant, le compte de charge (celui du fournisseur par
  défaut), une description et une pièce jointe (lien ou nom du fichier). Cliquez sur « Enregistrer la
  facture ». Le même numéro chez le même fournisseur est refusé : c'est un doublon.

Le bloc « Factures fournisseurs » liste les factures : fournisseur, numéro, date, montant, payé, reste
et statut (à payer, payée, annulée), par pages. Sur une facture à payer :
- « Payer » : le montant (le reste dû est proposé, jamais plus), le compte depuis lequel on paie
  (caisse, banque ou portefeuille de la même devise), la date du paiement et une référence (virement,
  chèque). Cliquez sur « Enregistrer le paiement ». On peut payer en plusieurs fois.
- « Annuler », seulement si elle n'a reçu aucun paiement : écrivez le motif ; sa dette est extournée.

Le bloc « Dettes par ancienneté » donne, par fournisseur et par devise, ce qui est dû de 0 à 30 jours,
de 31 à 60 jours, de 61 à 90 jours et à plus de 90 jours, avec le total dû. Les échéances proches sont
aussi dans la Vue d'ensemble.

Rien ne s'efface : une facture ou un paiement enregistré se corrige par une annulation motivée.
