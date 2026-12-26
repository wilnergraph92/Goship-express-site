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
- Comment est calculé le prix de mon colis ?
- Pourquoi les frais de service sont sur ma facture ?
- Les frais de service sont-ils comptés deux fois ?
- Le prix de mon colis peut-il changer ?
- How is the price of my package calculated?
- ¿Cómo se calcula el precio de mi paquete?
