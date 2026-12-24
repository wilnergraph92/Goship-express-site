# Essais réels d'Ollama local, sur le Mac du propriétaire

Depuis la racine du dépôt, sur le Mac, avec Ollama lancé, Docker Desktop démarré, la CLI
Supabase et Node 18 ou plus :

```bash
bash outils/goship-ai/essais-mac/lancer.sh
```

Durée : 15 à 40 minutes (premier démarrage de la pile, chaîne de migrations, réponses de `qwen3:8b`).
Rien n'est écrit dans le dépôt. Tout va dans `~/goship-ollama-essai/`, qui contient la pile locale
jetable, le fichier de variables `ollama.env`, les journaux et le rapport. À la fin, la pile est
arrêtée et ses volumes sont supprimés (`GARDER=1` pour la laisser démarrée).

Une réponse de `qwen3:8b` peut dépasser 120 s sur un Mac sans carte graphique utilisable : le script
attend 240 s par réponse (`GOSHIP_AI_OLLAMA_DELAI`). Pour changer : `DELAI=300 bash outils/goship-ai/essais-mac/lancer.sh`
(10 à 600 s).

Le script s'arrête de lui-même si une autre pile Supabase locale occupe déjà le port 54321.

À renvoyer : `rapport-<date>.md` et `preuves-<date>.json`. Ils ne contiennent ni mot de passe ni
jeton : le script les retire s'il en trouve.

Ce que le script vérifie et ses garde-fous : en-tête de `lancer.sh` et
`docs/goship-ai/GOSHIP-AI-OLLAMA-LOCAL.md`.
