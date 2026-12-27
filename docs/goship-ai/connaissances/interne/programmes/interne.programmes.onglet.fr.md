---
id: interne.programmes.onglet
categorie: tableau_de_bord
module: programmes
audience: interne
permission_requise: programs.view
sensibilite: guide
langue: fr
titre: L'onglet Programmes : anniversaires, bienvenue, parrainage, GOPOINTS et avantages
source: fichier_code:assets/js/programmes.js
decision_requise: non
dependances:
  - onglet: programmes
  - permission: programs.view
  - fichier: assets/js/programmes.js
---
À quoi il sert : suivre et régler les programmes de fidélité des clients. Qui peut quoi : lire
(programs.view : administration et gérance) ; régler, publier, suspendre (permission de gérer les
programmes : administration) ; corriger un solde de points (points.adjust) ; voir les anniversaires
(permission des anniversaires). Un employé ne voit ni les programmes ni les dates de naissance.

Les cinq rubriques : Anniversaires, Offre de bienvenue (GOship APP Welcome), Parrainages (GOship Refer),
GOPOINTS et Avantages.

Rien n'est promis avant d'être acquis : chaque programme naît éteint ou en brouillon et ne promet rien au
client tant qu'il n'est pas complet et publié. Aucune valeur commerciale n'est écrite dans le code :
l'équipe règle chaque programme. Un avantage « en attente » est dit en attente ; une opération annulée
ou remboursée avant validation annule l'avantage. Ne jamais promettre un avantage que l'écran ne montre
pas comme obtenu.

Anniversaires : un message par client et par année, le jour même, dans la langue du client, par
l'application et, si configurés, le push et l'e-mail ; jamais par WhatsApp. Aucun cadeau n'est promis
par le message de base. Le client peut couper son message. Les dates de naissance sont protégées : elles
vivent dans une table fermée et ne se donnent à personne.

Bienvenue et parrainage : ce sont des campagnes (nom, dates, récompense, opération qualifiante,
limites) qui passent de brouillon à publiée, et peuvent être suspendues, reprises ou terminées. Le
parrainage écarte les cas douteux (même adresse ou même téléphone que le parrain, plafonds atteints) :
ils apparaissent comme cas à examiner ; un parrainage peut être refusé avec un motif.

GOPOINTS : le solde est un registre ; chaque mouvement (gagné, utilisé, expiré, annulé) est une ligne
qui ne se modifie jamais, et un solde n'est jamais négatif. Une erreur se corrige par « Corriger un
solde », avec un motif : une ligne de plus.

Avantages : un avantage hors points (crédit d'expédition, réduction sur les frais de service, bonus,
avantage sur un prochain colis) est enregistré, pas appliqué : l'équipe l'applique à la main sur la
facture. La facturation n'est jamais modifiée automatiquement. La rubrique montre aussi les erreurs des
programmes ; une erreur de programme ne bloque jamais une réception de colis ou un paiement.

Les liens : les programmes réagissent à la réception d'un colis et au paiement d'une facture (et à leur
annulation) ; le client voit ses points et avantages dans « Mes avantages » de son espace ; l'avantage
s'applique dans l'onglet Factures.

Questions types :
- Comment fonctionne l'onglet Programmes ?
- Comment voir les points d'un client ?
- Comment corriger un solde de GOPOINTS ?
- Comment fonctionne le parrainage ?
- C'est quoi l'offre de bienvenue ?
- Les clients reçoivent-ils un message d'anniversaire ?
- Comment appliquer un avantage sur une facture ?
- Pourquoi un employé ne voit pas les programmes ?
- Peut-on promettre une récompense à un client ?
