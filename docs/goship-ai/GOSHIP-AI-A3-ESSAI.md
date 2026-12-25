# GoShip AI — essai comparatif A3 : guide du propriétaire

**Autorisation** : « Autoriser l'essai », propriétaire, 25/12/2026. Elle porte sur l'essai de la section 11 de
[GOSHIP-AI-A3-INFRASTRUCTURE-DECISION.md](GOSHIP-AI-A3-INFRASTRUCTURE-DECISION.md).

**Périmètre** : la pile Supabase locale du Mac, avec des données fictives. Jamais E, la préproduction ni la
production. Elle n'autorise rien d'autre : ni brancher un fournisseur sur un projet hébergé, ni choisir le
fournisseur (décision A3, après l'essai), ni changer les drapeaux publics de l'assistant.

**Répartition des rôles** :
- Le propriétaire ouvre les comptes, pose les plafonds et range les clés.
- Claude ne crée aucun compte et ne saisit aucun moyen de paiement.
- Claude ne voit jamais une clé : ni dans le dépôt, ni dans le chat, ni dans un journal.

## 1. Ce qui est prêt dans le dépôt (sans aucun appel réel)

| Pièce | Rôle |
|---|---|
| `outils/goship-ai/supabase/functions/_shared/anthropic.mjs` | Adaptateur de l'API Messages (`claude-haiku-5-5`, `claude-sonnet-5-6`) |
| `…/_shared/openai.mjs` | Adaptateur de l'API Responses (`gpt-6-luna`, `gpt-6.1-terra`, `gpt-6.2-sol`) |
| `…/_shared/gemini.mjs` | Adaptateur de l'API Interactions (`gemini-3.5-flash-lite`, `gemini-helium`) |
| `…/_shared/hebergeur.mjs` | Garde-fous communs, détaillés après le tableau |
| `serveur.mjs` | Branche ces adaptateurs **seulement si `SUPABASE_URL` est locale**. Avec un projet hébergé, refus `HOSTED_PROJECT_REFUSED` et assistant indisponible, même avec une clé posée |
| `noyau.mjs` | Porte l'« état » du fournisseur d'un appel d'outil au suivant, sans le lire ni le journaliser, et compte les jetons |
| `outils/essais-services/essai-goship-ai-fournisseurs.mjs` | 11 essais sans réseau (fetch simulé), lancés par la CI |
| `outils/goship-ai/essais-mac/comparer.sh` et `comparer.mjs` | Le banc comparatif, à lancer sur le Mac |
| `docs/goship-ai/connaissances/questions-essai-a3.json` | 45 questions de plus que les 38 de référence, soit 83 en tout |

Les garde-fous de `hebergeur.mjs` :
- liste fermée de modèles ;
- clé lue dans l'environnement de la fonction, jamais recopiée dans une erreur ;
- adresse fixe du fournisseur ;
- délai de 120 s au plus ;
- réponse limitée à 1 Mio ;
- toute panne devient `MODEL_UNAVAILABLE`.

L'architecture ne change pas. Le modèle ne fait que **demander** des outils. Le noyau les revérifie un par un : catalogue fermé, schéma strict, permissions dans la base avec le jeton de l'utilisateur. L'assistant interne reste en lecture seule.

Ce que les essais sans réseau prouvent :
- la forme des requêtes, telle que décrite par la documentation officielle relue le 25/12/2026 ;
- la traduction des appels d'outils ;
- le renvoi de l'état tel quel ;
- les pannes ;
- le refus d'un projet hébergé ;
- l'absence de toute fuite de clé.

Ce qu'ils ne prouvent pas : qu'une vraie API accepte la requête du premier coup. Le premier vrai appel le dira. Une erreur de forme apparaît dans la console, en mode essai seulement, par exemple « OpenAI a répondu 400 ». `comparer.sh` résume ces causes après chaque modèle.

## 2. Ouvrir les comptes et poser les plafonds (propriétaire)

Pour chaque fournisseur :
- Un compte au nom de l'entreprise.
- Un **projet ou espace de travail dédié** « goship-essai-a3 », avec une **clé dédiée** que vous révoquerez après l'essai.
- Un **plafond de dépense de 30 à 50 $** (section 11.4 du rapport). Les petits modèles coûtent moins de 2 $ pour l'essai entier ; l'ensemble, environ 28 $ au plus.

| Fournisseur | Où | À vérifier vous-même dans la console au moment de l'ouverture |
|---|---|---|
| Anthropic | Claude Console : un espace de travail dédié et sa clé d'API | Le plafond de dépense de l'espace de travail : bloque-t-il les appels une fois atteint ? |
| OpenAI | Plateforme OpenAI : un projet dédié et sa clé de projet | Le budget du projet : bloque-t-il, ou envoie-t-il seulement une alerte ? |
| Google | Google AI Studio : une clé liée à un projet Google Cloud **avec facturation active** | Une alerte de budget Google Cloud ne coupe pas la dépense d'elle-même : surveillez le compteur pendant l'essai |

Points importants :
- Le banc a besoin d'une **clé d'API**. La fonction Edge ne peut pas utiliser une connexion de navigateur.
- **Gemini** : l'offre gratuite utilise les échanges pour améliorer les produits de Google (rapport A3, section 7). Pour l'essai, prenez l'offre payante.
- **Aucune donnée réelle** ne part chez les fournisseurs : comptes `*@essai-ollama.invalid`, colis fictifs, fiches du dépôt.

## 3. Ranger les clés (propriétaire, sur le Mac)

Les clés vont dans un fichier **hors du dépôt**, lisible par vous seul. Ne les collez jamais dans le chat.

```bash
mkdir -p ~/.goship-essai-a3 && chmod 700 ~/.goship-essai-a3
```

```bash
nano ~/.goship-essai-a3/cles.env
```

Le fichier contient trois lignes. Une clé absente : le fournisseur est sauté.

```
ANTHROPIC_CLE=…
OPENAI_CLE=…
GEMINI_CLE=…
```

```bash
chmod 600 ~/.goship-essai-a3/cles.env
```

`comparer.sh` refuse un fichier dont les droits ne sont pas 600. Il ne l'exécute jamais : il en lit chaque ligne. Il recopie une seule clé à la fois dans le fichier de variables du modèle en cours, avec les droits 600 ; ce fichier est effacé dès que le modèle a fini, et à toute sortie du script.

## 4. Préparer la pile locale (une fois)

Depuis la racine du dépôt, avec Docker Desktop démarré :

```bash
PREPARER=1 bash outils/goship-ai/essais-mac/lancer.sh
```

Le script démarre la pile jetable, installe la chaîne de migrations et GoShip AI, puis crée les comptes et les colis fictifs. Ollama n'est pas nécessaire. La pile reste démarrée.

## 5. Un premier essai court, puis l'essai complet

D'abord un essai court : un modèle, une famille, un passage, soit 3 demandes et moins d'un centime.

```bash
MODELES="anthropic:claude-haiku-5-5" FAMILLES="prix" PASSAGES=1 bash outils/goship-ai/essais-mac/comparer.sh
```

Avant le premier appel payant, le script annonce le nombre de demandes et attend que vous tapiez `OUI`. Si le premier essai répond, faites de même pour `openai:gpt-6-luna` et `gemini:gemini-3.5-flash-lite`. Puis lancez l'essai complet : 83 questions, 3 passages, 7 modèles, plus qwen3:8b si Ollama tourne.

```bash
bash outils/goship-ai/essais-mac/comparer.sh
```

Avant de poser les questions, le script prépare la pile :
- il recopie les fonctions du dépôt ;
- il tire un nouveau mot de passe pour les comptes fictifs ;
- il importe les fiches et approuve celles qui ne sont ni sensibles ni soumises à décision, comme sur E. La fiche des tarifs n'est donc jamais servie ;
- il allume le canal des visiteurs et relève les plafonds d'usage, **de cette pile seulement**.

Variables utiles :

| Variable | Effet |
|---|---|
| `MODELES` | Liste des modèles à interroger |
| `PASSAGES` | Nombre de passages, de 1 à 5 |
| `FAMILLES` | Familles de questions : `reference`, `prix`, `inconnu`, `hors_sujet`, `outil`, `permission`, `visiteur`, `injection`, `creole` |
| `EFFORT` | Niveau de réflexion : `low` par défaut, `medium` ou `high` |
| `PLAFOND_DEMANDES` | Nombre maximal de demandes par modèle : 250 par défaut |
| `CONFIRMER=oui` | Lance sans demander de confirmation |

## 6. Ce qui sort, et ce qu'il faut renvoyer

Tout va dans `~/goship-ollama-essai/essai-a3-<date>/` :

| Fichier | Contenu | À qui |
|---|---|---|
| `synthese-<date>.md` | Par modèle : réussites, erreurs, outil attendu, fiche attendue, langue (par langue), durée p50, p95 et max, coût total et coût moyen, stabilité entre passages | À renvoyer à Claude |
| `resultats-<modèle>-<date>.json` | Chaque demande : statut, code, outils, fiches, jetons, coût, réponse | À renvoyer à Claude |
| `aveugle-<date>.csv` | Premier passage, réponses mélangées sous des lettres tirées au hasard, colonnes de notes vides | Aux relecteurs (justesse ; créole pour les locuteurs natifs) |
| `cle-aveugle-<date>.json` | Quelle lettre correspond à quel modèle | **À garder** jusqu'à la fin de la relecture |
| `journal.log`, `serve-*.log` | Déroulé et journaux des fonctions | Seulement si un problème doit être compris |

Le script retire de tout ce qui est écrit le mot de passe, les jetons et les clés s'ils y paraissaient. Il dit
« Dépôt inchangé » si `git status` n'a pas bougé.

**Les mesures automatiques ne décident pas seules.** La justesse et la qualité du créole se jugent par la relecture à l'aveugle, avec les seuils de la section 11.4 du rapport.

**Les 20 questions en créole sont des brouillons** écrits par Claude (`relecture_native: requise`). Un locuteur natif doit les relire ou les réécrire **avant** l'essai complet, pour que leurs résultats comptent. Il suffit de modifier `questions-essai-a3.json` dans le dépôt.

## 7. Après l'essai (propriétaire)

1. Révoquez les trois clés dans chaque console.
2. Supprimez le fichier des clés :

   ```bash
   rm -f ~/.goship-essai-a3/cles.env
   ```

3. Arrêtez la pile :

   ```bash
   (cd ~/goship-ollama-essai && supabase stop --no-backup)
   ```

4. Relevez la dépense réelle sur chaque console et comparez-la au coût calculé dans `synthese-*.md`. Le calcul repose sur les prix du 25/12/2026 et les jetons renvoyés par le fournisseur.
5. Les résultats remplacent les estimations de la section 10 du rapport, puis vous prenez la décision A3. Le choix d'un fournisseur pour E, la préproduction ou la production demandera **une autre autorisation écrite**.
