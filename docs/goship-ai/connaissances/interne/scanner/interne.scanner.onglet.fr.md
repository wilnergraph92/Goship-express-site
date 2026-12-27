---
id: interne.scanner.onglet
categorie: tableau_de_bord
module: scanner
audience: interne
permission_requise: shipments.scan
sensibilite: guide
langue: fr
titre: L'onglet Scanner en détail : codes lus, modes, opérations, messages et coupures de réseau
source: fichier_code:assets/js/scanner.js
decision_requise: non
dependances:
  - onglet: scanner
  - fonction: public.scanner_colis
  - fonction: public.scanner_operation
  - permission: shipments.scan
---
À quoi il sert : enregistrer les étapes des colis à la chaîne, avec un lecteur de codes, à la réception,
au chargement, à l'arrivée et à la remise. Qui l'ouvre : la permission de scanner (shipments.scan).
Le poste n'est qu'une porte de plus vers la même opération que la fenêtre « Mettre à jour » de la fiche
d'un colis : aucune règle n'y vit, la base décide.

Ce que lit le poste : le code-barres de l'étiquette GoShip (le numéro du colis), le QR code de
l'étiquette (le lien de suivi) et le numéro de suivi du vendeur imprimé sur le carton (principal ou
associé). Un scanner USB ou Bluetooth en mode clavier n'a rien à installer. On peut aussi taper le
numéro et cliquer sur « Rechercher ». Un code illisible est refusé tout de suite (« CODE INVALIDE »)
sans rien demander à la base.

Les réglages du poste : « Lieu de ce poste » (l'agence où l'on scanne, obligatoire pour « Disponible »,
car le client lit où retirer son colis) et « Son » (un bip différent pour un succès, une information,
une erreur). Ils restent sur cet ordinateur ; Réglages > Poste de scan les montre. Dans l'application
de bureau, chaque scan porte aussi le nom du poste.

Les modes : « Consulter » (par défaut) affiche le colis et les opérations que la base permet ; on
choisit puis « Confirmer ». À utiliser pour un colis isolé, pour « Action requise » (une raison) et
« Action résolue » (une décision). Les modes « Rapide : … à chaque scan » enregistrent la même
opération pour chaque colis scanné, sans confirmation (par exemple tout un chargement) ; ils
n'existent pas pour « Action requise » et « Action résolue ». Revenir à « Consulter » après le lot.

Les opérations publiques (vues par le client) : Emballé, Expédié (embarqué), Arrivé au centre de
distribution, Transféré à la succursale, Disponible, Livré, Action requise, Action résolue. Les
opérations internes (jamais montrées au client), seulement tant que le colis est reçu ou emballé :
Inspecté, Consolidé, Chargé. Une consultation n'écrit rien.

Les messages : COLIS TROUVÉ ; COLIS DÉJÀ LIVRÉ ou ACTION REQUISE (lire la fiche avant d'agir) ; COLIS
INTROUVABLE ; PAS ENCORE DE COLIS : PRÉ-ALERTE TROUVÉE (enregistrer le colis depuis l'annonce) ;
PLUSIEURS PRÉ-ALERTES (choisir le bon client) ; ACTION NON AUTORISÉE (le rôle n'a pas ce droit) ; DÉJÀ
FAIT (rien de neuf n'est écrit). « Derniers scans » garde la liste des scans de la session.

Après une coupure de réseau : chaque opération porte une clé unique ; renvoyée, la base rend le
résultat déjà enregistré sans jamais écrire deux fois. Ne pas rescanner avec une autre opération tant
qu'on ne sait pas si la première est passée : lire la fiche du colis. Un scan échoué n'est jamais
enregistré ni compté.

Les liens : l'opération change le colis dans l'onglet Colis et son historique ; elle prévient le client
pour une étape publique ; une pré-alerte trouvée ouvre le formulaire du colis rempli (onglet
Pré-alertes) ; les scans sont comptés dans la Vue générale (bloc Poste de scan) et le module Scanner
d'Analytics. Les étiquettes ne changent pas pour le poste : il relit celles déjà imprimées.

Questions types :
- Comment fonctionne l'onglet Scanner ?
- Quels codes lit le poste de scan ?
- Faut-il installer le scanner ?
- À quoi sert le lieu de ce poste ?
- Quelle différence entre le mode Consulter et le mode Rapide ?
- Quelles opérations sont internes ?
- Que veut dire DÉJÀ FAIT ?
- Que faire si le poste dit PRÉ-ALERTE TROUVÉE ?
- Que faire après une coupure de réseau pendant un scan ?
- Pourquoi CODE INVALIDE ?
