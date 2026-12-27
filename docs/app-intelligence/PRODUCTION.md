# App Intelligence — fiche d'exécution en production

- Pour : le propriétaire, qui exécute lui-même (décision du 10/12/2026, CONCEPTION §17).
- Cible : la base Supabase de production (projet `gpfdyslysqjmojgzggib`).
- Action : passer **un seul fichier**, `outils/supabase-app-intelligence.sql` (n° 50 de
  `outils/migrations.txt`), puis s'inscrire comme titulaire.
- Exception écrite (D12, 10/12/2026) : **pas de préproduction** pour ce module, à la condition
  que la sauvegarde du jour ait été **restaurée avec succès** (étape 1). Sans cette preuve, on ne
  migre pas.
- Durée : une trentaine de minutes, attentes des workflows comprises.
- Fenêtre : à choisir par le propriétaire, **en dehors des heures de scan de l'entrepôt** ;
  prévenir l'équipe.
- Ce que la migration fait seule : elle crée des tables fermées, des fonctions et une tâche toutes
  les 15 minutes. **Elle ne collecte rien** : aucune page ni aucune application n'envoie encore
  d'événement (le site attend l'interrupteur `mesureUsage`, l'application sa nouvelle version).

Claude n'a aucun accès à la production : il ne lance rien de ce qui suit. Rapportez-lui les
résultats demandés à chaque étape (une capture ou le texte), il les relit avant l'étape suivante.

---

## 0. Avant de commencer

- [ ] Double authentification : si votre compte a un appareil vérifié, l'onglet demande votre
      code ; sans appareil vérifié (et tant qu'elle n'est pas obligatoire pour l'équipe), votre
      session suffit (D1 révisée le 10/12/2026).
- [ ] Vous connaissez l'**identifiant** de votre compte : Supabase > Authentication > Users, la
      colonne « UID » de votre adresse.
- [ ] La pull request n° 92 est **verte** (Checks).

## 1. Sauvegarde du jour, restaurée (obligatoire)

GitHub > Actions > **Sauvegarde de la base** > Run workflow (branche `main`).

- [ ] Les **deux** jobs sont verts : la copie chiffrée est stockée et relue, **et** la restauration
      d'épreuve l'a remise dans une base neuve et a comparé chaque table.
- Rapport à Claude : le lien de l'exécution.
- Un job rouge : **on s'arrête**, la migration attend.

## 2. État de départ (lecture seule)

GitHub > Actions :

1. **Audit de la base de production** > Run workflow (`main`) :
   - [ ] les **49** fichiers de la chaîne, jusqu'à `supabase-courriels-bloques.sql`, sont
         « présente ». Sinon, la migration s'arrête d'elle-même (« Base incomplète ») : ne pas
         insister, rapporter le résultat.
   - Relevé du 10/12/2026 (audit lancé par la CI de la pull request, lecture seule, clé publique) :
     les 49 sont présents, `supabase-app-intelligence.sql` est ABSENTE, les candidates du
     Communication Center aussi (attendu). À refaire le jour de la migration.
2. **Contrôles de la base de production** > Run workflow, **branche `claude/serene-turing-yzmi11`**
   (« Use workflow from ») : cette branche connaît la nouvelle fonction ouverte aux visiteurs ; lancé
   depuis `main`, le contrôle la signalerait à tort après la migration.
   - [ ] aucune ALERTE.

## 3. La migration (SQL Editor)

1. GitHub > branche `claude/serene-turing-yzmi11` > `outils/supabase-app-intelligence.sql` >
   **Copy raw file** (un aperçu copié à la main est tronqué : « unterminated dollar-quoted
   string »).
2. Supabase > SQL Editor > New query > coller > **Run**.
3. La dernière ligne affichée est le contrôle. Attendu :

   | tables | tables_fermees | fonctions_ai | regles_eteintes | ouvertes_aux_visiteurs | proprietaires | tache |
   |---|---|---|---|---|---|---|
   | 11 | true | 12 | 6 | enregistrer_evenements_app | 0 | 1 |

- Rapport à Claude : la ligne de contrôle.
- Une erreur : **ne rien relancer d'autre** ; rapporter le message exact. Le fichier est rejouable
  une fois la cause corrigée.

## 4. Vous inscrire comme titulaire

Toujours dans le SQL Editor (remplacez l'identifiant) :

```sql
insert into public.app_proprietaires (user_id, motif)
values ('<votre UID>', 'Titulaire App Intelligence');
```

- [ ] « 1 row » ; l'ajout est écrit au journal d'audit (`app_proprietaire.ajout`). Deux titulaires
      au plus.

## 5. Vérifications après

1. SQL Editor : `select public.sante();` → `status` = `ok`, `pret` = `true`.
2. GitHub > Actions > **Contrôles de la base de production** (branche
   `claude/serene-turing-yzmi11`) : aucune nouvelle ALERTE.
3. **Audit de la base de production**, **branche `claude/serene-turing-yzmi11`** : la ligne de
   `supabase-app-intelligence.sql` est « présente ». Lancé depuis `main`, l'audit ne la connaît pas
   encore (sa liste n'a que 49 fichiers avant la fusion) : c'est attendu.
4. **Surveillance de la production** > Run workflow : rien de critique.

- Rapport à Claude : les liens des exécutions.

## 6. Ensuite (pas dans cette fenêtre)

- Claude fusionne la pull request n° 92 **après** votre rapport (ordre base → site), interrupteur
  `mesureUsage` éteint : l'onglet « App Intelligence » apparaît pour vous seul, après connexion avec
  votre code ; rien n'est mesuré, la politique de confidentialité ne change pas.
- Les formulaires des stores (D9-CONFIDENTIALITE §5) puis la nouvelle version de l'application.
- Le jour où cette version est publiée : `mesureUsage` allumé (CONCEPTION §17).

---

## Retour arrière

Il n'y a pas de « down migration » (`docs/production/rollback.md` § Base). La migration ne fait
qu'ajouter : rien d'existant n'est modifié, les anciennes pages et l'application installée
l'ignorent. Selon le cas :

| Cas | Geste (SQL Editor) |
|---|---|
| Arrêter la tâche planifiée | `select cron.unschedule('goship-app-intelligence');` |
| Fermer l'entrée des événements, sans rien effacer | `revoke execute on function public.enregistrer_evenements_app(jsonb) from anon, authenticated;` |
| Retirer un titulaire | `delete from public.app_proprietaires where user_id = '<UID>';` (journalisé) |
| La migration a échoué à mi-chemin | corriger la cause, relancer **ce fichier** (rejouable) |
| Des données existantes abîmées (non attendu : le fichier n'en modifie aucune) | `docs/production/disaster-recovery.md`, scénario 1, avec la sauvegarde de l'étape 1 |

Les tables ajoutées ne sont jamais retirées en urgence : elles ne gênent rien.

---

# Phase D — les rapports de Google Play (D6 = GitHub Actions, 14/12/2026)

- Pour : le propriétaire, qui exécute lui-même. Claude n'a aucun accès à la production, ni à la
  Play Console, ni à Google Cloud, ni aux secrets GitHub.
- Préalables : la migration n° 50 (`supabase-app-intelligence.sql`) est en production (l'onglet
  montre déjà les vraies données) ; la pull request de la Phase D est fusionnée (elle ne change rien au site
  ni à la base : elle ajoute un fichier SQL, un script et un workflow **éteint**).
- Ce que cela apporte : l'onglet « App Intelligence > Stores » montre, pour Android, les chiffres
  des rapports d'installations de Google Play, un jour par ligne, sous leurs noms d'origine.
- Coût : aucun service payant. Le compte de service Google est gratuit ; le workflow dure une
  à deux minutes par jour (quota gratuit de GitHub Actions).
- Ce qui ne bouge pas : App Store (après la publication iOS, D7) ; aucune correspondance
  « Installations » ↔ nom de Google n'est posée avant d'avoir vu les vrais fichiers (étape 8).

## D1. Le rôle d'import (SQL Editor)

Supabase > SQL Editor > New query > coller **tout** `outils/supabase-import-stores.sql` (bouton
« Copy raw file » sur GitHub) > Run.

- [ ] Dernière ligne attendue : `goship_import_stores | f | t | 0 | 0 | 0` (rôle présent, connexion
      encore **fermée**, peut importer, aucune table, aucune fonction de plus qu'un visiteur, aucun
      pouvoir). Rapport à Claude : la capture.
- « Base incomplète » : la migration n° 50 manque ; on s'arrête.

## D2. Son mot de passe

Toujours dans le SQL Editor, dans un **nouvel** onglet que vous n'enregistrez pas :

```sql
select encode(extensions.gen_random_bytes(32), 'hex');
```

Copiez le résultat (64 caractères, lettres et chiffres seulement : rien à encoder dans une
adresse), puis :

```sql
alter role goship_import_stores with login password '<les 64 caractères>';
```

- [ ] Relancez `outils/supabase-import-stores.sql` : la dernière ligne devient
      `goship_import_stores | t | t | 0 | 0 | 0`.
- Fermez l'onglet sans l'enregistrer. Le mot de passe ne va **que** dans le secret GitHub de
  l'étape D6 : ni dans un fichier, ni dans un message.
- Ce mot de passe ne permet qu'une chose : ajouter des chiffres de store. Il ne lit rien.
  `controle-securite.sql` (section 14) vérifie le rôle à chaque contrôle.

## D3. L'adresse de connexion

Supabase > **Connect** > **Session pooler** (port 5432). Copiez l'adresse, puis remplacez :

- l'utilisateur `postgres.<ref>` par **`goship_import_stores.<ref>`** (même `<ref>`, après le point) ;
- `[YOUR-PASSWORD]` par le mot de passe de D2.

Elle a la forme `postgresql://goship_import_stores.<ref>:<mot de passe>@aws-….pooler.supabase.com:5432/postgres`.
Ne prenez **pas** l'adresse « Direct connection » (IPv6, refusée par GitHub) ni le port 6543.

## D4. Le compte de service Google (Google Cloud)

1. console.cloud.google.com > un projet (créez-en un, par exemple « goship-stores », si vous n'en
   avez pas) > IAM et administration > **Comptes de service** > Créer. Nom : `goship-stores`.
   **Aucun rôle** à lui donner dans Google Cloud.
2. Ouvrez-le > Clés > Ajouter une clé > Créer une clé > **JSON**. Le fichier téléchargé est la clé :
   gardez-le hors du dépôt, et effacez-le une fois l'étape D6 faite.
3. Notez son adresse (`goship-stores@<projet>.iam.gserviceaccount.com`).

## D5. Son accès à la Play Console

1. Play Console > **Utilisateurs et autorisations** > Inviter des utilisateurs > l'adresse du
   compte de service.
2. Autorisations du **compte** (globales) : seulement **« Afficher les informations sur
   l'application et télécharger les rapports groupés (lecture seule) »**. Rien d'autre.
3. Play Console > **Télécharger des rapports** > Statistiques > « Copier l'URI Cloud Storage ».
   Elle commence par `gs://pubsite_prod_rev_…/` : le nom du **bucket** est la partie entre
   `gs://` et le premier `/`.

L'accès peut mettre quelques heures à fonctionner : un premier essai en `ACCES_REFUSE` juste après
l'invitation n'est pas une erreur de réglage.

## D6. Les réglages dans GitHub

GitHub > le dépôt > Settings > Environments > **production** :

| Type | Nom | Valeur |
|---|---|---|
| Secret | `STORES_DB_URL` | l'adresse de D3 |
| Secret | `GOOGLE_PLAY_CLE` | le **contenu entier** du fichier JSON de D4 |
| Variable | `GOOGLE_PLAY_BUCKET` | `pubsite_prod_rev_…` (D5, étape 3) |
| Variable | `GOOGLE_PLAY_PAQUET` | facultatif : `com.goshipexpress.app` par défaut |

Ne mettez **jamais** `SUPABASE_DB_URL` (le compte `postgres` des sauvegardes) à la place de
`STORES_DB_URL` : le script le refuse (`MAUVAIS_ROLE`). Si l'environnement « production » demande
une approbation avant chaque job, la tâche du jour l'attendra aussi.

## D7. Le premier import (à la main)

GitHub > Actions > **Rapports des stores** > Run workflow > mois : **tous**.

- [ ] Le job est vert ; son résumé dit `reussie` et un nombre de lignes. Rapport à Claude : la
      capture du résumé (il ne contient ni adresse ni clé).
- [ ] Tableau de bord > App Intelligence > Stores, filtre Android : les rapports importés
      apparaissent (jour, nom de la métrique chez Google, valeur, rapport).
- Rouge : le résumé donne un **code** (tableau ci-dessous) ; l'échec est aussi noté dans le
  journal des synchronisations quand la base répond.

| Code | Ce que cela veut dire | Que faire |
|---|---|---|
| `AUTH_GOOGLE`, `CLE_GOOGLE_ILLISIBLE` | la clé JSON est refusée ou mal copiée | recoller le fichier entier dans `GOOGLE_PLAY_CLE` |
| `ACCES_REFUSE` | le compte de service n'a pas (encore) l'accès | D5 ; attendre quelques heures |
| `BUCKET_INCONNU`, `BUCKET_INVALIDE` | le nom du bucket est faux | D5, étape 3 |
| `AUCUN_RAPPORT` | aucun fichier pour ce paquet | vérifier `GOOGLE_PLAY_PAQUET` ; Google publie avec 3 à 7 jours de retard |
| `FORMAT_INCONNU` | Google a changé la forme de ses fichiers | rien n'est importé ; prévenir Claude |
| `MAUVAIS_ROLE` | l'adresse n'est pas celle de `goship_import_stores` | D3 |
| `BASE_UTILISATEUR_INCONNU` | le pooler ne reconnaît pas l'utilisateur ou le projet de l'adresse (« Tenant or user not found », « tenant/user … not found ») | D3 : `goship_import_stores.<ref>` (20 signes), hôte copié depuis Connect > Session pooler |
| `BASE_REFUSE` | le mot de passe de l'adresse n'est pas celui de D2 | D2 (nouveau mot de passe), puis D3 et le secret |
| `BASE_CONNEXION_FERMEE` | la connexion du rôle est fermée | D2 |
| `BASE_HOTE_INCONNU` | le nom du serveur de l'adresse est faux | D3 (adresse du Session pooler) |
| `BASE_TROP_DE_CONNEXIONS` | deux imports en même temps | réessayer |
| `BASE_DROIT`, `BASE_ERREUR` | la base refuse l'import lui-même | D1 relancé ? sinon prévenir Claude avec le résumé |
| `BASE_INJOIGNABLE` | réseau, délai ou cause non reconnue | le résumé cite le message de la base, adresse masquée : prévenir Claude |

Chaque code `BASE_…` est suivi, dans le résumé, du message de la base **adresse masquée** (ni serveur,
ni utilisateur, ni mot de passe, ni référence du projet, ni adresse IP) : les journaux d'un dépôt
public se lisent par tous.

Point à confirmer à ce premier passage : que le Session pooler accepte un rôle autre que
`postgres` avec l'utilisateur `goship_import_stores.<ref>` (prévu par Supabase, jamais éprouvé
ici : la base d'essai n'a pas de pooler). `BASE_INJOIGNABLE` dès la connexion → prévenir Claude.

## D8. Allumer la tâche du jour, puis les correspondances

- [ ] Variable `SYNCHRO_STORES` = `oui` dans l'environnement « production » : le workflow part
      chaque jour à 11 h 37 UTC (7 h 37 à Santo Domingo) avec les deux derniers mois.
- Ensuite, Claude lit avec vous les noms de métriques réellement importés et vous **propose** les
  lignes de `store_correspondances` (« Installations » = tel nom de Google…). Rien n'est posé sans
  votre accord écrit : c'est un SQL de plus que vous passez vous-même.

## Arrêter ou revenir en arrière (Phase D)

| Cas | Geste |
|---|---|
| Arrêter la tâche du jour | variable `SYNCHRO_STORES` à autre chose que `oui` (ou supprimée) |
| Couper l'accès de GitHub à la base | `alter role goship_import_stores nologin;` (SQL Editor) |
| Mot de passe ou clé exposés | D2 avec un nouveau mot de passe, puis le secret ; Google Cloud > la clé > Supprimer, puis D4.2 |
| Retirer l'accès Google | Play Console > Utilisateurs et autorisations > le compte de service > Supprimer |
| Après une reprise sur sauvegarde | `restaurer.sh` recrée le rôle **sans connexion** (un rôle n'est pas dans la sauvegarde, son droit si) : refaire D2, D3 (nouvelle adresse) et le secret |

Les chiffres déjà importés restent (journal immuable) ; ils ne touchent à rien d'autre que
l'onglet Stores.
