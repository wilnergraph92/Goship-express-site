---
id: interne.tableau.circulation
categorie: tableau_de_bord
module: apercu
audience: interne
permission_requise: shipments.view
sensibilite: guide
langue: fr
titre: Comment les onglets du tableau de bord communiquent entre eux
source: fichier_code:assets/js/admin.js
decision_requise: non
dependances:
  - fichier: assets/js/admin.js
  - fichier: assets/js/scanner.js
  - fichier: assets/js/prealertes.js
---
Les onglets ne se passent pas de données entre eux : ils lisent et écrivent tous la même base. Un geste
fait dans un onglet est donc vu partout dès que l'autre onglet relit la base. Voici les liens les plus
utiles, onglet par onglet.

Vue générale
- « Colis à traiter » et « À surveiller » ouvrent la fiche du colis (onglet Colis) pour le mettre à jour.
- Les chiffres de colis, d'argent et de clients viennent des mêmes définitions qu'Analytics.

Colis
- Les cartes de statut filtrent la liste ; « Clients inscrits » ouvre l'onglet Clients.
- La fiche d'un colis mène à sa facture (« Voir la facture », onglet Factures), à son étiquette, à ses
  numéros de suivi et à ce qu'en dit le transporteur (données de l'onglet Suivi transporteurs).
- Enregistrer un colis crée sa facture (onglet Factures), passe la pré-alerte correspondante à « reçue »
  (onglet Pré-alertes), prévient le client et, si la comptabilité est démarrée, note la créance
  (onglet Comptabilité).
- Changer un statut écrit un événement visible dans l'historique, dans l'espace du client, dans les
  chiffres de la vue générale et dans les messages au client.

Scanner
- Un scan passe par la même porte que la fenêtre « Mettre à jour » : le colis change dans l'onglet Colis.
- Un numéro de suivi sans colis cherche les pré-alertes en attente ; le choix ouvre le formulaire du
  colis déjà rempli.
- Les opérations du poste sont comptées dans la vue générale et le module Scanner d'Analytics.

Pré-alertes
- « Enregistrer le colis » ouvre le formulaire du colis rempli avec l'annonce.
- Le suivi chez le transporteur d'une pré-alerte est dans l'onglet Suivi transporteurs.

Suivi transporteurs
- « Livré, pas reçu » renvoie vers l'entrepôt, puis vers l'enregistrement depuis la pré-alerte.
- Il ne change jamais le statut d'un colis ni une pré-alerte.

Clients
- « Ses colis » ouvre l'onglet Colis filtré sur ce client ; « Ses factures » mène à ses factures ;
  « + Colis » ouvre l'enregistrement d'un colis déjà rempli avec lui.

Factures
- Une facture naît avec le colis ; ses paiements nourrissent « Encaissements », Analytics, les
  rapports et la comptabilité (revenu à l'encaissement).
- La devise de paiement (HTG, DOP) prend le taux vérifié tenu dans la Comptabilité.

Comptabilité
- Elle ne se saisit pas pour les ventes : factures et paiements y arrivent seuls. On y saisit les
  fournisseurs, les dépenses, les taux, les relevés de banque et les écritures manuelles.

Équipe
- La promotion allumée ici change le tarif proposé dans le formulaire d'un nouveau colis.
- Le rôle donné ici décide quels onglets la personne voit et ce que la base lui permet.
- La double authentification obligatoire s'applique à tous les onglets.

Fiches de l'assistant
- Ce qui y est approuvé devient ce que l'assistant de l'équipe et celui des clients peuvent répondre.

Programmes
- Ils réagissent aux réceptions de colis et aux paiements, sans jamais bloquer ces opérations ; un
  avantage obtenu s'applique à la main sur la facture.

Rapport et Analytics
- Ils relisent la base sur une période ; un rapport enregistré garde sa définition, pas ses chiffres.

Questions types :
- Comment les onglets communiquent entre eux ?
- Quels sont les liens entre les onglets ?
- Que se passe-t-il dans les autres onglets quand j'enregistre un colis ?
- Pourquoi la facture apparaît toute seule ?
- Où voir le colis d'une pré-alerte ?
- Le paiement apparaît-il dans la comptabilité ?
- La promotion change-t-elle le formulaire du colis ?
- Le scanner change-t-il le colis dans l'onglet Colis ?
