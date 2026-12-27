-- =============================================================================
-- Goship Express — centre comptable, Phase 1 : la fondation (01/12/2026)
--
-- À exécuter une fois : Supabase > SQL Editor > New query > coller tout ce
-- fichier (bouton « Copy raw file » sur GitHub) > Run. Sans risque : ce fichier
-- AJOUTE des tables et des fonctions, et ajoute des permissions aux rôles
-- (permissions_du_role). Il ne touche à aucun colis, facture, paiement ni client,
-- et se relance autant de fois qu'on veut.
--
-- Ordre d'installation : le dernier de la chaîne (outils/migrations.txt), après
-- supabase-index-cles.sql.
-- supabase-compta-devises.sql redéfinit plusieurs de ses fonctions : le relancer impose de
-- relancer celui-là ensuite.
--
-- Pourquoi : cahier des charges du propriétaire (docs/accounting-center/
-- ACCOUNTING_CENTER_MASTER_PROMPTS.md, Phase 1). Une vraie comptabilité en partie
-- double, intégrée à la base de GoShip, et non un tableau de totaux.
--
-- Les règles, toutes ici (la page ne décide de rien) :
--   * La devise de la comptabilité est le peso dominicain (DOP). Une ligne garde son
--     montant et sa devise d'origine (USD, DOP, HTG) ; son équivalent en DOP est
--     calculé à la publication avec un taux VÉRIFIÉ, et ce taux est recopié sur la
--     ligne (instantané). Un taux changé plus tard ne change aucune écriture publiée.
--     Sans taux vérifié, l'écriture reste un brouillon : aucun taux n'est deviné.
--   * Sens d'un taux : « X pesos pour 1 unité de la devise » (dop_par_unite). Un taux
--     se saisit (accounting.manage), se vérifie (référence de la source obligatoire),
--     se retire s'il n'a jamais servi ; il ne se modifie ni ne s'efface.
--   * Une écriture publiée est équilibrée en DOP : total des débits = total des
--     crédits, au centime. Politique d'arrondi : chaque ligne est convertie puis
--     arrondie au centime ; si l'écriture n'est faite que d'une devise, elle doit
--     d'abord être équilibrée dans cette devise ; l'écart que laissent les arrondis
--     (au plus 1 centime par ligne en devise étrangère) va sur le compte
--     « Écarts d'arrondi ». Au-delà, l'écriture est refusée (UNBALANCED).
--   * Une écriture publiée ne se modifie ni ne s'efface, même depuis le SQL Editor
--     (déclencheurs). Une erreur se corrige par une EXTOURNE (écriture inverse,
--     même taux, motif obligatoire) puis une nouvelle écriture.
--   * Une période (un mois, jours de Santo Domingo) clôturée ne reçoit aucune
--     écriture. Clôturer et rouvrir demandent accounting.close et un motif.
--   * Une écriture née d'une opération (facture, paiement…) porte une clé de source
--     unique : la rejouer rend la même écriture, jamais une seconde.
--   * Les références vers les colis, factures, paiements et clients sont des
--     identifiants sans clé étrangère : ces tables suivent les comptes clients en
--     cascade, la comptabilité ne doit jamais disparaître avec elles.
--   * Tout est journalisé (journal_audit, actions compta.*).
--
-- Ce que ce fichier ne fait pas encore : aucune écriture automatique (Phase 2 et
-- 3), aucun tarif, aucune dépense, aucun écran (Phase 5). Le plan comptable posé
-- ici est un plan DE DÉPART, à faire valider par un comptable dominicain.
--
-- Contenu :
--    1. garde : la chaîne est-elle à jour ?
--    2. permissions des rôles (copie de supabase.sql)
--    3. devises
--    4. taux de change
--    5. plan comptable
--    6. périodes
--    7. écritures et lignes, et leur immuabilité
--    8. créer, modifier, supprimer un brouillon
--    9. publier
--   10. extourner
--   11. comptes, taux, périodes : les fonctions de gestion
--   12. lectures
--   13. droits
--   14. contrôle
-- =============================================================================


-- 1. Garde ------------------------------------------------------------------------
do $garde$
begin
  if to_regprocedure('public.modifier_prealerte(uuid, jsonb, text)') is null
     or to_regprocedure('public.auditer(text, text, text, jsonb, jsonb)') is null
     or to_regprocedure('public.session_double_auth_ok()') is null then
    raise exception 'Installez d''abord toute la chaîne (outils/migrations.txt) jusqu''à supabase-index-cles.sql.';
  end if;
end
$garde$;


-- 2. Permissions des rôles ------------------------------------------------------------
-- Les permissions comptables (accounting.*, expenses.*, bank.reconcile, tax.*) sont
-- décrites dans supabase.sql, qui fait foi. La fonction est répétée ici, mot pour
-- mot, pour qu'on n'ait à installer QUE ce fichier sur une base déjà à jour :
-- essai-compta.py vérifie que les copies sont identiques.
create or replace function public.permissions_du_role(p_role text)
returns text[]
language sql
immutable
set search_path = ''
as $$
  select case p_role
    when 'admin' then array[
      'clients.view', 'clients.create', 'clients.edit',
      'shipments.view', 'shipments.create', 'shipments.edit', 'shipments.delete',
      'shipments.scan', 'shipments.change_status', 'shipments.correct', 'shipments.view_history',
      'invoices.view', 'invoices.create', 'invoices.edit', 'invoices.cancel',
      'payments.view', 'payments.create', 'payments.cancel',
      'reports.view', 'reports.create', 'reports.edit', 'reports.delete',
      'users.view', 'roles.manage', 'settings.manage', 'audit_logs.view',
      'birthdays.view', 'birthdays.manage', 'programs.view', 'programs.manage', 'points.adjust',
      'tracking.view', 'tracking.manage',
      'accounting.view', 'accounting.post', 'accounting.manage', 'accounting.close',
      'expenses.create', 'expenses.approve', 'bank.reconcile', 'tax.view', 'tax.manage',
      'support.view', 'support.manage',
      'communications.view',
      'communications.templates.manage', 'communications.consents.view',
      'communications.queue.retry', 'communications.campaigns.view',
      'communications.campaigns.manage', 'communications.campaigns.approve',
      'communications.emergency_stop']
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
      'accounting.view', 'expenses.create',
      'support.view', 'support.manage',
      'communications.view',
      'communications.campaigns.view', 'communications.campaigns.manage']
    when 'employe' then array[
      'clients.view', 'clients.create',
      'shipments.view', 'shipments.create', 'shipments.edit',
      'shipments.scan', 'shipments.change_status', 'shipments.view_history',
      'invoices.view', 'payments.view',
      'tracking.view', 'support.view']
    when 'client' then array[
      'clients.view:own', 'clients.edit:own',
      'shipments.view:own', 'shipments.view_history:own',
      'invoices.view:own', 'payments.view:own']
    else array[]::text[]
  end
$$;

-- Le jour comptable : le calendrier de Santo Domingo, comme les rapports.
create or replace function public.compta_aujourdhui()
returns date
language sql
stable
set search_path = ''
as $$
  select (now() at time zone 'America/Santo_Domingo')::date
$$;

-- La fin d'un jour de Santo Domingo, en instant : le taux d'une écriture est celui
-- qui était en vigueur à la fin de son jour comptable.
create or replace function public.compta_fin_du_jour(p_jour date)
returns timestamptz
language sql
immutable
set search_path = ''
as $$
  select ((p_jour + 1)::timestamp at time zone 'America/Santo_Domingo') - interval '1 microsecond'
$$;


-- 3. Devises --------------------------------------------------------------------------
create table if not exists public.compta_devises (
  code          text primary key check (code ~ '^[A-Z]{3}$'),
  nom           text not null check (length(nom) between 1 and 60),
  decimales     smallint not null default 2 check (decimales between 0 and 4),
  fonctionnelle boolean not null default false
);
-- Une seule devise de la comptabilité
create unique index if not exists compta_devises_fonctionnelle_idx
  on public.compta_devises (fonctionnelle) where fonctionnelle;

insert into public.compta_devises (code, nom, decimales, fonctionnelle) values
  ('DOP', 'Peso dominicain', 2, true),
  ('USD', 'Dollar américain', 2, false),
  ('HTG', 'Gourde haïtienne', 2, false)
on conflict (code) do nothing;

create or replace function public.compta_devise_fonctionnelle()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select code from public.compta_devises where fonctionnelle
$$;


-- 4. Taux de change ---------------------------------------------------------------------
-- Un taux = combien de pesos vaut UNE unité de la devise, à partir d'un instant.
-- Source : manuel (saisi à la main), banque_centrale (BCRD), banque, fournisseur
-- (une source automatique, plus tard). Statut : a_verifier (jamais utilisé pour
-- publier), verifie, retire.
create table if not exists public.compta_taux_change (
  id             uuid primary key default gen_random_uuid(),
  devise         text not null references public.compta_devises (code),
  dop_par_unite  numeric(18, 6) not null check (dop_par_unite > 0 and dop_par_unite < 1000000),
  effectif_le    timestamptz not null,
  source         text not null check (source in ('manuel', 'banque_centrale', 'banque', 'fournisseur')),
  reference      text not null default '' check (length(reference) <= 200),
  statut         text not null default 'a_verifier' check (statut in ('a_verifier', 'verifie', 'retire')),
  cle_idempotence text unique,
  saisi_par      uuid,
  saisi_le       timestamptz not null default now(),
  verifie_par    uuid,
  verifie_le     timestamptz,
  retire_par     uuid,
  retire_le      timestamptz,
  motif_retrait  text not null default '',
  constraint compta_taux_verifie_complet check (statut <> 'verifie' or (verifie_le is not null and reference <> ''))
);
create index if not exists compta_taux_change_recherche_idx
  on public.compta_taux_change (devise, effectif_le desc) where statut = 'verifie';

-- Le taux vérifié en vigueur à un instant donné, ou rien.
create or replace function public.compta_taux_applicable(p_devise text, p_moment timestamptz)
returns public.compta_taux_change
language sql
stable
security definer
set search_path = ''
as $$
  select t.* from public.compta_taux_change t
   where t.devise = p_devise and t.statut = 'verifie' and t.effectif_le <= p_moment
   order by t.effectif_le desc, t.verifie_le desc
   limit 1
$$;

-- Un taux ne se modifie pas : seuls son passage à « verifie » et son retrait
-- (s'il n'a jamais servi) sont permis. Il ne s'efface jamais.
create or replace function public.compta_taux_regles()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    perform public.erreur_metier('RATE_LOCKED', 'Un taux de change ne s''efface pas : on le retire.');
  end if;
  if tg_op = 'INSERT' then
    if new.devise = (select code from public.compta_devises where fonctionnelle) then
      perform public.erreur_metier('RATE_INVALID', 'La devise de la comptabilité n''a pas de taux : elle vaut 1.');
    end if;
    return new;
  end if;
  if (new.devise, new.dop_par_unite, new.effectif_le, new.source, new.saisi_par, new.saisi_le,
      new.cle_idempotence)
     is distinct from
     (old.devise, old.dop_par_unite, old.effectif_le, old.source, old.saisi_par, old.saisi_le,
      old.cle_idempotence) then
    perform public.erreur_metier('RATE_LOCKED',
      'Un taux de change ne se modifie pas : retirez-le et saisissez-en un nouveau.');
  end if;
  if old.statut = 'retire'
     or (old.statut = 'verifie' and new.statut not in ('verifie', 'retire'))
     or (old.statut = 'verifie' and new.statut = 'verifie'
         and (new.reference, new.verifie_par, new.verifie_le) is distinct from
             (old.reference, old.verifie_par, old.verifie_le)) then
    perform public.erreur_metier('RATE_LOCKED', 'Ce taux de change ne peut plus changer.');
  end if;
  if new.statut = 'retire' and exists (select 1 from public.compta_lignes l where l.taux_id = old.id) then
    perform public.erreur_metier('RATE_IN_USE',
      'Ce taux a servi à publier des écritures : il reste dans l''historique.');
  end if;
  return new;
end;
$$;


-- 5. Plan comptable -----------------------------------------------------------------------
-- Classe : actif, passif, capitaux, produit, charge. Un compte « système » est
-- celui que les écritures automatiques utiliseront (clients, produit du
-- transport…) : il ne se désactive pas. Un compte peut être réservé à une devise
-- (une banque en USD) ; sinon il reçoit toute devise.
create table if not exists public.compta_comptes (
  id         uuid primary key default gen_random_uuid(),
  code       text not null unique check (code ~ '^[0-9]{3,8}$'),
  nom        text not null check (length(nom) between 1 and 120),
  classe     text not null check (classe in ('actif', 'passif', 'capitaux', 'produit', 'charge')),
  parent_id  uuid references public.compta_comptes (id),
  devise     text references public.compta_devises (code),
  systeme    text unique check (systeme ~ '^[a-z_]{2,40}$'),
  actif      boolean not null default true,
  note       text not null default '' check (length(note) <= 500),
  cree_par   uuid,
  cree_le    timestamptz not null default now()
);

-- Plan de départ. À FAIRE VALIDER PAR LE COMPTABLE : les numéros et les intitulés
-- suivent une logique simple (1 actif, 2 passif, 3 capitaux, 4 produits, 5 coûts
-- directs, 6 charges), pas un plan officiel. Relancer ce fichier n'en change aucun.
insert into public.compta_comptes (code, nom, classe, systeme) values
  ('1100', 'Caisse', 'actif', 'caisse'),
  ('1110', 'Banques', 'actif', 'banque'),
  ('1120', 'Portefeuilles électroniques (PayPal, MonCash, NatCash)', 'actif', 'portefeuilles'),
  ('1200', 'Clients — créances', 'actif', 'clients'),
  ('2100', 'Fournisseurs — transporteur', 'passif', 'fournisseurs'),
  ('2110', 'Coûts du transporteur à recevoir', 'passif', 'transporteur_a_recevoir'),
  ('2150', 'Avances et trop-perçus des clients', 'passif', 'avances_clients'),
  ('2400', 'Taxes à payer (à valider par le comptable)', 'passif', 'taxes_a_payer'),
  ('3100', 'Capital', 'capitaux', 'capital'),
  ('3200', 'Résultats reportés', 'capitaux', 'resultats_reportes'),
  ('3900', 'Soldes d''ouverture', 'capitaux', 'ouverture'),
  ('4100', 'Produits — transport de colis', 'produit', 'produit_transport'),
  ('4200', 'Produits — frais de service', 'produit', 'produit_frais_service'),
  ('4900', 'Autres produits', 'produit', 'autres_produits'),
  ('5100', 'Coût du transporteur', 'charge', 'cout_transporteur'),
  ('6100', 'Charges d''exploitation', 'charge', 'charges_exploitation'),
  ('6900', 'Pertes et gains de change', 'charge', 'ecarts_change'),
  ('6910', 'Écarts d''arrondi', 'charge', 'ecarts_arrondi')
on conflict (code) do nothing;

-- Le code et la classe d'un compte qui a déjà servi ne changent plus ; le rôle
-- système ne change jamais ; un compte ne s'efface pas (on le désactive).
create or replace function public.compta_compte_regles()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    perform public.erreur_metier('ACCOUNT_LOCKED', 'Un compte ne s''efface pas : on le désactive.');
  end if;
  if new.systeme is distinct from old.systeme then
    perform public.erreur_metier('ACCOUNT_LOCKED', 'Le rôle système d''un compte ne change pas.');
  end if;
  if (new.code, new.classe, new.devise) is distinct from (old.code, old.classe, old.devise)
     and exists (select 1 from public.compta_lignes l where l.compte_id = old.id) then
    perform public.erreur_metier('ACCOUNT_LOCKED',
      'Ce compte a déjà servi : son numéro, sa classe et sa devise ne changent plus.');
  end if;
  if old.systeme is not null and not new.actif then
    perform public.erreur_metier('ACCOUNT_SYSTEM',
      'Ce compte sert aux écritures automatiques : il ne se désactive pas.');
  end if;
  return new;
end;
$$;


-- 6. Périodes ---------------------------------------------------------------------------
-- Une ligne par mois (premier jour du mois). Un mois sans ligne est ouvert ; la
-- ligne naît à la première écriture ou à la première clôture.
create table if not exists public.compta_periodes (
  mois         date primary key check (mois = date_trunc('month', mois)::date),
  statut       text not null default 'ouverte' check (statut in ('ouverte', 'cloturee')),
  modifiee_par uuid,
  modifiee_le  timestamptz,
  motif        text not null default '' check (length(motif) <= 300)
);


-- 7. Écritures et lignes ------------------------------------------------------------------
create sequence if not exists public.compta_ecritures_numero;

create table if not exists public.compta_ecritures (
  id             uuid primary key default gen_random_uuid(),
  numero         bigint unique,                   -- donné à la publication
  date_comptable date not null check (date_comptable >= date '2000-01-01'),
  taux_au        timestamptz,                     -- instant du taux ; vide = fin du jour comptable
  libelle        text not null check (length(libelle) between 1 and 300),
  statut         text not null default 'brouillon' check (statut in ('brouillon', 'publiee')),
  origine        text not null default 'manuelle'
                 check (origine in ('manuelle', 'automatique', 'ouverture', 'extourne')),
  source_type    text check (source_type ~ '^[a-z_]{2,40}$'),
  source_id      text check (length(source_id) <= 100),
  cle_source     text unique check (length(cle_source) between 1 and 200),
  extourne_de    uuid unique references public.compta_ecritures (id),
  total_dop      numeric(18, 2),
  motif          text not null default '' check (length(motif) <= 300),
  cree_par       uuid,
  cree_le        timestamptz not null default now(),
  publiee_par    uuid,
  publiee_le     timestamptz,
  constraint compta_ecriture_publiee_complete
    check (statut = 'brouillon' or (numero is not null and publiee_le is not null and total_dop is not null)),
  constraint compta_ecriture_extourne check ((extourne_de is null) = (origine <> 'extourne'))
);
create index if not exists compta_ecritures_date_idx on public.compta_ecritures (date_comptable desc, numero desc);
create index if not exists compta_ecritures_source_idx on public.compta_ecritures (source_type, source_id);

create table if not exists public.compta_lignes (
  id            bigint generated always as identity primary key,
  ecriture_id   uuid not null references public.compta_ecritures (id) on delete cascade,
  rang          smallint not null check (rang between 1 and 500),
  compte_id     uuid not null references public.compta_comptes (id),
  libelle       text not null default '' check (length(libelle) <= 300),
  devise        text not null references public.compta_devises (code),
  debit         numeric(18, 2) not null default 0 check (debit >= 0),
  credit        numeric(18, 2) not null default 0 check (credit >= 0),
  -- L'instantané de conversion, posé à la publication
  taux_id       uuid references public.compta_taux_change (id),
  dop_par_unite numeric(18, 6),
  debit_dop     numeric(18, 2),
  credit_dop    numeric(18, 2),
  -- Références stables vers l'opérationnel, sans clé étrangère (voir l'en-tête)
  client_id     uuid,
  colis_id      uuid,
  facture_id    uuid,
  paiement_id   uuid,
  constraint compta_ligne_un_cote check ((debit > 0) <> (credit > 0)),
  unique (ecriture_id, rang)
);
create index if not exists compta_lignes_compte_idx on public.compta_lignes (compte_id);
create index if not exists compta_lignes_taux_idx on public.compta_lignes (taux_id) where taux_id is not null;
create index if not exists compta_lignes_client_idx on public.compta_lignes (client_id) where client_id is not null;
create index if not exists compta_lignes_facture_idx on public.compta_lignes (facture_id) where facture_id is not null;

-- Déclencheurs posés une fois les deux tables créées (les règles des taux et des
-- comptes lisent compta_lignes).
drop trigger if exists compta_taux_regles on public.compta_taux_change;
create trigger compta_taux_regles
  before insert or update or delete on public.compta_taux_change
  for each row execute function public.compta_taux_regles();

drop trigger if exists compta_compte_regles on public.compta_comptes;
create trigger compta_compte_regles
  before update or delete on public.compta_comptes
  for each row execute function public.compta_compte_regles();

-- Une écriture publiée ne bouge plus. Un brouillon ne devient « publiée » que par
-- compta_publier_interne, qui pose le drapeau goship.compta_publication.
create or replace function public.compta_ecriture_immuable()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'TRUNCATE' then
    perform public.erreur_metier('ENTRY_POSTED', 'Les écritures comptables ne s''effacent pas.');
  end if;
  if tg_op in ('UPDATE', 'DELETE') and old.statut = 'publiee' then
    perform public.erreur_metier('ENTRY_POSTED',
      'Une écriture publiée ne se modifie ni ne s''efface : extournez-la.');
  end if;
  if tg_op = 'INSERT' and new.statut <> 'brouillon' then
    perform public.erreur_metier('ENTRY_POSTED', 'Une écriture naît brouillon.');
  end if;
  if tg_op = 'UPDATE' and new.statut = 'publiee'
     and coalesce(current_setting('goship.compta_publication', true), '') <> 'oui' then
    perform public.erreur_metier('ENTRY_POSTED', 'Une écriture se publie par compta_publier_ecriture.');
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end;
$$;

drop trigger if exists compta_ecriture_immuable on public.compta_ecritures;
create trigger compta_ecriture_immuable
  before insert or update or delete on public.compta_ecritures
  for each row execute function public.compta_ecriture_immuable();
drop trigger if exists compta_ecriture_immuable_vider on public.compta_ecritures;
create trigger compta_ecriture_immuable_vider
  before truncate on public.compta_ecritures
  for each statement execute function public.compta_ecriture_immuable();

create or replace function public.compta_ligne_immuable()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_statut text;
begin
  if tg_op = 'TRUNCATE' then
    perform public.erreur_metier('ENTRY_POSTED', 'Les lignes comptables ne s''effacent pas.');
  end if;
  select statut into v_statut from public.compta_ecritures
   where id = case when tg_op = 'INSERT' then new.ecriture_id else old.ecriture_id end;
  if v_statut = 'publiee'
     or (tg_op = 'UPDATE' and new.ecriture_id <> old.ecriture_id) then
    perform public.erreur_metier('ENTRY_POSTED',
      'Les lignes d''une écriture publiée ne se modifient pas : extournez-la.');
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end;
$$;

drop trigger if exists compta_ligne_immuable on public.compta_lignes;
create trigger compta_ligne_immuable
  before insert or update or delete on public.compta_lignes
  for each row execute function public.compta_ligne_immuable();
drop trigger if exists compta_ligne_immuable_vider on public.compta_lignes;
create trigger compta_ligne_immuable_vider
  before truncate on public.compta_lignes
  for each statement execute function public.compta_ligne_immuable();

-- Tables fermées : on n'y entre que par les fonctions ci-dessous
alter table public.compta_devises enable row level security;
alter table public.compta_taux_change enable row level security;
alter table public.compta_comptes enable row level security;
alter table public.compta_periodes enable row level security;
alter table public.compta_ecritures enable row level security;
alter table public.compta_lignes enable row level security;
revoke all on public.compta_devises, public.compta_taux_change, public.compta_comptes,
              public.compta_periodes, public.compta_ecritures, public.compta_lignes
  from public, anon, authenticated;
revoke all on sequence public.compta_ecritures_numero from public, anon, authenticated;


-- 8. Créer, modifier, supprimer un brouillon --------------------------------------------
-- Un montant lisible, ou null (jamais une erreur SQL brute)
create or replace function public.compta_montant(p_valeur text)
returns numeric
language plpgsql
immutable
set search_path = ''
as $$
begin
  return nullif(trim(coalesce(p_valeur, '')), '')::numeric;
exception when others then
  return null;
end;
$$;

-- La forme d'une écriture rendue aux pages : en-tête, lignes, extourne.
create or replace function public.compta_ecriture_json(p_ecriture uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'id', e.id, 'numero', e.numero, 'date', e.date_comptable, 'libelle', e.libelle,
    'statut', e.statut, 'origine', e.origine, 'source_type', e.source_type, 'source_id', e.source_id,
    'cle_source', e.cle_source, 'extourne_de', e.extourne_de,
    'extournee_par', (select x.id from public.compta_ecritures x where x.extourne_de = e.id),
    'total_dop', e.total_dop, 'motif', e.motif, 'devise_comptable', public.compta_devise_fonctionnelle(),
    'cree_par', e.cree_par, 'cree_le', e.cree_le, 'publiee_par', e.publiee_par, 'publiee_le', e.publiee_le,
    'lignes', coalesce((
      select jsonb_agg(jsonb_build_object(
               'rang', l.rang, 'compte', c.code, 'compte_nom', c.nom, 'libelle', l.libelle,
               'devise', l.devise, 'debit', l.debit, 'credit', l.credit,
               'taux_id', l.taux_id, 'dop_par_unite', l.dop_par_unite,
               'taux_source', t.source, 'taux_effectif_le', t.effectif_le,
               'debit_dop', l.debit_dop, 'credit_dop', l.credit_dop,
               'client_id', l.client_id, 'colis_id', l.colis_id,
               'facture_id', l.facture_id, 'paiement_id', l.paiement_id) order by l.rang)
        from public.compta_lignes l
        join public.compta_comptes c on c.id = l.compte_id
        left join public.compta_taux_change t on t.id = l.taux_id
       where l.ecriture_id = e.id), '[]'::jsonb))
  from public.compta_ecritures e where e.id = p_ecriture
$$;

-- Les lignes d'un brouillon, contrôlées puis (ré)écrites. Une ligne :
-- {compte (numéro), libelle, devise, debit, credit, taux_id, client_id, colis_id,
--  facture_id, paiement_id}. Un montant n'a jamais plus de décimales que sa devise :
-- il est refusé plutôt qu'arrondi en silence.
create or replace function public.compta_ecrire_lignes(p_ecriture uuid, p_lignes jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  l          jsonb;
  v_rang     integer;
  v_compte   public.compta_comptes;
  v_devise   text;
  v_dec      smallint;
  v_debit    numeric;
  v_credit   numeric;
  v_taux     public.compta_taux_change;
  v_ref      text;
begin
  if jsonb_typeof(p_lignes) is distinct from 'array'
     or jsonb_array_length(p_lignes) < 2 or jsonb_array_length(p_lignes) > 200 then
    perform public.erreur_metier('LINES_REQUIRED', 'Une écriture a de 2 à 200 lignes.');
  end if;
  delete from public.compta_lignes where ecriture_id = p_ecriture;
  for l, v_rang in select x.value, x.ordinality from jsonb_array_elements(p_lignes) with ordinality x loop
    if jsonb_typeof(l) is distinct from 'object' then
      perform public.erreur_metier('LINES_REQUIRED', 'Ligne ' || v_rang || ' illisible.');
    end if;
    select * into v_compte from public.compta_comptes where code = trim(coalesce(l ->> 'compte', ''));
    if v_compte.id is null then
      perform public.erreur_metier('ACCOUNT_UNKNOWN',
        'Ligne ' || v_rang || ' : compte « ' || coalesce(l ->> 'compte', '') || ' » inconnu.');
    end if;
    if not v_compte.actif then
      perform public.erreur_metier('ACCOUNT_INACTIVE',
        'Ligne ' || v_rang || ' : le compte ' || v_compte.code || ' est désactivé.');
    end if;
    v_devise := upper(coalesce(nullif(trim(l ->> 'devise'), ''), v_compte.devise,
                               public.compta_devise_fonctionnelle()));
    select decimales into v_dec from public.compta_devises where code = v_devise;
    if v_dec is null then
      perform public.erreur_metier('CURRENCY_UNKNOWN', 'Ligne ' || v_rang || ' : devise « ' || v_devise || ' » inconnue.');
    end if;
    if v_compte.devise is not null and v_compte.devise <> v_devise then
      perform public.erreur_metier('ACCOUNT_CURRENCY',
        'Ligne ' || v_rang || ' : le compte ' || v_compte.code || ' ne reçoit que des ' || v_compte.devise || '.');
    end if;
    v_debit := coalesce(public.compta_montant(l ->> 'debit'), case when l ? 'debit' and l ->> 'debit' is not null then -1 end, 0);
    v_credit := coalesce(public.compta_montant(l ->> 'credit'), case when l ? 'credit' and l ->> 'credit' is not null then -1 end, 0);
    if v_debit < 0 or v_credit < 0 or (v_debit > 0) = (v_credit > 0)
       or v_debit >= 1000000000000 or v_credit >= 1000000000000 then
      perform public.erreur_metier('AMOUNT_INVALID',
        'Ligne ' || v_rang || ' : un montant positif, au débit OU au crédit.');
    end if;
    if round(v_debit, v_dec) <> v_debit or round(v_credit, v_dec) <> v_credit then
      perform public.erreur_metier('AMOUNT_INVALID',
        'Ligne ' || v_rang || ' : au plus ' || v_dec || ' décimales en ' || v_devise || '.');
    end if;
    v_taux := null;
    if nullif(l ->> 'taux_id', '') is not null then
      begin
        select * into v_taux from public.compta_taux_change where id = (l ->> 'taux_id')::uuid;
      exception when others then
        v_taux := null;
      end;
      if v_taux.id is null or v_taux.devise <> v_devise or v_taux.statut <> 'verifie' then
        perform public.erreur_metier('RATE_INVALID',
          'Ligne ' || v_rang || ' : taux inconnu, non vérifié ou d''une autre devise.');
      end if;
    end if;
    -- Les références : des identifiants lisibles, sinon rien
    foreach v_ref in array array['client_id', 'colis_id', 'facture_id', 'paiement_id'] loop
      if nullif(l ->> v_ref, '') is not null
         and (l ->> v_ref) !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
        perform public.erreur_metier('REFERENCE_INVALID', 'Ligne ' || v_rang || ' : référence ' || v_ref || ' illisible.');
      end if;
    end loop;
    insert into public.compta_lignes (ecriture_id, rang, compte_id, libelle, devise, debit, credit, taux_id,
                                      client_id, colis_id, facture_id, paiement_id)
    values (p_ecriture, v_rang, v_compte.id, left(trim(coalesce(l ->> 'libelle', '')), 300), v_devise,
            v_debit, v_credit, v_taux.id,
            nullif(l ->> 'client_id', '')::uuid, nullif(l ->> 'colis_id', '')::uuid,
            nullif(l ->> 'facture_id', '')::uuid, nullif(l ->> 'paiement_id', '')::uuid);
  end loop;
end;
$$;

-- Le cœur, sans contrôle de permission (appelé par les fonctions ci-dessous et,
-- plus tard, par les écritures automatiques). p_cle : la clé de source ; la même
-- clé rend l'écriture déjà faite, avec « deja » : true.
create or replace function public.compta_creer_interne(p_ecriture jsonb, p_origine text, p_cle text, p_publier boolean)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id      uuid;
  v_date    date;
  v_libelle text := trim(coalesce(p_ecriture ->> 'libelle', ''));
  v_cle     text := nullif(trim(coalesce(p_cle, '')), '');
  v_taux_au timestamptz;
begin
  if jsonb_typeof(p_ecriture) is distinct from 'object' then
    perform public.erreur_metier('ENTRY_INVALID', 'Écriture illisible.');
  end if;
  if v_cle is not null then
    select id into v_id from public.compta_ecritures where cle_source = v_cle;
    if v_id is not null then
      return public.compta_ecriture_json(v_id) || jsonb_build_object('deja', true);
    end if;
  end if;
  if coalesce(p_ecriture ->> 'date', '') !~ '^([0-9]{4}-[0-9]{2}-[0-9]{2})?$' then
    perform public.erreur_metier('DATE_INVALID', 'Date illisible (AAAA-MM-JJ).');
  end if;
  begin
    v_date := coalesce(nullif(p_ecriture ->> 'date', '')::date, public.compta_aujourdhui());
    v_taux_au := nullif(p_ecriture ->> 'taux_au', '')::timestamptz;
  exception when others then
    perform public.erreur_metier('DATE_INVALID', 'Date illisible (AAAA-MM-JJ).');
  end;
  if v_date < date '2000-01-01' then
    perform public.erreur_metier('DATE_INVALID', 'Date trop ancienne.');
  end if;
  if length(v_libelle) not between 1 and 300 then
    perform public.erreur_metier('LABEL_REQUIRED', 'Un libellé de 1 à 300 caractères.');
  end if;
  insert into public.compta_ecritures (date_comptable, taux_au, libelle, origine, source_type, source_id,
                                       cle_source, cree_par)
  values (v_date, v_taux_au, v_libelle, p_origine,
          nullif(trim(coalesce(p_ecriture ->> 'source_type', '')), ''),
          nullif(left(trim(coalesce(p_ecriture ->> 'source_id', '')), 100), ''),
          v_cle, auth.uid())
  on conflict (cle_source) do nothing
  returning id into v_id;
  if v_id is null then
    -- Deux appels simultanés avec la même clé : le second rend le premier
    select id into v_id from public.compta_ecritures where cle_source = v_cle;
    return public.compta_ecriture_json(v_id) || jsonb_build_object('deja', true);
  end if;
  perform public.compta_ecrire_lignes(v_id, p_ecriture -> 'lignes');
  perform public.auditer('compta.ecriture.creation', 'ecriture', v_id::text, null,
                         public.compta_ecriture_json(v_id));
  if p_publier then
    perform public.compta_publier_interne(v_id);
  end if;
  return public.compta_ecriture_json(v_id) || jsonb_build_object('deja', false);
end;
$$;

-- Une écriture saisie à la main (accounting.post). Origine : manuelle, ou
-- ouverture (soldes d'ouverture, qui demande aussi accounting.manage).
create or replace function public.compta_creer_ecriture(p_ecriture jsonb, p_publier boolean default false,
                                                        p_cle text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_origine text := coalesce(nullif(p_ecriture ->> 'origine', ''), 'manuelle');
begin
  perform public.exiger_permission('accounting.post');
  if v_origine not in ('manuelle', 'ouverture') then
    perform public.erreur_metier('ENTRY_INVALID', 'Une écriture saisie est « manuelle » ou « ouverture ».');
  end if;
  if v_origine = 'ouverture' then
    perform public.exiger_permission('accounting.manage');
  end if;
  return public.compta_creer_interne(p_ecriture - 'origine', v_origine,
                                     case when p_cle is null then null else 'manuel:' || p_cle end, p_publier);
end;
$$;

-- Modifier un brouillon : date, libellé, lignes (remplacées toutes).
create or replace function public.compta_modifier_brouillon(p_ecriture uuid, p_champs jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v       public.compta_ecritures;
  v_avant jsonb;
  v_date  date;
begin
  perform public.exiger_permission('accounting.post');
  select * into v from public.compta_ecritures where id = p_ecriture for update;
  if v.id is null then
    perform public.erreur_metier('ENTRY_NOT_FOUND', 'Écriture introuvable.');
  end if;
  if v.statut <> 'brouillon' then
    perform public.erreur_metier('ENTRY_POSTED', 'Une écriture publiée ne se modifie pas : extournez-la.');
  end if;
  v_avant := public.compta_ecriture_json(p_ecriture);
  if coalesce(p_champs ->> 'date', '') !~ '^([0-9]{4}-[0-9]{2}-[0-9]{2})?$' then
    perform public.erreur_metier('DATE_INVALID', 'Date illisible (AAAA-MM-JJ).');
  end if;
  begin
    v_date := coalesce(nullif(p_champs ->> 'date', '')::date, v.date_comptable);
  exception when others then
    perform public.erreur_metier('DATE_INVALID', 'Date illisible (AAAA-MM-JJ).');
  end;
  if v_date < date '2000-01-01' then
    perform public.erreur_metier('DATE_INVALID', 'Date trop ancienne.');
  end if;
  if p_champs ? 'libelle' and length(trim(coalesce(p_champs ->> 'libelle', ''))) not between 1 and 300 then
    perform public.erreur_metier('LABEL_REQUIRED', 'Un libellé de 1 à 300 caractères.');
  end if;
  update public.compta_ecritures
     set date_comptable = v_date,
         libelle = case when p_champs ? 'libelle' then trim(p_champs ->> 'libelle') else libelle end
   where id = p_ecriture;
  if p_champs ? 'lignes' then
    perform public.compta_ecrire_lignes(p_ecriture, p_champs -> 'lignes');
  end if;
  perform public.auditer('compta.ecriture.modification', 'ecriture', p_ecriture::text, v_avant,
                         public.compta_ecriture_json(p_ecriture));
  return public.compta_ecriture_json(p_ecriture);
end;
$$;

-- Supprimer un brouillon (jamais une écriture publiée). Le journal en garde la copie.
create or replace function public.compta_supprimer_brouillon(p_ecriture uuid, p_motif text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v       public.compta_ecritures;
  v_copie jsonb;
begin
  perform public.exiger_permission('accounting.post');
  if length(trim(coalesce(p_motif, ''))) < 5 then
    perform public.erreur_metier('REASON_REQUIRED', 'Un motif d''au moins 5 caractères.');
  end if;
  select * into v from public.compta_ecritures where id = p_ecriture for update;
  if v.id is null then
    perform public.erreur_metier('ENTRY_NOT_FOUND', 'Écriture introuvable.');
  end if;
  if v.statut <> 'brouillon' then
    perform public.erreur_metier('ENTRY_POSTED', 'Une écriture publiée ne s''efface pas : extournez-la.');
  end if;
  v_copie := public.compta_ecriture_json(p_ecriture);
  perform set_config('goship.motif', left(trim(p_motif), 300), true);
  delete from public.compta_ecritures where id = p_ecriture;
  perform public.auditer('compta.ecriture.suppression', 'ecriture', p_ecriture::text, v_copie, null);
  return jsonb_build_object('supprimee', p_ecriture);
end;
$$;


-- 9. Publier -------------------------------------------------------------------------------
-- Contrôles, conversion en DOP avec l'instantané du taux, arrondi, équilibre,
-- numéro. Publier deux fois rend l'écriture déjà publiée.
create or replace function public.compta_publier_interne(p_ecriture uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v           public.compta_ecritures;
  l           public.compta_lignes;
  v_fonct     text := public.compta_devise_fonctionnelle();
  v_moment    timestamptz;
  v_taux      public.compta_taux_change;
  v_periode   text;
  v_devises   integer;
  v_etrangers integer;
  v_d         numeric;
  v_c         numeric;
  v_ecart     numeric;
  v_arrondi   uuid;
  v_compte    public.compta_comptes;
begin
  select * into v from public.compta_ecritures where id = p_ecriture for update;
  if v.id is null then
    perform public.erreur_metier('ENTRY_NOT_FOUND', 'Écriture introuvable.');
  end if;
  if v.statut = 'publiee' then
    return public.compta_ecriture_json(p_ecriture);
  end if;
  if v.date_comptable > public.compta_aujourdhui() then
    perform public.erreur_metier('FUTURE_DATE', 'Une écriture ne se publie pas à une date future.');
  end if;
  -- La période : ouverte, et verrouillée le temps de la publication (une clôture
  -- simultanée attend la fin de cette transaction)
  insert into public.compta_periodes (mois) values (date_trunc('month', v.date_comptable)::date)
  on conflict (mois) do nothing;
  select statut into v_periode from public.compta_periodes
   where mois = date_trunc('month', v.date_comptable)::date for share;
  if v_periode <> 'ouverte' then
    perform public.erreur_metier('PERIOD_CLOSED',
      'La période ' || to_char(v.date_comptable, 'MM/YYYY') || ' est clôturée.');
  end if;
  if (select count(*) from public.compta_lignes where ecriture_id = p_ecriture) < 2 then
    perform public.erreur_metier('LINES_REQUIRED', 'Une écriture a au moins 2 lignes.');
  end if;
  -- Les comptes, relus maintenant (un compte a pu être désactivé depuis le brouillon)
  for v_compte in select c.* from public.compta_comptes c
                   where c.id in (select compte_id from public.compta_lignes where ecriture_id = p_ecriture) loop
    if not v_compte.actif then
      perform public.erreur_metier('ACCOUNT_INACTIVE', 'Le compte ' || v_compte.code || ' est désactivé.');
    end if;
  end loop;
  -- Dans une seule devise, l'écriture s'équilibre d'abord dans cette devise
  select count(distinct devise), count(*) filter (where devise <> v_fonct),
         sum(debit), sum(credit)
    into v_devises, v_etrangers, v_d, v_c
    from public.compta_lignes where ecriture_id = p_ecriture;
  if v_devises = 1 and v_d <> v_c then
    perform public.erreur_metier('UNBALANCED',
      'Débits et crédits ne sont pas égaux : ' || v_d || ' contre ' || v_c || '.');
  end if;
  -- La conversion, ligne par ligne
  v_moment := coalesce(v.taux_au, public.compta_fin_du_jour(v.date_comptable));
  for l in select * from public.compta_lignes where ecriture_id = p_ecriture order by rang loop
    if l.devise = v_fonct then
      update public.compta_lignes set taux_id = null, dop_par_unite = 1, debit_dop = l.debit, credit_dop = l.credit
       where id = l.id;
    else
      if l.taux_id is not null then
        select * into v_taux from public.compta_taux_change where id = l.taux_id;
      else
        v_taux := public.compta_taux_applicable(l.devise, v_moment);
      end if;
      if v_taux.id is null or (l.taux_id is null and v_taux.statut <> 'verifie') then
        perform public.erreur_metier('RATE_MISSING',
          'Aucun taux vérifié pour ' || l.devise || ' au ' || to_char(v.date_comptable, 'DD/MM/YYYY')
          || ' : saisissez et vérifiez le taux, l''écriture reste en brouillon.');
      end if;
      update public.compta_lignes
         set taux_id = v_taux.id, dop_par_unite = v_taux.dop_par_unite,
             debit_dop = round(l.debit * v_taux.dop_par_unite, 2),
             credit_dop = round(l.credit * v_taux.dop_par_unite, 2)
       where id = l.id;
    end if;
  end loop;
  -- L'équilibre en DOP, et l'écart d'arrondi
  select sum(debit_dop) - sum(credit_dop) into v_ecart from public.compta_lignes where ecriture_id = p_ecriture;
  if v_ecart <> 0 then
    if v_etrangers = 0 or abs(v_ecart) > 0.01 * v_etrangers then
      perform public.erreur_metier('UNBALANCED',
        'L''écriture n''est pas équilibrée en ' || v_fonct || ' : écart de ' || v_ecart || '.');
    end if;
    select id into v_arrondi from public.compta_comptes where systeme = 'ecarts_arrondi' and actif;
    if v_arrondi is null then
      perform public.erreur_metier('ACCOUNT_UNKNOWN', 'Le compte des écarts d''arrondi manque.');
    end if;
    insert into public.compta_lignes (ecriture_id, rang, compte_id, libelle, devise, debit, credit,
                                      dop_par_unite, debit_dop, credit_dop)
    values (p_ecriture, (select max(rang) + 1 from public.compta_lignes where ecriture_id = p_ecriture),
            v_arrondi, 'Écart d''arrondi de conversion', v_fonct,
            greatest(-v_ecart, 0), greatest(v_ecart, 0), 1, greatest(-v_ecart, 0), greatest(v_ecart, 0));
  end if;
  perform set_config('goship.compta_publication', 'oui', true);
  update public.compta_ecritures
     set statut = 'publiee', numero = nextval('public.compta_ecritures_numero'),
         total_dop = (select sum(debit_dop) from public.compta_lignes where ecriture_id = p_ecriture),
         publiee_par = auth.uid(), publiee_le = now()
   where id = p_ecriture;
  perform set_config('goship.compta_publication', '', true);
  perform public.auditer('compta.ecriture.publication', 'ecriture', p_ecriture::text, null,
                         public.compta_ecriture_json(p_ecriture));
  return public.compta_ecriture_json(p_ecriture);
end;
$$;

create or replace function public.compta_publier_ecriture(p_ecriture uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.exiger_permission('accounting.post');
  return public.compta_publier_interne(p_ecriture);
end;
$$;


-- 10. Extourner ----------------------------------------------------------------------------
-- L'écriture inverse : mêmes comptes, mêmes montants, débit et crédit échangés,
-- MÊMES taux (les montants en DOP s'annulent au centime). Datée d'aujourd'hui
-- (ou de la date demandée, jamais avant l'originale), dans une période ouverte.
-- Une écriture ne s'extourne qu'une fois ; une extourne ne s'extourne pas (on
-- passe une nouvelle écriture).
create or replace function public.compta_extourner_interne(p_ecriture uuid, p_motif text, p_date date)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v      public.compta_ecritures;
  v_id   uuid;
  v_date date := coalesce(p_date, public.compta_aujourdhui());
begin
  if length(trim(coalesce(p_motif, ''))) < 5 then
    perform public.erreur_metier('REASON_REQUIRED', 'Un motif d''au moins 5 caractères.');
  end if;
  select * into v from public.compta_ecritures where id = p_ecriture for update;
  if v.id is null then
    perform public.erreur_metier('ENTRY_NOT_FOUND', 'Écriture introuvable.');
  end if;
  if v.statut <> 'publiee' then
    perform public.erreur_metier('ENTRY_NOT_POSTED', 'Un brouillon ne s''extourne pas : modifiez-le ou supprimez-le.');
  end if;
  if v.origine = 'extourne' then
    perform public.erreur_metier('REVERSAL_OF_REVERSAL',
      'Une extourne ne s''extourne pas : passez une nouvelle écriture.');
  end if;
  select id into v_id from public.compta_ecritures where extourne_de = p_ecriture;
  if v_id is not null then
    perform public.erreur_metier('ALREADY_REVERSED', 'Cette écriture est déjà extournée.');
  end if;
  if v_date < v.date_comptable then
    perform public.erreur_metier('DATE_INVALID', 'L''extourne ne peut pas précéder l''écriture.');
  end if;
  perform set_config('goship.motif', left(trim(p_motif), 300), true);
  insert into public.compta_ecritures (date_comptable, libelle, origine, source_type, source_id, cle_source,
                                       extourne_de, motif, cree_par)
  values (v_date, left('Extourne n° ' || v.numero || ' — ' || v.libelle, 300), 'extourne',
          v.source_type, v.source_id, 'extourne:' || v.id, v.id, left(trim(p_motif), 300), auth.uid())
  returning id into v_id;
  insert into public.compta_lignes (ecriture_id, rang, compte_id, libelle, devise, debit, credit, taux_id,
                                    client_id, colis_id, facture_id, paiement_id)
  select v_id, l.rang, l.compte_id, l.libelle, l.devise, l.credit, l.debit, l.taux_id,
         l.client_id, l.colis_id, l.facture_id, l.paiement_id
    from public.compta_lignes l where l.ecriture_id = p_ecriture;
  perform public.auditer('compta.ecriture.extourne', 'ecriture', p_ecriture::text, null,
                         jsonb_build_object('extourne', v_id, 'motif', left(trim(p_motif), 300)));
  return public.compta_publier_interne(v_id);
end;
$$;

create or replace function public.compta_extourner_ecriture(p_ecriture uuid, p_motif text, p_date date default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.exiger_permission('accounting.post');
  return public.compta_extourner_interne(p_ecriture, p_motif, p_date);
end;
$$;


-- 11. Comptes, taux, périodes : la gestion ---------------------------------------------------
create or replace function public.compta_creer_compte(p_compte jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_code   text := trim(coalesce(p_compte ->> 'code', ''));
  v_nom    text := trim(coalesce(p_compte ->> 'nom', ''));
  v_classe text := trim(coalesce(p_compte ->> 'classe', ''));
  v_devise text := nullif(upper(trim(coalesce(p_compte ->> 'devise', ''))), '');
  v_parent uuid;
  v_id     uuid;
begin
  perform public.exiger_permission('accounting.manage');
  if v_code !~ '^[0-9]{3,8}$' then
    perform public.erreur_metier('ACCOUNT_INVALID', 'Numéro de compte : 3 à 8 chiffres.');
  end if;
  if length(v_nom) not between 1 and 120 then
    perform public.erreur_metier('ACCOUNT_INVALID', 'Un intitulé de 1 à 120 caractères.');
  end if;
  if v_classe not in ('actif', 'passif', 'capitaux', 'produit', 'charge') then
    perform public.erreur_metier('ACCOUNT_INVALID', 'Classe : actif, passif, capitaux, produit ou charge.');
  end if;
  if v_devise is not null and not exists (select 1 from public.compta_devises where code = v_devise) then
    perform public.erreur_metier('CURRENCY_UNKNOWN', 'Devise « ' || v_devise || ' » inconnue.');
  end if;
  if nullif(trim(coalesce(p_compte ->> 'parent', '')), '') is not null then
    select id into v_parent from public.compta_comptes where code = trim(p_compte ->> 'parent');
    if v_parent is null then
      perform public.erreur_metier('ACCOUNT_UNKNOWN', 'Compte parent inconnu.');
    end if;
  end if;
  if exists (select 1 from public.compta_comptes where code = v_code) then
    perform public.erreur_metier('ACCOUNT_EXISTS', 'Le compte ' || v_code || ' existe déjà.');
  end if;
  insert into public.compta_comptes (code, nom, classe, parent_id, devise, note, cree_par)
  values (v_code, v_nom, v_classe, v_parent, v_devise, left(trim(coalesce(p_compte ->> 'note', '')), 500), auth.uid())
  returning id into v_id;
  perform public.auditer('compta.compte.creation', 'compte', v_code, null,
                         (select to_jsonb(c) from public.compta_comptes c where id = v_id));
  return (select to_jsonb(c) - 'cree_par' from public.compta_comptes c where id = v_id);
end;
$$;

-- Intitulé, note, actif / inactif. Le numéro, la classe et la devise ne se
-- changent pas ici (un compte qui a servi ne les change jamais).
create or replace function public.compta_modifier_compte(p_code text, p_champs jsonb, p_motif text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v       public.compta_comptes;
begin
  perform public.exiger_permission('accounting.manage');
  select * into v from public.compta_comptes where code = trim(coalesce(p_code, '')) for update;
  if v.id is null then
    perform public.erreur_metier('ACCOUNT_UNKNOWN', 'Compte inconnu.');
  end if;
  if p_champs ? 'nom' and length(trim(coalesce(p_champs ->> 'nom', ''))) not between 1 and 120 then
    perform public.erreur_metier('ACCOUNT_INVALID', 'Un intitulé de 1 à 120 caractères.');
  end if;
  if p_champs ? 'actif' and jsonb_typeof(p_champs -> 'actif') is distinct from 'boolean' then
    perform public.erreur_metier('ACCOUNT_INVALID', '« actif » vaut true ou false.');
  end if;
  perform set_config('goship.motif', left(trim(coalesce(p_motif, '')), 300), true);
  update public.compta_comptes
     set nom = case when p_champs ? 'nom' then trim(p_champs ->> 'nom') else nom end,
         note = case when p_champs ? 'note' then left(trim(coalesce(p_champs ->> 'note', '')), 500) else note end,
         actif = case when p_champs ? 'actif' then coalesce((p_champs ->> 'actif')::boolean, actif) else actif end
   where id = v.id;
  perform public.auditer('compta.compte.modification', 'compte', v.code, to_jsonb(v),
                         (select to_jsonb(c) from public.compta_comptes c where id = v.id));
  return (select to_jsonb(c) - 'cree_par' from public.compta_comptes c where id = v.id);
end;
$$;

-- Saisir un taux. p_verifie : la personne qui saisit atteste l'avoir contrôlé
-- contre la source citée en référence (obligatoire pour un taux vérifié).
create or replace function public.compta_saisir_taux(p_devise text, p_dop_par_unite numeric, p_effectif_le timestamptz,
                                                     p_source text, p_reference text default '',
                                                     p_verifie boolean default false, p_cle text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_devise text := upper(trim(coalesce(p_devise, '')));
  v_ref    text := left(trim(coalesce(p_reference, '')), 200);
  v_id     uuid;
begin
  perform public.exiger_permission('accounting.manage');
  if p_cle is not null then
    select id into v_id from public.compta_taux_change where cle_idempotence = p_cle;
    if v_id is not null then
      return (select to_jsonb(t) || jsonb_build_object('deja', true) from public.compta_taux_change t where id = v_id);
    end if;
  end if;
  if not exists (select 1 from public.compta_devises where code = v_devise) then
    perform public.erreur_metier('CURRENCY_UNKNOWN', 'Devise « ' || v_devise || ' » inconnue.');
  end if;
  if p_dop_par_unite is null or p_dop_par_unite <= 0 or p_dop_par_unite >= 1000000
     or round(p_dop_par_unite, 6) <> p_dop_par_unite then
    perform public.erreur_metier('RATE_INVALID', 'Un taux positif, au plus 6 décimales.');
  end if;
  if p_effectif_le is null or p_effectif_le > now() + interval '366 days' then
    perform public.erreur_metier('RATE_INVALID', 'Une date d''effet est obligatoire, au plus un an à l''avance.');
  end if;
  if coalesce(p_source, '') not in ('manuel', 'banque_centrale', 'banque', 'fournisseur') then
    perform public.erreur_metier('RATE_INVALID', 'Source : manuel, banque_centrale, banque ou fournisseur.');
  end if;
  if p_verifie and v_ref = '' then
    perform public.erreur_metier('RATE_INVALID', 'Un taux vérifié cite sa source (référence).');
  end if;
  insert into public.compta_taux_change (devise, dop_par_unite, effectif_le, source, reference, statut,
                                         cle_idempotence, saisi_par, verifie_par, verifie_le)
  values (v_devise, p_dop_par_unite, p_effectif_le, p_source, v_ref,
          case when p_verifie then 'verifie' else 'a_verifier' end, p_cle, auth.uid(),
          case when p_verifie then auth.uid() end, case when p_verifie then now() end)
  on conflict (cle_idempotence) do nothing
  returning id into v_id;
  if v_id is null then
    return (select to_jsonb(t) || jsonb_build_object('deja', true) from public.compta_taux_change t
             where cle_idempotence = p_cle);
  end if;
  perform public.auditer('compta.taux.saisie', 'taux', v_id::text, null,
                         (select to_jsonb(t) from public.compta_taux_change t where id = v_id));
  return (select to_jsonb(t) || jsonb_build_object('deja', false) from public.compta_taux_change t where id = v_id);
end;
$$;

create or replace function public.compta_verifier_taux(p_taux uuid, p_reference text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v public.compta_taux_change;
begin
  perform public.exiger_permission('accounting.manage');
  select * into v from public.compta_taux_change where id = p_taux for update;
  if v.id is null then
    perform public.erreur_metier('RATE_NOT_FOUND', 'Taux introuvable.');
  end if;
  if v.statut <> 'a_verifier' then
    perform public.erreur_metier('RATE_LOCKED', 'Ce taux n''est plus à vérifier.');
  end if;
  if length(trim(coalesce(p_reference, ''))) = 0 then
    perform public.erreur_metier('RATE_INVALID', 'Citez la source qui confirme ce taux.');
  end if;
  update public.compta_taux_change
     set statut = 'verifie', reference = left(trim(p_reference), 200), verifie_par = auth.uid(), verifie_le = now()
   where id = p_taux;
  perform public.auditer('compta.taux.verification', 'taux', p_taux::text, to_jsonb(v),
                         (select to_jsonb(t) from public.compta_taux_change t where id = p_taux));
  return (select to_jsonb(t) from public.compta_taux_change t where id = p_taux);
end;
$$;

create or replace function public.compta_retirer_taux(p_taux uuid, p_motif text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v public.compta_taux_change;
begin
  perform public.exiger_permission('accounting.manage');
  if length(trim(coalesce(p_motif, ''))) < 5 then
    perform public.erreur_metier('REASON_REQUIRED', 'Un motif d''au moins 5 caractères.');
  end if;
  select * into v from public.compta_taux_change where id = p_taux for update;
  if v.id is null then
    perform public.erreur_metier('RATE_NOT_FOUND', 'Taux introuvable.');
  end if;
  perform set_config('goship.motif', left(trim(p_motif), 300), true);
  update public.compta_taux_change
     set statut = 'retire', retire_par = auth.uid(), retire_le = now(), motif_retrait = left(trim(p_motif), 300)
   where id = p_taux;
  perform public.auditer('compta.taux.retrait', 'taux', p_taux::text, to_jsonb(v),
                         (select to_jsonb(t) from public.compta_taux_change t where id = p_taux));
  return (select to_jsonb(t) from public.compta_taux_change t where id = p_taux);
end;
$$;

-- Clôturer ou rouvrir un mois (accounting.close, motif obligatoire, journalisé).
create or replace function public.compta_changer_periode(p_mois date, p_statut text, p_motif text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_mois  date := date_trunc('month', p_mois)::date;
  v_avant text;
begin
  perform public.exiger_permission('accounting.close');
  if p_mois is null or p_statut not in ('ouverte', 'cloturee') then
    perform public.erreur_metier('PERIOD_INVALID', 'Un mois et un statut (ouverte, cloturee).');
  end if;
  if length(trim(coalesce(p_motif, ''))) < 5 then
    perform public.erreur_metier('REASON_REQUIRED', 'Un motif d''au moins 5 caractères.');
  end if;
  if p_statut = 'cloturee' and v_mois > date_trunc('month', public.compta_aujourdhui())::date then
    perform public.erreur_metier('PERIOD_INVALID', 'Un mois à venir ne se clôture pas.');
  end if;
  insert into public.compta_periodes (mois) values (v_mois) on conflict (mois) do nothing;
  select statut into v_avant from public.compta_periodes where mois = v_mois for update;
  if v_avant = p_statut then
    return jsonb_build_object('mois', v_mois, 'statut', p_statut, 'change', false);
  end if;
  perform set_config('goship.motif', left(trim(p_motif), 300), true);
  update public.compta_periodes
     set statut = p_statut, modifiee_par = auth.uid(), modifiee_le = now(), motif = left(trim(p_motif), 300)
   where mois = v_mois;
  perform public.auditer(case when p_statut = 'cloturee' then 'compta.periode.cloture' else 'compta.periode.reouverture' end,
                         'periode', to_char(v_mois, 'YYYY-MM'), jsonb_build_object('statut', v_avant),
                         jsonb_build_object('statut', p_statut));
  return jsonb_build_object('mois', v_mois, 'statut', p_statut, 'change', true);
end;
$$;


-- 12. Lectures (accounting.view) ---------------------------------------------------------------
-- Une écriture, avec ses lignes et son extourne
create or replace function public.compta_ecriture(p_ecriture uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.exiger_permission('accounting.view');
  return public.compta_ecriture_json(p_ecriture);
end;
$$;

-- La liste des écritures, 50 par page. Filtres : statut, du, au (dates
-- comptables), compte (numéro), source_type, texte (libellé ou numéro).
create or replace function public.compta_ecritures(p_filtres jsonb default '{}', p_page integer default 1)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  f      jsonb := coalesce(p_filtres, '{}');
  v_page integer := greatest(coalesce(p_page, 1), 1);
  v_du   date;
  v_au   date;
  v_res  jsonb;
begin
  perform public.exiger_permission('accounting.view');
  begin
    v_du := nullif(f ->> 'du', '')::date;
    v_au := nullif(f ->> 'au', '')::date;
  exception when others then
    perform public.erreur_metier('DATE_INVALID', 'Date illisible (AAAA-MM-JJ).');
  end;
  with choisies as (
    select e.* from public.compta_ecritures e
     where (nullif(f ->> 'statut', '') is null or e.statut = f ->> 'statut')
       and (v_du is null or e.date_comptable >= v_du)
       and (v_au is null or e.date_comptable <= v_au)
       and (nullif(f ->> 'source_type', '') is null or e.source_type = f ->> 'source_type')
       and (nullif(f ->> 'compte', '') is null or exists (
             select 1 from public.compta_lignes l join public.compta_comptes c on c.id = l.compte_id
              where l.ecriture_id = e.id and c.code = f ->> 'compte'))
       and (nullif(trim(f ->> 'texte'), '') is null or e.libelle ilike '%' || trim(f ->> 'texte') || '%'
            or e.numero::text = trim(f ->> 'texte'))
  )
  select jsonb_build_object(
    'total', (select count(*) from choisies),
    'page', v_page, 'par_page', 50,
    'devise_comptable', public.compta_devise_fonctionnelle(),
    'ecritures', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', x.id, 'numero', x.numero, 'date', x.date_comptable, 'libelle', x.libelle,
               'statut', x.statut, 'origine', x.origine, 'source_type', x.source_type,
               'total_dop', x.total_dop, 'extourne_de', x.extourne_de,
               'extournee', exists (select 1 from public.compta_ecritures r where r.extourne_de = x.id))
             order by x.date_comptable desc, x.numero desc nulls first, x.cree_le desc)
        from (select * from choisies order by date_comptable desc, numero desc nulls first, cree_le desc
              limit 50 offset (v_page - 1) * 50) x), '[]'::jsonb))
  into v_res;
  return v_res;
end;
$$;

-- La balance de vérification : par compte, les débits et crédits PUBLIÉS en DOP
-- sur la période, et le solde. Les brouillons n'y sont jamais.
create or replace function public.compta_balance(p_du date, p_au date)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_res jsonb;
begin
  perform public.exiger_permission('accounting.view');
  if p_du is null or p_au is null or p_au < p_du then
    perform public.erreur_metier('DATE_INVALID', 'Une période : du … au …');
  end if;
  with mouvements as (
    select l.compte_id, sum(l.debit_dop) as debit, sum(l.credit_dop) as credit
      from public.compta_lignes l join public.compta_ecritures e on e.id = l.ecriture_id
     where e.statut = 'publiee' and e.date_comptable between p_du and p_au
     group by l.compte_id
  )
  select jsonb_build_object(
    'du', p_du, 'au', p_au, 'devise', public.compta_devise_fonctionnelle(), 'base', 'publiees',
    'comptes', coalesce(jsonb_agg(jsonb_build_object(
                 'code', c.code, 'nom', c.nom, 'classe', c.classe,
                 'debit', m.debit, 'credit', m.credit,
                 'solde', case when c.classe in ('actif', 'charge') then m.debit - m.credit else m.credit - m.debit end)
               order by c.code), '[]'::jsonb),
    'total_debit', coalesce(sum(m.debit), 0), 'total_credit', coalesce(sum(m.credit), 0),
    'equilibree', coalesce(sum(m.debit), 0) = coalesce(sum(m.credit), 0))
  into v_res
  from mouvements m join public.compta_comptes c on c.id = m.compte_id;
  return v_res;
end;
$$;

-- Le plan comptable, avec le solde publié de chaque compte (en DOP, à ce jour)
create or replace function public.compta_plan_comptable()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.exiger_permission('accounting.view');
  return coalesce((
    select jsonb_agg(jsonb_build_object(
             'code', c.code, 'nom', c.nom, 'classe', c.classe, 'parent', p.code, 'devise', c.devise,
             'systeme', c.systeme, 'actif', c.actif, 'note', c.note,
             'solde_dop', coalesce((
               select case when c.classe in ('actif', 'charge') then sum(l.debit_dop) - sum(l.credit_dop)
                           else sum(l.credit_dop) - sum(l.debit_dop) end
                 from public.compta_lignes l join public.compta_ecritures e on e.id = l.ecriture_id
                where l.compte_id = c.id and e.statut = 'publiee'), 0))
           order by c.code)
      from public.compta_comptes c left join public.compta_comptes p on p.id = c.parent_id), '[]'::jsonb);
end;
$$;

-- Les taux de change (les plus récents d'abord)
create or replace function public.compta_taux_change(p_devise text default null, p_limite integer default 50)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.exiger_permission('accounting.view');
  return coalesce((
    select jsonb_agg(jsonb_build_object(
             'id', t.id, 'devise', t.devise, 'dop_par_unite', t.dop_par_unite, 'sens', 'DOP pour 1 ' || t.devise,
             'effectif_le', t.effectif_le, 'source', t.source, 'reference', t.reference, 'statut', t.statut,
             'saisi_le', t.saisi_le, 'verifie_le', t.verifie_le, 'retire_le', t.retire_le,
             'motif_retrait', t.motif_retrait,
             'utilise', exists (select 1 from public.compta_lignes l where l.taux_id = t.id))
           order by t.effectif_le desc, t.saisi_le desc)
      from (select * from public.compta_taux_change
             where nullif(p_devise, '') is null or devise = upper(p_devise)
             order by effectif_le desc, saisi_le desc
             limit least(greatest(coalesce(p_limite, 50), 1), 500)) t), '[]'::jsonb);
end;
$$;

-- Les périodes d'une année : statut, brouillons en attente, écritures publiées
create or replace function public.compta_periodes(p_annee integer default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_annee integer := coalesce(p_annee, extract(year from public.compta_aujourdhui())::integer);
begin
  perform public.exiger_permission('accounting.view');
  return (
    select jsonb_agg(jsonb_build_object(
             'mois', m.mois, 'statut', coalesce(p.statut, 'ouverte'), 'modifiee_le', p.modifiee_le,
             'motif', coalesce(p.motif, ''),
             'brouillons', (select count(*) from public.compta_ecritures e
                             where e.statut = 'brouillon' and date_trunc('month', e.date_comptable) = m.mois),
             'publiees', (select count(*) from public.compta_ecritures e
                           where e.statut = 'publiee' and date_trunc('month', e.date_comptable) = m.mois))
           order by m.mois)
      from (select (make_date(v_annee, 1, 1) + make_interval(months => g))::date as mois
              from generate_series(0, 11) g) m
      left join public.compta_periodes p on p.mois = m.mois);
end;
$$;


-- 13. Droits ---------------------------------------------------------------------------------
-- Les aides internes ne sont ouvertes à personne ; les fonctions de service aux
-- comptes connectés (chacune vérifie sa permission). Aucune aux visiteurs.
revoke execute on function public.compta_aujourdhui() from public, anon, authenticated;
revoke execute on function public.compta_fin_du_jour(date) from public, anon, authenticated;
revoke execute on function public.compta_devise_fonctionnelle() from public, anon, authenticated;
revoke execute on function public.compta_taux_applicable(text, timestamptz) from public, anon, authenticated;
revoke execute on function public.compta_taux_regles() from public, anon, authenticated;
revoke execute on function public.compta_compte_regles() from public, anon, authenticated;
revoke execute on function public.compta_ecriture_immuable() from public, anon, authenticated;
revoke execute on function public.compta_ligne_immuable() from public, anon, authenticated;
revoke execute on function public.compta_montant(text) from public, anon, authenticated;
revoke execute on function public.compta_ecriture_json(uuid) from public, anon, authenticated;
revoke execute on function public.compta_ecrire_lignes(uuid, jsonb) from public, anon, authenticated;
revoke execute on function public.compta_creer_interne(jsonb, text, text, boolean) from public, anon, authenticated;
revoke execute on function public.compta_publier_interne(uuid) from public, anon, authenticated;
revoke execute on function public.compta_extourner_interne(uuid, text, date) from public, anon, authenticated;

revoke execute on function public.compta_creer_ecriture(jsonb, boolean, text) from public, anon;
revoke execute on function public.compta_modifier_brouillon(uuid, jsonb) from public, anon;
revoke execute on function public.compta_supprimer_brouillon(uuid, text) from public, anon;
revoke execute on function public.compta_publier_ecriture(uuid) from public, anon;
revoke execute on function public.compta_extourner_ecriture(uuid, text, date) from public, anon;
revoke execute on function public.compta_creer_compte(jsonb) from public, anon;
revoke execute on function public.compta_modifier_compte(text, jsonb, text) from public, anon;
revoke execute on function public.compta_saisir_taux(text, numeric, timestamptz, text, text, boolean, text) from public, anon;
revoke execute on function public.compta_verifier_taux(uuid, text) from public, anon;
revoke execute on function public.compta_retirer_taux(uuid, text) from public, anon;
revoke execute on function public.compta_changer_periode(date, text, text) from public, anon;
revoke execute on function public.compta_ecriture(uuid) from public, anon;
revoke execute on function public.compta_ecritures(jsonb, integer) from public, anon;
revoke execute on function public.compta_balance(date, date) from public, anon;
revoke execute on function public.compta_plan_comptable() from public, anon;
revoke execute on function public.compta_taux_change(text, integer) from public, anon;
revoke execute on function public.compta_periodes(integer) from public, anon;

grant execute on function public.compta_creer_ecriture(jsonb, boolean, text) to authenticated;
grant execute on function public.compta_modifier_brouillon(uuid, jsonb) to authenticated;
grant execute on function public.compta_supprimer_brouillon(uuid, text) to authenticated;
grant execute on function public.compta_publier_ecriture(uuid) to authenticated;
grant execute on function public.compta_extourner_ecriture(uuid, text, date) to authenticated;
grant execute on function public.compta_creer_compte(jsonb) to authenticated;
grant execute on function public.compta_modifier_compte(text, jsonb, text) to authenticated;
grant execute on function public.compta_saisir_taux(text, numeric, timestamptz, text, text, boolean, text) to authenticated;
grant execute on function public.compta_verifier_taux(uuid, text) to authenticated;
grant execute on function public.compta_retirer_taux(uuid, text) to authenticated;
grant execute on function public.compta_changer_periode(date, text, text) to authenticated;
grant execute on function public.compta_ecriture(uuid) to authenticated;
grant execute on function public.compta_ecritures(jsonb, integer) to authenticated;
grant execute on function public.compta_balance(date, date) to authenticated;
grant execute on function public.compta_plan_comptable() to authenticated;
grant execute on function public.compta_taux_change(text, integer) to authenticated;
grant execute on function public.compta_periodes(integer) to authenticated;


-- 14. Contrôle -------------------------------------------------------------------------------
-- tables : 6 ; comptes_systeme : 18 ; devise : DOP ; ouvertes_aux_visiteurs : false ;
-- admin_compta : true ; employe_compta : false
select (select count(*) from pg_tables where schemaname = 'public' and tablename like 'compta\_%') as tables,
       (select count(*) from public.compta_comptes where systeme is not null) as comptes_systeme,
       public.compta_devise_fonctionnelle() as devise,
       (has_function_privilege('anon', 'public.compta_balance(date, date)', 'execute')
        or has_function_privilege('anon', 'public.compta_creer_ecriture(jsonb, boolean, text)', 'execute')) as ouvertes_aux_visiteurs,
       'accounting.post' = any (public.permissions_du_role('admin')) as admin_compta,
       'accounting.view' = any (public.permissions_du_role('employe')) as employe_compta;
