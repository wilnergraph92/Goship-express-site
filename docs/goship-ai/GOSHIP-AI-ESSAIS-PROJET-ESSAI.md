# GoShip AI — Essais des Phases 1, 2 et 3 sur le projet d'essai (E)

> Sections 1 à 8 : Phase 1 (noyau). Sections 9 à 16 : Phase 2 (base de connaissances). Sections 17
> à 24 : Phase 3 (lecture des données).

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
