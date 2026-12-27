---
id: interne.prealertes.gerer
categorie: tableau_de_bord
module: prealertes
audience: interne
permission_requise: shipments.edit
sensibilite: guide
langue: fr
titre: Suivre, modifier et supprimer les pré-alertes
source: fichier_code:assets/js/prealertes.js
decision_requise: non
dependances:
  - onglet: prealertes
  - fonction: public.modifier_prealerte
  - fonction: public.supprimer_prealerte
---
La liste des achats annoncés par les clients, ses filtres, le passage automatique à « Reçue », et comment modifier ou supprimer une pré-alerte en attente avec un motif.

Une pré-alerte, c'est une annonce : Le client annonce un achat depuis l'application ou son espace : magasin, contenu, mode, valeur, numéro de suivi du vendeur, numéro de commande et autres numéros de suivi. Ce n'est pas encore un colis : rien n'est reçu, aucun statut n'existe. L'onglet Pré-alertes liste ces annonces ; il ne fait que les lire, sauf la modification et la suppression.

Les filtres et la recherche : La liste s'ouvre sur « En attente » ; les autres choix sont « Reçues », « Annulées » et « Toutes ». La recherche accepte le numéro de suivi, le magasin, le contenu ou le client. Le transporteur affiché (UPS, USPS, Amazon Logistics) n'apparaît que si la forme du numéro le prouve ; sinon, rien n'est deviné.

Le passage à « Reçue » : Une pré-alerte passe toute seule à « Reçue » quand un colis est enregistré pour le même client avec le même numéro de suivi (ou l'un de ses autres numéros annoncés). Le bouton « Enregistrer le colis » de la ligne ouvre le formulaire du colis déjà rempli avec la pré-alerte. On ne marque jamais une pré-alerte « Reçue » à la main : c'est l'enregistrement du colis qui le fait.

Modifier une pré-alerte : Seule une pré-alerte en attente se modifie (permission de modifier les colis). La fenêtre « Modifier la pré-alerte » reprend magasin, mode, contenu, numéro de suivi, numéro de commande, valeur et autres numéros, avec les mêmes contrôles que lorsque le client l'a créée. Le motif est facultatif et gardé au journal. Le client voit la pré-alerte modifiée dans son espace et l'application ; un numéro de suivi changé est suivi à nouveau chez le transporteur.

Supprimer une pré-alerte : La suppression demande la permission de supprimer et un motif obligatoire. Elle est refusée pour une pré-alerte déjà reçue. La pré-alerte disparaît de la liste, de l'espace du client et de l'application ; le journal d'audit en garde une copie complète avec le motif. Préférez modifier : une suppression se justifie pour un doublon ou une annonce faite par erreur.

Pas à pas :
1. Ouvrez l'onglet « Pré-alertes » ; la liste montre les pré-alertes en attente.
2. Cherchez par numéro de suivi, magasin, contenu ou client.
3. Quand le carton est là, cliquez sur « Enregistrer le colis » sur la ligne.
4. Pour corriger une annonce en attente, ouvrez sa modification et changez le champ faux.
5. Écrivez le motif, puis « Enregistrer ».
6. Pour un doublon, choisissez la suppression, écrivez le motif obligatoire et confirmez.
7. Changez le filtre sur « Reçues » pour vérifier qu'un achat a bien été rapproché.

Questions types :
- Comment modifier une pré-alerte ?
- Comment supprimer une pré-alerte ?
- Quand une pré-alerte passe à reçue ?
- Peut-on marquer une pré-alerte reçue à la main ?
- Comment chercher une pré-alerte ?
