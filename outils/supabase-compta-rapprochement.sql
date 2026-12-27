-- =============================================================================
-- Goship Express — centre comptable, Phase 7 : rapprochement bancaire, états
-- financiers, contrôles et clôture (01/12/2026)
--
-- À exécuter une fois : Supabase > SQL Editor > New query > coller tout ce
-- fichier (bouton « Copy raw file » sur GitHub) > Run. Il AJOUTE quatre tables fermées
-- et des fonctions. Il ne touche à aucune donnée existante, n'écrit aucune écriture
-- comptable et se relance autant de fois qu'on veut.
--
-- Ordre d'installation : après supabase-compta-fiscal.sql (outils/migrations.txt).
--
-- Le rapprochement bancaire :
--   * Un relevé de banque s'importe (lignes lues dans un fichier CSV par la page, vérifiées
--     ici). Une ligne de relevé ne se modifie ni ne s'efface : c'est ce que dit la banque.
--     Importer deux fois le même relevé n'ajoute rien (empreinte de chaque ligne ; deux
--     lignes identiques DANS un même fichier restent deux lignes).
--   * Rapprocher, c'est lier une ligne du relevé à une ou plusieurs lignes comptables
--     PUBLIÉES du même compte de trésorerie et de la même devise, dont la somme est
--     exactement le montant de la banque. Un écart est refusé, pas absorbé : il reste
--     visible jusqu'à ce qu'une écriture le corrige (frais bancaires…), passée par le
--     chemin ordinaire et journalisée. Le rapprochement ne touche JAMAIS une écriture ni
--     une ligne du relevé : il ne fait que noter le lien.
--   * Un rapprochement se défait (motif) sans rien effacer ; une ligne du relevé qui ne
--     concerne pas Goship s'écarte (motif). Tout est au journal (journal_audit).
--   * Le rapprochement automatique ne lie que l'évidence : un seul candidat de même montant
--     à quelques jours, et réciproquement. Le reste attend une personne.
--
-- Les états financiers (lecture seule, écritures PUBLIÉES, en DOP ; les brouillons sont
-- comptés à part et jamais additionnés) : compte de résultat, bilan, flux de trésorerie,
-- grand livre. Le résultat n'est pas la marge brute ; la trésorerie n'est pas le résultat ;
-- les créances ne sont pas de la trésorerie. Le classement des comptes est celui du plan de
-- départ, à faire valider par le comptable (ACCOUNTANT_REVIEW.md).
--
-- Les contrôles : compta_controles() passe en revue ce qui doit l'être (écritures
-- déséquilibrées, paiements sans écriture, créances qui ne concordent pas, dépenses approuvées
-- par la personne qui les a soumises, écarts du transporteur, lignes de banque non
-- rapprochées, mois non clôturés…) ; compta_avant_cloture(mois) dit ce qui reste avant de
-- clôturer un mois. Rien n'est corrigé tout seul.
--
-- Permissions : lire accounting.view ; rapprocher bank.reconcile (administrateur).
--
-- Contenu :
--    1. garde
--    2. tables
--    3. aides
--    4. import d'un relevé
--    5. rapprocher, écarter, défaire
--    6. lectures du rapprochement
--    7. états financiers
--    8. contrôles et clôture
--    9. droits
--   10. contrôle
-- =============================================================================


-- 1. Garde ------------------------------------------------------------------------
do $garde$
begin
  if to_regprocedure('public.fiscal_rapport(text, date)') is null then
    raise exception 'Installez d''abord supabase-compta-fiscal.sql (outils/migrations.txt).';
  end if;
end
$garde$;


-- 2. Tables -------------------------------------------------------------------------------
create table if not exists public.banque_releves (
  id               uuid primary key default gen_random_uuid(),
  compte           text not null,                   -- code du compte de trésorerie (11xx)
  devise           text not null references public.compta_devises (code),
  fichier          text not null default '' check (length(fichier) <= 200),
  du               date not null,
  au               date not null,
  solde_ouverture  numeric(18, 2),                  -- tels que la banque les donne, s'ils sont connus
  solde_cloture    numeric(18, 2),
  nb_lignes        integer not null default 0,
  nb_doublons      integer not null default 0,
  cle_idempotence  text unique,
  importe_par      uuid,
  importe_le       timestamptz not null default now(),
  constraint banque_releves_periode check (au >= du)
);
create index if not exists banque_releves_compte_idx on public.banque_releves (compte, devise, au desc);

create table if not exists public.banque_lignes (
  id             uuid primary key default gen_random_uuid(),
  releve_id      uuid not null references public.banque_releves (id),
  compte         text not null,
  devise         text not null references public.compta_devises (code),
  date_operation date not null,
  libelle        text not null default '' check (length(libelle) <= 300),
  reference      text not null default '' check (length(reference) <= 120),
  montant        numeric(18, 2) not null check (montant <> 0),   -- + entrée, − sortie
  rang           integer not null default 1,
  empreinte      text not null,
  statut         text not null default 'non_rapprochee' check (statut in ('non_rapprochee', 'rapprochee', 'ignoree')),
  motif          text not null default '' check (length(motif) <= 300),
  modifie_par    uuid,
  modifie_le     timestamptz,
  cree_le        timestamptz not null default now(),
  unique (compte, devise, empreinte)
);
create index if not exists banque_lignes_compte_idx on public.banque_lignes (compte, devise, date_operation desc);
create index if not exists banque_lignes_statut_idx on public.banque_lignes (statut) where statut = 'non_rapprochee';

create table if not exists public.banque_rapprochements (
  id                uuid primary key default gen_random_uuid(),
  ligne_id          uuid not null references public.banque_lignes (id),
  mode              text not null default 'manuel' check (mode in ('manuel', 'automatique')),
  note              text not null default '' check (length(note) <= 300),
  cree_par          uuid,
  cree_le           timestamptz not null default now(),
  annule_par        uuid,
  annule_le         timestamptz,
  motif_annulation  text not null default ''
);
create unique index if not exists banque_rapprochements_actif_idx on public.banque_rapprochements (ligne_id) where annule_le is null;

create table if not exists public.banque_rapprochement_lignes (
  rapprochement_id uuid not null references public.banque_rapprochements (id),
  compta_ligne_id  bigint not null references public.compta_lignes (id),
  montant          numeric(18, 2) not null,          -- débit − crédit de la ligne comptable, au moment du lien
  actif            boolean not null default true,
  primary key (rapprochement_id, compta_ligne_id)
);
-- Une ligne comptable n'est rapprochée qu'une fois à la fois
create unique index if not exists banque_rapprochement_lignes_actif_idx
  on public.banque_rapprochement_lignes (compta_ligne_id) where actif;

alter table public.banque_releves enable row level security;
alter table public.banque_lignes enable row level security;
alter table public.banque_rapprochements enable row level security;
alter table public.banque_rapprochement_lignes enable row level security;
revoke all on public.banque_releves, public.banque_lignes, public.banque_rapprochements,
              public.banque_rapprochement_lignes from anon, authenticated;

-- Ce que dit la banque ne change pas ; un lien ne s'efface pas (il s'annule, une fois)
create or replace function public.banque_immuable()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op in ('DELETE', 'TRUNCATE') then
    perform public.erreur_metier('RECORD_LOCKED', 'Le rapprochement bancaire ne s''efface pas.');
  end if;
  if tg_table_name = 'banque_releves' then
    -- Seuls les compteurs se posent, une fois, à la fin de l'import
    if (to_jsonb(new) - 'nb_lignes' - 'nb_doublons') is distinct from (to_jsonb(old) - 'nb_lignes' - 'nb_doublons')
       or old.nb_lignes <> 0 or old.nb_doublons <> 0 then
      perform public.erreur_metier('RECORD_LOCKED', 'Un relevé importé ne se modifie pas.');
    end if;
  elsif tg_table_name = 'banque_lignes' then
    if (new.releve_id, new.compte, new.devise, new.date_operation, new.libelle, new.reference, new.montant, new.rang, new.empreinte)
       is distinct from
       (old.releve_id, old.compte, old.devise, old.date_operation, old.libelle, old.reference, old.montant, old.rang, old.empreinte) then
      perform public.erreur_metier('RECORD_LOCKED', 'Une ligne de relevé ne se modifie pas : c''est ce que dit la banque.');
    end if;
  elsif tg_table_name = 'banque_rapprochements' then
    if old.annule_le is not null
       or (new.ligne_id, new.mode, new.note, new.cree_par, new.cree_le) is distinct from
          (old.ligne_id, old.mode, old.note, old.cree_par, old.cree_le) then
      perform public.erreur_metier('RECORD_LOCKED', 'Un rapprochement ne se modifie pas : il s''annule, une fois.');
    end if;
  elsif tg_table_name = 'banque_rapprochement_lignes' then
    if not old.actif or new.actif
       or (new.rapprochement_id, new.compta_ligne_id, new.montant) is distinct from
          (old.rapprochement_id, old.compta_ligne_id, old.montant) then
      perform public.erreur_metier('RECORD_LOCKED', 'Le lien d''un rapprochement ne se modifie pas.');
    end if;
  end if;
  return new;
end;
$$;
drop trigger if exists banque_releves_immuable on public.banque_releves;
create trigger banque_releves_immuable before update or delete on public.banque_releves
  for each row execute function public.banque_immuable();
drop trigger if exists banque_lignes_immuable on public.banque_lignes;
create trigger banque_lignes_immuable before update or delete on public.banque_lignes
  for each row execute function public.banque_immuable();
drop trigger if exists banque_rapprochements_immuable on public.banque_rapprochements;
create trigger banque_rapprochements_immuable before update or delete on public.banque_rapprochements
  for each row execute function public.banque_immuable();
drop trigger if exists banque_rapprochement_lignes_immuable on public.banque_rapprochement_lignes;
create trigger banque_rapprochement_lignes_immuable before update or delete on public.banque_rapprochement_lignes
  for each row execute function public.banque_immuable();
do $vider$
declare t text;
begin
  foreach t in array array['banque_releves', 'banque_lignes', 'banque_rapprochements', 'banque_rapprochement_lignes'] loop
    execute format('drop trigger if exists %I on public.%I', t || '_vider', t);
    execute format('create trigger %I before truncate on public.%I for each statement execute function public.banque_immuable()',
                   t || '_vider', t);
  end loop;
end
$vider$;


-- 3. Aides (ouvertes à personne) -------------------------------------------------------
-- Les lignes comptables PUBLIÉES d'un compte de trésorerie, dans une devise, pas encore
-- rapprochées : (id, date, numéro, libellé, montant = débit − crédit)
create or replace function public.banque_lignes_compta_libres(p_compte text, p_devise text, p_au date default null)
returns table (id bigint, date_comptable date, numero bigint, libelle text, montant numeric)
language sql
stable
security definer
set search_path = ''
as $$
  select l.id, e.date_comptable, e.numero,
         coalesce(nullif(l.libelle, ''), e.libelle), l.debit - l.credit
    from public.compta_lignes l
    join public.compta_ecritures e on e.id = l.ecriture_id
    join public.compta_comptes c on c.id = l.compte_id
   where c.code = p_compte and l.devise = p_devise and e.statut = 'publiee'
     and (p_au is null or e.date_comptable <= p_au)
     and not exists (select 1 from public.banque_rapprochement_lignes r where r.compta_ligne_id = l.id and r.actif)
$$;

-- Lier une ligne du relevé à des lignes comptables (vérifié ici, pour le manuel et l'automatique)
create or replace function public.banque_lier(p_ligne uuid, p_lignes_compta bigint[], p_mode text, p_note text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  b       public.banque_lignes;
  v_somme numeric;
  v_nb    integer;
  v_id    uuid;
begin
  select * into b from public.banque_lignes where id = p_ligne for update;
  if b.id is null then
    perform public.erreur_metier('BANK_LINE_UNKNOWN', 'Ligne de relevé introuvable.');
  end if;
  if b.statut <> 'non_rapprochee' then
    perform public.erreur_metier('BANK_LINE_NOT_OPEN', 'Cette ligne du relevé est déjà rapprochée ou écartée : défaites-la d''abord.');
  end if;
  if p_lignes_compta is null or cardinality(p_lignes_compta) = 0 then
    perform public.erreur_metier('RECONCILIATION_EMPTY', 'Choisissez au moins une ligne comptable.');
  end if;
  if cardinality(p_lignes_compta) <> (select count(distinct x) from unnest(p_lignes_compta) x) then
    perform public.erreur_metier('RECONCILIATION_EMPTY', 'Une même ligne comptable choisie deux fois.');
  end if;
  -- Verrou sur les lignes comptables choisies : deux rapprochements simultanés ne les prennent pas deux fois
  perform 1 from public.compta_lignes where id = any (p_lignes_compta) for update;
  select count(*), coalesce(sum(f.montant), 0) into v_nb, v_somme
    from public.banque_lignes_compta_libres(b.compte, b.devise) f where f.id = any (p_lignes_compta);
  if v_nb <> cardinality(p_lignes_compta) then
    perform public.erreur_metier('RECONCILIATION_INVALID',
      'Chaque ligne comptable doit être publiée, sur le compte ' || b.compte || ' en ' || b.devise || ', et pas déjà rapprochée.');
  end if;
  if v_somme <> b.montant then
    perform public.erreur_metier('RECONCILIATION_MISMATCH',
      'Les lignes choisies font ' || v_somme || ' ' || b.devise || ', la banque ' || b.montant || ' : écart de '
      || (b.montant - v_somme) || '. Corrigez par une écriture (frais, erreur…) avant de rapprocher.');
  end if;
  insert into public.banque_rapprochements (ligne_id, mode, note, cree_par)
  values (b.id, p_mode, left(trim(coalesce(p_note, '')), 300), auth.uid()) returning id into v_id;
  insert into public.banque_rapprochement_lignes (rapprochement_id, compta_ligne_id, montant)
  select v_id, l.id, l.debit - l.credit from public.compta_lignes l where l.id = any (p_lignes_compta);
  update public.banque_lignes set statut = 'rapprochee', modifie_par = auth.uid(), modifie_le = now() where id = b.id;
  perform public.auditer('banque.rapprochement', 'banque_ligne', b.id::text, null,
                         jsonb_build_object('rapprochement', v_id, 'mode', p_mode, 'montant', b.montant, 'devise', b.devise,
                                            'compte', b.compte, 'lignes_compta', to_jsonb(p_lignes_compta)));
  return jsonb_build_object('rapprochement', v_id, 'ligne', b.id, 'montant', b.montant, 'lignes', cardinality(p_lignes_compta));
end;
$$;


-- 4. Import d'un relevé ---------------------------------------------------------------------
-- {devise, fichier, du, au, solde_ouverture, solde_cloture,
--  lignes: [{date: 'AAAA-MM-JJ', libelle, reference, montant: '-125.50'}]}
create or replace function public.banque_importer(p_compte text, p_releve jsonb, p_cle text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_devise text := upper(trim(coalesce(p_releve ->> 'devise', '')));
  v_lignes jsonb := coalesce(p_releve -> 'lignes', '[]'::jsonb);
  r        public.banque_releves;
  x        record;
  v_date   date;
  v_mt     numeric;
  v_lib    text;
  v_ref    text;
  v_cle    text;
  v_rangs  jsonb := '{}'::jsonb;
  v_rang   integer;
  v_min    date;
  v_max    date;
  v_ok     integer := 0;
  v_dbl    integer := 0;
  v_so     numeric;
  v_sc     numeric;
  v_n      integer;
begin
  perform public.exiger_permission('bank.reconcile');
  if not public.compta_tresorerie_valide(coalesce(p_compte, ''), v_devise) then
    perform public.erreur_metier('ACCOUNT_INVALID', 'Un compte de trésorerie actif (11xx) qui accepte la devise ' || v_devise || '.');
  end if;
  if p_cle is not null then
    select * into r from public.banque_releves where cle_idempotence = p_cle;
    if r.id is not null then
      return jsonb_build_object('releve', r.id, 'importees', r.nb_lignes, 'doublons', r.nb_doublons, 'du', r.du, 'au', r.au,
                                'deja', true);
    end if;
  end if;
  if jsonb_typeof(v_lignes) <> 'array' or jsonb_array_length(v_lignes) not between 1 and 5000 then
    perform public.erreur_metier('STATEMENT_INVALID', 'Un relevé de 1 à 5 000 lignes.');
  end if;
  begin
    v_so := nullif(trim(coalesce(p_releve ->> 'solde_ouverture', '')), '')::numeric;
    v_sc := nullif(trim(coalesce(p_releve ->> 'solde_cloture', '')), '')::numeric;
  exception when others then
    perform public.erreur_metier('STATEMENT_INVALID', 'Solde d''ouverture ou de clôture illisible.');
  end;
  -- Une première passe : tout est lisible, sinon rien n'entre
  for x in select value as v, ordinality as n from jsonb_array_elements(v_lignes) with ordinality loop
    begin
      v_date := (x.v ->> 'date')::date;
      v_mt := (x.v ->> 'montant')::numeric;
    exception when others then
      perform public.erreur_metier('STATEMENT_INVALID', 'Ligne ' || x.n || ' : date ou montant illisible.');
    end;
    if v_date is null or v_mt is null or v_mt = 0 or round(v_mt, 2) <> v_mt then
      perform public.erreur_metier('STATEMENT_INVALID', 'Ligne ' || x.n || ' : une date et un montant non nul (2 décimales au plus).');
    end if;
    if v_date > public.compta_aujourdhui() or v_date < date '2000-01-01' then
      perform public.erreur_metier('STATEMENT_INVALID', 'Ligne ' || x.n || ' : date hors des limites.');
    end if;
    v_min := least(coalesce(v_min, v_date), v_date);
    v_max := greatest(coalesce(v_max, v_date), v_date);
  end loop;
  insert into public.banque_releves (compte, devise, fichier, du, au, solde_ouverture, solde_cloture, cle_idempotence, importe_par)
  values (p_compte, v_devise, left(trim(coalesce(p_releve ->> 'fichier', '')), 200),
          least(coalesce(nullif(p_releve ->> 'du', '')::date, v_min), v_min),
          greatest(coalesce(nullif(p_releve ->> 'au', '')::date, v_max), v_max), v_so, v_sc, p_cle, auth.uid())
  returning * into r;
  for x in select value as v from jsonb_array_elements(v_lignes) loop
    v_date := (x.v ->> 'date')::date;
    v_mt := (x.v ->> 'montant')::numeric;
    v_lib := left(regexp_replace(trim(coalesce(x.v ->> 'libelle', '')), '\s+', ' ', 'g'), 300);
    v_ref := left(trim(coalesce(x.v ->> 'reference', '')), 120);
    -- Deux lignes identiques dans un même fichier sont deux opérations : leur rang les distingue
    v_cle := v_date || '|' || v_mt || '|' || lower(v_lib) || '|' || lower(v_ref);
    v_rang := coalesce((v_rangs ->> v_cle)::integer, 0) + 1;
    v_rangs := v_rangs || jsonb_build_object(v_cle, v_rang);
    insert into public.banque_lignes (releve_id, compte, devise, date_operation, libelle, reference, montant, rang, empreinte)
    values (r.id, p_compte, v_devise, v_date, v_lib, v_ref, v_mt, v_rang,
            md5(p_compte || '|' || v_devise || '|' || v_cle || '|' || v_rang))
    on conflict (compte, devise, empreinte) do nothing;
    get diagnostics v_n = row_count;
    if v_n = 1 then v_ok := v_ok + 1; else v_dbl := v_dbl + 1; end if;
  end loop;
  -- Les compteurs, posés une fois (le déclencheur n'accepte que ce changement-là)
  update public.banque_releves set nb_lignes = v_ok, nb_doublons = v_dbl where id = r.id;
  perform public.auditer('banque.import', 'banque_releve', r.id::text, null,
                         jsonb_build_object('compte', p_compte, 'devise', v_devise, 'fichier', r.fichier, 'du', r.du, 'au', r.au,
                                            'importees', v_ok, 'doublons', v_dbl, 'solde_cloture', v_sc));
  return jsonb_build_object('releve', r.id, 'importees', v_ok, 'doublons', v_dbl, 'du', r.du, 'au', r.au, 'deja', false);
end;
$$;


-- 5. Rapprocher, écarter, défaire --------------------------------------------------------
create or replace function public.banque_rapprocher(p_ligne uuid, p_lignes_compta bigint[], p_note text default '')
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.exiger_permission('bank.reconcile');
  return public.banque_lier(p_ligne, p_lignes_compta, 'manuel', p_note);
end;
$$;

-- L'évidence seulement : un seul candidat de même montant à p_jours près, et réciproquement
create or replace function public.banque_rapprocher_auto(p_compte text, p_devise text, p_jours integer default 3)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  b      record;
  v_cand bigint[];
  v_nb   integer := 0;
  v_j    integer := least(greatest(coalesce(p_jours, 3), 0), 10);
begin
  perform public.exiger_permission('bank.reconcile');
  for b in select * from public.banque_lignes
            where compte = p_compte and devise = upper(p_devise) and statut = 'non_rapprochee'
            order by date_operation, cree_le loop
    select array_agg(f.id) into v_cand from public.banque_lignes_compta_libres(b.compte, b.devise) f
     where f.montant = b.montant and abs(f.date_comptable - b.date_operation) <= v_j;
    continue when coalesce(cardinality(v_cand), 0) <> 1;
    -- Réciproque : cette ligne comptable n'a qu'une ligne de banque possible
    continue when (select count(*) from public.banque_lignes o, public.banque_lignes_compta_libres(b.compte, b.devise) f
                    where f.id = v_cand[1] and o.compte = b.compte and o.devise = b.devise and o.statut = 'non_rapprochee'
                      and o.montant = f.montant and abs(f.date_comptable - o.date_operation) <= v_j) <> 1;
    perform public.banque_lier(b.id, v_cand, 'automatique', 'Même montant, ' || v_j || ' jours au plus, candidat unique');
    v_nb := v_nb + 1;
  end loop;
  return jsonb_build_object('rapprochees', v_nb,
    'restantes', (select count(*) from public.banque_lignes where compte = p_compte and devise = upper(p_devise)
                                                               and statut = 'non_rapprochee'));
end;
$$;

-- Écarter une ligne du relevé qui ne concerne pas la comptabilité de Goship (motif)
create or replace function public.banque_ignorer(p_ligne uuid, p_motif text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  b public.banque_lignes;
begin
  perform public.exiger_permission('bank.reconcile');
  if length(trim(coalesce(p_motif, ''))) < 5 then
    perform public.erreur_metier('REASON_REQUIRED', 'Un motif d''au moins 5 caractères.');
  end if;
  select * into b from public.banque_lignes where id = p_ligne for update;
  if b.id is null or b.statut <> 'non_rapprochee' then
    perform public.erreur_metier('BANK_LINE_NOT_OPEN', 'Ligne introuvable, ou déjà rapprochée ou écartée.');
  end if;
  perform set_config('goship.motif', trim(p_motif), true);
  update public.banque_lignes set statut = 'ignoree', motif = left(trim(p_motif), 300), modifie_par = auth.uid(), modifie_le = now()
   where id = b.id;
  perform public.auditer('banque.ecart', 'banque_ligne', b.id::text, jsonb_build_object('statut', b.statut),
                         jsonb_build_object('statut', 'ignoree', 'montant', b.montant, 'devise', b.devise));
  return jsonb_build_object('ligne', b.id, 'statut', 'ignoree');
end;
$$;

-- Défaire : un rapprochement s'annule (les lignes comptables redeviennent libres), une ligne
-- écartée revient. Rien ne s'efface.
create or replace function public.banque_defaire(p_ligne uuid, p_motif text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  b    public.banque_lignes;
  v_r  uuid;
begin
  perform public.exiger_permission('bank.reconcile');
  if length(trim(coalesce(p_motif, ''))) < 5 then
    perform public.erreur_metier('REASON_REQUIRED', 'Un motif d''au moins 5 caractères.');
  end if;
  select * into b from public.banque_lignes where id = p_ligne for update;
  if b.id is null or b.statut = 'non_rapprochee' then
    perform public.erreur_metier('BANK_LINE_OPEN', 'Cette ligne n''est ni rapprochée ni écartée.');
  end if;
  perform set_config('goship.motif', trim(p_motif), true);
  if b.statut = 'rapprochee' then
    select id into v_r from public.banque_rapprochements where ligne_id = b.id and annule_le is null;
    update public.banque_rapprochement_lignes set actif = false where rapprochement_id = v_r;
    update public.banque_rapprochements set annule_le = now(), annule_par = auth.uid(), motif_annulation = left(trim(p_motif), 300)
     where id = v_r;
  end if;
  update public.banque_lignes set statut = 'non_rapprochee', motif = '', modifie_par = auth.uid(), modifie_le = now()
   where id = b.id;
  perform public.auditer('banque.defaire', 'banque_ligne', b.id::text, jsonb_build_object('statut', b.statut, 'rapprochement', v_r),
                         jsonb_build_object('statut', 'non_rapprochee'));
  return jsonb_build_object('ligne', b.id, 'statut', 'non_rapprochee', 'rapprochement_annule', v_r);
end;
$$;


-- 6. Lectures du rapprochement ---------------------------------------------------------------
-- Les lignes de relevé qui répondent aux filtres {compte, devise, statut, du, au, releve}
create or replace function public.banque_filtre(f jsonb)
returns setof public.banque_lignes
language sql
stable
security definer
set search_path = ''
as $$
  select b.* from public.banque_lignes b
   where (coalesce(f ->> 'compte', '') = '' or b.compte = f ->> 'compte')
     and (coalesce(f ->> 'devise', '') = '' or b.devise = upper(f ->> 'devise'))
     and (coalesce(f ->> 'statut', '') = '' or b.statut = f ->> 'statut')
     and (coalesce(f ->> 'releve', '') = '' or b.releve_id::text = f ->> 'releve')
     and (coalesce(f ->> 'du', '') = '' or b.date_operation >= (f ->> 'du')::date)
     and (coalesce(f ->> 'au', '') = '' or b.date_operation <= (f ->> 'au')::date)
$$;

-- Les lignes de relevé : {compte, devise, statut, du, au, releve}, 50 par page
create or replace function public.banque_lignes_liste(p_filtres jsonb default '{}'::jsonb, p_page integer default 1)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  f       jsonb := coalesce(p_filtres, '{}'::jsonb);
  v_page  integer := greatest(coalesce(p_page, 1), 1);
  v_total integer;
begin
  perform public.exiger_permission('accounting.view');
  select count(*) into v_total from public.banque_filtre(f);
  return jsonb_build_object('total', v_total, 'page', v_page, 'pages', greatest(ceil(v_total / 50.0), 1),
    'lignes', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', b.id, 'releve', b.releve_id, 'compte', b.compte, 'devise', b.devise, 'date', b.date_operation,
               'libelle', b.libelle, 'reference', b.reference, 'montant', b.montant, 'statut', b.statut, 'motif', b.motif,
               'doublon_possible', exists (select 1 from public.banque_lignes o where o.compte = b.compte and o.devise = b.devise
                                             and o.date_operation = b.date_operation and o.montant = b.montant and o.id <> b.id),
               'candidats', (select count(*) from public.banque_lignes_compta_libres(b.compte, b.devise) c
                              where b.statut = 'non_rapprochee' and c.montant = b.montant),
               'rapprochement', (select jsonb_build_object('id', r.id, 'mode', r.mode, 'note', r.note, 'le', r.cree_le,
                                   'lignes', (select jsonb_agg(jsonb_build_object('numero', e.numero, 'date', e.date_comptable,
                                                     'libelle', e.libelle, 'montant', rl.montant) order by e.date_comptable)
                                                from public.banque_rapprochement_lignes rl
                                                join public.compta_lignes l on l.id = rl.compta_ligne_id
                                                join public.compta_ecritures e on e.id = l.ecriture_id
                                               where rl.rapprochement_id = r.id))
                                   from public.banque_rapprochements r where r.ligne_id = b.id and r.annule_le is null))
             order by b.date_operation desc, b.rang)
        from (select x.* from public.banque_filtre(f) x
               order by x.date_operation desc, x.cree_le desc offset (v_page - 1) * 50 limit 50) b), '[]'::jsonb));
end;
$$;

-- Les lignes comptables libres d'un compte (à rapprocher), les plus probables d'abord pour
-- une ligne de relevé donnée : même montant, puis date la plus proche
create or replace function public.banque_candidats(p_compte text, p_devise text, p_ligne uuid default null,
                                                   p_limite integer default 100)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  b public.banque_lignes;
begin
  perform public.exiger_permission('accounting.view');
  if p_ligne is not null then
    select * into b from public.banque_lignes where id = p_ligne;
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('id', f.id, 'date', f.date_comptable, 'numero', f.numero, 'libelle', f.libelle,
                                        'montant', f.montant, 'meme_montant', b.id is not null and f.montant = b.montant,
                                        'ecart_jours', case when b.id is not null then abs(f.date_comptable - b.date_operation) end)
                     order by (b.id is not null and f.montant = b.montant) desc,
                              abs(f.date_comptable - coalesce(b.date_operation, f.date_comptable)), f.date_comptable desc)
      from (select * from public.banque_lignes_compta_libres(p_compte, upper(p_devise)) z
             order by (b.id is not null and z.montant = b.montant) desc,
                      abs(z.date_comptable - coalesce(b.date_operation, z.date_comptable)), z.date_comptable desc
             limit least(greatest(coalesce(p_limite, 100), 1), 500)) f), '[]'::jsonb);
end;
$$;

-- L'état du rapprochement d'un compte, dans une devise, à une date :
-- solde du relevé = solde comptable − écritures pas encore à la banque + opérations de la banque pas
-- encore en comptabilité ; ce qui ne s'explique pas est l'écart.
create or replace function public.banque_etat(p_compte text, p_devise text, p_au date default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_au      date := coalesce(p_au, public.compta_aujourdhui());
  v_dev     text := upper(coalesce(p_devise, ''));
  v_solde   numeric;
  v_cnr     numeric;
  v_cnr_nb  integer;
  v_bnr     numeric;
  v_bnr_nb  integer;
  v_ign_nb  integer;
  r         public.banque_releves;
  v_attendu numeric;
begin
  perform public.exiger_permission('accounting.view');
  select coalesce(sum(l.debit - l.credit), 0) into v_solde
    from public.compta_lignes l join public.compta_ecritures e on e.id = l.ecriture_id
    join public.compta_comptes c on c.id = l.compte_id
   where c.code = p_compte and l.devise = v_dev and e.statut = 'publiee' and e.date_comptable <= v_au;
  select coalesce(sum(f.montant), 0), count(*) into v_cnr, v_cnr_nb
    from public.banque_lignes_compta_libres(p_compte, v_dev, v_au) f;
  select coalesce(sum(montant) filter (where statut = 'non_rapprochee'), 0), count(*) filter (where statut = 'non_rapprochee'),
         count(*) filter (where statut = 'ignoree')
    into v_bnr, v_bnr_nb, v_ign_nb
    from public.banque_lignes where compte = p_compte and devise = v_dev and date_operation <= v_au;
  select * into r from public.banque_releves
   where compte = p_compte and devise = v_dev and au <= v_au and solde_cloture is not null
   order by au desc, importe_le desc limit 1;
  v_attendu := v_solde - v_cnr + v_bnr;
  return jsonb_build_object(
    'compte', p_compte, 'devise', v_dev, 'au', v_au,
    'solde_comptable', v_solde, 'base', 'écritures publiées',
    'compta_non_rapprochees', jsonb_build_object('nombre', v_cnr_nb, 'montant', v_cnr),
    'banque_non_rapprochees', jsonb_build_object('nombre', v_bnr_nb, 'montant', v_bnr),
    'banque_ecartees', v_ign_nb,
    'releve', case when r.id is null then null else jsonb_build_object('au', r.au, 'solde_cloture', r.solde_cloture,
                                                                        'fichier', r.fichier) end,
    'solde_attendu_releve', v_attendu,
    -- Comparé au relevé du même jour seulement : à une autre date, les mouvements de l'intervalle feraient un faux écart
    'ecart', case when r.id is not null and r.au = v_au then r.solde_cloture - v_attendu end,
    'rapproche', r.id is not null and r.au = v_au and r.solde_cloture = v_attendu and v_bnr_nb = 0);
end;
$$;

-- La trésorerie, compte par compte et devise par devise, avec l'état de son rapprochement :
-- ce qui est disponible (publié), ce qui est rapproché, ce qui attend. Les créances n'y sont jamais.
create or replace function public.compta_tresorerie_rapprochee()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.exiger_permission('accounting.view');
  return jsonb_build_object('au', public.compta_aujourdhui(),
    'comptes', coalesce((
      select jsonb_agg(jsonb_build_object('code', x.code, 'nom', x.nom, 'devise', x.devise)
                       || jsonb_build_object('etat', public.banque_etat(x.code, x.devise, public.compta_aujourdhui()))
                       order by x.code, x.devise)
        from (select distinct c.code, c.nom, d.devise
                from public.compta_comptes c
                cross join lateral (
                  select l.devise from public.compta_lignes l join public.compta_ecritures e on e.id = l.ecriture_id
                   where l.compte_id = c.id and e.statut = 'publiee'
                  union select b.devise from public.banque_lignes b where b.compte = c.code
                  union select c.devise where c.devise is not null) d
               where c.classe = 'actif' and c.code like '11%' and d.devise is not null) x), '[]'::jsonb));
end;
$$;


-- 7. États financiers (écritures publiées, en DOP) -----------------------------------------
-- Le nombre de brouillons d'une période : jamais additionnés, toujours dits
create or replace function public.compta_brouillons_entre(p_du date, p_au date)
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::integer from public.compta_ecritures
   where statut = 'brouillon' and date_comptable between coalesce(p_du, date '2000-01-01') and p_au
$$;

-- Le compte de résultat d'une période : produits et charges, par compte
create or replace function public.compta_resultat(p_du date, p_au date)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_prod jsonb;
  v_ch   jsonb;
  v_tp   numeric;
  v_tc   numeric;
begin
  perform public.exiger_permission('accounting.view');
  if p_du is null or p_au is null or p_au < p_du then
    perform public.erreur_metier('DATE_INVALID', 'Une période : du … au.');
  end if;
  with s as (
    select c.code, c.nom, c.classe, sum(l.credit_dop - l.debit_dop) as net
      from public.compta_lignes l join public.compta_ecritures e on e.id = l.ecriture_id
      join public.compta_comptes c on c.id = l.compte_id
     where e.statut = 'publiee' and e.date_comptable between p_du and p_au and c.classe in ('produit', 'charge')
     group by c.code, c.nom, c.classe)
  select coalesce(jsonb_agg(jsonb_build_object('code', code, 'nom', nom, 'montant', net) order by code) filter (where classe = 'produit'), '[]'),
         coalesce(jsonb_agg(jsonb_build_object('code', code, 'nom', nom, 'montant', -net) order by code) filter (where classe = 'charge'), '[]'),
         coalesce(sum(net) filter (where classe = 'produit'), 0),
         coalesce(-sum(net) filter (where classe = 'charge'), 0)
    into v_prod, v_ch, v_tp, v_tc from s;
  return jsonb_build_object(
    'du', p_du, 'au', p_au, 'devise', public.compta_devise_fonctionnelle(), 'base', 'écritures publiées',
    'brouillons_en_attente', public.compta_brouillons_entre(p_du, p_au),
    'produits', v_prod, 'total_produits', v_tp, 'charges', v_ch, 'total_charges', v_tc,
    'resultat', v_tp - v_tc,
    'libelle', case when v_tp - v_tc >= 0 then 'Bénéfice de la période' else 'Perte de la période' end);
end;
$$;

-- Le bilan à une date : actif, passif, capitaux ; le résultat non encore affecté (produits −
-- charges depuis le début) est montré à part et équilibre le tout
create or replace function public.compta_bilan(p_au date)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_au   date := coalesce(p_au, public.compta_aujourdhui());
  v_a    jsonb; v_p jsonb; v_k jsonb;
  v_ta   numeric; v_tp numeric; v_tk numeric; v_res numeric;
begin
  perform public.exiger_permission('accounting.view');
  with s as (
    select c.code, c.nom, c.classe, sum(l.debit_dop - l.credit_dop) as solde
      from public.compta_lignes l join public.compta_ecritures e on e.id = l.ecriture_id
      join public.compta_comptes c on c.id = l.compte_id
     where e.statut = 'publiee' and e.date_comptable <= v_au
     group by c.code, c.nom, c.classe)
  select coalesce(jsonb_agg(jsonb_build_object('code', code, 'nom', nom, 'montant', solde) order by code)
                    filter (where classe = 'actif' and solde <> 0), '[]'),
         coalesce(jsonb_agg(jsonb_build_object('code', code, 'nom', nom, 'montant', -solde) order by code)
                    filter (where classe = 'passif' and solde <> 0), '[]'),
         coalesce(jsonb_agg(jsonb_build_object('code', code, 'nom', nom, 'montant', -solde) order by code)
                    filter (where classe = 'capitaux' and solde <> 0), '[]'),
         coalesce(sum(solde) filter (where classe = 'actif'), 0),
         coalesce(-sum(solde) filter (where classe = 'passif'), 0),
         coalesce(-sum(solde) filter (where classe = 'capitaux'), 0),
         coalesce(-sum(solde) filter (where classe in ('produit', 'charge')), 0)
    into v_a, v_p, v_k, v_ta, v_tp, v_tk, v_res from s;
  return jsonb_build_object(
    'au', v_au, 'devise', public.compta_devise_fonctionnelle(), 'base', 'écritures publiées',
    'brouillons_en_attente', public.compta_brouillons_entre(null, v_au),
    'actif', v_a, 'total_actif', v_ta, 'passif', v_p, 'total_passif', v_tp, 'capitaux', v_k, 'total_capitaux', v_tk,
    'resultat_non_affecte', v_res, 'total_passif_capitaux', v_tp + v_tk + v_res,
    'equilibre', v_ta = v_tp + v_tk + v_res);
end;
$$;

-- Les flux de trésorerie d'une période (méthode directe) : chaque mouvement des comptes 11xx,
-- classé par la contrepartie de son écriture. Ouverture + net = clôture, vérifié.
create or replace function public.compta_flux_tresorerie(p_du date, p_au date)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_ouv  numeric;
  v_clo  numeric;
  v_cat  jsonb;
  v_net  numeric;
begin
  perform public.exiger_permission('accounting.view');
  if p_du is null or p_au is null or p_au < p_du then
    perform public.erreur_metier('DATE_INVALID', 'Une période : du … au.');
  end if;
  select coalesce(sum(l.debit_dop - l.credit_dop) filter (where e.date_comptable < p_du), 0),
         coalesce(sum(l.debit_dop - l.credit_dop) filter (where e.date_comptable <= p_au), 0)
    into v_ouv, v_clo
    from public.compta_lignes l join public.compta_ecritures e on e.id = l.ecriture_id
    join public.compta_comptes c on c.id = l.compte_id
   where e.statut = 'publiee' and c.classe = 'actif' and c.code like '11%';
  with mvt as (
    select l.id as lid, l.ecriture_id, l.debit_dop - l.credit_dop as montant
      from public.compta_lignes l join public.compta_ecritures e on e.id = l.ecriture_id
      join public.compta_comptes c on c.id = l.compte_id
     where e.statut = 'publiee' and e.date_comptable between p_du and p_au and c.classe = 'actif' and c.code like '11%'),
  classe as (
    select m.montant,
           (select case
                     when bool_or(c2.systeme in ('clients', 'revenus_a_encaisser') or c2.classe = 'produit') then 'clients'
                     when bool_or(c2.systeme in ('fournisseurs', 'charges_a_decaisser')) then 'fournisseurs'
                     when bool_or(c2.classe = 'charge' and c2.systeme is distinct from 'ecarts_change'
                                  and c2.systeme is distinct from 'ecarts_arrondi') then 'depenses'
                     when bool_or(c2.classe = 'actif' and c2.code like '11%') then 'virements_internes'
                     when bool_or(c2.classe = 'capitaux') then 'capitaux'
                     else 'autres' end
              from public.compta_lignes l2 join public.compta_comptes c2 on c2.id = l2.compte_id
             where l2.ecriture_id = m.ecriture_id and l2.id <> m.lid) as categorie
      from mvt m)
  select coalesce(jsonb_agg(jsonb_build_object('categorie', categorie, 'entrees', entrees, 'sorties', sorties, 'net', entrees - sorties)
                            order by categorie), '[]'), coalesce(sum(entrees - sorties), 0)
    into v_cat, v_net
    from (select categorie, coalesce(sum(montant) filter (where montant > 0), 0) as entrees, coalesce(sum(-montant) filter (where montant < 0), 0) as sorties
            from classe group by categorie) t;
  return jsonb_build_object(
    'du', p_du, 'au', p_au, 'devise', public.compta_devise_fonctionnelle(), 'base', 'écritures publiées',
    'brouillons_en_attente', public.compta_brouillons_entre(p_du, p_au),
    'ouverture', v_ouv, 'categories', v_cat, 'variation', v_net, 'cloture', v_clo,
    'verifie', v_ouv + v_net = v_clo);
end;
$$;

-- Le grand livre d'un compte : solde d'ouverture, chaque ligne publiée avec son solde courant
-- (calculé ici), solde de clôture ; 100 lignes par page
create or replace function public.compta_grand_livre(p_compte text, p_du date, p_au date, p_page integer default 1)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  c      public.compta_comptes;
  v_page integer := greatest(coalesce(p_page, 1), 1);
  v_ouv  numeric;
  v_nb   integer;
begin
  perform public.exiger_permission('accounting.view');
  select * into c from public.compta_comptes where code = p_compte;
  if c.id is null then
    perform public.erreur_metier('ACCOUNT_UNKNOWN', 'Compte inconnu.');
  end if;
  if p_du is null or p_au is null or p_au < p_du then
    perform public.erreur_metier('DATE_INVALID', 'Une période : du … au.');
  end if;
  select coalesce(sum(l.debit_dop - l.credit_dop), 0) into v_ouv
    from public.compta_lignes l join public.compta_ecritures e on e.id = l.ecriture_id
   where l.compte_id = c.id and e.statut = 'publiee' and e.date_comptable < p_du;
  select count(*) into v_nb
    from public.compta_lignes l join public.compta_ecritures e on e.id = l.ecriture_id
   where l.compte_id = c.id and e.statut = 'publiee' and e.date_comptable between p_du and p_au;
  return jsonb_build_object(
    'compte', c.code, 'nom', c.nom, 'classe', c.classe, 'du', p_du, 'au', p_au,
    'devise', public.compta_devise_fonctionnelle(), 'base', 'écritures publiées',
    'solde_ouverture', v_ouv, 'nb_lignes', v_nb, 'page', v_page, 'pages', greatest(ceil(v_nb / 100.0), 1),
    'lignes', coalesce((
      select jsonb_agg(jsonb_build_object('date', x.date_comptable, 'numero', x.numero, 'libelle', x.libelle,
                                          'devise', x.devise, 'debit', x.debit, 'credit', x.credit,
                                          'debit_dop', x.debit_dop, 'credit_dop', x.credit_dop, 'solde', x.solde)
                       order by x.date_comptable, x.numero, x.rang)
        from (select e.date_comptable, e.numero, l.rang, coalesce(nullif(l.libelle, ''), e.libelle) as libelle, l.devise,
                     l.debit, l.credit, l.debit_dop, l.credit_dop,
                     v_ouv + sum(l.debit_dop - l.credit_dop) over (order by e.date_comptable, e.numero, l.rang) as solde
                from public.compta_lignes l join public.compta_ecritures e on e.id = l.ecriture_id
               where l.compte_id = c.id and e.statut = 'publiee' and e.date_comptable between p_du and p_au
               order by e.date_comptable, e.numero, l.rang
              offset (v_page - 1) * 100 limit 100) x), '[]'::jsonb),
    'total_debit', (select coalesce(sum(l.debit_dop), 0) from public.compta_lignes l join public.compta_ecritures e on e.id = l.ecriture_id
                     where l.compte_id = c.id and e.statut = 'publiee' and e.date_comptable between p_du and p_au),
    'total_credit', (select coalesce(sum(l.credit_dop), 0) from public.compta_lignes l join public.compta_ecritures e on e.id = l.ecriture_id
                      where l.compte_id = c.id and e.statut = 'publiee' and e.date_comptable between p_du and p_au),
    'solde_cloture', v_ouv + (select coalesce(sum(l.debit_dop - l.credit_dop), 0) from public.compta_lignes l
                               join public.compta_ecritures e on e.id = l.ecriture_id
                              where l.compte_id = c.id and e.statut = 'publiee' and e.date_comptable between p_du and p_au));
end;
$$;


-- 8. Contrôles et clôture ---------------------------------------------------------------------
-- Un contrôle : {code, statut ok | alerte | info, nombre, message}
create or replace function public.compta_controle(p_code text, p_nombre bigint, p_gravite text, p_message text)
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select jsonb_build_object('code', p_code, 'nombre', p_nombre,
                            'statut', case when coalesce(p_nombre, 0) = 0 then 'ok' else p_gravite end, 'message', p_message)
$$;

create or replace function public.compta_controles()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_debut date := public.compta_debut();
  v_auj   date := public.compta_aujourdhui();
  v_conc  boolean;
  v       jsonb := '[]'::jsonb;
begin
  perform public.exiger_permission('accounting.view');
  v := v || public.compta_controle('ECRITURES_DESEQUILIBREES',
    (select count(*) from (select l.ecriture_id from public.compta_lignes l join public.compta_ecritures e on e.id = l.ecriture_id
                            where e.statut = 'publiee' group by l.ecriture_id
                           having sum(l.debit_dop) <> sum(l.credit_dop)) x),
    'alerte', 'Écritures publiées dont le débit et le crédit en DOP diffèrent.');
  v := v || public.compta_controle('BROUILLONS_ANCIENS',
    (select count(*) from public.compta_ecritures where statut = 'brouillon' and date_comptable < v_auj - 30),
    'alerte', 'Brouillons de plus de 30 jours (taux de change manquant, mois clôturé…).');
  v := v || public.compta_controle('ANOMALIES',
    (select count(*) from public.compta_anomalies where cree_le > now() - interval '30 days'),
    'alerte', 'Anomalies notées ces 30 derniers jours (une opération qui n''a pas pu être comptabilisée).');
  if v_debut is not null then
    v := v || public.compta_controle('PAIEMENTS_SANS_ECRITURE',
      (select count(*) from public.paiements p
        where (p.paye_le at time zone 'America/Santo_Domingo')::date >= v_debut
          and not exists (select 1 from public.compta_ecritures e where e.cle_source like 'paiement:' || p.id || '%')),
      'alerte', 'Paiements de clients encaissés depuis le démarrage sans écriture.');
    v_conc := coalesce((public.compta_creances_agees() ->> 'concorde')::boolean, true);
    v := v || public.compta_controle('CREANCES_CONCORDANCE', case when v_conc then 0 else 1 end,
      'alerte', 'Le compte Clients ne concorde pas avec le reste dû des factures.');
    v := v || public.compta_controle('MOIS_NON_CLOTURES',
      (select count(*) from generate_series(date_trunc('month', v_debut)::date, (date_trunc('month', v_auj) - interval '1 month')::date,
                                            interval '1 month') g(m)
        where not exists (select 1 from public.compta_periodes p where p.mois = g.m::date and p.statut = 'cloturee')),
      'info', 'Mois passés pas encore clôturés.');
  end if;
  v := v || public.compta_controle('DEPENSES_AUTO_APPROUVEES',
    (select count(*) from public.depenses where statut = 'approuvee' and soumise_par is not null and decidee_par = soumise_par),
    'info', 'Dépenses approuvées par la personne qui les a soumises (séparation des tâches à décider avec le comptable).');
  v := v || public.compta_controle('TRANSPORTEUR_ECARTS',
    (select count(*) from public.factures_fournisseurs_colis fc
       join public.factures_fournisseurs ff on ff.id = fc.facture_fournisseur_id and ff.statut <> 'annulee'
       join public.compta_envois ce on ce.colis_id = fc.colis_id
      where ce.cout_transporteur is not null and ce.devise_cout = ff.devise and fc.montant <> ce.cout_transporteur),
    'info', 'Colis facturés par le transporteur à un autre montant que le coût calculé.');
  v := v || public.compta_controle('TRANSPORTEUR_NON_FACTURE',
    (select count(*) from public.compta_envois ce
      where ce.facture_le < now() - interval '30 days'
        and not exists (select 1 from public.factures_fournisseurs_colis fc
                          join public.factures_fournisseurs ff on ff.id = fc.facture_fournisseur_id and ff.statut <> 'annulee'
                         where fc.colis_id = ce.colis_id)),
    'info', 'Colis facturés aux clients depuis plus de 30 jours sans facture du transporteur.');
  v := v || public.compta_controle('BANQUE_NON_RAPPROCHEES',
    (select count(*) from public.banque_lignes where statut = 'non_rapprochee' and date_operation < v_auj - 30),
    'alerte', 'Lignes de relevé de plus de 30 jours ni rapprochées ni écartées.');
  v := v || public.compta_controle('BANQUE_DOUBLONS_POSSIBLES',
    (select count(*) from public.banque_lignes b where b.statut = 'non_rapprochee'
        and exists (select 1 from public.banque_lignes o where o.compte = b.compte and o.devise = b.devise
                      and o.date_operation = b.date_operation and o.montant = b.montant and o.id <> b.id)),
    'info', 'Lignes de relevé de même date et même montant : vérifiez que ce ne sont pas des doublons.');
  return jsonb_build_object('au', v_auj, 'demarre_le', v_debut, 'controles', v,
                            'alertes', (select count(*) from jsonb_array_elements(v) x where x ->> 'statut' = 'alerte'));
end;
$$;

-- Avant de clôturer un mois : ce qui reste à faire (rien n'empêche la clôture : c'est la
-- personne qui décide, en voyant ceci)
create or replace function public.compta_avant_cloture(p_mois date)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_du date := date_trunc('month', p_mois)::date;
  v_au date := (date_trunc('month', p_mois) + interval '1 month' - interval '1 day')::date;
begin
  perform public.exiger_permission('accounting.view');
  return jsonb_build_object('mois', v_du,
    'brouillons', (select count(*) from public.compta_ecritures where statut = 'brouillon' and date_comptable between v_du and v_au),
    'banque_non_rapprochees', (select count(*) from public.banque_lignes where statut = 'non_rapprochee'
                                                                          and date_operation between v_du and v_au),
    'depenses_soumises', (select count(*) from public.depenses where statut = 'soumise' and date_depense between v_du and v_au),
    'anomalies', (select count(*) from public.compta_anomalies
                   where (cree_le at time zone 'America/Santo_Domingo')::date between v_du and v_au),
    'desequilibrees', (select count(*) from (select l.ecriture_id from public.compta_lignes l
                                               join public.compta_ecritures e on e.id = l.ecriture_id
                                              where e.statut = 'publiee' and e.date_comptable between v_du and v_au
                                              group by l.ecriture_id having sum(l.debit_dop) <> sum(l.credit_dop)) x));
end;
$$;


-- 9. Droits -------------------------------------------------------------------------------
revoke execute on function public.banque_immuable() from public, anon, authenticated;
revoke execute on function public.banque_lignes_compta_libres(text, text, date) from public, anon, authenticated;
revoke execute on function public.banque_filtre(jsonb) from public, anon, authenticated;
revoke execute on function public.banque_lier(uuid, bigint[], text, text) from public, anon, authenticated;
revoke execute on function public.compta_brouillons_entre(date, date) from public, anon, authenticated;
revoke execute on function public.compta_controle(text, bigint, text, text) from public, anon, authenticated;

revoke execute on function public.banque_importer(text, jsonb, text) from public, anon;
revoke execute on function public.banque_rapprocher(uuid, bigint[], text) from public, anon;
revoke execute on function public.banque_rapprocher_auto(text, text, integer) from public, anon;
revoke execute on function public.banque_ignorer(uuid, text) from public, anon;
revoke execute on function public.banque_defaire(uuid, text) from public, anon;
revoke execute on function public.banque_lignes_liste(jsonb, integer) from public, anon;
revoke execute on function public.banque_candidats(text, text, uuid, integer) from public, anon;
revoke execute on function public.banque_etat(text, text, date) from public, anon;
revoke execute on function public.compta_tresorerie_rapprochee() from public, anon;
revoke execute on function public.compta_resultat(date, date) from public, anon;
revoke execute on function public.compta_bilan(date) from public, anon;
revoke execute on function public.compta_flux_tresorerie(date, date) from public, anon;
revoke execute on function public.compta_grand_livre(text, date, date, integer) from public, anon;
revoke execute on function public.compta_controles() from public, anon;
revoke execute on function public.compta_avant_cloture(date) from public, anon;
grant execute on function public.banque_importer(text, jsonb, text) to authenticated;
grant execute on function public.banque_rapprocher(uuid, bigint[], text) to authenticated;
grant execute on function public.banque_rapprocher_auto(text, text, integer) to authenticated;
grant execute on function public.banque_ignorer(uuid, text) to authenticated;
grant execute on function public.banque_defaire(uuid, text) to authenticated;
grant execute on function public.banque_lignes_liste(jsonb, integer) to authenticated;
grant execute on function public.banque_candidats(text, text, uuid, integer) to authenticated;
grant execute on function public.banque_etat(text, text, date) to authenticated;
grant execute on function public.compta_tresorerie_rapprochee() to authenticated;
grant execute on function public.compta_resultat(date, date) to authenticated;
grant execute on function public.compta_bilan(date) to authenticated;
grant execute on function public.compta_flux_tresorerie(date, date) to authenticated;
grant execute on function public.compta_grand_livre(text, date, date, integer) to authenticated;
grant execute on function public.compta_controles() to authenticated;
grant execute on function public.compta_avant_cloture(date) to authenticated;


-- 10. Contrôle ---------------------------------------------------------------------------
-- tables : 4 ; ouvertes_aux_visiteurs : false ; tables_fermees : true ; declencheurs : 8
select (select count(*) from pg_tables where schemaname = 'public' and tablename in
         ('banque_releves', 'banque_lignes', 'banque_rapprochements', 'banque_rapprochement_lignes')) as tables,
       (has_function_privilege('anon', 'public.banque_rapprocher(uuid, bigint[], text)', 'execute')
        or has_function_privilege('anon', 'public.compta_resultat(date, date)', 'execute')) as ouvertes_aux_visiteurs,
       not has_table_privilege('authenticated', 'public.banque_lignes', 'select') as tables_fermees,
       (select count(*) from pg_trigger where tgname like 'banque\_%' and not tgisinternal) as declencheurs;
