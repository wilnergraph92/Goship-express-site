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
2. **Étape 3** : sur E, installer les fiches approuvées, poser `GOSHIP_AI_FOURNISSEUR=repondeur`, redéployer `assistant-client` et éprouver. **Faite le 26/12/2026** (section 8).
3. Production : décision écrite du propriétaire, après E.

## 7. Étape 2 : les fiches rédigées en brouillon (26/12/2026)

> Autorisée le 26/12/2026 : « commence l'étape 2 : rédige les fiches en brouillon ». Les fiches sont dans
> le dépôt, et rien n'est importé nulle part : ni sur E, ni en préproduction, ni en production. L'envoi
> automatique vers E reste éteint (`SYNCHRO_CONNAISSANCES` n'est pas posée). Une fiche du dépôt n'a
> aucun statut : importée, elle serait au plus « à valider », et seule une personne habilitée peut
> l'approuver.

Huit fiches publiques (visiteurs et clients), en français, tirées **mot pour mot ou presque** des pages
du site. Rien n'y est inventé : chaque phrase vient de la FAQ, des pages « Tarifs », « Envoi vers
Haïti », « Envoi vers la République dominicaine » ou « Marchandises dangereuses ». Chaque fiche porte ses
questions types en français, en anglais et en espagnol ; **aucune ligne en créole**, réservée à un
locuteur natif.

| Fiche | Classe | Source | À trancher par le propriétaire |
|---|---|---|---|
| `public.tarifs.prix` | **sensible** (tarifs) | page « Tarifs » | contenu ; aucun montant écrit (`{{tarif_par_livre}}`, `{{frais_service}}`) ; le devis des entreprises est dit « sur demande » (voir ci-dessous) |
| `public.delais.envoi` | guide, `decision_requise` | FAQ, pages des destinations | **les délais ne sont pas écrits** (voir ci-dessous) : la fiche renvoie aux pages du site |
| `public.douane.dedouanement` | guide | FAQ | contenu |
| `public.interdits.marchandises` | **sensible** (politique) | page « Marchandises dangereuses » | contenu ; et la réponse aux questions précises que posent les clients (parfum, téléphone, batteries) : la fiche ne dit que ce que dit la page, liste et « demandez-nous » |
| `public.livraison.zones` | guide | FAQ, pages des destinations | contenu |
| `public.suivi.colis` | guide | FAQ | contenu ; la phrase « livré chez le transporteur mais pas dans mon compte » reprend la fiche `client.achats.statuts` |
| `public.assurance.couverture` | guide, `decision_requise` | FAQ, page « Tarifs » | ce que couvre exactement la « couverture de base » : le site ne le dit pas, la fiche non plus |
| `public.contact.joindre` | guide | FAQ | le numéro et l'adresse e-mail ne sont pas dans la fiche (l'atelier refuse tout numéro ou e-mail) : elle renvoie à la page « Contact » |

**Ce que les fiches ne disent pas, faute de repère vivant.** Les règles de l'atelier interdisent d'écrire en dur un délai ou une durée dans une fiche de
tarifs, de livraison, de suivi, de services ou de douane. Seuls trois repères existent dans le registre des faits : le tarif par livre, le tarif normal et
les frais de service. Ne sont donc pas écrits : les délais par avion et par bateau, la durée de la garde gratuite des colis à Miami, le délai
d'enregistrement à l'entrepôt, le délai du devis des entreprises et la durée de validité de leur tarif. **Décision attendue** : soit ajouter ces faits au
registre (une valeur réglée dans la base, lue par la fiche comme les tarifs ; c'est un changement SQL, avec sa propre autorisation), soit garder le renvoi
aux pages du site.

**La fiche client des tarifs.** Ses questions types ont été recentrées sur le prix d'un colis et de sa facture (« Comment est calculé le prix de mon
colis ? »). Les questions générales sur les prix vont à la fiche publique, que les clients voient aussi. Sans ce changement, un client recevait un choix
entre deux fiches presque identiques. Son texte n'a pas changé.

**Mesure du répondeur** (banc `essai-goship-ai-repondeur.mjs`, 32 questions de référence au lieu de 20) : chaque nouvelle fiche répond à ses questions
types en français, anglais et espagnol. Les questions hors sujet n'ont toujours pas de réponse. Le code du répondeur n'a pas changé.

Restent des choix plutôt qu'une réponse directe :
- « Où est mon colis ? » : le seul mot utile est « colis », que portent plusieurs fiches. La fiche du suivi est proposée en premier.
- « Quels colis ne pouvez-vous pas transporter ? » : la fiche des interdits est proposée en premier.
- « Livrez-vous au Cap-Haïtien ? » : la fiche de la livraison est proposée en premier.
- « frais de service » pour un client connecté : les deux fiches des tarifs sont proposées.

**Deux bancs adaptés, sans rien affaiblir.** `essai-goship-ai-connaissances.py` et `essai-goship-ai-synchro.py` approuvaient, pour leur mesure, toutes les
fiches du dépôt qui ne sont pas sensibles. Deux des nouvelles fiches, non sensibles mais `decision_requise`, sont refusées sans décision écrite
(`DECISION_REQUIRED`), ce qui est voulu. Les deux bancs les laissent désormais en attente, comme les fiches sensibles. Le premier vérifie en plus que ce refus a
bien lieu. Résultats : 187/187 et 127/127. La mesure de non-régression de la CI donne 36 questions justes sur 38, sur l'arbre de travail comme sur `HEAD`. Les
autres bancs repassent : `essai-goship-ai-client.py` 178/178, le répondeur 18/18 et le navigateur 36/36.

## 8. Étape 3 : le répondeur sur le projet d'essai E (26/12/2026)

> Autorisée le 26/12/2026 : « commence l'étape 3 sur E ». Le propriétaire a précisé : les 7 fiches sans décision, les
> deux assistants, les deux fichiers SQL. Puis : « lance les essais sur E ». **E seulement.** Le détail et les preuves
> sont dans `GOSHIP-AI-ESSAIS-PROJET-ESSAI.md`, section 44.

- **SQL** : le noyau et la base de connaissances sont à jour de `main`. 105 fonctions ont été comparées, toutes
  identiques au dépôt.
- **Fiches** : les fiches du dépôt ont été importées. 7 ont été approuvées : douane, livraison, suivi, contact, adresse
  à Miami, et les nouvelles versions des 2 fiches « achats ». Elles s'ajoutent aux 2 fiches internes : **9 fiches
  vérifiées**. Le prix, les interdits et le tarif client attendent le propriétaire titulaire. Les délais et
  l'assurance attendent une décision.
- **Fonctions** : `assistant-client` et `assistant-equipe` sont en version 5. Leurs 30 fichiers sont identiques au
  dépôt. `GOSHIP_AI_FOURNISSEUR=repondeur` a été posée par le propriétaire dans le tableau de bord.
- **Essais par la vraie API : 34/34.** Chaque public reçoit sa fiche : visiteur, client et équipe. Aucune fiche en
  attente n'a été servie, ni aucune fiche hors de son audience. Le lien de suivi, « aucune réponse » et les refus
  fonctionnent. Les **20 textes rendus sont, mot pour mot, ceux des fiches approuvées**.

**Ce qui reste à régler**

- **Les réponses voisines.** Une question sans fiche approuvée peut recevoir une fiche voisine. Par exemple,
  « Combien coûte un envoi ? » rend la fiche de la douane. Approuver les fiches du prix et des délais devrait régler
  l'essentiel. Sinon, il faudra changer le répondeur (un choix plutôt qu'une réponse quand la fiche ne couvre qu'une
  partie de la question), avec sa propre autorisation.
- **Pas de traduction.** Une question en anglais reçoit le texte français. Aucune traduction n'est approuvée.
- **La suite.** Rien n'est fait en production. Il faut la décision écrite du propriétaire, puis les drapeaux du site
  (`assistantClient`). L'anti-robot reste à décider avant d'ouvrir le canal des visiteurs ailleurs que sur E.

## 9. L'écran « Fiches de l'assistant » (26/12/2026, local et démo)

En production comme sur E, une fiche importée attend qu'une **vraie session** l'approuve. Sur E, un compte
synthétique a servi d'administrateur ; en production, il n'y en aura pas. Personne ne se fait passer pour le
propriétaire. Le tableau de bord a donc un onglet de plus : **Fiches de l'assistant** (`admin.html#connaissances`,
`assets/js/connaissances.js`). Il n'est montré qu'avec `settings.manage`, et ce n'est qu'un masquage : la base décide.

- **La liste** vient de `connaissances_a_revoir` : les versions en attente, les fiches sensibles d'abord. La ligne du
  haut vient de `connaissances_sante` (approuvées, en attente, refusées).
- **La fenêtre d'une fiche** lit `connaissance_fiche` et montre le texte que l'assistant répétera, mot pour mot.
  Seules les coupures de ligne du dépôt sont jointes, pour qu'on lise des phrases entières. La fenêtre montre aussi
  la source et les contrôles en échec.
- **« Approuver »** appelle `connaissance_approuver`. Le motif est obligatoire pour une fiche sensible. La référence
  d'une décision écrite est obligatoire pour une fiche sensible ou qui porte une règle (`decision_requise`).
  **Elle n'accepte ni accents ni guillemets** (contrainte de la colonne `reference_decision` : lettres, chiffres,
  espaces et `. / _ - : #`, 5 à 200 signes). Par exemple : `Decision proprietaire 26/12/2026`. La page le vérifie
  avant l'envoi et le dit ; sans cela, la base rendrait un refus général (« Approbation refusée par les règles de la
  base »).
- **« Refuser »** appelle `connaissance_refuser`, avec un motif obligatoire.
- **Une fiche sensible** (prix, interdits, tarif client) ne s'approuve ou ne se refuse que par le titulaire
  propriétaire, connecté avec son code (session `aal2`). La fenêtre le dit, et la base refuse toute autre session
  avec sa propre phrase.
- **« Modifier »** (ajouté le 26/12/2026, à la demande du propriétaire) n'écrit jamais par-dessus une version : le
  contenu d'une version ne change pas, la base le refuse. La fenêtre passe en écriture (titre et texte, avec les
  coupures du dépôt jointes). « Enregistrer et soumettre » appelle `connaissance_rediger` (une **nouvelle** version
  brouillon, dont la personne connectée est l'auteur, même source, même `decision_requise`), puis
  `connaissance_soumettre` (contrôles automatiques : données personnelles, données vivantes, repères, audience,
  consigne, traduction). Si les contrôles passent, elle est en attente et l'ancienne, si elle était en attente, est
  refusée (« Remplacée par la version N »), pour qu'elle ne puisse plus être approuvée par erreur. Sinon la nouvelle
  reste brouillon, la fenêtre dit pourquoi, et l'ancienne n'est pas touchée. Aucune fonction SQL n'a changé.
  **Conséquence voulue par la base : l'auteur d'une version ne l'approuve jamais** (`SELF_APPROVAL`). Une fiche
  modifiée doit être approuvée par une autre personne habilitée ; une fiche sensible, par un titulaire propriétaire
  autre que son auteur, avec son code. Refuser l'ancienne version d'une fiche sensible demande aussi le propriétaire
  avec son code : sinon elle reste en attente, et le message le dit. Une modification faite à l'écran n'est pas
  recopiée dans le dépôt (`docs/goship-ai/connaissances/`).
- **Ce que la base vérifie** : le droit, le statut, le motif et la référence, l'auto-approbation, les contrôles
  automatiques. Elle journalise chaque décision. La page n'en reprend que ce qui évite un aller-retour inutile.
- **La copie démo** (`connaissancesDemo` d'`api.js`) lit `outils/goship-ai/connaissances-demo.js`. Cette copie
  porte maintenant la classe et `decision_requise` de chaque fiche. La démo a les mêmes refus et les mêmes phrases
  que la base. Elle n'a pas de propriétaire : une fiche sensible y est toujours refusée. Les décisions restent dans
  le navigateur, comme les versions écrites par « Modifier ». L'auto-approbation et la forme de la référence y
  sont simulées ; les contrôles automatiques non (la démo soumet toujours).
- **Preuves** : `essai-connaissances-navigateur.mjs` passe 48 vérifications sur 48. Il éprouve qui voit l'onglet,
  la liste, une fiche qui porte une règle (et une référence avec accents, refusée), une approbation, un refus, une
  fiche sensible, et « Modifier » (nouvelle version, ancienne refusée, auto-approbation refusée, fiche sensible). Il vérifie aussi
  l'anglais, l'apparence sombre et le téléphone. Aucune donnée d'exploitation n'est touchée, aucune requête ne part
  vers Supabase, et il n'y a aucune erreur JavaScript. Les essais démo de la CI, le répondeur et `connaissances.py
  verifier` passent toujours.

**En production**, l'écran sert une fois le site publié. Il faut d'abord fusionner la PR, avec son autorisation. Le
propriétaire, connecté avec son code, devra alors :

1. approuver les 11 fiches ordinaires (référence de décision pour les délais et l'assurance, sans accents :
   `Decision proprietaire 26/12/2026`) ;
2. approuver ou refuser les 3 fiches sensibles ;
3. refuser la version 1 de `public.tarifs.prix`, une faute de frappe dans la question espagnole, remplacée par la
   version 2.


## 10. Étape 4 : le répondeur en production (26/12/2026)

> Autorisation écrite du propriétaire (26/12/2026) : mise en production, installation et essais, drapeau du site pour
> les clients connectés seulement ; les visiteurs une fois l'anti-robot en place. Le SQL de GoShip AI, les
> permissions `support.*` et `db-pre-request` ont été installés plus tôt le même jour, et les 14 fiches importées en
> attente.

**Fonctions Edge.** Production vide au départ (aucune fonction). Le déploiement par l'outil MCP a échoué trois fois à
l'assemblage (envoi incomplet : 15 fichiers, environ 135 Ko par fonction) ; rien n'a été mis en ligne. Le propriétaire
a déployé depuis son ordinateur avec la CLI Supabase, dans une copie de travail séparée (`git worktree --detach`) pour
ne toucher ni sa branche ni ses fichiers non suivis :

```bash
npx supabase functions deploy assistant-client assistant-equipe --project-ref gpfdyslysqjmojgzggib --use-api
```

Une première fois depuis une référence `origin/main` restée ancienne (PR 124, 10 fichiers par fonction, sans le
répondeur) : inerte, aucun réglage n'était posé. Puis depuis le commit exact `385a6dd` (PR 136) : version **2** des
deux fonctions, `verify_jwt` vrai, 15 fichiers chacune. **Code déployé relu par l'API de Supabase, empreintes SHA-256
comparées au dépôt : 30/30 fichiers identiques.** Leçon : déployer depuis un numéro de commit vérifié
(`git log --oneline -1`), jamais depuis `origin/main` d'une copie qu'on n'a pas mise à jour.

**Réglages** (posés par le propriétaire, Edge Functions > Secrets) : `GOSHIP_AI_FOURNISSEUR=repondeur`,
`GOSHIP_AI_ORIGINES=https://goshipexpress.net,https://www.goshipexpress.net`. Aucun autre : ni
`GOSHIP_CANAL_VISITEUR_SECRET`, ni fournisseur d'IA.

**Fiches à cette date** : 7 VERIFIED (`public.suivi.colis`, `public.contact.joindre`,
`public.adresse_miami.fonctionnement`, `client.achats.annoncer`, `client.achats.statuts`,
`interne.prealertes.traiter`, `interne.scanner.poste`), approuvées par le propriétaire dans l'écran « Fiches de
l'assistant » ; 8 versions en attente, dont les deux de `public.tarifs.prix` (la version 1 est à refuser, voir §9).

**Essais par la vraie API (17:00 UTC environ)**

| Essai | Résultat |
|---|---|
| Pré-requête CORS depuis `https://goshipexpress.net` | 204, origine renvoyée (le réglage est lu) |
| Pré-requête depuis une autre origine | 204, aucune origine renvoyée |
| Appel sans jeton (les deux fonctions) | 401 de la passerelle (`verify_jwt`) |
| Clé publique seule (les deux fonctions) | 401 `NOT_AUTHENTICATED` |
| Canal des visiteurs (clé publique + installation) | 503 `ASSISTANT_DISABLED`, refusé par la base ; ni conversation ni message, une ligne de refus au journal |
| Client connecté : « Comment suivre mon colis ? » | réponse : texte de `public.suivi.colis` |
| Client connecté : « How can I contact GoShip Express? » | réponse : texte de `public.contact.joindre` |
| Client connecté : « Combien coûte l’envoi d’un colis par livre ? » | trois choix, **aucun prix** (la fiche des prix n'est pas approuvée) |
| Client connecté : question hors sujet | « aucune » : phrase honnête, renvoi vers une personne |
| Compte client sur l'assistant de l'équipe | 403 `PERMISSION_DENIED` |

Compte utilisé : un compte client d'essai du propriétaire (rôle client, sans double authentification). Son empreinte
de mot de passe a été gardée, remplacée le temps des essais par celle d'un mot de passe tiré au hasard (seule
l'empreinte bcrypt est allée à la base), puis **remise à l'identique** (vérifiée). Seule la session ouverte par les
essais a été fermée (ses 20 autres sessions intactes), les 4 conversations d'essai effacées avec leurs messages,
les fichiers locaux détruits. Le journal de l'assistant, immuable, garde 13 lignes : codes et durées, aucun texte.

**Le chat réservé aux clients connectés.** Avec `assistantClient: true` seul, le bouton serait aussi apparu aux
visiteurs de la page Support, qui n'auraient reçu que « assistant arrêté » (canal fermé). D'où un second drapeau :
`assistantVisiteurs` (`config.js`, non posé). Sans lui, `assistant-client.js` ne pose le bouton que si
`API.session()` rend une session, et le retire si la session a disparu à l'ouverture ; `API.assistantClient.visiteurs`
le dit (vrai en démonstration). Banc `essai-assistant-client-navigateur.mjs`, section A : trois cas sur un site
configuré, session simulée, aucune requête vers Supabase (39/39 ; avec l'ancien code, le cas du visiteur échoue).

**Suite** (chaque étape a son autorisation écrite) : publier cette modification (PR, fusion), puis
`assistantClient: true` dans `config.js` ; plus tard, l'anti-robot, le canal des visiteurs et `assistantVisiteurs:
true`. `assistantEquipe` reste une décision à part.

## 11. Décisions du propriétaire du 26/12/2026 : visiteurs et compte du titulaire

### 11.1 Ce qui a été décidé

| Question | Décision |
|---|---|
| Fiches sensibles (tarifs…) | Le titulaire propriétaire les approuve **sans code en plus**. La règle commune de sa session reste : le code n'est demandé que s'il a vérifié un appareil ou si la double authentification devient obligatoire (`est_proprietaire`, `session_double_auth_ok`). |
| Auto-approbation | Le titulaire propriétaire peut approuver une version qu'il a rédigée ou soumise. Tout autre compte reste soumis à la relecture par une deuxième personne (`SELF_APPROVAL`). |
| Chat des visiteurs | Ouvert **avant** l'anti-robot (risque accepté, voir `GOSHIP-AI-CUSTOMER-SECURITY.md` §4). |

Le compte du titulaire en production (relevé en lecture seule) : rôle `admin`, titulaire d'App Intelligence,
aucun appareil de double authentification, double authentification non obligatoire. Il avait déjà toutes les
permissions de l'équipe sans code ; le seul blocage était l'approbation des fiches sensibles.

Ce qui ne change pas : la référence d'une décision écrite pour une fiche sensible ou une règle métier, le motif,
le journal, l'immuabilité des versions, le verrou des transitions (aucune écriture directe ne pose `VERIFIED`).

### 11.2 Dans le dépôt

- `goship-ai-connaissances.sql` : `connaissance_droit('approuver_sensible')` ne demande plus `aal2` ;
  `connaissance_approuver` laisse le titulaire s'approuver ; la contrainte de table « auteur ≠ vérificateur »
  est retirée (bloc rejouable qui la retrouve par sa définition).
- Banc `essai-goship-ai-connaissances.py` : 188/188 (titulaire avec appareil sans code refusé ; titulaire sans
  appareil approuve une fiche sensible ; il approuve sa propre procédure ; un autre administrateur reste refusé).
  `essai-goship-ai-synchro.py` 127/127, `essai-goship-ai-client.py` 178/178, bancs navigateur 48/48 et 39/39.
- Écran : la phrase de la fiche sensible ne parle plus du code (quatre langues, `traduire.py`).
- `config.js` : `assistantVisiteurs: true`.

### 11.3 En production

À faire dans cet ordre, une fois autorisé : (1) les deux fonctions et le retrait de la contrainte ;
(2) `visiteurs_actif` allumé ; (3) la purge des conversations des visiteurs planifiée (pg_cron, chaque jour) ;
(4) la mise en ligne de `assistantVisiteurs: true`. Le résultat est noté ci-dessous.

Fait le 26/12/2026, sur autorisation écrite du propriétaire (« Oui appliquer et publier ») :

| Étape | Résultat |
|---|---|
| Avant : les deux fonctions en production | identiques à l'ancienne version du dépôt (même empreinte MD5 du corps) ; contrainte `connaissances_versions_check3` présente |
| (1) `connaissance_droit`, `connaissance_approuver`, retrait de la contrainte | appliqués en une transaction ; corps identiques au dépôt (MD5), droits inchangés (fermées à `anon`), contrainte absente |
| (2) `visiteurs_actif` | `true`, quotas par défaut (10 / heure et 30 / jour par installation, 30 / heure par adresse, 300 / heure en tout, conservation 30 jours) ; ligne `assistant.reglages` au journal avec le motif de la décision |
| (3) purge | tâche pg_cron `goship-assistant-purge`, `41 8 * * *` (4 h 41 à Santo Domingo), surveillée par `battement()` comme les autres tâches `goship-…` ; un passage à vide rend 0 |
| (4) essai comme visiteur, par l'Edge, depuis `goshipexpress.net` | « Comment suivre mon colis ? » → 200, fiche `public.suivi.colis` ; « Quel temps fait-il demain ? » → 200, `aucune`. Les deux conversations d'essai effacées ensuite (0 conversation de visiteur) ; le journal de l'assistant garde ses lignes (codes seulement, immuable) |
| (5) `assistantVisiteurs: true` | mis en ligne par la PR qui porte cette section |
