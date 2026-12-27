---
id: interne.comptabilite.fiscalite
categorie: tableau_de_bord
module: comptabilite
audience: interne
permission_requise: tax.view
sensibilite: guide
langue: fr
titre: La rubrique Fiscalité : préparer les formulaires 606, 607, 608 et 609 pour le comptable
source: fichier_code:assets/js/compta.js
decision_requise: non
dependances:
  - onglet: comptabilite
  - fonction: public.fiscal_etat
  - fonction: public.fiscal_rapport
  - fonction: public.fiscal_exporter
  - fonction: public.fiscal_noter_achat
  - fonction: public.fiscal_noter_vente
  - fonction: public.fiscal_annuler_ncf
  - fonction: public.fiscal_marquer_revu
  - fonction: public.fiscal_regles_liste
  - fonction: public.fiscal_sequences
  - permission: tax.view
  - fichier: assets/js/compta.js
---
La rubrique « Fiscalité » de « Comptabilité » (administration seulement) prépare les données fiscales
POUR LE COMPTABLE. Rien n'est transmis à la DGII ; ce n'est pas une déclaration officielle. Chaque écran
porte la mention « Brouillon — préparation pour le comptable, non transmise à la DGII ». Aucune fonction
ne tire ni n'invente un NCF, et la page ne connaît aucun taux d'impôt.

1. Choisissez le mois et le formulaire, puis « Appliquer » :
   - 606 : les achats (factures de fournisseurs et dépenses) ;
   - 607 : les ventes (factures des clients) ;
   - 608 : les NCF annulés ;
   - 609 : les paiements à des fournisseurs à l'étranger.
2. Le formulaire montre le nombre de lignes, les avertissements « À corriger » et « À vérifier », puis
   les lignes. Sur chaque ligne, « Compléter » (ou « Corriger », avec un motif obligatoire) ouvre ses
   données fiscales :
   - un achat : NCF du fournisseur tel qu'il figure sur le document, NCF modifié (note de crédit ou de
     débit), RNC ou cédula, type de bien ou service, montants des services et des biens, ITBIS facturé et
     retenu, type et montant de la retenue ISR, forme de paiement, classement (taxable, exonéré, non
     assujetti), fournisseur à l'étranger (609) et son pays. Les montants sont dans la devise du document ;
     la base les convertit en pesos au taux vérifié du jour du document ;
   - une vente : NCF émis pour la facture, NCF modifié, type et numéro d'identifiant du client, ITBIS
     facturé, classement.
3. Pour le 608, « Noter un NCF annulé » : le NCF, la date et le type d'annulation. Un NCF annulé noté ne
   se modifie plus.
4. « Exporter (CSV) » télécharge le formulaire avec ses avertissements ; l'export est noté au journal.
5. Quand le comptable a revu le mois : « Noter la revue du comptable » (nom du comptable, date, note).
   Le mois revu ne reçoit plus de données fiscales ; « Rouvrir », avec un motif, le rend de nouveau
   modifiable.

Les avertissements disent ce qui manque ou semble faux : données fiscales pas encore notées, pas de taux
vérifié, NCF non noté ou de forme inattendue, RNC ou cédula manquant, montants qui ne font pas le total,
ITBIS différent de la règle vérifiée, NCF hors séquence ou après l'échéance de sa séquence, numéros
sautés, mois pas encore revu…

Les blocs du bas :
- « Règles fiscales » : chaque règle (par exemple l'ITBIS) est datée, cite sa source (loi, norme, avis
  de la DGII) et n'est utilisée qu'une fois vérifiée. Seule la règle ITBIS sert aux contrôles ; sans
  règle vérifiée, le contrôle le dit au lieu de deviner. « Nouvelle règle », « Vérifier », « Retirer ».
- « Séquences NCF autorisées » : type (par exemple B01), premier et dernier numéro, échéance et
  référence de l'autorisation, saisis pour contrôler les NCF ; « Nouvelle séquence », « Retirer ».
- « Non préparés » : les formulaires 612 et 613, à confirmer par le comptable.
