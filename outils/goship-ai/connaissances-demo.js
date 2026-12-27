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
   "sensibilite": "client",
   "decision_requise": false,
   "contenu": "Quand vous achetez en ligne un article livré à votre adresse de Miami, vous pouvez l'annoncer à GoShip\navant son arrivée. On appelle cela une pré-alerte. Vous l'annoncez depuis « Mon compte » sur le site,\nou depuis l'application.\n\nIndiquez le numéro de suivi du transporteur : il figure dans les détails d'expédition du magasin. Le\nnuméro de commande du magasin n'est pas un numéro de suivi ; il a son propre champ. Vous pouvez ajouter\nd'autres numéros de suivi pour le même achat.\n\nVotre profil doit être complet (nom, téléphone, pays et ville) pour annoncer un achat. S'il ne l'est\npas, complétez-le d'abord dans « Mon compte ».\n\nQuand le colis arrive à l'entrepôt de Miami et qu'il est enregistré avec un de ces numéros de suivi,\nvotre achat annoncé est reconnu tout seul et apparaît comme arrivé à Miami. « Livré par le\ntransporteur » veut dire que le transporteur l'a déposé : ce n'est pas encore la réception par GoShip.\n\nQuestions types :\n- Comment annoncer un achat ?\n- Comment faire une pré-alerte ?\n- Où mettre le numéro de suivi de mon colis ?\n- Je ne peux pas annoncer mon achat\n- How do I pre-alert a package?\n- Where do I enter my tracking number?\n- ¿Cómo hago una pre-alerta?\n- ¿Dónde pongo el número de rastreo?"
  },
  {
   "id": "client.achats.statuts",
   "audience": "client",
   "langue": "fr",
   "module": "mon-compte",
   "titre": "Ce que veulent dire les étapes d'un achat en route",
   "sensibilite": "client",
   "decision_requise": false,
   "contenu": "Dans « Mon compte », chaque achat annoncé montre ce qu'en dit son transporteur, avant l'arrivée à\nMiami. Ces nouvelles viennent du transporteur, pas de GoShip.\n\n- « En attente des premières nouvelles du transporteur » : le numéro est accepté mais le transporteur\n  ne l'a pas encore scanné. Cela peut prendre quelques jours.\n- « Le vendeur a préparé l'envoi », puis « En route vers Miami » : le colis voyage vers l'entrepôt.\n- « Livré par le transporteur — en attente de réception à l'entrepôt GoShip » : le transporteur l'a\n  déposé. GoShip ne l'a pas encore enregistré.\n- « Arrivé à Miami » : GoShip a reçu le colis ; il se suit ensuite dans « Mes colis ».\n- « Tentative de livraison échouée », « Incident chez le transporteur » ou « Retourné à\n  l'expéditeur » : contactez le magasin ou le transporteur.\n- « Ceci ressemble à un numéro de commande » : entrez le numéro de suivi du transporteur, indiqué dans\n  les détails d'expédition.\n- « Amazon ne partage pas ce suivi » : votre colis sera suivi dès son arrivée à Miami.\n\nQuestions types :\n- Que veut dire le statut de mon achat ?\n- Le transporteur dit livré mais GoShip n'a pas reçu mon colis\n- Mon achat annoncé est en attente des premières nouvelles\n- Que veut dire « Arrivé à Miami » ?\n- What does my purchase status mean?\n- The carrier says delivered but my package is not received\n- ¿Qué significa el estado de mi compra?\n- El transportista dice entregado pero GoShip no lo recibió"
  },
  {
   "id": "client.tarifs.transport",
   "audience": "client",
   "langue": "fr",
   "module": "tarifs",
   "titre": "Comment se calcule le prix du transport",
   "sensibilite": "sensible",
   "decision_requise": true,
   "contenu": "Le transport est facturé au poids : {{tarif_par_livre}} par livre, au tarif en vigueur (promotion\ncomprise, s'il y en a une).\n\nDes frais de service de {{frais_service}} s'ajoutent une seule fois par facture, jamais deux fois :\nquand plusieurs colis sont regroupés sur une même facture, ou au moment du paiement.\n\nLe prix d'un colis est fixé quand il est enregistré : un changement de tarif ne modifie pas une\nfacture déjà remise.\n\nQuestions types :\n- Comment est calculé le prix de mon colis ?\n- Pourquoi les frais de service sont sur ma facture ?\n- Les frais de service sont-ils comptés deux fois ?\n- Le prix de mon colis peut-il changer ?\n- How is the price of my package calculated?\n- ¿Cómo se calcula el precio de mi paquete?"
  },
  {
   "id": "public.adresse_miami.fonctionnement",
   "audience": "public",
   "langue": "fr",
   "module": "adresse-miami",
   "titre": "Votre adresse à Miami : comment acheter aux États-Unis avec GoShip",
   "sensibilite": "guide",
   "decision_requise": false,
   "contenu": "Beaucoup de boutiques en ligne américaines ne livrent ni en Haïti ni en République dominicaine, mais\nelles livrent en Floride. En ouvrant un compte GoShip, vous recevez une adresse à votre nom, à notre\nentrepôt de Medley, dans l'agglomération de Miami. En République dominicaine, on appelle aussi cela un\n« casillero ». L'ouverture du compte et de l'adresse est sans frais.\n\nComment ça marche :\n\n1. Créez votre compte sur le site ou dans l'application. Votre adresse et votre code client GSE\n   s'affichent aussitôt dans « Mon compte ».\n2. Au moment de payer sur la boutique en ligne, copiez cette adresse comme adresse de livraison, avec\n   votre code client juste après votre nom. C'est ainsi que nous reconnaissons vos colis dès leur\n   arrivée.\n3. Annoncez votre achat dans « Mon compte » avec le numéro de suivi du vendeur.\n4. Dès que le colis arrive, nous l'enregistrons et le photographions. Il apparaît dans « Mon compte »\n   et dans l'application.\n5. Nous l'envoyons par avion ou par bateau vers Haïti ou la République dominicaine.\n\nL'adresse exacte, prête à copier, se trouve dans votre compte une fois qu'il est ouvert.\n\nCe qui est compris : la réception de vos colis avec une photo de chacun, une garde gratuite pour\nregrouper plusieurs achats en un seul envoi, le suivi de chaque étape sur le site et dans\nl'application, et un emballage renforcé sur demande. Vous payez le transport de vos colis : les tarifs\nsont sur la page « Tarifs » du site. Les marchandises dangereuses et interdites ne peuvent pas voyager.\n\nQuestions types :\n- Comment avoir une adresse à Miami ?\n- Comment acheter sur Amazon et recevoir en Haïti ?\n- Comment acheter aux États-Unis depuis la République dominicaine ?\n- C'est quoi un casillero ?\n- Est-ce que l'adresse est gratuite ?\n- Quelle adresse mettre sur la boutique en ligne ?\n- How do I get a Miami address?\n- How can I shop in the United States and ship to Haiti?\n- ¿Cómo obtengo una dirección en Miami?\n- ¿Cómo funciona el casillero?"
  },
  {
   "id": "public.assurance.couverture",
   "audience": "public",
   "langue": "fr",
   "module": "assurance",
   "titre": "Mes colis sont-ils assurés ?",
   "sensibilite": "guide",
   "decision_requise": true,
   "contenu": "Non. GoShip Express ne propose pas d'assurance sur les colis : aucune couverture n'est incluse,\net il n'y a pas d'assurance en option.\n\nNotre responsabilité en cas de perte ou de dommage est décrite dans nos termes et conditions.\n\nPour un envoi de valeur, un emballage renforcé est possible sur demande.\n\nQuestions types :\n- Mes colis sont-ils assurés ?\n- Est-ce que vous avez une assurance ?\n- Que se passe-t-il si mon colis est perdu ?\n- Que se passe-t-il si mon colis est abîmé ?\n- Is my package insured?\n- What if my package is lost?\n- ¿Mi paquete está asegurado?\n- ¿Qué pasa si se pierde mi paquete?"
  },
  {
   "id": "public.contact.joindre",
   "audience": "public",
   "langue": "fr",
   "module": "contact",
   "titre": "Comment joindre GoShip Express",
   "sensibilite": "guide",
   "decision_requise": false,
   "contenu": "Notre équipe vous répond du lundi au samedi, de 8 h à 18 h, par WhatsApp, par téléphone ou par e-mail.\n\nLe numéro, le lien WhatsApp et l'adresse e-mail sont sur la page « Contact » du site et en bas de\nchaque page. Vous pouvez aussi demander ici à parler à une personne de l'équipe.\n\nQuestions types :\n- Comment vous joindre ?\n- Quel est votre numéro de téléphone ?\n- Avez-vous WhatsApp ?\n- Quelles sont vos heures d'ouverture ?\n- Je veux parler à quelqu'un\n- How can I contact you?\n- What are your opening hours?\n- ¿Cómo los contacto?\n- ¿Cuál es su horario?"
  },
  {
   "id": "public.delais.envoi",
   "audience": "public",
   "langue": "fr",
   "module": "delais",
   "titre": "Combien de temps prend un envoi",
   "sensibilite": "guide",
   "decision_requise": true,
   "contenu": "Le délai dépend du mode de transport et de la destination :\n\n- par avion, c'est le plus rapide, avec des départs plusieurs fois par semaine vers Port-au-Prince ;\n- par bateau, c'est plus long, mais adapté aux gros volumes, avec un départ chaque semaine vers\n  Port-au-Prince ;\n- en province, en Haïti comme en République dominicaine, les délais varient selon la zone.\n\nLes délais indicatifs, pour Haïti et pour la République dominicaine, sont donnés sur les pages\n« Envoi vers Haïti » et « Envoi vers la République dominicaine » du site, et dans les questions\nfréquentes. Ils sont indicatifs, hors formalités exceptionnelles.\n\nÀ son arrivée à notre entrepôt de Miami, chaque colis est enregistré et photographié : vous le voyez\nalors dans « Mon compte » et dans l'application, et chaque étape suivante y est datée.\n\nQuestions types :\n- Combien de temps prend un envoi ?\n- Quel est le délai de livraison en Haïti ?\n- Quel est le délai pour la République dominicaine ?\n- Combien de temps par avion ?\n- Combien de temps par bateau ?\n- Quand part le prochain avion ?\n- How long does shipping take?\n- How long does it take to ship to Haiti?\n- ¿Cuánto tarda el envío?\n- ¿Cuánto tiempo tarda a República Dominicana?"
  },
  {
   "id": "public.douane.dedouanement",
   "audience": "public",
   "langue": "fr",
   "module": "douane",
   "titre": "La douane : qui s'en occupe et ce qu'elle coûte",
   "sensibilite": "guide",
   "decision_requise": false,
   "contenu": "Nous nous occupons de la douane. Le dédouanement est inclus : nos équipes locales préparent les\ndocuments et s'occupent des formalités à l'arrivée, en Haïti comme en République dominicaine.\n\nLes frais de douane eux-mêmes, quand il y en a, ne sont pas compris dans le transport : ils s'y\najoutent.\n\nToutes les marchandises peuvent être inspectées par les autorités douanières. Certains objets ne\nvoyagent pas du tout : consultez la liste des marchandises dangereuses et interdites avant d'acheter,\net demandez-nous en cas de doute.\n\nQuestions types :\n- Qui s'occupe de la douane ?\n- Est-ce que le dédouanement est inclus ?\n- Combien coûte la douane ?\n- Est-ce que je dois payer des frais de douane ?\n- Who handles customs?\n- Do I have to pay customs fees?\n- ¿Quién se encarga de la aduana?\n- ¿Tengo que pagar impuestos de aduana?"
  },
  {
   "id": "public.interdits.marchandises",
   "audience": "public",
   "langue": "fr",
   "module": "interdits",
   "titre": "Les marchandises dangereuses et interdites",
   "sensibilite": "sensible",
   "decision_requise": true,
   "contenu": "Nous ne transportons pas les marchandises interdites par la réglementation aérienne ou douanière.\n\nSont interdits, par exemple : les drogues et substances illicites ; les armes, munitions et explosifs\nnon autorisés ; les matériaux biologiques dangereux ; les animaux vivants, sauf exceptions et\nconditions spéciales ; les objets volés ou contrefaits ; les produits d'espèces protégées (ivoire,\nfourrure…) ; les marchandises falsifiées ou non conformes aux lois locales.\n\nSont dangereux, et soumis à des règles strictes de classement, d'emballage et de déclaration : les\nproduits chimiques toxiques et corrosifs, les matières inflammables (liquides, gaz ou solides), les\nexplosifs, les substances radioactives, les bouteilles de gaz comprimé et les batteries au lithium en\ngrand volume.\n\nL'expéditeur reste responsable de la conformité de ses marchandises aux lois des pays de départ, de\ntransit et de destination. Un colis interdit ou mal déclaré peut être refusé.\n\nEn cas de doute, envoyez-nous la description de la marchandise avant de l'acheter : nous vérifions si\nelle est acceptée. La liste complète est sur la page « Marchandises dangereuses » du site.\n\nQuestions types :\n- Quels colis refusez-vous de transporter ?\n- Que ne transportez-vous pas ?\n- Quels objets sont interdits ?\n- Puis-je envoyer des batteries ?\n- Puis-je envoyer du parfum ?\n- Est-ce que je peux envoyer un téléphone ?\n- Peut-on envoyer des produits inflammables ?\n- What items are prohibited?\n- Can I ship batteries?\n- ¿Qué artículos están prohibidos?\n- ¿Puedo enviar baterías?"
  },
  {
   "id": "public.livraison.zones",
   "audience": "public",
   "langue": "fr",
   "module": "livraison",
   "titre": "Où livrons-nous, et comment récupérer son colis",
   "sensibilite": "guide",
   "decision_requise": false,
   "contenu": "En Haïti, nous livrons à Port-au-Prince, où se trouve notre agence, et en province grâce à nos\npartenaires de distribution.\n\nEn République dominicaine, nous livrons à Santo Domingo depuis notre centre dominicain. Pour une autre\nville, demandez-nous.\n\nUn transport terrestre régulier relie aussi notre centre de Santo Domingo à Haïti, formalités\nfrontalières comprises.\n\nÀ l'arrivée, vous choisissez la livraison à domicile ou le retrait en agence. Votre destinataire reçoit\nune confirmation.\n\nEn province, les délais et les frais varient selon la zone : demandez-nous avant d'envoyer.\n\nQuestions types :\n- Livrez-vous en dehors de Port-au-Prince ?\n- Livrez-vous en province ?\n- Livrez-vous partout en Haïti ?\n- Puis-je retirer mon colis en agence ?\n- Livrez-vous à domicile ?\n- Livrez-vous à Santiago ?\n- Où est votre agence ?\n- Do you deliver outside Port-au-Prince?\n- Can I pick up my package at the office?\n- ¿Entregan a domicilio?\n- ¿Entregan fuera de Santo Domingo?"
  },
  {
   "id": "public.suivi.colis",
   "audience": "public",
   "langue": "fr",
   "module": "suivi",
   "titre": "Comment suivre mon colis",
   "sensibilite": "guide",
   "decision_requise": false,
   "contenu": "Entrez la référence GSE de votre colis sur la page d'accueil du site, ou ouvrez « Mon compte » ou\nl'application : chaque étape y est datée, de la réception à Miami jusqu'à la livraison.\n\nPour un achat qui n'est pas encore arrivé à notre entrepôt de Miami, annoncez-le dans « Mon compte »\navec le numéro de suivi du vendeur. Vous voyez alors où il en est chez le transporteur, jusqu'à son\narrivée chez nous.\n\nSi le transporteur indique « livré » mais que votre colis n'apparaît pas encore dans votre compte, il\nn'a pas encore été enregistré à notre entrepôt : vérifiez qu'il porte bien votre code client après\nvotre nom, puis écrivez-nous.\n\nQuestions types :\n- Comment suivre mon colis ?\n- Où est mon colis ?\n- Où trouver mon numéro de suivi ?\n- Puis-je suivre un achat qui n'est pas encore arrivé à Miami ?\n- Mon colis est marqué livré mais je ne le vois pas\n- Le transporteur dit livré mais mon colis n'apparaît pas\n- How do I track my package?\n- Where is my package?\n- ¿Cómo rastreo mi paquete?\n- ¿Dónde está mi paquete?"
  },
  {
   "id": "public.tarifs.prix",
   "audience": "public",
   "langue": "fr",
   "module": "tarifs",
   "titre": "Combien coûte un envoi vers Haïti ou la République dominicaine",
   "sensibilite": "sensible",
   "decision_requise": true,
   "contenu": "Par avion, le transport se paie au poids : {{tarif_par_livre}} par livre, au tarif en vigueur.\n\nPar bateau, le prix se fait sur devis, selon le volume. Les gros volumes et les envois d'entreprise\nsont aussi sur devis : écrivez-nous pour recevoir un tarif ferme.\n\nDes frais de service de {{frais_service}} s'ajoutent une seule fois par facture, quel que soit le\nnombre de colis qu'elle regroupe. Regrouper plusieurs achats sur un même envoi permet donc de ne payer\nces frais qu'une fois.\n\nLes frais de douane, quand il y en a, s'ajoutent au prix du transport. Le prix d'un colis est fixé à\nson enregistrement à notre entrepôt : il ne change plus ensuite.\n\nSans frais : l'ouverture du compte et votre adresse à Miami, la réception et la photo de chaque colis,\nla garde de vos colis pour les regrouper, le dédouanement (documents et formalités) et le suivi de\nchaque étape. En option ou sur devis : l'emballage renforcé, l'assurance complémentaire et la livraison\nen province. Des exemples de calcul sont sur la page « Tarifs » du site.\n\nQuestions types :\n- Combien coûte un envoi ?\n- Combien coûte le transport ?\n- Quels sont vos tarifs ?\n- Quel est le prix par livre ?\n- Combien coûte l'envoi d'un colis en Haïti ?\n- Combien coûte l'envoi en République dominicaine ?\n- Combien coûte le fret maritime ?\n- Les frais de service comptent-ils pour chaque colis ?\n- Est-ce qu'il y a un abonnement ?\n- Comment avoir un devis ?\n- How much does it cost to ship to Haiti?\n- What is the price per pound?\n- Do you charge a service fee for each package?\n- ¿Cuánto cuesta enviar un paquete?\n- ¿Cuál es el precio por libra?\n- ¿Cuánto cuesta el envío por barco?"
  }
 ]
};
