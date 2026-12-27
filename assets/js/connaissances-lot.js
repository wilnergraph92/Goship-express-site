/* Généré par outils/goship-ai/connaissances.py demo depuis docs/goship-ai/connaissances/ : ne pas modifier.
   Le lot des fiches de l'assistant, publié avec le site : l'onglet « Fiches de l'assistant » du tableau
   de bord (connaissances.js) le compare à la base et l'importe. Importée, une fiche changée attend
   l'approbation d'une personne : rien n'est servi aux clients avant. */
window.GoshipConnaissancesLot = {
 "depot": {
  "fiches": 30,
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
     "reference": "public.compta_balance"
    },
    {
     "genre": "permission",
     "obligatoire": true,
     "presente": null,
     "reference": "accounting.view"
    },
    {
     "genre": "fichier",
     "obligatoire": true,
     "presente": true,
     "reference": "assets/js/compta.js"
    }
   ],
   "id": "interne.comptabilite.balance",
   "module": "comptabilite",
   "permission_requise": "accounting.view",
   "sensibilite": "guide",
   "versions": [
    {
     "contenu": "La rubrique « Balance » de « Comptabilité » montre la balance de vérification de la période choisie\n(« Du », « Au », puis « Appliquer »), à partir des écritures publiées seulement, en pesos (DOP).\n\nPour chaque compte qui a bougé : son numéro, son intitulé, sa classe (actif, passif, capitaux, produit\nou charge), le total de ses débits, le total de ses crédits et son solde. La dernière ligne donne le\ntotal des débits et le total des crédits.\n\nLe badge à côté de la période dit « Équilibrée » quand le total des débits égale le total des crédits,\net « Déséquilibrée » sinon. Une balance déséquilibrée ne doit jamais arriver : signalez-la à\nl'administration et ouvrez la rubrique « Contrôles ».\n\n« CSV / Excel » télécharge la balance (compte, intitulé, classe, débit, crédit, solde) pour le\ncomptable. Si aucune écriture n'est publiée sur la période, la rubrique le dit. Les brouillons n'y sont\njamais comptés.\n\nPour voir le détail d'un compte, ligne par ligne, utilisez le grand livre dans « États financiers ».",
     "decision_requise": false,
     "langue": "fr",
     "source": {
      "reference": "assets/js/compta.js",
      "type": "fichier_code"
     },
     "titre": "La rubrique Balance de la comptabilité"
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
     "reference": "public.compta_creances_agees"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.compta_compte_client"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.noter_devise_recue"
    },
    {
     "genre": "permission",
     "obligatoire": true,
     "presente": null,
     "reference": "accounting.view"
    },
    {
     "genre": "fichier",
     "obligatoire": true,
     "presente": true,
     "reference": "assets/js/compta.js"
    }
   ],
   "id": "interne.comptabilite.clients",
   "module": "comptabilite",
   "permission_requise": "accounting.view",
   "sensibilite": "guide",
   "versions": [
    {
     "contenu": "La rubrique « Clients » de « Comptabilité » montre ce que doivent les clients, en dollars (USD).\n\nLe bloc « Ce que doivent les clients » :\n- Une ligne par client qui doit quelque chose, classée par ancienneté de la facture : 0 à 30 jours,\n  31 à 60 jours, 61 à 90 jours, plus de 90 jours, puis le total.\n- En haut : le total dû, le solde du compte Clients de la comptabilité, et un badge « Concorde avec le\n  compte Clients » ou « Ne concorde pas ». S'ils ne concordent pas, signalez-le à l'administration :\n  la rubrique « Contrôles » le montre aussi.\n- Cliquez sur la ligne d'un client pour ouvrir son compte.\n\nLe bloc « Le compte d'un client » : tapez un code GSE, un nom ou un téléphone, cliquez sur\n« Chercher », puis choisissez le client. Son compte montre :\n- Le reste dû selon ses factures et le solde de son compte Clients, avec « Concorde avec les factures »\n  ou non.\n- Ses factures : numéro, date, montant, payé, reste dû, statut.\n- Ses paiements : date, montant, moyen, annulé ou non.\n\n« Devise reçue » (sur un paiement non annulé, pour qui peut enregistrer des paiements) : quand un\npaiement MonCash, NatCash ou Azul a été reçu en gourdes (HTG) ou en pesos (DOP), notez la devise et le\nmontant réellement entrés en caisse, et une note si besoin. L'écriture du paiement est refaite : l'écart\navec la valeur de la facture va au gain ou à la perte de change. Cela se fait une seule fois par\npaiement ; pour corriger, annulez le paiement et enregistrez-le de nouveau.\n\nOn n'enregistre ni facture ni paiement ici : ils se font depuis les onglets Factures et Encaissements,\net la comptabilité les suit toute seule.",
     "decision_requise": false,
     "langue": "fr",
     "source": {
      "reference": "assets/js/compta.js",
      "type": "fichier_code"
     },
     "titre": "La rubrique Clients de la comptabilité : créances et compte d'un client"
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
     "reference": "public.compta_controles"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.compta_avant_cloture"
    },
    {
     "genre": "permission",
     "obligatoire": true,
     "presente": null,
     "reference": "accounting.view"
    },
    {
     "genre": "fichier",
     "obligatoire": true,
     "presente": true,
     "reference": "assets/js/compta.js"
    }
   ],
   "id": "interne.comptabilite.controles",
   "module": "comptabilite",
   "permission_requise": "accounting.view",
   "sensibilite": "guide",
   "versions": [
    {
     "contenu": "La rubrique « Contrôles » de « Comptabilité » liste ce qu'il faut vérifier régulièrement, avec le nombre\nde cas et un statut : « Rien à signaler », « À vérifier » ou « À corriger ». Rien n'y est corrigé tout\nseul : chaque correction passe par une écriture, une extourne ou un rapprochement, gardés au journal.\n\nLes contrôles et ce qu'on fait :\n- Écritures publiées déséquilibrées en pesos : cela ne doit jamais arriver ; prévenez l'administration.\n- Brouillons de plus de 30 jours : vérifiez le taux de change ou le mois, puis publiez ou corrigez.\n- Anomalies notées ces 30 derniers jours : une écriture automatique n'a pas pu passer ; après correction,\n  « Rattraper » dans la Vue d'ensemble.\n- Paiements de clients sans écriture depuis le démarrage : « Rattraper ».\n- Le compte Clients ne concorde pas avec le reste dû des factures : voir la rubrique Clients.\n- Mois passés pas encore clôturés : rubrique Périodes.\n- Dépenses approuvées par la personne qui les a soumises : à revoir par une autre personne.\n- Colis facturés par le transporteur à un autre montant que le coût calculé : à vérifier avec la facture\n  du transporteur.\n- Colis facturés aux clients depuis plus de 30 jours sans facture du transporteur : réclamer ou\n  enregistrer la facture du transporteur (rubrique Fournisseurs).\n- Lignes de relevé de plus de 30 jours non rapprochées : rubrique Rapprochement.\n- Lignes de relevé de même date et même montant (doublons possibles) : vérifier avec la banque, puis\n  rapprocher ou écarter.\n\nOuvrez les Contrôles avant chaque clôture de mois.",
     "decision_requise": false,
     "langue": "fr",
     "source": {
      "reference": "assets/js/compta.js",
      "type": "fichier_code"
     },
     "titre": "La rubrique Contrôles de la comptabilité"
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
     "reference": "public.depenses_liste"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.soumettre_depense"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.decider_depense"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.annuler_depense"
    },
    {
     "genre": "permission",
     "obligatoire": true,
     "presente": null,
     "reference": "accounting.view"
    },
    {
     "genre": "fichier",
     "obligatoire": true,
     "presente": true,
     "reference": "assets/js/compta.js"
    }
   ],
   "id": "interne.comptabilite.depenses",
   "module": "comptabilite",
   "permission_requise": "accounting.view",
   "sensibilite": "guide",
   "versions": [
    {
     "contenu": "La rubrique « Dépenses » de « Comptabilité » enregistre les dépenses déjà payées (fournitures, frais,\npetits achats) qui ne passent pas par une facture de fournisseur.\n\nSoumettre une dépense (administration et gérance) :\n1. Cliquez sur « Nouvelle dépense ».\n2. Remplissez la date, le bénéficiaire, le montant, la devise (DOP, USD ou HTG), la catégorie (le compte\n   de charge), le compte depuis lequel elle a été payée (caisse, banque ou portefeuille), la référence\n   (NCF, reçu), une description et une pièce jointe (lien ou nom du fichier).\n3. Cliquez sur « Soumettre ». La dépense est « Soumise » : elle n'est pas encore comptée.\nLa même dépense (même bénéficiaire, référence, montant et date) n'entre pas deux fois.\n\nDécider (administration) :\n- « Approuver » : la dépense est comptée en charge et sortie du compte de trésorerie choisi.\n- « Rejeter » : écrivez le motif ; rien n'est compté.\n- « Annuler » (une dépense soumise ou approuvée) : écrivez le motif ; une dépense approuvée est\n  extournée.\nUne dépense approuvée par la personne qui l'a soumise est signalée dans la rubrique « Contrôles ».\n\nLa liste montre la date, le bénéficiaire, la catégorie, le montant, le statut (soumise, approuvée,\nrejetée, annulée) et la référence ; le filtre choisit un statut. Le bloc « Dépenses approuvées par\ncatégorie » donne le total approuvé par compte de charge et par devise.\n\nUne dépense en dollars ou en gourdes est convertie au taux vérifié de sa date ; sans taux vérifié, son\nécriture attend en brouillon.",
     "decision_requise": false,
     "langue": "fr",
     "source": {
      "reference": "assets/js/compta.js",
      "type": "fichier_code"
     },
     "titre": "La rubrique Dépenses : soumettre, approuver, rejeter, annuler"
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
     "reference": "comptabilite"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.compta_ecritures"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.compta_ecriture"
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
     "reference": "accounting.view"
    },
    {
     "genre": "fichier",
     "obligatoire": true,
     "presente": true,
     "reference": "assets/js/compta.js"
    }
   ],
   "id": "interne.comptabilite.ecritures",
   "module": "comptabilite",
   "permission_requise": "accounting.view",
   "sensibilite": "guide",
   "versions": [
    {
     "contenu": "La rubrique « Écritures » de « Comptabilité » liste toutes les écritures de la période : numéro, date,\nlibellé, origine, statut et total en pesos (DOP). Le titre donne leur nombre.\n\nFiltrer :\n- La période : « Du », « Au », puis « Appliquer ».\n- Le statut : tous, publiées ou brouillons.\n- « Libellé ou numéro » : un mot du libellé ou le numéro de l'écriture.\nLa liste s'affiche par pages (« Précédente », « Suivante »). « CSV / Excel » télécharge la liste\naffichée (numéro, date, libellé, origine, statut, total).\n\nL'origine d'une écriture :\n- Automatique : passée par la base à partir d'une facture, d'un paiement, d'une facture fournisseur ou\n  d'une dépense.\n- Saisie : passée à la main avec « Nouvelle écriture ».\n- Ouverture : les soldes de départ.\n- Extourne : l'écriture inverse d'une écriture annulée.\nUn brouillon n'a pas encore de numéro. Une écriture annulée porte en plus le badge « Extournée ».\n\nLa fiche d'une écriture : cliquez sur sa ligne. Elle montre le libellé, la date, l'origine, le statut et\nchaque ligne : le compte, le libellé de la ligne, la devise, le débit ou le crédit dans la devise\nd'origine, le taux appliqué (pesos pour une unité) et le débit ou le crédit en pesos, avec le total.\nBoutons de la fiche (administration) :\n- « Publier », pour un brouillon : la base le publie si un taux vérifié existe pour sa date et si son\n  mois est ouvert.\n- « Extourner », pour une écriture publiée qui n'est ni une extourne ni déjà extournée : écrivez le\n  motif (et, si besoin, la date de l'extourne, jamais avant l'écriture). L'écriture inverse est passée\n  aux mêmes taux ; corrigez ensuite par une nouvelle écriture.\n- « Fermer ».\n\n« Nouvelle écriture » (administration) ouvre la saisie : date, libellé, nature (« Saisie », ou\n« Ouverture » pour les soldes de départ), deux à quatre lignes (compte, devise, débit OU crédit), et la\ncase « Publier tout de suite » (sinon : brouillon). La fiche « Passer une écriture comptable à la main »\ndétaille chaque étape et chaque refus.\n\nÀ retenir : une écriture publiée ne se modifie ni ne s'efface, même depuis la base ; un brouillon ne\ns'extourne pas ; les factures et paiements des clients ne se ressaisissent jamais.",
     "decision_requise": false,
     "langue": "fr",
     "source": {
      "reference": "assets/js/compta.js",
      "type": "fichier_code"
     },
     "titre": "La rubrique Écritures : lire, filtrer, publier et extourner"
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
     "reference": "public.compta_etat"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.compta_tableau"
    },
    {
     "genre": "permission",
     "obligatoire": true,
     "presente": null,
     "reference": "accounting.view"
    },
    {
     "genre": "fichier",
     "obligatoire": true,
     "presente": true,
     "reference": "assets/js/compta.js"
    }
   ],
   "id": "interne.comptabilite.ensemble",
   "module": "comptabilite",
   "permission_requise": "accounting.view",
   "sensibilite": "guide",
   "versions": [
    {
     "contenu": "L'onglet « Comptabilité » du tableau de bord tient la comptabilité de Goship Express en partie double.\nLa devise de la comptabilité est le peso dominicain (DOP). Chaque ligne garde son montant et sa devise\nd'origine (USD, DOP ou HTG) et reçoit, à la publication, le taux de change vérifié du jour : on voit\ntoujours le montant d'origine et sa valeur en pesos. La page ne calcule aucun total : chaque chiffre\nvient de la base.\n\nLes règles de base :\n- Une écriture publiée est équilibrée (débits égaux aux crédits, en pesos) et ne se modifie ni ne\n  s'efface plus. Pour corriger, on l'extourne : une écriture inverse l'annule, aux mêmes taux, puis on\n  passe la bonne.\n- Une écriture qui ne peut pas être publiée (pas de taux vérifié, mois clôturé) reste en brouillon. Un\n  brouillon n'entre dans aucun total.\n- Les factures et les paiements des clients s'écrivent tout seuls, à partir du jour où la comptabilité\n  a été démarrée : la créance naît avec la facture, le revenu est compté à l'encaissement. Pour les\n  fournisseurs, c'est le miroir : la dette naît avec la facture du fournisseur, la charge est comptée au\n  paiement. Une écriture automatique ne fait jamais échouer une facture ni un paiement : en cas de\n  problème, elle attend en brouillon et une anomalie est notée.\n- Un mois clôturé ne reçoit plus aucune écriture.\n- On ne devine jamais un taux de change : sans taux vérifié, l'écriture attend.\n- La marge brute n'est jamais le bénéfice net : elle ne compte ni loyers, ni salaires, ni taxes.\n- Le plan comptable posé est un plan de départ, à faire valider par un comptable.\n\nLes quatorze rubriques, dans l'ordre de la barre :\n1. Vue d'ensemble : les chiffres de tête de la période (trésorerie, produits, charges, résultat, ce que\n   doivent les clients, ce qui est dû aux fournisseurs), leurs courbes, la marge brute, les échéances\n   des fournisseurs et les dernières écritures.\n2. Écritures : la liste de toutes les écritures, leur fiche ligne par ligne, « Nouvelle écriture »,\n   publier un brouillon, extourner.\n3. Balance : la balance de vérification de la période, compte par compte.\n4. États financiers : compte de résultat, bilan, flux de trésorerie et grand livre d'un compte.\n5. Clients : ce que doivent les clients par ancienneté, et le compte d'un client (factures, paiements,\n   devise réellement reçue).\n6. Fournisseurs : les fournisseurs, leurs factures, leur paiement, les dettes par ancienneté.\n7. Dépenses : les dépenses déjà payées, soumises puis approuvées ou rejetées.\n8. Trésorerie : l'argent disponible, compte par compte (caisse, banques, portefeuilles).\n9. Rapprochement : comparer un relevé de banque à la comptabilité, ligne par ligne.\n10. Taux de change : les taux en pesos pour le dollar et la gourde, à vérifier avant de servir.\n11. Périodes : ouvrir et clôturer les mois.\n12. Contrôles : ce qu'il faut vérifier régulièrement (déséquilibres, brouillons anciens, écarts).\n13. Plan comptable : la liste des comptes et leur solde.\n14. Fiscalité : la préparation des formulaires 606, 607, 608 et 609 pour le comptable ; rien n'est\n    transmis à la DGII.\n\nQui peut faire quoi :\n- Voir la comptabilité : l'administration et la gérance. Un employé ne voit pas l'onglet.\n- Soumettre une dépense : l'administration et la gérance.\n- Passer et publier des écritures, enregistrer les fournisseurs et leurs factures, approuver les\n  dépenses, rapprocher la banque, gérer les taux et le plan comptable, clôturer les mois, démarrer la\n  comptabilité : l'administration.\n- La rubrique Fiscalité : l'administration seulement.\nMasquer un bouton n'est qu'un confort : la base refuse d'elle-même ce que le rôle ne permet pas.\n\nLa période (« Du », « Au », puis « Appliquer ») sert à la vue d'ensemble, aux écritures, à la balance et\naux états financiers. Les jours sont ceux de Santo Domingo.\n\nLe mode démonstration n'a pas de copie de la comptabilité : il le dit, pour ne jamais montrer de\nchiffres inventés.",
     "decision_requise": false,
     "langue": "fr",
     "source": {
      "reference": "assets/js/compta.js",
      "type": "fichier_code"
     },
     "titre": "La comptabilité : comment elle fonctionne, ses rubriques et qui peut faire quoi"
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
     "reference": "public.compta_resultat"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.compta_bilan"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.compta_flux_tresorerie"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.compta_grand_livre"
    },
    {
     "genre": "permission",
     "obligatoire": true,
     "presente": null,
     "reference": "accounting.view"
    },
    {
     "genre": "fichier",
     "obligatoire": true,
     "presente": true,
     "reference": "assets/js/compta.js"
    }
   ],
   "id": "interne.comptabilite.etats_financiers",
   "module": "comptabilite",
   "permission_requise": "accounting.view",
   "sensibilite": "guide",
   "versions": [
    {
     "contenu": "La rubrique « États financiers » de « Comptabilité » prépare quatre états, choisis dans la liste en haut.\nTous partent des écritures publiées, en pesos (DOP), sur la période choisie (« Du », « Au »). Une ligne\nrappelle combien de brouillons ne sont pas comptés. Chaque état se télécharge avec « CSV / Excel ».\nCe sont des états de travail, à faire valider par le comptable.\n\nCompte de résultat :\n- Les produits et les charges de la période, compte par compte, avec leurs totaux.\n- Le résultat : « Bénéfice de la période » ou « Perte de la période ».\n- Le revenu est compté à l'encaissement (décision du propriétaire). Le résultat n'est ni la marge brute\n  ni l'argent disponible.\n\nBilan (à la date « Au ») :\n- L'actif, le passif et les capitaux, compte par compte, et le total de l'actif contre le total du\n  passif et des capitaux.\n- « Équilibré » quand les deux totaux sont égaux, « Déséquilibré » sinon.\n- Les créances des clients sont à l'actif, pas dans la trésorerie.\n\nFlux de trésorerie :\n- La trésorerie au début, la variation et la trésorerie à la fin, avec « Vérifié : début + variation =\n  fin » (ou « Ne concorde pas »).\n- Les mouvements par nature : encaissements des clients, paiements aux fournisseurs, dépenses,\n  virements entre comptes, apports et retraits de capital, autres mouvements.\n- Caisse, banques et portefeuilles seulement : un bénéfice ne veut pas dire de l'argent disponible.\n\nGrand livre :\n- Choisissez le compte dans la seconde liste. On voit le solde au début, le total des débits et des\n  crédits, le solde à la fin, puis chaque ligne de la période (date, numéro de l'écriture, libellé,\n  débit, crédit, solde). Les lignes s'affichent par pages (« Page précédente », « Page suivante »).",
     "decision_requise": false,
     "langue": "fr",
     "source": {
      "reference": "assets/js/compta.js",
      "type": "fichier_code"
     },
     "titre": "La rubrique États financiers : résultat, bilan, flux de trésorerie, grand livre"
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
     "reference": "public.fiscal_etat"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.fiscal_rapport"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.fiscal_exporter"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.fiscal_noter_achat"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.fiscal_noter_vente"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.fiscal_annuler_ncf"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.fiscal_marquer_revu"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.fiscal_regles_liste"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.fiscal_sequences"
    },
    {
     "genre": "permission",
     "obligatoire": true,
     "presente": null,
     "reference": "tax.view"
    },
    {
     "genre": "fichier",
     "obligatoire": true,
     "presente": true,
     "reference": "assets/js/compta.js"
    }
   ],
   "id": "interne.comptabilite.fiscalite",
   "module": "comptabilite",
   "permission_requise": "tax.view",
   "sensibilite": "guide",
   "versions": [
    {
     "contenu": "La rubrique « Fiscalité » de « Comptabilité » (administration seulement) prépare les données fiscales\nPOUR LE COMPTABLE. Rien n'est transmis à la DGII ; ce n'est pas une déclaration officielle. Chaque écran\nporte la mention « Brouillon — préparation pour le comptable, non transmise à la DGII ». Aucune fonction\nne tire ni n'invente un NCF, et la page ne connaît aucun taux d'impôt.\n\n1. Choisissez le mois et le formulaire, puis « Appliquer » :\n   - 606 : les achats (factures de fournisseurs et dépenses) ;\n   - 607 : les ventes (factures des clients) ;\n   - 608 : les NCF annulés ;\n   - 609 : les paiements à des fournisseurs à l'étranger.\n2. Le formulaire montre le nombre de lignes, les avertissements « À corriger » et « À vérifier », puis\n   les lignes. Sur chaque ligne, « Compléter » (ou « Corriger », avec un motif obligatoire) ouvre ses\n   données fiscales :\n   - un achat : NCF du fournisseur tel qu'il figure sur le document, NCF modifié (note de crédit ou de\n     débit), RNC ou cédula, type de bien ou service, montants des services et des biens, ITBIS facturé et\n     retenu, type et montant de la retenue ISR, forme de paiement, classement (taxable, exonéré, non\n     assujetti), fournisseur à l'étranger (609) et son pays. Les montants sont dans la devise du document ;\n     la base les convertit en pesos au taux vérifié du jour du document ;\n   - une vente : NCF émis pour la facture, NCF modifié, type et numéro d'identifiant du client, ITBIS\n     facturé, classement.\n3. Pour le 608, « Noter un NCF annulé » : le NCF, la date et le type d'annulation. Un NCF annulé noté ne\n   se modifie plus.\n4. « Exporter (CSV) » télécharge le formulaire avec ses avertissements ; l'export est noté au journal.\n5. Quand le comptable a revu le mois : « Noter la revue du comptable » (nom du comptable, date, note).\n   Le mois revu ne reçoit plus de données fiscales ; « Rouvrir », avec un motif, le rend de nouveau\n   modifiable.\n\nLes avertissements disent ce qui manque ou semble faux : données fiscales pas encore notées, pas de taux\nvérifié, NCF non noté ou de forme inattendue, RNC ou cédula manquant, montants qui ne font pas le total,\nITBIS différent de la règle vérifiée, NCF hors séquence ou après l'échéance de sa séquence, numéros\nsautés, mois pas encore revu…\n\nLes blocs du bas :\n- « Règles fiscales » : chaque règle (par exemple l'ITBIS) est datée, cite sa source (loi, norme, avis\n  de la DGII) et n'est utilisée qu'une fois vérifiée. Seule la règle ITBIS sert aux contrôles ; sans\n  règle vérifiée, le contrôle le dit au lieu de deviner. « Nouvelle règle », « Vérifier », « Retirer ».\n- « Séquences NCF autorisées » : type (par exemple B01), premier et dernier numéro, échéance et\n  référence de l'autorisation, saisis pour contrôler les NCF ; « Nouvelle séquence », « Retirer ».\n- « Non préparés » : les formulaires 612 et 613, à confirmer par le comptable.",
     "decision_requise": false,
     "langue": "fr",
     "source": {
      "reference": "assets/js/compta.js",
      "type": "fichier_code"
     },
     "titre": "La rubrique Fiscalité : préparer les formulaires 606, 607, 608 et 609 pour le comptable"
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
     "reference": "public.fournisseurs_liste"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.creer_fournisseur"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.factures_fournisseurs_liste"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.enregistrer_facture_fournisseur"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.payer_facture_fournisseur"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.annuler_facture_fournisseur"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.compta_dettes_agees"
    },
    {
     "genre": "permission",
     "obligatoire": true,
     "presente": null,
     "reference": "accounting.view"
    },
    {
     "genre": "fichier",
     "obligatoire": true,
     "presente": true,
     "reference": "assets/js/compta.js"
    }
   ],
   "id": "interne.comptabilite.fournisseurs",
   "module": "comptabilite",
   "permission_requise": "accounting.view",
   "sensibilite": "guide",
   "versions": [
    {
     "contenu": "La rubrique « Fournisseurs » de « Comptabilité » tient les fournisseurs (dont le transporteur), leurs\nfactures et ce qu'on leur doit. La dette est notée à la facture ; la charge est comptée au paiement.\n\nLe bloc « Fournisseurs » liste chaque fournisseur : nom, type (transporteur ou autre), devise de ses\nfactures, nombre de factures à payer et reste dû.\n- « Nouveau fournisseur » (administration) : nom, type, devise de ses factures, RNC ou identifiant\n  fiscal tel qu'il figure sur ses factures (jamais inventé), compte de charge par défaut (automatique\n  pour le transporteur). Cliquez sur « Créer ».\n- « Nouvelle facture » (administration) : le fournisseur, le numéro de sa facture, la date, l'échéance,\n  la devise (celle du fournisseur par défaut), le montant, le compte de charge (celui du fournisseur par\n  défaut), une description et une pièce jointe (lien ou nom du fichier). Cliquez sur « Enregistrer la\n  facture ». Le même numéro chez le même fournisseur est refusé : c'est un doublon.\n\nLe bloc « Factures fournisseurs » liste les factures : fournisseur, numéro, date, montant, payé, reste\net statut (à payer, payée, annulée), par pages. Sur une facture à payer :\n- « Payer » : le montant (le reste dû est proposé, jamais plus), le compte depuis lequel on paie\n  (caisse, banque ou portefeuille de la même devise), la date du paiement et une référence (virement,\n  chèque). Cliquez sur « Enregistrer le paiement ». On peut payer en plusieurs fois.\n- « Annuler », seulement si elle n'a reçu aucun paiement : écrivez le motif ; sa dette est extournée.\n\nLe bloc « Dettes par ancienneté » donne, par fournisseur et par devise, ce qui est dû de 0 à 30 jours,\nde 31 à 60 jours, de 61 à 90 jours et à plus de 90 jours, avec le total dû. Les échéances proches sont\naussi dans la Vue d'ensemble.\n\nRien ne s'efface : une facture ou un paiement enregistré se corrige par une annulation motivée.",
     "decision_requise": false,
     "langue": "fr",
     "source": {
      "reference": "assets/js/compta.js",
      "type": "fichier_code"
     },
     "titre": "La rubrique Fournisseurs : fournisseurs, factures, paiements et dettes"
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
     "reference": "public.compta_periodes"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.compta_changer_periode"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.compta_avant_cloture"
    },
    {
     "genre": "permission",
     "obligatoire": true,
     "presente": null,
     "reference": "accounting.view"
    },
    {
     "genre": "fichier",
     "obligatoire": true,
     "presente": true,
     "reference": "assets/js/compta.js"
    }
   ],
   "id": "interne.comptabilite.periodes",
   "module": "comptabilite",
   "permission_requise": "accounting.view",
   "sensibilite": "guide",
   "versions": [
    {
     "contenu": "La rubrique « Périodes » de « Comptabilité » montre les mois de l'année choisie (cette année ou les deux\nprécédentes) : le mois, son statut (ouvert ou clôturé), le nombre de brouillons, le nombre d'écritures\npubliées et le motif de la dernière décision.\n\nUn mois clôturé ne reçoit plus aucune écriture, même automatique : une écriture datée de ce mois reste en\nbrouillon. Clôturez vers la fin de chaque mois, une fois ses écritures vérifiées.\n\nClôturer un mois (administration) :\n1. Cliquez sur « Clôturer » sur la ligne du mois (un mois commencé ou passé).\n2. La fenêtre rappelle ce qui reste à faire dans ce mois : les brouillons, les lignes de banque non\n   rapprochées, les dépenses en attente, les anomalies et les écritures déséquilibrées. Réglez-les\n   d'abord si possible : la base compte, la personne décide.\n3. Écrivez le motif (5 caractères au moins, gardé au journal) et cliquez sur « Clôturer ».\n\nRouvrir un mois clôturé : « Rouvrir », avec un motif. Le mois reçoit de nouveau des écritures.\n\nAvant de clôturer, ouvrez aussi la rubrique « Contrôles ». Un mois passé qui n'est pas encore clôturé y\nest signalé.",
     "decision_requise": false,
     "langue": "fr",
     "source": {
      "reference": "assets/js/compta.js",
      "type": "fichier_code"
     },
     "titre": "La rubrique Périodes : clôturer et rouvrir un mois"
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
     "reference": "public.compta_plan_comptable"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.compta_creer_compte"
    },
    {
     "genre": "permission",
     "obligatoire": true,
     "presente": null,
     "reference": "accounting.view"
    },
    {
     "genre": "fichier",
     "obligatoire": true,
     "presente": true,
     "reference": "assets/js/compta.js"
    }
   ],
   "id": "interne.comptabilite.plan_comptable",
   "module": "comptabilite",
   "permission_requise": "accounting.view",
   "sensibilite": "guide",
   "versions": [
    {
     "contenu": "La rubrique « Plan comptable » de « Comptabilité » liste tous les comptes : numéro, intitulé, classe\n(actif, passif, capitaux, produit, charge), devise (toutes, ou réservé à une seule devise), actif ou non,\net solde en pesos (DOP) des écritures publiées. C'est un plan de départ, à faire valider par le\ncomptable.\n\nRepères utiles : les comptes de trésorerie (caisse, banques, portefeuilles) commencent par 11 ; ce sont\neux qu'on choisit pour « payé depuis » et pour le rapprochement. Les listes de comptes des formulaires ne\nmontrent que les comptes actifs.\n\nCréer un compte (administration) :\n1. Cliquez sur « Nouveau compte ».\n2. Écrivez le numéro (3 à 8 chiffres), l'intitulé, choisissez la classe, la devise s'il est réservé à\n   une seule devise, et le numéro du compte parent s'il en a un.\n3. Cliquez sur « Créer ».\n\nUn compte qui a servi garde son numéro, sa classe et sa devise. Un compte ne s'efface pas : on le\ndésactive. Un compte désactivé refuse toute nouvelle ligne d'écriture, et un compte réservé à une devise\nrefuse les lignes dans une autre devise. Le choix d'un compte relève du comptable : en cas de doute,\ndemandez avant de créer ou d'utiliser un compte.",
     "decision_requise": false,
     "langue": "fr",
     "source": {
      "reference": "assets/js/compta.js",
      "type": "fichier_code"
     },
     "titre": "La rubrique Plan comptable"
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
     "reference": "public.banque_importer"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.banque_rapprocher"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.banque_rapprocher_auto"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.banque_ignorer"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.banque_defaire"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.banque_etat"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.compta_tresorerie_rapprochee"
    },
    {
     "genre": "permission",
     "obligatoire": true,
     "presente": null,
     "reference": "accounting.view"
    },
    {
     "genre": "fichier",
     "obligatoire": true,
     "presente": true,
     "reference": "assets/js/compta.js"
    }
   ],
   "id": "interne.comptabilite.rapprochement",
   "module": "comptabilite",
   "permission_requise": "accounting.view",
   "sensibilite": "guide",
   "versions": [
    {
     "contenu": "La rubrique « Rapprochement » de « Comptabilité » compare le relevé d'une banque ou d'un portefeuille aux\nécritures publiées. Rapprocher ne modifie aucune écriture ni aucune ligne du relevé : on relie seulement\nles deux. Les gestes sont réservés à l'administration.\n\n1. Choisissez le compte et sa devise dans la liste en haut.\n2. « Importer un relevé (CSV) » : choisissez le fichier de la banque. Il faut au moins une colonne\n   « date » et une colonne « montant » (ou « débit » et « crédit ») ; le libellé et la référence sont\n   lus s'ils existent. Confirmez le compte, la devise et le solde de fin du relevé tel que la banque le\n   donne (il sert à mesurer l'écart), puis « Importer ». Une ligne déjà importée est reconnue et écartée ;\n   le nombre de doublons écartés est affiché.\n3. « Rapprocher automatiquement » : relie seulement les évidences, quand une ligne du relevé et une\n   ligne comptable ont le même montant à trois jours près, sans autre candidat.\n4. Pour les autres lignes, « Rapprocher » : cochez les lignes comptables qui font ensemble exactement le\n   montant de la ligne du relevé (une seule ligne de même montant est cochée d'office), ajoutez une note,\n   puis « Rapprocher ». Un écart est refusé : passez d'abord l'écriture qui manque (frais bancaires,\n   par exemple), puis rapprochez.\n5. « Écarter » une ligne du relevé qui ne concerne pas la comptabilité de Goship : motif obligatoire,\n   elle reste au relevé et au journal.\n6. « Défaire » un rapprochement ou une ligne écartée : motif obligatoire ; la ligne redevient à\n   rapprocher.\n\nLe bloc « État du rapprochement » donne : le solde comptable, le solde du relevé, ce qui est en\ncomptabilité mais pas encore à la banque, ce qui est à la banque mais pas encore en comptabilité, et\nl'écart inexpliqué. Solde du relevé = solde comptable − ce qui n'est pas encore à la banque + ce que la\nbanque a passé et que la comptabilité n'a pas encore. Ce qui reste est l'écart : il se corrige par une\nécriture, jamais tout seul.\n\nLe bloc « Lignes du relevé » (filtre : toutes, non rapprochées, rapprochées, écartées) montre la date,\nle libellé, la référence, le montant, le statut, le badge « Doublon possible » s'il y a lieu, et avec\nquelles écritures la ligne est rapprochée (ou le nombre de suggestions). Le dernier bloc liste ce qui est\nen comptabilité et pas encore à la banque.\n\nUne ligne de relevé de plus de 30 jours non rapprochée est signalée dans « Contrôles », et le nombre de\nlignes non rapprochées est rappelé avant de clôturer un mois.",
     "decision_requise": false,
     "langue": "fr",
     "source": {
      "reference": "assets/js/compta.js",
      "type": "fichier_code"
     },
     "titre": "La rubrique Rapprochement : comparer un relevé de banque à la comptabilité"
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
     "reference": "public.compta_taux_change"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.compta_saisir_taux"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.compta_verifier_taux"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.compta_retirer_taux"
    },
    {
     "genre": "permission",
     "obligatoire": true,
     "presente": null,
     "reference": "accounting.view"
    },
    {
     "genre": "fichier",
     "obligatoire": true,
     "presente": true,
     "reference": "assets/js/compta.js"
    }
   ],
   "id": "interne.comptabilite.taux_change",
   "module": "comptabilite",
   "permission_requise": "accounting.view",
   "sensibilite": "guide",
   "versions": [
    {
     "contenu": "La rubrique « Taux de change » de « Comptabilité » tient les taux qui convertissent le dollar (USD) et la\ngourde (HTG) en pesos (DOP). Un taux dit combien de pesos vaut une unité de la devise, à partir d'une\ndate.\n\nSaisir un taux (administration) :\n1. Cliquez sur « Nouveau taux ».\n2. Choisissez la devise, écrivez le taux (pesos pour une unité), la date à partir de laquelle il vaut\n   (elle commence à minuit, heure de Santo Domingo), la source (banque centrale, banque ou manuel) et la\n   référence de la source (par exemple « BCRD, taux du jour »).\n3. Cochez « Je l'ai vérifié contre cette source » si c'est le cas ; la référence est alors obligatoire.\n4. Cliquez sur « Enregistrer ».\n\nLes statuts :\n- À vérifier : le taux est noté mais ne sert jamais. « Vérifier » demande la source qui le confirme.\n- Vérifié : il sert aux écritures datées à partir de sa date.\n- Retiré : il ne sert plus.\n\nUn taux ne se modifie pas : on le retire (« Retirer », avec un motif, seulement s'il n'a jamais servi)\net on en saisit un autre. La colonne « A servi » dit s'il a déjà été utilisé par une écriture.\n\nSans taux vérifié pour une date, une écriture en dollars ou en gourdes reste en brouillon : on ne devine\njamais un taux. Après la saisie et la vérification du taux, publiez les brouillons avec « Publier ce qui\nattend » (Vue d'ensemble) ou « Publier » dans leur fiche. Une écriture publiée garde le taux de sa\npublication, même si un nouveau taux est saisi plus tard.",
     "decision_requise": false,
     "langue": "fr",
     "source": {
      "reference": "assets/js/compta.js",
      "type": "fichier_code"
     },
     "titre": "La rubrique Taux de change : saisir, vérifier, retirer"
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
     "reference": "public.compta_tresorerie"
    },
    {
     "genre": "permission",
     "obligatoire": true,
     "presente": null,
     "reference": "accounting.view"
    },
    {
     "genre": "fichier",
     "obligatoire": true,
     "presente": true,
     "reference": "assets/js/compta.js"
    }
   ],
   "id": "interne.comptabilite.tresorerie",
   "module": "comptabilite",
   "permission_requise": "accounting.view",
   "sensibilite": "guide",
   "versions": [
    {
     "contenu": "La rubrique « Trésorerie » de « Comptabilité » montre l'argent disponible aujourd'hui, à partir des\nécritures publiées.\n\nEn haut, « Disponible » donne le total en pesos (DOP). Le tableau détaille chaque compte de trésorerie\n(caisse, banques, portefeuilles comme MonCash ou Azul) : numéro, intitulé, soldes dans chacune de ses\ndevises, solde converti en pesos, et le nombre d'écritures en attente (brouillons) qui le touchent.\n\nÀ retenir :\n- Ce que doivent les clients n'est pas de la trésorerie : c'est une créance, dans la rubrique Clients.\n- Un brouillon n'est pas compté : si « En attente » n'est pas vide, vérifiez les taux de change ou la\n  période, puis publiez.\n- Pour comparer un compte de banque à son relevé, utilisez la rubrique « Rapprochement ».\n- Les mouvements jour par jour sont dans la Vue d'ensemble ; le détail d'un compte, dans le grand livre\n  des « États financiers ».",
     "decision_requise": false,
     "langue": "fr",
     "source": {
      "reference": "assets/js/compta.js",
      "type": "fichier_code"
     },
     "titre": "La rubrique Trésorerie de la comptabilité"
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
     "reference": "public.compta_etat"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.compta_tableau"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.compta_demarrer"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.compta_publier_en_attente"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.compta_rattraper"
    },
    {
     "genre": "permission",
     "obligatoire": true,
     "presente": null,
     "reference": "accounting.view"
    },
    {
     "genre": "fichier",
     "obligatoire": true,
     "presente": true,
     "reference": "assets/js/compta.js"
    }
   ],
   "id": "interne.comptabilite.vue_ensemble",
   "module": "comptabilite",
   "permission_requise": "accounting.view",
   "sensibilite": "guide",
   "versions": [
    {
     "contenu": "La Vue d'ensemble est la première rubrique de « Comptabilité ». Elle montre la période choisie\n(« Du », « Au », puis « Appliquer », une année au plus) comparée à la période précédente de même\nlongueur. Tous les chiffres viennent des écritures publiées, en pesos (DOP).\n\nSi la comptabilité n'est pas encore démarrée, la rubrique le dit. L'administration voit alors\n« Démarrer la comptabilité » : on choisit la date de démarrage et on écrit un motif. À partir de cette\ndate, chaque facture et chaque paiement passent leurs écritures tout seuls ; les factures encore dues à\ncette date entrent pour leur reste dû. La date se fixe une fois pour toutes. Avant le démarrage, rien ne\nchange pour les factures et les paiements.\n\nLes cartes de tête, chacune avec sa variation contre la période précédente :\n- Trésorerie disponible : caisse, banques et portefeuilles. Ce que doivent les clients n'en fait pas\n  partie.\n- Produits et Charges de la période.\n- Résultat : produits moins charges. Ce n'est pas encore le bénéfice net.\n- Les clients doivent : les créances, avec l'indication « Concorde » ou « Ne concorde pas » avec le\n  compte Clients.\n- Dû aux fournisseurs : les dettes, rappelées aussi dans leur devise d'origine.\n\nLes panneaux :\n- Produits et charges, jour par jour (courbes).\n- La marge brute : produits du transport, coût du transporteur, marge brute et change réalisé. Le taux\n  de marge est la part du produit du transport qui reste après le coût du transporteur. Ce n'est pas le\n  bénéfice net : ni loyers, ni salaires, ni taxes.\n- Produits par compte.\n- Entrées et sorties de trésorerie (virements entre comptes compris), puis la trésorerie jour par jour\n  et par compte à la fin de la période.\n- Échéances des fournisseurs : les factures en retard, puis celles à payer dans les 45 jours, avec leur\n  reste dû dans la devise de la facture.\n- Dernières écritures : les six dernières publiées ; un clic ouvre leur fiche.\n\nLe bloc « État » donne la date de démarrage, le nombre d'écritures en attente (des brouillons, faute de\ntaux de change ou parce que le mois est clôturé) et le nombre d'anomalies notées (rien n'a bloqué une\nfacture ni un paiement). Deux boutons :\n- « Publier ce qui attend » (quand des brouillons attendent) : publie tous les brouillons qui peuvent\n  l'être maintenant, par exemple après la saisie d'un taux vérifié.\n- « Rattraper » (administration) : repasse les écritures automatiques qui manquent, par exemple après\n  une anomalie corrigée.\n\nLe bloc « Estimation par colis facturés » est une estimation, pas une écriture : produit des colis\nfacturés sur la période, converti au taux du jour de leur facture, moins leur coût calculé chez le\ntransporteur. Il signale les coûts encore à saisir (maritime) et les colis sans taux.\n\nEn haut de la rubrique, une ligne rappelle la période, la période précédente et le nombre de brouillons\nnon comptés.",
     "decision_requise": false,
     "langue": "fr",
     "source": {
      "reference": "assets/js/compta.js",
      "type": "fichier_code"
     },
     "titre": "La rubrique Vue d'ensemble de la comptabilité"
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
     "contenu": "Non. GoShip Express ne propose pas d'assurance sur les colis : aucune couverture n'est incluse,\net il n'y a pas d'assurance en option.\n\nNotre responsabilité en cas de perte ou de dommage est décrite dans nos termes et conditions.\n\nPour un envoi de valeur, un emballage renforcé est possible sur demande.\n\nQuestions types :\n- Mes colis sont-ils assurés ?\n- Est-ce que vous avez une assurance ?\n- Que se passe-t-il si mon colis est perdu ?\n- Que se passe-t-il si mon colis est abîmé ?\n- Is my package insured?\n- What if my package is lost?\n- ¿Mi paquete está asegurado?\n- ¿Qué pasa si se pierde mi paquete?",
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
