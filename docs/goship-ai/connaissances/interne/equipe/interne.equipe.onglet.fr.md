---
id: interne.equipe.onglet
categorie: tableau_de_bord
module: equipe
audience: interne
permission_requise: users.view
sensibilite: guide
langue: fr
titre: L'onglet Équipe : rôles, permissions, promotion sur le transport et double authentification
source: fichier_code:assets/js/admin.js
decision_requise: non
dependances:
  - onglet: equipe
  - fonction: public.changer_role
  - fonction: public.regler_promotion
  - permission: users.view
---
À quoi il sert : voir qui a accès au tableau de bord, donner les rôles, allumer la promotion sur le
transport et régler la double authentification. Qui peut quoi : voir l'équipe (users.view) ; donner un
rôle (roles.manage : administration) ; promotion et double authentification obligatoire (settings.manage :
administration).

La liste : chaque membre, son rôle et un badge s'il a inscrit un appareil pour la double
authentification. Le tableau « Ce que chaque rôle peut faire » montre la liste des permissions de chaque
rôle.

Les rôles : chaque compte a un seul rôle (client, employé, gérant, administrateur). Un rôle ne sert qu'à
lire sa liste de permissions ; la base vérifie la permission à chaque action. Par exemple, un employé
enregistre et scanne des colis mais n'encaisse pas ; un gérant encaisse, facture et voit les rapports ;
l'administration a tous les droits, dont les rôles et les réglages.

Donner un rôle : la personne crée d'abord son compte sur le site. Puis l'administration saisit son
e-mail, choisit le rôle et clique sur « Donner ce rôle ». Chaque changement est journalisé (qui, quand,
ancien et nouveau rôle). On ne peut pas changer son propre rôle. Pour retirer l'accès d'une personne
qui part, donner le rôle « Client ». Aucun autre chemin ne change un rôle, même depuis la base.

La promotion sur le transport : « Allumer ou changer la promotion » : tarif de la promotion par livre,
dernier jour (facultatif, inclus, heure de Santo Domingo ; vide = jusqu'à ce qu'on l'éteigne) et motif.
Tant qu'elle est allumée, chaque nouveau colis prend ce tarif (le formulaire du colis le propose) ; les
colis déjà enregistrés gardent leur prix. « Éteindre la promotion » revient au tarif normal.

La double authentification obligatoire : le bouton de la ligne « Double authentification obligatoire »
la rend obligatoire pour toute l'équipe (il faut être soi-même connecté avec le code ; journalisé).
Ensuite chaque membre doit inscrire son téléphone et taper le code à chaque connexion. Les permissions
des clients ne changent jamais.

Bonnes pratiques : le rôle le plus bas qui suffit ; jamais de compte partagé ; retirer l'accès le jour du
départ.

Les liens : le rôle décide des onglets visibles et de ce que la base permet partout ; la promotion
change le tarif du formulaire de l'onglet Colis et la comptabilité garde le tarif de chaque envoi ; la
double authentification s'applique à tout le tableau de bord.

Questions types :
- Comment fonctionne l'onglet Équipe ?
- Comment donner un rôle à un nouvel employé ?
- Quelle différence entre employé, gérant et administrateur ?
- Comment retirer l'accès d'un employé qui part ?
- Comment allumer une promotion ?
- Comment éteindre la promotion ?
- La promotion change-t-elle le prix des anciens colis ?
- Comment rendre la double authentification obligatoire ?
- Peut-on changer son propre rôle ?
- Où voir ce que chaque rôle peut faire ?
