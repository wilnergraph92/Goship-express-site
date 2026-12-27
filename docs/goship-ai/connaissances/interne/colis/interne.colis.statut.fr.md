---
id: interne.colis.statut
categorie: tableau_de_bord
module: colis
audience: interne
permission_requise: shipments.change_status
sensibilite: guide
langue: fr
titre: Mettre à jour le statut d'un colis
source: fichier_code:assets/js/admin.js
decision_requise: non
dependances:
  - onglet: colis
  - fonction: public.changer_statut_colis
  - permission: shipments.change_status
---
Les huit statuts, l'ordre qu'ils doivent suivre, l'action requise et sa résolution, la correction avec motif, le lieu de « Disponible » et les messages que la base envoie au client.

Le statut ne change que par un événement : On ne modifie pas un statut comme un champ : on enregistre un événement (« Emballé », « Expédié », « Disponible »…). La base vérifie que cet événement suit le parcours, l'écrit dans l'historique, change le statut et prévient le client selon ses règles, le tout en une seule opération. Aucun autre chemin ne change un statut, même depuis la base.

L'ordre du parcours : Reçu peut passer à Emballé ou directement à Embarqué. Emballé passe à Embarqué. Embarqué passe au Centre de distribution, à Transféré à la succursale ou à Disponible. Centre de distribution passe à Transféré à la succursale ou à Disponible. Transféré à la succursale passe à Disponible. Disponible passe à Livré. Livré est la fin du parcours. À tout moment avant la livraison, le colis peut passer en « Action requise ». La fenêtre ne propose que les statuts que la base accepte.

Action requise et sa résolution : « Action requise » signale un colis bloqué (adresse à vérifier, paiement, document, colis abîmé…). Expliquez la raison dans le message pour le client ou dans la note interne. Quand le problème est réglé, l'événement « Action résolue » ramène le colis à l'étape où il était, ou à l'étape suivante permise. Un colis en action requise apparaît dans la liste « Colis à traiter » de la vue générale et dans la cloche des alertes.

Revenir en arrière est une correction : Revenir à l'étape précédente (par exemple un colis marqué « Livré » par erreur) est une correction. Elle demande la permission de corriger et un motif interne obligatoire, par exemple « Marqué livré par erreur : le client n'est pas encore venu ». Elle est notée au journal avec votre nom ; l'étape annulée disparaît de ce que voit le client, mais reste dans l'historique interne.

Le lieu et le message pour le client : Le lieu (par exemple Port-au-Prince) précise où l'étape a eu lieu. Pour « Disponible », indiquez l'agence où le client vient chercher son colis : le client le lit dans son message. Le message pour le client (facultatif) est visible dans son espace, par exemple « Retrait possible à partir de demain 10 h ». N'y écrivez jamais une donnée interne ou un avis sur le client.

Les messages au client : La page n'envoie aucun message : c'est la base qui prévient le client (espace client, téléphone, e-mail, WhatsApp selon les règles) quand une étape publique est enregistrée. Le bouton « Messages au client » de la fenêtre montre ce qui a été envoyé et l'état de chaque envoi. Un envoi n'est dit « envoyé » ou « livré » que sur réponse du fournisseur ; une adresse e-mail bloquée affiche sa cause.

Pas à pas :
1. Ouvrez la fiche du colis et cliquez sur « Mettre à jour ».
2. Choisissez le nouveau statut parmi ceux proposés.
3. Indiquez le lieu de l'étape ; pour « Disponible », l'agence de retrait.
4. Ajoutez, si utile, un message pour le client.
5. Pour revenir à l'étape précédente, écrivez le motif de la correction.
6. Cliquez sur « Mettre à jour ».
7. Si besoin, ouvrez « Messages au client » pour voir ce qui a été envoyé.
8. Pour un lot de colis au même stade, cochez-les dans la liste et utilisez « Changer le statut ».

Questions types :
- Comment changer le statut d'un colis ?
- Dans quel ordre vont les statuts ?
- Que veut dire action requise ?
- Comment résoudre une action requise ?
- Comment corriger un colis marqué livré par erreur ?
- Comment revenir à l'étape précédente ?
- Le client est-il prévenu quand je change le statut ?
- Où voir les messages envoyés au client ?
- Quel lieu mettre pour Disponible ?
- Pourquoi ce statut n'est pas proposé ?
