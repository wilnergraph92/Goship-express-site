---
id: client.tarifs.transport
categorie: tarifs
module: tarifs
audience: client
sensibilite: sensible
langue: fr
titre: Comment se calcule le prix du transport
source: fonction_sql:public.tarifs()
decision_requise: oui
dependances:
  - fonction: public.tarifs
  - fonction: public.regrouper
  - fonction: public.encaisser_facture
---
Le transport est facturé au poids : {{tarif_par_livre}} par livre, au tarif en vigueur (promotion
comprise, s'il y en a une).

Des frais de service de {{frais_service}} s'ajoutent une seule fois par facture, jamais deux fois :
quand plusieurs colis sont regroupés sur une même facture, ou au moment du paiement.

Le prix d'un colis est fixé quand il est enregistré : un changement de tarif ne modifie pas une
facture déjà remise.

Questions types :
- Combien coûte le transport ?
- Quels sont vos tarifs ?
- Quel est le prix par livre ?
- Combien coûte l'envoi d'un colis ?
- Quels sont les frais de service ?
- Comment est calculé le prix de mon colis ?
- How much does shipping cost?
- What is the price per pound?
- ¿Cuánto cuesta el envío?
- ¿Cuál es el precio por libra?
