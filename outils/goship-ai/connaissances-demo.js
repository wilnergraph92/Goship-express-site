/* Généré par outils/goship-ai/connaissances.py demo depuis docs/goship-ai/connaissances/ : ne pas modifier.
   Copie de démonstration seulement (répondeur sans IA du mode démo, assets/js/api.js) ; jamais publiée
   (outils/ n'est pas mis en ligne). Ces fiches ne sont PAS forcément validées par le propriétaire. */
window.GoshipConnaissancesDemo = {
 "fiches": [
  {
   "id": "client.achats.annoncer",
   "audience": "client",
   "langue": "fr",
   "module": "mon-compte",
   "titre": "Annoncer un achat avant son arrivée (pré-alerte)",
   "contenu": "Quand vous achetez en ligne un article livré à votre adresse de Miami, vous pouvez l'annoncer à GoShip\navant son arrivée. On appelle cela une pré-alerte. Vous l'annoncez depuis « Mon compte » sur le site,\nou depuis l'application.\n\nIndiquez le numéro de suivi du transporteur : il figure dans les détails d'expédition du magasin. Le\nnuméro de commande du magasin n'est pas un numéro de suivi ; il a son propre champ. Vous pouvez ajouter\nd'autres numéros de suivi pour le même achat.\n\nVotre profil doit être complet (nom, téléphone, pays et ville) pour annoncer un achat. S'il ne l'est\npas, complétez-le d'abord dans « Mon compte ».\n\nQuand le colis arrive à l'entrepôt de Miami et qu'il est enregistré avec un de ces numéros de suivi,\nvotre achat annoncé est reconnu tout seul et apparaît comme arrivé à Miami. « Livré par le\ntransporteur » veut dire que le transporteur l'a déposé : ce n'est pas encore la réception par GoShip.\n\nQuestions types :\n- Comment annoncer un achat ?\n- Comment faire une pré-alerte ?\n- Où mettre le numéro de suivi de mon colis ?\n- Je ne peux pas annoncer mon achat\n- How do I pre-alert a package?\n- Where do I enter my tracking number?\n- ¿Cómo hago una pre-alerta?\n- ¿Dónde pongo el número de rastreo?"
  },
  {
   "id": "client.achats.statuts",
   "audience": "client",
   "langue": "fr",
   "module": "mon-compte",
   "titre": "Ce que veulent dire les étapes d'un achat en route",
   "contenu": "Dans « Mon compte », chaque achat annoncé montre ce qu'en dit son transporteur, avant l'arrivée à\nMiami. Ces nouvelles viennent du transporteur, pas de GoShip.\n\n- « En attente des premières nouvelles du transporteur » : le numéro est accepté mais le transporteur\n  ne l'a pas encore scanné. Cela peut prendre quelques jours.\n- « Le vendeur a préparé l'envoi », puis « En route vers Miami » : le colis voyage vers l'entrepôt.\n- « Livré par le transporteur — en attente de réception à l'entrepôt GoShip » : le transporteur l'a\n  déposé. GoShip ne l'a pas encore enregistré.\n- « Arrivé à Miami » : GoShip a reçu le colis ; il se suit ensuite dans « Mes colis ».\n- « Tentative de livraison échouée », « Incident chez le transporteur » ou « Retourné à\n  l'expéditeur » : contactez le magasin ou le transporteur.\n- « Ceci ressemble à un numéro de commande » : entrez le numéro de suivi du transporteur, indiqué dans\n  les détails d'expédition.\n- « Amazon ne partage pas ce suivi » : votre colis sera suivi dès son arrivée à Miami.\n\nQuestions types :\n- Que veut dire le statut de mon achat ?\n- Le transporteur dit livré mais GoShip n'a pas reçu mon colis\n- Mon achat annoncé est en attente des premières nouvelles\n- Que veut dire « Arrivé à Miami » ?\n- What does my purchase status mean?\n- The carrier says delivered but my package is not received\n- ¿Qué significa el estado de mi compra?\n- El transportista dice entregado pero GoShip no lo recibió"
  },
  {
   "id": "client.tarifs.transport",
   "audience": "client",
   "langue": "fr",
   "module": "tarifs",
   "titre": "Comment se calcule le prix du transport",
   "contenu": "Le transport est facturé au poids : {{tarif_par_livre}} par livre, au tarif en vigueur (promotion\ncomprise, s'il y en a une).\n\nDes frais de service de {{frais_service}} s'ajoutent une seule fois par facture, jamais deux fois :\nquand plusieurs colis sont regroupés sur une même facture, ou au moment du paiement.\n\nLe prix d'un colis est fixé quand il est enregistré : un changement de tarif ne modifie pas une\nfacture déjà remise.\n\nQuestions types :\n- Combien coûte le transport ?\n- Quels sont vos tarifs ?\n- Quel est le prix par livre ?\n- Combien coûte l'envoi d'un colis ?\n- Quels sont les frais de service ?\n- Comment est calculé le prix de mon colis ?\n- How much does shipping cost?\n- What is the price per pound?\n- ¿Cuánto cuesta el envío?\n- ¿Cuál es el precio por libra?"
  },
  {
   "id": "public.adresse_miami.fonctionnement",
   "audience": "public",
   "langue": "fr",
   "module": "adresse-miami",
   "titre": "Votre adresse à Miami : comment acheter aux États-Unis avec GoShip",
   "contenu": "Beaucoup de boutiques en ligne américaines ne livrent ni en Haïti ni en République dominicaine, mais\nelles livrent en Floride. En ouvrant un compte GoShip, vous recevez une adresse à votre nom, à notre\nentrepôt de Medley, dans l'agglomération de Miami. En République dominicaine, on appelle aussi cela un\n« casillero ». L'ouverture du compte et de l'adresse est sans frais.\n\nComment ça marche :\n\n1. Créez votre compte sur le site ou dans l'application. Votre adresse et votre code client GSE\n   s'affichent aussitôt dans « Mon compte ».\n2. Au moment de payer sur la boutique en ligne, copiez cette adresse comme adresse de livraison, avec\n   votre code client juste après votre nom. C'est ainsi que nous reconnaissons vos colis dès leur\n   arrivée.\n3. Annoncez votre achat dans « Mon compte » avec le numéro de suivi du vendeur.\n4. Dès que le colis arrive, nous l'enregistrons et le photographions. Il apparaît dans « Mon compte »\n   et dans l'application.\n5. Nous l'envoyons par avion ou par bateau vers Haïti ou la République dominicaine.\n\nL'adresse exacte, prête à copier, se trouve dans votre compte une fois qu'il est ouvert.\n\nCe qui est compris : la réception de vos colis avec une photo de chacun, une garde gratuite pour\nregrouper plusieurs achats en un seul envoi, le suivi de chaque étape sur le site et dans\nl'application, et un emballage renforcé sur demande. Vous payez le transport de vos colis : les tarifs\nsont sur la page « Tarifs » du site. Les marchandises dangereuses et interdites ne peuvent pas voyager.\n\nQuestions types :\n- Comment avoir une adresse à Miami ?\n- Comment acheter sur Amazon et recevoir en Haïti ?\n- Comment acheter aux États-Unis depuis la République dominicaine ?\n- C'est quoi un casillero ?\n- Est-ce que l'adresse est gratuite ?\n- Quelle adresse mettre sur la boutique en ligne ?\n- How do I get a Miami address?\n- How can I shop in the United States and ship to Haiti?\n- ¿Cómo obtengo una dirección en Miami?\n- ¿Cómo funciona el casillero?"
  }
 ]
};
