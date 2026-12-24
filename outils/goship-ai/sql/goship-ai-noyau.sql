-- =============================================================================
-- GoShip AI — Phase 1 : le noyau dans la base (15/12/2026)
--
-- ⚠ CANDIDAT DE DÉVELOPPEMENT. Autorisation du propriétaire du 15/12/2026 :
-- « Phase 1 sans fournisseur d'IA, sur base jetable ». Ce fichier n'est PAS
-- dans outils/migrations.txt et ne s'exécute ni en préproduction ni en
-- production. Seul le banc outils/essais-services/essai-goship-ai.py l'installe,
-- sur une base PostgreSQL jetable, après toute la chaîne.
--
-- Ce que le fichier ajoute, sans rien retirer ni réécrire de l'existant :
--   - un rôle PostgreSQL sans connexion, goship_assistant, qui ne peut appeler
--     que le catalogue de l'assistant (aucune table, aucune autre fonction que
--     celles qu'un visiteur a déjà) ;
--   - quatre tables fermées : réglages, conversations, messages, journal ;
--   - le catalogue (ouvrir et clore un tour, journaliser, chercher dans les
--     connaissances, lire ses propres permissions) ;
--   - deux fonctions pour l'équipe (santé, réglages) ;
--   - une fonction « avant requête » pour PostgREST, qui fait passer une
--     requête de l'assistant du rôle du compte connecté au rôle goship_assistant
--     (jamais l'inverse), et qui ne fait RIEN tant qu'elle n'est pas déclarée
--     dans la configuration de PostgREST ;
--   - un déclencheur qui efface les conversations quand le client supprime son
--     compte.
--
-- Phase 5 (candidat, autorisée « base jetable et mode démo », même règle : jamais en
-- préproduction ni en production sans autorisation nommée) : le canal des
-- VISITEURS non connectés. Un troisième contexte, « visiteur », atteint par le
-- rôle anon avec l'en-tête x-goship-assistant: visiteur ET un identifiant
-- d'installation (x-goship-visiteur) ; il descend vers un second rôle sans
-- connexion, goship_assistant_visiteur, qui n'a que quatre fonctions du
-- catalogue (ouvrir, clore, journaliser, chercher les fiches PUBLIQUES). Le canal
-- naît ÉTEINT (assistant_reglages.visiteurs_actif) ; quotas par installation,
-- par adresse (empreinte du jour, jamais l'adresse) et plafond global par heure ;
-- conversations des visiteurs effacées après visiteur_conservation_jours.
-- L'identité d'un tour est assistant_moi() : le compte connecté, ou
-- l'installation du visiteur. Les données d'un client, les dossiers de support
-- et le suivi public : goship-ai-client.sql.
--
-- Pourquoi un rôle à part (docs/goship-ai/GOSHIP-AI-SECURITY-MODEL.md) : le
-- cahier interdit à l'assistant toute écriture opérationnelle, « par des
-- contrôles techniques, pas par des consignes ». La fonction Edge appelle la
-- base avec le jeton du compte connecté (auth.uid(), peut(), la double
-- authentification s'appliquent sans copie) ET l'en-tête x-goship-assistant :
-- la fonction avant requête change alors le rôle en goship_assistant. Le
-- catalogue n'est ouvert qu'à ce rôle ; ce rôle n'a aucun droit sur les tables.
-- Une Edge qui oublierait l'en-tête serait refusée par la base, pas ouverte.
--
-- Rejouable : create … if not exists, create or replace, aucune suppression de
-- donnée. Passe aussi sous un compte CREATEROLE non super-utilisateur (comme
-- « postgres » dans le SQL Editor de Supabase).
--
-- Contenu :
--    1. garde : la chaîne est-elle à jour ?
--    2. le rôle goship_assistant
--    3. les tables (fermées)
--    4. les aides internes (ouvertes à personne)
--    5. le catalogue de l'assistant (goship_assistant seulement)
--    6. santé et réglages (l'équipe, par permission)
--    7. la fonction « avant requête » de PostgREST
--    8. l'effacement avec le compte
--    9. les droits
--   10. contrôle
-- =============================================================================


-- -----------------------------------------------------------------------------
-- 1. Garde
-- -----------------------------------------------------------------------------
do $garde$
begin
  if to_regprocedure('public.peut(text, uuid)') is null
     or to_regprocedure('public.exiger_permission(text, uuid)') is null
     or to_regprocedure('public.erreur_metier(text, text)') is null
     or to_regprocedure('public.mes_permissions()') is null
     or to_regprocedure('public.auditer(text, text, text, jsonb, jsonb)') is null
     or to_regprocedure('public.session_double_auth_ok()') is null
     or not exists (select 1 from information_schema.columns
                     where table_schema = 'public' and table_name = 'clients' and column_name = 'supprime_le')
     -- Les rôles d'API de Supabase : le fichier leur retire ses objets par leur nom
     or (select count(*) from pg_roles where rolname in ('anon', 'authenticated', 'service_role')) < 3 then
    raise exception 'Base incomplète : exécutez d''abord toute la chaîne (outils/migrations.txt), puis ce fichier.';
  end if;
  if current_setting('server_version_num')::int < 160000 then
    raise exception 'GoShip AI demande PostgreSQL 16 ou plus (GRANT … WITH INHERIT FALSE, SET TRUE).';
  end if;
end;
$garde$;


-- -----------------------------------------------------------------------------
-- 2. Le rôle goship_assistant
--    Sans connexion, sans héritage. Les attributs super-utilisateur, BYPASSRLS,
--    CREATEROLE… ne sont pas nommés (le SQL Editor de Supabase refuse de les
--    nommer, même éteints) : un rôle créé ainsi ne les a pas, le contrôle le
--    vérifie.
-- -----------------------------------------------------------------------------
do $role$
begin
  if not exists (select 1 from pg_roles where rolname = 'goship_assistant') then
    create role goship_assistant nologin noinherit;
  end if;
end;
$role$;
alter role goship_assistant nologin noinherit;

comment on role goship_assistant is
  'GoShip AI (Phase 1, candidat) : n''appelle que le catalogue assistant_*. Atteint seulement par la fonction avant requête de PostgREST, depuis le rôle authenticated.';

-- Ce qu'il aurait pu recevoir par erreur lui est repris, objet par objet (même
-- méthode que supabase-import-stores.sql).
do $reprendre$
declare
  r record;
  moi oid := (select oid from pg_roles where rolname = 'goship_assistant');
begin
  for r in
    select c.oid::regclass::text as nom, case when c.relkind = 'S' then 'sequence' else 'table' end as genre
      from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relkind in ('r', 'p', 'v', 'm', 'f', 'S')
       and exists (select 1 from aclexplode(c.relacl) a where a.grantee = moi)
  loop
    execute format('revoke all on %s %s from goship_assistant', r.genre, r.nom);
  end loop;
  for r in
    select p.oid::regprocedure::text as nom
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public'
       and exists (select 1 from aclexplode(p.proacl) a where a.grantee = moi)
  loop
    execute format('revoke all on function %s from goship_assistant', r.nom);
  end loop;
end
$reprendre$;

-- Le schéma public seulement. Rien du schéma auth : le catalogue lit auth.uid() avec les
-- droits de son propriétaire (security definer).
grant usage on schema public to goship_assistant;

-- Le compte connecté peut DESCENDRE vers goship_assistant (SET), sans en hériter les
-- droits (INHERIT FALSE) : appeler le catalogue exige donc de changer de rôle, ce que
-- seule la fonction avant requête fait, à la demande de l'en-tête de l'assistant.
grant goship_assistant to authenticated with inherit false, set true;

-- Phase 5 : le rôle des visiteurs. Même forme (sans connexion, sans héritage) ; le
-- visiteur (anon) peut y DESCENDRE sans en hériter. Il ne reçoit que quatre
-- fonctions du catalogue (§9) : aucun outil de données, aucune écriture métier.
do $role_visiteur$
begin
  if not exists (select 1 from pg_roles where rolname = 'goship_assistant_visiteur') then
    create role goship_assistant_visiteur nologin noinherit;
  end if;
end;
$role_visiteur$;
alter role goship_assistant_visiteur nologin noinherit;
comment on role goship_assistant_visiteur is
  'GoShip AI (Phase 5, candidat) : le canal des visiteurs non connectés. Atteint seulement par la fonction avant requête, depuis anon. Quatre fonctions du catalogue, fiches publiques seulement.';
do $reprendre_visiteur$
declare
  r record;
  moi oid := (select oid from pg_roles where rolname = 'goship_assistant_visiteur');
begin
  for r in
    select c.oid::regclass::text as nom, case when c.relkind = 'S' then 'sequence' else 'table' end as genre
      from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public' and c.relkind in ('r', 'p', 'v', 'm', 'f', 'S')
       and exists (select 1 from aclexplode(c.relacl) a where a.grantee = moi)
  loop
    execute format('revoke all on %s %s from goship_assistant_visiteur', r.genre, r.nom);
  end loop;
  for r in
    select p.oid::regprocedure::text as nom
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public'
       and exists (select 1 from aclexplode(p.proacl) a where a.grantee = moi)
  loop
    execute format('revoke all on function %s from goship_assistant_visiteur', r.nom);
  end loop;
end
$reprendre_visiteur$;
grant usage on schema public to goship_assistant_visiteur;
grant goship_assistant_visiteur to anon with inherit false, set true;


-- -----------------------------------------------------------------------------
-- 3. Les tables (fermées : RLS sans règle, aucun droit d'API)
-- -----------------------------------------------------------------------------

-- 3.1 Réglages : une seule ligne ; changés seulement par assistant_regler.
create table if not exists public.assistant_reglages (
  id                     boolean primary key default true check (id),
  actif                  boolean not null default true,
  message_longueur_max   integer not null default 2000 check (message_longueur_max between 100 and 8000),
  reponse_longueur_max   integer not null default 12000 check (reponse_longueur_max between 500 and 40000),
  tours_outils_max       integer not null default 4 check (tours_outils_max between 1 and 8),
  historique_messages    integer not null default 12 check (historique_messages between 2 and 50),
  messages_par_conversation integer not null default 200 check (messages_par_conversation between 10 and 1000),
  client_par_heure       integer not null default 20 check (client_par_heure between 1 and 1000),
  client_par_jour        integer not null default 100 check (client_par_jour between 1 and 10000),
  equipe_par_heure       integer not null default 60 check (equipe_par_heure between 1 and 1000),
  equipe_par_jour        integer not null default 400 check (equipe_par_jour between 1 and 10000),
  modifie_le             timestamptz not null default now(),
  modifie_par            uuid
);
insert into public.assistant_reglages (id) values (true) on conflict (id) do nothing;
comment on table public.assistant_reglages is
  'GoShip AI : limites et interrupteur général. Une ligne. Écrite seulement par assistant_regler (settings.manage, motif, journal_audit).';

-- 3.2 Conversations : un compte, un contexte. Aucune clé étrangère vers clients
-- (comme la comptabilité) ; l'effacement avec le compte est un déclencheur (§8).
create table if not exists public.assistant_conversations (
  id                  uuid primary key default gen_random_uuid(),
  contexte            text not null check (contexte in ('client', 'equipe', 'visiteur')),
  utilisateur_id      uuid not null,
  langue              text check (langue in ('fr', 'en', 'es', 'ht')),
  module              text check (module ~ '^[a-z][a-z0-9_-]{0,39}$'),
  ouverte_le          timestamptz not null default now(),
  derniere_activite_le timestamptz not null default now(),
  nb_messages         integer not null default 0
);
create index if not exists assistant_conversations_utilisateur_idx
  on public.assistant_conversations (utilisateur_id, contexte, derniere_activite_le desc);

-- 3.3 Messages. Le contenu est gardé pour donner au modèle la suite de la
-- conversation. Durée de conservation des comptes : décision du propriétaire attendue
-- (A6) ; en attendant, rien n'est purgé, sauf à la suppression du compte. Visiteurs :
-- section 6 ter (visiteur_conservation_jours, empreinte d'adresse retirée après un jour).
create table if not exists public.assistant_messages (
  id               bigint generated always as identity primary key,
  conversation_id  uuid not null references public.assistant_conversations (id) on delete cascade,
  utilisateur_id   uuid not null,
  contexte         text not null check (contexte in ('client', 'equipe', 'visiteur')),
  role             text not null check (role in ('utilisateur', 'assistant')),
  contenu          text not null default '' check (length(contenu) <= 40000),
  langue           text check (langue in ('fr', 'en', 'es', 'ht')),
  cle              text check (cle ~ '^[A-Za-z0-9_-]{8,80}$'),
  repond_a         bigint references public.assistant_messages (id) on delete cascade,
  outils           text[] not null default '{}',
  erreur_code      text check (erreur_code ~ '^[A-Z_]{3,40}$'),
  cree_le          timestamptz not null default now(),
  check ((role = 'utilisateur') = (repond_a is null))
);
create unique index if not exists assistant_messages_cle_idx
  on public.assistant_messages (conversation_id, cle) where cle is not null;
create unique index if not exists assistant_messages_reponse_idx
  on public.assistant_messages (repond_a) where repond_a is not null;
create index if not exists assistant_messages_conversation_idx
  on public.assistant_messages (conversation_id, id);
create index if not exists assistant_messages_quota_idx
  on public.assistant_messages (utilisateur_id, contexte, cree_le) where role = 'utilisateur';

-- 3.4 Journal : qui, quel contexte, quel événement, quel outil, quel résultat,
-- combien de temps. JAMAIS le contenu d'un message ni d'une donnée : les
-- paramètres d'un outil n'y laissent qu'une empreinte.
create table if not exists public.assistant_journal (
  id               bigint generated always as identity primary key,
  survenu_le       timestamptz not null default now(),
  utilisateur_id   uuid,
  contexte         text not null check (contexte in ('client', 'equipe', 'visiteur')),
  conversation_id  uuid,
  evenement        text not null check (evenement in ('tour', 'outil', 'refus', 'erreur', 'quota')),
  outil            text check (outil ~ '^[a-z][a-z0-9_]{0,39}$'),
  empreinte        text check (empreinte ~ '^[0-9a-f]{64}$'),
  resultat         text not null check (resultat ~ '^[A-Za-z_]{2,40}$'),
  duree_ms         integer check (duree_ms between 0 and 600000),
  lignes           integer check (lignes >= 0)
);
create index if not exists assistant_journal_date_idx on public.assistant_journal (survenu_le desc);

-- 3.5 Phase 5 : le contexte « visiteur » dans une base qui avait déjà ces tables
-- (projet d'essai) : la contrainte est remplacée par la même, élargie. Rien n'est
-- effacé ; une base neuve a déjà la bonne contrainte (rien ne change).
do $visiteur_contexte$
declare
  t text;
  c record;
begin
  foreach t in array array['assistant_conversations', 'assistant_messages', 'assistant_journal'] loop
    for c in
      select con.conname from pg_constraint con
       where con.conrelid = format('public.%I', t)::regclass and con.contype = 'c'
         and pg_get_constraintdef(con.oid) like '%contexte%'
         and pg_get_constraintdef(con.oid) not like '%visiteur%'
    loop
      execute format('alter table public.%I drop constraint %I', t, c.conname);
      execute format('alter table public.%I add constraint %I check (contexte in (''client'', ''equipe'', ''visiteur''))',
                     t, c.conname);
    end loop;
  end loop;
end
$visiteur_contexte$;

-- L'adresse d'un message de visiteur : 16 signes de l'empreinte (adresse + jour)
-- calculée par l'Edge ; jamais l'adresse elle-même. Sert au quota par adresse.
alter table public.assistant_messages add column if not exists adresse text
  check (adresse ~ '^[0-9a-f]{16}$');
create index if not exists assistant_messages_visiteurs_idx
  on public.assistant_messages (cree_le) where contexte = 'visiteur' and role = 'utilisateur';
create index if not exists assistant_messages_adresse_idx
  on public.assistant_messages (adresse, cree_le) where adresse is not null;
create index if not exists assistant_conversations_visiteurs_idx
  on public.assistant_conversations (derniere_activite_le) where contexte = 'visiteur';

-- Les réglages des visiteurs : le canal naît ÉTEINT ; l'administrateur l'allume
-- (assistant_regler, motif, journal_audit).
alter table public.assistant_reglages add column if not exists visiteurs_actif boolean not null default false;
alter table public.assistant_reglages add column if not exists visiteur_par_heure integer not null default 10
  check (visiteur_par_heure between 1 and 200);
alter table public.assistant_reglages add column if not exists visiteur_par_jour integer not null default 30
  check (visiteur_par_jour between 1 and 1000);
alter table public.assistant_reglages add column if not exists visiteur_adresse_par_heure integer not null default 30
  check (visiteur_adresse_par_heure between 1 and 2000);
alter table public.assistant_reglages add column if not exists visiteurs_par_heure integer not null default 300
  check (visiteurs_par_heure between 1 and 100000);
alter table public.assistant_reglages add column if not exists visiteur_conservation_jours integer not null default 30
  check (visiteur_conservation_jours between 1 and 365);

-- Fermées à tous les rôles d'API, service_role compris : chez Supabase, les privilèges
-- par défaut du schéma public lui donnent tout ce que « postgres » crée, et les
-- compteurs (séquences) des identifiants aux visiteurs et aux comptes connectés.
-- Seules les fonctions de l'assistant (security definer) touchent ces tables.
do $fermer$
declare
  t text;
  s text;
begin
  foreach t in array array['assistant_reglages', 'assistant_conversations', 'assistant_messages', 'assistant_journal'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on table public.%I from public, anon, authenticated, service_role, goship_assistant, goship_assistant_visiteur', t);
    s := pg_get_serial_sequence(format('public.%I', t), 'id');
    if s is not null then
      execute format('revoke all on sequence %s from public, anon, authenticated, service_role, goship_assistant, goship_assistant_visiteur', s);
    end if;
  end loop;
end
$fermer$;

-- Le journal ne se modifie ni ne s'efface (même règle que journal_audit) ; les
-- messages ne se réécrivent pas (ils s'effacent seulement avec la conversation).
create or replace function public.assistant_immuable()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  perform public.erreur_metier('ASSISTANT_RECORD_LOCKED',
    'Le journal et les messages de l''assistant ne se modifient pas.');
  return null;
end;
$$;
drop trigger if exists assistant_journal_immuable on public.assistant_journal;
create trigger assistant_journal_immuable
  before update or delete on public.assistant_journal
  for each row execute function public.assistant_immuable();
drop trigger if exists assistant_journal_immuable_vider on public.assistant_journal;
create trigger assistant_journal_immuable_vider
  before truncate on public.assistant_journal
  for each statement execute function public.assistant_immuable();
-- 6 ter (24/12/2026) : une seule réécriture permise, retirer l'empreinte d'adresse
-- d'un message de visiteur, rien d'autre de changé (minimisation, purge).
create or replace function public.assistant_message_garde()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.adresse is not null and new.adresse is null
     and (to_jsonb(new) - 'adresse') = (to_jsonb(old) - 'adresse') then
    return new;
  end if;
  perform public.erreur_metier('ASSISTANT_RECORD_LOCKED',
    'Le journal et les messages de l''assistant ne se modifient pas.');
  return null;
end;
$$;
revoke execute on function public.assistant_message_garde() from public, anon, authenticated, service_role;
drop trigger if exists assistant_messages_immuable on public.assistant_messages;
create trigger assistant_messages_immuable
  before update on public.assistant_messages
  for each row execute function public.assistant_message_garde();


-- -----------------------------------------------------------------------------
-- 4. Les aides internes (ouvertes à personne)
-- -----------------------------------------------------------------------------

-- Le contexte posé par la fonction avant requête (null hors de l'assistant).
create or replace function public.assistant_contexte_courant()
returns text
language sql
stable
set search_path = ''
as $$
  select nullif(current_setting('goship.assistant_contexte', true), '')
$$;

-- Phase 5 : l'installation du visiteur (posée par la fonction avant requête depuis
-- l'en-tête x-goship-visiteur ; null hors du canal des visiteurs).
create or replace function public.assistant_visiteur_courant()
returns uuid
language plpgsql
stable
set search_path = ''
as $$
declare
  v text := nullif(current_setting('goship.assistant_visiteur', true), '');
begin
  if v is null or public.assistant_contexte_courant() is distinct from 'visiteur'
     or v !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return null;
  end if;
  return v::uuid;
end;
$$;

-- L'empreinte d'adresse du visiteur (16 signes hexadécimaux), ou null.
create or replace function public.assistant_adresse_courante()
returns text
language sql
stable
set search_path = ''
as $$
  select case when public.assistant_contexte_courant() = 'visiteur'
               and nullif(current_setting('goship.assistant_adresse', true), '') ~ '^[0-9a-f]{16}$'
              then current_setting('goship.assistant_adresse', true) end
$$;

-- L'identité d'un tour : le compte connecté, ou l'installation du visiteur.
create or replace function public.assistant_moi()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select case when public.assistant_contexte_courant() = 'visiteur'
              then public.assistant_visiteur_courant() else auth.uid() end
$$;

-- Qui a le droit d'ouvrir un contexte ? null = oui, sinon le code du refus.
--   client : un compte qui peut voir SON profil (clients.view:own, ou l'équipe) ;
--   equipe : PROVISOIRE (Phase 1) — shipments.view, que tous les rôles de l'équipe
--            ont et aucun client ; peut() y ajoute la double authentification.
--            Une permission dédiée (assistant.use) demandera de toucher
--            permissions_du_role et ses recopies : décision à l'intégration.
-- Un contexte posé par l'en-tête doit être celui demandé : l'Edge du client ne
-- peut pas ouvrir une conversation de l'équipe, même par erreur de routage.
create or replace function public.assistant_refus(p_contexte text)
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if p_contexte is null or p_contexte not in ('client', 'equipe', 'visiteur') then
    return 'INVALID_CONTEXT';
  end if;
  -- Phase 5 : un visiteur n'arrive QUE par son canal, sans compte, avec son installation ;
  -- un compte connecté passe par « client » (ses fiches et ses données), jamais par ici.
  if p_contexte = 'visiteur' then
    if public.assistant_contexte_courant() is distinct from 'visiteur' or auth.uid() is not null then
      return 'CONTEXT_MISMATCH';
    end if;
    if public.assistant_visiteur_courant() is null then
      return 'VISITOR_ID_REQUIRED';
    end if;
    return null;
  end if;
  -- Le contexte posé par l'en-tête d'abord : un visiteur qui demande « client » ou
  -- « equipe » est refusé pour cela, avant même la question du compte.
  if public.assistant_contexte_courant() is not null and public.assistant_contexte_courant() <> p_contexte then
    return 'CONTEXT_MISMATCH';
  end if;
  if auth.uid() is null then
    return 'NOT_AUTHENTICATED';
  end if;
  if exists (select 1 from public.clients c where c.id = auth.uid() and c.supprime_le is not null) then
    return 'PERMISSION_DENIED';
  end if;
  if p_contexte = 'client' and not public.peut('clients.view', auth.uid()) then
    return 'PERMISSION_DENIED';
  end if;
  if p_contexte = 'equipe' and not public.peut('shipments.view') then
    return 'PERMISSION_DENIED';
  end if;
  return null;
end;
$$;

-- Lève le refus, s'il y en a un.
create or replace function public.assistant_exiger(p_contexte text)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_refus text := public.assistant_refus(p_contexte);
begin
  if v_refus is not null then
    raise log 'goship assistant refus code=% contexte=% compte=%', v_refus, p_contexte, coalesce(public.assistant_moi()::text, 'aucun');
    perform public.erreur_metier(v_refus, case v_refus
      when 'NOT_AUTHENTICATED' then 'Connectez-vous pour utiliser l''assistant.'
      when 'INVALID_CONTEXT' then 'Contexte d''assistant inconnu.'
      when 'CONTEXT_MISMATCH' then 'Cette requête ne vient pas de cet assistant.'
      when 'VISITOR_ID_REQUIRED' then 'Installation du visiteur absente ou illisible.'
      else 'Assistant réservé : ce compte ne peut pas l''utiliser.' end);
  end if;
end;
$$;

-- Les permissions que la session a VRAIMENT (double authentification comprise) :
-- l'Edge ne propose au modèle que les outils de ces permissions.
create or replace function public.assistant_permissions_effectives()
returns text[]
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(array_agg(p order by p), '{}'::text[])
    from public.clients c, unnest(public.permissions_du_role(c.role)) p
   where c.id = auth.uid()
     and (case when p like '%:own' then public.peut(left(p, length(p) - 4), auth.uid())
               else public.peut(p) end)
$$;

-- La transaction en lecture seule : toute écriture qui suit, même dans une
-- fonction appelée plus bas, échoue (« cannot execute … in a read-only
-- transaction »). Troisième couche de la lecture seule.
create or replace function public.assistant_lecture_seule()
returns void
language plpgsql
volatile
set search_path = ''
as $$
begin
  perform set_config('transaction_read_only', 'on', true);
  perform set_config('statement_timeout', '5000', true);
end;
$$;


-- -----------------------------------------------------------------------------
-- 5. Le catalogue de l'assistant (goship_assistant seulement)
-- -----------------------------------------------------------------------------

-- 5.1 Ouvrir un tour : vérifier le droit, la limite, la conversation ; noter le
-- message ; rendre ce dont l'Edge a besoin (historique, langue du profil,
-- permissions, limites). Un tour refusé par la limite ou l'interrupteur rend
-- { ok: false, code } (et le note au journal) au lieu de lever une erreur,
-- pour que la ligne du journal ne disparaisse pas avec la transaction.
-- p_cle : la même requête rejouée (réseau) rend le même tour, sans compter deux fois.
create or replace function public.assistant_ouvrir_tour(p_contexte text, p_conversation uuid, p_message text,
                                                        p_langue text default null, p_module text default null,
                                                        p_cle text default null)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  r public.assistant_reglages;
  v_moi uuid := public.assistant_moi();
  v_adresse text := public.assistant_adresse_courante();
  v_global integer;
  v_texte text := btrim(coalesce(p_message, ''));
  v_conv public.assistant_conversations;
  v_msg bigint;
  v_deja boolean := false;
  v_heure integer;
  v_jour integer;
  v_max_heure integer;
  v_max_jour integer;
  v_historique jsonb;
begin
  perform public.assistant_exiger(p_contexte);
  -- Un tour à la fois par compte : deux onglets ne dépassent pas la limite ensemble
  perform pg_advisory_xact_lock(hashtextextended('goship-assistant:' || v_moi::text, 0));
  select * into r from public.assistant_reglages where id;

  if p_langue is not null and p_langue not in ('fr', 'en', 'es', 'ht') then
    perform public.erreur_metier('INVALID_LANGUAGE', 'Langue inconnue : fr, en, es ou ht.');
  end if;
  if p_module is not null and p_module !~ '^[a-z][a-z0-9_-]{0,39}$' then
    perform public.erreur_metier('INVALID_MODULE', 'Module inconnu.');
  end if;
  if p_cle is not null and p_cle !~ '^[A-Za-z0-9_-]{8,80}$' then
    perform public.erreur_metier('INVALID_KEY', 'Clé de requête illisible.');
  end if;
  if v_texte = '' then
    perform public.erreur_metier('MESSAGE_REQUIRED', 'Écrivez votre question.');
  end if;
  if length(v_texte) > r.message_longueur_max then
    perform public.erreur_metier('MESSAGE_TOO_LONG',
      'Message trop long : ' || r.message_longueur_max || ' caractères au plus.');
  end if;

  -- La conversation : la sienne, dans ce contexte, ou une nouvelle. Celle d'un autre
  -- compte répond exactement comme une conversation qui n'existe pas.
  if p_conversation is not null then
    select * into v_conv from public.assistant_conversations
     where id = p_conversation and utilisateur_id = v_moi and contexte = p_contexte
     for update;
    if not found then
      perform public.erreur_metier('CONVERSATION_NOT_FOUND', 'Conversation introuvable.');
    end if;
    if p_cle is not null then
      select id into v_msg from public.assistant_messages where conversation_id = v_conv.id and cle = p_cle;
      v_deja := found;
    end if;
  end if;

  if not v_deja then
    if not r.actif or (p_contexte = 'visiteur' and not r.visiteurs_actif) then
      insert into public.assistant_journal (utilisateur_id, contexte, conversation_id, evenement, resultat)
      values (v_moi, p_contexte, p_conversation, 'refus', 'ASSISTANT_DISABLED');
      return jsonb_build_object('ok', false, 'code', 'ASSISTANT_DISABLED');
    end if;
    if p_contexte = 'visiteur' then
      -- Phase 5 : l'installation et l'adresse peuvent être inventées par qui appelle la base
      -- sans l'Edge ; le plafond GLOBAL de l'heure, lui, ne se contourne pas.
      select count(*) into v_global from public.assistant_messages m
       where m.contexte = 'visiteur' and m.role = 'utilisateur' and m.cree_le > now() - interval '1 hour';
      if v_global >= r.visiteurs_par_heure
         or (v_adresse is not null and (select count(*) from public.assistant_messages m
                                         where m.adresse = v_adresse and m.contexte = 'visiteur'
                                           and m.role = 'utilisateur'
                                           and m.cree_le > now() - interval '1 hour') >= r.visiteur_adresse_par_heure) then
        insert into public.assistant_journal (utilisateur_id, contexte, conversation_id, evenement, resultat)
        values (v_moi, p_contexte, p_conversation, 'quota', 'RATE_LIMITED');
        return jsonb_build_object('ok', false, 'code', 'RATE_LIMITED', 'reessayer_dans_s', 900);
      end if;
      v_max_heure := r.visiteur_par_heure; v_max_jour := r.visiteur_par_jour;
      -- Les conversations des visiteurs ne se gardent pas : les plus anciennes partent ici,
      -- par petits lots (le journal, sans contenu, reste).
      delete from public.assistant_conversations
       where id in (select c.id from public.assistant_conversations c
                     where c.contexte = 'visiteur'
                       and c.derniere_activite_le < now() - make_interval(days => r.visiteur_conservation_jours)
                     order by c.derniere_activite_le limit 200);
      -- 6 ter : l'empreinte d'adresse ne sert qu'au quota de l'heure ; retirée après un jour
      update public.assistant_messages set adresse = null
       where id in (select m.id from public.assistant_messages m
                     where m.adresse is not null and m.contexte = 'visiteur' and m.cree_le < now() - interval '1 day'
                     limit 500);
    elsif p_contexte = 'client' then
      v_max_heure := r.client_par_heure; v_max_jour := r.client_par_jour;
    else
      v_max_heure := r.equipe_par_heure; v_max_jour := r.equipe_par_jour;
    end if;
    select count(*) filter (where m.cree_le > now() - interval '1 hour'), count(*)
      into v_heure, v_jour
      from public.assistant_messages m
     where m.utilisateur_id = v_moi and m.contexte = p_contexte and m.role = 'utilisateur'
       and m.cree_le > now() - interval '24 hours';
    if v_heure >= v_max_heure or v_jour >= v_max_jour then
      insert into public.assistant_journal (utilisateur_id, contexte, conversation_id, evenement, resultat)
      values (v_moi, p_contexte, p_conversation, 'quota', 'RATE_LIMITED');
      return jsonb_build_object('ok', false, 'code', 'RATE_LIMITED',
        'reessayer_dans_s', greatest(60, extract(epoch from (
          (select min(m.cree_le) from public.assistant_messages m
            where m.utilisateur_id = v_moi and m.contexte = p_contexte and m.role = 'utilisateur'
              and m.cree_le > now() - case when v_heure >= v_max_heure then interval '1 hour' else interval '24 hours' end)
          + case when v_heure >= v_max_heure then interval '1 hour' else interval '24 hours' end - now()))::integer));
    end if;

    if v_conv.id is null then
      insert into public.assistant_conversations (contexte, utilisateur_id, langue, module)
      values (p_contexte, v_moi, p_langue, p_module)
      returning * into v_conv;
    elsif v_conv.nb_messages >= r.messages_par_conversation then
      perform public.erreur_metier('CONVERSATION_FULL', 'Conversation trop longue : commencez-en une nouvelle.');
    end if;

    insert into public.assistant_messages (conversation_id, utilisateur_id, contexte, role, contenu, langue, cle, adresse)
    values (v_conv.id, v_moi, p_contexte, 'utilisateur', v_texte, p_langue, p_cle,
            case when p_contexte = 'visiteur' then v_adresse end)
    returning id into v_msg;
    update public.assistant_conversations
       set derniere_activite_le = now(), nb_messages = nb_messages + 1,
           langue = coalesce(p_langue, langue), module = coalesce(p_module, module)
     where id = v_conv.id;
    insert into public.assistant_journal (utilisateur_id, contexte, conversation_id, evenement, resultat)
    values (v_moi, p_contexte, v_conv.id, 'tour', 'OUVERT');
  end if;

  -- L'historique donné au modèle : les derniers messages, du plus ancien au plus
  -- récent, sans les tours en erreur ; le message du tour est le dernier.
  select coalesce(jsonb_agg(jsonb_build_object('role', h.role, 'contenu', h.contenu) order by h.id), '[]'::jsonb)
    into v_historique
    from (select m.id, m.role, m.contenu
            from public.assistant_messages m
           where m.conversation_id = v_conv.id and m.id <= v_msg and m.erreur_code is null
             and (m.role = 'assistant' or m.id = v_msg
                  or exists (select 1 from public.assistant_messages a
                              where a.repond_a = m.id and a.erreur_code is null))
           order by m.id desc
           limit r.historique_messages) h;

  return jsonb_build_object(
    'ok', true,
    'deja', v_deja,
    'conversation', v_conv.id,
    'message', v_msg,
    'historique', v_historique,
    'utilisateur', jsonb_build_object(
      'langue', (select c.langue from public.clients c where c.id = v_moi),
      'permissions', case when p_contexte = 'equipe'
                          then to_jsonb(public.assistant_permissions_effectives()) else '[]'::jsonb end),
    'limites', jsonb_build_object('tours_outils_max', r.tours_outils_max,
                                  'reponse_longueur_max', r.reponse_longueur_max));
end;
$$;

-- 5.2 Clore un tour : la réponse (ou le code d'erreur) au message du tour. Une
-- seule réponse par message (index unique) : un tour ne se clôt pas deux fois.
create or replace function public.assistant_clore_tour(p_contexte text, p_message bigint, p_reponse text,
                                                       p_langue text default null, p_outils text[] default '{}',
                                                       p_erreur text default null)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  r public.assistant_reglages;
  v_question public.assistant_messages;
  v_id bigint;
  v_outil text;
begin
  perform public.assistant_exiger(p_contexte);
  select * into r from public.assistant_reglages where id;
  select * into v_question from public.assistant_messages
   where id = p_message and utilisateur_id = public.assistant_moi() and contexte = p_contexte and role = 'utilisateur';
  if not found then
    perform public.erreur_metier('MESSAGE_NOT_FOUND', 'Message introuvable.');
  end if;
  if exists (select 1 from public.assistant_messages where repond_a = p_message) then
    perform public.erreur_metier('TURN_ALREADY_CLOSED', 'Ce tour a déjà sa réponse.');
  end if;
  if p_langue is not null and p_langue not in ('fr', 'en', 'es', 'ht') then
    perform public.erreur_metier('INVALID_LANGUAGE', 'Langue inconnue : fr, en, es ou ht.');
  end if;
  if p_erreur is not null and p_erreur !~ '^[A-Z_]{3,40}$' then
    perform public.erreur_metier('INVALID_ERROR_CODE', 'Code d''erreur illisible.');
  end if;
  if p_erreur is null and btrim(coalesce(p_reponse, '')) = '' then
    perform public.erreur_metier('ANSWER_REQUIRED', 'Réponse vide.');
  end if;
  if length(coalesce(p_reponse, '')) > r.reponse_longueur_max then
    perform public.erreur_metier('ANSWER_TOO_LONG', 'Réponse trop longue.');
  end if;
  if cardinality(coalesce(p_outils, '{}')) > 16 then
    perform public.erreur_metier('INVALID_TOOLS', 'Trop d''outils.');
  end if;
  foreach v_outil in array coalesce(p_outils, '{}') loop
    if v_outil !~ '^[a-z][a-z0-9_]{0,39}$' then
      perform public.erreur_metier('INVALID_TOOLS', 'Nom d''outil illisible.');
    end if;
  end loop;

  insert into public.assistant_messages (conversation_id, utilisateur_id, contexte, role, contenu, langue,
                                         repond_a, outils, erreur_code)
  values (v_question.conversation_id, public.assistant_moi(), p_contexte, 'assistant',
          case when p_erreur is null then btrim(p_reponse) else '' end,
          p_langue, p_message, coalesce(p_outils, '{}'), p_erreur)
  returning id into v_id;
  update public.assistant_conversations
     set derniere_activite_le = now(), nb_messages = nb_messages + 1, langue = coalesce(p_langue, langue)
   where id = v_question.conversation_id;
  insert into public.assistant_journal (utilisateur_id, contexte, conversation_id, evenement, resultat, lignes)
  values (public.assistant_moi(), p_contexte, v_question.conversation_id, case when p_erreur is null then 'tour' else 'erreur' end,
          coalesce(p_erreur, 'REPONDU'), cardinality(coalesce(p_outils, '{}')));
  return jsonb_build_object('ok', true, 'message', v_id);
end;
$$;

-- 5.3 Journaliser ce que l'Edge a fait pendant le tour : appels d'outils,
-- refus du catalogue, erreurs. Codes et empreintes seulement.
create or replace function public.assistant_journaliser(p_contexte text, p_conversation uuid, p_evenements jsonb)
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  e jsonb;
  n integer := 0;
begin
  perform public.assistant_exiger(p_contexte);
  if p_conversation is not null and not exists (
       select 1 from public.assistant_conversations
        where id = p_conversation and utilisateur_id = public.assistant_moi() and contexte = p_contexte) then
    perform public.erreur_metier('CONVERSATION_NOT_FOUND', 'Conversation introuvable.');
  end if;
  if jsonb_typeof(p_evenements) <> 'array' or jsonb_array_length(p_evenements) > 20 then
    perform public.erreur_metier('INVALID_EVENTS', 'Vingt événements au plus, en liste.');
  end if;
  for e in select * from jsonb_array_elements(p_evenements) loop
    if jsonb_typeof(e) <> 'object'
       or coalesce(e ->> 'evenement', '') not in ('outil', 'refus', 'erreur')
       or coalesce(e ->> 'resultat', '') !~ '^[A-Za-z_]{2,40}$'
       or (e ? 'outil' and coalesce(e ->> 'outil', '') !~ '^[a-z][a-z0-9_]{0,39}$')
       or (e ? 'empreinte' and coalesce(e ->> 'empreinte', '') !~ '^[0-9a-f]{64}$')
       or (e ? 'duree_ms' and (jsonb_typeof(e -> 'duree_ms') <> 'number'
                               or (e ->> 'duree_ms')::numeric not between 0 and 600000))
       or (e ? 'lignes' and (jsonb_typeof(e -> 'lignes') <> 'number' or (e ->> 'lignes')::numeric < 0)) then
      perform public.erreur_metier('INVALID_EVENTS', 'Événement illisible.');
    end if;
    insert into public.assistant_journal (utilisateur_id, contexte, conversation_id, evenement, outil, empreinte,
                                          resultat, duree_ms, lignes)
    values (public.assistant_moi(), p_contexte, p_conversation, e ->> 'evenement', e ->> 'outil', e ->> 'empreinte',
            e ->> 'resultat', (e ->> 'duree_ms')::numeric::integer, (e ->> 'lignes')::numeric::integer);
    n := n + 1;
  end loop;
  return n;
end;
$$;

-- 5.4 Chercher dans les connaissances. Phase 1 : l'interface seulement ; la base
-- de connaissances gouvernée (statuts VÉRIFIÉ / EN VALIDATION / DÉPRÉCIÉ) est la
-- Phase 2. Rend une liste vide et le dit : l'assistant doit répondre qu'il n'a
-- pas l'information, jamais l'inventer.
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
  return jsonb_build_object(
    'fiches', '[]'::jsonb,
    'etat', 'base_vide',
    'audience', case p_contexte when 'visiteur' then jsonb_build_array('public')
                                when 'client' then jsonb_build_array('public', 'client')
                                else jsonb_build_array('public', 'client', 'equipe') end,
    'source', 'assistant_rechercher_connaissances (base de connaissances : Phase 2)',
    'lu_le', now());
end;
$$;

-- 5.5 Ses propres permissions (assistant de l'équipe seulement) : une vraie
-- lecture de l'existant (mes_permissions), en transaction lecture seule, avec sa
-- source et son heure. Sert à dire à un employé ce que son rôle lui ouvre.
create or replace function public.assistant_mes_permissions(p_contexte text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v jsonb;
begin
  perform public.assistant_lecture_seule();
  perform public.assistant_exiger(p_contexte);
  if p_contexte <> 'equipe' then
    perform public.erreur_metier('TOOL_NOT_ALLOWED', 'Outil réservé à l''assistant de l''équipe.');
  end if;
  v := public.mes_permissions();
  return jsonb_build_object(
    'role', v -> 'role',
    'equipe', v -> 'equipe',
    'permissions_du_role', v -> 'permissions',
    'permissions_de_la_session', to_jsonb(public.assistant_permissions_effectives()),
    'source', 'mes_permissions (supabase.sql), double authentification comprise',
    'lu_le', now());
end;
$$;


-- -----------------------------------------------------------------------------
-- 6. Santé et réglages (l'équipe, par permission ; pas l'assistant lui-même)
-- -----------------------------------------------------------------------------

-- Ce qui s'est passé ces dernières 24 heures, compté ; aucun contenu.
create or replace function public.assistant_sante()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  r public.assistant_reglages;
begin
  perform public.exiger_permission('audit_logs.view');
  select * into r from public.assistant_reglages where id;
  return jsonb_build_object(
    'actif', r.actif,
    'reglages', to_jsonb(r) - 'id',
    'dernieres_24h', coalesce((
      select jsonb_agg(jsonb_build_object('contexte', j.contexte, 'evenement', j.evenement,
                                          'resultat', j.resultat, 'nombre', j.nombre)
                       order by j.contexte, j.evenement, j.resultat)
        from (select contexte, evenement, resultat, count(*) as nombre
                from public.assistant_journal
               where survenu_le > now() - interval '24 hours'
               group by contexte, evenement, resultat) j), '[]'::jsonb),
    'conversations_24h', (select count(*) from public.assistant_conversations
                           where derniere_activite_le > now() - interval '24 hours'),
    'comptes_24h', (select count(distinct utilisateur_id) from public.assistant_journal
                     where survenu_le > now() - interval '24 hours'),
    -- 6 ter : la conservation des visiteurs, comptée (aucun contenu)
    'visiteurs', jsonb_build_object(
      'conversations', (select count(*) from public.assistant_conversations where contexte = 'visiteur'),
      'a_effacer', (select count(*) from public.assistant_conversations where contexte = 'visiteur'
                     and derniere_activite_le < now() - make_interval(days => r.visiteur_conservation_jours)),
      'adresses_de_plus_d_un_jour', (select count(*) from public.assistant_messages where adresse is not null
                                      and contexte = 'visiteur' and cree_le < now() - interval '1 day')),
    'lu_le', now());
end;
$$;

-- Changer une limite ou l'interrupteur : settings.manage, motif d'au moins 5
-- caractères, ligne dans journal_audit (avant / après).
create or replace function public.assistant_regler(p_champs jsonb, p_motif text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_avant public.assistant_reglages;
  v_apres public.assistant_reglages;
  v_cle text;
  v_entiers text[] := array['message_longueur_max', 'reponse_longueur_max', 'tours_outils_max', 'historique_messages',
                            'messages_par_conversation', 'client_par_heure', 'client_par_jour',
                            'equipe_par_heure', 'equipe_par_jour',
                            'visiteur_par_heure', 'visiteur_par_jour', 'visiteur_adresse_par_heure',
                            'visiteurs_par_heure', 'visiteur_conservation_jours'];
begin
  perform public.exiger_permission('settings.manage');
  if length(btrim(coalesce(p_motif, ''))) < 5 then
    perform public.erreur_metier('REASON_REQUIRED', 'Motif obligatoire (5 caractères au moins).');
  end if;
  if p_champs is null or jsonb_typeof(p_champs) <> 'object' or p_champs = '{}'::jsonb then
    perform public.erreur_metier('INVALID_SETTINGS', 'Rien à changer.');
  end if;
  for v_cle in select jsonb_object_keys(p_champs) loop
    if v_cle in ('actif', 'visiteurs_actif') then
      if jsonb_typeof(p_champs -> v_cle) <> 'boolean' then
        perform public.erreur_metier('INVALID_SETTINGS', v_cle || ' : vrai ou faux.');
      end if;
    elsif v_cle = any (v_entiers) then
      if jsonb_typeof(p_champs -> v_cle) <> 'number' or (p_champs ->> v_cle)::numeric <> trunc((p_champs ->> v_cle)::numeric) then
        perform public.erreur_metier('INVALID_SETTINGS', v_cle || ' : un nombre entier.');
      end if;
    else
      perform public.erreur_metier('INVALID_SETTINGS', 'Réglage inconnu : ' || v_cle);
    end if;
  end loop;

  select * into v_avant from public.assistant_reglages where id for update;
  perform set_config('goship.motif', btrim(p_motif), true);
  begin
    update public.assistant_reglages set
      actif = coalesce((p_champs ->> 'actif')::boolean, actif),
      message_longueur_max = coalesce((p_champs ->> 'message_longueur_max')::integer, message_longueur_max),
      reponse_longueur_max = coalesce((p_champs ->> 'reponse_longueur_max')::integer, reponse_longueur_max),
      tours_outils_max = coalesce((p_champs ->> 'tours_outils_max')::integer, tours_outils_max),
      historique_messages = coalesce((p_champs ->> 'historique_messages')::integer, historique_messages),
      messages_par_conversation = coalesce((p_champs ->> 'messages_par_conversation')::integer, messages_par_conversation),
      client_par_heure = coalesce((p_champs ->> 'client_par_heure')::integer, client_par_heure),
      client_par_jour = coalesce((p_champs ->> 'client_par_jour')::integer, client_par_jour),
      equipe_par_heure = coalesce((p_champs ->> 'equipe_par_heure')::integer, equipe_par_heure),
      equipe_par_jour = coalesce((p_champs ->> 'equipe_par_jour')::integer, equipe_par_jour),
      visiteurs_actif = coalesce((p_champs ->> 'visiteurs_actif')::boolean, visiteurs_actif),
      visiteur_par_heure = coalesce((p_champs ->> 'visiteur_par_heure')::integer, visiteur_par_heure),
      visiteur_par_jour = coalesce((p_champs ->> 'visiteur_par_jour')::integer, visiteur_par_jour),
      visiteur_adresse_par_heure = coalesce((p_champs ->> 'visiteur_adresse_par_heure')::integer, visiteur_adresse_par_heure),
      visiteurs_par_heure = coalesce((p_champs ->> 'visiteurs_par_heure')::integer, visiteurs_par_heure),
      visiteur_conservation_jours = coalesce((p_champs ->> 'visiteur_conservation_jours')::integer, visiteur_conservation_jours),
      modifie_le = now(), modifie_par = auth.uid()
    where id
    returning * into v_apres;
  exception when check_violation then
    perform public.erreur_metier('INVALID_SETTINGS', 'Valeur hors des bornes permises.');
  end;
  perform public.auditer('assistant.reglages', 'assistant', 'reglages',
                         to_jsonb(v_avant) - 'id', to_jsonb(v_apres) - 'id');
  return to_jsonb(v_apres) - 'id';
end;
$$;


-- -----------------------------------------------------------------------------
-- 6 ter. La conservation des visiteurs (24/12/2026, local seulement)
--    Ce qui est gardé d'un visiteur : ses conversations et messages (pour la suite
--    de la conversation), l'empreinte d'adresse du jour sur ses questions (pour le
--    quota de l'heure), et au journal, sans contenu, son identifiant d'installation
--    (tiré au hasard par le navigateur). Règles :
--    - conversations et messages effacés après visiteur_conservation_jours
--      (30 par défaut, 1 à 365, assistant_regler) ;
--    - l'empreinte d'adresse retirée des messages après un jour : elle ne sert
--      qu'au quota de l'heure, et change chaque jour de toute façon ;
--    - le journal ne se modifie pas (assistant_journal_immuable) et ne garde
--      jamais de texte ni d'adresse.
--    Le tour d'un visiteur en efface déjà une partie (par lots de 200). Ici : la
--    purge complète, que rien ne lance seule (aucune tâche planifiée posée) ;
--    la planifier (pg_cron) est une décision d'installation à part.
-- -----------------------------------------------------------------------------
create or replace function public.assistant_purger_visiteurs_interne()
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_jours integer;
  v_conversations integer;
  v_messages integer;
  v_adresses integer;
begin
  select visiteur_conservation_jours into v_jours from public.assistant_reglages where id;
  select count(*) into v_messages from public.assistant_messages m
    join public.assistant_conversations c on c.id = m.conversation_id
   where c.contexte = 'visiteur' and c.derniere_activite_le < now() - make_interval(days => v_jours);
  delete from public.assistant_conversations
   where contexte = 'visiteur' and derniere_activite_le < now() - make_interval(days => v_jours);
  get diagnostics v_conversations = row_count;
  update public.assistant_messages set adresse = null
   where adresse is not null and contexte = 'visiteur' and cree_le < now() - interval '1 day';
  get diagnostics v_adresses = row_count;
  return jsonb_build_object('conservation_jours', v_jours, 'conversations', v_conversations,
                            'messages', v_messages, 'adresses_retirees', v_adresses);
end;
$$;

-- La purge à la demande : settings.manage, motif, journal_audit (des nombres, aucun contenu).
create or replace function public.assistant_purger_visiteurs(p_motif text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_resultat jsonb;
begin
  perform public.exiger_permission('settings.manage');
  if length(btrim(coalesce(p_motif, ''))) < 5 then
    perform public.erreur_metier('REASON_REQUIRED', 'Motif obligatoire (5 caractères au moins).');
  end if;
  v_resultat := public.assistant_purger_visiteurs_interne();
  perform set_config('goship.motif', btrim(p_motif), true);
  perform public.auditer('assistant.purge_visiteurs', 'assistant', 'visiteurs', null, v_resultat);
  return v_resultat;
end;
$$;


-- -----------------------------------------------------------------------------
-- 6 bis. La signature du canal des visiteurs (24/12/2026, local seulement)
--    Le risque (GOSHIP-AI-CUSTOMER-SECURITY.md, risque 2) : qui appelle PostgREST
--    sans passer par l'Edge choisit lui-même son installation (x-goship-visiteur)
--    et son empreinte d'adresse (x-goship-adresse), donc contourne les quotas par
--    installation et par adresse en en changeant à chaque requête ; seul le plafond
--    global de l'heure tient, et il peut l'épuiser pour tous les visiteurs.
--    La correction : l'Edge signe « installation|adresse|heure » (HMAC-SHA256) avec
--    un secret partagé ; la base le lit dans le coffre (secret assistant_canal_secret)
--    et refuse un appel non signé, mal signé ou de plus de 5 minutes. Sans ce secret
--    dans le coffre, RIEN ne change (compatibilité : une base où il n'est pas posé
--    garde le comportement d'avant). Poser le secret, ici et dans l'Edge
--    (GOSHIP_CANAL_VISITEUR_SECRET), est une décision d'installation à part.
--    HMAC écrit avec sha256() de PostgreSQL : pgcrypto n'est pas requis.
-- -----------------------------------------------------------------------------
create or replace function public.assistant_hmac_sha256(p_cle bytea, p_message bytea)
returns bytea
language plpgsql
immutable
strict
set search_path = ''
as $$
declare
  k bytea := p_cle;
  ki bytea;
  ko bytea;
  i integer;
begin
  if length(k) > 64 then
    k := pg_catalog.sha256(k);
  end if;
  k := k || pg_catalog.decode(pg_catalog.repeat('00', 64 - length(k)), 'hex');
  ki := k;
  ko := k;
  for i in 0..63 loop
    ki := pg_catalog.set_byte(ki, i, pg_catalog.get_byte(k, i) # 54);   -- 0x36
    ko := pg_catalog.set_byte(ko, i, pg_catalog.get_byte(k, i) # 92);   -- 0x5c
  end loop;
  return pg_catalog.sha256(ko || pg_catalog.sha256(ki || p_message));
end;
$$;

-- null : pas de secret dans le coffre (canal non signé, comportement d'avant) ;
-- true / false : signature valide ou non. Un secret de moins de 32 signes ne
-- protège rien : refus (false), jamais un canal ouvert sans le dire.
create or replace function public.assistant_canal_verifier(p_visiteur text, p_adresse text,
                                                           p_horodatage text, p_signature text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_secret text;
begin
  if pg_catalog.to_regclass('vault.decrypted_secrets') is null then
    return null;
  end if;
  select s.decrypted_secret into v_secret from vault.decrypted_secrets s
   where s.name = 'assistant_canal_secret' limit 1;
  if coalesce(v_secret, '') = '' then
    return null;
  end if;
  if length(v_secret) < 32
     or coalesce(p_horodatage, '') !~ '^[0-9]{10}$'
     or coalesce(p_signature, '') !~ '^[0-9a-f]{64}$'
     or abs(extract(epoch from now())::bigint - p_horodatage::bigint) > 300 then
    return false;
  end if;
  return pg_catalog.encode(public.assistant_hmac_sha256(
           pg_catalog.convert_to(v_secret, 'UTF8'),
           pg_catalog.convert_to(lower(coalesce(p_visiteur, '')) || '|' || coalesce(p_adresse, '') || '|'
                                 || p_horodatage, 'UTF8')), 'hex') = p_signature;
end;
$$;


-- -----------------------------------------------------------------------------
-- 7. La fonction « avant requête » de PostgREST
--    Inerte tant qu'elle n'est pas déclarée (db-pre-request = public.assistant_avant_requete).
--    Sans l'en-tête x-goship-assistant : ne fait rien. Avec : seulement depuis
--    authenticated, seulement vers goship_assistant (descendre, jamais monter),
--    contexte noté pour la transaction, délai d'exécution court. Sans « security
--    definer » : PostgreSQL refuse un changement de rôle dans une telle fonction.
--    Ouverte à tous les rôles d'API : PostgREST l'appelle avant CHAQUE requête.
-- -----------------------------------------------------------------------------
create or replace function public.assistant_avant_requete()
returns void
language plpgsql
volatile
as $$
declare
  v_entetes text := nullif(pg_catalog.current_setting('request.headers', true), '');
  v_contexte text;
begin
  if v_entetes is null then
    return;
  end if;
  v_contexte := v_entetes::jsonb ->> 'x-goship-assistant';
  if v_contexte is null then
    return;
  end if;
  -- Phase 5 : le visiteur (anon seulement) descend vers son propre rôle, avec son
  -- installation ; l'empreinte d'adresse est facultative (forme vérifiée ou ignorée).
  if v_contexte = 'visiteur' then
    if current_user <> 'anon'
       or coalesce(v_entetes::jsonb ->> 'x-goship-visiteur', '')
          !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      raise exception using errcode = '42501', message = 'ASSISTANT_CHANNEL_REFUSED',
        detail = 'Canal des visiteurs : sans compte, avec une installation lisible.', hint = 'goship';
    end if;
    -- 6 bis : avec un secret dans le coffre, l'appel doit venir de l'Edge (signature)
    if public.assistant_canal_verifier(v_entetes::jsonb ->> 'x-goship-visiteur',
                                       coalesce(v_entetes::jsonb ->> 'x-goship-adresse', ''),
                                       v_entetes::jsonb ->> 'x-goship-horodatage',
                                       v_entetes::jsonb ->> 'x-goship-signature') is false then
      raise exception using errcode = '42501', message = 'ASSISTANT_CHANNEL_REFUSED',
        detail = 'Canal des visiteurs : signature de l''Edge absente, invalide ou trop ancienne.', hint = 'goship';
    end if;
    perform pg_catalog.set_config('goship.assistant_contexte', 'visiteur', true);
    perform pg_catalog.set_config('goship.assistant_visiteur', lower(v_entetes::jsonb ->> 'x-goship-visiteur'), true);
    perform pg_catalog.set_config('goship.assistant_adresse',
      case when coalesce(v_entetes::jsonb ->> 'x-goship-adresse', '') ~ '^[0-9a-f]{16}$'
           then v_entetes::jsonb ->> 'x-goship-adresse' else '' end, true);
    perform pg_catalog.set_config('statement_timeout', '8000', true);
    set local role goship_assistant_visiteur;
    return;
  end if;
  if v_contexte not in ('client', 'equipe') or current_user <> 'authenticated' then
    raise exception using errcode = '42501', message = 'ASSISTANT_CHANNEL_REFUSED',
      detail = 'Canal de l''assistant : un compte connecté et un contexte connu (client, equipe).', hint = 'goship';
  end if;
  perform pg_catalog.set_config('goship.assistant_contexte', v_contexte, true);
  perform pg_catalog.set_config('statement_timeout', '8000', true);
  set local role goship_assistant;
end;
$$;


-- -----------------------------------------------------------------------------
-- 8. L'effacement avec le compte : supprimer_mon_compte n'est PAS redéfinie.
--    Les conversations et leurs messages partent ; le journal (sans contenu)
--    reste, comme journal_audit.
-- -----------------------------------------------------------------------------
create or replace function public.assistant_effacer_conversations()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.supprime_le is null and new.supprime_le is not null then
    delete from public.assistant_conversations where utilisateur_id = new.id;
  end if;
  return new;
end;
$$;
drop trigger if exists assistant_effacer_conversations on public.clients;
create trigger assistant_effacer_conversations
  after update of supprime_le on public.clients
  for each row execute function public.assistant_effacer_conversations();


-- -----------------------------------------------------------------------------
-- 9. Les droits
-- -----------------------------------------------------------------------------
-- Aides : à personne (service_role compris : les privilèges par défaut de Supabase
-- lui ouvrent toute fonction créée par « postgres »)
revoke execute on function public.assistant_immuable() from public, anon, authenticated, service_role;
revoke execute on function public.assistant_contexte_courant() from public, anon, authenticated, service_role;
revoke execute on function public.assistant_refus(text) from public, anon, authenticated, service_role;
revoke execute on function public.assistant_exiger(text) from public, anon, authenticated, service_role;
revoke execute on function public.assistant_permissions_effectives() from public, anon, authenticated, service_role;
revoke execute on function public.assistant_lecture_seule() from public, anon, authenticated, service_role;
revoke execute on function public.assistant_effacer_conversations() from public, anon, authenticated, service_role;
revoke execute on function public.assistant_visiteur_courant() from public, anon, authenticated, service_role;
revoke execute on function public.assistant_adresse_courante() from public, anon, authenticated, service_role;
revoke execute on function public.assistant_moi() from public, anon, authenticated, service_role;

-- Le catalogue : goship_assistant seulement
revoke execute on function public.assistant_ouvrir_tour(text, uuid, text, text, text, text) from public, anon, authenticated, service_role;
revoke execute on function public.assistant_clore_tour(text, bigint, text, text, text[], text) from public, anon, authenticated, service_role;
revoke execute on function public.assistant_journaliser(text, uuid, jsonb) from public, anon, authenticated, service_role;
revoke execute on function public.assistant_rechercher_connaissances(text, text, text, text, integer) from public, anon, authenticated, service_role;
revoke execute on function public.assistant_mes_permissions(text) from public, anon, authenticated, service_role;
grant execute on function public.assistant_ouvrir_tour(text, uuid, text, text, text, text) to goship_assistant;
grant execute on function public.assistant_clore_tour(text, bigint, text, text, text[], text) to goship_assistant;
grant execute on function public.assistant_journaliser(text, uuid, jsonb) to goship_assistant;
grant execute on function public.assistant_rechercher_connaissances(text, text, text, text, integer) to goship_assistant;
grant execute on function public.assistant_mes_permissions(text) to goship_assistant;

-- Phase 5 : le visiteur, quatre fonctions (jamais ses permissions, aucun outil de données)
grant execute on function public.assistant_ouvrir_tour(text, uuid, text, text, text, text) to goship_assistant_visiteur;
grant execute on function public.assistant_clore_tour(text, bigint, text, text, text[], text) to goship_assistant_visiteur;
grant execute on function public.assistant_journaliser(text, uuid, jsonb) to goship_assistant_visiteur;
grant execute on function public.assistant_rechercher_connaissances(text, text, text, text, integer) to goship_assistant_visiteur;

-- L'équipe, par permission (vérifiée dans la fonction)
revoke execute on function public.assistant_sante() from public, anon, service_role;
revoke execute on function public.assistant_regler(jsonb, text) from public, anon, service_role;
grant execute on function public.assistant_sante() to authenticated;
-- 6 ter : la purge à la demande, par permission ; l'aide interne, à personne
revoke execute on function public.assistant_purger_visiteurs_interne() from public, anon, authenticated, service_role;
revoke execute on function public.assistant_purger_visiteurs(text) from public, anon, service_role;
grant execute on function public.assistant_purger_visiteurs(text) to authenticated;
grant execute on function public.assistant_regler(jsonb, text) to authenticated;

-- La fonction avant requête : tout rôle d'API (anon, authenticated, service_role).
-- PostgREST l'appelle avant CHAQUE requête : la retirer à service_role casserait
-- ses appels. Elle ne fait rien sans l'en-tête et refuse service_role avec lui.
grant execute on function public.assistant_avant_requete() to public;

-- 6 bis : l'aide HMAC n'est ouverte à personne ; la vérification, au seul rôle anon
-- (la fonction avant requête du visiteur tourne sous anon). Elle ne rend qu'un booléen.
revoke execute on function public.assistant_hmac_sha256(bytea, bytea) from public, anon, authenticated, service_role;
revoke execute on function public.assistant_canal_verifier(text, text, text, text) from public, authenticated, service_role;
grant execute on function public.assistant_canal_verifier(text, text, text, text) to anon;


-- -----------------------------------------------------------------------------
-- 10. Contrôle — attendu : t|f|5|0|5|0|0
--     role | connexion | catalogue | tables_accessibles |
--     fonctions_de_plus_qu_un_visiteur | herite_de_authenticated | pouvoirs
-- -----------------------------------------------------------------------------
select exists (select 1 from pg_roles where rolname = 'goship_assistant') as role,
       (select rolcanlogin from pg_roles where rolname = 'goship_assistant') as connexion,
       (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
         where n.nspname = 'public' and p.proname like 'assistant\_%'
           and has_function_privilege('goship_assistant', p.oid, 'execute')
           and not has_function_privilege('anon', p.oid, 'execute')) as catalogue,
       (select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace
         where n.nspname = 'public' and c.relkind in ('r', 'v', 'm', 'p', 'f', 'S')
           and (has_table_privilege('goship_assistant', c.oid, 'select, insert, update, delete, truncate')
                or (c.relkind = 'S' and has_sequence_privilege('goship_assistant', c.oid, 'usage, select, update'))))
         as tables_accessibles,
       (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
         where n.nspname = 'public' and p.prokind = 'f'
           and has_function_privilege('goship_assistant', p.oid, 'execute')
           and not has_function_privilege('anon', p.oid, 'execute'))
         as fonctions_de_plus_qu_un_visiteur,
       (select count(*) from pg_auth_members m
         where m.roleid = (select oid from pg_roles where rolname = 'goship_assistant')
           and m.member = (select oid from pg_roles where rolname = 'authenticated')
           and m.inherit_option) as herite_de_authenticated,
       (select count(*) from pg_roles where rolname = 'goship_assistant'
           and (rolsuper or rolbypassrls or rolcreaterole or rolcreatedb or rolreplication or rolinherit))
         as pouvoirs;
