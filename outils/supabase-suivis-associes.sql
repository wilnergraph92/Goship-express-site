-- =============================================================================
-- Goship Express — plusieurs numéros de suivi pour un même colis (01/12/2026)
--
-- À exécuter une fois : Supabase > SQL Editor > New query > coller tout ce
-- fichier (bouton « Copy raw file » sur GitHub) > Run. Sans risque : ce fichier
-- AJOUTE une table, trois colonnes facultatives (vides par défaut) et des
-- fonctions ; il redéfinit cinq fonctions de recherche (même forme de réponse) et
-- le rapprochement des pré-alertes. Il ne change aucune donnée existante et se
-- relance autant de fois qu'on veut.
--
-- Ordre d'installation : le dernier de la chaîne (outils/migrations.txt), après
-- supabase-compta-rapprochement.sql. Il redéfinit des fonctions de supabase.sql
-- (suivre_colis, rapprocher_prealerte), supabase-services.sql (trouver_colis),
-- supabase-scanner.sql (scanner_colis, scanner_operation) et
-- supabase-tableau-de-bord.sql (recherche_rapide) : relancer l'un d'eux impose de
-- relancer celui-ci.
--
-- Pourquoi : demande du propriétaire du 01/12/2026. Un achat SHEIN part avec un
-- numéro Yun Express (YT2632001001404730) ; en route, Yun Express confie le colis à
-- GOFO pour le dernier kilomètre jusqu'à Miami, qui lui donne un autre numéro
-- (GFUS01084459470467). La commande SHEIN (TMSC26111503190730) est une troisième
-- référence, qui n'est PAS un numéro de suivi. Le colis doit se retrouver par
-- n'importe lequel de ses numéros, sans jamais perdre le premier ni devenir deux
-- colis.
--
-- Le modèle, sans rien dédoubler :
--   colis.suivi_transporteur   inchangé : le numéro PRINCIPAL du colis, celui qu'on
--                              lit à la réception (l'application mobile, les e-mails,
--                              l'étiquette le connaissent déjà) ;
--   colis_suivis               les AUTRES numéros du colis, chacun avec son
--                              transporteur (facultatif), son type (initial,
--                              intermédiaire, dernier kilomètre), qui l'a ajouté et
--                              quand. Une ligne ne s'efface jamais : on la RETIRE
--                              (motif, date, auteur), et elle reste dans l'historique ;
--   colis.numero_commande      le numéro de commande du commerçant (facultatif),
--                              jamais mêlé aux numéros de suivi ;
--   prealertes.numero_commande et prealertes.suivis_associes  ce que le client
--                              annonce en plus de son numéro (jusqu'à 5 numéros) ;
--                              recopiés sur le colis quand la pré-alerte est reçue.
--
-- Les règles, toutes ici (la page ne décide de rien) :
--   - un numéro (principal ou associé) n'appartient qu'à UN colis : ajouter un numéro
--     déjà porté par un autre colis est refusé (TRACKING_ALREADY_LINKED), avec le
--     numéro de cet autre colis ; aucune fonction ne crée jamais de colis ;
--   - le numéro principal changé n'est pas perdu : l'ancien devient un numéro associé
--     (« ancien numéro principal ») ; un numéro associé qui devient principal est
--     retiré de la liste (il n'est pas compté deux fois) ;
--   - tout est facultatif : un colis sans numéro associé ni commande ne change pas ;
--   - chaque ajout, modification, retrait est journalisé (journal_audit :
--     colis.suivi.ajout, colis.suivi.modification, colis.suivi.retrait,
--     prealerte.suivis) : qui, quand, avant, après, motif ;
--   - lire : shipments.view ; écrire : shipments.edit (le client : ses propres
--     pré-alertes en attente seulement).
--
-- La recherche : trouver_colis, scanner_colis, scanner_operation, recherche_rapide et
-- le suivi public (suivre_colis) trouvent un colis par son numéro GoShip, son numéro
-- principal ou n'importe lequel de ses numéros associés actifs.
--
-- Le rapprochement des pré-alertes : une pré-alerte en attente passe à « reçue »
-- quand un colis du même client porte l'un de ses numéros (le principal de la
-- pré-alerte ou l'un de ceux qu'elle annonce), quel que soit le numéro du colis qui
-- correspond, principal ou associé ; ses numéros et sa commande sont alors recopiés
-- sur le colis (un numéro déjà porté par un autre colis n'est jamais déplacé : il est
-- laissé, et le journal le dit).
-- =============================================================================


-- 1. Colonnes facultatives ---------------------------------------------------------------
alter table public.colis add column if not exists numero_commande text not null default '';
alter table public.prealertes add column if not exists numero_commande text not null default '';
alter table public.prealertes add column if not exists suivis_associes jsonb not null default '[]'::jsonb;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'colis_numero_commande_longueur') then
    alter table public.colis add constraint colis_numero_commande_longueur
      check (length(numero_commande) <= 60);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'prealertes_numero_commande_longueur') then
    alter table public.prealertes add constraint prealertes_numero_commande_longueur
      check (length(numero_commande) <= 60);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'prealertes_suivis_associes_liste') then
    alter table public.prealertes add constraint prealertes_suivis_associes_liste
      check (jsonb_typeof(suivis_associes) = 'array' and jsonb_array_length(suivis_associes) <= 5);
  end if;
end;
$$;

-- Retrouver une pré-alerte par l'un des numéros qu'elle annonce
create index if not exists prealertes_suivis_associes_idx
  on public.prealertes using gin (suivis_associes jsonb_path_ops);


-- 2. Les numéros associés d'un colis ---------------------------------------------------
create table if not exists public.colis_suivis (
  id             uuid primary key default gen_random_uuid(),
  colis_id       uuid not null references public.colis (id) on delete cascade,
  numero         text not null check (numero ~ '^[A-Z0-9-]{4,60}$'),
  transporteur   text not null default '' check (length(transporteur) <= 40),
  type           text not null check (type in ('initial', 'intermediaire', 'dernier_km')),
  note           text not null default '' check (length(note) <= 200),
  source         text not null default 'equipe' check (source in ('equipe', 'prealerte', 'ancien_principal')),
  ajoute_par     uuid,
  ajoute_le      timestamptz not null default now(),
  modifie_par    uuid,
  modifie_le     timestamptz,
  retire_par     uuid,
  retire_le      timestamptz,
  motif_retrait  text not null default '' check (length(motif_retrait) <= 300)
);

-- Un numéro actif n'appartient qu'à un colis ; un numéro retiré peut revenir
create unique index if not exists colis_suivis_numero_actif_idx
  on public.colis_suivis (numero) where retire_le is null;
create index if not exists colis_suivis_colis_idx on public.colis_suivis (colis_id, ajoute_le);

alter table public.colis_suivis enable row level security;
revoke all on public.colis_suivis from public, anon, authenticated;

-- Une ligne garde son numéro, son colis, son origine et sa date d'ajout ; un retrait
-- est définitif (on ajoute de nouveau plutôt que de « dé-retirer ») ; aucune ligne ne
-- s'efface, sauf avec son colis (suppression en cascade), même depuis le SQL Editor.
create or replace function public.colis_suivi_garde()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    if exists (select 1 from public.colis where id = old.colis_id) then
      perform public.erreur_metier('RECORD_LOCKED',
        'Un numéro associé ne s''efface pas : retirez-le (motif), il reste dans l''historique.');
    end if;
    return old;
  end if;
  if new.numero is distinct from old.numero or new.colis_id is distinct from old.colis_id
     or new.source is distinct from old.source or new.ajoute_par is distinct from old.ajoute_par
     or new.ajoute_le is distinct from old.ajoute_le then
    perform public.erreur_metier('RECORD_LOCKED',
      'Le numéro, le colis et l''ajout d''un numéro associé ne changent pas : retirez-le et ajoutez-en un autre.');
  end if;
  if old.retire_le is not null then
    perform public.erreur_metier('RECORD_LOCKED', 'Ce numéro est déjà retiré : ajoutez-le de nouveau.');
  end if;
  return new;
end;
$$;

drop trigger if exists colis_suivi_garde on public.colis_suivis;
create trigger colis_suivi_garde
  before update or delete on public.colis_suivis
  for each row execute function public.colis_suivi_garde();


-- 3. Aides ------------------------------------------------------------------------------
-- Un numéro tel que la base le range : majuscules, sans espaces (normaliser_numero_suivi,
-- supabase-suivi-externe.sql)
create or replace function public.suivi_lisible(p_numero text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case when public.normaliser_numero_suivi(p_numero) ~ '^[A-Z0-9-]{4,60}$'
              then public.normaliser_numero_suivi(p_numero) end
$$;

-- Le colis qui porte ce numéro : son numéro principal d'abord, sinon un numéro associé actif
create or replace function public.colis_par_suivi(p_reference text)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select c.id from public.colis c
      where c.suivi_transporteur <> ''
        and c.suivi_transporteur in (upper(trim(coalesce(p_reference, ''))),
                                     public.normaliser_numero_suivi(p_reference))
      order by c.maj_le desc limit 1),
    (select s.colis_id from public.colis_suivis s
      where s.retire_le is null and s.numero = public.normaliser_numero_suivi(p_reference)
      limit 1))
$$;

-- Le colis qui porte déjà ce numéro (principal ou associé actif), autre que p_sauf
create or replace function public.suivi_deja_porte(p_numero text, p_sauf uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select c.id from public.colis c
      where c.suivi_transporteur <> '' and p_numero <> ''
        and public.normaliser_numero_suivi(c.suivi_transporteur) = p_numero
        and c.id is distinct from p_sauf limit 1),
    (select s.colis_id from public.colis_suivis s
      where s.retire_le is null and s.numero = p_numero and s.colis_id is distinct from p_sauf limit 1))
$$;

-- Une ligne de colis_suivis telle que la page la lit (noms des auteurs compris)
create or replace function public.colis_suivi_json(s public.colis_suivis)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'id', s.id, 'colis_id', s.colis_id, 'numero', s.numero, 'transporteur', s.transporteur,
    'type', s.type, 'note', s.note, 'source', s.source, 'actif', s.retire_le is null,
    'ajoute_le', s.ajoute_le,
    'ajoute_par', (select nullif(nom_complet, '') from public.clients where id = s.ajoute_par),
    'modifie_le', s.modifie_le,
    'modifie_par', (select nullif(nom_complet, '') from public.clients where id = s.modifie_par),
    'retire_le', s.retire_le,
    'retire_par', (select nullif(nom_complet, '') from public.clients where id = s.retire_par),
    'motif_retrait', s.motif_retrait)
$$;

-- La liste des numéros annoncés par une pré-alerte, vérifiée et rangée :
-- [{numero, transporteur, type}], 5 au plus, sans doublon ni le numéro principal.
create or replace function public.suivis_annonces(p_liste jsonb, p_principal text)
returns jsonb
language plpgsql
immutable
set search_path = ''
as $$
declare
  e jsonb;
  v_num text;
  v_type text;
  v_res jsonb := '[]'::jsonb;
  v_vus text[] := array[public.normaliser_numero_suivi(p_principal)];
begin
  if p_liste is null or jsonb_typeof(p_liste) = 'null' then
    return '[]'::jsonb;
  end if;
  if jsonb_typeof(p_liste) <> 'array' then
    perform public.erreur_metier('INVALID_TRACKING', 'La liste des autres numéros de suivi est illisible.');
  end if;
  for e in select * from jsonb_array_elements(p_liste) loop
    v_num := public.normaliser_numero_suivi(case when jsonb_typeof(e) = 'object' then e ->> 'numero' else e #>> '{}' end);
    continue when v_num = '';
    if v_num !~ '^[A-Z0-9-]{4,60}$' then
      perform public.erreur_metier('INVALID_TRACKING',
        'Numéro de suivi illisible : ' || left(v_num, 60) || ' (lettres, chiffres et tirets, de 4 à 60).');
    end if;
    continue when v_num = any (v_vus);
    v_vus := v_vus || v_num;
    v_type := coalesce(nullif(trim(case when jsonb_typeof(e) = 'object' then e ->> 'type' end), ''), 'intermediaire');
    if v_type not in ('initial', 'intermediaire', 'dernier_km') then
      perform public.erreur_metier('INVALID_TRACKING_TYPE', 'Type de numéro inconnu : ' || left(v_type, 30) || '.');
    end if;
    v_res := v_res || jsonb_build_array(jsonb_build_object(
      'numero', v_num, 'type', v_type,
      'transporteur', left(trim(coalesce(case when jsonb_typeof(e) = 'object' then e ->> 'transporteur' end, '')), 40)));
  end loop;
  if jsonb_array_length(v_res) > 5 then
    perform public.erreur_metier('TOO_MANY_TRACKINGS', 'Cinq autres numéros de suivi au plus.');
  end if;
  return v_res;
end;
$$;

-- Un numéro de commande : borné, sans espaces aux bouts ; jamais un numéro de suivi
create or replace function public.commande_lisible(p_commande text)
returns text
language plpgsql
immutable
set search_path = ''
as $$
declare
  v text := trim(coalesce(p_commande, ''));
begin
  if length(v) > 60 then
    perform public.erreur_metier('INVALID_ORDER_NUMBER', 'Numéro de commande trop long (60 signes au plus).');
  end if;
  return v;
end;
$$;


-- 4. Écrire un numéro associé (aide interne, ouverte à personne) ----------------------
-- Ajoute le numéro au colis. Rend {suivi, deja} ; refuse un numéro porté par un autre
-- colis. p_source : equipe, prealerte, ancien_principal.
create or replace function public.colis_suivi_ajouter_interne(p_colis uuid, p_numero text, p_transporteur text,
                                                              p_type text, p_note text, p_source text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.colis;
  v_num text := public.normaliser_numero_suivi(p_numero);
  v_type text := coalesce(nullif(trim(p_type), ''), 'intermediaire');
  v_autre uuid;
  s public.colis_suivis;
begin
  select * into c from public.colis where id = p_colis;
  if c.id is null then
    perform public.erreur_metier('SHIPMENT_NOT_FOUND', 'Colis introuvable.');
  end if;
  if v_num !~ '^[A-Z0-9-]{4,60}$' then
    perform public.erreur_metier('INVALID_TRACKING',
      'Numéro de suivi illisible : lettres, chiffres et tirets seulement, de 4 à 60.');
  end if;
  if v_type not in ('initial', 'intermediaire', 'dernier_km') then
    perform public.erreur_metier('INVALID_TRACKING_TYPE', 'Type de numéro inconnu : ' || left(v_type, 30) || '.');
  end if;
  -- Le même verrou que le numéro principal (regles_colis) : deux ajouts du même
  -- numéro sur deux colis passent l'un après l'autre
  perform pg_advisory_xact_lock(hashtextextended('goship-suivi:' || v_num, 0));
  if public.normaliser_numero_suivi(c.suivi_transporteur) = v_num then
    return jsonb_build_object('suivi', null, 'deja', true, 'principal', true);
  end if;
  select * into s from public.colis_suivis where colis_id = c.id and numero = v_num and retire_le is null;
  if s.id is not null then
    return jsonb_build_object('suivi', public.colis_suivi_json(s), 'deja', true);
  end if;
  v_autre := public.suivi_deja_porte(v_num, c.id);
  if v_autre is not null then
    perform public.erreur_metier('TRACKING_ALREADY_LINKED',
      'Le numéro ' || v_num || ' est déjà celui du colis '
      || coalesce((select numero from public.colis where id = v_autre), '?')
      || ' : retirez-le de ce colis d''abord s''il s''agit d''une erreur.');
  end if;
  insert into public.colis_suivis (colis_id, numero, transporteur, type, note, source, ajoute_par)
  values (c.id, v_num, left(trim(coalesce(p_transporteur, '')), 40), v_type,
          left(trim(coalesce(p_note, '')), 200), p_source, auth.uid())
  returning * into s;
  perform public.auditer('colis.suivi.ajout', 'colis', c.id::text, null,
    jsonb_build_object('numero', s.numero, 'transporteur', s.transporteur, 'type', s.type, 'source', s.source));
  return jsonb_build_object('suivi', public.colis_suivi_json(s), 'deja', false);
end;
$$;


-- 5. Le rapprochement des pré-alertes ------------------------------------------------
-- Tous les numéros d'un colis : le principal et les associés actifs
create or replace function public.numeros_du_colis(p_colis uuid)
returns text[]
language sql
stable
security definer
set search_path = ''
as $$
  select array_remove(array(
    select public.normaliser_numero_suivi(c.suivi_transporteur) from public.colis c
     where c.id = p_colis and c.suivi_transporteur <> ''
    union
    select s.numero from public.colis_suivis s where s.colis_id = p_colis and s.retire_le is null), null)
$$;

-- Les pré-alertes EN ATTENTE du client de ce colis qui annoncent l'un de ses numéros
-- passent à « reçue » ; leurs numéros et leur commande sont recopiés sur le colis.
-- Ne fait jamais échouer l'opération qui l'appelle : un numéro déjà porté par un autre
-- colis est laissé (journal : prealerte.suivi_non_recopie).
create or replace function public.rapprocher_prealertes_colis(p_colis uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.colis;
  v_nums text[];
  p public.prealertes;
  e jsonb;
begin
  select * into c from public.colis where id = p_colis;
  if c.id is null or c.client_id is null then
    return;
  end if;
  v_nums := public.numeros_du_colis(c.id);
  if coalesce(array_length(v_nums, 1), 0) = 0 then
    return;
  end if;
  for p in
    select * from public.prealertes pr
     where pr.client_id = c.client_id and pr.statut = 'attente'
       and (public.normaliser_numero_suivi(pr.suivi_transporteur) = any (v_nums)
            or exists (select 1 from jsonb_array_elements(pr.suivis_associes) x
                        where x ->> 'numero' = any (v_nums)))
     order by pr.cree_le
     for update
  loop
    update public.prealertes set statut = 'recu', colis_id = c.id where id = p.id;
    -- Ses numéros : le principal de la pré-alerte (s'il n'est pas déjà celui du colis),
    -- puis ceux qu'elle annonce
    for e in
      select jsonb_build_object('numero', public.normaliser_numero_suivi(p.suivi_transporteur),
                                'type', 'initial', 'transporteur', '')
       where coalesce(p.suivi_transporteur, '') <> ''
      union all
      select x from jsonb_array_elements(p.suivis_associes) x
    loop
      continue when coalesce(e ->> 'numero', '') = '' or (e ->> 'numero') !~ '^[A-Z0-9-]{4,60}$';
      continue when (e ->> 'numero') = public.normaliser_numero_suivi(c.suivi_transporteur);
      continue when exists (select 1 from public.colis_suivis s
                             where s.colis_id = c.id and s.numero = e ->> 'numero' and s.retire_le is null);
      if public.suivi_deja_porte(e ->> 'numero', c.id) is not null then
        perform public.auditer('prealerte.suivi_non_recopie', 'prealerte', p.id::text, null,
          jsonb_build_object('numero', e ->> 'numero', 'colis', c.numero,
                             'raison', 'Numéro déjà porté par un autre colis'));
        continue;
      end if;
      perform public.colis_suivi_ajouter_interne(c.id, e ->> 'numero', e ->> 'transporteur',
                                                 coalesce(e ->> 'type', 'intermediaire'),
                                                 'Annoncé par la pré-alerte du client', 'prealerte');
    end loop;
    if c.numero_commande = '' and p.numero_commande <> '' then
      update public.colis set numero_commande = p.numero_commande where id = c.id;
      c.numero_commande := p.numero_commande;
    end if;
  end loop;
end;
$$;

-- Le déclencheur de supabase.sql (partie 9), élargi : tous les numéros du colis, tous
-- ceux de la pré-alerte, et la recopie. Même nom, même table, mêmes colonnes.
create or replace function public.rapprocher_prealerte()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.client_id is not null then
    perform public.rapprocher_prealertes_colis(new.id);
  end if;
  return null;
end;
$$;

drop trigger if exists rapprocher_prealerte on public.colis;
create trigger rapprocher_prealerte
  after insert or update of suivi_transporteur, client_id on public.colis
  for each row execute function public.rapprocher_prealerte();

-- L'inverse : une pré-alerte annoncée (ou complétée) APRÈS l'arrivée du colis, dont un
-- numéro est un numéro ASSOCIÉ d'un colis de ce client, passe à « reçue ». (Un numéro
-- principal déjà arrivé est refusé à la création, comme avant : creer_prealerte.)
create or replace function public.rapprocher_prealerte_annoncee()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_colis uuid;
begin
  if new.statut <> 'attente' or new.client_id is null then
    return null;
  end if;
  select s.colis_id into v_colis
    from public.colis_suivis s join public.colis c on c.id = s.colis_id
   where s.retire_le is null and c.client_id = new.client_id
     and (s.numero = public.normaliser_numero_suivi(new.suivi_transporteur)
          or s.numero in (select x ->> 'numero' from jsonb_array_elements(new.suivis_associes) x))
   limit 1;
  if v_colis is null then
    select c.id into v_colis from public.colis c
     where c.client_id = new.client_id and c.suivi_transporteur <> ''
       and public.normaliser_numero_suivi(c.suivi_transporteur)
           in (select x ->> 'numero' from jsonb_array_elements(new.suivis_associes) x)
     limit 1;
  end if;
  if v_colis is not null then
    perform public.rapprocher_prealertes_colis(v_colis);
  end if;
  return null;
end;
$$;

drop trigger if exists rapprocher_prealerte_annoncee on public.prealertes;
create trigger rapprocher_prealerte_annoncee
  after insert or update of suivi_transporteur, suivis_associes on public.prealertes
  for each row execute function public.rapprocher_prealerte_annoncee();


-- 6. Le numéro principal d'un colis --------------------------------------------------
-- Avant : un numéro principal qui est déjà un numéro associé d'un AUTRE colis est
-- refusé (regles_colis refuse déjà le principal d'un autre colis).
create or replace function public.garder_suivi_unique()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_num text := public.normaliser_numero_suivi(new.suivi_transporteur);
  v_autre uuid;
begin
  if v_num = '' or (tg_op = 'UPDATE' and new.suivi_transporteur is not distinct from old.suivi_transporteur) then
    return new;
  end if;
  perform pg_advisory_xact_lock(hashtextextended('goship-suivi:' || v_num, 0));
  select s.colis_id into v_autre from public.colis_suivis s
   where s.retire_le is null and s.numero = v_num and s.colis_id is distinct from new.id limit 1;
  if v_autre is not null then
    perform public.erreur_metier('TRACKING_ALREADY_LINKED',
      'Le numéro ' || v_num || ' est déjà associé au colis '
      || coalesce((select numero from public.colis where id = v_autre), '?')
      || ' : ce n''est pas un nouveau colis. Cherchez ce numéro pour l''ouvrir.');
  end if;
  return new;
end;
$$;

drop trigger if exists garder_suivi_unique on public.colis;
create trigger garder_suivi_unique
  before insert or update of suivi_transporteur on public.colis
  for each row execute function public.garder_suivi_unique();

-- Après : l'ancien numéro principal n'est jamais perdu (il devient un numéro associé) ;
-- un numéro associé devenu principal quitte la liste.
create or replace function public.garder_ancien_suivi()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ancien text := public.normaliser_numero_suivi(old.suivi_transporteur);
  v_nouveau text := public.normaliser_numero_suivi(new.suivi_transporteur);
begin
  if v_ancien = v_nouveau then
    return null;
  end if;
  if v_nouveau <> '' and exists (select 1 from public.colis_suivis
                                 where colis_id = new.id and numero = v_nouveau and retire_le is null) then
    update public.colis_suivis
       set retire_le = now(), retire_par = auth.uid(), motif_retrait = 'Devenu le numéro principal du colis'
     where colis_id = new.id and numero = v_nouveau and retire_le is null;
    perform public.auditer('colis.suivi.retrait', 'colis', new.id::text,
      jsonb_build_object('numero', v_nouveau), jsonb_build_object('raison', 'Devenu le numéro principal du colis'));
  end if;
  if v_ancien ~ '^[A-Z0-9-]{4,60}$'
     and not exists (select 1 from public.colis_suivis s where s.numero = v_ancien and s.retire_le is null) then
    perform public.colis_suivi_ajouter_interne(new.id, v_ancien, '',
      case when exists (select 1 from public.colis_suivis s
                         where s.colis_id = new.id and s.type = 'initial' and s.retire_le is null)
           then 'intermediaire' else 'initial' end,
      'Ancien numéro principal', 'ancien_principal');
  end if;
  return null;
end;
$$;

drop trigger if exists garder_ancien_suivi on public.colis;
create trigger garder_ancien_suivi
  after update of suivi_transporteur on public.colis
  for each row execute function public.garder_ancien_suivi();


-- 7. Les fonctions de l'équipe -------------------------------------------------------
-- Les numéros d'un colis : {colis_id, numero, suivi_transporteur, numero_commande,
-- suivis: [...actifs puis retirés]}. shipments.view.
create or replace function public.suivis_du_colis(p_colis uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  c public.colis;
begin
  perform public.exiger_permission('shipments.view');
  select * into c from public.colis where id = p_colis;
  if c.id is null then
    perform public.erreur_metier('SHIPMENT_NOT_FOUND', 'Colis introuvable.');
  end if;
  return jsonb_build_object(
    'colis_id', c.id, 'numero', c.numero, 'suivi_transporteur', c.suivi_transporteur,
    'numero_commande', c.numero_commande,
    'suivis', coalesce((select jsonb_agg(public.colis_suivi_json(s)
                                         order by (s.retire_le is not null), s.ajoute_le, s.numero)
                          from public.colis_suivis s where s.colis_id = c.id), '[]'::jsonb));
end;
$$;

-- Vérifier un numéro avant de l'ajouter (formulaire) : {numero, lisible, colis: {id,
-- numero, client} | null, principal: bool}. shipments.view. Ne modifie rien.
create or replace function public.controler_suivi(p_numero text, p_colis uuid default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_num text := public.normaliser_numero_suivi(p_numero);
  v_autre uuid;
  c public.colis;
begin
  perform public.exiger_permission('shipments.view');
  if v_num !~ '^[A-Z0-9-]{4,60}$' then
    return jsonb_build_object('numero', v_num, 'lisible', false, 'colis', null);
  end if;
  v_autre := public.suivi_deja_porte(v_num, p_colis);
  if v_autre is null then
    return jsonb_build_object('numero', v_num, 'lisible', true, 'colis', null);
  end if;
  select * into c from public.colis where id = v_autre;
  return jsonb_build_object('numero', v_num, 'lisible', true,
    'principal', public.normaliser_numero_suivi(c.suivi_transporteur) = v_num,
    'colis', jsonb_build_object('id', c.id, 'numero', c.numero, 'statut', c.statut,
      'client', case when public.peut('clients.view') then (
        select jsonb_build_object('code', cl.code, 'nom_complet', cl.nom_complet)
          from public.clients cl where cl.id = c.client_id) end));
end;
$$;

-- Ajouter un numéro à un colis. shipments.edit. Rend {suivi, deja}.
create or replace function public.ajouter_suivi_colis(p_colis uuid, p_numero text, p_transporteur text default '',
                                                      p_type text default 'intermediaire', p_note text default '')
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  r jsonb;
begin
  perform public.exiger_permission('shipments.edit');
  r := public.colis_suivi_ajouter_interne(p_colis, p_numero, p_transporteur, p_type, p_note, 'equipe');
  if not coalesce((r ->> 'deja')::boolean, false) then
    perform public.rapprocher_prealertes_colis(p_colis);
  end if;
  return r;
end;
$$;

-- Changer le transporteur ou le type d'un numéro associé actif. shipments.edit ;
-- motif facultatif (gardé au journal). Le numéro lui-même ne change pas.
create or replace function public.modifier_suivi_colis(p_suivi uuid, p_transporteur text, p_type text,
                                                       p_motif text default '')
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  s public.colis_suivis;
  v_transp text := left(trim(coalesce(p_transporteur, '')), 40);
  v_type text := coalesce(nullif(trim(p_type), ''), '');
begin
  perform public.exiger_permission('shipments.edit');
  select * into s from public.colis_suivis where id = p_suivi for update;
  if s.id is null then
    perform public.erreur_metier('TRACKING_NOT_FOUND', 'Numéro associé introuvable.');
  end if;
  if s.retire_le is not null then
    perform public.erreur_metier('RECORD_LOCKED', 'Ce numéro est retiré : ajoutez-le de nouveau.');
  end if;
  if v_type not in ('initial', 'intermediaire', 'dernier_km') then
    perform public.erreur_metier('INVALID_TRACKING_TYPE', 'Type de numéro inconnu.');
  end if;
  if v_transp = s.transporteur and v_type = s.type then
    return jsonb_build_object('suivi', public.colis_suivi_json(s), 'deja', true);
  end if;
  perform set_config('goship.motif', left(trim(coalesce(p_motif, '')), 300), true);
  update public.colis_suivis
     set transporteur = v_transp, type = v_type, modifie_par = auth.uid(), modifie_le = now()
   where id = s.id;
  perform public.auditer('colis.suivi.modification', 'colis', s.colis_id::text,
    jsonb_build_object('numero', s.numero, 'transporteur', s.transporteur, 'type', s.type),
    jsonb_build_object('numero', s.numero, 'transporteur', v_transp, 'type', v_type));
  select * into s from public.colis_suivis where id = p_suivi;
  return jsonb_build_object('suivi', public.colis_suivi_json(s), 'deja', false);
end;
$$;

-- Retirer un numéro associé (erreur de saisie, mauvais colis). shipments.edit ; motif
-- obligatoire (5 caractères au moins). La ligne reste, marquée retirée.
create or replace function public.retirer_suivi_colis(p_suivi uuid, p_motif text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  s public.colis_suivis;
  v_motif text := left(trim(coalesce(p_motif, '')), 300);
begin
  perform public.exiger_permission('shipments.edit');
  if length(v_motif) < 5 then
    perform public.erreur_metier('REASON_REQUIRED', 'Indiquez pourquoi ce numéro est retiré (5 caractères au moins).');
  end if;
  select * into s from public.colis_suivis where id = p_suivi for update;
  if s.id is null then
    perform public.erreur_metier('TRACKING_NOT_FOUND', 'Numéro associé introuvable.');
  end if;
  if s.retire_le is not null then
    return jsonb_build_object('suivi', public.colis_suivi_json(s), 'deja', true);
  end if;
  update public.colis_suivis
     set retire_le = now(), retire_par = auth.uid(), motif_retrait = v_motif
   where id = s.id;
  perform set_config('goship.motif', v_motif, true);
  perform public.auditer('colis.suivi.retrait', 'colis', s.colis_id::text,
    jsonb_build_object('numero', s.numero, 'transporteur', s.transporteur, 'type', s.type), null);
  select * into s from public.colis_suivis where id = p_suivi;
  return jsonb_build_object('suivi', public.colis_suivi_json(s), 'deja', false);
end;
$$;

-- Le numéro de commande d'un colis (vide = aucun). shipments.edit ; journalisé par
-- journaliser_colis (colis.modification).
create or replace function public.regler_commande_colis(p_colis uuid, p_commande text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v text := public.commande_lisible(p_commande);
  c public.colis;
begin
  perform public.exiger_permission('shipments.edit');
  select * into c from public.colis where id = p_colis for update;
  if c.id is null then
    perform public.erreur_metier('SHIPMENT_NOT_FOUND', 'Colis introuvable.');
  end if;
  if c.numero_commande is distinct from v then
    update public.colis set numero_commande = v where id = c.id;
  end if;
  return jsonb_build_object('colis_id', c.id, 'numero_commande', v, 'deja', c.numero_commande = v);
end;
$$;


-- 8. Les pré-alertes -----------------------------------------------------------------
-- La commande et les autres numéros d'une pré-alerte EN ATTENTE : son client, ou
-- l'équipe (shipments.edit). p_suivis remplace la liste entière. Journal : prealerte.suivis.
create or replace function public.regler_suivis_prealerte(p_prealerte uuid, p_commande text, p_suivis jsonb,
                                                          p_motif text default '')
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  p public.prealertes;
  v_commande text := public.commande_lisible(p_commande);
  v_suivis jsonb;
begin
  if auth.uid() is null then
    perform public.erreur_metier('PERMISSION_DENIED', 'Connectez-vous.');
  end if;
  select * into p from public.prealertes where id = p_prealerte for update;
  if p.id is null then
    perform public.erreur_metier('PREALERT_NOT_FOUND', 'Pré-alerte introuvable.');
  end if;
  if p.client_id is distinct from auth.uid() then
    perform public.exiger_permission('shipments.edit');
  end if;
  if p.statut <> 'attente' then
    perform public.erreur_metier('PREALERT_NOT_PENDING',
      'Cette pré-alerte n''est plus en attente : complétez plutôt le colis qui l''a reçue.');
  end if;
  v_suivis := public.suivis_annonces(p_suivis, p.suivi_transporteur);
  if v_commande <> '' and public.normaliser_numero_suivi(v_commande) = public.normaliser_numero_suivi(p.suivi_transporteur) then
    perform public.erreur_metier('ORDER_NUMBER_IS_TRACKING',
      'Le numéro de commande ne peut pas être le numéro de suivi : ce sont deux références distinctes.');
  end if;
  if v_commande <> '' and exists (select 1 from jsonb_array_elements(v_suivis) x
                                   where x ->> 'numero' = public.normaliser_numero_suivi(v_commande)) then
    perform public.erreur_metier('ORDER_NUMBER_IS_TRACKING',
      'Le numéro de commande ne peut pas être aussi un numéro de suivi : ce sont deux références distinctes.');
  end if;
  if v_commande = p.numero_commande and v_suivis = p.suivis_associes then
    return jsonb_build_object('id', p.id, 'numero_commande', v_commande, 'suivis_associes', v_suivis, 'deja', true);
  end if;
  perform set_config('goship.motif', left(trim(coalesce(p_motif, '')), 300), true);
  update public.prealertes set numero_commande = v_commande, suivis_associes = v_suivis where id = p.id;
  perform public.auditer('prealerte.suivis', 'prealerte', p.id::text,
    jsonb_build_object('numero_commande', p.numero_commande, 'suivis_associes', p.suivis_associes),
    jsonb_build_object('numero_commande', v_commande, 'suivis_associes', v_suivis));
  return jsonb_build_object('id', p.id, 'numero_commande', v_commande, 'suivis_associes', v_suivis, 'deja', false);
end;
$$;

-- Annoncer un achat avec sa commande et ses autres numéros, en une seule fois :
-- creer_prealerte (inchangée, celle de l'application mobile) puis
-- regler_suivis_prealerte, dans la même transaction. Même réponse que creer_prealerte,
-- plus numero_commande et suivis_associes.
create or replace function public.annoncer_achat(p_cle uuid, p_magasin text, p_description text,
                                                 p_suivi text default '', p_valeur numeric default null,
                                                 p_service text default 'aerien', p_commande text default '',
                                                 p_suivis jsonb default '[]'::jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  r jsonb;
  x jsonb;
begin
  r := public.creer_prealerte(p_cle, p_magasin, p_description, p_suivi, p_valeur, p_service);
  if not coalesce((r ->> 'deja')::boolean, false)
     and (trim(coalesce(p_commande, '')) <> '' or jsonb_array_length(coalesce(p_suivis, '[]'::jsonb)) > 0) then
    x := public.regler_suivis_prealerte((r ->> 'id')::uuid, p_commande, p_suivis, '');
  end if;
  return r || (select jsonb_build_object('numero_commande', p.numero_commande, 'suivis_associes', p.suivis_associes,
                                         'statut', p.statut)
                 from public.prealertes p where p.id = (r ->> 'id')::uuid);
end;
$$;


-- 9. La recherche : par n'importe quel numéro --------------------------------------
-- trouver_colis (supabase-services.sql, partie 9), le numéro associé en plus
create or replace function public.trouver_colis(p_reference text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_ref text := upper(trim(coalesce(p_reference, '')));
  v_id uuid;
begin
  perform public.exiger_permission('shipments.view');
  if length(v_ref) < 4 then
    return null;
  end if;
  select id into v_id from public.colis where numero = v_ref;
  if v_id is null then
    v_id := public.colis_par_suivi(v_ref);
  end if;
  if v_id is null then
    return null;
  end if;
  return public.colis_json(v_id) || jsonb_build_object('historique', coalesce((
    select jsonb_agg(jsonb_build_object('id', h.id, 'type_evenement', h.type_evenement,
                                        'statut_precedent', h.statut_precedent, 'statut', h.statut,
                                        'lieu', h.lieu, 'note', h.note, 'cree_le', h.cree_le,
                                        'visibilite', h.visibilite, 'corrige_id', h.corrige_id)
                     order by h.id)
    from public.colis_historique h where h.colis_id = v_id), '[]'::jsonb));
end;
$$;

-- scanner_colis (supabase-scanner.sql), le numéro associé en plus
create or replace function public.scanner_colis(p_reference text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_ref text := upper(trim(coalesce(p_reference, '')));
  v_id uuid;
begin
  perform public.exiger_permission('shipments.scan');
  if length(v_ref) < 4 or length(v_ref) > 60 then
    perform public.erreur_metier('INVALID_SCAN_FORMAT', 'Code illisible : ' || left(coalesce(p_reference, ''), 60) || '.');
  end if;
  select id into v_id from public.colis where numero = v_ref;
  if v_id is null then
    v_id := public.colis_par_suivi(v_ref);
  end if;
  if v_id is null then
    raise log 'goship scan introuvable compte=%', coalesce(auth.uid()::text, 'aucun');
    return null;
  end if;
  return public.fiche_scanner(v_id);
end;
$$;

-- scanner_operation (supabase-scanner.sql), le numéro associé en plus ; le reste à l'identique
create or replace function public.scanner_operation(p_reference text, p_type text, p_lieu text default null,
                                                    p_note text default null, p_metadonnees jsonb default '{}',
                                                    p_cle text default null, p_statut_attendu text default null,
                                                    p_cible text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_type text := upper(trim(coalesce(p_type, '')));
  v_ref text := upper(trim(coalesce(p_reference, '')));
  v_id uuid;
  r jsonb;
begin
  perform public.exiger_permission('shipments.scan');
  if not (v_type = any (public.operations_du_scanner())) then
    perform public.erreur_metier('EVENT_TYPE_INVALID',
      'Opération impossible depuis le scanner : ' || coalesce(p_type, '(vide)') || '.');
  end if;
  if length(v_ref) < 4 or length(v_ref) > 60 then
    perform public.erreur_metier('INVALID_SCAN_FORMAT', 'Code illisible : ' || left(coalesce(p_reference, ''), 60) || '.');
  end if;
  select id into v_id from public.colis where numero = v_ref;
  if v_id is null then
    v_id := public.colis_par_suivi(v_ref);
  end if;
  if v_id is null then
    perform public.erreur_metier('SHIPMENT_NOT_FOUND', 'Aucun colis ne porte le numéro ' || v_ref || '.');
  end if;

  r := public.executer_operation(v_id, v_type, p_lieu, p_note,
                                 coalesce(p_metadonnees, '{}'::jsonb) || jsonb_build_object('source', 'scanner'),
                                 p_cle, p_statut_attendu, p_cible, null);

  return jsonb_build_object(
    'code', case when (r ->> 'deja')::boolean then 'ALREADY_IN_TARGET_STATE' else 'OK' end,
    'message', case when (r ->> 'deja')::boolean
                    then 'Déjà fait : ' || (public.types_evenement() -> v_type ->> 'libelle')
                    else (public.types_evenement() -> v_type ->> 'libelle') end,
    'resultat', r,
    'fiche', public.fiche_scanner(v_id));
end;
$$;

-- suivre_colis (supabase.sql, partie 5 — le suivi public), le numéro associé en plus.
-- Toujours rien d'autre que le statut et les étapes publiques.
create or replace function public.suivre_colis(p_numero text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'numero', c.numero,
    'statut', c.statut,
    'service', c.service,
    'pays_destination', c.pays_destination,
    'maj_le', c.maj_le,
    'historique', coalesce((
      select jsonb_agg(jsonb_build_object('statut', h.statut, 'lieu', h.lieu, 'cree_le', h.cree_le) order by h.id)
      from public.colis_historique h
      where h.colis_id = c.id
        and h.visibilite = 'publique'
        and not public.evenement_corrige(h.id)), '[]'::jsonb))
  from public.colis c
  where length(trim(coalesce(p_numero, ''))) >= 4
    and (c.numero = upper(trim(p_numero))
         or (c.suivi_transporteur <> '' and c.suivi_transporteur = upper(trim(p_numero)))
         or c.id = (select s.colis_id from public.colis_suivis s
                     where s.retire_le is null and s.numero = public.normaliser_numero_suivi(p_numero) limit 1))
  order by c.maj_le desc
  limit 1
$$;

-- recherche_rapide (supabase-tableau-de-bord.sql, partie 5) : recopiée telle quelle, un
-- numéro associé trouve aussi son colis (v_associe), classé parmi les réponses exactes.
create or replace function public.recherche_rapide(p_texte text, p_limite integer default 8)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_brut text := left(trim(coalesce(p_texte, '')), 200);
  v_ref text;
  v_maj text;
  v_debut text;
  v_chiffres text;
  v_code text;
  v_mots text;
  v_requete tsquery;
  v_limite integer := least(greatest(coalesce(p_limite, 8), 1), 25);
  v_finances boolean := public.peut('invoices.view');
  v_historique boolean := public.peut('shipments.view_history');
  v_associe uuid;
  r jsonb;
begin
  perform public.exiger_permission('shipments.view');
  v_ref := trim(coalesce(substring(v_brut from '[?&]suivi=([A-Za-z0-9-]+)'), v_brut));
  r := jsonb_build_object('texte', v_brut, 'reference', v_ref);
  if length(v_ref) < 2 then
    return r || jsonb_build_object('colis', '[]'::jsonb)
             || case when public.peut('clients.view') then jsonb_build_object('clients', '[]'::jsonb) else '{}' end
             || case when v_finances then jsonb_build_object('factures', '[]'::jsonb) else '{}' end;
  end if;
  v_maj := upper(v_ref);
  -- Un numéro associé (supabase-suivis-associes.sql) trouve aussi son colis
  select s.colis_id into v_associe from public.colis_suivis s
   where s.retire_le is null and s.numero = public.normaliser_numero_suivi(v_ref) limit 1;
  -- Les jokers de LIKE tapés tels quels ne sont que des caractères
  v_debut := replace(replace(replace(v_maj, '\', '\\'), '%', '\%'), '_', '\_');
  v_chiffres := regexp_replace(v_ref, '[^0-9]', '', 'g');
  if length(v_chiffres) >= 4 and v_ref ~* '^(gse)?[\s-]*[0-9]+$' then
    v_code := 'GSE-' || v_chiffres;
  end if;
  if v_ref ~ '[[:alpha:]]' then
    select string_agg(m || ':*', ' & ') into v_mots
    from regexp_split_to_table(lower(v_ref), '[^[:alnum:]]+') m where m <> '';
    if v_mots is not null then
      v_requete := to_tsquery('simple', v_mots);
    end if;
  end if;

  r := r || jsonb_build_object('colis', coalesce((
    select jsonb_agg(jsonb_build_object(
             'id', c.id, 'numero', c.numero, 'suivi_transporteur', c.suivi_transporteur,
             'description', c.description, 'statut', c.statut, 'lieu', c.lieu, 'destination', c.destination,
             'pays_destination', c.pays_destination, 'service', c.service, 'poids_lb', c.poids_lb,
             'recu_le', c.recu_le, 'maj_le', c.maj_le, 'exact', c.exact,
             'prix_usd', case when v_finances then c.prix_usd end,
             'client', case when cl.id is null then null else jsonb_build_object(
                         'id', cl.id, 'code', cl.code, 'nom_complet', cl.nom_complet, 'telephone', cl.telephone) end,
             'dernier_evenement', case when v_historique then (
                 select public.evenement_json(h.id) from public.colis_historique h where h.colis_id = c.id
                 order by h.cree_le desc, h.id desc limit 1) end,
             'facture', case when v_finances then (
                 select jsonb_build_object('id', f.id, 'numero', f.numero, 'montant_usd', f.montant_usd,
                                           'paye_usd', public.paye_usd(f), 'solde_usd', public.solde_usd(f),
                                           'etat', public.etat_paiement(f))
                 from public.facture_lignes l join public.factures f on f.id = l.facture_id
                 where l.colis_id = c.id and f.statut <> 'annulee' order by f.cree_le desc limit 1) end)
           order by c.exact desc, c.maj_le desc)
    from (select co.*, (co.numero = v_maj or co.suivi_transporteur in (v_ref, v_maj) or co.id = v_associe) as exact
          from public.colis co
          where co.numero = v_maj
             or co.suivi_transporteur in (v_ref, v_maj)
             or co.id = v_associe
             or co.numero like v_debut || '%'
             or (v_code is not null and co.numero like v_code || '-%')
          order by (co.numero = v_maj or co.suivi_transporteur in (v_ref, v_maj) or co.id = v_associe) desc,
                   co.maj_le desc
          limit v_limite) c
    left join public.clients cl on cl.id = c.client_id), '[]'::jsonb));

  if public.peut('clients.view') then
    r := r || jsonb_build_object('clients', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', cl.id, 'code', cl.code, 'nom_complet', cl.nom_complet, 'telephone', cl.telephone,
               'email', cl.email, 'ville', cl.ville, 'pays', cl.pays,
               'colis_en_cours', (select count(*) from public.colis co where co.client_id = cl.id and co.statut <> 'livre'),
               'solde_usd', case when v_finances then (
                   select coalesce(sum(public.solde_usd(f)), 0) from public.factures f
                   where f.client_id = cl.id and f.statut <> 'annulee') end)
             order by cl.nom_complet)
      from (select * from public.clients c2
            where c2.role = 'client'
              and (c2.code = v_code
                   or (v_requete is not null and to_tsvector('simple', coalesce(c2.nom_complet, '')) @@ v_requete)
                   or (length(v_chiffres) >= 4 and v_ref !~ '[[:alpha:]]'
                       and reverse(regexp_replace(coalesce(c2.telephone, ''), '[^0-9]', '', 'g'))
                           like reverse(v_chiffres) || '%')
                   or (length(v_ref) >= 3 and v_ref !~ '\s'
                       and lower(c2.email) like lower(v_debut) || '%'))
            order by c2.code = v_code desc, c2.nom_complet
            limit v_limite) cl), '[]'::jsonb));
  end if;

  if v_finances then
    r := r || jsonb_build_object('factures', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', f.id, 'numero', f.numero, 'cree_le', f.cree_le, 'montant_usd', f.montant_usd,
               'paye_usd', public.paye_usd(f), 'solde_usd', public.solde_usd(f), 'etat', public.etat_paiement(f),
               'client', jsonb_build_object('code', cl.code, 'nom_complet', cl.nom_complet))
             order by f.numero = v_maj desc, f.cree_le desc)
      from (select * from public.factures fa
            where v_chiffres <> '' and (fa.numero = v_maj or fa.numero like v_debut || '%')
            order by fa.numero = v_maj desc, fa.cree_le desc limit v_limite) f
      left join public.clients cl on cl.id = f.client_id), '[]'::jsonb));
  end if;
  return r;
end;
$$;


-- 10. Droits --------------------------------------------------------------------------
-- Les aides ne sont ouvertes à personne ; les fonctions de l'équipe et des clients aux
-- comptes connectés seulement (chacune vérifie sa permission). Les cinq fonctions de
-- recherche redéfinies gardent leurs droits (create or replace ne les change pas).
revoke execute on function public.colis_suivi_garde() from public, anon, authenticated;
revoke execute on function public.suivi_lisible(text) from public, anon, authenticated;
revoke execute on function public.colis_par_suivi(text) from public, anon, authenticated;
revoke execute on function public.suivi_deja_porte(text, uuid) from public, anon, authenticated;
revoke execute on function public.colis_suivi_json(public.colis_suivis) from public, anon, authenticated;
revoke execute on function public.suivis_annonces(jsonb, text) from public, anon, authenticated;
revoke execute on function public.commande_lisible(text) from public, anon, authenticated;
revoke execute on function public.colis_suivi_ajouter_interne(uuid, text, text, text, text, text)
  from public, anon, authenticated;
revoke execute on function public.numeros_du_colis(uuid) from public, anon, authenticated;
revoke execute on function public.rapprocher_prealertes_colis(uuid) from public, anon, authenticated;
revoke execute on function public.rapprocher_prealerte() from public, anon, authenticated;
revoke execute on function public.rapprocher_prealerte_annoncee() from public, anon, authenticated;
revoke execute on function public.garder_suivi_unique() from public, anon, authenticated;
revoke execute on function public.garder_ancien_suivi() from public, anon, authenticated;

revoke execute on function public.suivis_du_colis(uuid) from public, anon;
revoke execute on function public.controler_suivi(text, uuid) from public, anon;
revoke execute on function public.ajouter_suivi_colis(uuid, text, text, text, text) from public, anon;
revoke execute on function public.modifier_suivi_colis(uuid, text, text, text) from public, anon;
revoke execute on function public.retirer_suivi_colis(uuid, text) from public, anon;
revoke execute on function public.regler_commande_colis(uuid, text) from public, anon;
revoke execute on function public.regler_suivis_prealerte(uuid, text, jsonb, text) from public, anon;
revoke execute on function public.annoncer_achat(uuid, text, text, text, numeric, text, text, jsonb) from public, anon;
grant execute on function public.suivis_du_colis(uuid) to authenticated;
grant execute on function public.controler_suivi(text, uuid) to authenticated;
grant execute on function public.ajouter_suivi_colis(uuid, text, text, text, text) to authenticated;
grant execute on function public.modifier_suivi_colis(uuid, text, text, text) to authenticated;
grant execute on function public.retirer_suivi_colis(uuid, text) to authenticated;
grant execute on function public.regler_commande_colis(uuid, text) to authenticated;
grant execute on function public.regler_suivis_prealerte(uuid, text, jsonb, text) to authenticated;
grant execute on function public.annoncer_achat(uuid, text, text, text, numeric, text, text, jsonb) to authenticated;


-- 11. Contrôle ------------------------------------------------------------------------
-- table : 1 ; colonnes : 3 ; fonctions : 8 ; declencheurs : 5 ; ouvertes_aux_visiteurs : false ;
-- suivi_public : true (suivre_colis reste ouvert aux visiteurs, comme avant)
select (select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace
         where n.nspname = 'public' and c.relname = 'colis_suivis' and c.relrowsecurity) as "table",
       (select count(*) from information_schema.columns
         where table_schema = 'public'
           and ((table_name = 'colis' and column_name = 'numero_commande')
                or (table_name = 'prealertes' and column_name in ('numero_commande', 'suivis_associes')))) as colonnes,
       (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
         where n.nspname = 'public'
           and p.proname in ('suivis_du_colis', 'controler_suivi', 'ajouter_suivi_colis', 'modifier_suivi_colis',
                             'retirer_suivi_colis', 'regler_commande_colis', 'regler_suivis_prealerte',
                             'annoncer_achat')) as fonctions,
       (select count(*) from pg_trigger
         where not tgisinternal
           and tgname in ('colis_suivi_garde', 'rapprocher_prealerte', 'rapprocher_prealerte_annoncee',
                          'garder_suivi_unique', 'garder_ancien_suivi')) as declencheurs,
       (has_function_privilege('anon', 'public.ajouter_suivi_colis(uuid, text, text, text, text)', 'execute')
        or has_function_privilege('anon', 'public.suivis_du_colis(uuid)', 'execute')
        or has_function_privilege('anon', 'public.annoncer_achat(uuid, text, text, text, numeric, text, text, jsonb)', 'execute'))
         as ouvertes_aux_visiteurs,
       has_function_privilege('anon', 'public.suivre_colis(text)', 'execute') as suivi_public;
