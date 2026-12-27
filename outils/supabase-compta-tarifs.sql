-- =============================================================================
-- Goship Express — centre comptable, Phase 2 : tarifs, promotion et coût du
-- transporteur (01/12/2026)
--
-- À exécuter une fois : Supabase > SQL Editor > New query > coller tout ce
-- fichier (bouton « Copy raw file » sur GitHub) > Run. Il AJOUTE deux tables et
-- des fonctions, et redéfinit tarifs() : sans promotion allumée, le tarif reste
-- 5 $/lb, exactement comme avant. Il ne touche à aucun colis, facture ni paiement
-- déjà enregistré, et se relance autant de fois qu'on veut.
--
-- Ordre d'installation : après supabase-compta.sql (outils/migrations.txt).
-- ATTENTION : relancer supabase-services.sql remet tarifs() à 5 $ fixes ; relancez
-- alors ce fichier après lui (règle de la chaîne : relancer l'un impose de relancer
-- ceux qui le suivent).
--
-- Décisions du propriétaire (01/12/2026) :
--   * Le tarif normal est 5 $/lb. La promotion (4,90 $/lb, ou un autre prix) n'a pas
--     de date fixée d'avance : l'administrateur l'ALLUME quand il veut, avec ou sans
--     date de fin (incluse, jour de Santo Domingo), la CHANGE ou l'ÉTEINT à tout
--     moment. Tant qu'elle est allumée, tout nouveau colis prend ce tarif. Le tarif
--     se change toujours colis par colis dans le formulaire (invoices.edit), comme avant.
--   * Le transporteur facture GoShip colis par colis : 169 DOP/lb, pour Haïti comme
--     pour la République dominicaine, en aérien. Le maritime se fait sur devis : aucun
--     coût automatique, le coût sera saisi (« à saisir »).
--   * L'émission de la facture d'un colis fixe son instantané comptable (compta_envois).
--     Le revenu, lui, se compte à l'ENCAISSEMENT (décision du même jour, précisée après :
--     supabase-compta-clients.sql) ; la créance du client est suivie dès la facture.
--
-- Les règles, toutes ici :
--   * Le poids n'est JAMAIS arrondi à la livre : produit = round(poids × tarif, 2)
--     (prix_transport, inchangée), coût = round(poids × tarif transporteur, 2). Le
--     poids est celui du colis (colis.poids_lb, au centième de livre), jamais modifié.
--   * Un tarif (promotion ou transporteur) ne se modifie ni ne s'efface : on l'arrête
--     (sa fin est avancée à maintenant) et on en crée un autre. L'historique reste.
--   * L'instantané d'un colis (compta_envois) est pris une fois, à la première facture
--     qui porte ce colis : poids, tarif client, promotion, produit en USD, tarif et
--     coût du transporteur en DOP, date de facturation. Il ne change plus (une facture
--     regroupée ne fait que mettre à jour la facture qui le porte). Un tarif changé
--     plus tard ne change aucun instantané.
--   * Cet instantané ne fait JAMAIS échouer une facture : une erreur va dans
--     compta_anomalies (code et message, aucune donnée client).
--   * Les écritures comptables (produit, créance, coût) naîtront de ces instantanés
--     en Phase 3, avec le cycle de vie des factures (annulation, regroupement,
--     paiements). Rien n'est publié ici.
--
-- Contenu :
--    1. garde
--    2. les tarifs (table tarifs_livre) et leurs règles
--    3. le tarif en vigueur : tarif_client_en_vigueur, tarifs() redéfinie,
--       tarif_transporteur, calcul_envoi
--    4. allumer, éteindre la promotion ; régler le tarif du transporteur
--    5. l'instantané comptable d'un colis à sa facture (compta_envois)
--    6. lectures
--    7. droits
--    8. contrôle
-- =============================================================================


-- 1. Garde ------------------------------------------------------------------------
do $garde$
begin
  if to_regprocedure('public.compta_publier_ecriture(uuid)') is null then
    raise exception 'Installez d''abord supabase-compta.sql (outils/migrations.txt).';
  end if;
end
$garde$;


-- 2. Les tarifs ----------------------------------------------------------------------
-- nature : promotion_client (USD par livre, remplace le tarif normal pour tous les
-- nouveaux colis) ; transporteur (ce que le transporteur facture à GoShip, par livre).
-- pays_destination, service : vides = tous. debut inclus, fin exclue, vide = sans fin.
create table if not exists public.tarifs_livre (
  id               uuid primary key default gen_random_uuid(),
  nature           text not null check (nature in ('promotion_client', 'transporteur')),
  devise           text not null references public.compta_devises (code),
  par_livre        numeric(12, 4) not null check (par_livre > 0 and par_livre < 100000),
  pays_destination text check (pays_destination in ('HT', 'DO', 'US')),
  service          text check (service in ('aerien', 'maritime', 'terrestre')),
  debut            timestamptz not null,
  fin              timestamptz,
  motif            text not null default '' check (length(motif) <= 300),
  cree_par         uuid,
  cree_le          timestamptz not null default now(),
  arrete_par       uuid,
  arrete_le        timestamptz,
  constraint tarifs_livre_periode check (fin is null or fin > debut),
  -- Une promotion est un prix client : en dollars, au centime, sans portée partielle
  -- (décision du propriétaire : globale)
  constraint tarifs_livre_promotion check (nature <> 'promotion_client'
    or (devise = 'USD' and round(par_livre, 2) = par_livre and pays_destination is null and service is null))
);
create index if not exists tarifs_livre_recherche_idx on public.tarifs_livre (nature, debut desc);

-- Le tarif du transporteur confirmé par le propriétaire le 01/12/2026 : 169 DOP/lb,
-- Haïti et République dominicaine, aérien. Posé une seule fois (relancer ce fichier
-- n'en ajoute pas).
insert into public.tarifs_livre (nature, devise, par_livre, pays_destination, service, debut, motif)
select 'transporteur', 'DOP', 169, p, 'aerien', timestamptz '2000-01-01 00:00:00+00',
       'Tarif du transporteur confirmé par le propriétaire le 01/12/2026 (colis par colis)'
  from unnest(array['HT', 'DO']) p
 where not exists (select 1 from public.tarifs_livre where nature = 'transporteur');

-- Un tarif ne change pas : seule sa fin peut être avancée (on l'arrête), jamais dans
-- le passé, et jamais celle d'un tarif déjà terminé. Il ne s'efface pas. Deux tarifs
-- de même nature et de même portée ne se chevauchent pas.
create or replace function public.tarifs_livre_regles()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    perform public.erreur_metier('TARIFF_LOCKED', 'Un tarif ne s''efface pas : on l''arrête.');
  end if;
  if tg_op = 'UPDATE' then
    if (new.nature, new.devise, new.par_livre, new.pays_destination, new.service, new.debut, new.motif,
        new.cree_par, new.cree_le)
       is distinct from
       (old.nature, old.devise, old.par_livre, old.pays_destination, old.service, old.debut, old.motif,
        old.cree_par, old.cree_le) then
      perform public.erreur_metier('TARIFF_LOCKED', 'Un tarif ne se modifie pas : arrêtez-le et créez-en un autre.');
    end if;
    if new.fin is distinct from old.fin
       and ((old.fin is not null and old.fin <= now())
            or new.fin is null
            or (old.fin is not null and new.fin > old.fin)
            or new.fin < now() - interval '1 minute') then
      perform public.erreur_metier('TARIFF_LOCKED', 'Un tarif ne s''arrête que maintenant ou plus tôt que prévu, jamais dans le passé.');
    end if;
  end if;
  if exists (select 1 from public.tarifs_livre t
              where t.id <> new.id and t.nature = new.nature
                and t.pays_destination is not distinct from new.pays_destination
                and t.service is not distinct from new.service
                and tstzrange(t.debut, t.fin) && tstzrange(new.debut, new.fin)) then
    perform public.erreur_metier('TARIFF_OVERLAP', 'Un autre tarif couvre déjà cette période : arrêtez-le d''abord.');
  end if;
  return new;
end;
$$;

drop trigger if exists tarifs_livre_regles on public.tarifs_livre;
create trigger tarifs_livre_regles
  before insert or update or delete on public.tarifs_livre
  for each row execute function public.tarifs_livre_regles();

alter table public.tarifs_livre enable row level security;
revoke all on public.tarifs_livre from public, anon, authenticated;


-- 3. Le tarif en vigueur -----------------------------------------------------------------
-- Le tarif normal de la maison : la seule constante (comme le frais de service). Sa
-- copie démo est TARIF_LB_DEFAUT (assets/js/api.js).
create or replace function public.tarif_normal()
returns numeric
language sql
immutable
set search_path = ''
as $$
  select 5::numeric
$$;

-- La promotion en vigueur à un instant, ou rien.
create or replace function public.promotion_en_vigueur(p_moment timestamptz default now())
returns public.tarifs_livre
language sql
stable
security definer
set search_path = ''
as $$
  select t.* from public.tarifs_livre t
   where t.nature = 'promotion_client' and t.debut <= p_moment and (t.fin is null or t.fin > p_moment)
   order by t.debut desc limit 1
$$;

-- Le tarif client d'un nouveau colis à un instant : la promotion allumée, sinon 5 $.
-- Lu par tout compte connecté (tarifs()) : jamais le motif interne d'une promotion.
create or replace function public.tarif_client_en_vigueur(p_moment timestamptz default now())
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'par_livre', coalesce(p.par_livre::numeric(10, 2), public.tarif_normal()),
    'normal', public.tarif_normal(),
    'promotion', case when p.id is null then null else jsonb_build_object(
      'id', p.id, 'par_livre', p.par_livre::numeric(10, 2), 'debut', p.debut, 'fin', p.fin,
      -- la fin est exclue : le dernier jour de la promotion, en jours de Santo Domingo
      'dernier_jour', case when p.fin is null then null
                           else ((p.fin - interval '1 microsecond') at time zone 'America/Santo_Domingo')::date end)
    end)
  from (select * from public.promotion_en_vigueur(p_moment)) p
$$;

-- tarifs() redéfinie : par_livre est maintenant le tarif EN VIGUEUR (promotion
-- comprise). Tout ce qui la lisait (regles_colis, creer_facture…) prend donc la
-- promotion sans autre changement ; sans promotion, rien ne change (5 et 10).
-- Les clés normal et promotion sont ajoutées pour le formulaire du tableau de bord.
create or replace function public.tarifs()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select public.tarif_client_en_vigueur(now()) || jsonb_build_object('frais_service', 10)
$$;

-- Le tarif du transporteur pour un colis (pays, service) à un instant : le plus
-- précis (pays et service exacts avant « tous »), le plus récent.
create or replace function public.tarif_transporteur(p_pays text, p_service text, p_moment timestamptz)
returns public.tarifs_livre
language sql
stable
security definer
set search_path = ''
as $$
  select t.* from public.tarifs_livre t
   where t.nature = 'transporteur' and t.debut <= p_moment and (t.fin is null or t.fin > p_moment)
     and (t.pays_destination is null or t.pays_destination = p_pays)
     and (t.service is null or t.service = p_service)
   order by (t.pays_destination is not null) desc, (t.service is not null) desc, t.debut desc
   limit 1
$$;

-- Le calcul d'un envoi, au poids exact (aucun arrondi à la livre) : le produit en USD
-- (prix_transport, la même que pour les colis) et le coût du transporteur dans sa
-- devise. Un tarif absent donne un montant vide, jamais zéro.
create or replace function public.calcul_envoi(p_poids numeric, p_tarif_client numeric, p_tarif_transporteur numeric)
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select jsonb_build_object(
    'poids_lb', p_poids,
    'produit_usd', case when p_poids is null or p_tarif_client is null then null
                        else public.prix_transport(p_poids, p_tarif_client) end,
    'cout_transporteur', case when p_poids is null or p_tarif_transporteur is null then null
                              else round(p_poids * p_tarif_transporteur, 2) end)
$$;


-- 4. Allumer, éteindre la promotion ; régler le tarif du transporteur ------------------
-- Allumer (ou changer) la promotion : elle commence MAINTENANT ; p_dernier_jour
-- (facultatif) est son dernier jour, inclus, en jours de Santo Domingo. Une promotion
-- déjà allumée est arrêtée à la même seconde : jamais deux à la fois. Administrateur
-- (settings.manage).
create or replace function public.regler_promotion(p_par_livre numeric, p_dernier_jour date default null,
                                                   p_motif text default '')
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_maintenant timestamptz := now();
  v_fin        timestamptz;
  v_avant      public.tarifs_livre;
  v_id         uuid;
begin
  perform public.exiger_permission('settings.manage');
  if p_par_livre is null or p_par_livre <= 0 or p_par_livre > 1000 or round(p_par_livre, 2) <> p_par_livre then
    perform public.erreur_metier('INVALID_RATE', 'Un tarif de promotion entre 0,01 et 1 000 $ la livre, au centime.');
  end if;
  if p_dernier_jour is not null then
    if p_dernier_jour < (v_maintenant at time zone 'America/Santo_Domingo')::date then
      perform public.erreur_metier('INVALID_DATE', 'Le dernier jour de la promotion ne peut pas être passé.');
    end if;
    v_fin := (p_dernier_jour + 1)::timestamp at time zone 'America/Santo_Domingo';
  end if;
  -- Deux réglages simultanés : l'un attend l'autre
  perform pg_advisory_xact_lock(hashtextextended('goship-promotion', 0));
  v_avant := public.promotion_en_vigueur(v_maintenant);
  perform set_config('goship.motif', left(trim(coalesce(p_motif, '')), 300), true);
  if v_avant.id is not null then
    update public.tarifs_livre set fin = v_maintenant, arrete_par = auth.uid(), arrete_le = v_maintenant
     where id = v_avant.id;
  end if;
  -- Une promotion programmée plus tard par un ancien réglage serait chevauchée :
  -- on ne la garde pas (il n'y en a pas aujourd'hui, la fonction commence toujours
  -- maintenant ; la règle reste, par prudence)
  insert into public.tarifs_livre (nature, devise, par_livre, debut, fin, motif, cree_par)
  values ('promotion_client', 'USD', p_par_livre, v_maintenant, v_fin, left(trim(coalesce(p_motif, '')), 300), auth.uid())
  returning id into v_id;
  perform public.auditer('tarif.promotion', 'tarif', v_id::text,
                         case when v_avant.id is null then null else to_jsonb(v_avant) end,
                         (select to_jsonb(t) from public.tarifs_livre t where id = v_id));
  return public.tarif_client_en_vigueur(now());
end;
$$;

-- Éteindre la promotion : le tarif normal revient pour les nouveaux colis.
create or replace function public.arreter_promotion(p_motif text default '')
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_avant public.tarifs_livre;
begin
  perform public.exiger_permission('settings.manage');
  perform pg_advisory_xact_lock(hashtextextended('goship-promotion', 0));
  v_avant := public.promotion_en_vigueur(now());
  if v_avant.id is null then
    perform public.erreur_metier('NO_PROMOTION', 'Aucune promotion n''est allumée.');
  end if;
  perform set_config('goship.motif', left(trim(coalesce(p_motif, '')), 300), true);
  update public.tarifs_livre set fin = now(), arrete_par = auth.uid(), arrete_le = now() where id = v_avant.id;
  perform public.auditer('tarif.promotion_arret', 'tarif', v_avant.id::text, to_jsonb(v_avant),
                         (select to_jsonb(t) from public.tarifs_livre t where id = v_avant.id));
  return public.tarif_client_en_vigueur(now());
end;
$$;

-- Un nouveau tarif du transporteur pour une destination et un mode, à partir de
-- maintenant (accounting.manage) ; l'ancien est arrêté à la même seconde.
create or replace function public.regler_tarif_transporteur(p_pays text, p_service text, p_par_livre numeric,
                                                            p_motif text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_avant public.tarifs_livre;
  v_id    uuid;
  v_pays  text := nullif(upper(trim(coalesce(p_pays, ''))), '');
  v_serv  text := nullif(lower(trim(coalesce(p_service, ''))), '');
begin
  perform public.exiger_permission('accounting.manage');
  if v_pays is not null and v_pays not in ('HT', 'DO', 'US') then
    perform public.erreur_metier('INVALID_DESTINATION', 'Destination : HT, DO, US, ou vide pour toutes.');
  end if;
  if v_serv is not null and v_serv not in ('aerien', 'maritime', 'terrestre') then
    perform public.erreur_metier('INVALID_SERVICE', 'Mode : aerien, maritime, terrestre, ou vide pour tous.');
  end if;
  if p_par_livre is null or p_par_livre <= 0 or p_par_livre >= 100000 or round(p_par_livre, 4) <> p_par_livre then
    perform public.erreur_metier('INVALID_RATE', 'Un tarif positif, au plus 4 décimales.');
  end if;
  if length(trim(coalesce(p_motif, ''))) < 5 then
    perform public.erreur_metier('REASON_REQUIRED', 'Un motif d''au moins 5 caractères.');
  end if;
  perform pg_advisory_xact_lock(hashtextextended('goship-tarif-transporteur', 0));
  select * into v_avant from public.tarifs_livre t
   where t.nature = 'transporteur' and t.pays_destination is not distinct from v_pays
     and t.service is not distinct from v_serv and t.debut <= now() and (t.fin is null or t.fin > now());
  perform set_config('goship.motif', left(trim(p_motif), 300), true);
  if v_avant.id is not null then
    update public.tarifs_livre set fin = now(), arrete_par = auth.uid(), arrete_le = now() where id = v_avant.id;
  end if;
  insert into public.tarifs_livre (nature, devise, par_livre, pays_destination, service, debut, motif, cree_par)
  values ('transporteur', 'DOP', p_par_livre, v_pays, v_serv, now(), left(trim(p_motif), 300), auth.uid())
  returning id into v_id;
  perform public.auditer('tarif.transporteur', 'tarif', v_id::text,
                         case when v_avant.id is null then null else to_jsonb(v_avant) end,
                         (select to_jsonb(t) from public.tarifs_livre t where id = v_id));
  return (select to_jsonb(t) - 'cree_par' - 'arrete_par' from public.tarifs_livre t where id = v_id);
end;
$$;


-- 5. L'instantané comptable d'un colis, à sa facture -------------------------------------
create table if not exists public.compta_envois (
  colis_id              uuid primary key,          -- références stables, sans clé étrangère
  facture_id            uuid not null,             -- la facture qui porte le colis (regroupement : la dernière)
  premiere_facture_id   uuid not null,
  client_id             uuid,
  facture_le            timestamptz not null,      -- la date de facturation (émission de la première facture)
  poids_lb              numeric(8, 2),             -- le poids exact du colis, jamais arrondi
  pays_destination      text,
  service               text,
  prix_fixe             boolean not null,
  tarif_client_usd      numeric(10, 2),            -- vide pour un prix fixé à la main
  promotion_id          uuid,                      -- la promotion appliquée, s'il y en a une
  produit_usd           numeric(12, 2) not null,   -- le montant facturé pour ce colis
  tarif_transporteur_id uuid,
  tarif_transporteur    numeric(12, 4),
  devise_cout           text,
  cout_transporteur     numeric(14, 2),            -- vide = à saisir (maritime sur devis, poids absent)
  cout_statut           text not null check (cout_statut in ('calcule', 'a_saisir')),
  cree_le               timestamptz not null default now()
);
create index if not exists compta_envois_facture_idx on public.compta_envois (facture_id);
create index if not exists compta_envois_date_idx on public.compta_envois (facture_le desc);

-- Ce qui n'a pas pu être noté, sans jamais faire échouer l'opération : un code, un
-- message, la source. Lu par l'équipe comptable (accounting.view).
create table if not exists public.compta_anomalies (
  id        bigint generated always as identity primary key,
  source    text not null,
  source_id text not null default '',
  code      text not null default '',
  message   text not null default '',
  cree_le   timestamptz not null default now()
);

-- L'instantané ne change plus ; seule la facture qui porte le colis suit les
-- regroupements. Rien ne s'efface.
create or replace function public.compta_envois_immuable()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op in ('DELETE', 'TRUNCATE') then
    perform public.erreur_metier('SNAPSHOT_LOCKED', 'L''instantané comptable d''un colis ne s''efface pas.');
  end if;
  if (to_jsonb(new) - 'facture_id') is distinct from (to_jsonb(old) - 'facture_id') then
    perform public.erreur_metier('SNAPSHOT_LOCKED', 'L''instantané comptable d''un colis ne se modifie pas.');
  end if;
  return new;
end;
$$;

drop trigger if exists compta_envois_immuable on public.compta_envois;
create trigger compta_envois_immuable
  before update or delete on public.compta_envois
  for each row execute function public.compta_envois_immuable();
drop trigger if exists compta_envois_immuable_vider on public.compta_envois;
create trigger compta_envois_immuable_vider
  before truncate on public.compta_envois
  for each statement execute function public.compta_envois_immuable();

-- Noter un colis à sa facture. Appelée par le déclencheur de facture_lignes ; ne lève
-- jamais d'erreur (une anomalie est notée à la place).
create or replace function public.compta_noter_envoi(p_colis uuid, p_facture uuid, p_montant numeric)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  c       public.colis;
  f       public.factures;
  v_promo public.tarifs_livre;
  v_tr    public.tarifs_livre;
  v_calc  jsonb;
begin
  select * into c from public.colis where id = p_colis;
  select * into f from public.factures where id = p_facture;
  if c.id is null or f.id is null then
    return;
  end if;
  if exists (select 1 from public.compta_envois where colis_id = p_colis) then
    -- Déjà noté : le colis passe sur une autre facture (regroupement, sortie)
    update public.compta_envois set facture_id = p_facture
     where colis_id = p_colis and facture_id is distinct from p_facture;
    return;
  end if;
  -- La promotion appliquée : celle qui était allumée à l'enregistrement du colis, au
  -- même prix que le tarif du colis
  if c.prix_fixe_usd is null and c.tarif_lb_usd is not null then
    v_promo := public.promotion_en_vigueur(c.cree_le);
    if v_promo.id is not null and v_promo.par_livre::numeric(10, 2) <> c.tarif_lb_usd then
      v_promo := null;
    end if;
  end if;
  v_tr := public.tarif_transporteur(c.pays_destination, c.service, f.cree_le);
  v_calc := public.calcul_envoi(c.poids_lb, null, v_tr.par_livre);
  insert into public.compta_envois (colis_id, facture_id, premiere_facture_id, client_id, facture_le, poids_lb,
                                    pays_destination, service, prix_fixe, tarif_client_usd, promotion_id, produit_usd,
                                    tarif_transporteur_id, tarif_transporteur, devise_cout, cout_transporteur,
                                    cout_statut)
  values (c.id, f.id, f.id, f.client_id, f.cree_le, c.poids_lb, c.pays_destination, c.service,
          c.prix_fixe_usd is not null, c.tarif_lb_usd, v_promo.id, coalesce(p_montant, c.prix_usd, 0),
          v_tr.id, v_tr.par_livre, v_tr.devise, (v_calc ->> 'cout_transporteur')::numeric,
          case when v_calc ->> 'cout_transporteur' is null then 'a_saisir' else 'calcule' end)
  on conflict (colis_id) do nothing;
exception when others then
  insert into public.compta_anomalies (source, source_id, code, message)
  values ('compta_envois', coalesce(p_colis::text, ''), sqlstate, left(sqlerrm, 300));
end;
$$;

create or replace function public.compta_envoi_facture()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.colis_id is not null then
    perform public.compta_noter_envoi(new.colis_id, new.facture_id, new.montant_usd);
  end if;
  return null;
exception when others then
  return null;  -- jamais une facture refusée à cause de la comptabilité
end;
$$;

drop trigger if exists compta_envoi_facture on public.facture_lignes;
create trigger compta_envoi_facture
  after insert on public.facture_lignes
  for each row execute function public.compta_envoi_facture();

alter table public.compta_envois enable row level security;
alter table public.compta_anomalies enable row level security;
revoke all on public.compta_envois, public.compta_anomalies from public, anon, authenticated;


-- 6. Lectures ---------------------------------------------------------------------------
-- L'historique des tarifs : promotions et transporteur (settings.manage ou
-- accounting.view)
create or replace function public.historique_tarifs()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not (public.peut('settings.manage') or public.peut('accounting.view')) then
    perform public.exiger_permission('accounting.view');
  end if;
  return jsonb_build_object(
    'en_vigueur', public.tarif_client_en_vigueur(now()),
    'tarifs', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', t.id, 'nature', t.nature, 'devise', t.devise, 'par_livre', t.par_livre,
               'pays_destination', t.pays_destination, 'service', t.service, 'debut', t.debut, 'fin', t.fin,
               'en_cours', t.debut <= now() and (t.fin is null or t.fin > now()),
               'motif', t.motif, 'arrete_le', t.arrete_le)
             order by t.nature, t.debut desc)
        from public.tarifs_livre t), '[]'::jsonb));
end;
$$;

-- Les envois notés (instantanés), les plus récents d'abord (accounting.view)
create or replace function public.compta_envois_liste(p_du date default null, p_au date default null,
                                                      p_page integer default 1)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_page integer := greatest(coalesce(p_page, 1), 1);
begin
  perform public.exiger_permission('accounting.view');
  return (
    with choisis as (
      select e.* from public.compta_envois e
       where (p_du is null or (e.facture_le at time zone 'America/Santo_Domingo')::date >= p_du)
         and (p_au is null or (e.facture_le at time zone 'America/Santo_Domingo')::date <= p_au))
    select jsonb_build_object(
      'total', (select count(*) from choisis),
      'a_saisir', (select count(*) from choisis where cout_statut = 'a_saisir'),
      'produit_usd', (select coalesce(sum(produit_usd), 0) from choisis),
      'cout_dop', (select coalesce(sum(cout_transporteur), 0) from choisis where devise_cout = 'DOP'),
      'page', v_page, 'par_page', 50,
      'envois', coalesce((
        select jsonb_agg(jsonb_build_object(
                 'colis_id', x.colis_id, 'numero', c.numero, 'facture_id', x.facture_id, 'facture', f.numero,
                 'facture_le', x.facture_le, 'poids_lb', x.poids_lb, 'pays_destination', x.pays_destination,
                 'service', x.service, 'prix_fixe', x.prix_fixe, 'tarif_client_usd', x.tarif_client_usd,
                 'promotion', x.promotion_id is not null, 'produit_usd', x.produit_usd,
                 'tarif_transporteur', x.tarif_transporteur, 'devise_cout', x.devise_cout,
                 'cout_transporteur', x.cout_transporteur, 'cout_statut', x.cout_statut)
               order by x.facture_le desc)
          from (select * from choisis order by facture_le desc limit 50 offset (v_page - 1) * 50) x
          left join public.colis c on c.id = x.colis_id
          left join public.factures f on f.id = x.facture_id), '[]'::jsonb)));
end;
$$;


-- 7. Droits -----------------------------------------------------------------------------
revoke execute on function public.tarifs_livre_regles() from public, anon, authenticated;
revoke execute on function public.promotion_en_vigueur(timestamptz) from public, anon, authenticated;
revoke execute on function public.tarif_client_en_vigueur(timestamptz) from public, anon, authenticated;
revoke execute on function public.tarif_transporteur(text, text, timestamptz) from public, anon, authenticated;
revoke execute on function public.compta_envois_immuable() from public, anon, authenticated;
revoke execute on function public.compta_noter_envoi(uuid, uuid, numeric) from public, anon, authenticated;
revoke execute on function public.compta_envoi_facture() from public, anon, authenticated;
-- tarif_normal et calcul_envoi ne lisent aucune donnée : ouvertes à l'équipe connectée
revoke execute on function public.tarif_normal() from public, anon;
revoke execute on function public.calcul_envoi(numeric, numeric, numeric) from public, anon;
grant execute on function public.tarif_normal() to authenticated;
grant execute on function public.calcul_envoi(numeric, numeric, numeric) to authenticated;
-- tarifs() garde ses droits (comptes connectés, jamais les visiteurs)
revoke execute on function public.tarifs() from public, anon;
grant execute on function public.tarifs() to authenticated;

revoke execute on function public.regler_promotion(numeric, date, text) from public, anon;
revoke execute on function public.arreter_promotion(text) from public, anon;
revoke execute on function public.regler_tarif_transporteur(text, text, numeric, text) from public, anon;
revoke execute on function public.historique_tarifs() from public, anon;
revoke execute on function public.compta_envois_liste(date, date, integer) from public, anon;
grant execute on function public.regler_promotion(numeric, date, text) to authenticated;
grant execute on function public.arreter_promotion(text) to authenticated;
grant execute on function public.regler_tarif_transporteur(text, text, numeric, text) to authenticated;
grant execute on function public.historique_tarifs() to authenticated;
grant execute on function public.compta_envois_liste(date, date, integer) to authenticated;


-- 8. Contrôle ---------------------------------------------------------------------------
-- tables : 2 ; tarifs_transporteur : 2 ; tarif_en_vigueur : 5 (sans promotion) ;
-- declencheur : 1 ; ouvertes_aux_visiteurs : false
select (select count(*) from pg_tables where schemaname = 'public'
         and tablename in ('tarifs_livre', 'compta_envois')) as tables,
       (select count(*) from public.tarifs_livre where nature = 'transporteur' and fin is null) as tarifs_transporteur,
       (public.tarifs() ->> 'par_livre') as tarif_en_vigueur,
       (select count(*) from pg_trigger where tgname = 'compta_envoi_facture') as declencheur,
       (has_function_privilege('anon', 'public.regler_promotion(numeric, date, text)', 'execute')
        or has_function_privilege('anon', 'public.tarifs()', 'execute')) as ouvertes_aux_visiteurs;
