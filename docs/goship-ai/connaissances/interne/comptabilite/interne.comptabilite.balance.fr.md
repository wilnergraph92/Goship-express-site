---
id: interne.comptabilite.balance
categorie: tableau_de_bord
module: comptabilite
audience: interne
permission_requise: accounting.view
sensibilite: guide
langue: fr
titre: La rubrique Balance de la comptabilité
source: fichier_code:assets/js/compta.js
decision_requise: non
dependances:
  - onglet: comptabilite
  - fonction: public.compta_balance
  - permission: accounting.view
  - fichier: assets/js/compta.js
---
La rubrique « Balance » de « Comptabilité » montre la balance de vérification de la période choisie
(« Du », « Au », puis « Appliquer »), à partir des écritures publiées seulement, en pesos (DOP).

Pour chaque compte qui a bougé : son numéro, son intitulé, sa classe (actif, passif, capitaux, produit
ou charge), le total de ses débits, le total de ses crédits et son solde. La dernière ligne donne le
total des débits et le total des crédits.

Le badge à côté de la période dit « Équilibrée » quand le total des débits égale le total des crédits,
et « Déséquilibrée » sinon. Une balance déséquilibrée ne doit jamais arriver : signalez-la à
l'administration et ouvrez la rubrique « Contrôles ».

« CSV / Excel » télécharge la balance (compte, intitulé, classe, débit, crédit, solde) pour le
comptable. Si aucune écriture n'est publiée sur la période, la rubrique le dit. Les brouillons n'y sont
jamais comptés.

Pour voir le détail d'un compte, ligne par ligne, utilisez le grand livre dans « États financiers ».
