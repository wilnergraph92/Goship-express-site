---
id: interne.factures.corriger
categorie: tableau_de_bord
module: factures
audience: interne
permission_requise: invoices.edit
sensibilite: guide
langue: fr
titre: Corriger, annuler et contrôler les factures
source: fichier_code:assets/js/admin.js
decision_requise: non
dependances:
  - onglet: factures
  - fonction: public.modifier_facture
  - permission: invoices.edit
---
Modifier une facture émise avec un motif, ajouter ou retirer le frais de service, changer la balance, annuler une facture ou un paiement, et lire le contrôle de la facturation.

Une facture remise ne se réécrit pas : Une facture déjà donnée au client ne se supprime jamais et ne se recalcule pas à l'affichage. Chaque correction passe par une fonction de la base, avec un motif gardé au journal, et chaque geste reste visible. Le rapport de contrôle signale ce qui paraît incohérent, mais ne corrige rien.

Modifier une facture émise : Depuis la fiche, « Détails » ouvre la facture : on peut changer l'échéance, la note, le lien de paiement et, pour une facture libre, le montant. Corriger un montant exige un motif d'au moins 5 caractères (par exemple « remise accordée au client ») ; la facture est alors marquée « rectifiée » et l'imprime. Les paiements ne sont jamais touchés, et le total ne descend jamais sous ce qui a déjà été payé.

Ajouter ou retirer le frais de service : « Ajouter le frais de service » et « Retirer le frais de service » (permission de modifier les factures) changent la facture par la base. Le frais n'est jamais appliqué deux fois : s'il y est déjà, l'écran dit « déjà inclus ». Le plus simple reste de répondre à la question Oui / Non au moment d'encaisser.

Changer la balance : La balance (montant dû en plus) se change avec un motif d'au moins 5 caractères, gardé au journal. Elle ne descend jamais sous ce qui est déjà payé.

Annuler une facture : « Annuler » (permission d'annuler les factures) demande un motif. La facture n'est pas supprimée : elle garde son numéro, reste consultable et porte « Annulée ». Ses colis pourront être facturés à nouveau. Une facture qui a reçu de l'argent ne s'annule pas : il faut d'abord annuler son paiement.

Annuler un paiement : Un paiement enregistré ne se modifie jamais. En cas d'erreur (mauvais montant, mauvaise facture), on l'annule avec son motif (permission d'annuler les paiements) : il reste visible, barré, avec ce motif, et le reste à payer remonte d'autant. Puis on saisit le bon paiement. Les deux restent visibles : c'est voulu, la trace explique ce qui s'est passé.

Le contrôle de la facturation : « Contrôler » (avec le droit de voir les rapports) ouvre la liste des anomalies : ce qui paraît incohérent dans la facturation. Pour chaque point, la correction se fait par le bon chemin : annuler et refacturer, annuler un paiement, ajouter ou retirer le frais. Chaque geste reste au journal.

Pas à pas :
1. Ouvrez la fiche de la facture à corriger, puis « Détails ».
2. Changez l'échéance, la note ou le lien ; pour corriger un montant, écrivez le motif (au moins 5 caractères).
3. Cliquez sur « Enregistrer » et lisez le message de la base.
4. Pour le frais de service, utilisez « Ajouter » ou « Retirer le frais de service ».
5. Pour une erreur de paiement, ouvrez « Détails » : dans la section Paiements, cliquez sur « Annuler » à côté du paiement faux et écrivez le motif.
6. Saisissez ensuite le bon paiement avec « Encaisser ».
7. Pour annuler une facture sans paiement, cliquez sur « Annuler », écrivez le motif et confirmez.
8. Chaque semaine, cliquez sur « Contrôler » et traitez chaque anomalie par le bon chemin.

Questions types :
- Comment modifier une facture ?
- Comment changer le montant d'une facture ?
- Comment annuler une facture ?
- Comment ajouter ou retirer le frais de service ?
- Comment changer la balance ?
- Comment annuler un paiement ?
- Que veut dire facture rectifiée ?
- À quoi sert le bouton Contrôler ?
