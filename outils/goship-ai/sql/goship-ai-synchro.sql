-- =============================================================================
-- GoShip AI — Phase 6, incréments 2 à 4 : les changements et les propositions dans
-- la base, leurs contrôles automatiques, la surveillance (16/12/2026)
--
-- ⚠ CANDIDAT DE DÉVELOPPEMENT. Autorisation du propriétaire du 16/12/2026 :
-- « Continuer la Phase 6 », dans le périmètre de la feuille de route : CI et
-- bases JETABLES. Ce fichier n'est PAS dans outils/migrations.txt et ne
-- s'exécute ni sur le projet d'essai E, ni en préproduction, ni en production
-- sans une autorisation écrite qui nomme l'environnement. Le banc
-- outils/essais-services/essai-goship-ai-synchro.py l'installe sur une base
-- PostgreSQL jetable, après toute la chaîne et les autres fichiers de GoShip AI.
-- Plan : docs/goship-ai/GOSHIP-AI-LIVING-KNOWLEDGE-PLAN.md §9 et §10 ;
-- document : docs/goship-ai/GOSHIP-AI-KNOWLEDGE-VERSIONING.md.
--
-- Le moteur de synchronisation (outils/goship-ai/synchro.py) détecte un
-- changement du code et prépare une proposition par fiche ou module touché.
-- Jusqu'ici, ces propositions ne vivaient que dans le rapport du job de la CI.
-- Ce fichier leur donne une trace dans la base, SANS RIEN PUBLIER :
--   - connaissances_changements : un changement noté (références avant / après,
--     liste des changements sans contenu), immuable ;
--   - connaissances_propositions : une proposition par fiche, module ou règle
--     sans fiche ; son contenu est immuable, seul son état avance
--     (ouverte → traitee ou sans_suite), par une personne ;
--   - le rôle technique goship_connaissances_synchro, né sans connexion, qui n'a
--     qu'un droit : connaissances_noter_changement ;
--   - deux fonctions de l'équipe (portes provisoires de connaissance_droit) :
--     lire, et traiter une proposition.
--
-- Ce que ce fichier ne fait JAMAIS : écrire une version de fiche ou de module,
-- poser VERIFIED (ni rien d'autre dans connaissances_versions), modifier une
-- fiche sensible, écrire dans une table opérationnelle, lire une donnée de
-- client, appeler le réseau. Une règle métier changée pose decision_requise :
-- la proposition ne se ferme qu'avec une version qui porte decision_requise
-- (donc approuvable seulement avec la référence de la décision écrite du
-- propriétaire), ou « sans suite » avec cette référence.
--
-- Incrément 3 (« Finir la Phase 6 », 16/12/2026, même périmètre) : la version qui
-- répond à une proposition doit passer les contrôles automatiques de la base
-- (connaissance_controler : donnée personnelle, donnée vivante recopiée, audience,
-- repères connus, consignes, traduction ; une dépendance absente n'est qu'un
-- avertissement : la fiche serait suspendue ici) ; sinon VALIDATION_FAILED et la
-- proposition reste ouverte. La lecture de l'équipe dit, pour chaque proposition
-- traitée, où en est la version qui y répond et si la fiche est servie ICI (ses
-- dépendances obligatoires présentes dans cet environnement) : une version VERIFIED
-- n'est active que là où le code qu'elle décrit est installé.
--
-- Incrément 4 (même jour, même périmètre) : une lecture de surveillance pour
-- l'équipe (connaissances_surveillance) — fiches suspendues ici et ce qui leur
-- manque, fiches servies alors qu'une proposition les concerne (en conflit avec le
-- code), propositions ouvertes depuis trop longtemps, décisions du propriétaire en
-- attente, versions soumises qui attendent, fiches vérifiées non revues depuis
-- longtemps. Lecture seule. Le retour arrière d'une fiche reste celui de la Phase 2
-- (connaissance_revenir : une nouvelle version, rien d'effacé) ; la procédure est
-- docs/goship-ai/GOSHIP-AI-ROLLBACK-PROCEDURE.md.
--
-- Il ne redéfinit AUCUNE fonction existante. Relancer goship-ai-connaissances.sql
-- ou goship-ai-noyau.sql ne lui retire rien (ses tables, ses fonctions et son rôle
-- lui sont propres) ; il se relance sans risque.
--
-- Rejouable : create … if not exists, create or replace, aucune suppression de
-- donnée. Passe sous un compte CREATEROLE non super-utilisateur (comme
-- « postgres » dans le SQL Editor de Supabase).
--
-- Contenu :
--    1. garde
--    2. le rôle technique goship_connaissances_synchro
--    3. les tables (fermées)
--    4. immuabilité et états
--    5. noter un changement (le rôle technique)
--    6. les fonctions de l'équipe (lire, traiter, surveiller)
--    7. les droits
--    8. contrôle
-- =============================================================================


-- -----------------------------------------------------------------------------
-- 1. Garde : la chaîne, le noyau et la base de connaissances
-- -----------------------------------------------------------------------------
do $garde$
begin
  if to_regprocedure('public.erreur_metier(text, text)') is null
     or to_regprocedure('public.auditer(text, text, text, jsonb, jsonb)') is null then
    raise exception 'Base incomplète : exécutez d''abord toute la chaîne (outils/migrations.txt).';
  end if;
  if to_regprocedure('public.connaissance_droit(text)') is null
     or to_regprocedure('public.connaissance_exiger(text)') is null
     or to_regprocedure('public.connaissance_motif(text, boolean)') is null
     or to_regclass('public.connaissances_versions') is null then
    raise exception 'Base de connaissances absente : exécutez d''abord goship-ai-noyau.sql puis goship-ai-connaissances.sql.';
  end if;
end;
$garde$;


-- -----------------------------------------------------------------------------
-- 2. Le rôle technique goship_connaissances_synchro
--    Même patron que goship_connaissances_import : né sans connexion, un seul
--    droit. Un rôle À PART : celui qui note les changements (à chaque pull
--    request, le jour où une base le recevra) ne peut pas importer de fiche, et
--    celui qui importe ne peut pas noter de changement.
-- -----------------------------------------------------------------------------
do $role$
begin
  if not exists (select 1 from pg_roles where rolname = 'goship_connaissances_synchro') then
    create role goship_connaissances_synchro nologin noinherit connection limit 2;
  end if;
end;
$role$;
alter role goship_connaissances_synchro nologin noinherit connection limit 2;
alter role goship_connaissances_synchro set statement_timeout = '60s';
alter role goship_connaissances_synchro set search_path = '';

comment on role goship_connaissances_synchro is
  'GoShip AI (Phase 6, candidat) : n''a que le droit d''exécuter public.connaissances_noter_changement. N''écrit aucune version, ne pose jamais VERIFIED. Sans connexion.';

-- Tout droit qu'il aurait reçu ailleurs lui est repris (rejouable)
do $reprendre$
declare
  r record;
  moi oid := (select oid from pg_roles where rolname = 'goship_connaissances_synchro');
begin
  for r in
    select c.oid::regclass::text as nom, case when c.relkind = 'S' then 'sequence' else 'table' end as genre
      from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relkind in ('r', 'p', 'v', 'm', 'f', 'S')
       and exists (select 1 from aclexplode(c.relacl) a where a.grantee = moi)
  loop
    execute format('revoke all on %s %s from goship_connaissances_synchro', r.genre, r.nom);
  end loop;
  for r in
    select p.oid::regprocedure::text as nom
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public'
       and exists (select 1 from aclexplode(p.proacl) a where a.grantee = moi)
  loop
    execute format('revoke all on function %s from goship_connaissances_synchro', r.nom);
  end loop;
end
$reprendre$;
grant usage on schema public to goship_connaissances_synchro;


-- -----------------------------------------------------------------------------
-- 3. Les tables (fermées : RLS sans règle, aucun droit d'API, service_role compris,
--    ni sur les tables ni sur leurs compteurs)
-- -----------------------------------------------------------------------------

-- 3.1 Un changement noté : d'où à où, par quel moteur, et la liste de ce qui a
--     changé (catégorie, genre, référence, nature : jamais un contenu). Immuable.
create table if not exists public.connaissances_changements (
  id          bigint generated always as identity primary key,
  -- l'empreinte du rapport reçu : le même rapport noté deux fois rend le même changement
  empreinte   text not null unique check (empreinte ~ '^[0-9a-f]{64}$'),
  origine     text not null check (origine in ('pull_request', 'push', 'manuel', 'essai')),
  -- références Git, « arbre de travail », numéro de pull request : du texte court, sans caractère de contrôle
  reference   text check (length(reference) between 1 and 120 and reference !~ '[[:cntrl:]]'),
  avant       text not null check (length(avant) between 1 and 80 and avant !~ '[[:cntrl:]]'),
  apres       text not null check (length(apres) between 1 and 80 and apres !~ '[[:cntrl:]]'),
  moteur      text not null check (moteur ~ '^[0-9]{1,3}\.[0-9]{1,3}$'),
  catalogue   text not null check (catalogue in ('compare', 'non_compare', 'non_demande')),
  changements jsonb not null check (jsonb_typeof(changements) = 'array'),
  resume      jsonb not null check (jsonb_typeof(resume) = 'object'),
  note_le     timestamptz not null default now(),
  note_par    text not null default current_user
);

-- 3.2 Une proposition : ce qu'une personne doit relire, et pourquoi. Le contenu
--     (cible, classe, causes, passages) ne change jamais ; l'état avance une fois.
create table if not exists public.connaissances_propositions (
  id                  bigint generated always as identity primary key,
  changement_id       bigint not null references public.connaissances_changements (id),
  cible_type          text not null check (cible_type in ('fiche', 'module', 'regle')),
  cible               text not null check (cible ~ '^[a-z][a-z0-9_.()-]{1,120}$'),
  langue              text check (langue in ('fr', 'en', 'es', 'ht')),
  classe              text not null check (classe in ('atelier', 'technique', 'procedure', 'suppression',
                                                      'regle_metier')),
  decision_requise    boolean not null,
  causes              jsonb not null check (jsonb_typeof(causes) = 'array'),
  passages            jsonb not null default '[]' check (jsonb_typeof(passages) = 'array'),
  -- la dernière version de la fiche (ou du module) dans cette base au moment du constat
  version_au_moment   bigint,
  etat                text not null default 'ouverte' check (etat in ('ouverte', 'traitee', 'sans_suite')),
  -- la version (fiche) ou le module (formation_modules) qui répond à la proposition
  version_reponse     bigint,
  traitee_le          timestamptz,
  traitee_par         uuid,
  motif               text check (length(motif) <= 300),
  reference_decision  text check (reference_decision ~ '^[A-Za-z0-9_./#: -]{5,200}$'),
  cree_le             timestamptz not null default now(),
  -- une règle métier demande TOUJOURS une décision (la base ne laisse pas le moteur l'oublier)
  check (classe <> 'regle_metier' or decision_requise),
  -- une règle sans fiche est une règle métier, sans langue
  check (cible_type <> 'regle' or (classe = 'regle_metier' and langue is null)),
  check (cible_type = 'regle' or langue is not null),
  check ((etat = 'ouverte') = (traitee_le is null)),
  check (etat = 'ouverte' or traitee_par is not null),
  check (etat <> 'traitee' or version_reponse is not null),
  check (etat <> 'sans_suite' or length(btrim(coalesce(motif, ''))) >= 5),
  check (etat <> 'sans_suite' or not decision_requise or reference_decision is not null)
);
create unique index if not exists connaissances_propositions_unique
  on public.connaissances_propositions (changement_id, cible_type, cible, coalesce(langue, '-'));
create index if not exists connaissances_propositions_etat_idx
  on public.connaissances_propositions (etat, decision_requise desc, id);
create index if not exists connaissances_propositions_cible_idx
  on public.connaissances_propositions (cible_type, cible, langue);

do $fermer$
declare
  t text;
  s text;
begin
  foreach t in array array['connaissances_changements', 'connaissances_propositions'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on table public.%I from public, anon, authenticated, service_role, goship_assistant, '
                   'goship_connaissances_import, goship_connaissances_synchro', t);
    if exists (select 1 from pg_roles where rolname = 'goship_assistant_visiteur') then
      execute format('revoke all on table public.%I from goship_assistant_visiteur', t);
    end if;
    s := pg_get_serial_sequence(format('public.%I', t), 'id');
    execute format('revoke all on sequence %s from public, anon, authenticated, service_role, goship_assistant, '
                   'goship_connaissances_import, goship_connaissances_synchro', s);
    if exists (select 1 from pg_roles where rolname = 'goship_assistant_visiteur') then
      execute format('revoke all on sequence %s from goship_assistant_visiteur', s);
    end if;
  end loop;
end
$fermer$;


-- -----------------------------------------------------------------------------
-- 4. Immuabilité et états (même depuis le SQL Editor)
-- -----------------------------------------------------------------------------

-- Un changement noté : ni modifié ni effacé.
create or replace function public.synchro_immuable()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  perform public.erreur_metier('KNOWLEDGE_RECORD_LOCKED',
    'Un changement noté ou une proposition ne se modifie ni ne s''efface.');
  return null;
end;
$$;
drop trigger if exists connaissances_changements_immuable on public.connaissances_changements;
create trigger connaissances_changements_immuable
  before update or delete on public.connaissances_changements
  for each row execute function public.synchro_immuable();
drop trigger if exists connaissances_changements_immuable_vider on public.connaissances_changements;
create trigger connaissances_changements_immuable_vider
  before truncate on public.connaissances_changements
  for each statement execute function public.synchro_immuable();
drop trigger if exists connaissances_propositions_immuable_vider on public.connaissances_propositions;
create trigger connaissances_propositions_immuable_vider
  before truncate on public.connaissances_propositions
  for each statement execute function public.synchro_immuable();

-- Une nouvelle proposition naît ouverte, sans réponse.
create or replace function public.synchro_proposition_nouvelle()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.etat <> 'ouverte' or new.traitee_le is not null or new.traitee_par is not null
     or new.version_reponse is not null or new.motif is not null or new.reference_decision is not null then
    perform public.erreur_metier('INVALID_TRANSITION', 'Une proposition naît ouverte.');
  end if;
  new.cree_le := now();
  return new;
end;
$$;
drop trigger if exists connaissances_propositions_nouvelle on public.connaissances_propositions;
create trigger connaissances_propositions_nouvelle
  before insert on public.connaissances_propositions
  for each row execute function public.synchro_proposition_nouvelle();

-- Une proposition existante : son contenu ne change pas ; son état passe une fois
-- d'« ouverte » à « traitee » ou « sans_suite », par la fonction de l'équipe seulement.
create or replace function public.synchro_proposition_transition()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_mobiles text[] := array['etat', 'version_reponse', 'traitee_le', 'traitee_par', 'motif', 'reference_decision'];
begin
  if tg_op = 'DELETE' then
    perform public.erreur_metier('KNOWLEDGE_RECORD_LOCKED', 'Une proposition ne s''efface pas : on la traite.');
  end if;
  if (to_jsonb(new) - v_mobiles) is distinct from (to_jsonb(old) - v_mobiles) then
    perform public.erreur_metier('KNOWLEDGE_RECORD_LOCKED', 'Le contenu d''une proposition ne change pas.');
  end if;
  if coalesce(current_setting('goship.synchro_transition', true), '') <> 'oui' then
    perform public.erreur_metier('INVALID_TRANSITION',
      'Une proposition ne se traite que par connaissance_proposition_traiter.');
  end if;
  if not (old.etat = 'ouverte' and new.etat in ('traitee', 'sans_suite')) then
    perform public.erreur_metier('INVALID_TRANSITION', format('Passage interdit : %s vers %s.', old.etat, new.etat));
  end if;
  return new;
end;
$$;
drop trigger if exists connaissances_propositions_transition on public.connaissances_propositions;
create trigger connaissances_propositions_transition
  before update or delete on public.connaissances_propositions
  for each row execute function public.synchro_proposition_transition();


-- -----------------------------------------------------------------------------
-- 5. Noter un changement — la SEULE fonction du rôle technique
--
-- Reçoit le lot écrit par « synchro.py lot » : { moteur, origine, reference,
-- avant, apres, catalogue, changements: [...], propositions: [...] }. Tout est
-- vérifié ici, clé par clé ; rien d'autre n'est accepté. Une fiche ou un module
-- que cette base ne connaît pas est rendu dans « hors_base » (rien n'est créé).
-- Une règle métier changée dont aucune fiche ne parle devient une proposition
-- « regle » : écrire une fiche, avec la décision du propriétaire.
-- N'écrit QUE dans connaissances_changements, connaissances_propositions et le
-- journal d'audit.
-- -----------------------------------------------------------------------------
create or replace function public.connaissances_noter_changement(p_lot jsonb)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_empreinte text;
  v_id bigint;
  v_changements jsonb := '[]'::jsonb;
  c jsonb;
  p jsonb;
  x jsonb;
  v_causes jsonb;
  v_passages jsonb;
  v_type text;
  v_cible text;
  v_langue text;
  v_classe text;
  v_decision boolean;
  v_version bigint;
  v_hors_base jsonb := '[]'::jsonb;
  v_regles jsonb := '{}'::jsonb;
  v_crees integer := 0;
  v_decisions integer := 0;
  v_ordre text[] := array['atelier', 'technique', 'procedure', 'suppression', 'regle_metier'];
  v_cle text;
begin
  -- La forme du lot
  if p_lot is null or jsonb_typeof(p_lot) <> 'object'
     or exists (select 1 from jsonb_object_keys(p_lot) k
                 where k not in ('moteur', 'origine', 'reference', 'avant', 'apres', 'catalogue',
                                 'changements', 'propositions'))
     or jsonb_typeof(p_lot -> 'changements') is distinct from 'array'
     or jsonb_typeof(p_lot -> 'propositions') is distinct from 'array' then
    perform public.erreur_metier('INVALID_BATCH',
      'Lot : moteur, origine, reference, avant, apres, catalogue, changements, propositions.');
  end if;
  if jsonb_array_length(p_lot -> 'changements') > 5000 or jsonb_array_length(p_lot -> 'propositions') > 1000 then
    perform public.erreur_metier('INVALID_BATCH', '5 000 changements et 1 000 propositions au plus par lot.');
  end if;

  -- Le même lot, noté deux fois, rend le même changement (la CI peut rejouer un job)
  v_empreinte := encode(sha256(convert_to(p_lot::text, 'UTF8')), 'hex');
  perform pg_advisory_xact_lock(hashtextextended('goship-synchro:' || v_empreinte, 0));
  select id into v_id from public.connaissances_changements where empreinte = v_empreinte;
  if v_id is not null then
    return jsonb_build_object('changement', v_id, 'deja', true,
      'propositions', (select count(*) from public.connaissances_propositions where changement_id = v_id));
  end if;

  -- Les changements : seulement leurs clés connues, jamais un contenu
  for c in select * from jsonb_array_elements(p_lot -> 'changements') loop
    if jsonb_typeof(c) <> 'object'
       or coalesce(c ->> 'categorie', '') !~ '^[a-z_]{2,30}$'
       or coalesce(c ->> 'genre', '') !~ '^[a-z_]{2,30}$'
       -- une référence peut être un texte du tableau de bord : court, sans caractère de contrôle
       or length(coalesce(c ->> 'reference', '')) not between 1 and 200 or c ->> 'reference' ~ '[[:cntrl:]]'
       or coalesce(c ->> 'nature', '') not in ('ajout', 'retrait', 'modification')
       or (c ? 'sujet' and coalesce(c ->> 'sujet', '') !~ '^[a-z_]{2,30}$')
       or (c ? 'fiches_touchees' and jsonb_typeof(c -> 'fiches_touchees') <> 'number') then
      perform public.erreur_metier('INVALID_BATCH', 'Changement illisible : categorie, genre, reference, nature.');
    end if;
    v_changements := v_changements || jsonb_build_array(jsonb_strip_nulls(jsonb_build_object(
      'categorie', c ->> 'categorie', 'genre', c ->> 'genre', 'reference', c ->> 'reference',
      'nature', c ->> 'nature', 'sujet', c ->> 'sujet',
      'fiches_touchees', (c ->> 'fiches_touchees')::integer)));
    -- une règle métier dont aucune fiche ne parle : une proposition « écrire la fiche »
    if c ->> 'categorie' = 'regle_metier' and coalesce((c ->> 'fiches_touchees')::integer, 0) = 0 then
      v_cle := lower(coalesce(c ->> 'sujet', regexp_replace(c ->> 'reference', '^public\.|\(.*$', '', 'g')));
      if v_cle ~ '^[a-z][a-z0-9_.()-]{1,120}$' then
        v_regles := jsonb_set(v_regles, array[v_cle],
          coalesce(v_regles -> v_cle, '[]'::jsonb) || jsonb_build_array(jsonb_build_object(
            'categorie', c ->> 'categorie', 'genre', c ->> 'genre', 'reference', c ->> 'reference',
            'nature', c ->> 'nature', 'classe', 'regle_metier')));
      end if;
    end if;
  end loop;

  begin
    insert into public.connaissances_changements (empreinte, origine, reference, avant, apres, moteur, catalogue,
                                                  changements, resume)
    values (v_empreinte, p_lot ->> 'origine', p_lot ->> 'reference', p_lot ->> 'avant', p_lot ->> 'apres',
            p_lot ->> 'moteur', p_lot ->> 'catalogue', v_changements, '{}'::jsonb)
    returning id into v_id;
  exception when check_violation or not_null_violation then
    perform public.erreur_metier('INVALID_BATCH',
      'Lot : origine (pull_request, push, manuel, essai), avant, apres, moteur (6.1), catalogue (compare, non_compare, non_demande).');
  end;

  -- Les propositions du moteur
  for p in select * from jsonb_array_elements(p_lot -> 'propositions') loop
    if jsonb_typeof(p) <> 'object'
       or exists (select 1 from jsonb_object_keys(p) k
                   where k not in ('type', 'id', 'langue', 'classe', 'decision_requise', 'causes', 'passages'))
       or coalesce(p ->> 'type', '') not in ('fiche', 'module')
       or coalesce(p ->> 'id', '') !~ '^[a-z][a-z0-9_.()-]{1,120}$'
       or coalesce(p ->> 'langue', '') not in ('fr', 'en', 'es', 'ht')
       or not (coalesce(p ->> 'classe', '') = any (v_ordre))
       or jsonb_typeof(p -> 'decision_requise') is distinct from 'boolean'
       or jsonb_typeof(p -> 'causes') is distinct from 'array'
       or jsonb_array_length(p -> 'causes') not between 1 and 50
       or (p ? 'passages' and (jsonb_typeof(p -> 'passages') <> 'array' or jsonb_array_length(p -> 'passages') > 5)) then
      perform public.erreur_metier('INVALID_BATCH',
        'Proposition : type (fiche, module), id, langue, classe, decision_requise, causes (1 à 50), passages (5 au plus).');
    end if;
    v_type := p ->> 'type';
    v_cible := p ->> 'id';
    v_langue := p ->> 'langue';
    -- Les causes : les clés d'un changement seulement ; la classe la plus grave l'emporte
    v_causes := '[]'::jsonb;
    v_classe := p ->> 'classe';
    for x in select * from jsonb_array_elements(p -> 'causes') loop
      if jsonb_typeof(x) <> 'object'
         or coalesce(x ->> 'categorie', '') !~ '^[a-z_]{2,30}$'
         or coalesce(x ->> 'genre', '') !~ '^[a-z_]{2,30}$'
         or length(coalesce(x ->> 'reference', '')) not between 1 and 200 or x ->> 'reference' ~ '[[:cntrl:]]'
         or coalesce(x ->> 'nature', '') not in ('ajout', 'retrait', 'modification')
         or not (coalesce(x ->> 'classe', '') = any (v_ordre)) then
        perform public.erreur_metier('INVALID_BATCH', 'Cause illisible : categorie, genre, reference, nature, classe.');
      end if;
      v_causes := v_causes || jsonb_build_array(jsonb_build_object(
        'categorie', x ->> 'categorie', 'genre', x ->> 'genre', 'reference', x ->> 'reference',
        'nature', x ->> 'nature', 'classe', x ->> 'classe'));
      if array_position(v_ordre, x ->> 'classe') > array_position(v_ordre, v_classe) then
        v_classe := x ->> 'classe';
      end if;
    end loop;
    -- La décision : jamais baissée. Une règle métier parmi les causes la pose d'office.
    v_decision := (p ->> 'decision_requise')::boolean or v_classe = 'regle_metier'
                  or exists (select 1 from jsonb_array_elements(v_causes) y
                              where y ->> 'categorie' = 'regle_metier' or y ->> 'classe' = 'regle_metier');
    -- Les passages : des lignes de la fiche (300 caractères au plus), sans contrôle de sens
    v_passages := '[]'::jsonb;
    for x in select * from jsonb_array_elements(coalesce(p -> 'passages', '[]'::jsonb)) loop
      if jsonb_typeof(x) <> 'string' then
        perform public.erreur_metier('INVALID_BATCH', 'Un passage est un texte.');
      end if;
      v_passages := v_passages || jsonb_build_array(left(x #>> '{}', 300));
    end loop;

    -- La cible existe-t-elle dans CETTE base ? Sinon : hors_base, rien n'est créé.
    v_version := null;
    if v_type = 'fiche' then
      if exists (select 1 from public.connaissances where id = v_cible) then
        select id into v_version from public.connaissances_versions
         where fiche = v_cible and langue = v_langue and statut <> 'REJECTED' order by numero desc limit 1;
      else
        v_hors_base := v_hors_base || jsonb_build_array(jsonb_build_object('type', v_type, 'id', v_cible));
        continue;
      end if;
    else
      -- La formation est facultative dans une base : lue par EXECUTE
      if to_regclass('public.formation_modules') is not null then
        execute 'select id from public.formation_modules where code = $1 and langue = $2 order by numero desc limit 1'
          into v_version using v_cible, v_langue;
      end if;
      if v_version is null then
        v_hors_base := v_hors_base || jsonb_build_array(jsonb_build_object('type', v_type, 'id', v_cible));
        continue;
      end if;
    end if;

    insert into public.connaissances_propositions (changement_id, cible_type, cible, langue, classe,
                                                   decision_requise, causes, passages, version_au_moment)
    values (v_id, v_type, v_cible, v_langue, v_classe, v_decision, v_causes, v_passages, v_version)
    on conflict do nothing;
    if found then
      v_crees := v_crees + 1;
      v_decisions := v_decisions + case when v_decision then 1 else 0 end;
    end if;
  end loop;

  -- Les règles métier sans fiche
  for v_cle in select jsonb_object_keys(v_regles) loop
    insert into public.connaissances_propositions (changement_id, cible_type, cible, langue, classe,
                                                   decision_requise, causes)
    values (v_id, 'regle', v_cle, null, 'regle_metier', true, v_regles -> v_cle)
    on conflict do nothing;
    if found then
      v_crees := v_crees + 1;
      v_decisions := v_decisions + 1;
    end if;
  end loop;

  perform set_config('goship.motif', 'Changement noté par le moteur de synchronisation', true);
  perform public.auditer('connaissance.changement', 'connaissance_changement', v_id::text, null,
                         jsonb_build_object('origine', p_lot ->> 'origine', 'avant', p_lot ->> 'avant',
                                            'apres', p_lot ->> 'apres', 'changements', jsonb_array_length(v_changements),
                                            'propositions', v_crees, 'decisions_requises', v_decisions,
                                            'hors_base', jsonb_array_length(v_hors_base)));
  return jsonb_build_object('changement', v_id, 'deja', false, 'changements', jsonb_array_length(v_changements),
                            'propositions', v_crees, 'decisions_requises', v_decisions, 'hors_base', v_hors_base);
end;
$$;


-- -----------------------------------------------------------------------------
-- 6. Les fonctions de l'équipe (portes provisoires de connaissance_droit, K2)
-- -----------------------------------------------------------------------------

-- Ce que le moteur a noté : les derniers changements, et les propositions d'un
-- état (ouvertes par défaut), décisions requises d'abord.
create or replace function public.connaissances_synchro(p_etat text default 'ouverte', p_limite integer default 50)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_limite integer := least(greatest(coalesce(p_limite, 50), 1), 200);
begin
  perform public.connaissance_exiger('voir');
  if coalesce(p_etat, '') not in ('ouverte', 'traitee', 'sans_suite') then
    perform public.erreur_metier('INVALID_FILTER', 'État : ouverte, traitee ou sans_suite.');
  end if;
  return jsonb_build_object(
    'par_etat', coalesce((select jsonb_object_agg(etat, n) from (
        select etat, count(*) as n from public.connaissances_propositions group by etat) s), '{}'::jsonb),
    'decisions_ouvertes', (select count(*) from public.connaissances_propositions
                            where etat = 'ouverte' and decision_requise),
    'changements', coalesce((select jsonb_agg(jsonb_build_object(
        'changement', c.id, 'origine', c.origine, 'reference', c.reference, 'avant', c.avant, 'apres', c.apres,
        'moteur', c.moteur, 'catalogue', c.catalogue, 'note_le', c.note_le,
        'changements', jsonb_array_length(c.changements),
        'propositions', (select count(*) from public.connaissances_propositions p where p.changement_id = c.id))
        order by c.id desc)
      from (select * from public.connaissances_changements order by id desc limit 10) c), '[]'::jsonb),
    'propositions', coalesce((select jsonb_agg(jsonb_build_object(
        'proposition', p.id, 'changement', p.changement_id, 'cible_type', p.cible_type, 'cible', p.cible,
        'langue', p.langue, 'classe', p.classe, 'decision_requise', p.decision_requise, 'causes', p.causes,
        'passages', p.passages, 'version_au_moment', p.version_au_moment, 'etat', p.etat,
        'version_reponse', p.version_reponse, 'traitee_le', p.traitee_le, 'motif', p.motif,
        'reference_decision', p.reference_decision, 'cree_le', p.cree_le,
        'sensibilite', (select k.sensibilite from public.connaissances k
                         where p.cible_type = 'fiche' and k.id = p.cible),
        -- incrément 3 : où en est la version qui répond, et la fiche est-elle servie ICI ?
        'version_reponse_statut', case when p.cible_type in ('fiche', 'regle') and p.version_reponse is not null
                                       then (select x.statut from public.connaissances_versions x
                                              where x.id = p.version_reponse) end,
        'servable_ici', case when p.cible_type = 'fiche'
                                  and exists (select 1 from public.connaissances k where k.id = p.cible)
                             then public.connaissance_servable(p.cible) end)
        order by p.decision_requise desc, p.id)
      from (select * from public.connaissances_propositions where etat = p_etat
             order by decision_requise desc, id limit v_limite) p), '[]'::jsonb),
    'lu_le', now());
end;
$$;

-- Traiter une proposition :
--   « traitee »    : une version qui y répond, créée APRÈS le constat — de la même fiche
--                    et de la même langue (fiche), du même module et de la même langue
--                    (module), ou de n'importe quelle fiche (règle sans fiche). Si une
--                    décision est requise, la version doit porter decision_requise (elle ne
--                    s'approuvera donc qu'avec la référence de la décision du propriétaire).
--                    Pour un module (qui n'a pas ce champ), la référence de décision est
--                    demandée ici.
--                    Une version de fiche doit passer les contrôles automatiques
--                    (connaissance_controler) : sinon VALIDATION_FAILED, avec la liste des
--                    contrôles en échec (incrément 3).
--   « sans_suite » : rien à changer ; motif obligatoire, et la référence de la décision
--                    écrite du propriétaire si une décision est requise.
-- Ne change JAMAIS le statut d'une version ni d'un module.
create or replace function public.connaissance_proposition_traiter(p_proposition bigint, p_action text,
                                                                   p_version bigint default null,
                                                                   p_motif text default null,
                                                                   p_reference_decision text default null)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  p public.connaissances_propositions;
  v public.connaissances_versions;
  v_note timestamptz;
  v_module record;
  v_motif text;
  v_ref text := nullif(btrim(coalesce(p_reference_decision, '')), '');
  v_echecs text;
begin
  perform public.connaissance_exiger('rediger');
  select * into p from public.connaissances_propositions where id = p_proposition for update;
  if p.id is null then
    perform public.erreur_metier('KNOWLEDGE_NOT_FOUND', 'Proposition introuvable.');
  end if;
  if p.etat <> 'ouverte' then
    perform public.erreur_metier('INVALID_TRANSITION', 'Cette proposition est déjà traitée.');
  end if;
  if v_ref is not null and v_ref !~ '^[A-Za-z0-9_./#: -]{5,200}$' then
    perform public.erreur_metier('DECISION_REQUIRED', 'Référence de décision illisible (5 à 200 caractères simples).');
  end if;
  select note_le into v_note from public.connaissances_changements where id = p.changement_id;

  if p_action = 'traitee' then
    if p_version is null then
      perform public.erreur_metier('VERSION_REQUIRED', 'Indiquez la version qui répond à la proposition.');
    end if;
    if p.cible_type in ('fiche', 'regle') then
      select * into v from public.connaissances_versions where id = p_version;
      if v.id is null or v.statut = 'REJECTED' or v.cree_le < v_note
         or (p.cible_type = 'fiche' and (v.fiche <> p.cible or v.langue <> p.langue)) then
        perform public.erreur_metier('VERSION_MISMATCH',
          'La version doit être de cette fiche et de cette langue, créée après le constat, et non refusée.');
      end if;
      if p.decision_requise and not v.decision_requise then
        perform public.erreur_metier('DECISION_REQUIRED',
          'Une règle métier a changé : la version qui répond doit porter « décision requise ».');
      end if;
      -- Incrément 3 : les contrôles automatiques de la base, rejoués maintenant (le registre
      -- des faits et l'environnement ont pu changer depuis la rédaction). Les verdicts de ce
      -- passage sont annulés avec l'erreur : la phrase les nomme.
      if not public.connaissance_controler(v.id) then
        select string_agg(distinct x.controle, ', ') into v_echecs
          from public.connaissances_validations x
         where x.version_id = v.id and x.verdict = 'echec' and x.survenu_le = now();
        perform public.erreur_metier('VALIDATION_FAILED',
          left('La version ne passe pas les contrôles automatiques (' || coalesce(v_echecs, '?')
               || ') : corrigez-la, puis répondez avec la nouvelle version.', 300));
      end if;
    else
      if to_regclass('public.formation_modules') is null then
        perform public.erreur_metier('VERSION_MISMATCH', 'La formation n''est pas installée dans cette base.');
      end if;
      execute 'select id, code, langue, statut, importe_le from public.formation_modules where id = $1'
        into v_module using p_version;
      if v_module.id is null or v_module.code <> p.cible or v_module.langue <> p.langue
         or v_module.importe_le < v_note or v_module.statut = 'RETIRE' then
        perform public.erreur_metier('VERSION_MISMATCH',
          'Le module doit être ce module, dans cette langue, importé après le constat, et non retiré.');
      end if;
      if p.decision_requise and v_ref is null then
        perform public.erreur_metier('DECISION_REQUIRED',
          'Une règle métier a changé : la référence de la décision écrite du propriétaire est obligatoire.');
      end if;
    end if;
    v_motif := public.connaissance_motif(p_motif, false);
  elsif p_action = 'sans_suite' then
    if p_version is not null then
      perform public.erreur_metier('INVALID_TRANSITION', '« Sans suite » ne désigne pas de version.');
    end if;
    v_motif := public.connaissance_motif(p_motif, true);
    if p.decision_requise and v_ref is null then
      perform public.erreur_metier('DECISION_REQUIRED',
        'Une règle métier a changé : « sans suite » demande la référence de la décision écrite du propriétaire.');
    end if;
  else
    perform public.erreur_metier('INVALID_TRANSITION', 'Action : traitee ou sans_suite.');
  end if;

  perform set_config('goship.synchro_transition', 'oui', true);
  update public.connaissances_propositions set
    etat = p_action, version_reponse = p_version, traitee_le = now(), traitee_par = auth.uid(),
    motif = v_motif, reference_decision = v_ref
  where id = p.id
  returning * into p;
  perform set_config('goship.synchro_transition', '', true);

  perform set_config('goship.motif', coalesce(v_motif, 'Proposition traitée'), true);
  perform public.auditer('connaissance.proposition', 'connaissance_proposition', p.id::text, null,
                         jsonb_build_object('etat', p.etat, 'cible_type', p.cible_type, 'cible', p.cible,
                                            'version', p.version_reponse, 'decision', p.reference_decision));
  return jsonb_build_object('proposition', p.id, 'etat', p.etat, 'version_reponse', p.version_reponse);
end;
$$;

-- La surveillance (incrément 4) : ce qu'une personne doit regarder, en une lecture.
-- Lecture seule ; aucune donnée de client ; mêmes portes que la lecture des propositions.
--   p_jours_proposition : une proposition ouverte (ou une version soumise) depuis plus
--                         longtemps est signalée (1 à 365, 14 par défaut) ;
--   p_jours_revue       : une version vérifiée en vigueur non revue depuis plus longtemps
--                         est signalée (1 à 3650, 180 par défaut).
create or replace function public.connaissances_surveillance(p_jours_proposition integer default 14,
                                                             p_jours_revue integer default 180)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_prop interval;
  v_revue interval;
  r jsonb;
begin
  perform public.connaissance_exiger('voir');
  if p_jours_proposition is null or p_jours_proposition not between 1 and 365
     or p_jours_revue is null or p_jours_revue not between 1 and 3650 then
    perform public.erreur_metier('INVALID_FILTER', 'Seuils : 1 à 365 jours (propositions), 1 à 3650 (revue).');
  end if;
  v_prop := make_interval(days => p_jours_proposition);
  v_revue := make_interval(days => p_jours_revue);

  with en_vigueur as (
    select v.* from public.connaissances_versions v
     where v.statut = 'VERIFIED' and v.en_vigueur_le <= now()
  )
  select jsonb_build_object(
    'seuils', jsonb_build_object('proposition_jours', p_jours_proposition, 'revue_jours', p_jours_revue),
    -- vérifiée mais pas servie ici : une dépendance obligatoire manque dans cet environnement
    'suspendues_ici', coalesce((
      select jsonb_agg(jsonb_build_object(
               'fiche', c.id, 'versions', (select jsonb_agg(e.id order by e.id) from en_vigueur e where e.fiche = c.id),
               'absentes', (select jsonb_agg(d.genre || ':' || d.reference order by d.genre, d.reference)
                              from public.connaissances_dependances d
                             where d.fiche = c.id and d.obligatoire
                               and not public.connaissance_dependance_presente(d.genre, d.reference, d.presente)))
             order by c.id)
        from public.connaissances c
       where exists (select 1 from en_vigueur e where e.fiche = c.id)
         and not public.connaissance_servable(c.id)), '[]'::jsonb),
    -- servie alors que le code dont elle parle a changé et que personne n'a encore répondu
    'en_conflit', coalesce((
      select jsonb_agg(jsonb_build_object(
               'fiche', e.fiche, 'langue', e.langue, 'version', e.id,
               'propositions', (select jsonb_agg(p.id order by p.id) from public.connaissances_propositions p
                                 where p.etat = 'ouverte' and p.cible_type = 'fiche' and p.cible = e.fiche
                                   and p.langue = e.langue),
               'decision_requise', exists (select 1 from public.connaissances_propositions p
                                            where p.etat = 'ouverte' and p.cible_type = 'fiche' and p.cible = e.fiche
                                              and p.langue = e.langue and p.decision_requise))
             order by e.fiche, e.langue)
        from en_vigueur e
       where exists (select 1 from public.connaissances_propositions p
                      where p.etat = 'ouverte' and p.cible_type = 'fiche' and p.cible = e.fiche
                        and p.langue = e.langue)), '[]'::jsonb),
    'propositions_anciennes', coalesce((
      select jsonb_agg(jsonb_build_object(
               'proposition', p.id, 'cible_type', p.cible_type, 'cible', p.cible, 'langue', p.langue,
               'classe', p.classe, 'decision_requise', p.decision_requise,
               'ouverte_depuis_jours', extract(day from now() - p.cree_le)::integer)
             order by p.cree_le, p.id)
        from public.connaissances_propositions p
       where p.etat = 'ouverte' and p.cree_le < now() - v_prop), '[]'::jsonb),
    'decisions_en_attente', (select count(*) from public.connaissances_propositions
                              where etat = 'ouverte' and decision_requise),
    'soumises_en_attente', coalesce((
      select jsonb_agg(jsonb_build_object('fiche', v.fiche, 'langue', v.langue, 'version', v.id,
                                          'soumise_depuis_jours', extract(day from now() - v.soumis_le)::integer)
             order by v.soumis_le, v.id)
        from public.connaissances_versions v
       where v.statut = 'PENDING_VALIDATION' and v.soumis_le < now() - v_prop), '[]'::jsonb),
    'non_revues', coalesce((
      select jsonb_agg(jsonb_build_object('fiche', e.fiche, 'langue', e.langue, 'version', e.id,
                                          'verifiee_depuis_jours', extract(day from now() - e.verifie_le)::integer)
             order by e.verifie_le, e.id)
        from en_vigueur e
       where e.verifie_le < now() - v_revue), '[]'::jsonb),
    'lu_le', now())
  into r;
  return r || jsonb_build_object('a_regarder',
    jsonb_array_length(r -> 'suspendues_ici') + jsonb_array_length(r -> 'en_conflit')
    + jsonb_array_length(r -> 'propositions_anciennes') + jsonb_array_length(r -> 'soumises_en_attente')
    + jsonb_array_length(r -> 'non_revues'));
end;
$$;


-- -----------------------------------------------------------------------------
-- 7. Les droits. Tout à personne d'abord (les privilèges par défaut de Supabase
--    ouvrent toute fonction créée par « postgres » aux rôles d'API, service_role
--    compris), puis le strict nécessaire.
-- -----------------------------------------------------------------------------
do $droits$
declare
  f text;
  r text;
begin
  foreach f in array array[
    'synchro_immuable()', 'synchro_proposition_nouvelle()', 'synchro_proposition_transition()',
    'connaissances_noter_changement(jsonb)', 'connaissances_synchro(text, integer)',
    'connaissance_proposition_traiter(bigint, text, bigint, text, text)',
    'connaissances_surveillance(integer, integer)'] loop
    foreach r in array array['public', 'anon', 'authenticated', 'service_role', 'goship_assistant',
                             'goship_assistant_visiteur', 'goship_connaissances_import',
                             'goship_connaissances_synchro'] loop
      if r = 'public' or exists (select 1 from pg_roles where rolname = r) then
        execute format('revoke all on function public.%s from %s', f, r);
      end if;
    end loop;
  end loop;
  -- L'équipe : la porte est dans chaque fonction (connaissance_droit)
  grant execute on function public.connaissances_synchro(text, integer) to authenticated;
  grant execute on function public.connaissance_proposition_traiter(bigint, text, bigint, text, text) to authenticated;
  grant execute on function public.connaissances_surveillance(integer, integer) to authenticated;
end
$droits$;
-- Le rôle technique : sa seule fonction
grant execute on function public.connaissances_noter_changement(jsonb) to goship_connaissances_synchro;


-- -----------------------------------------------------------------------------
-- 8. Contrôle — attendu : 2|2|0|0|1|0|0
--    tables | rls | regles | droits_api (tables et compteurs) | fonctions_du_role |
--    fonctions_ouvertes_aux_visiteurs | droits_de_l_assistant_sur_ces_tables
-- -----------------------------------------------------------------------------
select (select count(*) from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r'
           and relname in ('connaissances_changements', 'connaissances_propositions')) as tables,
       (select count(*) from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r'
           and relname in ('connaissances_changements', 'connaissances_propositions') and relrowsecurity) as rls,
       (select count(*) from pg_policies where schemaname = 'public'
           and tablename in ('connaissances_changements', 'connaissances_propositions')) as regles,
       (select count(*) from pg_class c cross join (values ('anon'), ('authenticated'), ('service_role'),
                                                           ('goship_connaissances_import'),
                                                           ('goship_connaissances_synchro')) r(role)
         where c.relnamespace = 'public'::regnamespace
           and (c.relname in ('connaissances_changements', 'connaissances_propositions')
                or c.relname in ('connaissances_changements_id_seq', 'connaissances_propositions_id_seq'))
           and ((c.relkind = 'r' and has_table_privilege(r.role, c.oid, 'select, insert, update, delete, truncate'))
                or (c.relkind = 'S' and has_sequence_privilege(r.role, c.oid, 'usage, select, update'))))
         as droits_api,
       (select count(*) from pg_proc p where p.pronamespace = 'public'::regnamespace
           and has_function_privilege('goship_connaissances_synchro', p.oid, 'execute')
           and not has_function_privilege('anon', p.oid, 'execute')) as fonctions_du_role,
       (select count(*) from pg_proc p where p.pronamespace = 'public'::regnamespace
           and p.proname in ('connaissances_noter_changement', 'connaissances_synchro', 'connaissance_proposition_traiter',
                             'connaissances_surveillance')
           and has_function_privilege('anon', p.oid, 'execute')) as fonctions_ouvertes_aux_visiteurs,
       (select count(*) from pg_class c where c.relnamespace = 'public'::regnamespace
           and c.relname in ('connaissances_changements', 'connaissances_propositions')
           and has_table_privilege('goship_assistant', c.oid, 'select, insert, update, delete, truncate'))
         as droits_de_l_assistant_sur_ces_tables;
