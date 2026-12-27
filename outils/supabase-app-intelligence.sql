-- =============================================================================
-- Goship Express — GoShip App Intelligence : les données du module (Phase E, 10/12/2026)
--
-- À exécuter une fois : Supabase > SQL Editor > New query > coller tout ce
-- fichier (bouton « Copy raw file » sur GitHub) > Run. Sans risque : ce fichier
-- AJOUTE des tables fermées, des fonctions, une tâche planifiée et un déclencheur
-- sur clients (l'effacement avec le compte). Il ne change aucune colonne, aucune
-- donnée, aucune fonction existante, aucune permission de rôle, et se relance
-- autant de fois qu'on veut.
--
-- Ordre d'installation : après supabase-courriels-bloques.sql, dernier fichier
-- officiel, et AVANT les fichiers migrations-candidates/ du Communication Center
-- (décision D11 corrigée par le propriétaire le 10/12/2026 : placé après eux, ce
-- fichier n'aurait jamais pu s'appliquer hors d'une base jetable, puisque
-- appliquer-chaine.sh s'arrête avant eux). Il ne dépend pas d'eux et ils ne
-- dépendent pas de lui.
--
-- Conception approuvée : docs/app-intelligence/CONCEPTION.md (les § cités ici
-- sont les siens). Phase E autorisée le 10/12/2026 sur une BASE JETABLE
-- seulement : la préproduction et la production demandent une autre
-- autorisation écrite (D12, docs/production/).
--
-- Ce que fait ce fichier :
--    · le propriétaire : table fermée app_proprietaires (deux titulaires au plus,
--      ajoutés depuis le SQL Editor seulement), est_proprietaire() demande en plus
--      la même session que le reste du tableau de bord (session_double_auth_ok :
--      le code si le compte a vérifié un appareil ou si la double authentification
--      est obligatoire) ; aucun administrateur, gérant ou employé n'y entre (D1,
--      révisée le 10/12/2026) ;
--    · les événements de l'application et du site : une seule porte,
--      enregistrer_evenements_app(lot), ouverte aussi aux visiteurs pour trois
--      événements anonymes (D5), avec liste blanche, dédoublonnage et plafonds ;
--    · l'activité par jour (toutes les 15 minutes, jours de Santo Domingo) ;
--      purge à 90 jours des événements bruts, 25 mois des agrégats (D8) ;
--      effacement avec le compte du client ;
--    · les rapports des stores : un écrivain, importer_metriques_store, ouvert à
--      PERSONNE tant que D6 n'est pas tranchée ; rien n'est importé ici ;
--    · les lectures ai_*, réservées au propriétaire ;
--    · des règles d'alerte nées éteintes, sans seuil (D14).
--
-- Aucune donnée personnelle n'entre dans les événements : ni nom, ni e-mail, ni
-- téléphone, ni numéro de colis, de suivi ou de facture. Aucun appel extérieur.
--
-- Contenu :
--    0. garde : la chaîne est-elle à jour ?
--    1. tables          5. agrégation, purge, effacement
--    2. propriétaire    6. stores
--    3. catalogue       7–8. lectures
--    4. ingestion       9. alertes   10. tâche planifiée   11. contrôle
-- =============================================================================


-- 0. Garde ------------------------------------------------------------------------
do $garde$
begin
  if to_regprocedure('public.jour_sd(timestamptz)') is null
     or to_regprocedure('public.auditer(text, text, text, jsonb, jsonb)') is null
     or to_regprocedure('public.profil_complet(uuid)') is null
     or to_regprocedure('public.session_double_auth_ok()') is null
     or to_regprocedure('public.lire_causes_blocages(integer)') is null then
    raise exception 'Base incomplète : exécutez d''abord toute la chaîne (outils/migrations.txt), jusqu''à supabase-courriels-bloques.sql, puis ce fichier.';
  end if;
end;
$garde$;


-- -----------------------------------------------------------------------------
-- Ce dont dépend ce fichier (rien d'autre) :
--   supabase.sql             clients, colis, prealertes, appareils, erreur_metier,
--                            permissions_du_role
--   supabase-analytics.sql   jour_sd
--   supabase-corrections.sql auditer, journal_audit.motif
--   supabase-compte.sql      clients.supprime_le
--   supabase-profil-complet  profil_complet
--   supabase-notifications   notification_regles (valeurs permises de notification_opened)
--   supabase-double-auth     session_double_auth_ok (garde, et appelée par est_proprietaire)
-- Il ne redéfinit AUCUNE fonction existante et ne touche pas permissions_du_role (D1).
-- Il ne dépend d'aucune migration candidate du Communication Center (D11).
-- -----------------------------------------------------------------------------


-- =============================================================================
-- 1. Tables (§4) — toutes fermées : RLS activé, aucune règle, aucun droit direct
-- =============================================================================

create table if not exists public.app_proprietaires (
  user_id   uuid primary key references public.clients (id) on delete cascade,
  ajoute_le timestamptz not null default now(),
  motif     text not null check (length(btrim(motif)) >= 5)
);

create table if not exists public.app_installations (
  id              uuid primary key,
  plateforme      text not null check (plateforme in ('android', 'ios', 'web')),
  version_app     text not null default '' check (length(version_app) <= 20),
  premiere_vue_le timestamptz not null default now(),
  derniere_vue_le timestamptz not null default now(),
  client_id       uuid references public.clients (id) on delete set null
);

create table if not exists public.app_evenements (
  id              uuid primary key,
  installation_id uuid not null references public.app_installations (id) on delete cascade,
  client_id       uuid references public.clients (id) on delete set null,
  nom             text not null,
  plateforme      text not null check (plateforme in ('android', 'ios', 'web')),
  version_app     text not null default '',
  survenu_le      timestamptz not null,
  recu_le         timestamptz not null default now(),
  proprietes      jsonb not null default '{}'::jsonb
);
create index if not exists app_evenements_recu_idx         on public.app_evenements (recu_le);
create index if not exists app_evenements_client_idx       on public.app_evenements (client_id, survenu_le);
create index if not exists app_evenements_installation_idx on public.app_evenements (installation_id, recu_le);
create index if not exists app_evenements_nom_idx          on public.app_evenements (nom, survenu_le);
-- Pour le plafond global des visiteurs (§6.2) : les installations nées sans compte.
create index if not exists app_installations_anonymes_idx on public.app_installations (premiere_vue_le)
  where client_id is null;
-- Pour le plafond global des visiteurs (§6.2) : seules les lignes sans compte comptent.
create index if not exists app_evenements_anonymes_idx      on public.app_evenements (recu_le) where client_id is null;

create table if not exists public.app_activite_jour (
  id                     bigint generated always as identity primary key,
  jour                   date not null,
  installation_id        uuid not null references public.app_installations (id) on delete cascade,
  client_id              uuid references public.clients (id) on delete set null,
  plateforme             text not null,
  ouvertures             integer not null default 0,
  sessions               integer not null default 0,
  activite_significative boolean not null default false,
  premier_le             timestamptz,
  dernier_le             timestamptz,
  calcule_le             timestamptz not null default now()
);
-- Une ligne par jour × installation × compte (compte vide = anonyme)
create unique index if not exists app_activite_jour_cle on public.app_activite_jour
  (jour, installation_id, coalesce(client_id, '00000000-0000-0000-0000-000000000000'::uuid));
create index if not exists app_activite_jour_client_idx on public.app_activite_jour (client_id, jour);

create table if not exists public.app_attributions (
  fait         text not null check (fait in ('inscription', 'prealerte')),
  fait_id      uuid not null,
  client_id    uuid references public.clients (id) on delete cascade,
  plateforme   text not null check (plateforme in ('android', 'ios', 'web')),
  evenement_id uuid not null,
  attribue_le  timestamptz not null default now(),
  primary key (fait, fait_id)
);

create table if not exists public.store_metriques_jour (
  source     text not null check (source in ('google_play', 'app_store')),
  jour       date not null,
  metrique   text not null check (length(metrique) between 1 and 120),
  dimension  text not null default '' check (length(dimension) <= 200),
  valeur     numeric not null,
  rapport    text not null default '',
  importe_le timestamptz not null default now(),
  empreinte  text not null,
  primary key (source, jour, metrique, dimension)
);

create table if not exists public.store_correspondances (
  famille  text not null,
  source   text not null check (source in ('google_play', 'app_store')),
  metrique text not null,
  note     text not null default '',
  primary key (famille, source, metrique)
);
-- Vide à l'installation : remplie en Phase D d'après de vrais fichiers (§4.7).

create table if not exists public.store_synchronisations (
  id                   bigint generated always as identity primary key,
  source               text not null check (source in ('google_play', 'app_store')),
  demarree_le          timestamptz not null default now(),
  terminee_le          timestamptz,
  statut               text not null check (statut in ('en_cours', 'reussie', 'partielle', 'echec')),
  code_erreur          text check (code_erreur is null or code_erreur ~ '^[A-Z0-9_]{1,60}$'),
  lignes               integer not null default 0,
  dernier_jour_couvert date,
  prochain_essai_le    timestamptz
);

create table if not exists public.ai_alertes_regles (
  code          text primary key,
  mesure        text not null,
  plateforme    text not null default 'toutes'
                check (plateforme in ('toutes', 'android', 'ios', 'web', 'inconnue')),
  comparaison   text not null check (comparaison in ('baisse_pct', 'hausse_pct', 'sous', 'au_dessus')),
  seuil         numeric,
  fenetre_jours integer not null default 7 check (fenetre_jours between 1 and 90),
  active        boolean not null default false,       -- D14 : tout naît éteint
  modifiee_le   timestamptz not null default now(),
  modifiee_par  uuid
);

create table if not exists public.ai_alertes (
  id        bigint generated always as identity primary key,
  regle     text not null references public.ai_alertes_regles (code) on delete cascade,
  levee_le  timestamptz not null default now(),
  jour      date not null,
  valeur    numeric,
  reference numeric,
  vue_le    timestamptz,
  unique (regle, jour)
);

-- Les règles de départ : des mesures nommées, AUCUN seuil, éteintes (D14).
insert into public.ai_alertes_regles (code, mesure, comparaison, fenetre_jours) values
  ('baisse_actifs',       'actifs_app',          'baisse_pct', 7),
  ('baisse_inscriptions', 'inscriptions',        'baisse_pct', 7),
  ('baisse_commandes',    'commandes',           'baisse_pct', 7),
  ('baisse_conversion',   'conversion_commande', 'baisse_pct', 30),
  ('synchro_en_retard',   'retard_store_jours',  'au_dessus',  1),
  ('evenements_ignores',  'evenements_ignores',  'au_dessus',  1)
on conflict (code) do nothing;

do $$
declare t text;
begin
  foreach t in array array['app_proprietaires', 'app_installations', 'app_evenements',
                           'app_activite_jour', 'app_attributions', 'store_metriques_jour',
                           'store_correspondances', 'store_synchronisations',
                           'ai_alertes_regles', 'ai_alertes'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on table public.%I from public, anon, authenticated', t);
  end loop;
end;
$$;

-- Compteur des événements ignorés, par raison et par jour (pour ai_sante, §9.4).
-- Une ligne par jour et raison : jamais l'événement lui-même.
create table if not exists public.app_ignores_jour (
  jour   date not null,
  raison text not null,
  nombre integer not null default 0,
  primary key (jour, raison)
);
alter table public.app_ignores_jour enable row level security;
revoke all on table public.app_ignores_jour from public, anon, authenticated;


-- =============================================================================
-- 2. Le propriétaire (§4.1, §9.1)
-- =============================================================================

-- Au plus deux titulaires, chaque changement au journal d'audit.
create or replace function public.app_proprietaires_garde()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if (select count(*) from public.app_proprietaires) >= 2 then
      perform public.erreur_metier('OWNER_LIMIT', 'Deux titulaires au plus.');
    end if;
    perform set_config('goship.motif', new.motif, true);
    perform public.auditer('app_proprietaire.ajout', 'client', new.user_id::text, null,
                           jsonb_build_object('ajoute_le', new.ajoute_le));
    return new;
  elsif tg_op = 'DELETE' then
    perform public.auditer('app_proprietaire.retrait', 'client', old.user_id::text,
                           jsonb_build_object('ajoute_le', old.ajoute_le), null);
    return old;
  end if;
  -- Une ligne ne se modifie pas : on retire et on ajoute.
  perform public.erreur_metier('RECORD_LOCKED', 'Retirez puis ajoutez le titulaire.');
  return null;
end;
$$;
drop trigger if exists app_proprietaires_garde on public.app_proprietaires;
create trigger app_proprietaires_garde
  before insert or update or delete on public.app_proprietaires
  for each row execute function public.app_proprietaires_garde();
revoke execute on function public.app_proprietaires_garde() from public, anon, authenticated;

-- Le propriétaire s'ajoute lui-même depuis le SQL Editor (aucune fonction ne le fait) :
--   insert into public.app_proprietaires (user_id, motif)
--   values ('<identifiant du compte, Authentication > Users>', 'Titulaire App Intelligence');

create or replace function public.est_proprietaire()
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_jeton text := nullif(current_setting('request.jwt.claims', true), '');
begin
  -- La même règle que le reste du tableau de bord (session_double_auth_ok,
  -- supabase-double-auth.sql) : un titulaire qui a vérifié un appareil donne son code
  -- (aal2) ; sans appareil vérifié, et tant que la double authentification n'est pas
  -- obligatoire pour l'équipe, sa session suffit. Décision du propriétaire du 10/12/2026
  -- (D1 révisée) : ne pas dépendre d'un seul téléphone, qui peut se perdre.
  if v_jeton is null or not public.session_double_auth_ok() then
    return false;
  end if;
  return exists (select 1
                   from public.app_proprietaires p
                   join public.clients c on c.id = p.user_id
                  where p.user_id = auth.uid() and c.supprime_le is null);
end;
$$;
revoke execute on function public.est_proprietaire() from public, anon, authenticated;

create or replace function public.exiger_proprietaire()
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.est_proprietaire() then
    -- La phrase ne dit pas si le compte est titulaire
    perform public.erreur_metier('PERMISSION_DENIED', 'Cette vue est réservée.');
  end if;
end;
$$;
revoke execute on function public.exiger_proprietaire() from public, anon, authenticated;

-- Pour l'interface seulement : oui ou non, sans erreur (§10).
create or replace function public.ai_est_proprietaire()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$ select public.est_proprietaire() $$;
revoke execute on function public.ai_est_proprietaire() from public, anon;
grant execute on function public.ai_est_proprietaire() to authenticated;


-- =============================================================================
-- 3. Le catalogue des événements (§5)
-- =============================================================================

-- Les propriétés permises d'un événement, avec leurs valeurs permises.
-- null = événement inconnu. '{}' = aucune propriété.
create or replace function public.app_proprietes_permises(p_nom text)
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select case p_nom
    when 'app_opened'             then '{"froid": "booleen"}'
    when 'session_started'        then '{}'
    when 'registration_started'   then '{"methode": ["email", "google"]}'
    when 'registration_completed' then '{"methode": ["email", "google"]}'
    when 'login_completed'        then '{"methode": ["email", "google"]}'
    when 'prealert_created'       then '{"prealerte_id": "uuid"}'
    when 'tracking_viewed'        then '{"ecran": ["colis", "suivi"]}'
    when 'invoice_viewed'         then '{"ecran": ["liste", "detail"]}'
    when 'scanner_opened'         then '{}'
    when 'notification_opened'    then '{"type": "regle"}'
  end::jsonb
$$;
revoke execute on function public.app_proprietes_permises(text) from public, anon, authenticated;

create or replace function public.app_evenement_anonyme_permis(p_nom text)
returns boolean language sql immutable set search_path = '' as $$
  select p_nom in ('app_opened', 'session_started', 'registration_started')
$$;
revoke execute on function public.app_evenement_anonyme_permis(text) from public, anon, authenticated;

create or replace function public.app_evenement_significatif(p_nom text)
returns boolean language sql immutable set search_path = '' as $$
  select p_nom in ('tracking_viewed', 'invoice_viewed', 'scanner_opened', 'prealert_created')
$$;
revoke execute on function public.app_evenement_significatif(text) from public, anon, authenticated;

-- Ne garde que les propriétés permises, avec une valeur permise. Le reste est ignoré.
create or replace function public.app_filtrer_proprietes(p_nom text, p_proprietes jsonb)
returns jsonb
language plpgsql
stable
set search_path = ''
as $$
declare
  v_permis jsonb := public.app_proprietes_permises(p_nom);
  v_cle    text;
  v_regle  jsonb;
  v_val    jsonb;
  v_sortie jsonb := '{}'::jsonb;
begin
  if v_permis is null or jsonb_typeof(p_proprietes) is distinct from 'object' then
    return v_sortie;
  end if;
  for v_cle, v_regle in select * from jsonb_each(v_permis) loop
    v_val := p_proprietes -> v_cle;
    continue when v_val is null;
    if v_regle = '"booleen"'::jsonb and jsonb_typeof(v_val) = 'boolean' then
      v_sortie := v_sortie || jsonb_build_object(v_cle, v_val);
    elsif v_regle = '"uuid"'::jsonb and jsonb_typeof(v_val) = 'string'
          and (v_val #>> '{}') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      v_sortie := v_sortie || jsonb_build_object(v_cle, v_val);
    elsif v_regle = '"regle"'::jsonb and jsonb_typeof(v_val) = 'string'
          and exists (select 1 from public.notification_regles r where r.type = v_val #>> '{}') then
      v_sortie := v_sortie || jsonb_build_object(v_cle, v_val);
    elsif jsonb_typeof(v_regle) = 'array' and v_regle @> jsonb_build_array(v_val) then
      v_sortie := v_sortie || jsonb_build_object(v_cle, v_val);
    end if;
  end loop;
  return v_sortie;
end;
$$;
revoke execute on function public.app_filtrer_proprietes(text, jsonb) from public, anon, authenticated;

create or replace function public.app_compter_ignore(p_raison text, p_nombre integer default 1)
returns void language sql security definer set search_path = '' as $$
  insert into public.app_ignores_jour (jour, raison, nombre)
  values (public.jour_sd(now()), p_raison, p_nombre)
  on conflict (jour, raison) do update set nombre = public.app_ignores_jour.nombre + excluded.nombre
$$;
revoke execute on function public.app_compter_ignore(text, integer) from public, anon, authenticated;


-- =============================================================================
-- 4. Ingestion (§6) — ouverte aux comptes connectés ET aux visiteurs (D5)
-- =============================================================================

create or replace function public.enregistrer_evenements_app(p_lot jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_moi          uuid := auth.uid();
  v_installation uuid;
  v_plateforme   text := p_lot ->> 'plateforme';
  v_version      text := left(coalesce(p_lot ->> 'version_app', ''), 20);
  v_existante    text;
  v_plafond      integer;
  v_deja         integer;
  v_e            jsonb;
  v_id           uuid;
  v_nom          text;
  v_quand        timestamptz;
  v_props        jsonb;
  v_recus        integer := 0;
  v_ignores      integer := 0;
  v_doublons     integer := 0;
  v_n            integer;
  v_global       integer := 0;
begin
  -- Forme du lot
  if jsonb_typeof(p_lot) is distinct from 'object'
     or jsonb_typeof(p_lot -> 'evenements') is distinct from 'array'
     or v_plateforme is null or v_plateforme not in ('android', 'ios', 'web') then
    perform public.erreur_metier('INVALID_BATCH', 'Lot illisible.');
  end if;
  if jsonb_array_length(p_lot -> 'evenements') > 50 or octet_length(p_lot::text) > 32768 then
    perform public.erreur_metier('BATCH_TOO_LARGE', 'Lot trop grand.');
  end if;
  begin
    v_installation := (p_lot ->> 'installation_id')::uuid;
  exception when others then
    perform public.erreur_metier('INVALID_BATCH', 'Lot illisible.');
  end;
  if v_installation is null then
    perform public.erreur_metier('INVALID_BATCH', 'Lot illisible.');
  end if;

  -- Un compte de l'équipe n'est pas mesuré : tout est ignoré, sans erreur (§6.2).
  -- La liste de permissions du rôle, pas peut() : peut() répond non à un membre de
  -- l'équipe connecté sans son code (session aal1), qui serait alors compté comme client.
  if v_moi is not null and exists (select 1 from public.clients c
                                    where c.id = v_moi
                                      and 'clients.view' = any (public.permissions_du_role(c.role))) then
    perform public.app_compter_ignore('equipe', jsonb_array_length(p_lot -> 'evenements'));
    return jsonb_build_object('recus', 0, 'ignores', jsonb_array_length(p_lot -> 'evenements'), 'doublons', 0);
  end if;

  -- Plafond global des visiteurs (posé avant la Phase C, CONCEPTION §15.4) : les plafonds par
  -- installation ne suffisent pas, un appelant peut inventer autant d'installations qu'il veut.
  -- Sur 24 heures glissantes, au plus 2 000 nouvelles installations sans compte et 10 000
  -- événements sans compte (environ 2 Mo) ; au-delà, le lot entier est ignoré sans rien créer,
  -- compté « plafond_global ». Un client connecté n'est jamais concerné.
  if v_moi is null then
    if not exists (select 1 from public.app_installations where id = v_installation)
       and (select count(*) from public.app_installations
             where client_id is null and premiere_vue_le >= now() - interval '24 hours') >= 2000 then
      perform public.app_compter_ignore('plafond_global', jsonb_array_length(p_lot -> 'evenements'));
      return jsonb_build_object('recus', 0, 'ignores', jsonb_array_length(p_lot -> 'evenements'), 'doublons', 0);
    end if;
    select count(*) into v_global from public.app_evenements
     where client_id is null and recu_le >= now() - interval '24 hours';
    if v_global >= 10000 then
      perform public.app_compter_ignore('plafond_global', jsonb_array_length(p_lot -> 'evenements'));
      return jsonb_build_object('recus', 0, 'ignores', jsonb_array_length(p_lot -> 'evenements'), 'doublons', 0);
    end if;
  end if;

  -- L'installation : créée au premier lot, jamais changée de plateforme. L'insertion
  -- d'abord, pour que deux premiers lots simultanés ne se gênent pas.
  insert into public.app_installations (id, plateforme, version_app, client_id)
  values (v_installation, v_plateforme, v_version, v_moi)
  on conflict (id) do nothing;
  select plateforme into v_existante from public.app_installations where id = v_installation for update;
  if v_existante <> v_plateforme then
    perform public.erreur_metier('INSTALLATION_PLATFORM_MISMATCH', 'Lot refusé.');
  else
    update public.app_installations
       set derniere_vue_le = now(),
           version_app = case when v_version <> '' then v_version else version_app end,
           client_id = coalesce(v_moi, client_id)
     where id = v_installation;
  end if;

  -- Plafond quotidien par installation (§6.2)
  v_plafond := case when v_moi is null then 300 else 500 end;
  select count(*) into v_deja from public.app_evenements
   where installation_id = v_installation and recu_le >= now() - interval '24 hours';

  for v_e in select * from jsonb_array_elements(p_lot -> 'evenements') loop
    if v_deja + v_recus >= v_plafond then
      v_ignores := v_ignores + 1; perform public.app_compter_ignore('plafond'); continue;
    end if;
    if v_moi is null and v_global + v_recus >= 10000 then
      v_ignores := v_ignores + 1; perform public.app_compter_ignore('plafond_global'); continue;
    end if;
    v_nom := v_e ->> 'nom';
    begin
      v_id    := (v_e ->> 'id')::uuid;
      v_quand := (v_e ->> 'survenu_le')::timestamptz;
    exception when others then
      v_ignores := v_ignores + 1; perform public.app_compter_ignore('illisible'); continue;
    end;
    if v_id is null or v_quand is null or public.app_proprietes_permises(v_nom) is null then
      v_ignores := v_ignores + 1; perform public.app_compter_ignore('inconnu'); continue;
    end if;
    if v_moi is null and not public.app_evenement_anonyme_permis(v_nom) then
      v_ignores := v_ignores + 1; perform public.app_compter_ignore('anonyme'); continue;
    end if;
    if v_quand > now() + interval '10 minutes' or v_quand < now() - interval '7 days' then
      v_ignores := v_ignores + 1; perform public.app_compter_ignore('horloge'); continue;
    end if;

    v_props := public.app_filtrer_proprietes(v_nom, v_e -> 'proprietes');
    insert into public.app_evenements (id, installation_id, client_id, nom, plateforme,
                                       version_app, survenu_le, proprietes)
    values (v_id, v_installation, v_moi, v_nom, v_plateforme, v_version, v_quand, v_props)
    on conflict (id) do nothing;
    get diagnostics v_n = row_count;
    if v_n = 0 then
      v_doublons := v_doublons + 1;
      continue;
    end if;
    v_recus := v_recus + 1;

    -- Attribution de plateforme (§4.5, §5) : le premier événement gagne.
    if v_nom = 'registration_completed' and exists (
         select 1 from public.clients c
          where c.id = v_moi and c.role = 'client' and c.cree_le > now() - interval '24 hours') then
      insert into public.app_attributions (fait, fait_id, client_id, plateforme, evenement_id)
      values ('inscription', v_moi, v_moi, v_plateforme, v_id)
      on conflict (fait, fait_id) do nothing;
    elsif v_nom = 'prealert_created' and exists (
         select 1 from public.prealertes p
          where p.id = (v_props ->> 'prealerte_id')::uuid and p.client_id = v_moi) then
      insert into public.app_attributions (fait, fait_id, client_id, plateforme, evenement_id)
      values ('prealerte', (v_props ->> 'prealerte_id')::uuid, v_moi, v_plateforme, v_id)
      on conflict (fait, fait_id) do nothing;
    end if;
  end loop;

  return jsonb_build_object('recus', v_recus, 'ignores', v_ignores, 'doublons', v_doublons);
end;
$$;
revoke execute on function public.enregistrer_evenements_app(jsonb) from public;
grant execute on function public.enregistrer_evenements_app(jsonb) to anon, authenticated;
-- Elle figure dans les fonctions attendues de outils/production/controle-securite.sql
-- (section 6, ouvertes aux visiteurs, §6.3).


-- =============================================================================
-- 5. Agrégation, purge, effacement (§8)
-- =============================================================================

-- Recalcule app_activite_jour pour les jours donnés (Santo Domingo). Idempotent.
create or replace function public.agreger_activite_app(p_du date, p_au date)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_n integer;
begin
  delete from public.app_activite_jour where jour between p_du and p_au;

  with ev as (
    select public.jour_sd(e.survenu_le) as jour, e.installation_id, e.client_id, e.plateforme,
           e.nom, e.survenu_le
      from public.app_evenements e
     where e.survenu_le >= (p_du::timestamp at time zone 'America/Santo_Domingo')
       and e.survenu_le <  ((p_au + 1)::timestamp at time zone 'America/Santo_Domingo')
  ),
  -- Une session est « significative » si l'un de ses événements l'est ; à l'échelle
  -- du jour, cela revient à : au moins un événement significatif ce jour-là.
  agg as (
    select jour, installation_id, client_id, min(plateforme) as plateforme,
           count(*) filter (where nom = 'app_opened')                       as ouvertures,
           count(*) filter (where nom = 'session_started')                  as sessions,
           bool_or(public.app_evenement_significatif(nom))                  as significative,
           min(survenu_le) as premier, max(survenu_le) as dernier
      from ev
     group by jour, installation_id, client_id
  )
  insert into public.app_activite_jour (jour, installation_id, client_id, plateforme, ouvertures,
                                        sessions, activite_significative, premier_le, dernier_le)
  select jour, installation_id, client_id, plateforme, ouvertures, sessions, significative,
         premier, dernier
    from agg;
  get diagnostics v_n = row_count;
  return v_n;
end;
$$;
revoke execute on function public.agreger_activite_app(date, date) from public, anon, authenticated;

-- Purge des durées de conservation (D8)
create or replace function public.purger_app_intelligence()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ev integer; v_jour integer; v_attr integer; v_ign integer;
begin
  delete from public.app_evenements where recu_le < now() - interval '90 days';
  get diagnostics v_ev = row_count;
  delete from public.app_activite_jour where jour < public.jour_sd(now() - interval '25 months');
  get diagnostics v_jour = row_count;
  delete from public.app_attributions where attribue_le < now() - interval '25 months';
  get diagnostics v_attr = row_count;
  delete from public.app_ignores_jour where jour < public.jour_sd(now() - interval '90 days');
  get diagnostics v_ign = row_count;
  return jsonb_build_object('evenements', v_ev, 'activite', v_jour, 'attributions', v_attr,
                            'ignores', v_ign);
end;
$$;
revoke execute on function public.purger_app_intelligence() from public, anon, authenticated;

-- Le travailleur : toutes les 15 minutes ; la purge et les alertes une fois par nuit.
create or replace function public.travailler_app_intelligence()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_aujourdhui date := public.jour_sd(now());
  v_heure      integer := extract(hour from now() at time zone 'America/Santo_Domingo');
  v_minute     integer := extract(minute from now() at time zone 'America/Santo_Domingo');
begin
  perform public.agreger_activite_app(v_aujourdhui - 1, v_aujourdhui);
  if v_heure = 3 and v_minute < 15 then
    perform public.purger_app_intelligence();
    perform public.evaluer_alertes_ai();
  end if;
end;
$$;
revoke execute on function public.travailler_app_intelligence() from public, anon, authenticated;

-- Effacement avec le compte (§8) : supprimer_mon_compte n'est PAS redéfinie.
create or replace function public.effacer_traces_app()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.supprime_le is null and new.supprime_le is not null then
    delete from public.app_evenements   where client_id = new.id;
    delete from public.app_attributions where client_id = new.id;
    update public.app_installations set client_id = null where client_id = new.id;
    -- Une ligne anonyme du même jour et de la même installation existe peut-être déjà :
    -- vider client_id la ferait entrer en collision sur l'index unique. On l'y ajoute.
    update public.app_activite_jour a
       set ouvertures = a.ouvertures + c.ouvertures,
           sessions   = a.sessions + c.sessions,
           activite_significative = a.activite_significative or c.activite_significative,
           premier_le = least(a.premier_le, c.premier_le),
           dernier_le = greatest(a.dernier_le, c.dernier_le)
      from public.app_activite_jour c
     where c.client_id = new.id and a.client_id is null
       and a.jour = c.jour and a.installation_id = c.installation_id;
    delete from public.app_activite_jour c
     where c.client_id = new.id
       and exists (select 1 from public.app_activite_jour a
                    where a.client_id is null and a.jour = c.jour and a.installation_id = c.installation_id);
    update public.app_activite_jour set client_id = null where client_id = new.id;
  end if;
  return new;
end;
$$;
drop trigger if exists effacer_traces_app on public.clients;
create trigger effacer_traces_app
  after update of supprime_le on public.clients
  for each row execute function public.effacer_traces_app();
revoke execute on function public.effacer_traces_app() from public, anon, authenticated;


-- =============================================================================
-- 6. Stores (§7) — écrivain unique, ouvert à PERSONNE tant que D6 n'est pas tranchée
-- =============================================================================

create or replace function public.importer_metriques_store(p_source text, p_lignes jsonb, p_synchro jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ligne   jsonb;
  v_jour    date;
  v_valeur  numeric;
  v_ok      integer := 0;
  v_ignores integer := 0;
  v_dernier date;
  v_id      bigint;
begin
  if p_source not in ('google_play', 'app_store') or jsonb_typeof(p_lignes) is distinct from 'array' then
    perform public.erreur_metier('INVALID_BATCH', 'Import illisible.');
  end if;

  for v_ligne in select * from jsonb_array_elements(p_lignes) loop
    begin
      v_jour   := (v_ligne ->> 'jour')::date;
      v_valeur := (v_ligne ->> 'valeur')::numeric;
    exception when others then
      v_ignores := v_ignores + 1; continue;
    end;
    if v_jour is null or v_valeur is null or v_jour > public.jour_sd(now())
       or coalesce(v_ligne ->> 'metrique', '') = '' or coalesce(v_ligne ->> 'empreinte', '') = '' then
      v_ignores := v_ignores + 1; continue;
    end if;
    insert into public.store_metriques_jour (source, jour, metrique, dimension, valeur, rapport, empreinte)
    values (p_source, v_jour, left(v_ligne ->> 'metrique', 120), left(coalesce(v_ligne ->> 'dimension', ''), 200),
            v_valeur, left(coalesce(v_ligne ->> 'rapport', ''), 120), v_ligne ->> 'empreinte')
    on conflict (source, jour, metrique, dimension) do update
       set valeur = excluded.valeur, rapport = excluded.rapport,
           empreinte = excluded.empreinte, importe_le = now()
     where public.store_metriques_jour.empreinte is distinct from excluded.empreinte;
    v_ok := v_ok + 1;
    v_dernier := greatest(v_dernier, v_jour);
  end loop;

  insert into public.store_synchronisations (source, demarree_le, terminee_le, statut, code_erreur,
                                             lignes, dernier_jour_couvert, prochain_essai_le)
  values (p_source,
          coalesce((p_synchro ->> 'demarree_le')::timestamptz, now()), now(),
          case when p_synchro ->> 'code_erreur' is not null then 'echec'
               when v_ignores > 0 then 'partielle' else 'reussie' end,
          nullif(left(coalesce(p_synchro ->> 'code_erreur', ''), 60), ''),
          v_ok, v_dernier, (p_synchro ->> 'prochain_essai_le')::timestamptz)
  returning id into v_id;

  return jsonb_build_object('synchronisation', v_id, 'lignes', v_ok, 'ignorees', v_ignores);
end;
$$;
revoke execute on function public.importer_metriques_store(text, jsonb, jsonb) from public, anon, authenticated;
-- D6 = Edge Function :  grant execute on function public.importer_metriques_store(text, jsonb, jsonb) to service_role;
-- D6 = GitHub Actions : un rôle de connexion dédié, qui n'a QUE ce droit.

-- Le journal des synchronisations ne se modifie ni ne s'efface (sauf la purge, inexistante ici).
create or replace function public.store_synchronisations_immuable()
returns trigger language plpgsql set search_path = '' as $$
begin
  perform public.erreur_metier('RECORD_LOCKED', 'Le journal des synchronisations ne se modifie pas.');
  return null;
end;
$$;
drop trigger if exists store_synchronisations_immuable on public.store_synchronisations;
create trigger store_synchronisations_immuable
  before update or delete on public.store_synchronisations
  for each row execute function public.store_synchronisations_immuable();
revoke execute on function public.store_synchronisations_immuable() from public, anon, authenticated;


-- =============================================================================
-- 7. Aides de lecture (ouvertes à personne)
-- =============================================================================

-- Les bornes d'une demande (§9.2) : période, période précédente, plateforme.
create or replace function public.ai_bornes(p_filtres jsonb,
  out du date, out au date, out pdu date, out pau date, out plateforme text)
language plpgsql
stable
set search_path = ''
as $$
begin
  au := coalesce((p_filtres ->> 'au')::date, public.jour_sd(now()));
  du := coalesce((p_filtres ->> 'du')::date, au - 29);
  if du > au then
    perform public.erreur_metier('INVALID_PERIOD', 'La date de début suit la date de fin.');
  end if;
  if au - du + 1 > 400 then
    perform public.erreur_metier('PERIOD_TOO_LONG', 'Choisissez 400 jours au plus.');
  end if;
  pau := du - 1;
  pdu := pau - (au - du);
  plateforme := coalesce(p_filtres ->> 'plateforme', 'toutes');
  if plateforme not in ('toutes', 'android', 'ios', 'web', 'inconnue') then
    perform public.erreur_metier('INVALID_PLATFORM', 'Plateforme inconnue.');
  end if;
end;
$$;
revoke execute on function public.ai_bornes(jsonb) from public, anon, authenticated;

-- La forme d'une mesure (§9.3). Une variation contre zéro vaut null.
create or replace function public.ai_mesure(p_valeur numeric, p_precedente numeric, p_source text,
                                            p_fiabilite text, p_maj timestamptz default now())
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select jsonb_build_object(
    'valeur', p_valeur, 'precedente', p_precedente,
    'variation', case when p_precedente is null or p_precedente = 0 or p_valeur is null then null
                      else round((p_valeur - p_precedente) / p_precedente, 4) end,
    'source', p_source, 'mis_a_jour_le', p_maj, 'fiabilite', p_fiabilite, 'suivi', true)
$$;
revoke execute on function public.ai_mesure(numeric, numeric, text, text, timestamptz) from public, anon, authenticated;

-- Un taux sur un groupe de moins de 5 comptes est masqué (§9.3).
create or replace function public.ai_taux(p_num numeric, p_den numeric)
returns jsonb language sql immutable set search_path = '' as $$
  select case when p_den is null or p_den < 5 then jsonb_build_object('valeur', null, 'masque', true)
              else jsonb_build_object('valeur', round(p_num / p_den, 4), 'masque', false) end
$$;
revoke execute on function public.ai_taux(numeric, numeric) from public, anon, authenticated;

create or replace function public.ai_non_suivi(p_source text, p_raison text)
returns jsonb language sql immutable set search_path = '' as $$
  select jsonb_build_object('valeur', null, 'suivi', false, 'source', p_source,
                            'fiabilite', 'indisponible', 'raison', p_raison)
$$;
revoke execute on function public.ai_non_suivi(text, text) from public, anon, authenticated;

-- Plateforme d'un fait métier (§3.2) : celle de l'attribution, sinon « inconnue ».
create or replace function public.ai_plateforme_de(p_fait text, p_id uuid)
returns text language sql stable set search_path = '' as $$
  select coalesce((select a.plateforme from public.app_attributions a
                    where a.fait = p_fait and a.fait_id = p_id), 'inconnue')
$$;
revoke execute on function public.ai_plateforme_de(text, uuid) from public, anon, authenticated;

-- Date du premier événement reçu : avant elle, l'instrumentation n'existait pas.
create or replace function public.ai_debut_instrumentation()
returns timestamptz language sql stable set search_path = '' as $$
  select min(premiere_vue_le) from public.app_installations
$$;
revoke execute on function public.ai_debut_instrumentation() from public, anon, authenticated;

-- Fiabilité d'une mesure d'activité : « en_constitution » pendant les 30 premiers jours.
create or replace function public.ai_fiabilite_activite()
returns text language sql stable set search_path = '' as $$
  select case when public.ai_debut_instrumentation() is null then 'indisponible'
              when public.ai_debut_instrumentation() > now() - interval '30 days' then 'en_constitution'
              else 'quart_heure' end
$$;
revoke execute on function public.ai_fiabilite_activite() from public, anon, authenticated;


-- =============================================================================
-- 8. Lecture (§9.4) — toutes : exiger_proprietaire() d'abord
-- =============================================================================

-- Inscriptions (§3.4) -----------------------------------------------------------------
create or replace function public.ai_inscriptions(p_filtres jsonb default '{}'::jsonb)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  b record;
begin
  perform public.exiger_proprietaire();
  select * into b from public.ai_bornes(p_filtres);

  return (
    with ins as (
      select c.id, public.jour_sd(c.cree_le) as jour, c.supprime_le,
             public.ai_plateforme_de('inscription', c.id) as plateforme
        from public.clients c
       where c.role = 'client'
         and public.jour_sd(c.cree_le) between b.pdu and b.au
    ),
    filtre as (
      select * from ins where b.plateforme = 'toutes' or plateforme = b.plateforme
    )
    select jsonb_build_object(
      'periode', jsonb_build_object('du', b.du, 'au', b.au, 'precedente_du', b.pdu, 'precedente_au', b.pau),
      'plateforme', b.plateforme,
      'inscriptions', public.ai_mesure(
          (select count(*) from filtre where jour between b.du and b.au),
          (select count(*) from filtre where jour between b.pdu and b.pau), 'goship', 'temps_reel'),
      'par_plateforme', (select coalesce(jsonb_object_agg(p, n), '{}'::jsonb) from (
          select plateforme as p, count(*) as n from ins where jour between b.du and b.au group by plateforme) x),
      'par_jour', (select coalesce(jsonb_agg(jsonb_build_object('jour', d::date, 'valeur',
          (select count(*) from filtre f where f.jour = d::date)) order by d), '[]'::jsonb)
          from generate_series(b.du, b.au, interval '1 day') d),
      'cumul', (select count(*) from public.clients c where c.role = 'client'
                  and public.jour_sd(c.cree_le) <= b.au),
      'incomplets', (select count(*) from public.clients c where c.role = 'client'
                       and c.supprime_le is null and not public.profil_complet(c.id)),
      'supprimes', public.ai_mesure(
          (select count(*) from public.clients c where c.role = 'client'
             and public.jour_sd(c.supprime_le) between b.du and b.au),
          (select count(*) from public.clients c where c.role = 'client'
             and public.jour_sd(c.supprime_le) between b.pdu and b.pau), 'goship', 'temps_reel'))
  );
end;
$$;

-- Commandes (D2 : colis rattaché à un client ; date = recu_le) ----------------------
create or replace function public.ai_commandes(p_filtres jsonb default '{}'::jsonb)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  b record;
begin
  perform public.exiger_proprietaire();
  select * into b from public.ai_bornes(p_filtres);

  return (
    with cmd as (
      select k.id, k.client_id, public.jour_sd(k.recu_le) as jour,
             public.ai_plateforme_de('inscription', k.client_id) as plateforme
        from public.colis k
       where k.client_id is not null
    ),
    filtre as (select * from cmd where b.plateforme = 'toutes' or plateforme = b.plateforme),
    premieres as (
      select client_id, min(jour) as premier_jour, count(*) as nombre, min(plateforme) as plateforme
        from filtre where jour <= b.au group by client_id
    ),
    clients_f as (
      select c.id, public.jour_sd(c.cree_le) as inscrit
        from public.clients c
       where c.role = 'client' and c.supprime_le is null
         and public.jour_sd(c.cree_le) <= b.au
         and (b.plateforme = 'toutes' or public.ai_plateforme_de('inscription', c.id) = b.plateforme)
    )
    select jsonb_build_object(
      'periode', jsonb_build_object('du', b.du, 'au', b.au),
      'plateforme', b.plateforme,
      'note_plateforme', 'plateforme d''inscription du client : une commande est créée par l''équipe',
      'commandes', public.ai_mesure(
          (select count(*) from filtre where jour between b.du and b.au),
          (select count(*) from filtre where jour between b.pdu and b.pau), 'goship', 'temps_reel'),
      'par_jour', (select coalesce(jsonb_agg(jsonb_build_object('jour', d::date, 'valeur',
          (select count(*) from filtre f where f.jour = d::date)) order by d), '[]'::jsonb)
          from generate_series(b.du, b.au, interval '1 day') d),
      'premieres_commandes', public.ai_mesure(
          (select count(*) from premieres where premier_jour between b.du and b.au),
          (select count(*) from premieres where premier_jour between b.pdu and b.pau), 'goship', 'temps_reel'),
      'clients_ayant_commande', (select count(*) from clients_f cf where exists
          (select 1 from premieres p where p.client_id = cf.id)),
      'clients_jamais_commande', (select count(*) from clients_f cf where not exists
          (select 1 from premieres p where p.client_id = cf.id)),
      'clients_recurrents', (select count(*) from premieres where nombre >= 2),
      'delai_median_jours', (select percentile_cont(0.5) within group (order by p.premier_jour - cf.inscrit)
          from premieres p join clients_f cf on cf.id = p.client_id
         where p.premier_jour between b.du and b.au),
      'conversion_inscription_commande', public.ai_taux(
          (select count(*) from clients_f cf where cf.inscrit between b.du and b.au
              and exists (select 1 from premieres p where p.client_id = cf.id)),
          (select count(*) from clients_f cf where cf.inscrit between b.du and b.au)))
  );
end;
$$;

-- Pré-alertes (§3.4) ----------------------------------------------------------------
create or replace function public.ai_prealertes(p_filtres jsonb default '{}'::jsonb)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  b record;
begin
  perform public.exiger_proprietaire();
  select * into b from public.ai_bornes(p_filtres);

  return (
    with pa as (
      select p.id, p.client_id, p.colis_id, public.jour_sd(p.cree_le) as jour,
             public.ai_plateforme_de('prealerte', p.id) as plateforme
        from public.prealertes p
       where public.jour_sd(p.cree_le) between b.pdu and b.au
    ),
    filtre as (select * from pa where b.plateforme = 'toutes' or plateforme = b.plateforme)
    select jsonb_build_object(
      'periode', jsonb_build_object('du', b.du, 'au', b.au),
      'plateforme', b.plateforme,
      'prealertes', public.ai_mesure(
          (select count(*) from filtre where jour between b.du and b.au),
          (select count(*) from filtre where jour between b.pdu and b.pau), 'goship', 'temps_reel'),
      'note', 'les pré-alertes supprimées par le client avant l''instrumentation ne sont plus en base',
      'par_plateforme', (select coalesce(jsonb_object_agg(p, n), '{}'::jsonb) from (
          select plateforme as p, count(*) as n from pa where jour between b.du and b.au group by plateforme) x),
      'par_jour', (select coalesce(jsonb_agg(jsonb_build_object('jour', d::date, 'valeur',
          (select count(*) from filtre f where f.jour = d::date)) order by d), '[]'::jsonb)
          from generate_series(b.du, b.au, interval '1 day') d),
      'clients_avec_prealerte', (select count(distinct client_id) from filtre where jour between b.du and b.au),
      'devenues_colis', (select count(*) from filtre where jour between b.du and b.au and colis_id is not null),
      'creees_dans_l_app_puis_supprimees', (select count(*) from public.app_evenements e
          where e.nom = 'prealert_created' and e.proprietes ? 'prealerte_id'
            and public.jour_sd(e.survenu_le) between b.du and b.au
            and (b.plateforme = 'toutes' or e.plateforme = b.plateforme)
            and not exists (select 1 from public.prealertes p
                             where p.id = (e.proprietes ->> 'prealerte_id')::uuid)))
  );
end;
$$;

-- Activité dans l'app (§3.3) ----------------------------------------------------------
create or replace function public.ai_activite(p_filtres jsonb default '{}'::jsonb)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  b       record;
  v_fiab  text;
  v_debut timestamptz;
begin
  perform public.exiger_proprietaire();
  select * into b from public.ai_bornes(p_filtres);
  if b.plateforme = 'inconnue' then
    -- L'activité vient toujours d'une installation : sa plateforme est connue.
    return jsonb_build_object('plateforme', b.plateforme,
                              'actifs', public.ai_non_suivi('app', 'sans objet pour « Inconnue »'));
  end if;
  v_debut := public.ai_debut_instrumentation();
  if v_debut is null then
    return jsonb_build_object('plateforme', b.plateforme,
                              'actifs', public.ai_non_suivi('app', 'aucun événement reçu'));
  end if;
  v_fiab := public.ai_fiabilite_activite();

  return (
    with a as (
      select * from public.app_activite_jour
       where (b.plateforme = 'toutes' or plateforme = b.plateforme)
    ),
    clients_actifs as (   -- comptes clients non supprimés, inscrits au plus tard à la fin de la période
      select c.id from public.clients c
       where c.role = 'client' and c.supprime_le is null and public.jour_sd(c.cree_le) <= b.au
    ),
    derniere as (         -- rien d'après la fin de la période : une période passée garde ses chiffres
      select client_id, max(jour) filter (where activite_significative) as derniere_activite,
             max(jour) as derniere_vue
        from a where client_id is not null and jour <= b.au group by client_id
    )
    select jsonb_build_object(
      'periode', jsonb_build_object('du', b.du, 'au', b.au),
      'plateforme', b.plateforme,
      'debut_instrumentation', v_debut,
      'dau', public.ai_mesure(
          (select count(distinct client_id) from a where jour = b.au and activite_significative),
          (select count(distinct client_id) from a where jour = b.pau and activite_significative), 'app', v_fiab),
      'wau', public.ai_mesure(
          (select count(distinct client_id) from a where jour between b.au - 6 and b.au and activite_significative),
          (select count(distinct client_id) from a where jour between b.pau - 6 and b.pau and activite_significative),
          'app', v_fiab),
      'mau', public.ai_mesure(
          (select count(distinct client_id) from a where jour between b.au - 29 and b.au and activite_significative),
          (select count(distinct client_id) from a where jour between b.pau - 29 and b.pau and activite_significative),
          'app', v_fiab),
      'ont_ouvert', public.ai_mesure(
          (select count(distinct installation_id) from a where jour between b.du and b.au and ouvertures > 0),
          (select count(distinct installation_id) from a where jour between b.pdu and b.pau and ouvertures > 0),
          'app', v_fiab),
      'sessions', public.ai_mesure(
          (select coalesce(sum(sessions), 0) from a where jour between b.du and b.au),
          (select coalesce(sum(sessions), 0) from a where jour between b.pdu and b.pau), 'app', v_fiab),
      'actifs_dans_l_app', (select count(*) from derniere d join clients_actifs c on c.id = d.client_id
          where d.derniere_activite >= b.au - 29),
      'inactifs', (select count(*) from derniere d join clients_actifs c on c.id = d.client_id
          where d.derniere_activite is null or d.derniere_activite < b.au - 29),
      'jamais_vus', (select count(*) from clients_actifs c where not exists
          (select 1 from derniere d where d.client_id = c.id)),
      'fiabilite', v_fiab,
      'par_jour', (select coalesce(jsonb_agg(jsonb_build_object('jour', d::date,
          'actifs', (select count(distinct client_id) from a where a.jour = d::date and activite_significative),
          'ouvertures', (select coalesce(sum(ouvertures), 0) from a where a.jour = d::date)) order by d), '[]'::jsonb)
          from generate_series(b.du, b.au, interval '1 day') d),
      'retention', (select coalesce(jsonb_agg(r order by r ->> 'cohorte'), '[]'::jsonb) from (
          select jsonb_build_object('cohorte', to_char(date_trunc('month', premier), 'YYYY-MM'),
                   'taille', count(*),
                   'j1',  public.ai_taux(count(*) filter (where r1), count(*)),
                   'j7',  public.ai_taux(count(*) filter (where r7), count(*)),
                   'j30', public.ai_taux(count(*) filter (where r30), count(*))) as r
            from (select i.premier,
                         exists (select 1 from a x where x.installation_id = i.installation_id and x.jour = i.premier + 1)  as r1,
                         exists (select 1 from a x where x.installation_id = i.installation_id and x.jour = i.premier + 7)  as r7,
                         exists (select 1 from a x where x.installation_id = i.installation_id and x.jour = i.premier + 30) as r30
                    from (select installation_id, min(jour) as premier from a group by installation_id) i
                   where i.premier between b.du and b.au) c
           group by date_trunc('month', premier)) z))
  );
end;
$$;

-- Stores (§7) — natif seulement --------------------------------------------------------
create or replace function public.ai_store(p_filtres jsonb default '{}'::jsonb)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  b record;
begin
  perform public.exiger_proprietaire();
  select * into b from public.ai_bornes(p_filtres);

  return jsonb_build_object(
    'periode', jsonb_build_object('du', b.du, 'au', b.au),
    'sources', (select coalesce(jsonb_object_agg(s.source, jsonb_build_object(
        'suivi', exists (select 1 from public.store_metriques_jour m where m.source = s.source),
        'dernier_jour_couvert', (select max(jour) from public.store_metriques_jour m where m.source = s.source),
        'fiabilite', coalesce('j' || (public.jour_sd(now()) -
            (select max(jour) from public.store_metriques_jour m where m.source = s.source))::text, 'indisponible'),
        'metriques', (select coalesce(jsonb_agg(jsonb_build_object('jour', m.jour, 'metrique', m.metrique,
            'dimension', m.dimension, 'valeur', m.valeur, 'rapport', m.rapport) order by m.jour, m.metrique), '[]'::jsonb)
            from public.store_metriques_jour m
           where m.source = s.source and m.jour between b.du and b.au))), '{}'::jsonb)
        from (values ('google_play'), ('app_store')) s(source)
       where b.plateforme in ('toutes', case s.source when 'google_play' then 'android' else 'ios' end)),
    'synchronisations', (select coalesce(jsonb_agg(to_jsonb(x) order by x.demarree_le desc), '[]'::jsonb)
        from (select source, demarree_le, terminee_le, statut, code_erreur, lignes, dernier_jour_couvert,
                     prochain_essai_le
                from public.store_synchronisations order by demarree_le desc limit 20) x)
  );
end;
$$;

-- Installations : familles des stores + téléphones connus (jamais appelés installations)
create or replace function public.ai_installations(p_filtres jsonb default '{}'::jsonb)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  b record;
begin
  perform public.exiger_proprietaire();
  select * into b from public.ai_bornes(p_filtres);

  return jsonb_build_object(
    'periode', jsonb_build_object('du', b.du, 'au', b.au),
    'familles', (select coalesce(jsonb_agg(jsonb_build_object('famille', f.famille, 'source', f.source,
        'metrique', f.metrique, 'valeur', (select sum(m.valeur) from public.store_metriques_jour m
            where m.source = f.source and m.metrique = f.metrique and m.dimension = ''
              and m.jour between b.du and b.au))), '[]'::jsonb)
        from public.store_correspondances f
       where b.plateforme in ('toutes', case f.source when 'google_play' then 'android' else 'ios' end)),
    'installations_app', public.ai_mesure(
        (select count(*) from public.app_installations i
          where public.jour_sd(i.premiere_vue_le) between b.du and b.au
            and (b.plateforme = 'toutes' or i.plateforme = b.plateforme)),
        (select count(*) from public.app_installations i
          where public.jour_sd(i.premiere_vue_le) between b.pdu and b.pau
            and (b.plateforme = 'toutes' or i.plateforme = b.plateforme)),
        'app', public.ai_fiabilite_activite()),
    'note_installations_app', 'premières ouvertures vues par GoShip, pas les installations des stores',
    'telephones_connus', (select count(*) from public.appareils a
        where b.plateforme = 'toutes' or a.plateforme = b.plateforme),
    'note_telephones', 'téléphones ayant accepté les notifications : une borne basse, jamais des installations'
  );
end;
$$;

-- Funnel (§9.4) : partie app (par compte) et partie store (agrégats), sans taux entre elles
create or replace function public.ai_funnel(p_filtres jsonb default '{}'::jsonb)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  b record;
begin
  perform public.exiger_proprietaire();
  select * into b from public.ai_bornes(p_filtres);

  return (
    with inst as (   -- installations vues pour la première fois dans la période
      select i.id from public.app_installations i
       where public.jour_sd(i.premiere_vue_le) between b.du and b.au
         and (b.plateforme = 'toutes' or i.plateforme = b.plateforme)
    ),
    debut as (select distinct e.installation_id from public.app_evenements e
               join inst on inst.id = e.installation_id where e.nom = 'registration_started'),
    inscrits as (select distinct e.installation_id, e.client_id from public.app_evenements e
                  join inst on inst.id = e.installation_id where e.nom = 'registration_completed'),
    avec_pa as (select distinct i.client_id from inscrits i
                 where exists (select 1 from public.prealertes p where p.client_id = i.client_id)),
    avec_cmd as (select distinct i.client_id from inscrits i
                  where exists (select 1 from public.colis k where k.client_id = i.client_id))
    select jsonb_build_object(
      'periode', jsonb_build_object('du', b.du, 'au', b.au),
      'app', jsonb_build_object(
        'premiere_ouverture', (select count(*) from inst),
        'debut_inscription',  (select count(*) from debut),
        'inscription',        (select count(*) from inscrits),
        'premiere_prealerte', (select count(*) from avec_pa),
        'premiere_commande',  (select count(*) from avec_cmd),
        'note', 'événements limités à 90 jours : une période plus ancienne est incomplète'),
      'store', public.ai_store(p_filtres) -> 'sources',
      'note', 'les deux parties ne comptent pas les mêmes personnes : aucun taux entre elles')
  );
end;
$$;

-- Santé du module ---------------------------------------------------------------------
create or replace function public.ai_sante()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.exiger_proprietaire();
  return jsonb_build_object(
    'derniere_agregation', (select max(calcule_le) from public.app_activite_jour),
    'dernier_evenement_recu', (select max(recu_le) from public.app_evenements),
    'volumes', jsonb_build_object(
        'app_evenements',    pg_total_relation_size('public.app_evenements'),
        'app_activite_jour', pg_total_relation_size('public.app_activite_jour'),
        'base',              pg_database_size(current_database())),
    'ignores_7_jours', (select coalesce(jsonb_object_agg(raison, n), '{}'::jsonb) from (
        select raison, sum(nombre) as n from public.app_ignores_jour
         where jour >= public.jour_sd(now()) - 6 group by raison) x),
    'synchronisations', (select coalesce(jsonb_object_agg(source, to_jsonb(s) - 'source'), '{}'::jsonb) from (
        select distinct on (source) source, statut, terminee_le, dernier_jour_couvert, code_erreur
          from public.store_synchronisations order by source, demarree_le desc) s)
  );
end;
$$;

-- Vue d'ensemble : assemble les autres lectures -------------------------------------------
create or replace function public.ai_synthese(p_filtres jsonb default '{}'::jsonb)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_ins jsonb; v_cmd jsonb; v_pa jsonb; v_act jsonb; v_inst jsonb;
begin
  perform public.exiger_proprietaire();
  v_ins  := public.ai_inscriptions(p_filtres);
  v_cmd  := public.ai_commandes(p_filtres);
  v_pa   := public.ai_prealertes(p_filtres);
  v_act  := public.ai_activite(p_filtres);
  v_inst := public.ai_installations(p_filtres);
  return jsonb_build_object(
    'periode', v_ins -> 'periode',
    'plateforme', v_ins -> 'plateforme',
    'installations', v_inst -> 'familles',
    'installations_app', v_inst -> 'installations_app',
    'actifs_dans_l_app', v_act -> 'actifs_dans_l_app',
    'inactifs', v_act -> 'inactifs',
    'mau', v_act -> 'mau',
    'inscriptions', v_ins -> 'inscriptions',
    'commandes', v_cmd -> 'commandes',
    'prealertes', v_pa -> 'prealertes',
    'conversion_inscription_commande', v_cmd -> 'conversion_inscription_commande',
    'alertes_non_vues', (select count(*) from public.ai_alertes where vue_le is null),
    'sante', public.ai_sante() -> 'synchronisations'
  );
end;
$$;

do $$
declare f text;
begin
  foreach f in array array['ai_inscriptions(jsonb)', 'ai_commandes(jsonb)', 'ai_prealertes(jsonb)',
                           'ai_activite(jsonb)', 'ai_store(jsonb)', 'ai_installations(jsonb)',
                           'ai_funnel(jsonb)', 'ai_synthese(jsonb)', 'ai_sante()'] loop
    execute format('revoke execute on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end;
$$;


-- =============================================================================
-- 9. Alertes (§4.9) — nées éteintes (D14), affichées au propriétaire seul
-- =============================================================================

-- Évalue les règles actives sur la veille. Une règle sans seuil ne lève rien.
create or replace function public.evaluer_alertes_ai()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  r        public.ai_alertes_regles;
  v_hier   date := public.jour_sd(now()) - 1;
  v_val    numeric;
  v_ref    numeric;
  v_levee  boolean;
  v_n      integer := 0;
begin
  for r in select * from public.ai_alertes_regles where active and seuil is not null loop
    v_val := null; v_ref := null;
    -- Valeur sur la fenêtre finissant hier, et sur la fenêtre précédente
    if r.mesure = 'inscriptions' then
      select count(*) filter (where public.jour_sd(cree_le) between v_hier - r.fenetre_jours + 1 and v_hier),
             count(*) filter (where public.jour_sd(cree_le) between v_hier - 2 * r.fenetre_jours + 1
                                                               and v_hier - r.fenetre_jours)
        into v_val, v_ref from public.clients where role = 'client';
    elsif r.mesure = 'commandes' then
      select count(*) filter (where public.jour_sd(recu_le) between v_hier - r.fenetre_jours + 1 and v_hier),
             count(*) filter (where public.jour_sd(recu_le) between v_hier - 2 * r.fenetre_jours + 1
                                                               and v_hier - r.fenetre_jours)
        into v_val, v_ref from public.colis where client_id is not null;
    elsif r.mesure = 'actifs_app' then
      select count(distinct client_id) filter (where jour between v_hier - r.fenetre_jours + 1 and v_hier),
             count(distinct client_id) filter (where jour between v_hier - 2 * r.fenetre_jours + 1
                                                             and v_hier - r.fenetre_jours)
        into v_val, v_ref from public.app_activite_jour where activite_significative;
    elsif r.mesure = 'retard_store_jours' then
      select public.jour_sd(now()) - max(jour) into v_val from public.store_metriques_jour;
    elsif r.mesure = 'evenements_ignores' then
      select coalesce(sum(nombre), 0) into v_val from public.app_ignores_jour where jour = v_hier;
    else
      continue;   -- mesure pas encore branchée (ex. conversion_commande) : rien n'est levé
    end if;
    continue when v_val is null;

    v_levee := case r.comparaison
      when 'sous'       then v_val < r.seuil
      when 'au_dessus'  then v_val > r.seuil
      when 'baisse_pct' then v_ref > 0 and (v_ref - v_val) / v_ref * 100 >= r.seuil
      when 'hausse_pct' then v_ref > 0 and (v_val - v_ref) / v_ref * 100 >= r.seuil
    end;
    if v_levee then
      insert into public.ai_alertes (regle, jour, valeur, reference)
      values (r.code, v_hier, v_val, v_ref)
      on conflict (regle, jour) do nothing;
      v_n := v_n + 1;
    end if;
  end loop;
  return v_n;
end;
$$;
revoke execute on function public.evaluer_alertes_ai() from public, anon, authenticated;

create or replace function public.ai_alertes()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.exiger_proprietaire();
  return jsonb_build_object(
    'regles', (select coalesce(jsonb_agg(to_jsonb(r) - 'modifiee_par' order by r.code), '[]'::jsonb)
                 from public.ai_alertes_regles r),
    'alertes', (select coalesce(jsonb_agg(to_jsonb(a) order by a.levee_le desc), '[]'::jsonb)
                  from (select * from public.ai_alertes where vue_le is null order by levee_le desc limit 100) a));
end;
$$;

create or replace function public.regler_alerte_ai(p_code text, p_champs jsonb, p_motif text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_avant public.ai_alertes_regles;
  v_apres public.ai_alertes_regles;
begin
  perform public.exiger_proprietaire();
  if length(btrim(coalesce(p_motif, ''))) < 5 then
    perform public.erreur_metier('REASON_REQUIRED', 'Indiquez un motif (5 caractères au moins).');
  end if;
  select * into v_avant from public.ai_alertes_regles where code = p_code for update;
  if not found then
    perform public.erreur_metier('NOT_FOUND', 'Règle inconnue.');
  end if;
  update public.ai_alertes_regles
     set active        = coalesce((p_champs ->> 'active')::boolean, active),
         seuil         = case when p_champs ? 'seuil' then (p_champs ->> 'seuil')::numeric else seuil end,
         fenetre_jours = coalesce((p_champs ->> 'fenetre_jours')::integer, fenetre_jours),
         plateforme    = coalesce(p_champs ->> 'plateforme', plateforme),
         modifiee_le   = now(),
         modifiee_par  = auth.uid()
   where code = p_code
  returning * into v_apres;
  perform set_config('goship.motif', p_motif, true);
  perform public.auditer('ai_alerte.reglage', 'ai_alerte', p_code, to_jsonb(v_avant), to_jsonb(v_apres));
  return to_jsonb(v_apres) - 'modifiee_par';
end;
$$;

create or replace function public.marquer_alertes_ai_vues(p_ids bigint[])
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare v_n integer;
begin
  perform public.exiger_proprietaire();
  update public.ai_alertes set vue_le = now() where id = any (p_ids) and vue_le is null;
  get diagnostics v_n = row_count;
  return v_n;
end;
$$;

revoke execute on function public.ai_alertes() from public, anon;
grant execute on function public.ai_alertes() to authenticated;
revoke execute on function public.regler_alerte_ai(text, jsonb, text) from public, anon;
grant execute on function public.regler_alerte_ai(text, jsonb, text) to authenticated;
revoke execute on function public.marquer_alertes_ai_vues(bigint[]) from public, anon;
grant execute on function public.marquer_alertes_ai_vues(bigint[]) to authenticated;


-- =============================================================================
-- 10. Tâche planifiée (§8) — toutes les 15 minutes ; purge et alertes vers 3 h
-- =============================================================================
-- Sans pg_cron, rien ne se perd : les événements attendent, et l'agrégation
-- rattrape les deux derniers jours au premier passage. battement() surveille déjà
-- toute tâche « goship-… » en échec.
do $cron$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('goship-app-intelligence', '7-59/15 * * * *', 'select public.travailler_app_intelligence()');
  else
    raise notice 'pg_cron absent : l''activité ne sera pas agrégée tant qu''il n''est pas activé.';
  end if;
end
$cron$;


-- =============================================================================
-- 11. Contrôle
-- =============================================================================
-- tables : 11 ; tables_fermees : true ; fonctions_ai : 12 ; regles_eteintes : 6 ;
-- ouvertes_aux_visiteurs : enregistrer_evenements_app ; proprietaires : 0 au premier
-- passage (le propriétaire s'ajoute ensuite, voir la partie 2) ;
-- tache : 1 (0 si pg_cron n'est pas activé : voir la partie 10).
select (select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace
         where n.nspname = 'public' and c.relkind = 'r'
           and c.relname in ('app_proprietaires', 'app_installations', 'app_evenements', 'app_activite_jour',
                             'app_attributions', 'app_ignores_jour', 'store_metriques_jour', 'store_correspondances',
                             'store_synchronisations', 'ai_alertes_regles', 'ai_alertes')) as tables,
       not exists (select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
                    where n.nspname = 'public' and c.relkind = 'r'
                      and c.relname in ('app_proprietaires', 'app_installations', 'app_evenements', 'app_activite_jour',
                                        'app_attributions', 'app_ignores_jour', 'store_metriques_jour', 'store_correspondances',
                                        'store_synchronisations', 'ai_alertes_regles', 'ai_alertes')
                      and (not c.relrowsecurity
                           or has_table_privilege('anon', c.oid, 'select, insert, update, delete')
                           or has_table_privilege('authenticated', c.oid, 'select, insert, update, delete'))) as tables_fermees,
       (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
         where n.nspname = 'public' and p.proname in ('ai_est_proprietaire', 'ai_synthese', 'ai_installations', 'ai_activite',
               'ai_store', 'ai_inscriptions', 'ai_commandes', 'ai_prealertes', 'ai_funnel', 'ai_sante',
               'ai_alertes', 'regler_alerte_ai')) as fonctions_ai,
       (select count(*) from public.ai_alertes_regles where not active and seuil is null) as regles_eteintes,
       (select string_agg(p.proname, ', ' order by p.proname) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
         where n.nspname = 'public' and has_function_privilege('anon', p.oid, 'execute')
           and (p.proname like 'ai\_%' or p.proname like 'app\_%' or p.proname like 'store\_%'
                or p.proname in ('enregistrer_evenements_app', 'importer_metriques_store', 'est_proprietaire',
                                 'exiger_proprietaire', 'agreger_activite_app', 'purger_app_intelligence',
                                 'travailler_app_intelligence', 'effacer_traces_app', 'evaluer_alertes_ai',
                                 'regler_alerte_ai', 'marquer_alertes_ai_vues'))) as ouvertes_aux_visiteurs,
       (select count(*) from public.app_proprietaires) as proprietaires,
       case when to_regclass('cron.job') is null then 0
            else (xpath('/row/n/text()', query_to_xml(
                    'select count(*) as n from cron.job where jobname = ''goship-app-intelligence''', false, true, '')))[1]::text::integer
       end as tache;
