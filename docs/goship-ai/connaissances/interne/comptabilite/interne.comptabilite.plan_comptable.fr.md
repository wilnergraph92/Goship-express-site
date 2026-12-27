---
id: interne.comptabilite.plan_comptable
categorie: tableau_de_bord
module: comptabilite
audience: interne
permission_requise: accounting.view
sensibilite: guide
langue: fr
titre: La rubrique Plan comptable
source: fichier_code:assets/js/compta.js
decision_requise: non
dependances:
  - onglet: comptabilite
  - fonction: public.compta_plan_comptable
  - fonction: public.compta_creer_compte
  - permission: accounting.view
  - fichier: assets/js/compta.js
---
La rubrique « Plan comptable » de « Comptabilité » liste tous les comptes : numéro, intitulé, classe
(actif, passif, capitaux, produit, charge), devise (toutes, ou réservé à une seule devise), actif ou non,
et solde en pesos (DOP) des écritures publiées. C'est un plan de départ, à faire valider par le
comptable.

Repères utiles : les comptes de trésorerie (caisse, banques, portefeuilles) commencent par 11 ; ce sont
eux qu'on choisit pour « payé depuis » et pour le rapprochement. Les listes de comptes des formulaires ne
montrent que les comptes actifs.

Créer un compte (administration) :
1. Cliquez sur « Nouveau compte ».
2. Écrivez le numéro (3 à 8 chiffres), l'intitulé, choisissez la classe, la devise s'il est réservé à
   une seule devise, et le numéro du compte parent s'il en a un.
3. Cliquez sur « Créer ».

Un compte qui a servi garde son numéro, sa classe et sa devise. Un compte ne s'efface pas : on le
désactive. Un compte désactivé refuse toute nouvelle ligne d'écriture, et un compte réservé à une devise
refuse les lignes dans une autre devise. Le choix d'un compte relève du comptable : en cas de doute,
demandez avant de créer ou d'utiliser un compte.
