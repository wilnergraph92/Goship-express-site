---
id: interne.app_intelligence.onglet
categorie: tableau_de_bord
module: app-intelligence
audience: interne
permission_requise: settings.manage
sensibilite: guide
langue: fr
titre: L'onglet App Intelligence : à quoi il sert, qui le voit, ses rubriques et ses chiffres
source: fichier_code:assets/js/app-intelligence.js
decision_requise: non
dependances:
  - onglet: app-intelligence
  - fichier: assets/js/app-intelligence.js
  - fonction: public.ai_est_proprietaire
---
À quoi il sert : voir l'application mobile et le site du point de vue des affaires : inscriptions,
commandes, pré-alertes, activité des clients dans l'application, installations et rapports des stores
(Google Play, App Store). Chaque chiffre dit sa source, sa mise à jour et sa fiabilité.

Qui le voit : seulement le propriétaire. L'onglet n'apparaît dans le menu que si la base confirme que le
compte est un titulaire (deux titulaires au plus, inscrits par la base et journalisés). Aucune
permission de rôle ne l'ouvre, même administrateur. La session doit être la même que pour le reste du
tableau de bord : le code de double authentification si le titulaire a inscrit un appareil ou si elle
est obligatoire. Cacher l'onglet n'est qu'un confort : la base refuse chaque lecture à qui n'est pas
titulaire. En mode démonstration, l'onglet n'a pas de données (aucun chiffre inventé).

Les filtres : Plateforme (Consolidé, Android, iOS, Web, Inconnue) et Période (7 derniers jours,
30 derniers jours, 3 derniers mois, 12 derniers mois), puis « Actualiser ». Les chiffres se relisent
toutes les 60 secondes tant que l'onglet est ouvert et la page visible.

Les rubriques :
- Vue d'ensemble : inscriptions, commandes, pré-alertes, clients actifs dans l'application sur
  30 jours, courbe des inscriptions et commandes par jour, conversion inscription → commande (clients
  inscrits sur la période qui ont au moins une commande), clients actifs par jour, calendrier des
  commandes, premières ouvertures de l'application, clients actifs et inactifs, funnel, alertes.
- Installations : premières ouvertures de l'application vues par GoShip (ce ne sont pas les
  installations des stores) et téléphones connus.
- Activité : actifs le dernier jour, sur 7 jours et sur 30 jours, installations ouvertes, sessions,
  clients actifs, inactifs (déjà vus, sans activité depuis 30 jours) et jamais vus dans l'application,
  ouvertures par jour, rétention par mois de première ouverture (revenus le lendemain, à 7 jours, à
  30 jours).
- Stores : les rapports importés de la Google Play Console et d'App Store Connect, avec leur nom de
  métrique d'origine, le dernier jour couvert et l'état de la synchronisation. Tant que les stores ne
  sont pas branchés, la rubrique le dit.
- Inscriptions : inscriptions par jour, par plateforme d'inscription, clients inscrits (cumul), profils
  incomplets (nom, téléphone, pays ou ville manquant : pas de pré-alerte possible), comptes supprimés.
- Commandes : une commande est un colis rattaché à un client, compté au jour de sa réception ; premières
  commandes, clients ayant commandé, clients récurrents (deux commandes ou plus), clients sans commande,
  délai médian avant la première commande.
- Pré-alertes : pré-alertes par jour, clients avec une pré-alerte, pré-alertes devenues des colis,
  créées dans l'application puis supprimées.
- Funnel : première ouverture, début d'inscription, inscription, première pré-alerte, première commande,
  étape par étape.
- Santé : synchronisation des stores, événements ignorés sur 7 jours et leur raison (gestes de l'équipe,
  plafonds atteints, heure de l'appareil invraisemblable…), volumes gardés, dernier événement reçu,
  dernière agrégation, règles des alertes.

Les règles de lecture : une donnée que le système ne suit pas dit « Non suivi » et sa raison, jamais
zéro ; un taux calculé sur moins de 5 comptes est masqué ; une variation contre zéro s'écrit « — »,
jamais l'infini ; la fiabilité est « Temps réel », « Toutes les 15 minutes », « En constitution »
(moins de 30 jours de données) ou « Indisponible » ; une métrique d'un store garde son nom d'origine.
Aucune donnée personnelle n'est montrée.

Les alertes : les règles (baisse des comptes actifs, des inscriptions, des commandes, de la conversion ;
rapports des stores en retard ; événements ignorés) naissent éteintes et sans seuil : elles attendent une
décision du propriétaire, et leurs seuils ne se changent pas depuis cet onglet. Le seul geste d'écriture
de l'onglet est « Marquer comme vues ».

D'où viennent les données : la base GoShip (inscriptions, colis, pré-alertes, en temps réel), les
événements envoyés par l'application et l'espace client du site (seulement si la mesure est allumée ;
le client peut l'éteindre dans son compte et « Ne pas me suivre » est respecté ; les gestes de l'équipe
ne sont jamais mesurés), et les rapports des stores importés par une tâche planifiée que le propriétaire
allume. Quand un client supprime son compte, ses traces d'usage sont effacées.

Les liens : les commandes et pré-alertes sont celles des onglets Colis et Pré-alertes ; les inscriptions
sont les clients de l'onglet Clients ; App Intelligence ne change rien dans ces onglets, il les lit.

Questions types :
- Comment fonctionne l'onglet App Intelligence ?
- À quoi sert App Intelligence ?
- Qui peut voir App Intelligence ?
- Pourquoi je ne vois pas l'onglet App Intelligence ?
- Quelles sont les rubriques d'App Intelligence ?
- C'est quoi le funnel ?
- C'est quoi la rétention ?
- Que veut dire Non suivi dans App Intelligence ?
- Pourquoi un taux est masqué ?
- D'où viennent les chiffres des stores ?
- Que compte une commande dans App Intelligence ?
- Comment fonctionnent les alertes d'App Intelligence ?
- L'équipe est-elle mesurée dans l'application ?
