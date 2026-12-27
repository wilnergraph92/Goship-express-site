---
id: interne.colis.onglet
categorie: tableau_de_bord
module: colis
audience: interne
permission_requise: shipments.view
sensibilite: guide
langue: fr
titre: L'onglet Colis : la liste, la recherche, la fiche d'un colis et les actions
source: fichier_code:assets/js/admin.js
decision_requise: non
dependances:
  - onglet: colis
  - fonction: public.trouver_colis
  - fonction: public.modifier_colis
  - permission: shipments.view
---
À quoi il sert : retrouver un colis, savoir où il est, à qui il est et ce qui lui est arrivé, puis agir
(statut, modification, facture, étiquette).

Qui peut quoi : voir les colis (shipments.view, toute l'équipe) ; enregistrer (shipments.create) ;
modifier (shipments.edit) ; changer le statut (shipments.change_status) ; corriger un statut (permission
de corriger, motif obligatoire) ; supprimer (shipments.delete, administration).

Les compteurs du haut : une carte par statut (Reçus, Emballés, Embarqués, Centre de distribution,
Transférés à la succursale, Disponibles, Action requise, Livrés sur 30 jours) et Clients inscrits. Un
clic sur une carte filtre la liste ; « Clients inscrits » ouvre l'onglet Clients.

Chercher et filtrer : numéro de colis, code client, nom ou numéro de suivi du vendeur (principal ou
associé). Filtres : statut (« Colis en cours » par défaut, « Tous les colis » ou un statut), service
(aérien, maritime, terrestre), destination (Haïti, République dominicaine, États-Unis), date de
réception (Reçus du… au…). « Réinitialiser les filtres » revient à la liste complète. Depuis la fiche
d'un client, « Ses colis » filtre sur lui ; « Voir tous les colis » retire ce filtre.

Les attributs d'un colis : numéro GoShip et code-barres, client (destinataire), expéditeur (magasin),
contenu, poids en livres, prix (calculé par la base, ou fixé à la main), tarif par livre, service,
pays de destination, ville de livraison, adresse de livraison (facultative, celle du colis, jamais
celle du profil), lieu de réception, numéro de suivi du vendeur (principal), numéros de suivi associés,
numéro de commande du commerçant, statut, date d'enregistrement, facture.

La fiche d'un colis (clic ou Entrée sur la ligne) : informations générales et code-barres,
destinataire, expéditeur, le colis, le parcours en sept étapes (Reçu, Emballé, Embarqué, Centre de
distribution, Transféré à la succursale, Disponible, Livré), l'historique complet (date, lieu, auteur,
message de chaque événement), les numéros de suivi, et « Chez le transporteur » s'il est suivi. Un
champ que la base ne connaît pas n'est pas affiché. Boutons selon le rôle : « Mettre à jour »,
« Modifier », « Voir la facture », « Étiquette ».

Agir sur plusieurs colis : cocher des lignes (ou la case de l'en-tête) fait apparaître « Changer le
statut », « Imprimer les étiquettes », « Supprimer » (administration) et « Annuler la sélection ». La
base vérifie chaque colis : un colis qui ne peut pas suivre est refusé sans bloquer les autres.

Les règles : le statut ne change que par un événement (fenêtre « Mettre à jour » ou poste de scan) ;
une ligne d'historique ne se modifie jamais, une erreur se corrige par un événement « Correction » avec
motif ; les étapes internes (inspecté, consolidé, chargé) ne sont pas montrées au client ; supprimer
efface le colis et son historique (le journal en garde la trace) : seulement pour un doublon.

Les liens : enregistrer un colis crée sa facture (Factures), passe la pré-alerte à « reçue »
(Pré-alertes) et prévient le client ; « Voir la facture » ouvre la facture ; « Chez le transporteur »
vient du Suivi transporteurs ; chaque étape est comptée dans la Vue générale et Analytics.

Les données du client (téléphone, adresse, e-mail) ne se donnent qu'au client lui-même, après avoir
vérifié son identité.

Questions types :
- Comment fonctionne l'onglet Colis ?
- Comment trouver un colis ?
- Comment lire la fiche d'un colis ?
- Que veulent dire les cartes de statut ?
- Comment filtrer les colis par statut ou par date ?
- Comment changer le statut de plusieurs colis ?
- Comment imprimer plusieurs étiquettes ?
- Qui peut supprimer un colis ?
- Quels sont les attributs d'un colis ?
- Pourquoi je ne trouve pas un colis ?
