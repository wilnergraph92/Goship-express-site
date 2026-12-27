---
id: interne.connaissances.onglet
categorie: tableau_de_bord
module: connaissances
audience: interne
permission_requise: settings.manage
sensibilite: guide
langue: fr
titre: L'onglet Fiches de l'assistant : relire, approuver, modifier, retirer, importer les fiches et les modules
source: fichier_code:assets/js/connaissances.js
decision_requise: non
dependances:
  - onglet: connaissances
  - fonction: public.connaissance_approuver
  - fonction: public.connaissances_ecarts_lot
  - fichier: assets/js/formation-modules.js
---
À quoi il sert : décider de ce que l'assistant a le droit de dire. L'assistant des clients et celui de
l'équipe ne répondent qu'avec des fiches approuvées ici ; l'assistant de l'équipe ne sert que les
modules de formation approuvés ici. Qui l'ouvre : la permission de gérer les réglages (settings.manage :
administration). Une fiche sensible (prix, règle de l'entreprise) ne s'approuve ou ne se retire que par
un titulaire propriétaire.

Une fiche : un texte sur un sujet, pour un public (public, client ou équipe, avec la permission
nécessaire pour l'équipe), une classe (guide, procédure, sensible), une langue, une source et l'état de
sa version (en attente, vérifiée, refusée, retirée). Une fiche est répétée telle quelle par
l'assistant : la lire en entier avant de l'approuver. Les repères entre doubles accolades sont remplacés
par la valeur du jour (par exemple le tarif en vigueur) : les garder tels quels.

La liste à revoir : chaque fiche en attente, pour qui, sa classe, sa langue, sa date et son état. Un clic
ouvre la fenêtre : texte, source, contrôles automatiques. « Approuver » ou « Refuser » demandent un motif ;
une fiche qui porte un prix ou une règle demande aussi la référence de la décision écrite, sans accents
ni guillemets (par exemple « Decision proprietaire 26/12/2026 »). Approuver une nouvelle version retire
d'office l'ancienne.

Modifier : « Modifier » écrit une nouvelle version, qui passe les contrôles automatiques puis attend
d'être approuvée. L'auteur d'une version ne l'approuve pas lui-même, sauf le titulaire propriétaire.
Jamais d'adresse e-mail, de téléphone ni de code client dans une fiche.

Versions approuvées : fiche par fiche, la version servie (la plus récente de chaque langue) et celles
qu'elle remplace. « Retirer » arrête de servir une version (motif obligatoire, journalisé ; fiche
sensible : le titulaire propriétaire).

Mises à jour du site (« préparer puis approuver ») : les fiches sont écrites avec le site et publiées
avec lui. L'encart compare les fiches publiées à la base : nouvelle, modifiée, modifiée ici (une version
écrite à l'écran, jamais cochée d'office) ou identique. « Importer les fiches cochées » (motif
obligatoire) les met EN ATTENTE : rien n'est servi avant l'approbation. L'encart reste caché si la base
n'a pas cette fonction.

Les modules de formation : en bas de l'onglet, combien de modules sont servis et combien attendent.
« Importer les modules » transmet les modules publiés avec le site ; ils arrivent en brouillon. Un clic
sur un module montre le résumé, les leçons, les étapes et leur pourquoi, le cas pratique, chaque question
avec sa bonne réponse et son explication. « Approuver » le rend visible dans Apprendre, Guider et
S'entraîner pour les rôles concernés ; « Refuser » le retire. Motif d'au moins 5 caractères.

La santé : l'onglet signale les fiches dont une dépendance a disparu ou qui ne peuvent pas être servies.

Les liens : ce qui est approuvé ici est ce que lit le panneau de l'assistant (bouton de la barre du
haut) et la fenêtre « Poser une question » du site et de Mon compte.

Questions types :
- Comment fonctionne l'onglet Fiches de l'assistant ?
- Comment approuver une fiche ?
- Comment refuser une fiche ?
- Comment modifier une fiche de l'assistant ?
- Qui peut approuver une fiche sensible ?
- Comment retirer une fiche approuvée ?
- Comment importer les nouvelles fiches du site ?
- Que veut dire modifiée ici ?
- Comment approuver un module de formation ?
- Pourquoi l'assistant ne répond pas à ma question ?
- Pourquoi je ne peux pas approuver ma propre version ?
