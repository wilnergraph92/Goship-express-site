/* Généré par outils/goship-ai/formation.py demo depuis docs/goship-ai/formation/ : ne pas modifier.
   Le lot des modules de formation, publié avec le site : l'écran « Modules de formation » du
   tableau de bord (formation-modules.js) le charge et le transmet à formation_importer. Importés,
   ces modules sont des BROUILLONS : rien n'est servi à l'équipe avant leur approbation. */
window.GoshipFormationLot = {
 "modules": [
  {
   "code": "colis.enregistrer",
   "contenu": {
    "etapes": [
     {
      "pourquoi": "C'est le seul chemin qui passe par les règles de la base : prix, statut de départ, doublons et journal.",
      "texte": "Cliquez sur « Enregistrer un colis » dans la barre du haut."
     },
     {
      "pourquoi": "Le colis, sa facture et les messages au client sont rattachés à ce compte.",
      "texte": "Choisissez le client (son code GSE ou son nom)."
     },
     {
      "pourquoi": "Le numéro de suivi relie le colis à une pré-alerte du client et permet de le retrouver au scanner.",
      "texte": "Décrivez le contenu ; ajoutez l'expéditeur (magasin) et le numéro de suivi du vendeur s'ils sont connus."
     },
     {
      "pourquoi": "Le prix est calculé par la base à partir du poids : une erreur de pesée devient une erreur de facture.",
      "texte": "Saisissez le poids en livres et vérifiez l'aperçu du prix."
     },
     {
      "pourquoi": "Ce sont les filtres des tableaux et ce qu'imprime l'étiquette ; l'adresse du profil n'y figure jamais.",
      "texte": "Choisissez le service, le pays de destination et la ville de livraison ; l'adresse de livraison seulement si le colis est livré à une adresse."
     },
     {
      "pourquoi": "Obligatoire : la base refuse le colis sans lui, et le client le lit dans l'e-mail « Colis reçu à … ».",
      "texte": "Indiquez le lieu de réception."
     },
     {
      "pourquoi": "Le message est visible par le client dans son espace ; la base le prévient elle-même selon ses règles.",
      "texte": "Ajoutez si besoin un message pour le client, puis cliquez sur « Enregistrer le colis »."
     },
     {
      "pourquoi": "L'étiquette porte le code-barres et le QR que le poste de scan relira à chaque étape.",
      "texte": "Ouvrez la fiche du colis et imprimez l'étiquette."
     }
    ],
    "lecons": [
     {
      "texte": "Quand vous enregistrez un colis, la base de données calcule elle-même son prix (poids × tarif en vigueur), pose son statut de départ et crée sa facture. Le champ « Prix du colis » du formulaire n'est qu'un aperçu : un prix envoyé par la page est ignoré. Le tarif proposé est celui en vigueur (une promotion peut être allumée par l'administration) ; un autre tarif est un « tarif particulier », réservé à qui peut modifier les factures.",
      "titre": "Ce que la base décide pour vous"
     },
     {
      "texte": "La facture créée à l'enregistrement n'a pas de frais de service. Ils s'appliquent plus tard, une seule fois par facture : quand on regroupe des factures (case « Appliquer le frais de service ») ou quand on encaisse (question Oui / Non). Si les frais sont déjà sur la facture, ils ne s'ajoutent jamais une seconde fois.",
      "titre": "Le frais de service ne naît pas avec le colis"
     },
     {
      "texte": "Le pays de destination et la ville de livraison sont deux champs distincts et obligatoires ; pour Haïti et la République dominicaine, la ville se choisit dans la liste. Le lieu de réception (où le colis est reçu : Miami, Santo Domingo…) est obligatoire : sans lui, la base refuse le colis. Le client le lit dans son e-mail, par exemple « Colis reçu à Miami ».",
      "titre": "Destination et lieu de réception"
     },
     {
      "texte": "Au prix calculé, le poids est obligatoire, supérieur à 0 et au plus 10 000 lb ; on n'écrit jamais 0 pour un poids inconnu. « Fixer le prix à la main » (forfait, accord particulier) demande la permission de modifier les factures, et le poids devient alors facultatif. L'étiquette imprime l'adresse de livraison du colis si elle est saisie, jamais l'adresse personnelle du profil du client, et la date d'enregistrement du colis.",
      "titre": "Poids, prix fixé à la main, étiquette"
     }
    ],
    "questions": [
     {
      "bonne": 1,
      "choix": [
       "Oui, toujours",
       "Non : il s'applique au regroupement ou à l'encaissement, une seule fois",
       "Seulement pour le service maritime"
      ],
      "explication": "La facture créée à l'enregistrement n'a pas de frais de service ; ils s'ajoutent au regroupement ou à l'encaissement, jamais deux fois.",
      "id": "frais",
      "question": "Le frais de service est-il ajouté au moment où l'on enregistre le colis ?"
     },
     {
      "bonne": 1,
      "choix": [
       "La page du tableau de bord",
       "La base de données : poids × tarif en vigueur",
       "L'employé, à la main"
      ],
      "explication": "Le prix envoyé par une page est ignoré : la base le calcule et le garde sur le colis.",
      "id": "prix",
      "question": "Qui calcule le prix d'un colis au prix normal ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Oui, Miami est mis par défaut",
       "Non : la base refuse le colis sans lieu de réception"
      ],
      "explication": "Il n'y a plus de lieu par défaut ; le lieu sert aussi à l'e-mail « Colis reçu à … ».",
      "id": "lieu",
      "question": "Peut-on enregistrer un colis sans lieu de réception ?"
     },
     {
      "bonne": 1,
      "choix": [
       "L'adresse du profil du client",
       "L'adresse de livraison du colis, si elle est saisie",
       "L'adresse de l'entrepôt de Miami"
      ],
      "explication": "L'étiquette ne lit que les champs du colis : jamais l'adresse personnelle du profil.",
      "id": "adresse",
      "question": "Quelle adresse l'étiquette imprime-t-elle ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Écrire 0 lb",
       "Peser le colis : au prix calculé, le poids est obligatoire et supérieur à 0"
      ],
      "explication": "La base n'enregistre jamais 0 à la place d'un poids absent ; sans pesée, pas de prix juste.",
      "id": "poids",
      "question": "Le poids est inconnu au moment de l'enregistrement, au prix calculé. Que faire ?"
     }
    ],
    "scenario": {
     "texte": "Une cliente dépose un colis de 3 lb pour Cap-Haïtien. Elle demande si le frais de service est déjà compté et si son adresse personnelle sera imprimée sur l'étiquette. Le colis arrive par le magasin, avec un numéro de suivi du vendeur. Répondez aux questions comme vous lui répondriez.",
     "titre": "Au comptoir de Miami"
    }
   },
   "langue": "fr",
   "onglet": "colis",
   "permission": "shipments.create",
   "resume": "Ce que la base décide (prix, statut, facture), ce que vous saisissez, et pourquoi chaque champ compte pour le client.",
   "seuil": 80,
   "source": "CLAUDE.md (Facturation ; Colis) ; supabase-services.sql, -lieu-reception.sql, -frais-service.sql, -corrections.sql ; formulaire colis d'admin.html",
   "titre": "Enregistrer un colis à la réception"
  },
  {
   "code": "factures.encaisser",
   "contenu": {
    "etapes": [
     {
      "pourquoi": "Les actions d'une facture sont dans sa fiche ; la fenêtre montre son récapitulatif à jour.",
      "texte": "Ouvrez la facture (onglet Factures, clic sur la ligne) et cliquez sur « Encaisser »."
     },
     {
      "pourquoi": "Les frais s'appliquent une seule fois par facture ; le récapitulatif montre le total qui en résulte.",
      "texte": "Répondez à « Ajouter le frais de service ? » par Oui ou Non."
     },
     {
      "pourquoi": "Ces montants viennent de la base ; le reste à payer est la limite du paiement (pas de trop-payé).",
      "texte": "Vérifiez le récapitulatif : total, déjà payé, reste à payer."
     },
     {
      "pourquoi": "Le moyen et la date servent aux rapports et à la comptabilité ; un acompte est accepté.",
      "texte": "Saisissez le montant reçu, le moyen de paiement et la date de réception."
     },
     {
      "pourquoi": "Elle permet de retrouver le paiement chez la banque ou le service de transfert.",
      "texte": "Ajoutez la référence (n° de reçu, de transaction) si vous l'avez."
     },
     {
      "pourquoi": "À partir de là, le paiement ne se modifie plus : il ne pourra être qu'annulé avec un motif.",
      "texte": "Cliquez sur « Enregistrer le paiement »."
     }
    ],
    "lecons": [
     {
      "texte": "Chaque encaissement est une ligne de paiement, écrite seulement par la base. Un acompte suffit : la facture reste « à payer » pour le reste. Un trop-payé est refusé. Le statut de la facture, le montant payé et la date de paiement suivent les paiements : aucune page ne les écrit.",
      "titre": "Un paiement, une ligne"
     },
     {
      "texte": "La fenêtre « Encaisser » demande « Ajouter le frais de service ? » (Oui / Non) avant de confirmer. Avec Oui, les frais puis le paiement sont enregistrés dans la même opération. Si les frais sont déjà sur la facture, la fenêtre le dit : ils ne s'ajoutent jamais une seconde fois.",
      "titre": "Le frais de service à l'encaissement"
     },
     {
      "texte": "Un paiement enregistré ne se modifie ni ne se supprime. En cas d'erreur, on l'annule avec un motif, puis on saisit le bon : les deux restent visibles. Une facture qui a reçu de l'argent ne s'annule pas.",
      "titre": "Corriger une erreur"
     }
    ],
    "questions": [
     {
      "bonne": 1,
      "choix": [
       "La base refuse le paiement",
       "Le paiement est enregistré ; la facture reste à payer pour le reste"
      ],
      "explication": "Un acompte suffit : la facture devient partiellement payée.",
      "id": "acompte",
      "question": "Le client ne paie qu'une partie de sa facture. Que se passe-t-il ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Oui, la différence devient un avoir",
       "Non : le trop-payé est refusé"
      ],
      "explication": "La base refuse tout paiement qui dépasse le reste à payer.",
      "id": "trop",
      "question": "Peut-on enregistrer plus que le reste à payer ?"
     },
     {
      "bonne": 2,
      "choix": [
       "Modifier le montant du paiement",
       "Supprimer le paiement",
       "L'annuler avec un motif, puis saisir le bon montant"
      ],
      "explication": "Un paiement ne se modifie ni ne se supprime ; l'annulation et le nouveau paiement restent visibles.",
      "id": "erreur",
      "question": "Un paiement a été saisi avec un mauvais montant. Comment corriger ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Oui",
       "Non : ils ne s'appliquent jamais deux fois"
      ],
      "explication": "La base ne fait rien si les frais y sont déjà ; la fenêtre affiche « déjà inclus ».",
      "id": "frais",
      "question": "Les frais de service sont déjà sur la facture. Répondre « Oui » les ajoute-t-il une seconde fois ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Oui, avec un motif",
       "Non"
      ],
      "explication": "L'annulation d'une facture est refusée dès qu'elle a reçu de l'argent.",
      "id": "annuler",
      "question": "Peut-on annuler une facture qui a déjà reçu de l'argent ?"
     }
    ],
    "scenario": {
     "texte": "Un client paie une partie de sa facture par MonCash et vous montre la référence de la transaction. Sa facture n'a pas encore de frais de service. Un collègue a saisi la veille un mauvais montant sur une autre facture. Répondez aux questions.",
     "titre": "Un paiement par MonCash"
    }
   },
   "langue": "fr",
   "onglet": "factures",
   "permission": "payments.create",
   "resume": "Enregistrer un paiement sur une facture : le frais de service, l'acompte, ce qui ne se modifie plus et comment corriger une erreur.",
   "seuil": 80,
   "source": "CLAUDE.md (Facturation : paiements, frais de service) ; outils/supabase-finances.sql ; outils/supabase-frais-service.sql ; fenêtre data-dialogue=\"paiement\" d'admin.html",
   "titre": "Encaisser un paiement"
  },
  {
   "code": "prealertes.traiter",
   "contenu": {
    "etapes": [
     {
      "pourquoi": "Le numéro relie le colis physique à l'annonce du client.",
      "texte": "Scannez ou tapez le numéro de suivi du vendeur au poste de scan."
     },
     {
      "pourquoi": "Le colis et sa facture iront à ce client ; un mauvais choix envoie la facture à quelqu'un d'autre.",
      "texte": "Si plusieurs pré-alertes en attente portent ce numéro, choisissez celle du bon client."
     },
     {
      "pourquoi": "La pré-alerte ne connaît ni le poids ni le lieu de réception : c'est vous qui les saisissez.",
      "texte": "Vérifiez le formulaire du colis rempli : poids, destination, lieu de réception."
     },
     {
      "pourquoi": "L'enregistrement crée le colis et passe la pré-alerte à « reçu » dans la même opération.",
      "texte": "Enregistrez le colis."
     }
    ],
    "lecons": [
     {
      "texte": "Une pré-alerte est l'annonce d'un achat par le client : le magasin, le contenu et le numéro de suivi du vendeur. Elle n'est pas un colis : tant que le colis n'est pas reçu, elle reste « en attente ». L'onglet Pré-alertes les montre en lecture.",
      "titre": "Une annonce du client"
     },
     {
      "texte": "À la réception, scannez le numéro de suivi du vendeur. S'il n'existe pas encore de colis, le poste de scan montre les pré-alertes en attente qui portent ce numéro ; vous choisissez la bonne, et le formulaire du colis s'ouvre rempli. C'est l'enregistrement du colis qui crée le colis et passe la pré-alerte à « reçu ».",
      "titre": "De la pré-alerte au colis"
     },
     {
      "texte": "Quand le transporteur dit « livré », cela veut dire livré à notre entrepôt selon lui : ce n'est jamais un statut GoShip. Seule la réception enregistrée par l'équipe fait d'un achat un colis reçu.",
      "titre": "« Livré » n'est pas « reçu »"
     },
     {
      "texte": "Seule une pré-alerte en attente se modifie (permission de modifier les colis). La supprimer demande la permission de supprimer et un motif obligatoire ; une pré-alerte reçue ne se supprime jamais. Le journal garde la trace.",
      "titre": "Modifier ou supprimer"
     }
    ],
    "questions": [
     {
      "bonne": 1,
      "choix": [
       "Oui",
       "Non : c'est l'annonce d'un achat ; le colis naît à la réception"
      ],
      "explication": "Le colis n'existe qu'une fois enregistré par l'équipe à la réception.",
      "id": "nature",
      "question": "Une pré-alerte en attente, est-ce un colis ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Oui, automatiquement",
       "Non : seule la réception enregistrée par l'équipe compte"
      ],
      "explication": "Un « livré » du transporteur n'est jamais un statut GoShip.",
      "id": "livre",
      "question": "Le transporteur dit « livré ». Le colis est-il « reçu » pour GoShip ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Prendre la première de la liste",
       "Choisir celle du bon client avant d'enregistrer"
      ],
      "explication": "Le poste montre les pré-alertes ; c'est l'employé qui choisit, et le colis ira à ce client.",
      "id": "deux",
      "question": "Deux pré-alertes en attente portent le même numéro. Que faire ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Oui, avec un motif",
       "Non, jamais"
      ],
      "explication": "Seule une pré-alerte non reçue se supprime, avec un motif obligatoire.",
      "id": "supprimer",
      "question": "Peut-on supprimer une pré-alerte déjà reçue ?"
     }
    ],
    "scenario": {
     "texte": "Vous scannez un colis Amazon. Le poste montre deux pré-alertes en attente avec ce numéro de suivi, de deux clients différents. Le transporteur indiquait « livré » depuis deux jours. Répondez aux questions.",
     "titre": "Deux annonces pour un numéro"
    }
   },
   "langue": "fr",
   "onglet": "prealertes",
   "permission": "shipments.view",
   "resume": "Ce qu'est une pré-alerte, comment elle devient un colis à la réception, et ce que l'équipe peut modifier ou supprimer.",
   "seuil": 80,
   "source": "CLAUDE.md (pré-alertes vues par l'équipe, suivi externe) ; outils/supabase-prealertes-equipe.sql ; assets/js/prealertes.js ; assets/js/scanner.js",
   "titre": "Recevoir un colis annoncé par une pré-alerte"
  }
 ]
};
