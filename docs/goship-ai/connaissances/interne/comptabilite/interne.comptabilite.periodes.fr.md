---
id: interne.comptabilite.periodes
categorie: tableau_de_bord
module: comptabilite
audience: interne
permission_requise: accounting.view
sensibilite: guide
langue: fr
titre: La rubrique Périodes : clôturer et rouvrir un mois
source: fichier_code:assets/js/compta.js
decision_requise: non
dependances:
  - onglet: comptabilite
  - fonction: public.compta_periodes
  - fonction: public.compta_changer_periode
  - fonction: public.compta_avant_cloture
  - permission: accounting.view
  - fichier: assets/js/compta.js
---
La rubrique « Périodes » de « Comptabilité » montre les mois de l'année choisie (cette année ou les deux
précédentes) : le mois, son statut (ouvert ou clôturé), le nombre de brouillons, le nombre d'écritures
publiées et le motif de la dernière décision.

Un mois clôturé ne reçoit plus aucune écriture, même automatique : une écriture datée de ce mois reste en
brouillon. Clôturez vers la fin de chaque mois, une fois ses écritures vérifiées.

Clôturer un mois (administration) :
1. Cliquez sur « Clôturer » sur la ligne du mois (un mois commencé ou passé).
2. La fenêtre rappelle ce qui reste à faire dans ce mois : les brouillons, les lignes de banque non
   rapprochées, les dépenses en attente, les anomalies et les écritures déséquilibrées. Réglez-les
   d'abord si possible : la base compte, la personne décide.
3. Écrivez le motif (5 caractères au moins, gardé au journal) et cliquez sur « Clôturer ».

Rouvrir un mois clôturé : « Rouvrir », avec un motif. Le mois reçoit de nouveau des écritures.

Avant de clôturer, ouvrez aussi la rubrique « Contrôles ». Un mois passé qui n'est pas encore clôturé y
est signalé.
