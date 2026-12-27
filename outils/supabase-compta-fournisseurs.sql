-- =============================================================================
-- Goship Express — centre comptable, Phase 3b : fournisseurs (dont le transporteur),
-- factures et paiements fournisseurs, dépenses, trésorerie (01/12/2026)
--
-- À exécuter une fois : Supabase > SQL Editor > New query > coller tout ce
-- fichier (bouton « Copy raw file » sur GitHub) > Run. Il AJOUTE un compte, cinq
-- tables fermées et des fonctions, et redéfinit compta_rattraper_interne
-- (supabase-compta-clients.sql) pour y ajouter les fournisseurs et les dépenses. Il ne
-- touche à aucune donnée existante et se relance autant de fois qu'on veut.
-- ATTENTION : ne pas relancer supabase-compta-clients.sql après lui sans relancer
-- celui-ci (il remettrait l'ancienne compta_rattraper_interne).
--
-- Ordre d'installation : après supabase-compta-clients.sql (outils/migrations.txt).
-- supabase-compta-devises.sql redéfinit plusieurs de ses fonctions : le relancer impose de
-- relancer celui-là ensuite.
--
-- La règle des coûts suit celle des revenus (décision du propriétaire du 01/12/2026 :
-- revenu à l'encaissement, créance suivie dès la facture) — à faire valider par le
-- comptable :
--   * facture d'un fournisseur reçue : débit 1390 Charges facturées à décaisser /
--     crédit 2100 Fournisseurs — la dette, aucune charge ;
--   * paiement au fournisseur : débit 2100 / crédit trésorerie, et débit charge
--     (5100 Coût du transporteur, 6100…) / crédit 1390 — la charge ;
--   * dépense (déjà payée) : approuvée = débit charge / crédit trésorerie ;
--   * annulations : extourne (même taux), jamais d'effacement.
-- Comme pour les clients : rien n'est écrit avant compta_demarrer, ni pour un document
-- daté d'avant le démarrage ; sans taux vérifié, l'écriture attend en brouillon.
--
-- Les règles :
--   * Une facture fournisseur porte le numéro du fournisseur : le même numéro chez le
--     même fournisseur est un doublon, refusé (et une clé rejouée rend la même).
--   * Le transporteur facture colis par colis : une facture du transporteur peut lister
--     ses colis et leur montant (la somme doit égaler la facture) ; un colis ne figure
--     que sur une facture active du même fournisseur. L'écart entre ce qu'il facture et
--     le coût calculé à la facture du client (compta_envois) se lit dans
--     compta_ecarts_transporteur.
--   * Pas de trop-payé : un paiement ne dépasse jamais le reste dû.
--   * Une dépense est soumise (expenses.create), puis approuvée ou rejetée
--     (expenses.approve, motif pour un rejet). La même dépense (bénéficiaire, référence,
--     montant, date, devise) n'entre pas deux fois.
--   * Trésorerie : les comptes 11xx (caisse, banques, portefeuilles…). On en crée d'autres
--     avec compta_creer_compte (par exemple 1111 Banco Popular USD, devise USD).
--   * Les tables sont fermées ; tout passe par les fonctions, toutes journalisées.
--
-- Contenu :
--    1. garde
--    2. compte ajouté
--    3. tables
--    4. aides
--    5. fournisseurs
--    6. factures fournisseurs
--    7. paiements fournisseurs
--    8. dépenses
--    9. rattraper (redéfinie : clients + fournisseurs + dépenses)
--   10. lectures
--   11. droits
--   12. contrôle
-- =============================================================================


-- 1. Garde ------------------------------------------------------------------------
do $garde$
begin
  if to_regprocedure('public.compta_demarrer(date, text)') is null then
    raise exception 'Installez d''abord supabase-compta-clients.sql (outils/migrations.txt).';
  end if;
end
$garde$;


-- 2. Compte ajouté (à valider par le comptable) -----------------------------------------
insert into public.compta_comptes (code, nom, classe, systeme) values
  ('1390', 'Charges facturées à décaisser', 'actif', 'charges_a_decaisser')
on conflict (code) do nothing;


-- 3. Tables -------------------------------------------------------------------------------
create table if not exists public.fournisseurs (
  id                 uuid primary key default gen_random_uuid(),
  nom                text not null check (length(nom) between 1 and 120),
  type               text not null default 'autre' check (type in ('transporteur', 'autre')),
  identifiant_fiscal text not null default '' check (length(identifiant_fiscal) <= 30),  -- RNC : jamais inventé
  devise             text not null default 'DOP' references public.compta_devises (code),
  compte_charge      text references public.compta_comptes (code),
  actif              boolean not null default true,
  note               text not null default '' check (length(note) <= 500),
  cree_par           uuid,
  cree_le            timestamptz not null default now()
);
create unique index if not exists fournisseurs_nom_idx on public.fournisseurs (lower(nom));

create table if not exists public.factures_fournisseurs (
  id               uuid primary key default gen_random_uuid(),
  fournisseur_id   uuid not null references public.fournisseurs (id),
  numero           text not null check (length(numero) between 1 and 60),   -- le numéro du fournisseur
  date_facture     date not null,
  echeance         date,
  devise           text not null references public.compta_devises (code),
  montant          numeric(14, 2) not null check (montant > 0),
  paye             numeric(14, 2) not null default 0 check (paye >= 0),
  compte_charge    text not null references public.compta_comptes (code),
  description      text not null default '' check (length(description) <= 300),
  piece            text not null default '' check (length(piece) <= 300),     -- référence de la pièce jointe
  statut           text not null default 'a_payer' check (statut in ('a_payer', 'payee', 'annulee')),
  cle_idempotence  text unique,
  cree_par         uuid,
  cree_le          timestamptz not null default now(),
  annulee_le       timestamptz,
  annulee_par      uuid,
  motif_annulation text not null default '',
  constraint factures_fournisseurs_paye check (paye <= montant),
  unique (fournisseur_id, numero)
);
create index if not exists factures_fournisseurs_date_idx on public.factures_fournisseurs (date_facture desc);

create table if not exists public.factures_fournisseurs_colis (
  facture_fournisseur_id uuid not null references public.factures_fournisseurs (id),
  colis_id               uuid not null,      -- référence stable, sans clé étrangère
  montant                numeric(14, 2) not null check (montant >= 0),
  primary key (facture_fournisseur_id, colis_id)
);
create index if not exists factures_fournisseurs_colis_idx on public.factures_fournisseurs_colis (colis_id);

create table if not exists public.paiements_fournisseurs (
  id                     uuid primary key default gen_random_uuid(),
  facture_fournisseur_id uuid not null references public.factures_fournisseurs (id),
  montant                numeric(14, 2) not null check (montant > 0),
  devise                 text not null references public.compta_devises (code),
  compte_tresorerie      text not null references public.compta_comptes (code),
  paye_le                date not null,
  reference              text not null default '' check (length(reference) <= 120),
  cle_idempotence        text unique,
  cree_par               uuid,
  cree_le                timestamptz not null default now(),
  annule_le              timestamptz,
  annule_par             uuid,
  motif_annulation       text not null default ''
);
create index if not exists paiements_fournisseurs_facture_idx on public.paiements_fournisseurs (facture_fournisseur_id);

create table if not exists public.depenses (
  id                uuid primary key default gen_random_uuid(),
  date_depense      date not null,
  montant           numeric(14, 2) not null check (montant > 0),
  devise            text not null references public.compta_devises (code),
  compte_charge     text not null references public.compta_comptes (code),
  compte_tresorerie text not null references public.compta_comptes (code),
  beneficiaire      text not null check (length(beneficiaire) between 1 and 120),
  fournisseur_id    uuid references public.fournisseurs (id),
  description       text not null default '' check (length(description) <= 300),
  reference         text not null default '' check (length(reference) <= 120),
  piece             text not null default '' check (length(piece) <= 300),
  statut            text not null default 'soumise' check (statut in ('soumise', 'approuvee', 'rejetee', 'annulee')),
  cle_idempotence   text unique,
  soumise_par       uuid,
  soumise_le        timestamptz not null default now(),
  decidee_par       uuid,
  decidee_le        timestamptz,
  motif_decision    text not null default ''
);
create index if not exists depenses_date_idx on public.depenses (date_depense desc);

-- Rien ne s'efface : on annule
create or replace function public.compta_sans_effacement()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  perform public.erreur_metier('RECORD_LOCKED', 'Un document comptable ne s''efface pas : on l''annule.');
  return null;
end;
$$;

do $declencheurs$
declare
  t text;
begin
  foreach t in array array['fournisseurs', 'factures_fournisseurs', 'factures_fournisseurs_colis',
                           'paiements_fournisseurs', 'depenses'] loop
    execute format('drop trigger if exists compta_sans_effacement on public.%I', t);
    execute format('create trigger compta_sans_effacement before delete on public.%I '
                   'for each row execute function public.compta_sans_effacement()', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from public, anon, authenticated', t);
  end loop;
end
$declencheurs$;


-- 4. Aides ------------------------------------------------------------------------------
-- Un compte de trésorerie : 11xx, actif, de la bonne devise (ou de toute devise)
create or replace function public.compta_tresorerie_valide(p_code text, p_devise text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.compta_comptes c
                  where c.code = p_code and c.actif and c.classe = 'actif' and c.code like '11%'
                    and (c.devise is null or c.devise = p_devise))
$$;

create or replace function public.compta_charge_valide(p_code text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.compta_comptes c where c.code = p_code and c.actif and c.classe = 'charge')
$$;

-- Écrit-on pour un document de cette date ? (comptabilité démarrée, document d'après)
create or replace function public.compta_ecrire_pour(p_jour date)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.compta_debut() is not null and p_jour >= public.compta_debut()
$$;

-- Défaire l'écriture d'un document : extourne si publiée, effacement si brouillon
create or replace function public.compta_defaire(p_cle text, p_motif text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  e public.compta_ecritures;
begin
  select * into e from public.compta_ecritures where cle_source = p_cle;
  if e.id is null then
    return;
  end if;
  if e.statut = 'publiee' then
    if not exists (select 1 from public.compta_ecritures where extourne_de = e.id) then
      perform public.compta_extourner_interne(e.id, left(p_motif, 300), public.compta_jour_ouvert(public.compta_aujourdhui()));
    end if;
  else
    perform public.auditer('compta.ecriture.suppression', 'ecriture', e.id::text, public.compta_ecriture_json(e.id), null);
    delete from public.compta_ecritures where id = e.id;
  end if;
end;
$$;

create or replace function public.compta_lire_montant(p_valeur text, p_devise text)
returns numeric
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v   numeric := public.compta_montant(p_valeur);
  dec smallint := (select decimales from public.compta_devises where code = p_devise);
begin
  if dec is null then
    perform public.erreur_metier('CURRENCY_UNKNOWN', 'Devise « ' || coalesce(p_devise, '') || ' » inconnue.');
  end if;
  if v is null or v <= 0 or v >= 1000000000000 or round(v, dec) <> v then
    perform public.erreur_metier('AMOUNT_INVALID', 'Un montant positif, au plus ' || dec || ' décimales.');
  end if;
  return v;
end;
$$;

create or replace function public.compta_lire_date(p_valeur text, p_defaut date)
returns date
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if coalesce(p_valeur, '') = '' then
    return p_defaut;
  end if;
  if p_valeur !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then
    perform public.erreur_metier('DATE_INVALID', 'Date illisible (AAAA-MM-JJ).');
  end if;
  return p_valeur::date;
exception when invalid_datetime_format or datetime_field_overflow then
  perform public.erreur_metier('DATE_INVALID', 'Date illisible (AAAA-MM-JJ).');
end;
$$;


-- 5. Fournisseurs ---------------------------------------------------------------------------
create or replace function public.creer_fournisseur(p_fournisseur jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_nom    text := trim(coalesce(p_fournisseur ->> 'nom', ''));
  v_type   text := coalesce(nullif(p_fournisseur ->> 'type', ''), 'autre');
  v_devise text := upper(coalesce(nullif(p_fournisseur ->> 'devise', ''), 'DOP'));
  v_charge text := nullif(trim(coalesce(p_fournisseur ->> 'compte_charge', '')), '');
  v_id     uuid;
begin
  perform public.exiger_permission('accounting.post');
  if length(v_nom) not between 1 and 120 then
    perform public.erreur_metier('SUPPLIER_INVALID', 'Un nom de 1 à 120 caractères.');
  end if;
  if v_type not in ('transporteur', 'autre') then
    perform public.erreur_metier('SUPPLIER_INVALID', 'Type : transporteur ou autre.');
  end if;
  if not exists (select 1 from public.compta_devises where code = v_devise) then
    perform public.erreur_metier('CURRENCY_UNKNOWN', 'Devise « ' || v_devise || ' » inconnue.');
  end if;
  v_charge := coalesce(v_charge, case when v_type = 'transporteur' then public.compta_code('cout_transporteur')
                                      else public.compta_code('charges_exploitation') end);
  if not public.compta_charge_valide(v_charge) then
    perform public.erreur_metier('ACCOUNT_INVALID', 'Le compte de charge doit être un compte de charge actif.');
  end if;
  if exists (select 1 from public.fournisseurs where lower(nom) = lower(v_nom)) then
    perform public.erreur_metier('SUPPLIER_EXISTS', 'Un fournisseur porte déjà ce nom.');
  end if;
  insert into public.fournisseurs (nom, type, identifiant_fiscal, devise, compte_charge, note, cree_par)
  values (v_nom, v_type, left(trim(coalesce(p_fournisseur ->> 'identifiant_fiscal', '')), 30), v_devise, v_charge,
          left(trim(coalesce(p_fournisseur ->> 'note', '')), 500), auth.uid())
  returning id into v_id;
  perform public.auditer('compta.fournisseur.creation', 'fournisseur', v_id::text, null,
                         (select to_jsonb(f) from public.fournisseurs f where id = v_id));
  return (select to_jsonb(f) - 'cree_par' from public.fournisseurs f where id = v_id);
end;
$$;


-- 6. Factures fournisseurs ----------------------------------------------------------------
create or replace function public.compta_ecrire_facture_fournisseur(p_facture uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  f public.factures_fournisseurs;
  s public.fournisseurs;
begin
  select * into f from public.factures_fournisseurs where id = p_facture;
  select * into s from public.fournisseurs where id = f.fournisseur_id;
  if f.id is null or not public.compta_ecrire_pour(f.date_facture) then
    return;
  end if;
  perform public.compta_ecrire_auto(jsonb_build_object(
    'date', public.compta_jour_ouvert(f.date_facture),
    'libelle', left('Facture ' || f.numero || ' — ' || s.nom, 300),
    'source_type', 'facture_fournisseur', 'source_id', f.id::text,
    'lignes', jsonb_build_array(
      jsonb_build_object('compte', public.compta_code('charges_a_decaisser'), 'debit', f.montant::text, 'devise', f.devise),
      jsonb_build_object('compte', public.compta_code('fournisseurs'), 'credit', f.montant::text, 'devise', f.devise,
                         'libelle', s.nom))),
    'facture_fournisseur:' || f.id);
end;
$$;

-- Enregistrer une facture reçue d'un fournisseur (accounting.post). p_facture :
-- fournisseur (id), numero, date (AAAA-MM-JJ), echeance, devise, montant, compte_charge,
-- description, piece, colis [{colis_id, montant}] (transporteur).
create or replace function public.enregistrer_facture_fournisseur(p_facture jsonb, p_cle text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  s        public.fournisseurs;
  v_id     uuid;
  v_numero text := trim(coalesce(p_facture ->> 'numero', ''));
  v_devise text;
  v_montant numeric;
  v_date   date;
  v_ech    date;
  v_charge text;
  v_somme  numeric := 0;
  x        jsonb;
  v_colis  uuid;
  v_mt     numeric;
begin
  perform public.exiger_permission('accounting.post');
  if p_cle is not null then
    select id into v_id from public.factures_fournisseurs where cle_idempotence = p_cle;
    if v_id is not null then
      return (select to_jsonb(f) || jsonb_build_object('deja', true) from public.factures_fournisseurs f where id = v_id);
    end if;
  end if;
  begin
    select * into s from public.fournisseurs where id = (p_facture ->> 'fournisseur')::uuid;
  exception when others then
    s := null;
  end;
  if s.id is null or not s.actif then
    perform public.erreur_metier('SUPPLIER_NOT_FOUND', 'Fournisseur inconnu ou désactivé.');
  end if;
  if length(v_numero) not between 1 and 60 then
    perform public.erreur_metier('SUPPLIER_INVOICE_INVALID', 'Le numéro de la facture du fournisseur (1 à 60 caractères).');
  end if;
  if exists (select 1 from public.factures_fournisseurs where fournisseur_id = s.id and numero = v_numero) then
    perform public.erreur_metier('SUPPLIER_INVOICE_DUPLICATE',
      'La facture ' || v_numero || ' de ce fournisseur est déjà enregistrée.');
  end if;
  v_devise := upper(coalesce(nullif(p_facture ->> 'devise', ''), s.devise));
  v_montant := public.compta_lire_montant(p_facture ->> 'montant', v_devise);
  v_date := public.compta_lire_date(p_facture ->> 'date', public.compta_aujourdhui());
  v_ech := public.compta_lire_date(p_facture ->> 'echeance', null);
  if v_date > public.compta_aujourdhui() or (v_ech is not null and v_ech < v_date) then
    perform public.erreur_metier('DATE_INVALID', 'Date de facture à venir, ou échéance avant la facture.');
  end if;
  v_charge := coalesce(nullif(trim(coalesce(p_facture ->> 'compte_charge', '')), ''), s.compte_charge);
  if not public.compta_charge_valide(v_charge) then
    perform public.erreur_metier('ACCOUNT_INVALID', 'Le compte de charge doit être un compte de charge actif.');
  end if;
  insert into public.factures_fournisseurs (fournisseur_id, numero, date_facture, echeance, devise, montant, compte_charge,
                                            description, piece, cle_idempotence, cree_par)
  values (s.id, v_numero, v_date, v_ech, v_devise, v_montant, v_charge,
          left(trim(coalesce(p_facture ->> 'description', '')), 300), left(trim(coalesce(p_facture ->> 'piece', '')), 300),
          p_cle, auth.uid())
  returning id into v_id;
  -- Les colis d'une facture du transporteur
  if jsonb_typeof(p_facture -> 'colis') = 'array' and jsonb_array_length(p_facture -> 'colis') > 0 then
    for x in select value from jsonb_array_elements(p_facture -> 'colis') loop
      begin
        v_colis := (x ->> 'colis_id')::uuid;
      exception when others then
        v_colis := null;
      end;
      if v_colis is null or not exists (select 1 from public.colis where id = v_colis) then
        perform public.erreur_metier('SHIPMENT_NOT_FOUND', 'Un colis de la facture est introuvable.');
      end if;
      if exists (select 1 from public.factures_fournisseurs_colis l
                   join public.factures_fournisseurs ff on ff.id = l.facture_fournisseur_id
                  where l.colis_id = v_colis and ff.fournisseur_id = s.id and ff.statut <> 'annulee' and ff.id <> v_id) then
        perform public.erreur_metier('PARCEL_ALREADY_BILLED',
          'Le colis ' || (select numero from public.colis where id = v_colis) || ' est déjà sur une facture de ce fournisseur.');
      end if;
      v_mt := case when x ? 'montant' then public.compta_montant(x ->> 'montant') end;
      if v_mt is null or v_mt < 0 or round(v_mt, 2) <> v_mt then
        perform public.erreur_metier('AMOUNT_INVALID', 'Le montant de chaque colis, positif, au centime.');
      end if;
      insert into public.factures_fournisseurs_colis (facture_fournisseur_id, colis_id, montant)
      values (v_id, v_colis, v_mt);
      v_somme := v_somme + v_mt;
    end loop;
    if v_somme <> v_montant then
      perform public.erreur_metier('BILL_TOTAL_MISMATCH',
        'La somme des colis (' || v_somme || ') n''égale pas le montant de la facture (' || v_montant || ').');
    end if;
  end if;
  perform public.auditer('compta.facture_fournisseur.creation', 'facture_fournisseur', v_id::text, null,
                         (select to_jsonb(f) from public.factures_fournisseurs f where id = v_id));
  perform public.compta_ecrire_facture_fournisseur(v_id);
  return (select to_jsonb(f) || jsonb_build_object('deja', false) from public.factures_fournisseurs f where id = v_id);
end;
$$;

create or replace function public.annuler_facture_fournisseur(p_facture uuid, p_motif text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  f public.factures_fournisseurs;
begin
  perform public.exiger_permission('accounting.post');
  if length(trim(coalesce(p_motif, ''))) < 5 then
    perform public.erreur_metier('REASON_REQUIRED', 'Un motif d''au moins 5 caractères.');
  end if;
  select * into f from public.factures_fournisseurs where id = p_facture for update;
  if f.id is null then
    perform public.erreur_metier('SUPPLIER_INVOICE_NOT_FOUND', 'Facture fournisseur introuvable.');
  end if;
  if f.statut = 'annulee' then
    return to_jsonb(f);
  end if;
  if f.paye > 0 then
    perform public.erreur_metier('SUPPLIER_INVOICE_PAID', 'Cette facture a reçu des paiements : annulez-les d''abord.');
  end if;
  perform set_config('goship.motif', left(trim(p_motif), 300), true);
  update public.factures_fournisseurs
     set statut = 'annulee', annulee_le = now(), annulee_par = auth.uid(), motif_annulation = left(trim(p_motif), 300)
   where id = f.id;
  perform public.compta_defaire('facture_fournisseur:' || f.id, 'Facture fournisseur annulée : ' || trim(p_motif));
  perform public.auditer('compta.facture_fournisseur.annulation', 'facture_fournisseur', f.id::text, to_jsonb(f),
                         (select to_jsonb(x) from public.factures_fournisseurs x where id = f.id));
  return (select to_jsonb(x) from public.factures_fournisseurs x where id = f.id);
end;
$$;


-- 7. Paiements fournisseurs ----------------------------------------------------------------
create or replace function public.compta_ecrire_paiement_fournisseur(p_paiement uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  p public.paiements_fournisseurs;
  f public.factures_fournisseurs;
  s public.fournisseurs;
begin
  select * into p from public.paiements_fournisseurs where id = p_paiement;
  select * into f from public.factures_fournisseurs where id = p.facture_fournisseur_id;
  select * into s from public.fournisseurs where id = f.fournisseur_id;
  if p.id is null or p.annule_le is not null or not public.compta_ecrire_pour(p.paye_le) then
    return;
  end if;
  -- La dette d'une facture d'avant le démarrage n'est pas en comptabilité : son paiement
  -- n'en solde que la charge (débit charge / crédit trésorerie)
  if public.compta_ecrire_pour(f.date_facture) then
    perform public.compta_ecrire_auto(jsonb_build_object(
      'date', public.compta_jour_ouvert(p.paye_le),
      'libelle', left('Paiement de la facture ' || f.numero || ' — ' || s.nom, 300),
      'source_type', 'paiement_fournisseur', 'source_id', p.id::text,
      'lignes', jsonb_build_array(
        jsonb_build_object('compte', public.compta_code('fournisseurs'), 'debit', p.montant::text, 'devise', p.devise, 'libelle', s.nom),
        jsonb_build_object('compte', p.compte_tresorerie, 'credit', p.montant::text, 'devise', p.devise,
                           'libelle', case when p.reference <> '' then 'Réf. ' || p.reference else '' end),
        jsonb_build_object('compte', f.compte_charge, 'debit', p.montant::text, 'devise', p.devise, 'libelle', s.nom),
        jsonb_build_object('compte', public.compta_code('charges_a_decaisser'), 'credit', p.montant::text, 'devise', p.devise))),
      'paiement_fournisseur:' || p.id);
  else
    perform public.compta_ecrire_auto(jsonb_build_object(
      'date', public.compta_jour_ouvert(p.paye_le),
      'libelle', left('Paiement de la facture ' || f.numero || ' — ' || s.nom || ' (d''avant le démarrage)', 300),
      'source_type', 'paiement_fournisseur', 'source_id', p.id::text,
      'lignes', jsonb_build_array(
        jsonb_build_object('compte', f.compte_charge, 'debit', p.montant::text, 'devise', p.devise, 'libelle', s.nom),
        jsonb_build_object('compte', p.compte_tresorerie, 'credit', p.montant::text, 'devise', p.devise))),
      'paiement_fournisseur:' || p.id);
  end if;
end;
$$;

-- Payer un fournisseur (accounting.post) : p_paiement {montant, compte_tresorerie (11xx),
-- paye_le, reference}. Jamais plus que le reste dû.
create or replace function public.payer_facture_fournisseur(p_facture uuid, p_paiement jsonb, p_cle text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  f       public.factures_fournisseurs;
  v_id    uuid;
  v_mt    numeric;
  v_date  date;
  v_tres  text := trim(coalesce(p_paiement ->> 'compte_tresorerie', ''));
begin
  perform public.exiger_permission('accounting.post');
  if p_cle is not null then
    select id into v_id from public.paiements_fournisseurs where cle_idempotence = p_cle;
    if v_id is not null then
      return (select to_jsonb(p) || jsonb_build_object('deja', true) from public.paiements_fournisseurs p where id = v_id);
    end if;
  end if;
  select * into f from public.factures_fournisseurs where id = p_facture for update;
  if f.id is null then
    perform public.erreur_metier('SUPPLIER_INVOICE_NOT_FOUND', 'Facture fournisseur introuvable.');
  end if;
  if f.statut <> 'a_payer' then
    perform public.erreur_metier('SUPPLIER_INVOICE_CLOSED', 'Cette facture est déjà payée ou annulée.');
  end if;
  v_mt := public.compta_lire_montant(p_paiement ->> 'montant', f.devise);
  if v_mt > f.montant - f.paye then
    perform public.erreur_metier('SUPPLIER_OVERPAYMENT',
      'Le reste dû est de ' || (f.montant - f.paye) || ' ' || f.devise || ' : pas de trop-payé.');
  end if;
  v_date := public.compta_lire_date(p_paiement ->> 'paye_le', public.compta_aujourdhui());
  if v_date > public.compta_aujourdhui() then
    perform public.erreur_metier('DATE_INVALID', 'Un paiement ne se date pas dans le futur.');
  end if;
  if not public.compta_tresorerie_valide(v_tres, f.devise) then
    perform public.erreur_metier('ACCOUNT_INVALID', 'Un compte de trésorerie (11xx) actif, en ' || f.devise || ' ou toute devise.');
  end if;
  insert into public.paiements_fournisseurs (facture_fournisseur_id, montant, devise, compte_tresorerie, paye_le, reference,
                                             cle_idempotence, cree_par)
  values (f.id, v_mt, f.devise, v_tres, v_date, left(trim(coalesce(p_paiement ->> 'reference', '')), 120), p_cle, auth.uid())
  returning id into v_id;
  update public.factures_fournisseurs
     set paye = paye + v_mt, statut = case when paye + v_mt >= montant then 'payee' else 'a_payer' end
   where id = f.id;
  perform public.auditer('compta.paiement_fournisseur.creation', 'paiement_fournisseur', v_id::text, null,
                         (select to_jsonb(p) from public.paiements_fournisseurs p where id = v_id));
  perform public.compta_ecrire_paiement_fournisseur(v_id);
  return (select to_jsonb(p) || jsonb_build_object('deja', false) from public.paiements_fournisseurs p where id = v_id);
end;
$$;

create or replace function public.annuler_paiement_fournisseur(p_paiement uuid, p_motif text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  p public.paiements_fournisseurs;
begin
  perform public.exiger_permission('accounting.post');
  if length(trim(coalesce(p_motif, ''))) < 5 then
    perform public.erreur_metier('REASON_REQUIRED', 'Un motif d''au moins 5 caractères.');
  end if;
  select * into p from public.paiements_fournisseurs where id = p_paiement for update;
  if p.id is null then
    perform public.erreur_metier('PAYMENT_NOT_FOUND', 'Paiement introuvable.');
  end if;
  if p.annule_le is not null then
    return to_jsonb(p);
  end if;
  perform set_config('goship.motif', left(trim(p_motif), 300), true);
  update public.paiements_fournisseurs
     set annule_le = now(), annule_par = auth.uid(), motif_annulation = left(trim(p_motif), 300)
   where id = p.id;
  update public.factures_fournisseurs
     set paye = paye - p.montant, statut = 'a_payer'
   where id = p.facture_fournisseur_id;
  perform public.compta_defaire('paiement_fournisseur:' || p.id, 'Paiement fournisseur annulé : ' || trim(p_motif));
  perform public.auditer('compta.paiement_fournisseur.annulation', 'paiement_fournisseur', p.id::text, to_jsonb(p),
                         (select to_jsonb(x) from public.paiements_fournisseurs x where id = p.id));
  return (select to_jsonb(x) from public.paiements_fournisseurs x where id = p.id);
end;
$$;


-- 8. Dépenses --------------------------------------------------------------------------------
create or replace function public.compta_ecrire_depense(p_depense uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  d public.depenses;
begin
  select * into d from public.depenses where id = p_depense;
  if d.id is null or d.statut <> 'approuvee' or not public.compta_ecrire_pour(d.date_depense) then
    return;
  end if;
  perform public.compta_ecrire_auto(jsonb_build_object(
    'date', public.compta_jour_ouvert(d.date_depense),
    'libelle', left('Dépense — ' || d.beneficiaire || case when d.description <> '' then ' · ' || d.description else '' end, 300),
    'source_type', 'depense', 'source_id', d.id::text,
    'lignes', jsonb_build_array(
      jsonb_build_object('compte', d.compte_charge, 'debit', d.montant::text, 'devise', d.devise, 'libelle', d.beneficiaire),
      jsonb_build_object('compte', d.compte_tresorerie, 'credit', d.montant::text, 'devise', d.devise,
                         'libelle', case when d.reference <> '' then 'Réf. ' || d.reference else '' end))),
    'depense:' || d.id);
end;
$$;

-- Soumettre une dépense déjà payée (expenses.create) : date, montant, devise,
-- compte_charge, compte_tresorerie (11xx), beneficiaire, fournisseur, description,
-- reference, piece.
create or replace function public.soumettre_depense(p_depense jsonb, p_cle text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id     uuid;
  v_devise text := upper(coalesce(nullif(p_depense ->> 'devise', ''), 'DOP'));
  v_mt     numeric;
  v_date   date;
  v_charge text := trim(coalesce(p_depense ->> 'compte_charge', ''));
  v_tres   text := trim(coalesce(p_depense ->> 'compte_tresorerie', ''));
  v_benef  text := trim(coalesce(p_depense ->> 'beneficiaire', ''));
  v_ref    text := left(trim(coalesce(p_depense ->> 'reference', '')), 120);
  v_four   uuid;
begin
  perform public.exiger_permission('expenses.create');
  if p_cle is not null then
    select id into v_id from public.depenses where cle_idempotence = p_cle;
    if v_id is not null then
      return (select to_jsonb(d) || jsonb_build_object('deja', true) from public.depenses d where id = v_id);
    end if;
  end if;
  v_mt := public.compta_lire_montant(p_depense ->> 'montant', v_devise);
  v_date := public.compta_lire_date(p_depense ->> 'date', public.compta_aujourdhui());
  if v_date > public.compta_aujourdhui() then
    perform public.erreur_metier('DATE_INVALID', 'Une dépense ne se date pas dans le futur.');
  end if;
  if length(v_benef) not between 1 and 120 then
    perform public.erreur_metier('EXPENSE_INVALID', 'Le bénéficiaire (1 à 120 caractères).');
  end if;
  if not public.compta_charge_valide(v_charge) then
    perform public.erreur_metier('ACCOUNT_INVALID', 'La catégorie doit être un compte de charge actif.');
  end if;
  if not public.compta_tresorerie_valide(v_tres, v_devise) then
    perform public.erreur_metier('ACCOUNT_INVALID', 'Payée depuis : un compte de trésorerie (11xx) actif, en ' || v_devise || ' ou toute devise.');
  end if;
  if nullif(p_depense ->> 'fournisseur', '') is not null then
    begin
      v_four := (p_depense ->> 'fournisseur')::uuid;
    exception when others then
      v_four := null;
    end;
    if v_four is null or not exists (select 1 from public.fournisseurs where id = v_four) then
      perform public.erreur_metier('SUPPLIER_NOT_FOUND', 'Fournisseur inconnu.');
    end if;
  end if;
  -- La même dépense deux fois (même bénéficiaire, référence, montant, date, devise) : refusée
  if v_ref <> '' and exists (select 1 from public.depenses d
                               where lower(d.beneficiaire) = lower(v_benef) and lower(d.reference) = lower(v_ref)
                                 and d.montant = v_mt and d.date_depense = v_date and d.devise = v_devise
                                 and d.statut not in ('rejetee', 'annulee')) then
    perform public.erreur_metier('EXPENSE_DUPLICATE', 'Cette dépense est déjà enregistrée (même bénéficiaire, référence, montant et date).');
  end if;
  insert into public.depenses (date_depense, montant, devise, compte_charge, compte_tresorerie, beneficiaire, fournisseur_id,
                               description, reference, piece, cle_idempotence, soumise_par)
  values (v_date, v_mt, v_devise, v_charge, v_tres, v_benef, v_four,
          left(trim(coalesce(p_depense ->> 'description', '')), 300), v_ref,
          left(trim(coalesce(p_depense ->> 'piece', '')), 300), p_cle, auth.uid())
  returning id into v_id;
  perform public.auditer('compta.depense.soumission', 'depense', v_id::text, null,
                         (select to_jsonb(d) from public.depenses d where id = v_id));
  return (select to_jsonb(d) || jsonb_build_object('deja', false) from public.depenses d where id = v_id);
end;
$$;

-- Approuver (écriture) ou rejeter (motif obligatoire) une dépense soumise (expenses.approve)
create or replace function public.decider_depense(p_depense uuid, p_approuver boolean, p_motif text default '')
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  d public.depenses;
begin
  perform public.exiger_permission('expenses.approve');
  select * into d from public.depenses where id = p_depense for update;
  if d.id is null then
    perform public.erreur_metier('EXPENSE_NOT_FOUND', 'Dépense introuvable.');
  end if;
  if d.statut <> 'soumise' then
    perform public.erreur_metier('EXPENSE_DECIDED', 'Cette dépense a déjà été traitée.');
  end if;
  if not coalesce(p_approuver, false) and length(trim(coalesce(p_motif, ''))) < 5 then
    perform public.erreur_metier('REASON_REQUIRED', 'Un rejet demande un motif d''au moins 5 caractères.');
  end if;
  perform set_config('goship.motif', left(trim(coalesce(p_motif, '')), 300), true);
  update public.depenses
     set statut = case when p_approuver then 'approuvee' else 'rejetee' end,
         decidee_par = auth.uid(), decidee_le = now(), motif_decision = left(trim(coalesce(p_motif, '')), 300)
   where id = d.id;
  if p_approuver then
    perform public.compta_ecrire_depense(d.id);
  end if;
  perform public.auditer(case when p_approuver then 'compta.depense.approbation' else 'compta.depense.rejet' end,
                         'depense', d.id::text, to_jsonb(d), (select to_jsonb(x) from public.depenses x where id = d.id));
  return (select to_jsonb(x) from public.depenses x where id = d.id);
end;
$$;

create or replace function public.annuler_depense(p_depense uuid, p_motif text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  d public.depenses;
begin
  perform public.exiger_permission('expenses.approve');
  if length(trim(coalesce(p_motif, ''))) < 5 then
    perform public.erreur_metier('REASON_REQUIRED', 'Un motif d''au moins 5 caractères.');
  end if;
  select * into d from public.depenses where id = p_depense for update;
  if d.id is null then
    perform public.erreur_metier('EXPENSE_NOT_FOUND', 'Dépense introuvable.');
  end if;
  if d.statut in ('rejetee', 'annulee') then
    return to_jsonb(d);
  end if;
  perform set_config('goship.motif', left(trim(p_motif), 300), true);
  update public.depenses set statut = 'annulee', decidee_par = auth.uid(), decidee_le = now(),
                             motif_decision = left(trim(p_motif), 300)
   where id = d.id;
  perform public.compta_defaire('depense:' || d.id, 'Dépense annulée : ' || trim(p_motif));
  perform public.auditer('compta.depense.annulation', 'depense', d.id::text, to_jsonb(d),
                         (select to_jsonb(x) from public.depenses x where id = d.id));
  return (select to_jsonb(x) from public.depenses x where id = d.id);
end;
$$;


-- 9. Rattraper (redéfinie : clients, puis fournisseurs et dépenses) ------------------------
create or replace function public.compta_rattraper_interne()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_debut     date := public.compta_debut();
  v_id        uuid;
  v_avant     integer := (select count(*) from public.compta_ecritures where origine = 'automatique');
begin
  if v_debut is null then
    perform public.erreur_metier('ACCOUNTING_NOT_STARTED', 'La comptabilité n''est pas encore démarrée.');
  end if;
  -- Les clients (supabase-compta-clients.sql)
  for v_id in select f.id from public.factures f
               where (f.cree_le at time zone 'America/Santo_Domingo')::date >= v_debut
                  or (f.statut <> 'annulee' and f.montant_usd > f.montant_paye_usd)
                  or exists (select 1 from public.compta_ecritures e where e.source_type = 'facture' and e.source_id = f.id::text)
               order by f.cree_le loop
    perform public.compta_synchroniser_facture(v_id);
  end loop;
  for v_id in select p.id from public.paiements p join public.factures f on f.id = p.facture_id
               where public.compta_paiement_compte(p, f)
               order by p.paye_le, p.cree_le loop
    perform public.compta_comptabiliser_paiement(v_id);
  end loop;
  -- Les fournisseurs et les dépenses (ce fichier) : chaque document a sa clé
  for v_id in select id from public.factures_fournisseurs
               where statut <> 'annulee' and date_facture >= v_debut order by date_facture, cree_le loop
    perform public.compta_ecrire_facture_fournisseur(v_id);
  end loop;
  for v_id in select id from public.paiements_fournisseurs
               where annule_le is null and paye_le >= v_debut order by paye_le, cree_le loop
    perform public.compta_ecrire_paiement_fournisseur(v_id);
  end loop;
  for v_id in select id from public.depenses
               where statut = 'approuvee' and date_depense >= v_debut order by date_depense, soumise_le loop
    perform public.compta_ecrire_depense(v_id);
  end loop;
  return jsonb_build_object('ecritures_creees',
                            (select count(*) from public.compta_ecritures where origine = 'automatique') - v_avant)
         || public.compta_publier_en_attente_interne();
end;
$$;


-- 10. Lectures ---------------------------------------------------------------------------------
-- Les fournisseurs et ce qu'on leur doit (par devise)
create or replace function public.fournisseurs_liste()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.exiger_permission('accounting.view');
  return coalesce((select jsonb_agg(jsonb_build_object(
      'id', s.id, 'nom', s.nom, 'type', s.type, 'identifiant_fiscal', s.identifiant_fiscal, 'devise', s.devise,
      'compte_charge', s.compte_charge, 'actif', s.actif,
      'factures_a_payer', (select count(*) from public.factures_fournisseurs f where f.fournisseur_id = s.id and f.statut = 'a_payer'),
      'reste_du', coalesce((select jsonb_object_agg(x.devise, x.reste) from (
                    select f.devise, sum(f.montant - f.paye) as reste from public.factures_fournisseurs f
                     where f.fournisseur_id = s.id and f.statut = 'a_payer' group by f.devise) x), '{}'::jsonb))
    order by s.nom) from public.fournisseurs s), '[]'::jsonb);
end;
$$;

-- Les factures fournisseurs (filtres : fournisseur, statut, du, au), 50 par page
create or replace function public.factures_fournisseurs_liste(p_filtres jsonb default '{}', p_page integer default 1)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  f      jsonb := coalesce(p_filtres, '{}');
  v_page integer := greatest(coalesce(p_page, 1), 1);
begin
  perform public.exiger_permission('accounting.view');
  return (
    with choisies as (
      select x.* from public.factures_fournisseurs x
       where (nullif(f ->> 'fournisseur', '') is null or x.fournisseur_id::text = f ->> 'fournisseur')
         and (nullif(f ->> 'statut', '') is null or x.statut = f ->> 'statut')
         and (nullif(f ->> 'du', '') is null or x.date_facture >= public.compta_lire_date(f ->> 'du', null))
         and (nullif(f ->> 'au', '') is null or x.date_facture <= public.compta_lire_date(f ->> 'au', null)))
    select jsonb_build_object('total', (select count(*) from choisies), 'page', v_page, 'par_page', 50,
      'factures', coalesce((select jsonb_agg(jsonb_build_object(
          'id', c.id, 'fournisseur', s.nom, 'fournisseur_id', s.id, 'numero', c.numero, 'date', c.date_facture,
          'echeance', c.echeance, 'devise', c.devise, 'montant', c.montant, 'paye', c.paye, 'reste', c.montant - c.paye,
          'statut', c.statut, 'compte_charge', c.compte_charge, 'piece', c.piece,
          'colis', (select count(*) from public.factures_fournisseurs_colis l where l.facture_fournisseur_id = c.id),
          'comptabilisee', exists (select 1 from public.compta_ecritures e where e.cle_source = 'facture_fournisseur:' || c.id))
        order by c.date_facture desc, c.cree_le desc)
        from (select * from choisies order by date_facture desc, cree_le desc limit 50 offset (v_page - 1) * 50) c
        join public.fournisseurs s on s.id = c.fournisseur_id), '[]'::jsonb)));
end;
$$;

-- Les dettes fournisseurs par ancienneté (jours depuis la facture), par devise
create or replace function public.compta_dettes_agees()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.exiger_permission('accounting.view');
  return jsonb_build_object('au', public.compta_aujourdhui(),
    -- Le total dû, par devise (les devises ne s'additionnent jamais entre elles)
    'totaux', coalesce((select jsonb_object_agg(x.devise, x.total) from (
                 select f.devise, sum(f.montant - f.paye) as total from public.factures_fournisseurs f
                  where f.statut = 'a_payer' group by f.devise) x), '{}'::jsonb),
    'lignes', coalesce((
    select jsonb_agg(jsonb_build_object('fournisseur', s.nom, 'devise', x.devise,
             'j0_30', x.j0_30, 'j31_60', x.j31_60, 'j61_90', x.j61_90, 'j90_plus', x.j90_plus, 'total', x.total)
           order by s.nom, x.devise)
      from (select f.fournisseur_id, f.devise,
                   coalesce(sum(f.montant - f.paye) filter (where public.compta_aujourdhui() - f.date_facture <= 30), 0) as j0_30,
                   coalesce(sum(f.montant - f.paye) filter (where public.compta_aujourdhui() - f.date_facture between 31 and 60), 0) as j31_60,
                   coalesce(sum(f.montant - f.paye) filter (where public.compta_aujourdhui() - f.date_facture between 61 and 90), 0) as j61_90,
                   coalesce(sum(f.montant - f.paye) filter (where public.compta_aujourdhui() - f.date_facture > 90), 0) as j90_plus,
                   sum(f.montant - f.paye) as total
              from public.factures_fournisseurs f where f.statut = 'a_payer'
             group by f.fournisseur_id, f.devise) x
      join public.fournisseurs s on s.id = x.fournisseur_id), '[]'::jsonb));
end;
$$;

-- Les dépenses (filtres : statut, du, au, compte_charge), 50 par page. expenses.create
-- (qui les saisit) ou accounting.view.
create or replace function public.depenses_liste(p_filtres jsonb default '{}', p_page integer default 1)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  f      jsonb := coalesce(p_filtres, '{}');
  v_page integer := greatest(coalesce(p_page, 1), 1);
begin
  if not (public.peut('accounting.view') or public.peut('expenses.create')) then
    perform public.exiger_permission('accounting.view');
  end if;
  return (
    with choisies as (
      select d.* from public.depenses d
       where (nullif(f ->> 'statut', '') is null or d.statut = f ->> 'statut')
         and (nullif(f ->> 'compte_charge', '') is null or d.compte_charge = f ->> 'compte_charge')
         and (nullif(f ->> 'du', '') is null or d.date_depense >= public.compta_lire_date(f ->> 'du', null))
         and (nullif(f ->> 'au', '') is null or d.date_depense <= public.compta_lire_date(f ->> 'au', null)))
    select jsonb_build_object('total', (select count(*) from choisies), 'page', v_page, 'par_page', 50,
      'par_categorie', coalesce((select jsonb_agg(jsonb_build_object('compte', y.compte_charge, 'nom', k.nom,
                                    'devise', y.devise, 'montant', y.montant) order by y.compte_charge, y.devise)
                                  from (select compte_charge, devise, sum(montant) as montant from choisies
                                         where statut = 'approuvee' group by compte_charge, devise) y
                                  join public.compta_comptes k on k.code = y.compte_charge), '[]'::jsonb),
      'depenses', coalesce((select jsonb_agg(to_jsonb(d) - 'cle_idempotence' order by d.date_depense desc, d.soumise_le desc)
        from (select * from choisies order by date_depense desc, soumise_le desc limit 50 offset (v_page - 1) * 50) d), '[]'::jsonb)));
end;
$$;

-- La trésorerie : chaque compte 11xx, son solde PUBLIÉ par devise d'origine et en DOP,
-- et ce qui attend encore en brouillon. Une créance n'est jamais de la trésorerie.
create or replace function public.compta_tresorerie()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.exiger_permission('accounting.view');
  return jsonb_build_object('au', public.compta_aujourdhui(), 'devise_comptable', public.compta_devise_fonctionnelle(),
    -- Le total disponible en DOP (publié) : la caisse, les banques, les portefeuilles. Les
    -- créances des clients n'en font jamais partie.
    'total_dop', coalesce((select sum(l.debit_dop - l.credit_dop) from public.compta_lignes l
                             join public.compta_ecritures e on e.id = l.ecriture_id
                             join public.compta_comptes c on c.id = l.compte_id
                            where c.classe = 'actif' and c.code like '11%' and e.statut = 'publiee'), 0),
    'comptes', coalesce((select jsonb_agg(jsonb_build_object(
        'code', c.code, 'nom', c.nom, 'devise', c.devise, 'actif', c.actif,
        'soldes', coalesce((select jsonb_object_agg(x.devise, x.solde) from (
                     select l.devise, sum(l.debit - l.credit) as solde from public.compta_lignes l
                       join public.compta_ecritures e on e.id = l.ecriture_id
                      where l.compte_id = c.id and e.statut = 'publiee' group by l.devise) x), '{}'::jsonb),
        'solde_dop', coalesce((select sum(l.debit_dop - l.credit_dop) from public.compta_lignes l
                                 join public.compta_ecritures e on e.id = l.ecriture_id
                                where l.compte_id = c.id and e.statut = 'publiee'), 0),
        'en_attente', (select count(distinct l.ecriture_id) from public.compta_lignes l
                         join public.compta_ecritures e on e.id = l.ecriture_id
                        where l.compte_id = c.id and e.statut = 'brouillon'))
      order by c.code) from public.compta_comptes c where c.classe = 'actif' and c.code like '11%'), '[]'::jsonb));
end;
$$;

-- Le transporteur facture colis par colis : ce qu'il facture contre le coût calculé à la
-- facture du client (compta_envois). Un écart se voit ; rien n'est corrigé tout seul.
create or replace function public.compta_ecarts_transporteur(p_facture uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.exiger_permission('accounting.view');
  return coalesce((select jsonb_agg(jsonb_build_object(
      'colis_id', l.colis_id, 'numero', c.numero, 'facture', l.montant, 'devise', f.devise,
      'calcule', e.cout_transporteur, 'devise_calcul', e.devise_cout, 'statut_calcul', e.cout_statut,
      'ecart', case when e.cout_transporteur is not null and e.devise_cout = f.devise then l.montant - e.cout_transporteur end)
    order by c.numero)
    from public.factures_fournisseurs_colis l
    join public.factures_fournisseurs f on f.id = l.facture_fournisseur_id
    left join public.colis c on c.id = l.colis_id
    left join public.compta_envois e on e.colis_id = l.colis_id
   where l.facture_fournisseur_id = p_facture), '[]'::jsonb);
end;
$$;


-- 11. Droits -------------------------------------------------------------------------------
revoke execute on function public.compta_sans_effacement() from public, anon, authenticated;
revoke execute on function public.compta_tresorerie_valide(text, text) from public, anon, authenticated;
revoke execute on function public.compta_charge_valide(text) from public, anon, authenticated;
revoke execute on function public.compta_ecrire_pour(date) from public, anon, authenticated;
revoke execute on function public.compta_defaire(text, text) from public, anon, authenticated;
revoke execute on function public.compta_lire_montant(text, text) from public, anon, authenticated;
revoke execute on function public.compta_lire_date(text, date) from public, anon, authenticated;
revoke execute on function public.compta_ecrire_facture_fournisseur(uuid) from public, anon, authenticated;
revoke execute on function public.compta_ecrire_paiement_fournisseur(uuid) from public, anon, authenticated;
revoke execute on function public.compta_ecrire_depense(uuid) from public, anon, authenticated;
revoke execute on function public.compta_rattraper_interne() from public, anon, authenticated;

revoke execute on function public.creer_fournisseur(jsonb) from public, anon;
revoke execute on function public.enregistrer_facture_fournisseur(jsonb, text) from public, anon;
revoke execute on function public.annuler_facture_fournisseur(uuid, text) from public, anon;
revoke execute on function public.payer_facture_fournisseur(uuid, jsonb, text) from public, anon;
revoke execute on function public.annuler_paiement_fournisseur(uuid, text) from public, anon;
revoke execute on function public.soumettre_depense(jsonb, text) from public, anon;
revoke execute on function public.decider_depense(uuid, boolean, text) from public, anon;
revoke execute on function public.annuler_depense(uuid, text) from public, anon;
revoke execute on function public.fournisseurs_liste() from public, anon;
revoke execute on function public.factures_fournisseurs_liste(jsonb, integer) from public, anon;
revoke execute on function public.compta_dettes_agees() from public, anon;
revoke execute on function public.depenses_liste(jsonb, integer) from public, anon;
revoke execute on function public.compta_tresorerie() from public, anon;
revoke execute on function public.compta_ecarts_transporteur(uuid) from public, anon;
grant execute on function public.creer_fournisseur(jsonb) to authenticated;
grant execute on function public.enregistrer_facture_fournisseur(jsonb, text) to authenticated;
grant execute on function public.annuler_facture_fournisseur(uuid, text) to authenticated;
grant execute on function public.payer_facture_fournisseur(uuid, jsonb, text) to authenticated;
grant execute on function public.annuler_paiement_fournisseur(uuid, text) to authenticated;
grant execute on function public.soumettre_depense(jsonb, text) to authenticated;
grant execute on function public.decider_depense(uuid, boolean, text) to authenticated;
grant execute on function public.annuler_depense(uuid, text) to authenticated;
grant execute on function public.fournisseurs_liste() to authenticated;
grant execute on function public.factures_fournisseurs_liste(jsonb, integer) to authenticated;
grant execute on function public.compta_dettes_agees() to authenticated;
grant execute on function public.depenses_liste(jsonb, integer) to authenticated;
grant execute on function public.compta_tresorerie() to authenticated;
grant execute on function public.compta_ecarts_transporteur(uuid) to authenticated;


-- 12. Contrôle ---------------------------------------------------------------------------
-- tables : 5 ; compte : 1 ; ouvertes_aux_visiteurs : false ; tables_fermees : true
select (select count(*) from pg_tables where schemaname = 'public' and tablename in
         ('fournisseurs', 'factures_fournisseurs', 'factures_fournisseurs_colis', 'paiements_fournisseurs', 'depenses')) as tables,
       (select count(*) from public.compta_comptes where systeme = 'charges_a_decaisser') as compte,
       (has_function_privilege('anon', 'public.soumettre_depense(jsonb, text)', 'execute')
        or has_function_privilege('anon', 'public.payer_facture_fournisseur(uuid, jsonb, text)', 'execute')) as ouvertes_aux_visiteurs,
       not has_table_privilege('authenticated', 'public.depenses', 'select') as tables_fermees;
