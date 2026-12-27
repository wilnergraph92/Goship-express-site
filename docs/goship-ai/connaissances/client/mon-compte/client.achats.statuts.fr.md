---
id: client.achats.statuts
categorie: suivi
module: mon-compte
audience: client
sensibilite: client
langue: fr
titre: Ce que veulent dire les étapes d'un achat en route
source: fichier_code:outils/generateur/pages/textes-compte.html
decision_requise: non
dependances:
  - fonction: public.mes_suivis_externes
  - fichier: outils/generateur/pages/textes-compte.html
---
Dans « Mon compte », chaque achat annoncé montre ce qu'en dit son transporteur, avant l'arrivée à
Miami. Ces nouvelles viennent du transporteur, pas de GoShip.

- « En attente des premières nouvelles du transporteur » : le numéro est accepté mais le transporteur
  ne l'a pas encore scanné. Cela peut prendre quelques jours.
- « Le vendeur a préparé l'envoi », puis « En route vers Miami » : le colis voyage vers l'entrepôt.
- « Livré par le transporteur — en attente de réception à l'entrepôt GoShip » : le transporteur l'a
  déposé. GoShip ne l'a pas encore enregistré.
- « Arrivé à Miami » : GoShip a reçu le colis ; il se suit ensuite dans « Mes colis ».
- « Tentative de livraison échouée », « Incident chez le transporteur » ou « Retourné à
  l'expéditeur » : contactez le magasin ou le transporteur.
- « Ceci ressemble à un numéro de commande » : entrez le numéro de suivi du transporteur, indiqué dans
  les détails d'expédition.
- « Amazon ne partage pas ce suivi » : votre colis sera suivi dès son arrivée à Miami.

Questions types :
- Que veut dire le statut de mon achat ?
- Le transporteur dit livré mais GoShip n'a pas reçu mon colis
- Mon achat annoncé est en attente des premières nouvelles
- Que veut dire « Arrivé à Miami » ?
- What does my purchase status mean?
- The carrier says delivered but my package is not received
- ¿Qué significa el estado de mi compra?
- El transportista dice entregado pero GoShip no lo recibió
