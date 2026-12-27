/* Généré par outils/goship-ai/formation.py demo depuis docs/goship-ai/formation/ : ne pas modifier.
   Le lot des modules de formation, publié avec le site : l'écran « Modules de formation » du
   tableau de bord (formation-modules.js) le charge et le transmet à formation_importer. Importés,
   ces modules sont des BROUILLONS : rien n'est servi à l'équipe avant leur approbation. */
window.GoshipFormationLot = {
 "modules": [
  {
   "code": "analytics.lire",
   "contenu": {
    "etapes": [
     {
      "pourquoi": "Encaissements ouvre le module Finances : encaissé et créances.",
      "texte": "Ouvrez « Analytics » (ou « Encaissements » pour aller droit aux finances)."
     },
     {
      "pourquoi": "Toute comparaison se fait contre la période précédente de même longueur.",
      "texte": "Choisissez la période ; pour des dates précises, « Personnalisée… », puis « Appliquer »."
     },
     {
      "pourquoi": "Sur douze mois, un découpage par jour rendrait la courbe illisible.",
      "texte": "Choisissez le découpage (jour, semaine, mois) adapté à la longueur de la période."
     },
     {
      "pourquoi": "Chaque module répond à une question précise ; la Synthèse donne la vue d'ensemble.",
      "texte": "Ouvrez le module voulu (Synthèse, Expéditions, Finances…)."
     },
     {
      "pourquoi": "Une donnée non suivie n'est pas un zéro : ne la présentez jamais comme telle.",
      "texte": "Lisez chaque chiffre avec sa variation, et repérez les mentions « Non suivis par le système »."
     },
     {
      "pourquoi": "Le fichier reprend les chiffres de la base ; gardez-le parmi les personnes autorisées.",
      "texte": "Si besoin, exportez avec « CSV / Excel » ou imprimez avec « Imprimer / PDF »."
     }
    ],
    "lecons": [
     {
      "texte": "La vue générale dit ce qui se passe maintenant ; Analytics dit ce qui s'est passé sur une période, comparé à la période précédente de même longueur. Tous les chiffres sont calculés par la base, avec les mêmes définitions que la vue générale pour les mêmes chiffres. Il faut la permission de voir les rapports (administration et gérance).",
      "titre": "Ce que répond cet onglet"
     },
     {
      "texte": "Période : aujourd'hui, 7, 30 derniers jours, ce mois-ci, mois précédent, 3, 6 ou 12 derniers mois, cette année, ou « Personnalisée… » (Du, Au, puis « Appliquer »). Les jours sont ceux de Santo Domingo. Découpage des courbes : par jour, par semaine ou par mois. « Actualiser » relit la base ; la page garde une réponse une minute, ce n'est pas du temps réel.",
      "titre": "La période et le découpage"
     },
     {
      "texte": "Synthèse (les chiffres clés), Expéditions, Opérations (délais et étapes), Clients, Finances (facturé, encaissé, créances), Routes (destinations), Scanner (opérations du poste) et Qualité des données (ce qui manque ou paraît incohérent dans les saisies). Le bouton « Encaissements » du menu Finance ouvre directement le module Finances : encaissements et créances.",
      "titre": "Les huit modules"
     },
     {
      "texte": "Chaque chiffre est comparé à la période précédente. Une variation contre zéro n'a pas de pourcentage, jamais l'infini : la case dit « nouveau » (rien avant, quelque chose maintenant) ou « stable ». Une donnée que la base ne suit pas (dépenses, résultat, scans échoués, origine d'un colis, cause d'une action requise) est dite « Non suivis par le système » plutôt que mise à zéro. Il n'y a ni prévision, ni classement du personnel : ces chiffres décrivent l'activité, pas les personnes.",
      "titre": "Lire une variation"
     },
     {
      "texte": "« CSV / Excel » télécharge les données du module ouvert ; « Imprimer / PDF » ouvre l'impression (choisissez « Enregistrer en PDF » dans la fenêtre d'impression). Un fichier exporté contient des données de l'entreprise : ne l'envoyez qu'aux personnes autorisées et ne le laissez pas sur un poste partagé.",
      "titre": "Exporter et imprimer"
     }
    ],
    "questions": [
     {
      "bonne": 1,
      "choix": [
       "Contre l'année dernière",
       "Contre la période précédente de même longueur",
       "Contre un objectif"
      ],
      "explication": "La comparaison se fait toujours contre la période précédente de même longueur.",
      "id": "comparaison",
      "question": "Contre quoi chaque chiffre d'Analytics est-il comparé ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Comme +100 %",
       "Sans pourcentage : « nouveau » ou « stable », jamais l'infini",
       "Comme une erreur"
      ],
      "explication": "Contre zéro, il n'y a pas de pourcentage : la case dit « nouveau » ou « stable ».",
      "id": "zero",
      "question": "Une variation contre zéro s'affiche comment ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Oui",
       "Non : non suivie n'est pas zéro",
       "Oui, si rien n'est affiché"
      ],
      "explication": "Une donnée non suivie est marquée comme telle, jamais remplacée par un zéro.",
      "id": "depenses",
      "question": "Les dépenses sont « Non suivis par le système ». Peut-on dire qu'elles valent zéro ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Un onglet de saisie des paiements",
       "Le module Finances d'Analytics",
       "La comptabilité"
      ],
      "explication": "Encaissements ouvre directement le module Finances : encaissements et créances.",
      "id": "encaissements",
      "question": "Le bouton « Encaissements » du menu ouvre quoi ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Oui",
       "Non : la réponse est gardée une minute ; « Actualiser » relit",
       "Oui, à la seconde"
      ],
      "explication": "Pour l'état présent, c'est la vue générale ; Analytics décrit une période passée.",
      "id": "temps_reel",
      "question": "Analytics est-il en temps réel ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Oui, par nombre de colis",
       "Non : aucun classement du personnel",
       "Oui, pour l'administration"
      ],
      "explication": "Les chiffres décrivent l'activité, pas les personnes : aucune prévision, aucun classement.",
      "id": "personnel",
      "question": "Analytics classe-t-il les employés ?"
     }
    ],
    "scenario": {
     "texte": "Le propriétaire demande combien a été encaissé ce trimestre par rapport au précédent, et si les dépenses ont baissé. Une case de variation affiche « nouveau ». Dites ce que vous lisez et ce que vous répondez.",
     "titre": "Le bilan du trimestre"
    }
   },
   "langue": "fr",
   "onglet": "analytics",
   "permission": "reports.view",
   "resume": "Comparer une période à la précédente : la période, le découpage, les huit modules (dont Finances, ouvert par « Encaissements »), l'export CSV et l'impression, et comment lire une variation.",
   "seuil": 80,
   "source": "admin.html (vue « analytics », menu « Encaissements ») ; admin.js (lireAnalytics) ; supabase-analytics.sql ; CLAUDE.md (Analytics)",
   "titre": "Lire les Analytics et les encaissements"
  },
  {
   "code": "apercu.lire",
   "contenu": {
    "etapes": [
     {
      "pourquoi": "C'est l'onglet d'ouverture : il résume l'activité que votre rôle peut voir.",
      "texte": "Ouvrez « Vue générale » dans le menu."
     },
     {
      "pourquoi": "Les chiffres changent avec la période ; vérifiez-la toujours avant de lire un chiffre ou de le répéter.",
      "texte": "Choisissez la période dans la liste « Période » ; pour des dates précises, prenez « Personnalisée… », remplissez Du et Au, puis cliquez sur « Appliquer »."
     },
     {
      "pourquoi": "Les parties comptées en colis sont recalculées sur les colis filtrés : vous lisez la situation d'une route ou d'une agence précise.",
      "texte": "Si besoin, filtrez par pays, destination, mode, statut ou agence."
     },
     {
      "pourquoi": "Ils montrent ce qui demande une décision maintenant.",
      "texte": "Lisez le bloc « À surveiller » et la cloche des alertes."
     },
     {
      "pourquoi": "Un colis sans mouvement est souvent un colis oublié : la fiche dit son dernier événement et permet de le faire avancer.",
      "texte": "Dans « Colis à traiter », ouvrez la liste « Action requise » puis « Sans mouvement depuis », et traitez chaque ligne depuis sa fiche."
     },
     {
      "pourquoi": "Sinon, la vue reste filtrée et vous pourriez lire un chiffre partiel la fois suivante.",
      "texte": "Cliquez sur « Effacer les filtres » quand vous avez fini."
     },
     {
      "pourquoi": "Le direct fait bouger les chiffres pendant que vous les lisez.",
      "texte": "Si l'écran doit rester fixe pendant une lecture, cliquez sur « Suspendre le direct », puis sur « Actualiser » pour relire."
     }
    ],
    "lecons": [
     {
      "texte": "C'est l'état de l'activité maintenant : colis reçus, facturé sur la période, règlement des factures, destinations les plus actives, clients, à surveiller, dernière activité, colis par statut, chaîne logistique, performance des routes, villes de destination, colis à traiter, poste de scan et derniers paiements reçus. Chaque bloc n'apparaît que si votre rôle peut le lire : un employé ne voit pas les blocs d'argent. Pour comparer deux périodes dans le temps, c'est l'onglet Analytics.",
      "titre": "Ce que montre la vue générale"
     },
     {
      "texte": "Aucun total n'est calculé par la page : la base compte et rend les chiffres. Une donnée que la base ne suit pas n'a pas de case plutôt qu'un zéro trompeur ; par exemple, les dépenses ne sont pas suivies ici, donc aucune marge n'est affichée. Une opération de scan échouée n'est jamais enregistrée, donc elle n'est jamais comptée.",
      "titre": "Tous les chiffres viennent de la base"
     },
     {
      "texte": "Choisissez la période : aujourd'hui, 7 derniers jours, 30 derniers jours, ce mois-ci, mois précédent, cette année ou « Personnalisée… » (dates Du / Au, puis « Appliquer »). Les jours sont ceux de Santo Domingo. La vue se met à jour en direct ; « Suspendre le direct » la fige, « Actualiser » la relit sur demande.",
      "titre": "La période et le direct"
     },
     {
      "texte": "Pays (Haïti, Santo Domingo, USA), Destination (les villes que les colis vers ce pays portent vraiment), Mode (aérien, maritime, terrestre), Statut et Agence. L'agence USA, ce sont les colis au dépôt de Miami (reçus ou emballés) ; Haïti ou Santo Domingo, ceux arrivés dans le pays (distribution, succursale, disponible). Les filtres recalculent les parties qui se comptent en colis ; l'argent, les clients, le scanner et les alertes restent entiers. « Effacer les filtres » revient à la vue complète.",
      "titre": "Les filtres"
     },
     {
      "texte": "Ce bloc a deux listes : « Action requise » (les colis bloqués qui attendent une décision) et « Sans mouvement depuis » 3, 7, 14 ou 30 jours (aucun événement depuis ce délai). Une ligne s'ouvre d'un clic sur sa fiche, où l'on met à jour le statut. Traiter cette liste chaque jour évite qu'un colis soit oublié à l'entrepôt.",
      "titre": "Les colis à traiter"
     },
     {
      "texte": "« Personnaliser » (ou le menu d'affichage) permet de montrer, cacher et ranger les blocs de la vue générale ; « Rétablir la disposition » revient à l'ordre d'origine. Cette disposition est gardée sur votre appareil et ne change rien pour vos collègues.",
      "titre": "Personnaliser la disposition"
     }
    ],
    "questions": [
     {
      "bonne": 1,
      "choix": [
       "La page, en additionnant les lignes",
       "La base de données",
       "L'employé"
      ],
      "explication": "Aucun total ne se fait dans la page : la base compte et rend chaque chiffre.",
      "id": "totaux",
      "question": "Qui calcule les chiffres de la vue générale ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Ceux livrés aux États-Unis",
       "Ceux au dépôt de Miami, reçus ou emballés",
       "Tous les colis venant des USA"
      ],
      "explication": "L'agence USA, ce sont les colis encore au dépôt de Miami : statut reçu ou emballé.",
      "id": "agence_us",
      "question": "Le filtre Agence « USA » montre quels colis ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Oui, tout est filtré",
       "Non : l'argent, les clients, le scanner et les alertes restent entiers",
       "Seulement les paiements"
      ],
      "explication": "Seules les parties qui se comptent en colis sont recalculées sur les colis filtrés.",
      "id": "filtre_argent",
      "question": "Vous filtrez sur Haïti. Les blocs d'argent sont-ils filtrés ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Le colis a été livré il y a 7 jours",
       "Aucun événement n'a été enregistré pour ce colis depuis 7 jours",
       "Le client ne s'est pas connecté depuis 7 jours"
      ],
      "explication": "C'est un colis sans aucun événement depuis ce délai : à vérifier à l'entrepôt et à faire avancer.",
      "id": "sans_mouvement",
      "question": "Que veut dire « Sans mouvement depuis 7 jours » ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Parce qu'elle est secrète",
       "Parce que les dépenses n'y sont pas suivies : la base ne l'invente pas",
       "Parce que la marge est toujours nulle"
      ],
      "explication": "Une donnée non suivie n'a pas de case plutôt qu'un chiffre faux.",
      "id": "marge",
      "question": "Pourquoi la vue générale n'affiche-t-elle aucune marge ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Oui, pour toute l'équipe",
       "Non : la disposition reste sur votre appareil",
       "Oui, jusqu'au lendemain"
      ],
      "explication": "La disposition est une préférence d'affichage gardée sur l'appareil.",
      "id": "disposition",
      "question": "Vous cachez un bloc avec « Personnaliser ». Vos collègues le perdent-ils ?"
     }
    ],
    "scenario": {
     "texte": "Le gérant demande combien de colis attendent à Miami et lesquels n'ont pas bougé depuis une semaine. Un employé lit « 0 » dans une case d'argent qu'il ne voit pas, et la vue est restée filtrée sur Haïti depuis la veille. Répondez comme vous le feriez.",
     "titre": "La réunion du matin"
    }
   },
   "langue": "fr",
   "onglet": "apercu",
   "permission": "shipments.view",
   "resume": "La période, les filtres (pays, destination, mode, statut, agence), les blocs de chiffres, les colis à traiter et la personnalisation : ce qui se passe maintenant, tel que la base le compte.",
   "seuil": 80,
   "source": "admin.html (vue « apercu ») ; admin.js ; supabase-tableau-de-bord.sql (vue_generale, colis_a_traiter) ; supabase-analytics.sql section 11 ; CLAUDE.md (Le tableau de bord)",
   "titre": "Lire la vue générale"
  },
  {
   "code": "clients.consulter",
   "contenu": {
    "etapes": [
     {
      "pourquoi": "La liste s'ouvre sur les clients inscrits récemment.",
      "texte": "Ouvrez l'onglet « Clients »."
     },
     {
      "pourquoi": "Le code client (GSE et des chiffres) est le plus sûr : deux clients peuvent porter le même nom.",
      "texte": "Tapez le code client, le nom, le téléphone, l'e-mail ou la ville dans la recherche."
     },
     {
      "pourquoi": "Le tri « solde le plus élevé » aide à préparer les relances ; « activité récente » retrouve un client du jour.",
      "texte": "Si besoin, filtrez sur les clients avec des colis en cours ou un solde à payer, et choisissez le tri."
     },
     {
      "pourquoi": "Elle réunit coordonnées, situation, colis, factures et paiements du client.",
      "texte": "Cliquez sur la ligne pour ouvrir la fiche."
     },
     {
      "pourquoi": "Ces chiffres viennent de la base ; ils répondent à « combien je vous dois ? » sans calcul à la main.",
      "texte": "Vérifiez la situation : colis en cours, facturé, payé, solde."
     },
     {
      "pourquoi": "Le client est déjà choisi : aucun risque de rattacher un colis au mauvais compte.",
      "texte": "Utilisez « Ses colis », « Ses factures » ou « + Colis » selon ce que vous devez faire."
     }
    ],
    "lecons": [
     {
      "texte": "Chaque ligne montre l'identifiant (code GSE suivi de chiffres) et la date d'inscription, le nom, les colis en cours, le poids en cours, la dernière activité et, si votre rôle peut voir les factures, le facturé, le payé et le solde. Ces chiffres viennent de la base : la page n'additionne rien.",
      "titre": "La liste des clients"
     },
     {
      "texte": "La recherche accepte le code client, le nom, le téléphone, l'e-mail ou la ville. Le filtre propose tous les clients, ceux qui ont des colis en cours, ou ceux qui ont un solde à payer (avec le droit de voir les factures). Le tri : inscrits récemment, activité récente, solde le plus élevé, le plus de colis en cours, nom de A à Z.",
      "titre": "Chercher, filtrer, trier"
     },
     {
      "texte": "Un clic sur la ligne ouvre la fiche : informations personnelles (identifiant, nom, date d'inscription, langue), coordonnées (téléphone, e-mail, adresse, ville, pays), identité (sexe et type de document donnés à l'inscription), situation (colis en cours, poids, facturé, payé, solde, dernière activité), ses derniers colis, ses factures et leurs paiements. Le numéro du document d'identité est une donnée sensible : il n'est montré qu'à qui peut modifier les clients.",
      "titre": "La fiche du client"
     },
     {
      "texte": "« Ses colis » ouvre l'onglet Colis filtré sur ce client. « Ses factures » mène à ses factures. « + Colis » ouvre l'enregistrement d'un colis déjà rempli avec ce client. Les boutons dépendent de votre rôle.",
      "titre": "Les gestes depuis la fiche"
     },
     {
      "texte": "Un client inscrit avec Google peut avoir un profil incomplet (pays, ville ou téléphone manquants) : il ne peut pas annoncer de pré-alerte tant que son profil n'est pas complet. La langue de la fiche est celle des messages, factures et étiquettes du client : elle ne dépend pas de la langue de votre écran.",
      "titre": "Profil incomplet et langue"
     },
     {
      "texte": "Téléphone, adresse, e-mail, date de naissance et document d'identité sont des données personnelles. Ne les donnez qu'au client lui-même, après avoir vérifié son identité ; jamais à un tiers, même un proche. L'adresse du profil n'est jamais imprimée sur une étiquette : seule l'adresse de livraison saisie sur le colis l'est.",
      "titre": "Protéger les données du client"
     }
    ],
    "questions": [
     {
      "bonne": 1,
      "choix": [
       "Le prénom",
       "Le code client (GSE et des chiffres)",
       "La ville"
      ],
      "explication": "Le code client est unique ; un nom peut être porté par plusieurs clients.",
      "id": "code",
      "question": "Quel est le moyen le plus sûr de trouver le bon client ?"
     },
     {
      "bonne": 1,
      "choix": [
       "D'un calcul de la page",
       "De la base de données",
       "De la dernière facture seulement"
      ],
      "explication": "Les montants viennent de la base ; aucun total ne se fait dans la page.",
      "id": "solde",
      "question": "D'où vient le solde affiché sur la fiche ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Je la donne",
       "Je ne la donne pas : les données ne se donnent qu'au client lui-même",
       "Je la donne s'il connaît le code client"
      ],
      "explication": "Les coordonnées sont des données personnelles : jamais à un tiers.",
      "id": "tiers",
      "question": "Un ami du client demande son adresse. Que faites-vous ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Tout le monde",
       "Seulement qui peut modifier les clients",
       "Le client et ses proches"
      ],
      "explication": "Le numéro du document est sensible : réservé à la permission de modifier les clients.",
      "id": "document",
      "question": "Qui voit le numéro du document d'identité d'un client ?"
     },
     {
      "bonne": 1,
      "choix": [
       "À ajouter un colis à une facture",
       "À ouvrir l'enregistrement d'un colis déjà rempli avec ce client",
       "À fusionner deux clients"
      ],
      "explication": "Le formulaire du colis s'ouvre avec le client choisi : pas d'erreur de compte possible.",
      "id": "plus_colis",
      "question": "À quoi sert « + Colis » sur la fiche ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Oui",
       "Non : nom, téléphone, pays et ville doivent être remplis",
       "Oui, depuis l'application seulement"
      ],
      "explication": "La base refuse une pré-alerte tant que le profil n'est pas complet.",
      "id": "prealerte",
      "question": "Un client au profil incomplet peut-il créer une pré-alerte ?"
     }
    ],
    "scenario": {
     "texte": "Deux clients s'appellent Jean Pierre. L'un appelle pour connaître son solde ; un ami de l'autre demande son adresse pour lui apporter un colis. Dites comment vous trouvez le bon client et ce que vous répondez à chacun.",
     "titre": "Deux clients du même nom"
    }
   },
   "langue": "fr",
   "onglet": "clients",
   "permission": "clients.view",
   "resume": "La liste des clients, la recherche, les filtres et les tris, la fiche (coordonnées, identité, situation, colis, factures, paiements) et les gestes qui partent de la fiche.",
   "seuil": 80,
   "source": "admin.html (vue « clients ») ; admin.js (ouvrirFicheClient, actionsClient) ; supabase-tableau-de-bord.sql (clients_soldes) ; supabase-identite.sql ; CLAUDE.md",
   "titre": "Trouver un client et lire sa fiche"
  },
  {
   "code": "colis.corriger",
   "contenu": {
    "etapes": [
     {
      "pourquoi": "Le formulaire s'ouvre rempli avec ce que la base sait du colis.",
      "texte": "Ouvrez la fiche du colis et cliquez sur « Modifier »."
     },
     {
      "pourquoi": "La base recalculera le prix et refera ses contrôles : ne calculez rien vous-même.",
      "texte": "Corrigez le champ faux (poids, contenu, destination, adresse de livraison…)."
     },
     {
      "pourquoi": "Il est gardé au journal : il dira plus tard pourquoi le colis a changé, et qui l'a changé.",
      "texte": "Écrivez le motif de la modification."
     },
     {
      "pourquoi": "Si la base refuse, sa phrase dit pourquoi (ville manquante, poids hors limites…).",
      "texte": "Cliquez sur « Enregistrer le colis » et lisez le message de la base."
     },
     {
      "pourquoi": "Le numéro associé permet de retrouver le colis au scanner et de rapprocher la pré-alerte du client.",
      "texte": "Pour un autre numéro de suivi, ouvrez la section « Numéros de suivi » de la fiche et cliquez sur l'ajout."
     },
     {
      "pourquoi": "La base vérifie que ce numéro n'est lié à aucun autre colis.",
      "texte": "Saisissez le numéro, le transporteur si vous le connaissez, le type et une note, puis « Enregistrer »."
     },
     {
      "pourquoi": "Un numéro ne s'efface jamais : retiré, il reste visible avec son motif.",
      "texte": "Pour un numéro associé faux, choisissez de le retirer et écrivez le motif."
     },
     {
      "pourquoi": "L'étiquette doit dire la même chose que la base : c'est elle qu'on scanne à chaque étape.",
      "texte": "Réimprimez l'étiquette depuis la fiche si une information imprimée a changé."
     }
    ],
    "lecons": [
     {
      "texte": "« Modifier » (fiche du colis ou bouton « Modifier les informations du colis ») rouvre le formulaire du colis. À l'enregistrement, la base refait tous ses contrôles : le prix est recalculé par elle à partir du poids et du tarif, la ville reste obligatoire, un poids saisi est toujours supérieur à 0 et au plus 10 000 lb. Le champ « Motif de la modification » est facultatif mais gardé au journal : écrivez-le dès que vous corrigez une erreur (par exemple « poids corrigé à la pesée »).",
      "titre": "Modifier, c'est passer par la même porte"
     },
     {
      "texte": "Fixer le prix à la main ou appliquer un tarif particulier demande la permission de modifier les factures. Quitter un prix fixé à la main, changer le tarif ou effacer le poids demandent un poids. Le statut ne se change jamais par « Modifier » : il a sa propre fenêtre « Mettre à jour ».",
      "titre": "Ce qui demande plus de droits"
     },
     {
      "texte": "Le « N° de suivi du vendeur » est le numéro principal, celui qu'on lit sur le carton à la réception. Quand le colis a changé de transporteur en route (par exemple un transporteur international, puis un autre pour le dernier kilomètre), on ajoute les autres numéros dans la section « Numéros de suivi » de la fiche : numéro, transporteur (facultatif), type (initial, intermédiaire, dernier kilomètre) et note. Un numéro n'appartient qu'à un seul colis : la base refuse un numéro déjà lié ailleurs. Si le numéro principal change, l'ancien devient un numéro associé : rien n'est perdu.",
      "titre": "Le numéro principal et les numéros associés"
     },
     {
      "texte": "Un numéro associé ne s'efface pas : il se retire, avec un motif, et reste visible dans l'historique. Le « N° de commande du commerçant » (commande SHEIN, Amazon…) est un champ distinct : ce n'est pas un numéro de suivi, et la base refuse une commande égale à un numéro de suivi.",
      "titre": "Retirer un numéro, jamais l'effacer"
     },
     {
      "texte": "« Étiquette » (ou « Imprimer l'étiquette d'expédition ») imprime l'étiquette 4×6 : code-barres du numéro, QR code du suivi, destination, adresse de livraison du colis si elle est saisie, et la date d'enregistrement du colis (jamais la date d'impression). L'adresse personnelle du profil du client n'y figure jamais. Le poste de scan relit ce code-barres et ce QR à chaque étape : une étiquette abîmée se réimprime.",
      "titre": "L'étiquette"
     },
     {
      "texte": "Supprimer un colis (« Supprimer ce colis ») est réservé à l'administration et efface le colis et son historique ; le journal d'audit en garde la trace. Une erreur de saisie se corrige par « Modifier », une mauvaise étape par une correction motivée. Ne demandez une suppression que pour un doublon ou un colis enregistré par erreur, jamais pour cacher une erreur.",
      "titre": "Supprimer : presque jamais"
     }
    ],
    "questions": [
     {
      "bonne": 1,
      "choix": [
       "Oui, avant d'enregistrer",
       "Non : la base recalcule le prix à partir du poids et du tarif",
       "Oui, sur la facture"
      ],
      "explication": "Le prix est calculé par la base ; un prix envoyé par la page est ignoré.",
      "id": "poids",
      "question": "Le poids était faux. Faut-il recalculer le prix à la main ?"
     },
     {
      "bonne": 1,
      "choix": [
       "À rien, il est facultatif",
       "À expliquer la correction dans le journal, avec votre nom",
       "À prévenir le client"
      ],
      "explication": "Facultatif mais gardé au journal : il dit pourquoi le colis a changé.",
      "id": "motif",
      "question": "Le motif de la modification sert à quoi ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Oui",
       "Non : un numéro n'appartient qu'à un seul colis",
       "Oui, comme numéro principal"
      ],
      "explication": "La base refuse un numéro déjà lié ailleurs, pour qu'un scan ne trouve jamais deux colis.",
      "id": "doublon",
      "question": "Un numéro de suivi est déjà lié à un autre colis. Peut-on l'ajouter ici aussi ?"
     },
     {
      "bonne": 1,
      "choix": [
       "On l'efface",
       "On le retire avec un motif ; il reste visible",
       "On supprime le colis"
      ],
      "explication": "Un numéro associé ne s'efface jamais : il se retire, avec son motif.",
      "id": "retirer",
      "question": "Comment enlève-t-on un numéro associé faux ?"
     },
     {
      "bonne": 1,
      "choix": [
       "L'adresse du profil du client",
       "L'adresse de livraison du colis, si elle est saisie",
       "L'adresse de l'entrepôt"
      ],
      "explication": "L'étiquette ne lit que les champs du colis ; l'adresse personnelle du profil n'y figure jamais.",
      "id": "etiquette",
      "question": "Quelle adresse imprime l'étiquette ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Oui, c'est plus simple",
       "Non : on le modifie avec un motif ; la suppression est réservée à l'administration, pour un doublon",
       "Oui, puis on le recrée"
      ],
      "explication": "Supprimer efface le colis et son historique ; une erreur se corrige par « Modifier ».",
      "id": "supprimer",
      "question": "Faut-il supprimer un colis pour corriger une erreur de poids ?"
     },
     {
      "bonne": 1,
      "choix": [
       "N° de suivi du vendeur",
       "N° de commande du commerçant",
       "Message pour le client"
      ],
      "explication": "La commande du magasin est un champ distinct : ce n'est pas un numéro de suivi.",
      "id": "commande",
      "question": "Le numéro de commande SHEIN va dans quel champ ?"
     }
    ],
    "scenario": {
     "texte": "Un colis enregistré à 4 lb pèse en réalité 6 lb. Le client a aussi un deuxième numéro de suivi : son colis a changé de transporteur pour le dernier kilomètre. Un collègue propose de supprimer le colis et d'en créer un autre. Dites ce que vous faites.",
     "titre": "La pesée corrigée"
    }
   },
   "langue": "fr",
   "onglet": "colis",
   "permission": "shipments.edit",
   "resume": "Corriger les informations d'un colis avec un motif, gérer ses numéros de suivi associés, imprimer l'étiquette et savoir pourquoi on ne supprime presque jamais.",
   "seuil": 80,
   "source": "admin.html (fenêtres « colis », « suivi-colis ») ; admin.js ; supabase-corrections.sql, -suivis-associes.sql ; impression.js (CHAMPS_ETIQUETTE) ; CLAUDE.md",
   "titre": "Modifier un colis, ses numéros de suivi et son étiquette"
  },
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
   "code": "colis.statut",
   "contenu": {
    "etapes": [
     {
      "pourquoi": "La fenêtre montre le statut actuel, l'historique et seulement les statuts que la base acceptera.",
      "texte": "Ouvrez la fiche du colis et cliquez sur « Mettre à jour »."
     },
     {
      "pourquoi": "Un statut qui ne suit pas le parcours serait refusé : la fenêtre ne le propose pas.",
      "texte": "Choisissez le nouveau statut parmi ceux proposés."
     },
     {
      "pourquoi": "Le client lit ce lieu dans son message : c'est là qu'il viendra chercher son colis.",
      "texte": "Indiquez le lieu de l'étape ; pour « Disponible », l'agence de retrait."
     },
     {
      "pourquoi": "Il apparaît dans l'espace du client : une phrase claire évite un appel au comptoir.",
      "texte": "Ajoutez, si utile, un message pour le client."
     },
     {
      "pourquoi": "Le motif est obligatoire et gardé au journal avec votre nom : il explique la correction à qui la relira.",
      "texte": "Pour revenir à l'étape précédente, écrivez le motif de la correction."
     },
     {
      "pourquoi": "La base enregistre l'événement, change le statut et prévient le client selon ses règles, en une seule opération.",
      "texte": "Cliquez sur « Mettre à jour »."
     },
     {
      "pourquoi": "Vous savez ainsi si le client a bien été prévenu, ou pourquoi un e-mail n'a pas pu partir.",
      "texte": "Si besoin, ouvrez « Messages au client » pour voir ce qui a été envoyé."
     },
     {
      "pourquoi": "Le même événement est enregistré pour chacun ; la base refuse seulement ceux qui ne peuvent pas suivre.",
      "texte": "Pour un lot de colis au même stade, cochez-les dans la liste et utilisez « Changer le statut »."
     }
    ],
    "lecons": [
     {
      "texte": "On ne modifie pas un statut comme un champ : on enregistre un événement (« Emballé », « Expédié », « Disponible »…). La base vérifie que cet événement suit le parcours, l'écrit dans l'historique, change le statut et prévient le client selon ses règles, le tout en une seule opération. Aucun autre chemin ne change un statut, même depuis la base.",
      "titre": "Le statut ne change que par un événement"
     },
     {
      "texte": "Reçu peut passer à Emballé ou directement à Embarqué. Emballé passe à Embarqué. Embarqué passe au Centre de distribution, à Transféré à la succursale ou à Disponible. Centre de distribution passe à Transféré à la succursale ou à Disponible. Transféré à la succursale passe à Disponible. Disponible passe à Livré. Livré est la fin du parcours. À tout moment avant la livraison, le colis peut passer en « Action requise ». La fenêtre ne propose que les statuts que la base accepte.",
      "titre": "L'ordre du parcours"
     },
     {
      "texte": "« Action requise » signale un colis bloqué (adresse à vérifier, paiement, document, colis abîmé…). Expliquez la raison dans le message pour le client ou dans la note interne. Quand le problème est réglé, l'événement « Action résolue » ramène le colis à l'étape où il était, ou à l'étape suivante permise. Un colis en action requise apparaît dans la liste « Colis à traiter » de la vue générale et dans la cloche des alertes.",
      "titre": "Action requise et sa résolution"
     },
     {
      "texte": "Revenir à l'étape précédente (par exemple un colis marqué « Livré » par erreur) est une correction. Elle demande la permission de corriger et un motif interne obligatoire, par exemple « Marqué livré par erreur : le client n'est pas encore venu ». Elle est notée au journal avec votre nom ; l'étape annulée disparaît de ce que voit le client, mais reste dans l'historique interne.",
      "titre": "Revenir en arrière est une correction"
     },
     {
      "texte": "Le lieu (par exemple Port-au-Prince) précise où l'étape a eu lieu. Pour « Disponible », indiquez l'agence où le client vient chercher son colis : le client le lit dans son message. Le message pour le client (facultatif) est visible dans son espace, par exemple « Retrait possible à partir de demain 10 h ». N'y écrivez jamais une donnée interne ou un avis sur le client.",
      "titre": "Le lieu et le message pour le client"
     },
     {
      "texte": "La page n'envoie aucun message : c'est la base qui prévient le client (espace client, téléphone, e-mail, WhatsApp selon les règles) quand une étape publique est enregistrée. Le bouton « Messages au client » de la fenêtre montre ce qui a été envoyé et l'état de chaque envoi. Un envoi n'est dit « envoyé » ou « livré » que sur réponse du fournisseur ; une adresse e-mail bloquée affiche sa cause.",
      "titre": "Les messages au client"
     }
    ],
    "questions": [
     {
      "bonne": 1,
      "choix": [
       "Oui, toujours",
       "Non : il doit d'abord être emballé ou embarqué",
       "Oui, si le client le demande"
      ],
      "explication": "Reçu ne mène qu'à Emballé, Embarqué ou Action requise ; Disponible vient après l'embarquement.",
      "id": "ordre",
      "question": "Un colis « Reçu » peut-il passer directement à « Disponible » ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Rien de plus",
       "La permission de corriger et un motif interne obligatoire",
       "La suppression du colis"
      ],
      "explication": "Revenir à l'étape précédente est une correction, notée au journal avec son motif et votre nom.",
      "id": "retour",
      "question": "Revenir de « Livré » à « Disponible » demande quoi ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Oui, barrée",
       "Non : l'étape annulée disparaît de ce qu'il voit",
       "Oui, telle quelle"
      ],
      "explication": "L'étape annulée reste dans l'historique interne mais n'est plus montrée au client.",
      "id": "client_voit",
      "question": "Après la correction, le client voit-il encore l'étape « Livré » annulée ?"
     },
     {
      "bonne": 1,
      "choix": [
       "L'employé, depuis la page",
       "La base, selon ses règles de notifications",
       "Personne"
      ],
      "explication": "Aucune page n'envoie de message : la base prévient le client quand l'étape publique est enregistrée.",
      "id": "message",
      "question": "Qui envoie le message au client quand le colis devient « Disponible » ?"
     },
     {
      "bonne": 1,
      "choix": [
       "« Livré »",
       "« Action résolue »",
       "Une suppression puis un nouveau colis"
      ],
      "explication": "« Action résolue » ramène le colis à son étape d'avant ou à l'étape suivante permise.",
      "id": "resolue",
      "question": "Le problème d'un colis en « Action requise » est réglé. Quel événement enregistrez-vous ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Tous",
       "Aucun, sauf une correction motivée",
       "Seulement « Reçu »"
      ],
      "explication": "Livré est la fin du parcours ; seule une correction motivée peut revenir en arrière.",
      "id": "livre_fin",
      "question": "Après « Livré », quels statuts sont proposés ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Dès que la page l'a demandé",
       "Seulement sur réponse du fournisseur d'envoi",
       "Après 24 heures"
      ],
      "explication": "Un envoi n'est jamais marqué envoyé ou livré sans réponse du fournisseur.",
      "id": "envoye",
      "question": "Quand un e-mail au client est-il dit « livré » ?"
     }
    ],
    "scenario": {
     "texte": "Un collègue a marqué « Livré » le colis d'une cliente qui n'est pas encore venue. Un autre colis est arrivé abîmé à Port-au-Prince, et un troisième est prêt au retrait à l'agence de Cap-Haïtien. Dites ce que vous enregistrez pour chacun.",
     "titre": "Le colis livré trop tôt"
    }
   },
   "langue": "fr",
   "onglet": "colis",
   "permission": "shipments.change_status",
   "resume": "Les huit statuts, l'ordre qu'ils doivent suivre, l'action requise et sa résolution, la correction avec motif, le lieu de « Disponible » et les messages que la base envoie au client.",
   "seuil": 80,
   "source": "admin.html (fenêtre « statut ») ; api.js (TRANSITIONS, TYPES_EVENEMENT) ; supabase-evenements.sql (executer_operation, verrou_statut) ; CLAUDE.md (Les règles métier)",
   "titre": "Mettre à jour le statut d'un colis"
  },
  {
   "code": "colis.trouver",
   "contenu": {
    "etapes": [
     {
      "pourquoi": "La liste s'ouvre sur les colis en cours, les plus récents d'abord.",
      "texte": "Ouvrez l'onglet « Colis »."
     },
     {
      "pourquoi": "Le numéro de suivi du vendeur retrouve un colis même quand le client ne connaît pas le numéro GoShip.",
      "texte": "Tapez dans la recherche le numéro du colis, le code client, le nom ou le numéro de suivi du vendeur."
     },
     {
      "pourquoi": "Les filtres se combinent : par exemple, les colis maritimes vers Haïti reçus cette semaine.",
      "texte": "Si la liste est trop longue, choisissez un statut, un service, une destination ou des dates de réception."
     },
     {
      "pourquoi": "La fiche réunit tout : client, magasin, poids, prix, parcours, historique et numéros de suivi.",
      "texte": "Cliquez sur la ligne du colis pour ouvrir sa fiche."
     },
     {
      "pourquoi": "C'est la seule source fiable de l'endroit où se trouve le colis ; ne devinez jamais un statut.",
      "texte": "Lisez le parcours et le dernier événement de l'historique."
     },
     {
      "pourquoi": "Changer le statut ou imprimer les étiquettes de tout un lot évite les oublis ; la base contrôle chaque colis.",
      "texte": "Pour plusieurs colis à la fois, cochez leurs lignes puis choisissez l'action dans la barre qui apparaît."
     },
     {
      "pourquoi": "La liste suivante repart de tous les colis en cours, sans filtre oublié.",
      "texte": "Cliquez sur « Réinitialiser les filtres » en partant."
     }
    ],
    "lecons": [
     {
      "texte": "En haut de l'onglet Colis, une carte par statut : Reçus, Emballés, Embarqués, Centre de distribution, Transférés à la succursale, Disponibles, Action requise, Livrés (30 jours), plus Clients inscrits. Chaque chiffre vient de la base. Un clic sur une carte filtre la liste sur ce statut ; « Clients inscrits » ouvre l'onglet Clients.",
      "titre": "Les compteurs du haut"
     },
     {
      "texte": "La recherche accepte un numéro de colis, un code client, un nom ou un numéro de suivi du vendeur. Les listes déroulantes filtrent par statut (« Colis en cours » par défaut, « Tous les colis », ou un statut précis), par service (aérien, maritime, terrestre), par destination (Haïti, République dominicaine, États-Unis) et par date de réception (Reçus du… au…). « Réinitialiser les filtres » revient à la liste complète. Depuis la fiche d'un client, « Ses colis » filtre la liste sur lui ; « Voir tous les colis » retire ce filtre.",
      "titre": "Chercher et filtrer"
     },
     {
      "texte": "Un clic (ou Entrée) sur une ligne ouvre la fiche. Elle est rangée par sections : informations générales et code-barres, destinataire (le client), expéditeur (le magasin), le colis (contenu, poids, prix, service, destination), le parcours en sept étapes, l'historique complet des événements, les numéros de suivi et, s'il existe, ce qu'en dit le transporteur. Un champ que la base ne connaît pas n'est pas affiché. Les boutons de la fiche dépendent de votre rôle : « Mettre à jour », « Modifier », « Voir la facture », « Étiquette ».",
      "titre": "La fiche d'un colis"
     },
     {
      "texte": "Le parcours montre où en est le colis : Reçu, Emballé, Embarqué, Centre de distribution, Transféré à la succursale, Disponible, Livré. L'historique liste chaque événement avec sa date, son lieu, son auteur et le message éventuel. Une ligne d'historique ne se modifie jamais : une erreur se corrige par un nouvel événement « Correction », avec son motif. Certaines étapes internes (inspecté, consolidé, chargé) ne sont pas montrées au client.",
      "titre": "Le parcours et l'historique"
     },
     {
      "texte": "Cochez des lignes (ou la case de l'en-tête pour toute la page) : une barre apparaît avec « Changer le statut » (si votre rôle le permet), « Imprimer les étiquettes », « Supprimer » (administration seulement) et « Annuler la sélection ». La base vérifie chaque colis un par un : un colis dont le statut ne peut pas suivre est refusé sans bloquer les autres.",
      "titre": "Agir sur plusieurs colis"
     },
     {
      "texte": "La fiche porte des données personnelles du client (téléphone, adresse, e-mail). Ne les donnez qu'au client lui-même, après avoir vérifié son identité (code client, nom). Pour l'état d'un colis, le client peut aussi suivre son numéro sur le site.",
      "titre": "Ce que l'on ne dit pas au téléphone"
     }
    ],
    "questions": [
     {
      "bonne": 1,
      "choix": [
       "Non, il faut le numéro GoShip",
       "Oui : la recherche accepte le numéro de suivi du vendeur",
       "Seulement au poste de scan"
      ],
      "explication": "La recherche de l'onglet Colis accepte le numéro de colis, le code client, le nom et le suivi du vendeur.",
      "id": "recherche",
      "question": "Le client ne connaît que le numéro de suivi du vendeur. Pouvez-vous retrouver son colis ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Oui, depuis la fiche",
       "Non : on la corrige par un événement « Correction » avec un motif",
       "Oui, en supprimant le colis"
      ],
      "explication": "Une ligne d'historique ne se modifie jamais ; la correction est un nouvel événement, noté au journal.",
      "id": "historique",
      "question": "Une étape de l'historique est fausse. Peut-on effacer la ligne ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Tout est annulé",
       "Ce colis est refusé, les autres passent",
       "La base force le statut"
      ],
      "explication": "La base vérifie chaque colis un par un ; un refus ne bloque pas les autres.",
      "id": "groupe",
      "question": "Vous changez le statut de dix colis cochés et l'un d'eux ne peut pas suivre. Que se passe-t-il ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Je le donne, c'est utile",
       "Je ne le donne pas : les données du client ne se communiquent qu'à lui, après vérification",
       "Je le donne si elle connaît le numéro de colis"
      ],
      "explication": "Les coordonnées sont des données personnelles du client : elles ne se donnent qu'à lui.",
      "id": "donnees",
      "question": "Une personne demande le téléphone d'un client. Que faites-vous ?"
     },
     {
      "bonne": 1,
      "choix": [
       "De la page, qui compte les lignes affichées",
       "De la base de données",
       "D'un tableur"
      ],
      "explication": "Les compteurs sont lus dans la base ; un clic sur la carte filtre la liste sur ce statut.",
      "id": "compteur",
      "question": "Le chiffre « Disponibles » en haut de l'onglet vient d'où ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Tous, livrés compris",
       "Les colis en cours",
       "Les colis du jour seulement"
      ],
      "explication": "Le filtre par défaut est « Colis en cours » ; « Tous les colis » inclut les livrés.",
      "id": "filtre_defaut",
      "question": "La liste s'ouvre sur quels colis ?"
     }
    ],
    "scenario": {
     "texte": "Un client appelle : il connaît seulement le numéro de suivi Amazon de son achat et veut savoir où est son colis. Une autre personne demande ensuite le téléphone de ce client « pour lui livrer un cadeau ». Répondez à chacun comme vous le feriez.",
     "titre": "Le client au téléphone"
    }
   },
   "langue": "fr",
   "onglet": "colis",
   "permission": "shipments.view",
   "resume": "La liste des colis, ses compteurs, la recherche, les filtres, la sélection de plusieurs colis et la fiche complète : où est le colis, à qui il est, ce qui lui est arrivé.",
   "seuil": 80,
   "source": "admin.html (vue « colis », fiche) ; admin.js (ouvrirFicheColis, filtres, sélection) ; CLAUDE.md (La fiche d'une ligne ; Plusieurs numéros de suivi)",
   "titre": "Trouver un colis et lire sa fiche"
  },
  {
   "code": "comptabilite.consulter",
   "contenu": {
    "etapes": [
     {
      "pourquoi": "Elle compare les six chiffres de tête à la période précédente.",
      "texte": "Ouvrez « Comptabilité » et commencez par la Vue d'ensemble."
     },
     {
      "pourquoi": "La fiche montre chaque ligne, sa devise d'origine et le taux appliqué.",
      "texte": "Pour une écriture, ouvrez « Écritures » et cliquez sur la ligne pour lire sa fiche."
     },
     {
      "pourquoi": "Sans taux vérifié, la base laisse l'écriture en brouillon plutôt que d'inventer un taux.",
      "texte": "Si des brouillons attendent un taux, vérifiez dans « Taux de change » qu'un taux vérifié existe pour la date."
     },
     {
      "pourquoi": "Une écriture publiée ne se modifie jamais : l'extourne garde la trace de l'erreur et de sa correction.",
      "texte": "Pour corriger une écriture publiée, cliquez sur « Extourner », écrivez le motif, puis saisissez la bonne écriture."
     },
     {
      "pourquoi": "Elle reste « soumise » jusqu'à la décision de l'administration.",
      "texte": "Pour une dépense, ouvrez « Dépenses », cliquez sur « Nouvelle dépense » et remplissez bénéficiaire, compte, montant et devise."
     },
     {
      "pourquoi": "Ils signalent les écritures déséquilibrées et les brouillons qui empêchent une clôture propre.",
      "texte": "Avant de clôturer un mois, ouvrez « Contrôles »."
     },
     {
      "pourquoi": "Un écart n'est jamais absorbé : il montre ce qu'il faut encore expliquer.",
      "texte": "Pour la banque, importez le relevé dans « Rapprochement » et reliez chaque ligne à des lignes comptables de même somme."
     }
    ],
    "lecons": [
     {
      "texte": "La comptabilité est en partie double, tenue en pesos dominicains (DOP). Chaque ligne garde son montant et sa devise d'origine (USD, DOP, HTG) et reçoit, à la publication, le taux vérifié du jour. Une écriture publiée est équilibrée et ne se modifie ni ne s'efface plus, même depuis la base. Le plan comptable posé est un plan de départ, à valider par un comptable.",
      "titre": "Les règles de base"
     },
     {
      "texte": "Une facture client crée une créance ; le revenu n'est reconnu qu'à l'encaissement du paiement. Ces écritures sont faites par la base elle-même, à partir des factures et des paiements : vous n'avez rien à ressaisir. Une écriture automatique qui ne peut pas être publiée (par exemple faute de taux vérifié) reste en brouillon, et une anomalie est notée ; elle ne fait jamais échouer une facture ou un paiement.",
      "titre": "Créance à la facture, revenu à l'encaissement"
     },
     {
      "texte": "Vue d'ensemble (produits, charges, résultat, trésorerie, créances, dettes, comparés à la période précédente), Écritures et leur fiche, Balance, États financiers (résultat, bilan, flux de trésorerie, grand livre), Clients, Fournisseurs, Dépenses, Trésorerie, Rapprochement, Taux de change, Périodes, Contrôles, Plan comptable et Fiscalité. La page ne calcule aucun total : tout vient de la base.",
      "titre": "Les rubriques"
     },
     {
      "texte": "« Nouvelle écriture » (permission de passer des écritures) crée une écriture, publiée tout de suite ou laissée en brouillon. Une écriture publiée ne se corrige pas : on l'extourne (« Extourner », avec un motif), c'est-à-dire qu'une écriture inverse l'annule, aux mêmes taux, puis on saisit la bonne. « Publier ce qui attend » publie les brouillons dès qu'un taux vérifié existe.",
      "titre": "Brouillon, publiée, extournée"
     },
     {
      "texte": "Un taux dit combien de pesos vaut une unité de devise, à partir d'une date. Un taux « à vérifier » ne sert jamais : vérifié, il cite sa source (par exemple la banque centrale). Un taux ne se modifie pas : on le retire (s'il n'a jamais servi) et on en saisit un autre. Sans taux vérifié, une écriture en devise reste en brouillon : on ne devine jamais un taux.",
      "titre": "Les taux de change"
     },
     {
      "texte": "Une dépense est soumise (permission de créer des dépenses) puis approuvée ou rejetée par l'administration ; une dépense approuvée puis annulée est extournée. Les factures fournisseurs créent une dette ; la charge est reconnue au paiement. Un mois clôturé (permission de clôturer) ne reçoit plus aucune écriture ; « Rouvrir » demande un motif.",
      "titre": "Dépenses, fournisseurs et périodes"
     },
     {
      "texte": "Le rapprochement (permission de rapprocher) importe un relevé bancaire, puis relie une ligne de banque à des lignes comptables de somme exacte : un écart est refusé, jamais absorbé, et rien n'est modifié. La Fiscalité prépare pour le comptable les rapports 606, 607, 608 et 609 : c'est un brouillon, rien n'est transmis à la DGII, et aucune fonction n'invente un NCF.",
      "titre": "Rapprochement et fiscalité"
     }
    ],
    "questions": [
     {
      "bonne": 1,
      "choix": [
       "En dollars US",
       "En pesos dominicains (DOP)",
       "En gourdes"
      ],
      "explication": "La devise de la comptabilité est le DOP ; chaque ligne garde aussi sa devise d'origine.",
      "id": "devise",
      "question": "En quelle devise la comptabilité est-elle tenue ?"
     },
     {
      "bonne": 1,
      "choix": [
       "La modifier",
       "L'extourner avec un motif, puis saisir la bonne",
       "La supprimer"
      ],
      "explication": "Une écriture publiée ne se modifie ni ne s'efface ; on l'extourne.",
      "id": "publiee",
      "question": "Une écriture publiée contient une erreur. Que faire ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Elle devine un taux",
       "Elle laisse l'écriture en brouillon",
       "Elle refuse le paiement"
      ],
      "explication": "On ne devine jamais un taux : l'écriture attend un taux vérifié, sans bloquer le paiement.",
      "id": "taux",
      "question": "Aucun taux vérifié n'existe pour la date d'une écriture en devise. Que fait la base ?"
     },
     {
      "bonne": 1,
      "choix": [
       "À la création de la facture",
       "À l'encaissement du paiement",
       "À la livraison du colis"
      ],
      "explication": "Créance dès la facture, revenu à l'encaissement : c'est la règle décidée par le propriétaire.",
      "id": "revenu",
      "question": "Quand le revenu d'une facture est-il reconnu ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Oui, automatiquement",
       "Non : c'est une préparation pour le comptable",
       "Oui, chaque mois"
      ],
      "explication": "Rien n'est transmis à la DGII ; aucun NCF n'est inventé.",
      "id": "dgii",
      "question": "Les rapports fiscaux de la rubrique Fiscalité sont-ils transmis à la DGII ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Oui",
       "Non : il faut d'abord le rouvrir avec un motif",
       "Oui, en brouillon"
      ],
      "explication": "Un mois clôturé n'accepte aucune écriture.",
      "id": "cloture",
      "question": "Un mois clôturé peut-il recevoir une écriture ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Elle absorbe l'écart",
       "Elle refuse : un écart n'est jamais absorbé",
       "Elle crée une écriture d'écart"
      ],
      "explication": "Le rapprochement exige une somme exacte et ne touche à aucune écriture.",
      "id": "ecart",
      "question": "Au rapprochement, la somme ne correspond pas à un centime près. Que fait la base ?"
     }
    ],
    "scenario": {
     "texte": "Un paiement en gourdes de la semaine dernière est resté en brouillon dans la comptabilité, et une écriture publiée porte un mauvais compte. Le comptable demande aussi si les rapports fiscaux ont été envoyés à la DGII. Dites ce que vous faites et ce que vous répondez.",
     "titre": "Le taux manquant"
    }
   },
   "langue": "fr",
   "onglet": "comptabilite",
   "permission": "accounting.view",
   "resume": "La partie double en pesos, les rubriques, les écritures (brouillon, publiée, extournée), les taux vérifiés, les dépenses, les périodes, le rapprochement bancaire et la fiscalité préparée pour le comptable.",
   "seuil": 80,
   "source": "admin.html (vue « comptabilite ») ; compta.js ; supabase-compta*.sql ; docs/accounting-center/OPERATIONS_GUIDE.md ; CLAUDE.md (Le centre comptable)",
   "titre": "Comprendre et utiliser la comptabilité"
  },
  {
   "code": "connaissances.gouverner",
   "contenu": {
    "etapes": [
     {
      "pourquoi": "La liste montre les fiches en attente et la santé de la base de connaissances.",
      "texte": "Ouvrez « Fiches de l'assistant » et cliquez sur « Actualiser »."
     },
     {
      "pourquoi": "Elle sera répétée telle quelle aux clients ou à l'équipe : une erreur deviendrait une réponse fausse.",
      "texte": "Cliquez sur une fiche en attente et lisez-la en entier, avec sa source."
     },
     {
      "pourquoi": "La base exige ces éléments et les garde au journal.",
      "texte": "Pour une fiche juste, écrivez le motif (et la référence de décision si elle porte un prix ou une règle) et cliquez sur « Approuver »."
     },
     {
      "pourquoi": "La nouvelle version devra être approuvée par une autre personne habilitée.",
      "texte": "Pour une fiche fausse, cliquez sur « Refuser » avec un motif, ou sur « Modifier » pour écrire une nouvelle version."
     },
     {
      "pourquoi": "Les modules arrivent en brouillon : rien n'est servi à l'équipe avant votre décision.",
      "texte": "En bas de l'onglet, cliquez sur « Importer les modules » et confirmez avec le motif."
     },
     {
      "pourquoi": "Les employés apprendront exactement ce texte : vérifiez qu'il correspond à vos pratiques.",
      "texte": "Ouvrez chaque module en attente et lisez leçons, étapes, cas pratique et questions avec leurs bonnes réponses."
     },
     {
      "pourquoi": "Approuvé, il apparaît aussitôt dans l'assistant pour les rôles concernés.",
      "texte": "Approuvez ou refusez chaque module avec un motif d'au moins 5 caractères."
     }
    ],
    "lecons": [
     {
      "texte": "Les fiches disent ce que l'assistant a le droit de dire aux clients et à l'équipe. Une fiche n'est servie qu'une fois approuvée ici, et elle est répétée telle quelle : lisez-la en entier avant de l'approuver. La liste montre la fiche, pour qui elle est, sa classe, sa langue, sa date de soumission et son état. Il faut la permission de gérer les réglages (administration).",
      "titre": "Ce que contient cet onglet"
     },
     {
      "texte": "Cliquez sur la fiche : la fenêtre montre son texte, sa source et les contrôles automatiques. « Approuver » ou « Refuser » demandent un motif. Une fiche qui porte un prix ou une règle de l'entreprise demande aussi la référence de la décision écrite, par exemple « Decision proprietaire 26/12/2026 », sans accents ni guillemets. Une fiche sensible ne peut être approuvée que par un titulaire propriétaire.",
      "titre": "Approuver ou refuser une fiche"
     },
     {
      "texte": "« Modifier » ne change pas la fiche approuvée : il écrit une nouvelle version, qui passe les contrôles automatiques puis attend d'être approuvée par une autre personne habilitée. La base ne laisse jamais l'auteur d'une version l'approuver lui-même, sauf le titulaire propriétaire. Gardez tels quels les repères entre doubles accolades : l'assistant les remplace par la valeur du jour. N'écrivez jamais d'adresse e-mail, de numéro de téléphone ni de code client dans une fiche.",
      "titre": "Modifier, c'est écrire une nouvelle version"
     },
     {
      "texte": "En bas de l'onglet, « Modules de formation » montre combien de modules sont servis à l'équipe et combien attendent une décision. « Importer les modules » lit les modules publiés avec le site et les transmet à la base : ils arrivent en brouillon, avec un motif d'import. Rien n'est montré à l'équipe avant votre approbation.",
      "titre": "Les modules de formation"
     },
     {
      "texte": "Cliquez sur un module en attente : la fenêtre montre le résumé, toutes les leçons, les étapes guidées avec leur pourquoi, le cas pratique et chaque question avec sa bonne réponse et son explication, puis la source. « Approuver » le rend visible dans Apprendre, Guider et S'entraîner pour les rôles concernés ; « Refuser » le retire. Les deux demandent un motif d'au moins 5 caractères, gardé au journal.",
      "titre": "Relire et approuver un module"
     }
    ],
    "questions": [
     {
      "bonne": 1,
      "choix": [
       "Oui",
       "Non : seulement une fois approuvée",
       "Oui, aux employés"
      ],
      "explication": "Une fiche n'est servie qu'une fois approuvée dans cet onglet.",
      "id": "servie",
      "question": "Une fiche en attente est-elle servie par l'assistant ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Rien",
       "La référence de la décision écrite",
       "Le mot de passe du propriétaire"
      ],
      "explication": "Une fiche qui porte un prix ou une règle demande la référence de la décision, sans accents ni guillemets.",
      "id": "reference",
      "question": "Une fiche porte un prix. Que demande son approbation, en plus du motif ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Oui",
       "Non, sauf le titulaire propriétaire",
       "Oui, avec un motif"
      ],
      "explication": "La base refuse l'auto-approbation ; seul le titulaire propriétaire en est dispensé.",
      "id": "auteur",
      "question": "L'auteur d'une nouvelle version peut-il l'approuver lui-même ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Oui, aussitôt",
       "Non : ils sont en brouillon jusqu'à leur approbation",
       "Oui, pour les gérants"
      ],
      "explication": "Importés, les modules sont des brouillons ; rien n'est servi avant l'approbation.",
      "id": "import",
      "question": "Après « Importer les modules », les modules sont-ils visibles par l'équipe ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Oui",
       "Non : ni e-mail, ni téléphone, ni code client",
       "Oui, s'il est d'accord"
      ],
      "explication": "Une fiche est répétée à d'autres personnes : aucune donnée personnelle n'y a sa place.",
      "id": "donnees",
      "question": "Peut-on écrire un numéro de téléphone de client dans une fiche ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Les remplacer par la valeur",
       "Les garder tels quels : l'assistant met la valeur du jour",
       "Les supprimer"
      ],
      "explication": "Les repères sont remplacés par la valeur en vigueur au moment de la réponse.",
      "id": "accolades",
      "question": "Que faire des repères entre doubles accolades dans une fiche ?"
     }
    ],
    "scenario": {
     "texte": "Une fiche sur le prix du transport est en attente, rédigée par un collègue. Un module de formation mentionne une étape que vous ne faites plus au comptoir. Dites ce que vous faites pour chacun.",
     "titre": "La nouvelle grille de prix"
    }
   },
   "langue": "fr",
   "onglet": "connaissances",
   "permission": "settings.manage",
   "resume": "Relire une fiche en entier, l'approuver ou la refuser avec un motif et une référence, écrire une nouvelle version, et importer puis approuver les modules de formation de l'équipe.",
   "seuil": 80,
   "source": "admin.html (vue « connaissances », fenêtres connaissance, formation-import, formation-module) ; connaissances.js ; formation-modules.js ; goship-ai-connaissances.sql, goship-ai-formation.sql",
   "titre": "Approuver les fiches de l'assistant et les modules de formation"
  },
  {
   "code": "equipe.gerer",
   "contenu": {
    "etapes": [
     {
      "pourquoi": "Vous savez qui a accès au tableau de bord, et avec quels droits.",
      "texte": "Ouvrez « Équipe » et lisez la liste des membres et leur rôle."
     },
     {
      "pourquoi": "Le tableau montre exactement les permissions de chaque rôle, telles que la base les applique.",
      "texte": "Consultez « Ce que chaque rôle peut faire » avant de choisir un rôle."
     },
     {
      "pourquoi": "Le rôle se donne à un compte qui existe déjà.",
      "texte": "Demandez à la nouvelle personne de créer son compte sur le site."
     },
     {
      "pourquoi": "Le changement est journalisé avec l'ancien et le nouveau rôle.",
      "texte": "Saisissez son e-mail, choisissez le rôle et cliquez sur « Donner ce rôle » (administration)."
     },
     {
      "pourquoi": "Elle garde son compte client mais perd tout accès au tableau de bord.",
      "texte": "Au départ d'une personne, donnez-lui le rôle « Client »."
     },
     {
      "pourquoi": "Les nouveaux colis prennent ce tarif ; les colis déjà enregistrés gardent leur prix.",
      "texte": "Pour une promotion, cliquez sur « Allumer ou changer la promotion », saisissez le tarif, le dernier jour et le motif, puis « Allumer la promotion »."
     },
     {
      "pourquoi": "Sans date de fin, la promotion reste allumée jusqu'à ce qu'on l'éteigne.",
      "texte": "À la fin de la promotion, cliquez sur « Éteindre la promotion »."
     }
    ],
    "lecons": [
     {
      "texte": "Chaque compte a un seul rôle : employé, gérant ou administrateur (le rôle client retire l'accès au tableau de bord). Chaque rôle a une liste de permissions, montrée dans le tableau « Ce que chaque rôle peut faire ». La base vérifie ces permissions à chaque action : un bouton masqué n'est qu'un confort. Par exemple, un employé enregistre et scanne des colis mais n'encaisse pas ; un gérant encaisse et facture ; l'administration a tous les droits, dont la gestion des rôles et des réglages.",
      "titre": "Rôles et permissions"
     },
     {
      "texte": "La personne crée d'abord son compte sur le site (« Créer un compte »). Puis l'administration (permission de gérer les rôles) saisit son e-mail, choisit le rôle et clique sur « Donner ce rôle ». Chaque changement est noté au journal : qui, quand, ancien et nouveau rôle. On ne peut pas changer son propre rôle. Pour retirer l'accès d'une personne qui quitte l'entreprise, donnez-lui le rôle « Client ».",
      "titre": "Donner un rôle"
     },
     {
      "texte": "L'administration (permission de gérer les réglages) peut allumer une promotion : « Allumer ou changer la promotion », tarif de la promotion par livre, dernier jour (facultatif, inclus, heure de Santo Domingo ; vide = jusqu'à ce qu'on l'éteigne) et motif. Tant qu'elle est allumée, chaque nouveau colis prend ce tarif ; les colis déjà enregistrés gardent leur prix. « Éteindre la promotion » revient au tarif normal.",
      "titre": "La promotion sur le transport"
     },
     {
      "texte": "L'administration peut rendre la double authentification obligatoire pour toute l'équipe (bouton de la ligne « Double authentification obligatoire »). Ce réglage est journalisé et demande d'être soi-même connecté avec le code. Ensuite, chaque membre de l'équipe doit inscrire son téléphone et taper le code à chaque connexion. Les badges de la liste montrent qui a inscrit un appareil.",
      "titre": "La double authentification obligatoire"
     },
     {
      "texte": "Donnez à chacun le rôle le plus bas qui lui suffit. Ne créez jamais de compte partagé. Retirez l'accès le jour du départ d'une personne. Un rôle ne se change que par cet onglet : aucun autre chemin ne le permet, même depuis la base.",
      "titre": "Bonnes pratiques"
     }
    ],
    "questions": [
     {
      "bonne": 1,
      "choix": [
       "Rien",
       "Créer son compte sur le site",
       "Envoyer son mot de passe"
      ],
      "explication": "Le rôle se donne à un compte existant ; on ne demande jamais un mot de passe.",
      "id": "nouveau",
      "question": "Que doit faire une nouvelle personne avant qu'on lui donne un rôle ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Oui",
       "Non",
       "Oui, si on est gérant"
      ],
      "explication": "La base refuse qu'une personne change son propre rôle.",
      "id": "propre",
      "question": "Peut-on changer son propre rôle ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Supprimer ses colis",
       "Lui donner le rôle « Client »",
       "Changer son e-mail"
      ],
      "explication": "Le rôle client retire l'accès au tableau de bord.",
      "id": "depart",
      "question": "Comment retirer l'accès d'une personne qui part ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Oui",
       "Non : ils gardent leur prix",
       "Oui, s'ils ne sont pas payés"
      ],
      "explication": "Seuls les nouveaux colis prennent le tarif de la promotion.",
      "id": "promo_anciens",
      "question": "Une promotion est allumée. Les colis déjà enregistrés changent-ils de prix ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Non",
       "Oui : qui, quand, ancien et nouveau rôle",
       "Seulement pour l'administration"
      ],
      "explication": "Chaque changement de rôle est noté au journal.",
      "id": "journal",
      "question": "Un changement de rôle est-il journalisé ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Oui",
       "Non : c'est la base qui vérifie les permissions",
       "Oui, avec la double authentification"
      ],
      "explication": "Le masquage n'est qu'un confort ; la base refuse d'elle-même.",
      "id": "masque",
      "question": "Cacher un onglet à un employé suffit-il à le protéger ?"
     }
    ],
    "scenario": {
     "texte": "Un employé quitte l'entreprise ce soir, une nouvelle gérante commence demain, et le propriétaire veut une promotion jusqu'à la fin du mois. Dites ce que vous faites, dans l'ordre.",
     "titre": "Le départ d'un employé"
    }
   },
   "langue": "fr",
   "onglet": "equipe",
   "permission": "users.view",
   "resume": "Les trois rôles et leurs permissions, comment donner un rôle, allumer ou éteindre la promotion sur le transport, et rendre la double authentification obligatoire.",
   "seuil": 80,
   "source": "admin.html (vue « equipe », fenêtres promotion et double-auth) ; admin.js ; supabase.sql (permissions_du_role, changer_role) ; supabase-compta-tarifs.sql ; supabase-double-auth.sql",
   "titre": "L'équipe, les rôles, la promotion et la double authentification"
  },
  {
   "code": "factures.corriger",
   "contenu": {
    "etapes": [
     {
      "pourquoi": "La fenêtre montre ce qui peut encore changer pour cette facture, selon votre rôle.",
      "texte": "Ouvrez la fiche de la facture à corriger, puis « Détails »."
     },
     {
      "pourquoi": "Sans motif, la base refuse de changer un montant ; la facture sera marquée « rectifiée ».",
      "texte": "Changez l'échéance, la note ou le lien ; pour corriger un montant, écrivez le motif (au moins 5 caractères)."
     },
     {
      "pourquoi": "Si la base refuse (total sous le payé, facture annulée…), sa phrase dit pourquoi.",
      "texte": "Cliquez sur « Enregistrer » et lisez le message de la base."
     },
     {
      "pourquoi": "La base n'applique jamais le frais deux fois et met le total à jour elle-même.",
      "texte": "Pour le frais de service, utilisez « Ajouter » ou « Retirer le frais de service »."
     },
     {
      "pourquoi": "Le paiement reste visible, barré ; le reste à payer remonte.",
      "texte": "Pour une erreur de paiement, ouvrez « Détails » : dans la section Paiements, cliquez sur « Annuler » à côté du paiement faux et écrivez le motif."
     },
     {
      "pourquoi": "Les deux lignes expliquent l'histoire de la facture à qui la relira.",
      "texte": "Saisissez ensuite le bon paiement avec « Encaisser »."
     },
     {
      "pourquoi": "La facture garde son numéro, porte « Annulée », et ses colis peuvent être refacturés.",
      "texte": "Pour annuler une facture sans paiement, cliquez sur « Annuler », écrivez le motif et confirmez."
     },
     {
      "pourquoi": "Le contrôle ne corrige rien : il montre ce qu'une personne doit vérifier.",
      "texte": "Chaque semaine, cliquez sur « Contrôler » et traitez chaque anomalie par le bon chemin."
     }
    ],
    "lecons": [
     {
      "texte": "Une facture déjà donnée au client ne se supprime jamais et ne se recalcule pas à l'affichage. Chaque correction passe par une fonction de la base, avec un motif gardé au journal, et chaque geste reste visible. Le rapport de contrôle signale ce qui paraît incohérent, mais ne corrige rien.",
      "titre": "Une facture remise ne se réécrit pas"
     },
     {
      "texte": "Depuis la fiche, « Détails » ouvre la facture : on peut changer l'échéance, la note, le lien de paiement et, pour une facture libre, le montant. Corriger un montant exige un motif d'au moins 5 caractères (par exemple « remise accordée au client ») ; la facture est alors marquée « rectifiée » et l'imprime. Les paiements ne sont jamais touchés, et le total ne descend jamais sous ce qui a déjà été payé.",
      "titre": "Modifier une facture émise"
     },
     {
      "texte": "« Ajouter le frais de service » et « Retirer le frais de service » (permission de modifier les factures) changent la facture par la base. Le frais n'est jamais appliqué deux fois : s'il y est déjà, l'écran dit « déjà inclus ». Le plus simple reste de répondre à la question Oui / Non au moment d'encaisser.",
      "titre": "Ajouter ou retirer le frais de service"
     },
     {
      "texte": "La balance (montant dû en plus) se change avec un motif d'au moins 5 caractères, gardé au journal. Elle ne descend jamais sous ce qui est déjà payé.",
      "titre": "Changer la balance"
     },
     {
      "texte": "« Annuler » (permission d'annuler les factures) demande un motif. La facture n'est pas supprimée : elle garde son numéro, reste consultable et porte « Annulée ». Ses colis pourront être facturés à nouveau. Une facture qui a reçu de l'argent ne s'annule pas : il faut d'abord annuler son paiement.",
      "titre": "Annuler une facture"
     },
     {
      "texte": "Un paiement enregistré ne se modifie jamais. En cas d'erreur (mauvais montant, mauvaise facture), on l'annule avec son motif (permission d'annuler les paiements) : il reste visible, barré, avec ce motif, et le reste à payer remonte d'autant. Puis on saisit le bon paiement. Les deux restent visibles : c'est voulu, la trace explique ce qui s'est passé.",
      "titre": "Annuler un paiement"
     },
     {
      "texte": "« Contrôler » (avec le droit de voir les rapports) ouvre la liste des anomalies : ce qui paraît incohérent dans la facturation. Pour chaque point, la correction se fait par le bon chemin : annuler et refacturer, annuler un paiement, ajouter ou retirer le frais. Chaque geste reste au journal.",
      "titre": "Le contrôle de la facturation"
     }
    ],
    "questions": [
     {
      "bonne": 1,
      "choix": [
       "Oui",
       "Non : on l'annule avec un motif, elle garde son numéro",
       "Oui, si elle n'est pas payée"
      ],
      "explication": "Une facture ne se supprime pas ; annulée, elle reste consultable avec son numéro.",
      "id": "supprimer",
      "question": "Peut-on supprimer une facture remise au client ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Le modifier",
       "L'annuler avec un motif, puis saisir le bon",
       "Supprimer la facture"
      ],
      "explication": "Un paiement ne se modifie jamais : il s'annule, reste visible barré, et l'on saisit le bon.",
      "id": "paiement_faux",
      "question": "Un paiement a été saisi avec un mauvais montant. Que faire ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Oui",
       "Non : il faut d'abord annuler son paiement",
       "Oui, avec un motif plus long"
      ],
      "explication": "L'annulation est refusée tant que la facture a reçu de l'argent.",
      "id": "annuler_payee",
      "question": "Peut-on annuler une facture qui a reçu de l'argent ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Rien",
       "La facture est marquée « rectifiée », motif au journal",
       "Une nouvelle facture"
      ],
      "explication": "La correction d'un montant date la facture, qui s'imprime « rectifiée ».",
      "id": "rectifiee",
      "question": "Vous corrigez le montant d'une facture libre. Que voit-on ensuite ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Oui",
       "Non, jamais",
       "Oui, avec l'accord du gérant"
      ],
      "explication": "La base refuse un total inférieur au payé ; les paiements ne sont jamais touchés.",
      "id": "sous_paye",
      "question": "Le total corrigé peut-il descendre sous ce qui est déjà payé ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Oui, automatiquement",
       "Non : il les signale, une personne corrige par le bon chemin",
       "Oui, après validation"
      ],
      "explication": "Il signale seulement ; chaque correction est un geste motivé, noté au journal.",
      "id": "controle",
      "question": "Le contrôle de la facturation corrige-t-il les anomalies ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Oui",
       "Non : s'il y est déjà, l'écran dit « déjà inclus »",
       "Oui, s'il y a deux colis"
      ],
      "explication": "Le frais ne s'applique jamais deux fois à une même facture.",
      "id": "frais_deux",
      "question": "Le frais de service peut-il être ajouté deux fois à la même facture ?"
     }
    ],
    "scenario": {
     "texte": "Un collègue a enregistré deux fois le même paiement en espèces sur une facture, et une autre facture a été créée pour le mauvais client. Le client demande aussi une remise sur une facture libre. Dites ce que vous faites pour chaque cas.",
     "titre": "Le paiement saisi deux fois"
    }
   },
   "langue": "fr",
   "onglet": "factures",
   "permission": "invoices.edit",
   "resume": "Modifier une facture émise avec un motif, ajouter ou retirer le frais de service, changer la balance, annuler une facture ou un paiement, et lire le contrôle de la facturation.",
   "seuil": 80,
   "source": "admin.html (fenêtres facture, motif, controle) ; admin.js (demanderAnnulationFacture, demanderAnnulationPaiement) ; supabase-corrections.sql, -finances.sql, -frais-service.sql",
   "titre": "Corriger, annuler et contrôler les factures"
  },
  {
   "code": "factures.creer",
   "contenu": {
    "etapes": [
     {
      "pourquoi": "La liste s'ouvre sur les factures à payer, la question la plus fréquente au comptoir.",
      "texte": "Ouvrez l'onglet « Factures » et choisissez le filtre (à payer, en retard…)."
     },
     {
      "pourquoi": "Les montants de la fiche sont ceux qui s'impriment : écran et papier disent la même chose.",
      "texte": "Cliquez sur une facture pour ouvrir sa fiche et lire ses lignes, ses paiements et son reste."
     },
     {
      "pourquoi": "La fenêtre ne montre que ce qu'il faut pour une facture d'un seul client.",
      "texte": "Pour une nouvelle facture, cliquez sur « Nouvelle facture »."
     },
     {
      "pourquoi": "Seuls ses colis sans facture active apparaissent : impossible de mélanger deux clients ou de facturer deux fois.",
      "texte": "Saisissez le code client, puis cochez les colis à facturer."
     },
     {
      "pourquoi": "Le montant vient des colis cochés ; l'échéance décide quand la facture passe « en retard ».",
      "texte": "Vérifiez le montant et le récapitulatif ; indiquez l'échéance."
     },
     {
      "pourquoi": "Le motif est obligatoire et reste au journal : il explique ce montant ajouté.",
      "texte": "Si le client doit un ancien solde, inscrivez la balance et son motif."
     },
     {
      "pourquoi": "La facture reste en dollars ; la devise sert à dire au client combien payer dans sa monnaie.",
      "texte": "Choisissez la devise du client (USD, HTG ou DOP) ; ne saisissez un taux à la main que sur instruction."
     },
     {
      "pourquoi": "La base crée la facture, son numéro et son lien ; la page ne calcule rien.",
      "texte": "Laissez le lien de paiement vide pour un lien PayPal automatique, puis cliquez sur « Enregistrer »."
     },
     {
      "pourquoi": "Le message WhatsApp part de votre téléphone : vérifiez le montant et le lien avant d'envoyer.",
      "texte": "Pour l'envoyer, cliquez sur « Imprimer » ou « WhatsApp » depuis la fiche, et relisez le message."
     }
    ],
    "lecons": [
     {
      "texte": "Quand un colis est enregistré, la base crée sa facture elle-même, sans frais de service. « Nouvelle facture » sert donc à facturer des colis qui n'ont pas de facture active (par exemple après une annulation), ou à créer une facture libre. Un colis déjà sur une facture active est refusé : on ne facture jamais deux fois le même colis.",
      "titre": "La facture naît avec le colis"
     },
     {
      "texte": "La base stocke trois statuts (à payer, payée, annulée) et en déduit deux autres : « payée en partie » (un acompte reçu) et « en retard » (échéance passée avec un reste à payer). Le payé, le reste et l'état sont calculés par la base. Le grand total est arrêté à la création ; il ne change que par une correction motivée.",
      "titre": "Les états d'une facture"
     },
     {
      "texte": "Le filtre propose : à payer, payées en partie, en retard, toutes, payées, annulées ; « Afficher plus de factures » charge la suite. Avec le droit de voir les rapports, trois chiffres en haut : à encaisser, en retard, encaissé ce mois-ci. Un clic sur une ligne ouvre la fiche : lignes, paiements et montants, tous lus par la même règle que la facture imprimée. Les boutons de la fiche : « Encaisser », « Imprimer », « Détails », « WhatsApp », « Sortir des colis », « Annuler », selon l'état et votre rôle.",
      "titre": "La liste et la fiche"
     },
     {
      "texte": "Pour une facture avec un reste à payer et un client qui a un téléphone, « WhatsApp » ouvre WhatsApp avec un message déjà écrit dans la langue du client : son prénom, le numéro de facture, le montant à payer (et son équivalent dans sa devise) et le lien de paiement s'il existe. C'est vous qui envoyez le message depuis WhatsApp : relisez-le avant d'appuyer sur Envoyer.",
      "titre": "Le bouton WhatsApp"
     },
     {
      "texte": "Saisissez le code client : seuls les colis de ce client apparaissent, car une facture ne mélange jamais deux clients. Cochez les colis à facturer ; le montant est calculé à partir des colis cochés, sans frais de service (ils s'ajoutent au regroupement ou à l'encaissement). Indiquez l'échéance (« À payer avant le ») et, si besoin, une note pour le client. Le récapitulatif montre total colis, frais de service, balance ajoutée, grand total, déjà payé et reste à payer.",
      "titre": "Créer une facture"
     },
     {
      "texte": "La balance est un montant que le client doit en plus (par exemple un ancien solde). Elle s'ajoute au total de la facture. Son motif est obligatoire dès qu'elle est inscrite ou changée, et il est gardé au journal. La balance ne descend jamais sous ce qui a déjà été payé.",
      "titre": "La balance"
     },
     {
      "texte": "La facture reste toujours en dollars. Si le client paie en gourdes (HTG) ou en pesos dominicains (DOP), choisissez sa devise : la facture montre aussi le montant dans cette devise. Le taux vient du taux vérifié de la comptabilité ; « Saisir le taux à la main » permet un autre taux, que la base refuse s'il est trop éloigné du taux vérifié. Ce taux n'entre dans aucune écriture : il sert seulement à dire combien payer.",
      "titre": "La devise de paiement"
     },
     {
      "texte": "Laissé vide, un lien PayPal est créé avec le montant : le client paie par carte Visa ou Mastercard. Vous pouvez aussi coller un lien Azul. Ne collez jamais un lien que vous ne connaissez pas.",
      "titre": "Le lien de paiement"
     }
    ],
    "questions": [
     {
      "bonne": 1,
      "choix": [
       "Oui, toujours",
       "Non : il s'ajoute au regroupement ou à l'encaissement",
       "Seulement pour un client nouveau"
      ],
      "explication": "Sans demande expresse, la facture n'a pas de frais de service ; ils s'appliquent plus tard, une seule fois.",
      "id": "frais_creation",
      "question": "La facture créée par « Nouvelle facture » inclut-elle le frais de service ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Oui",
       "Non : une facture ne concerne qu'un client",
       "Oui, s'ils sont de la même famille"
      ],
      "explication": "Seuls les colis du client saisi apparaissent : une facture ne mélange jamais deux clients.",
      "id": "deux_clients",
      "question": "Peut-on mettre sur la même facture les colis de deux clients ?"
     },
     {
      "bonne": 1,
      "choix": [
       "En DOP",
       "En dollars, avec l'équivalent en DOP affiché",
       "En HTG"
      ],
      "explication": "La facture reste en USD ; la devise de paiement ne fait qu'ajouter le montant équivalent.",
      "id": "devise",
      "question": "Le client paie en DOP. En quelle devise reste la facture ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Rien de plus",
       "Un motif, gardé au journal",
       "L'accord de la comptabilité"
      ],
      "explication": "Le motif est obligatoire dès que la balance est inscrite ou changée.",
      "id": "balance_motif",
      "question": "Inscrire une balance demande quoi ?"
     },
     {
      "bonne": 1,
      "choix": [
       "L'employé",
       "La base, d'après l'échéance et le reste à payer",
       "Le client"
      ],
      "explication": "« En retard » est un état déduit par la base : échéance passée et reste à payer.",
      "id": "retard",
      "question": "Qui décide qu'une facture est « en retard » ?"
     },
     {
      "bonne": 1,
      "choix": [
       "La base, automatiquement",
       "Vous, depuis WhatsApp, après l'avoir relu",
       "Le client"
      ],
      "explication": "Le bouton prépare le message dans la langue du client ; l'envoi se fait depuis votre WhatsApp.",
      "id": "whatsapp",
      "question": "Qui envoie le message WhatsApp de la facture ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Oui",
       "Non : la base refuse un colis déjà sur une facture active",
       "Oui, avec un motif"
      ],
      "explication": "On ne facture jamais deux fois le même colis ; il faut d'abord sortir le colis ou annuler l'ancienne facture.",
      "id": "double",
      "question": "Un colis est déjà sur une facture active. Peut-on le refacturer ?"
     }
    ],
    "scenario": {
     "texte": "Un client a deux colis sans facture et un ancien solde à régler. Il paiera en gourdes et voudrait recevoir sa facture sur WhatsApp. Décrivez comment vous préparez sa facture et ce que vous vérifiez avant de l'envoyer.",
     "titre": "Le client qui paie en gourdes"
    }
   },
   "langue": "fr",
   "onglet": "factures",
   "permission": "invoices.create",
   "resume": "Les états d'une facture, la liste et ses filtres, la fiche, l'envoi par WhatsApp, et la création d'une facture : colis à facturer, échéance, balance, devise de paiement et lien de paiement.",
   "seuil": 80,
   "source": "admin.html (vue « factures », fenêtre « facture ») ; admin.js (actionsFacture, blocDevise) ; supabase-services.sql, -frais-service.sql, -balance-devise.sql ; CLAUDE.md (Facturation)",
   "titre": "Lire la liste des factures et créer une facture"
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
   "code": "factures.regrouper",
   "contenu": {
    "etapes": [
     {
      "pourquoi": "La fenêtre ne propose que les factures de ce client qui peuvent se regrouper.",
      "texte": "Ouvrez une facture à payer du client et cliquez sur « Regrouper avec d'autres factures de ce client »."
     },
     {
      "pourquoi": "Seules les factures de colis sans aucun paiement apparaissent : une facture payée ne se regroupe pas.",
      "texte": "Cochez les factures à réunir."
     },
     {
      "pourquoi": "Un colis sans facture, ou sur une facture sans paiement, peut rejoindre le regroupement.",
      "texte": "Si un colis manque, cliquez sur « Ajouter un colis », cherchez-le et cliquez sur « Ajouter la sélection »."
     },
     {
      "pourquoi": "Le frais compte une seule fois pour toute la facture ; décoché, il pourra s'ajouter à l'encaissement.",
      "texte": "Laissez cochée « Appliquer le frais de service » sauf instruction contraire."
     },
     {
      "pourquoi": "C'est le montant que le client devra payer : relisez-le avant de confirmer.",
      "texte": "Vérifiez le récapitulatif : nombre de colis, sous-total, frais, nouvelle facture."
     },
     {
      "pourquoi": "La base crée la nouvelle facture et annule les anciennes, qui renvoient vers elle.",
      "texte": "Cliquez sur « Regrouper »."
     },
     {
      "pourquoi": "Les colis cochés partent sur leur propre facture ; les autres restent ensemble.",
      "texte": "Pour l'inverse, ouvrez la facture regroupée, cliquez sur « Sortir des colis » et cochez les colis qui sortent."
     },
     {
      "pourquoi": "« Sortir et encaisser » ouvre directement le paiement de la facture des colis sortis.",
      "texte": "Lisez l'aperçu, puis cliquez sur « Sortir du regroupement », ou « Sortir et encaisser » si le client paie tout de suite."
     }
    ],
    "lecons": [
     {
      "texte": "Un client qui a plusieurs colis a plusieurs factures (une par colis enregistré). Les regrouper donne une seule facture, plus simple à payer, et le frais de service n'y compte qu'une fois. Il faut la permission de créer et d'annuler des factures.",
      "titre": "Pourquoi regrouper"
     },
     {
      "texte": "Les factures cochées, et les colis ajoutés, sont réunis sur une seule nouvelle facture. Les anciennes sont annulées et renvoient vers la nouvelle : rien n'est effacé. Chaque colis garde son prix. Seules les factures de colis sans aucun paiement se regroupent, et toujours d'un seul client.",
      "titre": "Ce que fait le regroupement"
     },
     {
      "texte": "La case « Appliquer le frais de service à la nouvelle facture » est cochée d'office : le frais s'ajoute une fois pour toute la facture, sur une ligne à part. Sans elle, il pourra s'ajouter à l'encaissement. Il ne s'applique jamais deux fois : s'il est déjà inclus, la base ne l'ajoute pas.",
      "titre": "Le frais de service, une seule fois"
     },
     {
      "texte": "« Ajouter un colis » montre les colis du client qui peuvent rejoindre la facture : sans facture, ou sur une facture à payer sans aucun paiement (celle-ci entre alors avec eux). Dans la fenêtre, « Encaisser » enregistre le paiement d'une facture : payée, elle quitte la liste. « Retirer » l'enlève de la liste sans rien changer à la facture ; « Tout remettre » la remet. Le récapitulatif montre le nombre de colis, le sous-total, le frais (une fois) et la nouvelle facture.",
      "titre": "Ajouter un colis, encaisser, retirer"
     },
     {
      "texte": "Le chemin inverse : « Sortir des colis » (fiche de la facture) fait passer les colis cochés sur leur propre facture ; les autres restent ensemble sur une seconde facture. L'ancienne est annulée et renvoie vers la nouvelle. Le frais de service reste sur la facture qui garde le regroupement ; celle des colis sortis n'en a pas (il pourra s'ajouter à l'encaissement). Le lien de paiement n'est pas recopié : un nouveau est posé. Seule une facture de colis à payer, sans paiement, se découpe ainsi.",
      "titre": "Sortir des colis d'une facture"
     },
     {
      "texte": "« Sortir et encaisser » sort les colis puis ouvre aussitôt le paiement de la facture des colis sortis : pratique quand le client paie seulement les colis qu'il emporte. L'aperçu montre, avant de confirmer, la facture d'aujourd'hui, les colis qui sortent, ce qui reste et le total après la sortie.",
      "titre": "Sortir et encaisser"
     }
    ],
    "questions": [
     {
      "bonne": 1,
      "choix": [
       "Elles sont effacées",
       "Elles sont annulées et renvoient vers la nouvelle",
       "Elles restent à payer"
      ],
      "explication": "Rien n'est effacé : les anciennes sont annulées et désignent la nouvelle facture.",
      "id": "anciennes",
      "question": "Après le regroupement, que deviennent les anciennes factures ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Oui",
       "Non : seules les factures sans aucun paiement se regroupent",
       "Oui, si le paiement est petit"
      ],
      "explication": "Le regroupement ne touche que des factures de colis sans paiement.",
      "id": "payee",
      "question": "Une facture qui a reçu un paiement peut-elle être regroupée ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Une fois par colis",
       "Une seule fois, sur une ligne à part",
       "Jamais"
      ],
      "explication": "Le frais s'applique une fois pour toute la facture, jamais deux fois.",
      "id": "frais_une",
      "question": "Combien de fois le frais de service compte-t-il sur la facture regroupée ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Annule la facture",
       "Enlève la facture de la liste sans rien changer à la facture",
       "Supprime le colis"
      ],
      "explication": "« Retirer » ne touche qu'à la liste de la fenêtre ; rien n'est changé en base.",
      "id": "retirer",
      "question": "Dans la fenêtre de regroupement, « Retirer » fait quoi ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Sur la facture des colis sortis",
       "Sur la facture qui garde le regroupement",
       "Il disparaît"
      ],
      "explication": "La facture des colis sortis n'a pas de frais ; il pourra s'y ajouter à l'encaissement.",
      "id": "sortie_frais",
      "question": "Vous sortez des colis d'un regroupement. Où reste le frais de service ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Oui, il est recalculé",
       "Non : chaque colis garde son prix",
       "Oui, une remise s'applique"
      ],
      "explication": "Le prix est stocké sur le colis ; le regroupement ne le recalcule jamais.",
      "id": "prix",
      "question": "Le regroupement change-t-il le prix d'un colis ?"
     }
    ],
    "scenario": {
     "texte": "Une cliente a trois factures de colis non payées. Elle veut tout payer en une fois avec un seul frais de service. La semaine suivante, elle ne peut emporter que deux colis sur trois et ne veut payer que ceux-là. Décrivez les deux opérations.",
     "titre": "Trois colis, un seul paiement"
    }
   },
   "langue": "fr",
   "onglet": "factures",
   "permission": "invoices.create",
   "resume": "Réunir sur une seule facture les colis d'un client, appliquer le frais de service une seule fois, ajouter un colis, et le chemin inverse : sortir des colis d'un regroupement.",
   "seuil": 80,
   "source": "admin.html (fenêtres regroupement, ajout-colis, sortie) ; admin.js (ouvrirSortie) ; supabase-regroupement.sql, -frais-service.sql ; CLAUDE.md (Facturation)",
   "titre": "Regrouper des factures et sortir des colis d'une facture"
  },
  {
   "code": "prealertes.gerer",
   "contenu": {
    "etapes": [
     {
      "pourquoi": "Ce sont les achats annoncés dont le colis n'est pas encore enregistré.",
      "texte": "Ouvrez l'onglet « Pré-alertes » ; la liste montre les pré-alertes en attente."
     },
     {
      "pourquoi": "Le numéro de suivi est le plus sûr : c'est lui qui relie la pré-alerte au colis.",
      "texte": "Cherchez par numéro de suivi, magasin, contenu ou client."
     },
     {
      "pourquoi": "Le formulaire s'ouvre rempli ; l'enregistrement fait passer la pré-alerte à « Reçue ».",
      "texte": "Quand le carton est là, cliquez sur « Enregistrer le colis » sur la ligne."
     },
     {
      "pourquoi": "Les contrôles de la base sont les mêmes que pour le client : une valeur invalide est refusée.",
      "texte": "Pour corriger une annonce en attente, ouvrez sa modification et changez le champ faux."
     },
     {
      "pourquoi": "Le motif reste au journal ; le client voit la pré-alerte modifiée.",
      "texte": "Écrivez le motif, puis « Enregistrer »."
     },
     {
      "pourquoi": "La pré-alerte disparaît pour le client ; le journal en garde la copie complète.",
      "texte": "Pour un doublon, choisissez la suppression, écrivez le motif obligatoire et confirmez."
     },
     {
      "pourquoi": "Une pré-alerte reçue prouve que le colis du client est arrivé et enregistré.",
      "texte": "Changez le filtre sur « Reçues » pour vérifier qu'un achat a bien été rapproché."
     }
    ],
    "lecons": [
     {
      "texte": "Le client annonce un achat depuis l'application ou son espace : magasin, contenu, mode, valeur, numéro de suivi du vendeur, numéro de commande et autres numéros de suivi. Ce n'est pas encore un colis : rien n'est reçu, aucun statut n'existe. L'onglet Pré-alertes liste ces annonces ; il ne fait que les lire, sauf la modification et la suppression.",
      "titre": "Une pré-alerte, c'est une annonce"
     },
     {
      "texte": "La liste s'ouvre sur « En attente » ; les autres choix sont « Reçues », « Annulées » et « Toutes ». La recherche accepte le numéro de suivi, le magasin, le contenu ou le client. Le transporteur affiché (UPS, USPS, Amazon Logistics) n'apparaît que si la forme du numéro le prouve ; sinon, rien n'est deviné.",
      "titre": "Les filtres et la recherche"
     },
     {
      "texte": "Une pré-alerte passe toute seule à « Reçue » quand un colis est enregistré pour le même client avec le même numéro de suivi (ou l'un de ses autres numéros annoncés). Le bouton « Enregistrer le colis » de la ligne ouvre le formulaire du colis déjà rempli avec la pré-alerte. On ne marque jamais une pré-alerte « Reçue » à la main : c'est l'enregistrement du colis qui le fait.",
      "titre": "Le passage à « Reçue »"
     },
     {
      "texte": "Seule une pré-alerte en attente se modifie (permission de modifier les colis). La fenêtre « Modifier la pré-alerte » reprend magasin, mode, contenu, numéro de suivi, numéro de commande, valeur et autres numéros, avec les mêmes contrôles que lorsque le client l'a créée. Le motif est facultatif et gardé au journal. Le client voit la pré-alerte modifiée dans son espace et l'application ; un numéro de suivi changé est suivi à nouveau chez le transporteur.",
      "titre": "Modifier une pré-alerte"
     },
     {
      "texte": "La suppression demande la permission de supprimer et un motif obligatoire. Elle est refusée pour une pré-alerte déjà reçue. La pré-alerte disparaît de la liste, de l'espace du client et de l'application ; le journal d'audit en garde une copie complète avec le motif. Préférez modifier : une suppression se justifie pour un doublon ou une annonce faite par erreur.",
      "titre": "Supprimer une pré-alerte"
     }
    ],
    "questions": [
     {
      "bonne": 1,
      "choix": [
       "On la marque à la main",
       "Toute seule, quand un colis est enregistré pour ce client avec le même numéro",
       "Quand le transporteur dit « livré »"
      ],
      "explication": "C'est l'enregistrement du colis qui rapproche la pré-alerte ; « livré » par le transporteur n'est jamais « reçu ».",
      "id": "recue",
      "question": "Comment une pré-alerte passe-t-elle à « Reçue » ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Oui",
       "Non : seule une pré-alerte en attente se modifie",
       "Oui, avec un motif"
      ],
      "explication": "La modification ne vaut que pour une pré-alerte en attente.",
      "id": "modifier_recue",
      "question": "Peut-on modifier une pré-alerte déjà reçue ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Rien",
       "Un motif obligatoire, et elle est refusée si la pré-alerte est reçue",
       "L'accord du client par écrit"
      ],
      "explication": "Motif obligatoire, jamais une pré-alerte reçue ; le journal garde une copie complète.",
      "id": "motif_suppr",
      "question": "La suppression d'une pré-alerte demande quoi ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Rien",
       "Le nouveau numéro est suivi à nouveau",
       "La pré-alerte est supprimée"
      ],
      "explication": "Un numéro changé détache l'ancien suivi et en ouvre un nouveau si le suivi automatique est allumé.",
      "id": "numero_change",
      "question": "Vous corrigez le numéro de suivi d'une pré-alerte. Que se passe-t-il chez le transporteur ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Toujours, deviné",
       "Seulement si la forme du numéro le prouve",
       "Jamais"
      ],
      "explication": "UPS, USPS ou Amazon Logistics ne sont nommés que quand la forme et la clé de contrôle le prouvent.",
      "id": "transporteur",
      "question": "Le transporteur d'une pré-alerte est affiché quand ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Non",
       "Oui, dans son espace et dans l'application",
       "Seulement par e-mail"
      ],
      "explication": "La pré-alerte modifiée apparaît telle quelle chez le client.",
      "id": "client_voit",
      "question": "Le client voit-il votre modification ?"
     }
    ],
    "scenario": {
     "texte": "Une cliente a annoncé deux fois le même achat SHEIN, et une troisième annonce porte un numéro de suivi mal tapé. Un collègue veut marquer « Reçue » la pré-alerte d'un carton arrivé ce matin sans enregistrer le colis. Dites ce que vous faites.",
     "titre": "L'annonce en double"
    }
   },
   "langue": "fr",
   "onglet": "prealertes",
   "permission": "shipments.edit",
   "resume": "La liste des achats annoncés par les clients, ses filtres, le passage automatique à « Reçue », et comment modifier ou supprimer une pré-alerte en attente avec un motif.",
   "seuil": 80,
   "source": "admin.html (vue « prealertes », fenêtres prealerte-modifier et prealerte-supprimer) ; prealertes.js ; supabase-prealertes-equipe.sql ; transporteur.js",
   "titre": "Suivre, modifier et supprimer les pré-alertes"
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
  },
  {
   "code": "programmes.gerer",
   "contenu": {
    "etapes": [
     {
      "pourquoi": "Chaque rubrique montre l'état du programme et ses chiffres, lus dans la base.",
      "texte": "Ouvrez « Programmes » et choisissez la rubrique (Anniversaires, Offre de bienvenue, Parrainages, GOPOINTS, Avantages)."
     },
     {
      "pourquoi": "Un programme éteint ou en brouillon ne promet rien au client.",
      "texte": "Vérifiez l'état d'un programme : éteint, brouillon, publié, suspendu ou terminé."
     },
     {
      "pourquoi": "Le registre explique chaque point gagné, utilisé ou expiré.",
      "texte": "Pour un client qui demande ses points, lisez son solde et ses mouvements dans GOPOINTS."
     },
     {
      "pourquoi": "Les avantages sont enregistrés mais jamais appliqués automatiquement à la facture.",
      "texte": "Pour un avantage obtenu, appliquez-le vous-même sur la facture du client, selon la consigne de l'administration."
     },
     {
      "pourquoi": "Les cas douteux (même adresse, même téléphone, plafond) ne sont jamais récompensés sans examen.",
      "texte": "Dans Parrainages, examinez les cas signalés avant de décider."
     },
     {
      "pourquoi": "L'opération du client a continué ; seule la partie programme est à reprendre.",
      "texte": "Si la rubrique Avantages montre une erreur de programme, signalez-la à l'administration."
     }
    ],
    "lecons": [
     {
      "texte": "Anniversaires (avec le droit de voir les anniversaires), Offre de bienvenue, Parrainages, GOPOINTS et Avantages. Lire demande la permission de voir les programmes (administration et gérance) ; régler, publier ou suspendre demande celle de gérer les programmes (administration). Un employé ne voit ni les programmes ni les dates de naissance.",
      "titre": "Les cinq rubriques"
     },
     {
      "texte": "Chaque programme naît éteint ou en brouillon et ne promet rien au client tant qu'il n'est pas complet et publié. Aucune valeur commerciale n'est écrite dans le code : c'est l'équipe qui règle chaque programme. Un avantage « en attente » est dit en attente ; une opération annulée ou remboursée avant validation annule l'avantage. Ne promettez jamais à un client un avantage que l'écran ne montre pas comme obtenu.",
      "titre": "Rien n'est promis avant d'être acquis"
     },
     {
      "texte": "Un message par client et par année, le jour même (jour de l'entreprise), dans la langue du client, par l'application et, si configurés, le push et l'e-mail ; jamais par WhatsApp. Aucun cadeau n'est promis par le message de base : un avantage d'anniversaire n'est annoncé que s'il est configuré et allumé. Le client peut couper son message dans son compte. Les dates de naissance sont des données protégées : elles ne se donnent à personne.",
      "titre": "Les anniversaires"
     },
     {
      "texte": "L'offre de bienvenue (GOship APP Welcome) et le parrainage (GOship Refer) sont des campagnes : nom, dates, récompense, opération qualifiante, limites. Une campagne passe de brouillon à publiée, peut être suspendue, reprise ou terminée. Le parrainage écarte les cas douteux (même adresse ou même téléphone que le parrain, plafonds atteints) : ils apparaissent comme cas à examiner, et un parrainage peut être refusé avec un motif.",
      "titre": "Bienvenue et parrainage"
     },
     {
      "texte": "Le solde de points est un registre : chaque mouvement (gagné, utilisé, expiré, annulé) est une ligne qui ne se modifie jamais, et un solde n'est jamais négatif. Une erreur se corrige par « Corriger un solde » (permission d'ajuster les points), avec un motif : c'est une ligne de plus, pas une réécriture.",
      "titre": "GOPOINTS"
     },
     {
      "texte": "Un avantage hors points (crédit d'expédition, réduction sur les frais de service, bonus, avantage sur un prochain colis) est enregistré, pas appliqué : c'est l'équipe qui l'applique à la facture, à la main. La facturation n'est jamais modifiée automatiquement par un programme. La rubrique Avantages montre les avantages en attente, obtenus ou accordés, et les erreurs des programmes : une erreur de programme ne bloque jamais une réception de colis ou un paiement.",
      "titre": "Les avantages sont appliqués à la main"
     }
    ],
    "questions": [
     {
      "bonne": 1,
      "choix": [
       "Oui, pour faire plaisir",
       "Non : rien n'est promis avant d'être acquis",
       "Oui, s'il est en brouillon"
      ],
      "explication": "Un avantage en attente est dit en attente ; un programme en brouillon ne promet rien.",
      "id": "promesse",
      "question": "Peut-on promettre un avantage que l'écran ne montre pas comme obtenu ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Oui",
       "Non : l'équipe l'applique à la main",
       "Oui, au prochain colis"
      ],
      "explication": "Les avantages hors points sont enregistrés ; la facturation n'est jamais modifiée automatiquement.",
      "id": "application",
      "question": "Un avantage obtenu s'applique-t-il tout seul à la facture ?"
     },
     {
      "bonne": 1,
      "choix": [
       "En modifiant la ligne",
       "Par « Corriger un solde », avec un motif : une ligne de plus",
       "En supprimant le client"
      ],
      "explication": "Le registre des points est immuable : on ajoute une correction motivée.",
      "id": "points",
      "question": "Comment corrige-t-on un solde de points faux ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Oui",
       "Non : application, et push ou e-mail si configurés",
       "Seulement en Haïti"
      ],
      "explication": "WhatsApp n'est pas disponible pour les anniversaires.",
      "id": "whatsapp",
      "question": "Le message d'anniversaire part-il par WhatsApp ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Oui",
       "Non",
       "Seulement le jour même"
      ],
      "explication": "Les dates de naissance sont protégées : un employé n'a pas ce droit.",
      "id": "employe",
      "question": "Un employé voit-il les dates de naissance des clients ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Oui",
       "Non : elle est notée et l'opération continue",
       "Seulement le dimanche"
      ],
      "explication": "Une erreur de programme ne bloque jamais un colis ni un paiement ; elle est visible dans Avantages.",
      "id": "erreur",
      "question": "Une erreur de programme peut-elle bloquer la réception d'un colis ?"
     }
    ],
    "scenario": {
     "texte": "Un client affirme qu'on lui a promis une réduction pour son anniversaire, et un autre conteste son solde de GOPOINTS. Un parrainage montre la même adresse que le parrain. Dites ce que vous vérifiez et ce que vous répondez.",
     "titre": "La promesse du comptoir"
    }
   },
   "langue": "fr",
   "onglet": "programmes",
   "permission": "programs.view",
   "resume": "Ce que fait chaque programme, pourquoi rien n'est promis avant d'être acquis, comment lire les soldes de points et les avantages, et qui peut régler, publier ou corriger.",
   "seuil": 80,
   "source": "admin.html (vue « programmes ») ; programmes.js ; supabase-naissance.sql, -fidelite.sql, -anniversaires.sql, -campagnes.sql ; docs/programmes.md",
   "titre": "Suivre les programmes : anniversaires, bienvenue, parrainage, GOPOINTS"
  },
  {
   "code": "rapports.produire",
   "contenu": {
    "etapes": [
     {
      "pourquoi": "Le formulaire du haut définit la question posée à la base.",
      "texte": "Ouvrez l'onglet « Rapport »."
     },
     {
      "pourquoi": "La ligne sous le formulaire rappelle les dates exactes retenues : vérifiez-la.",
      "texte": "Choisissez la période ; pour « Période personnalisée », remplissez les deux dates."
     },
     {
      "pourquoi": "Les filtres réduisent les lignes ; « Tous » garde tout.",
      "texte": "Choisissez le statut du colis, le paiement / facture et le type de rapport."
     },
     {
      "pourquoi": "Ils viennent de la base, avec les mêmes définitions que les Analytics.",
      "texte": "Cliquez sur « Afficher » et lisez les chiffres clés."
     },
     {
      "pourquoi": "Le paysage convient aux tableaux larges ; le papier est numéroté.",
      "texte": "Choisissez l'orientation de la page, puis « Imprimer » ou « PDF »."
     },
     {
      "pourquoi": "Seule la définition est gardée : à chaque ouverture, les chiffres sont relus pour ses dates.",
      "texte": "Pour le refaire chaque mois, cliquez sur « Enregistrer ce rapport » (ou « Créer un rapport » pour le définir)."
     },
     {
      "pourquoi": "Il donne l'avant, l'après et le motif de chaque modification.",
      "texte": "Pour savoir qui a changé un colis ou une facture, utilisez « Historique des modifications » (administration)."
     }
    ],
    "lecons": [
     {
      "texte": "Choisissez une période, deux filtres et un type ; la base compte tout et rend les lignes page par page. Rien n'est calculé par la page. Le rapport se relit à chaque ouverture : ses chiffres sont ceux de la base au moment où vous l'ouvrez.",
      "titre": "Un rapport, c'est une question à la base"
     },
     {
      "texte": "Période : aujourd'hui, journalier, hebdomadaire (du lundi au dimanche), mensuel, trimestriel, annuel ou personnalisée, en jours de Santo Domingo. Filtres : statut du colis (en attente — reçu ou emballé —, en transit, disponible, livré, action requise) et paiement / facture (payé, impayé, annulé, supprimé). Type : rapport complet, colis, factures, paiements, clients, événements ou activité du système. Puis « Afficher ».",
      "titre": "Période, filtres et type"
     },
     {
      "texte": "Le résultat montre ses chiffres clés et ses sections. Choisissez la page (A4 automatique, portrait ou paysage), puis « Imprimer » ou « PDF ». Le papier porte un pied de page et la numérotation « Page 2 / 5 ». Le PDF est celui de la fenêtre d'impression du navigateur ou de l'application de bureau. « Détails » montre les lignes ; « Fermer » revient au formulaire.",
      "titre": "Imprimer et PDF"
     },
     {
      "texte": "« Créer un rapport » (permission de créer des rapports : administration et gérance) ouvre une fenêtre : nom, type, période, dates, filtres et données à inclure (colis, factures, paiements, activités, clients, événements des colis, statistiques financières), puis « Générer le rapport ». « Enregistrer ce rapport » garde sa définition, pas ses chiffres : il se relira avec ses dates à chaque ouverture. Modifier un rapport enregistré et le supprimer sont réservés à l'administration ; supprimer un rapport n'efface que lui, jamais les colis, factures ou paiements.",
      "titre": "Créer et enregistrer un rapport"
     },
     {
      "texte": "Le filtre « supprimé » lit les factures et colis supprimés dans le journal d'audit. Ils ne sont jamais comptés dans le facturé.",
      "titre": "Factures et colis supprimés"
     },
     {
      "texte": "Réservé à l'administration : chaque modification d'un colis ou d'une facture, avec qui, quand, l'ancienne et la nouvelle valeur, et le motif. On filtre par numéro de colis ou de facture, par dates, par objet (colis, factures) et par administrateur. Ce journal ne se modifie ni ne s'efface, et il n'est jamais montré au client.",
      "titre": "L'historique des modifications"
     }
    ],
    "questions": [
     {
      "bonne": 1,
      "choix": [
       "Ses chiffres du jour de l'enregistrement",
       "Sa définition : il se relit à chaque ouverture",
       "Une copie PDF"
      ],
      "explication": "Seule la définition est gardée ; les chiffres sont relus dans la base, pour ses dates.",
      "id": "enregistre",
      "question": "Un rapport enregistré garde quoi ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Les factures du rapport",
       "Le rapport seulement",
       "Les colis et les factures"
      ],
      "explication": "Les données originales des colis, factures et paiements ne sont jamais supprimées.",
      "id": "supprimer",
      "question": "Supprimer un rapport enregistré efface quoi ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Tout le monde",
       "L'administration seulement, jamais le client",
       "Le client concerné"
      ],
      "explication": "Il est réservé à la permission de lire le journal d'audit, administrateurs seulement.",
      "id": "historique",
      "question": "Qui voit l'historique des modifications ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Du dimanche au samedi",
       "Du lundi au dimanche",
       "Des 7 derniers jours"
      ],
      "explication": "La semaine du rapport va du lundi au dimanche, en jours de Santo Domingo.",
      "id": "hebdo",
      "question": "Une période hebdomadaire va de quel jour à quel jour ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Oui",
       "Non, jamais",
       "Seulement si elles étaient payées"
      ],
      "explication": "Elles sont lues dans le journal d'audit, jamais comptées dans le facturé.",
      "id": "supprimees",
      "question": "Les factures supprimées sont-elles comptées dans le facturé ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Tout employé",
       "L'administration et la gérance",
       "Le client"
      ],
      "explication": "Créer demande la permission de créer des rapports ; modifier et supprimer, l'administration.",
      "id": "creer",
      "question": "Qui peut créer un rapport ?"
     }
    ],
    "scenario": {
     "texte": "Le gérant veut un rapport des factures impayées de novembre à imprimer en paysage, et le retrouver chaque mois sans tout refaire. L'administrateur veut savoir qui a modifié le poids d'un colis. Dites comment faire.",
     "titre": "Le rapport mensuel"
    }
   },
   "langue": "fr",
   "onglet": "rapports",
   "permission": "reports.view",
   "resume": "La période, les filtres, le type de rapport, l'impression et le PDF, les rapports enregistrés (leur définition, pas leurs chiffres) et l'historique des modifications.",
   "seuil": 80,
   "source": "admin.html (vue « rapports », fenêtres rapport et supprimer-rapport) ; admin.js ; impression.js ; supabase-rapports.sql ; supabase-corrections.sql (historique_modifications)",
   "titre": "Afficher, imprimer et enregistrer un rapport"
  },
  {
   "code": "scanner.poste",
   "contenu": {
    "etapes": [
     {
      "pourquoi": "Le curseur se place tout seul dans le champ du scanner : vous pouvez scanner tout de suite.",
      "texte": "Ouvrez l'onglet « Scanner »."
     },
     {
      "pourquoi": "Il est obligatoire pour « Disponible » et indique au client où retirer son colis.",
      "texte": "Remplissez « Lieu de ce poste » avec votre agence."
     },
     {
      "pourquoi": "Vous voyez le colis et les opérations permises avant de confirmer : aucune erreur de lot possible.",
      "texte": "Laissez le mode « Consulter » pour un colis isolé."
     },
     {
      "pourquoi": "Le poste reconnaît le code et demande la fiche à la base.",
      "texte": "Scannez l'étiquette (code-barres ou QR) ou le numéro de suivi du carton."
     },
     {
      "pourquoi": "Il dit tout de suite s'il faut agir, vérifier ou enregistrer d'abord le colis.",
      "texte": "Lisez le titre du message (COLIS TROUVÉ, DÉJÀ LIVRÉ, INTROUVABLE…)."
     },
     {
      "pourquoi": "La base n'écrit l'événement qu'après sa propre vérification ; le succès s'affiche seulement si elle l'a confirmé.",
      "texte": "Choisissez l'opération proposée, puis cliquez sur « Confirmer »."
     },
     {
      "pourquoi": "Chaque colis est enregistré sans confirmation ; la base refuse ceux qui ne suivent pas le parcours.",
      "texte": "Pour un lot identique, choisissez le mode « Rapide » correspondant et scannez chaque colis."
     },
     {
      "pourquoi": "Sinon, le prochain colis scanné recevrait la même opération sans que vous l'ayez voulu.",
      "texte": "Le lot terminé, remettez le mode sur « Consulter »."
     },
     {
      "pourquoi": "La pré-alerte passe à « Reçue » quand le colis est enregistré : le client est prévenu.",
      "texte": "Si une pré-alerte est trouvée, choisissez-la pour ouvrir le formulaire du colis déjà rempli."
     }
    ],
    "lecons": [
     {
      "texte": "Le poste lit trois sortes de codes : le code-barres de l'étiquette GoShip (le numéro du colis), le QR code de l'étiquette (le lien de suivi) et le numéro de suivi du vendeur imprimé sur le carton. Un scanner USB ou Bluetooth en mode clavier n'a rien à installer : scannez un code pour le vérifier. On peut aussi taper le numéro dans le champ et cliquer sur « Rechercher » : c'est le même chemin. Un code illisible est refusé tout de suite (« CODE INVALIDE ») sans rien demander à la base.",
      "titre": "Ce que lit le poste"
     },
     {
      "texte": "« Lieu de ce poste » est l'agence où vous scannez, par exemple Miami (Medley), FL. Il est obligatoire pour l'opération « Disponible » (le client lit où retirer son colis). La case « Son » donne un bip différent pour un succès, une information et une erreur. Ces réglages restent sur cet ordinateur ; Réglages > Poste de scan les montre et « Ouvrir le poste de scan » y mène.",
      "titre": "Le lieu de ce poste et le son"
     },
     {
      "texte": "Par défaut, chaque scan affiche le colis (statut, client, historique) et les opérations que la base permet pour lui. Vous choisissez l'opération, puis « Confirmer ». C'est le mode à utiliser pour un colis isolé, pour « Action requise » (une raison à donner) et pour « Action résolue » (une décision).",
      "titre": "Le mode « Consulter »"
     },
     {
      "texte": "« Rapide : … à chaque scan » enregistre la même opération pour chaque colis scanné, sans confirmation : par exemple tous les colis chargés dans un conteneur. La base refuse ce qui ne suit pas le parcours, colis par colis. Les modes rapides n'existent pas pour « Action requise » et « Action résolue ». Revenez au mode « Consulter » dès que le lot est fini, pour ne pas enregistrer par erreur le colis suivant.",
      "titre": "Les modes rapides"
     },
     {
      "texte": "Opérations publiques (vues par le client) : Emballé, Expédié (embarqué), Arrivé au centre de distribution, Transféré à la succursale, Disponible, Livré, Action requise, Action résolue. Opérations internes (jamais montrées au client), seulement tant que le colis est reçu ou emballé à l'entrepôt : Inspecté, Consolidé, Chargé. Chaque opération réussie est écrite par la base dans l'historique du colis ; une simple consultation n'écrit rien.",
      "titre": "Les opérations"
     },
     {
      "texte": "COLIS TROUVÉ : choisissez l'opération. COLIS DÉJÀ LIVRÉ ou ACTION REQUISE : regardez la fiche avant d'agir. COLIS INTROUVABLE : aucun colis ne porte ce code. PAS ENCORE DE COLIS : PRÉ-ALERTE TROUVÉE : un client a annoncé cet achat, vous pouvez enregistrer le colis depuis sa pré-alerte. PLUSIEURS PRÉ-ALERTES : choisissez le bon client. ACTION NON AUTORISÉE : votre rôle n'a pas ce droit. DÉJÀ FAIT : l'opération était déjà enregistrée, rien de neuf n'est écrit. « Derniers scans » garde la liste de vos scans.",
      "titre": "Lire le message du poste"
     },
     {
      "texte": "Chaque opération envoyée porte une clé unique. Si la connexion coupe pendant l'envoi, renvoyez l'opération : la base reconnaît la clé et rend le résultat déjà enregistré, sans jamais écrire l'événement deux fois. Ne rescannez pas en changeant d'opération tant que vous ne savez pas si la première est passée : lisez la fiche du colis. Un scan échoué n'est jamais enregistré, donc jamais compté dans les chiffres du poste.",
      "titre": "Après une coupure de réseau"
     }
    ],
    "questions": [
     {
      "bonne": 1,
      "choix": [
       "À sauter les contrôles de la base",
       "À enregistrer la même opération pour chaque colis scanné, sans confirmation",
       "À scanner plus vite les codes illisibles"
      ],
      "explication": "La base contrôle toujours chaque colis ; le mode rapide évite seulement la confirmation.",
      "id": "rapide",
      "question": "À quoi sert un mode « Rapide » ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Oui",
       "Non : elle se fait colis par colis, en mode « Consulter »",
       "Seulement à Miami"
      ],
      "explication": "Action requise demande une raison, Action résolue une décision : pas de mode rapide pour elles.",
      "id": "action_requise",
      "question": "Peut-on enregistrer « Action requise » en mode rapide ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Emballé",
       "Disponible",
       "Inspecté"
      ],
      "explication": "« Disponible » dit au client où retirer son colis : sans lieu, le poste refuse.",
      "id": "lieu",
      "question": "Quelle opération exige le lieu du poste ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Oui",
       "Non : c'est une opération interne",
       "Seulement par e-mail"
      ],
      "explication": "Inspecté, Consolidé et Chargé sont internes, possibles tant que le colis est reçu ou emballé.",
      "id": "interne",
      "question": "Le client voit-il l'opération « Consolidé » ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Oui, toujours",
       "Non : la même clé rend le résultat déjà enregistré",
       "Seulement en mode rapide"
      ],
      "explication": "Chaque opération porte une clé unique ; rejouée, elle ne s'écrit qu'une fois.",
      "id": "coupure",
      "question": "Le réseau coupe pendant l'envoi. Renvoyer l'opération crée-t-il un doublon ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Une erreur grave",
       "L'opération était déjà enregistrée : rien de neuf n'est écrit",
       "Le colis est supprimé"
      ],
      "explication": "La base ne réécrit pas une opération déjà faite ; aucune action n'est nécessaire.",
      "id": "deja",
      "question": "Le poste affiche « DÉJÀ FAIT ». Qu'est-ce que cela veut dire ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Ignorer le carton",
       "Choisir la pré-alerte pour ouvrir le formulaire du colis rempli",
       "Créer un client"
      ],
      "explication": "Le client a annoncé cet achat ; le colis s'enregistre depuis sa pré-alerte.",
      "id": "prealerte",
      "question": "Un suivi de vendeur sans colis affiche « PRÉ-ALERTE TROUVÉE ». Que faire ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Oui",
       "Non : il n'est pas enregistré, donc pas compté",
       "Oui, comme opération"
      ],
      "explication": "Seule une opération écrite par la base compte ; un échec ou une consultation n'écrivent rien.",
      "id": "echec",
      "question": "Un scan échoué compte-t-il dans les chiffres du poste ?"
     }
    ],
    "scenario": {
     "texte": "Vous devez marquer 40 colis comme chargés, puis un colis scanné affiche « PAS ENCORE DE COLIS : PRÉ-ALERTE TROUVÉE ». Pendant le lot, le réseau coupe au moment d'un envoi. Décrivez ce que vous faites à chaque étape.",
     "titre": "Le chargement du conteneur"
    }
   },
   "langue": "fr",
   "onglet": "scanner",
   "permission": "shipments.scan",
   "resume": "Le lecteur, le lieu du poste, le mode « consulter » et les modes rapides, ce que veut dire chaque message, les opérations internes et ce qui se passe après une coupure de réseau.",
   "seuil": 80,
   "source": "admin.html (vue « scanner ») ; scanner.js ; scan-parser.js ; supabase-scanner.sql (scanner_colis, scanner_operation) ; api.js (OPERATIONS_SCANNER)",
   "titre": "Travailler au poste de scan"
  },
  {
   "code": "suivi.transporteurs",
   "contenu": {
    "etapes": [
     {
      "pourquoi": "La santé du suivi en haut dit tout de suite si le service fonctionne.",
      "texte": "Ouvrez l'onglet « Suivi transporteurs »."
     },
     {
      "pourquoi": "Ce sont les achats où une action de l'équipe est attendue.",
      "texte": "Lisez la liste « À surveiller » et sa raison sur chaque ligne."
     },
     {
      "pourquoi": "Le paquet est probablement chez nous mais pas encore enregistré.",
      "texte": "Pour « Livré, pas reçu », cherchez le carton à l'entrepôt avec le numéro de suivi."
     },
     {
      "pourquoi": "C'est l'enregistrement qui fait passer la pré-alerte à « Reçue » et prévient le client.",
      "texte": "Trouvé, enregistrez le colis depuis sa pré-alerte (onglet Pré-alertes ou poste de scan)."
     },
     {
      "pourquoi": "Un numéro mal tapé ne sera jamais suivi ; la pré-alerte peut être corrigée.",
      "texte": "Pour « Numéro refusé » ou « Sans nouvelles », contactez le client pour vérifier son numéro."
     },
     {
      "pourquoi": "Elle montre chaque événement du transporteur et le colis éventuellement lié.",
      "texte": "Pour un détail, cliquez sur la ligne et lisez la fiche du suivi."
     }
    ],
    "lecons": [
     {
      "texte": "Quand un client annonce un achat, son numéro de suivi peut être suivi chez le transporteur (UPS, Amazon…) par un fournisseur de suivi. Cet onglet montre ce que disent ces transporteurs. Il ne change jamais le statut d'un colis GoShip et ne rapproche rien tout seul : c'est l'équipe qui retrouve le colis et l'enregistre.",
      "titre": "Ce que fait cet onglet"
     },
     {
      "texte": "Quand le transporteur dit « Livré », cela veut dire qu'il a déposé le paquet à notre entrepôt de Miami, pas que nous l'avons reçu et enregistré. Le colis n'est « Reçu » chez GoShip que lorsqu'un membre de l'équipe l'a enregistré. Ne dites jamais à un client que son colis est reçu parce que le transporteur l'a livré : vérifiez à l'entrepôt.",
      "titre": "« Livré » n'est jamais « reçu »"
     },
     {
      "texte": "Elle montre les achats en attente qui demandent une action, avec une seule raison par achat : « Livré, pas reçu » (livré par le transporteur depuis plus de trois jours, sans réception chez nous), « Reçu chez un autre client » (que celui de la pré-alerte), « Incident » chez le transporteur, « Numéro refusé », ou « Sans nouvelles » depuis 30 jours. Pour chacun : retrouvez le colis à l'entrepôt, puis enregistrez-le depuis sa pré-alerte, ou contactez le client si le numéro est faux.",
      "titre": "La liste « À surveiller »"
     },
     {
      "texte": "« Tous les suivis » se filtre par recherche (numéro, magasin, client), par suivi (en cours, terminés), par statut chez le transporteur (pas encore de nouvelles, annoncé, en route, en cours de livraison, livré, incident, tentative échouée, retourné) et par état (en attente, suivi, arrêté, en erreur), 50 lignes par page. Un clic ouvre la fiche : les événements du transporteur, les appels faits pour ce numéro, les achats et les colis liés. Les noms des clients ne s'affichent qu'avec le droit de voir les clients.",
      "titre": "Tous les suivis et la fiche"
     },
     {
      "texte": "La « Santé du suivi » dit si le service fonctionne (quota, arrêt, retard, erreurs). Seule l'administration voit les boutons « Arrêter le suivi », « Reprendre le suivi », « Plafond mensuel » (combien de pré-alertes suivies par mois, au plus) et « Suivre un numéro » (avec le quota restant). Chaque geste demande un motif d'au moins 5 caractères, gardé au journal.",
      "titre": "Le pilotage, réservé à l'administration"
     }
    ],
    "questions": [
     {
      "bonne": 1,
      "choix": [
       "Oui, automatiquement",
       "Non : il n'est reçu que lorsque l'équipe l'a enregistré",
       "Oui, après 24 heures"
      ],
      "explication": "Un « livré » du transporteur n'est jamais un statut GoShip ; rien n'est rapproché tout seul.",
      "id": "livre",
      "question": "Le transporteur dit « Livré ». Le colis est-il « Reçu » chez GoShip ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Oui",
       "Non, jamais",
       "Seulement l'administration"
      ],
      "explication": "Le suivi des transporteurs ne touche aucun statut de colis ni son historique.",
      "id": "statut",
      "question": "Cet onglet peut-il changer le statut d'un colis ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Le colis est perdu",
       "Le transporteur l'a déposé mais personne ne l'a encore enregistré chez nous",
       "Le client l'a récupéré"
      ],
      "explication": "Le paquet est probablement à l'entrepôt : il faut le retrouver et l'enregistrer depuis sa pré-alerte.",
      "id": "trois_jours",
      "question": "Que veut dire la raison « Livré, pas reçu » ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Tout employé",
       "L'administration seulement, avec un motif",
       "Le client"
      ],
      "explication": "Le pilotage demande la permission de gérer le suivi et un motif d'au moins 5 caractères.",
      "id": "pilotage",
      "question": "Qui peut arrêter ou reprendre le suivi ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Rien",
       "Vérifier à qui appartient vraiment le colis avant toute correction",
       "Supprimer la pré-alerte"
      ],
      "explication": "Rien n'est corrigé tout seul : l'équipe vérifie le bon client, puis corrige par les chemins habituels.",
      "id": "autre_client",
      "question": "Raison « Reçu chez un autre client » : que faire ?"
     }
    ],
    "scenario": {
     "texte": "Un client appelle : l'application dit « Livré par le transporteur » depuis quatre jours et il veut savoir pourquoi son colis n'est pas marqué reçu. Que lui répondez-vous, et que faites-vous dans le tableau de bord ?",
     "titre": "Le client inquiet"
    }
   },
   "langue": "fr",
   "onglet": "suivi",
   "permission": "tracking.view",
   "resume": "La santé du suivi, la liste « À surveiller » et ses raisons, tous les suivis et la fiche d'un suivi : ce que disent les transporteurs, sans jamais changer un statut GoShip.",
   "seuil": 80,
   "source": "admin.html (vue « suivi », fenêtre suivi-pilote) ; supervision.js ; supabase-supervision-suivi.sql ; CLAUDE.md (Le suivi externe, phases 1 à 6)",
   "titre": "Suivre les achats chez les transporteurs"
  },
  {
   "code": "tableau.prise_en_main",
   "contenu": {
    "etapes": [
     {
      "pourquoi": "Chaque opération est notée au journal avec le nom de la personne connectée : un compte partagé rend le journal faux.",
      "texte": "Connectez-vous avec votre propre compte, jamais celui d'un collègue."
     },
     {
      "pourquoi": "Le code à 6 chiffres empêche qu'un mot de passe volé suffise à entrer dans le tableau de bord.",
      "texte": "Si le bandeau « Protégez votre compte » apparaît, cliquez sur « Activer » et inscrivez votre téléphone."
     },
     {
      "pourquoi": "Vous ne voyez que ce que vous pouvez utiliser : inutile de chercher un onglet absent, la base le refuserait.",
      "texte": "Repérez dans le menu les onglets que votre rôle vous ouvre."
     },
     {
      "pourquoi": "Elle cherche dans les colis, les factures et les clients que votre rôle peut lire, sans changer d'onglet.",
      "texte": "Pour retrouver quelque chose vite, tapez un numéro, un nom ou un téléphone dans la recherche rapide, puis « Chercher »."
     },
     {
      "pourquoi": "Ce sont les points qui attendent une décision de l'équipe : les lire chaque jour évite les oublis.",
      "texte": "Ouvrez la cloche pour lire les alertes (action requise, facture en retard…)."
     },
     {
      "pourquoi": "La fiche réunit tout ce que la base sait de la ligne, et les boutons d'action que votre rôle permet.",
      "texte": "Cliquez sur une ligne de n'importe quel tableau pour ouvrir sa fiche."
     },
     {
      "pourquoi": "Ces préférences ne touchent aucune donnée et restent sur votre appareil : chacun règle le sien.",
      "texte": "Ouvrez Réglages et choisissez l'apparence, la période d'ouverture et le nombre de lignes par page."
     },
     {
      "pourquoi": "Un poste resté ouvert permet à n'importe qui d'agir en votre nom ; la déconnexion automatique n'est qu'un filet.",
      "texte": "Avant de quitter votre poste, cliquez sur « Déconnexion »."
     }
    ],
    "lecons": [
     {
      "texte": "Le menu est rangé en trois groupes. Opérations : Vue générale, Colis, Scanner, Pré-alertes, Suivi transporteurs, Clients. Finance : Factures, Comptabilité, Encaissements. Gestion : Analytics, Rapport, Programmes, Équipe, Fiches de l'assistant. Vous ne voyez que les onglets que votre rôle peut ouvrir ; un groupe vide disparaît. Le chiffre à droite d'un onglet (Colis, Pré-alertes, Clients, Factures) est un compte lu dans la base. Le bouton en haut du menu le replie pour ne garder que les icônes. En bas : « Voir le site » et « Déconnexion ».",
      "titre": "Le menu de gauche"
     },
     {
      "texte": "Elle montre le titre de l'onglet ouvert, la date et l'heure de votre appareil, la recherche rapide, le bouton « Enregistrer un colis » (si votre rôle peut créer des colis), le bouton de l'assistant, le choix de la langue (FR, EN, ES, HT), la cloche des alertes, le menu d'affichage et votre compte (e-mail et rôle). La recherche rapide accepte un numéro de colis, de facture, un numéro de suivi, un code-barres, un nom ou un téléphone : elle cherche partout où votre rôle a le droit de lire.",
      "titre": "La barre du haut"
     },
     {
      "texte": "Chaque compte a un seul rôle (employé, gérant, administrateur), et chaque rôle une liste de permissions. La base de données vérifie la permission à chaque action, quelle que soit la page : un bouton caché n'est qu'un confort d'affichage. Si la base refuse, le message « non autorisé » s'affiche : ce n'est pas une panne, c'est que votre rôle n'a pas ce droit. Demandez alors à un gérant ou à l'administrateur, ne cherchez pas un autre chemin.",
      "titre": "Un bouton masqué n'est pas la protection"
     },
     {
      "texte": "Une fenêtre (enregistrer un colis, une facture, un paiement…) ne se ferme jamais toute seule par un clic à côté. Si vous avez commencé à saisir, Échap, la croix ou « Annuler » demandent « Fermer sans enregistrer ? » : choisissez « Continuer la saisie » pour ne rien perdre. Après un enregistrement réussi, la fenêtre se ferme d'elle-même. Si le bandeau « Connexion perdue » apparaît, rien n'est enregistré tant que la connexion n'est pas revenue : attendez, puis recommencez.",
      "titre": "Les fenêtres et la saisie"
     },
     {
      "texte": "Sans activité pendant le délai réglé par l'administration, le tableau de bord vous déconnecte. Une minute avant, la fenêtre « Toujours là ? » propose « Rester connecté ». L'heure du dernier geste est partagée entre vos onglets, et un ordinateur sorti de veille après le délai se déconnecte aussitôt. Ne laissez jamais un poste ouvert sans surveillance : quelqu'un d'autre agirait en votre nom.",
      "titre": "Déconnexion après inactivité"
     },
     {
      "texte": "Elle ajoute au mot de passe un code à 6 chiffres affiché par une application de votre téléphone (Google Authenticator, Microsoft Authenticator…). Le bandeau « Protégez votre compte » ou Réglages > Mon compte > « Inscrire un appareil » ouvre la fenêtre : installez l'application, scannez le QR code (ou tapez la clé affichée), puis tapez le code à 6 chiffres et cliquez sur « Activer ». Ensuite, chaque connexion demande le code. L'administration peut la rendre obligatoire pour toute l'équipe.",
      "titre": "La double authentification"
     },
     {
      "texte": "Le tableau de bord s'écrit en français ; le choix FR, EN, ES ou HT traduit ce qui est à l'écran. Les noms, notes et adresses restent tels qu'ils ont été saisis, et les factures et étiquettes imprimées gardent la langue du client. Réglages a quatre rubriques : Affichage (apparence claire, sombre ou système, animations, période de la vue générale à l'ouverture, lignes par page, seuil « sans mouvement », menu réduit, secondes dans l'horloge), Mon compte (rôle, permissions, double authentification), Poste de scan et Système. Ces préférences restent sur cet appareil seulement.",
      "titre": "La langue et les réglages"
     },
     {
      "texte": "Le bouton de l'assistant ouvre un panneau à quatre façons d'aider, sur l'onglet que vous regardez : Demander (une question), Apprendre (les leçons d'un module), Guider (les étapes à suivre, une à une) et S'entraîner (un questionnaire corrigé par la base). Il ne sert que des modules approuvés par l'administration, et seulement ceux que votre rôle concerne. L'assistant explique ; il ne fait jamais une opération à votre place.",
      "titre": "L'assistant de l'équipe"
     }
    ],
    "questions": [
     {
      "bonne": 1,
      "choix": [
       "Oui, le bouton caché est la seule barrière",
       "Non : la base vérifie la permission à chaque action",
       "Oui, si l'on passe par la recherche rapide"
      ],
      "explication": "Le masquage n'est qu'un confort ; la base refuse d'elle-même ce que votre rôle ne permet pas.",
      "id": "bouton",
      "question": "Un bouton absent de votre écran : la base laisserait-elle faire l'opération par un autre chemin ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Oui, si le collègue est d'accord",
       "Non : chaque opération est notée au nom de la personne connectée",
       "Oui, pour une simple lecture"
      ],
      "explication": "Le journal d'audit nomme l'auteur de chaque geste : un compte partagé le rend faux et engage le collègue.",
      "id": "compte",
      "question": "Peut-on utiliser le compte d'un collègue pour aller plus vite ?"
     },
     {
      "bonne": 1,
      "choix": [
       "La fenêtre se ferme et la saisie est perdue sans question",
       "La question « Fermer sans enregistrer ? » s'affiche",
       "La saisie est enregistrée automatiquement"
      ],
      "explication": "Une saisie commencée est protégée : vous choisissez « Continuer la saisie » ou « Fermer sans enregistrer ».",
      "id": "abandon",
      "question": "Vous avez commencé à remplir une fenêtre et appuyez sur Échap. Que se passe-t-il ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Oui, elle part dès le retour de la connexion",
       "Non : rien n'est enregistré tant que la connexion n'est pas revenue",
       "Oui, dans le navigateur"
      ],
      "explication": "Le bandeau le dit : aucune opération n'est enregistrée hors ligne. Recommencez une fois la connexion revenue.",
      "id": "hors_ligne",
      "question": "Le bandeau « Connexion perdue » est affiché. Votre opération est-elle enregistrée ?"
     },
     {
      "bonne": 1,
      "choix": [
       "En anglais",
       "Dans la langue du client",
       "Toujours en français"
      ],
      "explication": "La langue choisie ne change que l'écran ; factures et étiquettes gardent la langue du client.",
      "id": "langue",
      "question": "Vous passez le tableau de bord en anglais. Dans quelle langue s'imprime la facture du client ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Dans la base, pour toute l'équipe",
       "Sur cet appareil seulement",
       "Dans votre fiche client"
      ],
      "explication": "Ce sont des préférences d'affichage, gardées sur l'appareil : chaque membre de l'équipe règle le sien.",
      "id": "reglages",
      "question": "Où sont gardées vos préférences d'affichage (apparence, lignes par page) ?"
     },
     {
      "bonne": 1,
      "choix": [
       "Oui, s'il comprend la demande",
       "Non : il explique et guide, il ne fait aucune opération",
       "Oui, pour les colis seulement"
      ],
      "explication": "L'assistant n'explique et n'exécute rien d'autre que ses leçons, ses étapes et ses questionnaires.",
      "id": "assistant",
      "question": "L'assistant de l'équipe peut-il enregistrer une opération à votre place ?"
     },
     {
      "bonne": 1,
      "choix": [
       "À remplacer le mot de passe",
       "À exiger, en plus du mot de passe, un code à 6 chiffres de votre téléphone",
       "À accélérer la connexion"
      ],
      "explication": "Avec elle, un mot de passe volé ne suffit plus pour entrer dans le tableau de bord.",
      "id": "double_auth",
      "question": "À quoi sert la double authentification ?"
     }
    ],
    "scenario": {
     "texte": "Un nouvel employé ne trouve pas l'onglet « Comptabilité » dans son menu. Il voudrait utiliser le compte d'un collègue gérant pour regarder un chiffre, et il a laissé son poste ouvert pendant la pause. Expliquez-lui ce qu'il doit faire.",
     "titre": "Premier jour au comptoir"
    }
   },
   "langue": "fr",
   "onglet": "apercu",
   "permission": "shipments.view",
   "resume": "Le menu, la barre du haut, la recherche rapide, les alertes, la langue, les réglages, la double authentification, l'assistant et les règles de sécurité qui valent pour tous les onglets.",
   "seuil": 80,
   "source": "admin.html (menu, barre du haut, réglages, fenêtres) ; admin.js, tableau-langue.js, inactivite.js, assistant.js ; CLAUDE.md (Le tableau de bord ; Rôles et permissions)",
   "titre": "Se repérer dans le tableau de bord"
  }
 ]
};
