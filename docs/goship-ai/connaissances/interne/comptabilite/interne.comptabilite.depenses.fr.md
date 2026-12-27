---
id: interne.comptabilite.depenses
categorie: tableau_de_bord
module: comptabilite
audience: interne
permission_requise: accounting.view
sensibilite: guide
langue: fr
titre: La rubrique Dépenses : soumettre, approuver, rejeter, annuler
source: fichier_code:assets/js/compta.js
decision_requise: non
dependances:
  - onglet: comptabilite
  - fonction: public.depenses_liste
  - fonction: public.soumettre_depense
  - fonction: public.decider_depense
  - fonction: public.annuler_depense
  - permission: accounting.view
  - fichier: assets/js/compta.js
---
La rubrique « Dépenses » de « Comptabilité » enregistre les dépenses déjà payées (fournitures, frais,
petits achats) qui ne passent pas par une facture de fournisseur.

Soumettre une dépense (administration et gérance) :
1. Cliquez sur « Nouvelle dépense ».
2. Remplissez la date, le bénéficiaire, le montant, la devise (DOP, USD ou HTG), la catégorie (le compte
   de charge), le compte depuis lequel elle a été payée (caisse, banque ou portefeuille), la référence
   (NCF, reçu), une description et une pièce jointe (lien ou nom du fichier).
3. Cliquez sur « Soumettre ». La dépense est « Soumise » : elle n'est pas encore comptée.
La même dépense (même bénéficiaire, référence, montant et date) n'entre pas deux fois.

Décider (administration) :
- « Approuver » : la dépense est comptée en charge et sortie du compte de trésorerie choisi.
- « Rejeter » : écrivez le motif ; rien n'est compté.
- « Annuler » (une dépense soumise ou approuvée) : écrivez le motif ; une dépense approuvée est
  extournée.
Une dépense approuvée par la personne qui l'a soumise est signalée dans la rubrique « Contrôles ».

La liste montre la date, le bénéficiaire, la catégorie, le montant, le statut (soumise, approuvée,
rejetée, annulée) et la référence ; le filtre choisit un statut. Le bloc « Dépenses approuvées par
catégorie » donne le total approuvé par compte de charge et par devise.

Une dépense en dollars ou en gourdes est convertie au taux vérifié de sa date ; sans taux vérifié, son
écriture attend en brouillon.
