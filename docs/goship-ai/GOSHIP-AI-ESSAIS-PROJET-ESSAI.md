# GoShip AI — Essais des Phases 1 à 7 sur le projet d'essai (E)

> Sections 1 à 8 : Phase 1 (noyau). Sections 9 à 16 : Phase 2 (base de connaissances). Sections 17
> à 24 : Phase 3 (lecture des données). Sections 25 à 32 : Phases 4 (formation de l'équipe) et 5
> (assistant des clients). Sections 33 à 40 : Phases 6 (synchronisation) et 7 (file de l'équipe), et
> approbation des trois modules de formation relus (23/12/2026). Section 41 : redéploiement des deux fonctions
> Edge en version 3 (24/12/2026).

> **État actuel au 26/12/2026 : lire d'abord la section 0.** Les sections 1 à 44 sont l'historique, dans
> l'ordre où les choses ont été faites ; elles ne sont pas réécrites. Section 42 : version 4 des fonctions,
> fiches approuvées, canal des visiteurs allumé. Section 43 : permissions de la file (P7-D1). Section 44 : le
> répondeur sans IA (version 5, 9 fiches approuvées).

## 0. État actuel (26/12/2026) — ce qui est vrai maintenant

**Ce qui tourne sur E** (`goship-repetition-essai`, `omrtsyfmnswdpvlmvkmr`) : les sept fichiers SQL de GoShip AI
(noyau, connaissances, données, formation, client, synchro, support) ; `db-pre-request` déclaré ; les deux
fonctions Edge en **version 5** (code de `main` `ad08736`, 26/12 ; 30/30 fichiers identiques au dépôt, section 44) ; la
matrice des permissions avec `support.view` / `support.manage` et les deux fonctions de la file changées par
P7-D1 (`main` `2b2ce72`, PR 122 ; section 43, documentée par la PR 123, `main` `53de1b9`) ; le noyau et la base de
connaissances à jour de `main` `ad08736` (section 44). **Modèle : le répondeur sans IA** — `GOSHIP_AI_FOURNISSEUR=repondeur`
(26/12, section 44), aucun fournisseur d'IA : une question reçoit le texte d'une fiche approuvée, des choix, « aucune
réponse » ou un lien de suivi. Connaissance : **9 fiches approuvées** (4 le 24/12, section 42 ; 5 publiques et les
nouvelles versions des 2 fiches « achats » le 26/12, section 44) ; **attendent** : les fiches sensibles (tarifs,
interdits), l'approbation du propriétaire titulaire, et les fiches des délais et de l'assurance, une décision écrite. Formation : les 3 modules relus **approuvés** (23/12, section 36).
Canal des visiteurs : **allumé sur E seulement** (24/12, section 42) ; éteint partout ailleurs. Drapeaux du
site `assistantEquipe` / `assistantClient` : **non posés**. `SYNCHRO_CONNAISSANCES` : **non posé** sur un projet
hébergé. Ni la préproduction ni la production n'ont reçu quoi que ce soit de GoShip AI.

**La section 40 reste vraie pour ce qu'elle interdit encore** (notifications de la Phase 7, `SYNCHRO_CONNAISSANCES`,
drapeaux du site, fournisseur d'IA en ligne, préproduction, production, `migrations.txt`). Deux de ses
interdictions ont été **levées ensuite par décision du propriétaire du 24/12/2026** (section 42) :
l'approbation des fiches (4 approuvées, la fiche tarif exceptée) et l'allumage du canal des visiteurs (E seulement).
Le 26/12/2026, une nouvelle décision du propriétaire (section 44) a ajouté 5 fiches publiques et les nouvelles versions
des 2 fiches « achats ». Elle a aussi posé le répondeur sans IA sur E : ce n'est pas un fournisseur d'IA.

| Partie | Dans `main` | Installé sur E | Éprouvé sur base jetable | Éprouvé par la vraie API de E | Avec un vrai modèle |
|---|---|---|---|---|---|
| Noyau, canal client et visiteurs (Phases 1, 5) | oui | oui | oui (bancs `essai-goship-ai*.py`, PostgREST réel) | oui (sections 3, 29, 41, 42 : droits, refus, 503 faute de modèle) | **Ollama local seulement**, sur le Mac, pile jetable (23/12 : 59 réussis, 3 échecs ; `GOSHIP-AI-OLLAMA-LOCAL.md`) ; **jamais sur E** |
| Connaissances (Phase 2) | oui | oui | oui | session simulée et API (sections 12–13) | non (aucune fiche importée dans la pile du Mac) |
| Lectures des données (Phase 3) | oui | oui | oui | session simulée et API (sections 19–20) | outils choisis par `qwen3:8b` sur le Mac (23/12) |
| Formation (Phase 4) | oui | oui | oui ; navigateur en mode démo | session simulée (sections 27–28) ; modules approuvés (section 36) | non |
| Synchronisation (Phase 6) | oui | SQL oui ; envoi depuis la CI **non** | oui | session simulée (section 35) | — |
| File de support (Phase 7, incrément 1 + P7-D1) | oui | oui | oui ; **par HTTP depuis le 24/12** (branche en cours) | **session simulée seulement** (sections 35, 43) — pas par l'API REST de E | — |
| Notifications de la file (P7-D2) | **non** | non | non | non | — |

**Décisions P7-D2 à P7-D5** (`GOSHIP-AI-SUPPORT-WORKFLOW.md` §5) : P7-D2 accordée mais **non implémentée** ;
P7-D3, P7-D4, P7-D5 accordées et conformes au code en place, éprouvées sur base jetable (P7-D3 et P7-D5 par
des vérifications explicites ajoutées le 24/12/2026), non rejouées une à une sur E.

**Travail local du 24/12/2026, pas sur E** (branche `claude/focused-turing-e70980`, PR à venir, rien de
fusionné ni d'installé) : signature du canal des visiteurs et purge des visiteurs (`GOSHIP-AI-CUSTOMER-SECURITY.md`
§7), file de support éprouvée par HTTP, brouillon de la première fiche publique (non importée, non approuvée),
brouillons de traduction des 3 modules (`docs/goship-ai/formation/brouillons/`, jamais importés), banc du
Mac étendu (pas encore relancé). Installer l'un d'eux sur E demande une autorisation écrite nommée.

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
Phase 2 (autorisée plus tard, sections 9 à 16). Chaque étape demande sa propre autorisation écrite.

---

# Phase 2 — la base de connaissances gouvernée sur E

> Autorisation du propriétaire du 15/12/2026 : « j'autorise la phase 2 sur le projet d'essai ».
> Installer `outils/goship-ai/sql/goship-ai-connaissances.sql` sur E et l'éprouver. Mêmes limites
> que la Phase 1 : ni préproduction, ni production, aucun fournisseur d'IA, aucune clé de service.

## 9. Résultat en une phrase

Sur E, la base de connaissances se comporte comme sur la base jetable : seules les fiches
VÉRIFIÉES sont servies, chacune à son public, avec ses faits vivants lus dans `tarifs()` ; l'import
ne peut rien rendre visible ; une fiche sensible ne peut être approuvée par personne sur E (App
Intelligence n'y est pas installée) ; aucune donnée opérationnelle n'a bougé.

## 10. Le point bloquant, et la décision prise

Le SQL exigeait `est_proprietaire()`, la fonction d'App Intelligence
(`supabase-app-intelligence.sql`), qui **n'est pas installée sur E** (ni les deux migrations qui la
suivent). Installer App Intelligence sur E n'était pas autorisé. Décision du propriétaire du
15/12/2026 : **rendre App Intelligence facultative**.

- Nouvelle aide `connaissance_proprietaire()` (fermée à tous les comptes) : `est_proprietaire()` si
  elle existe, sinon **faux**. `connaissance_droit()` l'utilise partout à la place de
  `est_proprietaire()`.
- Sans App Intelligence, seule l'administration (`settings.manage`) voit, rédige et approuve, et
  **aucune fiche sensible ne peut être approuvée** : la règle est plus stricte, jamais plus large.
- Banc : nouvelle section L (sans App Intelligence) ; **179/179**.
- Conséquence assumée : le chemin « titulaire propriétaire en session `aal2` » n'est **pas prouvé
  sur E** ; il l'est sur la base jetable (banc, sections D et E).

## 11. Ce qui a été fait, dans l'ordre

| # | Étape | Preuve |
|---|---|---|
| 1 | Relevé en lecture seule (16:23 UTC) | `est_proprietaire` et `app_proprietaires` absents ; clients 4, comptes 4, journal 8 lignes (dernier id 11), colis 1, historique 1, factures, paiements, pré-alertes 0, notifications 1, envois 1, comptabilité 0, file `pg_net` vide, 7 conversations ; `tarifs()` = 5 / 5 / pas de promotion / 10 ; empreinte du noyau `a51c0476…` |
| 2 | Installation du SQL (quatre appels : garde, rôle, tables, déclencheurs ; aides, contrôles, faits ; écritures de l'équipe, import, lectures ; recherche, droits, contrôle) | ligne de contrôle `6\|6\|0\|0\|1\|0\|5\|5` (attendue) ; 28 fonctions ; empreinte globale `nom:md5(corps)` **`9044852a…`, identique au fichier du dépôt** ; aucune fonction ouverte à `service_role` ni à `anon` ; ouvertes à `authenticated` : les 9 fonctions de l'équipe seulement ; rôle d'import sans connexion, sans héritage, 2 connexions au plus |
| 3 | Import des 5 fiches du dépôt (`connaissances.py lot`, commit `d4b7481`) par le rôle d'import | toutes `PENDING_VALIDATION`, origine `import_depot`, sans auteur ; 7 verdicts ok sur 7 ; empreintes SHA-256 identiques au calcul local. **Elles restent en attente** : la validation des vraies fiches est celle du propriétaire |
| 4 | Un compte d'administration synthétique (`ia-admin@goship-essai.invalid`, sans mot de passe, `definir_admin`) | rôle `admin`, `settings.manage` vrai |
| 5 | Import de 4 fiches **synthétiques** (mot-clé « Zebulon », source : ce document) | `client.essai.projet_e`, `interne.essai.projet_e` (`shipments.view`), `client.essai.faits_e` (`{{tarif_par_livre}}`, `{{frais_service}}`), `client.essai.suspendue_e` (dépendance obligatoire absente : verdict « avertissement ») |
| 6 | Approbation des 4 fiches synthétiques par `ia-admin` | les 4 `VERIFIED` |
| 7 | Essais SQL, HTTP, Edge, noyau | sections 12 et 13 |
| 8 | Nettoyage | section 14 |

L'appartenance de `postgres` au rôle d'import est prise le temps d'un appel
(`grant … with set true, inherit false`, `set role`, `reset role`, puis
`revoke … granted by postgres`) : il ne reste que la ligne d'origine (`supabase_admin`, ADMIN).
Un premier appel raté (une lecture faite en `authenticated`, refusée) a tout annulé, sauf une ligne
d'appartenance, retirée à l'appel suivant ; les numéros de version 6 à 9 ont été consommés par cet
appel annulé.

## 12. Les vérifications

**En SQL, session simulée** (`set local role authenticated` + `request.jwt.claims`) :

| Vérification | Attendu | Obtenu |
|---|---|---|
| `ia-admin` en `aal2` approuve la fiche sensible `client.tarifs.transport` | refus | `PERMISSION_DENIED` « Une fiche sensible ne s'approuve que par le propriétaire, avec son code. » |
| un employé approuve une version | refus | `PERMISSION_DENIED` |
| un client lit la liste à revoir | refus | `PERMISSION_DENIED` |
| `update` direct du statut, même en `postgres` | refus | `INVALID_TRANSITION` |
| `update` direct du contenu | refus | `KNOWLEDGE_RECORD_LOCKED` |
| `delete` d'une version | refus | `KNOWLEDGE_RECORD_LOCKED` |
| `connaissances_sante()` par `ia-admin` | 4 VERIFIED, 5 en attente | idem ; `suspendues_ici` = `client.essai.suspendue_e` ; traductions en, es, ht manquantes pour les 4 fiches synthétiques |

**Par la vraie API PostgREST de E** (jetons réels, mot de passe temporaire) : **16/16**.

| Vérification | Obtenu |
|---|---|
| client, en-tête `client`, « Zebulon » | 200 : `client.essai.faits_e`, `client.essai.projet_e` |
| … jamais la fiche interne, jamais la fiche suspendue, aucune fiche en attente | vérifié |
| … faits vivants | extrait : « le transport Zebulon coûte 5 USD par livre, avec des frais de 10 USD par facture » ; aucun `{{` restant |
| client, question sur le tarif du transport | la fiche `client.tarifs.transport` (en attente) n'est **pas** servie |
| client avec l'en-tête de l'équipe | 403 `PERMISSION_DENIED` |
| client sans en-tête | fermé |
| employé, en-tête `equipe` | 200 : les deux fiches client et `interne.essai.projet_e` ; jamais la suspendue |
| lecture directe de `connaissances_versions` (client ; employé par le canal de l'assistant) | refusée |
| client qui appelle l'approbation | 403 `PERMISSION_DENIED` |
| l'assistant (canal de l'équipe) qui rédige une fiche | refusé |
| visiteur sans jeton, liste à revoir | refusé |
| question en anglais (`p_langue = en`) | les fiches françaises servies avec `langue_de_repli = true` |

## 13. Le noyau et les fonctions Edge

- **Fonction Edge déployée** (`assistant-client`, version 1, celle de la Phase 1, non redéployée) :
  503 `MODEL_UNAVAILABLE`, comme attendu sans fournisseur. Le journal de la conversation montre
  `rechercher_connaissances` → OK, **2 lignes** : la recherche passe par le rôle `goship_assistant`
  et trouve les fiches avant que l'absence de modèle n'arrête le tour.
- **Noyau du dépôt exécuté localement contre E** (modèle **simulé**, en mémoire) : 200 ; `sources`
  porte `langue`, `langue_de_repli` et `verifie_le` (ajouts de la Phase 2) ; les consignes vues par
  le modèle contiennent 5 USD et 10 USD, aucun `{{`, ni la fiche interne ni la suspendue.
- **Pourquoi les fonctions Edge n'ont pas été redéployées** : la seule différence est la forme de
  `sources`, qui n'est rendue que lorsqu'un modèle répond. Sans fournisseur, la nouvelle version ne
  serait pas observable sur E ; elle est prouvée par le noyau local ci-dessus et par
  `essai-goship-ai-noyau.mjs` (24/24). Le redéploiement se fera avec le fournisseur (A3).

## 14. Nettoyage et contrôles finaux

- Les 4 fiches synthétiques sont **dépréciées** (motif « Fin des essais du projet E ») : l'assistant
  ne sert plus rien sur E.
- Mots de passe des trois comptes d'essai retirés, sessions et jetons de rafraîchissement effacés ;
  le fichier du mot de passe temporaire est détruit.
- Comptages contre le relevé : colis 1, historique 1, factures 0, paiements 0, pré-alertes 0,
  notifications 1, envois 1, comptabilité 0, file `pg_net` 0 : **inchangés**. Clients et comptes
  4 → 5 (`ia-admin`). Conversations 7 → 9 (fonction Edge et noyau local). `tarifs()` inchangé.
- Journal d'audit, lignes nouvelles : `client.creation` 1 et `client.role` 1 (`ia-admin`),
  `connaissance.import` 2 (les deux lots), `connaissance.approbation` 4,
  `connaissance.depreciation` 4. Rien d'autre.
- Versions : 5 `PENDING_VALIDATION` (les vraies fiches), 4 `DEPRECATED` (les synthétiques).
- Empreinte du noyau de la Phase 1 : `a51c0476…`, **inchangée** ; `db-pre-request` toujours déclaré.

## 15. Ce qui reste en place sur E, et comment le retirer

Restent : le SQL des connaissances (tables, fonctions, rôle d'import sans connexion), les 5 vraies
fiches **en attente**, les 4 fiches synthétiques dépréciées, le compte `ia-admin` sans mot de passe.
La fiche `client.tarifs.transport` ne peut être ni approuvée ni refusée sur E tant qu'App
Intelligence n'y est pas : c'est voulu.

Retour arrière, si le propriétaire le demande : l'assistant ne sert que des fiches VÉRIFIÉES et il
n'y en a plus ; rien d'autre n'est nécessaire. Pour tout retirer, supprimer les objets
`connaissance*` et le rôle `goship_connaissances_import` (aucune autre table n'en dépend), puis
rejouer `goship-ai-noyau.sql` pour remettre la version Phase 1 de `assistant_rechercher_connaissances`.

## 16. Ce que ces essais n'autorisent pas

Ni l'approbation des vraies fiches (validation du propriétaire), ni l'installation d'App Intelligence
sur E, ni fournisseur d'IA (A3), ni préproduction, ni production, ni entrée du SQL dans
`migrations.txt`, ni Phase 3. Chaque étape demande sa propre autorisation écrite.

---

# Phase 3 — lecture des données en temps réel, sur E

> Autorisation du propriétaire du 15/12/2026 : « installer la Phase 3 sur le projet d'essai, en
> préproduction », précisée le même jour par son choix « **Projet d'essai E seulement** » : installer
> `outils/goship-ai/sql/goship-ai-donnees.sql` sur E, sans fournisseur d'IA ; la préproduction attend
> que `goship-staging` existe et une autorisation nommée (GO/NO-GO C7, A2). Rien n'a été fait en
> préproduction ni en production ; aucun fournisseur d'IA n'a été contacté ; aucune clé de service
> n'a été lue ni utilisée.

## 17. Résultat en une phrase

Sur E, les huit outils de lecture de l'équipe se comportent comme sur la base jetable : chacun ne
répond qu'au canal de l'assistant de l'équipe et sous la permission de son module, en transaction
lecture seule, avec la même enveloppe ; l'employé ne lit ni l'argent, ni la comptabilité, ni
l'activité ; le client n'en lit aucun ; aucune donnée opérationnelle n'a bougé.

## 18. Ce qui a été fait, dans l'ordre

| # | Étape | Preuve |
|---|---|---|
| 1 | Relevé en lecture seule (19:09 UTC) | clients 5, comptes 5, journal d'audit 20 lignes (dernier id 24), colis 1, historique 1, factures, paiements, pré-alertes 0, notifications 1, envois 1, comptabilité 0, file `pg_net` 0 ; 9 conversations, 29 lignes de journal de l'assistant, 15 fonctions `assistant_*` ; `db-pre-request` déclaré ; toutes les lectures appelées par les outils présentes |
| 2 | Installation du SQL en deux appels (garde, aides, outils 3.1 à 3.4 ; outils 3.5 à 3.8, droits, contrôle) | ligne de contrôle **`8\|0\|0\|4\|0`** (attendue) |
| 3 | Empreinte du code installé : `md5` de `nom:md5(corps)` des 12 fonctions | **`689a029a…`, identique au fichier du dépôt** (et chaque fonction une à une) |
| 4 | Contrôle du noyau | **`t\|f\|13\|0\|13\|0\|0`** (les 5 d'avant, plus les 8) ; seules fonctions `assistant_*` ouvertes à un rôle d'API : `assistant_avant_requete` (la fonction avant requête, à tous, voulu), `assistant_regler` et `assistant_sante` (Phase 1, à `authenticated`, sous permission) |
| 5 | Essais SQL, HTTP, noyau | sections 19 et 20 |
| 6 | Nettoyage | section 21 |

## 19. Les vérifications

**En SQL, session simulée** (`set local role authenticated`, `request.jwt.claims`, `request.headers`,
puis `assistant_avant_requete()`, comme PostgREST) : **33/33**.

| Vérification | Attendu | Obtenu |
|---|---|---|
| `ia-admin`, les huit outils (et `comptabilite` en `resultat`, `bilan`, `tresorerie`) | 200, enveloppe à 12 clés, rôle `goship_assistant` | idem ; `comptabilite` en DOP, les autres en USD ; transaction `on` en lecture seule, délai 5 s |
| `ia-employe` : `colis_situation`, `colis_a_traiter`, `clients_situation`, `factures_impayees` | permis | idem ; `clients_situation` sans actifs ni segments (`parties_masquees` : `reports.view`) |
| `ia-employe` : `finances_periode`, `comparer_periodes`, `comptabilite`, `activite_periode` | refus | `PERMISSION_DENIED` (×4) |
| `ia-client`, canal client | refus | `TOOL_NOT_ALLOWED` |
| `ia-client`, canal de l'équipe | refus | `PERMISSION_DENIED` |
| client ou administrateur **sans** l'en-tête | outil fermé | `permission denied for function` (resté `authenticated`) |
| en-tête `client`, contexte `equipe` demandé | refus | `CONTEXT_MISMATCH` |
| période inconnue, période personnalisée de 400 jours, dates sans période personnalisée, trésorerie datée | refus | `INVALID_PERIOD` (×4) |
| limite 26, tri inconnu, état comptable inconnu | refus | `INVALID_INPUT` (×3) |
| aide `assistant_d_texte` appelée par l'assistant | fermée | `permission denied for function` |
| après un outil, revenu en `postgres`, une écriture (`update … where false`) | refus | `25006 cannot execute UPDATE in a read-only transaction` ; isolément : `transaction_read_only` `off` avant l'outil, `on` après |

**Par la vraie API PostgREST de E** (jetons réels, mot de passe temporaire) : **31/31** — les huit
outils pour `ia-admin` (200, enveloppe complète, outil nommé), les quatre permis et les quatre refusés
(403 `PERMISSION_DENIED`) pour `ia-employe`, parties masquées, bilan en DOP, client refusé
(`TOOL_NOT_ALLOWED`, 403), outil fermé sans l'en-tête (client et administrateur), visiteur refusé,
`CONTEXT_MISMATCH`, aide fermée, bornes (`INVALID_PERIOD`, `INVALID_INPUT`), table `factures` et
`vue_generale` refusées par le canal de l'assistant ; témoin : l'administrateur sans l'en-tête lit
toujours `vue_generale` (le site ne change pas).

## 20. Le noyau et les fonctions Edge

- **Noyau du dépôt exécuté localement contre E** (`creerGestionnaire`, préfixe `/rest/v1`, modèle
  **simulé**, en mémoire) : **9/9**. L'administrateur demande l'encaissé du mois : `finances_periode`
  lit E et rend **le même chiffre** qu'`analytics_finances` lu directement, avec sa source ; le modèle
  reçoit les dix outils. L'employé reçoit six outils (pas `finances_periode`) ; s'il le demande quand
  même : `TOOL_NOT_ALLOWED`. `colis_situation` lit le colis de E (total 1). Le client ne reçoit que
  `rechercher_connaissances` ; une lecture de l'équipe demandée : `TOOL_NOT_ALLOWED`. Une limite de 500 :
  `INVALID_TOOL_INPUT`, avant la base.
- **Fonctions Edge non redéployées** (`assistant-client`, `assistant-equipe`, version 1 de la Phase 1) :
  la nouvelle liste d'outils n'est remise qu'au modèle ; sans fournisseur, la fonction répond 503
  `MODEL_UNAVAILABLE` avant tout appel d'outil, donc la nouvelle version ne serait pas observable sur E.
  Elle est prouvée par le noyau local ci-dessus et par `essai-goship-ai-noyau.mjs` (30/30). Le
  redéploiement se fera avec le fournisseur (A3).

## 21. Nettoyage et contrôles finaux

- Le compte synthétique `ia-admin` (créé en SQL pendant la Phase 2) n'avait jamais ouvert de session :
  quatre colonnes de jetons de GoTrue y étaient NULL (« Database error querying schema » à la
  connexion). Elles ont été mises à la chaîne vide, comme sur les deux autres comptes d'essai.
- Mot de passe temporaire : généré localement, **seule son empreinte bcrypt** a été envoyée à E ; retiré
  des trois comptes, 6 sessions et 6 jetons de rafraîchissement effacés, fichier local détruit.
- Comptages contre le relevé (19:15 UTC) : clients 5, comptes 5, journal d'audit 20 lignes (dernier id
  24), colis 1, historique 1, factures 0, paiements 0, pré-alertes 0, notifications 1, envois 1,
  comptabilité 0, file `pg_net` 0 : **inchangés**. Aucune ligne nouvelle au journal d'audit.
- Conversations 9 → 14 et journal de l'assistant 29 → 49 lignes : les cinq tours du noyau local (ce
  journal ne garde aucun contenu).
- Fonctions `assistant_*` : 15 → 27 (les 4 aides et les 8 outils).

## 22. Ce qui reste en place sur E, et comment le retirer

Restent : les 12 fonctions de la Phase 3, ouvertes au seul rôle `goship_assistant`. Elles ne servent
qu'à travers l'assistant de l'équipe, qui n'a pas de fournisseur sur E. Retour arrière, si le
propriétaire le demande : `drop function` des 8 outils `assistant_<outil>` et des 4 aides
`assistant_d_*` (rien d'autre n'en dépend) ; le contrôle du noyau revient à `t|f|5|0|5|0|0`.

## 23. Ce qui a été écarté

- **Préproduction** : `goship-staging` n'existe pas (GO/NO-GO C7, A2) ; il faudra une autorisation
  nommée une fois le projet créé.
- **Écran du tableau de bord** : c'est la Phase 4.

## 24. Ce que ces essais n'autorisent pas

Ni fournisseur d'IA (A3), ni redéploiement des fonctions Edge, ni préproduction, ni production, ni
entrée du SQL dans `migrations.txt`. La Phase 4 est autorisée séparément, sur base jetable et en mode
démo seulement. Chaque étape demande sa propre autorisation écrite.

---

# Phases 4 et 5 sur le projet d'essai E (16/12/2026)

> Autorisation du propriétaire du 16/12/2026 : « installer la Phase 4 et la Phase 5 sur le projet
> d'essai E, puis commencer la Phase 6 ». Même projet (`goship-repetition-essai`,
> `omrtsyfmnswdpvlmvkmr`), **sans fournisseur d'IA**. Ni la préproduction ni la production n'ont été
> touchées. Aucun fournisseur d'IA n'a été contacté ; aucune clé de service n'a été lue ni utilisée ;
> aucun message n'a été envoyé (file `pg_net` vide du début à la fin).

## 25. Résultat en une phrase

Sur E, la formation de l'équipe et l'assistant des clients se comportent comme sur la base
jetable : les modules du dépôt sont entrés en brouillon et aucun employé ne les voit tant que
l'administration ne les a pas approuvés ; la base corrige les questionnaires sans jamais montrer les
réponses ; le client ne lit que ses colis, ses factures et ses demandes, et sa demande d'aide naît
« ouverte », jamais « prise en charge » ; le canal des visiteurs reste éteint et ne peut rien ouvrir ;
aucune donnée opérationnelle n'a bougé.

## 26. Ce qui a été fait, dans l'ordre

| # | Étape | Preuve |
|---|---|---|
| 1 | Relevé en lecture seule (00:12 UTC) | clients 5, comptes 5, journal d'audit 20 lignes (dernier id 24), colis 1, historique 1, factures, paiements, pré-alertes 0, notifications 1, envois 1, comptabilité 0, file `pg_net` 0 ; 14 conversations, 49 lignes de journal de l'assistant, 9 versions de fiches ; `db-pre-request` déclaré |
| 2 | Comparaison préalable, sur base jetable : ancienne chaîne de E (noyau Phase 1, connaissances, données) + noyau du dépôt + correctif, contre une installation neuve | **0 différence** sur 89 fonctions et 25 tables (corps, signatures, droits, contraintes) |
| 3 | Noyau du dépôt (canal des visiteurs, rôle `goship_assistant_visiteur`), en deux appels, puis le **correctif** : `connaissance_resoudre` et `assistant_rechercher_connaissances` de `goship-ai-connaissances.sql`, et la section des droits de `goship-ai-donnees.sql` | contrôle du noyau **`t\|f\|13\|0\|13\|0\|0`** (attendu) |
| 4 | `goship-ai-formation.sql` | contrôle **`9\|12\|0\|0\|0\|0`** (attendu) |
| 5 | `goship-ai-client.sql` | contrôle **`5\|0\|t\|t\|0`** (attendu) |
| 6 | Empreinte de tout le SQL de GoShip AI installé | 89 fonctions, `empreinte_corps` **`6ede19ce…`, identique à la base jetable** ; 25 tables ; trois rôles sans connexion ni héritage (`goship_assistant`, `goship_assistant_visiteur`, `goship_connaissances_import`) ; `goship_assistant_visiteur` membre de `anon` seulement |
| 7 | Défaut corrigé (section 28) : compteurs de la formation fermés | `compteurs_ouverts` **0** |
| 8 | Redéploiement des deux fonctions Edge (version 2, `verify_jwt` vrai, fichiers du dépôt inchangés) | `assistant-client`, `assistant-equipe` actives |
| 9 | Import des trois modules du dépôt par une session simulée de `ia-admin` (`formation_importer`) | trois modules **BROUILLON**, `numero` 1 ; empreintes **identiques** à celles du lot calculé sur le dépôt |
| 10 | Essais SQL et HTTP | sections 27 et 29 |
| 11 | Nettoyage | section 30 |

**Pourquoi le correctif (étape 3).** Rejouer le noyau retire au rôle `goship_assistant` tous ses droits
sur les fonctions et remet la recherche de connaissances de la Phase 1. Sur E, la Phase 2 et la
Phase 3 étaient déjà installées : sans le correctif, l'assistant aurait perdu ses outils et la
recherche gouvernée. Le commentaire de `goship-ai-donnees.sql` qui disait le contraire est corrigé, et
la règle est écrite dans `outils/goship-ai/README.md`.

## 27. Les vérifications en SQL (session simulée)

`set local role authenticated|anon`, `request.jwt.claims`, `request.headers`, puis
`assistant_avant_requete()`, comme PostgREST ; chaque cas est annulé (rien n'est gardé).

| Cas | Attendu | Obtenu |
|---|---|---|
| `ia-client`, en-tête `client` | rôle `goship_assistant`, lecture seule posée par l'outil | idem (`transaction_read_only` `off` avant, `on` après) |
| `assistant_mes_colis`, `assistant_mes_factures`, `assistant_mes_dossiers` | les siens seulement | 0 colis, 0 facture, 0 demande (le compte n'en a pas) |
| `assistant_suivre_colis` sur `GSE-1001-DO` | suivi public | trouvé, clés publiques seulement |
| demande d'aide avec le colis d'un autre client | refus | `REFERENCE_NOT_FOUND` |
| demande d'aide, puis la même clé | « ouvert », puis la même | `deja` faux puis vrai, même numéro `AS-…`, langue `ht`, 1 ligne d'historique, 1 ligne d'audit **sans le texte** |
| motif inconnu | refus | `INVALID_REASON` |
| `ia-employe`, `assistant_mes_colis` sur le canal de l'équipe | refus | `TOOL_NOT_ALLOWED` |
| `ia-employe` sur le canal des clients | ses propres colis (voulu : `shipments.view`) | 0 |
| contexte différent de l'en-tête | refus | `CONTEXT_MISMATCH` |
| sans l'en-tête, `mes_dossiers_support` direct | outil fermé ; « Mon compte » ouvert | `permission denied for function` ; 0 |
| table `support_dossiers` lue par l'assistant | refus | `permission denied for table` |
| visiteur (`anon` + `x-goship-visiteur`), canal éteint | rôle `goship_assistant_visiteur`, refus | `ASSISTANT_DISABLED` |
| visiteur, canal allumé **le temps du cas** | ouvre un tour, suit un numéro | tour ouvert, 0 fiche, suivi trouvé, clés `historique, maj_le, numero, pays_destination, service, statut` |
| visiteur : `assistant_mes_colis`, `assistant_demander_dossier` | refus | `permission denied for function` (×2) |
| `anon` sans l'en-tête ; compte connecté qui se dit visiteur | refus | `permission denied` ; `ASSISTANT_CHANNEL_REFUSED` |
| formation, `ia-admin` : `formation_a_valider` | les 3 brouillons, avec les réponses | idem |
| formation, deux modules approuvés **le temps du cas** | l'employé voit ces deux-là ; le module sans réponses ni explications ; tout juste 100, une erreur 80, réussi ; un brouillon introuvable ; le client refusé | idem (`TRAINING_NOT_FOUND`, `PERMISSION_DENIED`) |
| `ia-employe`, `formation_importer` | refus | `PERMISSION_DENIED` |
| l'assistant appelle `formation_catalogue` | refus | `permission denied for function` |

## 28. Le défaut trouvé sur E, et sa correction

L'empreinte de E comparée à la base jetable montrait les **compteurs** (séquences des identifiants)
de `formation_modules` et `formation_tentatives` ouverts à `anon`, `authenticated` et
`service_role` : sur Supabase, les privilèges par défaut du schéma les donnent d'office aux rôles de
l'API. Les tables, elles, étaient bien fermées ; un compteur ouvert ne lit aucune donnée, mais il
laisse lire ou faire avancer un numéro. Correction : `goship-ai-formation.sql` retire tous les droits
sur ces deux compteurs juste après ceux des tables ; le banc `essai-goship-ai-formation.py` le vérifie
(**il échoue sans la correction, 84/84 avec**). Appliquée sur E : `compteurs_ouverts` 0.

Deux autres écarts de droits sont attendus et laissés tels quels : `assistant_avant_requete()` garde
sur E des droits explicites pour `anon`, `authenticated` et `service_role` posés en Phase 1 (même effet
que le droit à `public` de la base jetable) ; le droit `MAINTAIN` sur les tables n'existe qu'à partir
de PostgreSQL 17.

## 29. Les fonctions Edge et l'API réelle

Les fonctions ont été **redéployées** (version 2), à la différence de la Phase 3 (section 20) : la
demande d'aide (`action: "dossier"`) et le canal des visiteurs se jouent **avant** le modèle, donc
s'observent sans fournisseur. Fichiers déployés identiques au dépôt (empreintes SHA-256 relevées
avant envoi). Mot de passe temporaire comme en Phase 3. **31/31** :

| Appel | Attendu | Obtenu |
|---|---|---|
| `assistant-client`, visiteur, demande d'aide | 401 `ESCALATION_REQUIRES_ACCOUNT` | idem |
| visiteur, question, canal éteint | 503 `ASSISTANT_DISABLED` (code rendu par la base) | idem |
| clé publique sans installation ; sans jeton | 401 `NOT_AUTHENTICATED` ; 401 de la passerelle | idem |
| `ia-client`, question | 503 `MODEL_UNAVAILABLE` (aucun fournisseur) | idem |
| `ia-client`, demande d'aide, puis la même clé | 200, « ouvert », puis `deja` vrai, même numéro | idem |
| demande d'aide sur `GSE-1001-DO` (autre client) | 404 `REFERENCE_NOT_FOUND` | idem |
| motif inconnu ; `mode` chez les clients ; champ inconnu | 400 `INVALID_REQUEST` (×3) | idem |
| `assistant-equipe`, `ia-employe`, modes `guider` et `entrainer` | 503 `MODEL_UNAVAILABLE` (×2) | idem |
| champ `visiteur` ou demande d'aide chez l'équipe | 400 (×2) | idem |
| `ia-client` sur l'assistant de l'équipe ; clé publique | 403 ; refusé | idem |
| PostgREST : `assistant_mes_dossiers` (client, en-tête) ; `mes_dossiers_support` (client ; employé) | sa demande seule ; aucune | idem |
| tables `support_dossiers` (client, visiteur) et `formation_modules` (même l'administrateur) | refus | 401/403 |
| visiteur `assistant_mes_dossiers` ; client sans en-tête `assistant_demander_dossier` | refus | idem |
| `formation_catalogue` (employé) ; `formation_module` d'un brouillon | aucun module ; `TRAINING_NOT_FOUND` | idem |
| `formation_a_valider` (administrateur ; employé) ; `formation_importer` (employé) ; catalogue (client) | 3 brouillons ; 403 ; 403 ; 403 | idem |

Trois de ces lectures avaient d'abord échoué dans le script d'essai, qui attendait un objet là où
la base rend une liste (`mes_dossiers_support`, `formation_a_valider`) ; relancées seules avec la bonne
forme, sans nouvelle demande d'aide : 3/3.

## 30. Nettoyage et contrôles finaux

- Demande d'aide d'essai (`AS-000004`) supprimée ; son historique est parti avec elle. Sa ligne du
  journal d'audit (`support.dossier.creation`, **sans le texte**) reste : le journal ne s'efface pas.
- Mot de passe temporaire : seule son empreinte bcrypt est allée à E ; retiré des trois comptes,
  6 sessions et 6 jetons de rafraîchissement effacés, fichier local détruit.
- Comptages contre le relevé : clients 5, comptes 5, colis 1, historique 1, factures 0, paiements 0,
  pré-alertes 0, notifications 1, envois 1, comptabilité 0, file et réponses `pg_net` 0 :
  **inchangés**.
- Journal d'audit 20 → 22 lignes : `formation.import` (étape 9) et `support.dossier.creation` (la
  demande HTTP). Rien d'autre.
- Conversations 14 → 17 et journal de l'assistant 49 → 59 lignes : les tours ouverts par les fonctions
  Edge et arrêtés faute de modèle (ce journal ne garde aucun contenu).
- Canal des visiteurs : **éteint** (`visiteurs_actif` faux) ; assistant : allumé, comme avant.
- Formation : 3 modules en BROUILLON, aucune tentative ; 5 tables nouvelles
  (`formation_modules`, `formation_progression`, `formation_tentatives`, `support_dossiers`,
  `support_dossiers_historique`), toutes fermées.

## 31. Ce qui reste en place sur E, et comment le retirer

Restent : le noyau à jour (canal des visiteurs éteint), la formation (trois modules **non
approuvés**), l'assistant des clients (aucune demande), les deux fonctions Edge en version 2. Les
modules attendent la relecture du propriétaire : aucun n'a été approuvé de façon durable.

Retour arrière, si le propriétaire le demande : supprimer les objets `formation_*`, `support_*`,
`mes_dossiers_support` et les cinq outils `assistant_mes_*`, `assistant_demander_dossier`,
`assistant_suivre_colis` (aucune table opérationnelle n'en dépend) ; le canal des visiteurs peut rester
éteint dans le noyau.

## 32. Ce que ces essais n'autorisent pas

Ni l'approbation des modules de formation ou des fiches (validation du propriétaire), ni l'allumage
du canal des visiteurs ou des drapeaux `assistantEquipe` / `assistantClient` du site, ni fournisseur
d'IA (A3), ni préproduction, ni production, ni entrée du SQL dans `migrations.txt`. La Phase 6 est
commencée séparément, sur la CI et des bases jetables seulement. Chaque étape demande sa propre
autorisation écrite.

---

# Phases 6 et 7 sur E, et approbation des modules de formation (23/12/2026)

> Autorisation du propriétaire du 23/12/2026, élément par élément : « validation pour des modules après
> relecture », « toute installation sur E ». Projet : `goship-repetition-essai` (`omrtsyfmnswdpvlmvkmr`).
> Ni la préproduction ni la production n'ont été touchées ; aucun fournisseur d'IA ; aucun envoi ;
> aucune clé de service lue ni utilisée. Les **fiches** de connaissance ne sont **pas** concernées par
> cette validation : elles restent en attente.

## 33. Résultat en une phrase

Sur E, la synchronisation (Phase 6) et la file de l'équipe pour les demandes d'aide (Phase 7) se comportent
comme sur la base jetable — mêmes corps de fonctions, mêmes droits — ; une demande d'essai a fait tout son
parcours (prise, note, résolution, fermeture, réouverture, priorité, affectation) avec les refus attendus,
puis a été supprimée ; et les trois modules de formation relus par le propriétaire sont **approuvés sur E**
(et seulement sur E).

## 34. Ce qui a été fait, dans l'ordre

| # | Étape | Preuve |
|---|---|---|
| 1 | PR 114 fusionnée (merge `ef1b5bd`), CI 61/61 | avant toute action sur E |
| 2 | Relevé en lecture seule (18:53 UTC) | clients 5, comptes 5, journal d'audit 22 lignes (dernier id 32), colis 1, historique 1, factures, paiements, pré-alertes 0, notifications 1, envois 1 ; 17 conversations, 59 lignes de journal de l'assistant ; 0 demande d'aide ; 3 modules BROUILLON ; canal des visiteurs éteint ; aucun appareil de double authentification vérifié : **identique à la fin de la section 30** |
| 3 | Les modules de E sont ceux qui ont été relus | `relecture.py verifier` à jour ; aucun changement de `docs/goship-ai/formation/` depuis l'import ; empreintes recalculées sur base jetable depuis le lot du dépôt = empreintes de E (`2aaf4e7b…`, `ff99ee8a…`, `de682fad…`) |
| 4 | Les deux fichiers ne redéfinissent aucune fonction existante | vérifié dans le dépôt avant l'envoi |
| 5 | `goship-ai-synchro.sql`, en deux appels | contrôle **`2\|2\|0\|0\|1\|0\|0`** (attendu) ; rôle `goship_connaissances_synchro` sans connexion |
| 6 | `goship-ai-support.sql` | contrôle **`1\|1\|0\|0\|3\|0\|0`** (attendu) |
| 7 | Comparaison avec une base jetable (chaîne + GoShip AI du dépôt) | 19 fonctions ; droits identiques (`4424944e…`) ; corps : un écart d'abord (`support_changer` : quatre lignes de **commentaires** perdues à la recopie), fonction reposée mot pour mot, puis corps identiques (`7858fa83…`) |
| 8 | Essais par session simulée | section 35 |
| 9 | Nettoyage | section 37 |
| 10 | Approbation des trois modules | section 36 |

Les fonctions Edge de E n'ont pas été redéployées (version 2, section 29). Le code partagé a reçu le même jour
l'adaptateur Ollama local (`GOSHIP-AI-OLLAMA-LOCAL.md`) : sans variable posée il se comporte comme la version 2,
et avec un projet hébergé comme E, Ollama est refusé de toute façon ; aucune variable n'a été posée sur E.

## 35. Les vérifications (session simulée)

`set local role authenticated|anon`, `request.jwt.claims`, `request.headers`, puis `assistant_avant_requete()`
pour le canal de l'assistant, comme PostgREST. Une demande d'essai (`AS-000006`, clé `essai-e-phase7-1`) a été
ouverte par `ia-client` puis supprimée (section 37). Le premier essai, en un seul appel, a été annulé en entier
par la base : un outil de lecture de l'assistant met la transaction en **lecture seule** (voulu), et la suite
écrivait ; rien n'en est resté, le parcours a été rejoué en quatre appels (le numéro `AS-000005` a été consommé
par l'essai annulé).

| Cas | Attendu | Obtenu |
|---|---|---|
| `ia-client`, canal de l'assistant | rôle `goship_assistant` ; demande « ouvert » | idem |
| l'assistant appelle `support_file` | refus | `permission denied for function support_file` |
| le client lit sa demande avant la prise | « ouvert », pas pris en charge | `ouvert pris=false` |
| `ia-client` sans le canal : `support_file`, `support_changer`, `connaissances_synchro` | refus | `PERMISSION_DENIED` (×3) |
| `ia-employe` lit la file | une demande, aucune adresse e-mail | `1 ouvert=1 email=false` |
| `ia-employe` prend, puis reprend | « pris en charge » à son nom, puis `deja` | `pris_en_charge`, `GSE-1383` ; `deja=true` |
| `ia-employe` note ; ferme ; résout sans motif ; filtre inconnu | note ; refus ; refus ; refus | `pris_en_charge` ; `PERMISSION_DENIED` ; `REASON_REQUIRED` ; `INVALID_FILTER` |
| `ia-employe`, `connaissances_synchro` | refus (portes de la Phase 2) | `PERMISSION_DENIED` |
| le client, « Mon compte » et l'assistant, après la prise | « pris en charge », sans la note | `pris_en_charge`, `pris=true`, `note_visible=false` |
| `ia-employe` résout | « résolu » | idem |
| `ia-admin` ferme ; ferme encore | « fermé » ; refus | `ferme` ; `INVALID_TRANSITION` |
| `ia-admin` rouvre ; priorité haute | « ouvert », plus personne ; « haute » | idem |
| affecter au demandeur ; à un client | refus | `INVALID_ASSIGNEE` (×2) |
| affecter à l'employé ; il la reprend | reste « ouvert », confiée à lui ; « pris en charge » | `ouvert`, `GSE-1383` ; `pris_en_charge` |
| fiche : interventions ; historique du client | dans l'ordre | `prise,note,statut,statut,statut,priorite,affectation` ; `ouvert,pris_en_charge,resolu,ferme,ouvert` |
| `ia-admin`, `connaissances_synchro` ; `connaissances_surveillance` | rien noté ; rien à regarder | `{}`, 0 décision ; `a_regarder=0`, 0 suspendue |
| visiteur (`anon`) : `support_file`, `connaissances_noter_changement` | refus | `permission denied for function` (×2) |
| réécrire une intervention, en `postgres` | refus | `SUPPORT_RECORD_LOCKED` |
| journal d'audit de la demande | 8 gestes, aucun texte | 8 lignes, aucun texte |

**Non joué sur E, volontairement** : `connaissances_noter_changement` par le rôle technique. Un changement noté
est immuable (il ne s'efface pas) : l'essayer sur E y aurait laissé une ligne d'essai pour toujours. Il reste
éprouvé sur base jetable (banc `essai-goship-ai-synchro.py`) ; l'envoi depuis la CI reste éteint
(`SYNCHRO_CONNAISSANCES` non posée, rôle sans connexion).

## 36. L'approbation des trois modules de formation

Le propriétaire a validé par écrit, le 23/12/2026, les trois modules qu'il a relus dans
`GOSHIP-AI-RELECTURE-PROPRIETAIRE.md`. La validation désigne ce qui a été lu ; l'approbation n'a donc été faite
qu'après la vérification de l'étape 3, et la requête refusait d'elle-même d'approuver si les empreintes de E
n'étaient pas celles du lot relu.

| Module | Permission pour le suivre | Empreinte | Statut |
|---|---|---|---|
| `colis.enregistrer` (fr) | `shipments.create` | `2aaf4e7b…` | **VERIFIE** |
| `factures.encaisser` (fr) | `payments.create` | `ff99ee8a…` | **VERIFIE** |
| `prealertes.traiter` (fr) | `shipments.view` | `de682fad…` | **VERIFIE** |

- Approuvés par `formation_approuver`, dans une session simulée du compte d'administration synthétique
  `ia-admin` (le seul compte d'administration de E prévu pour les essais), motif : « Validation écrite du
  propriétaire du 23/12/2026 après relecture (GOSHIP-AI-RELECTURE-PROPRIETAIRE.md), projet d'essai E ». Trois
  lignes `formation.approbation` au journal d'audit, avec l'empreinte.
- Ensuite : `ia-employe` voit `colis.enregistrer` et `prealertes.traiter`, **pas** `factures.encaisser` (le
  rôle employé n'a pas `payments.create` : voulu) ; le module servi ne porte ni les bonnes réponses ni les
  explications ; le client est refusé (`PERMISSION_DENIED`).
- **Valable sur E seulement.** Une approbation vit dans la base où elle est faite : la préproduction et la
  production (où rien n'est installé) demanderont leur propre approbation, avec les mêmes empreintes.
- Les traductions (en, es, ht) n'existent pas encore ; un employé qui demande une autre langue reçoit le
  français, et la page le dit.

## 37. Nettoyage et contrôles finaux

- Demande d'essai `AS-000006` supprimée ; son historique et ses interventions sont partis avec elle. Ses
  9 lignes du journal d'audit (création et 8 gestes, **sans texte**) restent : le journal ne s'efface pas.
- Comptages contre le relevé : clients 5, comptes 5, colis 1, historique 1, factures 0, paiements 0,
  pré-alertes 0, notifications 1, envois 1, conversations 17, journal de l'assistant 59 : **inchangés**.
- Journal d'audit 22 → 34 lignes : les 9 de la demande d'essai et les 3 approbations. Rien d'autre.
- Demandes d'aide 0, interventions 0, changements notés 0, propositions 0, tentatives de formation 0.
- Canal des visiteurs : **éteint**. Quatre rôles techniques, tous sans connexion.

## 38. Ce qui reste en place sur E, et comment le retirer

Restent : les tables et fonctions de la synchronisation (vides) et de la file de l'équipe (vide), le rôle
`goship_connaissances_synchro` (sans connexion, une seule fonction), et les trois modules **approuvés**.

Retour arrière, si le propriétaire le demande :
- un module : `formation_retirer(id, motif)` par l'administration (il disparaît du catalogue ; rien n'est
  effacé, les progressions restent) ;
- la file : supprimer `support_file`, `support_fiche`, `support_changer`, les aides `support_droit`,
  `support_exiger`, `support_nom`, `support_ligne`, la table `support_interventions` ; les quatre colonnes
  ajoutées à `support_dossiers` peuvent rester (vides, la Phase 5 les ignore) ;
- la synchronisation : supprimer ses quatre fonctions, ses trois fonctions de déclencheur, ses deux tables
  (vides) et le rôle `goship_connaissances_synchro`.
Aucune table opérationnelle n'en dépend.

## 39. Constats

1. **La recopie à la main peut perdre du texte.** Les fichiers passent par l'outil SQL du connecteur, collés
   dans la requête : quatre lignes de commentaires de `support_changer` avaient sauté. La comparaison des
   empreintes avec une base jetable (étape 7) l'a vu tout de suite ; elle reste obligatoire à chaque
   installation sur E.
2. **Un outil de lecture de l'assistant rend la transaction en lecture seule** jusqu'à sa fin : un script
   d'essai qui mélange une lecture de l'assistant et une écriture de l'équipe doit les séparer.
3. Les portes de la file étaient **provisoires** (P7-D1) : `clients.view` pour voir et prendre, `clients.edit`
   pour fermer, rouvrir, prioriser, affecter. Remplacées sur E le 24/12/2026 par `support.view` /
   `support.manage` (section 43).

## 40. Ce que ces essais n'autorisent pas

> Note du 24/12/2026 : section écrite le 23/12/2026 et gardée telle quelle. L'approbation des fiches et
> l'allumage du canal des visiteurs y figurent encore comme non autorisés : le propriétaire les a accordés
> ensuite, le 24/12/2026, pour E seulement (section 42). Le reste de la liste tient toujours (section 0).

Ni l'approbation des fiches de connaissance (elles attendent toujours votre validation), ni les notifications
de la Phase 7, ni l'envoi des changements depuis la CI (`SYNCHRO_CONNAISSANCES`), ni l'allumage du canal des
visiteurs ou des drapeaux `assistantEquipe` / `assistantClient`, ni fournisseur d'IA en ligne, ni
préproduction, ni production, ni entrée du SQL dans `migrations.txt`.

## 41. Redéploiement des fonctions Edge en version 3 (24/12/2026)

Demande du propriétaire du 24/12/2026 : « Redéployer les assistants sur E », puis « ok vas-y ». Périmètre :
les deux fonctions Edge seulement, depuis `main` (`8e9db34`, après les PR 118 et 119), **sans fournisseur
d'IA** et sans aucune variable `GOSHIP_AI_*` sur E. Aucun SQL n'a été exécuté hors des comptes d'essai et de
la demande d'aide d'essai ; ni la préproduction ni la production n'ont été touchées.

### Ce qui a été fait, dans l'ordre

| # | Étape | Preuve |
|---|---|---|
| 1 | Relevé en lecture seule (03:26 UTC) | clients 5, comptes 5, journal d'audit 34 (dernier id 45), colis 1, factures, paiements, pré-alertes 0, notifications 1, envois 1, file `pg_net` 0, 17 conversations, 59 lignes de journal de l'assistant, 0 demande d'aide ; canal des visiteurs éteint ; fonctions en version 2 |
| 2 | Empreintes SHA-256 des 11 fichiers du dépôt (2 `index.ts`, 9 `_shared/*.mjs`) | relevées avant l'envoi |
| 3 | Déploiement de `assistant-client` puis `assistant-equipe` (`verify_jwt` vrai) | version **3**, actives |
| 4 | Relecture du code déployé et comparaison des empreintes | **20/20 fichiers identiques** au dépôt (10 par fonction) |
| 5 | Essais HTTP par la vraie API, mot de passe temporaire comme en section 29 | 18 comportements, tous conformes (ci-dessous) |
| 6 | Nettoyage et comptages | section suivante |

### Les essais HTTP

| Appel | Attendu | Obtenu |
|---|---|---|
| `assistant-equipe` sans jeton ni clé | 401 de la passerelle | idem |
| `assistant-equipe`, clé publique seule ; compte client | 401 `NOT_AUTHENTICATED` ; 403 `PERMISSION_DENIED` | idem |
| `assistant-equipe`, `ia-employe`, question puis mode `guider` | 503 `MODEL_UNAVAILABLE` (×2) | idem |
| `assistant-equipe` : demande d'aide ; champ inconnu ; **JSON tronqué** | 400 `INVALID_REQUEST` (×3) | idem |
| **corps de 20 Ko** (équipe, puis client) | 413 `PAYLOAD_TOO_LARGE` (×2), lecture arrêtée à 16 Ko (PR 119) | idem |
| `assistant-client`, clé publique sans installation | 401 `NOT_AUTHENTICATED` | idem |
| visiteur, question, canal éteint | 503 `ASSISTANT_DISABLED` | idem (voir le constat 2) |
| visiteur, demande d'aide | 401 `ESCALATION_REQUIRES_ACCOUNT` | idem (voir le constat 2) |
| `ia-client`, question ; `mode` chez les clients | 503 `MODEL_UNAVAILABLE` ; 400 `INVALID_REQUEST` | idem |
| `ia-client`, demande d'aide, puis la même clé | 200, « ouvert », `deja` faux ; puis `deja` vrai, même numéro (`AS-000007`) | idem |
| demande d'aide sur `GSE-1001-DO` (colis d'un autre client) | 404 `REFERENCE_NOT_FOUND` | idem (voir le constat 3) |

Le modèle reste « aucun » : sans variable posée, et de toute façon avec un projet hébergé, l'adaptateur Ollama
n'est jamais branché.

### Nettoyage et contrôles finaux

- Demande d'essai `AS-000007` supprimée (historique parti avec elle). Sa ligne du journal d'audit
  (`support.dossier.creation`, **sans le texte**) reste : le journal ne s'efface pas.
- Mot de passe temporaire : seule son empreinte bcrypt est allée à E ; retiré des trois comptes `ia-*`,
  3 sessions et 3 jetons de rafraîchissement effacés, fichier local détruit. Aucun compte d'essai n'a de mot
  de passe.
- Comptages contre le relevé : clients 5, comptes 5, colis 1, factures 0, paiements 0, pré-alertes 0,
  notifications 1, envois 1, file `pg_net` 0, demandes d'aide 0 : **inchangés**.
- Journal d'audit 34 → 35 lignes (dernier id 46) : `support.dossier.creation` seulement.
- Conversations 17 → 20 et journal de l'assistant 59 → 69 lignes : les trois tours ouverts par les fonctions
  et arrêtés faute de modèle (ce journal ne garde aucun contenu).
- Canal des visiteurs : **éteint**.

### Constats

1. Le contrôle des empreintes du code **déployé** (relu par l'API de Supabase) remplace la confiance dans la
   copie : aucun écart cette fois.
2. **La nouvelle clé publique (`sb_publishable_…`) n'ouvre pas le canal des visiteurs.** Envoyée comme jeton
   (`Authorization: Bearer sb_publishable_…`), elle passe la passerelle, mais le noyau ne la reconnaît pas comme
   « anon » (ce n'est pas un JWT) et répond 401 `NOT_AUTHENTICATED` au lieu de passer au canal des visiteurs.
   Avec l'ancien jeton anon (JWT), comme en section 29, les deux cas visiteurs rendent bien 503
   `ASSISTANT_DISABLED` et 401 `ESCALATION_REQUIRES_ACCOUNT`. Le refus est du côté sûr et le canal est éteint ;
   le code n'a pas changé ici depuis la version 2. **Corrigé dans le dépôt** le 24/12/2026 (`estClePublique`,
   `_shared/noyau.mjs`, essai 4 du banc du noyau, PR 121) et **redéployé sur E en version 4** : section 42.
3. Trois échecs du premier passage venaient du script d'essai : les deux cas visiteurs ci-dessus, et une
   demande d'aide au résumé de 4 caractères (« Aide »), refusée à bon droit (400 `INVALID_SUMMARY`, 5 au moins)
   avant le contrôle de la référence. Rejoués avec un jeton anon et un résumé valable : conformes.

### Ce qui reste en place sur E

Les deux fonctions Edge en **version 3** (code de `main` au `8e9db34`), à la place de la version 2. Retour
arrière : redéployer la version précédente du code depuis l'historique Git ; aucune donnée n'en dépend.
Ces essais n'autorisent rien de plus que ceux de la section 40.

## 42. Version 4, fiches approuvées et canal des visiteurs allumé (24/12/2026)

Demandes et décisions du propriétaire du 24/12/2026 : « Fusionner et redéployer » (PR 121), puis « décision
accordé » pour la validation des fiches, les décisions P7-D1 à P7-D5 et l'allumage du canal des visiteurs,
précisées par ses réponses : **projet d'essai E seulement** ; **les 4 fiches non sensibles** (la fiche tarif
attend son approbation à lui) ; Ollama `qwen3:8b` **en local seulement** (E garde le modèle « aucun »).
Ni la préproduction, ni la production, ni le site public (`config.js`) n'ont été touchés ; aucune variable
`GOSHIP_AI_*` n'est posée sur E.

### Redéploiement en version 4

| # | Étape | Preuve |
|---|---|---|
| 1 | Relevé en lecture seule (04:16 UTC) | identique à la fin de la section 41 |
| 2 | Déploiement de `assistant-client` puis `assistant-equipe` depuis `main` (`5a9c486`, PR 121) | version **4**, `verify_jwt` vrai |
| 3 | Code déployé relu par l'API de Supabase, empreintes comparées | **20/20 fichiers identiques** (10 par fonction ; seul `_shared/noyau.mjs` change : `cc1a5fd1…`) |
| 4 | Essais HTTP par la vraie API (mot de passe temporaire, section 29) | **21/21 conformes** |
| 5 | Nettoyage et comptages | ci-dessous |

Les essais reprennent ceux de la section 41, plus la nouvelle clé : visiteur avec `sb_publishable_…` **et**
avec l'ancien jeton anon, canal éteint → 503 `ASSISTANT_DISABLED` ; demande d'aide d'un visiteur → 401
`ESCALATION_REQUIRES_ACCOUNT` (les deux clés) ; assistant de l'équipe avec l'ancien jeton anon → 401
`NOT_AUTHENTICATED`. Le constat 2 de la section 41 est donc corrigé sur E. Demande d'aide d'essai : `AS-000008`.

Nettoyage (une première tentative a expiré sur une question de confirmation de Supabase restée sans réponse ;
le fichier local du mot de passe avait été détruit entre-temps, personne ne le connaissait) : mot de passe
retiré des comptes `ia-*`, sessions et jetons effacés, `AS-000008` supprimée. Comptages : clients 5, comptes 5,
colis 1, factures 0, paiements 0, pré-alertes 0, notifications 1, envois 1, file `pg_net` 0, demandes d'aide 0,
**inchangés** ; journal d'audit 35 → 36 (`support.dossier.creation` seulement) ; conversations 20 → 23 et
journal de l'assistant 69 → 80 (tours arrêtés faute de modèle, sans contenu).

### Approbation des 4 fiches non sensibles

Le texte de chaque fiche sur E (`connaissances_versions.contenu`) a d'abord été comparé à celui du fichier du
dépôt relu (empreinte du fichier dans `GOSHIP-AI-RELECTURE-PROPRIETAIRE.md`, inchangée ; empreinte du corps
calculée par `connaissances.py`) : **5/5 identiques**. La requête refusait d'elle-même d'approuver si une
empreinte ou un statut différait.

| Fiche | Classe | Version | Statut |
|---|---|---|---|
| `client.achats.annoncer` (fr) | client | 1 | **VERIFIED** |
| `client.achats.statuts` (fr) | client | 2 | **VERIFIED** |
| `interne.prealertes.traiter` (fr) | guide | 4 | **VERIFIED** |
| `interne.scanner.poste` (fr) | guide | 5 | **VERIFIED** |
| `client.tarifs.transport` (fr) | **sensible** | 3 | PENDING_VALIDATION (inchangée) |

- Approuvées par `connaissance_approuver` dans une session simulée du compte d'administration synthétique
  `ia-admin` (comme les modules, section 36), motif : « Validation écrite du propriétaire du 24/12/2026 après
  relecture (GOSHIP-AI-RELECTURE-PROPRIETAIRE.md), projet d'essai E ». Quatre lignes
  `connaissance.approbation` au journal d'audit.
- La fiche sensible a été présentée à la même session : **refusée** (`PERMISSION_DENIED`). Elle ne s'approuve
  que par le propriétaire titulaire, avec son code (`aal2`) et la référence de sa décision ; App Intelligence
  (qui désigne le titulaire) n'est pas installé sur E.
- Recherche, en lecture seule (tout annulé ensuite) : le **client** reçoit les deux fiches « achats », jamais
  une fiche interne ni la fiche tarif ; l'**employé** reçoit les deux fiches internes ; le **visiteur** n'en
  reçoit **aucune** (aucune fiche publique n'existe encore).
- **Valable sur E seulement** : la préproduction et la production demanderont leur propre approbation, avec les
  mêmes empreintes.

### Canal des visiteurs allumé sur E

`assistant_regler({"visiteurs_actif": true}, motif)`, dans la même session `ia-admin` (`settings.manage`) ;
ligne `assistant.reglages` au journal d'audit (avant / après). Quotas inchangés (valeurs de départ). Le site
public ne change pas : `assistantClient` n'est pas posé dans `config.js`.

| Appel (vraie API) | Attendu | Obtenu |
|---|---|---|
| visiteur, `sb_publishable_…` puis ancien jeton anon, une question | 503 `MODEL_UNAVAILABLE`, conversation ouverte | idem (×2) |
| visiteur, demande d'aide (les deux clés) | 401 `ESCALATION_REQUIRES_ACCOUNT` | idem (×2) |
| visiteur sans installation ; installation illisible ; `mode` de l'équipe | 401 ; 400 ; 400 | idem |
| `assistant-equipe` avec un champ `visiteur` | refusé avant la base | 400 `INVALID_REQUEST` (le champ est refusé à la lecture, avant la clé) |
| même installation, sans en-tête, puis `X-Forwarded-For` inventé | même empreinte d'adresse | **`31597d8f…` les deux fois** |
| même installation, `CF-Connecting-IP` inventé | — | **bloqué par Cloudflare** (403, « error code: 1000 »), la fonction n'est pas appelée |

Au journal de l'assistant, chaque tour de visiteur montre la recherche de fiches (`rechercher_connaissances`,
0 ligne) puis `MODEL_UNAVAILABLE`. Les conversations d'essai restent (sans contenu au journal ; conservation des
visiteurs : purge prévue).

### Constats

1. **L'adresse d'un visiteur est celle de la plateforme.** Un appelant ne peut pas poser `cf-connecting-ip`
   (Cloudflare refuse la requête) et un `X-Forwarded-For` inventé est sans effet, car `adresseVisiteur` lit
   `cf-connecting-ip` en premier. C'est la vérification demandée par `GOSHIP-AI-SECURITY-MODEL.md` (revue de
   `serveur.mjs`) avant d'allumer `visiteurs_actif`. Reste vrai : un appel **direct** à la base (PostgREST,
   sans l'Edge) choisit son en-tête `x-goship-adresse` (`GOSHIP-AI-CUSTOMER-SECURITY.md`, risque 2).
2. **Le canal allumé ne sert encore rien.** Sans modèle (A3) et sans fiche publique vérifiée, un visiteur reçoit
   « assistant indisponible ». Une première fiche d'audience `public` et un fournisseur restent à décider.
3. **L'anti-robot n'est pas posé** (C2, fournisseur externe : décision écrite). Allumer le canal sur E est sans
   risque (projet d'essai, aucun modèle, aucun client réel) ; ailleurs, la proposition C1 tient : pas avant
   l'anti-robot et un fournisseur.
4. Une écriture SQL peut attendre une confirmation de Supabase ; sans réponse, l'appel expire et rien n'est
   écrit. Le relevé suivant le confirme.

### Ce qui reste en place sur E

Fonctions en **version 4** ; 4 fiches **VERIFIED** ; `visiteurs_actif` **vrai**. Retour arrière :
`assistant_regler({"visiteurs_actif": false}, motif)` ; une fiche se retire par `connaissance_deprecier` (motif)
ou revient à sa version précédente par `connaissance_revenir` (`GOSHIP-AI-ROLLBACK-PROCEDURE.md`) ; le code précédent se redéploie depuis l'historique
Git. Ces essais n'autorisent rien de plus que ceux de la section 40.

## 43. Permissions de la file des demandes d'aide (P7-D1) appliquées sur E (24/12/2026)

Demande du propriétaire du 24/12/2026 : « Fusionner la PR 122 et appliquer sur E ». PR 122 fusionnée dans
`main` (`2b2ce72`). **Projet d'essai E seulement** ; ni la préproduction, ni la production n'ont été touchées.

| # | Étape | Preuve |
|---|---|---|
| 1 | Relevé en lecture seule | aucun rôle n'a `support.*` ; matrice = celle de la candidate 010 (définition `962b73c7…`, la même que la base « avant » de la CI) ; `communications.*` déjà présentes (Centre de communication installé sur E) ; `support_droit` et `support_changer` = version d'avant P7-D1 (`32ac2f93…`, `53e40f05…`) |
| 2 | `outils/supabase-permissions-support.sql`, tel quel | contrôle **`t \| t \| t \| f \| f`** |
| 3 | Comparaison avec la liste relevée en 1 | ajoutées : `support.view`, `support.manage` (administration, gérance), `support.view` (employé) ; **rien d'autre ajouté, rien retiré** ; client inchangé ; définition `30e1f648…` (celle de la CI après la chaîne complète) ; `anon` sans droit, `authenticated` avec |
| 4 | Les deux fonctions de `goship-ai-support.sql` que P7-D1 change | ci-dessous ; empreintes **identiques au dépôt** : `support_droit` `fe160afb…`, `support_changer` `e86117b3…` ; `support_file`, `support_fiche` inchangées ; droits inchangés |
| 5 | Essais par session simulée, sur une demande fictive, tout annulé | ci-dessous |

**Étape 4.** Le reste du fichier étant déjà sur E à l'identique (empreintes relevées), seules les deux fonctions
changées ont été reposées, dans un seul bloc qui refusait d'agir si E ne portait pas exactement l'ancienne
version, et qui annulait tout si les empreintes d'après n'étaient pas celles de `main` : `support_droit`
recopiée du fichier ; dans `support_changer`, la seule expression changée (`'clients.view'` → `'support.view'`
dans le contrôle du collègue affecté) remplacée dans la définition en place. La garde de P7-D1 (matrice sans
`support.*` → refus) y a été vérifiée d'abord.

**Étape 5.** Sessions simulées des comptes synthétiques (`aal2`), demande fictive `AS-P7D1ESSAI` du client
`ia-client` créée dans le bloc, puis tout annulé par une exception finale :

| Compte | Geste | Attendu | Obtenu |
|---|---|---|---|
| `ia-employe` | portes « voir » / « gérer » | vrai / faux | **t / f** |
| `ia-admin` | portes « voir » / « gérer » | vrai / vrai | **t / t** |
| `ia-client` | portes « voir » / « gérer » | faux / faux | **f / f** |
| `ia-client` | lire la file | refusé | **`PERMISSION_DENIED`** |
| `ia-admin` | affecter au client (le demandeur, sans `support.view`) | refusé | **`INVALID_ASSIGNEE`** |
| `ia-admin` | affecter à l'employé ; priorité haute | accepté | **ok** (reste « ouvert ») ; **ok** (haute) |
| `ia-employe` | lire la file ; prendre | accepté | **ok** (la demande y est) ; **ok** (pris en charge) |
| `ia-employe` | priorité ; fermer | refusé | **`PERMISSION_DENIED`** ×2 |
| `ia-employe` | résoudre la sienne | accepté | **ok** (résolue) |

Relevé après : demandes d'aide 0, interventions 0, journal d'audit **41** (inchangé : 36 + les 5 lignes de la
section 42), aucune ligne `support.dossier.*`. Aucun numéro de séquence consommé (numéro fixé à la main).

Ce qui reste en place sur E : la matrice avec `support.*` et les deux fonctions de `main`. Retour arrière, si
besoin : reposer la définition de `permissions_du_role` de la candidate 010 et la version précédente des deux
fonctions (historique Git, `goship-ai-support.sql` au commit `7d54b04~1`). Rien de plus n'est autorisé que dans
la section 40.

## 44. Le répondeur sans IA sur E : fiches, SQL, version 5 et essais par la vraie API (26/12/2026)

Demande du propriétaire du 26/12/2026 : « commence l'étape 3 sur E », précisée par ses réponses : approuver sur E
**les 7 fiches sans décision** ; redéployer **les deux assistants** avec le code de `main` ; **installer les deux
fichiers SQL** de `main` (`goship-ai-noyau.sql`, `goship-ai-connaissances.sql`). Puis : « c'est fait, lance les
essais sur E ». Étape 3 de `GOSHIP-AI-REPONDEUR-SANS-IA.md`. **Projet d'essai E seulement** ; ni la préproduction, ni
la production, ni le site public (`config.js`) n'ont été touchés. Aucun fournisseur d'IA : le « modèle » est le
répondeur, qui n'appelle personne.

| # | Étape | Preuve |
|---|---|---|
| 1 | Relevé en lecture seule | clients 5, colis 1, factures 0, paiements 0, pré-alertes 0, notifications 1, journal d'audit 41, conversations 27, journal de l'assistant 92 ; réglages `actif` et `visiteurs_actif` vrais ; aucun `assistant_canal_secret` dans le coffre |
| 2 | SQL de `main` (`ad08736`) : seules les instructions changées depuis `2b2ce72` (section 43), découpées du fichier et comparées une à une | noyau : garde des messages et son déclencheur, `assistant_ouvrir_tour`, `assistant_sante`, purge des visiteurs, `hmac_sha256`, `assistant_canal_verifier`, `assistant_avant_requete`, droits ; connaissances : `connaissance_mots_francais`, `assistant_rechercher_connaissances`, bloc des droits. Aucun autre fichier de GoShip AI ne redéfinit ces fonctions |
| 3 | Empreintes des corps après installation (`md5(prosrc)` contre le fichier) | **105/105 fonctions comparées identiques à `main`**, plus `connaissance_mots_francais` ; droits relus (voir constat 4) |
| 4 | Import du lot des fiches du dépôt (`connaissances.py lot`, 14 fiches, commit `ad08736`) par le rôle `goship_connaissances_import`, appartenance prise le temps d'un appel puis rendue (procédure de la section 11) | `{"creees":12,"soumises":12,"brouillons":0,"inchangees":2}` ; nouvelles versions 14 à 25, toutes `PENDING_VALIDATION`, origine `import_depot` ; titre et texte **12/12 identiques au dépôt** |
| 5 | Approbation des 7 fiches sans décision (`connaissance_approuver`, session simulée `ia-admin`), motif « Validation écrite du propriétaire du 26/12/2026 (étape 3 du répondeur sans IA), projet d'essai E » | 7 `VERIFIED` (ci-dessous) ; les versions 1 des deux fiches « achats » passent d'elles-mêmes `DEPRECATED` ; journal d'audit 41 → 49 (1 `connaissance.import`, 7 `connaissance.approbation`) |
| 6 | Déploiement de `assistant-client` puis `assistant-equipe` depuis `main` (`ad08736`) | version **5**, `verify_jwt` vrai ; 15 fichiers par fonction (point d'entrée et les 14 de `_shared`, tous importés par `serveur.mjs`) |
| 7 | Code déployé relu par l'API de Supabase, empreintes SHA-256 comparées | **30/30 fichiers identiques au dépôt** (15 par fonction) |
| 8 | `GOSHIP_AI_FOURNISSEUR=repondeur` | posée **par le propriétaire** dans le tableau de bord (Edge Functions > Secrets) : Supabase a refusé de l'enregistrer par l'outil (« Storing keys is paused… Nothing was stored »). Posée **après** le déploiement : l'ancienne version 4 ne l'a jamais lue |
| 9 | Essais HTTP par la vraie API (visiteurs ; puis `ia-client` et `ia-employe` avec un mot de passe temporaire, section 29) | **34/34 conformes** (ci-dessous) |
| 10 | Textes rendus comparés au texte approuvé (fiche sans son bloc « Questions types », `md5` calculé dans la base) | **20/20 réponses identiques, mot pour mot** |
| 11 | Nettoyage et comptages | ci-dessous |

**Les fiches sur E après l'étape 5.**

| Fiche | Audience | Statut |
|---|---|---|
| `public.douane.dedouanement`, `public.livraison.zones`, `public.suivi.colis`, `public.contact.joindre`, `public.adresse_miami.fonctionnement` | public | **VERIFIED** (version 1) |
| `client.achats.annoncer`, `client.achats.statuts` | client | **VERIFIED** (version 2) |
| `interne.prealertes.traiter`, `interne.scanner.poste` | interne | VERIFIED (inchangées, section 42) |
| `public.delais.envoi`, `public.assurance.couverture` | public | `PENDING_VALIDATION` : `decision_requise` (délais non écrits ; contenu de la « couverture de base ») |
| `public.tarifs.prix`, `public.interdits.marchandises`, `client.tarifs.transport` (deux versions en attente) | public, client | `PENDING_VALIDATION` : **sensibles**, approbation du propriétaire titulaire avec son code (`aal2`) ; App Intelligence, qui le désigne, n'est pas installé sur E |

**Les essais par la vraie API** (`/functions/v1/…`, 08:03 à 08:05 UTC) :

| Appel | Attendu | Obtenu |
|---|---|---|
| visiteur : « Qui s'occupe de la douane ? », « Comment vous joindre ? », « Livrez-vous en province ? », « Comment suivre mon colis ? », « Comment avoir une adresse à Miami ? » | 200, `repondeur.genre` « reponse », la bonne fiche publique, `sources` = cette fiche seule, texte sans bloc de questions | idem (×5) |
| visiteur : prix (×2), assurance, délai, batteries | 200, **aucune fiche en attente servie** | idem (×5) ; voir constat 1 |
| visiteur : deux questions de fiches client, une de fiche interne | jamais une fiche client ou interne | idem (×3) |
| visiteur : « Où en est mon colis GSE-1001-DO ? » | « suivi », numéro `GSE-1001-DO`, aucune source | idem |
| visiteur : « zorglub quantique flamboyant » | « aucune », aucune source | idem |
| visiteur : trois questions vagues (« colis Miami »…) ; une question en anglais | fiches publiques seulement | idem (×4) ; l'anglais reçoit le texte français (aucune traduction approuvée) |
| `ia-client` : « Comment annoncer un achat ? », « Que veut dire le statut de mon achat ? » | « reponse », `client.achats.annoncer` / `client.achats.statuts` (version 2) | idem (×2) |
| `ia-client` : prix de son colis, frais de service, prix d'un envoi | la fiche `client.tarifs.transport` (en attente) **jamais servie** | idem (×3) : « aucune », « aucune », fiche de la douane |
| `ia-client` : deux questions de fiches internes ; une question publique ; un numéro de colis | aucune fiche interne ; « suivi » | idem (×4) |
| `ia-employe` (`assistant-equipe`) : poste de scan, onglet Pré-alertes, poste de scan en mode `guider` | la fiche interne | « reponse » (×3) |
| `ia-employe` : prix d'un colis | fiche tarif jamais servie | « aucune » |
| `ia-client` sur l'assistant de l'équipe ; clé publique sur l'assistant de l'équipe | 403 ; 401 | 403 `PERMISSION_DENIED` ; 401 `NOT_AUTHENTICATED` |

**Nettoyage.** Mot de passe temporaire : seule son empreinte bcrypt est allée à E ; retiré des trois comptes `ia-*`,
2 sessions et 2 jetons de rafraîchissement effacés, fichiers locaux détruits. Comptages à 08:05 UTC : clients 5,
comptes 5, colis 1, factures 0, paiements 0, pré-alertes 0, notifications 1, demandes d'aide 0, file `pg_net` 0,
journal d'audit 49 : **inchangés depuis l'étape 5**. Conversations 27 → 59 et messages 54 → 118 : les 32 tours des
essais (19 visiteurs, 13 comptes ; les deux refus d'avant la base n'ouvrent rien), une question et une réponse
chacun. Journal de l'assistant 92 → 188 : trois lignes par tour (ouverture, recherche, `REPONDU`), aucun contenu.

### Constats

1. **Une question sans fiche approuvée peut recevoir une fiche voisine.** « Combien coûte un envoi ? » rend la fiche de
   la douane (sa question type « Combien coûte la douane ? » partage « combien » et « coûte »). « Quels sont vos
   tarifs ? » rend celle de l'adresse à Miami. « Quel est le délai de livraison en Haïti ? » rend celle de la
   livraison. Rien de faux n'est dit : c'est le texte approuvé d'une autre fiche. Mais ce n'est pas la réponse
   attendue. La cause : les fiches du prix et des délais attendent, et le répondeur répond directement dès qu'une
   seule fiche dépasse son seuil. L'approbation de ces fiches devrait régler l'essentiel. Sinon, il faut un
   changement du répondeur (proposer un choix quand la fiche ne couvre qu'une partie de la question), avec sa propre
   autorisation. Rien n'a été changé.
2. **Le répondeur ne sert que ce que la base rend à la session.** Aucune fiche en attente, client ou interne n'a été
   servie hors de son audience (34 cas). Le texte montré est celui de la fiche, sans un mot de plus (20/20).
3. **La variable ne s'est pas posée par l'outil.** Supabase a mis en pause l'enregistrement des clés par MCP. Le
   propriétaire l'a posée lui-même ; elle n'a rien de secret (`repondeur`).
4. **Les droits après le SQL.** Rejouer le bloc `$droits$` de `goship-ai-connaissances.sql` retire
   `connaissances_importer` au rôle d'import. La ligne du fichier qui le lui redonne (`grant execute on function
   public.connaissances_importer(jsonb) to goship_connaissances_import`) a donc été rejouée elle aussi. Les droits
   ont ensuite été relus : conformes.
5. **Les anciennes questions des clients restent.** Les conversations des comptes synthétiques gardent leurs messages,
   comme tous les tours. Celles des visiteurs suivent la purge prévue.

### Ce qui reste en place sur E

- Les fonctions sont en **version 5**, avec `GOSHIP_AI_FOURNISSEUR=repondeur` : une question reçoit le texte d'une
  fiche, des choix, « aucune réponse » ou un lien de suivi.
- **9 fiches VERIFIED** ; `visiteurs_actif` reste **vrai**.

Retour arrière :
- supprimer la variable dans le tableau de bord : les assistants reviennent à « assistant indisponible » ;
- retirer une fiche par `connaissance_deprecier` (motif) ;
- redéployer la version précédente depuis l'historique Git.

Ces essais n'autorisent ni la préproduction, ni la production, ni l'approbation des fiches sensibles ou à décision.
Ils n'autorisent pas non plus les drapeaux du site.
