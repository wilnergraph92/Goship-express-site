# GoShip Express — Centre de communication
# Essais complémentaires, pannes et retour arrière (09/12/2026)

> **Ce document rend compte d'essais. Il n'autorise aucune action.** Phase 1.3.1 : **NON VALIDÉE**.
> Phase 2 : **NON AUTORISÉE**. Les brouillons SQL 40 à 43 ne s'exécutent nulle part ; les 12 candidates
> restent interdites en production.

## 1. Cadre

La CEO a autorisé le 09/12/2026 :

- les essais encore manquants, sur une base jetable locale ;
- l'essai de restauration et de retour arrière, sur une base jetable ;
- la correction de `restaurer.sh` (constat C-1), sur une base jetable.

Ces essais respectent quatre règles :

- **Aucun fichier examiné par le spécialiste n'a changé.** Les 12 candidates et les fichiers du tableau
  d'empreintes de `COMMUNICATION_CENTER_DOSSIER_REVUE_CANDIDATES.md` sont identiques octet pour octet :
  27 empreintes vérifiées, 0 différence.
- **Seuls de nouveaux fichiers d'essai ont été ajoutés**, plus la correction autorisée de
  `outils/production/restaurer.sh`. Aucune ligne SQL n'a été ajoutée aux migrations, et il n'existe
  aucun script de désinstallation.
- **Rien n'a touché la production ni un fournisseur.** Aucune clé réelle n'a servi.
- **Les conteneurs Supabase tournaient sans réseau** (`--network none`) et ont été supprimés à la fin.

| Fichier | Base | Résultat |
|---|---|---|
| `outils/essais-services/essai-communication-complements.py` | pgserver, jetable | **55/55** |
| `outils/essais-supabase-reel/pannes-restauration.py` | image `ghcr.io/supabase/postgres:17.4.1.054`, 4 conteneurs jetables | **31/31** |
| `outils/production/essai-production.py` (non-régression de `restaurer.sh` corrigé) | PostgreSQL jetable | **156/156** |

Les deux essais sont ajoutés à `.github/workflows/essais.yml` : le premier dans la matrice des bancs, le
second dans le travail « Base réelle ». Deux listes figées accompagnent le premier :
`donnees/communication-droits-e05.txt` et `donnees/communication-contrats-e06.txt`. L'option `--figer`
les régénère ; toute différence fait échouer l'essai.

## 2. Ce que chaque essai prouve

### E-02 — un retour de fournisseur pendant une demande d'arrêt

- **Ligne de l'envoi tenue 5 s** (plus que le délai de verrou du travailleur) : le passage s'arrête sur
  le délai, sans interblocage. La sortie préparée dans le même passage est annulée avec lui : rien ne
  part et rien n'est à moitié fait. Le passage suivant transmet une fois et lit le retour une fois.
- **Ligne tenue 2 s pendant que l'arrêt est demandé** :
  - la demande répond `STOP_REQUESTED` sans attendre ;
  - la confirmation attend la fin du travailleur, puis répond `STOP_PENDING` (`TRANSMISSIONS_EN_COURS`)
    en moins de 3 s ;
  - le retour est appliqué une seule fois, et l'envoi autorisé avant la demande est parti une seule
    fois.
- **Ensuite** : la porte reste fermée. La réponse lue, l'arrêt se confirme (`STOP_CONFIRMED`).

### E-05 — droits, Vault et sécurité par ligne

- Chaque fonction `SECURITY DEFINER` des candidates fixe son `search_path`.
- Un visiteur (`anon`) ne peut exécuter qu'une seule fonction : le lien de désinscription.
- Aucune fonction qui lit un secret en clair n'est ouverte à `anon` ou `authenticated`. Les clés d'envoi
  (e-mail, WhatsApp) ne sont lues par aucune fonction qu'un rôle de connexion peut exécuter. La clé du
  webhook n'est lue par aucune fonction ouverte à `anon`, `authenticated` ou `service_role`.
- La sécurité par ligne (RLS) est active sur chaque table du centre. Aucune vue n'est lisible
  directement par un client. `anon` n'a aucun privilège sur les tables, et `authenticated` n'écrit
  directement dans aucune.
- L'inventaire complet (160 lignes) est comparé à la liste figée.

### E-06 — le contrat de la chaîne officielle

Les candidates ne font disparaître aucune fonction de la chaîne officielle et ne changent aucun type de
résultat. Aucun droit d'exécution ne s'élargit, pour aucun rôle, `service_role` compris.

Cinq fonctions officielles sont redéfinies : `expedier_envoi`, `lire_reponse_envoi`,
`permissions_du_role`, `texte_notification` et `traiter_notifications`. Deux changements sont des
**restrictions volontaires**, inscrites dans la liste figée pour le spécialiste :

- `texte_notification` passe en `SECURITY DEFINER` ;
- `expedier_envoi` n'est plus exécutable par `service_role`.

### E-08 — un retour refusé par la base ne laisse rien à moitié

Un témoin vérifie d'abord qu'une réception aboutit. Ensuite, un déclencheur refuse l'écriture, tour à
tour dans la file de traitement et dans la table des événements :

- la réception échoue sur ce refus, et rien n'est écrit (ni l'événement, ni sa file) ;
- le même événement, renvoyé plus tard, est accepté une fois (ce n'est pas un rejeu) ;
- un troisième envoi est reconnu comme rejeu.

### T09 — l'état de l'arrêt a disparu

Dans une transaction annulée ensuite :

- la porte répond `ARRET_INDISPONIBLE` ;
- le travailleur ne transmet rien ;
- la confirmation refuse (`ARRET_LIGNE_ABSENTE`).

Après la transaction, la ligne est intacte et sa protection contre l'effacement fonctionne toujours.

### T16 — purge quotidienne pendant une transmission

- La purge des envois terminés depuis plus de 180 jours passe pendant une transmission, sans
  l'attendre. Elle emporte leur historique.
- Supprimer la ligne en cours de transmission attend le travailleur ; pendant l'attente, la ligne
  existe encore.
- Il n'y a ni échec ni interblocage. Le message part une fois.
- La réponse tardive d'un envoi supprimé est ignorée, sans erreur.

### T08 et T14 — arrêt brutal du serveur pendant un arrêt d'urgence (image Supabase)

Le scénario :

1. Le travailleur de `pg_net` est suspendu : une requête reste en file.
2. L'arrêt est demandé, puis un second envoi est mis en file.
3. Le serveur est tué (`SIGKILL`) puis redémarré.

Après le redémarrage :

- **L'état est durable.** L'arrêt est toujours demandé, et la porte refuse toute sortie
  (`ARRET_URGENCE`).
- **La file de `pg_net` est vide** (ses tables sont `UNLOGGED`). L'envoi reste traçable : statut,
  numéro de requête et heure de verrou.
- **La tâche `pg_cron` repasse sans erreur et ne transmet rien.**
- **Tant qu'une transmission perdue n'est pas résolue, l'arrêt reste en attente** : pas de faux succès.
  Chaque transmission perdue a une heure de verrou, y compris celle partie par le moteur officiel avant
  l'installation des candidates.
- **Au bout de 10 minutes sans réponse**, l'envoi redevient dû (`attente`, `RESEAU`, décision K), mais
  la porte l'empêche de repartir. L'arrêt se confirme alors (`STOP_CONFIRMED`).

### E-04 — retour arrière par la sauvegarde (image Supabase)

Deux sauvegardes ont été faites **par le vrai `sauvegarder.sh`** (chiffrées par `age` avec une clé
jetable, manifeste et SHA-256 compris). Les outils PostgreSQL tournent dans le conteneur, par des relais
`docker exec` ; les scripts tournent tels quels sur la machine d'essai. Chaque sauvegarde n'est gardée
que si l'empreinte de la base est la même avant et après :

- **« avant »** : chaîne officielle et données, sans les candidates ;
- **« après »** : candidates installées, consentement enregistré, arrêt confirmé.

Chacune a été restaurée dans un conteneur neuf **par le vrai `restaurer.sh`** (`RESTORE_TARGET=essai`),
puis la chaîne a été rejouée. L'empreinte compare : fonctions avec leur définition et leurs droits, colonnes, index,
contraintes, déclencheurs, règles RLS, droits sur les tables, privilèges par défaut du schéma `public`,
tâches `pg_cron`, schéma `communication_edge`, rôles du centre, séquences, nombres de lignes, et contenu
de dix tables.

- **Témoin** : l'ancienne commande de `restaurer.sh`, rejouée dans un quatrième conteneur neuf, s'arrête
  exactement sur les trois privilèges par défaut de `supabase_admin` (séquences, fonctions, tables), et
  sur rien d'autre. Le constat C-1 reste donc reproduit à chaque passage.
- **`restaurer.sh` corrigé** dit « Privilèges par défaut de supabase_admin déjà présents dans la cible, non
  reposés : FUNCTIONS, SEQUENCES, TABLES », puis « Lignes restaurées : … identiques au manifeste ».

- **« avant » restaurée** : identique à la base d'avant l'installation, et aucun objet du centre ne
  revient. **C'est le retour arrière.**
- **« après » restaurée**, chaîne rejouée avec les candidates : identique. L'arrêt confirmé est restauré
  tel quel et la porte reste fermée. Les tâches `pg_cron` sont actives. Aucune réponse HTTP n'a été
  reçue dans les trois conteneurs.

## 3. Constats

| N° | Constat | Gravité | Suite proposée |
|---|---|---|---|
| C-1 | **La restauration dans un projet Supabase neuf s'arrêterait.** La sauvegarde contient trois `ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public` (tables, fonctions, séquences). `postgres` n'a pas le droit de les reposer, et `restaurer.sh` ne tolère que `schema "public" already exists`. C'est le risque **m2** noté « NON PROUVÉ » dans `outils/README-backup.md` : il est maintenant reproduit sur l'image Supabase. Ces erreurs existent **sans le centre** (copie « avant »). En les écartant, tout le reste de la base est identique : le projet neuf porte déjà ces privilèges. | Élevée pour l'exploitation : un retour arrière réel échouerait, visiblement et sans dégât | **Corrigé le 09/12/2026** (autorisation de la CEO, base jetable) : `restaurer.sh` ne repose plus une entrée `DEFAULT ACL` de `supabase_admin` dans `public` quand la cible a déjà la même ; il le dit. Toute autre erreur l'arrête toujours. Éprouvé sur l'image Supabase avec les vrais scripts (31/31) et sur PostgreSQL seul (`essai-production.py`, 156/156). **Éprouvé dans le projet Supabase hébergé d'essai (A3b) le 09/12/2026**, sur autorisation de la CEO : 11/11 (voir la section 4 bis). |
| C-2 | **Le poivre des empreintes n'est pas dans la sauvegarde** (Vault n'y est pas). Restaurée sans lui, la base ne retrouve aucun consentement : aucune correspondance n'est devinée. Avec le même poivre, elle les retrouve. | Élevée le jour d'une restauration | Garder le secret `communication_poivre` hors de la base, en lieu sûr, avec la procédure de restauration. |
| C-3 | La sauvegarde ne contient pas non plus les rôles, les tâches `pg_cron` ni le schéma `communication_edge`. Rejouer la chaîne avec les candidates les recrée tous, à l'identique. | Information | Rien à changer ; à écrire dans la procédure de restauration. |
| C-4 | Rejouer la chaîne sur une base restaurée ajoute la colonne `numero_commande` à la vue `colis_details`. La vue est créée avec `c.*`, et la colonne n'arrive qu'avec les suivis associés. Une contrainte relue par `pg_dump` revient aussi avec d'autres parenthèses. Les deux viennent de la chaîne officielle, pas du centre. | Sans effet | Aucune. L'essai les nomme exactement et ne tolère rien d'autre. |
| C-5 | Point **L-1**. Si un retour de fournisseur tient la ligne d'un envoi plus longtemps que le délai de verrou, tout le passage du travailleur s'arrête, sorties comprises. Il n'y a ni doublon ni travail à moitié fait ; le passage suivant reprend. | Disponibilité seulement | Pour le spécialiste (déjà dans le dossier). |
| C-6 | Un arrêt brutal pendant un arrêt d'urgence retarde la confirmation d'environ 10 minutes : le temps qu'une transmission perdue redevienne due (décision K). | Voulu | Aucune. La porte reste fermée pendant ce délai. |

## 4 bis. Restauration dans le projet Supabase hébergé d'essai (A3b) — 09/12/2026

Autorisée par écrit par la CEO le 09/12/2026 : projet `goship-repetition-essai`, vidé au préalable,
**jamais la production**, données **synthétiques** seulement. Lancée par le workflow « Restauration
hébergée » (`.github/workflows/restauration-hebergee.yml`, run 48330870940, `main` au commit
`e7ddce0`) et `outils/essais-supabase-reel/restauration-hebergee.py`.

**Résultat : 11/11.**

| Vérification | Résultat |
|---|---|
| Projet sans colis, sans client, sans compte avant l'essai | OK |
| Colonnes de `auth.users` et `auth.identities` identiques entre source et projet (colonnes calculées comprises) | OK |
| Source sans appareil (aucun push possible) | OK |
| Projet vidé ; privilèges par défaut de `supabase_admin` gardés | OK |
| `restaurer.sh` réussit : 71 tables, 119 lignes, identiques au manifeste | OK |
| `restaurer.sh` dit les privilèges par défaut qu'il ne repose pas (FUNCTIONS, SEQUENCES, TABLES) | OK |
| Chaîne officielle rejouée (49 migrations), sans erreur | OK |
| Empreinte du projet = empreinte de la source, hors les deux écarts connus de C-4 | OK |
| Tâches `pg_cron` goship-* remises en marche | OK |
| Aucune requête sortante (`pg_net`) pendant deux minutes | OK |

**C-1 est donc éprouvé dans un vrai projet hébergé** : `restaurer.sh` corrigé restaure une sauvegarde
de `sauvegarder.sh`, et la base obtenue est la même que la source.

**Ce que cet essai ne remplit pas** : l'étape A3b de `docs/production/go-no-go.md` reste à faire. Elle demande
de restaurer la **vraie sauvegarde de production** dans un projet vide et d'en noter la durée réelle ;
ici, seules des données synthétiques ont été restaurées. `docs/production/backup.md` (« jamais faite »)
reste exact pour la production.

Le résultat a demandé deux passages arrêtés, tous deux **dus à la source d'essai**, jamais à la
production :

1. **Passage 1** — arrêt à l'import des comptes (`confirmed_at is a generated column`). La transaction
   unique s'est annulée : rien n'est resté dans le projet. L'image PostgreSQL seule porte le schéma
   `auth` de 2018 ; dans un projet hébergé, GoTrue a rendu `confirmed_at` calculée. Sur un vrai
   projet, `pg_dump` n'exporte jamais une colonne calculée. Correction (PR #87) : la source est migrée
   par les vraies migrations de GoTrue (v2.199.0, schéma 20261116120000, celui du projet), et un
   garde-fou compare les colonnes **avant** de vider le projet.
2. **Passage 2** — arrêté par ce garde-fou, sans rien vider. `plateforme.sql` avait déjà ajouté
   `email_confirmed_at`, et GoTrue laissait alors `confirmed_at` ordinaire. Ma simulation locale
   préparait sa cible dans le même ordre et masquait l'écart. Correction (PR #88) : ces colonnes sont
   retirées de la source avant GoTrue. La simulation, refaite comme un vrai projet, reproduisait
   l'arrêt sans la correction et passait 11/11 avec.

**État du projet d'essai après l'essai** (lecture seule) : 2 comptes, 2 clients et 1 colis
synthétiques, aucun appareil, 10 tâches `goship-*` actives, file `pg_net` vide. Son coffre garde les
4 réglages posés le 24/11 par la répétition (aucune clé de fournisseur). La répétition générale (#40)
a été rejouée dessus le 10/12/2026 (section 4 ter).

**Constat pour une vraie restauration** : la sauvegarde des comptes dépend du schéma `auth` de
GoTrue. Si GoTrue retirait un jour une colonne encore présente dans une sauvegarde, l'import des
comptes serait refusé, en entier (jamais à moitié). Noté dans `outils/README-backup.md`.

## 4 ter. Répétition générale dans le projet Supabase hébergé d'essai (#40) — 10/12/2026

La CEO a autorisé :
- la répétition générale, le 07/12/2026 ;
- le workflow et la répétition sur le projet d'essai, le 10/12/2026 ;
- la suppression du poivre synthétique, puis la relance, le 10/12/2026.

**Ce qui a tourné**
- **Workflow manuel :** « Répétition générale » (`.github/workflows/repetition-generale.yml`, PR #90). Il utilise l'environnement GitHub `essai-heberge`, le même que la restauration hébergée.
- **Script :** `outils/essais-supabase-reel/repetition-generale.sh`, lancé **tel quel**. Ce script était prévu pour le Mac de la CEO, qui n'était pas joignable ; le workflow lui donne la référence du projet par l'entrée standard.
- **Projet :** `goship-repetition-essai`, jamais la production.
- **Code :** `main` `392bb6f`.

**Résultat (run 48449918919) :**

| Étape | Résultat |
|---|---|
| Premier passage de `outils/migrations.txt` en entier (49 migrations et candidates 001 à 012), par `postgres` non superutilisateur | 61/61 |
| Rejeu de la chaîne | 61/61 |
| `verifier.py` en mode hébergé (fichier figé, non modifié) : extensions réelles, rôles dédiés de la 009, droits du Centre et de tout le schéma public, classification STOP, webhook signé de bout en bout avec le vrai Vault | **47/47** |

**Premier passage (run 48448678770), arrêté à la 31ᵉ vérification** (« sans poivre dans Vault : aucune empreinte »). Les 30 vérifications précédentes et les deux passages de la chaîne avaient réussi.

`verifier.py` suppose une base neuve. Or le Vault du projet gardait le poivre posé par la répétition du 24/11 : la restauration du 09/12 vide les tables, pas le Vault. Avant de le supprimer, on a vérifié par empreinte, sans l'afficher, que c'était bien la valeur **synthétique** du banc. Sur autorisation de la CEO, ce seul secret a été supprimé, puis la répétition a été relancée. Ce n'était pas un défaut du code.

**Avant toute nouvelle répétition sur ce projet**, ce poivre synthétique doit être retiré du Vault, car la répétition le recrée.

**État du projet après la répétition** (lecture seule) :
- **pg_net :** file vide, aucune réponse HTTP dans l'heure.
- **Vault :** `communication_cle_webhook` et `communication_poivre`, tous deux synthétiques, plus `courriel_icones_url` et `store_android_url`. Aucune clé de fournisseur.
- **Tâches :** 11 tâches `goship-*` actives.
- **Données :** 2 clients et 1 colis synthétiques, plus 3 événements reçus par le webhook d'essai.

**Ce que cette répétition ne change pas :**
- la Phase 1.3.1 reste NON VALIDÉE et la Phase 2 NON AUTORISÉE ;
- les candidates ne sont appliquées que sur des bases d'essai ;
- les brouillons SQL 40 à 43 ne font pas partie de la chaîne ;
- la restauration de la vraie sauvegarde de production (A3b de `go-no-go.md`) reste à faire.

## 4. Ce qui reste hors de ces essais

- La revue humaine indépendante des candidates.
- Les essais qui demandent un fournisseur réel ou un appareil (hors local, par nature).
