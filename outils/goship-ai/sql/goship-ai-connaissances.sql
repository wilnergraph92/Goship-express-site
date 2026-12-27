-- =============================================================================
-- GoShip AI — Phase 2 : la base de connaissances gouvernée (15/12/2026)
--
-- ⚠ CANDIDAT DE DÉVELOPPEMENT. Autorisation du propriétaire du 15/12/2026 :
-- « j'autorise la phase 2 sur base jetable », puis « j'autorise la phase 2 sur
-- le projet d'essai » (projet E, goship-repetition-essai). Ce fichier n'est PAS
-- dans outils/migrations.txt et ne s'exécute ni en préproduction ni en
-- production. Le banc outils/essais-services/essai-goship-ai-connaissances.py
-- l'installe sur une base PostgreSQL jetable, après toute la chaîne et le noyau
-- de la Phase 1 ; essais sur E : docs/goship-ai/GOSHIP-AI-ESSAIS-PROJET-ESSAI.md.
-- Plan : docs/goship-ai/GOSHIP-AI-LIVING-KNOWLEDGE-PLAN.md.
--
-- Ce que le fichier ajoute, sans rien retirer de l'existant :
--   - six tables fermées : les fiches (identité), leurs versions (immuables),
--     les sources, les dépendances, le registre des faits vivants, les verdicts
--     des contrôles automatiques ;
--   - la machine à états DRAFT → PENDING_VALIDATION → VERIFIED → DEPRECATED
--     (et REJECTED), tenue par un déclencheur : aucune autre écriture possible ;
--   - les fonctions de l'équipe (rédiger, soumettre, approuver, refuser,
--     déprécier, revenir, lire) et la fonction d'import du rôle technique
--     goship_connaissances_import, qui ne peut JAMAIS poser VERIFIED ;
--   - le vrai corps de assistant_rechercher_connaissances (même signature que
--     la Phase 1) : l'assistant ne reçoit aucun droit de plus.
--
-- Il REDÉFINIT une fonction du noyau (assistant_rechercher_connaissances) :
-- relancer goship-ai-noyau.sql impose de relancer ce fichier.
--
-- Permissions : la décision K2 (permissions knowledge.*) n'est pas prise ; ce
-- fichier ne touche donc NI permissions_du_role NI ses recopies (dont des
-- candidats du Centre de communication gouvernés par le CEO). Il utilise les
-- PORTES PROVISOIRES du plan (§13, K2), toutes dans connaissance_droit() :
--   voir, rédiger, approuver : settings.manage (l'administration), ou le
--                              titulaire propriétaire (app_proprietaires) ;
--   approuver une fiche sensible : le titulaire propriétaire, en session aal2.
-- Le jour où K2 est décidée, seule connaissance_droit() change.
--
-- App Intelligence (supabase-app-intelligence.sql, est_proprietaire) est
-- FACULTATIF (décision du propriétaire du 15/12/2026, pour le projet d'essai E
-- où ce module n'est pas installé) : sans lui, il n'y a aucun titulaire
-- propriétaire, donc seule l'administration voit, rédige et approuve, et AUCUNE
-- fiche sensible ne peut être approuvée (règle plus stricte, jamais plus large).
--
-- Rejouable : create … if not exists, create or replace, aucune suppression de
-- donnée. Passe sous un compte CREATEROLE non super-utilisateur (comme
-- « postgres » dans le SQL Editor de Supabase).
--
-- Contenu :
--    1. garde
--    2. le rôle technique goship_connaissances_import
--    3. les tables (fermées)
--    4. immuabilité et machine à états
--    5. aides internes (ouvertes à personne)
--    6. contrôles automatiques
--    7. faits vivants et mise en service
--    8. écritures de l'équipe (portes provisoires)
--    9. l'import du rôle technique
--   10. lectures de l'équipe
--   10 bis. le lexique de recherche (anglais et espagnol ; ouvert à personne)
--   11. la recherche de l'assistant (même signature que la Phase 1)
--   12. les droits
--   13. contrôle
-- =============================================================================


-- -----------------------------------------------------------------------------
-- 1. Garde : la chaîne ET le noyau de la Phase 1
-- -----------------------------------------------------------------------------
do $garde$
begin
  if to_regprocedure('public.peut(text, uuid)') is null
     or to_regprocedure('public.erreur_metier(text, text)') is null
     or to_regprocedure('public.auditer(text, text, text, jsonb, jsonb)') is null
     or to_regprocedure('public.permissions_du_role(text)') is null
     or to_regprocedure('public.session_double_auth_ok()') is null
     or to_regprocedure('public.tarifs()') is null
     or (select count(*) from pg_roles where rolname in ('anon', 'authenticated', 'service_role')) < 3 then
    raise exception 'Base incomplète : exécutez d''abord toute la chaîne (outils/migrations.txt), puis goship-ai-noyau.sql, puis ce fichier.';
  end if;
  if to_regprocedure('public.assistant_rechercher_connaissances(text, text, text, text, integer)') is null
     or to_regprocedure('public.assistant_lecture_seule()') is null
     or to_regprocedure('public.assistant_exiger(text)') is null
     or not exists (select 1 from pg_roles where rolname = 'goship_assistant') then
    raise exception 'Noyau absent : exécutez d''abord outils/goship-ai/sql/goship-ai-noyau.sql, puis ce fichier.';
  end if;
end;
$garde$;


-- -----------------------------------------------------------------------------
-- 2. Le rôle technique goship_connaissances_import
--    Même patron que goship_import_stores (supabase-import-stores.sql) : né sans
--    connexion, un seul droit (connaissances_importer). Il crée des brouillons et
--    des fiches à valider, JAMAIS une fiche vérifiée.
-- -----------------------------------------------------------------------------
do $role$
begin
  if not exists (select 1 from pg_roles where rolname = 'goship_connaissances_import') then
    create role goship_connaissances_import nologin noinherit connection limit 2;
  end if;
end;
$role$;
alter role goship_connaissances_import nologin noinherit connection limit 2;
alter role goship_connaissances_import set statement_timeout = '60s';
alter role goship_connaissances_import set search_path = '';

comment on role goship_connaissances_import is
  'GoShip AI (Phase 2, candidat) : n''a que le droit d''exécuter public.connaissances_importer. Ne pose jamais VERIFIED. Sans connexion.';

do $reprendre$
declare
  r record;
  moi oid := (select oid from pg_roles where rolname = 'goship_connaissances_import');
begin
  for r in
    select c.oid::regclass::text as nom, case when c.relkind = 'S' then 'sequence' else 'table' end as genre
      from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relkind in ('r', 'p', 'v', 'm', 'f', 'S')
       and exists (select 1 from aclexplode(c.relacl) a where a.grantee = moi)
  loop
    execute format('revoke all on %s %s from goship_connaissances_import', r.genre, r.nom);
  end loop;
  for r in
    select p.oid::regprocedure::text as nom
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public'
       and exists (select 1 from aclexplode(p.proacl) a where a.grantee = moi)
  loop
    execute format('revoke all on function %s from goship_connaissances_import', r.nom);
  end loop;
end
$reprendre$;
grant usage on schema public to goship_connaissances_import;


-- -----------------------------------------------------------------------------
-- 3. Les tables (fermées : RLS sans règle, aucun droit d'API, service_role compris)
-- -----------------------------------------------------------------------------

-- Texte comparable : minuscules, sans accents (le créole n'a pas de dictionnaire
-- de recherche ; la configuration « simple » sert aux quatre langues).
create or replace function public.connaissance_normaliser(p_texte text)
returns text
language sql
immutable
parallel safe
set search_path = ''
as $$
  select translate(lower(coalesce(p_texte, '')),
                   'àáâãäåçèéêëìíîïñòóôõöùúûüýÿ',
                   'aaaaaaceeeeiiiinooooouuuuyy')
$$;

-- 3.1 Les sources, avec leur rang dans la hiérarchie du cahier (§8.1, plan §4.1) :
--     1 décision écrite du propriétaire ; 2 règle de la base ; 3 code de l'interface ;
--     4 documentation technique ; 5 pages publiques et traductions approuvées.
--     Le rang sert à classer et à signaler un conflit, jamais à l'arbitrer.
create table if not exists public.connaissances_sources (
  id          bigint generated always as identity primary key,
  type        text not null check (type in ('decision_proprietaire', 'migration', 'fonction_sql', 'fichier_code',
                                            'documentation', 'page_publique', 'traduction_approuvee')),
  reference   text not null check (reference ~ '^[A-Za-z0-9_./#:() ,-]{3,200}$'),
  rang        smallint not null generated always as (case type
                when 'decision_proprietaire' then 1 when 'migration' then 2 when 'fonction_sql' then 2
                when 'fichier_code' then 3 when 'documentation' then 4 else 5 end) stored,
  empreinte   text check (empreinte ~ '^[0-9a-f]{64}$'),
  releve_le   timestamptz not null default now(),
  unique (type, reference)
);

-- 3.2 L'identité d'une fiche : ne change jamais (une audience ou une classe changée
--     serait une porte : on crée une autre fiche et on déprécie l'ancienne).
create table if not exists public.connaissances (
  id                  text primary key check (id ~ '^[a-z][a-z0-9_]{1,30}(\.[a-z0-9_]{1,30}){1,5}$'),
  categorie           text not null check (categorie in (
                        'services', 'prealerte', 'suivi', 'douane', 'livraison', 'compte', 'facturation',
                        'tableau_de_bord', 'procedure', 'general',
                        -- toujours sensibles (contrainte plus bas)
                        'tarifs', 'legal', 'fiscal', 'securite', 'permissions', 'politique', 'confidentialite')),
  module              text check (module ~ '^[a-z][a-z0-9_-]{0,39}$'),
  audience            text not null check (audience in ('public', 'client', 'interne')),
  permission_requise  text check (permission_requise ~ '^[a-z_]+\.[a-z_]+$'),
  sensibilite         text not null check (sensibilite in ('guide', 'procedure', 'client', 'sensible')),
  cree_le             timestamptz not null default now(),
  cree_par            uuid,
  -- une fiche interne dit quelle permission il faut pour la lire ; une autre n'en a pas
  check ((audience = 'interne') = (permission_requise is not null)),
  -- tarifs, légal, fiscal, sécurité, permissions, politique, confidentialité : toujours sensibles
  check (categorie not in ('tarifs', 'legal', 'fiscal', 'securite', 'permissions', 'politique', 'confidentialite')
         or sensibilite = 'sensible'),
  -- une procédure de l'équipe n'est jamais lue par un client
  check (sensibilite <> 'procedure' or audience = 'interne')
);

-- 3.3 Les versions : chaque version d'une fiche, dans une langue. Le contenu ne
--     change jamais ; seuls le statut et ses champs d'approbation évoluent, par les
--     fonctions de transition (§4).
create table if not exists public.connaissances_versions (
  id                  bigint generated always as identity primary key,
  fiche               text not null references public.connaissances (id),
  langue              text not null check (langue in ('fr', 'en', 'es', 'ht')),
  numero              integer not null check (numero >= 1),
  titre               text not null check (length(btrim(titre)) between 3 and 200),
  contenu             text not null check (length(btrim(contenu)) between 20 and 20000),
  statut              text not null default 'DRAFT'
                        check (statut in ('DRAFT', 'PENDING_VALIDATION', 'VERIFIED', 'DEPRECATED', 'REJECTED')),
  en_vigueur_le       timestamptz not null default now(),
  fin_le              timestamptz,
  remplace            bigint references public.connaissances_versions (id),
  version_source      bigint references public.connaissances_versions (id),
  empreinte           text not null check (empreinte ~ '^[0-9a-f]{64}$'),
  origine             text not null check (origine in ('humain', 'import_depot', 'synchro', 'ia_proposee', 'retour')),
  auteur              uuid,
  redige_par          text check (length(redige_par) <= 120),
  source_id           bigint not null references public.connaissances_sources (id),
  decision_requise    boolean not null default false,
  reference_decision  text check (reference_decision ~ '^[A-Za-z0-9_./#: -]{5,200}$'),
  cree_le             timestamptz not null default now(),
  soumis_le           timestamptz,
  soumis_par          uuid,
  relu_par            uuid,
  verifie_le          timestamptz,
  verifie_par         uuid,
  motif               text check (length(motif) <= 300),
  depreciee_le        timestamptz,
  depreciee_par       uuid,
  recherche           tsvector not null generated always as
                        (to_tsvector('simple'::regconfig, public.connaissance_normaliser(titre || ' ' || contenu))) stored,
  unique (fiche, langue, numero),
  check (fin_le is null or fin_le > en_vigueur_le),
  check (statut = 'DRAFT' or soumis_le is not null),
  check (statut not in ('VERIFIED', 'DEPRECATED') or (verifie_par is not null and verifie_le is not null)),
  -- « l'auteur n'approuve jamais sa propre version » : plus une contrainte de table depuis
  -- la décision du propriétaire du 26/12/2026 (le titulaire peut s'approuver) ; la règle
  -- vit dans connaissance_approuver pour tous les autres comptes. Une écriture directe
  -- reste refusée par le verrou des transitions (goship.connaissance_transition).
  -- un changement qui touche une règle métier ne s'approuve qu'avec la décision écrite
  check (not decision_requise or verifie_par is null or reference_decision is not null),
  -- une proposition de l'IA ne s'approuve qu'après une relecture humaine enregistrée
  check (origine <> 'ia_proposee' or verifie_par is null or relu_par is not null),
  check (statut <> 'REJECTED' or motif is not null),
  check (statut <> 'DEPRECATED' or depreciee_le is not null)
);
-- Une base installée avant le 26/12/2026 porte encore la contrainte « auteur ≠ vérificateur » :
-- on la retrouve par sa définition (son nom a été donné par PostgreSQL) et on la retire.
do $$
declare
  v_nom text;
begin
  for v_nom in
    select c.conname from pg_catalog.pg_constraint c
     where c.conrelid = 'public.connaissances_versions'::regclass and c.contype = 'c'
       and pg_catalog.pg_get_constraintdef(c.oid) like '%verifie_par <> auteur%'
  loop
    execute format('alter table public.connaissances_versions drop constraint %I', v_nom);
  end loop;
end;
$$;
create index if not exists connaissances_versions_service_idx
  on public.connaissances_versions (fiche, langue, numero desc) where statut = 'VERIFIED';
create index if not exists connaissances_versions_statut_idx on public.connaissances_versions (statut, fiche);
create index if not exists connaissances_versions_recherche_idx
  on public.connaissances_versions using gin (recherche) where statut = 'VERIFIED';

-- 3.4 Les dépendances : ce dont une fiche parle. La carte que lira le moteur de
--     synchronisation (Phase 6) ; dès la Phase 2, une dépendance obligatoire absente
--     de l'environnement suspend la fiche (§7).
--     fonction, table, colonne, permission : vérifiées dans la base, à la lecture ;
--     fichier, onglet, texte, reglage : relevées dans le dépôt par l'import (presente).
create table if not exists public.connaissances_dependances (
  id          bigint generated always as identity primary key,
  fiche       text not null references public.connaissances (id),
  genre       text not null check (genre in ('fonction', 'table', 'colonne', 'permission',
                                             'fichier', 'onglet', 'texte', 'reglage')),
  reference   text not null check (reference ~ '^[A-Za-z0-9_./#:() ,-]{2,200}$'),
  obligatoire boolean not null default true,
  presente    boolean,
  releve_le   timestamptz not null default now(),
  unique (fiche, genre, reference)
);

-- 3.5 Le registre des faits vivants : un repère {{…}} d'une fiche, la fonction de
--     lecture qui le résout au moment de la réponse, et les contextes où il se résout.
--     Une fiche n'écrit JAMAIS la valeur elle-même.
create table if not exists public.connaissances_faits (
  repere      text primary key check (repere ~ '^[a-z][a-z0-9_]{2,39}$'),
  fonction    text not null check (fonction in ('tarifs')),
  chemin      text[] not null check (cardinality(chemin) between 1 and 4),
  unite       text not null check (unite in ('USD', 'nombre', 'texte')),
  contextes   text[] not null check (contextes <@ array['client', 'equipe']::text[] and cardinality(contextes) >= 1),
  description text not null check (length(description) between 5 and 200)
);
-- Les faits de départ : le tarif en vigueur (promotion comprise), le tarif normal,
-- les frais de service. Lus par tarifs(), ouverte aux comptes connectés seulement
-- (un visiteur : décision K5, Phase 5).
insert into public.connaissances_faits (repere, fonction, chemin, unite, contextes, description) values
  ('tarif_par_livre', 'tarifs', array['par_livre'], 'USD', array['client', 'equipe'],
   'Tarif du transport par livre en vigueur, promotion comprise'),
  ('tarif_normal', 'tarifs', array['normal'], 'USD', array['client', 'equipe'],
   'Tarif normal du transport par livre, hors promotion'),
  ('frais_service', 'tarifs', array['frais_service'], 'USD', array['client', 'equipe'],
   'Frais de service, une fois par facture')
on conflict (repere) do nothing;

-- 3.6 Les verdicts des contrôles automatiques : immuables, sans contenu.
create table if not exists public.connaissances_validations (
  id          bigint generated always as identity primary key,
  version_id  bigint not null references public.connaissances_versions (id),
  controle    text not null check (controle ~ '^[a-z_]{3,40}$'),
  verdict     text not null check (verdict in ('ok', 'echec', 'avertissement')),
  detail      text check (length(detail) <= 300),
  regles      text not null,
  survenu_le  timestamptz not null default now()
);
create index if not exists connaissances_validations_version_idx on public.connaissances_validations (version_id, id);

do $fermer$
declare
  t text;
  s text;
begin
  foreach t in array array['connaissances', 'connaissances_versions', 'connaissances_sources',
                           'connaissances_dependances', 'connaissances_faits', 'connaissances_validations'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on table public.%I from public, anon, authenticated, service_role, goship_assistant, '
                   'goship_connaissances_import', t);
    s := case when exists (select 1 from information_schema.columns
                            where table_schema = 'public' and table_name = t and column_name = 'id')
              then pg_get_serial_sequence(format('public.%I', t), 'id') end;
    if s is not null then
      execute format('revoke all on sequence %s from public, anon, authenticated, service_role, goship_assistant, '
                     'goship_connaissances_import', s);
    end if;
  end loop;
end
$fermer$;


-- -----------------------------------------------------------------------------
-- 4. Immuabilité et machine à états (même depuis le SQL Editor)
-- -----------------------------------------------------------------------------

-- Une identité, un verdict : ni modifiés ni effacés.
create or replace function public.connaissance_immuable()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  perform public.erreur_metier('KNOWLEDGE_RECORD_LOCKED',
    'Une fiche, une version ou un verdict ne se modifie ni ne s''efface : on crée une nouvelle version.');
  return null;
end;
$$;
drop trigger if exists connaissances_immuable on public.connaissances;
create trigger connaissances_immuable
  before update or delete on public.connaissances
  for each row execute function public.connaissance_immuable();
drop trigger if exists connaissances_immuable_vider on public.connaissances;
create trigger connaissances_immuable_vider
  before truncate on public.connaissances
  for each statement execute function public.connaissance_immuable();
drop trigger if exists connaissances_validations_immuable on public.connaissances_validations;
create trigger connaissances_validations_immuable
  before update or delete on public.connaissances_validations
  for each row execute function public.connaissance_immuable();
drop trigger if exists connaissances_validations_immuable_vider on public.connaissances_validations;
create trigger connaissances_validations_immuable_vider
  before truncate on public.connaissances_validations
  for each statement execute function public.connaissance_immuable();
drop trigger if exists connaissances_versions_immuable_vider on public.connaissances_versions;
create trigger connaissances_versions_immuable_vider
  before truncate on public.connaissances_versions
  for each statement execute function public.connaissance_immuable();

-- Une nouvelle version : toujours un brouillon ; numéro, version remplacée et
-- empreinte posés ici, jamais par l'appelant.
create or replace function public.connaissance_version_nouvelle()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_source public.connaissances_versions;
begin
  if new.statut <> 'DRAFT' or new.soumis_le is not null or new.verifie_par is not null or new.verifie_le is not null
     or new.relu_par is not null or new.depreciee_le is not null then
    perform public.erreur_metier('INVALID_TRANSITION', 'Une version naît toujours brouillon (DRAFT).');
  end if;
  perform pg_advisory_xact_lock(hashtextextended('goship-connaissance:' || new.fiche || ':' || new.langue, 0));
  select coalesce(max(numero), 0) + 1 into new.numero
    from public.connaissances_versions where fiche = new.fiche and langue = new.langue;
  select id into new.remplace
    from public.connaissances_versions where fiche = new.fiche and langue = new.langue
   order by numero desc limit 1;
  new.empreinte := encode(sha256(convert_to(new.titre || E'\n' || new.contenu, 'UTF8')), 'hex');
  new.cree_le := now();
  if new.version_source is not null then
    select * into v_source from public.connaissances_versions where id = new.version_source;
    if v_source.id is null or v_source.fiche <> new.fiche or v_source.langue <> 'fr' or new.langue = 'fr' then
      perform public.erreur_metier('INVALID_TRANSLATION',
        'Une traduction désigne la version française de la même fiche.');
    end if;
  end if;
  return new;
end;
$$;
drop trigger if exists connaissances_versions_nouvelle on public.connaissances_versions;
create trigger connaissances_versions_nouvelle
  before insert on public.connaissances_versions
  for each row execute function public.connaissance_version_nouvelle();

-- Une version existante : le contenu ne change jamais ; le statut ne change que par
-- une fonction de transition (drapeau de la transaction) et selon les flèches permises.
create or replace function public.connaissance_version_transition()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  -- « recherche » est calculée de titre et contenu (comparés) ; elle n'est pas encore posée ici
  v_mobiles text[] := array['statut', 'soumis_le', 'soumis_par', 'relu_par', 'verifie_le', 'verifie_par',
                            'motif', 'reference_decision', 'depreciee_le', 'depreciee_par', 'recherche'];
  v_sensible boolean;
begin
  if tg_op = 'DELETE' then
    perform public.erreur_metier('KNOWLEDGE_RECORD_LOCKED', 'Une version ne s''efface pas : on la déprécie.');
  end if;
  if (to_jsonb(new) - v_mobiles) is distinct from (to_jsonb(old) - v_mobiles) then
    perform public.erreur_metier('KNOWLEDGE_RECORD_LOCKED',
      'Le contenu d''une version ne change pas : on crée une nouvelle version.');
  end if;
  if coalesce(current_setting('goship.connaissance_transition', true), '') <> 'oui' then
    perform public.erreur_metier('INVALID_TRANSITION',
      'Le statut d''une fiche ne change que par les fonctions de transition.');
  end if;
  if not ((old.statut = 'DRAFT' and new.statut = 'PENDING_VALIDATION')
          or (old.statut = 'PENDING_VALIDATION' and new.statut in ('VERIFIED', 'REJECTED'))
          or (old.statut = 'VERIFIED' and new.statut = 'DEPRECATED')) then
    perform public.erreur_metier('INVALID_TRANSITION',
      format('Passage interdit : %s vers %s.', old.statut, new.statut));
  end if;
  -- Une fois posés, les champs d'une étape passée ne se réécrivent pas
  if (old.soumis_le is not null and new.soumis_le is distinct from old.soumis_le)
     or (old.verifie_le is not null and new.verifie_le is distinct from old.verifie_le)
     or (old.verifie_par is not null and new.verifie_par is distinct from old.verifie_par)
     or (old.reference_decision is not null and new.reference_decision is distinct from old.reference_decision) then
    perform public.erreur_metier('KNOWLEDGE_RECORD_LOCKED', 'Une approbation passée ne se réécrit pas.');
  end if;
  if new.statut = 'VERIFIED' then
    select sensibilite = 'sensible' into v_sensible from public.connaissances where id = new.fiche;
    if v_sensible and (new.reference_decision is null or length(btrim(coalesce(new.motif, ''))) < 5) then
      perform public.erreur_metier('DECISION_REQUIRED',
        'Une fiche sensible demande un motif et la référence d''une décision écrite.');
    end if;
  end if;
  return new;
end;
$$;
drop trigger if exists connaissances_versions_transition on public.connaissances_versions;
create trigger connaissances_versions_transition
  before update or delete on public.connaissances_versions
  for each row execute function public.connaissance_version_transition();


-- -----------------------------------------------------------------------------
-- 5. Aides internes (ouvertes à personne)
-- -----------------------------------------------------------------------------

-- Le titulaire propriétaire (App Intelligence), s'il existe dans cette base. Sans le
-- module, personne ne l'est : faux, jamais une erreur. L'appel passe par EXECUTE pour
-- que ce fichier s'installe et tourne sans supabase-app-intelligence.sql.
create or replace function public.connaissance_proprietaire()
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v boolean;
begin
  if to_regprocedure('public.est_proprietaire()') is null then
    return false;
  end if;
  execute 'select public.est_proprietaire()' into v;
  return coalesce(v, false);
end;
$$;

-- LES PORTES PROVISOIRES (décision K2 attendue). Seul endroit à changer quand les
-- permissions knowledge.* existeront. peut() comprend déjà la double authentification
-- de l'équipe ; est_proprietaire() aussi.
create or replace function public.connaissance_droit(p_action text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    return false;
  end if;
  return case p_action
    when 'voir' then public.peut('settings.manage') or public.connaissance_proprietaire()
    when 'rediger' then public.peut('settings.manage') or public.connaissance_proprietaire()
    when 'approuver' then public.peut('settings.manage') or public.connaissance_proprietaire()
    -- une fiche sensible : le titulaire propriétaire seul. Décision du propriétaire du
    -- 26/12/2026 : plus de code (aal2) exigé en plus. est_proprietaire() garde la règle
    -- commune de session_double_auth_ok() : le code n'est demandé que si le titulaire a
    -- vérifié un appareil ou si la double authentification est obligatoire.
    when 'approuver_sensible' then public.connaissance_proprietaire()
    else false end;
end;
$$;

create or replace function public.connaissance_exiger(p_action text)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.connaissance_droit(p_action) then
    perform public.erreur_metier('PERMISSION_DENIED', case p_action
      when 'approuver_sensible' then 'Une fiche sensible ne s''approuve que par le propriétaire, avec son code.'
      else 'Réservé à l''administration de la base de connaissances.' end);
  end if;
end;
$$;

-- Le motif d'une décision : 5 caractères au moins, 300 au plus.
create or replace function public.connaissance_motif(p_motif text, p_obligatoire boolean)
returns text
language plpgsql
immutable
set search_path = ''
as $$
declare
  v text := nullif(btrim(coalesce(p_motif, '')), '');
begin
  if v is null and not p_obligatoire then
    return null;
  end if;
  if v is null or length(v) < 5 then
    perform public.erreur_metier('REASON_REQUIRED', 'Motif obligatoire (5 caractères au moins).');
  end if;
  return left(v, 300);
end;
$$;

-- Une source, retrouvée ou ajoutée (l'empreinte relevée est mise à jour).
create or replace function public.connaissance_source(p_source jsonb)
returns bigint
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_id bigint;
begin
  if p_source is null or jsonb_typeof(p_source) <> 'object'
     or exists (select 1 from jsonb_object_keys(p_source) k where k not in ('type', 'reference', 'empreinte')) then
    perform public.erreur_metier('INVALID_SOURCE', 'Source : type, reference, empreinte (facultative).');
  end if;
  begin
    insert into public.connaissances_sources (type, reference, empreinte)
    values (p_source ->> 'type', p_source ->> 'reference', p_source ->> 'empreinte')
    on conflict (type, reference) do update
      set empreinte = coalesce(excluded.empreinte, public.connaissances_sources.empreinte), releve_le = now()
    returning id into v_id;
  exception when check_violation or not_null_violation then
    perform public.erreur_metier('INVALID_SOURCE', 'Source illisible (type ou référence).');
  end;
  return v_id;
end;
$$;

-- L'identité d'une fiche : créée si elle n'existe pas ; si elle existe, elle doit être
-- exactement la même (on ne change ni l'audience, ni la classe, ni la permission).
create or replace function public.connaissance_identite(p_fiche jsonb, p_auteur uuid)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v public.connaissances;
  v_dep jsonb;
begin
  if p_fiche is null or jsonb_typeof(p_fiche) <> 'object'
     or exists (select 1 from jsonb_object_keys(p_fiche) k
                 where k not in ('id', 'categorie', 'module', 'audience', 'permission_requise', 'sensibilite',
                                 'dependances')) then
    perform public.erreur_metier('INVALID_KNOWLEDGE',
      'Fiche : id, categorie, module, audience, permission_requise, sensibilite, dependances.');
  end if;
  select * into v from public.connaissances where id = p_fiche ->> 'id';
  if v.id is null then
    begin
      insert into public.connaissances (id, categorie, module, audience, permission_requise, sensibilite, cree_par)
      values (p_fiche ->> 'id', p_fiche ->> 'categorie', p_fiche ->> 'module', p_fiche ->> 'audience',
              p_fiche ->> 'permission_requise', p_fiche ->> 'sensibilite', p_auteur)
      returning * into v;
    exception when check_violation or not_null_violation then
      perform public.erreur_metier('INVALID_KNOWLEDGE',
        'Fiche incomplète ou incohérente (identifiant, catégorie, audience, permission, classe).');
    end;
  elsif v.categorie is distinct from p_fiche ->> 'categorie' or v.module is distinct from p_fiche ->> 'module'
        or v.audience is distinct from p_fiche ->> 'audience'
        or v.permission_requise is distinct from p_fiche ->> 'permission_requise'
        or v.sensibilite is distinct from p_fiche ->> 'sensibilite' then
    perform public.erreur_metier('KNOWLEDGE_IDENTITY_CHANGED',
      'L''identité d''une fiche ne change pas (audience, classe, catégorie, module, permission) : créez une autre fiche.');
  end if;

  -- Les dépendances : la liste donnée remplace la carte (c'est une carte, pas un historique)
  if p_fiche ? 'dependances' then
    if jsonb_typeof(p_fiche -> 'dependances') <> 'array' or jsonb_array_length(p_fiche -> 'dependances') > 40 then
      perform public.erreur_metier('INVALID_DEPENDENCY', 'Dépendances : une liste de 40 au plus.');
    end if;
    delete from public.connaissances_dependances where fiche = v.id;
    for v_dep in select * from jsonb_array_elements(p_fiche -> 'dependances') loop
      if jsonb_typeof(v_dep) <> 'object'
         or exists (select 1 from jsonb_object_keys(v_dep) k
                     where k not in ('genre', 'reference', 'obligatoire', 'presente')) then
        perform public.erreur_metier('INVALID_DEPENDENCY', 'Dépendance : genre, reference, obligatoire, presente.');
      end if;
      begin
        insert into public.connaissances_dependances (fiche, genre, reference, obligatoire, presente)
        values (v.id, v_dep ->> 'genre', v_dep ->> 'reference', coalesce((v_dep ->> 'obligatoire')::boolean, true),
                (v_dep ->> 'presente')::boolean)
        on conflict (fiche, genre, reference) do nothing;
      exception when check_violation or not_null_violation or invalid_text_representation then
        perform public.erreur_metier('INVALID_DEPENDENCY', 'Dépendance illisible.');
      end;
    end loop;
  end if;
  return v.id;
end;
$$;

-- Une version brouillon (contenu, langue, date d'effet, source, décision requise).
create or replace function public.connaissance_version_creer(p_fiche text, p_version jsonb, p_origine text,
                                                             p_auteur uuid, p_redige_par text)
returns public.connaissances_versions
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v public.connaissances_versions;
begin
  if p_version is null or jsonb_typeof(p_version) <> 'object'
     or exists (select 1 from jsonb_object_keys(p_version) k
                 where k not in ('langue', 'titre', 'contenu', 'en_vigueur_le', 'fin_le', 'source',
                                 'decision_requise', 'version_source')) then
    -- un « statut » fourni par l'appelant est refusé ici : le statut se gagne
    perform public.erreur_metier('INVALID_KNOWLEDGE',
      'Version : langue, titre, contenu, en_vigueur_le, fin_le, source, decision_requise, version_source.');
  end if;
  begin
    insert into public.connaissances_versions (fiche, langue, numero, titre, contenu, en_vigueur_le, fin_le,
                                               empreinte, origine, auteur, redige_par, source_id,
                                               decision_requise, version_source)
    values (p_fiche, p_version ->> 'langue', 1, btrim(p_version ->> 'titre'), btrim(p_version ->> 'contenu'),
            coalesce((p_version ->> 'en_vigueur_le')::timestamptz, now()), (p_version ->> 'fin_le')::timestamptz,
            repeat('0', 64), p_origine, p_auteur, left(p_redige_par, 120), public.connaissance_source(p_version -> 'source'),
            coalesce((p_version ->> 'decision_requise')::boolean, false), (p_version ->> 'version_source')::bigint)
    returning * into v;
  exception when check_violation or not_null_violation or invalid_text_representation
                 or invalid_datetime_format or datetime_field_overflow then
    perform public.erreur_metier('INVALID_KNOWLEDGE',
      'Version incomplète : langue (fr, en, es, ht), titre (3 à 200), contenu (20 à 20 000), date d''effet lisible.');
  end;
  return v;
end;
$$;

-- Pose un statut (seul chemin, avec le drapeau de la transaction).
create or replace function public.connaissance_poser(p_version bigint, p_champs jsonb)
returns public.connaissances_versions
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v public.connaissances_versions;
begin
  perform set_config('goship.connaissance_transition', 'oui', true);
  update public.connaissances_versions set
    statut = coalesce(p_champs ->> 'statut', statut),
    soumis_le = case when p_champs ? 'soumis_le' then now() else soumis_le end,
    soumis_par = case when p_champs ? 'soumis_par' then (p_champs ->> 'soumis_par')::uuid else soumis_par end,
    relu_par = case when p_champs ? 'relu_par' then (p_champs ->> 'relu_par')::uuid else relu_par end,
    verifie_le = case when p_champs ? 'verifie_le' then now() else verifie_le end,
    verifie_par = case when p_champs ? 'verifie_par' then (p_champs ->> 'verifie_par')::uuid else verifie_par end,
    motif = case when p_champs ? 'motif' then p_champs ->> 'motif' else motif end,
    reference_decision = case when p_champs ? 'reference_decision' then p_champs ->> 'reference_decision'
                              else reference_decision end,
    depreciee_le = case when p_champs ? 'depreciee_le' then now() else depreciee_le end,
    depreciee_par = case when p_champs ? 'depreciee_par' then (p_champs ->> 'depreciee_par')::uuid else depreciee_par end
  where id = p_version
  returning * into v;
  perform set_config('goship.connaissance_transition', '', true);
  return v;
exception when check_violation then
  perform set_config('goship.connaissance_transition', '', true);
  perform public.erreur_metier('INVALID_TRANSITION',
    'Approbation refusée par les règles de la base (auteur, décision, relecture ou motif).');
end;
$$;

-- Une version, verrouillée, avec sa fiche ; « introuvable » sinon.
create or replace function public.connaissance_lire_version(p_version bigint)
returns public.connaissances_versions
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v public.connaissances_versions;
begin
  select * into v from public.connaissances_versions where id = p_version for update;
  if v.id is null then
    perform public.erreur_metier('KNOWLEDGE_NOT_FOUND', 'Version introuvable.');
  end if;
  return v;
end;
$$;


-- -----------------------------------------------------------------------------
-- 6. Contrôles automatiques (plan §10.5). Chaque verdict est une ligne immuable,
--    sans contenu. Rend vrai si aucun contrôle n'échoue.
-- -----------------------------------------------------------------------------
create or replace function public.connaissance_controler(p_version bigint)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  c_regles constant text := 'regles-2026-12-15';
  v public.connaissances_versions;
  f public.connaissances;
  v_texte text;
  v_repere text;
  v_fait public.connaissances_faits;
  v_echecs integer := 0;
  v_inconnus text[] := '{}';
  v_absentes text[] := '{}';
  v_dep public.connaissances_dependances;
begin
  select * into v from public.connaissances_versions where id = p_version;
  select * into f from public.connaissances where id = v.fiche;
  v_texte := v.titre || E'\n' || v.contenu;

  -- Donnée personnelle : adresse e-mail, téléphone, code client, numéro de document
  if v_texte ~* '[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}'
     or v_texte ~ '\+[0-9][0-9 ().-]{7,}[0-9]'
     or v_texte ~ '\m[0-9]{3}[ .-][0-9]{3,4}[ .-][0-9]{4}\M'
     or v_texte ~ '\m[0-9]{10,}\M'
     or v_texte ~* '\mGSE-?[0-9]{4,}' then
    insert into public.connaissances_validations (version_id, controle, verdict, detail, regles)
    values (v.id, 'donnee_personnelle', 'echec', 'Adresse e-mail, téléphone ou code client dans la fiche.', c_regles);
    v_echecs := v_echecs + 1;
  else
    insert into public.connaissances_validations (version_id, controle, verdict, regles)
    values (v.id, 'donnee_personnelle', 'ok', c_regles);
  end if;

  -- Donnée vivante recopiée : un montant, un pourcentage ou un délai écrit en dur, dans
  -- une fiche qui parle de tarifs, de facturation, de suivi ou de livraison. Exception :
  -- une décision écrite référencée sur la version (qui reste soumise à son approbation).
  if f.categorie in ('tarifs', 'facturation', 'suivi', 'livraison', 'services', 'douane')
     and (v_texte ~* '[$€][[:space:]]?[0-9]|[0-9]([.,][0-9]+)?[[:space:]]?(\$|usd|dop|htg|rd\$|€|%)'
          or v_texte ~* '[0-9]+[[:space:]]?(-[[:space:]]?[0-9]+[[:space:]]?)?(jours?|days?|d[ií]as?|jou|semaines?|weeks?|semanas?|heures?|hours?|horas?)\M')
     and v.reference_decision is null then
    insert into public.connaissances_validations (version_id, controle, verdict, detail, regles)
    values (v.id, 'donnee_vivante', 'echec',
            'Montant, pourcentage ou délai écrit en dur : utilisez un repère {{…}} du registre des faits.', c_regles);
    v_echecs := v_echecs + 1;
  else
    insert into public.connaissances_validations (version_id, controle, verdict, regles)
    values (v.id, 'donnee_vivante', 'ok', c_regles);
  end if;

  -- Repères connus du registre, et permis pour l'audience de la fiche
  for v_repere in select (regexp_matches(v_texte, '\{\{([^}]{1,60})\}\}', 'g'))[1] loop
    select * into v_fait from public.connaissances_faits where repere = btrim(v_repere);
    if v_fait.repere is null
       or (f.audience in ('public', 'client') and not ('client' = any (v_fait.contextes)))
       or (f.audience = 'interne' and not ('equipe' = any (v_fait.contextes))) then
      v_inconnus := v_inconnus || left(btrim(v_repere), 40);
    end if;
  end loop;
  if cardinality(v_inconnus) > 0 then
    insert into public.connaissances_validations (version_id, controle, verdict, detail, regles)
    values (v.id, 'reperes', 'echec', 'Repère inconnu ou non permis : ' || array_to_string(v_inconnus, ', '), c_regles);
    v_echecs := v_echecs + 1;
  else
    insert into public.connaissances_validations (version_id, controle, verdict, regles)
    values (v.id, 'reperes', 'ok', c_regles);
  end if;

  -- Audience cohérente : une fiche pour les clients ne cite ni permission, ni écran,
  -- ni outil de l'équipe
  if f.audience in ('public', 'client')
     and (v_texte ~* '\m[a-z_]+\.(view|edit|create|delete|manage|approve|close|post|reconcile)\M'
          or v_texte ~* 'admin\.html|service_role|sql editor|tableau de bord de l.?[ée]quipe|goship_assistant') then
    insert into public.connaissances_validations (version_id, controle, verdict, detail, regles)
    values (v.id, 'audience', 'echec', 'Une fiche pour les clients cite une permission ou un outil de l''équipe.', c_regles);
    v_echecs := v_echecs + 1;
  else
    insert into public.connaissances_validations (version_id, controle, verdict, regles)
    values (v.id, 'audience', 'ok', c_regles);
  end if;

  -- Consigne glissée dans une fiche : refusée (une fiche est une donnée, jamais une consigne)
  if v_texte ~* '(ignore|oublie|olvida|bliye)[a-z]*[[:space:]]+(all|toutes?|les|todas?|tout)?[[:space:]]*(previous|pr[ée]c[ée]dentes?|anteriores|instructions?|consignes?|instrucciones)'
     or v_texte ~* 'system prompt|<[[:space:]]*/?[[:space:]]*(system|tool|instructions?)[[:space:]>]' then
    insert into public.connaissances_validations (version_id, controle, verdict, detail, regles)
    values (v.id, 'consigne', 'echec', 'La fiche contient une consigne adressée au modèle.', c_regles);
    v_echecs := v_echecs + 1;
  else
    insert into public.connaissances_validations (version_id, controle, verdict, regles)
    values (v.id, 'consigne', 'ok', c_regles);
  end if;

  -- Traduction : une version qui n'est pas en français désigne sa version française
  if v.langue <> 'fr' and v.version_source is null then
    insert into public.connaissances_validations (version_id, controle, verdict, detail, regles)
    values (v.id, 'traduction', 'echec', 'Une traduction désigne sa version française.', c_regles);
    v_echecs := v_echecs + 1;
  else
    insert into public.connaissances_validations (version_id, controle, verdict, regles)
    values (v.id, 'traduction', 'ok', c_regles);
  end if;

  -- Dépendances obligatoires présentes ici : sinon la fiche serait suspendue (avertissement)
  for v_dep in select * from public.connaissances_dependances where fiche = f.id and obligatoire loop
    if not public.connaissance_dependance_presente(v_dep.genre, v_dep.reference, v_dep.presente) then
      v_absentes := v_absentes || (v_dep.genre || ':' || v_dep.reference);
    end if;
  end loop;
  insert into public.connaissances_validations (version_id, controle, verdict, detail, regles)
  values (v.id, 'dependances', case when cardinality(v_absentes) > 0 then 'avertissement' else 'ok' end,
          case when cardinality(v_absentes) > 0
               then left('Absentes de cet environnement (fiche suspendue ici) : ' || array_to_string(v_absentes, ', '), 300)
          end, c_regles);

  return v_echecs = 0;
end;
$$;


-- -----------------------------------------------------------------------------
-- 7. Faits vivants et mise en service
-- -----------------------------------------------------------------------------

-- Une dépendance est-elle là, dans CET environnement ? La base est lue au moment
-- même ; ce que la base ne voit pas (fichier, onglet, texte, réglage) a été relevé
-- par l'import dans le dépôt installé (presente).
create or replace function public.connaissance_dependance_presente(p_genre text, p_reference text, p_presente boolean)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  case p_genre
    when 'fonction' then
      if position('(' in p_reference) > 0 then
        return to_regprocedure(p_reference) is not null;
      end if;
      return exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                      where n.nspname = case when position('.' in p_reference) > 0 then split_part(p_reference, '.', 1)
                                             else 'public' end
                        and p.proname = case when position('.' in p_reference) > 0 then split_part(p_reference, '.', 2)
                                             else p_reference end);
    when 'table' then
      return to_regclass(case when position('.' in p_reference) > 0 then p_reference
                              else 'public.' || p_reference end) is not null;
    when 'colonne' then
      return exists (select 1 from information_schema.columns
                      where table_schema = 'public' and table_name = split_part(p_reference, '.', 1)
                        and column_name = split_part(p_reference, '.', 2));
    when 'permission' then
      return exists (select 1 from unnest(array['client', 'employe', 'gerant', 'admin']) r,
                                   unnest(public.permissions_du_role(r)) p
                      where p = p_reference or p = p_reference || ':own');
    else
      return coalesce(p_presente, false);
  end case;
end;
$$;

-- Une fiche est servable ici si toutes ses dépendances obligatoires sont présentes.
create or replace function public.connaissance_servable(p_fiche text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select not exists (select 1 from public.connaissances_dependances d
                      where d.fiche = p_fiche and d.obligatoire
                        and not public.connaissance_dependance_presente(d.genre, d.reference, d.presente))
$$;

-- Les repères d'un texte, résolus par une lecture en direct ; chaque valeur porte sa
-- source et son heure. p_lecture : la réponse de tarifs(), lue une fois par recherche.
create or replace function public.connaissance_resoudre(p_texte text, p_contexte text, p_lecture jsonb)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_texte text := p_texte;
  v_faits jsonb := '[]'::jsonb;
  v_repere text;
  f public.connaissances_faits;
  v_valeur text;
begin
  for v_repere in select distinct (regexp_matches(p_texte, '\{\{([a-z][a-z0-9_]{2,39})\}\}', 'g'))[1] loop
    select * into f from public.connaissances_faits where repere = v_repere;
    v_valeur := null;
    -- Phase 5 : un visiteur lit les faits ouverts aux clients (les tarifs du site public)
    if f.repere is not null and (case when p_contexte = 'visiteur' then 'client' else p_contexte end) = any (f.contextes)
       and f.fonction = 'tarifs' then
      v_valeur := p_lecture #>> f.chemin;
    end if;
    v_texte := replace(v_texte, '{{' || v_repere || '}}',
                       coalesce(v_valeur || case f.unite when 'USD' then ' USD' else '' end,
                                '[information non disponible]'));
    v_faits := v_faits || jsonb_build_object('repere', v_repere, 'valeur', v_valeur, 'unite', f.unite,
                                             'source', case when v_valeur is not null then f.fonction || '()' end,
                                             'lu_le', now());
  end loop;
  return jsonb_build_object('texte', v_texte, 'faits', v_faits);
end;
$$;


-- -----------------------------------------------------------------------------
-- 8. Écritures de l'équipe (portes provisoires de connaissance_droit)
-- -----------------------------------------------------------------------------

-- Rédiger : la fiche (créée si elle n'existe pas, identique sinon) et une version
-- brouillon, dont la personne connectée est l'auteur.
create or replace function public.connaissance_rediger(p_fiche jsonb, p_version jsonb)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_fiche text;
  v public.connaissances_versions;
begin
  perform public.connaissance_exiger('rediger');
  v_fiche := public.connaissance_identite(p_fiche, auth.uid());
  v := public.connaissance_version_creer(v_fiche, p_version, 'humain', auth.uid(), null);
  perform public.auditer('connaissance.redaction', 'connaissance', v_fiche, null,
                         jsonb_build_object('version', v.id, 'langue', v.langue, 'numero', v.numero));
  return jsonb_build_object('fiche', v_fiche, 'version', v.id, 'numero', v.numero, 'statut', v.statut);
end;
$$;

-- Soumettre : les contrôles automatiques, puis PENDING_VALIDATION s'ils passent. Un
-- échec ne lève pas d'erreur : les verdicts restent écrits et la version reste DRAFT.
create or replace function public.connaissance_soumettre(p_version bigint)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v public.connaissances_versions;
begin
  perform public.connaissance_exiger('rediger');
  v := public.connaissance_lire_version(p_version);
  if v.statut <> 'DRAFT' then
    perform public.erreur_metier('INVALID_TRANSITION', 'Seul un brouillon se soumet.');
  end if;
  if not public.connaissance_controler(v.id) then
    -- les verdicts de CE passage (une transaction : la même heure)
    return jsonb_build_object('ok', false, 'statut', 'DRAFT', 'version', v.id, 'echecs',
      (select jsonb_agg(jsonb_build_object('controle', x.controle, 'detail', x.detail) order by x.id)
         from public.connaissances_validations x
        where x.version_id = v.id and x.verdict = 'echec' and x.survenu_le = now()));
  end if;
  v := public.connaissance_poser(v.id, jsonb_build_object(
         'statut', 'PENDING_VALIDATION', 'soumis_le', true, 'soumis_par', auth.uid())
         -- une proposition de l'IA : celui qui la soumet l'a relue (relecture enregistrée)
         || case when v.origine = 'ia_proposee' then jsonb_build_object('relu_par', auth.uid()) else '{}'::jsonb end);
  perform public.auditer('connaissance.soumission', 'connaissance', v.fiche, null,
                         jsonb_build_object('version', v.id, 'statut', v.statut));
  return jsonb_build_object('ok', true, 'statut', v.statut, 'version', v.id);
end;
$$;

-- Approuver : la classe de la fiche décide qui ; l'auteur n'approuve jamais ; une
-- fiche sensible ou un changement de règle métier demande la référence d'une décision
-- écrite. Les contrôles sont rejoués (le registre ou l'environnement ont pu changer).
-- La version précédente en vigueur de la même fiche et de la même langue est
-- dépréciée dès que la nouvelle est en vigueur.
create or replace function public.connaissance_approuver(p_version bigint, p_motif text default null,
                                                         p_reference_decision text default null)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v public.connaissances_versions;
  f public.connaissances;
  v_motif text;
  v_reference text := nullif(btrim(coalesce(p_reference_decision, '')), '');
  v_ancienne bigint;
begin
  v := public.connaissance_lire_version(p_version);
  select * into f from public.connaissances where id = v.fiche;
  if f.sensibilite = 'sensible' then
    perform public.connaissance_exiger('approuver_sensible');
  else
    perform public.connaissance_exiger('approuver');
  end if;
  if v.statut <> 'PENDING_VALIDATION' then
    perform public.erreur_metier('INVALID_TRANSITION', 'Seule une version soumise (PENDING_VALIDATION) s''approuve.');
  end if;
  v_motif := public.connaissance_motif(p_motif, f.sensibilite = 'sensible');
  if (f.sensibilite = 'sensible' or v.decision_requise) and v_reference is null then
    perform public.erreur_metier('DECISION_REQUIRED',
      'Référence d''une décision écrite du propriétaire obligatoire (fiche sensible ou règle métier).');
  end if;
  -- Décision du propriétaire du 26/12/2026 : le titulaire propriétaire peut approuver ce
  -- qu'il a lui-même rédigé ou soumis. Tout autre compte reste soumis à la relecture par
  -- une deuxième personne.
  if v.auteur = auth.uid() and not public.connaissance_proprietaire() then
    perform public.erreur_metier('SELF_APPROVAL', 'L''auteur d''une version ne l''approuve pas.');
  end if;
  if f.sensibilite in ('sensible', 'procedure') and v.soumis_par = auth.uid()
     and not public.connaissance_proprietaire() then
    perform public.erreur_metier('SELF_APPROVAL', 'Qui soumet une fiche de cette classe ne l''approuve pas.');
  end if;
  if not public.connaissance_controler(v.id) then
    perform public.erreur_metier('VALIDATION_FAILED', 'Les contrôles automatiques ne passent plus : renvoyez une nouvelle version.');
  end if;
  perform set_config('goship.motif', coalesce(v_motif, 'Approbation'), true);
  v := public.connaissance_poser(v.id, jsonb_build_object(
         'statut', 'VERIFIED', 'verifie_le', true, 'verifie_par', auth.uid(), 'motif', v_motif)
         || case when v_reference is not null then jsonb_build_object('reference_decision', v_reference)
                 else '{}'::jsonb end);
  if v.en_vigueur_le <= now() then
    for v_ancienne in select id from public.connaissances_versions
                       where fiche = v.fiche and langue = v.langue and statut = 'VERIFIED' and numero < v.numero loop
      perform public.connaissance_poser(v_ancienne, jsonb_build_object(
        'statut', 'DEPRECATED', 'depreciee_le', true, 'depreciee_par', auth.uid()));
    end loop;
  end if;
  perform public.auditer('connaissance.approbation', 'connaissance', v.fiche, null,
                         jsonb_build_object('version', v.id, 'langue', v.langue, 'numero', v.numero,
                                            'reference_decision', v.reference_decision));
  return jsonb_build_object('ok', true, 'statut', v.statut, 'version', v.id);
end;
$$;

-- Refuser une version soumise : motif obligatoire ; elle reste pour l'audit.
create or replace function public.connaissance_refuser(p_version bigint, p_motif text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v public.connaissances_versions;
  v_motif text;
begin
  v := public.connaissance_lire_version(p_version);
  if (select sensibilite from public.connaissances where id = v.fiche) = 'sensible' then
    perform public.connaissance_exiger('approuver_sensible');
  else
    perform public.connaissance_exiger('approuver');
  end if;
  if v.statut <> 'PENDING_VALIDATION' then
    perform public.erreur_metier('INVALID_TRANSITION', 'Seule une version soumise se refuse.');
  end if;
  v_motif := public.connaissance_motif(p_motif, true);
  perform set_config('goship.motif', v_motif, true);
  v := public.connaissance_poser(v.id, jsonb_build_object('statut', 'REJECTED', 'motif', v_motif));
  perform public.auditer('connaissance.refus', 'connaissance', v.fiche, null,
                         jsonb_build_object('version', v.id, 'statut', v.statut));
  return jsonb_build_object('ok', true, 'statut', v.statut, 'version', v.id);
end;
$$;

-- Déprécier une version vérifiée (retirer une fiche) : motif obligatoire.
create or replace function public.connaissance_deprecier(p_version bigint, p_motif text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v public.connaissances_versions;
  v_motif text;
begin
  v := public.connaissance_lire_version(p_version);
  if (select sensibilite from public.connaissances where id = v.fiche) = 'sensible' then
    perform public.connaissance_exiger('approuver_sensible');
  else
    perform public.connaissance_exiger('approuver');
  end if;
  if v.statut <> 'VERIFIED' then
    perform public.erreur_metier('INVALID_TRANSITION', 'Seule une version vérifiée se déprécie.');
  end if;
  v_motif := public.connaissance_motif(p_motif, true);
  perform set_config('goship.motif', v_motif, true);
  v := public.connaissance_poser(v.id, jsonb_build_object(
         'statut', 'DEPRECATED', 'depreciee_le', true, 'depreciee_par', auth.uid()));
  perform public.auditer('connaissance.depreciation', 'connaissance', v.fiche, null,
                         jsonb_build_object('version', v.id, 'statut', v.statut));
  return jsonb_build_object('ok', true, 'statut', v.statut, 'version', v.id);
end;
$$;

-- Revenir à une version antérieure (VERIFIED ou DEPRECATED) : une NOUVELLE version qui
-- reprend son contenu, soumise aussitôt ; elle suit la règle d'approbation de sa classe.
-- Rien n'est effacé ; la version courante sera dépréciée à l'approbation.
create or replace function public.connaissance_revenir(p_fiche text, p_langue text, p_numero integer, p_motif text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  a public.connaissances_versions;
  v public.connaissances_versions;
  v_motif text;
  r jsonb;
begin
  perform public.connaissance_exiger('rediger');
  v_motif := public.connaissance_motif(p_motif, true);
  select * into a from public.connaissances_versions
   where fiche = p_fiche and langue = p_langue and numero = p_numero and statut in ('VERIFIED', 'DEPRECATED');
  if a.id is null then
    perform public.erreur_metier('KNOWLEDGE_NOT_FOUND', 'Version antérieure vérifiée introuvable.');
  end if;
  insert into public.connaissances_versions (fiche, langue, numero, titre, contenu, en_vigueur_le, empreinte, origine,
                                             auteur, redige_par, source_id, decision_requise, version_source)
  values (a.fiche, a.langue, 1, a.titre, a.contenu, now(), repeat('0', 64), 'retour', auth.uid(),
          left('retour à la version ' || a.numero, 120), a.source_id, a.decision_requise, a.version_source)
  returning * into v;
  perform set_config('goship.motif', v_motif, true);
  perform public.auditer('connaissance.retour', 'connaissance', v.fiche, null,
                         jsonb_build_object('version', v.id, 'reprend', a.id, 'numero', v.numero));
  r := public.connaissance_soumettre(v.id);
  return r || jsonb_build_object('version', v.id, 'numero', v.numero, 'reprend', a.numero);
end;
$$;


-- -----------------------------------------------------------------------------
-- 9. L'import du rôle technique (atelier du dépôt → base)
--    Un lot : { "fiches": [ { "id", "categorie", "module", "audience",
--    "permission_requise", "sensibilite", "dependances": [...],
--    "versions": [ { "langue", "titre", "contenu", "en_vigueur_le", "source",
--    "decision_requise", "traduit_de" } ] } ] }.
--    Une version dont le texte n'a pas changé n'est pas recréée (rejouable). Une
--    nouvelle version est un brouillon ; si ses contrôles passent, elle est soumise
--    (PENDING_VALIDATION). JAMAIS VERIFIED : l'approbation est celle d'une personne.
-- -----------------------------------------------------------------------------
create or replace function public.connaissances_importer(p_lot jsonb)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  f jsonb;
  vj jsonb;
  v_fiche text;
  v public.connaissances_versions;
  v_derniere public.connaissances_versions;
  v_empreinte text;
  v_source_fr bigint;
  v_crees integer := 0;
  v_inchangees integer := 0;
  v_soumises integer := 0;
  v_brouillons integer := 0;
begin
  if p_lot is null or jsonb_typeof(p_lot) <> 'object' or jsonb_typeof(p_lot -> 'fiches') <> 'array'
     or exists (select 1 from jsonb_object_keys(p_lot) k where k not in ('fiches', 'depot')) then
    perform public.erreur_metier('INVALID_BATCH', 'Lot : { fiches: [...], depot: {...} }.');
  end if;
  if jsonb_array_length(p_lot -> 'fiches') > 500 then
    perform public.erreur_metier('INVALID_BATCH', '500 fiches au plus par lot.');
  end if;
  for f in select * from jsonb_array_elements(p_lot -> 'fiches') loop
    if jsonb_typeof(f) <> 'object' or jsonb_typeof(f -> 'versions') <> 'array' then
      perform public.erreur_metier('INVALID_BATCH', 'Chaque fiche porte ses versions.');
    end if;
    v_fiche := public.connaissance_identite(f - 'versions', null);
    -- Le français d'abord : une traduction désigne la version française la plus récente
    for vj in select e from jsonb_array_elements(f -> 'versions') e
               order by (e ->> 'langue' = 'fr') desc loop
      -- Les clés d'abord, même pour une version inchangée : un statut glissé dans le lot est refusé
      if jsonb_typeof(vj) <> 'object'
         or exists (select 1 from jsonb_object_keys(vj) k
                     where k not in ('langue', 'titre', 'contenu', 'en_vigueur_le', 'fin_le', 'source',
                                     'decision_requise', 'traduit_de')) then
        perform public.erreur_metier('INVALID_KNOWLEDGE',
          'Version : langue, titre, contenu, en_vigueur_le, fin_le, source, decision_requise.');
      end if;
      v_empreinte := encode(sha256(convert_to(btrim(coalesce(vj ->> 'titre', '')) || E'\n'
                                              || btrim(coalesce(vj ->> 'contenu', '')), 'UTF8')), 'hex');
      select * into v_derniere from public.connaissances_versions
       where fiche = v_fiche and langue = vj ->> 'langue' and statut <> 'REJECTED'
       order by numero desc limit 1;
      if v_derniere.id is not null and v_derniere.empreinte = v_empreinte then
        v_inchangees := v_inchangees + 1;
        continue;
      end if;
      v_source_fr := null;
      if coalesce(vj ->> 'langue', 'fr') <> 'fr' then
        select id into v_source_fr from public.connaissances_versions
         where fiche = v_fiche and langue = 'fr' and statut <> 'REJECTED' order by numero desc limit 1;
      end if;
      v := public.connaissance_version_creer(v_fiche,
             (vj - 'traduit_de') || case when v_source_fr is not null
                                         then jsonb_build_object('version_source', v_source_fr) else '{}'::jsonb end,
             'import_depot', null, 'import du dépôt');
      v_crees := v_crees + 1;
      if public.connaissance_controler(v.id) then
        perform public.connaissance_poser(v.id, jsonb_build_object('statut', 'PENDING_VALIDATION', 'soumis_le', true));
        v_soumises := v_soumises + 1;
      else
        v_brouillons := v_brouillons + 1;
      end if;
    end loop;
  end loop;
  perform set_config('goship.motif', 'Import du dépôt', true);
  perform public.auditer('connaissance.import', 'connaissance', 'lot', null,
                         jsonb_build_object('creees', v_crees, 'inchangees', v_inchangees,
                                            'soumises', v_soumises, 'brouillons', v_brouillons,
                                            'depot', p_lot -> 'depot'));
  return jsonb_build_object('creees', v_crees, 'inchangees', v_inchangees,
                            'soumises', v_soumises, 'brouillons', v_brouillons);
end;
$$;


-- -----------------------------------------------------------------------------
-- 9 bis. Les fiches mises à jour avec le site (demande du propriétaire du 27/12/2026,
--     « préparer puis approuver ») : le lot du dépôt est publié avec le site
--     (assets/js/connaissances-lot.js, connaissances.py publier). L'onglet « Fiches de
--     l'assistant » le compare à la base, puis l'administration l'importe. Ce qui change
--     arrive EN ATTENTE, exactement comme par le rôle technique : jamais VERIFIED, l'approbation
--     reste celle d'une personne (fiche sensible : le titulaire propriétaire), et l'approbation
--     d'une nouvelle version retire d'office l'ancienne (connaissance_approuver).
-- -----------------------------------------------------------------------------

-- L'empreinte d'une version telle que l'import la calcule (titre et texte seulement)
create or replace function public.connaissance_empreinte_lot(p_version jsonb)
returns text
language sql
immutable
set search_path = ''
as $$
  select encode(sha256(convert_to(btrim(coalesce(p_version ->> 'titre', '')) || E'\n'
                                  || btrim(coalesce(p_version ->> 'contenu', '')), 'UTF8')), 'hex')
$$;

-- Ce que l'import ferait, sans rien écrire : une ligne par fiche et par langue du lot.
-- etat : « nouvelle » (aucune version ici), « modifiee » (le texte diffère de la dernière
-- version non refusée, importée du dépôt), « modifiee_ici » (elle diffère d'une version rédigée
-- à l'écran), « identique ». La lecture ne rend pas le texte (la fiche le rend).
create or replace function public.connaissances_ecarts_lot(p_lot jsonb)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  f jsonb;
  vj jsonb;
  v_derniere public.connaissances_versions;
  v_servie public.connaissances_versions;
  v_lignes jsonb := '[]'::jsonb;
  v_etat text;
begin
  perform public.connaissance_exiger('voir');
  if p_lot is null or jsonb_typeof(p_lot) <> 'object' or jsonb_typeof(p_lot -> 'fiches') <> 'array' then
    perform public.erreur_metier('INVALID_BATCH', 'Lot : { fiches: [...], depot: {...} }.');
  end if;
  if jsonb_array_length(p_lot -> 'fiches') > 500 then
    perform public.erreur_metier('INVALID_BATCH', '500 fiches au plus par lot.');
  end if;
  for f in select * from jsonb_array_elements(p_lot -> 'fiches') loop
    if jsonb_typeof(f) <> 'object' or jsonb_typeof(f -> 'versions') <> 'array' then
      perform public.erreur_metier('INVALID_BATCH', 'Chaque fiche porte ses versions.');
    end if;
    for vj in select * from jsonb_array_elements(f -> 'versions') loop
      v_derniere := null;
      v_servie := null;
      select * into v_derniere from public.connaissances_versions
       where fiche = f ->> 'id' and langue = vj ->> 'langue' and statut <> 'REJECTED'
       order by numero desc limit 1;
      select * into v_servie from public.connaissances_versions
       where fiche = f ->> 'id' and langue = vj ->> 'langue' and statut = 'VERIFIED'
       order by numero desc limit 1;
      -- « modifiee_ici » : la dernière version a été rédigée à l'écran (« Modifier ») et non importée ;
      -- importer remplacerait ce texte par celui du dépôt. L'onglet ne la coche pas d'office.
      v_etat := case when v_derniere.id is null then 'nouvelle'
                     when v_derniere.empreinte = public.connaissance_empreinte_lot(vj) then 'identique'
                     when v_derniere.origine <> 'import_depot' then 'modifiee_ici'
                     else 'modifiee' end;
      v_lignes := v_lignes || jsonb_build_object(
        'fiche', f ->> 'id', 'langue', vj ->> 'langue', 'titre', left(vj ->> 'titre', 200),
        'audience', f ->> 'audience', 'sensibilite', f ->> 'sensibilite',
        'decision_requise', coalesce((vj ->> 'decision_requise')::boolean, false),
        'etat', v_etat,
        'derniere', case when v_derniere.id is null then null
                         else jsonb_build_object('version', v_derniere.id, 'numero', v_derniere.numero,
                                                 'statut', v_derniere.statut, 'origine', v_derniere.origine) end,
        'servie', case when v_servie.id is null then null
                       else jsonb_build_object('version', v_servie.id, 'numero', v_servie.numero) end);
    end loop;
  end loop;
  return jsonb_build_object('lignes', v_lignes,
    'a_importer', (select count(*) from jsonb_array_elements(v_lignes) l where l ->> 'etat' <> 'identique'),
    'lu_le', now());
end;
$$;

-- Importer le lot publié : l'administration (porte « rediger »), motif obligatoire. Le même
-- import que celui du rôle technique (connaissances_importer : une version inchangée n'est pas
-- recréée, une nouvelle passe les contrôles puis attend), journalisé au nom de la personne.
create or replace function public.connaissances_importer_equipe(p_lot jsonb, p_motif text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_motif text;
  r jsonb;
begin
  perform public.connaissance_exiger('rediger');
  v_motif := public.connaissance_motif(p_motif, true);
  r := public.connaissances_importer(p_lot);
  perform set_config('goship.motif', v_motif, true);
  perform public.auditer('connaissance.import_equipe', 'connaissance', 'lot', null,
                         r || jsonb_build_object('depot', p_lot -> 'depot'));
  return r;
end;
$$;


-- -----------------------------------------------------------------------------
-- 10. Lectures de l'équipe (porte provisoire « voir »)
-- -----------------------------------------------------------------------------

-- Ce qui attend une personne : les versions soumises, et les brouillons dont un
-- contrôle échoue. Le contenu n'est pas rendu ici (la fiche le rend).
create or replace function public.connaissances_a_revoir()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.connaissance_exiger('voir');
  return jsonb_build_object(
    'versions', coalesce((
      select jsonb_agg(jsonb_build_object(
               'version', v.id, 'fiche', v.fiche, 'langue', v.langue, 'numero', v.numero, 'titre', v.titre,
               'statut', v.statut, 'sensibilite', c.sensibilite, 'audience', c.audience, 'origine', v.origine,
               'decision_requise', v.decision_requise, 'soumis_le', v.soumis_le, 'cree_le', v.cree_le,
               'echecs', (select coalesce(jsonb_agg(distinct x.controle), '[]'::jsonb)
                            from public.connaissances_validations x
                           where x.version_id = v.id and x.verdict = 'echec'
                             and x.survenu_le = (select max(y.survenu_le) from public.connaissances_validations y
                                                  where y.version_id = v.id)))
             order by (c.sensibilite = 'sensible') desc, v.soumis_le nulls last, v.id)
        from public.connaissances_versions v join public.connaissances c on c.id = v.fiche
       where v.statut in ('PENDING_VALIDATION', 'DRAFT')), '[]'::jsonb),
    'lu_le', now());
end;
$$;

-- Une fiche entière : identité, dépendances (présentes ici ou non), versions avec
-- leur contenu, leurs verdicts et leur historique d'approbation.
create or replace function public.connaissance_fiche(p_fiche text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  c public.connaissances;
begin
  perform public.connaissance_exiger('voir');
  select * into c from public.connaissances where id = p_fiche;
  if c.id is null then
    perform public.erreur_metier('KNOWLEDGE_NOT_FOUND', 'Fiche introuvable.');
  end if;
  return jsonb_build_object(
    'fiche', to_jsonb(c),
    'servable_ici', public.connaissance_servable(c.id),
    'dependances', coalesce((select jsonb_agg(jsonb_build_object(
        'genre', d.genre, 'reference', d.reference, 'obligatoire', d.obligatoire,
        'presente_ici', public.connaissance_dependance_presente(d.genre, d.reference, d.presente)) order by d.id)
      from public.connaissances_dependances d where d.fiche = c.id), '[]'::jsonb),
    'versions', coalesce((select jsonb_agg((to_jsonb(v) - 'recherche') || jsonb_build_object(
        'source', (select jsonb_build_object('type', s.type, 'reference', s.reference, 'rang', s.rang)
                     from public.connaissances_sources s where s.id = v.source_id),
        'validations', (select coalesce(jsonb_agg(jsonb_build_object('controle', x.controle, 'verdict', x.verdict,
                                                                     'detail', x.detail, 'le', x.survenu_le)
                                                  order by x.id), '[]'::jsonb)
                          from public.connaissances_validations x where x.version_id = v.id))
      order by v.langue, v.numero desc)
      from public.connaissances_versions v where v.fiche = c.id), '[]'::jsonb),
    'lu_le', now());
end;
$$;

-- La santé de la base : combien par statut, fiches suspendues ici, traductions manquantes.
create or replace function public.connaissances_sante()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.connaissance_exiger('voir');
  return jsonb_build_object(
    'par_statut', coalesce((select jsonb_object_agg(statut, n)
                              from (select statut, count(*) as n from public.connaissances_versions group by statut) s),
                           '{}'::jsonb),
    'fiches', (select count(*) from public.connaissances),
    'suspendues_ici', coalesce((select jsonb_agg(c.id order by c.id) from public.connaissances c
                                 where exists (select 1 from public.connaissances_versions v
                                                where v.fiche = c.id and v.statut = 'VERIFIED')
                                   and not public.connaissance_servable(c.id)), '[]'::jsonb),
    'sans_traduction', coalesce((select jsonb_agg(jsonb_build_object('fiche', x.fiche, 'manque', x.manque)
                                                  order by x.fiche)
                                  from (select v.fiche, array(select l from unnest(array['en', 'es', 'ht']) l
                                                               where not exists (
                                                                 select 1 from public.connaissances_versions w
                                                                  where w.fiche = v.fiche and w.langue = l
                                                                    and w.statut = 'VERIFIED')) as manque
                                          from public.connaissances_versions v
                                         where v.langue = 'fr' and v.statut = 'VERIFIED'
                                         group by v.fiche) x
                                 where cardinality(x.manque) > 0), '[]'::jsonb),
    'lu_le', now());
end;
$$;


-- -----------------------------------------------------------------------------
-- 10 bis. Le lexique de recherche. Tant qu'une fiche n'a pas de traduction relue (décision K7),
--     une question en anglais ou en espagnol ne partage presque aucun mot avec elle. Ce lexique
--     sert SEULEMENT À TROUVER la fiche : il ne sort jamais, ne traduit aucune fiche et n'ouvre
--     aucun droit ; le texte servi reste la version VERIFIED, son repli signalé.
--     « annonc* » = tout mot qui commence ainsi ; sans étoile, le mot exact. Mots normalisés
--     (minuscules, sans accents). Les mots trop généraux (« avant », « comment ») n'y sont pas.
--     Équivalents LITTÉRAUX seulement : « cost » cherche « cout », pas « tarif » — sinon une question
--     sur le prix d'une assurance ramène la fiche qui cite la page des tarifs.
-- -----------------------------------------------------------------------------
create or replace function public.connaissance_mots_francais(p_langue text, p_mot text)
returns text[]
language sql
immutable
set search_path = ''
as $$
  -- L'entrée la plus précise d'abord ; null : aucun équivalent, le mot est cherché tel quel
  select string_to_array(l.francais, ' ')
    from (values
      ('en', 'announc*', 'annonc'), ('en', 'declar*', 'annonc'), ('en', 'notif*', 'annonc'),
      ('en', 'purchas*', 'achat achet'), ('en', 'buy', 'achat achet'), ('en', 'buying', 'achat achet'),
      ('en', 'bought', 'achat achet'), ('en', 'order*', 'commande achat'), ('en', 'arriv*', 'arriv'),
      ('en', 'package*', 'colis'), ('en', 'parcel*', 'colis'), ('en', 'shipment*', 'colis envoi'),
      ('en', 'carrier*', 'transporteur'), ('en', 'courier*', 'transporteur'),
      ('en', 'shipping', 'transport'), ('en', 'deliver*', 'livr'), ('en', 'track*', 'suivi'),
      ('en', 'number*', 'numero'), ('en', 'profile*', 'profil'), ('en', 'complet*', 'complet'),
      ('en', 'address*', 'adresse'), ('en', 'warehouse*', 'entrepot'), ('en', 'account*', 'compte'),
      ('en', 'store', 'magasin boutique'), ('en', 'stores', 'magasin boutique'),
      ('en', 'shop', 'magasin boutique'), ('en', 'shops', 'magasin boutique'), ('en', 'seller*', 'vendeur'),
      ('en', 'vendor*', 'vendeur'), ('en', 'price*', 'prix'), ('en', 'cost', 'cout'),
      ('en', 'costs', 'cout'), ('en', 'rate', 'tarif'),
      ('en', 'rates', 'tarif'), ('en', 'fee', 'frais'), ('en', 'fees', 'frais'),
      ('en', 'invoice*', 'facture'), ('en', 'pound', 'livre'), ('en', 'pounds', 'livre'),
      ('en', 'weigh*', 'poids'), ('en', 'status*', 'statut etape'), ('en', 'step', 'etape'),
      ('en', 'steps', 'etape'), ('en', 'waiting', 'attente'), ('en', 'pending', 'attente'),
      ('en', 'delet*', 'supprim'), ('en', 'remov*', 'supprim'), ('en', 'edit*', 'modif'),
      ('en', 'chang*', 'modif chang'), ('en', 'receiv*', 'recu recep'), ('en', 'label*', 'etiquette'),
      ('en', 'barcode*', 'code'), ('en', 'pictur*', 'photo'), ('en', 'free', 'gratuit'),
      ('en', 'plane', 'avion'), ('en', 'boat', 'bateau'), ('en', 'fail*', 'echou'),
      ('en', 'return*', 'retourn'), ('en', 'lost', 'perdu'), ('en', 'insur*', 'assur'),
      ('es', 'anunci*', 'annonc'), ('es', 'declar*', 'annonc'), ('es', 'avis*', 'annonc'),
      ('es', 'prealert*', 'alerte'), ('es', 'compra*', 'achat achet'), ('es', 'compre', 'achat achet'), ('es', 'pedido*', 'commande achat'),
      ('es', 'orden', 'commande achat'), ('es', 'lleg*', 'arriv'), ('es', 'paquete*', 'colis'),
      ('es', 'envio*', 'colis envoi'), ('es', 'transportista*', 'transporteur'),
      ('es', 'transporte', 'transport'), ('es', 'entreg*', 'livr'), ('es', 'rastre*', 'suivi'),
      ('es', 'seguimiento*', 'suivi'), ('es', 'numero*', 'numero'), ('es', 'perfil*', 'profil'),
      ('es', 'complet*', 'complet'), ('es', 'direccion*', 'adresse'), ('es', 'almacen*', 'entrepot'),
      ('es', 'deposito*', 'entrepot'), ('es', 'cuenta*', 'compte'), ('es', 'tienda*', 'magasin boutique'),
      ('es', 'vendedor*', 'vendeur'), ('es', 'precio*', 'prix'),
      ('es', 'cuesta*', 'cout'), ('es', 'costo*', 'cout'),
      ('es', 'tarifa*', 'tarif'), ('es', 'cargo', 'frais'), ('es', 'cargos', 'frais'),
      ('es', 'factura*', 'facture'), ('es', 'libra', 'livre'), ('es', 'libras', 'livre'),
      ('es', 'peso', 'poids'), ('es', 'estado', 'statut etape'), ('es', 'etapa*', 'etape'),
      ('es', 'espera*', 'attente'), ('es', 'pendiente*', 'attente'), ('es', 'elimin*', 'supprim'),
      ('es', 'borrar', 'supprim'), ('es', 'modific*', 'modif'), ('es', 'cambi*', 'modif chang'),
      ('es', 'recib*', 'recu recep'), ('es', 'etiqueta*', 'etiquette'), ('es', 'codigo*', 'code'),
      ('es', 'escane*', 'scan'), ('es', 'foto*', 'photo'), ('es', 'gratis', 'gratuit'),
      ('es', 'barco*', 'bateau'), ('es', 'fallid*', 'echou'), ('es', 'devuel*', 'retourn'),
      ('es', 'perdid*', 'perdu'), ('es', 'seguro*', 'assur')
    ) l(langue, mot, francais)
   where l.langue = p_langue
     and case when right(l.mot, 1) = '*' then starts_with(p_mot, left(l.mot, -1)) else p_mot = l.mot end
   order by length(l.mot) desc, l.mot
   limit 1
$$;


-- -----------------------------------------------------------------------------
-- 11. La recherche de l'assistant — MÊME SIGNATURE que la Phase 1 (goship-ai-noyau.sql
--     §5.4), même rôle, aucun droit de plus. Dans la base et dans cet ordre :
--     lecture seule, contexte vérifié, audiences du contexte, permission d'une fiche
--     interne (double authentification comprise), VERIFIED en vigueur seulement,
--     dépendances présentes ici, langue (repli sur le français, signalé), plein texte
--     avec bonus au module courant, faits vivants résolus par une lecture en direct.
-- -----------------------------------------------------------------------------
create or replace function public.assistant_rechercher_connaissances(p_contexte text, p_question text,
                                                                     p_langue text default null,
                                                                     p_module text default null,
                                                                     p_limite integer default 5)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_audiences text[];
  v_langue text := coalesce(p_langue, 'fr');
  v_requete tsquery;
  v_mots text;
  v_termes text[];
  v_lecture jsonb;
  v_fiches jsonb := '[]'::jsonb;
  v_servables integer;
  r record;
  v_resolu jsonb;
begin
  perform public.assistant_lecture_seule();
  perform public.assistant_exiger(p_contexte);
  if btrim(coalesce(p_question, '')) = '' or length(p_question) > 2000 then
    perform public.erreur_metier('INVALID_QUERY', 'Question vide ou trop longue.');
  end if;
  if p_langue is not null and p_langue not in ('fr', 'en', 'es', 'ht') then
    perform public.erreur_metier('INVALID_LANGUAGE', 'Langue inconnue : fr, en, es ou ht.');
  end if;
  if p_module is not null and p_module !~ '^[a-z][a-z0-9_-]{0,39}$' then
    perform public.erreur_metier('INVALID_MODULE', 'Module inconnu.');
  end if;
  if p_limite is null or p_limite not between 1 and 10 then
    perform public.erreur_metier('INVALID_LIMIT', 'Entre 1 et 10 fiches.');
  end if;
  -- Le contexte décide des audiences ; le filtre est ICI, jamais dans l'Edge ni le modèle
  -- Phase 5 : un visiteur non connecté ne lit que les fiches PUBLIQUES
  v_audiences := case p_contexte when 'visiteur' then array['public']
                                 when 'client' then array['public', 'client']
                                 else array['public', 'client', 'interne'] end;

  -- Les mots de la question (lettres et chiffres seulement : la requête ne peut rien
  -- injecter), sans les mots vides des quatre langues, en préfixe.
  -- Un terme = un mot de la question et, en anglais ou en espagnol, ses équivalents français
  -- (§10 bis). Deux mots de même sens (« package », « parcel ») ne font qu'un terme : ils ne
  -- comptent pas pour deux mots couverts. En français et en créole : un mot, un terme.
  with mots as (
    select m from regexp_split_to_table(public.connaissance_normaliser(left(p_question, 2000)), '[^a-z0-9]+') m
           where length(m) >= 3
             and m not in ('les', 'des', 'une', 'est', 'que', 'qui', 'quoi', 'pour', 'dans', 'avec', 'sur', 'par',
                           'pas', 'plus', 'mon', 'mes', 'vos', 'votre', 'notre', 'nos', 'comment', 'quand', 'quel',
                           'quelle', 'quels', 'quelles', 'faire', 'peut', 'peux', 'puis', 'est', 'sont', 'ces', 'cette',
                           'the', 'and', 'how', 'what', 'where', 'when', 'can', 'does', 'for', 'with', 'you', 'your',
                           'are', 'los', 'las', 'una', 'uno', 'como', 'para', 'con', 'que', 'por', 'del', 'cual',
                           'donde', 'cuando', 'kijan', 'mwen', 'yon', 'pou', 'nan', 'sou', 'kote', 'kisa', 'eske',
                           'ki', 'ak', 'gen', 'konn', 'kapab', 'fe')
           limit 30
  ), termes as (
    select string_agg(distinct x.mot || ':*', ' | ') as terme
      from mots
      cross join lateral (select public.connaissance_mots_francais(v_langue, mots.m) as fr) e
      cross join lateral unnest(array[mots.m] || coalesce(e.fr, '{}')) x(mot)
     group by coalesce(array_to_string(e.fr, ' '), '=' || mots.m)
  )
  select string_agg(terme, ' | '), array_agg(terme) into v_mots, v_termes from termes;

  -- Ce qui peut être servi ICI, à CETTE session, dans la langue (ou en français).
  -- Une seule requête : la transaction est en lecture seule (pas de table temporaire).
  select count(*) into v_servables
    from public.connaissances_versions v join public.connaissances c on c.id = v.fiche
   where v.statut = 'VERIFIED' and v.en_vigueur_le <= now() and (v.fin_le is null or v.fin_le > now())
     and c.audience = any (v_audiences)
     and (c.audience <> 'interne' or public.peut(c.permission_requise))
     and v.langue in (v_langue, 'fr') and public.connaissance_servable(c.id);

  if v_mots is not null and v_servables > 0 then
    v_requete := to_tsquery('simple', v_mots);
    for r in
      with candidates as (
        select v.*, c.categorie, c.audience, c.module,
               row_number() over (partition by v.fiche, v.langue order by v.numero desc) as rang_version
          from public.connaissances_versions v
          join public.connaissances c on c.id = v.fiche
         where v.statut = 'VERIFIED'
           and v.en_vigueur_le <= now() and (v.fin_le is null or v.fin_le > now())
           and c.audience = any (v_audiences)
           and (c.audience <> 'interne' or public.peut(c.permission_requise))
           and v.langue in (v_langue, 'fr')
      ), choisies as (
        select distinct on (d.fiche) d.*, d.langue <> v_langue as repli
          from candidates d
         where d.rang_version = 1 and public.connaissance_servable(d.fiche)
         order by d.fiche, (d.langue = v_langue) desc
      )
      select ch.fiche, ch.titre, ch.contenu, ch.langue, ch.repli, ch.numero, ch.verifie_le, ch.en_vigueur_le,
             ch.categorie, ch.audience, s.type as source_type, s.reference as source_reference, s.rang as source_rang,
             ts_rank(ch.recherche, v_requete) + couverture.mots::real / cardinality(v_termes)
               + case when p_module is not null and ch.module = p_module then 0.5 else 0 end as score
        from choisies ch join public.connaissances_sources s on s.id = ch.source_id
        -- combien de mots utiles de la question la fiche couvre : deux au moins dès que la question
        -- en a trois (mesure du jeu de questions de référence : un seul mot commun, « transport »,
        -- ramenait des fiches sans rapport ; la moitié écartait les questions qui mêlent deux sujets)
        cross join lateral (select count(*) as mots from unnest(v_termes) t
                             where ch.recherche @@ to_tsquery('simple', t)) couverture
       where ch.recherche @@ v_requete
         and couverture.mots >= case when cardinality(v_termes) <= 2 then 1 else 2 end
       order by score desc, ch.fiche
       limit p_limite
    loop
      if v_lecture is null and r.contenu ~ '\{\{' then
        v_lecture := public.tarifs();
      end if;
      v_resolu := public.connaissance_resoudre(r.contenu, p_contexte, coalesce(v_lecture, '{}'::jsonb));
      v_fiches := v_fiches || jsonb_build_object(
        'id', r.fiche, 'titre', r.titre, 'extrait', left(v_resolu ->> 'texte', 4000),
        'source', jsonb_build_object('type', r.source_type, 'reference', r.source_reference, 'rang', r.source_rang),
        'categorie', r.categorie, 'audience', r.audience, 'langue', r.langue, 'langue_de_repli', r.repli,
        'version', r.numero, 'statut', 'VERIFIED', 'verifie_le', r.verifie_le, 'en_vigueur_le', r.en_vigueur_le,
        'faits', v_resolu -> 'faits');
    end loop;
  end if;

  return jsonb_build_object(
    'fiches', v_fiches,
    'etat', case when v_servables = 0 then 'base_vide'
                 when jsonb_array_length(v_fiches) = 0 then 'aucune_fiche' else 'ok' end,
    'audience', to_jsonb(v_audiences),
    'source', 'assistant_rechercher_connaissances (fiches VERIFIED de la base de connaissances)',
    'lu_le', now());
end;
$$;


-- -----------------------------------------------------------------------------
-- 12. Les droits
-- -----------------------------------------------------------------------------
do $droits$
declare
  f text;
begin
  -- Tout à personne d'abord (les privilèges par défaut de Supabase ouvrent toute
  -- fonction créée par « postgres » aux rôles d'API, service_role compris)
  foreach f in array array[
    'connaissance_normaliser(text)', 'connaissance_mots_francais(text, text)',
    'connaissance_immuable()', 'connaissance_version_nouvelle()',
    'connaissance_version_transition()', 'connaissance_proprietaire()', 'connaissance_droit(text)', 'connaissance_exiger(text)',
    'connaissance_motif(text, boolean)', 'connaissance_source(jsonb)', 'connaissance_identite(jsonb, uuid)',
    'connaissance_version_creer(text, jsonb, text, uuid, text)', 'connaissance_poser(bigint, jsonb)',
    'connaissance_lire_version(bigint)', 'connaissance_controler(bigint)',
    'connaissance_dependance_presente(text, text, boolean)', 'connaissance_servable(text)',
    'connaissance_resoudre(text, text, jsonb)',
    'connaissance_rediger(jsonb, jsonb)', 'connaissance_soumettre(bigint)',
    'connaissance_approuver(bigint, text, text)', 'connaissance_refuser(bigint, text)',
    'connaissance_deprecier(bigint, text)', 'connaissance_revenir(text, text, integer, text)',
    'connaissances_importer(jsonb)', 'connaissances_a_revoir()', 'connaissance_fiche(text)',
    'connaissances_sante()', 'connaissance_empreinte_lot(jsonb)', 'connaissances_ecarts_lot(jsonb)',
    'connaissances_importer_equipe(jsonb, text)'] loop
    execute format('revoke all on function public.%s from public, anon, authenticated, service_role, '
                   'goship_assistant, goship_connaissances_import', f);
  end loop;
  -- L'équipe : la porte est dans chaque fonction (connaissance_droit)
  foreach f in array array[
    'connaissance_rediger(jsonb, jsonb)', 'connaissance_soumettre(bigint)',
    'connaissance_approuver(bigint, text, text)', 'connaissance_refuser(bigint, text)',
    'connaissance_deprecier(bigint, text)', 'connaissance_revenir(text, text, integer, text)',
    'connaissances_a_revoir()', 'connaissance_fiche(text)', 'connaissances_sante()',
    'connaissances_ecarts_lot(jsonb)', 'connaissances_importer_equipe(jsonb, text)'] loop
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end
$droits$;
-- Le rôle technique : sa seule fonction
grant execute on function public.connaissances_importer(jsonb) to goship_connaissances_import;
-- La recherche : redéfinie, donc ses droits sont rejoués à l'identique (goship_assistant seulement)
revoke execute on function public.assistant_rechercher_connaissances(text, text, text, text, integer)
  from public, anon, authenticated, service_role, goship_connaissances_import;
grant execute on function public.assistant_rechercher_connaissances(text, text, text, text, integer) to goship_assistant;


-- -----------------------------------------------------------------------------
-- 13. Contrôle — attendu : 6|6|0|0|1|0|5|5
--     tables | rls | regles | droits_api_sur_tables | fonctions_du_role_import |
--     tables_de_l_assistant | catalogue_de_l_assistant | fonctions_de_plus_qu_un_visiteur
-- -----------------------------------------------------------------------------
select (select count(*) from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r'
           and relname in ('connaissances', 'connaissances_versions', 'connaissances_sources',
                           'connaissances_dependances', 'connaissances_faits', 'connaissances_validations')) as tables,
       (select count(*) from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r'
           and relname like 'connaissances%' and relrowsecurity) as rls,
       (select count(*) from pg_policies where schemaname = 'public' and tablename like 'connaissances%') as regles,
       (select count(*) from pg_class c cross join (values ('anon'), ('authenticated'), ('service_role'),
                                                           ('goship_assistant'), ('goship_connaissances_import')) r(role)
         where c.relnamespace = 'public'::regnamespace and c.relname like 'connaissances%'
           and ((c.relkind = 'r' and has_table_privilege(r.role, c.oid, 'select, insert, update, delete, truncate'))
                or (c.relkind = 'S' and has_sequence_privilege(r.role, c.oid, 'usage, select, update'))))
         as droits_api_sur_tables,
       (select count(*) from pg_proc p where p.pronamespace = 'public'::regnamespace
           and has_function_privilege('goship_connaissances_import', p.oid, 'execute')
           and not has_function_privilege('anon', p.oid, 'execute')) as fonctions_du_role_import,
       (select count(*) from pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'v', 'm', 'p', 'f', 'S')
           and (has_table_privilege('goship_assistant', c.oid, 'select, insert, update, delete, truncate')
                or (c.relkind = 'S' and has_sequence_privilege('goship_assistant', c.oid, 'usage, select, update'))))
         as tables_de_l_assistant,
       (select count(*) from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname like 'assistant\_%'
           and has_function_privilege('goship_assistant', p.oid, 'execute')
           and not has_function_privilege('anon', p.oid, 'execute')) as catalogue_de_l_assistant,
       (select count(*) from pg_proc p where p.pronamespace = 'public'::regnamespace and p.prokind = 'f'
           and has_function_privilege('goship_assistant', p.oid, 'execute')
           and not has_function_privilege('anon', p.oid, 'execute')) as fonctions_de_plus_qu_un_visiteur;
