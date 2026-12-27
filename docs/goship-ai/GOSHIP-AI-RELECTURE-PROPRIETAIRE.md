# GoShip AI — Relecture du propriétaire : fiches et modules

> **Généré** par `python3 outils/goship-ai/relecture.py` à partir des fichiers du dépôt : ne pas modifier à la main. Ce document ne valide rien. Il rassemble tout ce que l'assistant dirait (fiches) et tout ce que l'équipe apprendrait (modules), pour que le propriétaire le lise avant de décider.

## Comment valider

1. Lisez chaque fiche et chaque module. Notez ce qui est faux, incomplet ou mal dit : il sera corrigé dans le dépôt, et ce document régénéré (les empreintes changent).
2. Donnez votre décision par écrit, élément par élément ou en bloc : « validé », « à corriger : … » ou « refusé ». Une validation désigne l'empreinte lue : un fichier modifié ensuite doit être relu.
3. Nommez la base où la validation s'enregistre. Une validation ne vaut que pour la base où elle est faite (projet d'essai E, puis production quand elle sera autorisée). Sur le projet d'essai E, App Intelligence n'est pas installée : une fiche **sensible** n'y peut pas être approuvée.
4. Une fiche sensible avec « décision du propriétaire requise » demande en plus la référence d'une décision écrite (par exemple la décision du 01/12/2026 sur la promotion du transport).

## 1. Les fiches de connaissance (56)

Une fiche est ce que l'assistant a le droit de dire. Les mots entre doubles accolades (`{{tarif_par_livre}}`) ne sont pas des valeurs écrites : l'assistant les lit dans la base au moment de répondre (le tarif en vigueur, promotion comprise). Le texte ne contient donc aucun prix ; c'est la phrase autour que vous validez.

### 1.1 Annoncer un achat avant son arrivée (pré-alerte)

| | |
|---|---|
| Identifiant | `client.achats.annoncer` (langue : fr) |
| Qui la lit | les clients connectés |
| Classe | client (approuvée par l'administration) |
| Décision du propriétaire requise | non |
| Fichier | `docs/goship-ai/connaissances/client/mon-compte/client.achats.annoncer.fr.md` |
| Empreinte SHA-256 | `33413ed934307be6dab372a8f0a6fb25e3e5a3b5d3d65f272201a6ae90599f76` |

> Quand vous achetez en ligne un article livré à votre adresse de Miami, vous pouvez l'annoncer à GoShip
> avant son arrivée. On appelle cela une pré-alerte. Vous l'annoncez depuis « Mon compte » sur le site,
> ou depuis l'application.
>
> Indiquez le numéro de suivi du transporteur : il figure dans les détails d'expédition du magasin. Le
> numéro de commande du magasin n'est pas un numéro de suivi ; il a son propre champ. Vous pouvez ajouter
> d'autres numéros de suivi pour le même achat.
>
> Votre profil doit être complet (nom, téléphone, pays et ville) pour annoncer un achat. S'il ne l'est
> pas, complétez-le d'abord dans « Mon compte ».
>
> Quand le colis arrive à l'entrepôt de Miami et qu'il est enregistré avec un de ces numéros de suivi,
> votre achat annoncé est reconnu tout seul et apparaît comme arrivé à Miami. « Livré par le
> transporteur » veut dire que le transporteur l'a déposé : ce n'est pas encore la réception par GoShip.
>
> Questions types :
> - Comment annoncer un achat ?
> - Comment faire une pré-alerte ?
> - Où mettre le numéro de suivi de mon colis ?
> - Je ne peux pas annoncer mon achat
> - How do I pre-alert a package?
> - Where do I enter my tracking number?
> - ¿Cómo hago una pre-alerta?
> - ¿Dónde pongo el número de rastreo?

### 1.2 Ce que veulent dire les étapes d'un achat en route

| | |
|---|---|
| Identifiant | `client.achats.statuts` (langue : fr) |
| Qui la lit | les clients connectés |
| Classe | client (approuvée par l'administration) |
| Décision du propriétaire requise | non |
| Fichier | `docs/goship-ai/connaissances/client/mon-compte/client.achats.statuts.fr.md` |
| Empreinte SHA-256 | `a54d7371f1c8836546baf334d81f6bfc7844f3aa87386004846d8276a6905968` |

> Dans « Mon compte », chaque achat annoncé montre ce qu'en dit son transporteur, avant l'arrivée à
> Miami. Ces nouvelles viennent du transporteur, pas de GoShip.
>
> - « En attente des premières nouvelles du transporteur » : le numéro est accepté mais le transporteur
>   ne l'a pas encore scanné. Cela peut prendre quelques jours.
> - « Le vendeur a préparé l'envoi », puis « En route vers Miami » : le colis voyage vers l'entrepôt.
> - « Livré par le transporteur — en attente de réception à l'entrepôt GoShip » : le transporteur l'a
>   déposé. GoShip ne l'a pas encore enregistré.
> - « Arrivé à Miami » : GoShip a reçu le colis ; il se suit ensuite dans « Mes colis ».
> - « Tentative de livraison échouée », « Incident chez le transporteur » ou « Retourné à
>   l'expéditeur » : contactez le magasin ou le transporteur.
> - « Ceci ressemble à un numéro de commande » : entrez le numéro de suivi du transporteur, indiqué dans
>   les détails d'expédition.
> - « Amazon ne partage pas ce suivi » : votre colis sera suivi dès son arrivée à Miami.
>
> Questions types :
> - Que veut dire le statut de mon achat ?
> - Le transporteur dit livré mais GoShip n'a pas reçu mon colis
> - Mon achat annoncé est en attente des premières nouvelles
> - Que veut dire « Arrivé à Miami » ?
> - What does my purchase status mean?
> - The carrier says delivered but my package is not received
> - ¿Qué significa el estado de mi compra?
> - El transportista dice entregado pero GoShip no lo recibió

### 1.3 Comment se calcule le prix du transport

| | |
|---|---|
| Identifiant | `client.tarifs.transport` (langue : fr) |
| Qui la lit | les clients connectés |
| Classe | SENSIBLE (approuvée par le titulaire propriétaire seul, code de double authentification, motif et référence de décision) |
| Décision du propriétaire requise | **oui** |
| Fichier | `docs/goship-ai/connaissances/client/tarifs/client.tarifs.transport.fr.md` |
| Empreinte SHA-256 | `5da23e6764ef80dddc9ca19a28ff1213fe3dca381fcdee0ea48d4acaa3575122` |

> Le transport est facturé au poids : {{tarif_par_livre}} par livre, au tarif en vigueur (promotion
> comprise, s'il y en a une).
>
> Des frais de service de {{frais_service}} s'ajoutent une seule fois par facture, jamais deux fois :
> quand plusieurs colis sont regroupés sur une même facture, ou au moment du paiement.
>
> Le prix d'un colis est fixé quand il est enregistré : un changement de tarif ne modifie pas une
> facture déjà remise.
>
> Questions types :
> - Comment est calculé le prix de mon colis ?
> - Pourquoi les frais de service sont sur ma facture ?
> - Les frais de service sont-ils comptés deux fois ?
> - Le prix de mon colis peut-il changer ?
> - How is the price of my package calculated?
> - ¿Cómo se calcula el precio de mi paquete?

### 1.4 L'onglet Analytics et le bouton Encaissements : périodes, modules, variations et exports

| | |
|---|---|
| Identifiant | `interne.analytics.onglet` (langue : fr) |
| Qui la lit | l'équipe |
| Classe | guide (approuvé par l'administration) |
| Décision du propriétaire requise | non |
| Fichier | `docs/goship-ai/connaissances/interne/analytics/interne.analytics.onglet.fr.md` |
| Empreinte SHA-256 | `ebae25a3ef50b307032a07c34213e0130aaba908d5a21950b33336344fdcabcf` |

> À quoi il sert : dire ce qui s'est passé sur une période, comparé à la période précédente de même
> longueur. La Vue générale dit ce qui se passe maintenant ; Analytics dit ce qui s'est passé. Qui
> l'ouvre : la permission de voir les rapports (reports.view : administration et gérance).
>
> Encaissements : le bouton « Encaissements » du groupe Finance du menu ouvre directement Analytics sur le
> module Finances : facturé, encaissé, créances (ce qui reste dû), sur la période choisie.
>
> La période : aujourd'hui, 7 ou 30 derniers jours, ce mois-ci, mois précédent, 3, 6 ou 12 derniers mois,
> cette année, ou « Personnalisée… » (Du, Au, puis « Appliquer »), en jours de Santo Domingo. Le
> découpage des courbes : par jour, par semaine ou par mois. « Actualiser » relit la base ; la page garde
> une réponse une minute : ce n'est pas du temps réel.
>
> Les huit modules : Synthèse (chiffres clés), Expéditions, Opérations (délais et étapes), Clients,
> Finances (facturé, encaissé, créances), Routes (destinations), Scanner (opérations du poste) et Qualité
> des données (ce qui manque ou paraît incohérent dans les saisies).
>
> Lire une variation : chaque chiffre est comparé à la période précédente. Une variation contre zéro n'a
> pas de pourcentage (jamais l'infini) : la case dit « nouveau » ou « stable ». Une donnée que la base ne
> suit pas (dépenses, résultat, scans échoués, origine d'un colis, cause d'une action requise) est dite
> « Non suivis par le système » plutôt que mise à zéro. Il n'y a ni prévision, ni classement du
> personnel : ces chiffres décrivent l'activité, pas les personnes.
>
> Les mêmes définitions partout : un même chiffre (colis reçus, facturé, encaissé) a la même définition
> dans la Vue générale, Analytics et les rapports, car tous sont comptés par la base.
>
> Exporter et imprimer : « CSV / Excel » télécharge les données du module ouvert ; « Imprimer / PDF »
> ouvre l'impression (« Enregistrer en PDF »). Un fichier exporté contient des données de l'entreprise :
> seulement aux personnes autorisées, jamais laissé sur un poste partagé.
>
> Les liens : les chiffres viennent des colis, factures, paiements et scans enregistrés dans les autres
> onglets ; pour un document à garder ou à imprimer avec des lignes détaillées, c'est l'onglet Rapport ;
> pour le résultat comptable (produits, charges), c'est la Comptabilité.
>
> Questions types :
> - Comment fonctionne l'onglet Analytics ?
> - À quoi sert le bouton Encaissements ?
> - Où voir l'encaissé et les créances ?
> - Quelle différence entre la vue générale et Analytics ?
> - Quels sont les modules d'Analytics ?
> - Pourquoi il n'y a pas de pourcentage ?
> - Que veut dire non suivis par le système ?
> - Comment exporter en Excel ?
> - Comment imprimer les analytics en PDF ?
> - Pourquoi les chiffres ne bougent pas tout de suite ?

### 1.5 L'onglet Vue générale : ce qu'il montre, ses filtres et ses liens

| | |
|---|---|
| Identifiant | `interne.apercu.onglet` (langue : fr) |
| Qui la lit | l'équipe |
| Classe | guide (approuvé par l'administration) |
| Décision du propriétaire requise | non |
| Fichier | `docs/goship-ai/connaissances/interne/apercu/interne.apercu.onglet.fr.md` |
| Empreinte SHA-256 | `35a9a34de4a793f17c5e9e148a69ff9c98ec98d70e8c74a36771e8a2f09fcf3b` |

> À quoi il sert : la Vue générale est l'onglet d'ouverture. Elle dit ce qui se passe maintenant, tel que
> la base le compte. Pour comparer une période à la précédente, c'est l'onglet Analytics.
> Qui l'ouvre : tout rôle qui peut voir les colis. Chaque bloc n'apparaît que si le rôle peut le lire :
> un employé ne voit pas les blocs d'argent.
>
> Les blocs : colis reçus, colis livrés, en cours, poids reçu, facturé sur la période (facturé et
> encaissé), règlement des factures, destinations les plus actives, clients, à surveiller, dernière
> activité, colis par statut, chaîne logistique, performance des routes, villes de destination, colis à
> traiter, poste de scan, derniers paiements reçus. Chaque chiffre est comparé à la période précédente
> (par exemple « +125 % par rapport au 29/10 - 27/11 »).
>
> Tous les chiffres viennent de la base : la page n'additionne rien. Une donnée que la base ne suit pas
> n'a pas de case plutôt qu'un zéro trompeur (par exemple, aucune marge n'est montrée ici). Un scan
> échoué n'est jamais enregistré, donc jamais compté.
>
> La période : aujourd'hui, 7 derniers jours, 30 derniers jours, ce mois-ci, mois précédent, cette année
> ou « Personnalisée… » (Du, Au, puis « Appliquer »). Les jours sont ceux de Santo Domingo. La période à
> l'ouverture se choisit dans Réglages > Affichage.
> Le direct : « En direct » relit la vue seule ; « Suspendre le direct » la fige ; « Actualiser » la relit.
>
> Les filtres : Pays (Haïti, Santo Domingo, USA), Destination (les villes que les colis vers ce pays
> portent vraiment, jamais une ville sans colis ; choisir d'abord un pays), Mode (aérien, maritime,
> terrestre), Statut et Agence. L'agence USA, ce sont les colis au dépôt de Miami (reçus ou emballés) ;
> Haïti ou Santo Domingo, les colis arrivés dans le pays (distribution, succursale, disponible). Les
> filtres recalculent les parties qui se comptent en colis (colis, activité, comparaison, routes) ;
> l'argent, les clients, le scanner et les alertes restent entiers. « Effacer les filtres » revient à la
> vue complète.
>
> Les colis à traiter : deux listes, « Action requise » (colis bloqués qui attendent une décision) et
> « Sans mouvement depuis » 3, 7, 14 ou 30 jours (le seuil par défaut se règle dans Réglages). Un clic
> sur une ligne ouvre la fiche du colis, où l'on met à jour le statut. À traiter chaque jour.
>
> Personnaliser : menu d'affichage > « Personnaliser le tableau de bord » montre, cache et range les
> blocs ; « Rétablir la disposition » revient à l'ordre d'origine. Cette disposition reste sur l'appareil
> et ne change rien pour les collègues.
>
> Les liens : les colis à traiter et « À surveiller » mènent à l'onglet Colis ; le facturé et les
> paiements reçus viennent des factures et paiements (onglet Factures) ; la cloche reprend les alertes.
>
> Questions types :
> - Comment fonctionne la vue générale ?
> - Que montre la vue générale ?
> - Comment changer la période de la vue générale ?
> - Comment filtrer par pays, destination ou agence ?
> - Que veut dire l'agence USA ?
> - Pourquoi je ne vois pas les montants ?
> - Que sont les colis à traiter ?
> - Que veut dire sans mouvement depuis ?
> - Comment personnaliser les blocs de la vue générale ?
> - Comment suspendre le direct ?
> - Que veut dire le pourcentage par rapport à la période précédente ?

### 1.6 L'onglet App Intelligence : à quoi il sert, qui le voit, ses rubriques et ses chiffres

| | |
|---|---|
| Identifiant | `interne.app_intelligence.onglet` (langue : fr) |
| Qui la lit | l'équipe |
| Classe | guide (approuvé par l'administration) |
| Décision du propriétaire requise | non |
| Fichier | `docs/goship-ai/connaissances/interne/app-intelligence/interne.app_intelligence.onglet.fr.md` |
| Empreinte SHA-256 | `ea3375c79a7ad69ad72d3e8857a7c5f642c4d22864a0a4024e42ad404dfb1f22` |

> À quoi il sert : voir l'application mobile et le site du point de vue des affaires : inscriptions,
> commandes, pré-alertes, activité des clients dans l'application, installations et rapports des stores
> (Google Play, App Store). Chaque chiffre dit sa source, sa mise à jour et sa fiabilité.
>
> Qui le voit : seulement le propriétaire. L'onglet n'apparaît dans le menu que si la base confirme que le
> compte est un titulaire (deux titulaires au plus, inscrits par la base et journalisés). Aucune
> permission de rôle ne l'ouvre, même administrateur. La session doit être la même que pour le reste du
> tableau de bord : le code de double authentification si le titulaire a inscrit un appareil ou si elle
> est obligatoire. Cacher l'onglet n'est qu'un confort : la base refuse chaque lecture à qui n'est pas
> titulaire. En mode démonstration, l'onglet n'a pas de données (aucun chiffre inventé).
>
> Les filtres : Plateforme (Consolidé, Android, iOS, Web, Inconnue) et Période (7 derniers jours,
> 30 derniers jours, 3 derniers mois, 12 derniers mois), puis « Actualiser ». Les chiffres se relisent
> toutes les 60 secondes tant que l'onglet est ouvert et la page visible.
>
> Les rubriques :
> - Vue d'ensemble : inscriptions, commandes, pré-alertes, clients actifs dans l'application sur
>   30 jours, courbe des inscriptions et commandes par jour, conversion inscription → commande (clients
>   inscrits sur la période qui ont au moins une commande), clients actifs par jour, calendrier des
>   commandes, premières ouvertures de l'application, clients actifs et inactifs, funnel, alertes.
> - Installations : premières ouvertures de l'application vues par GoShip (ce ne sont pas les
>   installations des stores) et téléphones connus.
> - Activité : actifs le dernier jour, sur 7 jours et sur 30 jours, installations ouvertes, sessions,
>   clients actifs, inactifs (déjà vus, sans activité depuis 30 jours) et jamais vus dans l'application,
>   ouvertures par jour, rétention par mois de première ouverture (revenus le lendemain, à 7 jours, à
>   30 jours).
> - Stores : les rapports importés de la Google Play Console et d'App Store Connect, avec leur nom de
>   métrique d'origine, le dernier jour couvert et l'état de la synchronisation. Tant que les stores ne
>   sont pas branchés, la rubrique le dit.
> - Inscriptions : inscriptions par jour, par plateforme d'inscription, clients inscrits (cumul), profils
>   incomplets (nom, téléphone, pays ou ville manquant : pas de pré-alerte possible), comptes supprimés.
> - Commandes : une commande est un colis rattaché à un client, compté au jour de sa réception ; premières
>   commandes, clients ayant commandé, clients récurrents (deux commandes ou plus), clients sans commande,
>   délai médian avant la première commande.
> - Pré-alertes : pré-alertes par jour, clients avec une pré-alerte, pré-alertes devenues des colis,
>   créées dans l'application puis supprimées.
> - Funnel : première ouverture, début d'inscription, inscription, première pré-alerte, première commande,
>   étape par étape.
> - Santé : synchronisation des stores, événements ignorés sur 7 jours et leur raison (gestes de l'équipe,
>   plafonds atteints, heure de l'appareil invraisemblable…), volumes gardés, dernier événement reçu,
>   dernière agrégation, règles des alertes.
>
> Les règles de lecture : une donnée que le système ne suit pas dit « Non suivi » et sa raison, jamais
> zéro ; un taux calculé sur moins de 5 comptes est masqué ; une variation contre zéro s'écrit « — »,
> jamais l'infini ; la fiabilité est « Temps réel », « Toutes les 15 minutes », « En constitution »
> (moins de 30 jours de données) ou « Indisponible » ; une métrique d'un store garde son nom d'origine.
> Aucune donnée personnelle n'est montrée.
>
> Les alertes : les règles (baisse des comptes actifs, des inscriptions, des commandes, de la conversion ;
> rapports des stores en retard ; événements ignorés) naissent éteintes et sans seuil : elles attendent une
> décision du propriétaire, et leurs seuils ne se changent pas depuis cet onglet. Le seul geste d'écriture
> de l'onglet est « Marquer comme vues ».
>
> D'où viennent les données : la base GoShip (inscriptions, colis, pré-alertes, en temps réel), les
> événements envoyés par l'application et l'espace client du site (seulement si la mesure est allumée ;
> le client peut l'éteindre dans son compte et « Ne pas me suivre » est respecté ; les gestes de l'équipe
> ne sont jamais mesurés), et les rapports des stores importés par une tâche planifiée que le propriétaire
> allume. Quand un client supprime son compte, ses traces d'usage sont effacées.
>
> Les liens : les commandes et pré-alertes sont celles des onglets Colis et Pré-alertes ; les inscriptions
> sont les clients de l'onglet Clients ; App Intelligence ne change rien dans ces onglets, il les lit.
>
> Questions types :
> - Comment fonctionne l'onglet App Intelligence ?
> - À quoi sert App Intelligence ?
> - Qui peut voir App Intelligence ?
> - Pourquoi je ne vois pas l'onglet App Intelligence ?
> - Quelles sont les rubriques d'App Intelligence ?
> - C'est quoi le funnel ?
> - C'est quoi la rétention ?
> - Que veut dire Non suivi dans App Intelligence ?
> - Pourquoi un taux est masqué ?
> - D'où viennent les chiffres des stores ?
> - Que compte une commande dans App Intelligence ?
> - Comment fonctionnent les alertes d'App Intelligence ?
> - L'équipe est-elle mesurée dans l'application ?

### 1.7 L'assistant de l'équipe : Demander, Apprendre, Guider et S'entraîner

| | |
|---|---|
| Identifiant | `interne.assistant.utiliser` (langue : fr) |
| Qui la lit | l'équipe |
| Classe | guide (approuvé par l'administration) |
| Décision du propriétaire requise | non |
| Fichier | `docs/goship-ai/connaissances/interne/assistant/interne.assistant.utiliser.fr.md` |
| Empreinte SHA-256 | `4b4efd8d6793f7119c1b62050589c1a7ed676692be1bd7294d87622855d45080` |

> À quoi il sert : répondre aux questions de l'équipe sur le tableau de bord et former les nouveaux. Il
> s'ouvre par le bouton de l'assistant dans la barre du haut ; le panneau indique le « Module ouvert »,
> c'est-à-dire l'onglet que vous regardez. L'assistant explique : il ne crée, ne modifie et n'envoie rien,
> et ne fait jamais une opération à votre place.
>
> Les quatre façons d'aider :
> - Demander : posez une question sur ce module (comment faire, pourquoi la base refuse, quelle règle
>   s'applique). La réponse vient des fiches approuvées que votre rôle peut lire, en priorité celles de
>   l'onglet ouvert ; les fiches utilisées sont citées sous la réponse. Si plusieurs sujets correspondent,
>   il propose de choisir. Si aucune fiche vérifiée ne couvre la question, il le dit : demandez alors à un
>   gérant ou à l'administration.
> - Apprendre : les leçons du module de formation de l'onglet.
> - Guider : les étapes à suivre, une à une, avec le pourquoi de chacune.
> - S'entraîner : un questionnaire corrigé par la base (un nombre limité de tentatives par jour et par
>   module).
>
> Ce qu'il sait : seulement ce qui a été écrit et approuvé dans l'onglet « Fiches de l'assistant ». Une
> fiche ou un module n'est servi qu'à un rôle qui a la permission qu'il demande : un employé ne reçoit pas
> les fiches de la comptabilité, par exemple. Il peut aussi lire, pour vous, certaines données que votre
> rôle a déjà le droit de voir (par exemple les colis à traiter), sans jamais en écrire.
>
> La langue : il répond dans la langue du tableau de bord (FR, EN, ES, HT) quand une version de la fiche
> existe dans cette langue.
>
> Bien poser une question : nommez l'onglet et le geste (« comment encaisser un acompte ? », « comment
> fonctionne l'onglet App Intelligence ? »). Ne collez jamais de mot de passe ni de donnée personnelle d'un
> client dans la question.
>
> Ne pas confondre : l'assistant des clients (« Poser une question » sur le site et dans Mon compte) est un
> autre assistant, qui ne lit que les fiches publiques et celles des clients ; il peut ouvrir une demande
> d'aide « Parler à une personne ».
>
> Questions types :
> - Comment fonctionne l'assistant de l'équipe ?
> - Que veulent dire Demander, Apprendre, Guider et S'entraîner ?
> - Pourquoi l'assistant n'a pas de réponse ?
> - L'assistant peut-il faire une opération à ma place ?
> - D'où viennent les réponses de l'assistant ?
> - Pourquoi l'assistant me propose plusieurs sujets ?
> - Comment l'assistant connaît l'onglet ouvert ?
> - Quelle différence entre l'assistant de l'équipe et celui des clients ?

### 1.8 L'onglet Clients : la liste, la fiche d'un client, ses attributs et ses liens

| | |
|---|---|
| Identifiant | `interne.clients.onglet` (langue : fr) |
| Qui la lit | l'équipe |
| Classe | guide (approuvé par l'administration) |
| Décision du propriétaire requise | non |
| Fichier | `docs/goship-ai/connaissances/interne/clients/interne.clients.onglet.fr.md` |
| Empreinte SHA-256 | `9a522025f7e31111174f8a17040b14499c3a76778acf6903a52cd3c2ae425adf` |

> À quoi il sert : retrouver un client, lire sa situation (colis, factures, solde) et partir de lui pour
> agir. Qui l'ouvre : la permission de voir les clients (clients.view). Les montants ne s'affichent
> qu'avec le droit de voir les factures ; le numéro du document d'identité, seulement avec le droit de
> modifier les clients (clients.edit).
>
> La liste : identifiant (code GSE suivi de chiffres) et date d'inscription, nom, colis en cours, poids
> en cours, dernière activité et, avec le droit de voir les factures, facturé, payé et solde. Ces chiffres
> viennent de la base. Le chiffre à côté de « Clients » dans le menu est le nombre de clients inscrits.
>
> Chercher, filtrer, trier : recherche par code client, nom, téléphone, e-mail ou ville. Filtre : tous,
> avec des colis en cours, avec un solde à payer. Tri : inscrits récemment, activité récente, solde le
> plus élevé, le plus de colis en cours, nom de A à Z.
>
> Les attributs d'un client (sa fiche) : identifiant GSE, nom, date d'inscription, langue (celle de ses
> messages, factures et étiquettes), téléphone, e-mail, adresse, ville, pays, sexe et type de document
> (passeport ou cédula) donnés à l'inscription, numéro du document (donnée sensible), situation (colis en
> cours, poids, facturé, payé, solde, dernière activité), ses derniers colis, ses factures et leurs
> paiements. Le client ne modifie ni son sexe, ni son document après l'inscription.
>
> Les gestes depuis la fiche (selon le rôle) : « Ses colis » (onglet Colis filtré sur lui), « Ses
> factures » (ses factures), « + Colis » (enregistrement d'un colis déjà rempli avec lui).
>
> Profil incomplet : un client inscrit avec Google peut manquer de pays, ville ou téléphone. Tant que son
> profil n'est pas complet (nom, téléphone, pays, ville), il ne peut pas annoncer de pré-alerte ; son
> espace et l'application lui demandent de le compléter.
>
> Comptes supprimés : un client qui supprime son compte depuis l'application voit son profil vidé
> (« Compte supprimé »), mais son code client, ses colis livrés et ses factures restent. La suppression
> est refusée tant qu'un colis n'est pas livré ou qu'une facture a un solde.
>
> Le rôle d'un compte de l'équipe ne se change pas ici : c'est l'onglet Équipe.
>
> Protéger les données : téléphone, adresse, e-mail, date de naissance et document sont des données
> personnelles. Ne les donner qu'au client lui-même après avoir vérifié son identité, jamais à un tiers.
> L'adresse du profil n'est jamais imprimée sur une étiquette.
>
> Questions types :
> - Comment fonctionne l'onglet Clients ?
> - Comment trouver un client ?
> - Comment voir le solde d'un client ?
> - Comment voir les colis d'un client ?
> - Comment enregistrer un colis pour un client ?
> - Pourquoi je ne vois pas le numéro de document ?
> - Pourquoi un client ne peut pas faire de pré-alerte ?
> - Que veut dire profil incomplet ?
> - Que se passe-t-il quand un client supprime son compte ?
> - Quels sont les attributs d'un client ?

### 1.9 Modifier un colis, ses numéros de suivi et son étiquette

| | |
|---|---|
| Identifiant | `interne.colis.corriger` (langue : fr) |
| Qui la lit | l'équipe |
| Classe | guide (approuvé par l'administration) |
| Décision du propriétaire requise | non |
| Fichier | `docs/goship-ai/connaissances/interne/colis/interne.colis.corriger.fr.md` |
| Empreinte SHA-256 | `98fc90e479299de7e8e5eebbfbde7f8cdd885580da359d74e98d562307661e9f` |

> Corriger les informations d'un colis avec un motif, gérer ses numéros de suivi associés, imprimer l'étiquette et savoir pourquoi on ne supprime presque jamais.
>
> Modifier, c'est passer par la même porte : « Modifier » (fiche du colis ou bouton « Modifier les informations du colis ») rouvre le formulaire du colis. À l'enregistrement, la base refait tous ses contrôles : le prix est recalculé par elle à partir du poids et du tarif, la ville reste obligatoire, un poids saisi est toujours supérieur à 0 et au plus 10 000 lb. Le champ « Motif de la modification » est facultatif mais gardé au journal : écrivez-le dès que vous corrigez une erreur (par exemple « poids corrigé à la pesée »).
>
> Ce qui demande plus de droits : Fixer le prix à la main ou appliquer un tarif particulier demande la permission de modifier les factures. Quitter un prix fixé à la main, changer le tarif ou effacer le poids demandent un poids. Le statut ne se change jamais par « Modifier » : il a sa propre fenêtre « Mettre à jour ».
>
> Le numéro principal et les numéros associés : Le « N° de suivi du vendeur » est le numéro principal, celui qu'on lit sur le carton à la réception. Quand le colis a changé de transporteur en route (par exemple un transporteur international, puis un autre pour le dernier kilomètre), on ajoute les autres numéros dans la section « Numéros de suivi » de la fiche : numéro, transporteur (facultatif), type (initial, intermédiaire, dernier kilomètre) et note. Un numéro n'appartient qu'à un seul colis : la base refuse un numéro déjà lié ailleurs. Si le numéro principal change, l'ancien devient un numéro associé : rien n'est perdu.
>
> Retirer un numéro, jamais l'effacer : Un numéro associé ne s'efface pas : il se retire, avec un motif, et reste visible dans l'historique. Le « N° de commande du commerçant » (commande SHEIN, Amazon…) est un champ distinct : ce n'est pas un numéro de suivi, et la base refuse une commande égale à un numéro de suivi.
>
> L'étiquette : « Étiquette » (ou « Imprimer l'étiquette d'expédition ») imprime l'étiquette 4×6 : code-barres du numéro, QR code du suivi, destination, adresse de livraison du colis si elle est saisie, et la date d'enregistrement du colis (jamais la date d'impression). L'adresse personnelle du profil du client n'y figure jamais. Le poste de scan relit ce code-barres et ce QR à chaque étape : une étiquette abîmée se réimprime.
>
> Supprimer : presque jamais : Supprimer un colis (« Supprimer ce colis ») est réservé à l'administration et efface le colis et son historique ; le journal d'audit en garde la trace. Une erreur de saisie se corrige par « Modifier », une mauvaise étape par une correction motivée. Ne demandez une suppression que pour un doublon ou un colis enregistré par erreur, jamais pour cacher une erreur.
>
> Pas à pas :
> 1. Ouvrez la fiche du colis et cliquez sur « Modifier ».
> 2. Corrigez le champ faux (poids, contenu, destination, adresse de livraison…).
> 3. Écrivez le motif de la modification.
> 4. Cliquez sur « Enregistrer le colis » et lisez le message de la base.
> 5. Pour un autre numéro de suivi, ouvrez la section « Numéros de suivi » de la fiche et cliquez sur l'ajout.
> 6. Saisissez le numéro, le transporteur si vous le connaissez, le type et une note, puis « Enregistrer ».
> 7. Pour un numéro associé faux, choisissez de le retirer et écrivez le motif.
> 8. Réimprimez l'étiquette depuis la fiche si une information imprimée a changé.
>
> Questions types :
> - Comment modifier un colis ?
> - Comment corriger le poids d'un colis ?
> - Comment ajouter un autre numéro de suivi ?
> - Comment retirer un numéro de suivi ?
> - Quelle est la différence entre numéro de suivi et numéro de commande ?
> - Comment réimprimer une étiquette ?
> - Peut-on supprimer un colis ?
> - Pourquoi la base refuse ce numéro de suivi ?

### 1.10 Enregistrer un colis à la réception

| | |
|---|---|
| Identifiant | `interne.colis.enregistrer` (langue : fr) |
| Qui la lit | l'équipe |
| Classe | guide (approuvé par l'administration) |
| Décision du propriétaire requise | non |
| Fichier | `docs/goship-ai/connaissances/interne/colis/interne.colis.enregistrer.fr.md` |
| Empreinte SHA-256 | `4a48c0c6e6f694bfb8920b9189881f5c0bd3f0c01331648224137ef9bba85950` |

> Ce que la base décide (prix, statut, facture), ce que vous saisissez, et pourquoi chaque champ compte pour le client.
>
> Ce que la base décide pour vous : Quand vous enregistrez un colis, la base de données calcule elle-même son prix (poids × tarif en vigueur), pose son statut de départ et crée sa facture. Le champ « Prix du colis » du formulaire n'est qu'un aperçu : un prix envoyé par la page est ignoré. Le tarif proposé est celui en vigueur (une promotion peut être allumée par l'administration) ; un autre tarif est un « tarif particulier », réservé à qui peut modifier les factures.
>
> Le frais de service ne naît pas avec le colis : La facture créée à l'enregistrement n'a pas de frais de service. Ils s'appliquent plus tard, une seule fois par facture : quand on regroupe des factures (case « Appliquer le frais de service ») ou quand on encaisse (question Oui / Non). Si les frais sont déjà sur la facture, ils ne s'ajoutent jamais une seconde fois.
>
> Destination et lieu de réception : Le pays de destination et la ville de livraison sont deux champs distincts et obligatoires ; pour Haïti et la République dominicaine, la ville se choisit dans la liste. Le lieu de réception (où le colis est reçu : Miami, Santo Domingo…) est obligatoire : sans lui, la base refuse le colis. Le client le lit dans son e-mail, par exemple « Colis reçu à Miami ».
>
> Poids, prix fixé à la main, étiquette : Au prix calculé, le poids est obligatoire, supérieur à 0 et au plus 10 000 lb ; on n'écrit jamais 0 pour un poids inconnu. « Fixer le prix à la main » (forfait, accord particulier) demande la permission de modifier les factures, et le poids devient alors facultatif. L'étiquette imprime l'adresse de livraison du colis si elle est saisie, jamais l'adresse personnelle du profil du client, et la date d'enregistrement du colis.
>
> Pas à pas :
> 1. Cliquez sur « Enregistrer un colis » dans la barre du haut.
> 2. Choisissez le client (son code GSE ou son nom).
> 3. Décrivez le contenu ; ajoutez l'expéditeur (magasin) et le numéro de suivi du vendeur s'ils sont connus.
> 4. Saisissez le poids en livres et vérifiez l'aperçu du prix.
> 5. Choisissez le service, le pays de destination et la ville de livraison ; l'adresse de livraison seulement si le colis est livré à une adresse.
> 6. Indiquez le lieu de réception.
> 7. Ajoutez si besoin un message pour le client, puis cliquez sur « Enregistrer le colis ».
> 8. Ouvrez la fiche du colis et imprimez l'étiquette.
>
> Questions types :
> - Comment enregistrer un colis ?
> - Comment recevoir un colis à l'entrepôt ?
> - Qui calcule le prix du colis ?
> - Pourquoi le prix du formulaire ne change pas ?
> - Le lieu de réception est-il obligatoire ?
> - Comment fixer le prix à la main ?
> - Pourquoi il n'y a pas de frais de service sur la facture du colis ?
> - Que mettre si je ne connais pas le poids ?
> - Quelle adresse imprime l'étiquette ?

### 1.11 L'onglet Colis : la liste, la recherche, la fiche d'un colis et les actions

| | |
|---|---|
| Identifiant | `interne.colis.onglet` (langue : fr) |
| Qui la lit | l'équipe |
| Classe | guide (approuvé par l'administration) |
| Décision du propriétaire requise | non |
| Fichier | `docs/goship-ai/connaissances/interne/colis/interne.colis.onglet.fr.md` |
| Empreinte SHA-256 | `4e56d212b26f5e7c71af6f6072f146420d0c88efaed636992d42f92361763d1f` |

> À quoi il sert : retrouver un colis, savoir où il est, à qui il est et ce qui lui est arrivé, puis agir
> (statut, modification, facture, étiquette).
>
> Qui peut quoi : voir les colis (shipments.view, toute l'équipe) ; enregistrer (shipments.create) ;
> modifier (shipments.edit) ; changer le statut (shipments.change_status) ; corriger un statut (permission
> de corriger, motif obligatoire) ; supprimer (shipments.delete, administration).
>
> Les compteurs du haut : une carte par statut (Reçus, Emballés, Embarqués, Centre de distribution,
> Transférés à la succursale, Disponibles, Action requise, Livrés sur 30 jours) et Clients inscrits. Un
> clic sur une carte filtre la liste ; « Clients inscrits » ouvre l'onglet Clients.
>
> Chercher et filtrer : numéro de colis, code client, nom ou numéro de suivi du vendeur (principal ou
> associé). Filtres : statut (« Colis en cours » par défaut, « Tous les colis » ou un statut), service
> (aérien, maritime, terrestre), destination (Haïti, République dominicaine, États-Unis), date de
> réception (Reçus du… au…). « Réinitialiser les filtres » revient à la liste complète. Depuis la fiche
> d'un client, « Ses colis » filtre sur lui ; « Voir tous les colis » retire ce filtre.
>
> Les attributs d'un colis : numéro GoShip et code-barres, client (destinataire), expéditeur (magasin),
> contenu, poids en livres, prix (calculé par la base, ou fixé à la main), tarif par livre, service,
> pays de destination, ville de livraison, adresse de livraison (facultative, celle du colis, jamais
> celle du profil), lieu de réception, numéro de suivi du vendeur (principal), numéros de suivi associés,
> numéro de commande du commerçant, statut, date d'enregistrement, facture.
>
> La fiche d'un colis (clic ou Entrée sur la ligne) : informations générales et code-barres,
> destinataire, expéditeur, le colis, le parcours en sept étapes (Reçu, Emballé, Embarqué, Centre de
> distribution, Transféré à la succursale, Disponible, Livré), l'historique complet (date, lieu, auteur,
> message de chaque événement), les numéros de suivi, et « Chez le transporteur » s'il est suivi. Un
> champ que la base ne connaît pas n'est pas affiché. Boutons selon le rôle : « Mettre à jour »,
> « Modifier », « Voir la facture », « Étiquette ».
>
> Agir sur plusieurs colis : cocher des lignes (ou la case de l'en-tête) fait apparaître « Changer le
> statut », « Imprimer les étiquettes », « Supprimer » (administration) et « Annuler la sélection ». La
> base vérifie chaque colis : un colis qui ne peut pas suivre est refusé sans bloquer les autres.
>
> Les règles : le statut ne change que par un événement (fenêtre « Mettre à jour » ou poste de scan) ;
> une ligne d'historique ne se modifie jamais, une erreur se corrige par un événement « Correction » avec
> motif ; les étapes internes (inspecté, consolidé, chargé) ne sont pas montrées au client ; supprimer
> efface le colis et son historique (le journal en garde la trace) : seulement pour un doublon.
>
> Les liens : enregistrer un colis crée sa facture (Factures), passe la pré-alerte à « reçue »
> (Pré-alertes) et prévient le client ; « Voir la facture » ouvre la facture ; « Chez le transporteur »
> vient du Suivi transporteurs ; chaque étape est comptée dans la Vue générale et Analytics.
>
> Les données du client (téléphone, adresse, e-mail) ne se donnent qu'au client lui-même, après avoir
> vérifié son identité.
>
> Questions types :
> - Comment fonctionne l'onglet Colis ?
> - Comment trouver un colis ?
> - Comment lire la fiche d'un colis ?
> - Que veulent dire les cartes de statut ?
> - Comment filtrer les colis par statut ou par date ?
> - Comment changer le statut de plusieurs colis ?
> - Comment imprimer plusieurs étiquettes ?
> - Qui peut supprimer un colis ?
> - Quels sont les attributs d'un colis ?
> - Pourquoi je ne trouve pas un colis ?

### 1.12 Mettre à jour le statut d'un colis

| | |
|---|---|
| Identifiant | `interne.colis.statut` (langue : fr) |
| Qui la lit | l'équipe |
| Classe | guide (approuvé par l'administration) |
| Décision du propriétaire requise | non |
| Fichier | `docs/goship-ai/connaissances/interne/colis/interne.colis.statut.fr.md` |
| Empreinte SHA-256 | `d473474f9bf98e50cb7ca2965955e06a4086ae56512bda3dc240bc63bc7e23a8` |

> Les huit statuts, l'ordre qu'ils doivent suivre, l'action requise et sa résolution, la correction avec motif, le lieu de « Disponible » et les messages que la base envoie au client.
>
> Le statut ne change que par un événement : On ne modifie pas un statut comme un champ : on enregistre un événement (« Emballé », « Expédié », « Disponible »…). La base vérifie que cet événement suit le parcours, l'écrit dans l'historique, change le statut et prévient le client selon ses règles, le tout en une seule opération. Aucun autre chemin ne change un statut, même depuis la base.
>
> L'ordre du parcours : Reçu peut passer à Emballé ou directement à Embarqué. Emballé passe à Embarqué. Embarqué passe au Centre de distribution, à Transféré à la succursale ou à Disponible. Centre de distribution passe à Transféré à la succursale ou à Disponible. Transféré à la succursale passe à Disponible. Disponible passe à Livré. Livré est la fin du parcours. À tout moment avant la livraison, le colis peut passer en « Action requise ». La fenêtre ne propose que les statuts que la base accepte.
>
> Action requise et sa résolution : « Action requise » signale un colis bloqué (adresse à vérifier, paiement, document, colis abîmé…). Expliquez la raison dans le message pour le client ou dans la note interne. Quand le problème est réglé, l'événement « Action résolue » ramène le colis à l'étape où il était, ou à l'étape suivante permise. Un colis en action requise apparaît dans la liste « Colis à traiter » de la vue générale et dans la cloche des alertes.
>
> Revenir en arrière est une correction : Revenir à l'étape précédente (par exemple un colis marqué « Livré » par erreur) est une correction. Elle demande la permission de corriger et un motif interne obligatoire, par exemple « Marqué livré par erreur : le client n'est pas encore venu ». Elle est notée au journal avec votre nom ; l'étape annulée disparaît de ce que voit le client, mais reste dans l'historique interne.
>
> Le lieu et le message pour le client : Le lieu (par exemple Port-au-Prince) précise où l'étape a eu lieu. Pour « Disponible », indiquez l'agence où le client vient chercher son colis : le client le lit dans son message. Le message pour le client (facultatif) est visible dans son espace, par exemple « Retrait possible à partir de demain 10 h ». N'y écrivez jamais une donnée interne ou un avis sur le client.
>
> Les messages au client : La page n'envoie aucun message : c'est la base qui prévient le client (espace client, téléphone, e-mail, WhatsApp selon les règles) quand une étape publique est enregistrée. Le bouton « Messages au client » de la fenêtre montre ce qui a été envoyé et l'état de chaque envoi. Un envoi n'est dit « envoyé » ou « livré » que sur réponse du fournisseur ; une adresse e-mail bloquée affiche sa cause.
>
> Pas à pas :
> 1. Ouvrez la fiche du colis et cliquez sur « Mettre à jour ».
> 2. Choisissez le nouveau statut parmi ceux proposés.
> 3. Indiquez le lieu de l'étape ; pour « Disponible », l'agence de retrait.
> 4. Ajoutez, si utile, un message pour le client.
> 5. Pour revenir à l'étape précédente, écrivez le motif de la correction.
> 6. Cliquez sur « Mettre à jour ».
> 7. Si besoin, ouvrez « Messages au client » pour voir ce qui a été envoyé.
> 8. Pour un lot de colis au même stade, cochez-les dans la liste et utilisez « Changer le statut ».
>
> Questions types :
> - Comment changer le statut d'un colis ?
> - Dans quel ordre vont les statuts ?
> - Que veut dire action requise ?
> - Comment résoudre une action requise ?
> - Comment corriger un colis marqué livré par erreur ?
> - Comment revenir à l'étape précédente ?
> - Le client est-il prévenu quand je change le statut ?
> - Où voir les messages envoyés au client ?
> - Quel lieu mettre pour Disponible ?
> - Pourquoi ce statut n'est pas proposé ?

### 1.13 L'onglet Communications (Centre de communication) : son état et ce qu'il contiendra

| | |
|---|---|
| Identifiant | `interne.communications.onglet` (langue : fr) |
| Qui la lit | l'équipe |
| Classe | guide (approuvé par l'administration) |
| Décision du propriétaire requise | non |
| Fichier | `docs/goship-ai/connaissances/interne/communications/interne.communications.onglet.fr.md` |
| Empreinte SHA-256 | `b17834368d7bcb48cca9c4aa1b765291fa640787cec03ffe5ff0524557225d9e` |

> L'état aujourd'hui : le Centre de communication est en préparation. Il est construit et éprouvé sur des
> bases d'essai seulement ; il n'est pas en service en production, n'est relié à aucun fournisseur et
> n'envoie aucun message réel. Le premier canal prévu est l'e-mail. Sa mise en service demandera une
> décision écrite de la direction. L'onglet n'apparaît qu'aux comptes qui ont la permission de voir les
> communications.
>
> Comment les clients sont prévenus en attendant : par le moteur de notifications de la base. Une étape
> publique d'un colis ou un événement de facturation crée la notification et ses envois (espace client,
> push, e-mail selon les règles) ; un travailleur de la base les envoie et lit les réponses des
> fournisseurs. Pour savoir ce qu'un client a reçu, ouvrez la fenêtre « Mettre à jour » du colis : le
> bloc des messages au client montre chaque envoi par canal et son état (en file d'envoi, remis au
> fournisseur, envoyé, livré, échec ou non envoyé, avec la raison : canal non configuré, coupé par le
> client, pas d'adresse, adresse bloquée…). Aucun onglet n'envoie de message lui-même ; quand WhatsApp
> n'est pas configuré, le message peut être envoyé à la main depuis son propre WhatsApp.
>
> Ce que contiendra l'onglet (pour s'y préparer) :
> - Vue générale : l'activité (événements reçus, en attente, en traitement, réussis, en échec ;
>   transmissions préparées, envoyées, livrées, en échec, incertaines), l'état de l'arrêt d'urgence et du
>   travailleur. Un chiffre que la base ne mesure pas est dit « non mesurable », jamais inventé.
> - Historique : les communications envoyées, avec recherche et filtres (canal, état).
> - Modèles transactionnels : les textes par canal et par langue (français, anglais, espagnol, créole),
>   avec leurs variables (numéro, facture, montant).
> - Consentements : qui accepte quels messages, par canal.
> - File et erreurs : les envois en attente ou en échec ; une reprise n'est jamais faite pour un envoi
>   incertain, pour ne pas envoyer deux fois.
> - Campagnes marketing : préparées, approuvées par une autre personne, avec un quota par canal ; aucun
>   envoi marketing réel sans avis juridique.
> - L'arrêt d'urgence : un interrupteur qui arrête tous les envois d'un coup.
> Chaque geste y sera revérifié par la base, avec des permissions séparées (voir, gérer les modèles,
> voir les consentements, relancer la file, gérer, approuver les campagnes, arrêt d'urgence).
>
> Questions types :
> - Comment fonctionne l'onglet Communications ?
> - Le centre de communication est-il en service ?
> - Peut-on envoyer une campagne aux clients ?
> - Comment savoir si un client a reçu un message ?
> - Qui envoie les e-mails aux clients aujourd'hui ?
> - C'est quoi l'arrêt d'urgence des communications ?
> - Pourquoi je ne vois pas l'onglet Communications ?

### 1.14 La rubrique Balance de la comptabilité

| | |
|---|---|
| Identifiant | `interne.comptabilite.balance` (langue : fr) |
| Qui la lit | l'équipe |
| Classe | guide (approuvé par l'administration) |
| Décision du propriétaire requise | non |
| Fichier | `docs/goship-ai/connaissances/interne/comptabilite/interne.comptabilite.balance.fr.md` |
| Empreinte SHA-256 | `557be98f81937eb01e1dfb4739d5e637f5a55ee68974d75b983f1532903842e1` |

> La rubrique « Balance » de « Comptabilité » montre la balance de vérification de la période choisie
> (« Du », « Au », puis « Appliquer »), à partir des écritures publiées seulement, en pesos (DOP).
>
> Pour chaque compte qui a bougé : son numéro, son intitulé, sa classe (actif, passif, capitaux, produit
> ou charge), le total de ses débits, le total de ses crédits et son solde. La dernière ligne donne le
> total des débits et le total des crédits.
>
> Le badge à côté de la période dit « Équilibrée » quand le total des débits égale le total des crédits,
> et « Déséquilibrée » sinon. Une balance déséquilibrée ne doit jamais arriver : signalez-la à
> l'administration et ouvrez la rubrique « Contrôles ».
>
> « CSV / Excel » télécharge la balance (compte, intitulé, classe, débit, crédit, solde) pour le
> comptable. Si aucune écriture n'est publiée sur la période, la rubrique le dit. Les brouillons n'y sont
> jamais comptés.
>
> Pour voir le détail d'un compte, ligne par ligne, utilisez le grand livre dans « États financiers ».

### 1.15 La rubrique Clients de la comptabilité : créances et compte d'un client

| | |
|---|---|
| Identifiant | `interne.comptabilite.clients` (langue : fr) |
| Qui la lit | l'équipe |
| Classe | guide (approuvé par l'administration) |
| Décision du propriétaire requise | non |
| Fichier | `docs/goship-ai/connaissances/interne/comptabilite/interne.comptabilite.clients.fr.md` |
| Empreinte SHA-256 | `b79413d162d2b33ab6be402de16510977ae4c4aeb8bc7a307e25ab568ea8eaae` |

> La rubrique « Clients » de « Comptabilité » montre ce que doivent les clients, en dollars (USD).
>
> Le bloc « Ce que doivent les clients » :
> - Une ligne par client qui doit quelque chose, classée par ancienneté de la facture : 0 à 30 jours,
>   31 à 60 jours, 61 à 90 jours, plus de 90 jours, puis le total.
> - En haut : le total dû, le solde du compte Clients de la comptabilité, et un badge « Concorde avec le
>   compte Clients » ou « Ne concorde pas ». S'ils ne concordent pas, signalez-le à l'administration :
>   la rubrique « Contrôles » le montre aussi.
> - Cliquez sur la ligne d'un client pour ouvrir son compte.
>
> Le bloc « Le compte d'un client » : tapez un code GSE, un nom ou un téléphone, cliquez sur
> « Chercher », puis choisissez le client. Son compte montre :
> - Le reste dû selon ses factures et le solde de son compte Clients, avec « Concorde avec les factures »
>   ou non.
> - Ses factures : numéro, date, montant, payé, reste dû, statut.
> - Ses paiements : date, montant, moyen, annulé ou non.
>
> « Devise reçue » (sur un paiement non annulé, pour qui peut enregistrer des paiements) : quand un
> paiement MonCash, NatCash ou Azul a été reçu en gourdes (HTG) ou en pesos (DOP), notez la devise et le
> montant réellement entrés en caisse, et une note si besoin. L'écriture du paiement est refaite : l'écart
> avec la valeur de la facture va au gain ou à la perte de change. Cela se fait une seule fois par
> paiement ; pour corriger, annulez le paiement et enregistrez-le de nouveau.
>
> On n'enregistre ni facture ni paiement ici : ils se font depuis les onglets Factures et Encaissements,
> et la comptabilité les suit toute seule.

### 1.16 La rubrique Contrôles de la comptabilité

| | |
|---|---|
| Identifiant | `interne.comptabilite.controles` (langue : fr) |
| Qui la lit | l'équipe |
| Classe | guide (approuvé par l'administration) |
| Décision du propriétaire requise | non |
| Fichier | `docs/goship-ai/connaissances/interne/comptabilite/interne.comptabilite.controles.fr.md` |
| Empreinte SHA-256 | `15026b4ef8775d396af95399176a71be6e01e167d5ec8179459e4497f9ee73fd` |

> La rubrique « Contrôles » de « Comptabilité » liste ce qu'il faut vérifier régulièrement, avec le nombre
> de cas et un statut : « Rien à signaler », « À vérifier » ou « À corriger ». Rien n'y est corrigé tout
> seul : chaque correction passe par une écriture, une extourne ou un rapprochement, gardés au journal.
>
> Les contrôles et ce qu'on fait :
> - Écritures publiées déséquilibrées en pesos : cela ne doit jamais arriver ; prévenez l'administration.
> - Brouillons de plus de 30 jours : vérifiez le taux de change ou le mois, puis publiez ou corrigez.
> - Anomalies notées ces 30 derniers jours : une écriture automatique n'a pas pu passer ; après correction,
>   « Rattraper » dans la Vue d'ensemble.
> - Paiements de clients sans écriture depuis le démarrage : « Rattraper ».
> - Le compte Clients ne concorde pas avec le reste dû des factures : voir la rubrique Clients.
> - Mois passés pas encore clôturés : rubrique Périodes.
> - Dépenses approuvées par la personne qui les a soumises : à revoir par une autre personne.
> - Colis facturés par le transporteur à un autre montant que le coût calculé : à vérifier avec la facture
>   du transporteur.
> - Colis facturés aux clients depuis plus de 30 jours sans facture du transporteur : réclamer ou
>   enregistrer la facture du transporteur (rubrique Fournisseurs).
> - Lignes de relevé de plus de 30 jours non rapprochées : rubrique Rapprochement.
> - Lignes de relevé de même date et même montant (doublons possibles) : vérifier avec la banque, puis
>   rapprocher ou écarter.
>
> Ouvrez les Contrôles avant chaque clôture de mois.

### 1.17 La rubrique Dépenses : soumettre, approuver, rejeter, annuler

| | |
|---|---|
| Identifiant | `interne.comptabilite.depenses` (langue : fr) |
| Qui la lit | l'équipe |
| Classe | guide (approuvé par l'administration) |
| Décision du propriétaire requise | non |
| Fichier | `docs/goship-ai/connaissances/interne/comptabilite/interne.comptabilite.depenses.fr.md` |
| Empreinte SHA-256 | `6d91fd7b873b1f583ca284f499d8b84aeec14a54f9dc15f56c42032c9903640a` |

> La rubrique « Dépenses » de « Comptabilité » enregistre les dépenses déjà payées (fournitures, frais,
> petits achats) qui ne passent pas par une facture de fournisseur.
>
> Soumettre une dépense (administration et gérance) :
> 1. Cliquez sur « Nouvelle dépense ».
> 2. Remplissez la date, le bénéficiaire, le montant, la devise (DOP, USD ou HTG), la catégorie (le compte
>    de charge), le compte depuis lequel elle a été payée (caisse, banque ou portefeuille), la référence
>    (NCF, reçu), une description et une pièce jointe (lien ou nom du fichier).
> 3. Cliquez sur « Soumettre ». La dépense est « Soumise » : elle n'est pas encore comptée.
> La même dépense (même bénéficiaire, référence, montant et date) n'entre pas deux fois.
>
> Décider (administration) :
> - « Approuver » : la dépense est comptée en charge et sortie du compte de trésorerie choisi.
> - « Rejeter » : écrivez le motif ; rien n'est compté.
> - « Annuler » (une dépense soumise ou approuvée) : écrivez le motif ; une dépense approuvée est
>   extournée.
> Une dépense approuvée par la personne qui l'a soumise est signalée dans la rubrique « Contrôles ».
>
> La liste montre la date, le bénéficiaire, la catégorie, le montant, le statut (soumise, approuvée,
> rejetée, annulée) et la référence ; le filtre choisit un statut. Le bloc « Dépenses approuvées par
> catégorie » donne le total approuvé par compte de charge et par devise.
>
> Une dépense en dollars ou en gourdes est convertie au taux vérifié de sa date ; sans taux vérifié, son
> écriture attend en brouillon.

### 1.18 Passer une écriture comptable à la main

| | |
|---|---|
| Identifiant | `interne.comptabilite.ecriture` (langue : fr) |
| Qui la lit | l'équipe |
| Classe | guide (approuvé par l'administration) |
| Décision du propriétaire requise | non |
| Fichier | `docs/goship-ai/connaissances/interne/comptabilite/interne.comptabilite.ecriture.fr.md` |
| Empreinte SHA-256 | `e4dfdc19de244c256a38d2d75bc80e666989137406f8d23aea1d69bf3024251a` |

> Les factures et les paiements des clients s'écrivent tout seuls en comptabilité : n'en ressaisissez
> aucun. Une écriture passée à la main sert pour le reste : des frais bancaires, une correction, des
> soldes d'ouverture, une opération qui ne passe pas par une facture.
>
> Pour passer une écriture comptable :
> 1. Ouvrez « Comptabilité », puis la rubrique « Écritures ».
> 2. Cliquez sur « Nouvelle écriture ». Le bouton n'apparaît que si votre rôle permet de passer des
>    écritures.
> 3. Remplissez la date et le libellé, c'est-à-dire ce que représente l'écriture (par exemple « Frais
>    bancaires de décembre »). Laissez la nature sur « Saisie » : « Ouverture » sert aux soldes de
>    départ et n'est proposée qu'aux rôles qui gèrent la comptabilité.
> 4. Remplissez au moins deux lignes, quatre au plus. Pour chaque ligne, choisissez le compte dans la
>    liste du plan comptable, puis la devise (DOP, USD ou HTG), puis écrivez un montant au débit OU au
>    crédit, jamais les deux.
> 5. Vérifiez que le total des débits est égal au total des crédits.
> 6. Laissez cochée la case « Publier tout de suite » pour publier l'écriture, ou décochez-la pour la
>    garder en brouillon. Cliquez sur « Enregistrer ».
>
> Le choix des comptes relève du comptable : en cas de doute, demandez avant de publier. Une écriture
> de plus de quatre lignes se passe en deux écritures.
>
> Ce que la base vérifie avant de publier :
> - Les débits et les crédits s'équilibrent en pesos (DOP). Une ligne en dollars ou en gourdes est
>   convertie au taux de change vérifié du jour de l'écriture.
> - Sans taux vérifié pour cette date, l'écriture reste en brouillon. Saisissez et vérifiez le taux
>   dans « Taux de change », puis ouvrez le brouillon dans « Écritures » et cliquez sur « Publier »,
>   ou utilisez « Publier ce qui attend » quand des brouillons attendent. Un brouillon n'entre dans
>   aucun total.
> - Un mois clôturé ne reçoit aucune écriture.
> - Un compte désactivé, ou un compte qui ne reçoit qu'une seule devise, refuse la ligne : le message
>   dit quelle ligne corriger.
>
> Une écriture publiée ne se modifie ni ne s'efface. Pour la corriger, cliquez sur sa ligne dans
> « Écritures », puis sur « Extourner », et écrivez le motif : l'écriture inverse l'annule, aux mêmes
> taux. Passez ensuite la bonne écriture avec « Nouvelle écriture ».

### 1.19 La rubrique Écritures : lire, filtrer, publier et extourner

| | |
|---|---|
| Identifiant | `interne.comptabilite.ecritures` (langue : fr) |
| Qui la lit | l'équipe |
| Classe | guide (approuvé par l'administration) |
| Décision du propriétaire requise | non |
| Fichier | `docs/goship-ai/connaissances/interne/comptabilite/interne.comptabilite.ecritures.fr.md` |
| Empreinte SHA-256 | `7474fccd5df1b97a22bd6972a05f6076f323df4166bcee84a2b884279e2e6933` |

> La rubrique « Écritures » de « Comptabilité » liste toutes les écritures de la période : numéro, date,
> libellé, origine, statut et total en pesos (DOP). Le titre donne leur nombre.
>
> Filtrer :
> - La période : « Du », « Au », puis « Appliquer ».
> - Le statut : tous, publiées ou brouillons.
> - « Libellé ou numéro » : un mot du libellé ou le numéro de l'écriture.
> La liste s'affiche par pages (« Précédente », « Suivante »). « CSV / Excel » télécharge la liste
> affichée (numéro, date, libellé, origine, statut, total).
>
> L'origine d'une écriture :
> - Automatique : passée par la base à partir d'une facture, d'un paiement, d'une facture fournisseur ou
>   d'une dépense.
> - Saisie : passée à la main avec « Nouvelle écriture ».
> - Ouverture : les soldes de départ.
> - Extourne : l'écriture inverse d'une écriture annulée.
> Un brouillon n'a pas encore de numéro. Une écriture annulée porte en plus le badge « Extournée ».
>
> La fiche d'une écriture : cliquez sur sa ligne. Elle montre le libellé, la date, l'origine, le statut et
> chaque ligne : le compte, le libellé de la ligne, la devise, le débit ou le crédit dans la devise
> d'origine, le taux appliqué (pesos pour une unité) et le débit ou le crédit en pesos, avec le total.
> Boutons de la fiche (administration) :
> - « Publier », pour un brouillon : la base le publie si un taux vérifié existe pour sa date et si son
>   mois est ouvert.
> - « Extourner », pour une écriture publiée qui n'est ni une extourne ni déjà extournée : écrivez le
>   motif (et, si besoin, la date de l'extourne, jamais avant l'écriture). L'écriture inverse est passée
>   aux mêmes taux ; corrigez ensuite par une nouvelle écriture.
> - « Fermer ».
>
> « Nouvelle écriture » (administration) ouvre la saisie : date, libellé, nature (« Saisie », ou
> « Ouverture » pour les soldes de départ), deux à quatre lignes (compte, devise, débit OU crédit), et la
> case « Publier tout de suite » (sinon : brouillon). La fiche « Passer une écriture comptable à la main »
> détaille chaque étape et chaque refus.
>
> À retenir : une écriture publiée ne se modifie ni ne s'efface, même depuis la base ; un brouillon ne
> s'extourne pas ; les factures et paiements des clients ne se ressaisissent jamais.

### 1.20 La comptabilité : comment elle fonctionne, ses rubriques et qui peut faire quoi

| | |
|---|---|
| Identifiant | `interne.comptabilite.ensemble` (langue : fr) |
| Qui la lit | l'équipe |
| Classe | guide (approuvé par l'administration) |
| Décision du propriétaire requise | non |
| Fichier | `docs/goship-ai/connaissances/interne/comptabilite/interne.comptabilite.ensemble.fr.md` |
| Empreinte SHA-256 | `7af45f1405989e680ac29aa16763de76d8ec9a483ec6f08261f3f6f61ccff141` |

> L'onglet « Comptabilité » du tableau de bord tient la comptabilité de Goship Express en partie double.
> La devise de la comptabilité est le peso dominicain (DOP). Chaque ligne garde son montant et sa devise
> d'origine (USD, DOP ou HTG) et reçoit, à la publication, le taux de change vérifié du jour : on voit
> toujours le montant d'origine et sa valeur en pesos. La page ne calcule aucun total : chaque chiffre
> vient de la base.
>
> Les règles de base :
> - Une écriture publiée est équilibrée (débits égaux aux crédits, en pesos) et ne se modifie ni ne
>   s'efface plus. Pour corriger, on l'extourne : une écriture inverse l'annule, aux mêmes taux, puis on
>   passe la bonne.
> - Une écriture qui ne peut pas être publiée (pas de taux vérifié, mois clôturé) reste en brouillon. Un
>   brouillon n'entre dans aucun total.
> - Les factures et les paiements des clients s'écrivent tout seuls, à partir du jour où la comptabilité
>   a été démarrée : la créance naît avec la facture, le revenu est compté à l'encaissement. Pour les
>   fournisseurs, c'est le miroir : la dette naît avec la facture du fournisseur, la charge est comptée au
>   paiement. Une écriture automatique ne fait jamais échouer une facture ni un paiement : en cas de
>   problème, elle attend en brouillon et une anomalie est notée.
> - Un mois clôturé ne reçoit plus aucune écriture.
> - On ne devine jamais un taux de change : sans taux vérifié, l'écriture attend.
> - La marge brute n'est jamais le bénéfice net : elle ne compte ni loyers, ni salaires, ni taxes.
> - Le plan comptable posé est un plan de départ, à faire valider par un comptable.
>
> Les quatorze rubriques, dans l'ordre de la barre :
> 1. Vue d'ensemble : les chiffres de tête de la période (trésorerie, produits, charges, résultat, ce que
>    doivent les clients, ce qui est dû aux fournisseurs), leurs courbes, la marge brute, les échéances
>    des fournisseurs et les dernières écritures.
> 2. Écritures : la liste de toutes les écritures, leur fiche ligne par ligne, « Nouvelle écriture »,
>    publier un brouillon, extourner.
> 3. Balance : la balance de vérification de la période, compte par compte.
> 4. États financiers : compte de résultat, bilan, flux de trésorerie et grand livre d'un compte.
> 5. Clients : ce que doivent les clients par ancienneté, et le compte d'un client (factures, paiements,
>    devise réellement reçue).
> 6. Fournisseurs : les fournisseurs, leurs factures, leur paiement, les dettes par ancienneté.
> 7. Dépenses : les dépenses déjà payées, soumises puis approuvées ou rejetées.
> 8. Trésorerie : l'argent disponible, compte par compte (caisse, banques, portefeuilles).
> 9. Rapprochement : comparer un relevé de banque à la comptabilité, ligne par ligne.
> 10. Taux de change : les taux en pesos pour le dollar et la gourde, à vérifier avant de servir.
> 11. Périodes : ouvrir et clôturer les mois.
> 12. Contrôles : ce qu'il faut vérifier régulièrement (déséquilibres, brouillons anciens, écarts).
> 13. Plan comptable : la liste des comptes et leur solde.
> 14. Fiscalité : la préparation des formulaires 606, 607, 608 et 609 pour le comptable ; rien n'est
>     transmis à la DGII.
>
> Qui peut faire quoi :
> - Voir la comptabilité : l'administration et la gérance. Un employé ne voit pas l'onglet.
> - Soumettre une dépense : l'administration et la gérance.
> - Passer et publier des écritures, enregistrer les fournisseurs et leurs factures, approuver les
>   dépenses, rapprocher la banque, gérer les taux et le plan comptable, clôturer les mois, démarrer la
>   comptabilité : l'administration.
> - La rubrique Fiscalité : l'administration seulement.
> Masquer un bouton n'est qu'un confort : la base refuse d'elle-même ce que le rôle ne permet pas.
>
> La période (« Du », « Au », puis « Appliquer ») sert à la vue d'ensemble, aux écritures, à la balance et
> aux états financiers. Les jours sont ceux de Santo Domingo.
>
> Le mode démonstration n'a pas de copie de la comptabilité : il le dit, pour ne jamais montrer de
> chiffres inventés.

### 1.21 La rubrique États financiers : résultat, bilan, flux de trésorerie, grand livre

| | |
|---|---|
| Identifiant | `interne.comptabilite.etats_financiers` (langue : fr) |
| Qui la lit | l'équipe |
| Classe | guide (approuvé par l'administration) |
| Décision du propriétaire requise | non |
| Fichier | `docs/goship-ai/connaissances/interne/comptabilite/interne.comptabilite.etats_financiers.fr.md` |
| Empreinte SHA-256 | `16b4f6136a1bbdd2dc006473b8fb19cb89acf561f9c090f2fad87e5d2ffe0a90` |

> La rubrique « États financiers » de « Comptabilité » prépare quatre états, choisis dans la liste en haut.
> Tous partent des écritures publiées, en pesos (DOP), sur la période choisie (« Du », « Au »). Une ligne
> rappelle combien de brouillons ne sont pas comptés. Chaque état se télécharge avec « CSV / Excel ».
> Ce sont des états de travail, à faire valider par le comptable.
>
> Compte de résultat :
> - Les produits et les charges de la période, compte par compte, avec leurs totaux.
> - Le résultat : « Bénéfice de la période » ou « Perte de la période ».
> - Le revenu est compté à l'encaissement (décision du propriétaire). Le résultat n'est ni la marge brute
>   ni l'argent disponible.
>
> Bilan (à la date « Au ») :
> - L'actif, le passif et les capitaux, compte par compte, et le total de l'actif contre le total du
>   passif et des capitaux.
> - « Équilibré » quand les deux totaux sont égaux, « Déséquilibré » sinon.
> - Les créances des clients sont à l'actif, pas dans la trésorerie.
>
> Flux de trésorerie :
> - La trésorerie au début, la variation et la trésorerie à la fin, avec « Vérifié : début + variation =
>   fin » (ou « Ne concorde pas »).
> - Les mouvements par nature : encaissements des clients, paiements aux fournisseurs, dépenses,
>   virements entre comptes, apports et retraits de capital, autres mouvements.
> - Caisse, banques et portefeuilles seulement : un bénéfice ne veut pas dire de l'argent disponible.
>
> Grand livre :
> - Choisissez le compte dans la seconde liste. On voit le solde au début, le total des débits et des
>   crédits, le solde à la fin, puis chaque ligne de la période (date, numéro de l'écriture, libellé,
>   débit, crédit, solde). Les lignes s'affichent par pages (« Page précédente », « Page suivante »).

### 1.22 La rubrique Fiscalité : préparer les formulaires 606, 607, 608 et 609 pour le comptable

| | |
|---|---|
| Identifiant | `interne.comptabilite.fiscalite` (langue : fr) |
| Qui la lit | l'équipe |
| Classe | guide (approuvé par l'administration) |
| Décision du propriétaire requise | non |
| Fichier | `docs/goship-ai/connaissances/interne/comptabilite/interne.comptabilite.fiscalite.fr.md` |
| Empreinte SHA-256 | `8e6bd3cfb18d1e1ed22c1a18715e4ceae351d94ec0f1de728addceddbc27aec3` |

> La rubrique « Fiscalité » de « Comptabilité » (administration seulement) prépare les données fiscales
> POUR LE COMPTABLE. Rien n'est transmis à la DGII ; ce n'est pas une déclaration officielle. Chaque écran
> porte la mention « Brouillon — préparation pour le comptable, non transmise à la DGII ». Aucune fonction
> ne tire ni n'invente un NCF, et la page ne connaît aucun taux d'impôt.
>
> 1. Choisissez le mois et le formulaire, puis « Appliquer » :
>    - 606 : les achats (factures de fournisseurs et dépenses) ;
>    - 607 : les ventes (factures des clients) ;
>    - 608 : les NCF annulés ;
>    - 609 : les paiements à des fournisseurs à l'étranger.
> 2. Le formulaire montre le nombre de lignes, les avertissements « À corriger » et « À vérifier », puis
>    les lignes. Sur chaque ligne, « Compléter » (ou « Corriger », avec un motif obligatoire) ouvre ses
>    données fiscales :
>    - un achat : NCF du fournisseur tel qu'il figure sur le document, NCF modifié (note de crédit ou de
>      débit), RNC ou cédula, type de bien ou service, montants des services et des biens, ITBIS facturé et
>      retenu, type et montant de la retenue ISR, forme de paiement, classement (taxable, exonéré, non
>      assujetti), fournisseur à l'étranger (609) et son pays. Les montants sont dans la devise du document ;
>      la base les convertit en pesos au taux vérifié du jour du document ;
>    - une vente : NCF émis pour la facture, NCF modifié, type et numéro d'identifiant du client, ITBIS
>      facturé, classement.
> 3. Pour le 608, « Noter un NCF annulé » : le NCF, la date et le type d'annulation. Un NCF annulé noté ne
>    se modifie plus.
> 4. « Exporter (CSV) » télécharge le formulaire avec ses avertissements ; l'export est noté au journal.
> 5. Quand le comptable a revu le mois : « Noter la revue du comptable » (nom du comptable, date, note).
>    Le mois revu ne reçoit plus de données fiscales ; « Rouvrir », avec un motif, le rend de nouveau
>    modifiable.
>
> Les avertissements disent ce qui manque ou semble faux : données fiscales pas encore notées, pas de taux
> vérifié, NCF non noté ou de forme inattendue, RNC ou cédula manquant, montants qui ne font pas le total,
> ITBIS différent de la règle vérifiée, NCF hors séquence ou après l'échéance de sa séquence, numéros
> sautés, mois pas encore revu…
>
> Les blocs du bas :
> - « Règles fiscales » : chaque règle (par exemple l'ITBIS) est datée, cite sa source (loi, norme, avis
>   de la DGII) et n'est utilisée qu'une fois vérifiée. Seule la règle ITBIS sert aux contrôles ; sans
>   règle vérifiée, le contrôle le dit au lieu de deviner. « Nouvelle règle », « Vérifier », « Retirer ».
> - « Séquences NCF autorisées » : type (par exemple B01), premier et dernier numéro, échéance et
>   référence de l'autorisation, saisis pour contrôler les NCF ; « Nouvelle séquence », « Retirer ».
> - « Non préparés » : les formulaires 612 et 613, à confirmer par le comptable.

### 1.23 La rubrique Fournisseurs : fournisseurs, factures, paiements et dettes

| | |
|---|---|
| Identifiant | `interne.comptabilite.fournisseurs` (langue : fr) |
| Qui la lit | l'équipe |
| Classe | guide (approuvé par l'administration) |
| Décision du propriétaire requise | non |
| Fichier | `docs/goship-ai/connaissances/interne/comptabilite/interne.comptabilite.fournisseurs.fr.md` |
| Empreinte SHA-256 | `2218e0a11cc4f3e26fb806decf0fc3109ef645f87e036585e77ccc60fca2767f` |

> La rubrique « Fournisseurs » de « Comptabilité » tient les fournisseurs (dont le transporteur), leurs
> factures et ce qu'on leur doit. La dette est notée à la facture ; la charge est comptée au paiement.
>
> Le bloc « Fournisseurs » liste chaque fournisseur : nom, type (transporteur ou autre), devise de ses
> factures, nombre de factures à payer et reste dû.
> - « Nouveau fournisseur » (administration) : nom, type, devise de ses factures, RNC ou identifiant
>   fiscal tel qu'il figure sur ses factures (jamais inventé), compte de charge par défaut (automatique
>   pour le transporteur). Cliquez sur « Créer ».
> - « Nouvelle facture » (administration) : le fournisseur, le numéro de sa facture, la date, l'échéance,
>   la devise (celle du fournisseur par défaut), le montant, le compte de charge (celui du fournisseur par
>   défaut), une description et une pièce jointe (lien ou nom du fichier). Cliquez sur « Enregistrer la
>   facture ». Le même numéro chez le même fournisseur est refusé : c'est un doublon.
>
> Le bloc « Factures fournisseurs » liste les factures : fournisseur, numéro, date, montant, payé, reste
> et statut (à payer, payée, annulée), par pages. Sur une facture à payer :
> - « Payer » : le montant (le reste dû est proposé, jamais plus), le compte depuis lequel on paie
>   (caisse, banque ou portefeuille de la même devise), la date du paiement et une référence (virement,
>   chèque). Cliquez sur « Enregistrer le paiement ». On peut payer en plusieurs fois.
> - « Annuler », seulement si elle n'a reçu aucun paiement : écrivez le motif ; sa dette est extournée.
>
> Le bloc « Dettes par ancienneté » donne, par fournisseur et par devise, ce qui est dû de 0 à 30 jours,
> de 31 à 60 jours, de 61 à 90 jours et à plus de 90 jours, avec le total dû. Les échéances proches sont
> aussi dans la Vue d'ensemble.
>
> Rien ne s'efface : une facture ou un paiement enregistré se corrige par une annulation motivée.

### 1.24 La rubrique Périodes : clôturer et rouvrir un mois

| | |
|---|---|
| Identifiant | `interne.comptabilite.periodes` (langue : fr) |
| Qui la lit | l'équipe |
| Classe | guide (approuvé par l'administration) |
| Décision du propriétaire requise | non |
| Fichier | `docs/goship-ai/connaissances/interne/comptabilite/interne.comptabilite.periodes.fr.md` |
| Empreinte SHA-256 | `c381aea0b31f034876fcc6c977a30168730712593000def407c730bce87517af` |

> La rubrique « Périodes » de « Comptabilité » montre les mois de l'année choisie (cette année ou les deux
> précédentes) : le mois, son statut (ouvert ou clôturé), le nombre de brouillons, le nombre d'écritures
> publiées et le motif de la dernière décision.
>
> Un mois clôturé ne reçoit plus aucune écriture, même automatique : une écriture datée de ce mois reste en
> brouillon. Clôturez vers la fin de chaque mois, une fois ses écritures vérifiées.
>
> Clôturer un mois (administration) :
> 1. Cliquez sur « Clôturer » sur la ligne du mois (un mois commencé ou passé).
> 2. La fenêtre rappelle ce qui reste à faire dans ce mois : les brouillons, les lignes de banque non
>    rapprochées, les dépenses en attente, les anomalies et les écritures déséquilibrées. Réglez-les
>    d'abord si possible : la base compte, la personne décide.
> 3. Écrivez le motif (5 caractères au moins, gardé au journal) et cliquez sur « Clôturer ».
>
> Rouvrir un mois clôturé : « Rouvrir », avec un motif. Le mois reçoit de nouveau des écritures.
>
> Avant de clôturer, ouvrez aussi la rubrique « Contrôles ». Un mois passé qui n'est pas encore clôturé y
> est signalé.

### 1.25 La rubrique Plan comptable

| | |
|---|---|
| Identifiant | `interne.comptabilite.plan_comptable` (langue : fr) |
| Qui la lit | l'équipe |
| Classe | guide (approuvé par l'administration) |
| Décision du propriétaire requise | non |
| Fichier | `docs/goship-ai/connaissances/interne/comptabilite/interne.comptabilite.plan_comptable.fr.md` |
| Empreinte SHA-256 | `f31cd971664dfda5729420ba4258225694e0183aee0e2abf57f84431029c63cf` |

> La rubrique « Plan comptable » de « Comptabilité » liste tous les comptes : numéro, intitulé, classe
> (actif, passif, capitaux, produit, charge), devise (toutes, ou réservé à une seule devise), actif ou non,
> et solde en pesos (DOP) des écritures publiées. C'est un plan de départ, à faire valider par le
> comptable.
>
> Repères utiles : les comptes de trésorerie (caisse, banques, portefeuilles) commencent par 11 ; ce sont
> eux qu'on choisit pour « payé depuis » et pour le rapprochement. Les listes de comptes des formulaires ne
> montrent que les comptes actifs.
>
> Créer un compte (administration) :
> 1. Cliquez sur « Nouveau compte ».
> 2. Écrivez le numéro (3 à 8 chiffres), l'intitulé, choisissez la classe, la devise s'il est réservé à
>    une seule devise, et le numéro du compte parent s'il en a un.
> 3. Cliquez sur « Créer ».
>
> Un compte qui a servi garde son numéro, sa classe et sa devise. Un compte ne s'efface pas : on le
> désactive. Un compte désactivé refuse toute nouvelle ligne d'écriture, et un compte réservé à une devise
> refuse les lignes dans une autre devise. Le choix d'un compte relève du comptable : en cas de doute,
> demandez avant de créer ou d'utiliser un compte.

### 1.26 La rubrique Rapprochement : comparer un relevé de banque à la comptabilité

| | |
|---|---|
| Identifiant | `interne.comptabilite.rapprochement` (langue : fr) |
| Qui la lit | l'équipe |
| Classe | guide (approuvé par l'administration) |
| Décision du propriétaire requise | non |
| Fichier | `docs/goship-ai/connaissances/interne/comptabilite/interne.comptabilite.rapprochement.fr.md` |
| Empreinte SHA-256 | `522f396b8f36350c34bea00b8e0bb5f8e58592a30e9abbbbe20f102d6a95d798` |

> La rubrique « Rapprochement » de « Comptabilité » compare le relevé d'une banque ou d'un portefeuille aux
> écritures publiées. Rapprocher ne modifie aucune écriture ni aucune ligne du relevé : on relie seulement
> les deux. Les gestes sont réservés à l'administration.
>
> 1. Choisissez le compte et sa devise dans la liste en haut.
> 2. « Importer un relevé (CSV) » : choisissez le fichier de la banque. Il faut au moins une colonne
>    « date » et une colonne « montant » (ou « débit » et « crédit ») ; le libellé et la référence sont
>    lus s'ils existent. Confirmez le compte, la devise et le solde de fin du relevé tel que la banque le
>    donne (il sert à mesurer l'écart), puis « Importer ». Une ligne déjà importée est reconnue et écartée ;
>    le nombre de doublons écartés est affiché.
> 3. « Rapprocher automatiquement » : relie seulement les évidences, quand une ligne du relevé et une
>    ligne comptable ont le même montant à trois jours près, sans autre candidat.
> 4. Pour les autres lignes, « Rapprocher » : cochez les lignes comptables qui font ensemble exactement le
>    montant de la ligne du relevé (une seule ligne de même montant est cochée d'office), ajoutez une note,
>    puis « Rapprocher ». Un écart est refusé : passez d'abord l'écriture qui manque (frais bancaires,
>    par exemple), puis rapprochez.
> 5. « Écarter » une ligne du relevé qui ne concerne pas la comptabilité de Goship : motif obligatoire,
>    elle reste au relevé et au journal.
> 6. « Défaire » un rapprochement ou une ligne écartée : motif obligatoire ; la ligne redevient à
>    rapprocher.
>
> Le bloc « État du rapprochement » donne : le solde comptable, le solde du relevé, ce qui est en
> comptabilité mais pas encore à la banque, ce qui est à la banque mais pas encore en comptabilité, et
> l'écart inexpliqué. Solde du relevé = solde comptable − ce qui n'est pas encore à la banque + ce que la
> banque a passé et que la comptabilité n'a pas encore. Ce qui reste est l'écart : il se corrige par une
> écriture, jamais tout seul.
>
> Le bloc « Lignes du relevé » (filtre : toutes, non rapprochées, rapprochées, écartées) montre la date,
> le libellé, la référence, le montant, le statut, le badge « Doublon possible » s'il y a lieu, et avec
> quelles écritures la ligne est rapprochée (ou le nombre de suggestions). Le dernier bloc liste ce qui est
> en comptabilité et pas encore à la banque.
>
> Une ligne de relevé de plus de 30 jours non rapprochée est signalée dans « Contrôles », et le nombre de
> lignes non rapprochées est rappelé avant de clôturer un mois.

### 1.27 La rubrique Taux de change : saisir, vérifier, retirer

| | |
|---|---|
| Identifiant | `interne.comptabilite.taux_change` (langue : fr) |
| Qui la lit | l'équipe |
| Classe | guide (approuvé par l'administration) |
| Décision du propriétaire requise | non |
| Fichier | `docs/goship-ai/connaissances/interne/comptabilite/interne.comptabilite.taux_change.fr.md` |
| Empreinte SHA-256 | `6c34d7c6646000742637eac3c579e007e58c0e25783570599a70cbba3780bf31` |

> La rubrique « Taux de change » de « Comptabilité » tient les taux qui convertissent le dollar (USD) et la
> gourde (HTG) en pesos (DOP). Un taux dit combien de pesos vaut une unité de la devise, à partir d'une
> date.
>
> Saisir un taux (administration) :
> 1. Cliquez sur « Nouveau taux ».
> 2. Choisissez la devise, écrivez le taux (pesos pour une unité), la date à partir de laquelle il vaut
>    (elle commence à minuit, heure de Santo Domingo), la source (banque centrale, banque ou manuel) et la
>    référence de la source (par exemple « BCRD, taux du jour »).
> 3. Cochez « Je l'ai vérifié contre cette source » si c'est le cas ; la référence est alors obligatoire.
> 4. Cliquez sur « Enregistrer ».
>
> Les statuts :
> - À vérifier : le taux est noté mais ne sert jamais. « Vérifier » demande la source qui le confirme.
> - Vérifié : il sert aux écritures datées à partir de sa date.
> - Retiré : il ne sert plus.
>
> Un taux ne se modifie pas : on le retire (« Retirer », avec un motif, seulement s'il n'a jamais servi)
> et on en saisit un autre. La colonne « A servi » dit s'il a déjà été utilisé par une écriture.
>
> Sans taux vérifié pour une date, une écriture en dollars ou en gourdes reste en brouillon : on ne devine
> jamais un taux. Après la saisie et la vérification du taux, publiez les brouillons avec « Publier ce qui
> attend » (Vue d'ensemble) ou « Publier » dans leur fiche. Une écriture publiée garde le taux de sa
> publication, même si un nouveau taux est saisi plus tard.

### 1.28 La rubrique Trésorerie de la comptabilité

| | |
|---|---|
| Identifiant | `interne.comptabilite.tresorerie` (langue : fr) |
| Qui la lit | l'équipe |
| Classe | guide (approuvé par l'administration) |
| Décision du propriétaire requise | non |
| Fichier | `docs/goship-ai/connaissances/interne/comptabilite/interne.comptabilite.tresorerie.fr.md` |
| Empreinte SHA-256 | `35a3d33f1a159248db94485b6532db80dc3a8231dffe5815f856f06522bddcd5` |

> La rubrique « Trésorerie » de « Comptabilité » montre l'argent disponible aujourd'hui, à partir des
> écritures publiées.
>
> En haut, « Disponible » donne le total en pesos (DOP). Le tableau détaille chaque compte de trésorerie
> (caisse, banques, portefeuilles comme MonCash ou Azul) : numéro, intitulé, soldes dans chacune de ses
> devises, solde converti en pesos, et le nombre d'écritures en attente (brouillons) qui le touchent.
>
> À retenir :
> - Ce que doivent les clients n'est pas de la trésorerie : c'est une créance, dans la rubrique Clients.
> - Un brouillon n'est pas compté : si « En attente » n'est pas vide, vérifiez les taux de change ou la
>   période, puis publiez.
> - Pour comparer un compte de banque à son relevé, utilisez la rubrique « Rapprochement ».
> - Les mouvements jour par jour sont dans la Vue d'ensemble ; le détail d'un compte, dans le grand livre
>   des « États financiers ».

### 1.29 La rubrique Vue d'ensemble de la comptabilité

| | |
|---|---|
| Identifiant | `interne.comptabilite.vue_ensemble` (langue : fr) |
| Qui la lit | l'équipe |
| Classe | guide (approuvé par l'administration) |
| Décision du propriétaire requise | non |
| Fichier | `docs/goship-ai/connaissances/interne/comptabilite/interne.comptabilite.vue_ensemble.fr.md` |
| Empreinte SHA-256 | `7a5997ae43edfe1281a53764a7c5f30fd485ebb9dbe35041026ee55dca874713` |

> La Vue d'ensemble est la première rubrique de « Comptabilité ». Elle montre la période choisie
> (« Du », « Au », puis « Appliquer », une année au plus) comparée à la période précédente de même
> longueur. Tous les chiffres viennent des écritures publiées, en pesos (DOP).
>
> Si la comptabilité n'est pas encore démarrée, la rubrique le dit. L'administration voit alors
> « Démarrer la comptabilité » : on choisit la date de démarrage et on écrit un motif. À partir de cette
> date, chaque facture et chaque paiement passent leurs écritures tout seuls ; les factures encore dues à
> cette date entrent pour leur reste dû. La date se fixe une fois pour toutes. Avant le démarrage, rien ne
> change pour les factures et les paiements.
>
> Les cartes de tête, chacune avec sa variation contre la période précédente :
> - Trésorerie disponible : caisse, banques et portefeuilles. Ce que doivent les clients n'en fait pas
>   partie.
> - Produits et Charges de la période.
> - Résultat : produits moins charges. Ce n'est pas encore le bénéfice net.
> - Les clients doivent : les créances, avec l'indication « Concorde » ou « Ne concorde pas » avec le
>   compte Clients.
> - Dû aux fournisseurs : les dettes, rappelées aussi dans leur devise d'origine.
>
> Les panneaux :
> - Produits et charges, jour par jour (courbes).
> - La marge brute : produits du transport, coût du transporteur, marge brute et change réalisé. Le taux
>   de marge est la part du produit du transport qui reste après le coût du transporteur. Ce n'est pas le
>   bénéfice net : ni loyers, ni salaires, ni taxes.
> - Produits par compte.
> - Entrées et sorties de trésorerie (virements entre comptes compris), puis la trésorerie jour par jour
>   et par compte à la fin de la période.
> - Échéances des fournisseurs : les factures en retard, puis celles à payer dans les 45 jours, avec leur
>   reste dû dans la devise de la facture.
> - Dernières écritures : les six dernières publiées ; un clic ouvre leur fiche.
>
> Le bloc « État » donne la date de démarrage, le nombre d'écritures en attente (des brouillons, faute de
> taux de change ou parce que le mois est clôturé) et le nombre d'anomalies notées (rien n'a bloqué une
> facture ni un paiement). Deux boutons :
> - « Publier ce qui attend » (quand des brouillons attendent) : publie tous les brouillons qui peuvent
>   l'être maintenant, par exemple après la saisie d'un taux vérifié.
> - « Rattraper » (administration) : repasse les écritures automatiques qui manquent, par exemple après
>   une anomalie corrigée.
>
> Le bloc « Estimation par colis facturés » est une estimation, pas une écriture : produit des colis
> facturés sur la période, converti au taux du jour de leur facture, moins leur coût calculé chez le
> transporteur. Il signale les coûts encore à saisir (maritime) et les colis sans taux.
>
> En haut de la rubrique, une ligne rappelle la période, la période précédente et le nombre de brouillons
> non comptés.

### 1.30 L'onglet Fiches de l'assistant : relire, approuver, modifier, retirer, importer les fiches et les modules

| | |
|---|---|
| Identifiant | `interne.connaissances.onglet` (langue : fr) |
| Qui la lit | l'équipe |
| Classe | guide (approuvé par l'administration) |
| Décision du propriétaire requise | non |
| Fichier | `docs/goship-ai/connaissances/interne/connaissances/interne.connaissances.onglet.fr.md` |
| Empreinte SHA-256 | `74f63c542b7f593b528af0babae9ffcc55eeae119ba58ed59e50541511074dc1` |

> À quoi il sert : décider de ce que l'assistant a le droit de dire. L'assistant des clients et celui de
> l'équipe ne répondent qu'avec des fiches approuvées ici ; l'assistant de l'équipe ne sert que les
> modules de formation approuvés ici. Qui l'ouvre : la permission de gérer les réglages (settings.manage :
> administration). Une fiche sensible (prix, règle de l'entreprise) ne s'approuve ou ne se retire que par
> un titulaire propriétaire.
>
> Une fiche : un texte sur un sujet, pour un public (public, client ou équipe, avec la permission
> nécessaire pour l'équipe), une classe (guide, procédure, sensible), une langue, une source et l'état de
> sa version (en attente, vérifiée, refusée, retirée). Une fiche est répétée telle quelle par
> l'assistant : la lire en entier avant de l'approuver. Les repères entre doubles accolades sont remplacés
> par la valeur du jour (par exemple le tarif en vigueur) : les garder tels quels.
>
> La liste à revoir : chaque fiche en attente, pour qui, sa classe, sa langue, sa date et son état. Un clic
> ouvre la fenêtre : texte, source, contrôles automatiques. « Approuver » ou « Refuser » demandent un motif ;
> une fiche qui porte un prix ou une règle demande aussi la référence de la décision écrite, sans accents
> ni guillemets (par exemple « Decision proprietaire 26/12/2026 »). Approuver une nouvelle version retire
> d'office l'ancienne.
>
> Modifier : « Modifier » écrit une nouvelle version, qui passe les contrôles automatiques puis attend
> d'être approuvée. L'auteur d'une version ne l'approuve pas lui-même, sauf le titulaire propriétaire.
> Jamais d'adresse e-mail, de téléphone ni de code client dans une fiche.
>
> Versions approuvées : fiche par fiche, la version servie (la plus récente de chaque langue) et celles
> qu'elle remplace. « Retirer » arrête de servir une version (motif obligatoire, journalisé ; fiche
> sensible : le titulaire propriétaire).
>
> Mises à jour du site (« préparer puis approuver ») : les fiches sont écrites avec le site et publiées
> avec lui. L'encart compare les fiches publiées à la base : nouvelle, modifiée, modifiée ici (une version
> écrite à l'écran, jamais cochée d'office) ou identique. « Importer les fiches cochées » (motif
> obligatoire) les met EN ATTENTE : rien n'est servi avant l'approbation. L'encart reste caché si la base
> n'a pas cette fonction.
>
> Les modules de formation : en bas de l'onglet, combien de modules sont servis et combien attendent.
> « Importer les modules » transmet les modules publiés avec le site ; ils arrivent en brouillon. Un clic
> sur un module montre le résumé, les leçons, les étapes et leur pourquoi, le cas pratique, chaque question
> avec sa bonne réponse et son explication. « Approuver » le rend visible dans Apprendre, Guider et
> S'entraîner pour les rôles concernés ; « Refuser » le retire. Motif d'au moins 5 caractères.
>
> La santé : l'onglet signale les fiches dont une dépendance a disparu ou qui ne peuvent pas être servies.
>
> Les liens : ce qui est approuvé ici est ce que lit le panneau de l'assistant (bouton de la barre du
> haut) et la fenêtre « Poser une question » du site et de Mon compte.
>
> Questions types :
> - Comment fonctionne l'onglet Fiches de l'assistant ?
> - Comment approuver une fiche ?
> - Comment refuser une fiche ?
> - Comment modifier une fiche de l'assistant ?
> - Qui peut approuver une fiche sensible ?
> - Comment retirer une fiche approuvée ?
> - Comment importer les nouvelles fiches du site ?
> - Que veut dire modifiée ici ?
> - Comment approuver un module de formation ?
> - Pourquoi l'assistant ne répond pas à ma question ?
> - Pourquoi je ne peux pas approuver ma propre version ?

### 1.31 L'onglet Équipe : rôles, permissions, promotion sur le transport et double authentification

| | |
|---|---|
| Identifiant | `interne.equipe.onglet` (langue : fr) |
| Qui la lit | l'équipe |
| Classe | guide (approuvé par l'administration) |
| Décision du propriétaire requise | non |
| Fichier | `docs/goship-ai/connaissances/interne/equipe/interne.equipe.onglet.fr.md` |
| Empreinte SHA-256 | `6602433e90a429fe4982dac857f4f41a95458bb38cec8c46a9ef790dad4bc086` |

> À quoi il sert : voir qui a accès au tableau de bord, donner les rôles, allumer la promotion sur le
> transport et régler la double authentification. Qui peut quoi : voir l'équipe (users.view) ; donner un
> rôle (roles.manage : administration) ; promotion et double authentification obligatoire (settings.manage :
> administration).
>
> La liste : chaque membre, son rôle et un badge s'il a inscrit un appareil pour la double
> authentification. Le tableau « Ce que chaque rôle peut faire » montre la liste des permissions de chaque
> rôle.
>
> Les rôles : chaque compte a un seul rôle (client, employé, gérant, administrateur). Un rôle ne sert qu'à
> lire sa liste de permissions ; la base vérifie la permission à chaque action. Par exemple, un employé
> enregistre et scanne des colis mais n'encaisse pas ; un gérant encaisse, facture et voit les rapports ;
> l'administration a tous les droits, dont les rôles et les réglages.
>
> Donner un rôle : la personne crée d'abord son compte sur le site. Puis l'administration saisit son
> e-mail, choisit le rôle et clique sur « Donner ce rôle ». Chaque changement est journalisé (qui, quand,
> ancien et nouveau rôle). On ne peut pas changer son propre rôle. Pour retirer l'accès d'une personne
> qui part, donner le rôle « Client ». Aucun autre chemin ne change un rôle, même depuis la base.
>
> La promotion sur le transport : « Allumer ou changer la promotion » : tarif de la promotion par livre,
> dernier jour (facultatif, inclus, heure de Santo Domingo ; vide = jusqu'à ce qu'on l'éteigne) et motif.
> Tant qu'elle est allumée, chaque nouveau colis prend ce tarif (le formulaire du colis le propose) ; les
> colis déjà enregistrés gardent leur prix. « Éteindre la promotion » revient au tarif normal.
>
> La double authentification obligatoire : le bouton de la ligne « Double authentification obligatoire »
> la rend obligatoire pour toute l'équipe (il faut être soi-même connecté avec le code ; journalisé).
> Ensuite chaque membre doit inscrire son téléphone et taper le code à chaque connexion. Les permissions
> des clients ne changent jamais.
>
> Bonnes pratiques : le rôle le plus bas qui suffit ; jamais de compte partagé ; retirer l'accès le jour du
> départ.
>
> Les liens : le rôle décide des onglets visibles et de ce que la base permet partout ; la promotion
> change le tarif du formulaire de l'onglet Colis et la comptabilité garde le tarif de chaque envoi ; la
> double authentification s'applique à tout le tableau de bord.
>
> Questions types :
> - Comment fonctionne l'onglet Équipe ?
> - Comment donner un rôle à un nouvel employé ?
> - Quelle différence entre employé, gérant et administrateur ?
> - Comment retirer l'accès d'un employé qui part ?
> - Comment allumer une promotion ?
> - Comment éteindre la promotion ?
> - La promotion change-t-elle le prix des anciens colis ?
> - Comment rendre la double authentification obligatoire ?
> - Peut-on changer son propre rôle ?
> - Où voir ce que chaque rôle peut faire ?

### 1.32 Corriger, annuler et contrôler les factures

| | |
|---|---|
| Identifiant | `interne.factures.corriger` (langue : fr) |
| Qui la lit | l'équipe |
| Classe | guide (approuvé par l'administration) |
| Décision du propriétaire requise | non |
| Fichier | `docs/goship-ai/connaissances/interne/factures/interne.factures.corriger.fr.md` |
| Empreinte SHA-256 | `a9b3e2f832db37507417a0d8a000a330b63fa0a745609e4e9061597ebb4eae77` |

> Modifier une facture émise avec un motif, ajouter ou retirer le frais de service, changer la balance, annuler une facture ou un paiement, et lire le contrôle de la facturation.
>
> Une facture remise ne se réécrit pas : Une facture déjà donnée au client ne se supprime jamais et ne se recalcule pas à l'affichage. Chaque correction passe par une fonction de la base, avec un motif gardé au journal, et chaque geste reste visible. Le rapport de contrôle signale ce qui paraît incohérent, mais ne corrige rien.
>
> Modifier une facture émise : Depuis la fiche, « Détails » ouvre la facture : on peut changer l'échéance, la note, le lien de paiement et, pour une facture libre, le montant. Corriger un montant exige un motif d'au moins 5 caractères (par exemple « remise accordée au client ») ; la facture est alors marquée « rectifiée » et l'imprime. Les paiements ne sont jamais touchés, et le total ne descend jamais sous ce qui a déjà été payé.
>
> Ajouter ou retirer le frais de service : « Ajouter le frais de service » et « Retirer le frais de service » (permission de modifier les factures) changent la facture par la base. Le frais n'est jamais appliqué deux fois : s'il y est déjà, l'écran dit « déjà inclus ». Le plus simple reste de répondre à la question Oui / Non au moment d'encaisser.
>
> Changer la balance : La balance (montant dû en plus) se change avec un motif d'au moins 5 caractères, gardé au journal. Elle ne descend jamais sous ce qui est déjà payé.
>
> Annuler une facture : « Annuler » (permission d'annuler les factures) demande un motif. La facture n'est pas supprimée : elle garde son numéro, reste consultable et porte « Annulée ». Ses colis pourront être facturés à nouveau. Une facture qui a reçu de l'argent ne s'annule pas : il faut d'abord annuler son paiement.
>
> Annuler un paiement : Un paiement enregistré ne se modifie jamais. En cas d'erreur (mauvais montant, mauvaise facture), on l'annule avec son motif (permission d'annuler les paiements) : il reste visible, barré, avec ce motif, et le reste à payer remonte d'autant. Puis on saisit le bon paiement. Les deux restent visibles : c'est voulu, la trace explique ce qui s'est passé.
>
> Le contrôle de la facturation : « Contrôler » (avec le droit de voir les rapports) ouvre la liste des anomalies : ce qui paraît incohérent dans la facturation. Pour chaque point, la correction se fait par le bon chemin : annuler et refacturer, annuler un paiement, ajouter ou retirer le frais. Chaque geste reste au journal.
>
> Pas à pas :
> 1. Ouvrez la fiche de la facture à corriger, puis « Détails ».
> 2. Changez l'échéance, la note ou le lien ; pour corriger un montant, écrivez le motif (au moins 5 caractères).
> 3. Cliquez sur « Enregistrer » et lisez le message de la base.
> 4. Pour le frais de service, utilisez « Ajouter » ou « Retirer le frais de service ».
> 5. Pour une erreur de paiement, ouvrez « Détails » : dans la section Paiements, cliquez sur « Annuler » à côté du paiement faux et écrivez le motif.
> 6. Saisissez ensuite le bon paiement avec « Encaisser ».
> 7. Pour annuler une facture sans paiement, cliquez sur « Annuler », écrivez le motif et confirmez.
> 8. Chaque semaine, cliquez sur « Contrôler » et traitez chaque anomalie par le bon chemin.
>
> Questions types :
> - Comment modifier une facture ?
> - Comment changer le montant d'une facture ?
> - Comment annuler une facture ?
> - Comment ajouter ou retirer le frais de service ?
> - Comment changer la balance ?
> - Comment annuler un paiement ?
> - Que veut dire facture rectifiée ?
> - À quoi sert le bouton Contrôler ?

### 1.33 Lire la liste des factures et créer une facture

| | |
|---|---|
| Identifiant | `interne.factures.creer` (langue : fr) |
| Qui la lit | l'équipe |
| Classe | guide (approuvé par l'administration) |
| Décision du propriétaire requise | non |
| Fichier | `docs/goship-ai/connaissances/interne/factures/interne.factures.creer.fr.md` |
| Empreinte SHA-256 | `db99712970f870d6c8e5c6aa9e46209b0b8f75b7db63650f0fffc62a30a20f65` |

> Les états d'une facture, la liste et ses filtres, la fiche, l'envoi par WhatsApp, et la création d'une facture : colis à facturer, échéance, balance, devise de paiement et lien de paiement.
>
> La facture naît avec le colis : Quand un colis est enregistré, la base crée sa facture elle-même, sans frais de service. « Nouvelle facture » sert donc à facturer des colis qui n'ont pas de facture active (par exemple après une annulation), ou à créer une facture libre. Un colis déjà sur une facture active est refusé : on ne facture jamais deux fois le même colis.
>
> Les états d'une facture : La base stocke trois statuts (à payer, payée, annulée) et en déduit deux autres : « payée en partie » (un acompte reçu) et « en retard » (échéance passée avec un reste à payer). Le payé, le reste et l'état sont calculés par la base. Le grand total est arrêté à la création ; il ne change que par une correction motivée.
>
> La liste et la fiche : Le filtre propose : à payer, payées en partie, en retard, toutes, payées, annulées ; « Afficher plus de factures » charge la suite. Avec le droit de voir les rapports, trois chiffres en haut : à encaisser, en retard, encaissé ce mois-ci. Un clic sur une ligne ouvre la fiche : lignes, paiements et montants, tous lus par la même règle que la facture imprimée. Les boutons de la fiche : « Encaisser », « Imprimer », « Détails », « WhatsApp », « Sortir des colis », « Annuler », selon l'état et votre rôle.
>
> Le bouton WhatsApp : Pour une facture avec un reste à payer et un client qui a un téléphone, « WhatsApp » ouvre WhatsApp avec un message déjà écrit dans la langue du client : son prénom, le numéro de facture, le montant à payer (et son équivalent dans sa devise) et le lien de paiement s'il existe. C'est vous qui envoyez le message depuis WhatsApp : relisez-le avant d'appuyer sur Envoyer.
>
> Créer une facture : Saisissez le code client : seuls les colis de ce client apparaissent, car une facture ne mélange jamais deux clients. Cochez les colis à facturer ; le montant est calculé à partir des colis cochés, sans frais de service (ils s'ajoutent au regroupement ou à l'encaissement). Indiquez l'échéance (« À payer avant le ») et, si besoin, une note pour le client. Le récapitulatif montre total colis, frais de service, balance ajoutée, grand total, déjà payé et reste à payer.
>
> La balance : La balance est un montant que le client doit en plus (par exemple un ancien solde). Elle s'ajoute au total de la facture. Son motif est obligatoire dès qu'elle est inscrite ou changée, et il est gardé au journal. La balance ne descend jamais sous ce qui a déjà été payé.
>
> La devise de paiement : La facture reste toujours en dollars. Si le client paie en gourdes (HTG) ou en pesos dominicains (DOP), choisissez sa devise : la facture montre aussi le montant dans cette devise. Le taux vient du taux vérifié de la comptabilité ; « Saisir le taux à la main » permet un autre taux, que la base refuse s'il est trop éloigné du taux vérifié. Ce taux n'entre dans aucune écriture : il sert seulement à dire combien payer.
>
> Le lien de paiement : Laissé vide, un lien PayPal est créé avec le montant : le client paie par carte Visa ou Mastercard. Vous pouvez aussi coller un lien Azul. Ne collez jamais un lien que vous ne connaissez pas.
>
> Pas à pas :
> 1. Ouvrez l'onglet « Factures » et choisissez le filtre (à payer, en retard…).
> 2. Cliquez sur une facture pour ouvrir sa fiche et lire ses lignes, ses paiements et son reste.
> 3. Pour une nouvelle facture, cliquez sur « Nouvelle facture ».
> 4. Saisissez le code client, puis cochez les colis à facturer.
> 5. Vérifiez le montant et le récapitulatif ; indiquez l'échéance.
> 6. Si le client doit un ancien solde, inscrivez la balance et son motif.
> 7. Choisissez la devise du client (USD, HTG ou DOP) ; ne saisissez un taux à la main que sur instruction.
> 8. Laissez le lien de paiement vide pour un lien PayPal automatique, puis cliquez sur « Enregistrer ».
> 9. Pour l'envoyer, cliquez sur « Imprimer » ou « WhatsApp » depuis la fiche, et relisez le message.
>
> Questions types :
> - Comment créer une facture ?
> - Quels sont les états d'une facture ?
> - Pourquoi le colis a déjà une facture ?
> - Comment envoyer une facture par WhatsApp ?
> - C'est quoi la balance ?
> - Comment facturer en gourdes ou en pesos ?
> - D'où vient le taux de la devise de paiement ?
> - Comment mettre un lien de paiement ?
> - Que veut dire en retard ?

### 1.34 Encaisser un paiement

| | |
|---|---|
| Identifiant | `interne.factures.encaisser` (langue : fr) |
| Qui la lit | l'équipe |
| Classe | guide (approuvé par l'administration) |
| Décision du propriétaire requise | non |
| Fichier | `docs/goship-ai/connaissances/interne/factures/interne.factures.encaisser.fr.md` |
| Empreinte SHA-256 | `35356747807870432a8c1b14c142bf9d7ac3d51d6c5ebc77a65969f0ba0c9de8` |

> Enregistrer un paiement sur une facture : le frais de service, l'acompte, ce qui ne se modifie plus et comment corriger une erreur.
>
> Un paiement, une ligne : Chaque encaissement est une ligne de paiement, écrite seulement par la base. Un acompte suffit : la facture reste « à payer » pour le reste. Un trop-payé est refusé. Le statut de la facture, le montant payé et la date de paiement suivent les paiements : aucune page ne les écrit.
>
> Le frais de service à l'encaissement : La fenêtre « Encaisser » demande « Ajouter le frais de service ? » (Oui / Non) avant de confirmer. Avec Oui, les frais puis le paiement sont enregistrés dans la même opération. Si les frais sont déjà sur la facture, la fenêtre le dit : ils ne s'ajoutent jamais une seconde fois.
>
> Corriger une erreur : Un paiement enregistré ne se modifie ni ne se supprime. En cas d'erreur, on l'annule avec un motif, puis on saisit le bon : les deux restent visibles. Une facture qui a reçu de l'argent ne s'annule pas.
>
> Pas à pas :
> 1. Ouvrez la facture (onglet Factures, clic sur la ligne) et cliquez sur « Encaisser ».
> 2. Répondez à « Ajouter le frais de service ? » par Oui ou Non.
> 3. Vérifiez le récapitulatif : total, déjà payé, reste à payer.
> 4. Saisissez le montant reçu, le moyen de paiement et la date de réception.
> 5. Ajoutez la référence (n° de reçu, de transaction) si vous l'avez.
> 6. Cliquez sur « Enregistrer le paiement ».
>
> Questions types :
> - Comment encaisser un paiement ?
> - Comment enregistrer un acompte ?
> - Faut-il ajouter le frais de service à l'encaissement ?
> - Comment corriger un paiement faux ?
> - Peut-on modifier un paiement ?
> - Pourquoi la base refuse un trop-payé ?

### 1.35 L'onglet Factures : la liste, les états, la fiche d'une facture, les actions et les liens

| | |
|---|---|
| Identifiant | `interne.factures.onglet` (langue : fr) |
| Qui la lit | l'équipe |
| Classe | guide (approuvé par l'administration) |
| Décision du propriétaire requise | non |
| Fichier | `docs/goship-ai/connaissances/interne/factures/interne.factures.onglet.fr.md` |
| Empreinte SHA-256 | `570028fd925e246c9368aafdef988056009f996215972b4e494c083e54b26a07` |

> À quoi il sert : suivre ce que chaque client doit, encaisser, regrouper, corriger et envoyer les
> factures. Qui peut quoi : voir (invoices.view), créer (invoices.create), modifier (invoices.edit),
> annuler une facture (permission d'annuler les factures), encaisser (payments.create), annuler un
> paiement (permission d'annuler les paiements), contrôler la facturation (reports.view). En pratique :
> l'administration et la gérance ; un employé n'encaisse pas.
>
> Comment naît une facture : à l'enregistrement d'un colis, la base crée sa facture elle-même, sans frais
> de service. « Nouvelle facture » sert à facturer des colis sans facture active (après une annulation)
> ou à faire une facture libre. Un colis déjà sur une facture active est refusé : jamais deux fois.
>
> Les attributs d'une facture : numéro, client, lignes (un colis par ligne, avec son prix et son tarif ;
> aucun tarif par livre si le prix a été fixé à la main), frais de service (zéro ou appliqués une seule
> fois), balance (montant dû en plus, compris dans le total), grand total (arrêté à la création), payé,
> reste à payer, état, échéance, note pour le client, lien de paiement (PayPal automatique ou Azul),
> devise de paiement (USD, HTG ou DOP, avec son taux), marque « rectifiée » si un montant a été corrigé,
> lien vers la facture qui la remplace après un regroupement.
>
> Les états : trois stockés (à payer, payée, annulée) et deux déduits (« payée en partie » si un acompte
> est reçu, « en retard » si l'échéance est passée avec un reste). Payé, reste et état sont calculés par
> la base ; écran, papier et espace du client montrent les mêmes montants.
>
> La liste : filtre (à payer, payées en partie, en retard, toutes, payées, annulées) et « Afficher plus de
> factures ». Avec le droit de voir les rapports : trois chiffres en haut (à encaisser, en retard,
> encaissé ce mois-ci). Le chiffre à côté de « Factures » dans le menu compte les factures à suivre.
>
> La fiche (clic sur la ligne) : lignes, paiements et montants. Boutons selon l'état et le rôle :
> « Encaisser », « Imprimer », « Détails » (échéance, note, lien, montant d'une facture libre, paiements
> et leur annulation), « WhatsApp » (message déjà écrit dans la langue du client, que l'on envoie soi-même),
> « Regrouper avec d'autres factures de ce client », « Sortir des colis », « Ajouter / Retirer le frais de
> service », « Annuler ». Les gestes détaillés sont dans les fiches « Créer », « Encaisser », « Regrouper »
> et « Corriger ».
>
> Les règles : une facture remise ne se supprime ni ne se recalcule ; chaque correction a un motif gardé
> au journal ; un paiement ne se modifie jamais, il s'annule ; une facture qui a reçu de l'argent ne
> s'annule pas ; le frais de service n'est jamais appliqué deux fois ; un trop-payé est refusé.
>
> Les liens : les colis viennent de l'onglet Colis (« Voir la facture » dans la fiche d'un colis) ; les
> paiements nourrissent « Encaissements » (Analytics, module Finances), les rapports, la Vue générale
> (facturé, derniers paiements) et la comptabilité (créance à la facture, revenu à l'encaissement) ; le
> taux d'une devise de paiement vient des taux vérifiés de la Comptabilité ; le client voit ses factures
> dans son espace et l'application, et peut les payer par le lien.
>
> Questions types :
> - Comment fonctionne l'onglet Factures ?
> - Comment lire la fiche d'une facture ?
> - Quels sont les attributs d'une facture ?
> - Pourquoi la facture du colis existe déjà ?
> - Que veut dire payée en partie ?
> - Qui peut encaisser une facture ?
> - Où voir les paiements d'une facture ?
> - Comment imprimer une facture ?
> - La facture apparaît-elle dans la comptabilité ?
> - Que veulent dire les trois chiffres en haut des factures ?

### 1.36 Regrouper des factures et sortir des colis d'une facture

| | |
|---|---|
| Identifiant | `interne.factures.regrouper` (langue : fr) |
| Qui la lit | l'équipe |
| Classe | guide (approuvé par l'administration) |
| Décision du propriétaire requise | non |
| Fichier | `docs/goship-ai/connaissances/interne/factures/interne.factures.regrouper.fr.md` |
| Empreinte SHA-256 | `4990e7e291b7b3420447e95573342e2f1ef5288f663359ebcc9d1ef671061a23` |

> Réunir sur une seule facture les colis d'un client, appliquer le frais de service une seule fois, ajouter un colis, et le chemin inverse : sortir des colis d'un regroupement.
>
> Pourquoi regrouper : Un client qui a plusieurs colis a plusieurs factures (une par colis enregistré). Les regrouper donne une seule facture, plus simple à payer, et le frais de service n'y compte qu'une fois. Il faut la permission de créer et d'annuler des factures.
>
> Ce que fait le regroupement : Les factures cochées, et les colis ajoutés, sont réunis sur une seule nouvelle facture. Les anciennes sont annulées et renvoient vers la nouvelle : rien n'est effacé. Chaque colis garde son prix. Seules les factures de colis sans aucun paiement se regroupent, et toujours d'un seul client.
>
> Le frais de service, une seule fois : La case « Appliquer le frais de service à la nouvelle facture » est cochée d'office : le frais s'ajoute une fois pour toute la facture, sur une ligne à part. Sans elle, il pourra s'ajouter à l'encaissement. Il ne s'applique jamais deux fois : s'il est déjà inclus, la base ne l'ajoute pas.
>
> Ajouter un colis, encaisser, retirer : « Ajouter un colis » montre les colis du client qui peuvent rejoindre la facture : sans facture, ou sur une facture à payer sans aucun paiement (celle-ci entre alors avec eux). Dans la fenêtre, « Encaisser » enregistre le paiement d'une facture : payée, elle quitte la liste. « Retirer » l'enlève de la liste sans rien changer à la facture ; « Tout remettre » la remet. Le récapitulatif montre le nombre de colis, le sous-total, le frais (une fois) et la nouvelle facture.
>
> Sortir des colis d'une facture : Le chemin inverse : « Sortir des colis » (fiche de la facture) fait passer les colis cochés sur leur propre facture ; les autres restent ensemble sur une seconde facture. L'ancienne est annulée et renvoie vers la nouvelle. Le frais de service reste sur la facture qui garde le regroupement ; celle des colis sortis n'en a pas (il pourra s'ajouter à l'encaissement). Le lien de paiement n'est pas recopié : un nouveau est posé. Seule une facture de colis à payer, sans paiement, se découpe ainsi.
>
> Sortir et encaisser : « Sortir et encaisser » sort les colis puis ouvre aussitôt le paiement de la facture des colis sortis : pratique quand le client paie seulement les colis qu'il emporte. L'aperçu montre, avant de confirmer, la facture d'aujourd'hui, les colis qui sortent, ce qui reste et le total après la sortie.
>
> Pas à pas :
> 1. Ouvrez une facture à payer du client et cliquez sur « Regrouper avec d'autres factures de ce client ».
> 2. Cochez les factures à réunir.
> 3. Si un colis manque, cliquez sur « Ajouter un colis », cherchez-le et cliquez sur « Ajouter la sélection ».
> 4. Laissez cochée « Appliquer le frais de service » sauf instruction contraire.
> 5. Vérifiez le récapitulatif : nombre de colis, sous-total, frais, nouvelle facture.
> 6. Cliquez sur « Regrouper ».
> 7. Pour l'inverse, ouvrez la facture regroupée, cliquez sur « Sortir des colis » et cochez les colis qui sortent.
> 8. Lisez l'aperçu, puis cliquez sur « Sortir du regroupement », ou « Sortir et encaisser » si le client paie tout de suite.
>
> Questions types :
> - Comment regrouper des factures ?
> - Comment ajouter un colis à une facture ?
> - Comment sortir des colis d'une facture ?
> - Le frais de service compte-t-il une fois au regroupement ?
> - Que deviennent les anciennes factures après un regroupement ?
> - Comment encaisser seulement les colis que le client emporte ?

### 1.37 Suivre, modifier et supprimer les pré-alertes

| | |
|---|---|
| Identifiant | `interne.prealertes.gerer` (langue : fr) |
| Qui la lit | l'équipe |
| Classe | guide (approuvé par l'administration) |
| Décision du propriétaire requise | non |
| Fichier | `docs/goship-ai/connaissances/interne/prealertes/interne.prealertes.gerer.fr.md` |
| Empreinte SHA-256 | `0b22e06c116c606c4a4b0178097f1263d468583b51d0c4cbacd24f245d65f098` |

> La liste des achats annoncés par les clients, ses filtres, le passage automatique à « Reçue », et comment modifier ou supprimer une pré-alerte en attente avec un motif.
>
> Une pré-alerte, c'est une annonce : Le client annonce un achat depuis l'application ou son espace : magasin, contenu, mode, valeur, numéro de suivi du vendeur, numéro de commande et autres numéros de suivi. Ce n'est pas encore un colis : rien n'est reçu, aucun statut n'existe. L'onglet Pré-alertes liste ces annonces ; il ne fait que les lire, sauf la modification et la suppression.
>
> Les filtres et la recherche : La liste s'ouvre sur « En attente » ; les autres choix sont « Reçues », « Annulées » et « Toutes ». La recherche accepte le numéro de suivi, le magasin, le contenu ou le client. Le transporteur affiché (UPS, USPS, Amazon Logistics) n'apparaît que si la forme du numéro le prouve ; sinon, rien n'est deviné.
>
> Le passage à « Reçue » : Une pré-alerte passe toute seule à « Reçue » quand un colis est enregistré pour le même client avec le même numéro de suivi (ou l'un de ses autres numéros annoncés). Le bouton « Enregistrer le colis » de la ligne ouvre le formulaire du colis déjà rempli avec la pré-alerte. On ne marque jamais une pré-alerte « Reçue » à la main : c'est l'enregistrement du colis qui le fait.
>
> Modifier une pré-alerte : Seule une pré-alerte en attente se modifie (permission de modifier les colis). La fenêtre « Modifier la pré-alerte » reprend magasin, mode, contenu, numéro de suivi, numéro de commande, valeur et autres numéros, avec les mêmes contrôles que lorsque le client l'a créée. Le motif est facultatif et gardé au journal. Le client voit la pré-alerte modifiée dans son espace et l'application ; un numéro de suivi changé est suivi à nouveau chez le transporteur.
>
> Supprimer une pré-alerte : La suppression demande la permission de supprimer et un motif obligatoire. Elle est refusée pour une pré-alerte déjà reçue. La pré-alerte disparaît de la liste, de l'espace du client et de l'application ; le journal d'audit en garde une copie complète avec le motif. Préférez modifier : une suppression se justifie pour un doublon ou une annonce faite par erreur.
>
> Pas à pas :
> 1. Ouvrez l'onglet « Pré-alertes » ; la liste montre les pré-alertes en attente.
> 2. Cherchez par numéro de suivi, magasin, contenu ou client.
> 3. Quand le carton est là, cliquez sur « Enregistrer le colis » sur la ligne.
> 4. Pour corriger une annonce en attente, ouvrez sa modification et changez le champ faux.
> 5. Écrivez le motif, puis « Enregistrer ».
> 6. Pour un doublon, choisissez la suppression, écrivez le motif obligatoire et confirmez.
> 7. Changez le filtre sur « Reçues » pour vérifier qu'un achat a bien été rapproché.
>
> Questions types :
> - Comment modifier une pré-alerte ?
> - Comment supprimer une pré-alerte ?
> - Quand une pré-alerte passe à reçue ?
> - Peut-on marquer une pré-alerte reçue à la main ?
> - Comment chercher une pré-alerte ?

### 1.38 L'onglet Pré-alertes du tableau de bord

| | |
|---|---|
| Identifiant | `interne.prealertes.traiter` (langue : fr) |
| Qui la lit | l'équipe |
| Classe | guide (approuvé par l'administration) |
| Décision du propriétaire requise | non |
| Fichier | `docs/goship-ai/connaissances/interne/prealertes/interne.prealertes.traiter.fr.md` |
| Empreinte SHA-256 | `74b2d2fd4fe33c0c593705bb27f933363ad9aea8811758bb28b80595f76794d9` |

> L'onglet « Pré-alertes » montre les achats que les clients ont annoncés avant leur arrivée. Le filtre
> choisit les pré-alertes en attente, reçues, annulées, ou toutes.
>
> Une pré-alerte passe à « Reçue » toute seule quand un colis est enregistré pour le même client avec le
> même numéro de suivi. Il n'y a rien à faire à la main.
>
> Modifier une pré-alerte en attente demande la permission shipments.edit ; le motif est facultatif.
> La supprimer demande shipments.delete et un motif obligatoire ; une pré-alerte déjà reçue ne se
> supprime jamais. Le journal garde une trace de chaque modification et de chaque suppression.

### 1.39 L'onglet Programmes : anniversaires, bienvenue, parrainage, GOPOINTS et avantages

| | |
|---|---|
| Identifiant | `interne.programmes.onglet` (langue : fr) |
| Qui la lit | l'équipe |
| Classe | guide (approuvé par l'administration) |
| Décision du propriétaire requise | non |
| Fichier | `docs/goship-ai/connaissances/interne/programmes/interne.programmes.onglet.fr.md` |
| Empreinte SHA-256 | `75ad0f3671fcb45905b1efe765650fc86ab1b4ae0a93168a442db28a1ce12ff3` |

> À quoi il sert : suivre et régler les programmes de fidélité des clients. Qui peut quoi : lire
> (programs.view : administration et gérance) ; régler, publier, suspendre (permission de gérer les
> programmes : administration) ; corriger un solde de points (points.adjust) ; voir les anniversaires
> (permission des anniversaires). Un employé ne voit ni les programmes ni les dates de naissance.
>
> Les cinq rubriques : Anniversaires, Offre de bienvenue (GOship APP Welcome), Parrainages (GOship Refer),
> GOPOINTS et Avantages.
>
> Rien n'est promis avant d'être acquis : chaque programme naît éteint ou en brouillon et ne promet rien au
> client tant qu'il n'est pas complet et publié. Aucune valeur commerciale n'est écrite dans le code :
> l'équipe règle chaque programme. Un avantage « en attente » est dit en attente ; une opération annulée
> ou remboursée avant validation annule l'avantage. Ne jamais promettre un avantage que l'écran ne montre
> pas comme obtenu.
>
> Anniversaires : un message par client et par année, le jour même, dans la langue du client, par
> l'application et, si configurés, le push et l'e-mail ; jamais par WhatsApp. Aucun cadeau n'est promis
> par le message de base. Le client peut couper son message. Les dates de naissance sont protégées : elles
> vivent dans une table fermée et ne se donnent à personne.
>
> Bienvenue et parrainage : ce sont des campagnes (nom, dates, récompense, opération qualifiante,
> limites) qui passent de brouillon à publiée, et peuvent être suspendues, reprises ou terminées. Le
> parrainage écarte les cas douteux (même adresse ou même téléphone que le parrain, plafonds atteints) :
> ils apparaissent comme cas à examiner ; un parrainage peut être refusé avec un motif.
>
> GOPOINTS : le solde est un registre ; chaque mouvement (gagné, utilisé, expiré, annulé) est une ligne
> qui ne se modifie jamais, et un solde n'est jamais négatif. Une erreur se corrige par « Corriger un
> solde », avec un motif : une ligne de plus.
>
> Avantages : un avantage hors points (crédit d'expédition, réduction sur les frais de service, bonus,
> avantage sur un prochain colis) est enregistré, pas appliqué : l'équipe l'applique à la main sur la
> facture. La facturation n'est jamais modifiée automatiquement. La rubrique montre aussi les erreurs des
> programmes ; une erreur de programme ne bloque jamais une réception de colis ou un paiement.
>
> Les liens : les programmes réagissent à la réception d'un colis et au paiement d'une facture (et à leur
> annulation) ; le client voit ses points et avantages dans « Mes avantages » de son espace ; l'avantage
> s'applique dans l'onglet Factures.
>
> Questions types :
> - Comment fonctionne l'onglet Programmes ?
> - Comment voir les points d'un client ?
> - Comment corriger un solde de GOPOINTS ?
> - Comment fonctionne le parrainage ?
> - C'est quoi l'offre de bienvenue ?
> - Les clients reçoivent-ils un message d'anniversaire ?
> - Comment appliquer un avantage sur une facture ?
> - Pourquoi un employé ne voit pas les programmes ?
> - Peut-on promettre une récompense à un client ?

### 1.40 L'onglet Rapport : afficher, imprimer, enregistrer un rapport et l'historique des modifications

| | |
|---|---|
| Identifiant | `interne.rapports.onglet` (langue : fr) |
| Qui la lit | l'équipe |
| Classe | guide (approuvé par l'administration) |
| Décision du propriétaire requise | non |
| Fichier | `docs/goship-ai/connaissances/interne/rapports/interne.rapports.onglet.fr.md` |
| Empreinte SHA-256 | `661b7655910ee1f36223dccbf37f558f5525a0e9cf0b3af746e299eb2c15d607` |

> À quoi il sert : produire un document sur une période (colis, factures, paiements, clients, événements,
> activité), l'imprimer ou en faire un PDF, et le refaire à volonté. Qui peut quoi : voir, imprimer, PDF
> (reports.view) ; créer et enregistrer (reports.create : administration et gérance) ; modifier et
> supprimer un rapport enregistré (administration) ; historique des modifications (audit_logs.view :
> administration seulement).
>
> Un rapport, c'est une question à la base : on choisit une période, deux filtres et un type ; la base
> compte tout et rend les lignes page par page (50 à l'écran, jusqu'à 2 000 pour le papier). Rien n'est
> calculé par la page.
>
> Période : aujourd'hui, journalier, hebdomadaire (du lundi au dimanche), mensuel, trimestriel, annuel ou
> personnalisée, en jours de Santo Domingo. Filtres : statut du colis (en attente, c'est-à-dire reçu ou
> emballé ; en transit ; disponible ; livré ; action requise) et paiement / facture (payé, impayé,
> annulé, supprimé). Type : rapport complet, colis, factures, paiements, clients, événements ou activité
> du système. Puis « Afficher ».
>
> Imprimer et PDF : le résultat montre ses chiffres clés et ses sections ; choisir la page (A4
> automatique, portrait ou paysage), puis « Imprimer » ou « PDF ». Le papier porte un pied de page et
> « Page 2 / 5 ». Le PDF est celui de la fenêtre d'impression du navigateur ou de l'application de
> bureau. « Détails » montre les lignes ; « Fermer » revient au formulaire.
>
> Créer et enregistrer : « Créer un rapport » ouvre une fenêtre : nom, type, période, dates, filtres et
> données à inclure (colis, factures, paiements, activités, clients, événements des colis, statistiques
> financières), puis « Générer le rapport ». « Enregistrer ce rapport » garde sa définition, pas ses
> chiffres : il se relit avec ses dates à chaque ouverture. Supprimer un rapport n'efface que lui, jamais
> les colis, factures ou paiements.
>
> Factures et colis supprimés : le filtre « supprimé » les lit dans le journal d'audit. Ils ne sont
> jamais comptés dans le facturé.
>
> L'activité du système : le type « activité » lit le journal d'audit, ligne par ligne, en ne montrant que
> ce que le rôle a le droit de voir.
>
> L'historique des modifications (administration) : chaque modification d'un colis ou d'une facture, avec
> qui, quand, l'ancienne et la nouvelle valeur, et le motif. Filtres : numéro de colis ou de facture,
> dates, objet (colis, factures), administrateur. Ce journal ne se modifie ni ne s'efface, et n'est
> jamais montré au client.
>
> Les liens : les données viennent des onglets Colis, Factures et Clients et du journal ; pour comparer
> deux périodes en courbes, c'est Analytics ; pour les états financiers, c'est la Comptabilité.
>
> Questions types :
> - Comment fonctionne l'onglet Rapport ?
> - Comment faire un rapport mensuel ?
> - Comment imprimer un rapport en PDF ?
> - Comment enregistrer un rapport ?
> - Un rapport enregistré garde-t-il ses chiffres ?
> - Qui peut supprimer un rapport ?
> - Comment voir les factures supprimées ?
> - Comment savoir qui a modifié un colis ou une facture ?
> - Où est l'historique des modifications ?
> - Quels types de rapports existent ?

### 1.41 Les Réglages du tableau de bord : affichage, mon compte, poste de scan et système

| | |
|---|---|
| Identifiant | `interne.reglages.fenetre` (langue : fr) |
| Qui la lit | l'équipe |
| Classe | guide (approuvé par l'administration) |
| Décision du propriétaire requise | non |
| Fichier | `docs/goship-ai/connaissances/interne/reglages/interne.reglages.fenetre.fr.md` |
| Empreinte SHA-256 | `ed9d8388e42f3a03dcdf09dd9c546a6a9e7a6f7d05286896cbc40149a33b6b9f` |

> Les Réglages s'ouvrent par « Réglages » en bas du menu, par le menu d'affichage (« Tous les
> réglages… ») ou par le menu du compte. Ce sont des préférences de cet appareil : chaque membre règle
> les siennes, aucune donnée de l'entreprise n'y change.
>
> Affichage :
> - Apparence : claire, sombre ou celle du système.
> - Animations : les cartes qui apparaissent au défilement ; coupées d'office si le système demande moins
>   d'animations.
> - Période de la vue générale à l'ouverture : aujourd'hui, 7 ou 30 derniers jours, ce mois-ci, mois
>   précédent, cette année.
> - Lignes par page : 10, 25, 50 ou 100 (colis, clients, colis à traiter).
> - Colis « sans mouvement » : 3, 7, 14 ou 30 jours sans événement (chiffre, alerte et liste à traiter).
> - Menu latéral réduit : les icônes seulement.
> - Secondes dans l'horloge.
> - Notifications du poste de travail : une notification du système quand une alerte apparaît (action
>   requise, facture en retard…) et que la fenêtre n'est pas au premier plan.
> - « Rétablir l'affichage par défaut ».
>
> Mon compte : e-mail, rôle, permissions, état de la double authentification ; « Inscrire un appareil »,
> « Voir ce que chaque rôle peut faire », « Se déconnecter ». Un rôle ne se change que depuis l'onglet
> Équipe, par l'administration.
>
> Poste de scan : lieu de ce poste, mode et son, réglés dans l'onglet Scanner et gardés sur l'appareil ;
> « Ouvrir le poste de scan ».
>
> Système : données mises à jour en direct ; périodes comptées en jours de Santo Domingo ; date et heure
> affichées, celles de l'appareil ; version de l'application ; raccourcis clavier : Ctrl / ⌘ + K pour la
> recherche rapide, Ctrl / ⌘ + Maj + S pour le poste de scan, Échap pour fermer. Le tarif, les frais de
> service, les statuts et les permissions vivent dans la base et ne se changent pas depuis cet écran.
>
> Questions types :
> - Comment fonctionnent les réglages ?
> - Comment changer le nombre de lignes par page ?
> - Comment changer la période à l'ouverture ?
> - Comment régler le seuil sans mouvement ?
> - Comment réduire le menu ?
> - Comment recevoir des notifications sur mon ordinateur ?
> - Quels sont les raccourcis clavier ?
> - Les réglages changent-ils pour mes collègues ?
> - Peut-on changer le tarif dans les réglages ?

### 1.42 L'onglet Scanner en détail : codes lus, modes, opérations, messages et coupures de réseau

| | |
|---|---|
| Identifiant | `interne.scanner.onglet` (langue : fr) |
| Qui la lit | l'équipe |
| Classe | guide (approuvé par l'administration) |
| Décision du propriétaire requise | non |
| Fichier | `docs/goship-ai/connaissances/interne/scanner/interne.scanner.onglet.fr.md` |
| Empreinte SHA-256 | `6fad235f3807977972f95b8d48875025a8fb08b6b8121ef5acfc17d94cdf0b2b` |

> À quoi il sert : enregistrer les étapes des colis à la chaîne, avec un lecteur de codes, à la réception,
> au chargement, à l'arrivée et à la remise. Qui l'ouvre : la permission de scanner (shipments.scan).
> Le poste n'est qu'une porte de plus vers la même opération que la fenêtre « Mettre à jour » de la fiche
> d'un colis : aucune règle n'y vit, la base décide.
>
> Ce que lit le poste : le code-barres de l'étiquette GoShip (le numéro du colis), le QR code de
> l'étiquette (le lien de suivi) et le numéro de suivi du vendeur imprimé sur le carton (principal ou
> associé). Un scanner USB ou Bluetooth en mode clavier n'a rien à installer. On peut aussi taper le
> numéro et cliquer sur « Rechercher ». Un code illisible est refusé tout de suite (« CODE INVALIDE »)
> sans rien demander à la base.
>
> Les réglages du poste : « Lieu de ce poste » (l'agence où l'on scanne, obligatoire pour « Disponible »,
> car le client lit où retirer son colis) et « Son » (un bip différent pour un succès, une information,
> une erreur). Ils restent sur cet ordinateur ; Réglages > Poste de scan les montre. Dans l'application
> de bureau, chaque scan porte aussi le nom du poste.
>
> Les modes : « Consulter » (par défaut) affiche le colis et les opérations que la base permet ; on
> choisit puis « Confirmer ». À utiliser pour un colis isolé, pour « Action requise » (une raison) et
> « Action résolue » (une décision). Les modes « Rapide : … à chaque scan » enregistrent la même
> opération pour chaque colis scanné, sans confirmation (par exemple tout un chargement) ; ils
> n'existent pas pour « Action requise » et « Action résolue ». Revenir à « Consulter » après le lot.
>
> Les opérations publiques (vues par le client) : Emballé, Expédié (embarqué), Arrivé au centre de
> distribution, Transféré à la succursale, Disponible, Livré, Action requise, Action résolue. Les
> opérations internes (jamais montrées au client), seulement tant que le colis est reçu ou emballé :
> Inspecté, Consolidé, Chargé. Une consultation n'écrit rien.
>
> Les messages : COLIS TROUVÉ ; COLIS DÉJÀ LIVRÉ ou ACTION REQUISE (lire la fiche avant d'agir) ; COLIS
> INTROUVABLE ; PAS ENCORE DE COLIS : PRÉ-ALERTE TROUVÉE (enregistrer le colis depuis l'annonce) ;
> PLUSIEURS PRÉ-ALERTES (choisir le bon client) ; ACTION NON AUTORISÉE (le rôle n'a pas ce droit) ; DÉJÀ
> FAIT (rien de neuf n'est écrit). « Derniers scans » garde la liste des scans de la session.
>
> Après une coupure de réseau : chaque opération porte une clé unique ; renvoyée, la base rend le
> résultat déjà enregistré sans jamais écrire deux fois. Ne pas rescanner avec une autre opération tant
> qu'on ne sait pas si la première est passée : lire la fiche du colis. Un scan échoué n'est jamais
> enregistré ni compté.
>
> Les liens : l'opération change le colis dans l'onglet Colis et son historique ; elle prévient le client
> pour une étape publique ; une pré-alerte trouvée ouvre le formulaire du colis rempli (onglet
> Pré-alertes) ; les scans sont comptés dans la Vue générale (bloc Poste de scan) et le module Scanner
> d'Analytics. Les étiquettes ne changent pas pour le poste : il relit celles déjà imprimées.
>
> Questions types :
> - Comment fonctionne l'onglet Scanner ?
> - Quels codes lit le poste de scan ?
> - Faut-il installer le scanner ?
> - À quoi sert le lieu de ce poste ?
> - Quelle différence entre le mode Consulter et le mode Rapide ?
> - Quelles opérations sont internes ?
> - Que veut dire DÉJÀ FAIT ?
> - Que faire si le poste dit PRÉ-ALERTE TROUVÉE ?
> - Que faire après une coupure de réseau pendant un scan ?
> - Pourquoi CODE INVALIDE ?

### 1.43 Utiliser le poste de scan

| | |
|---|---|
| Identifiant | `interne.scanner.poste` (langue : fr) |
| Qui la lit | l'équipe |
| Classe | guide (approuvé par l'administration) |
| Décision du propriétaire requise | non |
| Fichier | `docs/goship-ai/connaissances/interne/scanner/interne.scanner.poste.fr.md` |
| Empreinte SHA-256 | `49e5b1b260c446acc07d4faaa64e0c8cd7be5f9da90bf4f3a3a112c493981787` |

> L'onglet « Poste de scan » du tableau de bord lit l'étiquette d'un colis : le code-barres (le numéro du
> colis) ou le QR code. On peut aussi taper le numéro. Un scanner USB ou Bluetooth en mode clavier n'a
> rien à installer : scannez un code pour le vérifier.
>
> Avant de commencer, choisissez le lieu de ce poste. Le mode « Consulter, puis choisir l'opération »
> affiche, à chaque scan, le colis et les opérations permises ; vous choisissez ensuite l'opération. Les
> derniers scans restent affichés à côté ; la case « Son » règle le son des lectures.
>
> Le statut d'un colis ne change que par une opération enregistrée : la base applique ses règles, et une
> opération refusée affiche sa raison. Un même scan renvoyé après une coupure de réseau n'est pas
> enregistré deux fois.
>
> Un numéro de suivi de vendeur qui ne correspond à aucun colis : le poste montre les pré-alertes en
> attente qui portent ce numéro. En choisir une ouvre le formulaire de colis déjà rempli.

### 1.44 L'onglet Suivi transporteurs : santé, à surveiller, tous les suivis, fiche et pilotage

| | |
|---|---|
| Identifiant | `interne.suivi.onglet` (langue : fr) |
| Qui la lit | l'équipe |
| Classe | guide (approuvé par l'administration) |
| Décision du propriétaire requise | non |
| Fichier | `docs/goship-ai/connaissances/interne/suivi/interne.suivi.onglet.fr.md` |
| Empreinte SHA-256 | `f34f3daeaa6d6a40d99fe42651eecf76fad3c157a078092dc013e85c56ae27db` |

> À quoi il sert : voir ce que disent les transporteurs (UPS, Amazon Logistics…) des achats annoncés par
> les clients, avant que le colis arrive chez nous. Qui l'ouvre : la permission de voir le suivi
> (tracking.view, l'équipe) ; le pilotage est réservé à l'administration (tracking.manage).
>
> Comment le suivi naît : quand un client annonce un achat (pré-alerte) et que le suivi automatique est
> allumé, son numéro de suivi est inscrit chez un fournisseur de suivi qui interroge le transporteur. Le
> système relit régulièrement les suivis en cours et les termine quand l'achat est livré, arrivé chez
> nous (un colis porte ce numéro), sans nouvelles depuis longtemps ou terminé. L'administration peut
> aussi suivre un numéro à la main.
>
> La règle d'or : cet onglet ne change jamais le statut d'un colis GoShip et ne rapproche rien tout seul.
> « Livré » chez le transporteur veut dire déposé à notre entrepôt selon lui, jamais « Reçu » chez nous :
> seul l'enregistrement par l'équipe fait d'un achat un colis reçu. Ne dites jamais à un client que son
> colis est reçu parce que le transporteur l'a livré.
>
> Santé du suivi : dit si le service fonctionne (quota restant, arrêt et sa raison, retard de lecture,
> erreurs).
>
> À surveiller : les achats en attente qui demandent une action, une raison par achat : « Livré, pas
> reçu » (livré par le transporteur depuis plus de trois jours, sans réception), « Reçu chez un autre
> client » (que celui de la pré-alerte), « Incident » chez le transporteur, « Numéro refusé », « Sans
> nouvelles » depuis 30 jours. Pour chacun : retrouver le carton à l'entrepôt, puis l'enregistrer depuis
> sa pré-alerte, ou contacter le client si le numéro est faux.
>
> Tous les suivis : recherche (numéro, magasin, client), suivi (en cours, terminés), statut chez le
> transporteur (pas encore de nouvelles, annoncé, en route, en cours de livraison, livré, incident,
> tentative échouée, retourné) et état (en attente, suivi, arrêté, en erreur), 50 lignes par page.
>
> La fiche d'un suivi (clic sur la ligne) : les événements du transporteur, les appels faits pour ce
> numéro, les achats (pré-alertes) et les colis liés. Les noms des clients ne s'affichent qu'avec le droit
> de voir les clients.
>
> Le pilotage (administration) : « Arrêter le suivi », « Reprendre le suivi », « Plafond mensuel »
> (combien de pré-alertes suivies par mois, au plus) et « Suivre un numéro » (avec le quota restant).
> Chaque geste demande un motif d'au moins 5 caractères, gardé au journal.
>
> Les liens : les achats viennent de l'onglet Pré-alertes ; la fiche d'un colis a une section « Chez le
> transporteur » ; le client voit ce suivi dans son espace (« Mes colis en route ») seulement si le
> fournisseur est vérifié et actif ; les alertes « livré » ou « incident » du transporteur peuvent être
> envoyées au client par l'application.
>
> Questions types :
> - Comment fonctionne l'onglet Suivi transporteurs ?
> - Le statut du transporteur change-t-il le statut GoShip ?
> - Livré par le transporteur veut-il dire reçu ?
> - Que veut dire livré pas reçu ?
> - Que faire pour un numéro refusé ?
> - Comment lire la fiche d'un suivi ?
> - Comment arrêter ou reprendre le suivi ?
> - C'est quoi le plafond mensuel du suivi ?
> - Comment suivre un numéro à la main ?
> - Pourquoi je ne vois pas le nom du client dans le suivi ?

### 1.45 Le schéma du système GoShip Express et toutes ses connexions

| | |
|---|---|
| Identifiant | `interne.systeme.schema` (langue : fr) |
| Qui la lit | l'équipe |
| Classe | guide (approuvé par l'administration) |
| Décision du propriétaire requise | non |
| Fichier | `docs/goship-ai/connaissances/interne/systeme/interne.systeme.schema.fr.md` |
| Empreinte SHA-256 | `ef6f76d3605ec201fb7a08c1a4c407a2bf5d426b2e2c337eeba5e9ca2673015f` |

> Le système GoShip Express est fait de plusieurs pièces qui parlent toutes à une seule base de données.
> Retenir ce schéma aide à comprendre pourquoi un geste fait dans un onglet apparaît ailleurs.
>
> 1. Les écrans (ce que les gens utilisent)
> - Le site public : les pages de présentation, en quatre langues (français, anglais, espagnol, créole),
>   le suivi d'un colis par son numéro, la fenêtre « Poser une question » (l'assistant des clients).
> - L'espace client « Mon compte » sur le site : ses colis, ses factures, ses achats annoncés
>   (pré-alertes), ses avantages, ses demandes d'aide.
> - L'application mobile des clients (Android et iOS) : le même espace client sur téléphone. Elle lit
>   et écrit par les mêmes fonctions que le site ; elle ne contient aucune règle à elle.
> - Le tableau de bord de l'équipe : les onglets Opérations, Finance et Gestion.
> - L'application de bureau (Windows et macOS) : une simple fenêtre autour du tableau de bord en ligne ;
>   elle ajoute l'impression directe et le nom du poste dans les scans, rien d'autre.
>
> 2. La base de données (le cœur)
> Tout est rangé dans une seule base. Les principales tables : les clients, les colis et leur historique
> d'événements, les pré-alertes, les factures et leurs lignes, les paiements, les notifications et leurs
> envois, le journal d'audit, la comptabilité, les programmes de fidélité, les fiches de l'assistant et
> les modules de formation.
> Les règles de l'entreprise vivent dans la base, pas dans les pages : le prix d'un colis, son statut de
> départ, l'ordre des statuts, la création de la facture, les frais de service, les doublons, les
> permissions et le journal. Une page n'est qu'une fenêtre : si elle envoie un prix ou un statut
> interdit, la base le refuse. C'est pourquoi le même geste donne le même résultat depuis le tableau de
> bord, l'application ou le poste de scan.
> Les permissions : chaque compte a un rôle (client, employé, gérant, administrateur) et chaque rôle une
> liste de permissions. La base vérifie la permission à chaque lecture et à chaque écriture. Un bouton
> caché dans une page n'est qu'un confort d'affichage.
> Le journal d'audit garde qui a fait quoi, quand, et avec quel motif. Il ne se modifie ni ne s'efface.
>
> 3. Le parcours d'un colis à travers le système
> - Le client annonce un achat (pré-alerte) depuis l'application ou son espace. Si le suivi des
>   transporteurs est allumé, son numéro est suivi chez le transporteur.
> - Le colis arrive à l'entrepôt : l'équipe le scanne ou l'enregistre. La base calcule le prix, pose le
>   statut « Reçu », crée la facture (sans frais de service) et passe la pré-alerte à « reçue ».
> - Chaque étape (emballé, expédié, disponible, livré…) est un événement écrit par la base, la seule
>   porte qui change un statut. Le poste de scan et la fenêtre « Mettre à jour » passent par cette porte.
> - Les étapes publiques déclenchent les notifications au client.
> - La facture est encaissée : chaque paiement est une ligne ; la facture passe à « payée » toute seule.
> - La comptabilité suit : une créance dès la facture, un revenu à l'encaissement, écrits par la base.
> - Les chiffres de la vue générale, d'Analytics, des rapports et de la comptabilité sont relus dans la
>   base : aucun ne se recalcule dans une page.
>
> 4. Les notifications
> Une étape publique d'un colis ou un événement de facturation crée, dans la même opération, une
> notification et un envoi par canal (espace client, push sur le téléphone, e-mail, WhatsApp selon les
> règles). Un travailleur de la base envoie chaque minute ce qui attend et lit les réponses des
> fournisseurs. Un envoi n'est dit « envoyé » ou « livré » que sur la réponse du fournisseur. Aucune page
> n'envoie de message elle-même : ni le tableau de bord, ni l'espace client, ni l'application.
>
> 5. Les services extérieurs
> - Un fournisseur d'e-mails envoie les e-mails et dit s'ils sont livrés, refusés ou bloqués.
> - Le service de notifications des téléphones envoie les push et accuse leur réception.
> - Un fournisseur de suivi lit chez les transporteurs (UPS, Amazon…) ce qu'ils disent des achats
>   annoncés. Ce qu'il dit ne change jamais un statut GoShip : « livré » chez le transporteur n'est jamais
>   « reçu » chez nous.
> - Un lien PayPal (carte Visa ou Mastercard) ou Azul peut être posé sur une facture pour payer en ligne.
> - Un anti-robot protège la fenêtre de l'assistant des visiteurs.
>
> 6. L'assistant GoShip AI
> Deux assistants : celui des clients (sur le site et dans Mon compte) et celui de l'équipe (le bouton
> de la barre du haut du tableau de bord). Ils ne répondent qu'avec les fiches approuvées dans l'onglet
> « Fiches de l'assistant », et seulement celles que le rôle a le droit de lire. L'assistant de l'équipe
> sert aussi les modules de formation approuvés (Apprendre, Guider, S'entraîner). Les fiches et les
> modules sont écrits dans le dépôt du site, publiés avec lui, puis importés et approuvés dans le
> tableau de bord. L'assistant explique ; il ne fait jamais une opération à la place de quelqu'un.
>
> 7. Les autres pièces
> - La comptabilité (partie double, en pesos dominicains) se nourrit seule des factures et paiements.
> - Les programmes (anniversaires, bienvenue, parrainage, GOPOINTS) réagissent aux réceptions et aux
>   paiements, sans jamais bloquer l'opération.
> - App Intelligence, réservé au propriétaire, lit l'usage de l'application et les rapports des stores.
> - La surveillance : la base envoie un signal de bonne santé régulier ; une sauvegarde chiffrée de la
>   base est faite chaque jour, vérifiée et éprouvée par une restauration sur une base jetable.
> - Le site est publié automatiquement à chaque changement validé ; l'application de bureau signale
>   quand une nouvelle version du site ou de l'application est disponible.
>
> 8. Les modes de la page
> La même page fonctionne en mode réel (la vraie base), en mode démonstration (données fictives gardées
> dans le navigateur, sur un ordinateur de test seulement) ou éteinte (en ligne sans configuration : la
> page le dit et n'essaie rien). Les onglets qui n'ont pas de copie de démonstration, comme la
> comptabilité ou App Intelligence, disent qu'ils n'ont pas de données plutôt que d'inventer des chiffres.
>
> Questions types :
> - Comment fonctionne le système GoShip ?
> - Quel est le schéma du système ?
> - Comment les différentes parties du système sont-elles connectées ?
> - Où sont gardées les données ?
> - Qui calcule le prix d'un colis ?
> - Pourquoi la base refuse mon action ?
> - Comment un colis devient une facture puis entre en comptabilité ?
> - Qui envoie les messages aux clients ?
> - Comment fonctionne l'application mobile avec le tableau de bord ?
> - C'est quoi l'application de bureau ?
> - Comment l'assistant sait ce qu'il dit ?
> - Quels services extérieurs utilise GoShip ?
> - Le suivi du transporteur change-t-il le statut du colis ?
> - Comment sont faites les sauvegardes ?
> - C'est quoi le mode démonstration ?

### 1.46 Comment les onglets du tableau de bord communiquent entre eux

| | |
|---|---|
| Identifiant | `interne.tableau.circulation` (langue : fr) |
| Qui la lit | l'équipe |
| Classe | guide (approuvé par l'administration) |
| Décision du propriétaire requise | non |
| Fichier | `docs/goship-ai/connaissances/interne/tableau/interne.tableau.circulation.fr.md` |
| Empreinte SHA-256 | `c42ba9a098ba302fe5c79e8ad5c84dd5522d3e530a21c1e80840ce2b2acd522d` |

> Les onglets ne se passent pas de données entre eux : ils lisent et écrivent tous la même base. Un geste
> fait dans un onglet est donc vu partout dès que l'autre onglet relit la base. Voici les liens les plus
> utiles, onglet par onglet.
>
> Vue générale
> - « Colis à traiter » et « À surveiller » ouvrent la fiche du colis (onglet Colis) pour le mettre à jour.
> - Les chiffres de colis, d'argent et de clients viennent des mêmes définitions qu'Analytics.
>
> Colis
> - Les cartes de statut filtrent la liste ; « Clients inscrits » ouvre l'onglet Clients.
> - La fiche d'un colis mène à sa facture (« Voir la facture », onglet Factures), à son étiquette, à ses
>   numéros de suivi et à ce qu'en dit le transporteur (données de l'onglet Suivi transporteurs).
> - Enregistrer un colis crée sa facture (onglet Factures), passe la pré-alerte correspondante à « reçue »
>   (onglet Pré-alertes), prévient le client et, si la comptabilité est démarrée, note la créance
>   (onglet Comptabilité).
> - Changer un statut écrit un événement visible dans l'historique, dans l'espace du client, dans les
>   chiffres de la vue générale et dans les messages au client.
>
> Scanner
> - Un scan passe par la même porte que la fenêtre « Mettre à jour » : le colis change dans l'onglet Colis.
> - Un numéro de suivi sans colis cherche les pré-alertes en attente ; le choix ouvre le formulaire du
>   colis déjà rempli.
> - Les opérations du poste sont comptées dans la vue générale et le module Scanner d'Analytics.
>
> Pré-alertes
> - « Enregistrer le colis » ouvre le formulaire du colis rempli avec l'annonce.
> - Le suivi chez le transporteur d'une pré-alerte est dans l'onglet Suivi transporteurs.
>
> Suivi transporteurs
> - « Livré, pas reçu » renvoie vers l'entrepôt, puis vers l'enregistrement depuis la pré-alerte.
> - Il ne change jamais le statut d'un colis ni une pré-alerte.
>
> Clients
> - « Ses colis » ouvre l'onglet Colis filtré sur ce client ; « Ses factures » mène à ses factures ;
>   « + Colis » ouvre l'enregistrement d'un colis déjà rempli avec lui.
>
> Factures
> - Une facture naît avec le colis ; ses paiements nourrissent « Encaissements », Analytics, les
>   rapports et la comptabilité (revenu à l'encaissement).
> - La devise de paiement (HTG, DOP) prend le taux vérifié tenu dans la Comptabilité.
>
> Comptabilité
> - Elle ne se saisit pas pour les ventes : factures et paiements y arrivent seuls. On y saisit les
>   fournisseurs, les dépenses, les taux, les relevés de banque et les écritures manuelles.
>
> Équipe
> - La promotion allumée ici change le tarif proposé dans le formulaire d'un nouveau colis.
> - Le rôle donné ici décide quels onglets la personne voit et ce que la base lui permet.
> - La double authentification obligatoire s'applique à tous les onglets.
>
> Fiches de l'assistant
> - Ce qui y est approuvé devient ce que l'assistant de l'équipe et celui des clients peuvent répondre.
>
> Programmes
> - Ils réagissent aux réceptions de colis et aux paiements, sans jamais bloquer ces opérations ; un
>   avantage obtenu s'applique à la main sur la facture.
>
> Rapport et Analytics
> - Ils relisent la base sur une période ; un rapport enregistré garde sa définition, pas ses chiffres.
>
> Questions types :
> - Comment les onglets communiquent entre eux ?
> - Quels sont les liens entre les onglets ?
> - Que se passe-t-il dans les autres onglets quand j'enregistre un colis ?
> - Pourquoi la facture apparaît toute seule ?
> - Où voir le colis d'une pré-alerte ?
> - Le paiement apparaît-il dans la comptabilité ?
> - La promotion change-t-elle le formulaire du colis ?
> - Le scanner change-t-il le colis dans l'onglet Colis ?

### 1.47 Se repérer dans le tableau de bord : menu, barre du haut, recherche, alertes et réglages

| | |
|---|---|
| Identifiant | `interne.tableau.prise_en_main` (langue : fr) |
| Qui la lit | l'équipe |
| Classe | guide (approuvé par l'administration) |
| Décision du propriétaire requise | non |
| Fichier | `docs/goship-ai/connaissances/interne/tableau/interne.tableau.prise_en_main.fr.md` |
| Empreinte SHA-256 | `a67314edcc6290b89250a1220cbef0891ecffe7b8c9ede4c59a8166fc6ddb5a5` |

> Le menu de gauche est rangé en trois groupes :
> - Opérations : Vue générale, Colis, Scanner, Pré-alertes, Suivi transporteurs, Clients.
> - Finance : Factures, Comptabilité, Encaissements.
> - Gestion : Analytics, Rapport, Programmes, Équipe, Fiches de l'assistant, App Intelligence (visible
>   seulement pour le propriétaire), puis Réglages.
> Chacun ne voit que les onglets que son rôle peut ouvrir ; un groupe vide disparaît. Le chiffre à droite
> d'un onglet (Colis, Pré-alertes, Clients, Factures) est un compte lu dans la base. Le bouton en haut du
> menu le replie pour ne garder que les icônes. En bas : « Voir le site » et « Déconnexion ».
>
> La barre du haut montre :
> - le titre de l'onglet ouvert, la date et l'heure de l'appareil ;
> - la recherche rapide : un numéro de colis, de facture, un numéro de suivi, un code-barres (un scanner
>   en mode clavier peut y taper), un nom ou un téléphone, puis « Chercher ». Elle cherche partout où le
>   rôle a le droit de lire, et un clic sur un résultat ouvre sa fiche ;
> - « En direct » : la vue se met à jour seule ;
> - « Enregistrer un colis » (si le rôle peut créer des colis) : ouvre le formulaire d'un nouveau colis
>   depuis n'importe quel onglet ;
> - le bouton de l'assistant de l'équipe ;
> - la langue (FR, EN, ES, HT) ;
> - la cloche des alertes (colis en action requise, factures en retard, etc.) ;
> - le menu d'affichage : apparence claire, sombre ou système, « Personnaliser le tableau de bord »,
>   « Rétablir la disposition », « Tous les réglages… », « Déconnexion » ;
> - le compte : l'e-mail, le rôle, Réglages, Voir le site, Déconnexion.
>
> La fiche d'une ligne : dans tous les tableaux, un clic (ou Entrée) sur une ligne ouvre sa fiche (colis,
> client, facture, paiement, suivi…). Les actions d'un colis, d'un client ou d'une facture sont dans sa
> fiche, selon le rôle. Rien ne s'y calcule : tout vient de la base.
>
> Les fenêtres : une fenêtre (colis, facture, paiement…) ne se ferme jamais par un clic à côté. Si une
> saisie est commencée, Échap, la croix ou « Annuler » demandent « Fermer sans enregistrer ? ». Après un
> enregistrement réussi, la fenêtre se ferme seule. Si « Connexion perdue » apparaît, rien n'est
> enregistré tant que la connexion n'est pas revenue.
>
> Un bouton caché n'est pas la protection : la base vérifie la permission à chaque action. Le message
> « non autorisé » veut dire que le rôle n'a pas ce droit, pas que le système est en panne : demandez à
> un gérant ou à l'administration.
>
> La déconnexion après inactivité : sans geste pendant le délai réglé par l'administration, le tableau
> de bord déconnecte. Une minute avant, la fenêtre « Toujours là ? » propose « Rester connecté ». L'heure
> du dernier geste est partagée entre les onglets du navigateur ; un ordinateur sorti de veille après le
> délai se déconnecte aussitôt.
>
> La double authentification : un code à 6 chiffres d'une application du téléphone (Google
> Authenticator, Microsoft Authenticator…) en plus du mot de passe. Le bandeau « Protégez votre compte »
> ou Réglages > Mon compte > « Inscrire un appareil » : scanner le QR code, taper le code, « Activer ».
> L'administration peut la rendre obligatoire pour toute l'équipe (onglet Équipe).
>
> La langue : le tableau de bord s'écrit en français ; le choix FR, EN, ES ou HT traduit l'écran. Les
> noms, notes et adresses restent tels qu'ils ont été saisis ; les factures et étiquettes imprimées
> gardent la langue du client.
>
> Questions types :
> - Comment se repérer dans le tableau de bord ?
> - À quoi sert la barre du haut ?
> - Comment marche la recherche rapide ?
> - Que veut dire « En direct » ?
> - Où sont les alertes ?
> - Comment changer la langue du tableau de bord ?
> - Comment passer en apparence sombre ?
> - Pourquoi je ne vois pas certains onglets ?
> - Pourquoi la base dit non autorisé ?
> - Pourquoi j'ai été déconnecté ?
> - Comment activer la double authentification ?
> - Comment ouvrir la fiche d'une ligne ?
> - Pourquoi la fenêtre ne se ferme pas ?

### 1.48 Votre adresse à Miami : comment acheter aux États-Unis avec GoShip

| | |
|---|---|
| Identifiant | `public.adresse_miami.fonctionnement` (langue : fr) |
| Qui la lit | tout le monde |
| Classe | guide (approuvé par l'administration) |
| Décision du propriétaire requise | non |
| Fichier | `docs/goship-ai/connaissances/public/adresse-miami/public.adresse_miami.fonctionnement.fr.md` |
| Empreinte SHA-256 | `d2212d6d3b20eebfc22a8ff122974742bc8f3a887ce24ba9f6662d6a8d8429cd` |

> Beaucoup de boutiques en ligne américaines ne livrent ni en Haïti ni en République dominicaine, mais
> elles livrent en Floride. En ouvrant un compte GoShip, vous recevez une adresse à votre nom, à notre
> entrepôt de Medley, dans l'agglomération de Miami. En République dominicaine, on appelle aussi cela un
> « casillero ». L'ouverture du compte et de l'adresse est sans frais.
>
> Comment ça marche :
>
> 1. Créez votre compte sur le site ou dans l'application. Votre adresse et votre code client GSE
>    s'affichent aussitôt dans « Mon compte ».
> 2. Au moment de payer sur la boutique en ligne, copiez cette adresse comme adresse de livraison, avec
>    votre code client juste après votre nom. C'est ainsi que nous reconnaissons vos colis dès leur
>    arrivée.
> 3. Annoncez votre achat dans « Mon compte » avec le numéro de suivi du vendeur.
> 4. Dès que le colis arrive, nous l'enregistrons et le photographions. Il apparaît dans « Mon compte »
>    et dans l'application.
> 5. Nous l'envoyons par avion ou par bateau vers Haïti ou la République dominicaine.
>
> L'adresse exacte, prête à copier, se trouve dans votre compte une fois qu'il est ouvert.
>
> Ce qui est compris : la réception de vos colis avec une photo de chacun, une garde gratuite pour
> regrouper plusieurs achats en un seul envoi, le suivi de chaque étape sur le site et dans
> l'application, et un emballage renforcé sur demande. Vous payez le transport de vos colis : les tarifs
> sont sur la page « Tarifs » du site. Les marchandises dangereuses et interdites ne peuvent pas voyager.
>
> Questions types :
> - Comment avoir une adresse à Miami ?
> - Comment acheter sur Amazon et recevoir en Haïti ?
> - Comment acheter aux États-Unis depuis la République dominicaine ?
> - C'est quoi un casillero ?
> - Est-ce que l'adresse est gratuite ?
> - Quelle adresse mettre sur la boutique en ligne ?
> - How do I get a Miami address?
> - How can I shop in the United States and ship to Haiti?
> - ¿Cómo obtengo una dirección en Miami?
> - ¿Cómo funciona el casillero?

### 1.49 Mes colis sont-ils assurés ?

| | |
|---|---|
| Identifiant | `public.assurance.couverture` (langue : fr) |
| Qui la lit | tout le monde |
| Classe | guide (approuvé par l'administration) |
| Décision du propriétaire requise | **oui** |
| Fichier | `docs/goship-ai/connaissances/public/assurance/public.assurance.couverture.fr.md` |
| Empreinte SHA-256 | `68918d9c9211f4ceb641335e4c56c6b7255bef52496563f88268336e2987576f` |

> Non. GoShip Express ne propose pas d'assurance sur les colis : aucune couverture n'est incluse,
> et il n'y a pas d'assurance en option.
>
> Notre responsabilité en cas de perte ou de dommage est décrite dans nos termes et conditions.
>
> Pour un envoi de valeur, un emballage renforcé est possible sur demande.
>
> Questions types :
> - Mes colis sont-ils assurés ?
> - Est-ce que vous avez une assurance ?
> - Que se passe-t-il si mon colis est perdu ?
> - Que se passe-t-il si mon colis est abîmé ?
> - Is my package insured?
> - What if my package is lost?
> - ¿Mi paquete está asegurado?
> - ¿Qué pasa si se pierde mi paquete?

### 1.50 Comment joindre GoShip Express

| | |
|---|---|
| Identifiant | `public.contact.joindre` (langue : fr) |
| Qui la lit | tout le monde |
| Classe | guide (approuvé par l'administration) |
| Décision du propriétaire requise | non |
| Fichier | `docs/goship-ai/connaissances/public/contact/public.contact.joindre.fr.md` |
| Empreinte SHA-256 | `f4c4b16ad53a2fcaf4dd1b0b6c75299ab8c42b0b7ddd379ef77146dc06162a05` |

> Notre équipe vous répond du lundi au samedi, de 8 h à 18 h, par WhatsApp, par téléphone ou par e-mail.
>
> Le numéro, le lien WhatsApp et l'adresse e-mail sont sur la page « Contact » du site et en bas de
> chaque page. Vous pouvez aussi demander ici à parler à une personne de l'équipe.
>
> Questions types :
> - Comment vous joindre ?
> - Quel est votre numéro de téléphone ?
> - Avez-vous WhatsApp ?
> - Quelles sont vos heures d'ouverture ?
> - Je veux parler à quelqu'un
> - How can I contact you?
> - What are your opening hours?
> - ¿Cómo los contacto?
> - ¿Cuál es su horario?

### 1.51 Combien de temps prend un envoi

| | |
|---|---|
| Identifiant | `public.delais.envoi` (langue : fr) |
| Qui la lit | tout le monde |
| Classe | guide (approuvé par l'administration) |
| Décision du propriétaire requise | **oui** |
| Fichier | `docs/goship-ai/connaissances/public/delais/public.delais.envoi.fr.md` |
| Empreinte SHA-256 | `f01103e3860019527eaa706cfb46032f9f88a1da172ebbadf86c700651f1dff5` |

> Le délai dépend du mode de transport et de la destination :
>
> - par avion, c'est le plus rapide, avec des départs plusieurs fois par semaine vers Port-au-Prince ;
> - par bateau, c'est plus long, mais adapté aux gros volumes, avec un départ chaque semaine vers
>   Port-au-Prince ;
> - en province, en Haïti comme en République dominicaine, les délais varient selon la zone.
>
> Les délais indicatifs, pour Haïti et pour la République dominicaine, sont donnés sur les pages
> « Envoi vers Haïti » et « Envoi vers la République dominicaine » du site, et dans les questions
> fréquentes. Ils sont indicatifs, hors formalités exceptionnelles.
>
> À son arrivée à notre entrepôt de Miami, chaque colis est enregistré et photographié : vous le voyez
> alors dans « Mon compte » et dans l'application, et chaque étape suivante y est datée.
>
> Questions types :
> - Combien de temps prend un envoi ?
> - Quel est le délai de livraison en Haïti ?
> - Quel est le délai pour la République dominicaine ?
> - Combien de temps par avion ?
> - Combien de temps par bateau ?
> - Quand part le prochain avion ?
> - How long does shipping take?
> - How long does it take to ship to Haiti?
> - ¿Cuánto tarda el envío?
> - ¿Cuánto tiempo tarda a República Dominicana?

### 1.52 La douane : qui s'en occupe et ce qu'elle coûte

| | |
|---|---|
| Identifiant | `public.douane.dedouanement` (langue : fr) |
| Qui la lit | tout le monde |
| Classe | guide (approuvé par l'administration) |
| Décision du propriétaire requise | non |
| Fichier | `docs/goship-ai/connaissances/public/douane/public.douane.dedouanement.fr.md` |
| Empreinte SHA-256 | `1023d69449c9f9acf71f79e3880cda8a73b0c47b98e34174de5f72d62bb3791b` |

> Nous nous occupons de la douane. Le dédouanement est inclus : nos équipes locales préparent les
> documents et s'occupent des formalités à l'arrivée, en Haïti comme en République dominicaine.
>
> Les frais de douane eux-mêmes, quand il y en a, ne sont pas compris dans le transport : ils s'y
> ajoutent.
>
> Toutes les marchandises peuvent être inspectées par les autorités douanières. Certains objets ne
> voyagent pas du tout : consultez la liste des marchandises dangereuses et interdites avant d'acheter,
> et demandez-nous en cas de doute.
>
> Questions types :
> - Qui s'occupe de la douane ?
> - Est-ce que le dédouanement est inclus ?
> - Combien coûte la douane ?
> - Est-ce que je dois payer des frais de douane ?
> - Who handles customs?
> - Do I have to pay customs fees?
> - ¿Quién se encarga de la aduana?
> - ¿Tengo que pagar impuestos de aduana?

### 1.53 Les marchandises dangereuses et interdites

| | |
|---|---|
| Identifiant | `public.interdits.marchandises` (langue : fr) |
| Qui la lit | tout le monde |
| Classe | SENSIBLE (approuvée par le titulaire propriétaire seul, code de double authentification, motif et référence de décision) |
| Décision du propriétaire requise | **oui** |
| Fichier | `docs/goship-ai/connaissances/public/interdits/public.interdits.marchandises.fr.md` |
| Empreinte SHA-256 | `1b43dd98e823848d18afc5aedd8a18d8d03efe77fb48b36edd2b1549ea74cf28` |

> Nous ne transportons pas les marchandises interdites par la réglementation aérienne ou douanière.
>
> Sont interdits, par exemple : les drogues et substances illicites ; les armes, munitions et explosifs
> non autorisés ; les matériaux biologiques dangereux ; les animaux vivants, sauf exceptions et
> conditions spéciales ; les objets volés ou contrefaits ; les produits d'espèces protégées (ivoire,
> fourrure…) ; les marchandises falsifiées ou non conformes aux lois locales.
>
> Sont dangereux, et soumis à des règles strictes de classement, d'emballage et de déclaration : les
> produits chimiques toxiques et corrosifs, les matières inflammables (liquides, gaz ou solides), les
> explosifs, les substances radioactives, les bouteilles de gaz comprimé et les batteries au lithium en
> grand volume.
>
> L'expéditeur reste responsable de la conformité de ses marchandises aux lois des pays de départ, de
> transit et de destination. Un colis interdit ou mal déclaré peut être refusé.
>
> En cas de doute, envoyez-nous la description de la marchandise avant de l'acheter : nous vérifions si
> elle est acceptée. La liste complète est sur la page « Marchandises dangereuses » du site.
>
> Questions types :
> - Quels colis refusez-vous de transporter ?
> - Que ne transportez-vous pas ?
> - Quels objets sont interdits ?
> - Puis-je envoyer des batteries ?
> - Puis-je envoyer du parfum ?
> - Est-ce que je peux envoyer un téléphone ?
> - Peut-on envoyer des produits inflammables ?
> - What items are prohibited?
> - Can I ship batteries?
> - ¿Qué artículos están prohibidos?
> - ¿Puedo enviar baterías?

### 1.54 Où livrons-nous, et comment récupérer son colis

| | |
|---|---|
| Identifiant | `public.livraison.zones` (langue : fr) |
| Qui la lit | tout le monde |
| Classe | guide (approuvé par l'administration) |
| Décision du propriétaire requise | non |
| Fichier | `docs/goship-ai/connaissances/public/livraison/public.livraison.zones.fr.md` |
| Empreinte SHA-256 | `6001823ac155b775ceea5e02293f99ad726056d479d2ddd450efd7276cbf4cde` |

> En Haïti, nous livrons à Port-au-Prince, où se trouve notre agence, et en province grâce à nos
> partenaires de distribution.
>
> En République dominicaine, nous livrons à Santo Domingo depuis notre centre dominicain. Pour une autre
> ville, demandez-nous.
>
> Un transport terrestre régulier relie aussi notre centre de Santo Domingo à Haïti, formalités
> frontalières comprises.
>
> À l'arrivée, vous choisissez la livraison à domicile ou le retrait en agence. Votre destinataire reçoit
> une confirmation.
>
> En province, les délais et les frais varient selon la zone : demandez-nous avant d'envoyer.
>
> Questions types :
> - Livrez-vous en dehors de Port-au-Prince ?
> - Livrez-vous en province ?
> - Livrez-vous partout en Haïti ?
> - Puis-je retirer mon colis en agence ?
> - Livrez-vous à domicile ?
> - Livrez-vous à Santiago ?
> - Où est votre agence ?
> - Do you deliver outside Port-au-Prince?
> - Can I pick up my package at the office?
> - ¿Entregan a domicilio?
> - ¿Entregan fuera de Santo Domingo?

### 1.55 Comment suivre mon colis

| | |
|---|---|
| Identifiant | `public.suivi.colis` (langue : fr) |
| Qui la lit | tout le monde |
| Classe | guide (approuvé par l'administration) |
| Décision du propriétaire requise | non |
| Fichier | `docs/goship-ai/connaissances/public/suivi/public.suivi.colis.fr.md` |
| Empreinte SHA-256 | `bec65e604f7a309563868ad4a4e3cfde1e928d3e10859953813a59b90dddceff` |

> Entrez la référence GSE de votre colis sur la page d'accueil du site, ou ouvrez « Mon compte » ou
> l'application : chaque étape y est datée, de la réception à Miami jusqu'à la livraison.
>
> Pour un achat qui n'est pas encore arrivé à notre entrepôt de Miami, annoncez-le dans « Mon compte »
> avec le numéro de suivi du vendeur. Vous voyez alors où il en est chez le transporteur, jusqu'à son
> arrivée chez nous.
>
> Si le transporteur indique « livré » mais que votre colis n'apparaît pas encore dans votre compte, il
> n'a pas encore été enregistré à notre entrepôt : vérifiez qu'il porte bien votre code client après
> votre nom, puis écrivez-nous.
>
> Questions types :
> - Comment suivre mon colis ?
> - Où est mon colis ?
> - Où trouver mon numéro de suivi ?
> - Puis-je suivre un achat qui n'est pas encore arrivé à Miami ?
> - Mon colis est marqué livré mais je ne le vois pas
> - Le transporteur dit livré mais mon colis n'apparaît pas
> - How do I track my package?
> - Where is my package?
> - ¿Cómo rastreo mi paquete?
> - ¿Dónde está mi paquete?

### 1.56 Combien coûte un envoi vers Haïti ou la République dominicaine

| | |
|---|---|
| Identifiant | `public.tarifs.prix` (langue : fr) |
| Qui la lit | tout le monde |
| Classe | SENSIBLE (approuvée par le titulaire propriétaire seul, code de double authentification, motif et référence de décision) |
| Décision du propriétaire requise | **oui** |
| Fichier | `docs/goship-ai/connaissances/public/tarifs/public.tarifs.prix.fr.md` |
| Empreinte SHA-256 | `559d58b578f915ecd9750e96f70c7ca7f8479ec49fac66da279fad6b98ace36e` |

> Par avion, le transport se paie au poids : {{tarif_par_livre}} par livre, au tarif en vigueur.
>
> Par bateau, le prix se fait sur devis, selon le volume. Les gros volumes et les envois d'entreprise
> sont aussi sur devis : écrivez-nous pour recevoir un tarif ferme.
>
> Des frais de service de {{frais_service}} s'ajoutent une seule fois par facture, quel que soit le
> nombre de colis qu'elle regroupe. Regrouper plusieurs achats sur un même envoi permet donc de ne payer
> ces frais qu'une fois.
>
> Les frais de douane, quand il y en a, s'ajoutent au prix du transport. Le prix d'un colis est fixé à
> son enregistrement à notre entrepôt : il ne change plus ensuite.
>
> Sans frais : l'ouverture du compte et votre adresse à Miami, la réception et la photo de chaque colis,
> la garde de vos colis pour les regrouper, le dédouanement (documents et formalités) et le suivi de
> chaque étape. En option ou sur devis : l'emballage renforcé, l'assurance complémentaire et la livraison
> en province. Des exemples de calcul sont sur la page « Tarifs » du site.
>
> Questions types :
> - Combien coûte un envoi ?
> - Combien coûte le transport ?
> - Quels sont vos tarifs ?
> - Quel est le prix par livre ?
> - Combien coûte l'envoi d'un colis en Haïti ?
> - Combien coûte l'envoi en République dominicaine ?
> - Combien coûte le fret maritime ?
> - Les frais de service comptent-ils pour chaque colis ?
> - Est-ce qu'il y a un abonnement ?
> - Comment avoir un devis ?
> - How much does it cost to ship to Haiti?
> - What is the price per pound?
> - Do you charge a service fee for each package?
> - ¿Cuánto cuesta enviar un paquete?
> - ¿Cuál es el precio por libra?
> - ¿Cuánto cuesta el envío por barco?

## 2. Les modules de formation de l'équipe (21)

Un module se suit dans le tableau de bord (Apprendre, Guider, S'entraîner). La base corrige les réponses ; la bonne réponse de chaque question est marquée ci-dessous **(bonne réponse)**. Les employés ne voient jamais ces marques avant d'avoir répondu.

### 2.1 Lire les Analytics et les encaissements

| | |
|---|---|
| Code | `analytics.lire` (langue : fr) |
| Onglet du tableau de bord | analytics |
| Permission pour le suivre | `reports.view` |
| Note de réussite | 80 % |
| Sources | admin.html (vue « analytics », menu « Encaissements ») ; admin.js (lireAnalytics) ; supabase-analytics.sql ; CLAUDE.md (Analytics) |
| Fichier | `docs/goship-ai/formation/analytics.lire.json` |
| Empreinte SHA-256 | `00c212b8389fa41303ef4d23ba106beb0215e9557161c56d698f7410ac88bc02` |

*Comparer une période à la précédente : la période, le découpage, les huit modules (dont Finances, ouvert par « Encaissements »), l'export CSV et l'impression, et comment lire une variation.*

#### Leçons

**Ce que répond cet onglet.** La vue générale dit ce qui se passe maintenant ; Analytics dit ce qui s'est passé sur une période, comparé à la période précédente de même longueur. Tous les chiffres sont calculés par la base, avec les mêmes définitions que la vue générale pour les mêmes chiffres. Il faut la permission de voir les rapports (administration et gérance).

**La période et le découpage.** Période : aujourd'hui, 7, 30 derniers jours, ce mois-ci, mois précédent, 3, 6 ou 12 derniers mois, cette année, ou « Personnalisée… » (Du, Au, puis « Appliquer »). Les jours sont ceux de Santo Domingo. Découpage des courbes : par jour, par semaine ou par mois. « Actualiser » relit la base ; la page garde une réponse une minute, ce n'est pas du temps réel.

**Les huit modules.** Synthèse (les chiffres clés), Expéditions, Opérations (délais et étapes), Clients, Finances (facturé, encaissé, créances), Routes (destinations), Scanner (opérations du poste) et Qualité des données (ce qui manque ou paraît incohérent dans les saisies). Le bouton « Encaissements » du menu Finance ouvre directement le module Finances : encaissements et créances.

**Lire une variation.** Chaque chiffre est comparé à la période précédente. Une variation contre zéro n'a pas de pourcentage, jamais l'infini : la case dit « nouveau » (rien avant, quelque chose maintenant) ou « stable ». Une donnée que la base ne suit pas (dépenses, résultat, scans échoués, origine d'un colis, cause d'une action requise) est dite « Non suivis par le système » plutôt que mise à zéro. Il n'y a ni prévision, ni classement du personnel : ces chiffres décrivent l'activité, pas les personnes.

**Exporter et imprimer.** « CSV / Excel » télécharge les données du module ouvert ; « Imprimer / PDF » ouvre l'impression (choisissez « Enregistrer en PDF » dans la fenêtre d'impression). Un fichier exporté contient des données de l'entreprise : ne l'envoyez qu'aux personnes autorisées et ne le laissez pas sur un poste partagé.

#### Étapes guidées

1. Ouvrez « Analytics » (ou « Encaissements » pour aller droit aux finances).  
   *Pourquoi :* Encaissements ouvre le module Finances : encaissé et créances.
2. Choisissez la période ; pour des dates précises, « Personnalisée… », puis « Appliquer ».  
   *Pourquoi :* Toute comparaison se fait contre la période précédente de même longueur.
3. Choisissez le découpage (jour, semaine, mois) adapté à la longueur de la période.  
   *Pourquoi :* Sur douze mois, un découpage par jour rendrait la courbe illisible.
4. Ouvrez le module voulu (Synthèse, Expéditions, Finances…).  
   *Pourquoi :* Chaque module répond à une question précise ; la Synthèse donne la vue d'ensemble.
5. Lisez chaque chiffre avec sa variation, et repérez les mentions « Non suivis par le système ».  
   *Pourquoi :* Une donnée non suivie n'est pas un zéro : ne la présentez jamais comme telle.
6. Si besoin, exportez avec « CSV / Excel » ou imprimez avec « Imprimer / PDF ».  
   *Pourquoi :* Le fichier reprend les chiffres de la base ; gardez-le parmi les personnes autorisées.

#### Scénario d'entraînement

**Le bilan du trimestre.** Le propriétaire demande combien a été encaissé ce trimestre par rapport au précédent, et si les dépenses ont baissé. Une case de variation affiche « nouveau ». Dites ce que vous lisez et ce que vous répondez.

#### Questions

1. Contre quoi chaque chiffre d'Analytics est-il comparé ?
   - Contre l'année dernière
   - Contre la période précédente de même longueur **(bonne réponse)**
   - Contre un objectif
   - *Explication donnée après la réponse :* La comparaison se fait toujours contre la période précédente de même longueur.
2. Une variation contre zéro s'affiche comment ?
   - Comme +100 %
   - Sans pourcentage : « nouveau » ou « stable », jamais l'infini **(bonne réponse)**
   - Comme une erreur
   - *Explication donnée après la réponse :* Contre zéro, il n'y a pas de pourcentage : la case dit « nouveau » ou « stable ».
3. Les dépenses sont « Non suivis par le système ». Peut-on dire qu'elles valent zéro ?
   - Oui
   - Non : non suivie n'est pas zéro **(bonne réponse)**
   - Oui, si rien n'est affiché
   - *Explication donnée après la réponse :* Une donnée non suivie est marquée comme telle, jamais remplacée par un zéro.
4. Le bouton « Encaissements » du menu ouvre quoi ?
   - Un onglet de saisie des paiements
   - Le module Finances d'Analytics **(bonne réponse)**
   - La comptabilité
   - *Explication donnée après la réponse :* Encaissements ouvre directement le module Finances : encaissements et créances.
5. Analytics est-il en temps réel ?
   - Oui
   - Non : la réponse est gardée une minute ; « Actualiser » relit **(bonne réponse)**
   - Oui, à la seconde
   - *Explication donnée après la réponse :* Pour l'état présent, c'est la vue générale ; Analytics décrit une période passée.
6. Analytics classe-t-il les employés ?
   - Oui, par nombre de colis
   - Non : aucun classement du personnel **(bonne réponse)**
   - Oui, pour l'administration
   - *Explication donnée après la réponse :* Les chiffres décrivent l'activité, pas les personnes : aucune prévision, aucun classement.

### 2.2 Lire la vue générale

| | |
|---|---|
| Code | `apercu.lire` (langue : fr) |
| Onglet du tableau de bord | apercu |
| Permission pour le suivre | `shipments.view` |
| Note de réussite | 80 % |
| Sources | admin.html (vue « apercu ») ; admin.js ; supabase-tableau-de-bord.sql (vue_generale, colis_a_traiter) ; supabase-analytics.sql section 11 ; CLAUDE.md (Le tableau de bord) |
| Fichier | `docs/goship-ai/formation/apercu.lire.json` |
| Empreinte SHA-256 | `b797030855beefdb5c9f0fee1e331fc75e3cc0268f7b4d8d5a8b513939c76509` |

*La période, les filtres (pays, destination, mode, statut, agence), les blocs de chiffres, les colis à traiter et la personnalisation : ce qui se passe maintenant, tel que la base le compte.*

#### Leçons

**Ce que montre la vue générale.** C'est l'état de l'activité maintenant : colis reçus, facturé sur la période, règlement des factures, destinations les plus actives, clients, à surveiller, dernière activité, colis par statut, chaîne logistique, performance des routes, villes de destination, colis à traiter, poste de scan et derniers paiements reçus. Chaque bloc n'apparaît que si votre rôle peut le lire : un employé ne voit pas les blocs d'argent. Pour comparer deux périodes dans le temps, c'est l'onglet Analytics.

**Tous les chiffres viennent de la base.** Aucun total n'est calculé par la page : la base compte et rend les chiffres. Une donnée que la base ne suit pas n'a pas de case plutôt qu'un zéro trompeur ; par exemple, les dépenses ne sont pas suivies ici, donc aucune marge n'est affichée. Une opération de scan échouée n'est jamais enregistrée, donc elle n'est jamais comptée.

**La période et le direct.** Choisissez la période : aujourd'hui, 7 derniers jours, 30 derniers jours, ce mois-ci, mois précédent, cette année ou « Personnalisée… » (dates Du / Au, puis « Appliquer »). Les jours sont ceux de Santo Domingo. La vue se met à jour en direct ; « Suspendre le direct » la fige, « Actualiser » la relit sur demande.

**Les filtres.** Pays (Haïti, Santo Domingo, USA), Destination (les villes que les colis vers ce pays portent vraiment), Mode (aérien, maritime, terrestre), Statut et Agence. L'agence USA, ce sont les colis au dépôt de Miami (reçus ou emballés) ; Haïti ou Santo Domingo, ceux arrivés dans le pays (distribution, succursale, disponible). Les filtres recalculent les parties qui se comptent en colis ; l'argent, les clients, le scanner et les alertes restent entiers. « Effacer les filtres » revient à la vue complète.

**Les colis à traiter.** Ce bloc a deux listes : « Action requise » (les colis bloqués qui attendent une décision) et « Sans mouvement depuis » 3, 7, 14 ou 30 jours (aucun événement depuis ce délai). Une ligne s'ouvre d'un clic sur sa fiche, où l'on met à jour le statut. Traiter cette liste chaque jour évite qu'un colis soit oublié à l'entrepôt.

**Personnaliser la disposition.** « Personnaliser » (ou le menu d'affichage) permet de montrer, cacher et ranger les blocs de la vue générale ; « Rétablir la disposition » revient à l'ordre d'origine. Cette disposition est gardée sur votre appareil et ne change rien pour vos collègues.

#### Étapes guidées

1. Ouvrez « Vue générale » dans le menu.  
   *Pourquoi :* C'est l'onglet d'ouverture : il résume l'activité que votre rôle peut voir.
2. Choisissez la période dans la liste « Période » ; pour des dates précises, prenez « Personnalisée… », remplissez Du et Au, puis cliquez sur « Appliquer ».  
   *Pourquoi :* Les chiffres changent avec la période ; vérifiez-la toujours avant de lire un chiffre ou de le répéter.
3. Si besoin, filtrez par pays, destination, mode, statut ou agence.  
   *Pourquoi :* Les parties comptées en colis sont recalculées sur les colis filtrés : vous lisez la situation d'une route ou d'une agence précise.
4. Lisez le bloc « À surveiller » et la cloche des alertes.  
   *Pourquoi :* Ils montrent ce qui demande une décision maintenant.
5. Dans « Colis à traiter », ouvrez la liste « Action requise » puis « Sans mouvement depuis », et traitez chaque ligne depuis sa fiche.  
   *Pourquoi :* Un colis sans mouvement est souvent un colis oublié : la fiche dit son dernier événement et permet de le faire avancer.
6. Cliquez sur « Effacer les filtres » quand vous avez fini.  
   *Pourquoi :* Sinon, la vue reste filtrée et vous pourriez lire un chiffre partiel la fois suivante.
7. Si l'écran doit rester fixe pendant une lecture, cliquez sur « Suspendre le direct », puis sur « Actualiser » pour relire.  
   *Pourquoi :* Le direct fait bouger les chiffres pendant que vous les lisez.

#### Scénario d'entraînement

**La réunion du matin.** Le gérant demande combien de colis attendent à Miami et lesquels n'ont pas bougé depuis une semaine. Un employé lit « 0 » dans une case d'argent qu'il ne voit pas, et la vue est restée filtrée sur Haïti depuis la veille. Répondez comme vous le feriez.

#### Questions

1. Qui calcule les chiffres de la vue générale ?
   - La page, en additionnant les lignes
   - La base de données **(bonne réponse)**
   - L'employé
   - *Explication donnée après la réponse :* Aucun total ne se fait dans la page : la base compte et rend chaque chiffre.
2. Le filtre Agence « USA » montre quels colis ?
   - Ceux livrés aux États-Unis
   - Ceux au dépôt de Miami, reçus ou emballés **(bonne réponse)**
   - Tous les colis venant des USA
   - *Explication donnée après la réponse :* L'agence USA, ce sont les colis encore au dépôt de Miami : statut reçu ou emballé.
3. Vous filtrez sur Haïti. Les blocs d'argent sont-ils filtrés ?
   - Oui, tout est filtré
   - Non : l'argent, les clients, le scanner et les alertes restent entiers **(bonne réponse)**
   - Seulement les paiements
   - *Explication donnée après la réponse :* Seules les parties qui se comptent en colis sont recalculées sur les colis filtrés.
4. Que veut dire « Sans mouvement depuis 7 jours » ?
   - Le colis a été livré il y a 7 jours
   - Aucun événement n'a été enregistré pour ce colis depuis 7 jours **(bonne réponse)**
   - Le client ne s'est pas connecté depuis 7 jours
   - *Explication donnée après la réponse :* C'est un colis sans aucun événement depuis ce délai : à vérifier à l'entrepôt et à faire avancer.
5. Pourquoi la vue générale n'affiche-t-elle aucune marge ?
   - Parce qu'elle est secrète
   - Parce que les dépenses n'y sont pas suivies : la base ne l'invente pas **(bonne réponse)**
   - Parce que la marge est toujours nulle
   - *Explication donnée après la réponse :* Une donnée non suivie n'a pas de case plutôt qu'un chiffre faux.
6. Vous cachez un bloc avec « Personnaliser ». Vos collègues le perdent-ils ?
   - Oui, pour toute l'équipe
   - Non : la disposition reste sur votre appareil **(bonne réponse)**
   - Oui, jusqu'au lendemain
   - *Explication donnée après la réponse :* La disposition est une préférence d'affichage gardée sur l'appareil.

### 2.3 Trouver un client et lire sa fiche

| | |
|---|---|
| Code | `clients.consulter` (langue : fr) |
| Onglet du tableau de bord | clients |
| Permission pour le suivre | `clients.view` |
| Note de réussite | 80 % |
| Sources | admin.html (vue « clients ») ; admin.js (ouvrirFicheClient, actionsClient) ; supabase-tableau-de-bord.sql (clients_soldes) ; supabase-identite.sql ; CLAUDE.md |
| Fichier | `docs/goship-ai/formation/clients.consulter.json` |
| Empreinte SHA-256 | `0f9e3ba13db8bbb2fea1e9ac026a695194bffe9cc5008eaf7c76c562e5b47e01` |

*La liste des clients, la recherche, les filtres et les tris, la fiche (coordonnées, identité, situation, colis, factures, paiements) et les gestes qui partent de la fiche.*

#### Leçons

**La liste des clients.** Chaque ligne montre l'identifiant (code GSE suivi de chiffres) et la date d'inscription, le nom, les colis en cours, le poids en cours, la dernière activité et, si votre rôle peut voir les factures, le facturé, le payé et le solde. Ces chiffres viennent de la base : la page n'additionne rien.

**Chercher, filtrer, trier.** La recherche accepte le code client, le nom, le téléphone, l'e-mail ou la ville. Le filtre propose tous les clients, ceux qui ont des colis en cours, ou ceux qui ont un solde à payer (avec le droit de voir les factures). Le tri : inscrits récemment, activité récente, solde le plus élevé, le plus de colis en cours, nom de A à Z.

**La fiche du client.** Un clic sur la ligne ouvre la fiche : informations personnelles (identifiant, nom, date d'inscription, langue), coordonnées (téléphone, e-mail, adresse, ville, pays), identité (sexe et type de document donnés à l'inscription), situation (colis en cours, poids, facturé, payé, solde, dernière activité), ses derniers colis, ses factures et leurs paiements. Le numéro du document d'identité est une donnée sensible : il n'est montré qu'à qui peut modifier les clients.

**Les gestes depuis la fiche.** « Ses colis » ouvre l'onglet Colis filtré sur ce client. « Ses factures » mène à ses factures. « + Colis » ouvre l'enregistrement d'un colis déjà rempli avec ce client. Les boutons dépendent de votre rôle.

**Profil incomplet et langue.** Un client inscrit avec Google peut avoir un profil incomplet (pays, ville ou téléphone manquants) : il ne peut pas annoncer de pré-alerte tant que son profil n'est pas complet. La langue de la fiche est celle des messages, factures et étiquettes du client : elle ne dépend pas de la langue de votre écran.

**Protéger les données du client.** Téléphone, adresse, e-mail, date de naissance et document d'identité sont des données personnelles. Ne les donnez qu'au client lui-même, après avoir vérifié son identité ; jamais à un tiers, même un proche. L'adresse du profil n'est jamais imprimée sur une étiquette : seule l'adresse de livraison saisie sur le colis l'est.

#### Étapes guidées

1. Ouvrez l'onglet « Clients ».  
   *Pourquoi :* La liste s'ouvre sur les clients inscrits récemment.
2. Tapez le code client, le nom, le téléphone, l'e-mail ou la ville dans la recherche.  
   *Pourquoi :* Le code client (GSE et des chiffres) est le plus sûr : deux clients peuvent porter le même nom.
3. Si besoin, filtrez sur les clients avec des colis en cours ou un solde à payer, et choisissez le tri.  
   *Pourquoi :* Le tri « solde le plus élevé » aide à préparer les relances ; « activité récente » retrouve un client du jour.
4. Cliquez sur la ligne pour ouvrir la fiche.  
   *Pourquoi :* Elle réunit coordonnées, situation, colis, factures et paiements du client.
5. Vérifiez la situation : colis en cours, facturé, payé, solde.  
   *Pourquoi :* Ces chiffres viennent de la base ; ils répondent à « combien je vous dois ? » sans calcul à la main.
6. Utilisez « Ses colis », « Ses factures » ou « + Colis » selon ce que vous devez faire.  
   *Pourquoi :* Le client est déjà choisi : aucun risque de rattacher un colis au mauvais compte.

#### Scénario d'entraînement

**Deux clients du même nom.** Deux clients s'appellent Jean Pierre. L'un appelle pour connaître son solde ; un ami de l'autre demande son adresse pour lui apporter un colis. Dites comment vous trouvez le bon client et ce que vous répondez à chacun.

#### Questions

1. Quel est le moyen le plus sûr de trouver le bon client ?
   - Le prénom
   - Le code client (GSE et des chiffres) **(bonne réponse)**
   - La ville
   - *Explication donnée après la réponse :* Le code client est unique ; un nom peut être porté par plusieurs clients.
2. D'où vient le solde affiché sur la fiche ?
   - D'un calcul de la page
   - De la base de données **(bonne réponse)**
   - De la dernière facture seulement
   - *Explication donnée après la réponse :* Les montants viennent de la base ; aucun total ne se fait dans la page.
3. Un ami du client demande son adresse. Que faites-vous ?
   - Je la donne
   - Je ne la donne pas : les données ne se donnent qu'au client lui-même **(bonne réponse)**
   - Je la donne s'il connaît le code client
   - *Explication donnée après la réponse :* Les coordonnées sont des données personnelles : jamais à un tiers.
4. Qui voit le numéro du document d'identité d'un client ?
   - Tout le monde
   - Seulement qui peut modifier les clients **(bonne réponse)**
   - Le client et ses proches
   - *Explication donnée après la réponse :* Le numéro du document est sensible : réservé à la permission de modifier les clients.
5. À quoi sert « + Colis » sur la fiche ?
   - À ajouter un colis à une facture
   - À ouvrir l'enregistrement d'un colis déjà rempli avec ce client **(bonne réponse)**
   - À fusionner deux clients
   - *Explication donnée après la réponse :* Le formulaire du colis s'ouvre avec le client choisi : pas d'erreur de compte possible.
6. Un client au profil incomplet peut-il créer une pré-alerte ?
   - Oui
   - Non : nom, téléphone, pays et ville doivent être remplis **(bonne réponse)**
   - Oui, depuis l'application seulement
   - *Explication donnée après la réponse :* La base refuse une pré-alerte tant que le profil n'est pas complet.

### 2.4 Modifier un colis, ses numéros de suivi et son étiquette

| | |
|---|---|
| Code | `colis.corriger` (langue : fr) |
| Onglet du tableau de bord | colis |
| Permission pour le suivre | `shipments.edit` |
| Note de réussite | 80 % |
| Sources | admin.html (fenêtres « colis », « suivi-colis ») ; admin.js ; supabase-corrections.sql, -suivis-associes.sql ; impression.js (CHAMPS_ETIQUETTE) ; CLAUDE.md |
| Fichier | `docs/goship-ai/formation/colis.corriger.json` |
| Empreinte SHA-256 | `50c1275ef3d2002d81b7d750ab429c83942299e5fd50799c127670b6e9eecb70` |

*Corriger les informations d'un colis avec un motif, gérer ses numéros de suivi associés, imprimer l'étiquette et savoir pourquoi on ne supprime presque jamais.*

#### Leçons

**Modifier, c'est passer par la même porte.** « Modifier » (fiche du colis ou bouton « Modifier les informations du colis ») rouvre le formulaire du colis. À l'enregistrement, la base refait tous ses contrôles : le prix est recalculé par elle à partir du poids et du tarif, la ville reste obligatoire, un poids saisi est toujours supérieur à 0 et au plus 10 000 lb. Le champ « Motif de la modification » est facultatif mais gardé au journal : écrivez-le dès que vous corrigez une erreur (par exemple « poids corrigé à la pesée »).

**Ce qui demande plus de droits.** Fixer le prix à la main ou appliquer un tarif particulier demande la permission de modifier les factures. Quitter un prix fixé à la main, changer le tarif ou effacer le poids demandent un poids. Le statut ne se change jamais par « Modifier » : il a sa propre fenêtre « Mettre à jour ».

**Le numéro principal et les numéros associés.** Le « N° de suivi du vendeur » est le numéro principal, celui qu'on lit sur le carton à la réception. Quand le colis a changé de transporteur en route (par exemple un transporteur international, puis un autre pour le dernier kilomètre), on ajoute les autres numéros dans la section « Numéros de suivi » de la fiche : numéro, transporteur (facultatif), type (initial, intermédiaire, dernier kilomètre) et note. Un numéro n'appartient qu'à un seul colis : la base refuse un numéro déjà lié ailleurs. Si le numéro principal change, l'ancien devient un numéro associé : rien n'est perdu.

**Retirer un numéro, jamais l'effacer.** Un numéro associé ne s'efface pas : il se retire, avec un motif, et reste visible dans l'historique. Le « N° de commande du commerçant » (commande SHEIN, Amazon…) est un champ distinct : ce n'est pas un numéro de suivi, et la base refuse une commande égale à un numéro de suivi.

**L'étiquette.** « Étiquette » (ou « Imprimer l'étiquette d'expédition ») imprime l'étiquette 4×6 : code-barres du numéro, QR code du suivi, destination, adresse de livraison du colis si elle est saisie, et la date d'enregistrement du colis (jamais la date d'impression). L'adresse personnelle du profil du client n'y figure jamais. Le poste de scan relit ce code-barres et ce QR à chaque étape : une étiquette abîmée se réimprime.

**Supprimer : presque jamais.** Supprimer un colis (« Supprimer ce colis ») est réservé à l'administration et efface le colis et son historique ; le journal d'audit en garde la trace. Une erreur de saisie se corrige par « Modifier », une mauvaise étape par une correction motivée. Ne demandez une suppression que pour un doublon ou un colis enregistré par erreur, jamais pour cacher une erreur.

#### Étapes guidées

1. Ouvrez la fiche du colis et cliquez sur « Modifier ».  
   *Pourquoi :* Le formulaire s'ouvre rempli avec ce que la base sait du colis.
2. Corrigez le champ faux (poids, contenu, destination, adresse de livraison…).  
   *Pourquoi :* La base recalculera le prix et refera ses contrôles : ne calculez rien vous-même.
3. Écrivez le motif de la modification.  
   *Pourquoi :* Il est gardé au journal : il dira plus tard pourquoi le colis a changé, et qui l'a changé.
4. Cliquez sur « Enregistrer le colis » et lisez le message de la base.  
   *Pourquoi :* Si la base refuse, sa phrase dit pourquoi (ville manquante, poids hors limites…).
5. Pour un autre numéro de suivi, ouvrez la section « Numéros de suivi » de la fiche et cliquez sur l'ajout.  
   *Pourquoi :* Le numéro associé permet de retrouver le colis au scanner et de rapprocher la pré-alerte du client.
6. Saisissez le numéro, le transporteur si vous le connaissez, le type et une note, puis « Enregistrer ».  
   *Pourquoi :* La base vérifie que ce numéro n'est lié à aucun autre colis.
7. Pour un numéro associé faux, choisissez de le retirer et écrivez le motif.  
   *Pourquoi :* Un numéro ne s'efface jamais : retiré, il reste visible avec son motif.
8. Réimprimez l'étiquette depuis la fiche si une information imprimée a changé.  
   *Pourquoi :* L'étiquette doit dire la même chose que la base : c'est elle qu'on scanne à chaque étape.

#### Scénario d'entraînement

**La pesée corrigée.** Un colis enregistré à 4 lb pèse en réalité 6 lb. Le client a aussi un deuxième numéro de suivi : son colis a changé de transporteur pour le dernier kilomètre. Un collègue propose de supprimer le colis et d'en créer un autre. Dites ce que vous faites.

#### Questions

1. Le poids était faux. Faut-il recalculer le prix à la main ?
   - Oui, avant d'enregistrer
   - Non : la base recalcule le prix à partir du poids et du tarif **(bonne réponse)**
   - Oui, sur la facture
   - *Explication donnée après la réponse :* Le prix est calculé par la base ; un prix envoyé par la page est ignoré.
2. Le motif de la modification sert à quoi ?
   - À rien, il est facultatif
   - À expliquer la correction dans le journal, avec votre nom **(bonne réponse)**
   - À prévenir le client
   - *Explication donnée après la réponse :* Facultatif mais gardé au journal : il dit pourquoi le colis a changé.
3. Un numéro de suivi est déjà lié à un autre colis. Peut-on l'ajouter ici aussi ?
   - Oui
   - Non : un numéro n'appartient qu'à un seul colis **(bonne réponse)**
   - Oui, comme numéro principal
   - *Explication donnée après la réponse :* La base refuse un numéro déjà lié ailleurs, pour qu'un scan ne trouve jamais deux colis.
4. Comment enlève-t-on un numéro associé faux ?
   - On l'efface
   - On le retire avec un motif ; il reste visible **(bonne réponse)**
   - On supprime le colis
   - *Explication donnée après la réponse :* Un numéro associé ne s'efface jamais : il se retire, avec son motif.
5. Quelle adresse imprime l'étiquette ?
   - L'adresse du profil du client
   - L'adresse de livraison du colis, si elle est saisie **(bonne réponse)**
   - L'adresse de l'entrepôt
   - *Explication donnée après la réponse :* L'étiquette ne lit que les champs du colis ; l'adresse personnelle du profil n'y figure jamais.
6. Faut-il supprimer un colis pour corriger une erreur de poids ?
   - Oui, c'est plus simple
   - Non : on le modifie avec un motif ; la suppression est réservée à l'administration, pour un doublon **(bonne réponse)**
   - Oui, puis on le recrée
   - *Explication donnée après la réponse :* Supprimer efface le colis et son historique ; une erreur se corrige par « Modifier ».
7. Le numéro de commande SHEIN va dans quel champ ?
   - N° de suivi du vendeur
   - N° de commande du commerçant **(bonne réponse)**
   - Message pour le client
   - *Explication donnée après la réponse :* La commande du magasin est un champ distinct : ce n'est pas un numéro de suivi.

### 2.5 Enregistrer un colis à la réception

| | |
|---|---|
| Code | `colis.enregistrer` (langue : fr) |
| Onglet du tableau de bord | colis |
| Permission pour le suivre | `shipments.create` |
| Note de réussite | 80 % |
| Sources | CLAUDE.md (Facturation ; Colis) ; supabase-services.sql, -lieu-reception.sql, -frais-service.sql, -corrections.sql ; formulaire colis d'admin.html |
| Fichier | `docs/goship-ai/formation/colis.enregistrer.json` |
| Empreinte SHA-256 | `bf2178ada34b20686d4f06648a8e1d44401226cd5500da84ad7a3b7cd3ca347f` |

*Ce que la base décide (prix, statut, facture), ce que vous saisissez, et pourquoi chaque champ compte pour le client.*

#### Leçons

**Ce que la base décide pour vous.** Quand vous enregistrez un colis, la base de données calcule elle-même son prix (poids × tarif en vigueur), pose son statut de départ et crée sa facture. Le champ « Prix du colis » du formulaire n'est qu'un aperçu : un prix envoyé par la page est ignoré. Le tarif proposé est celui en vigueur (une promotion peut être allumée par l'administration) ; un autre tarif est un « tarif particulier », réservé à qui peut modifier les factures.

**Le frais de service ne naît pas avec le colis.** La facture créée à l'enregistrement n'a pas de frais de service. Ils s'appliquent plus tard, une seule fois par facture : quand on regroupe des factures (case « Appliquer le frais de service ») ou quand on encaisse (question Oui / Non). Si les frais sont déjà sur la facture, ils ne s'ajoutent jamais une seconde fois.

**Destination et lieu de réception.** Le pays de destination et la ville de livraison sont deux champs distincts et obligatoires ; pour Haïti et la République dominicaine, la ville se choisit dans la liste. Le lieu de réception (où le colis est reçu : Miami, Santo Domingo…) est obligatoire : sans lui, la base refuse le colis. Le client le lit dans son e-mail, par exemple « Colis reçu à Miami ».

**Poids, prix fixé à la main, étiquette.** Au prix calculé, le poids est obligatoire, supérieur à 0 et au plus 10 000 lb ; on n'écrit jamais 0 pour un poids inconnu. « Fixer le prix à la main » (forfait, accord particulier) demande la permission de modifier les factures, et le poids devient alors facultatif. L'étiquette imprime l'adresse de livraison du colis si elle est saisie, jamais l'adresse personnelle du profil du client, et la date d'enregistrement du colis.

#### Étapes guidées

1. Cliquez sur « Enregistrer un colis » dans la barre du haut.  
   *Pourquoi :* C'est le seul chemin qui passe par les règles de la base : prix, statut de départ, doublons et journal.
2. Choisissez le client (son code GSE ou son nom).  
   *Pourquoi :* Le colis, sa facture et les messages au client sont rattachés à ce compte.
3. Décrivez le contenu ; ajoutez l'expéditeur (magasin) et le numéro de suivi du vendeur s'ils sont connus.  
   *Pourquoi :* Le numéro de suivi relie le colis à une pré-alerte du client et permet de le retrouver au scanner.
4. Saisissez le poids en livres et vérifiez l'aperçu du prix.  
   *Pourquoi :* Le prix est calculé par la base à partir du poids : une erreur de pesée devient une erreur de facture.
5. Choisissez le service, le pays de destination et la ville de livraison ; l'adresse de livraison seulement si le colis est livré à une adresse.  
   *Pourquoi :* Ce sont les filtres des tableaux et ce qu'imprime l'étiquette ; l'adresse du profil n'y figure jamais.
6. Indiquez le lieu de réception.  
   *Pourquoi :* Obligatoire : la base refuse le colis sans lui, et le client le lit dans l'e-mail « Colis reçu à … ».
7. Ajoutez si besoin un message pour le client, puis cliquez sur « Enregistrer le colis ».  
   *Pourquoi :* Le message est visible par le client dans son espace ; la base le prévient elle-même selon ses règles.
8. Ouvrez la fiche du colis et imprimez l'étiquette.  
   *Pourquoi :* L'étiquette porte le code-barres et le QR que le poste de scan relira à chaque étape.

#### Scénario d'entraînement

**Au comptoir de Miami.** Une cliente dépose un colis de 3 lb pour Cap-Haïtien. Elle demande si le frais de service est déjà compté et si son adresse personnelle sera imprimée sur l'étiquette. Le colis arrive par le magasin, avec un numéro de suivi du vendeur. Répondez aux questions comme vous lui répondriez.

#### Questions

1. Le frais de service est-il ajouté au moment où l'on enregistre le colis ?
   - Oui, toujours
   - Non : il s'applique au regroupement ou à l'encaissement, une seule fois **(bonne réponse)**
   - Seulement pour le service maritime
   - *Explication donnée après la réponse :* La facture créée à l'enregistrement n'a pas de frais de service ; ils s'ajoutent au regroupement ou à l'encaissement, jamais deux fois.
2. Qui calcule le prix d'un colis au prix normal ?
   - La page du tableau de bord
   - La base de données : poids × tarif en vigueur **(bonne réponse)**
   - L'employé, à la main
   - *Explication donnée après la réponse :* Le prix envoyé par une page est ignoré : la base le calcule et le garde sur le colis.
3. Peut-on enregistrer un colis sans lieu de réception ?
   - Oui, Miami est mis par défaut
   - Non : la base refuse le colis sans lieu de réception **(bonne réponse)**
   - *Explication donnée après la réponse :* Il n'y a plus de lieu par défaut ; le lieu sert aussi à l'e-mail « Colis reçu à … ».
4. Quelle adresse l'étiquette imprime-t-elle ?
   - L'adresse du profil du client
   - L'adresse de livraison du colis, si elle est saisie **(bonne réponse)**
   - L'adresse de l'entrepôt de Miami
   - *Explication donnée après la réponse :* L'étiquette ne lit que les champs du colis : jamais l'adresse personnelle du profil.
5. Le poids est inconnu au moment de l'enregistrement, au prix calculé. Que faire ?
   - Écrire 0 lb
   - Peser le colis : au prix calculé, le poids est obligatoire et supérieur à 0 **(bonne réponse)**
   - *Explication donnée après la réponse :* La base n'enregistre jamais 0 à la place d'un poids absent ; sans pesée, pas de prix juste.

### 2.6 Mettre à jour le statut d'un colis

| | |
|---|---|
| Code | `colis.statut` (langue : fr) |
| Onglet du tableau de bord | colis |
| Permission pour le suivre | `shipments.change_status` |
| Note de réussite | 80 % |
| Sources | admin.html (fenêtre « statut ») ; api.js (TRANSITIONS, TYPES_EVENEMENT) ; supabase-evenements.sql (executer_operation, verrou_statut) ; CLAUDE.md (Les règles métier) |
| Fichier | `docs/goship-ai/formation/colis.statut.json` |
| Empreinte SHA-256 | `db1f70088eab543eb2f29a9ac3f1adb2e3f5fc792cbcf276eafcb7c2e2b81838` |

*Les huit statuts, l'ordre qu'ils doivent suivre, l'action requise et sa résolution, la correction avec motif, le lieu de « Disponible » et les messages que la base envoie au client.*

#### Leçons

**Le statut ne change que par un événement.** On ne modifie pas un statut comme un champ : on enregistre un événement (« Emballé », « Expédié », « Disponible »…). La base vérifie que cet événement suit le parcours, l'écrit dans l'historique, change le statut et prévient le client selon ses règles, le tout en une seule opération. Aucun autre chemin ne change un statut, même depuis la base.

**L'ordre du parcours.** Reçu peut passer à Emballé ou directement à Embarqué. Emballé passe à Embarqué. Embarqué passe au Centre de distribution, à Transféré à la succursale ou à Disponible. Centre de distribution passe à Transféré à la succursale ou à Disponible. Transféré à la succursale passe à Disponible. Disponible passe à Livré. Livré est la fin du parcours. À tout moment avant la livraison, le colis peut passer en « Action requise ». La fenêtre ne propose que les statuts que la base accepte.

**Action requise et sa résolution.** « Action requise » signale un colis bloqué (adresse à vérifier, paiement, document, colis abîmé…). Expliquez la raison dans le message pour le client ou dans la note interne. Quand le problème est réglé, l'événement « Action résolue » ramène le colis à l'étape où il était, ou à l'étape suivante permise. Un colis en action requise apparaît dans la liste « Colis à traiter » de la vue générale et dans la cloche des alertes.

**Revenir en arrière est une correction.** Revenir à l'étape précédente (par exemple un colis marqué « Livré » par erreur) est une correction. Elle demande la permission de corriger et un motif interne obligatoire, par exemple « Marqué livré par erreur : le client n'est pas encore venu ». Elle est notée au journal avec votre nom ; l'étape annulée disparaît de ce que voit le client, mais reste dans l'historique interne.

**Le lieu et le message pour le client.** Le lieu (par exemple Port-au-Prince) précise où l'étape a eu lieu. Pour « Disponible », indiquez l'agence où le client vient chercher son colis : le client le lit dans son message. Le message pour le client (facultatif) est visible dans son espace, par exemple « Retrait possible à partir de demain 10 h ». N'y écrivez jamais une donnée interne ou un avis sur le client.

**Les messages au client.** La page n'envoie aucun message : c'est la base qui prévient le client (espace client, téléphone, e-mail, WhatsApp selon les règles) quand une étape publique est enregistrée. Le bouton « Messages au client » de la fenêtre montre ce qui a été envoyé et l'état de chaque envoi. Un envoi n'est dit « envoyé » ou « livré » que sur réponse du fournisseur ; une adresse e-mail bloquée affiche sa cause.

#### Étapes guidées

1. Ouvrez la fiche du colis et cliquez sur « Mettre à jour ».  
   *Pourquoi :* La fenêtre montre le statut actuel, l'historique et seulement les statuts que la base acceptera.
2. Choisissez le nouveau statut parmi ceux proposés.  
   *Pourquoi :* Un statut qui ne suit pas le parcours serait refusé : la fenêtre ne le propose pas.
3. Indiquez le lieu de l'étape ; pour « Disponible », l'agence de retrait.  
   *Pourquoi :* Le client lit ce lieu dans son message : c'est là qu'il viendra chercher son colis.
4. Ajoutez, si utile, un message pour le client.  
   *Pourquoi :* Il apparaît dans l'espace du client : une phrase claire évite un appel au comptoir.
5. Pour revenir à l'étape précédente, écrivez le motif de la correction.  
   *Pourquoi :* Le motif est obligatoire et gardé au journal avec votre nom : il explique la correction à qui la relira.
6. Cliquez sur « Mettre à jour ».  
   *Pourquoi :* La base enregistre l'événement, change le statut et prévient le client selon ses règles, en une seule opération.
7. Si besoin, ouvrez « Messages au client » pour voir ce qui a été envoyé.  
   *Pourquoi :* Vous savez ainsi si le client a bien été prévenu, ou pourquoi un e-mail n'a pas pu partir.
8. Pour un lot de colis au même stade, cochez-les dans la liste et utilisez « Changer le statut ».  
   *Pourquoi :* Le même événement est enregistré pour chacun ; la base refuse seulement ceux qui ne peuvent pas suivre.

#### Scénario d'entraînement

**Le colis livré trop tôt.** Un collègue a marqué « Livré » le colis d'une cliente qui n'est pas encore venue. Un autre colis est arrivé abîmé à Port-au-Prince, et un troisième est prêt au retrait à l'agence de Cap-Haïtien. Dites ce que vous enregistrez pour chacun.

#### Questions

1. Un colis « Reçu » peut-il passer directement à « Disponible » ?
   - Oui, toujours
   - Non : il doit d'abord être emballé ou embarqué **(bonne réponse)**
   - Oui, si le client le demande
   - *Explication donnée après la réponse :* Reçu ne mène qu'à Emballé, Embarqué ou Action requise ; Disponible vient après l'embarquement.
2. Revenir de « Livré » à « Disponible » demande quoi ?
   - Rien de plus
   - La permission de corriger et un motif interne obligatoire **(bonne réponse)**
   - La suppression du colis
   - *Explication donnée après la réponse :* Revenir à l'étape précédente est une correction, notée au journal avec son motif et votre nom.
3. Après la correction, le client voit-il encore l'étape « Livré » annulée ?
   - Oui, barrée
   - Non : l'étape annulée disparaît de ce qu'il voit **(bonne réponse)**
   - Oui, telle quelle
   - *Explication donnée après la réponse :* L'étape annulée reste dans l'historique interne mais n'est plus montrée au client.
4. Qui envoie le message au client quand le colis devient « Disponible » ?
   - L'employé, depuis la page
   - La base, selon ses règles de notifications **(bonne réponse)**
   - Personne
   - *Explication donnée après la réponse :* Aucune page n'envoie de message : la base prévient le client quand l'étape publique est enregistrée.
5. Le problème d'un colis en « Action requise » est réglé. Quel événement enregistrez-vous ?
   - « Livré »
   - « Action résolue » **(bonne réponse)**
   - Une suppression puis un nouveau colis
   - *Explication donnée après la réponse :* « Action résolue » ramène le colis à son étape d'avant ou à l'étape suivante permise.
6. Après « Livré », quels statuts sont proposés ?
   - Tous
   - Aucun, sauf une correction motivée **(bonne réponse)**
   - Seulement « Reçu »
   - *Explication donnée après la réponse :* Livré est la fin du parcours ; seule une correction motivée peut revenir en arrière.
7. Quand un e-mail au client est-il dit « livré » ?
   - Dès que la page l'a demandé
   - Seulement sur réponse du fournisseur d'envoi **(bonne réponse)**
   - Après 24 heures
   - *Explication donnée après la réponse :* Un envoi n'est jamais marqué envoyé ou livré sans réponse du fournisseur.

### 2.7 Trouver un colis et lire sa fiche

| | |
|---|---|
| Code | `colis.trouver` (langue : fr) |
| Onglet du tableau de bord | colis |
| Permission pour le suivre | `shipments.view` |
| Note de réussite | 80 % |
| Sources | admin.html (vue « colis », fiche) ; admin.js (ouvrirFicheColis, filtres, sélection) ; CLAUDE.md (La fiche d'une ligne ; Plusieurs numéros de suivi) |
| Fichier | `docs/goship-ai/formation/colis.trouver.json` |
| Empreinte SHA-256 | `916d0a16e0bad8691ff93e786944af1f2cce0190e9aae663467a660092bac595` |

*La liste des colis, ses compteurs, la recherche, les filtres, la sélection de plusieurs colis et la fiche complète : où est le colis, à qui il est, ce qui lui est arrivé.*

#### Leçons

**Les compteurs du haut.** En haut de l'onglet Colis, une carte par statut : Reçus, Emballés, Embarqués, Centre de distribution, Transférés à la succursale, Disponibles, Action requise, Livrés (30 jours), plus Clients inscrits. Chaque chiffre vient de la base. Un clic sur une carte filtre la liste sur ce statut ; « Clients inscrits » ouvre l'onglet Clients.

**Chercher et filtrer.** La recherche accepte un numéro de colis, un code client, un nom ou un numéro de suivi du vendeur. Les listes déroulantes filtrent par statut (« Colis en cours » par défaut, « Tous les colis », ou un statut précis), par service (aérien, maritime, terrestre), par destination (Haïti, République dominicaine, États-Unis) et par date de réception (Reçus du… au…). « Réinitialiser les filtres » revient à la liste complète. Depuis la fiche d'un client, « Ses colis » filtre la liste sur lui ; « Voir tous les colis » retire ce filtre.

**La fiche d'un colis.** Un clic (ou Entrée) sur une ligne ouvre la fiche. Elle est rangée par sections : informations générales et code-barres, destinataire (le client), expéditeur (le magasin), le colis (contenu, poids, prix, service, destination), le parcours en sept étapes, l'historique complet des événements, les numéros de suivi et, s'il existe, ce qu'en dit le transporteur. Un champ que la base ne connaît pas n'est pas affiché. Les boutons de la fiche dépendent de votre rôle : « Mettre à jour », « Modifier », « Voir la facture », « Étiquette ».

**Le parcours et l'historique.** Le parcours montre où en est le colis : Reçu, Emballé, Embarqué, Centre de distribution, Transféré à la succursale, Disponible, Livré. L'historique liste chaque événement avec sa date, son lieu, son auteur et le message éventuel. Une ligne d'historique ne se modifie jamais : une erreur se corrige par un nouvel événement « Correction », avec son motif. Certaines étapes internes (inspecté, consolidé, chargé) ne sont pas montrées au client.

**Agir sur plusieurs colis.** Cochez des lignes (ou la case de l'en-tête pour toute la page) : une barre apparaît avec « Changer le statut » (si votre rôle le permet), « Imprimer les étiquettes », « Supprimer » (administration seulement) et « Annuler la sélection ». La base vérifie chaque colis un par un : un colis dont le statut ne peut pas suivre est refusé sans bloquer les autres.

**Ce que l'on ne dit pas au téléphone.** La fiche porte des données personnelles du client (téléphone, adresse, e-mail). Ne les donnez qu'au client lui-même, après avoir vérifié son identité (code client, nom). Pour l'état d'un colis, le client peut aussi suivre son numéro sur le site.

#### Étapes guidées

1. Ouvrez l'onglet « Colis ».  
   *Pourquoi :* La liste s'ouvre sur les colis en cours, les plus récents d'abord.
2. Tapez dans la recherche le numéro du colis, le code client, le nom ou le numéro de suivi du vendeur.  
   *Pourquoi :* Le numéro de suivi du vendeur retrouve un colis même quand le client ne connaît pas le numéro GoShip.
3. Si la liste est trop longue, choisissez un statut, un service, une destination ou des dates de réception.  
   *Pourquoi :* Les filtres se combinent : par exemple, les colis maritimes vers Haïti reçus cette semaine.
4. Cliquez sur la ligne du colis pour ouvrir sa fiche.  
   *Pourquoi :* La fiche réunit tout : client, magasin, poids, prix, parcours, historique et numéros de suivi.
5. Lisez le parcours et le dernier événement de l'historique.  
   *Pourquoi :* C'est la seule source fiable de l'endroit où se trouve le colis ; ne devinez jamais un statut.
6. Pour plusieurs colis à la fois, cochez leurs lignes puis choisissez l'action dans la barre qui apparaît.  
   *Pourquoi :* Changer le statut ou imprimer les étiquettes de tout un lot évite les oublis ; la base contrôle chaque colis.
7. Cliquez sur « Réinitialiser les filtres » en partant.  
   *Pourquoi :* La liste suivante repart de tous les colis en cours, sans filtre oublié.

#### Scénario d'entraînement

**Le client au téléphone.** Un client appelle : il connaît seulement le numéro de suivi Amazon de son achat et veut savoir où est son colis. Une autre personne demande ensuite le téléphone de ce client « pour lui livrer un cadeau ». Répondez à chacun comme vous le feriez.

#### Questions

1. Le client ne connaît que le numéro de suivi du vendeur. Pouvez-vous retrouver son colis ?
   - Non, il faut le numéro GoShip
   - Oui : la recherche accepte le numéro de suivi du vendeur **(bonne réponse)**
   - Seulement au poste de scan
   - *Explication donnée après la réponse :* La recherche de l'onglet Colis accepte le numéro de colis, le code client, le nom et le suivi du vendeur.
2. Une étape de l'historique est fausse. Peut-on effacer la ligne ?
   - Oui, depuis la fiche
   - Non : on la corrige par un événement « Correction » avec un motif **(bonne réponse)**
   - Oui, en supprimant le colis
   - *Explication donnée après la réponse :* Une ligne d'historique ne se modifie jamais ; la correction est un nouvel événement, noté au journal.
3. Vous changez le statut de dix colis cochés et l'un d'eux ne peut pas suivre. Que se passe-t-il ?
   - Tout est annulé
   - Ce colis est refusé, les autres passent **(bonne réponse)**
   - La base force le statut
   - *Explication donnée après la réponse :* La base vérifie chaque colis un par un ; un refus ne bloque pas les autres.
4. Une personne demande le téléphone d'un client. Que faites-vous ?
   - Je le donne, c'est utile
   - Je ne le donne pas : les données du client ne se communiquent qu'à lui, après vérification **(bonne réponse)**
   - Je le donne si elle connaît le numéro de colis
   - *Explication donnée après la réponse :* Les coordonnées sont des données personnelles du client : elles ne se donnent qu'à lui.
5. Le chiffre « Disponibles » en haut de l'onglet vient d'où ?
   - De la page, qui compte les lignes affichées
   - De la base de données **(bonne réponse)**
   - D'un tableur
   - *Explication donnée après la réponse :* Les compteurs sont lus dans la base ; un clic sur la carte filtre la liste sur ce statut.
6. La liste s'ouvre sur quels colis ?
   - Tous, livrés compris
   - Les colis en cours **(bonne réponse)**
   - Les colis du jour seulement
   - *Explication donnée après la réponse :* Le filtre par défaut est « Colis en cours » ; « Tous les colis » inclut les livrés.

### 2.8 Comprendre et utiliser la comptabilité

| | |
|---|---|
| Code | `comptabilite.consulter` (langue : fr) |
| Onglet du tableau de bord | comptabilite |
| Permission pour le suivre | `accounting.view` |
| Note de réussite | 80 % |
| Sources | admin.html (vue « comptabilite ») ; compta.js ; supabase-compta*.sql ; docs/accounting-center/OPERATIONS_GUIDE.md ; CLAUDE.md (Le centre comptable) |
| Fichier | `docs/goship-ai/formation/comptabilite.consulter.json` |
| Empreinte SHA-256 | `548a9576401451bb748beeaa00486301079fff425aa12d7964f84c75fae3bf23` |

*La partie double en pesos, les rubriques, les écritures (brouillon, publiée, extournée), les taux vérifiés, les dépenses, les périodes, le rapprochement bancaire et la fiscalité préparée pour le comptable.*

#### Leçons

**Les règles de base.** La comptabilité est en partie double, tenue en pesos dominicains (DOP). Chaque ligne garde son montant et sa devise d'origine (USD, DOP, HTG) et reçoit, à la publication, le taux vérifié du jour. Une écriture publiée est équilibrée et ne se modifie ni ne s'efface plus, même depuis la base. Le plan comptable posé est un plan de départ, à valider par un comptable.

**Créance à la facture, revenu à l'encaissement.** Une facture client crée une créance ; le revenu n'est reconnu qu'à l'encaissement du paiement. Ces écritures sont faites par la base elle-même, à partir des factures et des paiements : vous n'avez rien à ressaisir. Une écriture automatique qui ne peut pas être publiée (par exemple faute de taux vérifié) reste en brouillon, et une anomalie est notée ; elle ne fait jamais échouer une facture ou un paiement.

**Les rubriques.** Vue d'ensemble (produits, charges, résultat, trésorerie, créances, dettes, comparés à la période précédente), Écritures et leur fiche, Balance, États financiers (résultat, bilan, flux de trésorerie, grand livre), Clients, Fournisseurs, Dépenses, Trésorerie, Rapprochement, Taux de change, Périodes, Contrôles, Plan comptable et Fiscalité. La page ne calcule aucun total : tout vient de la base.

**Brouillon, publiée, extournée.** « Nouvelle écriture » (permission de passer des écritures) crée une écriture, publiée tout de suite ou laissée en brouillon. Une écriture publiée ne se corrige pas : on l'extourne (« Extourner », avec un motif), c'est-à-dire qu'une écriture inverse l'annule, aux mêmes taux, puis on saisit la bonne. « Publier ce qui attend » publie les brouillons dès qu'un taux vérifié existe.

**Les taux de change.** Un taux dit combien de pesos vaut une unité de devise, à partir d'une date. Un taux « à vérifier » ne sert jamais : vérifié, il cite sa source (par exemple la banque centrale). Un taux ne se modifie pas : on le retire (s'il n'a jamais servi) et on en saisit un autre. Sans taux vérifié, une écriture en devise reste en brouillon : on ne devine jamais un taux.

**Dépenses, fournisseurs et périodes.** Une dépense est soumise (permission de créer des dépenses) puis approuvée ou rejetée par l'administration ; une dépense approuvée puis annulée est extournée. Les factures fournisseurs créent une dette ; la charge est reconnue au paiement. Un mois clôturé (permission de clôturer) ne reçoit plus aucune écriture ; « Rouvrir » demande un motif.

**Rapprochement et fiscalité.** Le rapprochement (permission de rapprocher) importe un relevé bancaire, puis relie une ligne de banque à des lignes comptables de somme exacte : un écart est refusé, jamais absorbé, et rien n'est modifié. La Fiscalité prépare pour le comptable les rapports 606, 607, 608 et 609 : c'est un brouillon, rien n'est transmis à la DGII, et aucune fonction n'invente un NCF.

#### Étapes guidées

1. Ouvrez « Comptabilité » et commencez par la Vue d'ensemble.  
   *Pourquoi :* Elle compare les six chiffres de tête à la période précédente.
2. Pour une écriture, ouvrez « Écritures » et cliquez sur la ligne pour lire sa fiche.  
   *Pourquoi :* La fiche montre chaque ligne, sa devise d'origine et le taux appliqué.
3. Si des brouillons attendent un taux, vérifiez dans « Taux de change » qu'un taux vérifié existe pour la date.  
   *Pourquoi :* Sans taux vérifié, la base laisse l'écriture en brouillon plutôt que d'inventer un taux.
4. Pour corriger une écriture publiée, cliquez sur « Extourner », écrivez le motif, puis saisissez la bonne écriture.  
   *Pourquoi :* Une écriture publiée ne se modifie jamais : l'extourne garde la trace de l'erreur et de sa correction.
5. Pour une dépense, ouvrez « Dépenses », cliquez sur « Nouvelle dépense » et remplissez bénéficiaire, compte, montant et devise.  
   *Pourquoi :* Elle reste « soumise » jusqu'à la décision de l'administration.
6. Avant de clôturer un mois, ouvrez « Contrôles ».  
   *Pourquoi :* Ils signalent les écritures déséquilibrées et les brouillons qui empêchent une clôture propre.
7. Pour la banque, importez le relevé dans « Rapprochement » et reliez chaque ligne à des lignes comptables de même somme.  
   *Pourquoi :* Un écart n'est jamais absorbé : il montre ce qu'il faut encore expliquer.

#### Scénario d'entraînement

**Le taux manquant.** Un paiement en gourdes de la semaine dernière est resté en brouillon dans la comptabilité, et une écriture publiée porte un mauvais compte. Le comptable demande aussi si les rapports fiscaux ont été envoyés à la DGII. Dites ce que vous faites et ce que vous répondez.

#### Questions

1. En quelle devise la comptabilité est-elle tenue ?
   - En dollars US
   - En pesos dominicains (DOP) **(bonne réponse)**
   - En gourdes
   - *Explication donnée après la réponse :* La devise de la comptabilité est le DOP ; chaque ligne garde aussi sa devise d'origine.
2. Une écriture publiée contient une erreur. Que faire ?
   - La modifier
   - L'extourner avec un motif, puis saisir la bonne **(bonne réponse)**
   - La supprimer
   - *Explication donnée après la réponse :* Une écriture publiée ne se modifie ni ne s'efface ; on l'extourne.
3. Aucun taux vérifié n'existe pour la date d'une écriture en devise. Que fait la base ?
   - Elle devine un taux
   - Elle laisse l'écriture en brouillon **(bonne réponse)**
   - Elle refuse le paiement
   - *Explication donnée après la réponse :* On ne devine jamais un taux : l'écriture attend un taux vérifié, sans bloquer le paiement.
4. Quand le revenu d'une facture est-il reconnu ?
   - À la création de la facture
   - À l'encaissement du paiement **(bonne réponse)**
   - À la livraison du colis
   - *Explication donnée après la réponse :* Créance dès la facture, revenu à l'encaissement : c'est la règle décidée par le propriétaire.
5. Les rapports fiscaux de la rubrique Fiscalité sont-ils transmis à la DGII ?
   - Oui, automatiquement
   - Non : c'est une préparation pour le comptable **(bonne réponse)**
   - Oui, chaque mois
   - *Explication donnée après la réponse :* Rien n'est transmis à la DGII ; aucun NCF n'est inventé.
6. Un mois clôturé peut-il recevoir une écriture ?
   - Oui
   - Non : il faut d'abord le rouvrir avec un motif **(bonne réponse)**
   - Oui, en brouillon
   - *Explication donnée après la réponse :* Un mois clôturé n'accepte aucune écriture.
7. Au rapprochement, la somme ne correspond pas à un centime près. Que fait la base ?
   - Elle absorbe l'écart
   - Elle refuse : un écart n'est jamais absorbé **(bonne réponse)**
   - Elle crée une écriture d'écart
   - *Explication donnée après la réponse :* Le rapprochement exige une somme exacte et ne touche à aucune écriture.

### 2.9 Approuver les fiches de l'assistant et les modules de formation

| | |
|---|---|
| Code | `connaissances.gouverner` (langue : fr) |
| Onglet du tableau de bord | connaissances |
| Permission pour le suivre | `settings.manage` |
| Note de réussite | 80 % |
| Sources | admin.html (vue « connaissances », fenêtres connaissance, formation-import, formation-module) ; connaissances.js ; formation-modules.js ; goship-ai-connaissances.sql, goship-ai-formation.sql |
| Fichier | `docs/goship-ai/formation/connaissances.gouverner.json` |
| Empreinte SHA-256 | `8159771cfc55b0aad1956aa23f18ea53591648ddf000388d3a042ab50f86f7cb` |

*Relire une fiche en entier, l'approuver ou la refuser avec un motif et une référence, écrire une nouvelle version, et importer puis approuver les modules de formation de l'équipe.*

#### Leçons

**Ce que contient cet onglet.** Les fiches disent ce que l'assistant a le droit de dire aux clients et à l'équipe. Une fiche n'est servie qu'une fois approuvée ici, et elle est répétée telle quelle : lisez-la en entier avant de l'approuver. La liste montre la fiche, pour qui elle est, sa classe, sa langue, sa date de soumission et son état. Il faut la permission de gérer les réglages (administration).

**Approuver ou refuser une fiche.** Cliquez sur la fiche : la fenêtre montre son texte, sa source et les contrôles automatiques. « Approuver » ou « Refuser » demandent un motif. Une fiche qui porte un prix ou une règle de l'entreprise demande aussi la référence de la décision écrite, par exemple « Decision proprietaire 26/12/2026 », sans accents ni guillemets. Une fiche sensible ne peut être approuvée que par un titulaire propriétaire.

**Modifier, c'est écrire une nouvelle version.** « Modifier » ne change pas la fiche approuvée : il écrit une nouvelle version, qui passe les contrôles automatiques puis attend d'être approuvée par une autre personne habilitée. La base ne laisse jamais l'auteur d'une version l'approuver lui-même, sauf le titulaire propriétaire. Gardez tels quels les repères entre doubles accolades : l'assistant les remplace par la valeur du jour. N'écrivez jamais d'adresse e-mail, de numéro de téléphone ni de code client dans une fiche.

**Les modules de formation.** En bas de l'onglet, « Modules de formation » montre combien de modules sont servis à l'équipe et combien attendent une décision. « Importer les modules » lit les modules publiés avec le site et les transmet à la base : ils arrivent en brouillon, avec un motif d'import. Rien n'est montré à l'équipe avant votre approbation.

**Relire et approuver un module.** Cliquez sur un module en attente : la fenêtre montre le résumé, toutes les leçons, les étapes guidées avec leur pourquoi, le cas pratique et chaque question avec sa bonne réponse et son explication, puis la source. « Approuver » le rend visible dans Apprendre, Guider et S'entraîner pour les rôles concernés ; « Refuser » le retire. Les deux demandent un motif d'au moins 5 caractères, gardé au journal.

#### Étapes guidées

1. Ouvrez « Fiches de l'assistant » et cliquez sur « Actualiser ».  
   *Pourquoi :* La liste montre les fiches en attente et la santé de la base de connaissances.
2. Cliquez sur une fiche en attente et lisez-la en entier, avec sa source.  
   *Pourquoi :* Elle sera répétée telle quelle aux clients ou à l'équipe : une erreur deviendrait une réponse fausse.
3. Pour une fiche juste, écrivez le motif (et la référence de décision si elle porte un prix ou une règle) et cliquez sur « Approuver ».  
   *Pourquoi :* La base exige ces éléments et les garde au journal.
4. Pour une fiche fausse, cliquez sur « Refuser » avec un motif, ou sur « Modifier » pour écrire une nouvelle version.  
   *Pourquoi :* La nouvelle version devra être approuvée par une autre personne habilitée.
5. En bas de l'onglet, cliquez sur « Importer les modules » et confirmez avec le motif.  
   *Pourquoi :* Les modules arrivent en brouillon : rien n'est servi à l'équipe avant votre décision.
6. Ouvrez chaque module en attente et lisez leçons, étapes, cas pratique et questions avec leurs bonnes réponses.  
   *Pourquoi :* Les employés apprendront exactement ce texte : vérifiez qu'il correspond à vos pratiques.
7. Approuvez ou refusez chaque module avec un motif d'au moins 5 caractères.  
   *Pourquoi :* Approuvé, il apparaît aussitôt dans l'assistant pour les rôles concernés.

#### Scénario d'entraînement

**La nouvelle grille de prix.** Une fiche sur le prix du transport est en attente, rédigée par un collègue. Un module de formation mentionne une étape que vous ne faites plus au comptoir. Dites ce que vous faites pour chacun.

#### Questions

1. Une fiche en attente est-elle servie par l'assistant ?
   - Oui
   - Non : seulement une fois approuvée **(bonne réponse)**
   - Oui, aux employés
   - *Explication donnée après la réponse :* Une fiche n'est servie qu'une fois approuvée dans cet onglet.
2. Une fiche porte un prix. Que demande son approbation, en plus du motif ?
   - Rien
   - La référence de la décision écrite **(bonne réponse)**
   - Le mot de passe du propriétaire
   - *Explication donnée après la réponse :* Une fiche qui porte un prix ou une règle demande la référence de la décision, sans accents ni guillemets.
3. L'auteur d'une nouvelle version peut-il l'approuver lui-même ?
   - Oui
   - Non, sauf le titulaire propriétaire **(bonne réponse)**
   - Oui, avec un motif
   - *Explication donnée après la réponse :* La base refuse l'auto-approbation ; seul le titulaire propriétaire en est dispensé.
4. Après « Importer les modules », les modules sont-ils visibles par l'équipe ?
   - Oui, aussitôt
   - Non : ils sont en brouillon jusqu'à leur approbation **(bonne réponse)**
   - Oui, pour les gérants
   - *Explication donnée après la réponse :* Importés, les modules sont des brouillons ; rien n'est servi avant l'approbation.
5. Peut-on écrire un numéro de téléphone de client dans une fiche ?
   - Oui
   - Non : ni e-mail, ni téléphone, ni code client **(bonne réponse)**
   - Oui, s'il est d'accord
   - *Explication donnée après la réponse :* Une fiche est répétée à d'autres personnes : aucune donnée personnelle n'y a sa place.
6. Que faire des repères entre doubles accolades dans une fiche ?
   - Les remplacer par la valeur
   - Les garder tels quels : l'assistant met la valeur du jour **(bonne réponse)**
   - Les supprimer
   - *Explication donnée après la réponse :* Les repères sont remplacés par la valeur en vigueur au moment de la réponse.

### 2.10 L'équipe, les rôles, la promotion et la double authentification

| | |
|---|---|
| Code | `equipe.gerer` (langue : fr) |
| Onglet du tableau de bord | equipe |
| Permission pour le suivre | `users.view` |
| Note de réussite | 80 % |
| Sources | admin.html (vue « equipe », fenêtres promotion et double-auth) ; admin.js ; supabase.sql (permissions_du_role, changer_role) ; supabase-compta-tarifs.sql ; supabase-double-auth.sql |
| Fichier | `docs/goship-ai/formation/equipe.gerer.json` |
| Empreinte SHA-256 | `a92a4a238c6019bcaca926445a8dcf1e0460d46e22f3d6ed681171904f6fdde7` |

*Les trois rôles et leurs permissions, comment donner un rôle, allumer ou éteindre la promotion sur le transport, et rendre la double authentification obligatoire.*

#### Leçons

**Rôles et permissions.** Chaque compte a un seul rôle : employé, gérant ou administrateur (le rôle client retire l'accès au tableau de bord). Chaque rôle a une liste de permissions, montrée dans le tableau « Ce que chaque rôle peut faire ». La base vérifie ces permissions à chaque action : un bouton masqué n'est qu'un confort. Par exemple, un employé enregistre et scanne des colis mais n'encaisse pas ; un gérant encaisse et facture ; l'administration a tous les droits, dont la gestion des rôles et des réglages.

**Donner un rôle.** La personne crée d'abord son compte sur le site (« Créer un compte »). Puis l'administration (permission de gérer les rôles) saisit son e-mail, choisit le rôle et clique sur « Donner ce rôle ». Chaque changement est noté au journal : qui, quand, ancien et nouveau rôle. On ne peut pas changer son propre rôle. Pour retirer l'accès d'une personne qui quitte l'entreprise, donnez-lui le rôle « Client ».

**La promotion sur le transport.** L'administration (permission de gérer les réglages) peut allumer une promotion : « Allumer ou changer la promotion », tarif de la promotion par livre, dernier jour (facultatif, inclus, heure de Santo Domingo ; vide = jusqu'à ce qu'on l'éteigne) et motif. Tant qu'elle est allumée, chaque nouveau colis prend ce tarif ; les colis déjà enregistrés gardent leur prix. « Éteindre la promotion » revient au tarif normal.

**La double authentification obligatoire.** L'administration peut rendre la double authentification obligatoire pour toute l'équipe (bouton de la ligne « Double authentification obligatoire »). Ce réglage est journalisé et demande d'être soi-même connecté avec le code. Ensuite, chaque membre de l'équipe doit inscrire son téléphone et taper le code à chaque connexion. Les badges de la liste montrent qui a inscrit un appareil.

**Bonnes pratiques.** Donnez à chacun le rôle le plus bas qui lui suffit. Ne créez jamais de compte partagé. Retirez l'accès le jour du départ d'une personne. Un rôle ne se change que par cet onglet : aucun autre chemin ne le permet, même depuis la base.

#### Étapes guidées

1. Ouvrez « Équipe » et lisez la liste des membres et leur rôle.  
   *Pourquoi :* Vous savez qui a accès au tableau de bord, et avec quels droits.
2. Consultez « Ce que chaque rôle peut faire » avant de choisir un rôle.  
   *Pourquoi :* Le tableau montre exactement les permissions de chaque rôle, telles que la base les applique.
3. Demandez à la nouvelle personne de créer son compte sur le site.  
   *Pourquoi :* Le rôle se donne à un compte qui existe déjà.
4. Saisissez son e-mail, choisissez le rôle et cliquez sur « Donner ce rôle » (administration).  
   *Pourquoi :* Le changement est journalisé avec l'ancien et le nouveau rôle.
5. Au départ d'une personne, donnez-lui le rôle « Client ».  
   *Pourquoi :* Elle garde son compte client mais perd tout accès au tableau de bord.
6. Pour une promotion, cliquez sur « Allumer ou changer la promotion », saisissez le tarif, le dernier jour et le motif, puis « Allumer la promotion ».  
   *Pourquoi :* Les nouveaux colis prennent ce tarif ; les colis déjà enregistrés gardent leur prix.
7. À la fin de la promotion, cliquez sur « Éteindre la promotion ».  
   *Pourquoi :* Sans date de fin, la promotion reste allumée jusqu'à ce qu'on l'éteigne.

#### Scénario d'entraînement

**Le départ d'un employé.** Un employé quitte l'entreprise ce soir, une nouvelle gérante commence demain, et le propriétaire veut une promotion jusqu'à la fin du mois. Dites ce que vous faites, dans l'ordre.

#### Questions

1. Que doit faire une nouvelle personne avant qu'on lui donne un rôle ?
   - Rien
   - Créer son compte sur le site **(bonne réponse)**
   - Envoyer son mot de passe
   - *Explication donnée après la réponse :* Le rôle se donne à un compte existant ; on ne demande jamais un mot de passe.
2. Peut-on changer son propre rôle ?
   - Oui
   - Non **(bonne réponse)**
   - Oui, si on est gérant
   - *Explication donnée après la réponse :* La base refuse qu'une personne change son propre rôle.
3. Comment retirer l'accès d'une personne qui part ?
   - Supprimer ses colis
   - Lui donner le rôle « Client » **(bonne réponse)**
   - Changer son e-mail
   - *Explication donnée après la réponse :* Le rôle client retire l'accès au tableau de bord.
4. Une promotion est allumée. Les colis déjà enregistrés changent-ils de prix ?
   - Oui
   - Non : ils gardent leur prix **(bonne réponse)**
   - Oui, s'ils ne sont pas payés
   - *Explication donnée après la réponse :* Seuls les nouveaux colis prennent le tarif de la promotion.
5. Un changement de rôle est-il journalisé ?
   - Non
   - Oui : qui, quand, ancien et nouveau rôle **(bonne réponse)**
   - Seulement pour l'administration
   - *Explication donnée après la réponse :* Chaque changement de rôle est noté au journal.
6. Cacher un onglet à un employé suffit-il à le protéger ?
   - Oui
   - Non : c'est la base qui vérifie les permissions **(bonne réponse)**
   - Oui, avec la double authentification
   - *Explication donnée après la réponse :* Le masquage n'est qu'un confort ; la base refuse d'elle-même.

### 2.11 Corriger, annuler et contrôler les factures

| | |
|---|---|
| Code | `factures.corriger` (langue : fr) |
| Onglet du tableau de bord | factures |
| Permission pour le suivre | `invoices.edit` |
| Note de réussite | 80 % |
| Sources | admin.html (fenêtres facture, motif, controle) ; admin.js (demanderAnnulationFacture, demanderAnnulationPaiement) ; supabase-corrections.sql, -finances.sql, -frais-service.sql |
| Fichier | `docs/goship-ai/formation/factures.corriger.json` |
| Empreinte SHA-256 | `653e71304e566e6a59d679f4c501c5549375e603262c9dd4adbf44ef20f2d170` |

*Modifier une facture émise avec un motif, ajouter ou retirer le frais de service, changer la balance, annuler une facture ou un paiement, et lire le contrôle de la facturation.*

#### Leçons

**Une facture remise ne se réécrit pas.** Une facture déjà donnée au client ne se supprime jamais et ne se recalcule pas à l'affichage. Chaque correction passe par une fonction de la base, avec un motif gardé au journal, et chaque geste reste visible. Le rapport de contrôle signale ce qui paraît incohérent, mais ne corrige rien.

**Modifier une facture émise.** Depuis la fiche, « Détails » ouvre la facture : on peut changer l'échéance, la note, le lien de paiement et, pour une facture libre, le montant. Corriger un montant exige un motif d'au moins 5 caractères (par exemple « remise accordée au client ») ; la facture est alors marquée « rectifiée » et l'imprime. Les paiements ne sont jamais touchés, et le total ne descend jamais sous ce qui a déjà été payé.

**Ajouter ou retirer le frais de service.** « Ajouter le frais de service » et « Retirer le frais de service » (permission de modifier les factures) changent la facture par la base. Le frais n'est jamais appliqué deux fois : s'il y est déjà, l'écran dit « déjà inclus ». Le plus simple reste de répondre à la question Oui / Non au moment d'encaisser.

**Changer la balance.** La balance (montant dû en plus) se change avec un motif d'au moins 5 caractères, gardé au journal. Elle ne descend jamais sous ce qui est déjà payé.

**Annuler une facture.** « Annuler » (permission d'annuler les factures) demande un motif. La facture n'est pas supprimée : elle garde son numéro, reste consultable et porte « Annulée ». Ses colis pourront être facturés à nouveau. Une facture qui a reçu de l'argent ne s'annule pas : il faut d'abord annuler son paiement.

**Annuler un paiement.** Un paiement enregistré ne se modifie jamais. En cas d'erreur (mauvais montant, mauvaise facture), on l'annule avec son motif (permission d'annuler les paiements) : il reste visible, barré, avec ce motif, et le reste à payer remonte d'autant. Puis on saisit le bon paiement. Les deux restent visibles : c'est voulu, la trace explique ce qui s'est passé.

**Le contrôle de la facturation.** « Contrôler » (avec le droit de voir les rapports) ouvre la liste des anomalies : ce qui paraît incohérent dans la facturation. Pour chaque point, la correction se fait par le bon chemin : annuler et refacturer, annuler un paiement, ajouter ou retirer le frais. Chaque geste reste au journal.

#### Étapes guidées

1. Ouvrez la fiche de la facture à corriger, puis « Détails ».  
   *Pourquoi :* La fenêtre montre ce qui peut encore changer pour cette facture, selon votre rôle.
2. Changez l'échéance, la note ou le lien ; pour corriger un montant, écrivez le motif (au moins 5 caractères).  
   *Pourquoi :* Sans motif, la base refuse de changer un montant ; la facture sera marquée « rectifiée ».
3. Cliquez sur « Enregistrer » et lisez le message de la base.  
   *Pourquoi :* Si la base refuse (total sous le payé, facture annulée…), sa phrase dit pourquoi.
4. Pour le frais de service, utilisez « Ajouter » ou « Retirer le frais de service ».  
   *Pourquoi :* La base n'applique jamais le frais deux fois et met le total à jour elle-même.
5. Pour une erreur de paiement, ouvrez « Détails » : dans la section Paiements, cliquez sur « Annuler » à côté du paiement faux et écrivez le motif.  
   *Pourquoi :* Le paiement reste visible, barré ; le reste à payer remonte.
6. Saisissez ensuite le bon paiement avec « Encaisser ».  
   *Pourquoi :* Les deux lignes expliquent l'histoire de la facture à qui la relira.
7. Pour annuler une facture sans paiement, cliquez sur « Annuler », écrivez le motif et confirmez.  
   *Pourquoi :* La facture garde son numéro, porte « Annulée », et ses colis peuvent être refacturés.
8. Chaque semaine, cliquez sur « Contrôler » et traitez chaque anomalie par le bon chemin.  
   *Pourquoi :* Le contrôle ne corrige rien : il montre ce qu'une personne doit vérifier.

#### Scénario d'entraînement

**Le paiement saisi deux fois.** Un collègue a enregistré deux fois le même paiement en espèces sur une facture, et une autre facture a été créée pour le mauvais client. Le client demande aussi une remise sur une facture libre. Dites ce que vous faites pour chaque cas.

#### Questions

1. Peut-on supprimer une facture remise au client ?
   - Oui
   - Non : on l'annule avec un motif, elle garde son numéro **(bonne réponse)**
   - Oui, si elle n'est pas payée
   - *Explication donnée après la réponse :* Une facture ne se supprime pas ; annulée, elle reste consultable avec son numéro.
2. Un paiement a été saisi avec un mauvais montant. Que faire ?
   - Le modifier
   - L'annuler avec un motif, puis saisir le bon **(bonne réponse)**
   - Supprimer la facture
   - *Explication donnée après la réponse :* Un paiement ne se modifie jamais : il s'annule, reste visible barré, et l'on saisit le bon.
3. Peut-on annuler une facture qui a reçu de l'argent ?
   - Oui
   - Non : il faut d'abord annuler son paiement **(bonne réponse)**
   - Oui, avec un motif plus long
   - *Explication donnée après la réponse :* L'annulation est refusée tant que la facture a reçu de l'argent.
4. Vous corrigez le montant d'une facture libre. Que voit-on ensuite ?
   - Rien
   - La facture est marquée « rectifiée », motif au journal **(bonne réponse)**
   - Une nouvelle facture
   - *Explication donnée après la réponse :* La correction d'un montant date la facture, qui s'imprime « rectifiée ».
5. Le total corrigé peut-il descendre sous ce qui est déjà payé ?
   - Oui
   - Non, jamais **(bonne réponse)**
   - Oui, avec l'accord du gérant
   - *Explication donnée après la réponse :* La base refuse un total inférieur au payé ; les paiements ne sont jamais touchés.
6. Le contrôle de la facturation corrige-t-il les anomalies ?
   - Oui, automatiquement
   - Non : il les signale, une personne corrige par le bon chemin **(bonne réponse)**
   - Oui, après validation
   - *Explication donnée après la réponse :* Il signale seulement ; chaque correction est un geste motivé, noté au journal.
7. Le frais de service peut-il être ajouté deux fois à la même facture ?
   - Oui
   - Non : s'il y est déjà, l'écran dit « déjà inclus » **(bonne réponse)**
   - Oui, s'il y a deux colis
   - *Explication donnée après la réponse :* Le frais ne s'applique jamais deux fois à une même facture.

### 2.12 Lire la liste des factures et créer une facture

| | |
|---|---|
| Code | `factures.creer` (langue : fr) |
| Onglet du tableau de bord | factures |
| Permission pour le suivre | `invoices.create` |
| Note de réussite | 80 % |
| Sources | admin.html (vue « factures », fenêtre « facture ») ; admin.js (actionsFacture, blocDevise) ; supabase-services.sql, -frais-service.sql, -balance-devise.sql ; CLAUDE.md (Facturation) |
| Fichier | `docs/goship-ai/formation/factures.creer.json` |
| Empreinte SHA-256 | `cb496c0d5ba2c53ee603f4537aaf5667ee42b8b9a79777e7b65b0eca66f0e0f5` |

*Les états d'une facture, la liste et ses filtres, la fiche, l'envoi par WhatsApp, et la création d'une facture : colis à facturer, échéance, balance, devise de paiement et lien de paiement.*

#### Leçons

**La facture naît avec le colis.** Quand un colis est enregistré, la base crée sa facture elle-même, sans frais de service. « Nouvelle facture » sert donc à facturer des colis qui n'ont pas de facture active (par exemple après une annulation), ou à créer une facture libre. Un colis déjà sur une facture active est refusé : on ne facture jamais deux fois le même colis.

**Les états d'une facture.** La base stocke trois statuts (à payer, payée, annulée) et en déduit deux autres : « payée en partie » (un acompte reçu) et « en retard » (échéance passée avec un reste à payer). Le payé, le reste et l'état sont calculés par la base. Le grand total est arrêté à la création ; il ne change que par une correction motivée.

**La liste et la fiche.** Le filtre propose : à payer, payées en partie, en retard, toutes, payées, annulées ; « Afficher plus de factures » charge la suite. Avec le droit de voir les rapports, trois chiffres en haut : à encaisser, en retard, encaissé ce mois-ci. Un clic sur une ligne ouvre la fiche : lignes, paiements et montants, tous lus par la même règle que la facture imprimée. Les boutons de la fiche : « Encaisser », « Imprimer », « Détails », « WhatsApp », « Sortir des colis », « Annuler », selon l'état et votre rôle.

**Le bouton WhatsApp.** Pour une facture avec un reste à payer et un client qui a un téléphone, « WhatsApp » ouvre WhatsApp avec un message déjà écrit dans la langue du client : son prénom, le numéro de facture, le montant à payer (et son équivalent dans sa devise) et le lien de paiement s'il existe. C'est vous qui envoyez le message depuis WhatsApp : relisez-le avant d'appuyer sur Envoyer.

**Créer une facture.** Saisissez le code client : seuls les colis de ce client apparaissent, car une facture ne mélange jamais deux clients. Cochez les colis à facturer ; le montant est calculé à partir des colis cochés, sans frais de service (ils s'ajoutent au regroupement ou à l'encaissement). Indiquez l'échéance (« À payer avant le ») et, si besoin, une note pour le client. Le récapitulatif montre total colis, frais de service, balance ajoutée, grand total, déjà payé et reste à payer.

**La balance.** La balance est un montant que le client doit en plus (par exemple un ancien solde). Elle s'ajoute au total de la facture. Son motif est obligatoire dès qu'elle est inscrite ou changée, et il est gardé au journal. La balance ne descend jamais sous ce qui a déjà été payé.

**La devise de paiement.** La facture reste toujours en dollars. Si le client paie en gourdes (HTG) ou en pesos dominicains (DOP), choisissez sa devise : la facture montre aussi le montant dans cette devise. Le taux vient du taux vérifié de la comptabilité ; « Saisir le taux à la main » permet un autre taux, que la base refuse s'il est trop éloigné du taux vérifié. Ce taux n'entre dans aucune écriture : il sert seulement à dire combien payer.

**Le lien de paiement.** Laissé vide, un lien PayPal est créé avec le montant : le client paie par carte Visa ou Mastercard. Vous pouvez aussi coller un lien Azul. Ne collez jamais un lien que vous ne connaissez pas.

#### Étapes guidées

1. Ouvrez l'onglet « Factures » et choisissez le filtre (à payer, en retard…).  
   *Pourquoi :* La liste s'ouvre sur les factures à payer, la question la plus fréquente au comptoir.
2. Cliquez sur une facture pour ouvrir sa fiche et lire ses lignes, ses paiements et son reste.  
   *Pourquoi :* Les montants de la fiche sont ceux qui s'impriment : écran et papier disent la même chose.
3. Pour une nouvelle facture, cliquez sur « Nouvelle facture ».  
   *Pourquoi :* La fenêtre ne montre que ce qu'il faut pour une facture d'un seul client.
4. Saisissez le code client, puis cochez les colis à facturer.  
   *Pourquoi :* Seuls ses colis sans facture active apparaissent : impossible de mélanger deux clients ou de facturer deux fois.
5. Vérifiez le montant et le récapitulatif ; indiquez l'échéance.  
   *Pourquoi :* Le montant vient des colis cochés ; l'échéance décide quand la facture passe « en retard ».
6. Si le client doit un ancien solde, inscrivez la balance et son motif.  
   *Pourquoi :* Le motif est obligatoire et reste au journal : il explique ce montant ajouté.
7. Choisissez la devise du client (USD, HTG ou DOP) ; ne saisissez un taux à la main que sur instruction.  
   *Pourquoi :* La facture reste en dollars ; la devise sert à dire au client combien payer dans sa monnaie.
8. Laissez le lien de paiement vide pour un lien PayPal automatique, puis cliquez sur « Enregistrer ».  
   *Pourquoi :* La base crée la facture, son numéro et son lien ; la page ne calcule rien.
9. Pour l'envoyer, cliquez sur « Imprimer » ou « WhatsApp » depuis la fiche, et relisez le message.  
   *Pourquoi :* Le message WhatsApp part de votre téléphone : vérifiez le montant et le lien avant d'envoyer.

#### Scénario d'entraînement

**Le client qui paie en gourdes.** Un client a deux colis sans facture et un ancien solde à régler. Il paiera en gourdes et voudrait recevoir sa facture sur WhatsApp. Décrivez comment vous préparez sa facture et ce que vous vérifiez avant de l'envoyer.

#### Questions

1. La facture créée par « Nouvelle facture » inclut-elle le frais de service ?
   - Oui, toujours
   - Non : il s'ajoute au regroupement ou à l'encaissement **(bonne réponse)**
   - Seulement pour un client nouveau
   - *Explication donnée après la réponse :* Sans demande expresse, la facture n'a pas de frais de service ; ils s'appliquent plus tard, une seule fois.
2. Peut-on mettre sur la même facture les colis de deux clients ?
   - Oui
   - Non : une facture ne concerne qu'un client **(bonne réponse)**
   - Oui, s'ils sont de la même famille
   - *Explication donnée après la réponse :* Seuls les colis du client saisi apparaissent : une facture ne mélange jamais deux clients.
3. Le client paie en DOP. En quelle devise reste la facture ?
   - En DOP
   - En dollars, avec l'équivalent en DOP affiché **(bonne réponse)**
   - En HTG
   - *Explication donnée après la réponse :* La facture reste en USD ; la devise de paiement ne fait qu'ajouter le montant équivalent.
4. Inscrire une balance demande quoi ?
   - Rien de plus
   - Un motif, gardé au journal **(bonne réponse)**
   - L'accord de la comptabilité
   - *Explication donnée après la réponse :* Le motif est obligatoire dès que la balance est inscrite ou changée.
5. Qui décide qu'une facture est « en retard » ?
   - L'employé
   - La base, d'après l'échéance et le reste à payer **(bonne réponse)**
   - Le client
   - *Explication donnée après la réponse :* « En retard » est un état déduit par la base : échéance passée et reste à payer.
6. Qui envoie le message WhatsApp de la facture ?
   - La base, automatiquement
   - Vous, depuis WhatsApp, après l'avoir relu **(bonne réponse)**
   - Le client
   - *Explication donnée après la réponse :* Le bouton prépare le message dans la langue du client ; l'envoi se fait depuis votre WhatsApp.
7. Un colis est déjà sur une facture active. Peut-on le refacturer ?
   - Oui
   - Non : la base refuse un colis déjà sur une facture active **(bonne réponse)**
   - Oui, avec un motif
   - *Explication donnée après la réponse :* On ne facture jamais deux fois le même colis ; il faut d'abord sortir le colis ou annuler l'ancienne facture.

### 2.13 Encaisser un paiement

| | |
|---|---|
| Code | `factures.encaisser` (langue : fr) |
| Onglet du tableau de bord | factures |
| Permission pour le suivre | `payments.create` |
| Note de réussite | 80 % |
| Sources | CLAUDE.md (Facturation : paiements, frais de service) ; outils/supabase-finances.sql ; outils/supabase-frais-service.sql ; fenêtre data-dialogue="paiement" d'admin.html |
| Fichier | `docs/goship-ai/formation/factures.encaisser.json` |
| Empreinte SHA-256 | `5002737ccff4a9a8f44d5e16b4f11c9e9be91556e358653746def8bec60560fa` |

*Enregistrer un paiement sur une facture : le frais de service, l'acompte, ce qui ne se modifie plus et comment corriger une erreur.*

#### Leçons

**Un paiement, une ligne.** Chaque encaissement est une ligne de paiement, écrite seulement par la base. Un acompte suffit : la facture reste « à payer » pour le reste. Un trop-payé est refusé. Le statut de la facture, le montant payé et la date de paiement suivent les paiements : aucune page ne les écrit.

**Le frais de service à l'encaissement.** La fenêtre « Encaisser » demande « Ajouter le frais de service ? » (Oui / Non) avant de confirmer. Avec Oui, les frais puis le paiement sont enregistrés dans la même opération. Si les frais sont déjà sur la facture, la fenêtre le dit : ils ne s'ajoutent jamais une seconde fois.

**Corriger une erreur.** Un paiement enregistré ne se modifie ni ne se supprime. En cas d'erreur, on l'annule avec un motif, puis on saisit le bon : les deux restent visibles. Une facture qui a reçu de l'argent ne s'annule pas.

#### Étapes guidées

1. Ouvrez la facture (onglet Factures, clic sur la ligne) et cliquez sur « Encaisser ».  
   *Pourquoi :* Les actions d'une facture sont dans sa fiche ; la fenêtre montre son récapitulatif à jour.
2. Répondez à « Ajouter le frais de service ? » par Oui ou Non.  
   *Pourquoi :* Les frais s'appliquent une seule fois par facture ; le récapitulatif montre le total qui en résulte.
3. Vérifiez le récapitulatif : total, déjà payé, reste à payer.  
   *Pourquoi :* Ces montants viennent de la base ; le reste à payer est la limite du paiement (pas de trop-payé).
4. Saisissez le montant reçu, le moyen de paiement et la date de réception.  
   *Pourquoi :* Le moyen et la date servent aux rapports et à la comptabilité ; un acompte est accepté.
5. Ajoutez la référence (n° de reçu, de transaction) si vous l'avez.  
   *Pourquoi :* Elle permet de retrouver le paiement chez la banque ou le service de transfert.
6. Cliquez sur « Enregistrer le paiement ».  
   *Pourquoi :* À partir de là, le paiement ne se modifie plus : il ne pourra être qu'annulé avec un motif.

#### Scénario d'entraînement

**Un paiement par MonCash.** Un client paie une partie de sa facture par MonCash et vous montre la référence de la transaction. Sa facture n'a pas encore de frais de service. Un collègue a saisi la veille un mauvais montant sur une autre facture. Répondez aux questions.

#### Questions

1. Le client ne paie qu'une partie de sa facture. Que se passe-t-il ?
   - La base refuse le paiement
   - Le paiement est enregistré ; la facture reste à payer pour le reste **(bonne réponse)**
   - *Explication donnée après la réponse :* Un acompte suffit : la facture devient partiellement payée.
2. Peut-on enregistrer plus que le reste à payer ?
   - Oui, la différence devient un avoir
   - Non : le trop-payé est refusé **(bonne réponse)**
   - *Explication donnée après la réponse :* La base refuse tout paiement qui dépasse le reste à payer.
3. Un paiement a été saisi avec un mauvais montant. Comment corriger ?
   - Modifier le montant du paiement
   - Supprimer le paiement
   - L'annuler avec un motif, puis saisir le bon montant **(bonne réponse)**
   - *Explication donnée après la réponse :* Un paiement ne se modifie ni ne se supprime ; l'annulation et le nouveau paiement restent visibles.
4. Les frais de service sont déjà sur la facture. Répondre « Oui » les ajoute-t-il une seconde fois ?
   - Oui
   - Non : ils ne s'appliquent jamais deux fois **(bonne réponse)**
   - *Explication donnée après la réponse :* La base ne fait rien si les frais y sont déjà ; la fenêtre affiche « déjà inclus ».
5. Peut-on annuler une facture qui a déjà reçu de l'argent ?
   - Oui, avec un motif
   - Non **(bonne réponse)**
   - *Explication donnée après la réponse :* L'annulation d'une facture est refusée dès qu'elle a reçu de l'argent.

### 2.14 Regrouper des factures et sortir des colis d'une facture

| | |
|---|---|
| Code | `factures.regrouper` (langue : fr) |
| Onglet du tableau de bord | factures |
| Permission pour le suivre | `invoices.create` |
| Note de réussite | 80 % |
| Sources | admin.html (fenêtres regroupement, ajout-colis, sortie) ; admin.js (ouvrirSortie) ; supabase-regroupement.sql, -frais-service.sql ; CLAUDE.md (Facturation) |
| Fichier | `docs/goship-ai/formation/factures.regrouper.json` |
| Empreinte SHA-256 | `8cea0ce9eddac66c745599b47e88cc05f52c97533c1e7dbb187a0acdbaf75137` |

*Réunir sur une seule facture les colis d'un client, appliquer le frais de service une seule fois, ajouter un colis, et le chemin inverse : sortir des colis d'un regroupement.*

#### Leçons

**Pourquoi regrouper.** Un client qui a plusieurs colis a plusieurs factures (une par colis enregistré). Les regrouper donne une seule facture, plus simple à payer, et le frais de service n'y compte qu'une fois. Il faut la permission de créer et d'annuler des factures.

**Ce que fait le regroupement.** Les factures cochées, et les colis ajoutés, sont réunis sur une seule nouvelle facture. Les anciennes sont annulées et renvoient vers la nouvelle : rien n'est effacé. Chaque colis garde son prix. Seules les factures de colis sans aucun paiement se regroupent, et toujours d'un seul client.

**Le frais de service, une seule fois.** La case « Appliquer le frais de service à la nouvelle facture » est cochée d'office : le frais s'ajoute une fois pour toute la facture, sur une ligne à part. Sans elle, il pourra s'ajouter à l'encaissement. Il ne s'applique jamais deux fois : s'il est déjà inclus, la base ne l'ajoute pas.

**Ajouter un colis, encaisser, retirer.** « Ajouter un colis » montre les colis du client qui peuvent rejoindre la facture : sans facture, ou sur une facture à payer sans aucun paiement (celle-ci entre alors avec eux). Dans la fenêtre, « Encaisser » enregistre le paiement d'une facture : payée, elle quitte la liste. « Retirer » l'enlève de la liste sans rien changer à la facture ; « Tout remettre » la remet. Le récapitulatif montre le nombre de colis, le sous-total, le frais (une fois) et la nouvelle facture.

**Sortir des colis d'une facture.** Le chemin inverse : « Sortir des colis » (fiche de la facture) fait passer les colis cochés sur leur propre facture ; les autres restent ensemble sur une seconde facture. L'ancienne est annulée et renvoie vers la nouvelle. Le frais de service reste sur la facture qui garde le regroupement ; celle des colis sortis n'en a pas (il pourra s'ajouter à l'encaissement). Le lien de paiement n'est pas recopié : un nouveau est posé. Seule une facture de colis à payer, sans paiement, se découpe ainsi.

**Sortir et encaisser.** « Sortir et encaisser » sort les colis puis ouvre aussitôt le paiement de la facture des colis sortis : pratique quand le client paie seulement les colis qu'il emporte. L'aperçu montre, avant de confirmer, la facture d'aujourd'hui, les colis qui sortent, ce qui reste et le total après la sortie.

#### Étapes guidées

1. Ouvrez une facture à payer du client et cliquez sur « Regrouper avec d'autres factures de ce client ».  
   *Pourquoi :* La fenêtre ne propose que les factures de ce client qui peuvent se regrouper.
2. Cochez les factures à réunir.  
   *Pourquoi :* Seules les factures de colis sans aucun paiement apparaissent : une facture payée ne se regroupe pas.
3. Si un colis manque, cliquez sur « Ajouter un colis », cherchez-le et cliquez sur « Ajouter la sélection ».  
   *Pourquoi :* Un colis sans facture, ou sur une facture sans paiement, peut rejoindre le regroupement.
4. Laissez cochée « Appliquer le frais de service » sauf instruction contraire.  
   *Pourquoi :* Le frais compte une seule fois pour toute la facture ; décoché, il pourra s'ajouter à l'encaissement.
5. Vérifiez le récapitulatif : nombre de colis, sous-total, frais, nouvelle facture.  
   *Pourquoi :* C'est le montant que le client devra payer : relisez-le avant de confirmer.
6. Cliquez sur « Regrouper ».  
   *Pourquoi :* La base crée la nouvelle facture et annule les anciennes, qui renvoient vers elle.
7. Pour l'inverse, ouvrez la facture regroupée, cliquez sur « Sortir des colis » et cochez les colis qui sortent.  
   *Pourquoi :* Les colis cochés partent sur leur propre facture ; les autres restent ensemble.
8. Lisez l'aperçu, puis cliquez sur « Sortir du regroupement », ou « Sortir et encaisser » si le client paie tout de suite.  
   *Pourquoi :* « Sortir et encaisser » ouvre directement le paiement de la facture des colis sortis.

#### Scénario d'entraînement

**Trois colis, un seul paiement.** Une cliente a trois factures de colis non payées. Elle veut tout payer en une fois avec un seul frais de service. La semaine suivante, elle ne peut emporter que deux colis sur trois et ne veut payer que ceux-là. Décrivez les deux opérations.

#### Questions

1. Après le regroupement, que deviennent les anciennes factures ?
   - Elles sont effacées
   - Elles sont annulées et renvoient vers la nouvelle **(bonne réponse)**
   - Elles restent à payer
   - *Explication donnée après la réponse :* Rien n'est effacé : les anciennes sont annulées et désignent la nouvelle facture.
2. Une facture qui a reçu un paiement peut-elle être regroupée ?
   - Oui
   - Non : seules les factures sans aucun paiement se regroupent **(bonne réponse)**
   - Oui, si le paiement est petit
   - *Explication donnée après la réponse :* Le regroupement ne touche que des factures de colis sans paiement.
3. Combien de fois le frais de service compte-t-il sur la facture regroupée ?
   - Une fois par colis
   - Une seule fois, sur une ligne à part **(bonne réponse)**
   - Jamais
   - *Explication donnée après la réponse :* Le frais s'applique une fois pour toute la facture, jamais deux fois.
4. Dans la fenêtre de regroupement, « Retirer » fait quoi ?
   - Annule la facture
   - Enlève la facture de la liste sans rien changer à la facture **(bonne réponse)**
   - Supprime le colis
   - *Explication donnée après la réponse :* « Retirer » ne touche qu'à la liste de la fenêtre ; rien n'est changé en base.
5. Vous sortez des colis d'un regroupement. Où reste le frais de service ?
   - Sur la facture des colis sortis
   - Sur la facture qui garde le regroupement **(bonne réponse)**
   - Il disparaît
   - *Explication donnée après la réponse :* La facture des colis sortis n'a pas de frais ; il pourra s'y ajouter à l'encaissement.
6. Le regroupement change-t-il le prix d'un colis ?
   - Oui, il est recalculé
   - Non : chaque colis garde son prix **(bonne réponse)**
   - Oui, une remise s'applique
   - *Explication donnée après la réponse :* Le prix est stocké sur le colis ; le regroupement ne le recalcule jamais.

### 2.15 Suivre, modifier et supprimer les pré-alertes

| | |
|---|---|
| Code | `prealertes.gerer` (langue : fr) |
| Onglet du tableau de bord | prealertes |
| Permission pour le suivre | `shipments.edit` |
| Note de réussite | 80 % |
| Sources | admin.html (vue « prealertes », fenêtres prealerte-modifier et prealerte-supprimer) ; prealertes.js ; supabase-prealertes-equipe.sql ; transporteur.js |
| Fichier | `docs/goship-ai/formation/prealertes.gerer.json` |
| Empreinte SHA-256 | `80d17d8791853f3d34037450c00248698b58729008a47aee707712631b159be3` |

*La liste des achats annoncés par les clients, ses filtres, le passage automatique à « Reçue », et comment modifier ou supprimer une pré-alerte en attente avec un motif.*

#### Leçons

**Une pré-alerte, c'est une annonce.** Le client annonce un achat depuis l'application ou son espace : magasin, contenu, mode, valeur, numéro de suivi du vendeur, numéro de commande et autres numéros de suivi. Ce n'est pas encore un colis : rien n'est reçu, aucun statut n'existe. L'onglet Pré-alertes liste ces annonces ; il ne fait que les lire, sauf la modification et la suppression.

**Les filtres et la recherche.** La liste s'ouvre sur « En attente » ; les autres choix sont « Reçues », « Annulées » et « Toutes ». La recherche accepte le numéro de suivi, le magasin, le contenu ou le client. Le transporteur affiché (UPS, USPS, Amazon Logistics) n'apparaît que si la forme du numéro le prouve ; sinon, rien n'est deviné.

**Le passage à « Reçue ».** Une pré-alerte passe toute seule à « Reçue » quand un colis est enregistré pour le même client avec le même numéro de suivi (ou l'un de ses autres numéros annoncés). Le bouton « Enregistrer le colis » de la ligne ouvre le formulaire du colis déjà rempli avec la pré-alerte. On ne marque jamais une pré-alerte « Reçue » à la main : c'est l'enregistrement du colis qui le fait.

**Modifier une pré-alerte.** Seule une pré-alerte en attente se modifie (permission de modifier les colis). La fenêtre « Modifier la pré-alerte » reprend magasin, mode, contenu, numéro de suivi, numéro de commande, valeur et autres numéros, avec les mêmes contrôles que lorsque le client l'a créée. Le motif est facultatif et gardé au journal. Le client voit la pré-alerte modifiée dans son espace et l'application ; un numéro de suivi changé est suivi à nouveau chez le transporteur.

**Supprimer une pré-alerte.** La suppression demande la permission de supprimer et un motif obligatoire. Elle est refusée pour une pré-alerte déjà reçue. La pré-alerte disparaît de la liste, de l'espace du client et de l'application ; le journal d'audit en garde une copie complète avec le motif. Préférez modifier : une suppression se justifie pour un doublon ou une annonce faite par erreur.

#### Étapes guidées

1. Ouvrez l'onglet « Pré-alertes » ; la liste montre les pré-alertes en attente.  
   *Pourquoi :* Ce sont les achats annoncés dont le colis n'est pas encore enregistré.
2. Cherchez par numéro de suivi, magasin, contenu ou client.  
   *Pourquoi :* Le numéro de suivi est le plus sûr : c'est lui qui relie la pré-alerte au colis.
3. Quand le carton est là, cliquez sur « Enregistrer le colis » sur la ligne.  
   *Pourquoi :* Le formulaire s'ouvre rempli ; l'enregistrement fait passer la pré-alerte à « Reçue ».
4. Pour corriger une annonce en attente, ouvrez sa modification et changez le champ faux.  
   *Pourquoi :* Les contrôles de la base sont les mêmes que pour le client : une valeur invalide est refusée.
5. Écrivez le motif, puis « Enregistrer ».  
   *Pourquoi :* Le motif reste au journal ; le client voit la pré-alerte modifiée.
6. Pour un doublon, choisissez la suppression, écrivez le motif obligatoire et confirmez.  
   *Pourquoi :* La pré-alerte disparaît pour le client ; le journal en garde la copie complète.
7. Changez le filtre sur « Reçues » pour vérifier qu'un achat a bien été rapproché.  
   *Pourquoi :* Une pré-alerte reçue prouve que le colis du client est arrivé et enregistré.

#### Scénario d'entraînement

**L'annonce en double.** Une cliente a annoncé deux fois le même achat SHEIN, et une troisième annonce porte un numéro de suivi mal tapé. Un collègue veut marquer « Reçue » la pré-alerte d'un carton arrivé ce matin sans enregistrer le colis. Dites ce que vous faites.

#### Questions

1. Comment une pré-alerte passe-t-elle à « Reçue » ?
   - On la marque à la main
   - Toute seule, quand un colis est enregistré pour ce client avec le même numéro **(bonne réponse)**
   - Quand le transporteur dit « livré »
   - *Explication donnée après la réponse :* C'est l'enregistrement du colis qui rapproche la pré-alerte ; « livré » par le transporteur n'est jamais « reçu ».
2. Peut-on modifier une pré-alerte déjà reçue ?
   - Oui
   - Non : seule une pré-alerte en attente se modifie **(bonne réponse)**
   - Oui, avec un motif
   - *Explication donnée après la réponse :* La modification ne vaut que pour une pré-alerte en attente.
3. La suppression d'une pré-alerte demande quoi ?
   - Rien
   - Un motif obligatoire, et elle est refusée si la pré-alerte est reçue **(bonne réponse)**
   - L'accord du client par écrit
   - *Explication donnée après la réponse :* Motif obligatoire, jamais une pré-alerte reçue ; le journal garde une copie complète.
4. Vous corrigez le numéro de suivi d'une pré-alerte. Que se passe-t-il chez le transporteur ?
   - Rien
   - Le nouveau numéro est suivi à nouveau **(bonne réponse)**
   - La pré-alerte est supprimée
   - *Explication donnée après la réponse :* Un numéro changé détache l'ancien suivi et en ouvre un nouveau si le suivi automatique est allumé.
5. Le transporteur d'une pré-alerte est affiché quand ?
   - Toujours, deviné
   - Seulement si la forme du numéro le prouve **(bonne réponse)**
   - Jamais
   - *Explication donnée après la réponse :* UPS, USPS ou Amazon Logistics ne sont nommés que quand la forme et la clé de contrôle le prouvent.
6. Le client voit-il votre modification ?
   - Non
   - Oui, dans son espace et dans l'application **(bonne réponse)**
   - Seulement par e-mail
   - *Explication donnée après la réponse :* La pré-alerte modifiée apparaît telle quelle chez le client.

### 2.16 Recevoir un colis annoncé par une pré-alerte

| | |
|---|---|
| Code | `prealertes.traiter` (langue : fr) |
| Onglet du tableau de bord | prealertes |
| Permission pour le suivre | `shipments.view` |
| Note de réussite | 80 % |
| Sources | CLAUDE.md (pré-alertes vues par l'équipe, suivi externe) ; outils/supabase-prealertes-equipe.sql ; assets/js/prealertes.js ; assets/js/scanner.js |
| Fichier | `docs/goship-ai/formation/prealertes.traiter.json` |
| Empreinte SHA-256 | `08c3110c9da42292c60996bd73f62e449733cd22e979e88d9d7709f54c844cc9` |

*Ce qu'est une pré-alerte, comment elle devient un colis à la réception, et ce que l'équipe peut modifier ou supprimer.*

#### Leçons

**Une annonce du client.** Une pré-alerte est l'annonce d'un achat par le client : le magasin, le contenu et le numéro de suivi du vendeur. Elle n'est pas un colis : tant que le colis n'est pas reçu, elle reste « en attente ». L'onglet Pré-alertes les montre en lecture.

**De la pré-alerte au colis.** À la réception, scannez le numéro de suivi du vendeur. S'il n'existe pas encore de colis, le poste de scan montre les pré-alertes en attente qui portent ce numéro ; vous choisissez la bonne, et le formulaire du colis s'ouvre rempli. C'est l'enregistrement du colis qui crée le colis et passe la pré-alerte à « reçu ».

**« Livré » n'est pas « reçu ».** Quand le transporteur dit « livré », cela veut dire livré à notre entrepôt selon lui : ce n'est jamais un statut GoShip. Seule la réception enregistrée par l'équipe fait d'un achat un colis reçu.

**Modifier ou supprimer.** Seule une pré-alerte en attente se modifie (permission de modifier les colis). La supprimer demande la permission de supprimer et un motif obligatoire ; une pré-alerte reçue ne se supprime jamais. Le journal garde la trace.

#### Étapes guidées

1. Scannez ou tapez le numéro de suivi du vendeur au poste de scan.  
   *Pourquoi :* Le numéro relie le colis physique à l'annonce du client.
2. Si plusieurs pré-alertes en attente portent ce numéro, choisissez celle du bon client.  
   *Pourquoi :* Le colis et sa facture iront à ce client ; un mauvais choix envoie la facture à quelqu'un d'autre.
3. Vérifiez le formulaire du colis rempli : poids, destination, lieu de réception.  
   *Pourquoi :* La pré-alerte ne connaît ni le poids ni le lieu de réception : c'est vous qui les saisissez.
4. Enregistrez le colis.  
   *Pourquoi :* L'enregistrement crée le colis et passe la pré-alerte à « reçu » dans la même opération.

#### Scénario d'entraînement

**Deux annonces pour un numéro.** Vous scannez un colis Amazon. Le poste montre deux pré-alertes en attente avec ce numéro de suivi, de deux clients différents. Le transporteur indiquait « livré » depuis deux jours. Répondez aux questions.

#### Questions

1. Une pré-alerte en attente, est-ce un colis ?
   - Oui
   - Non : c'est l'annonce d'un achat ; le colis naît à la réception **(bonne réponse)**
   - *Explication donnée après la réponse :* Le colis n'existe qu'une fois enregistré par l'équipe à la réception.
2. Le transporteur dit « livré ». Le colis est-il « reçu » pour GoShip ?
   - Oui, automatiquement
   - Non : seule la réception enregistrée par l'équipe compte **(bonne réponse)**
   - *Explication donnée après la réponse :* Un « livré » du transporteur n'est jamais un statut GoShip.
3. Deux pré-alertes en attente portent le même numéro. Que faire ?
   - Prendre la première de la liste
   - Choisir celle du bon client avant d'enregistrer **(bonne réponse)**
   - *Explication donnée après la réponse :* Le poste montre les pré-alertes ; c'est l'employé qui choisit, et le colis ira à ce client.
4. Peut-on supprimer une pré-alerte déjà reçue ?
   - Oui, avec un motif
   - Non, jamais **(bonne réponse)**
   - *Explication donnée après la réponse :* Seule une pré-alerte non reçue se supprime, avec un motif obligatoire.

### 2.17 Suivre les programmes : anniversaires, bienvenue, parrainage, GOPOINTS

| | |
|---|---|
| Code | `programmes.gerer` (langue : fr) |
| Onglet du tableau de bord | programmes |
| Permission pour le suivre | `programs.view` |
| Note de réussite | 80 % |
| Sources | admin.html (vue « programmes ») ; programmes.js ; supabase-naissance.sql, -fidelite.sql, -anniversaires.sql, -campagnes.sql ; docs/programmes.md |
| Fichier | `docs/goship-ai/formation/programmes.gerer.json` |
| Empreinte SHA-256 | `d5c4cc1483e58700579fa8e8019965dfb757a47caee571576ffba8c0f6bfe93f` |

*Ce que fait chaque programme, pourquoi rien n'est promis avant d'être acquis, comment lire les soldes de points et les avantages, et qui peut régler, publier ou corriger.*

#### Leçons

**Les cinq rubriques.** Anniversaires (avec le droit de voir les anniversaires), Offre de bienvenue, Parrainages, GOPOINTS et Avantages. Lire demande la permission de voir les programmes (administration et gérance) ; régler, publier ou suspendre demande celle de gérer les programmes (administration). Un employé ne voit ni les programmes ni les dates de naissance.

**Rien n'est promis avant d'être acquis.** Chaque programme naît éteint ou en brouillon et ne promet rien au client tant qu'il n'est pas complet et publié. Aucune valeur commerciale n'est écrite dans le code : c'est l'équipe qui règle chaque programme. Un avantage « en attente » est dit en attente ; une opération annulée ou remboursée avant validation annule l'avantage. Ne promettez jamais à un client un avantage que l'écran ne montre pas comme obtenu.

**Les anniversaires.** Un message par client et par année, le jour même (jour de l'entreprise), dans la langue du client, par l'application et, si configurés, le push et l'e-mail ; jamais par WhatsApp. Aucun cadeau n'est promis par le message de base : un avantage d'anniversaire n'est annoncé que s'il est configuré et allumé. Le client peut couper son message dans son compte. Les dates de naissance sont des données protégées : elles ne se donnent à personne.

**Bienvenue et parrainage.** L'offre de bienvenue (GOship APP Welcome) et le parrainage (GOship Refer) sont des campagnes : nom, dates, récompense, opération qualifiante, limites. Une campagne passe de brouillon à publiée, peut être suspendue, reprise ou terminée. Le parrainage écarte les cas douteux (même adresse ou même téléphone que le parrain, plafonds atteints) : ils apparaissent comme cas à examiner, et un parrainage peut être refusé avec un motif.

**GOPOINTS.** Le solde de points est un registre : chaque mouvement (gagné, utilisé, expiré, annulé) est une ligne qui ne se modifie jamais, et un solde n'est jamais négatif. Une erreur se corrige par « Corriger un solde » (permission d'ajuster les points), avec un motif : c'est une ligne de plus, pas une réécriture.

**Les avantages sont appliqués à la main.** Un avantage hors points (crédit d'expédition, réduction sur les frais de service, bonus, avantage sur un prochain colis) est enregistré, pas appliqué : c'est l'équipe qui l'applique à la facture, à la main. La facturation n'est jamais modifiée automatiquement par un programme. La rubrique Avantages montre les avantages en attente, obtenus ou accordés, et les erreurs des programmes : une erreur de programme ne bloque jamais une réception de colis ou un paiement.

#### Étapes guidées

1. Ouvrez « Programmes » et choisissez la rubrique (Anniversaires, Offre de bienvenue, Parrainages, GOPOINTS, Avantages).  
   *Pourquoi :* Chaque rubrique montre l'état du programme et ses chiffres, lus dans la base.
2. Vérifiez l'état d'un programme : éteint, brouillon, publié, suspendu ou terminé.  
   *Pourquoi :* Un programme éteint ou en brouillon ne promet rien au client.
3. Pour un client qui demande ses points, lisez son solde et ses mouvements dans GOPOINTS.  
   *Pourquoi :* Le registre explique chaque point gagné, utilisé ou expiré.
4. Pour un avantage obtenu, appliquez-le vous-même sur la facture du client, selon la consigne de l'administration.  
   *Pourquoi :* Les avantages sont enregistrés mais jamais appliqués automatiquement à la facture.
5. Dans Parrainages, examinez les cas signalés avant de décider.  
   *Pourquoi :* Les cas douteux (même adresse, même téléphone, plafond) ne sont jamais récompensés sans examen.
6. Si la rubrique Avantages montre une erreur de programme, signalez-la à l'administration.  
   *Pourquoi :* L'opération du client a continué ; seule la partie programme est à reprendre.

#### Scénario d'entraînement

**La promesse du comptoir.** Un client affirme qu'on lui a promis une réduction pour son anniversaire, et un autre conteste son solde de GOPOINTS. Un parrainage montre la même adresse que le parrain. Dites ce que vous vérifiez et ce que vous répondez.

#### Questions

1. Peut-on promettre un avantage que l'écran ne montre pas comme obtenu ?
   - Oui, pour faire plaisir
   - Non : rien n'est promis avant d'être acquis **(bonne réponse)**
   - Oui, s'il est en brouillon
   - *Explication donnée après la réponse :* Un avantage en attente est dit en attente ; un programme en brouillon ne promet rien.
2. Un avantage obtenu s'applique-t-il tout seul à la facture ?
   - Oui
   - Non : l'équipe l'applique à la main **(bonne réponse)**
   - Oui, au prochain colis
   - *Explication donnée après la réponse :* Les avantages hors points sont enregistrés ; la facturation n'est jamais modifiée automatiquement.
3. Comment corrige-t-on un solde de points faux ?
   - En modifiant la ligne
   - Par « Corriger un solde », avec un motif : une ligne de plus **(bonne réponse)**
   - En supprimant le client
   - *Explication donnée après la réponse :* Le registre des points est immuable : on ajoute une correction motivée.
4. Le message d'anniversaire part-il par WhatsApp ?
   - Oui
   - Non : application, et push ou e-mail si configurés **(bonne réponse)**
   - Seulement en Haïti
   - *Explication donnée après la réponse :* WhatsApp n'est pas disponible pour les anniversaires.
5. Un employé voit-il les dates de naissance des clients ?
   - Oui
   - Non **(bonne réponse)**
   - Seulement le jour même
   - *Explication donnée après la réponse :* Les dates de naissance sont protégées : un employé n'a pas ce droit.
6. Une erreur de programme peut-elle bloquer la réception d'un colis ?
   - Oui
   - Non : elle est notée et l'opération continue **(bonne réponse)**
   - Seulement le dimanche
   - *Explication donnée après la réponse :* Une erreur de programme ne bloque jamais un colis ni un paiement ; elle est visible dans Avantages.

### 2.18 Afficher, imprimer et enregistrer un rapport

| | |
|---|---|
| Code | `rapports.produire` (langue : fr) |
| Onglet du tableau de bord | rapports |
| Permission pour le suivre | `reports.view` |
| Note de réussite | 80 % |
| Sources | admin.html (vue « rapports », fenêtres rapport et supprimer-rapport) ; admin.js ; impression.js ; supabase-rapports.sql ; supabase-corrections.sql (historique_modifications) |
| Fichier | `docs/goship-ai/formation/rapports.produire.json` |
| Empreinte SHA-256 | `45b1d502539b33673b760577bc6cdd641a4746cd53424ff231d48bd455cabc42` |

*La période, les filtres, le type de rapport, l'impression et le PDF, les rapports enregistrés (leur définition, pas leurs chiffres) et l'historique des modifications.*

#### Leçons

**Un rapport, c'est une question à la base.** Choisissez une période, deux filtres et un type ; la base compte tout et rend les lignes page par page. Rien n'est calculé par la page. Le rapport se relit à chaque ouverture : ses chiffres sont ceux de la base au moment où vous l'ouvrez.

**Période, filtres et type.** Période : aujourd'hui, journalier, hebdomadaire (du lundi au dimanche), mensuel, trimestriel, annuel ou personnalisée, en jours de Santo Domingo. Filtres : statut du colis (en attente — reçu ou emballé —, en transit, disponible, livré, action requise) et paiement / facture (payé, impayé, annulé, supprimé). Type : rapport complet, colis, factures, paiements, clients, événements ou activité du système. Puis « Afficher ».

**Imprimer et PDF.** Le résultat montre ses chiffres clés et ses sections. Choisissez la page (A4 automatique, portrait ou paysage), puis « Imprimer » ou « PDF ». Le papier porte un pied de page et la numérotation « Page 2 / 5 ». Le PDF est celui de la fenêtre d'impression du navigateur ou de l'application de bureau. « Détails » montre les lignes ; « Fermer » revient au formulaire.

**Créer et enregistrer un rapport.** « Créer un rapport » (permission de créer des rapports : administration et gérance) ouvre une fenêtre : nom, type, période, dates, filtres et données à inclure (colis, factures, paiements, activités, clients, événements des colis, statistiques financières), puis « Générer le rapport ». « Enregistrer ce rapport » garde sa définition, pas ses chiffres : il se relira avec ses dates à chaque ouverture. Modifier un rapport enregistré et le supprimer sont réservés à l'administration ; supprimer un rapport n'efface que lui, jamais les colis, factures ou paiements.

**Factures et colis supprimés.** Le filtre « supprimé » lit les factures et colis supprimés dans le journal d'audit. Ils ne sont jamais comptés dans le facturé.

**L'historique des modifications.** Réservé à l'administration : chaque modification d'un colis ou d'une facture, avec qui, quand, l'ancienne et la nouvelle valeur, et le motif. On filtre par numéro de colis ou de facture, par dates, par objet (colis, factures) et par administrateur. Ce journal ne se modifie ni ne s'efface, et il n'est jamais montré au client.

#### Étapes guidées

1. Ouvrez l'onglet « Rapport ».  
   *Pourquoi :* Le formulaire du haut définit la question posée à la base.
2. Choisissez la période ; pour « Période personnalisée », remplissez les deux dates.  
   *Pourquoi :* La ligne sous le formulaire rappelle les dates exactes retenues : vérifiez-la.
3. Choisissez le statut du colis, le paiement / facture et le type de rapport.  
   *Pourquoi :* Les filtres réduisent les lignes ; « Tous » garde tout.
4. Cliquez sur « Afficher » et lisez les chiffres clés.  
   *Pourquoi :* Ils viennent de la base, avec les mêmes définitions que les Analytics.
5. Choisissez l'orientation de la page, puis « Imprimer » ou « PDF ».  
   *Pourquoi :* Le paysage convient aux tableaux larges ; le papier est numéroté.
6. Pour le refaire chaque mois, cliquez sur « Enregistrer ce rapport » (ou « Créer un rapport » pour le définir).  
   *Pourquoi :* Seule la définition est gardée : à chaque ouverture, les chiffres sont relus pour ses dates.
7. Pour savoir qui a changé un colis ou une facture, utilisez « Historique des modifications » (administration).  
   *Pourquoi :* Il donne l'avant, l'après et le motif de chaque modification.

#### Scénario d'entraînement

**Le rapport mensuel.** Le gérant veut un rapport des factures impayées de novembre à imprimer en paysage, et le retrouver chaque mois sans tout refaire. L'administrateur veut savoir qui a modifié le poids d'un colis. Dites comment faire.

#### Questions

1. Un rapport enregistré garde quoi ?
   - Ses chiffres du jour de l'enregistrement
   - Sa définition : il se relit à chaque ouverture **(bonne réponse)**
   - Une copie PDF
   - *Explication donnée après la réponse :* Seule la définition est gardée ; les chiffres sont relus dans la base, pour ses dates.
2. Supprimer un rapport enregistré efface quoi ?
   - Les factures du rapport
   - Le rapport seulement **(bonne réponse)**
   - Les colis et les factures
   - *Explication donnée après la réponse :* Les données originales des colis, factures et paiements ne sont jamais supprimées.
3. Qui voit l'historique des modifications ?
   - Tout le monde
   - L'administration seulement, jamais le client **(bonne réponse)**
   - Le client concerné
   - *Explication donnée après la réponse :* Il est réservé à la permission de lire le journal d'audit, administrateurs seulement.
4. Une période hebdomadaire va de quel jour à quel jour ?
   - Du dimanche au samedi
   - Du lundi au dimanche **(bonne réponse)**
   - Des 7 derniers jours
   - *Explication donnée après la réponse :* La semaine du rapport va du lundi au dimanche, en jours de Santo Domingo.
5. Les factures supprimées sont-elles comptées dans le facturé ?
   - Oui
   - Non, jamais **(bonne réponse)**
   - Seulement si elles étaient payées
   - *Explication donnée après la réponse :* Elles sont lues dans le journal d'audit, jamais comptées dans le facturé.
6. Qui peut créer un rapport ?
   - Tout employé
   - L'administration et la gérance **(bonne réponse)**
   - Le client
   - *Explication donnée après la réponse :* Créer demande la permission de créer des rapports ; modifier et supprimer, l'administration.

### 2.19 Travailler au poste de scan

| | |
|---|---|
| Code | `scanner.poste` (langue : fr) |
| Onglet du tableau de bord | scanner |
| Permission pour le suivre | `shipments.scan` |
| Note de réussite | 80 % |
| Sources | admin.html (vue « scanner ») ; scanner.js ; scan-parser.js ; supabase-scanner.sql (scanner_colis, scanner_operation) ; api.js (OPERATIONS_SCANNER) |
| Fichier | `docs/goship-ai/formation/scanner.poste.json` |
| Empreinte SHA-256 | `1b558ed8bf8ab0bef07856971d71c5bfd70733961b78138ffe98439017edcc0b` |

*Le lecteur, le lieu du poste, le mode « consulter » et les modes rapides, ce que veut dire chaque message, les opérations internes et ce qui se passe après une coupure de réseau.*

#### Leçons

**Ce que lit le poste.** Le poste lit trois sortes de codes : le code-barres de l'étiquette GoShip (le numéro du colis), le QR code de l'étiquette (le lien de suivi) et le numéro de suivi du vendeur imprimé sur le carton. Un scanner USB ou Bluetooth en mode clavier n'a rien à installer : scannez un code pour le vérifier. On peut aussi taper le numéro dans le champ et cliquer sur « Rechercher » : c'est le même chemin. Un code illisible est refusé tout de suite (« CODE INVALIDE ») sans rien demander à la base.

**Le lieu de ce poste et le son.** « Lieu de ce poste » est l'agence où vous scannez, par exemple Miami (Medley), FL. Il est obligatoire pour l'opération « Disponible » (le client lit où retirer son colis). La case « Son » donne un bip différent pour un succès, une information et une erreur. Ces réglages restent sur cet ordinateur ; Réglages > Poste de scan les montre et « Ouvrir le poste de scan » y mène.

**Le mode « Consulter ».** Par défaut, chaque scan affiche le colis (statut, client, historique) et les opérations que la base permet pour lui. Vous choisissez l'opération, puis « Confirmer ». C'est le mode à utiliser pour un colis isolé, pour « Action requise » (une raison à donner) et pour « Action résolue » (une décision).

**Les modes rapides.** « Rapide : … à chaque scan » enregistre la même opération pour chaque colis scanné, sans confirmation : par exemple tous les colis chargés dans un conteneur. La base refuse ce qui ne suit pas le parcours, colis par colis. Les modes rapides n'existent pas pour « Action requise » et « Action résolue ». Revenez au mode « Consulter » dès que le lot est fini, pour ne pas enregistrer par erreur le colis suivant.

**Les opérations.** Opérations publiques (vues par le client) : Emballé, Expédié (embarqué), Arrivé au centre de distribution, Transféré à la succursale, Disponible, Livré, Action requise, Action résolue. Opérations internes (jamais montrées au client), seulement tant que le colis est reçu ou emballé à l'entrepôt : Inspecté, Consolidé, Chargé. Chaque opération réussie est écrite par la base dans l'historique du colis ; une simple consultation n'écrit rien.

**Lire le message du poste.** COLIS TROUVÉ : choisissez l'opération. COLIS DÉJÀ LIVRÉ ou ACTION REQUISE : regardez la fiche avant d'agir. COLIS INTROUVABLE : aucun colis ne porte ce code. PAS ENCORE DE COLIS : PRÉ-ALERTE TROUVÉE : un client a annoncé cet achat, vous pouvez enregistrer le colis depuis sa pré-alerte. PLUSIEURS PRÉ-ALERTES : choisissez le bon client. ACTION NON AUTORISÉE : votre rôle n'a pas ce droit. DÉJÀ FAIT : l'opération était déjà enregistrée, rien de neuf n'est écrit. « Derniers scans » garde la liste de vos scans.

**Après une coupure de réseau.** Chaque opération envoyée porte une clé unique. Si la connexion coupe pendant l'envoi, renvoyez l'opération : la base reconnaît la clé et rend le résultat déjà enregistré, sans jamais écrire l'événement deux fois. Ne rescannez pas en changeant d'opération tant que vous ne savez pas si la première est passée : lisez la fiche du colis. Un scan échoué n'est jamais enregistré, donc jamais compté dans les chiffres du poste.

#### Étapes guidées

1. Ouvrez l'onglet « Scanner ».  
   *Pourquoi :* Le curseur se place tout seul dans le champ du scanner : vous pouvez scanner tout de suite.
2. Remplissez « Lieu de ce poste » avec votre agence.  
   *Pourquoi :* Il est obligatoire pour « Disponible » et indique au client où retirer son colis.
3. Laissez le mode « Consulter » pour un colis isolé.  
   *Pourquoi :* Vous voyez le colis et les opérations permises avant de confirmer : aucune erreur de lot possible.
4. Scannez l'étiquette (code-barres ou QR) ou le numéro de suivi du carton.  
   *Pourquoi :* Le poste reconnaît le code et demande la fiche à la base.
5. Lisez le titre du message (COLIS TROUVÉ, DÉJÀ LIVRÉ, INTROUVABLE…).  
   *Pourquoi :* Il dit tout de suite s'il faut agir, vérifier ou enregistrer d'abord le colis.
6. Choisissez l'opération proposée, puis cliquez sur « Confirmer ».  
   *Pourquoi :* La base n'écrit l'événement qu'après sa propre vérification ; le succès s'affiche seulement si elle l'a confirmé.
7. Pour un lot identique, choisissez le mode « Rapide » correspondant et scannez chaque colis.  
   *Pourquoi :* Chaque colis est enregistré sans confirmation ; la base refuse ceux qui ne suivent pas le parcours.
8. Le lot terminé, remettez le mode sur « Consulter ».  
   *Pourquoi :* Sinon, le prochain colis scanné recevrait la même opération sans que vous l'ayez voulu.
9. Si une pré-alerte est trouvée, choisissez-la pour ouvrir le formulaire du colis déjà rempli.  
   *Pourquoi :* La pré-alerte passe à « Reçue » quand le colis est enregistré : le client est prévenu.

#### Scénario d'entraînement

**Le chargement du conteneur.** Vous devez marquer 40 colis comme chargés, puis un colis scanné affiche « PAS ENCORE DE COLIS : PRÉ-ALERTE TROUVÉE ». Pendant le lot, le réseau coupe au moment d'un envoi. Décrivez ce que vous faites à chaque étape.

#### Questions

1. À quoi sert un mode « Rapide » ?
   - À sauter les contrôles de la base
   - À enregistrer la même opération pour chaque colis scanné, sans confirmation **(bonne réponse)**
   - À scanner plus vite les codes illisibles
   - *Explication donnée après la réponse :* La base contrôle toujours chaque colis ; le mode rapide évite seulement la confirmation.
2. Peut-on enregistrer « Action requise » en mode rapide ?
   - Oui
   - Non : elle se fait colis par colis, en mode « Consulter » **(bonne réponse)**
   - Seulement à Miami
   - *Explication donnée après la réponse :* Action requise demande une raison, Action résolue une décision : pas de mode rapide pour elles.
3. Quelle opération exige le lieu du poste ?
   - Emballé
   - Disponible **(bonne réponse)**
   - Inspecté
   - *Explication donnée après la réponse :* « Disponible » dit au client où retirer son colis : sans lieu, le poste refuse.
4. Le client voit-il l'opération « Consolidé » ?
   - Oui
   - Non : c'est une opération interne **(bonne réponse)**
   - Seulement par e-mail
   - *Explication donnée après la réponse :* Inspecté, Consolidé et Chargé sont internes, possibles tant que le colis est reçu ou emballé.
5. Le réseau coupe pendant l'envoi. Renvoyer l'opération crée-t-il un doublon ?
   - Oui, toujours
   - Non : la même clé rend le résultat déjà enregistré **(bonne réponse)**
   - Seulement en mode rapide
   - *Explication donnée après la réponse :* Chaque opération porte une clé unique ; rejouée, elle ne s'écrit qu'une fois.
6. Le poste affiche « DÉJÀ FAIT ». Qu'est-ce que cela veut dire ?
   - Une erreur grave
   - L'opération était déjà enregistrée : rien de neuf n'est écrit **(bonne réponse)**
   - Le colis est supprimé
   - *Explication donnée après la réponse :* La base ne réécrit pas une opération déjà faite ; aucune action n'est nécessaire.
7. Un suivi de vendeur sans colis affiche « PRÉ-ALERTE TROUVÉE ». Que faire ?
   - Ignorer le carton
   - Choisir la pré-alerte pour ouvrir le formulaire du colis rempli **(bonne réponse)**
   - Créer un client
   - *Explication donnée après la réponse :* Le client a annoncé cet achat ; le colis s'enregistre depuis sa pré-alerte.
8. Un scan échoué compte-t-il dans les chiffres du poste ?
   - Oui
   - Non : il n'est pas enregistré, donc pas compté **(bonne réponse)**
   - Oui, comme opération
   - *Explication donnée après la réponse :* Seule une opération écrite par la base compte ; un échec ou une consultation n'écrivent rien.

### 2.20 Suivre les achats chez les transporteurs

| | |
|---|---|
| Code | `suivi.transporteurs` (langue : fr) |
| Onglet du tableau de bord | suivi |
| Permission pour le suivre | `tracking.view` |
| Note de réussite | 80 % |
| Sources | admin.html (vue « suivi », fenêtre suivi-pilote) ; supervision.js ; supabase-supervision-suivi.sql ; CLAUDE.md (Le suivi externe, phases 1 à 6) |
| Fichier | `docs/goship-ai/formation/suivi.transporteurs.json` |
| Empreinte SHA-256 | `1c52f3bdedd6590ed57758cd575e9b0f0d23fe62d465449a110a0b1ac46fbcae` |

*La santé du suivi, la liste « À surveiller » et ses raisons, tous les suivis et la fiche d'un suivi : ce que disent les transporteurs, sans jamais changer un statut GoShip.*

#### Leçons

**Ce que fait cet onglet.** Quand un client annonce un achat, son numéro de suivi peut être suivi chez le transporteur (UPS, Amazon…) par un fournisseur de suivi. Cet onglet montre ce que disent ces transporteurs. Il ne change jamais le statut d'un colis GoShip et ne rapproche rien tout seul : c'est l'équipe qui retrouve le colis et l'enregistre.

**« Livré » n'est jamais « reçu ».** Quand le transporteur dit « Livré », cela veut dire qu'il a déposé le paquet à notre entrepôt de Miami, pas que nous l'avons reçu et enregistré. Le colis n'est « Reçu » chez GoShip que lorsqu'un membre de l'équipe l'a enregistré. Ne dites jamais à un client que son colis est reçu parce que le transporteur l'a livré : vérifiez à l'entrepôt.

**La liste « À surveiller ».** Elle montre les achats en attente qui demandent une action, avec une seule raison par achat : « Livré, pas reçu » (livré par le transporteur depuis plus de trois jours, sans réception chez nous), « Reçu chez un autre client » (que celui de la pré-alerte), « Incident » chez le transporteur, « Numéro refusé », ou « Sans nouvelles » depuis 30 jours. Pour chacun : retrouvez le colis à l'entrepôt, puis enregistrez-le depuis sa pré-alerte, ou contactez le client si le numéro est faux.

**Tous les suivis et la fiche.** « Tous les suivis » se filtre par recherche (numéro, magasin, client), par suivi (en cours, terminés), par statut chez le transporteur (pas encore de nouvelles, annoncé, en route, en cours de livraison, livré, incident, tentative échouée, retourné) et par état (en attente, suivi, arrêté, en erreur), 50 lignes par page. Un clic ouvre la fiche : les événements du transporteur, les appels faits pour ce numéro, les achats et les colis liés. Les noms des clients ne s'affichent qu'avec le droit de voir les clients.

**Le pilotage, réservé à l'administration.** La « Santé du suivi » dit si le service fonctionne (quota, arrêt, retard, erreurs). Seule l'administration voit les boutons « Arrêter le suivi », « Reprendre le suivi », « Plafond mensuel » (combien de pré-alertes suivies par mois, au plus) et « Suivre un numéro » (avec le quota restant). Chaque geste demande un motif d'au moins 5 caractères, gardé au journal.

#### Étapes guidées

1. Ouvrez l'onglet « Suivi transporteurs ».  
   *Pourquoi :* La santé du suivi en haut dit tout de suite si le service fonctionne.
2. Lisez la liste « À surveiller » et sa raison sur chaque ligne.  
   *Pourquoi :* Ce sont les achats où une action de l'équipe est attendue.
3. Pour « Livré, pas reçu », cherchez le carton à l'entrepôt avec le numéro de suivi.  
   *Pourquoi :* Le paquet est probablement chez nous mais pas encore enregistré.
4. Trouvé, enregistrez le colis depuis sa pré-alerte (onglet Pré-alertes ou poste de scan).  
   *Pourquoi :* C'est l'enregistrement qui fait passer la pré-alerte à « Reçue » et prévient le client.
5. Pour « Numéro refusé » ou « Sans nouvelles », contactez le client pour vérifier son numéro.  
   *Pourquoi :* Un numéro mal tapé ne sera jamais suivi ; la pré-alerte peut être corrigée.
6. Pour un détail, cliquez sur la ligne et lisez la fiche du suivi.  
   *Pourquoi :* Elle montre chaque événement du transporteur et le colis éventuellement lié.

#### Scénario d'entraînement

**Le client inquiet.** Un client appelle : l'application dit « Livré par le transporteur » depuis quatre jours et il veut savoir pourquoi son colis n'est pas marqué reçu. Que lui répondez-vous, et que faites-vous dans le tableau de bord ?

#### Questions

1. Le transporteur dit « Livré ». Le colis est-il « Reçu » chez GoShip ?
   - Oui, automatiquement
   - Non : il n'est reçu que lorsque l'équipe l'a enregistré **(bonne réponse)**
   - Oui, après 24 heures
   - *Explication donnée après la réponse :* Un « livré » du transporteur n'est jamais un statut GoShip ; rien n'est rapproché tout seul.
2. Cet onglet peut-il changer le statut d'un colis ?
   - Oui
   - Non, jamais **(bonne réponse)**
   - Seulement l'administration
   - *Explication donnée après la réponse :* Le suivi des transporteurs ne touche aucun statut de colis ni son historique.
3. Que veut dire la raison « Livré, pas reçu » ?
   - Le colis est perdu
   - Le transporteur l'a déposé mais personne ne l'a encore enregistré chez nous **(bonne réponse)**
   - Le client l'a récupéré
   - *Explication donnée après la réponse :* Le paquet est probablement à l'entrepôt : il faut le retrouver et l'enregistrer depuis sa pré-alerte.
4. Qui peut arrêter ou reprendre le suivi ?
   - Tout employé
   - L'administration seulement, avec un motif **(bonne réponse)**
   - Le client
   - *Explication donnée après la réponse :* Le pilotage demande la permission de gérer le suivi et un motif d'au moins 5 caractères.
5. Raison « Reçu chez un autre client » : que faire ?
   - Rien
   - Vérifier à qui appartient vraiment le colis avant toute correction **(bonne réponse)**
   - Supprimer la pré-alerte
   - *Explication donnée après la réponse :* Rien n'est corrigé tout seul : l'équipe vérifie le bon client, puis corrige par les chemins habituels.

### 2.21 Se repérer dans le tableau de bord

| | |
|---|---|
| Code | `tableau.prise_en_main` (langue : fr) |
| Onglet du tableau de bord | apercu |
| Permission pour le suivre | `shipments.view` |
| Note de réussite | 80 % |
| Sources | admin.html (menu, barre du haut, réglages, fenêtres) ; admin.js, tableau-langue.js, inactivite.js, assistant.js ; CLAUDE.md (Le tableau de bord ; Rôles et permissions) |
| Fichier | `docs/goship-ai/formation/tableau.prise_en_main.json` |
| Empreinte SHA-256 | `f4148e5a4784b6e07a6cd8a77278d50333a6cfbb0792ea76b6b26e621eec0196` |

*Le menu, la barre du haut, la recherche rapide, les alertes, la langue, les réglages, la double authentification, l'assistant et les règles de sécurité qui valent pour tous les onglets.*

#### Leçons

**Le menu de gauche.** Le menu est rangé en trois groupes. Opérations : Vue générale, Colis, Scanner, Pré-alertes, Suivi transporteurs, Clients. Finance : Factures, Comptabilité, Encaissements. Gestion : Analytics, Rapport, Programmes, Équipe, Fiches de l'assistant. Vous ne voyez que les onglets que votre rôle peut ouvrir ; un groupe vide disparaît. Le chiffre à droite d'un onglet (Colis, Pré-alertes, Clients, Factures) est un compte lu dans la base. Le bouton en haut du menu le replie pour ne garder que les icônes. En bas : « Voir le site » et « Déconnexion ».

**La barre du haut.** Elle montre le titre de l'onglet ouvert, la date et l'heure de votre appareil, la recherche rapide, le bouton « Enregistrer un colis » (si votre rôle peut créer des colis), le bouton de l'assistant, le choix de la langue (FR, EN, ES, HT), la cloche des alertes, le menu d'affichage et votre compte (e-mail et rôle). La recherche rapide accepte un numéro de colis, de facture, un numéro de suivi, un code-barres, un nom ou un téléphone : elle cherche partout où votre rôle a le droit de lire.

**Un bouton masqué n'est pas la protection.** Chaque compte a un seul rôle (employé, gérant, administrateur), et chaque rôle une liste de permissions. La base de données vérifie la permission à chaque action, quelle que soit la page : un bouton caché n'est qu'un confort d'affichage. Si la base refuse, le message « non autorisé » s'affiche : ce n'est pas une panne, c'est que votre rôle n'a pas ce droit. Demandez alors à un gérant ou à l'administrateur, ne cherchez pas un autre chemin.

**Les fenêtres et la saisie.** Une fenêtre (enregistrer un colis, une facture, un paiement…) ne se ferme jamais toute seule par un clic à côté. Si vous avez commencé à saisir, Échap, la croix ou « Annuler » demandent « Fermer sans enregistrer ? » : choisissez « Continuer la saisie » pour ne rien perdre. Après un enregistrement réussi, la fenêtre se ferme d'elle-même. Si le bandeau « Connexion perdue » apparaît, rien n'est enregistré tant que la connexion n'est pas revenue : attendez, puis recommencez.

**Déconnexion après inactivité.** Sans activité pendant le délai réglé par l'administration, le tableau de bord vous déconnecte. Une minute avant, la fenêtre « Toujours là ? » propose « Rester connecté ». L'heure du dernier geste est partagée entre vos onglets, et un ordinateur sorti de veille après le délai se déconnecte aussitôt. Ne laissez jamais un poste ouvert sans surveillance : quelqu'un d'autre agirait en votre nom.

**La double authentification.** Elle ajoute au mot de passe un code à 6 chiffres affiché par une application de votre téléphone (Google Authenticator, Microsoft Authenticator…). Le bandeau « Protégez votre compte » ou Réglages > Mon compte > « Inscrire un appareil » ouvre la fenêtre : installez l'application, scannez le QR code (ou tapez la clé affichée), puis tapez le code à 6 chiffres et cliquez sur « Activer ». Ensuite, chaque connexion demande le code. L'administration peut la rendre obligatoire pour toute l'équipe.

**La langue et les réglages.** Le tableau de bord s'écrit en français ; le choix FR, EN, ES ou HT traduit ce qui est à l'écran. Les noms, notes et adresses restent tels qu'ils ont été saisis, et les factures et étiquettes imprimées gardent la langue du client. Réglages a quatre rubriques : Affichage (apparence claire, sombre ou système, animations, période de la vue générale à l'ouverture, lignes par page, seuil « sans mouvement », menu réduit, secondes dans l'horloge), Mon compte (rôle, permissions, double authentification), Poste de scan et Système. Ces préférences restent sur cet appareil seulement.

**L'assistant de l'équipe.** Le bouton de l'assistant ouvre un panneau à quatre façons d'aider, sur l'onglet que vous regardez : Demander (une question), Apprendre (les leçons d'un module), Guider (les étapes à suivre, une à une) et S'entraîner (un questionnaire corrigé par la base). Il ne sert que des modules approuvés par l'administration, et seulement ceux que votre rôle concerne. L'assistant explique ; il ne fait jamais une opération à votre place.

#### Étapes guidées

1. Connectez-vous avec votre propre compte, jamais celui d'un collègue.  
   *Pourquoi :* Chaque opération est notée au journal avec le nom de la personne connectée : un compte partagé rend le journal faux.
2. Si le bandeau « Protégez votre compte » apparaît, cliquez sur « Activer » et inscrivez votre téléphone.  
   *Pourquoi :* Le code à 6 chiffres empêche qu'un mot de passe volé suffise à entrer dans le tableau de bord.
3. Repérez dans le menu les onglets que votre rôle vous ouvre.  
   *Pourquoi :* Vous ne voyez que ce que vous pouvez utiliser : inutile de chercher un onglet absent, la base le refuserait.
4. Pour retrouver quelque chose vite, tapez un numéro, un nom ou un téléphone dans la recherche rapide, puis « Chercher ».  
   *Pourquoi :* Elle cherche dans les colis, les factures et les clients que votre rôle peut lire, sans changer d'onglet.
5. Ouvrez la cloche pour lire les alertes (action requise, facture en retard…).  
   *Pourquoi :* Ce sont les points qui attendent une décision de l'équipe : les lire chaque jour évite les oublis.
6. Cliquez sur une ligne de n'importe quel tableau pour ouvrir sa fiche.  
   *Pourquoi :* La fiche réunit tout ce que la base sait de la ligne, et les boutons d'action que votre rôle permet.
7. Ouvrez Réglages et choisissez l'apparence, la période d'ouverture et le nombre de lignes par page.  
   *Pourquoi :* Ces préférences ne touchent aucune donnée et restent sur votre appareil : chacun règle le sien.
8. Avant de quitter votre poste, cliquez sur « Déconnexion ».  
   *Pourquoi :* Un poste resté ouvert permet à n'importe qui d'agir en votre nom ; la déconnexion automatique n'est qu'un filet.

#### Scénario d'entraînement

**Premier jour au comptoir.** Un nouvel employé ne trouve pas l'onglet « Comptabilité » dans son menu. Il voudrait utiliser le compte d'un collègue gérant pour regarder un chiffre, et il a laissé son poste ouvert pendant la pause. Expliquez-lui ce qu'il doit faire.

#### Questions

1. Un bouton absent de votre écran : la base laisserait-elle faire l'opération par un autre chemin ?
   - Oui, le bouton caché est la seule barrière
   - Non : la base vérifie la permission à chaque action **(bonne réponse)**
   - Oui, si l'on passe par la recherche rapide
   - *Explication donnée après la réponse :* Le masquage n'est qu'un confort ; la base refuse d'elle-même ce que votre rôle ne permet pas.
2. Peut-on utiliser le compte d'un collègue pour aller plus vite ?
   - Oui, si le collègue est d'accord
   - Non : chaque opération est notée au nom de la personne connectée **(bonne réponse)**
   - Oui, pour une simple lecture
   - *Explication donnée après la réponse :* Le journal d'audit nomme l'auteur de chaque geste : un compte partagé le rend faux et engage le collègue.
3. Vous avez commencé à remplir une fenêtre et appuyez sur Échap. Que se passe-t-il ?
   - La fenêtre se ferme et la saisie est perdue sans question
   - La question « Fermer sans enregistrer ? » s'affiche **(bonne réponse)**
   - La saisie est enregistrée automatiquement
   - *Explication donnée après la réponse :* Une saisie commencée est protégée : vous choisissez « Continuer la saisie » ou « Fermer sans enregistrer ».
4. Le bandeau « Connexion perdue » est affiché. Votre opération est-elle enregistrée ?
   - Oui, elle part dès le retour de la connexion
   - Non : rien n'est enregistré tant que la connexion n'est pas revenue **(bonne réponse)**
   - Oui, dans le navigateur
   - *Explication donnée après la réponse :* Le bandeau le dit : aucune opération n'est enregistrée hors ligne. Recommencez une fois la connexion revenue.
5. Vous passez le tableau de bord en anglais. Dans quelle langue s'imprime la facture du client ?
   - En anglais
   - Dans la langue du client **(bonne réponse)**
   - Toujours en français
   - *Explication donnée après la réponse :* La langue choisie ne change que l'écran ; factures et étiquettes gardent la langue du client.
6. Où sont gardées vos préférences d'affichage (apparence, lignes par page) ?
   - Dans la base, pour toute l'équipe
   - Sur cet appareil seulement **(bonne réponse)**
   - Dans votre fiche client
   - *Explication donnée après la réponse :* Ce sont des préférences d'affichage, gardées sur l'appareil : chaque membre de l'équipe règle le sien.
7. L'assistant de l'équipe peut-il enregistrer une opération à votre place ?
   - Oui, s'il comprend la demande
   - Non : il explique et guide, il ne fait aucune opération **(bonne réponse)**
   - Oui, pour les colis seulement
   - *Explication donnée après la réponse :* L'assistant n'explique et n'exécute rien d'autre que ses leçons, ses étapes et ses questionnaires.
8. À quoi sert la double authentification ?
   - À remplacer le mot de passe
   - À exiger, en plus du mot de passe, un code à 6 chiffres de votre téléphone **(bonne réponse)**
   - À accélérer la connexion
   - *Explication donnée après la réponse :* Avec elle, un mot de passe volé ne suffit plus pour entrer dans le tableau de bord.
