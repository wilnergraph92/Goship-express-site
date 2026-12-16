-- =============================================================================
-- GoShip AI — Phase 4 : la formation des employés (15/12/2026)
--
-- ⚠ CANDIDAT DE DÉVELOPPEMENT. Autorisation du propriétaire du 15/12/2026 :
-- Phase 4 « Base jetable et mode démo » ; installation sur le projet d'essai E
-- autorisée le 16/12/2026 (« installer la Phase 4 et la Phase 5 sur le projet
-- d'essai E ») et faite ce jour-là (docs/goship-ai/GOSHIP-AI-ESSAIS-PROJET-ESSAI.md,
-- sections 25 et suivantes). Ce fichier n'est PAS dans outils/migrations.txt et
-- ne s'exécute ni en préproduction ni en production. Le banc
-- outils/essais-services/essai-goship-ai-formation.py l'installe sur une base
-- PostgreSQL jetable, après toute la chaîne. Conception :
-- docs/goship-ai/GOSHIP-AI-EMPLOYEE-TRAINING.md.
--
-- Ce que le fichier ajoute, sans rien retirer de l'existant :
--   - trois tables fermées, SÉPARÉES des données opérationnelles (aucune clé vers
--     un colis, une facture, un paiement ; aucun déclencheur sur une table
--     opérationnelle) : les modules de formation (versions immuables), la
--     progression de chaque compte, ses tentatives aux questionnaires (immuables) ;
--   - les fonctions de l'équipe, appelées par le tableau de bord avec le rôle du
--     compte : catalogue, module (sans les bonnes réponses), étape faite,
--     questionnaire corrigé par la base ; le suivi de l'équipe (users.view) ;
--   - les fonctions de l'administration (settings.manage) : importer un lot du
--     dépôt (toujours BROUILLON), relire, approuver (VERIFIE), retirer.
--
-- Ce que le fichier NE fait PAS : l'assistant (rôle goship_assistant) n'y reçoit
-- AUCUN droit — il n'écrit ni ne lit la formation ; aucune permission nouvelle
-- (permissions_du_role n'est pas touchée) ; aucun texte n'est servi s'il n'est
-- pas VERIFIE.
--
-- Rejouable : create … if not exists, create or replace, aucune suppression de
-- donnée. Passe sous un compte CREATEROLE non super-utilisateur (comme
-- « postgres » dans le SQL Editor de Supabase).
--
-- Contenu :
--    1. garde
--    2. les tables (fermées)
--    3. immuabilité et machine à états
--    4. aides internes (ouvertes à personne)
--    5. lectures et gestes de l'équipe
--    6. le suivi de l'équipe (users.view)
--    7. l'administration du contenu (settings.manage)
--    8. les droits
--    9. contrôle
-- =============================================================================


-- -----------------------------------------------------------------------------
-- 1. Garde : la chaîne (permissions, journal d'audit, jours de Santo Domingo)
-- -----------------------------------------------------------------------------
do $garde$
begin
  if to_regprocedure('public.peut(text, uuid)') is null
     or to_regprocedure('public.permissions_du_role(text)') is null
     or to_regprocedure('public.erreur_metier(text, text)') is null
     or to_regprocedure('public.auditer(text, text, text, jsonb, jsonb)') is null
     or to_regprocedure('public.aujourdhui()') is null
     or to_regclass('public.clients') is null then
    raise exception 'Base incomplète : exécutez d''abord toute la chaîne (outils/migrations.txt), puis ce fichier.';
  end if;
end;
$garde$;


-- -----------------------------------------------------------------------------
-- 2. Les tables (fermées : RLS sans règle, aucun droit d'API, service_role compris)
-- -----------------------------------------------------------------------------

-- 2.1 Un module de formation, dans une langue, à une version. Le contenu ne change
-- jamais : on importe une nouvelle version. contenu = { lecons: [{titre, texte}],
-- etapes: [{texte, pourquoi}], scenario: {titre, texte} | null,
-- questions: [{id, question, choix: [...], bonne, explication}] }.
create table if not exists public.formation_modules (
  id bigint generated always as identity primary key,
  code text not null check (code ~ '^[a-z][a-z0-9_]{1,30}(\.[a-z][a-z0-9_]{1,30}){1,3}$'),
  langue text not null default 'fr' check (langue in ('fr', 'en', 'es', 'ht')),
  numero integer not null,
  onglet text not null check (onglet ~ '^[a-z][a-z0-9_-]{0,39}$'),
  permission text not null,
  titre text not null check (length(titre) between 3 and 120),
  resume text not null check (length(resume) between 10 and 400),
  contenu jsonb not null,
  seuil integer not null default 80 check (seuil between 50 and 100),
  source text not null check (length(source) between 3 and 200),
  empreinte text not null,
  statut text not null default 'BROUILLON' check (statut in ('BROUILLON', 'VERIFIE', 'RETIRE')),
  importe_le timestamptz not null default now(),
  importe_par uuid,
  verifie_le timestamptz,
  verifie_par uuid,
  motif text,
  retire_le timestamptz,
  retire_par uuid,
  unique (code, langue, numero)
);
create index if not exists formation_modules_service_idx on public.formation_modules (statut, langue, code);

-- 2.2 Où en est un compte dans un module (la version qu'il a suivie). Supprimée
-- avec le compte (clients suit auth.users en cascade) ; aucun lien opérationnel.
create table if not exists public.formation_progression (
  compte uuid not null references public.clients (id) on delete cascade,
  module bigint not null references public.formation_modules (id),
  etapes_faites integer[] not null default '{}',
  ouvert_le timestamptz not null default now(),
  maj_le timestamptz not null default now(),
  primary key (compte, module)
);

-- 2.3 Une tentative au questionnaire : ce qui a été répondu, la note donnée par la
-- base. Immuable.
create table if not exists public.formation_tentatives (
  id bigint generated always as identity primary key,
  compte uuid not null references public.clients (id) on delete cascade,
  module bigint not null references public.formation_modules (id),
  reponses jsonb not null,
  bonnes integer not null,
  total integer not null,
  score integer not null check (score between 0 and 100),
  reussie boolean not null,
  le timestamptz not null default now()
);
create index if not exists formation_tentatives_compte_idx on public.formation_tentatives (compte, module, le desc);

alter table public.formation_modules enable row level security;
alter table public.formation_progression enable row level security;
alter table public.formation_tentatives enable row level security;
revoke all on public.formation_modules, public.formation_progression, public.formation_tentatives
  from public, anon, authenticated, service_role;
-- Les compteurs des deux identifiants aussi : sur Supabase, les privilèges par défaut du
-- schéma les ouvrent d'office aux rôles de l'API (vu sur le projet d'essai E le 16/12/2026).
do $compteurs$
declare
  s text;
begin
  foreach s in array array[pg_get_serial_sequence('public.formation_modules', 'id'),
                           pg_get_serial_sequence('public.formation_tentatives', 'id')] loop
    if s is not null then
      execute format('revoke all on sequence %s from public, anon, authenticated, service_role', s);
    end if;
  end loop;
end
$compteurs$;


-- -----------------------------------------------------------------------------
-- 3. Immuabilité et machine à états (même depuis le SQL Editor)
-- -----------------------------------------------------------------------------
create or replace function public.formation_immuable()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  perform public.erreur_metier('TRAINING_RECORD_LOCKED',
    'Un module ou une tentative ne se modifie ni ne s''efface : on importe une nouvelle version.');
  return null;
end;
$$;
drop trigger if exists formation_tentatives_immuable on public.formation_tentatives;
create trigger formation_tentatives_immuable
  before update or delete on public.formation_tentatives
  for each row execute function public.formation_immuable();
drop trigger if exists formation_tentatives_immuable_vider on public.formation_tentatives;
create trigger formation_tentatives_immuable_vider
  before truncate on public.formation_tentatives
  for each statement execute function public.formation_immuable();
drop trigger if exists formation_modules_immuable_vider on public.formation_modules;
create trigger formation_modules_immuable_vider
  before truncate on public.formation_modules
  for each statement execute function public.formation_immuable();

-- Une nouvelle version : toujours un brouillon ; numéro et empreinte posés ici.
create or replace function public.formation_module_nouveau()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.statut <> 'BROUILLON' or new.verifie_le is not null or new.verifie_par is not null
     or new.retire_le is not null then
    perform public.erreur_metier('INVALID_TRANSITION', 'Un module naît toujours brouillon (BROUILLON).');
  end if;
  perform pg_advisory_xact_lock(hashtextextended('goship-formation:' || new.code || ':' || new.langue, 0));
  select coalesce(max(numero), 0) + 1 into new.numero
    from public.formation_modules where code = new.code and langue = new.langue;
  new.empreinte := encode(sha256(convert_to(new.titre || E'\n' || new.resume || E'\n' || new.contenu::text, 'UTF8')), 'hex');
  new.importe_le := now();
  return new;
end;
$$;
drop trigger if exists formation_modules_nouveau on public.formation_modules;
create trigger formation_modules_nouveau
  before insert on public.formation_modules
  for each row execute function public.formation_module_nouveau();

-- Un module existant : le contenu ne change jamais ; le statut ne change que par une
-- fonction de l'administration (drapeau de la transaction) et selon les flèches permises.
create or replace function public.formation_module_transition()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_mobiles text[] := array['statut', 'verifie_le', 'verifie_par', 'motif', 'retire_le', 'retire_par'];
begin
  if tg_op = 'DELETE' then
    perform public.erreur_metier('TRAINING_RECORD_LOCKED', 'Un module ne s''efface pas : on le retire.');
  end if;
  if (to_jsonb(new) - v_mobiles) is distinct from (to_jsonb(old) - v_mobiles) then
    perform public.erreur_metier('TRAINING_RECORD_LOCKED',
      'Le contenu d''un module ne change pas : on importe une nouvelle version.');
  end if;
  if coalesce(current_setting('goship.formation_transition', true), '') <> 'oui' then
    perform public.erreur_metier('INVALID_TRANSITION',
      'Le statut d''un module ne change que par les fonctions de l''administration.');
  end if;
  if not ((old.statut = 'BROUILLON' and new.statut in ('VERIFIE', 'RETIRE'))
          or (old.statut = 'VERIFIE' and new.statut = 'RETIRE')) then
    perform public.erreur_metier('INVALID_TRANSITION', format('Passage interdit : %s vers %s.', old.statut, new.statut));
  end if;
  if (old.verifie_le is not null and new.verifie_le is distinct from old.verifie_le)
     or (old.verifie_par is not null and new.verifie_par is distinct from old.verifie_par) then
    perform public.erreur_metier('TRAINING_RECORD_LOCKED', 'Une approbation passée ne se réécrit pas.');
  end if;
  return new;
end;
$$;
drop trigger if exists formation_modules_transition on public.formation_modules;
create trigger formation_modules_transition
  before update or delete on public.formation_modules
  for each row execute function public.formation_module_transition();


-- -----------------------------------------------------------------------------
-- 4. Aides internes (ouvertes à personne)
-- -----------------------------------------------------------------------------

-- Un membre de l'équipe connecté (même porte que l'assistant de l'équipe :
-- shipments.view ; peut() comprend la double authentification).
create or replace function public.formation_exiger_equipe()
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    perform public.erreur_metier('NOT_AUTHENTICATED', 'Connectez-vous pour suivre une formation.');
  end if;
  if not public.peut('shipments.view') then
    perform public.erreur_metier('PERMISSION_DENIED', 'La formation est réservée à l''équipe.');
  end if;
  return auth.uid();
end;
$$;

create or replace function public.formation_motif(p_motif text)
returns text
language plpgsql
immutable
set search_path = ''
as $$
declare
  v text := nullif(btrim(coalesce(p_motif, '')), '');
begin
  if v is null or length(v) < 5 then
    perform public.erreur_metier('REASON_REQUIRED', 'Motif obligatoire (5 caractères au moins).');
  end if;
  return left(v, 300);
end;
$$;

-- La version en service d'un module : la dernière VERIFIE dans la langue demandée,
-- sinon en français (repli dit par l'appelant).
create or replace function public.formation_en_service(p_code text, p_langue text)
returns public.formation_modules
language sql
stable
security definer
set search_path = ''
as $$
  select m.* from public.formation_modules m
   where m.code = p_code and m.statut = 'VERIFIE' and m.langue in (p_langue, 'fr')
   order by (m.langue = p_langue) desc, m.numero desc
   limit 1
$$;

-- Le contenu montré à l'employé : jamais la bonne réponse ni son explication avant
-- la correction (la base corrige, pas la page).
create or replace function public.formation_contenu_public(p_contenu jsonb)
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select p_contenu - 'questions' || jsonb_build_object('questions', coalesce((
    select jsonb_agg(jsonb_build_object('id', x -> 'id', 'question', x -> 'question', 'choix', x -> 'choix') order by o)
      from jsonb_array_elements(p_contenu -> 'questions') with ordinality as t(x, o)), '[]'::jsonb))
$$;

-- Ce que le compte a fait dans un module : étapes, meilleure note, réussite.
create or replace function public.formation_etat(p_compte uuid, p_module public.formation_modules)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'etapes_faites', coalesce((select to_jsonb(p.etapes_faites) from public.formation_progression p
                                where p.compte = p_compte and p.module = p_module.id), '[]'::jsonb),
    'etapes_total', jsonb_array_length(coalesce(p_module.contenu -> 'etapes', '[]'::jsonb)),
    'tentatives', (select count(*) from public.formation_tentatives t where t.compte = p_compte and t.module = p_module.id),
    'meilleur_score', (select max(t.score) from public.formation_tentatives t where t.compte = p_compte and t.module = p_module.id),
    'reussie', coalesce((select bool_or(t.reussie) from public.formation_tentatives t
                          where t.compte = p_compte and t.module = p_module.id), false),
    'derniere', (select max(t.le) from public.formation_tentatives t where t.compte = p_compte and t.module = p_module.id))
$$;

-- La langue demandée : une des quatre, sinon refus.
create or replace function public.formation_langue(p_langue text)
returns text
language plpgsql
immutable
set search_path = ''
as $$
declare
  v text := lower(coalesce(nullif(btrim(p_langue), ''), 'fr'));
begin
  if v not in ('fr', 'en', 'es', 'ht') then
    perform public.erreur_metier('INVALID_LANGUAGE', 'Langue : fr, en, es ou ht.');
  end if;
  return v;
end;
$$;

-- Un module en service que le compte peut ouvrir (permission du module), sinon refus.
create or replace function public.formation_ouvrir(p_code text, p_langue text)
returns public.formation_modules
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  m public.formation_modules;
begin
  m := public.formation_en_service(left(coalesce(p_code, ''), 100), p_langue);
  if m.id is null then
    perform public.erreur_metier('TRAINING_NOT_FOUND', 'Aucun module de formation vérifié sous ce nom.');
  end if;
  if not public.peut(m.permission) then
    perform public.erreur_metier('PERMISSION_DENIED', 'Ce module demande une permission que votre rôle n''a pas.');
  end if;
  return m;
end;
$$;

-- Un lot importé, vérifié champ par champ (forme seulement : le fond est relu par
-- l'administration avant l'approbation).
create or replace function public.formation_verifier_contenu(p_contenu jsonb)
returns void
language plpgsql
immutable
set search_path = ''
as $$
declare
  x jsonb;
  v_ids text[] := '{}';
  v_n integer;
begin
  if jsonb_typeof(p_contenu) <> 'object'
     or exists (select 1 from jsonb_object_keys(p_contenu) k where k not in ('lecons', 'etapes', 'scenario', 'questions')) then
    perform public.erreur_metier('INVALID_TRAINING', 'Contenu : lecons, etapes, scenario, questions.');
  end if;
  if jsonb_typeof(p_contenu -> 'lecons') <> 'array' or jsonb_array_length(p_contenu -> 'lecons') not between 1 and 12 then
    perform public.erreur_metier('INVALID_TRAINING', 'De 1 à 12 leçons.');
  end if;
  for x in select * from jsonb_array_elements(p_contenu -> 'lecons') loop
    if jsonb_typeof(x -> 'titre') <> 'string' or jsonb_typeof(x -> 'texte') <> 'string'
       or length(x ->> 'titre') not between 3 and 120 or length(x ->> 'texte') not between 10 and 2000 then
      perform public.erreur_metier('INVALID_TRAINING', 'Une leçon : un titre (3 à 120) et un texte (10 à 2 000).');
    end if;
  end loop;
  if jsonb_typeof(p_contenu -> 'etapes') <> 'array' or jsonb_array_length(p_contenu -> 'etapes') not between 1 and 20 then
    perform public.erreur_metier('INVALID_TRAINING', 'De 1 à 20 étapes.');
  end if;
  for x in select * from jsonb_array_elements(p_contenu -> 'etapes') loop
    if jsonb_typeof(x -> 'texte') <> 'string' or jsonb_typeof(x -> 'pourquoi') <> 'string'
       or length(x ->> 'texte') not between 5 and 400 or length(x ->> 'pourquoi') not between 5 and 600 then
      perform public.erreur_metier('INVALID_TRAINING', 'Une étape : un texte (5 à 400) et son pourquoi (5 à 600).');
    end if;
  end loop;
  if p_contenu ? 'scenario' and jsonb_typeof(p_contenu -> 'scenario') <> 'null'
     and (jsonb_typeof(p_contenu -> 'scenario' -> 'titre') <> 'string'
          or jsonb_typeof(p_contenu -> 'scenario' -> 'texte') <> 'string'
          or length(p_contenu -> 'scenario' ->> 'texte') not between 10 and 2000) then
    perform public.erreur_metier('INVALID_TRAINING', 'Le scénario : un titre et un texte (10 à 2 000).');
  end if;
  if jsonb_typeof(p_contenu -> 'questions') <> 'array' or jsonb_array_length(p_contenu -> 'questions') not between 1 and 15 then
    perform public.erreur_metier('INVALID_TRAINING', 'De 1 à 15 questions.');
  end if;
  for x in select * from jsonb_array_elements(p_contenu -> 'questions') loop
    v_n := case when jsonb_typeof(x -> 'choix') = 'array' then jsonb_array_length(x -> 'choix') else 0 end;
    if jsonb_typeof(x -> 'id') <> 'string' or (x ->> 'id') !~ '^[a-z0-9_]{1,30}$' or (x ->> 'id') = any (v_ids)
       or jsonb_typeof(x -> 'question') <> 'string' or length(x ->> 'question') not between 5 and 400
       or v_n not between 2 and 5
       or exists (select 1 from jsonb_array_elements(x -> 'choix') c
                   where jsonb_typeof(c) <> 'string' or length(c #>> '{}') not between 1 and 200)
       or (case when jsonb_typeof(x -> 'bonne') = 'number' and (x ->> 'bonne')::numeric = floor((x ->> 'bonne')::numeric)
                then (x ->> 'bonne')::numeric not between 0 and v_n - 1 else true end)
       or jsonb_typeof(x -> 'explication') <> 'string' or length(x ->> 'explication') not between 5 and 600 then
      perform public.erreur_metier('INVALID_TRAINING',
        'Une question : un identifiant unique, la question, 2 à 5 choix, l''indice de la bonne réponse, une explication.');
    end if;
    v_ids := v_ids || (x ->> 'id');
  end loop;
end;
$$;

-- Le statut d'un module, posé par une fonction de l'administration.
create or replace function public.formation_poser(p_id bigint, p_champs jsonb)
returns public.formation_modules
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  m public.formation_modules;
begin
  perform set_config('goship.formation_transition', 'oui', true);
  update public.formation_modules set
    statut = coalesce(p_champs ->> 'statut', statut),
    verifie_le = case when p_champs ? 'verifie_par' then now() else verifie_le end,
    verifie_par = coalesce((p_champs ->> 'verifie_par')::uuid, verifie_par),
    motif = coalesce(p_champs ->> 'motif', motif),
    retire_le = case when p_champs ? 'retire_par' then now() else retire_le end,
    retire_par = coalesce((p_champs ->> 'retire_par')::uuid, retire_par)
   where id = p_id
  returning * into m;
  perform set_config('goship.formation_transition', '', true);
  return m;
end;
$$;


-- -----------------------------------------------------------------------------
-- 5. Lectures et gestes de l'équipe (le tableau de bord, rôle du compte)
-- -----------------------------------------------------------------------------

-- 5.1 Les modules que le compte peut suivre (permission de chaque module), le
-- module de l'onglet ouvert d'abord, avec où il en est.
create or replace function public.formation_catalogue(p_onglet text default null, p_langue text default 'fr')
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_compte uuid := public.formation_exiger_equipe();
  v_langue text := public.formation_langue(p_langue);
  v_onglet text := nullif(btrim(coalesce(p_onglet, '')), '');
  v jsonb;
begin
  if v_onglet is not null and v_onglet !~ '^[a-z][a-z0-9_-]{0,39}$' then
    perform public.erreur_metier('INVALID_MODULE', 'Onglet inconnu.');
  end if;
  select coalesce(jsonb_agg(jsonb_build_object(
           'code', m.code, 'onglet', m.onglet, 'titre', m.titre, 'resume', m.resume, 'langue', m.langue,
           'langue_de_repli', m.langue <> v_langue, 'version', m.numero, 'verifie_le', m.verifie_le,
           'seuil', m.seuil, 'questions', jsonb_array_length(m.contenu -> 'questions'),
           'etat', public.formation_etat(v_compte, m))
         order by (m.onglet = v_onglet) desc nulls last, m.onglet, m.code), '[]'::jsonb)
    into v
    from (select distinct on (x.code) x.*
            from public.formation_modules x
           where x.statut = 'VERIFIE' and x.langue in (v_langue, 'fr')
           order by x.code, (x.langue = v_langue) desc, x.numero desc) m
   where public.peut(m.permission);
  return jsonb_build_object('modules', v, 'onglet', v_onglet, 'langue', v_langue, 'lu_le', now(),
                            'source', 'formation_modules (goship-ai-formation.sql), versions VERIFIE seulement');
end;
$$;

-- 5.2 Un module : leçons, étapes (avec leur pourquoi), scénario, questions SANS
-- les bonnes réponses, et où en est le compte. Note l'ouverture (progression).
create or replace function public.formation_module(p_code text, p_langue text default 'fr')
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_compte uuid := public.formation_exiger_equipe();
  v_langue text := public.formation_langue(p_langue);
  m public.formation_modules;
begin
  m := public.formation_ouvrir(p_code, v_langue);
  insert into public.formation_progression (compte, module) values (v_compte, m.id)
    on conflict (compte, module) do nothing;
  return jsonb_build_object('code', m.code, 'onglet', m.onglet, 'titre', m.titre, 'resume', m.resume,
                            'langue', m.langue, 'langue_de_repli', m.langue <> v_langue, 'version', m.numero,
                            'verifie_le', m.verifie_le, 'seuil', m.seuil, 'source', m.source,
                            'contenu', public.formation_contenu_public(m.contenu),
                            'etat', public.formation_etat(v_compte, m));
end;
$$;

-- 5.3 Une étape faite (ou défaite) dans le mode « Guider ». Rien d'opérationnel :
-- c'est une coche dans la progression du compte.
create or replace function public.formation_noter_etape(p_code text, p_etape integer, p_faite boolean default true,
                                                         p_langue text default 'fr')
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_compte uuid := public.formation_exiger_equipe();
  m public.formation_modules;
  v_total integer;
begin
  m := public.formation_ouvrir(p_code, public.formation_langue(p_langue));
  v_total := jsonb_array_length(m.contenu -> 'etapes');
  if p_etape is null or p_etape < 1 or p_etape > v_total then
    perform public.erreur_metier('INVALID_INPUT', format('Étape de 1 à %s.', v_total));
  end if;
  insert into public.formation_progression as p (compte, module, etapes_faites)
       values (v_compte, m.id, case when coalesce(p_faite, true) then array[p_etape] else '{}' end)
  on conflict (compte, module) do update
     set etapes_faites = (select coalesce(array_agg(distinct e order by e), '{}')
                            from unnest(case when coalesce(p_faite, true) then p.etapes_faites || p_etape
                                             else array_remove(p.etapes_faites, p_etape) end) e),
         maj_le = now();
  return public.formation_etat(v_compte, m);
end;
$$;

-- 5.4 Le questionnaire du mode « S'entraîner » : la base corrige, note, garde la
-- tentative (immuable) et rend les corrections. 30 tentatives par module et par jour.
create or replace function public.formation_repondre(p_code text, p_reponses jsonb, p_langue text default 'fr')
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_compte uuid := public.formation_exiger_equipe();
  m public.formation_modules;
  x jsonb;
  v_rep jsonb;
  v_bonnes integer := 0;
  v_total integer;
  v_score integer;
  v_reussie boolean;
  v_corrections jsonb := '[]'::jsonb;
  v_juste boolean;
begin
  m := public.formation_ouvrir(p_code, public.formation_langue(p_langue));
  if jsonb_typeof(p_reponses) <> 'object' then
    perform public.erreur_metier('INVALID_INPUT', 'Réponses : un objet { identifiant de question : indice du choix }.');
  end if;
  if exists (select 1 from jsonb_object_keys(p_reponses) k
              where not exists (select 1 from jsonb_array_elements(m.contenu -> 'questions') q where q ->> 'id' = k)) then
    perform public.erreur_metier('INVALID_INPUT', 'Une réponse désigne une question inconnue.');
  end if;
  v_total := jsonb_array_length(m.contenu -> 'questions');
  if (select count(*) from jsonb_object_keys(p_reponses)) <> v_total then
    perform public.erreur_metier('ANSWERS_INCOMPLETE', 'Répondez à toutes les questions.');
  end if;
  if (select count(*) from public.formation_tentatives t
       where t.compte = v_compte and t.module = m.id and t.le > now() - interval '1 day') >= 30 then
    perform public.erreur_metier('TOO_MANY_ATTEMPTS', 'Trente tentatives par jour pour ce module : reprenez demain.');
  end if;
  for x in select q from jsonb_array_elements(m.contenu -> 'questions') with ordinality as t(q, o) order by o loop
    v_rep := p_reponses -> (x ->> 'id');
    -- (le CASE entre parenthèses : sans elles, PL/pgSQL lirait son THEN comme celui du IF)
    if (case when jsonb_typeof(v_rep) = 'number' and (v_rep #>> '{}')::numeric = floor((v_rep #>> '{}')::numeric)
             then (v_rep #>> '{}')::numeric not between 0 and jsonb_array_length(x -> 'choix') - 1 else true end) then
      perform public.erreur_metier('INVALID_INPUT', 'Chaque réponse est l''indice d''un des choix.');
    end if;
    v_juste := (v_rep #>> '{}')::int = (x ->> 'bonne')::int;
    if v_juste then v_bonnes := v_bonnes + 1; end if;
    v_corrections := v_corrections || jsonb_build_object('id', x ->> 'id', 'juste', v_juste,
                       'choisie', (v_rep #>> '{}')::int, 'bonne', (x ->> 'bonne')::int, 'explication', x ->> 'explication');
  end loop;
  v_score := round(100.0 * v_bonnes / v_total);
  v_reussie := v_score >= m.seuil;
  insert into public.formation_tentatives (compte, module, reponses, bonnes, total, score, reussie)
       values (v_compte, m.id, p_reponses, v_bonnes, v_total, v_score, v_reussie);
  insert into public.formation_progression (compte, module) values (v_compte, m.id)
    on conflict (compte, module) do update set maj_le = now();
  return jsonb_build_object('code', m.code, 'version', m.numero, 'bonnes', v_bonnes, 'total', v_total,
                            'score', v_score, 'seuil', m.seuil, 'reussie', v_reussie,
                            'corrections', v_corrections, 'etat', public.formation_etat(v_compte, m));
end;
$$;


-- -----------------------------------------------------------------------------
-- 6. Le suivi de l'équipe : qui a suivi quoi (users.view). Aucune note n'entre
-- dans un dossier du personnel ni dans journal_audit : c'est de la formation.
-- -----------------------------------------------------------------------------
create or replace function public.formation_suivi()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v jsonb;
  v_modules jsonb;
begin
  perform public.formation_exiger_equipe();
  if not public.peut('users.view') then
    perform public.erreur_metier('PERMISSION_DENIED', 'Le suivi de la formation demande users.view.');
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('code', m.code, 'titre', m.titre, 'onglet', m.onglet,
                                               'permission', m.permission, 'version', m.numero) order by m.onglet, m.code), '[]')
    into v_modules
    from public.formation_modules m where m.statut = 'VERIFIE' and m.langue = 'fr';
  select coalesce(jsonb_agg(jsonb_build_object(
           'compte', c.id, 'nom', c.nom_complet, 'role', c.role,
           'modules', (select coalesce(jsonb_object_agg(m.code, public.formation_etat(c.id, m)), '{}'::jsonb)
                         from public.formation_modules m
                        where m.statut = 'VERIFIE' and m.langue = 'fr'
                          and m.permission = any (public.permissions_du_role(c.role))))
         order by c.nom_complet), '[]'::jsonb)
    into v
    from public.clients c
   -- l'équipe = les rôles dont la liste porte shipments.view (formation_exiger_equipe) : aucun nom de rôle ici
   where 'shipments.view' = any (public.permissions_du_role(c.role)) and c.supprime_le is null;
  return jsonb_build_object('modules', v_modules, 'equipe', v, 'lu_le', now());
end;
$$;


-- -----------------------------------------------------------------------------
-- 7. L'administration du contenu (settings.manage) : importer, relire, approuver,
-- retirer. Rien n'est servi tant que l'administration n'a pas approuvé.
-- -----------------------------------------------------------------------------

-- 7.1 Un lot venu du dépôt (outils/goship-ai/formation.py lot) : chaque module
-- devient une version BROUILLON ; un module identique à sa dernière version est
-- signalé « deja » et rien n'est créé.
create or replace function public.formation_importer(p_lot jsonb, p_motif text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_motif text;
  x jsonb;
  m public.formation_modules;
  v_derniere text;
  v_resultats jsonb := '[]'::jsonb;
  v_permissions text[];
begin
  perform public.formation_exiger_equipe();
  if not public.peut('settings.manage') then
    perform public.erreur_metier('PERMISSION_DENIED', 'Importer la formation demande settings.manage.');
  end if;
  v_motif := public.formation_motif(p_motif);
  if jsonb_typeof(p_lot -> 'modules') <> 'array' or jsonb_array_length(p_lot -> 'modules') not between 1 and 40 then
    perform public.erreur_metier('INVALID_TRAINING', 'Un lot : de 1 à 40 modules.');
  end if;
  v_permissions := public.permissions_du_role('admin');
  for x in select * from jsonb_array_elements(p_lot -> 'modules') loop
    if jsonb_typeof(x) <> 'object'
       or exists (select 1 from jsonb_object_keys(x) k
                   where k not in ('code', 'langue', 'onglet', 'permission', 'titre', 'resume', 'contenu', 'seuil', 'source')) then
      perform public.erreur_metier('INVALID_TRAINING', 'Un module : code, langue, onglet, permission, titre, resume, contenu, seuil, source.');
    end if;
    if not ((x ->> 'permission') = any (v_permissions)) then
      perform public.erreur_metier('INVALID_TRAINING', 'Permission inconnue : ' || coalesce(x ->> 'permission', '(vide)'));
    end if;
    perform public.formation_verifier_contenu(x -> 'contenu');
    select empreinte into v_derniere from public.formation_modules
     where code = x ->> 'code' and langue = coalesce(x ->> 'langue', 'fr') order by numero desc limit 1;
    if v_derniere is not null and v_derniere = encode(sha256(convert_to(
         (x ->> 'titre') || E'\n' || (x ->> 'resume') || E'\n' || (x -> 'contenu')::text, 'UTF8')), 'hex') then
      v_resultats := v_resultats || jsonb_build_object('code', x ->> 'code', 'resultat', 'deja');
      continue;
    end if;
    insert into public.formation_modules (code, langue, numero, onglet, permission, titre, resume, contenu, seuil,
                                          source, empreinte, importe_par)
         values (x ->> 'code', coalesce(x ->> 'langue', 'fr'), 0, x ->> 'onglet', x ->> 'permission', x ->> 'titre',
                 x ->> 'resume', x -> 'contenu', coalesce((x ->> 'seuil')::int, 80), x ->> 'source', '', auth.uid())
      returning * into m;
    v_resultats := v_resultats || jsonb_build_object('code', m.code, 'resultat', 'importe', 'id', m.id,
                                                     'version', m.numero, 'empreinte', m.empreinte);
  end loop;
  perform set_config('goship.motif', v_motif, true);
  perform public.auditer('formation.import', 'formation', null, null, jsonb_build_object('resultats', v_resultats));
  return jsonb_build_object('ok', true, 'resultats', v_resultats);
end;
$$;

-- 7.2 Ce qui attend l'approbation : le contenu ENTIER (bonnes réponses comprises),
-- pour la relecture.
create or replace function public.formation_a_valider()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.formation_exiger_equipe();
  if not public.peut('settings.manage') then
    perform public.erreur_metier('PERMISSION_DENIED', 'Relire la formation demande settings.manage.');
  end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'code', m.code, 'langue', m.langue,
                                                       'version', m.numero, 'onglet', m.onglet, 'permission', m.permission,
                                                       'titre', m.titre, 'resume', m.resume, 'contenu', m.contenu,
                                                       'seuil', m.seuil, 'source', m.source, 'importe_le', m.importe_le)
                                    order by m.code, m.numero)
                     from public.formation_modules m where m.statut = 'BROUILLON'), '[]'::jsonb);
end;
$$;

-- 7.3 Approuver une version : elle est servie ; la version VERIFIE précédente du
-- même module et de la même langue est retirée. Motif obligatoire, journalisé.
create or replace function public.formation_approuver(p_id bigint, p_motif text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  m public.formation_modules;
  v_motif text;
  v_ancienne bigint;
begin
  perform public.formation_exiger_equipe();
  if not public.peut('settings.manage') then
    perform public.erreur_metier('PERMISSION_DENIED', 'Approuver la formation demande settings.manage.');
  end if;
  v_motif := public.formation_motif(p_motif);
  select * into m from public.formation_modules where id = p_id for update;
  if m.id is null then
    perform public.erreur_metier('TRAINING_NOT_FOUND', 'Version inconnue.');
  end if;
  if m.statut <> 'BROUILLON' then
    perform public.erreur_metier('INVALID_TRANSITION', 'Seul un brouillon s''approuve.');
  end if;
  for v_ancienne in select id from public.formation_modules
                     where code = m.code and langue = m.langue and statut = 'VERIFIE' loop
    perform public.formation_poser(v_ancienne, jsonb_build_object('statut', 'RETIRE', 'retire_par', auth.uid()));
  end loop;
  m := public.formation_poser(m.id, jsonb_build_object('statut', 'VERIFIE', 'verifie_par', auth.uid(), 'motif', v_motif));
  perform set_config('goship.motif', v_motif, true);
  perform public.auditer('formation.approbation', 'formation', m.code, null,
                         jsonb_build_object('id', m.id, 'langue', m.langue, 'version', m.numero, 'empreinte', m.empreinte));
  return jsonb_build_object('ok', true, 'id', m.id, 'statut', m.statut);
end;
$$;

-- 7.4 Retirer une version (brouillon refusé ou module qui n'a plus lieu d'être).
-- Les progressions et tentatives restent (elles désignent la version suivie).
create or replace function public.formation_retirer(p_id bigint, p_motif text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  m public.formation_modules;
  v_motif text;
begin
  perform public.formation_exiger_equipe();
  if not public.peut('settings.manage') then
    perform public.erreur_metier('PERMISSION_DENIED', 'Retirer la formation demande settings.manage.');
  end if;
  v_motif := public.formation_motif(p_motif);
  select * into m from public.formation_modules where id = p_id for update;
  if m.id is null then
    perform public.erreur_metier('TRAINING_NOT_FOUND', 'Version inconnue.');
  end if;
  if m.statut = 'RETIRE' then
    perform public.erreur_metier('INVALID_TRANSITION', 'Cette version est déjà retirée.');
  end if;
  m := public.formation_poser(m.id, jsonb_build_object('statut', 'RETIRE', 'retire_par', auth.uid(), 'motif', v_motif));
  perform set_config('goship.motif', v_motif, true);
  perform public.auditer('formation.retrait', 'formation', m.code, null,
                         jsonb_build_object('id', m.id, 'langue', m.langue, 'version', m.numero));
  return jsonb_build_object('ok', true, 'id', m.id, 'statut', m.statut);
end;
$$;


-- -----------------------------------------------------------------------------
-- 8. Les droits : les fonctions de l'équipe et de l'administration au rôle des
-- comptes connectés (chacune revérifie sa permission) ; les aides à personne ;
-- l'assistant (goship_assistant) à rien.
-- -----------------------------------------------------------------------------
do $droits$
declare
  f text;
begin
  foreach f in array array[
    'public.formation_immuable()', 'public.formation_module_nouveau()', 'public.formation_module_transition()',
    'public.formation_exiger_equipe()', 'public.formation_motif(text)', 'public.formation_en_service(text, text)',
    'public.formation_contenu_public(jsonb)', 'public.formation_etat(uuid, public.formation_modules)',
    'public.formation_langue(text)', 'public.formation_ouvrir(text, text)',
    'public.formation_verifier_contenu(jsonb)', 'public.formation_poser(bigint, jsonb)'] loop
    execute format('revoke execute on function %s from public, anon, authenticated, service_role', f);
  end loop;
  foreach f in array array[
    'public.formation_catalogue(text, text)', 'public.formation_module(text, text)',
    'public.formation_noter_etape(text, integer, boolean, text)', 'public.formation_repondre(text, jsonb, text)',
    'public.formation_suivi()', 'public.formation_importer(jsonb, text)', 'public.formation_a_valider()',
    'public.formation_approuver(bigint, text)', 'public.formation_retirer(bigint, text)'] loop
    execute format('revoke execute on function %s from public, anon, authenticated, service_role', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end;
$droits$;


-- -----------------------------------------------------------------------------
-- 9. Contrôle — attendu : 9|12|0|0|0|0
--    fonctions ouvertes aux comptes connectés | aides fermées à tous |
--    fonctions ouvertes à anon | à service_role | à l'assistant (si son rôle
--    existe) | tables accessibles à un rôle d'API ou à l'assistant
-- -----------------------------------------------------------------------------
select (select count(*) from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname like 'formation\_%'
           and has_function_privilege('authenticated', p.oid, 'execute')) as ouvertes,
       (select count(*) from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname like 'formation\_%'
           and not has_function_privilege('authenticated', p.oid, 'execute')
           and not has_function_privilege('anon', p.oid, 'execute')
           and not has_function_privilege('service_role', p.oid, 'execute')) as aides,
       (select count(*) from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname like 'formation\_%'
           and has_function_privilege('anon', p.oid, 'execute')) as anon,
       (select count(*) from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname like 'formation\_%'
           and has_function_privilege('service_role', p.oid, 'execute')) as service,
       (select count(*) from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname like 'formation\_%'
           and exists (select 1 from pg_roles where rolname = 'goship_assistant')
           and has_function_privilege('goship_assistant', p.oid, 'execute')) as assistant,
       (select count(*) from pg_class c cross join (values ('anon'), ('authenticated'), ('service_role')) r(role)
         where c.relnamespace = 'public'::regnamespace and c.relname like 'formation\_%' and c.relkind = 'r'
           and has_table_privilege(r.role, c.oid, 'select, insert, update, delete, truncate')) as tables;
