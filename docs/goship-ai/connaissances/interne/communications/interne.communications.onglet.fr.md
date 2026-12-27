---
id: interne.communications.onglet
categorie: tableau_de_bord
module: communications
audience: interne
permission_requise: shipments.view
sensibilite: guide
langue: fr
titre: L'onglet Communications (Centre de communication) : son état et ce qu'il contiendra
source: fichier_code:assets/js/communications.js
decision_requise: non
dependances:
  - onglet: communications
  - fichier: assets/js/communications.js
  - fichier: docs/communication-center/COMMUNICATION_CENTER_DECISION_CEO_2026-12-14.md
---
L'état aujourd'hui : le Centre de communication est en préparation. Il est construit et éprouvé sur des
bases d'essai seulement ; il n'est pas en service en production, n'est relié à aucun fournisseur et
n'envoie aucun message réel. Le premier canal prévu est l'e-mail. Sa mise en service demandera une
décision écrite de la direction. L'onglet n'apparaît qu'aux comptes qui ont la permission de voir les
communications.

Comment les clients sont prévenus en attendant : par le moteur de notifications de la base. Une étape
publique d'un colis ou un événement de facturation crée la notification et ses envois (espace client,
push, e-mail selon les règles) ; un travailleur de la base les envoie et lit les réponses des
fournisseurs. Pour savoir ce qu'un client a reçu, ouvrez la fenêtre « Mettre à jour » du colis : le
bloc des messages au client montre chaque envoi par canal et son état (en file d'envoi, remis au
fournisseur, envoyé, livré, échec ou non envoyé, avec la raison : canal non configuré, coupé par le
client, pas d'adresse, adresse bloquée…). Aucun onglet n'envoie de message lui-même ; quand WhatsApp
n'est pas configuré, le message peut être envoyé à la main depuis son propre WhatsApp.

Ce que contiendra l'onglet (pour s'y préparer) :
- Vue générale : l'activité (événements reçus, en attente, en traitement, réussis, en échec ;
  transmissions préparées, envoyées, livrées, en échec, incertaines), l'état de l'arrêt d'urgence et du
  travailleur. Un chiffre que la base ne mesure pas est dit « non mesurable », jamais inventé.
- Historique : les communications envoyées, avec recherche et filtres (canal, état).
- Modèles transactionnels : les textes par canal et par langue (français, anglais, espagnol, créole),
  avec leurs variables (numéro, facture, montant).
- Consentements : qui accepte quels messages, par canal.
- File et erreurs : les envois en attente ou en échec ; une reprise n'est jamais faite pour un envoi
  incertain, pour ne pas envoyer deux fois.
- Campagnes marketing : préparées, approuvées par une autre personne, avec un quota par canal ; aucun
  envoi marketing réel sans avis juridique.
- L'arrêt d'urgence : un interrupteur qui arrête tous les envois d'un coup.
Chaque geste y sera revérifié par la base, avec des permissions séparées (voir, gérer les modèles,
voir les consentements, relancer la file, gérer, approuver les campagnes, arrêt d'urgence).

Questions types :
- Comment fonctionne l'onglet Communications ?
- Le centre de communication est-il en service ?
- Peut-on envoyer une campagne aux clients ?
- Comment savoir si un client a reçu un message ?
- Qui envoie les e-mails aux clients aujourd'hui ?
- C'est quoi l'arrêt d'urgence des communications ?
- Pourquoi je ne vois pas l'onglet Communications ?
