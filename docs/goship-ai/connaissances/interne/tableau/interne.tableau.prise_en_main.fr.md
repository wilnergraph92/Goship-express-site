---
id: interne.tableau.prise_en_main
categorie: tableau_de_bord
module: apercu
audience: interne
permission_requise: shipments.view
sensibilite: guide
langue: fr
titre: Se repérer dans le tableau de bord : menu, barre du haut, recherche, alertes et réglages
source: fichier_code:admin.html
decision_requise: non
dependances:
  - fichier: admin.html
  - fichier: assets/js/admin.js
  - fichier: assets/js/inactivite.js
  - fichier: assets/js/tableau-langue.js
---
Le menu de gauche est rangé en trois groupes :
- Opérations : Vue générale, Colis, Scanner, Pré-alertes, Suivi transporteurs, Clients.
- Finance : Factures, Comptabilité, Encaissements.
- Gestion : Analytics, Rapport, Programmes, Équipe, Fiches de l'assistant, App Intelligence (visible
  seulement pour le propriétaire), puis Réglages.
Chacun ne voit que les onglets que son rôle peut ouvrir ; un groupe vide disparaît. Le chiffre à droite
d'un onglet (Colis, Pré-alertes, Clients, Factures) est un compte lu dans la base. Le bouton en haut du
menu le replie pour ne garder que les icônes. En bas : « Voir le site » et « Déconnexion ».

La barre du haut montre :
- le titre de l'onglet ouvert, la date et l'heure de l'appareil ;
- la recherche rapide : un numéro de colis, de facture, un numéro de suivi, un code-barres (un scanner
  en mode clavier peut y taper), un nom ou un téléphone, puis « Chercher ». Elle cherche partout où le
  rôle a le droit de lire, et un clic sur un résultat ouvre sa fiche ;
- « En direct » : la vue se met à jour seule ;
- « Enregistrer un colis » (si le rôle peut créer des colis) : ouvre le formulaire d'un nouveau colis
  depuis n'importe quel onglet ;
- le bouton de l'assistant de l'équipe ;
- la langue (FR, EN, ES, HT) ;
- la cloche des alertes (colis en action requise, factures en retard, etc.) ;
- le menu d'affichage : apparence claire, sombre ou système, « Personnaliser le tableau de bord »,
  « Rétablir la disposition », « Tous les réglages… », « Déconnexion » ;
- le compte : l'e-mail, le rôle, Réglages, Voir le site, Déconnexion.

La fiche d'une ligne : dans tous les tableaux, un clic (ou Entrée) sur une ligne ouvre sa fiche (colis,
client, facture, paiement, suivi…). Les actions d'un colis, d'un client ou d'une facture sont dans sa
fiche, selon le rôle. Rien ne s'y calcule : tout vient de la base.

Les fenêtres : une fenêtre (colis, facture, paiement…) ne se ferme jamais par un clic à côté. Si une
saisie est commencée, Échap, la croix ou « Annuler » demandent « Fermer sans enregistrer ? ». Après un
enregistrement réussi, la fenêtre se ferme seule. Si « Connexion perdue » apparaît, rien n'est
enregistré tant que la connexion n'est pas revenue.

Un bouton caché n'est pas la protection : la base vérifie la permission à chaque action. Le message
« non autorisé » veut dire que le rôle n'a pas ce droit, pas que le système est en panne : demandez à
un gérant ou à l'administration.

La déconnexion après inactivité : sans geste pendant le délai réglé par l'administration, le tableau
de bord déconnecte. Une minute avant, la fenêtre « Toujours là ? » propose « Rester connecté ». L'heure
du dernier geste est partagée entre les onglets du navigateur ; un ordinateur sorti de veille après le
délai se déconnecte aussitôt.

La double authentification : un code à 6 chiffres d'une application du téléphone (Google
Authenticator, Microsoft Authenticator…) en plus du mot de passe. Le bandeau « Protégez votre compte »
ou Réglages > Mon compte > « Inscrire un appareil » : scanner le QR code, taper le code, « Activer ».
L'administration peut la rendre obligatoire pour toute l'équipe (onglet Équipe).

La langue : le tableau de bord s'écrit en français ; le choix FR, EN, ES ou HT traduit l'écran. Les
noms, notes et adresses restent tels qu'ils ont été saisis ; les factures et étiquettes imprimées
gardent la langue du client.

Questions types :
- Comment se repérer dans le tableau de bord ?
- À quoi sert la barre du haut ?
- Comment marche la recherche rapide ?
- Que veut dire « En direct » ?
- Où sont les alertes ?
- Comment changer la langue du tableau de bord ?
- Comment passer en apparence sombre ?
- Pourquoi je ne vois pas certains onglets ?
- Pourquoi la base dit non autorisé ?
- Pourquoi j'ai été déconnecté ?
- Comment activer la double authentification ?
- Comment ouvrir la fiche d'une ligne ?
- Pourquoi la fenêtre ne se ferme pas ?
