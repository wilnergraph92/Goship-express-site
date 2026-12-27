---
id: interne.comptabilite.tresorerie
categorie: tableau_de_bord
module: comptabilite
audience: interne
permission_requise: accounting.view
sensibilite: guide
langue: fr
titre: La rubrique Trésorerie de la comptabilité
source: fichier_code:assets/js/compta.js
decision_requise: non
dependances:
  - onglet: comptabilite
  - fonction: public.compta_tresorerie
  - permission: accounting.view
  - fichier: assets/js/compta.js
---
La rubrique « Trésorerie » de « Comptabilité » montre l'argent disponible aujourd'hui, à partir des
écritures publiées.

En haut, « Disponible » donne le total en pesos (DOP). Le tableau détaille chaque compte de trésorerie
(caisse, banques, portefeuilles comme MonCash ou Azul) : numéro, intitulé, soldes dans chacune de ses
devises, solde converti en pesos, et le nombre d'écritures en attente (brouillons) qui le touchent.

À retenir :
- Ce que doivent les clients n'est pas de la trésorerie : c'est une créance, dans la rubrique Clients.
- Un brouillon n'est pas compté : si « En attente » n'est pas vide, vérifiez les taux de change ou la
  période, puis publiez.
- Pour comparer un compte de banque à son relevé, utilisez la rubrique « Rapprochement ».
- Les mouvements jour par jour sont dans la Vue d'ensemble ; le détail d'un compte, dans le grand livre
  des « États financiers ».
