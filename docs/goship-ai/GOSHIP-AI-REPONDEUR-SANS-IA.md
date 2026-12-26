# GoShip AI — le répondeur sans IA

> Demande du propriétaire du 26/12/2026 : « je n'ai pas de budget pour un fournisseur d'IA » ; le chat
> doit répondre avec une base de connaissances, par mots-clés. **Étape 1 autorisée le 26/12/2026 :
> « en local et en mode démo » seulement.** Rien n'est installé sur le projet d'essai E, en
> préproduction ni en production ; aucun fournisseur d'IA, aucun réseau, aucun coût.

## 1. Ce que fait le répondeur

Il prend la place du modèle d'IA dans le noyau (`outils/goship-ai/supabase/functions/_shared/repondeur.mjs`)
et ne fait que **choisir** parmi les fiches que la base a déjà trouvées pour la session
(`assistant_rechercher_connaissances` : fiches VERIFIED, audiences du contexte, permissions, langue avec
repli sur le français). Il ne reformule rien et n'invente rien. Quatre réponses possibles :

| Décision | Quand | Ce que voit la personne |
|---|---|---|
| `reponse` | une fiche est sûre (score ≥ 0,5) et assez loin devant la suivante (écart ≥ 0,15) | le **texte approuvé** de la fiche, tel quel, sous son titre ; son bloc de questions types est retiré |
| `choix` | plusieurs fiches sont proches, ou une seule fiche peu sûre (score entre 0,3 et 0,5) | une phrase et un bouton par fiche (trois au plus) ; un clic pose le titre comme question |
| `aucune` | aucune fiche n'atteint 0,3 | une phrase honnête ; le bouton « Parler à une personne » est mis en avant |
| `suivi` | la question porte un numéro de colis GoShip (`GSE-<chiffres>-HT/DO/US`) | un lien vers la page de suivi du site (`index.html?suivi=…`) ; un code client `GSE-1234` n'en est pas un |

**Le score** d'une fiche (de 0 à 1,25) se calcule ainsi :

- la part des mots utiles de la question que la fiche couvre : un mot du titre ou d'une question type compte 1, un mot du texte seul compte 0,6 ;
- plus 0,25 × la ressemblance avec la question type (ou le titre) la plus proche.

Les mots utiles sont mis sans accents, font au moins trois lettres et excluent les mots vides des quatre langues. Deux mots se valent quand ils sont égaux ou quand le plus court (quatre lettres au moins) commence le plus long : « tarif » et « tarifs », « annonce » et « annoncer ».

**Les phrases** du répondeur (choix, aucune réponse, suivi) existent dans les quatre langues. Le créole et
l'espagnol sont des brouillons, à faire relire par des locuteurs avant toute mise en service, comme les
autres messages du serveur (`langue.mjs`).

## 2. Les questions types (les « mots-clés »)

Une fiche peut finir par un bloc de questions types. Il fait partie du texte **approuvé avec la fiche** : le propriétaire voit et valide les mots-clés.

```
Questions types :
- Combien coûte le transport ?
- How much does shipping cost?
- ¿Cuánto cuesta el envío?
```

Le bloc sert trois fois :

- la recherche de la base le lit, car il fait partie du texte indexé ;
- le répondeur lui donne le poids du titre ;
- le modèle d'IA, s'il vient un jour, le lit aussi.

Il est retiré du texte montré à la personne. Une question écrite en anglais ou en espagnol dans une fiche française fait trouver cette fiche sans traduction.

`connaissances.py verifier` contrôle le bloc :

- il commence par une ligne qui n'est que son en-tête, dans l'une des quatre langues ;
- chaque ligne commence par « - » et compte 3 à 200 caractères ;
- il compte 25 lignes au plus et termine la fiche ;
- une fiche n'est jamais faite que de ce bloc.

Ajoutées le 26/12/2026 (en français, anglais et espagnol), **à valider par le propriétaire** comme le
reste des fiches :

| Fiche | Statut |
|---|---|
| `public.adresse_miami.fonctionnement` | publique, déjà approuvée sur E avant ce changement : la nouvelle version devra l'être à son tour |
| `client.achats.annoncer`, `client.achats.statuts` | mêmes remarques |
| `client.tarifs.transport` | **sensible**, jamais approuvée ; le bloc ne touche à aucun montant (repères `{{…}}` inchangés) |

**Le créole n'est pas écrit** : les lignes en créole reviennent à un locuteur natif. Le répondeur trouve
déjà « Kijan pou m fè yon pre-alèt ? » par les mots communs (« pre », « alerte »), mais pas une question
en créole sans mot commun avec la fiche.

## 3. Où il est branché

| Endroit | Branchement |
|---|---|
| Fonctions Edge (`serveur.mjs`) | `GOSHIP_AI_FOURNISSEUR=repondeur`. Sans réseau ni clé, il n'est pas limité à la pile locale comme les fournisseurs d'IA. **Le poser sur E ou en production reste une décision écrite du propriétaire** (variable d'environnement puis déploiement) : rien n'est fait. Sans la variable, le modèle reste `modeleAbsent` (MODEL_UNAVAILABLE), comme avant. |
| Noyau (`noyau.mjs`) | seul le répondeur (`repondeur: true`) reçoit la question et les fiches, et aucun outil ; les modèles d'IA reçoivent exactement ce qu'ils recevaient (le banc le vérifie). Sa décision est **revérifiée** (`decisionRepondeur`) : genre connu, fiches rendues par la base à CETTE session, titres de la base, numéro de colis bien formé. La réponse porte `repondeur` (la décision) et ses `sources` suivent la décision. |
| Mode démo (`api.js`) | `assistantClientDemo` répond par une copie ES5 du répondeur (`REPONDEUR`). Elle lit `outils/goship-ai/connaissances-demo.js`, généré par `connaissances.py demo` et jamais publié. Elle sert au visiteur les fiches publiques seulement, et au compte connecté les fiches publiques et clients, dans sa langue ou en français. Les repères sont remplis avec les tarifs de la démo. La recherche plein texte de la base n'y est pas simulée : le répondeur trie lui-même ces fiches. |
| Fenêtre du chat (`assistant-client.js`) | titre de la fiche au-dessus du texte, boutons de choix, lien de suivi, « Parler à une personne » mis en avant quand il n'y a pas de réponse. Nouveau texte : `assistant-voir-suivi` ; texte de démonstration complété (`assistant-demo`), traduits dans les trois langues. |

## 4. Preuves (26/12/2026, en local)

| Banc | Résultat |
|---|---|
| `essai-goship-ai-repondeur.mjs` (nouveau, CI) : module, 20 questions de référence sur les fiches du dépôt, copie démo identique au module (mots, scores, décisions, textes, 4 langues, 3 listes de fiches), noyau avec base doublure (aucun réseau hors de la base, décision revérifiée), serveur (local et hébergé, sans clé), atelier | 18/18 |
| `essai-assistant-client-navigateur.mjs` (Chromium, mode démo, Supabase coupé) : section G nouvelle (choix cliquables, aucune réponse, lien de suivi, tarifs remplis) ; B, C, E mis à jour | 36/36 |
| `essai-goship-ai-noyau.mjs`, `-fournisseurs`, `-ollama`, `-comparer` (non-régression) | 41/41, 14/14, 8/8, 7/7 |
| `essai-goship-ai-connaissances.py` (base jetable, PostgREST 12.2.3) | 186/186 ; jeu de questions : fr 12/13, en 12/12, es 12/12 |
| `essai-goship-ai-client.py`, `essai-goship-ai-synchro.py` | 178/178, 127/127 |
| `connaissances.py verifier`, `relecture.py verifier` | 6 fiches, 0 erreur ; document de relecture régénéré |

Un contrôle de la recherche a été corrigé, pas affaibli. « Le lexique ne joue que dans sa langue » cherchait en français des mots anglais (« purchase carrier ») que les questions types écrivent maintenant dans une fiche. Il prend désormais trois mots du lexique qu'aucune fiche n'écrit (« courier warehouse seller »). Il vérifie aussi qu'en anglais, ces mêmes mots trouvent leur fiche.

## 5. Limites

- **Pas de compréhension**. Une question mal orthographiée ou sans mot commun avec une fiche n'a pas de réponse, et elle est envoyée vers une personne. Une faute courante se corrige en l'ajoutant aux questions types.
- **La qualité dépend du contenu**. Il n'y a que six fiches, dont quatre pour les clients et les visiteurs. Rédiger les autres depuis la FAQ et les pages du site, c'est l'étape 2.
- **Pas d'historique**. Chaque question est traitée seule ; le répondeur ne tient pas compte de la conversation.
- **Le suivi est un lien**. Le répondeur n'appelle pas l'outil `suivre_colis` : la page de suivi du site affiche déjà les étapes, dans les quatre langues.

## 6. Suite (chaque étape a son autorisation écrite)

1. **Étape 2** : rédiger les fiches en brouillon (FAQ, tarifs, adresse, délais, douane, livraison) avec leurs questions types ; relecture et approbation par le propriétaire, créole par un locuteur natif.
2. **Étape 3** : sur E, installer les fiches approuvées, poser `GOSHIP_AI_FOURNISSEUR=repondeur`, redéployer `assistant-client` et éprouver.
3. Production : décision écrite du propriétaire, après E.
