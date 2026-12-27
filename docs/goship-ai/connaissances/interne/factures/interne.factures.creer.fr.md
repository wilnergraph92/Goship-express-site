---
id: interne.factures.creer
categorie: tableau_de_bord
module: factures
audience: interne
permission_requise: invoices.create
sensibilite: guide
langue: fr
titre: Lire la liste des factures et créer une facture
source: fichier_code:assets/js/admin.js
decision_requise: non
dependances:
  - onglet: factures
  - fonction: public.creer_facture
  - permission: invoices.create
---
Les états d'une facture, la liste et ses filtres, la fiche, l'envoi par WhatsApp, et la création d'une facture : colis à facturer, échéance, balance, devise de paiement et lien de paiement.

La facture naît avec le colis : Quand un colis est enregistré, la base crée sa facture elle-même, sans frais de service. « Nouvelle facture » sert donc à facturer des colis qui n'ont pas de facture active (par exemple après une annulation), ou à créer une facture libre. Un colis déjà sur une facture active est refusé : on ne facture jamais deux fois le même colis.

Les états d'une facture : La base stocke trois statuts (à payer, payée, annulée) et en déduit deux autres : « payée en partie » (un acompte reçu) et « en retard » (échéance passée avec un reste à payer). Le payé, le reste et l'état sont calculés par la base. Le grand total est arrêté à la création ; il ne change que par une correction motivée.

La liste et la fiche : Le filtre propose : à payer, payées en partie, en retard, toutes, payées, annulées ; « Afficher plus de factures » charge la suite. Avec le droit de voir les rapports, trois chiffres en haut : à encaisser, en retard, encaissé ce mois-ci. Un clic sur une ligne ouvre la fiche : lignes, paiements et montants, tous lus par la même règle que la facture imprimée. Les boutons de la fiche : « Encaisser », « Imprimer », « Détails », « WhatsApp », « Sortir des colis », « Annuler », selon l'état et votre rôle.

Le bouton WhatsApp : Pour une facture avec un reste à payer et un client qui a un téléphone, « WhatsApp » ouvre WhatsApp avec un message déjà écrit dans la langue du client : son prénom, le numéro de facture, le montant à payer (et son équivalent dans sa devise) et le lien de paiement s'il existe. C'est vous qui envoyez le message depuis WhatsApp : relisez-le avant d'appuyer sur Envoyer.

Créer une facture : Saisissez le code client : seuls les colis de ce client apparaissent, car une facture ne mélange jamais deux clients. Cochez les colis à facturer ; le montant est calculé à partir des colis cochés, sans frais de service (ils s'ajoutent au regroupement ou à l'encaissement). Indiquez l'échéance (« À payer avant le ») et, si besoin, une note pour le client. Le récapitulatif montre total colis, frais de service, balance ajoutée, grand total, déjà payé et reste à payer.

La balance : La balance est un montant que le client doit en plus (par exemple un ancien solde). Elle s'ajoute au total de la facture. Son motif est obligatoire dès qu'elle est inscrite ou changée, et il est gardé au journal. La balance ne descend jamais sous ce qui a déjà été payé.

La devise de paiement : La facture reste toujours en dollars. Si le client paie en gourdes (HTG) ou en pesos dominicains (DOP), choisissez sa devise : la facture montre aussi le montant dans cette devise. Le taux vient du taux vérifié de la comptabilité ; « Saisir le taux à la main » permet un autre taux, que la base refuse s'il est trop éloigné du taux vérifié. Ce taux n'entre dans aucune écriture : il sert seulement à dire combien payer.

Le lien de paiement : Laissé vide, un lien PayPal est créé avec le montant : le client paie par carte Visa ou Mastercard. Vous pouvez aussi coller un lien Azul. Ne collez jamais un lien que vous ne connaissez pas.

Pas à pas :
1. Ouvrez l'onglet « Factures » et choisissez le filtre (à payer, en retard…).
2. Cliquez sur une facture pour ouvrir sa fiche et lire ses lignes, ses paiements et son reste.
3. Pour une nouvelle facture, cliquez sur « Nouvelle facture ».
4. Saisissez le code client, puis cochez les colis à facturer.
5. Vérifiez le montant et le récapitulatif ; indiquez l'échéance.
6. Si le client doit un ancien solde, inscrivez la balance et son motif.
7. Choisissez la devise du client (USD, HTG ou DOP) ; ne saisissez un taux à la main que sur instruction.
8. Laissez le lien de paiement vide pour un lien PayPal automatique, puis cliquez sur « Enregistrer ».
9. Pour l'envoyer, cliquez sur « Imprimer » ou « WhatsApp » depuis la fiche, et relisez le message.

Questions types :
- Comment créer une facture ?
- Quels sont les états d'une facture ?
- Pourquoi le colis a déjà une facture ?
- Comment envoyer une facture par WhatsApp ?
- C'est quoi la balance ?
- Comment facturer en gourdes ou en pesos ?
- D'où vient le taux de la devise de paiement ?
- Comment mettre un lien de paiement ?
- Que veut dire en retard ?
