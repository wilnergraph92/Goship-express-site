---
id: interne.colis.corriger
categorie: tableau_de_bord
module: colis
audience: interne
permission_requise: shipments.edit
sensibilite: guide
langue: fr
titre: Modifier un colis, ses numéros de suivi et son étiquette
source: fichier_code:assets/js/admin.js
decision_requise: non
dependances:
  - onglet: colis
  - fonction: public.modifier_colis
  - permission: shipments.edit
---
Corriger les informations d'un colis avec un motif, gérer ses numéros de suivi associés, imprimer l'étiquette et savoir pourquoi on ne supprime presque jamais.

Modifier, c'est passer par la même porte : « Modifier » (fiche du colis ou bouton « Modifier les informations du colis ») rouvre le formulaire du colis. À l'enregistrement, la base refait tous ses contrôles : le prix est recalculé par elle à partir du poids et du tarif, la ville reste obligatoire, un poids saisi est toujours supérieur à 0 et au plus 10 000 lb. Le champ « Motif de la modification » est facultatif mais gardé au journal : écrivez-le dès que vous corrigez une erreur (par exemple « poids corrigé à la pesée »).

Ce qui demande plus de droits : Fixer le prix à la main ou appliquer un tarif particulier demande la permission de modifier les factures. Quitter un prix fixé à la main, changer le tarif ou effacer le poids demandent un poids. Le statut ne se change jamais par « Modifier » : il a sa propre fenêtre « Mettre à jour ».

Le numéro principal et les numéros associés : Le « N° de suivi du vendeur » est le numéro principal, celui qu'on lit sur le carton à la réception. Quand le colis a changé de transporteur en route (par exemple un transporteur international, puis un autre pour le dernier kilomètre), on ajoute les autres numéros dans la section « Numéros de suivi » de la fiche : numéro, transporteur (facultatif), type (initial, intermédiaire, dernier kilomètre) et note. Un numéro n'appartient qu'à un seul colis : la base refuse un numéro déjà lié ailleurs. Si le numéro principal change, l'ancien devient un numéro associé : rien n'est perdu.

Retirer un numéro, jamais l'effacer : Un numéro associé ne s'efface pas : il se retire, avec un motif, et reste visible dans l'historique. Le « N° de commande du commerçant » (commande SHEIN, Amazon…) est un champ distinct : ce n'est pas un numéro de suivi, et la base refuse une commande égale à un numéro de suivi.

L'étiquette : « Étiquette » (ou « Imprimer l'étiquette d'expédition ») imprime l'étiquette 4×6 : code-barres du numéro, QR code du suivi, destination, adresse de livraison du colis si elle est saisie, et la date d'enregistrement du colis (jamais la date d'impression). L'adresse personnelle du profil du client n'y figure jamais. Le poste de scan relit ce code-barres et ce QR à chaque étape : une étiquette abîmée se réimprime.

Supprimer : presque jamais : Supprimer un colis (« Supprimer ce colis ») est réservé à l'administration et efface le colis et son historique ; le journal d'audit en garde la trace. Une erreur de saisie se corrige par « Modifier », une mauvaise étape par une correction motivée. Ne demandez une suppression que pour un doublon ou un colis enregistré par erreur, jamais pour cacher une erreur.

Pas à pas :
1. Ouvrez la fiche du colis et cliquez sur « Modifier ».
2. Corrigez le champ faux (poids, contenu, destination, adresse de livraison…).
3. Écrivez le motif de la modification.
4. Cliquez sur « Enregistrer le colis » et lisez le message de la base.
5. Pour un autre numéro de suivi, ouvrez la section « Numéros de suivi » de la fiche et cliquez sur l'ajout.
6. Saisissez le numéro, le transporteur si vous le connaissez, le type et une note, puis « Enregistrer ».
7. Pour un numéro associé faux, choisissez de le retirer et écrivez le motif.
8. Réimprimez l'étiquette depuis la fiche si une information imprimée a changé.

Questions types :
- Comment modifier un colis ?
- Comment corriger le poids d'un colis ?
- Comment ajouter un autre numéro de suivi ?
- Comment retirer un numéro de suivi ?
- Quelle est la différence entre numéro de suivi et numéro de commande ?
- Comment réimprimer une étiquette ?
- Peut-on supprimer un colis ?
- Pourquoi la base refuse ce numéro de suivi ?
