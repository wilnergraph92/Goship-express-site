# GoShip AI — évaluation d'architecture (Phase 0)

> **Statut : proposition, rien n'est construit.** (§5 et §11 révisés le 15/12/2026 pour la base de
> connaissances vivante : `GOSHIP-AI-LIVING-KNOWLEDGE-PLAN.md`.) Rédigée le 15/12/2026 à partir de l'audit
> `GOSHIP-AI-PHASE-0-AUDIT.md`. Chaque choix marqué **[décision]** attend le propriétaire ; chaque
> point marqué **[à prouver]** est une hypothèse technique qui devra être démontrée par un essai
> avant d'être tenue pour acquise.

---

## 1. Principes directeurs (tirés du cahier et de l'existant)

1. **Une seule source de vérité** : les règles, prix et données restent dans PostgreSQL. L'assistant
   ne recopie aucune donnée opérationnelle ; il lit par les fonctions existantes.
2. **La base décide des droits** : l'assistant agit toujours **au nom de l'utilisateur connecté**
   (`auth.uid()`), pour que `peut()`, la RLS et la double authentification s'appliquent sans copie.
3. **Lecture seule par construction**, en trois couches indépendantes (§4) : jamais par la seule
   consigne donnée au modèle.
4. **Aucun SQL libre** : un catalogue fermé de lectures nommées et typées.
5. **Les secrets restent côté serveur** : la clé du fournisseur d'IA n'existe qu'en secret de
   fonction Edge ; jamais de `service_role` dans le chemin de l'assistant.
6. **Rien n'est inventé** : un prix, un statut ou un chiffre vient d'une fonction ou d'une fiche
   VÉRIFIÉE, avec sa source et son heure ; sinon l'assistant le dit et propose l'escalade.

---

## 2. Vue d'ensemble proposée

```text
 Site public / Mon compte      Tableau de bord (web + bureau)        Application mobile
 widget ES5 (assistant.js)     panneau ES5 (assistant.js)            écran React Native
        │ jeton de session ou visiteur      │ jeton de session (aal2)          │ jeton de session
        ▼                                   ▼                                  ▼
 ┌───────────────────────────── Fonctions Edge Supabase (Deno) ─────────────────────────────┐
 │  assistant-client                         assistant-equipe                                │
 │  - vérifie le jeton (ou visiteur)         - vérifie le jeton, exige une permission         │
 │  - outils : fiches publiques,             - outils : fiches internes + catalogue de        │
 │    lectures « :own » du client              lectures métier (§4), formation                │
 │  ─────────── noyau commun : orchestration, langue, quotas, journal, appels au modèle ───── │
 └───────────────┬───────────────────────────────────────────────┬──────────────────────────┘
                 │ JWT court, rôle dédié, sub = utilisateur         │ HTTPS (clé en secret Edge)
                 ▼                                                  ▼
   PostgreSQL : fonctions assistant_* (lecture seule)        Fournisseur d'IA (Claude API)
   + connaissances, conversations, dossiers, formation
```

### Pourquoi des fonctions Edge Supabase  **[décision D3]**

| Option | Pour | Contre |
|---|---|---|
| **Fonctions Edge Supabase** (recommandé) | même plateforme et même domaine (`*.supabase.co/functions/v1/…` : la CSP `connect-src` du tableau de bord l'autorise déjà) ; vérification du jeton Supabase intégrée ; secrets côté serveur ; le Centre de communication a déjà conçu ce modèle (`outils/communication-center-edge/`) | aucune fonction Edge n'est encore déployée en production ; quotas de l'offre gratuite à vérifier ; Deno/TypeScript, hors du style ES5 du site |
| Serveur Node.js chez Hostinger | hébergement déjà payé | second hébergeur à sécuriser, CSP à élargir, vérification des jetons à écrire soi-même |
| Fournisseur tiers (Vercel, Cloudflare) | outillage mature | nouveau compte, nouveau domaine, données hors de l'écosystème actuel |

Deux fonctions distinctes (`assistant-client`, `assistant-equipe`) plutôt qu'une : chacune ne charge
que **ses** outils et **ses** consignes ; une erreur de routage ne peut pas donner au client un outil
de l'équipe. Le noyau commun est un module partagé, pas un service.

### Modèle d'appel au fournisseur d'IA

- **API Messages de Claude avec une boucle d'outils écrite par nous** (« manual loop »), et non un
  agent hébergé : nous avons besoin de journaliser chaque appel d'outil, de refuser ceux qui ne sont
  pas au catalogue, de borner le nombre de tours et d'arrêter sur une escalade. Les agents hébergés
  par Anthropic (Managed Agents) exécuteraient la boucle chez Anthropic et garderaient l'historique
  des sessions : écartés pour l'instant, réévaluables.
- Outils déclarés avec `strict: true` (paramètres validés par schéma), réponses en flux (streaming)
  pour l'affichage, mise en cache du préfixe stable (consignes + fiches) pour réduire le coût.
- Gestion des refus de sécurité du modèle (`stop_reason: "refusal"`) et repli serveur prévu.

### Choix du modèle et coût  **[décision D2]**

Tarifs publics de l'API Claude relevés dans la référence officielle (cache daté du 03/11/2026,
**à revérifier sur la page de tarifs au moment de la décision**) :

| Modèle | Identifiant | Entrée / 1 M jetons | Sortie / 1 M jetons | Lecture du cache |
|---|---|---|---|---|
| Claude Opus 5.5 (recommandé par défaut) | `claude-opus-5-5` | 4,00 $ | 20,00 $ | 0,20 $ |
| Claude Sonnet 5.5 | `claude-sonnet-5-5` | 2,00 $ | 10,00 $ | 0,10 $ |
| Claude Haiku 5.5 | `claude-haiku-5-5` | 0,10 $ | 0,50 $ | — |

**Ordre de grandeur, à mesurer en Phase 1** (hypothèse : 6 000 jetons de consignes et fiches en cache,
3 000 jetons nouveaux et 1 000 jetons produits par message) : environ **0,03 $ par message** avec
Opus 5.5, soit ~30 $ pour 1 000 messages par mois et ~300 $ pour 10 000. Un modèle moins cher peut
convenir pour l'assistant client ; ce choix se fera **sur un jeu d'essais mesuré**, pas a priori.

Points à régler avec le fournisseur avant toute donnée réelle : conservation des données par le
fournisseur (30 jours par défaut sur l'API ; la conservation nulle dépend d'un accord), mention dans
`confidentialite.html`, plafond de dépense sur le compte.

---

## 3. Deux assistants, deux contextes d'autorisation

| | Assistant client | Assistant interne |
|---|---|---|
| Canaux | site public, « Mon compte », application mobile | tableau de bord (web et bureau) |
| Identité | visiteur anonyme **ou** client connecté (jeton Supabase) | employé connecté ; permission d'équipe ⇒ session `aal2` exigée par la base |
| Connaissance | fiches `audience = public` (+ `client` si connecté) | fiches `public`, `client`, `interne`, les internes filtrées par permission dans la base |
| Données | aucune pour un visiteur ; pour un client, **ses** colis, factures, pré-alertes via `mon_resume`, `mes_factures`, `mes_suivis_externes` — **l'outil ne prend jamais d'identifiant de client en paramètre** : il est lié à `auth.uid()` côté serveur | catalogue de lectures métier (§4), chaque lecture vérifiée par la permission correspondante dans la base |
| Écriture permise | **une seule** : demander un dossier de support (§6) | demander un dossier de support ; enregistrer ses propres résultats de formation (§7) |
| Interdit | données internes, autres clients, procédures internes, toute action | créer, modifier, supprimer, approuver, envoyer, payer, régler, SQL libre |

Les deux fonctions partagent : fiches publiques, glossaire, détection de langue, journal, quotas,
appel au modèle. Elles ne partagent **aucun** outil de données.

---

## 4. Lecture seule : trois couches indépendantes

Le cahier exige un contrôle technique, pas une consigne. Proposition, à démontrer en Phase 1 puis
Phase 3 :

**Couche 1 — catalogue fermé dans la fonction Edge.** Le modèle ne voit que des outils nommés
(`colis_en_retard`, `factures_impayees`, `synthese_periode`…), chacun avec un schéma strict. La
fonction refuse tout nom ou paramètre hors catalogue et ne transmet jamais de texte du modèle comme
SQL. Il n'existe pas d'outil « requête ».

**Couche 2 — identité de base dédiée, sans droit d'écriture.** **[à prouver]**
- Un rôle PostgreSQL `goship_assistant` (sans connexion, accordé à `authenticator`) ne reçoit que
  `EXECUTE` sur les fonctions `assistant_*` ; **aucun** droit sur les tables, aucune autre fonction.
- La fonction Edge, après avoir vérifié le jeton de l'utilisateur, signe un jeton court
  (quelques minutes) avec `role = goship_assistant`, `sub = identifiant de l'utilisateur` et le niveau
  `aal` **lu dans le jeton vérifié** ; ainsi `auth.uid()`, `peut()` et `session_double_auth_ok()`
  répondent comme pour l'utilisateur, mais l'appelant ne peut atteindre que le catalogue.
- C'est le modèle déjà conçu pour le Centre de communication (option S-1 : rôles dédiés, JWT ES256,
  jamais `service_role`, `outils/communication-center-edge/README.md`). Dépendance : que PostgREST
  accepte cette clé de signature dans le projet (configuration des clés JWT de Supabase).
- Repli si la couche 2 n'est pas faisable sur l'offre actuelle : transmettre le jeton de l'utilisateur
  tel quel. Les couches 1 et 3 restent, mais l'utilisateur garde ses droits d'écriture au niveau de
  l'API : **moins sûr, à signaler comme réserve**.

**Couche 3 — transaction forcée en lecture seule.** **[à prouver]** Chaque fonction `assistant_*`
commence par `set_config('transaction_read_only', 'on', true)` puis appelle la lecture existante
(`vue_generale`, `analytics_*`, `compta_*`…). Toute écriture, même dans une fonction appelée plus bas,
échoue alors (« cannot execute … in a read-only transaction »). En plus : `statement_timeout` court,
plafond de lignes, et chaque fonction du catalogue vérifiée une à une (les fonctions `stable` ne
peuvent pas écrire elles-mêmes, mais une fonction volatile appelée depuis elles le pourrait ;
`historique_modifications` est volatile).

**Journal** : chaque appel d'outil est noté (`assistant_journal` : qui, quel outil, empreinte des
paramètres, nombre de lignes, durée, heure ; jamais le contenu des données), table fermée, immuable
comme `journal_audit`.

**Réponse chiffrée** : chaque fonction du catalogue rend, en plus des données, `source` (fonction et
module), `periode`, `lu_le` (heure de lecture), `filtres` et les marqueurs `suivi: false` existants ;
l'assistant doit les citer.

---

## 5. Base de connaissances gouvernée et vivante

> **Révisé le 15/12/2026** (exigence du propriétaire « base de connaissances vivante + moteur de
> synchronisation »). Le détail, les critères d'acceptation et les décisions K1–K8 sont dans
> `GOSHIP-AI-LIVING-KNOWLEDGE-PLAN.md` ; cette section en garde l'essentiel. Une seule base de
> connaissances, servie par l'outil de recherche déjà livré en Phase 1 : pas de système parallèle.

**Où l'on écrit** : des fiches Markdown dans le dépôt (`docs/goship-ai/connaissances/<audience>/<module>/…`,
exclu de la publication), revues par pull request comme le code. **Où l'on lit** : les tables
`connaissances_*` de la base, alimentées par un rôle d'import dédié (patron du rôle d'import des
stores) qui ne peut créer que des brouillons ou des propositions. **Le statut de la base fait foi** : un
en-tête Markdown ne peut pas déclarer une fiche vérifiée ; une personne habilitée l'approuve dans la
base.

Métadonnées obligatoires (cahier §8.2 et exigence) : identifiant stable, titre, contenu, catégorie,
module, **audience** (`public`, `client`, `interne`), permission requise, **langue**, **sources** (avec
leur rang dans la hiérarchie des sources), **version**, **statut**, **date d'effet**, vérifiée le / par,
motif, référence de décision, version remplacée, origine (humain, import, synchronisation, proposition
de l'IA), et l'**historique** complet (versions immuables, journal d'audit).

**Statuts** : `DRAFT`, `PENDING_VALIDATION`, `VERIFIED`, `DEPRECATED` (+ `REJECTED` pour une
proposition refusée). Seul `VERIFIED` est servi. **Classes de sensibilité** : `guide`, `procedure`,
`client`, `sensible` (tarifs, légal, fiscal, sécurité, permissions, politique commerciale) ; une fiche
`sensible` exige une permission dédiée, la double authentification, un approbateur différent de
l'auteur et la référence d'une décision écrite. Aucun rôle technique ni aucune proposition de l'IA ne
peut poser `VERIFIED`.

**Séparation client / interne** : décidée **dans la base**, à chaque recherche, d'après le contexte
posé par l'en-tête et l'identité de la session (`peut()` pour une fiche interne) ; jamais par l'Edge ni
par le modèle.

**Faits vivants** : une fiche ne recopie jamais un prix, un statut de colis, une facture ou un paiement ;
elle porte un repère (`{{tarif_par_livre}}`) résolu au moment de la réponse par une fonction de lecture
autorisée (`tarifs()`, puis le catalogue de la Phase 3), avec sa source et son heure. Un contrôle
automatique refuse une fiche qui recopie une donnée vivante.

**Mise en service alignée** : une fiche vérifiée n'est servie que si ce qu'elle décrit existe dans
l'environnement (marqueurs de présence, même méthode que `controle-securite.sql` §12 ; version du
site publiée) et que sa date d'effet est passée.

**Recherche** : plein texte PostgreSQL (configuration `simple` pour le créole) filtré par audience,
permission, statut, date, conditions de service, langue et module ; aucun réentraînement du modèle
(RAG sur fiches vérifiées). Une recherche sémantique (`pgvector`) seulement si les mesures de la
Phase 2 le montrent (décision K6).

**Conflits** : deux sources qui se contredisent ⇒ revue humaine, jamais d'arbitrage par le modèle.

---

## 6. Escalade humaine

- Nouvelle table `support_dossiers` (rien d'équivalent n'existe) : numéro, demandeur (client ou
  employé), canal, langue, motif (liste fermée, reprise de la base WhatsApp §2.3), priorité, résumé,
  extrait de conversation, référence de colis ou de facture **vérifiée** comme appartenant au client,
  statut (`ouvert`, `pris_en_charge`, `resolu`, `ferme`), assigné à, historique immuable.
- Une seule porte d'écriture : `demander_dossier_support(...)`, ouverte au rôle de l'assistant, avec
  clé d'idempotence (pas de doublon) et plafond par utilisateur.
- **Statut honnête** : l'assistant ne dit « un membre de l'équipe a pris votre demande » que si le
  statut lu est `pris_en_charge` ; sinon « votre demande est enregistrée sous le n° … ».
- Notification de l'équipe, en deux temps : (1) **dans le tableau de bord** (cloche existante, temps
  réel), sans fournisseur ; (2) e-mail par le Centre de communication **quand il sera autorisé en
  production**, sans créer de seconde file d'envoi. Le moteur actuel ne vise que les clients : l'étendre
  à l'équipe est une décision à part.
- Permissions nouvelles (à ajouter à `permissions_du_role` et à ses recopies) : `support.view`,
  `support.manage`, `assistant.conversations.view`.

---

## 7. Formation des employés

- Modes Apprendre, Guider, S'entraîner dans le même panneau ; contenu tiré **uniquement** des fiches
  VÉRIFIÉES `interne` que les permissions de l'employé lui ouvrent.
- Stockage séparé : `formation_parcours`, `formation_sessions`, `formation_resultats` (tables fermées,
  aucune clé vers les tables opérationnelles), écrites par `enregistrer_resultat_formation` pour
  l'employé lui-même seulement. Lecture : l'employé voit les siens ; `training.view` pour le gérant.
- Les scénarios utilisent des **données fictives** générées, jamais de vrais clients.

---

## 8. Langues

- Le modèle détecte la langue du message et répond dans la même ; le choix explicite de l'utilisateur
  (paramètre `langue`) prime. Langues : `ht`, `es`, `fr`, `en`, codes déjà utilisés partout.
- Glossaire injecté depuis les traductions approuvées (`outils/traductions/*.json`, `tableau.txt`) :
  noms des statuts, des modules, des boutons, termes de facturation. Termes juridiques et financiers :
  traduction approuvée ou terme d'origine, jamais une paraphrase.

---

## 9. Interfaces

| Canal | Intégration | Règles du dépôt à respecter |
|---|---|---|
| Tableau de bord | `assets/js/assistant.js` (ES5, IIFE), panneau ouvert depuis la barre du haut ; module courant = `data-onglet-vue` actif ; source de la page : `outils/generateur/pages/admin.html` | textes dans `tableau.txt` + 3 traductions + `traduire.py` ; ligne sombre pour chaque règle CSS ; mode démo : « assistant indisponible en démonstration » (comme la comptabilité), aucune copie démo des règles |
| Site public et « Mon compte » | widget chargé par les pages générées (`build.py`) | CSP, pas de framework, pas de mesure Analytics du contenu des messages |
| Application mobile | nouvel écran dans `goship-express-app` | les fonctions appelées ne changent jamais de forme (versions installées) |

---

## 10. Quotas, coûts et abus

- Visiteurs anonymes : quotas par installation et par adresse, longueur maximale, nombre de tours
  borné ; protection anti-robot à envisager **[décision]**.
- Plafond de dépense chez le fournisseur et compteur interne quotidien ; au plafond, l'assistant dit
  qu'il est indisponible et propose le contact humain.
- Injection d'instructions : les résultats d'outils et les fiches sont présentés au modèle comme des
  **données** ; aucun texte (message, fiche, donnée) ne peut ajouter un outil ni élargir un droit, car
  les droits sont dans la base et le catalogue dans le code.

---

## 11. Évolution contrôlée : le moteur de synchronisation (Phase 6)

> **Révisé le 15/12/2026.** Détail : `GOSHIP-AI-LIVING-KNOWLEDGE-PLAN.md` §9.

Le moteur, en CI, **détecte** les changements des sources surveillées (onglets et textes du tableau de
bord, schéma et migrations — catalogue PostgreSQL comparé avant / après sur base jetable —, fonctions
et API, règles métier, procédures et politiques, guides), **trouve** les fiches touchées par la carte
des dépendances, **classe** l'impact (aucun, technique, procédure, règle métier, suppression),
**prépare** une proposition `DRAFT` traçable vers sa cause, la **valide** automatiquement, la
**soumet** (`PENDING_VALIDATION`), et ne la **publie** qu'après approbation humaine et installation
dans l'environnement. Il garde l'historique et surveille les fiches périmées, suspendues ou en
conflit.

**Un changement de code n'est jamais une décision** : un changement qui touche une règle métier
(tarifs, frais, permissions, légal, fiscal, sécurité, politique commerciale) pose `decision_requise`
et rien n'est publié sans la référence d'une décision écrite du propriétaire. Le moteur ne pose jamais
`VERIFIED`, n'écrit dans aucune table opérationnelle et ne contacte aucun fournisseur en CI.

---

## 12. Ce que cette architecture ne fait pas

- Elle ne remplace ni ne recopie la comptabilité, la facturation, les notifications ni le Centre de
  communication.
- Elle ne donne aucune nouvelle permission opérationnelle : les seules écritures sont un dossier de
  support et ses propres résultats de formation.
- Elle n'entraîne pas le modèle sur les conversations : les conversations ne deviennent jamais des
  fiches sans rédaction et validation humaines. Aucun réentraînement automatique : la connaissance
  passe par la recherche dans des fiches vérifiées (RAG).
- Elle ne laisse ni l'IA ni le moteur de synchronisation changer un tarif, une règle légale, fiscale,
  de sécurité ou commerciale.
