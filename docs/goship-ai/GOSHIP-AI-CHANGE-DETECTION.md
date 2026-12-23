# GoShip AI — Détection des changements de connaissance (Phase 6, incrément 1)

> **Statut : candidat de développement.** Autorisation du propriétaire du 16/12/2026 : « commencer la
> Phase 6 », dans le périmètre de la feuille de route : **CI et bases jetables seulement**. Le moteur
> n'écrit dans aucune base, ne contacte aucun fournisseur, ne pose jamais `VERIFIED`. Plan :
> `GOSHIP-AI-LIVING-KNOWLEDGE-PLAN.md` §9 à §12. Vue d'ensemble de la Phase 6 :
> `GOSHIP-AI-CONTINUOUS-SYNC.md`.

## 1. En une phrase

À chaque pull request et à chaque poussée sur `main`, le workflow `connaissances.yml` compare le dépôt à
sa base de comparaison, trouve les fiches de connaissance et les modules de formation que le changement
touche, classe l'impact et écrit, dans le résumé du job, une proposition **DRAFT** par fiche, avec sa
cause ; une personne décide ensuite. Rien n'est publié, rien n'est écrit ailleurs.

## 2. Les pièces

| Pièce | Rôle |
|---|---|
| `outils/goship-ai/synchro.py` | le moteur : relevé d'un état, comparaison, carte des dépendances, classement, propositions, résumé, avis de la CI. Bibliothèque standard ; seul programme lancé : `git` (lecture) |
| `outils/essais-services/essai-goship-ai-synchro.py` | le banc (52 vérifications) ; avec `--catalogue REF F.json`, le relevé du catalogue PostgreSQL d'une référence sur une base jetable |
| `.github/workflows/connaissances.yml` | le job : base de comparaison, détection du dépôt, deux catalogues (deux bases jetables), rapport complet |
| `outils/goship-ai/connaissances.py` | inchangé, sauf `analyser_texte` : une fiche se lit aussi depuis un texte (une version Git) |

## 3. Ce qui est surveillé (plan §9.1)

| Catégorie | Source | Ce qui est relevé |
|---|---|---|
| `tableau_de_bord` | `outils/generateur/pages/admin.html`, `outils/traductions/tableau.txt`, `assets/js/*.js` | onglets (`data-onglet-vue`), fenêtres (`data-dialogue`), permissions affichées (`data-permission`), textes, empreinte des scripts |
| `api` | `assets/js/api.js`, fonctions Edge (`outils/goship-ai/supabase/`) | méthodes (`nom: function`), empreinte des fichiers |
| `schema` | la chaîne de `outils/migrations.txt` (dont `migrations-candidates/001` à `012`), puis `outils/goship-ai/sql/` | fonctions (signature, corps sans commentaires : **la dernière définition gagne**, comme dans la base), tables, colonnes (`create table`, `add column`, `drop column`) |
| `regle_metier` | fonctions de règle (tarifs, prix, règles des colis et des factures, statuts, permissions, double authentification, suppression de compte, `fiscal_*`), permissions de chaque rôle (`permissions_du_role`), constantes et copies démo d'`api.js` (`TARIF_LB_DEFAUT`, `FRAIS_SERVICE`, `PERMISSIONS_DES_ROLES`, `TRANSITIONS`), pages légales, documents `*DECISION*` | **toujours** « décision requise » |
| `procedure` | `docs/production/` | empreinte des fichiers |
| `guide` | `docs/goship-ai/connaissances/`, `docs/goship-ai/formation/`, pages guides | les fiches et modules eux-mêmes |

Jamais lu : `assets/js/config.js` (le lecteur le refuse, même en mémoire). Les brouillons du Centre de
communication (`docs/communication-center/brouillons-sql/40` à `43`) ne sont ni surveillés comme installés,
ni installés sur la base jetable. Un commentaire SQL changé n'est pas un changement.

**Le catalogue PostgreSQL** (plan §9.2, étape 1) : le job installe toute la chaîne et GoShip AI, **à la
référence de comparaison puis à la référence comparée**, sur deux bases jetables (pgserver), et relève
`REQUETE_CATALOGUE` : fonctions (résultat, `security definer`, volatilité, corps, droits d'exécution),
tables (droits, RLS), compteurs (droits), colonnes (type, `not null`), déclencheurs, règles d'accès. Un
droit, un `security definer`, une RLS ou un compteur changé est classé **règle métier, sujet sécurité**.
Si l'ancienne chaîne ne s'installe plus, le résumé dit « catalogue non comparé » et le job continue.

## 4. La carte des dépendances

Construite à partir de l'état comparé (après le changement) :

- **fiches** : leurs `dependances` (fonction, table, colonne, permission, fichier, onglet, texte, réglage),
  leur source (`fichier_code:…`, `fonction_sql:…`), leur catégorie et leurs repères `{{…}}` ;
- **modules de formation** : leur onglet et leur permission (dépendances obligatoires), et les fichiers
  cités par leur champ `source` (une page générée citée, `admin.html`, se lit dans sa source surveillée).

Un changement touche une fiche par : **dépendance** déclarée ; **source** modifiée ou retirée ; **elle-même**
(la fiche a changé) ; **sujet** (un changement de règle « tarifs » touche les fiches de catégorie tarifs
ou facturation et celles qui portent `{{tarif_par_livre}}`, `{{tarif_normal}}`, `{{frais_service}}`) ;
**citation** (le nom d'une fonction, d'une table ou d'une permission apparaît dans le texte).

## 5. Les classes d'impact (plan §9.2, étape 3)

| Classe | Quand | Ce que dit la proposition |
|---|---|---|
| `regle_metier` | le changement est une règle métier | rien n'est publié ; la fiche ne se soumet qu'avec la **référence de la décision écrite** du propriétaire (`decision_requise`) |
| `suppression` | une dépendance obligatoire ou la source a disparu | la fiche sera suspendue là où le changement est installé ; la réécrire ou la déprécier |
| `procedure` | procédure de l'équipe (`docs/production/`) ou fiche / module de classe procédure | relire les étapes |
| `technique` | l'interface ou le code décrit a changé | vérifier que la fiche dit encore vrai |
| `atelier` | seule la fiche (ou le module) a changé | elle se relit dans la pull request ; son import créera une version à valider |
| `aucun` | aucun changement ne touche de fiche | compté, listé dans le rapport JSON |

Une fiche touchée par plusieurs changements prend la classe la plus forte, dans l'ordre du tableau.

## 6. Le rapport et la proposition

Le rapport JSON (`--rapport`) contient tous les changements, et une proposition par fiche ou module touché :

```json
{ "type": "fiche", "id": "client.tarifs.transport", "langue": "fr", "chemin": "docs/goship-ai/connaissances/…",
  "statut": "DRAFT", "publiable": false, "origine": "moteur", "version_moteur": "6.3",
  "classe": "regle_metier", "decision_requise": true, "a_revoir": "Une règle métier a changé dans le code…",
  "causes": [{ "categorie": "regle_metier", "genre": "fonction", "reference": "public.tarifs", "nature": "modification",
               "fichier": "outils/supabase-compta-tarifs.sql", "detail": "corps", "sujet": "tarifs",
               "classe": "regle_metier", "raisons": [{ "raison": "dependance", "genre": "fonction", … }] }],
  "passages": ["… les lignes de la fiche qui parlent de ce qui a changé (au plus 5) …"],
  "avant": "9e85891…", "apres": "HEAD" }
```

Sans fournisseur d'IA, aucune phrase n'est rédigée à la place d'une personne : la proposition dit ce qui a
changé, ce que la fiche en dit (les passages) et ce qui est à revoir. Le résumé du job (`--resume`) donne
les comptes, la liste des fiches à revoir et les règles métier changées ; `--annotations` émet un avis
« Revue de connaissance requise » (avertissement pour une décision requise ou une suppression, note sinon)
et une note pour toute règle métier changée qu'aucune fiche n'explique encore.

## 7. Ce que la détection ne fait pas (incréments suivants)

- Elle **ne bloque pas** une fusion : la revue est humaine.
- Elle **n'importe rien** dans une base : l'import vers un projet Supabase reste éteint par défaut et
  demandera une autorisation nommée (plan §10.4). Depuis l'incrément 2 (16/12/2026), `synchro.py --lot` écrit
  le lot de `connaissances_noter_changement` dans un fichier, et le banc le note sur une base jetable
  seulement (`GOSHIP-AI-KNOWLEDGE-VERSIONING.md`).
- Elle ne lit pas l'état servi d'une fiche (VERIFIED ou non) : il est dans la base, pas dans le dépôt.
  Les avis valent pour toute fiche touchée.
- Contrôles automatiques d'une proposition, publication alignée, surveillance, retour arrière :
  incréments 2 à 4 (`GOSHIP-AI-CONTINUOUS-SYNC.md`). Depuis l'incrément 3 (moteur 6.3), le job ajoute la
  **non-régression de la recherche** : le jeu de questions de référence rejoué sur les fiches d'avant et
  d'après dans deux bases jetables (`--recherche` du banc), comparé par `--recherche-avant` /
  `--recherche-apres` ; une question perdue ou une fuite devient un avertissement, et le résumé les liste.

## 8. Limites connues

- Le relevé du dépôt est textuel (expressions régulières) : une fonction créée par un `execute format`
  ne s'y voit pas ; le catalogue sur base jetable, lui, la voit. Les deux sources sont listées côte à
  côte dans le rapport (`source: "catalogue"`), ce qui peut doubler un même changement.
- Les méthodes d'`api.js` sont relevées par leur forme (`nom: function`) : une méthode écrite autrement
  n'est vue que par l'empreinte du fichier.
- La citation ne cherche que des noms d'au moins six signes, pour éviter les faux positifs.

## 9. Vérifications (16/12/2026)

- `essai-goship-ai-synchro.py` : **52/52** (garde-fous, dépôt réel, quatorze changements simulés, catalogue
  avant / après sur base jetable, aucune ligne écrite).
- Sur l'historique réel : de `a83fb70` (avant GoShip AI) à la branche, 654 changements (dont 302 relevés par
  le catalogue), 8 propositions (les 5 fiches et les 3 modules ajoutés depuis : 4 « atelier », 2 « technique »,
  2 « procédure ») ; de `9e85891` (la fusion de la PR 112) à la branche, 3 changements : le fichier de la
  formation, et **les deux compteurs de la formation dont les droits ont changé**, relevés par le catalogue et
  classés règle métier, sujet sécurité — la correction faite le même jour après les essais sur E, que le
  moteur aurait signalée seul ; aucune fiche ne les explique (deux notes « règle métier changée »).
