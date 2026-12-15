# GoShip AI — Essais de la Phase 1 sur le projet d'essai (E)

> Autorisation du propriétaire du 15/12/2026 : « j'autorise les essais de la phase 1 sur le projet
> d'essai ». Périmètre convenu : installer `outils/goship-ai/sql/goship-ai-noyau.sql`, déclarer le
> réglage `db-pre-request` de PostgREST, déployer les deux fonctions Edge, **sans fournisseur d'IA**.
> Projet : `goship-repetition-essai` (`omrtsyfmnswdpvlmvkmr`), le projet d'essai nommé par la décision
> du CEO du 14/12/2026. Ni la préproduction ni la production n'ont été touchées. Aucun fournisseur
> d'IA n'a été contacté ; aucune clé de service n'a été lue ni utilisée.

## 1. Résultat en une phrase

Sur la vraie plateforme Supabase (PostgreSQL 17.12, PostgREST hébergé, Edge Functions), le noyau se
comporte comme sur la base jetable : la descente vers `goship_assistant` fonctionne, l'assistant ne
peut rien écrire ni lire hors de son catalogue, le site n'est pas affecté, et aucune donnée
opérationnelle n'a bougé.

## 2. Ce qui a été fait, dans l'ordre

| # | Étape | Preuve |
|---|---|---|
| 1 | Relevé en lecture seule du projet | PostgreSQL 17.12 ; SQL exécuté en `postgres` (CREATEROLE, pas super-utilisateur) ; chaîne présente jusqu'à `supabase-courriels-bloques.sql` (absents : `app-intelligence`, `compta-tableau`, `import-stores`, dont le noyau ne dépend pas) ; double authentification non obligatoire ; aucune clé de fournisseur dans Vault ; file `pg_net` vide |
| 2 | Installation du SQL (deux appels : garde + rôle, puis le reste, corps des fonctions recopiés tels quels) | contrôle final `t\|f\|5\|0\|5\|0\|0` ; empreinte md5 du `prosrc` des 15 fonctions `assistant_*` identique au fichier du dépôt (15/15) ; rôle `goship_assistant` sans connexion, sans héritage ; `authenticated` membre `inherit false, set true` |
| 3 | Déclaration de `db-pre-request` | `alter role authenticator set pgrst.db_pre_request = 'public.assistant_avant_requete'` puis `notify pgrst, 'reload config'` ; `rolconfig` le montre ; un visiteur sans en-tête lit toujours `adresse_miami` (200) |
| 4 | Deux comptes synthétiques (`ia-client@goship-essai.invalid`, langue ht ; `ia-employe@goship-essai.invalid`, rôle `employe`) | jetons réels obtenus par `/auth/v1/token` (aal1) |
| 5 | `essai-goship-ai-bout-en-bout.mjs` contre E (noyau exécuté localement, modèle **simulé** en mémoire, base = PostgREST de E) | **25/25** |
| 6 | Déploiement de `assistant-client` puis `assistant-equipe` (version 1, `verify_jwt` vrai, mêmes fichiers que `outils/goship-ai/supabase/functions/`) | essais HTTP ci-dessous |
| 7 | Contrôles finaux et retrait des mots de passe des comptes d'essai | section 5 |

## 3. Les 25 vérifications de bout en bout (étape 5)

Tour client répondu en créole ; même clé rejouée → 409 ; outil de l'équipe refusé au client
(`TOOL_NOT_ALLOWED`) ; `mes_permissions` de l'équipe lit le rôle `employe` ; client sur l'assistant de
l'équipe → 403 ; jeton forgé → 401 ; sans jeton → 401 ; sans fournisseur → 503 `MODEL_UNAVAILABLE`.
Après la descente vers `goship_assistant`, refus `42501` de `creer_colis`, `enregistrer_paiement`,
`mon_resume`, `mes_permissions`, `vue_generale`, des tables `colis`, `clients`, `factures`,
`assistant_messages`, `assistant_journal`, et d'un `POST` sur `colis`. Sans l'en-tête, le catalogue
est refusé ; visiteur avec l'en-tête → `ASSISTANT_CHANNEL_REFUSED` ; en-tête « client » et contexte
« equipe » → `CONTEXT_MISMATCH` ; santé de l'assistant refusée sans `audit_logs.view` ; témoin : sans
l'en-tête, le client lit son `mon_resume` (200).

## 4. Les fonctions Edge déployées (étape 6)

| Appel | `assistant-client` | `assistant-equipe` |
|---|---|---|
| client connecté | 503 `MODEL_UNAVAILABLE`, en créole | 403 `PERMISSION_DENIED` |
| employé connecté | 503 `MODEL_UNAVAILABLE` (voir 6.2) | 503 `MODEL_UNAVAILABLE`, en français |
| sans jeton | 401 `NOT_AUTHENTICATED` (réponse du noyau) | 401 `NOT_AUTHENTICATED` |
| `GET` | 405 | 405 |
| `OPTIONS` | — | 204 |
| champ inconnu dans le corps | — | 400 `INVALID_REQUEST` |

Chaque tour passé par une fonction Edge a été ouvert, journalisé et clos dans la base : le 503 est le
seul effet de l'absence de fournisseur.

## 5. Contrôles finaux (étape 7)

Comptes avant les essais (07:35:34 UTC) et après :

| Table | Avant | Après | Écart |
|---|---|---|---|
| `clients`, `auth.users` | 2 | 4 | les deux comptes d'essai |
| `journal_audit` | 5 | 8 | `client.creation` ×2, `client.role` ×1 (ids 6 à 8 consommés par une création annulée) |
| `colis`, `colis_historique` | 1, 1 | 1, 1 | aucun |
| `factures`, `paiements`, `prealertes` | 0 | 0 | aucun |
| `notifications`, `notification_envois` | 1, 1 | 1, 1 | aucun |
| `compta_ecritures` | 0 | 0 | aucun |
| `net._http_response`, `net.http_request_queue` | 0 | 0 | **aucune requête sortante** |

Tables de l'assistant : 7 conversations (5 client, 2 équipe). `assistant_journal` n'a **aucune colonne
de contenu** (événement, outil, empreinte, résultat, durée, lignes) : aucun message n'y figure. Les
tours « REPONDU » viennent du modèle simulé de l'étape 5, jamais d'un fournisseur.

Mots de passe des deux comptes d'essai retirés (`encrypted_password` vide), sessions effacées, aucun
jeton de rafraîchissement actif ; une connexion par mot de passe est refusée (400). Les comptes restent
(un compte ne s'efface pas : `clients.id` suit `auth.users` en cascade).

## 6. Constats

1. **`service_role` gardait l'accès aux objets de l'assistant — corrigé le 15/12/2026.** Les
   privilèges par défaut de Supabase donnaient à `service_role` les 4 tables et toutes les fonctions
   `assistant_*`, et les compteurs (séquences) de `assistant_messages` et `assistant_journal` aussi
   aux visiteurs et aux comptes connectés. Rien n'était ouvert à un utilisateur (aucune fonction Edge
   n'utilise la clé de service, et un compteur seul ne donne aucune donnée), mais le propriétaire a
   demandé le retrait. Le fichier retire désormais tables, compteurs et fonctions à `service_role`,
   et les compteurs à tous les rôles d'API ; seule `assistant_avant_requete` reste ouverte à tout
   rôle, parce que PostgREST l'appelle avant chaque requête (sinon les appels de `service_role`
   casseraient). Le banc reproduit les privilèges par défaut de Supabase : ses trois vérifications
   échouent sur l'ancien fichier et passent sur le nouveau (148/148). Les mêmes retraits ont été
   appliqués sur E : aucune table ni aucun compteur pour `service_role`, aucun compteur pour les
   rôles d'API, catalogue de `goship_assistant` inchangé (5), `assistant_sante` et
   `assistant_regler` toujours ouvertes aux comptes connectés, l'API répond toujours (200 sans
   l'en-tête). E reste identique au fichier.
2. **Un employé est admis par l'assistant des clients.** La porte du contexte « client » est
   `peut('clients.view', auth.uid())` : tout compte qui peut voir son propre profil, ce qui comprend
   l'équipe. Un employé obtient donc un tour client (sans aucune donnée de client en Phase 1). C'est la
   conception actuelle ; à trancher en Phase 5, quand l'assistant des clients lira des données :
   refuser l'équipe, ou la laisser essayer l'assistant des clients sur son propre compte.
3. **Fonctions ouvertes à tous.** Hors catalogue, `goship_assistant` ne peut appeler sur E que 9
   fonctions ouvertes à `PUBLIC` par PostgreSQL (`adresse_miami`, `courriels_compte_textes`,
   `html_echappe`, `langue_notification`, `modele_whatsapp`, `montant_notification`,
   `notification_textes`, `rendre_notification`, `suivre_colis`) — moins que les 13 de la base jetable,
   parce que trois migrations manquent sur E. Toutes en lecture ; risque résiduel 3 du modèle de
   sécurité inchangé.
4. **RLS** activée sur les 4 tables, aucune règle : seules les fonctions y touchent.
5. **Second passage du SQL** (rejouabilité) non refait sur E : prouvé sur la base jetable.

## 7. Ce qui reste en place sur E, et comment le retirer

Restent en place (périmètre autorisé) : le SQL du noyau, le réglage `db-pre-request`, les deux
fonctions Edge (sans fournisseur : elles répondent 503), les deux comptes d'essai sans mot de passe et
les conversations d'essai.

Retour arrière, si le propriétaire le demande :

```sql
alter role authenticator reset pgrst.db_pre_request;
notify pgrst, 'reload config';
```

puis supprimer les fonctions `assistant-client` et `assistant-equipe` (Supabase > Edge Functions).
Le réglage retiré, l'en-tête `x-goship-assistant` n'a plus aucun effet ; les objets SQL de
l'assistant restent inertes.

## 8. Ce que ces essais n'autorisent pas

Ni fournisseur d'IA (A3), ni préproduction, ni production, ni entrée du SQL dans `migrations.txt`, ni
Phase 2. Chaque étape demande sa propre autorisation écrite.
