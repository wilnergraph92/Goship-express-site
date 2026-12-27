# GoShip AI — l'anti-robot du chat des visiteurs (Cloudflare Turnstile)

> Décision du propriétaire du 26/12/2026 (C2 de `GOSHIP-AI-CUSTOMER-SECURITY.md`) : **Cloudflare Turnstile**,
> plutôt qu'une preuve de travail sans fournisseur. Ce document décrit ce qui est écrit dans le dépôt, ce que le
> propriétaire doit faire chez Cloudflare et dans Supabase, et l'ordre à suivre. **Le code est inerte tant que les
> clés ne sont pas posées** : sans elles, rien ne change pour les visiteurs.
>
> **État au 26/12/2026 : en service en production.** Les étapes A à F du §3 ont été faites le 26/12/2026 ; les
> résultats de l'essai sont au §6.

## 1. Ce que fait l'anti-robot

1. Un visiteur **non connecté** ouvre la fenêtre de l'assistant sur la page Support. À ce moment seulement, la page
   charge le script de Cloudflare et lui fait passer un défi. Le défi est le plus souvent **invisible**
   (`appearance: interaction-only`) ; une case à cocher n'apparaît, dans la fenêtre, qu'en cas de doute.
2. Sa **première question** part avec le jeton du défi (champ `verification`). La fonction Edge `assistant-client`
   le vérifie chez Cloudflare (`siteverify`) **avant tout appel à la base**. Refusé, expiré, ou Cloudflare
   injoignable : la question est refusée et rien ne part vers la base (on ferme plutôt qu'on ouvre).
3. Les questions suivantes de la même conversation n'ont pas de défi : une conversation appartient à son
   installation (la base répond `CONVERSATION_NOT_FOUND` à toute autre) et l'installation a ses quotas (10 par heure,
   30 par jour). Pour dépasser ces quotas, un robot doit changer d'installation, donc ouvrir une nouvelle conversation,
   donc réussir un nouveau défi.
4. Les clients connectés et l'assistant de l'équipe ne sont **jamais** concernés.

| Code (fonction Edge) | Statut | Quand |
|---|---|---|
| `BOT_CHECK_REQUIRED` | 403 | anti-robot allumé, première question d'un visiteur sans jeton |
| `BOT_CHECK_FAILED` | 403 | jeton refusé ou déjà utilisé (un jeton dure 5 minutes et ne sert qu'une fois) |
| `BOT_CHECK_UNAVAILABLE` | 503 | Cloudflare injoignable, délai de 8 s dépassé, ou clé secrète refusée par Cloudflare |

Le journal de la fonction note l'événement `anti-robot` et une raison (`refuse`, `expire`, `reglage`,
`indisponible`), jamais le jeton ni la clé.

## 2. Ce qui est dans le dépôt

| Fichier | Rôle |
|---|---|
| `outils/goship-ai/supabase/functions/_shared/turnstile.mjs` | La vérification chez Cloudflare (API documentée « Validate the token », consultée le 26/12/2026) : `POST https://challenges.cloudflare.com/turnstile/v0/siteverify`, JSON `{secret, response, remoteip}`, aucune redirection, 8 s au plus ; seul `success: true` vaut un succès |
| `_shared/noyau.mjs` | Le champ `verification` (2 048 signes au plus) ; la règle « première question d'un visiteur » ; les trois codes |
| `_shared/serveur.mjs` | Lit `GOSHIP_TURNSTILE_SECRET` (assistant des clients seulement). Absente : anti-robot éteint |
| `_shared/erreurs.mjs`, `_shared/langue.mjs` | Statuts et phrases des trois codes, dans les quatre langues |
| `assets/js/api.js` | `turnstileSiteKey` (clé **publique**) lue dans `config.js` → `API.assistantClient.antiRobot` ; jamais en démonstration ; un client connecté n'envoie pas de jeton |
| `assets/js/assistant-client.js` | Le défi : script chargé à l'ouverture de la fenêtre par un visiteur, rendu dans la fenêtre, jeton joint à la première question, nouveau défi après usage ou refus. Cloudflare n'a pas le créole : le défi parle français sur les pages en créole |
| `outils/generateur/build.py` | Avec `turnstileSiteKey` : `script-src` et `frame-src https://challenges.cloudflare.com` dans la politique de sécurité de **toutes les pages qui portent l'assistant** depuis le 26/12/2026 (demande du propriétaire : d'abord la page Support seule ; Mon compte exclue, on y est connecté) et l'en-tête commun ; le défi n'est chargé que si un visiteur ouvre la fenêtre ; la section « Assistant du site et anti-robot » (d'abord « Assistant de la page Support et anti-robot ») de la politique de confidentialité (traduite) |
| `outils/generateur/pages/textes-compte.html` | Les quatre textes de la fenêtre (`assistant-verification`, `assistant-erreur-BOT_CHECK_*`), traduits |

Bancs : `essai-goship-ai-turnstile.mjs` (13 essais, Cloudflare simulé : verdicts, panne fermée, secret jamais rendu,
rien vers la base avant le verdict, clients et équipe jamais concernés) et la section H
d'`essai-assistant-client-navigateur.mjs` (10 vérifications dans un vrai navigateur, script de Cloudflare et fonction
simulés : rien de Cloudflare sans clé ni avant l'ouverture, jeton à la première question seulement, refus, erreur du
défi, page en créole).

## 3. Ce que doit faire le propriétaire, dans cet ordre

L'ordre compte : une fonction Edge d'avant ce changement refuse le champ `verification` (`INVALID_REQUEST`). La
fonction doit donc être redéployée **avant** que la clé publique arrive sur le site.

**Étape A — Cloudflare (le propriétaire, une fois).**
1. Créer un compte Cloudflare gratuit (dash.cloudflare.com). Turnstile est gratuit ; le site n'a pas besoin d'être
   hébergé chez Cloudflare.
2. Turnstile > Ajouter un widget. Nom : « GoShip — chat des visiteurs ». Noms d'hôte : `goshipexpress.net` et
   `www.goshipexpress.net` (ni `localhost`, ni autre domaine). Mode : **Managed** (géré). Pas de pré-autorisation.
3. Cloudflare donne deux clés :
   - la **clé de site** (publique, commence par `0x`) : elle peut être donnée dans le chat, elle ira dans `config.js` ;
   - la **clé secrète** : **ne jamais la coller dans le chat, le dépôt ou un fichier**. Elle ne va que dans les
     secrets de Supabase (étape D).

**Étape B — redéployer les fonctions Edge** (le propriétaire, depuis son ordinateur, comme le 26/12/2026), depuis le
commit de fusion de ce changement, vérifié par `git log --oneline -1` :

```bash
npx supabase functions deploy assistant-client assistant-equipe --project-ref gpfdyslysqjmojgzggib --use-api
```

Sans `GOSHIP_TURNSTILE_SECRET`, la nouvelle version se comporte exactement comme l'ancienne.

**Étape C — la clé publique sur le site** (Claude, sur autorisation écrite) : `turnstileSiteKey: '0x…'` dans
`config.js`, `build.py` puis `traduire.py` (politique de sécurité de la page Support, politique de confidentialité),
PR, fusion, mise en ligne. Les visiteurs envoient alors un jeton ; la fonction l'ignore encore (pas de clé secrète).

**Étape D — la clé secrète dans Supabase** (le propriétaire) : Supabase > Edge Functions > Secrets > ajouter
`GOSHIP_TURNSTILE_SECRET` = la clé secrète de Cloudflare. L'anti-robot est **allumé** dès l'enregistrement.

**Étape E — la signature du canal** (le propriétaire ; indispensable pour que l'anti-robot serve à quelque chose).
Sans elle, un robot peut appeler la base directement (PostgREST) sans passer par la fonction, donc sans défi
(`GOSHIP-AI-CUSTOMER-SECURITY.md`, risque 2). Choisir une valeur aléatoire d'au moins 32 signes (par exemple
`openssl rand -hex 32` sur son ordinateur), sans la montrer à personne, puis, **dans cet ordre** :
1. Supabase > Edge Functions > Secrets : `GOSHIP_CANAL_VISITEUR_SECRET` = cette valeur (la fonction signe ; la base
   ne vérifie pas encore : rien ne change) ;
2. Supabase > SQL Editor : `select vault.create_secret('<la valeur>', 'assistant_canal_secret');` (la base exige la
   signature à partir de cet instant). Dans l'ordre inverse, le chat des visiteurs serait refusé entre les deux.

**Étape F — l'essai** (Claude, sur autorisation écrite) : un visiteur sans jeton reçoit `BOT_CHECK_REQUIRED` ; un appel
direct de la base sans signature est refusé (`ASSISTANT_CHANNEL_REFUSED`) ; dans un navigateur, la page Support charge
le défi et la première question reçoit sa réponse ; les conversations d'essai sont effacées.

**Retour arrière.** Supprimer `GOSHIP_TURNSTILE_SECRET` éteint l'anti-robot aussitôt (les jetons envoyés par le site
sont alors ignorés). Retirer `turnstileSiteKey` de `config.js` (puis `build.py`) arrête le chargement du script.
Pour la signature : supprimer d'abord le secret du coffre (`assistant_canal_secret`), puis celui de la fonction.

## 4. Ce que l'anti-robot ne fait pas

- Il ne bloque pas un humain malveillant, ni un robot qui résout les défis (services payants de résolution) : il rend
  chaque nouvelle conversation coûteuse, les quotas et le plafond global (300 messages par heure) restent la limite.
- Il ne protège pas la base contre un appel direct tant que la signature du canal (étape E) n'est pas posée.
- Il ajoute un tiers : Cloudflare voit, pendant le défi, l'adresse IP et des informations techniques du navigateur
  du visiteur (jamais sa question). La politique de confidentialité le dit dès que la clé publique est posée.

## 5. À relire

- Les phrases en créole haïtien des trois codes et de la section de la politique de confidentialité ont été écrites
  sans relecture d'une personne de langue maternelle créole.
- Le texte de la section « Assistant de la page Support et anti-robot » de la politique de confidentialité a été
  approuvé par le propriétaire le 26/12/2026, avant l'étape C ; il est en ligne depuis.

## 6. Mise en service du 26/12/2026

| Étape | Fait | Par |
|---|---|---|
| A | Compte Cloudflare et widget « GoShip — chat Support » (mode Managed, `goshipexpress.net` et `www.goshipexpress.net`, sans pré-autorisation ; le choix de la région n'était pas proposé au compte) | le propriétaire |
| B | Fonctions `assistant-client` et `assistant-equipe` redéployées depuis `17b67cf` (fusion de la PR 140), lancées depuis `outils/goship-ai` (depuis la racine du dépôt, le déploiement échoue : `Entrypoint path does not exist`) ; `assistant-client` en version 5, avec `_shared/turnstile.mjs` | le propriétaire |
| C | Clé publique dans `config.js`, pages régénérées, politique de confidentialité complétée (PR 141, fusion `f23aef3`) ; en ligne : Cloudflare autorisé sur la page Support seulement | Claude, sur autorisation écrite |
| D | `GOSHIP_TURNSTILE_SECRET` dans les secrets des fonctions Edge | le propriétaire |
| E | `GOSHIP_CANAL_VISITEUR_SECRET` dans les secrets des fonctions Edge, puis `assistant_canal_secret` dans le coffre (créé à 20 h 24 UTC ; un second lancement de la même ligne répond « duplicate key », sans effet) | le propriétaire |
| F | Essais en production, ci-dessous | Claude, sur autorisation écrite |

**Résultats de l'essai (étape F, 26/12/2026).**

| Essai | Résultat |
|---|---|
| Première question d'un visiteur sans jeton (fonction `assistant-client`) | refusée, 403 `BOT_CHECK_REQUIRED` |
| Première question avec un jeton faux | refusée par Cloudflare, 403 `BOT_CHECK_FAILED` : la clé secrète posée est bien celle du widget (une clé illisible aurait donné `BOT_CHECK_UNAVAILABLE`) |
| Appel direct de `assistant_ouvrir_tour` par PostgREST, sans signature | refusé, 401 `ASSISTANT_CHANNEL_REFUSED` : la signature du canal est exigée |
| Parcours d'un vrai visiteur | deux conversations de visiteurs ouvertes à 20 h 26 et 20 h 43 UTC, après la pose des deux clés, ont chacune reçu leur réponse : le jeton de Cloudflare et la signature ont donc été acceptés |
| Navigateur automatique (Chromium sans affichage) sur la page Support en ligne | Cloudflare ne délivre aucun jeton ; au bout d'une minute, la fenêtre affiche « vérification anti-robot momentanément indisponible » et la question ne part pas. C'est l'effet recherché sur un robot ; le parcours humain n'a donc pas pu être joué par Claude, il est prouvé par les conversations ci-dessus. Aucune tentative de contourner la détection de Cloudflare |

Aucun essai n'a laissé de conversation, de message ni de ligne de journal (tous refusés avant la base) : rien à
effacer. Les deux conversations de visiteurs, dont l'auteur n'est pas connu, sont laissées à la purge (30 jours).
