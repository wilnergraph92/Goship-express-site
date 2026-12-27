---
id: interne.colis.enregistrer
categorie: tableau_de_bord
module: colis
audience: interne
permission_requise: shipments.create
sensibilite: guide
langue: fr
titre: Enregistrer un colis à la réception
source: fichier_code:assets/js/admin.js
decision_requise: non
dependances:
  - onglet: colis
  - fonction: public.creer_colis
  - permission: shipments.create
---
Ce que la base décide (prix, statut, facture), ce que vous saisissez, et pourquoi chaque champ compte pour le client.

Ce que la base décide pour vous : Quand vous enregistrez un colis, la base de données calcule elle-même son prix (poids × tarif en vigueur), pose son statut de départ et crée sa facture. Le champ « Prix du colis » du formulaire n'est qu'un aperçu : un prix envoyé par la page est ignoré. Le tarif proposé est celui en vigueur (une promotion peut être allumée par l'administration) ; un autre tarif est un « tarif particulier », réservé à qui peut modifier les factures.

Le frais de service ne naît pas avec le colis : La facture créée à l'enregistrement n'a pas de frais de service. Ils s'appliquent plus tard, une seule fois par facture : quand on regroupe des factures (case « Appliquer le frais de service ») ou quand on encaisse (question Oui / Non). Si les frais sont déjà sur la facture, ils ne s'ajoutent jamais une seconde fois.

Destination et lieu de réception : Le pays de destination et la ville de livraison sont deux champs distincts et obligatoires ; pour Haïti et la République dominicaine, la ville se choisit dans la liste. Le lieu de réception (où le colis est reçu : Miami, Santo Domingo…) est obligatoire : sans lui, la base refuse le colis. Le client le lit dans son e-mail, par exemple « Colis reçu à Miami ».

Poids, prix fixé à la main, étiquette : Au prix calculé, le poids est obligatoire, supérieur à 0 et au plus 10 000 lb ; on n'écrit jamais 0 pour un poids inconnu. « Fixer le prix à la main » (forfait, accord particulier) demande la permission de modifier les factures, et le poids devient alors facultatif. L'étiquette imprime l'adresse de livraison du colis si elle est saisie, jamais l'adresse personnelle du profil du client, et la date d'enregistrement du colis.

Pas à pas :
1. Cliquez sur « Enregistrer un colis » dans la barre du haut.
2. Choisissez le client (son code GSE ou son nom).
3. Décrivez le contenu ; ajoutez l'expéditeur (magasin) et le numéro de suivi du vendeur s'ils sont connus.
4. Saisissez le poids en livres et vérifiez l'aperçu du prix.
5. Choisissez le service, le pays de destination et la ville de livraison ; l'adresse de livraison seulement si le colis est livré à une adresse.
6. Indiquez le lieu de réception.
7. Ajoutez si besoin un message pour le client, puis cliquez sur « Enregistrer le colis ».
8. Ouvrez la fiche du colis et imprimez l'étiquette.

Questions types :
- Comment enregistrer un colis ?
- Comment recevoir un colis à l'entrepôt ?
- Qui calcule le prix du colis ?
- Pourquoi le prix du formulaire ne change pas ?
- Le lieu de réception est-il obligatoire ?
- Comment fixer le prix à la main ?
- Pourquoi il n'y a pas de frais de service sur la facture du colis ?
- Que mettre si je ne connais pas le poids ?
- Quelle adresse imprime l'étiquette ?
