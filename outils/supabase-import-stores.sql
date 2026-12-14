-- =============================================================================
-- Goship Express — App Intelligence, Phase D : le compte qui importe les rapports
-- des stores (14/12/2026)
--
-- À exécuter une fois : Supabase > SQL Editor > New query > coller tout ce
-- fichier (bouton « Copy raw file » sur GitHub) > Run. Sans risque : ce fichier
-- CRÉE un rôle PostgreSQL sans connexion possible et lui donne un seul droit :
-- exécuter importer_metriques_store. Il ne touche à aucune table, aucune
-- donnée, aucune autre fonction, et peut être relancé autant de fois qu'on veut.
--
-- Ordre d'installation : après supabase-app-intelligence.sql, en n° 52 de
-- outils/migrations.txt (juste après supabase-compta-tableau.sql). Relancer supabase-app-intelligence.sql redéfinit
-- importer_metriques_store (create or replace) sans retirer le droit donné ici ;
-- relancer ce fichier ensuite reste sans effet de bord.
--
-- Pourquoi (décision D6 du propriétaire, 14/12/2026 : « GitHub Actions ») :
-- chaque jour, le workflow .github/workflows/stores.yml lit les rapports
-- d'installations de Google Play (bucket Cloud Storage de la Play Console) et
-- les remet à la base par importer_metriques_store, seule porte d'écriture des
-- tables store_metriques_jour et store_synchronisations
-- (docs/app-intelligence/CONCEPTION.md §7). Le workflow ne reçoit PAS
-- l'adresse complète de la base (SUPABASE_DB_URL, celle des sauvegardes) : il
-- se connecte avec ce rôle-ci, qui ne peut rien lire et rien écrire d'autre.
-- Une fuite de son mot de passe permettrait au pire d'ajouter des lignes de
-- stores (journalisées dans store_synchronisations, qui ne se modifie pas).
--
-- Le rôle naît SANS connexion (nologin) et sans mot de passe : ce fichier
-- n'en contient aucun et le dépôt n'en contiendra jamais. Le propriétaire
-- l'ouvre lui-même, dans le SQL Editor, avec un mot de passe qu'il choisit
-- (docs/app-intelligence/PRODUCTION.md, « Phase D ») :
--     alter role goship_import_stores with login password '…';
-- Relancer ce fichier ne referme pas la connexion et ne change pas le mot de
-- passe : il ne fait que réaffirmer les interdictions.
--
-- Contenu :
--    1. garde : la chaîne est-elle à jour ?
--    2. le rôle et ses interdictions
--    3. son seul droit
--    4. contrôle
-- =============================================================================


-- -----------------------------------------------------------------------------
-- 1. Garde : sans App Intelligence, il n'y a rien à importer
-- -----------------------------------------------------------------------------
do $garde$
begin
  if to_regprocedure('public.importer_metriques_store(text, jsonb, jsonb)') is null
     or to_regclass('public.store_metriques_jour') is null
     or to_regclass('public.store_synchronisations') is null then
    raise exception 'Base incomplète : exécutez d''abord toute la chaîne (outils/migrations.txt), jusqu''à supabase-app-intelligence.sql, puis ce fichier.';
  end if;
end;
$garde$;


-- -----------------------------------------------------------------------------
-- 2. Le rôle : créé sans connexion, sans héritage, deux connexions au plus, une
--    minute par requête. Un rôle créé ainsi n'est ni super-utilisateur, ni
--    au-dessus de la RLS, ni créateur de bases ou de rôles (valeurs par défaut de
--    PostgreSQL ; le contrôle « pouvoirs » le vérifie). On ne les écrit pas : le
--    compte « postgres » du SQL Editor de Supabase n'est pas super-utilisateur, et
--    PostgreSQL lui refuse de NOMMER ces attributs, même pour les laisser éteints.
-- -----------------------------------------------------------------------------
do $role$
begin
  if not exists (select 1 from pg_roles where rolname = 'goship_import_stores') then
    create role goship_import_stores nologin noinherit connection limit 2;
  end if;
end;
$role$;

-- Réaffirmé à chaque passage ; LOGIN et PASSWORD ne sont jamais touchés ici
alter role goship_import_stores noinherit connection limit 2;
alter role goship_import_stores set statement_timeout = '60s';
alter role goship_import_stores set search_path = '';

comment on role goship_import_stores is
  'App Intelligence, Phase D (D6 = GitHub Actions) : n''a que le droit d''exécuter public.importer_metriques_store. Connexion ouverte à la main par le propriétaire.';

-- Ce qu'il aurait pu recevoir par erreur lui est repris. (Ce que PostgreSQL donne à
-- PUBLIC, tout rôle l'a : un visiteur aussi. Le contrôle ci-dessous le vérifie.)
-- Objet par objet, seulement là où il a un droit à son nom : PostgreSQL refuse un
-- « revoke » à qui n'a aucun droit sur l'objet, et le SQL Editor n'est pas
-- super-utilisateur.
do $reprendre$
declare
  r record;
  moi oid := (select oid from pg_roles where rolname = 'goship_import_stores');
begin
  for r in
    select c.oid::regclass::text as nom, case when c.relkind = 'S' then 'sequence' else 'table' end as genre
      from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relkind in ('r', 'p', 'v', 'm', 'f', 'S')
       and exists (select 1 from aclexplode(c.relacl) a where a.grantee = moi)
  loop
    execute format('revoke all on %s %s from goship_import_stores', r.genre, r.nom);
  end loop;
  for r in
    select p.oid::regprocedure::text as nom
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public'
       and exists (select 1 from aclexplode(p.proacl) a where a.grantee = moi)
  loop
    execute format('revoke all on function %s from goship_import_stores', r.nom);
  end loop;
end
$reprendre$;


-- -----------------------------------------------------------------------------
-- 3. Son seul droit : appeler l'écrivain des stores (security definer : c'est la
--    fonction, pas le rôle, qui écrit dans store_metriques_jour)
-- -----------------------------------------------------------------------------
grant usage on schema public to goship_import_stores;
grant execute on function public.importer_metriques_store(text, jsonb, jsonb) to goship_import_stores;


-- -----------------------------------------------------------------------------
-- 4. Contrôle — attendu : t|f|t|0|0|0 au premier passage (f devient t quand le
--    propriétaire a ouvert la connexion)
--    role | connexion_ouverte | peut_importer | tables_accessibles |
--    fonctions_de_plus_qu_un_visiteur | pouvoirs
-- -----------------------------------------------------------------------------
select exists (select 1 from pg_roles where rolname = 'goship_import_stores') as role,
       (select rolcanlogin from pg_roles where rolname = 'goship_import_stores') as connexion_ouverte,
       has_function_privilege('goship_import_stores', 'public.importer_metriques_store(text, jsonb, jsonb)', 'execute')
         as peut_importer,
       (select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace
         where n.nspname = 'public' and c.relkind in ('r', 'v', 'm', 'p', 'f', 'S')
           and (has_table_privilege('goship_import_stores', c.oid, 'select, insert, update, delete, truncate')
                or (c.relkind = 'S' and has_sequence_privilege('goship_import_stores', c.oid, 'usage, select, update'))))
         as tables_accessibles,
       (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
         where n.nspname = 'public' and p.prokind = 'f'
           and p.oid <> 'public.importer_metriques_store(text, jsonb, jsonb)'::regprocedure
           and has_function_privilege('goship_import_stores', p.oid, 'execute')
           and not has_function_privilege('anon', p.oid, 'execute'))
         as fonctions_de_plus_qu_un_visiteur,
       (select count(*) from pg_roles where rolname = 'goship_import_stores'
           and (rolsuper or rolbypassrls or rolcreaterole or rolcreatedb or rolreplication or rolinherit))
         as pouvoirs;
