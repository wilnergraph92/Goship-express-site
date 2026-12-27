---
id: interne.comptabilite.ecritures
categorie: tableau_de_bord
module: comptabilite
audience: interne
permission_requise: accounting.view
sensibilite: guide
langue: fr
titre: La rubrique Écritures : lire, filtrer, publier et extourner
source: fichier_code:assets/js/compta.js
decision_requise: non
dependances:
  - onglet: comptabilite
  - fonction: public.compta_ecritures
  - fonction: public.compta_ecriture
  - fonction: public.compta_creer_ecriture
  - fonction: public.compta_publier_ecriture
  - fonction: public.compta_extourner_ecriture
  - permission: accounting.view
  - fichier: assets/js/compta.js
---
La rubrique « Écritures » de « Comptabilité » liste toutes les écritures de la période : numéro, date,
libellé, origine, statut et total en pesos (DOP). Le titre donne leur nombre.

Filtrer :
- La période : « Du », « Au », puis « Appliquer ».
- Le statut : tous, publiées ou brouillons.
- « Libellé ou numéro » : un mot du libellé ou le numéro de l'écriture.
La liste s'affiche par pages (« Précédente », « Suivante »). « CSV / Excel » télécharge la liste
affichée (numéro, date, libellé, origine, statut, total).

L'origine d'une écriture :
- Automatique : passée par la base à partir d'une facture, d'un paiement, d'une facture fournisseur ou
  d'une dépense.
- Saisie : passée à la main avec « Nouvelle écriture ».
- Ouverture : les soldes de départ.
- Extourne : l'écriture inverse d'une écriture annulée.
Un brouillon n'a pas encore de numéro. Une écriture annulée porte en plus le badge « Extournée ».

La fiche d'une écriture : cliquez sur sa ligne. Elle montre le libellé, la date, l'origine, le statut et
chaque ligne : le compte, le libellé de la ligne, la devise, le débit ou le crédit dans la devise
d'origine, le taux appliqué (pesos pour une unité) et le débit ou le crédit en pesos, avec le total.
Boutons de la fiche (administration) :
- « Publier », pour un brouillon : la base le publie si un taux vérifié existe pour sa date et si son
  mois est ouvert.
- « Extourner », pour une écriture publiée qui n'est ni une extourne ni déjà extournée : écrivez le
  motif (et, si besoin, la date de l'extourne, jamais avant l'écriture). L'écriture inverse est passée
  aux mêmes taux ; corrigez ensuite par une nouvelle écriture.
- « Fermer ».

« Nouvelle écriture » (administration) ouvre la saisie : date, libellé, nature (« Saisie », ou
« Ouverture » pour les soldes de départ), deux à quatre lignes (compte, devise, débit OU crédit), et la
case « Publier tout de suite » (sinon : brouillon). La fiche « Passer une écriture comptable à la main »
détaille chaque étape et chaque refus.

À retenir : une écriture publiée ne se modifie ni ne s'efface, même depuis la base ; un brouillon ne
s'extourne pas ; les factures et paiements des clients ne se ressaisissent jamais.
