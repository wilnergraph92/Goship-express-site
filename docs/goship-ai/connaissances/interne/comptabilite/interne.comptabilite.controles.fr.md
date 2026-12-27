---
id: interne.comptabilite.controles
categorie: tableau_de_bord
module: comptabilite
audience: interne
permission_requise: accounting.view
sensibilite: guide
langue: fr
titre: La rubrique Contrôles de la comptabilité
source: fichier_code:assets/js/compta.js
decision_requise: non
dependances:
  - onglet: comptabilite
  - fonction: public.compta_controles
  - fonction: public.compta_avant_cloture
  - permission: accounting.view
  - fichier: assets/js/compta.js
---
La rubrique « Contrôles » de « Comptabilité » liste ce qu'il faut vérifier régulièrement, avec le nombre
de cas et un statut : « Rien à signaler », « À vérifier » ou « À corriger ». Rien n'y est corrigé tout
seul : chaque correction passe par une écriture, une extourne ou un rapprochement, gardés au journal.

Les contrôles et ce qu'on fait :
- Écritures publiées déséquilibrées en pesos : cela ne doit jamais arriver ; prévenez l'administration.
- Brouillons de plus de 30 jours : vérifiez le taux de change ou le mois, puis publiez ou corrigez.
- Anomalies notées ces 30 derniers jours : une écriture automatique n'a pas pu passer ; après correction,
  « Rattraper » dans la Vue d'ensemble.
- Paiements de clients sans écriture depuis le démarrage : « Rattraper ».
- Le compte Clients ne concorde pas avec le reste dû des factures : voir la rubrique Clients.
- Mois passés pas encore clôturés : rubrique Périodes.
- Dépenses approuvées par la personne qui les a soumises : à revoir par une autre personne.
- Colis facturés par le transporteur à un autre montant que le coût calculé : à vérifier avec la facture
  du transporteur.
- Colis facturés aux clients depuis plus de 30 jours sans facture du transporteur : réclamer ou
  enregistrer la facture du transporteur (rubrique Fournisseurs).
- Lignes de relevé de plus de 30 jours non rapprochées : rubrique Rapprochement.
- Lignes de relevé de même date et même montant (doublons possibles) : vérifier avec la banque, puis
  rapprocher ou écarter.

Ouvrez les Contrôles avant chaque clôture de mois.
