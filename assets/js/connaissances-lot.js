/* Généré par outils/goship-ai/connaissances.py demo depuis docs/goship-ai/connaissances/ : ne pas modifier.
   Le lot des fiches de l'assistant, publié avec le site : l'onglet « Fiches de l'assistant » du tableau
   de bord (connaissances.js) le compare à la base et l'importe. Importée, une fiche changée attend
   l'approbation d'une personne : rien n'est servi aux clients avant. */
window.GoshipConnaissancesLot = {
 "depot": {
  "fiches": 56,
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
     "reference": "analytics"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.analytics_synthese"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.analytics_finances"
    },
    {
     "genre": "permission",
     "obligatoire": true,
     "presente": null,
     "reference": "reports.view"
    }
   ],
   "id": "interne.analytics.onglet",
   "module": "analytics",
   "permission_requise": "reports.view",
   "sensibilite": "guide",
   "versions": [
    {
     "contenu": "À quoi il sert : dire ce qui s'est passé sur une période, comparé à la période précédente de même\nlongueur. La Vue générale dit ce qui se passe maintenant ; Analytics dit ce qui s'est passé. Qui\nl'ouvre : la permission de voir les rapports (reports.view : administration et gérance).\n\nEncaissements : le bouton « Encaissements » du groupe Finance du menu ouvre directement Analytics sur le\nmodule Finances : facturé, encaissé, créances (ce qui reste dû), sur la période choisie.\n\nLa période : aujourd'hui, 7 ou 30 derniers jours, ce mois-ci, mois précédent, 3, 6 ou 12 derniers mois,\ncette année, ou « Personnalisée… » (Du, Au, puis « Appliquer »), en jours de Santo Domingo. Le\ndécoupage des courbes : par jour, par semaine ou par mois. « Actualiser » relit la base ; la page garde\nune réponse une minute : ce n'est pas du temps réel.\n\nLes huit modules : Synthèse (chiffres clés), Expéditions, Opérations (délais et étapes), Clients,\nFinances (facturé, encaissé, créances), Routes (destinations), Scanner (opérations du poste) et Qualité\ndes données (ce qui manque ou paraît incohérent dans les saisies).\n\nLire une variation : chaque chiffre est comparé à la période précédente. Une variation contre zéro n'a\npas de pourcentage (jamais l'infini) : la case dit « nouveau » ou « stable ». Une donnée que la base ne\nsuit pas (dépenses, résultat, scans échoués, origine d'un colis, cause d'une action requise) est dite\n« Non suivis par le système » plutôt que mise à zéro. Il n'y a ni prévision, ni classement du\npersonnel : ces chiffres décrivent l'activité, pas les personnes.\n\nLes mêmes définitions partout : un même chiffre (colis reçus, facturé, encaissé) a la même définition\ndans la Vue générale, Analytics et les rapports, car tous sont comptés par la base.\n\nExporter et imprimer : « CSV / Excel » télécharge les données du module ouvert ; « Imprimer / PDF »\nouvre l'impression (« Enregistrer en PDF »). Un fichier exporté contient des données de l'entreprise :\nseulement aux personnes autorisées, jamais laissé sur un poste partagé.\n\nLes liens : les chiffres viennent des colis, factures, paiements et scans enregistrés dans les autres\nonglets ; pour un document à garder ou à imprimer avec des lignes détaillées, c'est l'onglet Rapport ;\npour le résultat comptable (produits, charges), c'est la Comptabilité.\n\nQuestions types :\n- Comment fonctionne l'onglet Analytics ?\n- À quoi sert le bouton Encaissements ?\n- Où voir l'encaissé et les créances ?\n- Quelle différence entre la vue générale et Analytics ?\n- Quels sont les modules d'Analytics ?\n- Pourquoi il n'y a pas de pourcentage ?\n- Que veut dire non suivis par le système ?\n- Comment exporter en Excel ?\n- Comment imprimer les analytics en PDF ?\n- Pourquoi les chiffres ne bougent pas tout de suite ?",
     "decision_requise": false,
     "langue": "fr",
     "source": {
      "reference": "assets/js/admin.js",
      "type": "fichier_code"
     },
     "titre": "L'onglet Analytics et le bouton Encaissements : périodes, modules, variations et exports"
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
     "reference": "apercu"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.vue_generale"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.colis_a_traiter"
    },
    {
     "genre": "permission",
     "obligatoire": true,
     "presente": null,
     "reference": "shipments.view"
    }
   ],
   "id": "interne.apercu.onglet",
   "module": "apercu",
   "permission_requise": "shipments.view",
   "sensibilite": "guide",
   "versions": [
    {
     "contenu": "À quoi il sert : la Vue générale est l'onglet d'ouverture. Elle dit ce qui se passe maintenant, tel que\nla base le compte. Pour comparer une période à la précédente, c'est l'onglet Analytics.\nQui l'ouvre : tout rôle qui peut voir les colis. Chaque bloc n'apparaît que si le rôle peut le lire :\nun employé ne voit pas les blocs d'argent.\n\nLes blocs : colis reçus, colis livrés, en cours, poids reçu, facturé sur la période (facturé et\nencaissé), règlement des factures, destinations les plus actives, clients, à surveiller, dernière\nactivité, colis par statut, chaîne logistique, performance des routes, villes de destination, colis à\ntraiter, poste de scan, derniers paiements reçus. Chaque chiffre est comparé à la période précédente\n(par exemple « +125 % par rapport au 29/10 - 27/11 »).\n\nTous les chiffres viennent de la base : la page n'additionne rien. Une donnée que la base ne suit pas\nn'a pas de case plutôt qu'un zéro trompeur (par exemple, aucune marge n'est montrée ici). Un scan\néchoué n'est jamais enregistré, donc jamais compté.\n\nLa période : aujourd'hui, 7 derniers jours, 30 derniers jours, ce mois-ci, mois précédent, cette année\nou « Personnalisée… » (Du, Au, puis « Appliquer »). Les jours sont ceux de Santo Domingo. La période à\nl'ouverture se choisit dans Réglages > Affichage.\nLe direct : « En direct » relit la vue seule ; « Suspendre le direct » la fige ; « Actualiser » la relit.\n\nLes filtres : Pays (Haïti, Santo Domingo, USA), Destination (les villes que les colis vers ce pays\nportent vraiment, jamais une ville sans colis ; choisir d'abord un pays), Mode (aérien, maritime,\nterrestre), Statut et Agence. L'agence USA, ce sont les colis au dépôt de Miami (reçus ou emballés) ;\nHaïti ou Santo Domingo, les colis arrivés dans le pays (distribution, succursale, disponible). Les\nfiltres recalculent les parties qui se comptent en colis (colis, activité, comparaison, routes) ;\nl'argent, les clients, le scanner et les alertes restent entiers. « Effacer les filtres » revient à la\nvue complète.\n\nLes colis à traiter : deux listes, « Action requise » (colis bloqués qui attendent une décision) et\n« Sans mouvement depuis » 3, 7, 14 ou 30 jours (le seuil par défaut se règle dans Réglages). Un clic\nsur une ligne ouvre la fiche du colis, où l'on met à jour le statut. À traiter chaque jour.\n\nPersonnaliser : menu d'affichage > « Personnaliser le tableau de bord » montre, cache et range les\nblocs ; « Rétablir la disposition » revient à l'ordre d'origine. Cette disposition reste sur l'appareil\net ne change rien pour les collègues.\n\nLes liens : les colis à traiter et « À surveiller » mènent à l'onglet Colis ; le facturé et les\npaiements reçus viennent des factures et paiements (onglet Factures) ; la cloche reprend les alertes.\n\nQuestions types :\n- Comment fonctionne la vue générale ?\n- Que montre la vue générale ?\n- Comment changer la période de la vue générale ?\n- Comment filtrer par pays, destination ou agence ?\n- Que veut dire l'agence USA ?\n- Pourquoi je ne vois pas les montants ?\n- Que sont les colis à traiter ?\n- Que veut dire sans mouvement depuis ?\n- Comment personnaliser les blocs de la vue générale ?\n- Comment suspendre le direct ?\n- Que veut dire le pourcentage par rapport à la période précédente ?",
     "decision_requise": false,
     "langue": "fr",
     "source": {
      "reference": "assets/js/admin.js",
      "type": "fichier_code"
     },
     "titre": "L'onglet Vue générale : ce qu'il montre, ses filtres et ses liens"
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
     "reference": "app-intelligence"
    },
    {
     "genre": "fichier",
     "obligatoire": true,
     "presente": true,
     "reference": "assets/js/app-intelligence.js"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.ai_est_proprietaire"
    }
   ],
   "id": "interne.app_intelligence.onglet",
   "module": "app-intelligence",
   "permission_requise": "settings.manage",
   "sensibilite": "guide",
   "versions": [
    {
     "contenu": "À quoi il sert : voir l'application mobile et le site du point de vue des affaires : inscriptions,\ncommandes, pré-alertes, activité des clients dans l'application, installations et rapports des stores\n(Google Play, App Store). Chaque chiffre dit sa source, sa mise à jour et sa fiabilité.\n\nQui le voit : seulement le propriétaire. L'onglet n'apparaît dans le menu que si la base confirme que le\ncompte est un titulaire (deux titulaires au plus, inscrits par la base et journalisés). Aucune\npermission de rôle ne l'ouvre, même administrateur. La session doit être la même que pour le reste du\ntableau de bord : le code de double authentification si le titulaire a inscrit un appareil ou si elle\nest obligatoire. Cacher l'onglet n'est qu'un confort : la base refuse chaque lecture à qui n'est pas\ntitulaire. En mode démonstration, l'onglet n'a pas de données (aucun chiffre inventé).\n\nLes filtres : Plateforme (Consolidé, Android, iOS, Web, Inconnue) et Période (7 derniers jours,\n30 derniers jours, 3 derniers mois, 12 derniers mois), puis « Actualiser ». Les chiffres se relisent\ntoutes les 60 secondes tant que l'onglet est ouvert et la page visible.\n\nLes rubriques :\n- Vue d'ensemble : inscriptions, commandes, pré-alertes, clients actifs dans l'application sur\n  30 jours, courbe des inscriptions et commandes par jour, conversion inscription → commande (clients\n  inscrits sur la période qui ont au moins une commande), clients actifs par jour, calendrier des\n  commandes, premières ouvertures de l'application, clients actifs et inactifs, funnel, alertes.\n- Installations : premières ouvertures de l'application vues par GoShip (ce ne sont pas les\n  installations des stores) et téléphones connus.\n- Activité : actifs le dernier jour, sur 7 jours et sur 30 jours, installations ouvertes, sessions,\n  clients actifs, inactifs (déjà vus, sans activité depuis 30 jours) et jamais vus dans l'application,\n  ouvertures par jour, rétention par mois de première ouverture (revenus le lendemain, à 7 jours, à\n  30 jours).\n- Stores : les rapports importés de la Google Play Console et d'App Store Connect, avec leur nom de\n  métrique d'origine, le dernier jour couvert et l'état de la synchronisation. Tant que les stores ne\n  sont pas branchés, la rubrique le dit.\n- Inscriptions : inscriptions par jour, par plateforme d'inscription, clients inscrits (cumul), profils\n  incomplets (nom, téléphone, pays ou ville manquant : pas de pré-alerte possible), comptes supprimés.\n- Commandes : une commande est un colis rattaché à un client, compté au jour de sa réception ; premières\n  commandes, clients ayant commandé, clients récurrents (deux commandes ou plus), clients sans commande,\n  délai médian avant la première commande.\n- Pré-alertes : pré-alertes par jour, clients avec une pré-alerte, pré-alertes devenues des colis,\n  créées dans l'application puis supprimées.\n- Funnel : première ouverture, début d'inscription, inscription, première pré-alerte, première commande,\n  étape par étape.\n- Santé : synchronisation des stores, événements ignorés sur 7 jours et leur raison (gestes de l'équipe,\n  plafonds atteints, heure de l'appareil invraisemblable…), volumes gardés, dernier événement reçu,\n  dernière agrégation, règles des alertes.\n\nLes règles de lecture : une donnée que le système ne suit pas dit « Non suivi » et sa raison, jamais\nzéro ; un taux calculé sur moins de 5 comptes est masqué ; une variation contre zéro s'écrit « — »,\njamais l'infini ; la fiabilité est « Temps réel », « Toutes les 15 minutes », « En constitution »\n(moins de 30 jours de données) ou « Indisponible » ; une métrique d'un store garde son nom d'origine.\nAucune donnée personnelle n'est montrée.\n\nLes alertes : les règles (baisse des comptes actifs, des inscriptions, des commandes, de la conversion ;\nrapports des stores en retard ; événements ignorés) naissent éteintes et sans seuil : elles attendent une\ndécision du propriétaire, et leurs seuils ne se changent pas depuis cet onglet. Le seul geste d'écriture\nde l'onglet est « Marquer comme vues ».\n\nD'où viennent les données : la base GoShip (inscriptions, colis, pré-alertes, en temps réel), les\névénements envoyés par l'application et l'espace client du site (seulement si la mesure est allumée ;\nle client peut l'éteindre dans son compte et « Ne pas me suivre » est respecté ; les gestes de l'équipe\nne sont jamais mesurés), et les rapports des stores importés par une tâche planifiée que le propriétaire\nallume. Quand un client supprime son compte, ses traces d'usage sont effacées.\n\nLes liens : les commandes et pré-alertes sont celles des onglets Colis et Pré-alertes ; les inscriptions\nsont les clients de l'onglet Clients ; App Intelligence ne change rien dans ces onglets, il les lit.\n\nQuestions types :\n- Comment fonctionne l'onglet App Intelligence ?\n- À quoi sert App Intelligence ?\n- Qui peut voir App Intelligence ?\n- Pourquoi je ne vois pas l'onglet App Intelligence ?\n- Quelles sont les rubriques d'App Intelligence ?\n- C'est quoi le funnel ?\n- C'est quoi la rétention ?\n- Que veut dire Non suivi dans App Intelligence ?\n- Pourquoi un taux est masqué ?\n- D'où viennent les chiffres des stores ?\n- Que compte une commande dans App Intelligence ?\n- Comment fonctionnent les alertes d'App Intelligence ?\n- L'équipe est-elle mesurée dans l'application ?",
     "decision_requise": false,
     "langue": "fr",
     "source": {
      "reference": "assets/js/app-intelligence.js",
      "type": "fichier_code"
     },
     "titre": "L'onglet App Intelligence : à quoi il sert, qui le voit, ses rubriques et ses chiffres"
    }
   ]
  },
  {
   "audience": "interne",
   "categorie": "tableau_de_bord",
   "dependances": [
    {
     "genre": "fichier",
     "obligatoire": true,
     "presente": true,
     "reference": "assets/js/assistant.js"
    },
    {
     "genre": "fichier",
     "obligatoire": true,
     "presente": true,
     "reference": "admin.html"
    }
   ],
   "id": "interne.assistant.utiliser",
   "module": "assistant",
   "permission_requise": "shipments.view",
   "sensibilite": "guide",
   "versions": [
    {
     "contenu": "À quoi il sert : répondre aux questions de l'équipe sur le tableau de bord et former les nouveaux. Il\ns'ouvre par le bouton de l'assistant dans la barre du haut ; le panneau indique le « Module ouvert »,\nc'est-à-dire l'onglet que vous regardez. L'assistant explique : il ne crée, ne modifie et n'envoie rien,\net ne fait jamais une opération à votre place.\n\nLes quatre façons d'aider :\n- Demander : posez une question sur ce module (comment faire, pourquoi la base refuse, quelle règle\n  s'applique). La réponse vient des fiches approuvées que votre rôle peut lire, en priorité celles de\n  l'onglet ouvert ; les fiches utilisées sont citées sous la réponse. Si plusieurs sujets correspondent,\n  il propose de choisir. Si aucune fiche vérifiée ne couvre la question, il le dit : demandez alors à un\n  gérant ou à l'administration.\n- Apprendre : les leçons du module de formation de l'onglet.\n- Guider : les étapes à suivre, une à une, avec le pourquoi de chacune.\n- S'entraîner : un questionnaire corrigé par la base (un nombre limité de tentatives par jour et par\n  module).\n\nCe qu'il sait : seulement ce qui a été écrit et approuvé dans l'onglet « Fiches de l'assistant ». Une\nfiche ou un module n'est servi qu'à un rôle qui a la permission qu'il demande : un employé ne reçoit pas\nles fiches de la comptabilité, par exemple. Il peut aussi lire, pour vous, certaines données que votre\nrôle a déjà le droit de voir (par exemple les colis à traiter), sans jamais en écrire.\n\nLa langue : il répond dans la langue du tableau de bord (FR, EN, ES, HT) quand une version de la fiche\nexiste dans cette langue.\n\nBien poser une question : nommez l'onglet et le geste (« comment encaisser un acompte ? », « comment\nfonctionne l'onglet App Intelligence ? »). Ne collez jamais de mot de passe ni de donnée personnelle d'un\nclient dans la question.\n\nNe pas confondre : l'assistant des clients (« Poser une question » sur le site et dans Mon compte) est un\nautre assistant, qui ne lit que les fiches publiques et celles des clients ; il peut ouvrir une demande\nd'aide « Parler à une personne ».\n\nQuestions types :\n- Comment fonctionne l'assistant de l'équipe ?\n- Que veulent dire Demander, Apprendre, Guider et S'entraîner ?\n- Pourquoi l'assistant n'a pas de réponse ?\n- L'assistant peut-il faire une opération à ma place ?\n- D'où viennent les réponses de l'assistant ?\n- Pourquoi l'assistant me propose plusieurs sujets ?\n- Comment l'assistant connaît l'onglet ouvert ?\n- Quelle différence entre l'assistant de l'équipe et celui des clients ?",
     "decision_requise": false,
     "langue": "fr",
     "source": {
      "reference": "assets/js/assistant.js",
      "type": "fichier_code"
     },
     "titre": "L'assistant de l'équipe : Demander, Apprendre, Guider et S'entraîner"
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
     "reference": "clients"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.clients_soldes"
    },
    {
     "genre": "permission",
     "obligatoire": true,
     "presente": null,
     "reference": "clients.view"
    }
   ],
   "id": "interne.clients.onglet",
   "module": "clients",
   "permission_requise": "clients.view",
   "sensibilite": "guide",
   "versions": [
    {
     "contenu": "À quoi il sert : retrouver un client, lire sa situation (colis, factures, solde) et partir de lui pour\nagir. Qui l'ouvre : la permission de voir les clients (clients.view). Les montants ne s'affichent\nqu'avec le droit de voir les factures ; le numéro du document d'identité, seulement avec le droit de\nmodifier les clients (clients.edit).\n\nLa liste : identifiant (code GSE suivi de chiffres) et date d'inscription, nom, colis en cours, poids\nen cours, dernière activité et, avec le droit de voir les factures, facturé, payé et solde. Ces chiffres\nviennent de la base. Le chiffre à côté de « Clients » dans le menu est le nombre de clients inscrits.\n\nChercher, filtrer, trier : recherche par code client, nom, téléphone, e-mail ou ville. Filtre : tous,\navec des colis en cours, avec un solde à payer. Tri : inscrits récemment, activité récente, solde le\nplus élevé, le plus de colis en cours, nom de A à Z.\n\nLes attributs d'un client (sa fiche) : identifiant GSE, nom, date d'inscription, langue (celle de ses\nmessages, factures et étiquettes), téléphone, e-mail, adresse, ville, pays, sexe et type de document\n(passeport ou cédula) donnés à l'inscription, numéro du document (donnée sensible), situation (colis en\ncours, poids, facturé, payé, solde, dernière activité), ses derniers colis, ses factures et leurs\npaiements. Le client ne modifie ni son sexe, ni son document après l'inscription.\n\nLes gestes depuis la fiche (selon le rôle) : « Ses colis » (onglet Colis filtré sur lui), « Ses\nfactures » (ses factures), « + Colis » (enregistrement d'un colis déjà rempli avec lui).\n\nProfil incomplet : un client inscrit avec Google peut manquer de pays, ville ou téléphone. Tant que son\nprofil n'est pas complet (nom, téléphone, pays, ville), il ne peut pas annoncer de pré-alerte ; son\nespace et l'application lui demandent de le compléter.\n\nComptes supprimés : un client qui supprime son compte depuis l'application voit son profil vidé\n(« Compte supprimé »), mais son code client, ses colis livrés et ses factures restent. La suppression\nest refusée tant qu'un colis n'est pas livré ou qu'une facture a un solde.\n\nLe rôle d'un compte de l'équipe ne se change pas ici : c'est l'onglet Équipe.\n\nProtéger les données : téléphone, adresse, e-mail, date de naissance et document sont des données\npersonnelles. Ne les donner qu'au client lui-même après avoir vérifié son identité, jamais à un tiers.\nL'adresse du profil n'est jamais imprimée sur une étiquette.\n\nQuestions types :\n- Comment fonctionne l'onglet Clients ?\n- Comment trouver un client ?\n- Comment voir le solde d'un client ?\n- Comment voir les colis d'un client ?\n- Comment enregistrer un colis pour un client ?\n- Pourquoi je ne vois pas le numéro de document ?\n- Pourquoi un client ne peut pas faire de pré-alerte ?\n- Que veut dire profil incomplet ?\n- Que se passe-t-il quand un client supprime son compte ?\n- Quels sont les attributs d'un client ?",
     "decision_requise": false,
     "langue": "fr",
     "source": {
      "reference": "assets/js/admin.js",
      "type": "fichier_code"
     },
     "titre": "L'onglet Clients : la liste, la fiche d'un client, ses attributs et ses liens"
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
     "reference": "colis"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.modifier_colis"
    },
    {
     "genre": "permission",
     "obligatoire": true,
     "presente": null,
     "reference": "shipments.edit"
    }
   ],
   "id": "interne.colis.corriger",
   "module": "colis",
   "permission_requise": "shipments.edit",
   "sensibilite": "guide",
   "versions": [
    {
     "contenu": "Corriger les informations d'un colis avec un motif, gérer ses numéros de suivi associés, imprimer l'étiquette et savoir pourquoi on ne supprime presque jamais.\n\nModifier, c'est passer par la même porte : « Modifier » (fiche du colis ou bouton « Modifier les informations du colis ») rouvre le formulaire du colis. À l'enregistrement, la base refait tous ses contrôles : le prix est recalculé par elle à partir du poids et du tarif, la ville reste obligatoire, un poids saisi est toujours supérieur à 0 et au plus 10 000 lb. Le champ « Motif de la modification » est facultatif mais gardé au journal : écrivez-le dès que vous corrigez une erreur (par exemple « poids corrigé à la pesée »).\n\nCe qui demande plus de droits : Fixer le prix à la main ou appliquer un tarif particulier demande la permission de modifier les factures. Quitter un prix fixé à la main, changer le tarif ou effacer le poids demandent un poids. Le statut ne se change jamais par « Modifier » : il a sa propre fenêtre « Mettre à jour ».\n\nLe numéro principal et les numéros associés : Le « N° de suivi du vendeur » est le numéro principal, celui qu'on lit sur le carton à la réception. Quand le colis a changé de transporteur en route (par exemple un transporteur international, puis un autre pour le dernier kilomètre), on ajoute les autres numéros dans la section « Numéros de suivi » de la fiche : numéro, transporteur (facultatif), type (initial, intermédiaire, dernier kilomètre) et note. Un numéro n'appartient qu'à un seul colis : la base refuse un numéro déjà lié ailleurs. Si le numéro principal change, l'ancien devient un numéro associé : rien n'est perdu.\n\nRetirer un numéro, jamais l'effacer : Un numéro associé ne s'efface pas : il se retire, avec un motif, et reste visible dans l'historique. Le « N° de commande du commerçant » (commande SHEIN, Amazon…) est un champ distinct : ce n'est pas un numéro de suivi, et la base refuse une commande égale à un numéro de suivi.\n\nL'étiquette : « Étiquette » (ou « Imprimer l'étiquette d'expédition ») imprime l'étiquette 4×6 : code-barres du numéro, QR code du suivi, destination, adresse de livraison du colis si elle est saisie, et la date d'enregistrement du colis (jamais la date d'impression). L'adresse personnelle du profil du client n'y figure jamais. Le poste de scan relit ce code-barres et ce QR à chaque étape : une étiquette abîmée se réimprime.\n\nSupprimer : presque jamais : Supprimer un colis (« Supprimer ce colis ») est réservé à l'administration et efface le colis et son historique ; le journal d'audit en garde la trace. Une erreur de saisie se corrige par « Modifier », une mauvaise étape par une correction motivée. Ne demandez une suppression que pour un doublon ou un colis enregistré par erreur, jamais pour cacher une erreur.\n\nPas à pas :\n1. Ouvrez la fiche du colis et cliquez sur « Modifier ».\n2. Corrigez le champ faux (poids, contenu, destination, adresse de livraison…).\n3. Écrivez le motif de la modification.\n4. Cliquez sur « Enregistrer le colis » et lisez le message de la base.\n5. Pour un autre numéro de suivi, ouvrez la section « Numéros de suivi » de la fiche et cliquez sur l'ajout.\n6. Saisissez le numéro, le transporteur si vous le connaissez, le type et une note, puis « Enregistrer ».\n7. Pour un numéro associé faux, choisissez de le retirer et écrivez le motif.\n8. Réimprimez l'étiquette depuis la fiche si une information imprimée a changé.\n\nQuestions types :\n- Comment modifier un colis ?\n- Comment corriger le poids d'un colis ?\n- Comment ajouter un autre numéro de suivi ?\n- Comment retirer un numéro de suivi ?\n- Quelle est la différence entre numéro de suivi et numéro de commande ?\n- Comment réimprimer une étiquette ?\n- Peut-on supprimer un colis ?\n- Pourquoi la base refuse ce numéro de suivi ?",
     "decision_requise": false,
     "langue": "fr",
     "source": {
      "reference": "assets/js/admin.js",
      "type": "fichier_code"
     },
     "titre": "Modifier un colis, ses numéros de suivi et son étiquette"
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
     "reference": "colis"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.creer_colis"
    },
    {
     "genre": "permission",
     "obligatoire": true,
     "presente": null,
     "reference": "shipments.create"
    }
   ],
   "id": "interne.colis.enregistrer",
   "module": "colis",
   "permission_requise": "shipments.create",
   "sensibilite": "guide",
   "versions": [
    {
     "contenu": "Ce que la base décide (prix, statut, facture), ce que vous saisissez, et pourquoi chaque champ compte pour le client.\n\nCe que la base décide pour vous : Quand vous enregistrez un colis, la base de données calcule elle-même son prix (poids × tarif en vigueur), pose son statut de départ et crée sa facture. Le champ « Prix du colis » du formulaire n'est qu'un aperçu : un prix envoyé par la page est ignoré. Le tarif proposé est celui en vigueur (une promotion peut être allumée par l'administration) ; un autre tarif est un « tarif particulier », réservé à qui peut modifier les factures.\n\nLe frais de service ne naît pas avec le colis : La facture créée à l'enregistrement n'a pas de frais de service. Ils s'appliquent plus tard, une seule fois par facture : quand on regroupe des factures (case « Appliquer le frais de service ») ou quand on encaisse (question Oui / Non). Si les frais sont déjà sur la facture, ils ne s'ajoutent jamais une seconde fois.\n\nDestination et lieu de réception : Le pays de destination et la ville de livraison sont deux champs distincts et obligatoires ; pour Haïti et la République dominicaine, la ville se choisit dans la liste. Le lieu de réception (où le colis est reçu : Miami, Santo Domingo…) est obligatoire : sans lui, la base refuse le colis. Le client le lit dans son e-mail, par exemple « Colis reçu à Miami ».\n\nPoids, prix fixé à la main, étiquette : Au prix calculé, le poids est obligatoire, supérieur à 0 et au plus 10 000 lb ; on n'écrit jamais 0 pour un poids inconnu. « Fixer le prix à la main » (forfait, accord particulier) demande la permission de modifier les factures, et le poids devient alors facultatif. L'étiquette imprime l'adresse de livraison du colis si elle est saisie, jamais l'adresse personnelle du profil du client, et la date d'enregistrement du colis.\n\nPas à pas :\n1. Cliquez sur « Enregistrer un colis » dans la barre du haut.\n2. Choisissez le client (son code GSE ou son nom).\n3. Décrivez le contenu ; ajoutez l'expéditeur (magasin) et le numéro de suivi du vendeur s'ils sont connus.\n4. Saisissez le poids en livres et vérifiez l'aperçu du prix.\n5. Choisissez le service, le pays de destination et la ville de livraison ; l'adresse de livraison seulement si le colis est livré à une adresse.\n6. Indiquez le lieu de réception.\n7. Ajoutez si besoin un message pour le client, puis cliquez sur « Enregistrer le colis ».\n8. Ouvrez la fiche du colis et imprimez l'étiquette.\n\nQuestions types :\n- Comment enregistrer un colis ?\n- Comment recevoir un colis à l'entrepôt ?\n- Qui calcule le prix du colis ?\n- Pourquoi le prix du formulaire ne change pas ?\n- Le lieu de réception est-il obligatoire ?\n- Comment fixer le prix à la main ?\n- Pourquoi il n'y a pas de frais de service sur la facture du colis ?\n- Que mettre si je ne connais pas le poids ?\n- Quelle adresse imprime l'étiquette ?",
     "decision_requise": false,
     "langue": "fr",
     "source": {
      "reference": "assets/js/admin.js",
      "type": "fichier_code"
     },
     "titre": "Enregistrer un colis à la réception"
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
     "reference": "colis"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.trouver_colis"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.modifier_colis"
    },
    {
     "genre": "permission",
     "obligatoire": true,
     "presente": null,
     "reference": "shipments.view"
    }
   ],
   "id": "interne.colis.onglet",
   "module": "colis",
   "permission_requise": "shipments.view",
   "sensibilite": "guide",
   "versions": [
    {
     "contenu": "À quoi il sert : retrouver un colis, savoir où il est, à qui il est et ce qui lui est arrivé, puis agir\n(statut, modification, facture, étiquette).\n\nQui peut quoi : voir les colis (shipments.view, toute l'équipe) ; enregistrer (shipments.create) ;\nmodifier (shipments.edit) ; changer le statut (shipments.change_status) ; corriger un statut (permission\nde corriger, motif obligatoire) ; supprimer (shipments.delete, administration).\n\nLes compteurs du haut : une carte par statut (Reçus, Emballés, Embarqués, Centre de distribution,\nTransférés à la succursale, Disponibles, Action requise, Livrés sur 30 jours) et Clients inscrits. Un\nclic sur une carte filtre la liste ; « Clients inscrits » ouvre l'onglet Clients.\n\nChercher et filtrer : numéro de colis, code client, nom ou numéro de suivi du vendeur (principal ou\nassocié). Filtres : statut (« Colis en cours » par défaut, « Tous les colis » ou un statut), service\n(aérien, maritime, terrestre), destination (Haïti, République dominicaine, États-Unis), date de\nréception (Reçus du… au…). « Réinitialiser les filtres » revient à la liste complète. Depuis la fiche\nd'un client, « Ses colis » filtre sur lui ; « Voir tous les colis » retire ce filtre.\n\nLes attributs d'un colis : numéro GoShip et code-barres, client (destinataire), expéditeur (magasin),\ncontenu, poids en livres, prix (calculé par la base, ou fixé à la main), tarif par livre, service,\npays de destination, ville de livraison, adresse de livraison (facultative, celle du colis, jamais\ncelle du profil), lieu de réception, numéro de suivi du vendeur (principal), numéros de suivi associés,\nnuméro de commande du commerçant, statut, date d'enregistrement, facture.\n\nLa fiche d'un colis (clic ou Entrée sur la ligne) : informations générales et code-barres,\ndestinataire, expéditeur, le colis, le parcours en sept étapes (Reçu, Emballé, Embarqué, Centre de\ndistribution, Transféré à la succursale, Disponible, Livré), l'historique complet (date, lieu, auteur,\nmessage de chaque événement), les numéros de suivi, et « Chez le transporteur » s'il est suivi. Un\nchamp que la base ne connaît pas n'est pas affiché. Boutons selon le rôle : « Mettre à jour »,\n« Modifier », « Voir la facture », « Étiquette ».\n\nAgir sur plusieurs colis : cocher des lignes (ou la case de l'en-tête) fait apparaître « Changer le\nstatut », « Imprimer les étiquettes », « Supprimer » (administration) et « Annuler la sélection ». La\nbase vérifie chaque colis : un colis qui ne peut pas suivre est refusé sans bloquer les autres.\n\nLes règles : le statut ne change que par un événement (fenêtre « Mettre à jour » ou poste de scan) ;\nune ligne d'historique ne se modifie jamais, une erreur se corrige par un événement « Correction » avec\nmotif ; les étapes internes (inspecté, consolidé, chargé) ne sont pas montrées au client ; supprimer\nefface le colis et son historique (le journal en garde la trace) : seulement pour un doublon.\n\nLes liens : enregistrer un colis crée sa facture (Factures), passe la pré-alerte à « reçue »\n(Pré-alertes) et prévient le client ; « Voir la facture » ouvre la facture ; « Chez le transporteur »\nvient du Suivi transporteurs ; chaque étape est comptée dans la Vue générale et Analytics.\n\nLes données du client (téléphone, adresse, e-mail) ne se donnent qu'au client lui-même, après avoir\nvérifié son identité.\n\nQuestions types :\n- Comment fonctionne l'onglet Colis ?\n- Comment trouver un colis ?\n- Comment lire la fiche d'un colis ?\n- Que veulent dire les cartes de statut ?\n- Comment filtrer les colis par statut ou par date ?\n- Comment changer le statut de plusieurs colis ?\n- Comment imprimer plusieurs étiquettes ?\n- Qui peut supprimer un colis ?\n- Quels sont les attributs d'un colis ?\n- Pourquoi je ne trouve pas un colis ?",
     "decision_requise": false,
     "langue": "fr",
     "source": {
      "reference": "assets/js/admin.js",
      "type": "fichier_code"
     },
     "titre": "L'onglet Colis : la liste, la recherche, la fiche d'un colis et les actions"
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
     "reference": "colis"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.changer_statut_colis"
    },
    {
     "genre": "permission",
     "obligatoire": true,
     "presente": null,
     "reference": "shipments.change_status"
    }
   ],
   "id": "interne.colis.statut",
   "module": "colis",
   "permission_requise": "shipments.change_status",
   "sensibilite": "guide",
   "versions": [
    {
     "contenu": "Les huit statuts, l'ordre qu'ils doivent suivre, l'action requise et sa résolution, la correction avec motif, le lieu de « Disponible » et les messages que la base envoie au client.\n\nLe statut ne change que par un événement : On ne modifie pas un statut comme un champ : on enregistre un événement (« Emballé », « Expédié », « Disponible »…). La base vérifie que cet événement suit le parcours, l'écrit dans l'historique, change le statut et prévient le client selon ses règles, le tout en une seule opération. Aucun autre chemin ne change un statut, même depuis la base.\n\nL'ordre du parcours : Reçu peut passer à Emballé ou directement à Embarqué. Emballé passe à Embarqué. Embarqué passe au Centre de distribution, à Transféré à la succursale ou à Disponible. Centre de distribution passe à Transféré à la succursale ou à Disponible. Transféré à la succursale passe à Disponible. Disponible passe à Livré. Livré est la fin du parcours. À tout moment avant la livraison, le colis peut passer en « Action requise ». La fenêtre ne propose que les statuts que la base accepte.\n\nAction requise et sa résolution : « Action requise » signale un colis bloqué (adresse à vérifier, paiement, document, colis abîmé…). Expliquez la raison dans le message pour le client ou dans la note interne. Quand le problème est réglé, l'événement « Action résolue » ramène le colis à l'étape où il était, ou à l'étape suivante permise. Un colis en action requise apparaît dans la liste « Colis à traiter » de la vue générale et dans la cloche des alertes.\n\nRevenir en arrière est une correction : Revenir à l'étape précédente (par exemple un colis marqué « Livré » par erreur) est une correction. Elle demande la permission de corriger et un motif interne obligatoire, par exemple « Marqué livré par erreur : le client n'est pas encore venu ». Elle est notée au journal avec votre nom ; l'étape annulée disparaît de ce que voit le client, mais reste dans l'historique interne.\n\nLe lieu et le message pour le client : Le lieu (par exemple Port-au-Prince) précise où l'étape a eu lieu. Pour « Disponible », indiquez l'agence où le client vient chercher son colis : le client le lit dans son message. Le message pour le client (facultatif) est visible dans son espace, par exemple « Retrait possible à partir de demain 10 h ». N'y écrivez jamais une donnée interne ou un avis sur le client.\n\nLes messages au client : La page n'envoie aucun message : c'est la base qui prévient le client (espace client, téléphone, e-mail, WhatsApp selon les règles) quand une étape publique est enregistrée. Le bouton « Messages au client » de la fenêtre montre ce qui a été envoyé et l'état de chaque envoi. Un envoi n'est dit « envoyé » ou « livré » que sur réponse du fournisseur ; une adresse e-mail bloquée affiche sa cause.\n\nPas à pas :\n1. Ouvrez la fiche du colis et cliquez sur « Mettre à jour ».\n2. Choisissez le nouveau statut parmi ceux proposés.\n3. Indiquez le lieu de l'étape ; pour « Disponible », l'agence de retrait.\n4. Ajoutez, si utile, un message pour le client.\n5. Pour revenir à l'étape précédente, écrivez le motif de la correction.\n6. Cliquez sur « Mettre à jour ».\n7. Si besoin, ouvrez « Messages au client » pour voir ce qui a été envoyé.\n8. Pour un lot de colis au même stade, cochez-les dans la liste et utilisez « Changer le statut ».\n\nQuestions types :\n- Comment changer le statut d'un colis ?\n- Dans quel ordre vont les statuts ?\n- Que veut dire action requise ?\n- Comment résoudre une action requise ?\n- Comment corriger un colis marqué livré par erreur ?\n- Comment revenir à l'étape précédente ?\n- Le client est-il prévenu quand je change le statut ?\n- Où voir les messages envoyés au client ?\n- Quel lieu mettre pour Disponible ?\n- Pourquoi ce statut n'est pas proposé ?",
     "decision_requise": false,
     "langue": "fr",
     "source": {
      "reference": "assets/js/admin.js",
      "type": "fichier_code"
     },
     "titre": "Mettre à jour le statut d'un colis"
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
     "reference": "communications"
    },
    {
     "genre": "fichier",
     "obligatoire": true,
     "presente": true,
     "reference": "assets/js/communications.js"
    },
    {
     "genre": "fichier",
     "obligatoire": true,
     "presente": true,
     "reference": "docs/communication-center/COMMUNICATION_CENTER_DECISION_CEO_2026-12-14.md"
    }
   ],
   "id": "interne.communications.onglet",
   "module": "communications",
   "permission_requise": "shipments.view",
   "sensibilite": "guide",
   "versions": [
    {
     "contenu": "L'état aujourd'hui : le Centre de communication est en préparation. Il est construit et éprouvé sur des\nbases d'essai seulement ; il n'est pas en service en production, n'est relié à aucun fournisseur et\nn'envoie aucun message réel. Le premier canal prévu est l'e-mail. Sa mise en service demandera une\ndécision écrite de la direction. L'onglet n'apparaît qu'aux comptes qui ont la permission de voir les\ncommunications.\n\nComment les clients sont prévenus en attendant : par le moteur de notifications de la base. Une étape\npublique d'un colis ou un événement de facturation crée la notification et ses envois (espace client,\npush, e-mail selon les règles) ; un travailleur de la base les envoie et lit les réponses des\nfournisseurs. Pour savoir ce qu'un client a reçu, ouvrez la fenêtre « Mettre à jour » du colis : le\nbloc des messages au client montre chaque envoi par canal et son état (en file d'envoi, remis au\nfournisseur, envoyé, livré, échec ou non envoyé, avec la raison : canal non configuré, coupé par le\nclient, pas d'adresse, adresse bloquée…). Aucun onglet n'envoie de message lui-même ; quand WhatsApp\nn'est pas configuré, le message peut être envoyé à la main depuis son propre WhatsApp.\n\nCe que contiendra l'onglet (pour s'y préparer) :\n- Vue générale : l'activité (événements reçus, en attente, en traitement, réussis, en échec ;\n  transmissions préparées, envoyées, livrées, en échec, incertaines), l'état de l'arrêt d'urgence et du\n  travailleur. Un chiffre que la base ne mesure pas est dit « non mesurable », jamais inventé.\n- Historique : les communications envoyées, avec recherche et filtres (canal, état).\n- Modèles transactionnels : les textes par canal et par langue (français, anglais, espagnol, créole),\n  avec leurs variables (numéro, facture, montant).\n- Consentements : qui accepte quels messages, par canal.\n- File et erreurs : les envois en attente ou en échec ; une reprise n'est jamais faite pour un envoi\n  incertain, pour ne pas envoyer deux fois.\n- Campagnes marketing : préparées, approuvées par une autre personne, avec un quota par canal ; aucun\n  envoi marketing réel sans avis juridique.\n- L'arrêt d'urgence : un interrupteur qui arrête tous les envois d'un coup.\nChaque geste y sera revérifié par la base, avec des permissions séparées (voir, gérer les modèles,\nvoir les consentements, relancer la file, gérer, approuver les campagnes, arrêt d'urgence).\n\nQuestions types :\n- Comment fonctionne l'onglet Communications ?\n- Le centre de communication est-il en service ?\n- Peut-on envoyer une campagne aux clients ?\n- Comment savoir si un client a reçu un message ?\n- Qui envoie les e-mails aux clients aujourd'hui ?\n- C'est quoi l'arrêt d'urgence des communications ?\n- Pourquoi je ne vois pas l'onglet Communications ?",
     "decision_requise": false,
     "langue": "fr",
     "source": {
      "reference": "assets/js/communications.js",
      "type": "fichier_code"
     },
     "titre": "L'onglet Communications (Centre de communication) : son état et ce qu'il contiendra"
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
     "reference": "connaissances"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.connaissance_approuver"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.connaissances_ecarts_lot"
    },
    {
     "genre": "fichier",
     "obligatoire": true,
     "presente": true,
     "reference": "assets/js/formation-modules.js"
    }
   ],
   "id": "interne.connaissances.onglet",
   "module": "connaissances",
   "permission_requise": "settings.manage",
   "sensibilite": "guide",
   "versions": [
    {
     "contenu": "À quoi il sert : décider de ce que l'assistant a le droit de dire. L'assistant des clients et celui de\nl'équipe ne répondent qu'avec des fiches approuvées ici ; l'assistant de l'équipe ne sert que les\nmodules de formation approuvés ici. Qui l'ouvre : la permission de gérer les réglages (settings.manage :\nadministration). Une fiche sensible (prix, règle de l'entreprise) ne s'approuve ou ne se retire que par\nun titulaire propriétaire.\n\nUne fiche : un texte sur un sujet, pour un public (public, client ou équipe, avec la permission\nnécessaire pour l'équipe), une classe (guide, procédure, sensible), une langue, une source et l'état de\nsa version (en attente, vérifiée, refusée, retirée). Une fiche est répétée telle quelle par\nl'assistant : la lire en entier avant de l'approuver. Les repères entre doubles accolades sont remplacés\npar la valeur du jour (par exemple le tarif en vigueur) : les garder tels quels.\n\nLa liste à revoir : chaque fiche en attente, pour qui, sa classe, sa langue, sa date et son état. Un clic\nouvre la fenêtre : texte, source, contrôles automatiques. « Approuver » ou « Refuser » demandent un motif ;\nune fiche qui porte un prix ou une règle demande aussi la référence de la décision écrite, sans accents\nni guillemets (par exemple « Decision proprietaire 26/12/2026 »). Approuver une nouvelle version retire\nd'office l'ancienne.\n\nModifier : « Modifier » écrit une nouvelle version, qui passe les contrôles automatiques puis attend\nd'être approuvée. L'auteur d'une version ne l'approuve pas lui-même, sauf le titulaire propriétaire.\nJamais d'adresse e-mail, de téléphone ni de code client dans une fiche.\n\nVersions approuvées : fiche par fiche, la version servie (la plus récente de chaque langue) et celles\nqu'elle remplace. « Retirer » arrête de servir une version (motif obligatoire, journalisé ; fiche\nsensible : le titulaire propriétaire).\n\nMises à jour du site (« préparer puis approuver ») : les fiches sont écrites avec le site et publiées\navec lui. L'encart compare les fiches publiées à la base : nouvelle, modifiée, modifiée ici (une version\nécrite à l'écran, jamais cochée d'office) ou identique. « Importer les fiches cochées » (motif\nobligatoire) les met EN ATTENTE : rien n'est servi avant l'approbation. L'encart reste caché si la base\nn'a pas cette fonction.\n\nLes modules de formation : en bas de l'onglet, combien de modules sont servis et combien attendent.\n« Importer les modules » transmet les modules publiés avec le site ; ils arrivent en brouillon. Un clic\nsur un module montre le résumé, les leçons, les étapes et leur pourquoi, le cas pratique, chaque question\navec sa bonne réponse et son explication. « Approuver » le rend visible dans Apprendre, Guider et\nS'entraîner pour les rôles concernés ; « Refuser » le retire. Motif d'au moins 5 caractères.\n\nLa santé : l'onglet signale les fiches dont une dépendance a disparu ou qui ne peuvent pas être servies.\n\nLes liens : ce qui est approuvé ici est ce que lit le panneau de l'assistant (bouton de la barre du\nhaut) et la fenêtre « Poser une question » du site et de Mon compte.\n\nQuestions types :\n- Comment fonctionne l'onglet Fiches de l'assistant ?\n- Comment approuver une fiche ?\n- Comment refuser une fiche ?\n- Comment modifier une fiche de l'assistant ?\n- Qui peut approuver une fiche sensible ?\n- Comment retirer une fiche approuvée ?\n- Comment importer les nouvelles fiches du site ?\n- Que veut dire modifiée ici ?\n- Comment approuver un module de formation ?\n- Pourquoi l'assistant ne répond pas à ma question ?\n- Pourquoi je ne peux pas approuver ma propre version ?",
     "decision_requise": false,
     "langue": "fr",
     "source": {
      "reference": "assets/js/connaissances.js",
      "type": "fichier_code"
     },
     "titre": "L'onglet Fiches de l'assistant : relire, approuver, modifier, retirer, importer les fiches et les modules"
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
     "reference": "equipe"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.changer_role"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.regler_promotion"
    },
    {
     "genre": "permission",
     "obligatoire": true,
     "presente": null,
     "reference": "users.view"
    }
   ],
   "id": "interne.equipe.onglet",
   "module": "equipe",
   "permission_requise": "users.view",
   "sensibilite": "guide",
   "versions": [
    {
     "contenu": "À quoi il sert : voir qui a accès au tableau de bord, donner les rôles, allumer la promotion sur le\ntransport et régler la double authentification. Qui peut quoi : voir l'équipe (users.view) ; donner un\nrôle (roles.manage : administration) ; promotion et double authentification obligatoire (settings.manage :\nadministration).\n\nLa liste : chaque membre, son rôle et un badge s'il a inscrit un appareil pour la double\nauthentification. Le tableau « Ce que chaque rôle peut faire » montre la liste des permissions de chaque\nrôle.\n\nLes rôles : chaque compte a un seul rôle (client, employé, gérant, administrateur). Un rôle ne sert qu'à\nlire sa liste de permissions ; la base vérifie la permission à chaque action. Par exemple, un employé\nenregistre et scanne des colis mais n'encaisse pas ; un gérant encaisse, facture et voit les rapports ;\nl'administration a tous les droits, dont les rôles et les réglages.\n\nDonner un rôle : la personne crée d'abord son compte sur le site. Puis l'administration saisit son\ne-mail, choisit le rôle et clique sur « Donner ce rôle ». Chaque changement est journalisé (qui, quand,\nancien et nouveau rôle). On ne peut pas changer son propre rôle. Pour retirer l'accès d'une personne\nqui part, donner le rôle « Client ». Aucun autre chemin ne change un rôle, même depuis la base.\n\nLa promotion sur le transport : « Allumer ou changer la promotion » : tarif de la promotion par livre,\ndernier jour (facultatif, inclus, heure de Santo Domingo ; vide = jusqu'à ce qu'on l'éteigne) et motif.\nTant qu'elle est allumée, chaque nouveau colis prend ce tarif (le formulaire du colis le propose) ; les\ncolis déjà enregistrés gardent leur prix. « Éteindre la promotion » revient au tarif normal.\n\nLa double authentification obligatoire : le bouton de la ligne « Double authentification obligatoire »\nla rend obligatoire pour toute l'équipe (il faut être soi-même connecté avec le code ; journalisé).\nEnsuite chaque membre doit inscrire son téléphone et taper le code à chaque connexion. Les permissions\ndes clients ne changent jamais.\n\nBonnes pratiques : le rôle le plus bas qui suffit ; jamais de compte partagé ; retirer l'accès le jour du\ndépart.\n\nLes liens : le rôle décide des onglets visibles et de ce que la base permet partout ; la promotion\nchange le tarif du formulaire de l'onglet Colis et la comptabilité garde le tarif de chaque envoi ; la\ndouble authentification s'applique à tout le tableau de bord.\n\nQuestions types :\n- Comment fonctionne l'onglet Équipe ?\n- Comment donner un rôle à un nouvel employé ?\n- Quelle différence entre employé, gérant et administrateur ?\n- Comment retirer l'accès d'un employé qui part ?\n- Comment allumer une promotion ?\n- Comment éteindre la promotion ?\n- La promotion change-t-elle le prix des anciens colis ?\n- Comment rendre la double authentification obligatoire ?\n- Peut-on changer son propre rôle ?\n- Où voir ce que chaque rôle peut faire ?",
     "decision_requise": false,
     "langue": "fr",
     "source": {
      "reference": "assets/js/admin.js",
      "type": "fichier_code"
     },
     "titre": "L'onglet Équipe : rôles, permissions, promotion sur le transport et double authentification"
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
     "reference": "factures"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.modifier_facture"
    },
    {
     "genre": "permission",
     "obligatoire": true,
     "presente": null,
     "reference": "invoices.edit"
    }
   ],
   "id": "interne.factures.corriger",
   "module": "factures",
   "permission_requise": "invoices.edit",
   "sensibilite": "guide",
   "versions": [
    {
     "contenu": "Modifier une facture émise avec un motif, ajouter ou retirer le frais de service, changer la balance, annuler une facture ou un paiement, et lire le contrôle de la facturation.\n\nUne facture remise ne se réécrit pas : Une facture déjà donnée au client ne se supprime jamais et ne se recalcule pas à l'affichage. Chaque correction passe par une fonction de la base, avec un motif gardé au journal, et chaque geste reste visible. Le rapport de contrôle signale ce qui paraît incohérent, mais ne corrige rien.\n\nModifier une facture émise : Depuis la fiche, « Détails » ouvre la facture : on peut changer l'échéance, la note, le lien de paiement et, pour une facture libre, le montant. Corriger un montant exige un motif d'au moins 5 caractères (par exemple « remise accordée au client ») ; la facture est alors marquée « rectifiée » et l'imprime. Les paiements ne sont jamais touchés, et le total ne descend jamais sous ce qui a déjà été payé.\n\nAjouter ou retirer le frais de service : « Ajouter le frais de service » et « Retirer le frais de service » (permission de modifier les factures) changent la facture par la base. Le frais n'est jamais appliqué deux fois : s'il y est déjà, l'écran dit « déjà inclus ». Le plus simple reste de répondre à la question Oui / Non au moment d'encaisser.\n\nChanger la balance : La balance (montant dû en plus) se change avec un motif d'au moins 5 caractères, gardé au journal. Elle ne descend jamais sous ce qui est déjà payé.\n\nAnnuler une facture : « Annuler » (permission d'annuler les factures) demande un motif. La facture n'est pas supprimée : elle garde son numéro, reste consultable et porte « Annulée ». Ses colis pourront être facturés à nouveau. Une facture qui a reçu de l'argent ne s'annule pas : il faut d'abord annuler son paiement.\n\nAnnuler un paiement : Un paiement enregistré ne se modifie jamais. En cas d'erreur (mauvais montant, mauvaise facture), on l'annule avec son motif (permission d'annuler les paiements) : il reste visible, barré, avec ce motif, et le reste à payer remonte d'autant. Puis on saisit le bon paiement. Les deux restent visibles : c'est voulu, la trace explique ce qui s'est passé.\n\nLe contrôle de la facturation : « Contrôler » (avec le droit de voir les rapports) ouvre la liste des anomalies : ce qui paraît incohérent dans la facturation. Pour chaque point, la correction se fait par le bon chemin : annuler et refacturer, annuler un paiement, ajouter ou retirer le frais. Chaque geste reste au journal.\n\nPas à pas :\n1. Ouvrez la fiche de la facture à corriger, puis « Détails ».\n2. Changez l'échéance, la note ou le lien ; pour corriger un montant, écrivez le motif (au moins 5 caractères).\n3. Cliquez sur « Enregistrer » et lisez le message de la base.\n4. Pour le frais de service, utilisez « Ajouter » ou « Retirer le frais de service ».\n5. Pour une erreur de paiement, ouvrez « Détails » : dans la section Paiements, cliquez sur « Annuler » à côté du paiement faux et écrivez le motif.\n6. Saisissez ensuite le bon paiement avec « Encaisser ».\n7. Pour annuler une facture sans paiement, cliquez sur « Annuler », écrivez le motif et confirmez.\n8. Chaque semaine, cliquez sur « Contrôler » et traitez chaque anomalie par le bon chemin.\n\nQuestions types :\n- Comment modifier une facture ?\n- Comment changer le montant d'une facture ?\n- Comment annuler une facture ?\n- Comment ajouter ou retirer le frais de service ?\n- Comment changer la balance ?\n- Comment annuler un paiement ?\n- Que veut dire facture rectifiée ?\n- À quoi sert le bouton Contrôler ?",
     "decision_requise": false,
     "langue": "fr",
     "source": {
      "reference": "assets/js/admin.js",
      "type": "fichier_code"
     },
     "titre": "Corriger, annuler et contrôler les factures"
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
     "reference": "factures"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.creer_facture"
    },
    {
     "genre": "permission",
     "obligatoire": true,
     "presente": null,
     "reference": "invoices.create"
    }
   ],
   "id": "interne.factures.creer",
   "module": "factures",
   "permission_requise": "invoices.create",
   "sensibilite": "guide",
   "versions": [
    {
     "contenu": "Les états d'une facture, la liste et ses filtres, la fiche, l'envoi par WhatsApp, et la création d'une facture : colis à facturer, échéance, balance, devise de paiement et lien de paiement.\n\nLa facture naît avec le colis : Quand un colis est enregistré, la base crée sa facture elle-même, sans frais de service. « Nouvelle facture » sert donc à facturer des colis qui n'ont pas de facture active (par exemple après une annulation), ou à créer une facture libre. Un colis déjà sur une facture active est refusé : on ne facture jamais deux fois le même colis.\n\nLes états d'une facture : La base stocke trois statuts (à payer, payée, annulée) et en déduit deux autres : « payée en partie » (un acompte reçu) et « en retard » (échéance passée avec un reste à payer). Le payé, le reste et l'état sont calculés par la base. Le grand total est arrêté à la création ; il ne change que par une correction motivée.\n\nLa liste et la fiche : Le filtre propose : à payer, payées en partie, en retard, toutes, payées, annulées ; « Afficher plus de factures » charge la suite. Avec le droit de voir les rapports, trois chiffres en haut : à encaisser, en retard, encaissé ce mois-ci. Un clic sur une ligne ouvre la fiche : lignes, paiements et montants, tous lus par la même règle que la facture imprimée. Les boutons de la fiche : « Encaisser », « Imprimer », « Détails », « WhatsApp », « Sortir des colis », « Annuler », selon l'état et votre rôle.\n\nLe bouton WhatsApp : Pour une facture avec un reste à payer et un client qui a un téléphone, « WhatsApp » ouvre WhatsApp avec un message déjà écrit dans la langue du client : son prénom, le numéro de facture, le montant à payer (et son équivalent dans sa devise) et le lien de paiement s'il existe. C'est vous qui envoyez le message depuis WhatsApp : relisez-le avant d'appuyer sur Envoyer.\n\nCréer une facture : Saisissez le code client : seuls les colis de ce client apparaissent, car une facture ne mélange jamais deux clients. Cochez les colis à facturer ; le montant est calculé à partir des colis cochés, sans frais de service (ils s'ajoutent au regroupement ou à l'encaissement). Indiquez l'échéance (« À payer avant le ») et, si besoin, une note pour le client. Le récapitulatif montre total colis, frais de service, balance ajoutée, grand total, déjà payé et reste à payer.\n\nLa balance : La balance est un montant que le client doit en plus (par exemple un ancien solde). Elle s'ajoute au total de la facture. Son motif est obligatoire dès qu'elle est inscrite ou changée, et il est gardé au journal. La balance ne descend jamais sous ce qui a déjà été payé.\n\nLa devise de paiement : La facture reste toujours en dollars. Si le client paie en gourdes (HTG) ou en pesos dominicains (DOP), choisissez sa devise : la facture montre aussi le montant dans cette devise. Le taux vient du taux vérifié de la comptabilité ; « Saisir le taux à la main » permet un autre taux, que la base refuse s'il est trop éloigné du taux vérifié. Ce taux n'entre dans aucune écriture : il sert seulement à dire combien payer.\n\nLe lien de paiement : Laissé vide, un lien PayPal est créé avec le montant : le client paie par carte Visa ou Mastercard. Vous pouvez aussi coller un lien Azul. Ne collez jamais un lien que vous ne connaissez pas.\n\nPas à pas :\n1. Ouvrez l'onglet « Factures » et choisissez le filtre (à payer, en retard…).\n2. Cliquez sur une facture pour ouvrir sa fiche et lire ses lignes, ses paiements et son reste.\n3. Pour une nouvelle facture, cliquez sur « Nouvelle facture ».\n4. Saisissez le code client, puis cochez les colis à facturer.\n5. Vérifiez le montant et le récapitulatif ; indiquez l'échéance.\n6. Si le client doit un ancien solde, inscrivez la balance et son motif.\n7. Choisissez la devise du client (USD, HTG ou DOP) ; ne saisissez un taux à la main que sur instruction.\n8. Laissez le lien de paiement vide pour un lien PayPal automatique, puis cliquez sur « Enregistrer ».\n9. Pour l'envoyer, cliquez sur « Imprimer » ou « WhatsApp » depuis la fiche, et relisez le message.\n\nQuestions types :\n- Comment créer une facture ?\n- Quels sont les états d'une facture ?\n- Pourquoi le colis a déjà une facture ?\n- Comment envoyer une facture par WhatsApp ?\n- C'est quoi la balance ?\n- Comment facturer en gourdes ou en pesos ?\n- D'où vient le taux de la devise de paiement ?\n- Comment mettre un lien de paiement ?\n- Que veut dire en retard ?",
     "decision_requise": false,
     "langue": "fr",
     "source": {
      "reference": "assets/js/admin.js",
      "type": "fichier_code"
     },
     "titre": "Lire la liste des factures et créer une facture"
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
     "reference": "factures"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.encaisser_facture"
    },
    {
     "genre": "permission",
     "obligatoire": true,
     "presente": null,
     "reference": "payments.create"
    }
   ],
   "id": "interne.factures.encaisser",
   "module": "factures",
   "permission_requise": "payments.create",
   "sensibilite": "guide",
   "versions": [
    {
     "contenu": "Enregistrer un paiement sur une facture : le frais de service, l'acompte, ce qui ne se modifie plus et comment corriger une erreur.\n\nUn paiement, une ligne : Chaque encaissement est une ligne de paiement, écrite seulement par la base. Un acompte suffit : la facture reste « à payer » pour le reste. Un trop-payé est refusé. Le statut de la facture, le montant payé et la date de paiement suivent les paiements : aucune page ne les écrit.\n\nLe frais de service à l'encaissement : La fenêtre « Encaisser » demande « Ajouter le frais de service ? » (Oui / Non) avant de confirmer. Avec Oui, les frais puis le paiement sont enregistrés dans la même opération. Si les frais sont déjà sur la facture, la fenêtre le dit : ils ne s'ajoutent jamais une seconde fois.\n\nCorriger une erreur : Un paiement enregistré ne se modifie ni ne se supprime. En cas d'erreur, on l'annule avec un motif, puis on saisit le bon : les deux restent visibles. Une facture qui a reçu de l'argent ne s'annule pas.\n\nPas à pas :\n1. Ouvrez la facture (onglet Factures, clic sur la ligne) et cliquez sur « Encaisser ».\n2. Répondez à « Ajouter le frais de service ? » par Oui ou Non.\n3. Vérifiez le récapitulatif : total, déjà payé, reste à payer.\n4. Saisissez le montant reçu, le moyen de paiement et la date de réception.\n5. Ajoutez la référence (n° de reçu, de transaction) si vous l'avez.\n6. Cliquez sur « Enregistrer le paiement ».\n\nQuestions types :\n- Comment encaisser un paiement ?\n- Comment enregistrer un acompte ?\n- Faut-il ajouter le frais de service à l'encaissement ?\n- Comment corriger un paiement faux ?\n- Peut-on modifier un paiement ?\n- Pourquoi la base refuse un trop-payé ?",
     "decision_requise": false,
     "langue": "fr",
     "source": {
      "reference": "assets/js/admin.js",
      "type": "fichier_code"
     },
     "titre": "Encaisser un paiement"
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
     "reference": "factures"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.creer_facture"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.enregistrer_paiement"
    },
    {
     "genre": "permission",
     "obligatoire": true,
     "presente": null,
     "reference": "invoices.view"
    }
   ],
   "id": "interne.factures.onglet",
   "module": "factures",
   "permission_requise": "invoices.view",
   "sensibilite": "guide",
   "versions": [
    {
     "contenu": "À quoi il sert : suivre ce que chaque client doit, encaisser, regrouper, corriger et envoyer les\nfactures. Qui peut quoi : voir (invoices.view), créer (invoices.create), modifier (invoices.edit),\nannuler une facture (permission d'annuler les factures), encaisser (payments.create), annuler un\npaiement (permission d'annuler les paiements), contrôler la facturation (reports.view). En pratique :\nl'administration et la gérance ; un employé n'encaisse pas.\n\nComment naît une facture : à l'enregistrement d'un colis, la base crée sa facture elle-même, sans frais\nde service. « Nouvelle facture » sert à facturer des colis sans facture active (après une annulation)\nou à faire une facture libre. Un colis déjà sur une facture active est refusé : jamais deux fois.\n\nLes attributs d'une facture : numéro, client, lignes (un colis par ligne, avec son prix et son tarif ;\naucun tarif par livre si le prix a été fixé à la main), frais de service (zéro ou appliqués une seule\nfois), balance (montant dû en plus, compris dans le total), grand total (arrêté à la création), payé,\nreste à payer, état, échéance, note pour le client, lien de paiement (PayPal automatique ou Azul),\ndevise de paiement (USD, HTG ou DOP, avec son taux), marque « rectifiée » si un montant a été corrigé,\nlien vers la facture qui la remplace après un regroupement.\n\nLes états : trois stockés (à payer, payée, annulée) et deux déduits (« payée en partie » si un acompte\nest reçu, « en retard » si l'échéance est passée avec un reste). Payé, reste et état sont calculés par\nla base ; écran, papier et espace du client montrent les mêmes montants.\n\nLa liste : filtre (à payer, payées en partie, en retard, toutes, payées, annulées) et « Afficher plus de\nfactures ». Avec le droit de voir les rapports : trois chiffres en haut (à encaisser, en retard,\nencaissé ce mois-ci). Le chiffre à côté de « Factures » dans le menu compte les factures à suivre.\n\nLa fiche (clic sur la ligne) : lignes, paiements et montants. Boutons selon l'état et le rôle :\n« Encaisser », « Imprimer », « Détails » (échéance, note, lien, montant d'une facture libre, paiements\net leur annulation), « WhatsApp » (message déjà écrit dans la langue du client, que l'on envoie soi-même),\n« Regrouper avec d'autres factures de ce client », « Sortir des colis », « Ajouter / Retirer le frais de\nservice », « Annuler ». Les gestes détaillés sont dans les fiches « Créer », « Encaisser », « Regrouper »\net « Corriger ».\n\nLes règles : une facture remise ne se supprime ni ne se recalcule ; chaque correction a un motif gardé\nau journal ; un paiement ne se modifie jamais, il s'annule ; une facture qui a reçu de l'argent ne\ns'annule pas ; le frais de service n'est jamais appliqué deux fois ; un trop-payé est refusé.\n\nLes liens : les colis viennent de l'onglet Colis (« Voir la facture » dans la fiche d'un colis) ; les\npaiements nourrissent « Encaissements » (Analytics, module Finances), les rapports, la Vue générale\n(facturé, derniers paiements) et la comptabilité (créance à la facture, revenu à l'encaissement) ; le\ntaux d'une devise de paiement vient des taux vérifiés de la Comptabilité ; le client voit ses factures\ndans son espace et l'application, et peut les payer par le lien.\n\nQuestions types :\n- Comment fonctionne l'onglet Factures ?\n- Comment lire la fiche d'une facture ?\n- Quels sont les attributs d'une facture ?\n- Pourquoi la facture du colis existe déjà ?\n- Que veut dire payée en partie ?\n- Qui peut encaisser une facture ?\n- Où voir les paiements d'une facture ?\n- Comment imprimer une facture ?\n- La facture apparaît-elle dans la comptabilité ?\n- Que veulent dire les trois chiffres en haut des factures ?",
     "decision_requise": false,
     "langue": "fr",
     "source": {
      "reference": "assets/js/admin.js",
      "type": "fichier_code"
     },
     "titre": "L'onglet Factures : la liste, les états, la fiche d'une facture, les actions et les liens"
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
     "reference": "factures"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.regrouper"
    },
    {
     "genre": "permission",
     "obligatoire": true,
     "presente": null,
     "reference": "invoices.create"
    }
   ],
   "id": "interne.factures.regrouper",
   "module": "factures",
   "permission_requise": "invoices.create",
   "sensibilite": "guide",
   "versions": [
    {
     "contenu": "Réunir sur une seule facture les colis d'un client, appliquer le frais de service une seule fois, ajouter un colis, et le chemin inverse : sortir des colis d'un regroupement.\n\nPourquoi regrouper : Un client qui a plusieurs colis a plusieurs factures (une par colis enregistré). Les regrouper donne une seule facture, plus simple à payer, et le frais de service n'y compte qu'une fois. Il faut la permission de créer et d'annuler des factures.\n\nCe que fait le regroupement : Les factures cochées, et les colis ajoutés, sont réunis sur une seule nouvelle facture. Les anciennes sont annulées et renvoient vers la nouvelle : rien n'est effacé. Chaque colis garde son prix. Seules les factures de colis sans aucun paiement se regroupent, et toujours d'un seul client.\n\nLe frais de service, une seule fois : La case « Appliquer le frais de service à la nouvelle facture » est cochée d'office : le frais s'ajoute une fois pour toute la facture, sur une ligne à part. Sans elle, il pourra s'ajouter à l'encaissement. Il ne s'applique jamais deux fois : s'il est déjà inclus, la base ne l'ajoute pas.\n\nAjouter un colis, encaisser, retirer : « Ajouter un colis » montre les colis du client qui peuvent rejoindre la facture : sans facture, ou sur une facture à payer sans aucun paiement (celle-ci entre alors avec eux). Dans la fenêtre, « Encaisser » enregistre le paiement d'une facture : payée, elle quitte la liste. « Retirer » l'enlève de la liste sans rien changer à la facture ; « Tout remettre » la remet. Le récapitulatif montre le nombre de colis, le sous-total, le frais (une fois) et la nouvelle facture.\n\nSortir des colis d'une facture : Le chemin inverse : « Sortir des colis » (fiche de la facture) fait passer les colis cochés sur leur propre facture ; les autres restent ensemble sur une seconde facture. L'ancienne est annulée et renvoie vers la nouvelle. Le frais de service reste sur la facture qui garde le regroupement ; celle des colis sortis n'en a pas (il pourra s'ajouter à l'encaissement). Le lien de paiement n'est pas recopié : un nouveau est posé. Seule une facture de colis à payer, sans paiement, se découpe ainsi.\n\nSortir et encaisser : « Sortir et encaisser » sort les colis puis ouvre aussitôt le paiement de la facture des colis sortis : pratique quand le client paie seulement les colis qu'il emporte. L'aperçu montre, avant de confirmer, la facture d'aujourd'hui, les colis qui sortent, ce qui reste et le total après la sortie.\n\nPas à pas :\n1. Ouvrez une facture à payer du client et cliquez sur « Regrouper avec d'autres factures de ce client ».\n2. Cochez les factures à réunir.\n3. Si un colis manque, cliquez sur « Ajouter un colis », cherchez-le et cliquez sur « Ajouter la sélection ».\n4. Laissez cochée « Appliquer le frais de service » sauf instruction contraire.\n5. Vérifiez le récapitulatif : nombre de colis, sous-total, frais, nouvelle facture.\n6. Cliquez sur « Regrouper ».\n7. Pour l'inverse, ouvrez la facture regroupée, cliquez sur « Sortir des colis » et cochez les colis qui sortent.\n8. Lisez l'aperçu, puis cliquez sur « Sortir du regroupement », ou « Sortir et encaisser » si le client paie tout de suite.\n\nQuestions types :\n- Comment regrouper des factures ?\n- Comment ajouter un colis à une facture ?\n- Comment sortir des colis d'une facture ?\n- Le frais de service compte-t-il une fois au regroupement ?\n- Que deviennent les anciennes factures après un regroupement ?\n- Comment encaisser seulement les colis que le client emporte ?",
     "decision_requise": false,
     "langue": "fr",
     "source": {
      "reference": "assets/js/admin.js",
      "type": "fichier_code"
     },
     "titre": "Regrouper des factures et sortir des colis d'une facture"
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
    }
   ],
   "id": "interne.prealertes.gerer",
   "module": "prealertes",
   "permission_requise": "shipments.edit",
   "sensibilite": "guide",
   "versions": [
    {
     "contenu": "La liste des achats annoncés par les clients, ses filtres, le passage automatique à « Reçue », et comment modifier ou supprimer une pré-alerte en attente avec un motif.\n\nUne pré-alerte, c'est une annonce : Le client annonce un achat depuis l'application ou son espace : magasin, contenu, mode, valeur, numéro de suivi du vendeur, numéro de commande et autres numéros de suivi. Ce n'est pas encore un colis : rien n'est reçu, aucun statut n'existe. L'onglet Pré-alertes liste ces annonces ; il ne fait que les lire, sauf la modification et la suppression.\n\nLes filtres et la recherche : La liste s'ouvre sur « En attente » ; les autres choix sont « Reçues », « Annulées » et « Toutes ». La recherche accepte le numéro de suivi, le magasin, le contenu ou le client. Le transporteur affiché (UPS, USPS, Amazon Logistics) n'apparaît que si la forme du numéro le prouve ; sinon, rien n'est deviné.\n\nLe passage à « Reçue » : Une pré-alerte passe toute seule à « Reçue » quand un colis est enregistré pour le même client avec le même numéro de suivi (ou l'un de ses autres numéros annoncés). Le bouton « Enregistrer le colis » de la ligne ouvre le formulaire du colis déjà rempli avec la pré-alerte. On ne marque jamais une pré-alerte « Reçue » à la main : c'est l'enregistrement du colis qui le fait.\n\nModifier une pré-alerte : Seule une pré-alerte en attente se modifie (permission de modifier les colis). La fenêtre « Modifier la pré-alerte » reprend magasin, mode, contenu, numéro de suivi, numéro de commande, valeur et autres numéros, avec les mêmes contrôles que lorsque le client l'a créée. Le motif est facultatif et gardé au journal. Le client voit la pré-alerte modifiée dans son espace et l'application ; un numéro de suivi changé est suivi à nouveau chez le transporteur.\n\nSupprimer une pré-alerte : La suppression demande la permission de supprimer et un motif obligatoire. Elle est refusée pour une pré-alerte déjà reçue. La pré-alerte disparaît de la liste, de l'espace du client et de l'application ; le journal d'audit en garde une copie complète avec le motif. Préférez modifier : une suppression se justifie pour un doublon ou une annonce faite par erreur.\n\nPas à pas :\n1. Ouvrez l'onglet « Pré-alertes » ; la liste montre les pré-alertes en attente.\n2. Cherchez par numéro de suivi, magasin, contenu ou client.\n3. Quand le carton est là, cliquez sur « Enregistrer le colis » sur la ligne.\n4. Pour corriger une annonce en attente, ouvrez sa modification et changez le champ faux.\n5. Écrivez le motif, puis « Enregistrer ».\n6. Pour un doublon, choisissez la suppression, écrivez le motif obligatoire et confirmez.\n7. Changez le filtre sur « Reçues » pour vérifier qu'un achat a bien été rapproché.\n\nQuestions types :\n- Comment modifier une pré-alerte ?\n- Comment supprimer une pré-alerte ?\n- Quand une pré-alerte passe à reçue ?\n- Peut-on marquer une pré-alerte reçue à la main ?\n- Comment chercher une pré-alerte ?",
     "decision_requise": false,
     "langue": "fr",
     "source": {
      "reference": "assets/js/prealertes.js",
      "type": "fichier_code"
     },
     "titre": "Suivre, modifier et supprimer les pré-alertes"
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
     "reference": "programmes"
    },
    {
     "genre": "permission",
     "obligatoire": true,
     "presente": null,
     "reference": "programs.view"
    },
    {
     "genre": "fichier",
     "obligatoire": true,
     "presente": true,
     "reference": "assets/js/programmes.js"
    }
   ],
   "id": "interne.programmes.onglet",
   "module": "programmes",
   "permission_requise": "programs.view",
   "sensibilite": "guide",
   "versions": [
    {
     "contenu": "À quoi il sert : suivre et régler les programmes de fidélité des clients. Qui peut quoi : lire\n(programs.view : administration et gérance) ; régler, publier, suspendre (permission de gérer les\nprogrammes : administration) ; corriger un solde de points (points.adjust) ; voir les anniversaires\n(permission des anniversaires). Un employé ne voit ni les programmes ni les dates de naissance.\n\nLes cinq rubriques : Anniversaires, Offre de bienvenue (GOship APP Welcome), Parrainages (GOship Refer),\nGOPOINTS et Avantages.\n\nRien n'est promis avant d'être acquis : chaque programme naît éteint ou en brouillon et ne promet rien au\nclient tant qu'il n'est pas complet et publié. Aucune valeur commerciale n'est écrite dans le code :\nl'équipe règle chaque programme. Un avantage « en attente » est dit en attente ; une opération annulée\nou remboursée avant validation annule l'avantage. Ne jamais promettre un avantage que l'écran ne montre\npas comme obtenu.\n\nAnniversaires : un message par client et par année, le jour même, dans la langue du client, par\nl'application et, si configurés, le push et l'e-mail ; jamais par WhatsApp. Aucun cadeau n'est promis\npar le message de base. Le client peut couper son message. Les dates de naissance sont protégées : elles\nvivent dans une table fermée et ne se donnent à personne.\n\nBienvenue et parrainage : ce sont des campagnes (nom, dates, récompense, opération qualifiante,\nlimites) qui passent de brouillon à publiée, et peuvent être suspendues, reprises ou terminées. Le\nparrainage écarte les cas douteux (même adresse ou même téléphone que le parrain, plafonds atteints) :\nils apparaissent comme cas à examiner ; un parrainage peut être refusé avec un motif.\n\nGOPOINTS : le solde est un registre ; chaque mouvement (gagné, utilisé, expiré, annulé) est une ligne\nqui ne se modifie jamais, et un solde n'est jamais négatif. Une erreur se corrige par « Corriger un\nsolde », avec un motif : une ligne de plus.\n\nAvantages : un avantage hors points (crédit d'expédition, réduction sur les frais de service, bonus,\navantage sur un prochain colis) est enregistré, pas appliqué : l'équipe l'applique à la main sur la\nfacture. La facturation n'est jamais modifiée automatiquement. La rubrique montre aussi les erreurs des\nprogrammes ; une erreur de programme ne bloque jamais une réception de colis ou un paiement.\n\nLes liens : les programmes réagissent à la réception d'un colis et au paiement d'une facture (et à leur\nannulation) ; le client voit ses points et avantages dans « Mes avantages » de son espace ; l'avantage\ns'applique dans l'onglet Factures.\n\nQuestions types :\n- Comment fonctionne l'onglet Programmes ?\n- Comment voir les points d'un client ?\n- Comment corriger un solde de GOPOINTS ?\n- Comment fonctionne le parrainage ?\n- C'est quoi l'offre de bienvenue ?\n- Les clients reçoivent-ils un message d'anniversaire ?\n- Comment appliquer un avantage sur une facture ?\n- Pourquoi un employé ne voit pas les programmes ?\n- Peut-on promettre une récompense à un client ?",
     "decision_requise": false,
     "langue": "fr",
     "source": {
      "reference": "assets/js/programmes.js",
      "type": "fichier_code"
     },
     "titre": "L'onglet Programmes : anniversaires, bienvenue, parrainage, GOPOINTS et avantages"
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
     "reference": "rapports"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.rapport_donnees"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.historique_modifications"
    },
    {
     "genre": "permission",
     "obligatoire": true,
     "presente": null,
     "reference": "reports.view"
    }
   ],
   "id": "interne.rapports.onglet",
   "module": "rapports",
   "permission_requise": "reports.view",
   "sensibilite": "guide",
   "versions": [
    {
     "contenu": "À quoi il sert : produire un document sur une période (colis, factures, paiements, clients, événements,\nactivité), l'imprimer ou en faire un PDF, et le refaire à volonté. Qui peut quoi : voir, imprimer, PDF\n(reports.view) ; créer et enregistrer (reports.create : administration et gérance) ; modifier et\nsupprimer un rapport enregistré (administration) ; historique des modifications (audit_logs.view :\nadministration seulement).\n\nUn rapport, c'est une question à la base : on choisit une période, deux filtres et un type ; la base\ncompte tout et rend les lignes page par page (50 à l'écran, jusqu'à 2 000 pour le papier). Rien n'est\ncalculé par la page.\n\nPériode : aujourd'hui, journalier, hebdomadaire (du lundi au dimanche), mensuel, trimestriel, annuel ou\npersonnalisée, en jours de Santo Domingo. Filtres : statut du colis (en attente, c'est-à-dire reçu ou\nemballé ; en transit ; disponible ; livré ; action requise) et paiement / facture (payé, impayé,\nannulé, supprimé). Type : rapport complet, colis, factures, paiements, clients, événements ou activité\ndu système. Puis « Afficher ».\n\nImprimer et PDF : le résultat montre ses chiffres clés et ses sections ; choisir la page (A4\nautomatique, portrait ou paysage), puis « Imprimer » ou « PDF ». Le papier porte un pied de page et\n« Page 2 / 5 ». Le PDF est celui de la fenêtre d'impression du navigateur ou de l'application de\nbureau. « Détails » montre les lignes ; « Fermer » revient au formulaire.\n\nCréer et enregistrer : « Créer un rapport » ouvre une fenêtre : nom, type, période, dates, filtres et\ndonnées à inclure (colis, factures, paiements, activités, clients, événements des colis, statistiques\nfinancières), puis « Générer le rapport ». « Enregistrer ce rapport » garde sa définition, pas ses\nchiffres : il se relit avec ses dates à chaque ouverture. Supprimer un rapport n'efface que lui, jamais\nles colis, factures ou paiements.\n\nFactures et colis supprimés : le filtre « supprimé » les lit dans le journal d'audit. Ils ne sont\njamais comptés dans le facturé.\n\nL'activité du système : le type « activité » lit le journal d'audit, ligne par ligne, en ne montrant que\nce que le rôle a le droit de voir.\n\nL'historique des modifications (administration) : chaque modification d'un colis ou d'une facture, avec\nqui, quand, l'ancienne et la nouvelle valeur, et le motif. Filtres : numéro de colis ou de facture,\ndates, objet (colis, factures), administrateur. Ce journal ne se modifie ni ne s'efface, et n'est\njamais montré au client.\n\nLes liens : les données viennent des onglets Colis, Factures et Clients et du journal ; pour comparer\ndeux périodes en courbes, c'est Analytics ; pour les états financiers, c'est la Comptabilité.\n\nQuestions types :\n- Comment fonctionne l'onglet Rapport ?\n- Comment faire un rapport mensuel ?\n- Comment imprimer un rapport en PDF ?\n- Comment enregistrer un rapport ?\n- Un rapport enregistré garde-t-il ses chiffres ?\n- Qui peut supprimer un rapport ?\n- Comment voir les factures supprimées ?\n- Comment savoir qui a modifié un colis ou une facture ?\n- Où est l'historique des modifications ?\n- Quels types de rapports existent ?",
     "decision_requise": false,
     "langue": "fr",
     "source": {
      "reference": "assets/js/admin.js",
      "type": "fichier_code"
     },
     "titre": "L'onglet Rapport : afficher, imprimer, enregistrer un rapport et l'historique des modifications"
    }
   ]
  },
  {
   "audience": "interne",
   "categorie": "tableau_de_bord",
   "dependances": [
    {
     "genre": "fichier",
     "obligatoire": true,
     "presente": true,
     "reference": "admin.html"
    },
    {
     "genre": "fichier",
     "obligatoire": true,
     "presente": true,
     "reference": "assets/js/admin.js"
    }
   ],
   "id": "interne.reglages.fenetre",
   "module": "reglages",
   "permission_requise": "shipments.view",
   "sensibilite": "guide",
   "versions": [
    {
     "contenu": "Les Réglages s'ouvrent par « Réglages » en bas du menu, par le menu d'affichage (« Tous les\nréglages… ») ou par le menu du compte. Ce sont des préférences de cet appareil : chaque membre règle\nles siennes, aucune donnée de l'entreprise n'y change.\n\nAffichage :\n- Apparence : claire, sombre ou celle du système.\n- Animations : les cartes qui apparaissent au défilement ; coupées d'office si le système demande moins\n  d'animations.\n- Période de la vue générale à l'ouverture : aujourd'hui, 7 ou 30 derniers jours, ce mois-ci, mois\n  précédent, cette année.\n- Lignes par page : 10, 25, 50 ou 100 (colis, clients, colis à traiter).\n- Colis « sans mouvement » : 3, 7, 14 ou 30 jours sans événement (chiffre, alerte et liste à traiter).\n- Menu latéral réduit : les icônes seulement.\n- Secondes dans l'horloge.\n- Notifications du poste de travail : une notification du système quand une alerte apparaît (action\n  requise, facture en retard…) et que la fenêtre n'est pas au premier plan.\n- « Rétablir l'affichage par défaut ».\n\nMon compte : e-mail, rôle, permissions, état de la double authentification ; « Inscrire un appareil »,\n« Voir ce que chaque rôle peut faire », « Se déconnecter ». Un rôle ne se change que depuis l'onglet\nÉquipe, par l'administration.\n\nPoste de scan : lieu de ce poste, mode et son, réglés dans l'onglet Scanner et gardés sur l'appareil ;\n« Ouvrir le poste de scan ».\n\nSystème : données mises à jour en direct ; périodes comptées en jours de Santo Domingo ; date et heure\naffichées, celles de l'appareil ; version de l'application ; raccourcis clavier : Ctrl / ⌘ + K pour la\nrecherche rapide, Ctrl / ⌘ + Maj + S pour le poste de scan, Échap pour fermer. Le tarif, les frais de\nservice, les statuts et les permissions vivent dans la base et ne se changent pas depuis cet écran.\n\nQuestions types :\n- Comment fonctionnent les réglages ?\n- Comment changer le nombre de lignes par page ?\n- Comment changer la période à l'ouverture ?\n- Comment régler le seuil sans mouvement ?\n- Comment réduire le menu ?\n- Comment recevoir des notifications sur mon ordinateur ?\n- Quels sont les raccourcis clavier ?\n- Les réglages changent-ils pour mes collègues ?\n- Peut-on changer le tarif dans les réglages ?",
     "decision_requise": false,
     "langue": "fr",
     "source": {
      "reference": "admin.html",
      "type": "fichier_code"
     },
     "titre": "Les Réglages du tableau de bord : affichage, mon compte, poste de scan et système"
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
    }
   ],
   "id": "interne.scanner.onglet",
   "module": "scanner",
   "permission_requise": "shipments.scan",
   "sensibilite": "guide",
   "versions": [
    {
     "contenu": "À quoi il sert : enregistrer les étapes des colis à la chaîne, avec un lecteur de codes, à la réception,\nau chargement, à l'arrivée et à la remise. Qui l'ouvre : la permission de scanner (shipments.scan).\nLe poste n'est qu'une porte de plus vers la même opération que la fenêtre « Mettre à jour » de la fiche\nd'un colis : aucune règle n'y vit, la base décide.\n\nCe que lit le poste : le code-barres de l'étiquette GoShip (le numéro du colis), le QR code de\nl'étiquette (le lien de suivi) et le numéro de suivi du vendeur imprimé sur le carton (principal ou\nassocié). Un scanner USB ou Bluetooth en mode clavier n'a rien à installer. On peut aussi taper le\nnuméro et cliquer sur « Rechercher ». Un code illisible est refusé tout de suite (« CODE INVALIDE »)\nsans rien demander à la base.\n\nLes réglages du poste : « Lieu de ce poste » (l'agence où l'on scanne, obligatoire pour « Disponible »,\ncar le client lit où retirer son colis) et « Son » (un bip différent pour un succès, une information,\nune erreur). Ils restent sur cet ordinateur ; Réglages > Poste de scan les montre. Dans l'application\nde bureau, chaque scan porte aussi le nom du poste.\n\nLes modes : « Consulter » (par défaut) affiche le colis et les opérations que la base permet ; on\nchoisit puis « Confirmer ». À utiliser pour un colis isolé, pour « Action requise » (une raison) et\n« Action résolue » (une décision). Les modes « Rapide : … à chaque scan » enregistrent la même\nopération pour chaque colis scanné, sans confirmation (par exemple tout un chargement) ; ils\nn'existent pas pour « Action requise » et « Action résolue ». Revenir à « Consulter » après le lot.\n\nLes opérations publiques (vues par le client) : Emballé, Expédié (embarqué), Arrivé au centre de\ndistribution, Transféré à la succursale, Disponible, Livré, Action requise, Action résolue. Les\nopérations internes (jamais montrées au client), seulement tant que le colis est reçu ou emballé :\nInspecté, Consolidé, Chargé. Une consultation n'écrit rien.\n\nLes messages : COLIS TROUVÉ ; COLIS DÉJÀ LIVRÉ ou ACTION REQUISE (lire la fiche avant d'agir) ; COLIS\nINTROUVABLE ; PAS ENCORE DE COLIS : PRÉ-ALERTE TROUVÉE (enregistrer le colis depuis l'annonce) ;\nPLUSIEURS PRÉ-ALERTES (choisir le bon client) ; ACTION NON AUTORISÉE (le rôle n'a pas ce droit) ; DÉJÀ\nFAIT (rien de neuf n'est écrit). « Derniers scans » garde la liste des scans de la session.\n\nAprès une coupure de réseau : chaque opération porte une clé unique ; renvoyée, la base rend le\nrésultat déjà enregistré sans jamais écrire deux fois. Ne pas rescanner avec une autre opération tant\nqu'on ne sait pas si la première est passée : lire la fiche du colis. Un scan échoué n'est jamais\nenregistré ni compté.\n\nLes liens : l'opération change le colis dans l'onglet Colis et son historique ; elle prévient le client\npour une étape publique ; une pré-alerte trouvée ouvre le formulaire du colis rempli (onglet\nPré-alertes) ; les scans sont comptés dans la Vue générale (bloc Poste de scan) et le module Scanner\nd'Analytics. Les étiquettes ne changent pas pour le poste : il relit celles déjà imprimées.\n\nQuestions types :\n- Comment fonctionne l'onglet Scanner ?\n- Quels codes lit le poste de scan ?\n- Faut-il installer le scanner ?\n- À quoi sert le lieu de ce poste ?\n- Quelle différence entre le mode Consulter et le mode Rapide ?\n- Quelles opérations sont internes ?\n- Que veut dire DÉJÀ FAIT ?\n- Que faire si le poste dit PRÉ-ALERTE TROUVÉE ?\n- Que faire après une coupure de réseau pendant un scan ?\n- Pourquoi CODE INVALIDE ?",
     "decision_requise": false,
     "langue": "fr",
     "source": {
      "reference": "assets/js/scanner.js",
      "type": "fichier_code"
     },
     "titre": "L'onglet Scanner en détail : codes lus, modes, opérations, messages et coupures de réseau"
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
   "audience": "interne",
   "categorie": "tableau_de_bord",
   "dependances": [
    {
     "genre": "onglet",
     "obligatoire": true,
     "presente": true,
     "reference": "suivi"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.supervision_suivi"
    },
    {
     "genre": "fonction",
     "obligatoire": true,
     "presente": null,
     "reference": "public.fiche_suivi_externe"
    },
    {
     "genre": "permission",
     "obligatoire": true,
     "presente": null,
     "reference": "tracking.view"
    }
   ],
   "id": "interne.suivi.onglet",
   "module": "suivi",
   "permission_requise": "tracking.view",
   "sensibilite": "guide",
   "versions": [
    {
     "contenu": "À quoi il sert : voir ce que disent les transporteurs (UPS, Amazon Logistics…) des achats annoncés par\nles clients, avant que le colis arrive chez nous. Qui l'ouvre : la permission de voir le suivi\n(tracking.view, l'équipe) ; le pilotage est réservé à l'administration (tracking.manage).\n\nComment le suivi naît : quand un client annonce un achat (pré-alerte) et que le suivi automatique est\nallumé, son numéro de suivi est inscrit chez un fournisseur de suivi qui interroge le transporteur. Le\nsystème relit régulièrement les suivis en cours et les termine quand l'achat est livré, arrivé chez\nnous (un colis porte ce numéro), sans nouvelles depuis longtemps ou terminé. L'administration peut\naussi suivre un numéro à la main.\n\nLa règle d'or : cet onglet ne change jamais le statut d'un colis GoShip et ne rapproche rien tout seul.\n« Livré » chez le transporteur veut dire déposé à notre entrepôt selon lui, jamais « Reçu » chez nous :\nseul l'enregistrement par l'équipe fait d'un achat un colis reçu. Ne dites jamais à un client que son\ncolis est reçu parce que le transporteur l'a livré.\n\nSanté du suivi : dit si le service fonctionne (quota restant, arrêt et sa raison, retard de lecture,\nerreurs).\n\nÀ surveiller : les achats en attente qui demandent une action, une raison par achat : « Livré, pas\nreçu » (livré par le transporteur depuis plus de trois jours, sans réception), « Reçu chez un autre\nclient » (que celui de la pré-alerte), « Incident » chez le transporteur, « Numéro refusé », « Sans\nnouvelles » depuis 30 jours. Pour chacun : retrouver le carton à l'entrepôt, puis l'enregistrer depuis\nsa pré-alerte, ou contacter le client si le numéro est faux.\n\nTous les suivis : recherche (numéro, magasin, client), suivi (en cours, terminés), statut chez le\ntransporteur (pas encore de nouvelles, annoncé, en route, en cours de livraison, livré, incident,\ntentative échouée, retourné) et état (en attente, suivi, arrêté, en erreur), 50 lignes par page.\n\nLa fiche d'un suivi (clic sur la ligne) : les événements du transporteur, les appels faits pour ce\nnuméro, les achats (pré-alertes) et les colis liés. Les noms des clients ne s'affichent qu'avec le droit\nde voir les clients.\n\nLe pilotage (administration) : « Arrêter le suivi », « Reprendre le suivi », « Plafond mensuel »\n(combien de pré-alertes suivies par mois, au plus) et « Suivre un numéro » (avec le quota restant).\nChaque geste demande un motif d'au moins 5 caractères, gardé au journal.\n\nLes liens : les achats viennent de l'onglet Pré-alertes ; la fiche d'un colis a une section « Chez le\ntransporteur » ; le client voit ce suivi dans son espace (« Mes colis en route ») seulement si le\nfournisseur est vérifié et actif ; les alertes « livré » ou « incident » du transporteur peuvent être\nenvoyées au client par l'application.\n\nQuestions types :\n- Comment fonctionne l'onglet Suivi transporteurs ?\n- Le statut du transporteur change-t-il le statut GoShip ?\n- Livré par le transporteur veut-il dire reçu ?\n- Que veut dire livré pas reçu ?\n- Que faire pour un numéro refusé ?\n- Comment lire la fiche d'un suivi ?\n- Comment arrêter ou reprendre le suivi ?\n- C'est quoi le plafond mensuel du suivi ?\n- Comment suivre un numéro à la main ?\n- Pourquoi je ne vois pas le nom du client dans le suivi ?",
     "decision_requise": false,
     "langue": "fr",
     "source": {
      "reference": "assets/js/supervision.js",
      "type": "fichier_code"
     },
     "titre": "L'onglet Suivi transporteurs : santé, à surveiller, tous les suivis, fiche et pilotage"
    }
   ]
  },
  {
   "audience": "interne",
   "categorie": "tableau_de_bord",
   "dependances": [
    {
     "genre": "fichier",
     "obligatoire": true,
     "presente": true,
     "reference": "assets/js/api.js"
    },
    {
     "genre": "fichier",
     "obligatoire": true,
     "presente": true,
     "reference": "admin.html"
    },
    {
     "genre": "fichier",
     "obligatoire": true,
     "presente": true,
     "reference": "outils/migrations.txt"
    }
   ],
   "id": "interne.systeme.schema",
   "module": "systeme",
   "permission_requise": "shipments.view",
   "sensibilite": "guide",
   "versions": [
    {
     "contenu": "Le système GoShip Express est fait de plusieurs pièces qui parlent toutes à une seule base de données.\nRetenir ce schéma aide à comprendre pourquoi un geste fait dans un onglet apparaît ailleurs.\n\n1. Les écrans (ce que les gens utilisent)\n- Le site public : les pages de présentation, en quatre langues (français, anglais, espagnol, créole),\n  le suivi d'un colis par son numéro, la fenêtre « Poser une question » (l'assistant des clients).\n- L'espace client « Mon compte » sur le site : ses colis, ses factures, ses achats annoncés\n  (pré-alertes), ses avantages, ses demandes d'aide.\n- L'application mobile des clients (Android et iOS) : le même espace client sur téléphone. Elle lit\n  et écrit par les mêmes fonctions que le site ; elle ne contient aucune règle à elle.\n- Le tableau de bord de l'équipe : les onglets Opérations, Finance et Gestion.\n- L'application de bureau (Windows et macOS) : une simple fenêtre autour du tableau de bord en ligne ;\n  elle ajoute l'impression directe et le nom du poste dans les scans, rien d'autre.\n\n2. La base de données (le cœur)\nTout est rangé dans une seule base. Les principales tables : les clients, les colis et leur historique\nd'événements, les pré-alertes, les factures et leurs lignes, les paiements, les notifications et leurs\nenvois, le journal d'audit, la comptabilité, les programmes de fidélité, les fiches de l'assistant et\nles modules de formation.\nLes règles de l'entreprise vivent dans la base, pas dans les pages : le prix d'un colis, son statut de\ndépart, l'ordre des statuts, la création de la facture, les frais de service, les doublons, les\npermissions et le journal. Une page n'est qu'une fenêtre : si elle envoie un prix ou un statut\ninterdit, la base le refuse. C'est pourquoi le même geste donne le même résultat depuis le tableau de\nbord, l'application ou le poste de scan.\nLes permissions : chaque compte a un rôle (client, employé, gérant, administrateur) et chaque rôle une\nliste de permissions. La base vérifie la permission à chaque lecture et à chaque écriture. Un bouton\ncaché dans une page n'est qu'un confort d'affichage.\nLe journal d'audit garde qui a fait quoi, quand, et avec quel motif. Il ne se modifie ni ne s'efface.\n\n3. Le parcours d'un colis à travers le système\n- Le client annonce un achat (pré-alerte) depuis l'application ou son espace. Si le suivi des\n  transporteurs est allumé, son numéro est suivi chez le transporteur.\n- Le colis arrive à l'entrepôt : l'équipe le scanne ou l'enregistre. La base calcule le prix, pose le\n  statut « Reçu », crée la facture (sans frais de service) et passe la pré-alerte à « reçue ».\n- Chaque étape (emballé, expédié, disponible, livré…) est un événement écrit par la base, la seule\n  porte qui change un statut. Le poste de scan et la fenêtre « Mettre à jour » passent par cette porte.\n- Les étapes publiques déclenchent les notifications au client.\n- La facture est encaissée : chaque paiement est une ligne ; la facture passe à « payée » toute seule.\n- La comptabilité suit : une créance dès la facture, un revenu à l'encaissement, écrits par la base.\n- Les chiffres de la vue générale, d'Analytics, des rapports et de la comptabilité sont relus dans la\n  base : aucun ne se recalcule dans une page.\n\n4. Les notifications\nUne étape publique d'un colis ou un événement de facturation crée, dans la même opération, une\nnotification et un envoi par canal (espace client, push sur le téléphone, e-mail, WhatsApp selon les\nrègles). Un travailleur de la base envoie chaque minute ce qui attend et lit les réponses des\nfournisseurs. Un envoi n'est dit « envoyé » ou « livré » que sur la réponse du fournisseur. Aucune page\nn'envoie de message elle-même : ni le tableau de bord, ni l'espace client, ni l'application.\n\n5. Les services extérieurs\n- Un fournisseur d'e-mails envoie les e-mails et dit s'ils sont livrés, refusés ou bloqués.\n- Le service de notifications des téléphones envoie les push et accuse leur réception.\n- Un fournisseur de suivi lit chez les transporteurs (UPS, Amazon…) ce qu'ils disent des achats\n  annoncés. Ce qu'il dit ne change jamais un statut GoShip : « livré » chez le transporteur n'est jamais\n  « reçu » chez nous.\n- Un lien PayPal (carte Visa ou Mastercard) ou Azul peut être posé sur une facture pour payer en ligne.\n- Un anti-robot protège la fenêtre de l'assistant des visiteurs.\n\n6. L'assistant GoShip AI\nDeux assistants : celui des clients (sur le site et dans Mon compte) et celui de l'équipe (le bouton\nde la barre du haut du tableau de bord). Ils ne répondent qu'avec les fiches approuvées dans l'onglet\n« Fiches de l'assistant », et seulement celles que le rôle a le droit de lire. L'assistant de l'équipe\nsert aussi les modules de formation approuvés (Apprendre, Guider, S'entraîner). Les fiches et les\nmodules sont écrits dans le dépôt du site, publiés avec lui, puis importés et approuvés dans le\ntableau de bord. L'assistant explique ; il ne fait jamais une opération à la place de quelqu'un.\n\n7. Les autres pièces\n- La comptabilité (partie double, en pesos dominicains) se nourrit seule des factures et paiements.\n- Les programmes (anniversaires, bienvenue, parrainage, GOPOINTS) réagissent aux réceptions et aux\n  paiements, sans jamais bloquer l'opération.\n- App Intelligence, réservé au propriétaire, lit l'usage de l'application et les rapports des stores.\n- La surveillance : la base envoie un signal de bonne santé régulier ; une sauvegarde chiffrée de la\n  base est faite chaque jour, vérifiée et éprouvée par une restauration sur une base jetable.\n- Le site est publié automatiquement à chaque changement validé ; l'application de bureau signale\n  quand une nouvelle version du site ou de l'application est disponible.\n\n8. Les modes de la page\nLa même page fonctionne en mode réel (la vraie base), en mode démonstration (données fictives gardées\ndans le navigateur, sur un ordinateur de test seulement) ou éteinte (en ligne sans configuration : la\npage le dit et n'essaie rien). Les onglets qui n'ont pas de copie de démonstration, comme la\ncomptabilité ou App Intelligence, disent qu'ils n'ont pas de données plutôt que d'inventer des chiffres.\n\nQuestions types :\n- Comment fonctionne le système GoShip ?\n- Quel est le schéma du système ?\n- Comment les différentes parties du système sont-elles connectées ?\n- Où sont gardées les données ?\n- Qui calcule le prix d'un colis ?\n- Pourquoi la base refuse mon action ?\n- Comment un colis devient une facture puis entre en comptabilité ?\n- Qui envoie les messages aux clients ?\n- Comment fonctionne l'application mobile avec le tableau de bord ?\n- C'est quoi l'application de bureau ?\n- Comment l'assistant sait ce qu'il dit ?\n- Quels services extérieurs utilise GoShip ?\n- Le suivi du transporteur change-t-il le statut du colis ?\n- Comment sont faites les sauvegardes ?\n- C'est quoi le mode démonstration ?",
     "decision_requise": false,
     "langue": "fr",
     "source": {
      "reference": "CLAUDE.md",
      "type": "documentation"
     },
     "titre": "Le schéma du système GoShip Express et toutes ses connexions"
    }
   ]
  },
  {
   "audience": "interne",
   "categorie": "tableau_de_bord",
   "dependances": [
    {
     "genre": "fichier",
     "obligatoire": true,
     "presente": true,
     "reference": "assets/js/admin.js"
    },
    {
     "genre": "fichier",
     "obligatoire": true,
     "presente": true,
     "reference": "assets/js/scanner.js"
    },
    {
     "genre": "fichier",
     "obligatoire": true,
     "presente": true,
     "reference": "assets/js/prealertes.js"
    }
   ],
   "id": "interne.tableau.circulation",
   "module": "apercu",
   "permission_requise": "shipments.view",
   "sensibilite": "guide",
   "versions": [
    {
     "contenu": "Les onglets ne se passent pas de données entre eux : ils lisent et écrivent tous la même base. Un geste\nfait dans un onglet est donc vu partout dès que l'autre onglet relit la base. Voici les liens les plus\nutiles, onglet par onglet.\n\nVue générale\n- « Colis à traiter » et « À surveiller » ouvrent la fiche du colis (onglet Colis) pour le mettre à jour.\n- Les chiffres de colis, d'argent et de clients viennent des mêmes définitions qu'Analytics.\n\nColis\n- Les cartes de statut filtrent la liste ; « Clients inscrits » ouvre l'onglet Clients.\n- La fiche d'un colis mène à sa facture (« Voir la facture », onglet Factures), à son étiquette, à ses\n  numéros de suivi et à ce qu'en dit le transporteur (données de l'onglet Suivi transporteurs).\n- Enregistrer un colis crée sa facture (onglet Factures), passe la pré-alerte correspondante à « reçue »\n  (onglet Pré-alertes), prévient le client et, si la comptabilité est démarrée, note la créance\n  (onglet Comptabilité).\n- Changer un statut écrit un événement visible dans l'historique, dans l'espace du client, dans les\n  chiffres de la vue générale et dans les messages au client.\n\nScanner\n- Un scan passe par la même porte que la fenêtre « Mettre à jour » : le colis change dans l'onglet Colis.\n- Un numéro de suivi sans colis cherche les pré-alertes en attente ; le choix ouvre le formulaire du\n  colis déjà rempli.\n- Les opérations du poste sont comptées dans la vue générale et le module Scanner d'Analytics.\n\nPré-alertes\n- « Enregistrer le colis » ouvre le formulaire du colis rempli avec l'annonce.\n- Le suivi chez le transporteur d'une pré-alerte est dans l'onglet Suivi transporteurs.\n\nSuivi transporteurs\n- « Livré, pas reçu » renvoie vers l'entrepôt, puis vers l'enregistrement depuis la pré-alerte.\n- Il ne change jamais le statut d'un colis ni une pré-alerte.\n\nClients\n- « Ses colis » ouvre l'onglet Colis filtré sur ce client ; « Ses factures » mène à ses factures ;\n  « + Colis » ouvre l'enregistrement d'un colis déjà rempli avec lui.\n\nFactures\n- Une facture naît avec le colis ; ses paiements nourrissent « Encaissements », Analytics, les\n  rapports et la comptabilité (revenu à l'encaissement).\n- La devise de paiement (HTG, DOP) prend le taux vérifié tenu dans la Comptabilité.\n\nComptabilité\n- Elle ne se saisit pas pour les ventes : factures et paiements y arrivent seuls. On y saisit les\n  fournisseurs, les dépenses, les taux, les relevés de banque et les écritures manuelles.\n\nÉquipe\n- La promotion allumée ici change le tarif proposé dans le formulaire d'un nouveau colis.\n- Le rôle donné ici décide quels onglets la personne voit et ce que la base lui permet.\n- La double authentification obligatoire s'applique à tous les onglets.\n\nFiches de l'assistant\n- Ce qui y est approuvé devient ce que l'assistant de l'équipe et celui des clients peuvent répondre.\n\nProgrammes\n- Ils réagissent aux réceptions de colis et aux paiements, sans jamais bloquer ces opérations ; un\n  avantage obtenu s'applique à la main sur la facture.\n\nRapport et Analytics\n- Ils relisent la base sur une période ; un rapport enregistré garde sa définition, pas ses chiffres.\n\nQuestions types :\n- Comment les onglets communiquent entre eux ?\n- Quels sont les liens entre les onglets ?\n- Que se passe-t-il dans les autres onglets quand j'enregistre un colis ?\n- Pourquoi la facture apparaît toute seule ?\n- Où voir le colis d'une pré-alerte ?\n- Le paiement apparaît-il dans la comptabilité ?\n- La promotion change-t-elle le formulaire du colis ?\n- Le scanner change-t-il le colis dans l'onglet Colis ?",
     "decision_requise": false,
     "langue": "fr",
     "source": {
      "reference": "assets/js/admin.js",
      "type": "fichier_code"
     },
     "titre": "Comment les onglets du tableau de bord communiquent entre eux"
    }
   ]
  },
  {
   "audience": "interne",
   "categorie": "tableau_de_bord",
   "dependances": [
    {
     "genre": "fichier",
     "obligatoire": true,
     "presente": true,
     "reference": "admin.html"
    },
    {
     "genre": "fichier",
     "obligatoire": true,
     "presente": true,
     "reference": "assets/js/admin.js"
    },
    {
     "genre": "fichier",
     "obligatoire": true,
     "presente": true,
     "reference": "assets/js/inactivite.js"
    },
    {
     "genre": "fichier",
     "obligatoire": true,
     "presente": true,
     "reference": "assets/js/tableau-langue.js"
    }
   ],
   "id": "interne.tableau.prise_en_main",
   "module": "apercu",
   "permission_requise": "shipments.view",
   "sensibilite": "guide",
   "versions": [
    {
     "contenu": "Le menu de gauche est rangé en trois groupes :\n- Opérations : Vue générale, Colis, Scanner, Pré-alertes, Suivi transporteurs, Clients.\n- Finance : Factures, Comptabilité, Encaissements.\n- Gestion : Analytics, Rapport, Programmes, Équipe, Fiches de l'assistant, App Intelligence (visible\n  seulement pour le propriétaire), puis Réglages.\nChacun ne voit que les onglets que son rôle peut ouvrir ; un groupe vide disparaît. Le chiffre à droite\nd'un onglet (Colis, Pré-alertes, Clients, Factures) est un compte lu dans la base. Le bouton en haut du\nmenu le replie pour ne garder que les icônes. En bas : « Voir le site » et « Déconnexion ».\n\nLa barre du haut montre :\n- le titre de l'onglet ouvert, la date et l'heure de l'appareil ;\n- la recherche rapide : un numéro de colis, de facture, un numéro de suivi, un code-barres (un scanner\n  en mode clavier peut y taper), un nom ou un téléphone, puis « Chercher ». Elle cherche partout où le\n  rôle a le droit de lire, et un clic sur un résultat ouvre sa fiche ;\n- « En direct » : la vue se met à jour seule ;\n- « Enregistrer un colis » (si le rôle peut créer des colis) : ouvre le formulaire d'un nouveau colis\n  depuis n'importe quel onglet ;\n- le bouton de l'assistant de l'équipe ;\n- la langue (FR, EN, ES, HT) ;\n- la cloche des alertes (colis en action requise, factures en retard, etc.) ;\n- le menu d'affichage : apparence claire, sombre ou système, « Personnaliser le tableau de bord »,\n  « Rétablir la disposition », « Tous les réglages… », « Déconnexion » ;\n- le compte : l'e-mail, le rôle, Réglages, Voir le site, Déconnexion.\n\nLa fiche d'une ligne : dans tous les tableaux, un clic (ou Entrée) sur une ligne ouvre sa fiche (colis,\nclient, facture, paiement, suivi…). Les actions d'un colis, d'un client ou d'une facture sont dans sa\nfiche, selon le rôle. Rien ne s'y calcule : tout vient de la base.\n\nLes fenêtres : une fenêtre (colis, facture, paiement…) ne se ferme jamais par un clic à côté. Si une\nsaisie est commencée, Échap, la croix ou « Annuler » demandent « Fermer sans enregistrer ? ». Après un\nenregistrement réussi, la fenêtre se ferme seule. Si « Connexion perdue » apparaît, rien n'est\nenregistré tant que la connexion n'est pas revenue.\n\nUn bouton caché n'est pas la protection : la base vérifie la permission à chaque action. Le message\n« non autorisé » veut dire que le rôle n'a pas ce droit, pas que le système est en panne : demandez à\nun gérant ou à l'administration.\n\nLa déconnexion après inactivité : sans geste pendant le délai réglé par l'administration, le tableau\nde bord déconnecte. Une minute avant, la fenêtre « Toujours là ? » propose « Rester connecté ». L'heure\ndu dernier geste est partagée entre les onglets du navigateur ; un ordinateur sorti de veille après le\ndélai se déconnecte aussitôt.\n\nLa double authentification : un code à 6 chiffres d'une application du téléphone (Google\nAuthenticator, Microsoft Authenticator…) en plus du mot de passe. Le bandeau « Protégez votre compte »\nou Réglages > Mon compte > « Inscrire un appareil » : scanner le QR code, taper le code, « Activer ».\nL'administration peut la rendre obligatoire pour toute l'équipe (onglet Équipe).\n\nLa langue : le tableau de bord s'écrit en français ; le choix FR, EN, ES ou HT traduit l'écran. Les\nnoms, notes et adresses restent tels qu'ils ont été saisis ; les factures et étiquettes imprimées\ngardent la langue du client.\n\nQuestions types :\n- Comment se repérer dans le tableau de bord ?\n- À quoi sert la barre du haut ?\n- Comment marche la recherche rapide ?\n- Que veut dire « En direct » ?\n- Où sont les alertes ?\n- Comment changer la langue du tableau de bord ?\n- Comment passer en apparence sombre ?\n- Pourquoi je ne vois pas certains onglets ?\n- Pourquoi la base dit non autorisé ?\n- Pourquoi j'ai été déconnecté ?\n- Comment activer la double authentification ?\n- Comment ouvrir la fiche d'une ligne ?\n- Pourquoi la fenêtre ne se ferme pas ?",
     "decision_requise": false,
     "langue": "fr",
     "source": {
      "reference": "admin.html",
      "type": "fichier_code"
     },
     "titre": "Se repérer dans le tableau de bord : menu, barre du haut, recherche, alertes et réglages"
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
