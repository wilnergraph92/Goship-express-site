---
id: interne.apercu.onglet
categorie: tableau_de_bord
module: apercu
audience: interne
permission_requise: shipments.view
sensibilite: guide
langue: fr
titre: L'onglet Vue générale : ce qu'il montre, ses filtres et ses liens
source: fichier_code:assets/js/admin.js
decision_requise: non
dependances:
  - onglet: apercu
  - fonction: public.vue_generale
  - fonction: public.colis_a_traiter
  - permission: shipments.view
---
À quoi il sert : la Vue générale est l'onglet d'ouverture. Elle dit ce qui se passe maintenant, tel que
la base le compte. Pour comparer une période à la précédente, c'est l'onglet Analytics.
Qui l'ouvre : tout rôle qui peut voir les colis. Chaque bloc n'apparaît que si le rôle peut le lire :
un employé ne voit pas les blocs d'argent.

Les blocs : colis reçus, colis livrés, en cours, poids reçu, facturé sur la période (facturé et
encaissé), règlement des factures, destinations les plus actives, clients, à surveiller, dernière
activité, colis par statut, chaîne logistique, performance des routes, villes de destination, colis à
traiter, poste de scan, derniers paiements reçus. Chaque chiffre est comparé à la période précédente
(par exemple « +125 % par rapport au 29/10 - 27/11 »).

Tous les chiffres viennent de la base : la page n'additionne rien. Une donnée que la base ne suit pas
n'a pas de case plutôt qu'un zéro trompeur (par exemple, aucune marge n'est montrée ici). Un scan
échoué n'est jamais enregistré, donc jamais compté.

La période : aujourd'hui, 7 derniers jours, 30 derniers jours, ce mois-ci, mois précédent, cette année
ou « Personnalisée… » (Du, Au, puis « Appliquer »). Les jours sont ceux de Santo Domingo. La période à
l'ouverture se choisit dans Réglages > Affichage.
Le direct : « En direct » relit la vue seule ; « Suspendre le direct » la fige ; « Actualiser » la relit.

Les filtres : Pays (Haïti, Santo Domingo, USA), Destination (les villes que les colis vers ce pays
portent vraiment, jamais une ville sans colis ; choisir d'abord un pays), Mode (aérien, maritime,
terrestre), Statut et Agence. L'agence USA, ce sont les colis au dépôt de Miami (reçus ou emballés) ;
Haïti ou Santo Domingo, les colis arrivés dans le pays (distribution, succursale, disponible). Les
filtres recalculent les parties qui se comptent en colis (colis, activité, comparaison, routes) ;
l'argent, les clients, le scanner et les alertes restent entiers. « Effacer les filtres » revient à la
vue complète.

Les colis à traiter : deux listes, « Action requise » (colis bloqués qui attendent une décision) et
« Sans mouvement depuis » 3, 7, 14 ou 30 jours (le seuil par défaut se règle dans Réglages). Un clic
sur une ligne ouvre la fiche du colis, où l'on met à jour le statut. À traiter chaque jour.

Personnaliser : menu d'affichage > « Personnaliser le tableau de bord » montre, cache et range les
blocs ; « Rétablir la disposition » revient à l'ordre d'origine. Cette disposition reste sur l'appareil
et ne change rien pour les collègues.

Les liens : les colis à traiter et « À surveiller » mènent à l'onglet Colis ; le facturé et les
paiements reçus viennent des factures et paiements (onglet Factures) ; la cloche reprend les alertes.

Questions types :
- Comment fonctionne la vue générale ?
- Que montre la vue générale ?
- Comment changer la période de la vue générale ?
- Comment filtrer par pays, destination ou agence ?
- Que veut dire l'agence USA ?
- Pourquoi je ne vois pas les montants ?
- Que sont les colis à traiter ?
- Que veut dire sans mouvement depuis ?
- Comment personnaliser les blocs de la vue générale ?
- Comment suspendre le direct ?
- Que veut dire le pourcentage par rapport à la période précédente ?
