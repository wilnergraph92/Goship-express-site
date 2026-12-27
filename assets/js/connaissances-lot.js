/* Généré par outils/goship-ai/connaissances.py demo depuis docs/goship-ai/connaissances/ : ne pas modifier.
   Le lot des fiches de l'assistant, publié avec le site : l'onglet « Fiches de l'assistant » du tableau
   de bord (connaissances.js) le compare à la base et l'importe. Importée, une fiche changée attend
   l'approbation d'une personne : rien n'est servi aux clients avant. */
window.GoshipConnaissancesLot = {
 "depot": {
  "fiches": 15,
  "publie": "assets/js/connaissances-lot.js"
 },
 "fiches": [
  {
   "audience": "client",
   "categorie": "prealerte",
   "dependances": [
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.creer_prealerte"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.mes_suivis_externes"
    },
    {
     "genre": "fichier",
     "obligatoire": true,
     "presente": true,
     "reference": "assets/js/compte.js"
    }
   ],
   "id": "client.achats.annoncer",
   "module": "mon-compte",
   "permission_requise": null,
   "sensibilite": "client",
   "versions": [
    {
     "contenu": "Quand vous achetez en ligne un article livré à votre adresse de Miami, vous pouvez l'annoncer à GoShip\navant son arrivée. On appelle cela une pré-alerte. Vous l'annoncez depuis « Mon compte » sur le site,\nou depuis l'application.\n\nIndiquez le numéro de suivi du transporteur : il figure dans les détails d'expédition du magasin. Le\nnuméro de commande du magasin n'est pas un numéro de suivi ; il a son propre champ. Vous pouvez ajouter\nd'autres numéros de suivi pour le même achat.\n\nVotre profil doit être complet (nom, téléphone, pays et ville) pour annoncer un achat. S'il ne l'est\npas, complétez-le d'abord dans « Mon compte ».\n\nQuand le colis arrive à l'entrepôt de Miami et qu'il est enregistré avec un de ces numéros de suivi,\nvotre achat annoncé est reconnu tout seul et apparaît comme arrivé à Miami. « Livré par le\ntransporteur » veut dire que le transporteur l'a déposé : ce n'est pas encore la réception par GoShip.\n\nQuestions types :\n- Comment annoncer un achat ?\n- Comment faire une pré-alerte ?\n- Où mettre le numéro de suivi de mon colis ?\n- Je ne peux pas annoncer mon achat\n- How do I pre-alert a package?\n- Where do I enter my tracking number?\n- ¿Cómo hago una pre-alerta?\n- ¿Dónde pongo el número de rastreo?",
     "decision_requise": false,
     "langue": "fr",
     "source": {
      "reference": "outils/generateur/pages/textes-compte.html",
      "type": "fichier_code"
     },
     "titre": "Annoncer un achat avant son arrivée (pré-alerte)"
    }
   ]
  },
  {
   "audience": "client",
   "categorie": "suivi",
   "dependances": [
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.mes_suivis_externes"
    },
    {
     "genre": "fichier",
     "obligatoire": true,
     "presente": true,
     "reference": "outils/generateur/pages/textes-compte.html"
    }
   ],
   "id": "client.achats.statuts",
   "module": "mon-compte",
   "permission_requise": null,
   "sensibilite": "client",
   "versions": [
    {
     "contenu": "Dans « Mon compte », chaque achat annoncé montre ce qu'en dit son transporteur, avant l'arrivée à\nMiami. Ces nouvelles viennent du transporteur, pas de GoShip.\n\n- « En attente des premières nouvelles du transporteur » : le numéro est accepté mais le transporteur\n  ne l'a pas encore scanné. Cela peut prendre quelques jours.\n- « Le vendeur a préparé l'envoi », puis « En route vers Miami » : le colis voyage vers l'entrepôt.\n- « Livré par le transporteur — en attente de réception à l'entrepôt GoShip » : le transporteur l'a\n  déposé. GoShip ne l'a pas encore enregistré.\n- « Arrivé à Miami » : GoShip a reçu le colis ; il se suit ensuite dans « Mes colis ».\n- « Tentative de livraison échouée », « Incident chez le transporteur » ou « Retourné à\n  l'expéditeur » : contactez le magasin ou le transporteur.\n- « Ceci ressemble à un numéro de commande » : entrez le numéro de suivi du transporteur, indiqué dans\n  les détails d'expédition.\n- « Amazon ne partage pas ce suivi » : votre colis sera suivi dès son arrivée à Miami.\n\nQuestions types :\n- Que veut dire le statut de mon achat ?\n- Le transporteur dit livré mais GoShip n'a pas reçu mon colis\n- Mon achat annoncé est en attente des premières nouvelles\n- Que veut dire « Arrivé à Miami » ?\n- What does my purchase status mean?\n- The carrier says delivered but my package is not received\n- ¿Qué significa el estado de mi compra?\n- El transportista dice entregado pero GoShip no lo recibió",
     "decision_requise": false,
     "langue": "fr",
     "source": {
      "reference": "outils/generateur/pages/textes-compte.html",
      "type": "fichier_code"
     },
     "titre": "Ce que veulent dire les étapes d'un achat en route"
    }
   ]
  },
  {
   "audience": "client",
   "categorie": "tarifs",
   "dependances": [
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.tarifs"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.regrouper"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.encaisser_facture"
    }
   ],
   "id": "client.tarifs.transport",
   "module": "tarifs",
   "permission_requise": null,
   "sensibilite": "sensible",
   "versions": [
    {
     "contenu": "Le transport est facturé au poids : {{tarif_par_livre}} par livre, au tarif en vigueur (promotion\ncomprise, s'il y en a une).\n\nDes frais de service de {{frais_service}} s'ajoutent une seule fois par facture, jamais deux fois :\nquand plusieurs colis sont regroupés sur une même facture, ou au moment du paiement.\n\nLe prix d'un colis est fixé quand il est enregistré : un changement de tarif ne modifie pas une\nfacture déjà remise.\n\nQuestions types :\n- Comment est calculé le prix de mon colis ?\n- Pourquoi les frais de service sont sur ma facture ?\n- Les frais de service sont-ils comptés deux fois ?\n- Le prix de mon colis peut-il changer ?\n- How is the price of my package calculated?\n- ¿Cómo se calcula el precio de mi paquete?",
     "decision_requise": true,
     "langue": "fr",
     "source": {
      "reference": "public.tarifs()",
      "type": "fonction_sql"
     },
     "titre": "Comment se calcule le prix du transport"
    }
   ]
  },
  {
   "audience": "interne",
   "categorie": "tableau_de_bord",
   "dependances": [
    {
     "genre": "onglet",
     "obligatoire": true,
     "presente": true,
     "reference": "comptabilite"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.compta_creer_ecriture"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.compta_publier_ecriture"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.compta_extourner_ecriture"
    },
    {
     "genre": "permission",
     "obligatoire": true,
     "presente": null,
     "reference": "accounting.post"
    },
    {
     "genre": "fichier",
     "obligatoire": true,
     "presente": true,
     "reference": "assets/js/compta.js"
    }
   ],
   "id": "interne.comptabilite.ecriture",
   "module": "comptabilite",
   "permission_requise": "accounting.post",
   "sensibilite": "guide",
   "versions": [
    {
     "contenu": "Les factures et les paiements des clients s'écrivent tout seuls en comptabilité : n'en ressaisissez\naucun. Une écriture passée à la main sert pour le reste : des frais bancaires, une correction, des\nsoldes d'ouverture, une opération qui ne passe pas par une facture.\n\nPour passer une écriture comptable :\n1. Ouvrez « Comptabilité », puis la rubrique « Écritures ».\n2. Cliquez sur « Nouvelle écriture ». Le bouton n'apparaît que si votre rôle permet de passer des\n   écritures.\n3. Remplissez la date et le libellé, c'est-à-dire ce que représente l'écriture (par exemple « Frais\n   bancaires de décembre »). Laissez la nature sur « Saisie » : « Ouverture » sert aux soldes de\n   départ et n'est proposée qu'aux rôles qui gèrent la comptabilité.\n4. Remplissez au moins deux lignes, quatre au plus. Pour chaque ligne, choisissez le compte dans la\n   liste du plan comptable, puis la devise (DOP, USD ou HTG), puis écrivez un montant au débit OU au\n   crédit, jamais les deux.\n5. Vérifiez que le total des débits est égal au total des crédits.\n6. Laissez cochée la case « Publier tout de suite » pour publier l'écriture, ou décochez-la pour la\n   garder en brouillon. Cliquez sur « Enregistrer ».\n\nLe choix des comptes relève du comptable : en cas de doute, demandez avant de publier. Une écriture\nde plus de quatre lignes se passe en deux écritures.\n\nCe que la base vérifie avant de publier :\n- Les débits et les crédits s'équilibrent en pesos (DOP). Une ligne en dollars ou en gourdes est\n  convertie au taux de change vérifié du jour de l'écriture.\n- Sans taux vérifié pour cette date, l'écriture reste en brouillon. Saisissez et vérifiez le taux\n  dans « Taux de change », puis ouvrez le brouillon dans « Écritures » et cliquez sur « Publier »,\n  ou utilisez « Publier ce qui attend » quand des brouillons attendent. Un brouillon n'entre dans\n  aucun total.\n- Un mois clôturé ne reçoit aucune écriture.\n- Un compte désactivé, ou un compte qui ne reçoit qu'une seule devise, refuse la ligne : le message\n  dit quelle ligne corriger.\n\nUne écriture publiée ne se modifie ni ne s'efface. Pour la corriger, cliquez sur sa ligne dans\n« Écritures », puis sur « Extourner », et écrivez le motif : l'écriture inverse l'annule, aux mêmes\ntaux. Passez ensuite la bonne écriture avec « Nouvelle écriture ».",
     "decision_requise": false,
     "langue": "fr",
     "source": {
      "reference": "assets/js/compta.js",
      "type": "fichier_code"
     },
     "titre": "Passer une écriture comptable à la main"
    }
   ]
  },
  {
   "audience": "interne",
   "categorie": "tableau_de_bord",
   "dependances": [
    {
     "genre": "onglet",
     "obligatoire": true,
     "presente": true,
     "reference": "prealertes"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.modifier_prealerte"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.supprimer_prealerte"
    },
    {
     "genre": "fichier",
     "obligatoire": true,
     "presente": true,
     "reference": "assets/js/prealertes.js"
    }
   ],
   "id": "interne.prealertes.traiter",
   "module": "prealertes",
   "permission_requise": "shipments.view",
   "sensibilite": "guide",
   "versions": [
    {
     "contenu": "L'onglet « Pré-alertes » montre les achats que les clients ont annoncés avant leur arrivée. Le filtre\nchoisit les pré-alertes en attente, reçues, annulées, ou toutes.\n\nUne pré-alerte passe à « Reçue » toute seule quand un colis est enregistré pour le même client avec le\nmême numéro de suivi. Il n'y a rien à faire à la main.\n\nModifier une pré-alerte en attente demande la permission shipments.edit ; le motif est facultatif.\nLa supprimer demande shipments.delete et un motif obligatoire ; une pré-alerte déjà reçue ne se\nsupprime jamais. Le journal garde une trace de chaque modification et de chaque suppression.",
     "decision_requise": false,
     "langue": "fr",
     "source": {
      "reference": "outils/generateur/pages/admin.html",
      "type": "fichier_code"
     },
     "titre": "L'onglet Pré-alertes du tableau de bord"
    }
   ]
  },
  {
   "audience": "interne",
   "categorie": "tableau_de_bord",
   "dependances": [
    {
     "genre": "onglet",
     "obligatoire": true,
     "presente": true,
     "reference": "scanner"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.scanner_colis"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.scanner_operation"
    },
    {
     "genre": "permission",
     "obligatoire": true,
     "presente": null,
     "reference": "shipments.scan"
    },
    {
     "genre": "fichier",
     "obligatoire": true,
     "presente": true,
     "reference": "assets/js/scanner.js"
    }
   ],
   "id": "interne.scanner.poste",
   "module": "scanner",
   "permission_requise": "shipments.scan",
   "sensibilite": "guide",
   "versions": [
    {
     "contenu": "L'onglet « Poste de scan » du tableau de bord lit l'étiquette d'un colis : le code-barres (le numéro du\ncolis) ou le QR code. On peut aussi taper le numéro. Un scanner USB ou Bluetooth en mode clavier n'a\nrien à installer : scannez un code pour le vérifier.\n\nAvant de commencer, choisissez le lieu de ce poste. Le mode « Consulter, puis choisir l'opération »\naffiche, à chaque scan, le colis et les opérations permises ; vous choisissez ensuite l'opération. Les\nderniers scans restent affichés à côté ; la case « Son » règle le son des lectures.\n\nLe statut d'un colis ne change que par une opération enregistrée : la base applique ses règles, et une\nopération refusée affiche sa raison. Un même scan renvoyé après une coupure de réseau n'est pas\nenregistré deux fois.\n\nUn numéro de suivi de vendeur qui ne correspond à aucun colis : le poste montre les pré-alertes en\nattente qui portent ce numéro. En choisir une ouvre le formulaire de colis déjà rempli.",
     "decision_requise": false,
     "langue": "fr",
     "source": {
      "reference": "outils/generateur/pages/admin.html",
      "type": "fichier_code"
     },
     "titre": "Utiliser le poste de scan"
    }
   ]
  },
  {
   "audience": "public",
   "categorie": "services",
   "dependances": [
    {
     "genre": "fichier",
     "obligatoire": true,
     "presente": true,
     "reference": "outils/generateur/pages/adresse-miami.guide.html"
    },
    {
     "genre": "fichier",
     "obligatoire": true,
     "presente": true,
     "reference": "outils/generateur/pages/faq.guide.html"
    }
   ],
   "id": "public.adresse_miami.fonctionnement",
   "module": "adresse-miami",
   "permission_requise": null,
   "sensibilite": "guide",
   "versions": [
    {
     "contenu": "Beaucoup de boutiques en ligne américaines ne livrent ni en Haïti ni en République dominicaine, mais\nelles livrent en Floride. En ouvrant un compte GoShip, vous recevez une adresse à votre nom, à notre\nentrepôt de Medley, dans l'agglomération de Miami. En République dominicaine, on appelle aussi cela un\n« casillero ». L'ouverture du compte et de l'adresse est sans frais.\n\nComment ça marche :\n\n1. Créez votre compte sur le site ou dans l'application. Votre adresse et votre code client GSE\n   s'affichent aussitôt dans « Mon compte ».\n2. Au moment de payer sur la boutique en ligne, copiez cette adresse comme adresse de livraison, avec\n   votre code client juste après votre nom. C'est ainsi que nous reconnaissons vos colis dès leur\n   arrivée.\n3. Annoncez votre achat dans « Mon compte » avec le numéro de suivi du vendeur.\n4. Dès que le colis arrive, nous l'enregistrons et le photographions. Il apparaît dans « Mon compte »\n   et dans l'application.\n5. Nous l'envoyons par avion ou par bateau vers Haïti ou la République dominicaine.\n\nL'adresse exacte, prête à copier, se trouve dans votre compte une fois qu'il est ouvert.\n\nCe qui est compris : la réception de vos colis avec une photo de chacun, une garde gratuite pour\nregrouper plusieurs achats en un seul envoi, le suivi de chaque étape sur le site et dans\nl'application, et un emballage renforcé sur demande. Vous payez le transport de vos colis : les tarifs\nsont sur la page « Tarifs » du site. Les marchandises dangereuses et interdites ne peuvent pas voyager.\n\nQuestions types :\n- Comment avoir une adresse à Miami ?\n- Comment acheter sur Amazon et recevoir en Haïti ?\n- Comment acheter aux États-Unis depuis la République dominicaine ?\n- C'est quoi un casillero ?\n- Est-ce que l'adresse est gratuite ?\n- Quelle adresse mettre sur la boutique en ligne ?\n- How do I get a Miami address?\n- How can I shop in the United States and ship to Haiti?\n- ¿Cómo obtengo una dirección en Miami?\n- ¿Cómo funciona el casillero?",
     "decision_requise": false,
     "langue": "fr",
     "source": {
      "reference": "outils/generateur/pages/adresse-miami.guide.html",
      "type": "page_publique"
     },
     "titre": "Votre adresse à Miami : comment acheter aux États-Unis avec GoShip"
    }
   ]
  },
  {
   "audience": "public",
   "categorie": "services",
   "dependances": [
    {
     "genre": "fichier",
     "obligatoire": true,
     "presente": true,
     "reference": "outils/generateur/pages/faq.guide.html"
    },
    {
     "genre": "fichier",
     "obligatoire": true,
     "presente": true,
     "reference": "outils/generateur/pages/tarifs.guide.html"
    }
   ],
   "id": "public.assurance.couverture",
   "module": "assurance",
   "permission_requise": null,
   "sensibilite": "guide",
   "versions": [
    {
     "contenu": "Une couverture de base de vos colis est incluse.\n\nPour les envois de valeur, ou les marchandises sensibles, nous proposons une assurance complémentaire,\ncalculée sur la valeur déclarée. Demandez-la avant l'envoi.\n\nUn emballage renforcé est aussi possible sur demande.\n\nQuestions types :\n- Mes colis sont-ils assurés ?\n- Est-ce que vous avez une assurance ?\n- Que se passe-t-il si mon colis est perdu ?\n- Que se passe-t-il si mon colis est abîmé ?\n- Is my package insured?\n- What if my package is lost?\n- ¿Mi paquete está asegurado?\n- ¿Qué pasa si se pierde mi paquete?",
     "decision_requise": true,
     "langue": "fr",
     "source": {
      "reference": "outils/generateur/pages/faq.guide.html",
      "type": "page_publique"
     },
     "titre": "Mes colis sont-ils assurés ?"
    }
   ]
  },
  {
   "audience": "public",
   "categorie": "general",
   "dependances": [
    {
     "genre": "fichier",
     "obligatoire": true,
     "presente": true,
     "reference": "outils/generateur/pages/faq.guide.html"
    }
   ],
   "id": "public.contact.joindre",
   "module": "contact",
   "permission_requise": null,
   "sensibilite": "guide",
   "versions": [
    {
     "contenu": "Notre équipe vous répond du lundi au samedi, de 8 h à 18 h, par WhatsApp, par téléphone ou par e-mail.\n\nLe numéro, le lien WhatsApp et l'adresse e-mail sont sur la page « Contact » du site et en bas de\nchaque page. Vous pouvez aussi demander ici à parler à une personne de l'équipe.\n\nQuestions types :\n- Comment vous joindre ?\n- Quel est votre numéro de téléphone ?\n- Avez-vous WhatsApp ?\n- Quelles sont vos heures d'ouverture ?\n- Je veux parler à quelqu'un\n- How can I contact you?\n- What are your opening hours?\n- ¿Cómo los contacto?\n- ¿Cuál es su horario?",
     "decision_requise": false,
     "langue": "fr",
     "source": {
      "reference": "outils/generateur/pages/faq.guide.html",
      "type": "page_publique"
     },
     "titre": "Comment joindre GoShip Express"
    }
   ]
  },
  {
   "audience": "public",
   "categorie": "livraison",
   "dependances": [
    {
     "genre": "fichier",
     "obligatoire": true,
     "presente": true,
     "reference": "outils/generateur/pages/faq.guide.html"
    },
    {
     "genre": "fichier",
     "obligatoire": true,
     "presente": true,
     "reference": "outils/generateur/pages/envoi-colis-haiti.guide.html"
    },
    {
     "genre": "fichier",
     "obligatoire": true,
     "presente": true,
     "reference": "outils/generateur/pages/envoi-colis-republique-dominicaine.guide.html"
    }
   ],
   "id": "public.delais.envoi",
   "module": "delais",
   "permission_requise": null,
   "sensibilite": "guide",
   "versions": [
    {
     "contenu": "Le délai dépend du mode de transport et de la destination :\n\n- par avion, c'est le plus rapide, avec des départs plusieurs fois par semaine vers Port-au-Prince ;\n- par bateau, c'est plus long, mais adapté aux gros volumes, avec un départ chaque semaine vers\n  Port-au-Prince ;\n- en province, en Haïti comme en République dominicaine, les délais varient selon la zone.\n\nLes délais indicatifs, pour Haïti et pour la République dominicaine, sont donnés sur les pages\n« Envoi vers Haïti » et « Envoi vers la République dominicaine » du site, et dans les questions\nfréquentes. Ils sont indicatifs, hors formalités exceptionnelles.\n\nÀ son arrivée à notre entrepôt de Miami, chaque colis est enregistré et photographié : vous le voyez\nalors dans « Mon compte » et dans l'application, et chaque étape suivante y est datée.\n\nQuestions types :\n- Combien de temps prend un envoi ?\n- Quel est le délai de livraison en Haïti ?\n- Quel est le délai pour la République dominicaine ?\n- Combien de temps par avion ?\n- Combien de temps par bateau ?\n- Quand part le prochain avion ?\n- How long does shipping take?\n- How long does it take to ship to Haiti?\n- ¿Cuánto tarda el envío?\n- ¿Cuánto tiempo tarda a República Dominicana?",
     "decision_requise": true,
     "langue": "fr",
     "source": {
      "reference": "outils/generateur/pages/faq.guide.html",
      "type": "page_publique"
     },
     "titre": "Combien de temps prend un envoi"
    }
   ]
  },
  {
   "audience": "public",
   "categorie": "douane",
   "dependances": [
    {
     "genre": "fichier",
     "obligatoire": true,
     "presente": true,
     "reference": "outils/generateur/pages/faq.guide.html"
    },
    {
     "genre": "fichier",
     "obligatoire": true,
     "presente": true,
     "reference": "outils/generateur/pages/envoi-colis-haiti.guide.html"
    }
   ],
   "id": "public.douane.dedouanement",
   "module": "douane",
   "permission_requise": null,
   "sensibilite": "guide",
   "versions": [
    {
     "contenu": "Nous nous occupons de la douane. Le dédouanement est inclus : nos équipes locales préparent les\ndocuments et s'occupent des formalités à l'arrivée, en Haïti comme en République dominicaine.\n\nLes frais de douane eux-mêmes, quand il y en a, ne sont pas compris dans le transport : ils s'y\najoutent.\n\nToutes les marchandises peuvent être inspectées par les autorités douanières. Certains objets ne\nvoyagent pas du tout : consultez la liste des marchandises dangereuses et interdites avant d'acheter,\net demandez-nous en cas de doute.\n\nQuestions types :\n- Qui s'occupe de la douane ?\n- Est-ce que le dédouanement est inclus ?\n- Combien coûte la douane ?\n- Est-ce que je dois payer des frais de douane ?\n- Who handles customs?\n- Do I have to pay customs fees?\n- ¿Quién se encarga de la aduana?\n- ¿Tengo que pagar impuestos de aduana?",
     "decision_requise": false,
     "langue": "fr",
     "source": {
      "reference": "outils/generateur/pages/faq.guide.html",
      "type": "page_publique"
     },
     "titre": "La douane : qui s'en occupe et ce qu'elle coûte"
    }
   ]
  },
  {
   "audience": "public",
   "categorie": "politique",
   "dependances": [
    {
     "genre": "fichier",
     "obligatoire": true,
     "presente": true,
     "reference": "marchandises-dangereuses.html"
    },
    {
     "genre": "fichier",
     "obligatoire": true,
     "presente": true,
     "reference": "outils/generateur/pages/faq.guide.html"
    }
   ],
   "id": "public.interdits.marchandises",
   "module": "interdits",
   "permission_requise": null,
   "sensibilite": "sensible",
   "versions": [
    {
     "contenu": "Nous ne transportons pas les marchandises interdites par la réglementation aérienne ou douanière.\n\nSont interdits, par exemple : les drogues et substances illicites ; les armes, munitions et explosifs\nnon autorisés ; les matériaux biologiques dangereux ; les animaux vivants, sauf exceptions et\nconditions spéciales ; les objets volés ou contrefaits ; les produits d'espèces protégées (ivoire,\nfourrure…) ; les marchandises falsifiées ou non conformes aux lois locales.\n\nSont dangereux, et soumis à des règles strictes de classement, d'emballage et de déclaration : les\nproduits chimiques toxiques et corrosifs, les matières inflammables (liquides, gaz ou solides), les\nexplosifs, les substances radioactives, les bouteilles de gaz comprimé et les batteries au lithium en\ngrand volume.\n\nL'expéditeur reste responsable de la conformité de ses marchandises aux lois des pays de départ, de\ntransit et de destination. Un colis interdit ou mal déclaré peut être refusé.\n\nEn cas de doute, envoyez-nous la description de la marchandise avant de l'acheter : nous vérifions si\nelle est acceptée. La liste complète est sur la page « Marchandises dangereuses » du site.\n\nQuestions types :\n- Quels colis refusez-vous de transporter ?\n- Que ne transportez-vous pas ?\n- Quels objets sont interdits ?\n- Puis-je envoyer des batteries ?\n- Puis-je envoyer du parfum ?\n- Est-ce que je peux envoyer un téléphone ?\n- Peut-on envoyer des produits inflammables ?\n- What items are prohibited?\n- Can I ship batteries?\n- ¿Qué artículos están prohibidos?\n- ¿Puedo enviar baterías?",
     "decision_requise": true,
     "langue": "fr",
     "source": {
      "reference": "marchandises-dangereuses.html",
      "type": "page_publique"
     },
     "titre": "Les marchandises dangereuses et interdites"
    }
   ]
  },
  {
   "audience": "public",
   "categorie": "livraison",
   "dependances": [
    {
     "genre": "fichier",
     "obligatoire": true,
     "presente": true,
     "reference": "outils/generateur/pages/faq.guide.html"
    },
    {
     "genre": "fichier",
     "obligatoire": true,
     "presente": true,
     "reference": "outils/generateur/pages/envoi-colis-haiti.guide.html"
    },
    {
     "genre": "fichier",
     "obligatoire": true,
     "presente": true,
     "reference": "outils/generateur/pages/envoi-colis-republique-dominicaine.guide.html"
    }
   ],
   "id": "public.livraison.zones",
   "module": "livraison",
   "permission_requise": null,
   "sensibilite": "guide",
   "versions": [
    {
     "contenu": "En Haïti, nous livrons à Port-au-Prince, où se trouve notre agence, et en province grâce à nos\npartenaires de distribution.\n\nEn République dominicaine, nous livrons à Santo Domingo depuis notre centre dominicain. Pour une autre\nville, demandez-nous.\n\nUn transport terrestre régulier relie aussi notre centre de Santo Domingo à Haïti, formalités\nfrontalières comprises.\n\nÀ l'arrivée, vous choisissez la livraison à domicile ou le retrait en agence. Votre destinataire reçoit\nune confirmation.\n\nEn province, les délais et les frais varient selon la zone : demandez-nous avant d'envoyer.\n\nQuestions types :\n- Livrez-vous en dehors de Port-au-Prince ?\n- Livrez-vous en province ?\n- Livrez-vous partout en Haïti ?\n- Puis-je retirer mon colis en agence ?\n- Livrez-vous à domicile ?\n- Livrez-vous à Santiago ?\n- Où est votre agence ?\n- Do you deliver outside Port-au-Prince?\n- Can I pick up my package at the office?\n- ¿Entregan a domicilio?\n- ¿Entregan fuera de Santo Domingo?",
     "decision_requise": false,
     "langue": "fr",
     "source": {
      "reference": "outils/generateur/pages/faq.guide.html",
      "type": "page_publique"
     },
     "titre": "Où livrons-nous, et comment récupérer son colis"
    }
   ]
  },
  {
   "audience": "public",
   "categorie": "suivi",
   "dependances": [
    {
     "genre": "fichier",
     "obligatoire": true,
     "presente": true,
     "reference": "outils/generateur/pages/faq.guide.html"
    },
    {
     "genre": "fichier",
     "obligatoire": true,
     "presente": true,
     "reference": "outils/generateur/pages/adresse-miami.guide.html"
    }
   ],
   "id": "public.suivi.colis",
   "module": "suivi",
   "permission_requise": null,
   "sensibilite": "guide",
   "versions": [
    {
     "contenu": "Entrez la référence GSE de votre colis sur la page d'accueil du site, ou ouvrez « Mon compte » ou\nl'application : chaque étape y est datée, de la réception à Miami jusqu'à la livraison.\n\nPour un achat qui n'est pas encore arrivé à notre entrepôt de Miami, annoncez-le dans « Mon compte »\navec le numéro de suivi du vendeur. Vous voyez alors où il en est chez le transporteur, jusqu'à son\narrivée chez nous.\n\nSi le transporteur indique « livré » mais que votre colis n'apparaît pas encore dans votre compte, il\nn'a pas encore été enregistré à notre entrepôt : vérifiez qu'il porte bien votre code client après\nvotre nom, puis écrivez-nous.\n\nQuestions types :\n- Comment suivre mon colis ?\n- Où est mon colis ?\n- Où trouver mon numéro de suivi ?\n- Puis-je suivre un achat qui n'est pas encore arrivé à Miami ?\n- Mon colis est marqué livré mais je ne le vois pas\n- Le transporteur dit livré mais mon colis n'apparaît pas\n- How do I track my package?\n- Where is my package?\n- ¿Cómo rastreo mi paquete?\n- ¿Dónde está mi paquete?",
     "decision_requise": false,
     "langue": "fr",
     "source": {
      "reference": "outils/generateur/pages/faq.guide.html",
      "type": "page_publique"
     },
     "titre": "Comment suivre mon colis"
    }
   ]
  },
  {
   "audience": "public",
   "categorie": "tarifs",
   "dependances": [
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.tarifs"
    },
    {
     "genre": "fichier",
     "obligatoire": true,
     "presente": true,
     "reference": "outils/generateur/pages/tarifs.guide.html"
    },
    {
     "genre": "fichier",
     "obligatoire": true,
     "presente": true,
     "reference": "outils/generateur/pages/faq.guide.html"
    }
   ],
   "id": "public.tarifs.prix",
   "module": "tarifs",
   "permission_requise": null,
   "sensibilite": "sensible",
   "versions": [
    {
     "contenu": "Par avion, le transport se paie au poids : {{tarif_par_livre}} par livre, au tarif en vigueur.\n\nPar bateau, le prix se fait sur devis, selon le volume. Les gros volumes et les envois d'entreprise\nsont aussi sur devis : écrivez-nous pour recevoir un tarif ferme.\n\nDes frais de service de {{frais_service}} s'ajoutent une seule fois par facture, quel que soit le\nnombre de colis qu'elle regroupe. Regrouper plusieurs achats sur un même envoi permet donc de ne payer\nces frais qu'une fois.\n\nLes frais de douane, quand il y en a, s'ajoutent au prix du transport. Le prix d'un colis est fixé à\nson enregistrement à notre entrepôt : il ne change plus ensuite.\n\nSans frais : l'ouverture du compte et votre adresse à Miami, la réception et la photo de chaque colis,\nla garde de vos colis pour les regrouper, le dédouanement (documents et formalités) et le suivi de\nchaque étape. En option ou sur devis : l'emballage renforcé, l'assurance complémentaire et la livraison\nen province. Des exemples de calcul sont sur la page « Tarifs » du site.\n\nQuestions types :\n- Combien coûte un envoi ?\n- Combien coûte le transport ?\n- Quels sont vos tarifs ?\n- Quel est le prix par livre ?\n- Combien coûte l'envoi d'un colis en Haïti ?\n- Combien coûte l'envoi en République dominicaine ?\n- Combien coûte le fret maritime ?\n- Les frais de service comptent-ils pour chaque colis ?\n- Est-ce qu'il y a un abonnement ?\n- Comment avoir un devis ?\n- How much does it cost to ship to Haiti?\n- What is the price per pound?\n- Do you charge a service fee for each package?\n- ¿Cuánto cuesta enviar un paquete?\n- ¿Cuál es el precio por libra?\n- ¿Cuánto cuesta el envío por barco?",
     "decision_requise": true,
     "langue": "fr",
     "source": {
      "reference": "outils/generateur/pages/tarifs.guide.html",
      "type": "page_publique"
     },
     "titre": "Combien coûte un envoi vers Haïti ou la République dominicaine"
    }
   ]
  }
 ]
};
