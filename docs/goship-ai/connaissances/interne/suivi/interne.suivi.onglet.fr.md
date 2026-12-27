---
id: interne.suivi.onglet
categorie: tableau_de_bord
module: suivi
audience: interne
permission_requise: tracking.view
sensibilite: guide
langue: fr
titre: L'onglet Suivi transporteurs : santé, à surveiller, tous les suivis, fiche et pilotage
source: fichier_code:assets/js/supervision.js
decision_requise: non
dependances:
  - onglet: suivi
  - fonction: public.supervision_suivi
  - fonction: public.fiche_suivi_externe
  - permission: tracking.view
---
À quoi il sert : voir ce que disent les transporteurs (UPS, Amazon Logistics…) des achats annoncés par
les clients, avant que le colis arrive chez nous. Qui l'ouvre : la permission de voir le suivi
(tracking.view, l'équipe) ; le pilotage est réservé à l'administration (tracking.manage).

Comment le suivi naît : quand un client annonce un achat (pré-alerte) et que le suivi automatique est
allumé, son numéro de suivi est inscrit chez un fournisseur de suivi qui interroge le transporteur. Le
système relit régulièrement les suivis en cours et les termine quand l'achat est livré, arrivé chez
nous (un colis porte ce numéro), sans nouvelles depuis longtemps ou terminé. L'administration peut
aussi suivre un numéro à la main.

La règle d'or : cet onglet ne change jamais le statut d'un colis GoShip et ne rapproche rien tout seul.
« Livré » chez le transporteur veut dire déposé à notre entrepôt selon lui, jamais « Reçu » chez nous :
seul l'enregistrement par l'équipe fait d'un achat un colis reçu. Ne dites jamais à un client que son
colis est reçu parce que le transporteur l'a livré.

Santé du suivi : dit si le service fonctionne (quota restant, arrêt et sa raison, retard de lecture,
erreurs).

À surveiller : les achats en attente qui demandent une action, une raison par achat : « Livré, pas
reçu » (livré par le transporteur depuis plus de trois jours, sans réception), « Reçu chez un autre
client » (que celui de la pré-alerte), « Incident » chez le transporteur, « Numéro refusé », « Sans
nouvelles » depuis 30 jours. Pour chacun : retrouver le carton à l'entrepôt, puis l'enregistrer depuis
sa pré-alerte, ou contacter le client si le numéro est faux.

Tous les suivis : recherche (numéro, magasin, client), suivi (en cours, terminés), statut chez le
transporteur (pas encore de nouvelles, annoncé, en route, en cours de livraison, livré, incident,
tentative échouée, retourné) et état (en attente, suivi, arrêté, en erreur), 50 lignes par page.

La fiche d'un suivi (clic sur la ligne) : les événements du transporteur, les appels faits pour ce
numéro, les achats (pré-alertes) et les colis liés. Les noms des clients ne s'affichent qu'avec le droit
de voir les clients.

Le pilotage (administration) : « Arrêter le suivi », « Reprendre le suivi », « Plafond mensuel »
(combien de pré-alertes suivies par mois, au plus) et « Suivre un numéro » (avec le quota restant).
Chaque geste demande un motif d'au moins 5 caractères, gardé au journal.

Les liens : les achats viennent de l'onglet Pré-alertes ; la fiche d'un colis a une section « Chez le
transporteur » ; le client voit ce suivi dans son espace (« Mes colis en route ») seulement si le
fournisseur est vérifié et actif ; les alertes « livré » ou « incident » du transporteur peuvent être
envoyées au client par l'application.

Questions types :
- Comment fonctionne l'onglet Suivi transporteurs ?
- Le statut du transporteur change-t-il le statut GoShip ?
- Livré par le transporteur veut-il dire reçu ?
- Que veut dire livré pas reçu ?
- Que faire pour un numéro refusé ?
- Comment lire la fiche d'un suivi ?
- Comment arrêter ou reprendre le suivi ?
- C'est quoi le plafond mensuel du suivi ?
- Comment suivre un numéro à la main ?
- Pourquoi je ne vois pas le nom du client dans le suivi ?
