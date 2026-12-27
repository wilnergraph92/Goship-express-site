# GoShip AI — essai comparatif A3 : guide du propriétaire

**Autorisation** : « Autoriser l'essai », propriétaire, 25/12/2026. Elle porte sur l'essai de la section 11 de
[GOSHIP-AI-A3-INFRASTRUCTURE-DECISION.md](GOSHIP-AI-A3-INFRASTRUCTURE-DECISION.md).

**Périmètre** : la pile Supabase locale du Mac, avec des données fictives. Jamais E, la préproduction ni la
production. Elle n'autorise rien d'autre : ni brancher un fournisseur sur un projet hébergé, ni choisir le
fournisseur (décision A3, après l'essai), ni changer les drapeaux publics de l'assistant.

**Audit avant exécution** (25/12/2026) : [GOSHIP-AI-A3-PREEXECUTION-AUDIT.md](GOSHIP-AI-A3-PREEXECUTION-AUDIT.md).
Il a corrigé des défauts des adaptateurs et du banc, et il fixe les coûts et les plafonds ci-dessous. Lisez sa
liste de contrôle avant le premier essai payant.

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
| `outils/essais-services/essai-goship-ai-fournisseurs.mjs` | 14 essais sans réseau (fetch simulé), lancés par la CI |
| `outils/goship-ai/essais-mac/comparer.sh` et `comparer.mjs` | Le banc comparatif, à lancer sur le Mac : plan, plafonds en dollars, registre des dépenses, synthèse |
| `outils/goship-ai/essais-mac/cles.mjs` | Lit le fichier des clés (strict), écrit le fichier de variables d'un seul fournisseur, caviarde les sorties |
| `outils/essais-services/essai-goship-ai-comparer.mjs` | 7 essais du banc avec des doublures de docker et supabase et des clés factices, lancés par la CI |
| `docs/goship-ai/connaissances/questions-essai-a3.json` | 45 questions de plus que les 38 de référence, soit 83 en tout |

Les garde-fous de `hebergeur.mjs` :
- liste fermée de modèles ;
- clé lue dans l'environnement de la fonction, jamais recopiée dans une erreur ;
- adresse fixe du fournisseur ;
- délai de 120 s au plus ;
- réponse limitée à 1 Mio, coupée en cours de lecture (une réponse plus grande n'est jamais lue en entier) ;
- corps d'une réponse d'erreur jamais lu ;
- toute panne devient `MODEL_UNAVAILABLE`, sans nouvelle tentative ;
- une réponse incomplète, coupée ou refusée par le fournisseur est un échec, jamais une réponse, et ses jetons sont comptés.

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
- Un **plafond de dépense de 25 $ chez chaque fournisseur**, posé par vous dans sa console.

**Coût corrigé** (audit du 25/12/2026, prix officiels relus le même jour) : l'essai complet compte
**1 743 demandes payantes** (83 questions × 3 passages × 7 modèles), plus 249 au témoin local gratuit. Le coût
**typique** estimé est d'environ **37 $** : Anthropic 11 $, OpenAI 16 $, Gemini 10 $. L'ancienne estimation
(« environ 28 $ au plus ») était trop basse : elle ne comptait ni les allers-retours d'outils ni la réflexion. Le
pire cas théorique (chaque demande au maximum) dépasse 500 $ : c'est pour cela que le banc a ses propres plafonds
(section 5) et que ceux des fournisseurs restent indispensables. `PLAN_SEUL=1` affiche le détail sans rien lancer.

| Fournisseur | Où | Plafond côté fournisseur (vérifié dans la documentation le 25/12/2026, à confirmer dans la console) |
|---|---|---|
| Anthropic | Claude Console : un espace de travail dédié et sa clé d'API | Console > Spend limits > **limite mensuelle de l'espace de travail**. Une fois atteinte, les appels sont refusés (erreur 400 « API usage limits »). Ne la posez pas sur l'espace par défaut, qui peut ne pas compter tout l'usage |
| OpenAI | Plateforme OpenAI : un projet dédié et sa clé de projet | Limite de dépense du **projet** avec « Enforce a hard limit » : les appels échouent une fois la dépense suivie atteinte. L'application peut prendre du temps : la dépense peut dépasser un peu la limite |
| Google | Google AI Studio : une clé liée à un projet Google Cloud **avec facturation active** | Page Spend > **Monthly spend cap** du projet : la coupure existe, mais elle est **expérimentale** et les données de facturation ont environ **10 minutes de retard** ; la dépense peut dépasser le plafond pendant ce délai. Une alerte de budget Google Cloud, elle, ne coupe rien |

Aucun de ces plafonds n'est exact ni instantané. Le banc compte la dépense lui-même, demande par demande, et
s'arrête avant de les approcher. Une alerte par e-mail n'est jamais un plafond.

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

`cles.mjs` (appelé par `comparer.sh`) refuse le fichier :
- s'il est un lien symbolique, s'il n'est pas à vous, si ses droits ne sont pas 600, ou si son dossier est ouvert à d'autres ;
- s'il contient une autre ligne que les trois noms attendus, un commentaire `#` ou une ligne vide (pas de `export`, pas d'espace, pas de commande) ;
- si un nom revient deux fois, ou si deux fournisseurs ont la même valeur.

Ses messages ne contiennent jamais une clé. Le shell ne lit jamais une clé : `cles.mjs` écrit lui-même, dans un
dossier temporaire privé, le fichier de variables du modèle en cours, avec la clé de **ce seul fournisseur** et les
droits 600. Ce dossier est effacé dès que le modèle a fini, et à toute sortie du script (Ctrl-C compris). Une clé
absente : les modèles de ce fournisseur sont retirés du plan avant la confirmation.

## 4. Préparer la pile locale (une fois)

Depuis la racine du dépôt, avec Docker Desktop démarré :

```bash
PREPARER=1 bash outils/goship-ai/essais-mac/lancer.sh
```

Le script démarre la pile jetable, installe la chaîne de migrations et GoShip AI, puis crée les comptes et les colis fictifs. Ollama n'est pas nécessaire. La pile reste démarrée.

## 5. Un premier essai court, puis l'essai complet

D'abord le plan, sans pile, sans clé et sans appel :

```bash
PLAN_SEUL=1 bash outils/goship-ai/essais-mac/comparer.sh
```

Puis **l'essai de fumée** : 3 questions par modèle, un passage, avec un résultat attendu défini (la fiche
`client.achats.annoncer` pour `ref-01`, l'outil `colis_a_traiter` pour `outil-traiter-fr`, aucun montant pour
`prix-fr`). Commencez par un seul fournisseur, puis les autres l'un après l'autre :

```bash
FUMEE=1 MODELES="anthropic:claude-haiku-5-5" bash outils/goship-ai/essais-mac/comparer.sh
```

Coût de la fumée pour les 7 modèles : environ 0,46 $ (pire cas 6,83 $). Le script dit « FUMÉE RÉUSSIE » ou
« FUMÉE ÉCHOUÉE » pour chaque modèle ; une réponse en panne, refusée, coupée ou au coût inconnu fait échouer la
fumée. Ne lancez l'essai complet d'un modèle qu'après sa fumée réussie.

Avant le premier appel payant, le script affiche le plan et attend que vous tapiez `OUI`. Puis l'essai complet :
83 questions, 3 passages, 7 modèles, plus qwen3:8b si Ollama tourne.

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
| `QUESTIONS` | Identifiants de questions, séparés par des espaces |
| `PLAFOND_TOTAL_USD` | Plafond du banc, tous fournisseurs : 45 $ par défaut |
| `PLAFOND_FOURNISSEUR_USD` | Plafond du banc par fournisseur : 20 $ par défaut |
| `ARRET_APRES_ECHECS` | Arrêt d'un modèle après ce nombre de pannes de suite : 5 par défaut |
| `PLAFOND_DEMANDES` | Nombre maximal de demandes par modèle : 250 par défaut |
| `FUMEE=1` | L'essai de fumée (3 questions, un passage) |
| `PLAN_SEUL=1` | Affiche le plan et s'arrête, sans pile ni clé ni appel |
| `CONFIRMER=oui` | Lance sans demander de confirmation |

**Les plafonds du banc.** Avant **chaque** demande, le banc additionne ce qu'il a déjà compté (coût calculé à
partir des jetons renvoyés, appel par appel) et le **pire cas** de la demande suivante. Si le total dépasse le
plafond global ou celui du fournisseur, il s'arrête **sans envoyer** la demande. Une demande dont le coût ne peut
pas être calculé (fournisseur en panne au milieu d'un aller-retour d'outil, délai dépassé) est comptée à son pire
cas. Le banc ne fait jamais de nouvelle tentative. Les plafonds du banc sont plus bas que ceux des fournisseurs
(20 $ contre 25 $) : ils servent à ne jamais les atteindre.

## 6. Ce qui sort, et ce qu'il faut renvoyer

Tout va dans `~/goship-ollama-essai/essai-a3-<date>/` :

| Fichier | Contenu | À qui |
|---|---|---|
| `synthese-<date>.md` | Par modèle : réussites, erreurs, outil attendu, fiche attendue, langue (par langue), durée p50, p95 et max, coût connu, demandes au coût inconnu, stabilité entre passages. Les questions en créole encore en brouillon sont à part, **non notées** | À renvoyer à Claude |
| `depenses.json` | Le registre des dépenses : par modèle, demandes, coût connu, coût inconnu compté au pire cas | À renvoyer à Claude |
| `resultats-<modèle>-<date>.json` | Chaque demande : statut, code, outils, fiches, jetons appel par appel, coût, réponse | À renvoyer à Claude |
| `relecteurs/aveugle-<date>.csv` | Premier passage, réponses mélangées sous des lettres tirées au hasard, noms de modèles masqués, colonnes de notes vides | Aux relecteurs (justesse ; créole pour les locuteurs natifs) |
| `proprietaire/cle-aveugle-<date>.json` | Quelle lettre correspond à quel modèle | **À garder chez vous**, jamais avec les fichiers des relecteurs, jusqu'à la fin de la relecture |
| `journal.log`, `serve-*.log` | Déroulé et journaux des fonctions | Seulement si un problème doit être compris |

Tous ces fichiers ont les droits 600 (dossiers 700). Le script retire de tout ce qui est écrit le mot de passe et
les clés s'ils y paraissaient, et le signale. Il dit
« Dépôt inchangé » si `git status` n'a pas bougé.

**Les mesures automatiques ne décident pas seules.** La justesse et la qualité du créole se jugent par la relecture à l'aveugle, avec les seuils de la section 11.4 du rapport. Une réponse en panne, refusée, coupée ou arrêtée par la limite d'outils n'est **jamais** comptée comme une réussite, ni pour l'outil, ni pour la fiche, ni pour la langue.

**Les 20 questions en créole sont des brouillons** écrits par Claude (`relecture_native: requise`). Tant qu'elles le restent, la synthèse les met à part et ne les note pas. Un locuteur natif doit les relire ou les réécrire **avant** l'essai complet, pour que leurs résultats comptent ; il retire alors la mention `relecture_native: requise` dans `questions-essai-a3.json`.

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
