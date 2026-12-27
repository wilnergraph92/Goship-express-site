---
id: interne.comptabilite.taux_change
categorie: tableau_de_bord
module: comptabilite
audience: interne
permission_requise: accounting.view
sensibilite: guide
langue: fr
titre: La rubrique Taux de change : saisir, vérifier, retirer
source: fichier_code:assets/js/compta.js
decision_requise: non
dependances:
  - onglet: comptabilite
  - fonction: public.compta_taux_change
  - fonction: public.compta_saisir_taux
  - fonction: public.compta_verifier_taux
  - fonction: public.compta_retirer_taux
  - permission: accounting.view
  - fichier: assets/js/compta.js
---
La rubrique « Taux de change » de « Comptabilité » tient les taux qui convertissent le dollar (USD) et la
gourde (HTG) en pesos (DOP). Un taux dit combien de pesos vaut une unité de la devise, à partir d'une
date.

Saisir un taux (administration) :
1. Cliquez sur « Nouveau taux ».
2. Choisissez la devise, écrivez le taux (pesos pour une unité), la date à partir de laquelle il vaut
   (elle commence à minuit, heure de Santo Domingo), la source (banque centrale, banque ou manuel) et la
   référence de la source (par exemple « BCRD, taux du jour »).
3. Cochez « Je l'ai vérifié contre cette source » si c'est le cas ; la référence est alors obligatoire.
4. Cliquez sur « Enregistrer ».

Les statuts :
- À vérifier : le taux est noté mais ne sert jamais. « Vérifier » demande la source qui le confirme.
- Vérifié : il sert aux écritures datées à partir de sa date.
- Retiré : il ne sert plus.

Un taux ne se modifie pas : on le retire (« Retirer », avec un motif, seulement s'il n'a jamais servi)
et on en saisit un autre. La colonne « A servi » dit s'il a déjà été utilisé par une écriture.

Sans taux vérifié pour une date, une écriture en dollars ou en gourdes reste en brouillon : on ne devine
jamais un taux. Après la saisie et la vérification du taux, publiez les brouillons avec « Publier ce qui
attend » (Vue d'ensemble) ou « Publier » dans leur fiche. Une écriture publiée garde le taux de sa
publication, même si un nouveau taux est saisi plus tard.
