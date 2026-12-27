---
id: interne.factures.regrouper
categorie: tableau_de_bord
module: factures
audience: interne
permission_requise: invoices.create
sensibilite: guide
langue: fr
titre: Regrouper des factures et sortir des colis d'une facture
source: fichier_code:assets/js/admin.js
decision_requise: non
dependances:
  - onglet: factures
  - fonction: public.regrouper
  - permission: invoices.create
---
Réunir sur une seule facture les colis d'un client, appliquer le frais de service une seule fois, ajouter un colis, et le chemin inverse : sortir des colis d'un regroupement.

Pourquoi regrouper : Un client qui a plusieurs colis a plusieurs factures (une par colis enregistré). Les regrouper donne une seule facture, plus simple à payer, et le frais de service n'y compte qu'une fois. Il faut la permission de créer et d'annuler des factures.

Ce que fait le regroupement : Les factures cochées, et les colis ajoutés, sont réunis sur une seule nouvelle facture. Les anciennes sont annulées et renvoient vers la nouvelle : rien n'est effacé. Chaque colis garde son prix. Seules les factures de colis sans aucun paiement se regroupent, et toujours d'un seul client.

Le frais de service, une seule fois : La case « Appliquer le frais de service à la nouvelle facture » est cochée d'office : le frais s'ajoute une fois pour toute la facture, sur une ligne à part. Sans elle, il pourra s'ajouter à l'encaissement. Il ne s'applique jamais deux fois : s'il est déjà inclus, la base ne l'ajoute pas.

Ajouter un colis, encaisser, retirer : « Ajouter un colis » montre les colis du client qui peuvent rejoindre la facture : sans facture, ou sur une facture à payer sans aucun paiement (celle-ci entre alors avec eux). Dans la fenêtre, « Encaisser » enregistre le paiement d'une facture : payée, elle quitte la liste. « Retirer » l'enlève de la liste sans rien changer à la facture ; « Tout remettre » la remet. Le récapitulatif montre le nombre de colis, le sous-total, le frais (une fois) et la nouvelle facture.

Sortir des colis d'une facture : Le chemin inverse : « Sortir des colis » (fiche de la facture) fait passer les colis cochés sur leur propre facture ; les autres restent ensemble sur une seconde facture. L'ancienne est annulée et renvoie vers la nouvelle. Le frais de service reste sur la facture qui garde le regroupement ; celle des colis sortis n'en a pas (il pourra s'ajouter à l'encaissement). Le lien de paiement n'est pas recopié : un nouveau est posé. Seule une facture de colis à payer, sans paiement, se découpe ainsi.

Sortir et encaisser : « Sortir et encaisser » sort les colis puis ouvre aussitôt le paiement de la facture des colis sortis : pratique quand le client paie seulement les colis qu'il emporte. L'aperçu montre, avant de confirmer, la facture d'aujourd'hui, les colis qui sortent, ce qui reste et le total après la sortie.

Pas à pas :
1. Ouvrez une facture à payer du client et cliquez sur « Regrouper avec d'autres factures de ce client ».
2. Cochez les factures à réunir.
3. Si un colis manque, cliquez sur « Ajouter un colis », cherchez-le et cliquez sur « Ajouter la sélection ».
4. Laissez cochée « Appliquer le frais de service » sauf instruction contraire.
5. Vérifiez le récapitulatif : nombre de colis, sous-total, frais, nouvelle facture.
6. Cliquez sur « Regrouper ».
7. Pour l'inverse, ouvrez la facture regroupée, cliquez sur « Sortir des colis » et cochez les colis qui sortent.
8. Lisez l'aperçu, puis cliquez sur « Sortir du regroupement », ou « Sortir et encaisser » si le client paie tout de suite.

Questions types :
- Comment regrouper des factures ?
- Comment ajouter un colis à une facture ?
- Comment sortir des colis d'une facture ?
- Le frais de service compte-t-il une fois au regroupement ?
- Que deviennent les anciennes factures après un regroupement ?
- Comment encaisser seulement les colis que le client emporte ?
