# GoShip AI — un modèle Ollama local sur l'ordinateur du propriétaire

> Autorisation du propriétaire du 23/12/2026 : « l'adaptateur Ollama en local ». Ce document décrit ce
> qui a été écrit, ce qui est garanti, comment l'essayer sur le Mac et ce qui n'a **pas** été éprouvé.
> Il n'autorise rien de plus : ni fournisseur d'IA en ligne, ni projet d'essai, ni préproduction, ni
> production (préalable A3 de la feuille de route toujours ouvert).

## 1. Ce que c'est

Ollama fait tourner un modèle de langage ouvert (Qwen, par exemple) **sur l'ordinateur lui-même**, sans
service en ligne. Le noyau de GoShip AI parle au modèle par une seule interface (`modele.mjs` :
`repondre({ systeme, messages, outils, langue })`). L'adaptateur
`outils/goship-ai/supabase/functions/_shared/ollama.mjs` traduit cette interface vers l'API `/api/chat`
d'Ollama, et rien de plus.

Le modèle ne reçoit que ce que le noyau lui donne : les consignes, l'historique de la conversation, les
outils de son contexte (ceux que les permissions du compte ouvrent) et le résultat des outils. Chaque
appel d'outil qu'il propose repasse par le noyau : catalogue fermé, schéma strict, puis la base qui
revérifie le compte et la permission. Un modèle local n'a pas plus de droits qu'un autre.

## 2. Les garanties (vérifiées par le banc)

| Garantie | Comment |
|---|---|
| Machine locale seulement | l'adresse d'Ollama doit être `localhost`, `127.0.0.1`, `::1` ou `host.docker.internal` (la pile Supabase locale dans Docker), sans identifiants, sans chemin ; sinon `OLLAMA_NOT_LOCAL` **à la création**, avant tout appel |
| Jamais avec un projet hébergé | `serveur.mjs` ne branche Ollama que si `SUPABASE_URL` est elle aussi locale (`localhost`, `127.0.0.1`, `kong` : la pile `supabase start`). Une fonction Edge du projet d'essai, de la préproduction ou de la production garde « aucun modèle », **même si quelqu'un pose les variables** : le journal dit `OLLAMA_HOSTED_PROJECT_REFUSED` et Ollama n'est jamais appelé |
| Aucun autre fournisseur par ce chemin | `GOSHIP_AI_FOURNISSEUR` n'accepte que `ollama` ; toute autre valeur donne « aucun modèle » (`PROVIDER_REFUSED`) |
| Rien de secret vers Ollama | ni jeton du compte, ni clé du projet, ni en-tête d'autorisation |
| Pannes honnêtes | Ollama arrêté, lent (2 minutes), en erreur, réponse illisible ou de plus d'1 Mo : `MODEL_UNAVAILABLE`, l'assistant le dit, le tour est clos avec l'erreur ; la réponse d'Ollama n'est jamais recopiée |
| Raisonnement retiré | Qwen 3 « réfléchit » par défaut : la réflexion est demandée éteinte (`think: false`, plus rapide), et un texte entre `<think>` et `</think>` est retiré s'il arrive quand même |
| Fonctions Edge inchangées | `assistant-client` et `assistant-equipe` n'importent toujours que `serveur.mjs` et ne nomment pas Ollama ; sans variable posée, rien ne change (« aucun modèle ») |

Banc : `node --test outils/essais-services/essai-goship-ai-ollama.mjs` (6 essais, un faux serveur Ollama
sur `127.0.0.1`, aucun modèle téléchargé, aucun appel sortant), lancé par la CI (`essais.yml`). Le banc du
noyau (`essai-goship-ai-noyau.mjs`, 34 essais) passe sans changement.

## 3. L'essayer sur le Mac

**Le plus simple (23/12/2026)** : `bash outils/goship-ai/essais-mac/lancer.sh` fait toutes les étapes
ci-dessous avec `qwen3:8b`, puis interroge les deux assistants et écrit un rapport (réussi / échec / non testé) :
API d'Ollama, Docker, pile locale jetable dans `~/goship-ollama-essai` (hors du dépôt), chaîne et GoShip AI,
comptes et colis synthétiques, tâches planifiées désactivées, `functions serve --env-file`, outils permis,
outil inconnu forcé par un relais d'essai (127.0.0.1:11435), droits, panne, langues, refus d'un projet hébergé.
Mode d'emploi : `outils/goship-ai/essais-mac/LISEZ-MOI.md`.

À la main — prérequis : Ollama installé et lancé, Docker Desktop, la CLI Supabase.

1. **Le nom exact du modèle.** Le nom « Qwen 3.5b » n'existe pas tel quel chez Ollama ; lisez celui que
   vous avez :

   ```bash
   ollama list
   ```

   Par exemple `qwen3:4b` ou `qwen2.5:3b`. Le modèle doit savoir appeler des outils (Qwen 2.5 et Qwen 3 le
   savent). Une version récente d'Ollama est conseillée (le réglage `think` date de 2025).

2. **Une pile Supabase locale**, jamais un projet en ligne, avec la chaîne de migrations et GoShip AI
   installées comme sur les bases jetables (`outils/essais-services/LISEZ-MOI.md`). **N'y chargez aucune
   sauvegarde de la production** : des comptes synthétiques suffisent.

3. **Un fichier de variables local**, hors du dépôt (par exemple `~/goship-ollama.env`) :

   ```
   GOSHIP_AI_FOURNISSEUR=ollama
   GOSHIP_AI_OLLAMA_MODELE=qwen3:4b
   GOSHIP_AI_OLLAMA_URL=http://host.docker.internal:11434
   ```

   Pas de clé : Ollama n'en demande pas. Ne mettez jamais ces variables dans les secrets d'un projet
   Supabase en ligne (elles y seraient ignorées, mais elles n'ont rien à y faire).

4. **Servir les fonctions** depuis `outils/goship-ai/` :

   ```bash
   supabase functions serve --env-file ~/goship-ollama.env
   ```

5. Se connecter avec un compte synthétique de la pile locale et poser une question à
   `http://127.0.0.1:54321/functions/v1/assistant-equipe`.

Si les fonctions n'atteignent pas Ollama (`MODEL_UNAVAILABLE`), **n'ouvrez pas Ollama au réseau**
(`OLLAMA_HOST=0.0.0.0`) : dites-le-moi, on cherchera une solution qui reste sur la machine.

## 4. Ce qu'il faut savoir avant de juger les réponses

- Un petit modèle (3 à 4 milliards de paramètres) se trompe plus souvent qu'un grand : il peut mal
  choisir un outil, mal résumer une fiche ou mélanger les langues (le créole surtout). C'est un banc
  d'essai pour voir le circuit, pas une mesure de ce que vaudrait l'assistant en service.
- Les réponses sont lentes sur un portable (de quelques secondes à plus d'une minute).
- Les **cinq fiches ne sont pas validées** : sur une pile locale, la recherche n'en sert aucune tant
  qu'elles ne sont pas approuvées dans cette base. Les **trois modules** sont validés (23/12/2026) mais
  doivent être approuvés dans la base locale, comme sur E.

## 5. Éprouvé et non éprouvé

Éprouvé (CI, sans réseau) : refus de toute adresse non locale ; refus avec un projet hébergé ; traduction
des consignes, de l'historique, des outils et des résultats ; un tour complet (outil permis servi, outil
inconnu refusé par le noyau, réponse) ; pannes ; aucun secret vers Ollama.

Vérifié aussi le 23/12/2026, en lecture seule : les deux fonctions Edge déployées sur le projet d'essai E
(version 2) ne contiennent ni Ollama ni `GOSHIP_AI_FOURNISSEUR` ; leur modèle est toujours « aucun ».

**Non éprouvé** (le script `essais-mac/lancer.sh` le fait sur le Mac) : un vrai Ollama et un vrai modèle
(aucun ne tourne dans l'environnement de travail) ;
`supabase functions serve` avec ce fichier de variables ; la joignabilité de `host.docker.internal`
depuis les fonctions sur votre Mac ; la qualité des réponses de Qwen sur les questions de référence
(`docs/goship-ai/connaissances/questions-reference.json`).

## 6. Ce que cela n'autorise pas

Aucun fournisseur d'IA en ligne (A3 reste ouvert), aucune variable posée sur le projet d'essai, la
préproduction ou la production, aucune donnée réelle de client dans la pile locale, aucun allumage de
`assistantEquipe` ou `assistantClient` sur le site.
