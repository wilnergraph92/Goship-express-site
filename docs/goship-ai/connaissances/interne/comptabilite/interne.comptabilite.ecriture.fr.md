---
id: interne.comptabilite.ecriture
categorie: tableau_de_bord
module: comptabilite
audience: interne
permission_requise: accounting.post
sensibilite: guide
langue: fr
titre: Passer une écriture comptable à la main
source: fichier_code:assets/js/compta.js
decision_requise: non
dependances:
  - onglet: comptabilite
  - fonction: public.compta_creer_ecriture
  - fonction: public.compta_publier_ecriture
  - fonction: public.compta_extourner_ecriture
  - permission: accounting.post
  - fichier: assets/js/compta.js
---
Les factures et les paiements des clients s'écrivent tout seuls en comptabilité : n'en ressaisissez
aucun. Une écriture passée à la main sert pour le reste : des frais bancaires, une correction, des
soldes d'ouverture, une opération qui ne passe pas par une facture.

Pour passer une écriture comptable :
1. Ouvrez « Comptabilité », puis la rubrique « Écritures ».
2. Cliquez sur « Nouvelle écriture ». Le bouton n'apparaît que si votre rôle permet de passer des
   écritures.
3. Remplissez la date et le libellé, c'est-à-dire ce que représente l'écriture (par exemple « Frais
   bancaires de décembre »). Laissez la nature sur « Saisie » : « Ouverture » sert aux soldes de
   départ et n'est proposée qu'aux rôles qui gèrent la comptabilité.
4. Remplissez au moins deux lignes, quatre au plus. Pour chaque ligne, choisissez le compte dans la
   liste du plan comptable, puis la devise (DOP, USD ou HTG), puis écrivez un montant au débit OU au
   crédit, jamais les deux.
5. Vérifiez que le total des débits est égal au total des crédits.
6. Laissez cochée la case « Publier tout de suite » pour publier l'écriture, ou décochez-la pour la
   garder en brouillon. Cliquez sur « Enregistrer ».

Le choix des comptes relève du comptable : en cas de doute, demandez avant de publier. Une écriture
de plus de quatre lignes se passe en deux écritures.

Ce que la base vérifie avant de publier :
- Les débits et les crédits s'équilibrent en pesos (DOP). Une ligne en dollars ou en gourdes est
  convertie au taux de change vérifié du jour de l'écriture.
- Sans taux vérifié pour cette date, l'écriture reste en brouillon. Saisissez et vérifiez le taux
  dans « Taux de change », puis ouvrez le brouillon dans « Écritures » et cliquez sur « Publier »,
  ou utilisez « Publier ce qui attend » quand des brouillons attendent. Un brouillon n'entre dans
  aucun total.
- Un mois clôturé ne reçoit aucune écriture.
- Un compte désactivé, ou un compte qui ne reçoit qu'une seule devise, refuse la ligne : le message
  dit quelle ligne corriger.

Une écriture publiée ne se modifie ni ne s'efface. Pour la corriger, cliquez sur sa ligne dans
« Écritures », puis sur « Extourner », et écrivez le motif : l'écriture inverse l'annule, aux mêmes
taux. Passez ensuite la bonne écriture avec « Nouvelle écriture ».
