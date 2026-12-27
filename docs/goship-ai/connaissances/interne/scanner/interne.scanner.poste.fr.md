---
id: interne.scanner.poste
categorie: tableau_de_bord
module: scanner
audience: interne
permission_requise: shipments.scan
sensibilite: guide
langue: fr
titre: Utiliser le poste de scan
source: fichier_code:outils/generateur/pages/admin.html
decision_requise: non
dependances:
  - onglet: scanner
  - fonction: public.scanner_colis
  - fonction: public.scanner_operation
  - permission: shipments.scan
  - fichier: assets/js/scanner.js
---
L'onglet « Poste de scan » du tableau de bord lit l'étiquette d'un colis : le code-barres (le numéro du
colis) ou le QR code. On peut aussi taper le numéro. Un scanner USB ou Bluetooth en mode clavier n'a
rien à installer : scannez un code pour le vérifier.

Avant de commencer, choisissez le lieu de ce poste. Le mode « Consulter, puis choisir l'opération »
affiche, à chaque scan, le colis et les opérations permises ; vous choisissez ensuite l'opération. Les
derniers scans restent affichés à côté ; la case « Son » règle le son des lectures.

Le statut d'un colis ne change que par une opération enregistrée : la base applique ses règles, et une
opération refusée affiche sa raison. Un même scan renvoyé après une coupure de réseau n'est pas
enregistré deux fois.

Un numéro de suivi de vendeur qui ne correspond à aucun colis : le poste montre les pré-alertes en
attente qui portent ce numéro. En choisir une ouvre le formulaire de colis déjà rempli.
