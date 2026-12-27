---
id: interne.prealertes.traiter
categorie: tableau_de_bord
module: prealertes
audience: interne
permission_requise: shipments.view
sensibilite: guide
langue: fr
titre: L'onglet Pré-alertes du tableau de bord
source: fichier_code:outils/generateur/pages/admin.html
decision_requise: non
dependances:
  - onglet: prealertes
  - fonction: public.modifier_prealerte
  - fonction: public.supprimer_prealerte
  - fichier: assets/js/prealertes.js
---
L'onglet « Pré-alertes » montre les achats que les clients ont annoncés avant leur arrivée. Le filtre
choisit les pré-alertes en attente, reçues, annulées, ou toutes.

Une pré-alerte passe à « Reçue » toute seule quand un colis est enregistré pour le même client avec le
même numéro de suivi. Il n'y a rien à faire à la main.

Modifier une pré-alerte en attente demande la permission shipments.edit ; le motif est facultatif.
La supprimer demande shipments.delete et un motif obligatoire ; une pré-alerte déjà reçue ne se
supprime jamais. Le journal garde une trace de chaque modification et de chaque suppression.
