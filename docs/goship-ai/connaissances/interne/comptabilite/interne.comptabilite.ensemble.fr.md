---
id: interne.comptabilite.ensemble
categorie: tableau_de_bord
module: comptabilite
audience: interne
permission_requise: accounting.view
sensibilite: guide
langue: fr
titre: La comptabilité : comment elle fonctionne, ses rubriques et qui peut faire quoi
source: fichier_code:assets/js/compta.js
decision_requise: non
dependances:
  - onglet: comptabilite
  - fonction: public.compta_etat
  - fonction: public.compta_tableau
  - permission: accounting.view
  - fichier: assets/js/compta.js
---
L'onglet « Comptabilité » du tableau de bord tient la comptabilité de Goship Express en partie double.
La devise de la comptabilité est le peso dominicain (DOP). Chaque ligne garde son montant et sa devise
d'origine (USD, DOP ou HTG) et reçoit, à la publication, le taux de change vérifié du jour : on voit
toujours le montant d'origine et sa valeur en pesos. La page ne calcule aucun total : chaque chiffre
vient de la base.

Les règles de base :
- Une écriture publiée est équilibrée (débits égaux aux crédits, en pesos) et ne se modifie ni ne
  s'efface plus. Pour corriger, on l'extourne : une écriture inverse l'annule, aux mêmes taux, puis on
  passe la bonne.
- Une écriture qui ne peut pas être publiée (pas de taux vérifié, mois clôturé) reste en brouillon. Un
  brouillon n'entre dans aucun total.
- Les factures et les paiements des clients s'écrivent tout seuls, à partir du jour où la comptabilité
  a été démarrée : la créance naît avec la facture, le revenu est compté à l'encaissement. Pour les
  fournisseurs, c'est le miroir : la dette naît avec la facture du fournisseur, la charge est comptée au
  paiement. Une écriture automatique ne fait jamais échouer une facture ni un paiement : en cas de
  problème, elle attend en brouillon et une anomalie est notée.
- Un mois clôturé ne reçoit plus aucune écriture.
- On ne devine jamais un taux de change : sans taux vérifié, l'écriture attend.
- La marge brute n'est jamais le bénéfice net : elle ne compte ni loyers, ni salaires, ni taxes.
- Le plan comptable posé est un plan de départ, à faire valider par un comptable.

Les quatorze rubriques, dans l'ordre de la barre :
1. Vue d'ensemble : les chiffres de tête de la période (trésorerie, produits, charges, résultat, ce que
   doivent les clients, ce qui est dû aux fournisseurs), leurs courbes, la marge brute, les échéances
   des fournisseurs et les dernières écritures.
2. Écritures : la liste de toutes les écritures, leur fiche ligne par ligne, « Nouvelle écriture »,
   publier un brouillon, extourner.
3. Balance : la balance de vérification de la période, compte par compte.
4. États financiers : compte de résultat, bilan, flux de trésorerie et grand livre d'un compte.
5. Clients : ce que doivent les clients par ancienneté, et le compte d'un client (factures, paiements,
   devise réellement reçue).
6. Fournisseurs : les fournisseurs, leurs factures, leur paiement, les dettes par ancienneté.
7. Dépenses : les dépenses déjà payées, soumises puis approuvées ou rejetées.
8. Trésorerie : l'argent disponible, compte par compte (caisse, banques, portefeuilles).
9. Rapprochement : comparer un relevé de banque à la comptabilité, ligne par ligne.
10. Taux de change : les taux en pesos pour le dollar et la gourde, à vérifier avant de servir.
11. Périodes : ouvrir et clôturer les mois.
12. Contrôles : ce qu'il faut vérifier régulièrement (déséquilibres, brouillons anciens, écarts).
13. Plan comptable : la liste des comptes et leur solde.
14. Fiscalité : la préparation des formulaires 606, 607, 608 et 609 pour le comptable ; rien n'est
    transmis à la DGII.

Qui peut faire quoi :
- Voir la comptabilité : l'administration et la gérance. Un employé ne voit pas l'onglet.
- Soumettre une dépense : l'administration et la gérance.
- Passer et publier des écritures, enregistrer les fournisseurs et leurs factures, approuver les
  dépenses, rapprocher la banque, gérer les taux et le plan comptable, clôturer les mois, démarrer la
  comptabilité : l'administration.
- La rubrique Fiscalité : l'administration seulement.
Masquer un bouton n'est qu'un confort : la base refuse d'elle-même ce que le rôle ne permet pas.

La période (« Du », « Au », puis « Appliquer ») sert à la vue d'ensemble, aux écritures, à la balance et
aux états financiers. Les jours sont ceux de Santo Domingo.

Le mode démonstration n'a pas de copie de la comptabilité : il le dit, pour ne jamais montrer de
chiffres inventés.
