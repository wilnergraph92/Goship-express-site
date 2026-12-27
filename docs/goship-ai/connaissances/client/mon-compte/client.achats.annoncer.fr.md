---
id: client.achats.annoncer
categorie: prealerte
module: mon-compte
audience: client
sensibilite: client
langue: fr
titre: Annoncer un achat avant son arrivée (pré-alerte)
source: fichier_code:outils/generateur/pages/textes-compte.html
decision_requise: non
dependances:
  - fonction: public.creer_prealerte
  - fonction: public.mes_suivis_externes
  - fichier: assets/js/compte.js
---
Quand vous achetez en ligne un article livré à votre adresse de Miami, vous pouvez l'annoncer à GoShip
avant son arrivée. On appelle cela une pré-alerte. Vous l'annoncez depuis « Mon compte » sur le site,
ou depuis l'application.

Indiquez le numéro de suivi du transporteur : il figure dans les détails d'expédition du magasin. Le
numéro de commande du magasin n'est pas un numéro de suivi ; il a son propre champ. Vous pouvez ajouter
d'autres numéros de suivi pour le même achat.

Votre profil doit être complet (nom, téléphone, pays et ville) pour annoncer un achat. S'il ne l'est
pas, complétez-le d'abord dans « Mon compte ».

Quand le colis arrive à l'entrepôt de Miami et qu'il est enregistré avec un de ces numéros de suivi,
votre achat annoncé est reconnu tout seul et apparaît comme arrivé à Miami. « Livré par le
transporteur » veut dire que le transporteur l'a déposé : ce n'est pas encore la réception par GoShip.

Questions types :
- Comment annoncer un achat ?
- Comment faire une pré-alerte ?
- Où mettre le numéro de suivi de mon colis ?
- Je ne peux pas annoncer mon achat
- How do I pre-alert a package?
- Where do I enter my tracking number?
- ¿Cómo hago una pre-alerta?
- ¿Dónde pongo el número de rastreo?
