---
id: interne.systeme.schema
categorie: tableau_de_bord
module: systeme
audience: interne
permission_requise: shipments.view
sensibilite: guide
langue: fr
titre: Le schéma du système GoShip Express et toutes ses connexions
source: documentation:CLAUDE.md
decision_requise: non
dependances:
  - fichier: assets/js/api.js
  - fichier: admin.html
  - fichier: outils/migrations.txt
---
Le système GoShip Express est fait de plusieurs pièces qui parlent toutes à une seule base de données.
Retenir ce schéma aide à comprendre pourquoi un geste fait dans un onglet apparaît ailleurs.

1. Les écrans (ce que les gens utilisent)
- Le site public : les pages de présentation, en quatre langues (français, anglais, espagnol, créole),
  le suivi d'un colis par son numéro, la fenêtre « Poser une question » (l'assistant des clients).
- L'espace client « Mon compte » sur le site : ses colis, ses factures, ses achats annoncés
  (pré-alertes), ses avantages, ses demandes d'aide.
- L'application mobile des clients (Android et iOS) : le même espace client sur téléphone. Elle lit
  et écrit par les mêmes fonctions que le site ; elle ne contient aucune règle à elle.
- Le tableau de bord de l'équipe : les onglets Opérations, Finance et Gestion.
- L'application de bureau (Windows et macOS) : une simple fenêtre autour du tableau de bord en ligne ;
  elle ajoute l'impression directe et le nom du poste dans les scans, rien d'autre.

2. La base de données (le cœur)
Tout est rangé dans une seule base. Les principales tables : les clients, les colis et leur historique
d'événements, les pré-alertes, les factures et leurs lignes, les paiements, les notifications et leurs
envois, le journal d'audit, la comptabilité, les programmes de fidélité, les fiches de l'assistant et
les modules de formation.
Les règles de l'entreprise vivent dans la base, pas dans les pages : le prix d'un colis, son statut de
départ, l'ordre des statuts, la création de la facture, les frais de service, les doublons, les
permissions et le journal. Une page n'est qu'une fenêtre : si elle envoie un prix ou un statut
interdit, la base le refuse. C'est pourquoi le même geste donne le même résultat depuis le tableau de
bord, l'application ou le poste de scan.
Les permissions : chaque compte a un rôle (client, employé, gérant, administrateur) et chaque rôle une
liste de permissions. La base vérifie la permission à chaque lecture et à chaque écriture. Un bouton
caché dans une page n'est qu'un confort d'affichage.
Le journal d'audit garde qui a fait quoi, quand, et avec quel motif. Il ne se modifie ni ne s'efface.

3. Le parcours d'un colis à travers le système
- Le client annonce un achat (pré-alerte) depuis l'application ou son espace. Si le suivi des
  transporteurs est allumé, son numéro est suivi chez le transporteur.
- Le colis arrive à l'entrepôt : l'équipe le scanne ou l'enregistre. La base calcule le prix, pose le
  statut « Reçu », crée la facture (sans frais de service) et passe la pré-alerte à « reçue ».
- Chaque étape (emballé, expédié, disponible, livré…) est un événement écrit par la base, la seule
  porte qui change un statut. Le poste de scan et la fenêtre « Mettre à jour » passent par cette porte.
- Les étapes publiques déclenchent les notifications au client.
- La facture est encaissée : chaque paiement est une ligne ; la facture passe à « payée » toute seule.
- La comptabilité suit : une créance dès la facture, un revenu à l'encaissement, écrits par la base.
- Les chiffres de la vue générale, d'Analytics, des rapports et de la comptabilité sont relus dans la
  base : aucun ne se recalcule dans une page.

4. Les notifications
Une étape publique d'un colis ou un événement de facturation crée, dans la même opération, une
notification et un envoi par canal (espace client, push sur le téléphone, e-mail, WhatsApp selon les
règles). Un travailleur de la base envoie chaque minute ce qui attend et lit les réponses des
fournisseurs. Un envoi n'est dit « envoyé » ou « livré » que sur la réponse du fournisseur. Aucune page
n'envoie de message elle-même : ni le tableau de bord, ni l'espace client, ni l'application.

5. Les services extérieurs
- Un fournisseur d'e-mails envoie les e-mails et dit s'ils sont livrés, refusés ou bloqués.
- Le service de notifications des téléphones envoie les push et accuse leur réception.
- Un fournisseur de suivi lit chez les transporteurs (UPS, Amazon…) ce qu'ils disent des achats
  annoncés. Ce qu'il dit ne change jamais un statut GoShip : « livré » chez le transporteur n'est jamais
  « reçu » chez nous.
- Un lien PayPal (carte Visa ou Mastercard) ou Azul peut être posé sur une facture pour payer en ligne.
- Un anti-robot protège la fenêtre de l'assistant des visiteurs.

6. L'assistant GoShip AI
Deux assistants : celui des clients (sur le site et dans Mon compte) et celui de l'équipe (le bouton
de la barre du haut du tableau de bord). Ils ne répondent qu'avec les fiches approuvées dans l'onglet
« Fiches de l'assistant », et seulement celles que le rôle a le droit de lire. L'assistant de l'équipe
sert aussi les modules de formation approuvés (Apprendre, Guider, S'entraîner). Les fiches et les
modules sont écrits dans le dépôt du site, publiés avec lui, puis importés et approuvés dans le
tableau de bord. L'assistant explique ; il ne fait jamais une opération à la place de quelqu'un.

7. Les autres pièces
- La comptabilité (partie double, en pesos dominicains) se nourrit seule des factures et paiements.
- Les programmes (anniversaires, bienvenue, parrainage, GOPOINTS) réagissent aux réceptions et aux
  paiements, sans jamais bloquer l'opération.
- App Intelligence, réservé au propriétaire, lit l'usage de l'application et les rapports des stores.
- La surveillance : la base envoie un signal de bonne santé régulier ; une sauvegarde chiffrée de la
  base est faite chaque jour, vérifiée et éprouvée par une restauration sur une base jetable.
- Le site est publié automatiquement à chaque changement validé ; l'application de bureau signale
  quand une nouvelle version du site ou de l'application est disponible.

8. Les modes de la page
La même page fonctionne en mode réel (la vraie base), en mode démonstration (données fictives gardées
dans le navigateur, sur un ordinateur de test seulement) ou éteinte (en ligne sans configuration : la
page le dit et n'essaie rien). Les onglets qui n'ont pas de copie de démonstration, comme la
comptabilité ou App Intelligence, disent qu'ils n'ont pas de données plutôt que d'inventer des chiffres.

Questions types :
- Comment fonctionne le système GoShip ?
- Quel est le schéma du système ?
- Comment les différentes parties du système sont-elles connectées ?
- Où sont gardées les données ?
- Qui calcule le prix d'un colis ?
- Pourquoi la base refuse mon action ?
- Comment un colis devient une facture puis entre en comptabilité ?
- Qui envoie les messages aux clients ?
- Comment fonctionne l'application mobile avec le tableau de bord ?
- C'est quoi l'application de bureau ?
- Comment l'assistant sait ce qu'il dit ?
- Quels services extérieurs utilise GoShip ?
- Le suivi du transporteur change-t-il le statut du colis ?
- Comment sont faites les sauvegardes ?
- C'est quoi le mode démonstration ?
