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
