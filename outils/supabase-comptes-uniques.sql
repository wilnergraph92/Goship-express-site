-- =============================================================================
-- Goship Express — Comptes uniques : un téléphone et un e-mail par compte client
-- (n° 49, demande du propriétaire du 03/12/2026 ; conception : docs/comptes-uniques.md)
-- =============================================================================
-- À exécuter dans Supabase > SQL Editor, APRÈS toute la chaîne (outils/migrations.txt),
-- jusqu'à supabase-balance-devise.sql. Rejouable sans risque : rien n'est supprimé, et
-- une deuxième exécution ne change aucune donnée.
--
-- Pourquoi : rien n'empêchait deux comptes avec le même numéro (écrit de dix façons :
-- « +509 3000 0000 », « 30000000 »…), ni deux inscriptions envoyées au même instant.
-- Les points de bienvenue et le parrainage pouvaient se gagner plusieurs fois.
--
-- Ce que fait ce fichier :
--   - clients.telephone_e164 : le numéro au format international (+50930000000),
--     CALCULÉ par la base depuis le numéro saisi et le pays (aucune page ne l'écrit) ;
--   - un seul compte client ACTIF par numéro et par adresse : déclencheur avec verrou
--     (deux inscriptions simultanées passent l'une après l'autre), plus deux index
--     uniques partiels ; les comptes de l'équipe ne sont pas concernés ;
--   - les doublons déjà là sont MARQUÉS (doublon_a_revoir), jamais bloqués ni fusionnés
--     d'office : décision du propriétaire, une fusion à la fois, avec son accord ;
--   - la fusion de deux comptes (clients.merge, administrateur seulement) : rien de
--     l'historique ne bouge (factures, paiements, comptabilité) ; le compte secondaire
--     est archivé et sa connexion bloquée, jamais effacé ;
--   - le numéro vérifié par code (Supabase Auth + Twilio Verify) : préparation limitée,
--     recopie du numéro vérifié, historique immuable, avis au client ;
--   - les points de bienvenue et le parrainage : une fois par numéro, même après une
--     suppression du compte (empreinte du numéro, jamais le numéro).
--
-- Redéfinit permissions_du_role (copie de supabase.sql, clients.merge en plus) et
-- programmes_compte_cree (supabase-campagnes.sql) : relancer supabase-campagnes.sql
-- ou une copie de permissions_du_role impose de relancer ce fichier.
--
-- Contenu :
--    1. garde : la chaîne est-elle à jour ?
--    2. le téléphone normalisé, masqué, son empreinte
--    3. colonnes et tables
--    4. réglages (éteints à l'installation)
--    5. les doublons déjà là : marqués
--    6. l'unicité : index, déclencheur avant écriture
--    7. après un changement : historique, avis, marques revues
--    8. le numéro vérifié par code
--    9. pré-alertes : numéro vérifié quand c'est obligatoire
--   10. bienvenue et parrainage : une fois par numéro
--   11. la gestion des doublons et la fusion
--   12. permissions (clients.merge)
--   13. avis « téléphone modifié »
--   14. droits
--   15. contrôle
-- =============================================================================


-- 1. Garde ------------------------------------------------------------------------
do $garde$
begin
  if not exists (select 1 from information_schema.columns
                  where table_schema = 'public' and table_name = 'factures' and column_name = 'balance_usd')
     or not exists (select 1 from information_schema.columns
                     where table_schema = 'public' and table_name = 'clients' and column_name = 'supprime_le')
     or to_regprocedure('public.programmes_compte_cree()') is null
     or to_regprocedure('public.points_ecrire(uuid, text, integer, text, text, text, text, uuid, date, bigint, uuid)') is null
     or to_regclass('public.notification_modeles') is null then
    raise exception 'Base incomplète : exécutez d''abord toute la chaîne (outils/migrations.txt), jusqu''à supabase-balance-devise.sql, puis ce fichier.';
  end if;
end;
$garde$;


-- 2. Le téléphone normalisé -------------------------------------------------------
-- E.164 (« +50930000000 »), ou null si le numéro est illisible. Mêmes règles que
-- libphonenumber-js pour nos pays (la page vérifie d'abord, la base revérifie) :
--   + ou 00 en tête : l'indicatif est dans le numéro ;
--   sinon le pays du profil : HT 8 chiffres → +509 ; DO et US 10 chiffres → +1 ;
--   « 509 » + 8 chiffres et « 1 » + 10 chiffres sont acceptés sans le + ;
--   Haïti : premier chiffre de 2 à 9 ; plan nord-américain : indicatif et central ne
--   commencent ni par 0 ni par 1 ; autre indicatif : 8 à 15 chiffres (norme E.164).
-- IMMUTABLE : la colonne calculée telephone_e164 s'en sert. Changer ces règles demande
-- de recalculer la colonne (la retirer et la remettre), jamais de la modifier ici seule.
create or replace function public.normaliser_telephone(p_telephone text, p_pays text default '')
returns text
language plpgsql
immutable
set search_path = ''
as $$
declare
  v text := trim(coalesce(p_telephone, ''));
  v_chiffres text;
  v_international boolean;
  v_pays text := upper(trim(coalesce(p_pays, '')));
begin
  if v = '' or v !~ '^[0-9+()./\s-]+$' or length(v) > 40 then
    return null;
  end if;
  v_chiffres := regexp_replace(v, '\D', '', 'g');
  v_international := left(v, 1) = '+' or left(v_chiffres, 2) = '00';
  if left(v_chiffres, 2) = '00' then
    v_chiffres := substr(v_chiffres, 3);
  end if;
  if not v_international then
    if v_pays = 'HT' and length(v_chiffres) = 8 then
      v_chiffres := '509' || v_chiffres;
    elsif v_pays in ('DO', 'US') and length(v_chiffres) = 10 then
      v_chiffres := '1' || v_chiffres;
    elsif length(v_chiffres) = 11 and left(v_chiffres, 3) = '509' then
      null;   -- « 509 3000 0000 » écrit sans le +
    elsif length(v_chiffres) = 11 and left(v_chiffres, 1) = '1' then
      null;   -- « 1 809 555 0100 »
    elsif v_pays = '' and length(v_chiffres) = 8 then
      v_chiffres := '509' || v_chiffres;   -- les anciens profils sans pays sont haïtiens
    else
      return null;
    end if;
  end if;
  if left(v_chiffres, 3) = '509' then
    return case when v_chiffres ~ '^509[2-9][0-9]{7}$' then '+' || v_chiffres end;
  elsif left(v_chiffres, 1) = '1' then
    return case when v_chiffres ~ '^1[2-9][0-9]{2}[2-9][0-9]{6}$' then '+' || v_chiffres end;
  elsif v_chiffres ~ '^[2-9][0-9]{7,14}$' then
    return '+' || v_chiffres;
  end if;
  return null;
end;
$$;

-- « +509 ••• ••34 » : ce que l'équipe voit dans la liste des doublons, et l'avis au client
create or replace function public.masquer_telephone(p_e164 text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case when coalesce(p_e164, '') = '' then ''
              when left(p_e164, 4) = '+509' then '+509 ••• ••' || right(p_e164, 2)
              when left(p_e164, 2) = '+1' then '+1 ••• ••• ••' || right(p_e164, 2)
              else left(p_e164, 3) || ' ••• ••' || right(p_e164, 2) end
$$;

create or replace function public.masquer_email(p_email text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case when position('@' in coalesce(p_email, '')) < 2 then coalesce(p_email, '')
              else left(p_email, 1) || '•••' || substr(p_email, position('@' in p_email)) end
$$;

-- L'empreinte d'un numéro : ce que garde avantages_telephone, jamais le numéro lui-même
create or replace function public.empreinte_telephone(p_e164 text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case when coalesce(p_e164, '') = '' then null
              else encode(sha256(convert_to('goship-telephone:' || p_e164, 'UTF8')), 'hex') end
$$;


-- 3. Colonnes et tables -----------------------------------------------------------
-- Calculée : ajoutée sans réécrire aucune ligne du journal, jamais écrite par une page.
alter table public.clients add column if not exists telephone_e164 text
  generated always as (public.normaliser_telephone(telephone, pays)) stored;
alter table public.clients add column if not exists telephone_verifie_le timestamptz;
alter table public.clients add column if not exists doublon_a_revoir boolean not null default false;
-- Le compte principal d'un compte archivé par une fusion. Pas de clé étrangère : les
-- profils suivent auth.users en cascade, une fusion ne doit jamais rien entraîner.
alter table public.clients add column if not exists fusionne_dans uuid;
alter table public.clients add column if not exists fusionne_le timestamptz;

create index if not exists clients_telephone_e164_idx on public.clients (telephone_e164)
  where telephone_e164 is not null;
create index if not exists clients_email_bas_idx on public.clients (lower(trim(email)))
  where email <> '';
create index if not exists clients_doublons_idx on public.clients (doublon_a_revoir)
  where doublon_a_revoir;

-- Chaque changement de numéro, d'où qu'il vienne. Ne se modifie ni ne s'efface.
create table if not exists public.telephones_historique (
  id         bigint generated always as identity primary key,
  client_id  uuid not null,
  ancien     text,
  nouveau    text,
  source     text not null check (source in ('client', 'equipe', 'verification', 'systeme')),
  auteur_id  uuid,
  cree_le    timestamptz not null default now()
);
create index if not exists telephones_historique_client_idx on public.telephones_historique (client_id, id desc);

-- Les demandes de code (avant l'envoi d'un SMS, qui coûte) : comptées pour les limites
create table if not exists public.telephones_demandes (
  id              bigint generated always as identity primary key,
  client_id       uuid not null,
  telephone_e164  text,
  refusee         text,          -- null = acceptée ; sinon la raison (indisponible, …)
  cree_le         timestamptz not null default now(),
  expire_le       timestamptz not null default now() + interval '15 minutes',
  utilisee_le     timestamptz
);
create index if not exists telephones_demandes_client_idx on public.telephones_demandes (client_id, cree_le desc);

-- Les fusions faites : qui, quand, pourquoi, ce qui a bougé. Ne se modifient ni ne s'effacent.
create table if not exists public.comptes_fusions (
  id             bigint generated always as identity primary key,
  principal_id   uuid not null,
  secondaire_id  uuid not null unique,
  motif          text not null,
  auteur_id      uuid,
  fait_le        timestamptz not null default now(),
  avant          jsonb not null default '{}'::jsonb,
  deplace        jsonb not null default '{}'::jsonb
);

-- Un numéro qui a déjà eu un avantage (bienvenue, parrainage) : son empreinte, pas le numéro
create table if not exists public.avantages_telephone (
  empreinte   text not null,
  programme   text not null check (programme in ('bienvenue', 'parrainage')),
  client_id   uuid not null,
  accorde_le  timestamptz not null default now(),
  primary key (empreinte, programme)
);

alter table public.telephones_historique enable row level security;
alter table public.telephones_demandes enable row level security;
alter table public.comptes_fusions enable row level security;
alter table public.avantages_telephone enable row level security;
revoke all on public.telephones_historique, public.telephones_demandes, public.comptes_fusions,
              public.avantages_telephone from anon, authenticated;

create or replace function public.trace_immuable()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  perform public.erreur_metier('RECORD_LOCKED', 'Cette trace ne se modifie ni ne s''efface.');
  return null;
end;
$$;
drop trigger if exists telephones_historique_immuable on public.telephones_historique;
create trigger telephones_historique_immuable before update or delete on public.telephones_historique
  for each row execute function public.trace_immuable();
drop trigger if exists comptes_fusions_immuable on public.comptes_fusions;
create trigger comptes_fusions_immuable before update or delete on public.comptes_fusions
  for each row execute function public.trace_immuable();


-- 4. Réglages -----------------------------------------------------------------------
-- Éteints à l'installation : sans Twilio Verify configuré dans Supabase Auth, aucun code
-- ne partirait. Allumés par l'administrateur depuis l'onglet Équipe.
--   verification_obligatoire  un compte créé APRÈS l'allumage vérifie son numéro avant
--                             sa première pré-alerte, et ses points de bienvenue
--                             attendent la vérification ; les comptes existants ne sont
--                             pas bloqués ;
--   changement_par_code       le client ne change son numéro que par un code.
create table if not exists public.comptes_reglage (
  id                        boolean primary key default true check (id),
  verification_obligatoire  boolean not null default false,
  verification_depuis       timestamptz,
  changement_par_code       boolean not null default false,
  maj_le                    timestamptz not null default now(),
  maj_par                   uuid
);
insert into public.comptes_reglage (id) values (true) on conflict (id) do nothing;
alter table public.comptes_reglage enable row level security;
revoke all on public.comptes_reglage from anon, authenticated;

create or replace function public.comptes_reglages()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  r public.comptes_reglage;
begin
  perform public.exiger_permission('clients.view');
  select * into r from public.comptes_reglage where id;
  return jsonb_build_object('verification_obligatoire', r.verification_obligatoire,
                            'verification_depuis', r.verification_depuis,
                            'changement_par_code', r.changement_par_code,
                            'maj_le', r.maj_le);
end;
$$;

create or replace function public.regler_comptes(p_champs jsonb, p_motif text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  r public.comptes_reglage;
  v_verif boolean;
  v_code boolean;
  v_motif text := trim(coalesce(p_motif, ''));
begin
  perform public.exiger_permission('settings.manage');
  if length(v_motif) < 5 then
    perform public.erreur_metier('REASON_REQUIRED', 'Indiquez un motif (5 caractères au moins).');
  end if;
  select * into r from public.comptes_reglage where id for update;
  v_verif := coalesce((p_champs ->> 'verification_obligatoire')::boolean, r.verification_obligatoire);
  v_code := coalesce((p_champs ->> 'changement_par_code')::boolean, r.changement_par_code);
  perform set_config('goship.motif', left(v_motif, 300), true);
  update public.comptes_reglage
     set verification_obligatoire = v_verif,
         -- La date d'allumage : seuls les comptes créés après sont tenus de vérifier
         verification_depuis = case when v_verif and not r.verification_obligatoire then now()
                                    else r.verification_depuis end,
         changement_par_code = v_code, maj_le = now(), maj_par = auth.uid()
   where id;
  perform public.auditer('comptes.reglage', 'reglage', 'comptes',
                         jsonb_build_object('verification_obligatoire', r.verification_obligatoire,
                                            'changement_par_code', r.changement_par_code),
                         jsonb_build_object('verification_obligatoire', v_verif, 'changement_par_code', v_code));
  return public.comptes_reglages();
end;
$$;


-- 5. Les doublons déjà là : marqués ---------------------------------------------------
-- Un compte client actif (ni supprimé, ni archivé) qui partage son numéro normalisé ou
-- son adresse avec un autre. Il continue de fonctionner ; la marque l'écarte seulement des
-- index uniques. Rejoué, ce bloc ne trouve rien de neuf (le déclencheur l'empêche).
create or replace function public.compte_actif(c public.clients)
returns boolean
language sql
stable
set search_path = ''
as $$
  select c.role = 'client' and c.supprime_le is null and c.fusionne_dans is null
$$;

-- Un autre compte actif a-t-il ce numéro ou cette adresse ?
create or replace function public.compte_en_conflit(p_id uuid, p_e164 text, p_email text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.clients c
                  where c.id <> p_id and c.role = 'client' and c.supprime_le is null and c.fusionne_dans is null
                    and ((p_e164 is not null and c.telephone_e164 = p_e164)
                      or (trim(coalesce(p_email, '')) <> '' and c.email <> ''
                          and lower(trim(c.email)) = lower(trim(p_email)))))
$$;

do $marquer$
declare
  v_avant text := coalesce(current_setting('goship.motif', true), '');
begin
  perform set_config('goship.motif', 'Doublon possible repéré à l''installation (comptes uniques)', true);
  update public.clients c
     set doublon_a_revoir = true
   where not c.doublon_a_revoir and public.compte_actif(c)
     and public.compte_en_conflit(c.id, c.telephone_e164, c.email);
  perform set_config('goship.motif', v_avant, true);
end;
$marquer$;


-- 6. L'unicité --------------------------------------------------------------------------
-- Les index tiennent la règle même face au SQL Editor, pour les comptes non marqués.
create unique index if not exists clients_telephone_unique on public.clients (telephone_e164)
  where telephone_e164 is not null and role = 'client' and supprime_le is null
    and fusionne_dans is null and not doublon_a_revoir;
create unique index if not exists clients_email_unique on public.clients (lower(trim(email)))
  where email <> '' and role = 'client' and supprime_le is null
    and fusionne_dans is null and not doublon_a_revoir;

-- Le déclencheur tient la règle pour tous (comptes marqués compris), avec un verrou par
-- numéro et par adresse : deux inscriptions simultanées passent l'une après l'autre.
-- La source d'un changement de numéro (goship.telephone_source) : « verification » quand
-- il vient d'un code vérifié par Supabase Auth ; sinon le client lui-même, l'équipe, ou
-- la base (aucun compte connecté).
create or replace function public.garder_compte_unique()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_e164 text := public.normaliser_telephone(new.telephone, new.pays);
  v_ancien text;
  v_mail text := lower(trim(coalesce(new.email, '')));
  v_source text := coalesce(nullif(current_setting('goship.telephone_source', true), ''), '');
  v_change_tel boolean;
  v_change_mail boolean;
  r public.comptes_reglage;
begin
  if tg_op = 'UPDATE' then
    v_ancien := public.normaliser_telephone(old.telephone, old.pays);
    v_change_tel := v_e164 is distinct from v_ancien;
    v_change_mail := v_mail <> lower(trim(coalesce(old.email, '')));
  else
    v_change_tel := true;
    v_change_mail := true;
  end if;

  -- Un numéro saisi ou changé doit être lisible (un ancien numéro illisible n'est pas refusé
  -- tant qu'on n'y touche pas)
  if trim(coalesce(new.telephone, '')) <> '' and v_e164 is null
     and (tg_op = 'INSERT' or trim(new.telephone) is distinct from trim(coalesce(old.telephone, ''))) then
    perform public.erreur_metier('PHONE_INVALID',
      'Ce numéro de téléphone n''est pas valide. Indiquez-le avec l''indicatif du pays, par exemple +509 3412 3456.');
  end if;

  -- Le client change lui-même son numéro alors qu'un code est exigé (« Supprimer mon
  -- compte », qui efface le numéro, n'est pas un changement)
  if tg_op = 'UPDATE' and v_change_tel and v_source <> 'verification' and auth.uid() = new.id
     and new.role = 'client' and new.supprime_le is null then
    select * into r from public.comptes_reglage where id;
    if r.changement_par_code then
      perform public.erreur_metier('PHONE_CHANGE_NEEDS_CODE',
        'Pour changer de numéro, confirmez le nouveau par le code reçu par SMS.');
    end if;
  end if;
  -- Un numéro qui change n'est plus vérifié, sauf s'il vient de l'être
  if tg_op = 'UPDATE' and v_change_tel and v_source <> 'verification' then
    new.telephone_verifie_le := null;
  end if;

  if new.role <> 'client' or new.supprime_le is not null or new.fusionne_dans is not null
     or not (v_change_tel or v_change_mail) then
    return new;
  end if;
  if v_e164 is not null and v_change_tel then
    perform pg_advisory_xact_lock(hashtextextended('goship-telephone:' || v_e164, 0));
  end if;
  if v_mail <> '' and v_change_mail then
    perform pg_advisory_xact_lock(hashtextextended('goship-email:' || v_mail, 0));
  end if;
  if (v_change_tel and public.compte_en_conflit(new.id, v_e164, null))
     or (v_change_mail and public.compte_en_conflit(new.id, null, v_mail)) then
    if tg_op = 'INSERT' then
      perform public.erreur_metier('ACCOUNT_MAYBE_EXISTS',
        'Ce numéro de téléphone ou cette adresse email est peut-être déjà associé à un compte GoShip Express. '
        || 'Veuillez vous connecter ou récupérer votre compte existant.');
    elsif v_change_tel and public.compte_en_conflit(new.id, v_e164, null) then
      perform public.erreur_metier('PHONE_ALREADY_USED',
        'Ce numéro de téléphone est peut-être déjà associé à un compte GoShip Express. '
        || 'Utilisez un autre numéro ou contactez le service client.');
    else
      perform public.erreur_metier('EMAIL_ALREADY_USED',
        'Cette adresse email est peut-être déjà associée à un compte GoShip Express. '
        || 'Utilisez une autre adresse ou contactez le service client.');
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists garder_compte_unique on public.clients;
create trigger garder_compte_unique
  before insert or update of telephone, pays, email on public.clients
  for each row execute function public.garder_compte_unique();


-- 7. Après un changement ------------------------------------------------------------
-- Les marques « à revoir » des comptes qui ne sont plus en conflit tombent : après une
-- fusion, un numéro changé, un compte supprimé. La mise à jour d'une marque ne relance
-- pas ce déclencheur (doublon_a_revoir n'est pas dans sa liste de colonnes).
create or replace function public.revoir_doublons(p_cles_tel text[], p_cles_mail text[])
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_n integer;
  v_avant text := coalesce(current_setting('goship.motif', true), '');
begin
  perform set_config('goship.motif', 'Plus de doublon : marque retirée', true);
  update public.clients c
     set doublon_a_revoir = false
   where c.doublon_a_revoir
     and (c.telephone_e164 = any (coalesce(p_cles_tel, '{}'))
          or (c.email <> '' and lower(trim(c.email)) = any (coalesce(p_cles_mail, '{}'))))
     and not (public.compte_actif(c) and public.compte_en_conflit(c.id, c.telephone_e164, c.email));
  get diagnostics v_n = row_count;
  perform set_config('goship.motif', v_avant, true);
  return v_n;
end;
$$;

create or replace function public.apres_changement_compte()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_source text := coalesce(nullif(current_setting('goship.telephone_source', true), ''), '');
  v_id bigint;
begin
  if new.telephone_e164 is distinct from old.telephone_e164 then
    if v_source <> 'verification' then
      v_source := case when auth.uid() is null then 'systeme' when auth.uid() = new.id then 'client' else 'equipe' end;
    end if;
    insert into public.telephones_historique (client_id, ancien, nouveau, source, auteur_id)
    values (new.id, old.telephone_e164, new.telephone_e164, v_source, auth.uid())
    returning id into v_id;
    -- L'avis au client (push et e-mail) : seulement les deux derniers chiffres. Un compte
    -- qui avait déjà un numéro, pas l'archivage d'une fusion ni une suppression.
    if old.telephone_e164 is not null and new.supprime_le is null and new.fusionne_dans is null then
      begin
        perform public.creer_notification(
          p_type => 'phone_changed', p_client => new.id, p_cle => 'telephone:' || v_id,
          p_donnees => jsonb_build_object('fin', coalesce(right(new.telephone_e164, 2), '')));
      exception when others then
        raise warning 'avis phone_changed non créé : %', sqlerrm;   -- jamais d'échec du changement
      end;
    end if;
  end if;
  perform public.revoir_doublons(array_remove(array[old.telephone_e164, new.telephone_e164], null),
                                 array_remove(array[nullif(lower(trim(old.email)), ''),
                                                    nullif(lower(trim(new.email)), '')], null));
  return null;
end;
$$;

drop trigger if exists apres_changement_compte on public.clients;
create trigger apres_changement_compte
  after update of telephone, pays, email, supprime_le, fusionne_dans on public.clients
  for each row execute function public.apres_changement_compte();


-- 8. Le numéro vérifié par code ---------------------------------------------------------
-- Le code est envoyé et vérifié par Supabase Auth (fournisseur SMS : Twilio Verify) :
-- updateUser({ phone }) puis verifyOtp({ type: 'phone_change' }). La base fixe ses propres
-- limites AVANT l'envoi (un SMS coûte) et recopie le numéro une fois vérifié.

-- Une connexion récente : la date de la dernière méthode d'authentification du jeton (amr)
create or replace function public.session_recente(p_minutes integer default 10)
returns boolean
language plpgsql
stable
set search_path = ''
as $$
declare
  v_jeton text := nullif(current_setting('request.jwt.claims', true), '');
  v_max numeric;
begin
  if v_jeton is null then
    return false;
  end if;
  select max((a ->> 'timestamp')::numeric) into v_max
    from jsonb_array_elements(case when jsonb_typeof(v_jeton::jsonb -> 'amr') = 'array'
                                   then v_jeton::jsonb -> 'amr' else '[]'::jsonb end) a;
  return coalesce(v_max, 0) >= extract(epoch from now()) - p_minutes * 60;
end;
$$;

-- Le compte connecté, et lui seul : son numéro, vérifié ou non, et ce que la page doit demander
create or replace function public.mon_telephone()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  c public.clients;
  r public.comptes_reglage;
begin
  select * into c from public.clients where id = auth.uid();
  if not found then
    perform public.erreur_metier('PERMISSION_DENIED', 'Connectez-vous.');
  end if;
  select * into r from public.comptes_reglage where id;
  return jsonb_build_object(
    'telephone', c.telephone, 'e164', c.telephone_e164,
    'verifie', c.telephone_verifie_le is not null and c.telephone_e164 is not null,
    'verifie_le', c.telephone_verifie_le,
    'verification_requise', r.verification_obligatoire and c.role = 'client'
                            and c.cree_le >= coalesce(r.verification_depuis, 'infinity'::timestamptz)
                            and c.telephone_verifie_le is null,
    'changement_par_code', r.changement_par_code);
end;
$$;

-- Avant d'envoyer un code : le numéro est-il lisible et libre ? Chaque demande est notée,
-- même refusée (on ne peut pas sonder les numéros en boucle) : 3 par heure, 6 par jour.
-- Changer de numéro (et non vérifier celui du profil) demande une connexion de moins de
-- 10 minutes. Réponse : { ok, raison, telephone (E.164, pour Supabase Auth), expire_le }.
create or replace function public.preparer_telephone(p_telephone text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_moi uuid := auth.uid();
  c public.clients;
  v_e164 text;
  v_raison text;
  d public.telephones_demandes;
begin
  perform public.exiger_permission('clients.edit', v_moi);
  select * into c from public.clients where id = v_moi for update;
  if not found or c.supprime_le is not null or c.fusionne_dans is not null then
    perform public.erreur_metier('PERMISSION_DENIED', 'Compte introuvable.');
  end if;
  if (select count(*) from public.telephones_demandes
       where client_id = v_moi and cree_le > now() - interval '1 hour') >= 3
     or (select count(*) from public.telephones_demandes
          where client_id = v_moi and cree_le > now() - interval '1 day') >= 6 then
    perform public.erreur_metier('OTP_TOO_MANY',
      'Trop de demandes de code. Réessayez plus tard, ou contactez le service client.');
  end if;
  v_e164 := public.normaliser_telephone(p_telephone, c.pays);
  if v_e164 is null then
    perform public.erreur_metier('PHONE_INVALID',
      'Ce numéro de téléphone n''est pas valide. Indiquez-le avec l''indicatif du pays, par exemple +509 3412 3456.');
  end if;
  if c.telephone_e164 is not null and v_e164 is distinct from c.telephone_e164 and not public.session_recente(10) then
    perform public.erreur_metier('REAUTH_REQUIRED',
      'Pour changer de numéro, reconnectez-vous d''abord (mot de passe ou Google).');
  end if;
  if c.role = 'client' and public.compte_en_conflit(v_moi, v_e164, null) then
    v_raison := 'indisponible';
  end if;
  insert into public.telephones_demandes (client_id, telephone_e164, refusee)
  values (v_moi, v_e164, v_raison)
  returning * into d;
  if v_raison is not null then
    return jsonb_build_object('ok', false, 'raison', v_raison,
      'message', 'Ce numéro de téléphone ou cette adresse email est peut-être déjà associé à un compte GoShip Express. '
                 || 'Veuillez vous connecter ou récupérer votre compte existant.');
  end if;
  return jsonb_build_object('ok', true, 'telephone', v_e164, 'expire_le', d.expire_le);
end;
$$;

-- Supabase Auth a vérifié le code : le numéro passe dans le profil, marqué vérifié.
-- Les règles d'unicité s'appliquent : un numéro pris entre-temps fait échouer la
-- vérification. Avec changement_par_code, un NOUVEAU numéro doit avoir été préparé.
create or replace function public.synchroniser_telephone_auth()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.clients;
  r public.comptes_reglage;
  v_e164 text;
  v_demande bigint;
  v_source text := coalesce(current_setting('goship.telephone_source', true), '');
begin
  if new.phone_confirmed_at is null or coalesce(new.phone, '') = ''
     or (old.phone is not distinct from new.phone and old.phone_confirmed_at is not distinct from new.phone_confirmed_at) then
    return null;
  end if;
  select * into c from public.clients where id = new.id;
  if not found or c.supprime_le is not null or c.fusionne_dans is not null then
    return null;
  end if;
  v_e164 := public.normaliser_telephone('+' || regexp_replace(new.phone, '\D', '', 'g'), c.pays);
  if v_e164 is null then
    return null;
  end if;
  select * into r from public.comptes_reglage where id;
  update public.telephones_demandes set utilisee_le = now()
   where id = (select d.id from public.telephones_demandes d
                where d.client_id = new.id and d.telephone_e164 = v_e164 and d.refusee is null
                  and d.utilisee_le is null and d.expire_le > now()
                order by d.id desc limit 1)
  returning id into v_demande;
  if r.changement_par_code and c.role = 'client' and v_demande is null
     and c.telephone_e164 is distinct from v_e164 then
    perform public.erreur_metier('PHONE_CHANGE_NOT_PREPARED',
      'Ce changement de numéro n''a pas été demandé depuis votre compte. Recommencez depuis « Mon compte ».');
  end if;
  perform set_config('goship.telephone_source', 'verification', true);
  if c.telephone_e164 is distinct from v_e164 then
    update public.clients set telephone = v_e164 where id = new.id;
  end if;
  update public.clients set telephone_verifie_le = new.phone_confirmed_at where id = new.id;
  perform set_config('goship.telephone_source', v_source, true);
  perform public.accorder_bienvenue_apres_verification(new.id);
  return null;
end;
$$;


-- 9. Pré-alertes : numéro vérifié quand c'est obligatoire ------------------------------
-- Seulement les comptes créés après l'allumage de verification_obligatoire. Vérifié aussi
-- pour l'écriture directe des anciennes versions de l'application.
create or replace function public.exiger_telephone_verifie()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.clients;
  r public.comptes_reglage;
begin
  select * into r from public.comptes_reglage where id;
  if not r.verification_obligatoire then
    return new;
  end if;
  select * into c from public.clients where id = new.client_id;
  if found and c.role = 'client' and c.cree_le >= coalesce(r.verification_depuis, 'infinity'::timestamptz)
     and c.telephone_verifie_le is null then
    perform public.erreur_metier('PHONE_NOT_VERIFIED',
      'Confirmez d''abord votre numéro de téléphone (code reçu par SMS) dans « Mon compte ».');
  end if;
  return new;
end;
$$;

drop trigger if exists exiger_telephone_verifie on public.prealertes;
create trigger exiger_telephone_verifie
  before insert on public.prealertes
  for each row execute function public.exiger_telephone_verifie();


-- 10. Bienvenue et parrainage : une fois par numéro ------------------------------------
-- Les points de bienvenue (account_created) : refusés à un numéro qui les a déjà eus
-- (même sur un compte supprimé depuis). Sans numéro (compte Google pas encore complété),
-- comme avant. Rend l'identifiant du mouvement, ou null.
create or replace function public.accorder_bienvenue(p_client uuid)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_empreinte text;
  v_id bigint;
begin
  select public.empreinte_telephone(telephone_e164) into v_empreinte from public.clients where id = p_client;
  if v_empreinte is not null then
    perform pg_advisory_xact_lock(hashtextextended('goship-avantage:' || v_empreinte, 0));
    if exists (select 1 from public.avantages_telephone
                where empreinte = v_empreinte and programme = 'bienvenue' and client_id <> p_client) then
      return null;
    end if;
  end if;
  v_id := public.points_attribuer(p_client, 'account_created', 'compte:' || p_client);
  if v_id is not null and v_empreinte is not null then
    insert into public.avantages_telephone (empreinte, programme, client_id)
    values (v_empreinte, 'bienvenue', p_client) on conflict do nothing;
  end if;
  return v_id;
end;
$$;

-- Quand la vérification est obligatoire, la bienvenue d'un nouveau compte attend le code
create or replace function public.accorder_bienvenue_apres_verification(p_client uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.clients;
  r public.comptes_reglage;
begin
  select * into r from public.comptes_reglage where id;
  select * into c from public.clients where id = p_client;
  if not r.verification_obligatoire or not found or c.role <> 'client'
     or c.cree_le < coalesce(r.verification_depuis, 'infinity'::timestamptz) then
    return;
  end if;
  begin
    perform public.accorder_bienvenue(p_client);
  exception when others then
    perform public.programmes_noter_erreur('compte', 'verifie', p_client, sqlerrm);
  end;
end;
$$;

-- Celle de supabase-campagnes.sql, avec la bienvenue et le parrainage une fois par numéro
create or replace function public.programmes_compte_cree()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_code text;
  v_empreinte text;
  r public.comptes_reglage;
begin
  if public.contexte_reprise() or new.role <> 'client' then
    return null;
  end if;
  begin
    select * into r from public.comptes_reglage where id;
    if not (r.verification_obligatoire and new.cree_le >= coalesce(r.verification_depuis, 'infinity'::timestamptz)) then
      perform public.accorder_bienvenue(new.id);
    end if;
    select upper(trim(coalesce(raw_user_meta_data ->> 'code_parrainage', ''))) into v_code from auth.users where id = new.id;
    if coalesce(v_code, '') <> '' then
      v_empreinte := public.empreinte_telephone(new.telephone_e164);
      if v_empreinte is null or not exists (select 1 from public.avantages_telephone
                                             where empreinte = v_empreinte and programme = 'parrainage') then
        perform public.parrainage_rattacher(new.id, v_code, 'inscription', false);
        if v_empreinte is not null and exists (select 1 from public.parrainages where filleul_id = new.id) then
          insert into public.avantages_telephone (empreinte, programme, client_id)
          values (v_empreinte, 'parrainage', new.id) on conflict do nothing;
        end if;
      end if;
    end if;
  exception when others then
    perform public.programmes_noter_erreur('compte', 'cree', new.id, sqlerrm);
  end;
  return null;
end;
$$;


-- 11. La gestion des doublons et la fusion (clients.merge) ---------------------------
-- Ce qu'il faut pour décider, numéro et adresse masqués
create or replace function public.fiche_compte_doublon(p_client uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'id', c.id, 'code', c.code, 'nom_complet', c.nom_complet, 'cree_le', c.cree_le,
    'pays', c.pays, 'ville', c.ville,
    'telephone', public.masquer_telephone(c.telephone_e164),
    'telephone_lisible', c.telephone_e164 is not null or trim(c.telephone) = '',
    'email', public.masquer_email(c.email),
    'telephone_verifie', c.telephone_verifie_le is not null,
    'doublon_a_revoir', c.doublon_a_revoir,
    'supprime', c.supprime_le is not null,
    'fusionne_dans', (select p.code from public.clients p where p.id = c.fusionne_dans),
    'fusionne_le', c.fusionne_le,
    'colis', (select count(*) from public.colis x where x.client_id = c.id),
    'colis_en_cours', (select count(*) from public.colis x where x.client_id = c.id and x.statut <> 'livre'),
    'factures', (select count(*) from public.factures f where f.client_id = c.id),
    'solde_usd', (select coalesce(sum(public.solde_usd(f)), 0) from public.factures f
                   where f.client_id = c.id and f.statut = 'a_payer'),
    'prealertes_en_attente', (select count(*) from public.prealertes p where p.client_id = c.id and p.statut = 'attente'),
    'points', coalesce((select s.solde from public.points_soldes s where s.client_id = c.id), 0),
    'comptes_fusionnes', (select coalesce(jsonb_agg(s.code order by s.fusionne_le), '[]'::jsonb)
                            from public.clients s where s.fusionne_dans = c.id))
  from public.clients c where c.id = p_client
$$;

-- Les groupes : même numéro, ou même adresse, entre comptes clients actifs
create or replace function public.doublons_comptes()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.exiger_permission('clients.merge');
  return jsonb_build_object(
    'reglages', public.comptes_reglages(),
    'a_revoir', (select count(*) from public.clients c where c.doublon_a_revoir and public.compte_actif(c)),
    'groupes', coalesce((
      select jsonb_agg(g order by g ->> 'cle', g ->> 'valeur')
        from (
          select jsonb_build_object('cle', 'telephone', 'valeur', public.masquer_telephone(c.telephone_e164),
                                    'comptes', jsonb_agg(public.fiche_compte_doublon(c.id) order by c.cree_le)) g
            from public.clients c
           where public.compte_actif(c) and c.telephone_e164 is not null
           group by c.telephone_e164 having count(*) > 1
          union all
          select jsonb_build_object('cle', 'email', 'valeur', public.masquer_email(min(c.email)),
                                    'comptes', jsonb_agg(public.fiche_compte_doublon(c.id) order by c.cree_le))
            from public.clients c
           where public.compte_actif(c) and c.email <> ''
           group by lower(trim(c.email)) having count(*) > 1) x), '[]'::jsonb));
end;
$$;

-- Chercher un compte à comparer : code, nom, fin du numéro, début de l'adresse (20 au plus)
create or replace function public.chercher_comptes(p_texte text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v text := trim(coalesce(p_texte, ''));
  v_chiffres text := regexp_replace(trim(coalesce(p_texte, '')), '\D', '', 'g');
begin
  perform public.exiger_permission('clients.merge');
  if length(v) < 2 then
    return '[]'::jsonb;
  end if;
  return coalesce((
    select jsonb_agg(public.fiche_compte_doublon(x.id) order by x.cree_le desc)
      from (select c.id, c.cree_le from public.clients c
             where c.role = 'client'
               and (upper(c.code) = upper(v)
                    or c.nom_complet ilike '%' || replace(replace(v, '%', ''), '_', '') || '%'
                    or (length(v_chiffres) >= 4 and c.telephone_e164 like '%' || v_chiffres)
                    or (position('@' in v) > 0 and lower(c.email) like lower(replace(replace(v, '%', ''), '_', '')) || '%'))
             order by c.cree_le desc limit 20) x), '[]'::jsonb);
end;
$$;

-- Ce qui empêche de fusionner ces deux comptes (vide = possible)
create or replace function public.empechements_fusion(p_principal uuid, p_secondaire uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  p public.clients;
  s public.clients;
  v jsonb := '[]'::jsonb;
begin
  select * into p from public.clients where id = p_principal;
  select * into s from public.clients where id = p_secondaire;
  if p.id is null or s.id is null then
    return '["introuvable"]'::jsonb;
  end if;
  if p.id = s.id then v := v || '"meme_compte"'; end if;
  if p.role <> 'client' or s.role <> 'client' then v := v || '"pas_client"'; end if;
  if p.supprime_le is not null or s.supprime_le is not null then v := v || '"supprime"'; end if;
  if p.fusionne_dans is not null or s.fusionne_dans is not null then v := v || '"archive"'; end if;
  if exists (select 1 from public.factures f where f.client_id = s.id and f.statut = 'a_payer'
                and public.solde_usd(f) > 0) then
    v := v || '"solde"';
  end if;
  if exists (select 1 from public.colis x where x.client_id = s.id and x.statut <> 'livre') then
    v := v || '"colis_en_cours"';
  end if;
  return v;
end;
$$;

create or replace function public.comparer_comptes(p_principal uuid, p_secondaire uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.exiger_permission('clients.merge');
  return jsonb_build_object(
    'principal', public.fiche_compte_doublon(p_principal),
    'secondaire', public.fiche_compte_doublon(p_secondaire),
    'empechements', public.empechements_fusion(p_principal, p_secondaire),
    'deplacera', jsonb_build_object(
      'prealertes', (select count(*) from public.prealertes where client_id = p_secondaire and statut = 'attente'),
      'points', coalesce((select solde from public.points_soldes where client_id = p_secondaire), 0),
      'appareils', (select count(*) from public.appareils where client_id = p_secondaire)));
end;
$$;

-- La fusion : jamais automatique. p_confirmation = le code du compte secondaire, tapé par
-- l'administrateur ; motif de 10 caractères au moins. Une seule transaction.
-- Ne bouge pas : colis, factures, paiements, écritures comptables (l'historique reste au
-- compte où il est né, lisible par l'équipe). Bouge : pré-alertes en attente, solde de
-- points (deux mouvements du registre). Le secondaire est archivé et sa connexion bloquée.
create or replace function public.fusionner_comptes(p_principal uuid, p_secondaire uuid, p_motif text,
                                                    p_confirmation text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  p public.clients;
  s public.clients;
  v_motif text := trim(coalesce(p_motif, ''));
  v_empechements jsonb;
  v_prealertes integer;
  v_appareils integer;
  v_points integer;
  v_fusion bigint;
  v_avant text := coalesce(current_setting('goship.motif', true), '');
begin
  perform public.exiger_permission('clients.merge');
  if length(v_motif) < 10 then
    perform public.erreur_metier('REASON_REQUIRED', 'Indiquez le motif de la fusion (10 caractères au moins).');
  end if;
  -- Les deux comptes verrouillés, toujours dans le même ordre (pas d'interblocage)
  perform 1 from public.clients where id in (p_principal, p_secondaire) order by id for update;
  select * into p from public.clients where id = p_principal;
  select * into s from public.clients where id = p_secondaire;
  if p.id is null or s.id is null then
    perform public.erreur_metier('CLIENT_NOT_FOUND', 'Compte introuvable.');
  end if;
  if upper(trim(coalesce(p_confirmation, ''))) <> upper(coalesce(s.code, '')) or coalesce(s.code, '') = '' then
    perform public.erreur_metier('MERGE_CONFIRMATION',
      'Pour confirmer, tapez le code du compte à archiver (' || coalesce(s.code, '') || ').');
  end if;
  v_empechements := public.empechements_fusion(p.id, s.id);
  if jsonb_array_length(v_empechements) > 0 then
    perform public.erreur_metier('MERGE_BLOCKED',
      case when v_empechements ? 'solde' then 'Le compte à archiver a une facture à payer : réglez-la d''abord.'
           when v_empechements ? 'colis_en_cours' then 'Le compte à archiver a un colis pas encore livré : attendez sa livraison.'
           when v_empechements ? 'meme_compte' then 'Choisissez deux comptes différents.'
           when v_empechements ? 'archive' then 'Un de ces comptes a déjà été fusionné.'
           when v_empechements ? 'supprime' then 'Un de ces comptes a été supprimé.'
           else 'Seuls deux comptes clients peuvent être fusionnés.' end);
  end if;

  perform set_config('goship.motif', left('Fusion dans ' || coalesce(p.code, '') || ' : ' || v_motif, 300), true);
  -- Pré-alertes en attente : au compte principal
  update public.prealertes set client_id = p.id where client_id = s.id and statut = 'attente';
  get diagnostics v_prealertes = row_count;
  -- Points : débit chez le secondaire, crédit au principal (registre immuable)
  select coalesce(solde, 0) into v_points from public.points_soldes where client_id = s.id;
  v_points := coalesce(v_points, 0);
  if v_points > 0 then
    perform public.points_ecrire(s.id, 'correction', -v_points, 'fusion', 'fusion:' || s.id,
                                 'fusion:debit:' || s.id, v_motif, auth.uid());
    perform public.points_ecrire(p.id, 'correction', v_points, 'fusion', 'fusion:' || s.id,
                                 'fusion:credit:' || s.id, v_motif, auth.uid());
  end if;
  -- Jetons push du compte archivé : ses notifications ne doivent plus partir
  delete from public.appareils where client_id = s.id;
  get diagnostics v_appareils = row_count;

  insert into public.comptes_fusions (principal_id, secondaire_id, motif, auteur_id, avant, deplace)
  values (p.id, s.id, v_motif, auth.uid(),
          jsonb_build_object('principal', public.fiche_compte_doublon(p.id), 'secondaire', public.fiche_compte_doublon(s.id)),
          jsonb_build_object('prealertes', v_prealertes, 'points', v_points, 'appareils', v_appareils))
  returning id into v_fusion;

  -- Le compte secondaire : archivé, jamais effacé
  update public.clients set fusionne_dans = p.id, fusionne_le = now(), doublon_a_revoir = false where id = s.id;
  -- Sa connexion : bloquée comme « Supprimer mon compte » (cent ans, pas « infinity »)
  update auth.users
     set email = 'fusionne-' || s.id::text || '@goship.invalid',
         encrypted_password = '',
         phone = null,
         banned_until = now() + interval '100 years'
   where id = s.id;
  delete from auth.identities where user_id = s.id;
  delete from auth.sessions where user_id = s.id;
  delete from auth.refresh_tokens where user_id = s.id::text;

  perform public.auditer('client.fusion', 'client', s.id::text,
                         jsonb_build_object('code', s.code, 'principal', p.code),
                         jsonb_build_object('fusion', v_fusion, 'prealertes', v_prealertes, 'points', v_points,
                                            'appareils', v_appareils));
  perform set_config('goship.motif', v_avant, true);
  return jsonb_build_object('fusion', v_fusion, 'principal', public.fiche_compte_doublon(p.id),
                            'secondaire', public.fiche_compte_doublon(s.id),
                            'deplace', jsonb_build_object('prealertes', v_prealertes, 'points', v_points,
                                                          'appareils', v_appareils));
end;
$$;

-- La fiche client : comptes fusionnés et historique du numéro (l'équipe)
create or replace function public.comptes_lies(p_client uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  c public.clients;
begin
  perform public.exiger_permission('clients.view');
  select * into c from public.clients where id = p_client;
  if not found then
    return null;
  end if;
  return jsonb_build_object(
    'telephone_verifie_le', c.telephone_verifie_le,
    'doublon_a_revoir', c.doublon_a_revoir,
    'fusionne_dans', case when c.fusionne_dans is null then null
                          else jsonb_build_object('id', c.fusionne_dans, 'le', c.fusionne_le,
                                 'code', (select x.code from public.clients x where x.id = c.fusionne_dans)) end,
    'fusionnes', coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'code', s.code, 'le', s.fusionne_le)
                                            order by s.fusionne_le)
                             from public.clients s where s.fusionne_dans = c.id), '[]'::jsonb),
    'historique_telephone', case when public.peut('clients.edit') then coalesce((
        select jsonb_agg(jsonb_build_object('ancien', h.ancien, 'nouveau', h.nouveau, 'source', h.source,
                                            'le', h.cree_le) order by h.id desc)
          from (select * from public.telephones_historique where client_id = c.id order by id desc limit 20) h),
        '[]'::jsonb) end);
end;
$$;

-- Le déclencheur de recopie, posé après accorder_bienvenue_apres_verification (qu'il appelle)
drop trigger if exists synchroniser_telephone_auth on auth.users;
create trigger synchroniser_telephone_auth
  after update of phone, phone_confirmed_at on auth.users
  for each row execute function public.synchroniser_telephone_auth();


-- 12. Permissions ---------------------------------------------------------------------
-- Copie de supabase.sql (qui fait foi), clients.merge en plus pour l'administrateur.
create or replace function public.permissions_du_role(p_role text)
returns text[]
language sql
immutable
set search_path = ''
as $$
  select case p_role
    when 'admin' then array[
      'clients.view', 'clients.create', 'clients.edit', 'clients.merge',
      'shipments.view', 'shipments.create', 'shipments.edit', 'shipments.delete',
      'shipments.scan', 'shipments.change_status', 'shipments.correct', 'shipments.view_history',
      'invoices.view', 'invoices.create', 'invoices.edit', 'invoices.cancel',
      'payments.view', 'payments.create', 'payments.cancel',
      'reports.view', 'reports.create', 'reports.edit', 'reports.delete',
      'users.view', 'roles.manage', 'settings.manage', 'audit_logs.view',
      'birthdays.view', 'birthdays.manage', 'programs.view', 'programs.manage', 'points.adjust',
      'tracking.view', 'tracking.manage',
      'accounting.view', 'accounting.post', 'accounting.manage', 'accounting.close',
      'expenses.create', 'expenses.approve', 'bank.reconcile', 'tax.view', 'tax.manage']
    when 'gerant' then array[
      'clients.view', 'clients.create', 'clients.edit',
      'shipments.view', 'shipments.create', 'shipments.edit',
      'shipments.scan', 'shipments.change_status', 'shipments.correct', 'shipments.view_history',
      'invoices.view', 'invoices.create', 'invoices.edit', 'invoices.cancel',
      'payments.view', 'payments.create', 'payments.cancel',
      'reports.view', 'reports.create',
      'users.view',
      'birthdays.view', 'programs.view',
      'tracking.view',
      'accounting.view', 'expenses.create']
    when 'employe' then array[
      'clients.view', 'clients.create',
      'shipments.view', 'shipments.create', 'shipments.edit',
      'shipments.scan', 'shipments.change_status', 'shipments.view_history',
      'invoices.view', 'payments.view',
      'tracking.view']
    when 'client' then array[
      'clients.view:own', 'clients.edit:own',
      'shipments.view:own', 'shipments.view_history:own',
      'invoices.view:own', 'payments.view:own']
    else array[]::text[]
  end
$$;


-- 13. Avis « téléphone modifié » --------------------------------------------------------
-- Une source de plus pour le moteur : le compte. Allumé à l'installation : c'est une
-- alerte de sécurité (le client voit qu'on a changé son numéro, même si ce n'est pas lui).
alter table public.notification_regles drop constraint if exists notification_regles_source_check;
alter table public.notification_regles add constraint notification_regles_source_check
  check (source in ('colis', 'facturation', 'planifie', 'suivi_externe', 'compte'));

insert into public.notification_regles (type, source, evenement, categorie, priorite, canaux, sensible, actif, libelle) values
  ('phone_changed', 'compte', 'TELEPHONE_MODIFIE', 'compte', 'haute', '{push,email}', true, true,
   'Numéro de téléphone modifié')
on conflict (type) do nothing;

insert into public.notification_modeles (type, langue, titre, message, titre_defaut, message_defaut) values
  ('phone_changed', 'fr', 'Numéro de téléphone modifié',
   'Le numéro de téléphone de votre compte GoShip Express a été modifié (il se termine par {{fin}}). Si ce n''est pas vous, contactez tout de suite le service client.',
   'Numéro de téléphone modifié',
   'Le numéro de téléphone de votre compte GoShip Express a été modifié (il se termine par {{fin}}). Si ce n''est pas vous, contactez tout de suite le service client.'),
  ('phone_changed', 'en', 'Phone number changed',
   'The phone number on your GoShip Express account was changed (it ends in {{fin}}). If this wasn''t you, contact customer service right away.',
   'Phone number changed',
   'The phone number on your GoShip Express account was changed (it ends in {{fin}}). If this wasn''t you, contact customer service right away.'),
  ('phone_changed', 'es', 'Número de teléfono cambiado',
   'El número de teléfono de su cuenta GoShip Express fue cambiado (termina en {{fin}}). Si no fue usted, contacte de inmediato al servicio al cliente.',
   'Número de teléfono cambiado',
   'El número de teléfono de su cuenta GoShip Express fue cambiado (termina en {{fin}}). Si no fue usted, contacte de inmediato al servicio al cliente.'),
  ('phone_changed', 'ht', 'Nimewo telefòn chanje',
   'Yo chanje nimewo telefòn kont GoShip Express ou a (li fini ak {{fin}}). Si se pa ou, kontakte sèvis kliyan an touswit.',
   'Nimewo telefòn chanje',
   'Yo chanje nimewo telefòn kont GoShip Express ou a (li fini ak {{fin}}). Si se pa ou, kontakte sèvis kliyan an touswit.')
on conflict (type, langue) do nothing;


-- 14. Droits ----------------------------------------------------------------------------
revoke execute on function public.normaliser_telephone(text, text) from public, anon;
revoke execute on function public.masquer_telephone(text) from public, anon;
revoke execute on function public.masquer_email(text) from public, anon;
revoke execute on function public.empreinte_telephone(text) from public, anon, authenticated;
revoke execute on function public.compte_actif(public.clients) from public, anon, authenticated;
revoke execute on function public.compte_en_conflit(uuid, text, text) from public, anon, authenticated;
revoke execute on function public.revoir_doublons(text[], text[]) from public, anon, authenticated;
revoke execute on function public.session_recente(integer) from public, anon, authenticated;
revoke execute on function public.accorder_bienvenue(uuid) from public, anon, authenticated;
revoke execute on function public.accorder_bienvenue_apres_verification(uuid) from public, anon, authenticated;
revoke execute on function public.fiche_compte_doublon(uuid) from public, anon, authenticated;
revoke execute on function public.empechements_fusion(uuid, uuid) from public, anon, authenticated;
revoke execute on function public.trace_immuable() from public, anon, authenticated;
revoke execute on function public.garder_compte_unique() from public, anon, authenticated;
revoke execute on function public.apres_changement_compte() from public, anon, authenticated;
revoke execute on function public.synchroniser_telephone_auth() from public, anon, authenticated;
revoke execute on function public.exiger_telephone_verifie() from public, anon, authenticated;
revoke execute on function public.programmes_compte_cree() from public, anon, authenticated;
revoke execute on function public.comptes_reglages() from public, anon;
revoke execute on function public.regler_comptes(jsonb, text) from public, anon;
revoke execute on function public.mon_telephone() from public, anon;
revoke execute on function public.preparer_telephone(text) from public, anon;
revoke execute on function public.doublons_comptes() from public, anon;
revoke execute on function public.chercher_comptes(text) from public, anon;
revoke execute on function public.comparer_comptes(uuid, uuid) from public, anon;
revoke execute on function public.fusionner_comptes(uuid, uuid, text, text) from public, anon;
revoke execute on function public.comptes_lies(uuid) from public, anon;
grant execute on function public.normaliser_telephone(text, text) to authenticated;
grant execute on function public.masquer_telephone(text) to authenticated;
grant execute on function public.masquer_email(text) to authenticated;
grant execute on function public.comptes_reglages() to authenticated;
grant execute on function public.regler_comptes(jsonb, text) to authenticated;
grant execute on function public.mon_telephone() to authenticated;
grant execute on function public.preparer_telephone(text) to authenticated;
grant execute on function public.doublons_comptes() to authenticated;
grant execute on function public.chercher_comptes(text) to authenticated;
grant execute on function public.comparer_comptes(uuid, uuid) to authenticated;
grant execute on function public.fusionner_comptes(uuid, uuid, text, text) to authenticated;
grant execute on function public.comptes_lies(uuid) to authenticated;


-- 15. Contrôle --------------------------------------------------------------------------
-- colonnes : 5 ; tables : 5 ; declencheurs : 7 ; index_uniques : 2 ; a_revoir : (nombre) ;
-- ouvertes_aux_visiteurs : false ; reglages_eteints : true.
select (select count(*) from information_schema.columns
         where table_schema = 'public' and table_name = 'clients'
           and column_name in ('telephone_e164', 'telephone_verifie_le', 'doublon_a_revoir', 'fusionne_dans', 'fusionne_le')) as colonnes,
       (select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace
         where n.nspname = 'public' and c.relname in ('telephones_historique', 'telephones_demandes', 'comptes_fusions',
                                                       'avantages_telephone', 'comptes_reglage'))                as tables,
       (select count(*) from pg_trigger where not tgisinternal and tgname in
          ('garder_compte_unique', 'apres_changement_compte', 'synchroniser_telephone_auth', 'exiger_telephone_verifie',
           'telephones_historique_immuable', 'comptes_fusions_immuable', 'programmes_compte_cree'))             as declencheurs,
       (select count(*) from pg_indexes where schemaname = 'public'
          and indexname in ('clients_telephone_unique', 'clients_email_unique'))                               as index_uniques,
       (select count(*) from public.clients c where c.doublon_a_revoir and public.compte_actif(c))              as a_revoir,
       (select coalesce(bool_or(has_function_privilege('anon', p.oid, 'execute')), false)
          from pg_proc p join pg_namespace n on n.oid = p.pronamespace
         where n.nspname = 'public'
           and p.proname in ('normaliser_telephone', 'preparer_telephone', 'mon_telephone', 'doublons_comptes',
                             'fusionner_comptes', 'chercher_comptes', 'comparer_comptes', 'regler_comptes'))      as ouvertes_aux_visiteurs,
       (select not verification_obligatoire and not changement_par_code from public.comptes_reglage where id)    as reglages_eteints;
