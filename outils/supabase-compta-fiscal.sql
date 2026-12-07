-- =============================================================================
-- Goship Express — centre comptable, Phase 6 : centre fiscal, préparation pour le
-- comptable (01/12/2026)
--
-- À exécuter une fois : Supabase > SQL Editor > New query > coller tout ce
-- fichier (bouton « Copy raw file » sur GitHub) > Run. Il AJOUTE six tables fermées et
-- des fonctions. Il ne touche à aucune donnée existante, n'écrit aucune écriture
-- comptable et se relance autant de fois qu'on veut.
--
-- Ordre d'installation : après supabase-compta-devises.sql (outils/migrations.txt).
--
-- Ce que ce fichier est, et ce qu'il n'est pas :
--   * Il PRÉPARE et ORGANISE les données fiscales (NCF, ITBIS, retenues, 606, 607, 608,
--     609) pour qu'un comptable dominicain les revoie. Tout ce qu'il produit porte la
--     mention « Brouillon — préparation pour le comptable, non transmis à la DGII ».
--   * Il ne transmet rien, n'appelle aucun service de la DGII (ni d'ailleurs aucun
--     service extérieur), n'émet aucun comprobante et ne produit aucun document officiel.
--   * AUCUN taux, seuil ni règle fiscale n'est écrit ici : les règles (ITBIS, retenues…)
--     sont saisies, datées et vérifiées dans fiscal_regles par l'administrateur, avec leur
--     source. Sans règle vérifiée, le contrôle correspondant le dit au lieu de deviner.
--   * AUCUN NCF ni identifiant fiscal n'est inventé ni attribué : on note ceux qui ont
--     vraiment été émis ou reçus. Les séquences autorisées par la DGII sont saisies telles
--     que l'autorisation les donne ; elles servent à CONTRÔLER les NCF notés (hors
--     séquence, séquence échue, numéros sautés), jamais à en tirer un.
--   * 612 et 613 ne sont pas préparés : leur contenu et leur applicabilité à Goship sont à
--     confirmer par le comptable (docs/accounting-center/ACCOUNTANT_REVIEW.md).
--
-- Les hypothèses (toutes à faire confirmer par le comptable, et toutes de simples
-- AVERTISSEMENTS, jamais un refus) :
--   * forme d'un NCF : B + 2 chiffres de type + 8 chiffres (11 signes) ; e-CF : E + 2 + 10
--     chiffres (13 signes) ;
--   * RNC : 9 chiffres ; cédula : 11 chiffres ;
--   * le montant d'une facture fournisseur ou d'une dépense est son total, ITBIS compris :
--     services + biens + ITBIS facturé doit le retrouver ;
--   * le montant d'une facture client est son total : le montant facturé du 607 est ce
--     total moins l'ITBIS noté ;
--   * les montants sont convertis en DOP au taux de change VÉRIFIÉ en vigueur à la fin du
--     jour du document (compta_taux_applicable) ; sans taux, le montant DOP reste vide et
--     le rapport le dit.
--
-- La revue du comptable : un mois passe de « brouillon » à « revu » quand l'administrateur
-- note que le comptable l'a revu (nom du comptable, date, note). Un mois revu ne reçoit plus
-- de données fiscales ; il se rouvre avec un motif. « Revu » ne veut jamais dire « déclaré » :
-- la mention dit toujours que rien n'est transmis.
--
-- Permissions : tax.view (lire, exporter), tax.manage (saisir, noter la revue) —
-- administrateur seulement (supabase.sql, permissions_du_role). Chaque saisie et chaque
-- export sont journalisés (journal_audit, avec leur auteur). Un identifiant client (cédula,
-- RNC, passeport) n'entre au journal que masqué.
--
-- Contenu :
--    1. garde
--    2. tables
--    3. aides
--    4. règles fiscales datées
--    5. séquences NCF autorisées
--    6. données fiscales des achats (606, 609)
--    7. données fiscales des ventes (607)
--    8. NCF annulés (608)
--    9. revue du comptable, mois par mois
--   10. rapports et export
--   11. droits
--   12. contrôle
-- =============================================================================


-- 1. Garde ------------------------------------------------------------------------
do $garde$
begin
  if to_regprocedure('public.compta_convertir(numeric, text, text, timestamptz)') is null then
    raise exception 'Installez d''abord supabase-compta-devises.sql (outils/migrations.txt).';
  end if;
end
$garde$;


-- 2. Tables -------------------------------------------------------------------------------
-- Les règles fiscales : un code (ITBIS, ISR_RETENU…), une valeur, une période de validité,
-- une source. Aucune ligne n'est posée par ce fichier.
create table if not exists public.fiscal_regles (
  id           uuid primary key default gen_random_uuid(),
  code         text not null check (code ~ '^[A-Z][A-Z0-9_]{1,39}$'),
  libelle      text not null check (length(libelle) between 1 and 120),
  nature       text not null default 'pourcent' check (nature in ('pourcent', 'montant_dop')),
  valeur       numeric(14, 4) not null check (valeur >= 0),
  du           date not null,
  au           date,
  source       text not null check (length(source) between 1 and 200),   -- loi, norme, avis de la DGII…
  reference    text not null default '' check (length(reference) <= 200), -- où on l'a vérifiée
  statut       text not null default 'a_verifier' check (statut in ('a_verifier', 'verifiee', 'retiree')),
  saisie_par   uuid,
  saisie_le    timestamptz not null default now(),
  verifiee_par uuid,
  verifiee_le  timestamptz,
  retiree_par  uuid,
  retiree_le   timestamptz,
  motif_retrait text not null default '',
  constraint fiscal_regles_periode check (au is null or au >= du),
  constraint fiscal_regles_pourcent check (nature <> 'pourcent' or valeur <= 100),
  constraint fiscal_regles_verifiee check (statut <> 'verifiee' or (verifiee_le is not null and reference <> ''))
);
create index if not exists fiscal_regles_code_idx on public.fiscal_regles (code, du desc) where statut = 'verifiee';

-- Les séquences de NCF que la DGII a autorisées à Goship, telles que l'autorisation les donne
create table if not exists public.fiscal_sequences_ncf (
  id           uuid primary key default gen_random_uuid(),
  type_ncf     text not null check (type_ncf ~ '^[BE][0-9]{2}$'),
  debut        bigint not null check (debut >= 1),
  fin          bigint not null,
  expire_le    date,
  autorisation text not null check (length(autorisation) between 1 and 120),
  note         text not null default '' check (length(note) <= 300),
  statut       text not null default 'active' check (statut in ('active', 'retiree')),
  saisie_par   uuid,
  saisie_le    timestamptz not null default now(),
  retiree_par  uuid,
  retiree_le   timestamptz,
  motif_retrait text not null default '',
  constraint fiscal_sequences_bornes check (fin >= debut)
);

-- Les données fiscales d'un achat : une facture fournisseur ou une dépense approuvée.
-- Références sans clé étrangère, comme le reste de la comptabilité.
create table if not exists public.fiscal_achats (
  id                uuid primary key default gen_random_uuid(),
  source_type       text not null check (source_type in ('facture_fournisseur', 'depense')),
  source_id         uuid not null,
  ncf               text not null default '' check (ncf ~ '^[A-Z0-9]{0,19}$'),
  ncf_modifie       text not null default '' check (ncf_modifie ~ '^[A-Z0-9]{0,19}$'),
  rnc_fournisseur   text not null default '' check (rnc_fournisseur ~ '^[A-Z0-9]{0,20}$'),
  type_bien_service text not null default '' check (type_bien_service ~ '^([0-9]{2})?$'),
  montant_services  numeric(14, 2) not null default 0 check (montant_services >= 0),
  montant_biens     numeric(14, 2) not null default 0 check (montant_biens >= 0),
  itbis_facture     numeric(14, 2) not null default 0 check (itbis_facture >= 0),
  itbis_retenu      numeric(14, 2) not null default 0 check (itbis_retenu >= 0),
  isr_type          text not null default '' check (isr_type ~ '^([0-9]{1,2})?$'),
  isr_retenu        numeric(14, 2) not null default 0 check (isr_retenu >= 0),
  forme_paiement    text not null default '' check (forme_paiement ~ '^([0-9]{2})?$'),
  exterieur         boolean not null default false,          -- fournisseur à l'étranger : 609, pas 606
  pays              text not null default '' check (length(pays) <= 60),
  classification    text not null default 'gravable' check (classification in ('gravable', 'exonere', 'non_assujetti')),
  note              text not null default '' check (length(note) <= 300),
  cree_par          uuid,
  cree_le           timestamptz not null default now(),
  modifie_par       uuid,
  modifie_le        timestamptz,
  unique (source_type, source_id)
);

-- Les données fiscales d'une facture client (607)
create table if not exists public.fiscal_ventes (
  id                  uuid primary key default gen_random_uuid(),
  facture_id          uuid not null unique,
  ncf                 text not null default '' check (ncf ~ '^[A-Z0-9]{0,19}$'),
  ncf_modifie         text not null default '' check (ncf_modifie ~ '^[A-Z0-9]{0,19}$'),
  identifiant_client  text not null default '' check (identifiant_client ~ '^[A-Z0-9]{0,20}$'),
  type_identifiant    text not null default '' check (type_identifiant in ('', 'rnc', 'cedula', 'passeport')),
  itbis_facture       numeric(14, 2) not null default 0 check (itbis_facture >= 0),
  classification      text not null default 'gravable' check (classification in ('gravable', 'exonere', 'non_assujetti')),
  note                text not null default '' check (length(note) <= 300),
  cree_par            uuid,
  cree_le             timestamptz not null default now(),
  modifie_par         uuid,
  modifie_le          timestamptz
);
create unique index if not exists fiscal_ventes_ncf_idx on public.fiscal_ventes (ncf) where ncf <> '';

-- Les NCF annulés (608)
create table if not exists public.fiscal_ncf_annules (
  id               uuid primary key default gen_random_uuid(),
  ncf              text not null unique check (ncf ~ '^[A-Z0-9]{1,19}$'),
  date_annulation  date not null,
  type_annulation  text not null check (type_annulation ~ '^[0-9]{2}$'),
  facture_id       uuid,
  note             text not null default '' check (length(note) <= 300),
  saisi_par        uuid,
  saisi_le         timestamptz not null default now()
);

-- La revue du comptable, mois par mois (un mois absent est un brouillon)
create table if not exists public.fiscal_mois (
  mois            date primary key check (extract(day from mois) = 1),
  statut          text not null default 'brouillon' check (statut in ('brouillon', 'revu')),
  comptable       text not null default '' check (length(comptable) <= 120),
  revu_le         date,
  note            text not null default '' check (length(note) <= 500),
  note_par        uuid,
  note_le         timestamptz,
  constraint fiscal_mois_revu check (statut <> 'revu' or (comptable <> '' and revu_le is not null))
);

alter table public.fiscal_regles enable row level security;
alter table public.fiscal_sequences_ncf enable row level security;
alter table public.fiscal_achats enable row level security;
alter table public.fiscal_ventes enable row level security;
alter table public.fiscal_ncf_annules enable row level security;
alter table public.fiscal_mois enable row level security;
revoke all on public.fiscal_regles, public.fiscal_sequences_ncf, public.fiscal_achats, public.fiscal_ventes,
              public.fiscal_ncf_annules, public.fiscal_mois from anon, authenticated;


-- 3. Aides (ouvertes à personne) -------------------------------------------------------
-- Le premier jour du mois d'une date
create or replace function public.fiscal_mois_de(p_jour date)
returns date
language sql
immutable
set search_path = ''
as $$ select date_trunc('month', p_jour)::date $$;

-- Un mois revu ne reçoit plus de données
create or replace function public.fiscal_exiger_ouvert(p_jour date)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if exists (select 1 from public.fiscal_mois where mois = public.fiscal_mois_de(p_jour) and statut = 'revu') then
    perform public.erreur_metier('FISCAL_PERIOD_REVIEWED',
      'Le mois de ' || to_char(p_jour, 'MM/YYYY') || ' a été revu par le comptable : rouvrez-le d''abord (avec un motif).');
  end if;
end;
$$;

-- Lettres et chiffres seulement, en majuscules (tirets, espaces et points retirés)
create or replace function public.fiscal_normaliser(p_texte text)
returns text
language sql
immutable
set search_path = ''
as $$ select upper(regexp_replace(coalesce(p_texte, ''), '[\s\-\.]', '', 'g')) $$;

-- La forme d'un NCF (hypothèse à confirmer, voir l'en-tête) : un simple contrôle
create or replace function public.fiscal_ncf_bien_forme(p_ncf text)
returns boolean
language sql
immutable
set search_path = ''
as $$ select coalesce(p_ncf, '') ~ '^B[0-9]{10}$' or coalesce(p_ncf, '') ~ '^E[0-9]{12}$' $$;

-- Le numéro d'ordre d'un NCF (sans son type), ou null
create or replace function public.fiscal_ncf_numero(p_ncf text)
returns bigint
language sql
immutable
set search_path = ''
as $$
  select case when public.fiscal_ncf_bien_forme(p_ncf) then substr(p_ncf, 4)::bigint end
$$;

-- Écrire un NCF d'une séquence : type + numéro sur 8 (B) ou 10 (E) chiffres
create or replace function public.fiscal_ncf_ecrire(p_type text, p_numero bigint)
returns text
language sql
immutable
set search_path = ''
as $$ select p_type || lpad(p_numero::text, case when left(p_type, 1) = 'E' then 10 else 8 end, '0') $$;

-- La séquence enregistrée qui contient un NCF (ou rien)
create or replace function public.fiscal_sequence_de(p_ncf text)
returns public.fiscal_sequences_ncf
language sql
stable
security definer
set search_path = ''
as $$
  select s.* from public.fiscal_sequences_ncf s
   where s.statut = 'active' and s.type_ncf = left(p_ncf, 3)
     and public.fiscal_ncf_numero(p_ncf) between s.debut and s.fin
   order by s.saisie_le limit 1
$$;

-- La forme d'un identifiant fiscal (hypothèse : RNC 9 chiffres, cédula 11)
create or replace function public.fiscal_forme_identifiant(p_id text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case when coalesce(p_id, '') ~ '^[0-9]{9}$' then 'rnc'
              when coalesce(p_id, '') ~ '^[0-9]{11}$' then 'cedula'
              else '' end
$$;

-- Un identifiant au journal : seulement ses quatre derniers signes
create or replace function public.fiscal_masquer(p_id text)
returns text
language sql
immutable
set search_path = ''
as $$ select case when coalesce(p_id, '') = '' then '' else '••••' || right(p_id, 4) end $$;

-- Un montant en DOP, au taux VÉRIFIÉ de la fin du jour ; null sans taux
create or replace function public.fiscal_en_dop(p_montant numeric, p_devise text, p_jour date)
returns numeric
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  t public.compta_taux_change;
begin
  if p_montant is null then return null; end if;
  if p_devise = public.compta_devise_fonctionnelle() then return round(p_montant, 2); end if;
  t := public.compta_taux_applicable(p_devise, public.compta_fin_du_jour(p_jour));
  if t.id is null then return null; end if;
  return round(p_montant * t.dop_par_unite, 2);
end;
$$;

-- La règle vérifiée en vigueur pour un code à une date (ou rien)
create or replace function public.fiscal_regle_applicable(p_code text, p_jour date)
returns public.fiscal_regles
language sql
stable
security definer
set search_path = ''
as $$
  select r.* from public.fiscal_regles r
   where r.code = p_code and r.statut = 'verifiee' and r.du <= p_jour and (r.au is null or r.au >= p_jour)
   order by r.du desc limit 1
$$;

-- Lire un montant ≥ 0 d'un objet (absent = 0)
create or replace function public.fiscal_lire_montant(p_champs jsonb, p_cle text)
returns numeric
language plpgsql
immutable
set search_path = ''
as $$
declare
  v text := trim(coalesce(p_champs ->> p_cle, ''));
  n numeric;
begin
  if v = '' then return 0; end if;
  begin
    n := replace(v, ',', '.')::numeric;
  exception when others then
    perform public.erreur_metier('AMOUNT_INVALID', 'Montant illisible : « ' || left(v, 30) || ' ».');
  end;
  if n < 0 or n > 999999999999 then
    perform public.erreur_metier('AMOUNT_INVALID', 'Un montant positif ou nul.');
  end if;
  return round(n, 2);
end;
$$;

-- La mention portée par tout ce que produit le centre fiscal
create or replace function public.fiscal_mention(p_mois date)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select 'Revu par ' || m.comptable || ' le ' || to_char(m.revu_le, 'DD/MM/YYYY')
            || ' — préparation pour le comptable, non transmis à la DGII. Ce n''est pas une déclaration officielle.'
       from public.fiscal_mois m where m.mois = public.fiscal_mois_de(p_mois) and m.statut = 'revu'),
    'Brouillon — préparation pour le comptable, non transmis à la DGII. Ce n''est pas une déclaration officielle.')
$$;

-- Ce qui ne s'efface pas : les NCF annulés et les règles (on les retire)
create or replace function public.fiscal_sans_effacement()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  perform public.erreur_metier('RECORD_LOCKED', 'Ces données fiscales ne s''effacent pas.');
  return null;
end;
$$;
drop trigger if exists fiscal_regles_sans_effacement on public.fiscal_regles;
create trigger fiscal_regles_sans_effacement before delete on public.fiscal_regles
  for each row execute function public.fiscal_sans_effacement();
drop trigger if exists fiscal_sequences_sans_effacement on public.fiscal_sequences_ncf;
create trigger fiscal_sequences_sans_effacement before delete on public.fiscal_sequences_ncf
  for each row execute function public.fiscal_sans_effacement();
drop trigger if exists fiscal_annules_sans_effacement on public.fiscal_ncf_annules;
create trigger fiscal_annules_sans_effacement before delete or update on public.fiscal_ncf_annules
  for each row execute function public.fiscal_sans_effacement();


-- 4. Règles fiscales datées --------------------------------------------------------------
-- Les codes que les contrôles connaissent (des noms, jamais des valeurs). On peut en saisir
-- d'autres ; seuls ceux-ci servent aux contrôles des rapports.
create or replace function public.fiscal_etat()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.exiger_permission('tax.view');
  return jsonb_build_object(
    'mention', public.fiscal_mention(public.compta_aujourdhui()),
    'codes', jsonb_build_array(
      jsonb_build_object('code', 'ITBIS', 'libelle', 'ITBIS — taux général', 'nature', 'pourcent', 'controle', true),
      jsonb_build_object('code', 'ITBIS_RETENU', 'libelle', 'Retenue d''ITBIS (part de l''ITBIS facturé)', 'nature', 'pourcent', 'controle', false),
      jsonb_build_object('code', 'ISR_RETENU', 'libelle', 'Retenue d''ISR sur services', 'nature', 'pourcent', 'controle', false),
      jsonb_build_object('code', 'ISR_EXTERIEUR', 'libelle', 'Retenue d''ISR, paiements à l''extérieur', 'nature', 'pourcent', 'controle', false)),
    'formats', jsonb_build_array('606', '607', '608', '609'),
    'non_prepares', jsonb_build_array(
      jsonb_build_object('format', '612', 'raison', 'Contenu et applicabilité à confirmer par le comptable.'),
      jsonb_build_object('format', '613', 'raison', 'Contenu et applicabilité à confirmer par le comptable.')),
    'regles_verifiees', (select count(*) from public.fiscal_regles where statut = 'verifiee'),
    'sequences_actives', (select count(*) from public.fiscal_sequences_ncf where statut = 'active'),
    'peut_saisir', public.peut('tax.manage'));
end;
$$;

-- Saisir une règle {code, libelle, nature, valeur, du, au, source, reference, verifiee}.
-- Une règle ne se modifie pas : on la retire et on en saisit une autre.
create or replace function public.fiscal_saisir_regle(p_regle jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_code   text := upper(trim(coalesce(p_regle ->> 'code', '')));
  v_nature text := coalesce(nullif(p_regle ->> 'nature', ''), 'pourcent');
  v_valeur numeric;
  v_du     date;
  v_au     date;
  v_ref    text := left(trim(coalesce(p_regle ->> 'reference', '')), 200);
  v_verif  boolean := coalesce((p_regle ->> 'verifiee')::boolean, false);
  v_id     uuid;
begin
  perform public.exiger_permission('tax.manage');
  if v_code !~ '^[A-Z][A-Z0-9_]{1,39}$' then
    perform public.erreur_metier('FISCAL_RULE_INVALID', 'Un code en majuscules (lettres, chiffres, _), par exemple ITBIS.');
  end if;
  if length(trim(coalesce(p_regle ->> 'libelle', ''))) not between 1 and 120 then
    perform public.erreur_metier('FISCAL_RULE_INVALID', 'Un libellé de 1 à 120 caractères.');
  end if;
  if v_nature not in ('pourcent', 'montant_dop') then
    perform public.erreur_metier('FISCAL_RULE_INVALID', 'Nature : pourcentage ou montant en DOP.');
  end if;
  v_valeur := public.fiscal_lire_montant(p_regle, 'valeur');
  if v_nature = 'pourcent' and v_valeur > 100 then
    perform public.erreur_metier('FISCAL_RULE_INVALID', 'Un pourcentage entre 0 et 100.');
  end if;
  begin
    v_du := (p_regle ->> 'du')::date;
    v_au := nullif(p_regle ->> 'au', '')::date;
  exception when others then
    perform public.erreur_metier('DATE_INVALID', 'Dates illisibles.');
  end;
  if v_du is null then
    perform public.erreur_metier('DATE_INVALID', 'La date à partir de laquelle la règle vaut.');
  end if;
  if v_au is not null and v_au < v_du then
    perform public.erreur_metier('DATE_INVALID', 'La fin ne précède pas le début.');
  end if;
  if length(trim(coalesce(p_regle ->> 'source', ''))) not between 1 and 200 then
    perform public.erreur_metier('FISCAL_RULE_INVALID', 'La source de la règle (loi, norme, avis de la DGII…).');
  end if;
  if v_verif and v_ref = '' then
    perform public.erreur_metier('FISCAL_RULE_INVALID', 'Une règle vérifiée cite où elle a été vérifiée.');
  end if;
  insert into public.fiscal_regles (code, libelle, nature, valeur, du, au, source, reference, saisie_par)
  values (v_code, trim(p_regle ->> 'libelle'), v_nature, v_valeur, v_du, v_au, trim(p_regle ->> 'source'), v_ref, auth.uid())
  returning id into v_id;
  perform public.auditer('fiscal.regle.saisie', 'fiscal_regle', v_id::text, null,
                         (select to_jsonb(r) from public.fiscal_regles r where id = v_id));
  if v_verif then
    return public.fiscal_verifier_regle(v_id, v_ref);
  end if;
  return (select to_jsonb(r) - 'saisie_par' - 'verifiee_par' - 'retiree_par' from public.fiscal_regles r where id = v_id);
end;
$$;

-- Vérifier une règle contre sa source. Deux règles vérifiées du même code ne se chevauchent pas.
create or replace function public.fiscal_verifier_regle(p_regle uuid, p_reference text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  r     public.fiscal_regles;
  v_ref text := left(trim(coalesce(p_reference, '')), 200);
begin
  perform public.exiger_permission('tax.manage');
  select * into r from public.fiscal_regles where id = p_regle for update;
  if r.id is null then
    perform public.erreur_metier('FISCAL_RULE_UNKNOWN', 'Règle introuvable.');
  end if;
  if r.statut <> 'a_verifier' then
    perform public.erreur_metier('FISCAL_RULE_INVALID', 'Seule une règle « à vérifier » se vérifie.');
  end if;
  v_ref := coalesce(nullif(v_ref, ''), r.reference);
  if v_ref = '' then
    perform public.erreur_metier('FISCAL_RULE_INVALID', 'Dites où la règle a été vérifiée.');
  end if;
  if exists (select 1 from public.fiscal_regles x
              where x.code = r.code and x.statut = 'verifiee' and x.id <> r.id
                and daterange(x.du, x.au, '[]') && daterange(r.du, r.au, '[]')) then
    perform public.erreur_metier('FISCAL_RULE_OVERLAP',
      'Une règle vérifiée « ' || r.code || ' » couvre déjà une partie de cette période : retirez-la ou bornez-la d''abord.');
  end if;
  update public.fiscal_regles set statut = 'verifiee', reference = v_ref, verifiee_par = auth.uid(), verifiee_le = now()
   where id = r.id;
  perform public.auditer('fiscal.regle.verification', 'fiscal_regle', r.id::text, to_jsonb(r),
                         (select to_jsonb(x) from public.fiscal_regles x where id = r.id));
  return (select to_jsonb(x) - 'saisie_par' - 'verifiee_par' - 'retiree_par' from public.fiscal_regles x where id = r.id);
end;
$$;

-- Retirer une règle (motif) : elle ne sert plus aux contrôles, elle reste lisible
create or replace function public.fiscal_retirer_regle(p_regle uuid, p_motif text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  r public.fiscal_regles;
begin
  perform public.exiger_permission('tax.manage');
  if length(trim(coalesce(p_motif, ''))) < 5 then
    perform public.erreur_metier('REASON_REQUIRED', 'Un motif d''au moins 5 caractères.');
  end if;
  select * into r from public.fiscal_regles where id = p_regle for update;
  if r.id is null then
    perform public.erreur_metier('FISCAL_RULE_UNKNOWN', 'Règle introuvable.');
  end if;
  if r.statut = 'retiree' then
    perform public.erreur_metier('FISCAL_RULE_INVALID', 'Cette règle est déjà retirée.');
  end if;
  perform set_config('goship.motif', trim(p_motif), true);
  update public.fiscal_regles set statut = 'retiree', retiree_par = auth.uid(), retiree_le = now(), motif_retrait = trim(p_motif)
   where id = r.id;
  perform public.auditer('fiscal.regle.retrait', 'fiscal_regle', r.id::text, to_jsonb(r),
                         (select to_jsonb(x) from public.fiscal_regles x where id = r.id));
  return (select to_jsonb(x) - 'saisie_par' - 'verifiee_par' - 'retiree_par' from public.fiscal_regles x where id = r.id);
end;
$$;

create or replace function public.fiscal_regles_liste()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.exiger_permission('tax.view');
  return coalesce((select jsonb_agg(to_jsonb(r) - 'saisie_par' - 'verifiee_par' - 'retiree_par'
                                    order by r.statut = 'retiree', r.code, r.du desc)
                     from public.fiscal_regles r), '[]'::jsonb);
end;
$$;


-- 5. Séquences NCF autorisées --------------------------------------------------------------
-- {type_ncf, debut, fin, expire_le, autorisation, note} : telles que l'autorisation les donne
create or replace function public.fiscal_ajouter_sequence(p_sequence jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_type  text := upper(trim(coalesce(p_sequence ->> 'type_ncf', '')));
  v_debut bigint;
  v_fin   bigint;
  v_exp   date;
  v_aut   text := trim(coalesce(p_sequence ->> 'autorisation', ''));
  v_max   bigint;
  v_id    uuid;
begin
  perform public.exiger_permission('tax.manage');
  if v_type !~ '^[BE][0-9]{2}$' then
    perform public.erreur_metier('NCF_SEQUENCE_INVALID', 'Le type du NCF : B ou E suivi de 2 chiffres (par exemple B01).');
  end if;
  begin
    v_debut := (p_sequence ->> 'debut')::bigint;
    v_fin := (p_sequence ->> 'fin')::bigint;
    v_exp := nullif(p_sequence ->> 'expire_le', '')::date;
  exception when others then
    perform public.erreur_metier('NCF_SEQUENCE_INVALID', 'Début, fin ou échéance illisibles.');
  end;
  v_max := case when left(v_type, 1) = 'E' then 9999999999 else 99999999 end;
  if v_debut is null or v_fin is null or v_debut < 1 or v_fin < v_debut or v_fin > v_max then
    perform public.erreur_metier('NCF_SEQUENCE_INVALID', 'Le premier et le dernier numéro de la séquence autorisée (1 à ' || v_max || ').');
  end if;
  if length(v_aut) not between 1 and 120 then
    perform public.erreur_metier('NCF_SEQUENCE_INVALID', 'La référence de l''autorisation de la DGII.');
  end if;
  if exists (select 1 from public.fiscal_sequences_ncf s where s.statut = 'active' and s.type_ncf = v_type
                and int8range(s.debut, s.fin, '[]') && int8range(v_debut, v_fin, '[]')) then
    perform public.erreur_metier('NCF_SEQUENCE_OVERLAP', 'Une séquence active de ce type couvre déjà une partie de ces numéros.');
  end if;
  insert into public.fiscal_sequences_ncf (type_ncf, debut, fin, expire_le, autorisation, note, saisie_par)
  values (v_type, v_debut, v_fin, v_exp, v_aut, left(trim(coalesce(p_sequence ->> 'note', '')), 300), auth.uid())
  returning id into v_id;
  perform public.auditer('fiscal.sequence.saisie', 'fiscal_sequence', v_id::text, null,
                         (select to_jsonb(s) from public.fiscal_sequences_ncf s where id = v_id));
  return (select to_jsonb(s) - 'saisie_par' - 'retiree_par' from public.fiscal_sequences_ncf s where id = v_id);
end;
$$;

create or replace function public.fiscal_retirer_sequence(p_sequence uuid, p_motif text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  s public.fiscal_sequences_ncf;
begin
  perform public.exiger_permission('tax.manage');
  if length(trim(coalesce(p_motif, ''))) < 5 then
    perform public.erreur_metier('REASON_REQUIRED', 'Un motif d''au moins 5 caractères.');
  end if;
  select * into s from public.fiscal_sequences_ncf where id = p_sequence for update;
  if s.id is null or s.statut = 'retiree' then
    perform public.erreur_metier('NCF_SEQUENCE_INVALID', 'Séquence introuvable ou déjà retirée.');
  end if;
  perform set_config('goship.motif', trim(p_motif), true);
  update public.fiscal_sequences_ncf set statut = 'retiree', retiree_par = auth.uid(), retiree_le = now(),
         motif_retrait = trim(p_motif) where id = s.id;
  perform public.auditer('fiscal.sequence.retrait', 'fiscal_sequence', s.id::text, to_jsonb(s),
                         (select to_jsonb(x) from public.fiscal_sequences_ncf x where id = s.id));
  return (select to_jsonb(x) - 'saisie_par' - 'retiree_par' from public.fiscal_sequences_ncf x where id = s.id);
end;
$$;

-- Les séquences et leur usage : NCF notés (ventes et annulés), dernier, numéros sautés
create or replace function public.fiscal_sequences()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.exiger_permission('tax.view');
  return coalesce((
    select jsonb_agg(jsonb_build_object(
             'id', s.id, 'type_ncf', s.type_ncf, 'debut', s.debut, 'fin', s.fin,
             'premier_ncf', public.fiscal_ncf_ecrire(s.type_ncf, s.debut),
             'dernier_ncf_autorise', public.fiscal_ncf_ecrire(s.type_ncf, s.fin),
             'expire_le', s.expire_le, 'expiree', s.expire_le is not null and s.expire_le < public.compta_aujourdhui(),
             'autorisation', s.autorisation, 'note', s.note, 'statut', s.statut, 'motif_retrait', s.motif_retrait,
             'utilises', u.utilises, 'restants', s.fin - s.debut + 1 - u.utilises,
             'dernier_utilise', case when u.dernier is not null then public.fiscal_ncf_ecrire(s.type_ncf, u.dernier) end,
             'sautes', case when u.dernier is null then 0 else (u.dernier - s.debut + 1) - u.utilises end)
           order by s.statut, s.type_ncf, s.debut)
      from public.fiscal_sequences_ncf s
      cross join lateral (
        select count(distinct n) as utilises, max(n) as dernier
          from (select public.fiscal_ncf_numero(v.ncf) as n from public.fiscal_ventes v
                 where left(v.ncf, 3) = s.type_ncf
                union all
                select public.fiscal_ncf_numero(a.ncf) from public.fiscal_ncf_annules a
                 where left(a.ncf, 3) = s.type_ncf) x
         where x.n between s.debut and s.fin) u), '[]'::jsonb);
end;
$$;


-- 6. Données fiscales des achats (606, 609) -----------------------------------------------
-- Noter (ou corriger) les données fiscales d'une facture fournisseur ou d'une dépense
-- approuvée : {ncf, ncf_modifie, rnc_fournisseur, type_bien_service, montant_services,
-- montant_biens, itbis_facture, itbis_retenu, isr_type, isr_retenu, forme_paiement,
-- exterieur, pays, classification, note}. Montants dans la devise du document.
-- Corriger des données déjà notées demande un motif.
create or replace function public.fiscal_noter_achat(p_source_type text, p_source_id uuid, p_champs jsonb,
                                                     p_motif text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_jour  date;
  v_avant public.fiscal_achats;
  v_ncf   text := public.fiscal_normaliser(p_champs ->> 'ncf');
  v_mod   text := public.fiscal_normaliser(p_champs ->> 'ncf_modifie');
  v_rnc   text := public.fiscal_normaliser(p_champs ->> 'rnc_fournisseur');
  v_tbs   text := trim(coalesce(p_champs ->> 'type_bien_service', ''));
  v_isrt  text := trim(coalesce(p_champs ->> 'isr_type', ''));
  v_forme text := trim(coalesce(p_champs ->> 'forme_paiement', ''));
  v_class text := coalesce(nullif(p_champs ->> 'classification', ''), 'gravable');
  v_ext   boolean := coalesce((p_champs ->> 'exterieur')::boolean, false);
  v_id    uuid;
begin
  perform public.exiger_permission('tax.manage');
  if p_source_type = 'facture_fournisseur' then
    select f.date_facture into v_jour from public.factures_fournisseurs f where f.id = p_source_id and f.statut <> 'annulee';
    if v_rnc = '' then
      select public.fiscal_normaliser(s.identifiant_fiscal) into v_rnc
        from public.factures_fournisseurs f join public.fournisseurs s on s.id = f.fournisseur_id where f.id = p_source_id;
    end if;
  elsif p_source_type = 'depense' then
    select d.date_depense into v_jour from public.depenses d where d.id = p_source_id and d.statut = 'approuvee';
    if v_rnc = '' then
      select public.fiscal_normaliser(s.identifiant_fiscal) into v_rnc
        from public.depenses d join public.fournisseurs s on s.id = d.fournisseur_id where d.id = p_source_id;
    end if;
  else
    perform public.erreur_metier('SOURCE_UNKNOWN', 'Un achat : facture fournisseur ou dépense.');
  end if;
  if v_jour is null then
    perform public.erreur_metier('SOURCE_UNKNOWN', 'Achat introuvable, annulé, ou dépense pas encore approuvée.');
  end if;
  perform public.fiscal_exiger_ouvert(v_jour);
  if v_ncf !~ '^[A-Z0-9]{0,19}$' or v_mod !~ '^[A-Z0-9]{0,19}$' then
    perform public.erreur_metier('NCF_INVALID', 'Un NCF ne contient que des lettres et des chiffres (19 au plus).');
  end if;
  if coalesce(v_rnc, '') !~ '^[A-Z0-9]{0,20}$' then
    perform public.erreur_metier('TAX_ID_INVALID', 'Un RNC ou une cédula : lettres et chiffres, 20 au plus.');
  end if;
  if v_tbs !~ '^([0-9]{2})?$' or v_forme !~ '^([0-9]{2})?$' or v_isrt !~ '^([0-9]{1,2})?$' then
    perform public.erreur_metier('FISCAL_CODE_INVALID', 'Les codes (type de bien ou service, forme de paiement, retenue) sont des chiffres.');
  end if;
  if v_class not in ('gravable', 'exonere', 'non_assujetti') then
    perform public.erreur_metier('FISCAL_CODE_INVALID', 'Classement : taxable, exonéré ou non assujetti.');
  end if;
  if v_ncf <> '' and exists (select 1 from public.fiscal_achats a
                              where a.ncf = v_ncf and a.rnc_fournisseur = coalesce(v_rnc, '')
                                and (a.source_type, a.source_id) <> (p_source_type, p_source_id)) then
    perform public.erreur_metier('NCF_DUPLICATE', 'Ce NCF de ce fournisseur est déjà noté sur un autre achat.');
  end if;
  select * into v_avant from public.fiscal_achats where source_type = p_source_type and source_id = p_source_id for update;
  if v_avant.id is not null then
    if length(trim(coalesce(p_motif, ''))) < 5 then
      perform public.erreur_metier('REASON_REQUIRED', 'Corriger des données fiscales déjà notées demande un motif (5 caractères au moins).');
    end if;
    perform set_config('goship.motif', trim(p_motif), true);
  end if;
  insert into public.fiscal_achats as a (source_type, source_id, ncf, ncf_modifie, rnc_fournisseur, type_bien_service,
         montant_services, montant_biens, itbis_facture, itbis_retenu, isr_type, isr_retenu, forme_paiement, exterieur,
         pays, classification, note, cree_par)
  values (p_source_type, p_source_id, v_ncf, v_mod, coalesce(v_rnc, ''), v_tbs,
          public.fiscal_lire_montant(p_champs, 'montant_services'), public.fiscal_lire_montant(p_champs, 'montant_biens'),
          public.fiscal_lire_montant(p_champs, 'itbis_facture'), public.fiscal_lire_montant(p_champs, 'itbis_retenu'),
          v_isrt, public.fiscal_lire_montant(p_champs, 'isr_retenu'), v_forme, v_ext,
          left(trim(coalesce(p_champs ->> 'pays', '')), 60), v_class, left(trim(coalesce(p_champs ->> 'note', '')), 300),
          auth.uid())
  on conflict (source_type, source_id) do update set
    ncf = excluded.ncf, ncf_modifie = excluded.ncf_modifie, rnc_fournisseur = excluded.rnc_fournisseur,
    type_bien_service = excluded.type_bien_service, montant_services = excluded.montant_services,
    montant_biens = excluded.montant_biens, itbis_facture = excluded.itbis_facture, itbis_retenu = excluded.itbis_retenu,
    isr_type = excluded.isr_type, isr_retenu = excluded.isr_retenu, forme_paiement = excluded.forme_paiement,
    exterieur = excluded.exterieur, pays = excluded.pays, classification = excluded.classification, note = excluded.note,
    modifie_par = auth.uid(), modifie_le = now()
  returning a.id into v_id;
  perform public.auditer(case when v_avant.id is null then 'fiscal.achat.saisie' else 'fiscal.achat.correction' end,
                         'fiscal_achat', v_id::text, to_jsonb(v_avant) - 'cree_par' - 'modifie_par',
                         (select to_jsonb(a) - 'cree_par' - 'modifie_par' from public.fiscal_achats a where id = v_id));
  return (select to_jsonb(a) - 'cree_par' - 'modifie_par' from public.fiscal_achats a where id = v_id);
end;
$$;


-- 7. Données fiscales des ventes (607) -----------------------------------------------------
-- {ncf, ncf_modifie, identifiant_client, type_identifiant, itbis_facture, classification, note}
-- Le NCF est celui que Goship a vraiment émis pour cette facture : jamais tiré d'une séquence.
create or replace function public.fiscal_noter_vente(p_facture uuid, p_champs jsonb, p_motif text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  f       public.factures;
  v_avant public.fiscal_ventes;
  v_ncf   text := public.fiscal_normaliser(p_champs ->> 'ncf');
  v_mod   text := public.fiscal_normaliser(p_champs ->> 'ncf_modifie');
  v_idc   text := public.fiscal_normaliser(p_champs ->> 'identifiant_client');
  v_tid   text := coalesce(p_champs ->> 'type_identifiant', '');
  v_class text := coalesce(nullif(p_champs ->> 'classification', ''), 'gravable');
  v_itbis numeric := public.fiscal_lire_montant(p_champs, 'itbis_facture');
  v_id    uuid;
  v_masque jsonb;
begin
  perform public.exiger_permission('tax.manage');
  select * into f from public.factures where id = p_facture;
  if f.id is null then
    perform public.erreur_metier('SOURCE_UNKNOWN', 'Facture introuvable.');
  end if;
  perform public.fiscal_exiger_ouvert((f.cree_le at time zone 'America/Santo_Domingo')::date);
  if v_ncf !~ '^[A-Z0-9]{0,19}$' or v_mod !~ '^[A-Z0-9]{0,19}$' then
    perform public.erreur_metier('NCF_INVALID', 'Un NCF ne contient que des lettres et des chiffres (19 au plus).');
  end if;
  if v_idc !~ '^[A-Z0-9]{0,20}$' then
    perform public.erreur_metier('TAX_ID_INVALID', 'Un RNC, une cédula ou un passeport : lettres et chiffres, 20 au plus.');
  end if;
  if v_tid not in ('', 'rnc', 'cedula', 'passeport') then
    perform public.erreur_metier('TAX_ID_INVALID', 'Type d''identifiant : RNC, cédula ou passeport.');
  end if;
  if v_class not in ('gravable', 'exonere', 'non_assujetti') then
    perform public.erreur_metier('FISCAL_CODE_INVALID', 'Classement : taxable, exonéré ou non assujetti.');
  end if;
  if v_itbis > f.montant_usd then
    perform public.erreur_metier('AMOUNT_INVALID', 'L''ITBIS ne dépasse pas le total de la facture.');
  end if;
  if v_ncf <> '' and exists (select 1 from public.fiscal_ventes v where v.ncf = v_ncf and v.facture_id <> p_facture) then
    perform public.erreur_metier('NCF_DUPLICATE', 'Ce NCF est déjà noté sur une autre facture.');
  end if;
  if v_ncf <> '' and exists (select 1 from public.fiscal_ncf_annules a where a.ncf = v_ncf) then
    perform public.erreur_metier('NCF_CANCELLED', 'Ce NCF a été annulé (608) : il ne sert plus.');
  end if;
  select * into v_avant from public.fiscal_ventes where facture_id = p_facture for update;
  if v_avant.id is not null then
    if length(trim(coalesce(p_motif, ''))) < 5 then
      perform public.erreur_metier('REASON_REQUIRED', 'Corriger des données fiscales déjà notées demande un motif (5 caractères au moins).');
    end if;
    perform set_config('goship.motif', trim(p_motif), true);
  end if;
  insert into public.fiscal_ventes as v (facture_id, ncf, ncf_modifie, identifiant_client, type_identifiant, itbis_facture,
         classification, note, cree_par)
  values (p_facture, v_ncf, v_mod, v_idc, v_tid, v_itbis, v_class, left(trim(coalesce(p_champs ->> 'note', '')), 300), auth.uid())
  on conflict (facture_id) do update set
    ncf = excluded.ncf, ncf_modifie = excluded.ncf_modifie, identifiant_client = excluded.identifiant_client,
    type_identifiant = excluded.type_identifiant, itbis_facture = excluded.itbis_facture,
    classification = excluded.classification, note = excluded.note, modifie_par = auth.uid(), modifie_le = now()
  returning v.id into v_id;
  -- Au journal, l'identifiant du client n'entre que masqué
  v_masque := (select to_jsonb(x) - 'cree_par' - 'modifie_par'
                      || jsonb_build_object('identifiant_client', public.fiscal_masquer(x.identifiant_client))
                 from public.fiscal_ventes x where id = v_id);
  perform public.auditer(case when v_avant.id is null then 'fiscal.vente.saisie' else 'fiscal.vente.correction' end,
                         'fiscal_vente', v_id::text,
                         case when v_avant.id is null then null
                              else to_jsonb(v_avant) - 'cree_par' - 'modifie_par'
                                   || jsonb_build_object('identifiant_client', public.fiscal_masquer(v_avant.identifiant_client)) end,
                         v_masque);
  return (select to_jsonb(x) - 'cree_par' - 'modifie_par' from public.fiscal_ventes x where id = v_id);
end;
$$;


-- 8. NCF annulés (608) ------------------------------------------------------------------------
-- {ncf, date_annulation, type_annulation, facture_id, note}. Un NCF annulé ne se modifie ni ne
-- s'efface ; un NCF encore porté par une facture active ne s'annule pas.
create or replace function public.fiscal_annuler_ncf(p_annulation jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ncf  text := public.fiscal_normaliser(p_annulation ->> 'ncf');
  v_type text := trim(coalesce(p_annulation ->> 'type_annulation', ''));
  v_jour date;
  v_fact uuid;
  v_id   uuid;
begin
  perform public.exiger_permission('tax.manage');
  if v_ncf !~ '^[A-Z0-9]{1,19}$' then
    perform public.erreur_metier('NCF_INVALID', 'Le NCF annulé : lettres et chiffres, 19 au plus.');
  end if;
  if v_type !~ '^[0-9]{2}$' then
    perform public.erreur_metier('FISCAL_CODE_INVALID', 'Le type d''annulation : 2 chiffres.');
  end if;
  begin
    v_jour := coalesce(nullif(p_annulation ->> 'date_annulation', '')::date, public.compta_aujourdhui());
    v_fact := nullif(p_annulation ->> 'facture_id', '')::uuid;
  exception when others then
    perform public.erreur_metier('DATE_INVALID', 'Date ou facture illisible.');
  end;
  perform public.fiscal_exiger_ouvert(v_jour);
  if exists (select 1 from public.fiscal_ncf_annules where ncf = v_ncf) then
    perform public.erreur_metier('NCF_ALREADY_CANCELLED', 'Ce NCF est déjà noté comme annulé.');
  end if;
  if exists (select 1 from public.fiscal_ventes v join public.factures f on f.id = v.facture_id
              where v.ncf = v_ncf and f.statut <> 'annulee') then
    perform public.erreur_metier('NCF_IN_USE', 'Ce NCF est porté par une facture active : annulez d''abord la facture.');
  end if;
  v_fact := coalesce(v_fact, (select v.facture_id from public.fiscal_ventes v where v.ncf = v_ncf));
  insert into public.fiscal_ncf_annules (ncf, date_annulation, type_annulation, facture_id, note, saisi_par)
  values (v_ncf, v_jour, v_type, v_fact, left(trim(coalesce(p_annulation ->> 'note', '')), 300), auth.uid())
  returning id into v_id;
  perform public.auditer('fiscal.ncf.annulation', 'fiscal_ncf_annule', v_id::text, null,
                         (select to_jsonb(a) - 'saisi_par' from public.fiscal_ncf_annules a where id = v_id));
  return (select to_jsonb(a) - 'saisi_par' from public.fiscal_ncf_annules a where id = v_id);
end;
$$;


-- 9. Revue du comptable ------------------------------------------------------------------------
-- Les douze mois d'une année et leur état
create or replace function public.fiscal_mois_liste(p_annee integer default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_annee integer := coalesce(p_annee, extract(year from public.compta_aujourdhui())::integer);
begin
  perform public.exiger_permission('tax.view');
  return (select jsonb_agg(jsonb_build_object(
                   'mois', g.mois, 'statut', coalesce(m.statut, 'brouillon'), 'comptable', coalesce(m.comptable, ''),
                   'revu_le', m.revu_le, 'note', coalesce(m.note, ''),
                   'mention', public.fiscal_mention(g.mois)) order by g.mois)
            from (select make_date(v_annee, n, 1) as mois from generate_series(1, 12) n) g
            left join public.fiscal_mois m on m.mois = g.mois);
end;
$$;

-- Noter que le comptable a revu un mois : son nom, la date de sa revue, une note.
-- Ce n'est pas une déclaration : rien n'est transmis.
create or replace function public.fiscal_marquer_revu(p_mois date, p_comptable text, p_revu_le date default null,
                                                      p_note text default '')
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_mois  date := public.fiscal_mois_de(p_mois);
  v_avant public.fiscal_mois;
begin
  perform public.exiger_permission('tax.manage');
  if p_mois is null then
    perform public.erreur_metier('DATE_INVALID', 'Le mois revu.');
  end if;
  if length(trim(coalesce(p_comptable, ''))) not between 3 and 120 then
    perform public.erreur_metier('ACCOUNTANT_REQUIRED', 'Le nom du comptable qui a revu ce mois.');
  end if;
  if coalesce(p_revu_le, public.compta_aujourdhui()) < v_mois then
    perform public.erreur_metier('DATE_INVALID', 'Une revue ne précède pas le mois revu.');
  end if;
  select * into v_avant from public.fiscal_mois where mois = v_mois for update;
  if v_avant.statut = 'revu' then
    perform public.erreur_metier('FISCAL_PERIOD_REVIEWED', 'Ce mois est déjà noté comme revu.');
  end if;
  insert into public.fiscal_mois (mois, statut, comptable, revu_le, note, note_par, note_le)
  values (v_mois, 'revu', trim(p_comptable), coalesce(p_revu_le, public.compta_aujourdhui()),
          left(trim(coalesce(p_note, '')), 500), auth.uid(), now())
  on conflict (mois) do update set statut = 'revu', comptable = excluded.comptable, revu_le = excluded.revu_le,
    note = excluded.note, note_par = excluded.note_par, note_le = excluded.note_le;
  perform public.auditer('fiscal.mois.revu', 'fiscal_mois', v_mois::text, to_jsonb(v_avant) - 'note_par',
                         (select to_jsonb(m) - 'note_par' from public.fiscal_mois m where mois = v_mois));
  return (select to_jsonb(m) - 'note_par' || jsonb_build_object('mention', public.fiscal_mention(v_mois))
            from public.fiscal_mois m where mois = v_mois);
end;
$$;

-- Rouvrir un mois revu (motif) : il redevient un brouillon
create or replace function public.fiscal_rouvrir_mois(p_mois date, p_motif text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_mois  date := public.fiscal_mois_de(p_mois);
  v_avant public.fiscal_mois;
begin
  perform public.exiger_permission('tax.manage');
  if length(trim(coalesce(p_motif, ''))) < 5 then
    perform public.erreur_metier('REASON_REQUIRED', 'Un motif d''au moins 5 caractères.');
  end if;
  select * into v_avant from public.fiscal_mois where mois = v_mois for update;
  if v_avant.statut is distinct from 'revu' then
    perform public.erreur_metier('FISCAL_PERIOD_OPEN', 'Ce mois n''est pas noté comme revu.');
  end if;
  perform set_config('goship.motif', trim(p_motif), true);
  update public.fiscal_mois set statut = 'brouillon', comptable = '', revu_le = null,
         note = left('Rouvert : ' || trim(p_motif), 500), note_par = auth.uid(), note_le = now()
   where mois = v_mois;
  perform public.auditer('fiscal.mois.reouverture', 'fiscal_mois', v_mois::text, to_jsonb(v_avant) - 'note_par',
                         (select to_jsonb(m) - 'note_par' from public.fiscal_mois m where mois = v_mois));
  return (select to_jsonb(m) - 'note_par' || jsonb_build_object('mention', public.fiscal_mention(v_mois))
            from public.fiscal_mois m where mois = v_mois);
end;
$$;


-- 10. Rapports et export -------------------------------------------------------------------------
-- Un avertissement : {code, gravite, message, source_type, source_id, reference}
create or replace function public.fiscal_avertir(p_code text, p_gravite text, p_message text,
                                                 p_source_type text default null, p_source_id text default null,
                                                 p_reference text default null)
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select jsonb_strip_nulls(jsonb_build_object('code', p_code, 'gravite', p_gravite, 'message', p_message,
                                              'source_type', p_source_type, 'source_id', p_source_id,
                                              'reference', p_reference))
$$;

-- Le rapport d'un mois, pour un format : 606, 607, 608 ou 609.
-- {format, mois, du, au, statut, mention, colonnes, lignes, totaux, avertissements, nb_lignes}
-- Aucune écriture : lecture seule.
create or replace function public.fiscal_rapport(p_format text, p_mois date)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_du      date := public.fiscal_mois_de(p_mois);
  v_au      date := (public.fiscal_mois_de(p_mois) + interval '1 month' - interval '1 day')::date;
  v_lignes  jsonb := '[]'::jsonb;
  v_avert   jsonb := '[]'::jsonb;
  v_cols    jsonb;
  v_totaux  jsonb := '{}'::jsonb;
  v_regle   public.fiscal_regles;
  v_seq     public.fiscal_sequences_ncf;
  v_sans_regle boolean := false;
  v_attendu numeric;
  r         record;
  v_dop     jsonb;
  v_ok      boolean;
begin
  perform public.exiger_permission('tax.view');
  if p_mois is null then
    perform public.erreur_metier('DATE_INVALID', 'Le mois du rapport.');
  end if;
  if p_format in ('612', '613') then
    perform public.erreur_metier('FORMAT_NOT_PREPARED',
      'Le ' || p_format || ' n''est pas préparé : son contenu et son applicabilité à Goship sont à confirmer par le comptable.');
  end if;
  if p_format is null or p_format not in ('606', '607', '608', '609') then
    perform public.erreur_metier('FORMAT_UNKNOWN', 'Formats préparés : 606, 607, 608, 609.');
  end if;

  if p_format in ('606', '609') then
    v_cols := case when p_format = '606' then jsonb_build_array(
        jsonb_build_array('rnc_fournisseur', 'RNC ou cédula'), jsonb_build_array('type_identifiant', 'Type d''identifiant'),
        jsonb_build_array('type_bien_service', 'Type de bien ou service'), jsonb_build_array('ncf', 'NCF'),
        jsonb_build_array('ncf_modifie', 'NCF modifié'), jsonb_build_array('date_comprobante', 'Date du comprobante'),
        jsonb_build_array('date_paiement', 'Date du paiement'), jsonb_build_array('montant_services_dop', 'Services (DOP)'),
        jsonb_build_array('montant_biens_dop', 'Biens (DOP)'), jsonb_build_array('total_dop', 'Total (DOP)'),
        jsonb_build_array('itbis_facture_dop', 'ITBIS facturé (DOP)'), jsonb_build_array('itbis_retenu_dop', 'ITBIS retenu (DOP)'),
        jsonb_build_array('isr_type', 'Type de retenue ISR'), jsonb_build_array('isr_retenu_dop', 'ISR retenu (DOP)'),
        jsonb_build_array('forme_paiement', 'Forme de paiement'), jsonb_build_array('fournisseur', 'Fournisseur'),
        jsonb_build_array('document', 'Document'), jsonb_build_array('devise', 'Devise'), jsonb_build_array('montant', 'Montant'))
      else jsonb_build_array(
        jsonb_build_array('fournisseur', 'Fournisseur'), jsonb_build_array('pays', 'Pays'),
        jsonb_build_array('type_bien_service', 'Type de bien ou service'), jsonb_build_array('date_comprobante', 'Date du document'),
        jsonb_build_array('date_paiement', 'Date du paiement'), jsonb_build_array('total_dop', 'Total (DOP)'),
        jsonb_build_array('isr_retenu_dop', 'ISR retenu (DOP)'), jsonb_build_array('document', 'Document'),
        jsonb_build_array('devise', 'Devise'), jsonb_build_array('montant', 'Montant')) end;
    for r in
      select x.*, a.id as fid, a.ncf, a.ncf_modifie, a.rnc_fournisseur, a.type_bien_service, a.montant_services, a.montant_biens,
             a.itbis_facture, a.itbis_retenu, a.isr_type, a.isr_retenu, a.forme_paiement, a.exterieur, a.pays, a.classification
        from (select 'facture_fournisseur'::text as source_type, f.id as source_id, f.date_facture as jour, f.montant, f.devise,
                     s.nom as fournisseur, public.fiscal_normaliser(s.identifiant_fiscal) as rnc_defaut, f.numero as document,
                     (select max(p.paye_le) from public.paiements_fournisseurs p
                       where p.facture_fournisseur_id = f.id and p.annule_le is null) as date_paiement
                from public.factures_fournisseurs f join public.fournisseurs s on s.id = f.fournisseur_id
               where f.statut <> 'annulee' and f.date_facture between v_du and v_au
              union all
              select 'depense', d.id, d.date_depense, d.montant, d.devise, coalesce(s.nom, d.beneficiaire),
                     public.fiscal_normaliser(coalesce(s.identifiant_fiscal, '')), d.reference, d.date_depense
                from public.depenses d left join public.fournisseurs s on s.id = d.fournisseur_id
               where d.statut = 'approuvee' and d.date_depense between v_du and v_au) x
        left join public.fiscal_achats a on a.source_type = x.source_type and a.source_id = x.source_id
       where coalesce(a.exterieur, false) = (p_format = '609')
       order by x.jour, x.fournisseur
    loop
      v_dop := jsonb_build_object(
        'montant_services_dop', public.fiscal_en_dop(r.montant_services, r.devise, r.jour),
        'montant_biens_dop', public.fiscal_en_dop(r.montant_biens, r.devise, r.jour),
        'total_dop', public.fiscal_en_dop(r.montant, r.devise, r.jour),
        'itbis_facture_dop', public.fiscal_en_dop(r.itbis_facture, r.devise, r.jour),
        'itbis_retenu_dop', public.fiscal_en_dop(r.itbis_retenu, r.devise, r.jour),
        'isr_retenu_dop', public.fiscal_en_dop(r.isr_retenu, r.devise, r.jour));
      -- jsonb_build_array : « tableau || objet || objet » ajouterait DEUX éléments
      v_lignes := v_lignes || jsonb_build_array(jsonb_build_object(
        'source_type', r.source_type, 'source_id', r.source_id, 'saisie', r.fid is not null,
        'rnc_fournisseur', coalesce(nullif(r.rnc_fournisseur, ''), r.rnc_defaut, ''),
        'type_identifiant', case public.fiscal_forme_identifiant(coalesce(nullif(r.rnc_fournisseur, ''), r.rnc_defaut))
                              when 'rnc' then '1' when 'cedula' then '2' else '' end,
        'type_bien_service', coalesce(r.type_bien_service, ''), 'ncf', coalesce(r.ncf, ''),
        'ncf_modifie', coalesce(r.ncf_modifie, ''), 'date_comprobante', r.jour, 'date_paiement', r.date_paiement,
        'isr_type', coalesce(r.isr_type, ''), 'forme_paiement', coalesce(r.forme_paiement, ''),
        'fournisseur', r.fournisseur, 'pays', coalesce(r.pays, ''), 'document', r.document, 'devise', r.devise,
        'montant', r.montant, 'classification', coalesce(r.classification, ''),
        'montant_services', coalesce(r.montant_services, 0), 'montant_biens', coalesce(r.montant_biens, 0),
        'itbis_facture', coalesce(r.itbis_facture, 0), 'itbis_retenu', coalesce(r.itbis_retenu, 0),
        'isr_retenu', coalesce(r.isr_retenu, 0), 'exterieur', coalesce(r.exterieur, false)) || v_dop);

      -- Les contrôles
      if r.fid is null then
        v_avert := v_avert || public.fiscal_avertir('DATA_MISSING', 'bloquant',
          'Données fiscales pas encore notées : ' || r.fournisseur || ', ' || coalesce(nullif(r.document, ''), 'sans référence') || '.',
          r.source_type, r.source_id::text, r.document);
        continue;
      end if;
      if (v_dop ->> 'total_dop') is null then
        v_avert := v_avert || public.fiscal_avertir('RATE_MISSING', 'bloquant',
          'Pas de taux de change vérifié en ' || r.devise || ' le ' || to_char(r.jour, 'DD/MM/YYYY') || ' : montants en DOP vides.',
          r.source_type, r.source_id::text, r.document);
      end if;
      if p_format = '606' then
        if coalesce(r.ncf, '') = '' then
          v_avert := v_avert || public.fiscal_avertir('NCF_MISSING', 'bloquant',
            'NCF du fournisseur non noté : ' || r.fournisseur || '.', r.source_type, r.source_id::text, r.document);
        elsif not public.fiscal_ncf_bien_forme(r.ncf) then
          v_avert := v_avert || public.fiscal_avertir('NCF_FORMAT', 'attention',
            'NCF « ' || r.ncf || ' » de forme inattendue (B + 10 chiffres, ou E + 12).', r.source_type, r.source_id::text, r.ncf);
        end if;
        if coalesce(nullif(r.rnc_fournisseur, ''), r.rnc_defaut, '') = '' then
          v_avert := v_avert || public.fiscal_avertir('TAX_ID_MISSING', 'bloquant',
            'RNC ou cédula du fournisseur manquant : ' || r.fournisseur || '.', r.source_type, r.source_id::text, r.document);
        elsif public.fiscal_forme_identifiant(coalesce(nullif(r.rnc_fournisseur, ''), r.rnc_defaut)) = '' then
          v_avert := v_avert || public.fiscal_avertir('TAX_ID_FORMAT', 'attention',
            'Identifiant « ' || coalesce(nullif(r.rnc_fournisseur, ''), r.rnc_defaut) || ' » : ni un RNC (9 chiffres) ni une cédula (11).',
            r.source_type, r.source_id::text, r.document);
        end if;
        if r.type_bien_service = '' then
          v_avert := v_avert || public.fiscal_avertir('CODE_MISSING', 'attention',
            'Type de bien ou service non noté : ' || r.fournisseur || '.', r.source_type, r.source_id::text, r.document);
        end if;
        if r.montant_services + r.montant_biens + r.itbis_facture <> r.montant then
          v_avert := v_avert || public.fiscal_avertir('AMOUNT_MISMATCH', 'attention',
            'Services + biens + ITBIS (' || (r.montant_services + r.montant_biens + r.itbis_facture) || ') ne font pas le total du document ('
            || r.montant || ' ' || r.devise || ').', r.source_type, r.source_id::text, r.document);
        end if;
        if r.classification = 'gravable' then
          v_regle := public.fiscal_regle_applicable('ITBIS', r.jour);
          if v_regle.id is null then
            v_sans_regle := true;
          elsif v_regle.nature = 'pourcent' then
            v_attendu := round((r.montant_services + r.montant_biens) * v_regle.valeur / 100, 2);
            if abs(v_attendu - r.itbis_facture) > 0.01 then
              v_avert := v_avert || public.fiscal_avertir('ITBIS_DIFFERS', 'attention',
                'ITBIS noté ' || r.itbis_facture || ', la règle vérifiée « ITBIS » donne ' || v_attendu || ' ' || r.devise || '.',
                r.source_type, r.source_id::text, r.document);
            end if;
          end if;
        end if;
      else
        if coalesce(r.pays, '') = '' then
          v_avert := v_avert || public.fiscal_avertir('COUNTRY_MISSING', 'attention',
            'Pays du fournisseur étranger non noté : ' || r.fournisseur || '.', r.source_type, r.source_id::text, r.document);
        end if;
      end if;
    end loop;
    -- Les achats du mois sans données notées sont dans le 606 jusqu'à ce qu'on les note (le
    -- 609 ne connaît que ceux qu'on a dits « à l'étranger »)

  elsif p_format = '607' then
    v_cols := jsonb_build_array(
      jsonb_build_array('identifiant_client', 'RNC ou cédula du client'), jsonb_build_array('type_identifiant', 'Type d''identifiant'),
      jsonb_build_array('ncf', 'NCF'), jsonb_build_array('ncf_modifie', 'NCF modifié'),
      jsonb_build_array('date_comprobante', 'Date du comprobante'), jsonb_build_array('montant_facture_dop', 'Montant facturé (DOP)'),
      jsonb_build_array('itbis_facture_dop', 'ITBIS facturé (DOP)'), jsonb_build_array('facture', 'Facture'),
      jsonb_build_array('client', 'Client'), jsonb_build_array('montant_usd', 'Total (USD)'),
      jsonb_build_array('classification', 'Classement'));
    for r in
      select f.id as facture_id, f.numero, f.montant_usd, (f.cree_le at time zone 'America/Santo_Domingo')::date as jour,
             c.code as client, v.id as fid, v.ncf, v.ncf_modifie, v.identifiant_client, v.type_identifiant, v.itbis_facture,
             v.classification
        from public.factures f
        left join public.clients c on c.id = f.client_id
        left join public.fiscal_ventes v on v.facture_id = f.id
       where f.statut <> 'annulee'
         and (f.cree_le at time zone 'America/Santo_Domingo')::date between v_du and v_au
       order by f.cree_le
    loop
      v_lignes := v_lignes || jsonb_build_object(
        'source_type', 'facture', 'source_id', r.facture_id, 'saisie', r.fid is not null,
        'identifiant_client', coalesce(r.identifiant_client, ''),
        'type_identifiant', case coalesce(r.type_identifiant, '') when 'rnc' then '1' when 'cedula' then '2'
                                 when 'passeport' then '3' else '' end,
        'type_identifiant_nom', coalesce(r.type_identifiant, ''),
        'ncf', coalesce(r.ncf, ''), 'ncf_modifie', coalesce(r.ncf_modifie, ''), 'date_comprobante', r.jour,
        'montant_facture_dop', public.fiscal_en_dop(r.montant_usd - coalesce(r.itbis_facture, 0), 'USD', r.jour),
        'itbis_facture_dop', public.fiscal_en_dop(coalesce(r.itbis_facture, 0), 'USD', r.jour),
        'itbis_facture', coalesce(r.itbis_facture, 0),
        'facture', r.numero, 'client', coalesce(r.client, ''), 'montant_usd', r.montant_usd,
        'classification', coalesce(r.classification, ''));
      if public.fiscal_en_dop(r.montant_usd, 'USD', r.jour) is null then
        v_avert := v_avert || public.fiscal_avertir('RATE_MISSING', 'bloquant',
          'Pas de taux de change vérifié en USD le ' || to_char(r.jour, 'DD/MM/YYYY') || ' : montants en DOP vides.',
          'facture', r.facture_id::text, r.numero);
      end if;
      if coalesce(r.ncf, '') = '' then
        v_avert := v_avert || public.fiscal_avertir('NCF_MISSING', 'bloquant',
          'NCF non noté pour la facture ' || coalesce(r.numero, '') || '.', 'facture', r.facture_id::text, r.numero);
        continue;
      end if;
      if not public.fiscal_ncf_bien_forme(r.ncf) then
        v_avert := v_avert || public.fiscal_avertir('NCF_FORMAT', 'attention',
          'NCF « ' || r.ncf || ' » de forme inattendue (B + 10 chiffres, ou E + 12).', 'facture', r.facture_id::text, r.ncf);
      else
        v_seq := public.fiscal_sequence_de(r.ncf);
        if v_seq.id is null then
          v_avert := v_avert || public.fiscal_avertir('NCF_OUT_OF_SEQUENCE', 'bloquant',
            'NCF « ' || r.ncf || ' » hors de toute séquence autorisée enregistrée.', 'facture', r.facture_id::text, r.ncf);
        elsif v_seq.expire_le is not null and r.jour > v_seq.expire_le then
          v_avert := v_avert || public.fiscal_avertir('NCF_SEQUENCE_EXPIRED', 'bloquant',
            'NCF « ' || r.ncf || ' » émis après l''échéance de sa séquence (' || to_char(v_seq.expire_le, 'DD/MM/YYYY') || ').',
            'facture', r.facture_id::text, r.ncf);
        end if;
      end if;
      if left(r.ncf, 3) in ('B01', 'E31') and coalesce(r.identifiant_client, '') = '' then
        v_avert := v_avert || public.fiscal_avertir('TAX_ID_MISSING', 'bloquant',
          'NCF de crédit fiscal sans RNC ou cédula du client (facture ' || coalesce(r.numero, '') || ').',
          'facture', r.facture_id::text, r.ncf);
      end if;
      if coalesce(r.identifiant_client, '') <> '' and r.type_identifiant in ('rnc', 'cedula')
         and public.fiscal_forme_identifiant(r.identifiant_client) <> r.type_identifiant then
        v_avert := v_avert || public.fiscal_avertir('TAX_ID_FORMAT', 'attention',
          'Identifiant du client de forme inattendue pour un ' || case r.type_identifiant when 'rnc' then 'RNC (9 chiffres)'
          else 'cédula (11 chiffres)' end || ' (facture ' || coalesce(r.numero, '') || ').', 'facture', r.facture_id::text, r.numero);
      end if;
      if r.classification = 'gravable' then
        v_regle := public.fiscal_regle_applicable('ITBIS', r.jour);
        if v_regle.id is null then
          v_sans_regle := true;
        elsif r.itbis_facture = 0 then
          v_avert := v_avert || public.fiscal_avertir('ITBIS_ZERO', 'attention',
            'Facture ' || coalesce(r.numero, '') || ' classée taxable, sans ITBIS noté.', 'facture', r.facture_id::text, r.numero);
        end if;
      end if;
    end loop;
    -- Les numéros sautés des séquences employées ce mois-ci
    for r in
      select s.type_ncf, s.debut, u.dernier, u.utilises
        from public.fiscal_sequences_ncf s
        cross join lateral (
          select count(distinct n) as utilises, max(n) as dernier
            from (select public.fiscal_ncf_numero(v.ncf) as n from public.fiscal_ventes v where left(v.ncf, 3) = s.type_ncf
                  union all
                  select public.fiscal_ncf_numero(a.ncf) from public.fiscal_ncf_annules a where left(a.ncf, 3) = s.type_ncf) x
           where x.n between s.debut and s.fin) u
       where s.statut = 'active' and u.dernier is not null and (u.dernier - s.debut + 1) > u.utilises
         and exists (select 1 from public.fiscal_ventes v join public.factures f on f.id = v.facture_id
                      where (public.fiscal_sequence_de(v.ncf)).id = s.id
                        and (f.cree_le at time zone 'America/Santo_Domingo')::date between v_du and v_au)
    loop
      v_avert := v_avert || public.fiscal_avertir('NCF_GAP', 'attention',
        ((r.dernier - r.debut + 1) - r.utilises) || ' numéro(s) de la séquence ' || r.type_ncf
        || ' sauté(s) avant ' || public.fiscal_ncf_ecrire(r.type_ncf, r.dernier) || ' (ni vendu ni annulé).',
        null, null, r.type_ncf);
    end loop;

  else -- 608
    v_cols := jsonb_build_array(
      jsonb_build_array('ncf', 'NCF'), jsonb_build_array('date_comprobante', 'Date du comprobante'),
      jsonb_build_array('date_annulation', 'Date d''annulation'), jsonb_build_array('type_annulation', 'Type d''annulation'),
      jsonb_build_array('facture', 'Facture'), jsonb_build_array('note', 'Note'));
    for r in
      select a.id, a.ncf, a.date_annulation, a.type_annulation, a.note, f.numero,
             (f.cree_le at time zone 'America/Santo_Domingo')::date as jour
        from public.fiscal_ncf_annules a left join public.factures f on f.id = a.facture_id
       where a.date_annulation between v_du and v_au
       order by a.date_annulation, a.ncf
    loop
      v_lignes := v_lignes || jsonb_build_object('source_type', 'ncf_annule', 'source_id', r.id, 'ncf', r.ncf,
        'date_comprobante', r.jour, 'date_annulation', r.date_annulation, 'type_annulation', r.type_annulation,
        'facture', coalesce(r.numero, ''), 'note', r.note);
      if not public.fiscal_ncf_bien_forme(r.ncf) then
        v_avert := v_avert || public.fiscal_avertir('NCF_FORMAT', 'attention',
          'NCF « ' || r.ncf || ' » de forme inattendue (B + 10 chiffres, ou E + 12).', 'ncf_annule', r.id::text, r.ncf);
      elsif (public.fiscal_sequence_de(r.ncf)).id is null then
        v_avert := v_avert || public.fiscal_avertir('NCF_OUT_OF_SEQUENCE', 'attention',
          'NCF annulé « ' || r.ncf || ' » hors de toute séquence autorisée enregistrée.', 'ncf_annule', r.id::text, r.ncf);
      end if;
    end loop;
    -- Une facture annulée ce mois-ci qui portait un NCF : son annulation doit être notée
    for r in
      select f.id, f.numero, v.ncf from public.factures f join public.fiscal_ventes v on v.facture_id = f.id
       where f.statut = 'annulee' and v.ncf <> ''
         and (coalesce(f.annulee_le, f.cree_le) at time zone 'America/Santo_Domingo')::date between v_du and v_au
         and not exists (select 1 from public.fiscal_ncf_annules a where a.ncf = v.ncf)
    loop
      v_avert := v_avert || public.fiscal_avertir('NCF_ANNULATION_MISSING', 'bloquant',
        'La facture ' || coalesce(r.numero, '') || ' a été annulée ; son NCF « ' || r.ncf || ' » n''est pas noté comme annulé.',
        'facture', r.id::text, r.ncf);
    end loop;
  end if;

  if v_sans_regle then
    v_avert := v_avert || public.fiscal_avertir('ITBIS_RULE_MISSING', 'attention',
      'Aucune règle « ITBIS » vérifiée pour ce mois : l''ITBIS n''a pas été contrôlé.');
  end if;
  if not exists (select 1 from public.fiscal_mois where mois = v_du and statut = 'revu') then
    v_avert := v_avert || public.fiscal_avertir('NOT_REVIEWED', 'info', 'Ce mois n''a pas encore été revu par le comptable.');
  end if;

  -- Les totaux en DOP (seulement des lignes converties) et le nombre de lignes
  select coalesce(jsonb_object_agg(k, s), '{}'::jsonb) into v_totaux
    from (select e.key as k, sum((e.value)::text::numeric) as s
            from jsonb_array_elements(v_lignes) l, jsonb_each(l) e
           where e.key like '%\_dop' and jsonb_typeof(e.value) = 'number'
           group by e.key) t;

  return jsonb_build_object(
    'format', p_format, 'mois', v_du, 'du', v_du, 'au', v_au,
    'statut', coalesce((select statut from public.fiscal_mois where mois = v_du), 'brouillon'),
    'mention', public.fiscal_mention(v_du),
    'colonnes', v_cols, 'lignes', v_lignes, 'nb_lignes', jsonb_array_length(v_lignes), 'totaux', v_totaux,
    'avertissements', v_avert,
    'bloquants', (select count(*) from jsonb_array_elements(v_avert) a where a ->> 'gravite' = 'bloquant'));
end;
$$;

-- L'export : le même rapport, et la trace de qui l'a exporté (journal_audit)
create or replace function public.fiscal_exporter(p_format text, p_mois date)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v jsonb;
begin
  perform public.exiger_permission('tax.view');
  v := public.fiscal_rapport(p_format, p_mois);
  perform public.auditer('fiscal.export', 'fiscal_rapport', p_format || ':' || to_char(public.fiscal_mois_de(p_mois), 'YYYY-MM'),
                         null, jsonb_build_object('format', p_format, 'mois', v ->> 'mois', 'statut', v ->> 'statut',
                                                  'lignes', v -> 'nb_lignes', 'avertissements', jsonb_array_length(v -> 'avertissements'),
                                                  'bloquants', v -> 'bloquants'));
  return v || jsonb_build_object('exporte_le', now());
end;
$$;


-- 11. Droits -------------------------------------------------------------------------------
revoke execute on function public.fiscal_mois_de(date) from public, anon, authenticated;
revoke execute on function public.fiscal_exiger_ouvert(date) from public, anon, authenticated;
revoke execute on function public.fiscal_normaliser(text) from public, anon, authenticated;
revoke execute on function public.fiscal_ncf_bien_forme(text) from public, anon, authenticated;
revoke execute on function public.fiscal_ncf_numero(text) from public, anon, authenticated;
revoke execute on function public.fiscal_ncf_ecrire(text, bigint) from public, anon, authenticated;
revoke execute on function public.fiscal_sequence_de(text) from public, anon, authenticated;
revoke execute on function public.fiscal_forme_identifiant(text) from public, anon, authenticated;
revoke execute on function public.fiscal_masquer(text) from public, anon, authenticated;
revoke execute on function public.fiscal_en_dop(numeric, text, date) from public, anon, authenticated;
revoke execute on function public.fiscal_regle_applicable(text, date) from public, anon, authenticated;
revoke execute on function public.fiscal_lire_montant(jsonb, text) from public, anon, authenticated;
revoke execute on function public.fiscal_mention(date) from public, anon, authenticated;
revoke execute on function public.fiscal_sans_effacement() from public, anon, authenticated;
revoke execute on function public.fiscal_avertir(text, text, text, text, text, text) from public, anon, authenticated;

revoke execute on function public.fiscal_etat() from public, anon;
revoke execute on function public.fiscal_saisir_regle(jsonb) from public, anon;
revoke execute on function public.fiscal_verifier_regle(uuid, text) from public, anon;
revoke execute on function public.fiscal_retirer_regle(uuid, text) from public, anon;
revoke execute on function public.fiscal_regles_liste() from public, anon;
revoke execute on function public.fiscal_ajouter_sequence(jsonb) from public, anon;
revoke execute on function public.fiscal_retirer_sequence(uuid, text) from public, anon;
revoke execute on function public.fiscal_sequences() from public, anon;
revoke execute on function public.fiscal_noter_achat(text, uuid, jsonb, text) from public, anon;
revoke execute on function public.fiscal_noter_vente(uuid, jsonb, text) from public, anon;
revoke execute on function public.fiscal_annuler_ncf(jsonb) from public, anon;
revoke execute on function public.fiscal_mois_liste(integer) from public, anon;
revoke execute on function public.fiscal_marquer_revu(date, text, date, text) from public, anon;
revoke execute on function public.fiscal_rouvrir_mois(date, text) from public, anon;
revoke execute on function public.fiscal_rapport(text, date) from public, anon;
revoke execute on function public.fiscal_exporter(text, date) from public, anon;
grant execute on function public.fiscal_etat() to authenticated;
grant execute on function public.fiscal_saisir_regle(jsonb) to authenticated;
grant execute on function public.fiscal_verifier_regle(uuid, text) to authenticated;
grant execute on function public.fiscal_retirer_regle(uuid, text) to authenticated;
grant execute on function public.fiscal_regles_liste() to authenticated;
grant execute on function public.fiscal_ajouter_sequence(jsonb) to authenticated;
grant execute on function public.fiscal_retirer_sequence(uuid, text) to authenticated;
grant execute on function public.fiscal_sequences() to authenticated;
grant execute on function public.fiscal_noter_achat(text, uuid, jsonb, text) to authenticated;
grant execute on function public.fiscal_noter_vente(uuid, jsonb, text) to authenticated;
grant execute on function public.fiscal_annuler_ncf(jsonb) to authenticated;
grant execute on function public.fiscal_mois_liste(integer) to authenticated;
grant execute on function public.fiscal_marquer_revu(date, text, date, text) to authenticated;
grant execute on function public.fiscal_rouvrir_mois(date, text) to authenticated;
grant execute on function public.fiscal_rapport(text, date) to authenticated;
grant execute on function public.fiscal_exporter(text, date) to authenticated;


-- 12. Contrôle ---------------------------------------------------------------------------
-- tables : 6 ; regles_posees : 0 ; ouvertes_aux_visiteurs : false ; tables_fermees : true
select (select count(*) from pg_tables where schemaname = 'public' and tablename in
         ('fiscal_regles', 'fiscal_sequences_ncf', 'fiscal_achats', 'fiscal_ventes', 'fiscal_ncf_annules', 'fiscal_mois')) as tables,
       (select count(*) from public.fiscal_regles where saisie_par is null) as regles_posees,
       (has_function_privilege('anon', 'public.fiscal_rapport(text, date)', 'execute')
        or has_function_privilege('anon', 'public.fiscal_noter_vente(uuid, jsonb, text)', 'execute')) as ouvertes_aux_visiteurs,
       not has_table_privilege('authenticated', 'public.fiscal_ventes', 'select') as tables_fermees;
