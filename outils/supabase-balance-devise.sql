-- =============================================================================
-- Goship Express — la Balance d'une facture et la devise de paiement (02/12/2026)
--
-- À exécuter une fois : Supabase > SQL Editor > New query > coller tout ce
-- fichier (bouton « Copy raw file » sur GitHub) > Run. Sans risque : ce fichier
-- AJOUTE six colonnes à factures (vides ou à 0 par défaut), des fonctions et deux
-- déclencheurs ; il redéfinit le rapport d'anomalies de facturation (même forme de
-- réponse) et mes_factures (les mêmes clés, cinq de plus). Il ne change aucune donnée existante et se relance autant de fois qu'on
-- veut.
--
-- Ordre d'installation : le dernier de la chaîne (outils/migrations.txt), après
-- supabase-suivis-associes.sql. Il redéfinit rapport_anomalies_facturation
-- (supabase-frais-service.sql) et mes_factures (supabase-finances.sql) : relancer
-- l'un de ceux-là impose de relancer celui-ci.
--
-- Pourquoi : deux demandes du propriétaire du 02/12/2026.
--
--   1. La BALANCE (facultative) d'une facture : un montant que le client doit payer
--      en plus de ses colis (un ancien solde, par exemple). Décision du propriétaire :
--      elle S'AJOUTE au total de la facture. Le client la paie, elle entre dans le
--      « reste à payer », elle est imprimée sur sa ligne « Balance ».
--        factures.balance_usd   0 = pas de balance ; > 0 = son montant, compris dans
--                               montant_usd (comme frais_service_usd) ;
--        changer_balance_facture(facture, montant, motif)   invoices.edit, motif
--                               obligatoire (5 caractères), journal « facture.balance ».
--      La comptabilité n'a rien à changer : la créance suit le total
--      (compta_suivre_facture) et, à l'encaissement, ce qui n'est ni colis ni frais
--      de service va au compte 4900 « autres produits », au prorata (à valider par
--      le comptable : docs/accounting-center/ACCOUNTANT_REVIEW.md).
--
--   2. La DEVISE DE PAIEMENT choisie à l'enregistrement d'un colis (USD, HTG, DOP).
--      Décision du propriétaire : la facture reste en dollars (rien ne change dans
--      la facturation ni dans la comptabilité) ; elle montre EN PLUS l'équivalent
--      dans la devise choisie, au taux FIGÉ ce jour-là, gardé sur la facture.
--        factures.devise_paiement  null (dollars seulement), 'HTG' ou 'DOP' ;
--        factures.taux_paiement    unités de cette devise pour 1 USD (ex. 132,8261) ;
--        factures.taux_source      'comptabilite' (le dernier taux VÉRIFIÉ de
--                                  Comptabilité > Taux) ou 'manuel' (saisi par
--                                  l'employé, son nom au journal) ;
--        factures.taux_le, taux_par  la date du taux et qui l'a posé.
--      Le taux de la comptabilité est « DOP pour 1 unité ». Pour 1 USD :
--        DOP : le taux vérifié de l'USD, tel quel ;
--        HTG : taux de l'USD ÷ taux du HTG (deux taux vérifiés), arrondi à 4 décimales.
--      Ce taux n'entre JAMAIS dans une écriture comptable : la comptabilité garde ses
--      propres taux vérifiés ; l'argent réellement reçu en HTG ou DOP se note comme
--      avant (noter_devise_recue).
--        taux_du_jour()               les deux taux proposés, pour l'écran (l'équipe) ;
--        regler_devise_facture(facture, devise, taux, motif)
--            taux vide = le taux du jour de la comptabilité ; sinon taux manuel,
--            refusé s'il s'écarte de plus de moitié du taux vérifié (virgule oubliée).
--            invoices.edit ; ou shipments.create, UNE FOIS, sur une facture à payer
--            sans paiement ni devise (l'employé qui enregistre le colis).
--
-- Une facture remplacée (regroupement, sortie d'un regroupement) passe sa balance à
-- celle qui la remplace (remplacee_par), qui l'ajoute à son total : un regroupement
-- ne fait jamais disparaître une balance. La devise et le taux passent aussi, si
-- toutes les factures remplacées ont les mêmes ; sinon la nouvelle facture reste en
-- dollars seulement (on lui en choisit une depuis sa fiche).
--
-- Contenu :
--    1. garde : la chaîne est-elle à jour ?
--    2. colonnes
--    3. verrou : balance et devise ne changent que par leurs fonctions
--    4. taux du jour
--    5. changer_balance_facture
--    6. regler_devise_facture
--    7. une facture remplacée passe sa balance et sa devise
--    8. rapport d'anomalies : le total compte la balance
--    9. mes_factures : le client lit sa balance et sa devise
--   10. droits
--   11. contrôle
-- =============================================================================


-- 1. Garde ------------------------------------------------------------------------
do $garde$
begin
  if to_regprocedure('public.suivis_du_colis(uuid)') is null
     or to_regprocedure('public.frais_service_interne(uuid, boolean)') is null
     or to_regprocedure('public.compta_taux_applicable(text, timestamp with time zone)') is null
     or to_regprocedure('public.recalculer_facture(uuid)') is null then
    raise exception 'Base incomplète : exécutez d''abord toute la chaîne (outils/migrations.txt), puis ce fichier.';
  end if;
end;
$garde$;


-- 2. Colonnes ------------------------------------------------------------------------
alter table public.factures add column if not exists balance_usd numeric(12,2) not null default 0;
alter table public.factures add column if not exists devise_paiement text;
alter table public.factures add column if not exists taux_paiement numeric(14,4);
alter table public.factures add column if not exists taux_source text;
alter table public.factures add column if not exists taux_le timestamptz;
alter table public.factures add column if not exists taux_par uuid;

do $contraintes$
begin
  if not exists (select 1 from pg_constraint where conname = 'factures_balance_bornes') then
    alter table public.factures add constraint factures_balance_bornes
      check (balance_usd >= 0 and balance_usd <= 100000);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'factures_devise_paiement') then
    alter table public.factures add constraint factures_devise_paiement
      check ((devise_paiement is null and taux_paiement is null and taux_source is null and taux_le is null)
             or (devise_paiement in ('HTG', 'DOP') and taux_paiement > 0
                 and taux_source in ('comptabilite', 'manuel') and taux_le is not null));
  end if;
end;
$contraintes$;

-- Le drapeau de ce fichier, comme contexte_finances pour les montants
create or replace function public.contexte_devise()
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce(current_setting('goship.devise', true), '') = 'on'
$$;


-- 3. Verrou ----------------------------------------------------------------------------
-- Une facture naît sans balance ni devise (creer_facture ne les connaît pas) ; ensuite
-- elles ne changent que par leurs fonctions (le drapeau qu'elles posent). Une page qui
-- écrirait dans la table est refusée, même un administrateur. Et jamais un total sous
-- la balance (une facture libre corrigée par modifier_facture, par exemple).
create or replace function public.verrou_balance_devise()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if not public.contexte_finances() then
      new.balance_usd := 0;
    end if;
    if not public.contexte_devise() then
      new.devise_paiement := null;
      new.taux_paiement := null;
      new.taux_source := null;
      new.taux_le := null;
      new.taux_par := null;
    end if;
  else
    if new.balance_usd is distinct from old.balance_usd and not public.contexte_finances() then
      perform public.erreur_metier('INVOICE_LOCKED',
        'La balance d''une facture se change depuis sa fiche, avec un motif.');
    end if;
    if (new.devise_paiement, new.taux_paiement, new.taux_source, new.taux_le, new.taux_par)
       is distinct from (old.devise_paiement, old.taux_paiement, old.taux_source, old.taux_le, old.taux_par)
       and not public.contexte_devise() then
      perform public.erreur_metier('INVOICE_LOCKED',
        'La devise de paiement d''une facture se choisit depuis sa fiche.');
    end if;
  end if;
  if new.balance_usd > new.montant_usd then
    perform public.erreur_metier('INVALID_AMOUNT',
      'Le total de la facture ne peut pas être inférieur à sa balance (' ||
      to_char(new.balance_usd, 'FM999999990.00') || ' $).');
  end if;
  return new;
end;
$$;

drop trigger if exists verrou_balance_devise on public.factures;
create trigger verrou_balance_devise
  before insert or update on public.factures
  for each row execute function public.verrou_balance_devise();


-- 4. Le taux du jour ---------------------------------------------------------------------
-- Combien d'unités de la devise pour 1 USD, d'après les taux VÉRIFIÉS de la
-- comptabilité en vigueur à cet instant (compta_taux_applicable). Rien si un taux
-- manque : jamais un taux deviné. Aide fermée à tous.
create or replace function public.taux_paiement_interne(p_devise text, p_moment timestamptz default now())
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  u public.compta_taux_change;
  d public.compta_taux_change;
begin
  u := public.compta_taux_applicable('USD', p_moment);
  if u.id is null then
    return null;
  end if;
  if p_devise = 'DOP' then
    return jsonb_build_object('devise', 'DOP', 'taux', round(u.dop_par_unite, 4), 'effectif_le', u.effectif_le,
                              'calcul', 'direct', 'usd_dop', u.dop_par_unite);
  elsif p_devise = 'HTG' then
    d := public.compta_taux_applicable('HTG', p_moment);
    if d.id is null or d.dop_par_unite <= 0 then
      return null;
    end if;
    return jsonb_build_object('devise', 'HTG', 'taux', round(u.dop_par_unite / d.dop_par_unite, 4),
                              'effectif_le', greatest(u.effectif_le, d.effectif_le),
                              'calcul', 'croise', 'usd_dop', u.dop_par_unite, 'htg_dop', d.dop_par_unite);
  end if;
  return null;
end;
$$;

-- Pour l'écran : { HTG: {taux, effectif_le, calcul…} | null, DOP: … | null }.
-- Toute l'équipe qui enregistre un colis ou lit les factures.
create or replace function public.taux_du_jour()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not (public.peut('shipments.create') or public.peut('invoices.view')) then
    perform public.exiger_permission('invoices.view');
  end if;
  return jsonb_build_object('HTG', public.taux_paiement_interne('HTG'),
                            'DOP', public.taux_paiement_interne('DOP'),
                            'lu_le', now());
end;
$$;


-- 5. La balance d'une facture ----------------------------------------------------------------
-- p_montant : la nouvelle balance, en dollars (0 la retire) ; p_motif obligatoire.
-- Le total change d'autant (montant_usd - ancienne + nouvelle), puis le payé, le
-- statut et le solde sont recalculés (recalculer_facture). Refusé : une facture
-- annulée ou déjà payée ; un total qui descendrait sous ce qui est payé.
-- Réponse : { facture, deja }.
create or replace function public.changer_balance_facture(p_facture uuid, p_montant numeric, p_motif text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  f public.factures;
  v_montant numeric := round(p_montant, 2);
  v_motif text := left(trim(coalesce(p_motif, '')), 300);
  v_paye numeric;
  v_nouveau numeric;
  v_finances text := coalesce(current_setting('goship.finances', true), '');
  v_motif_avant text := coalesce(current_setting('goship.motif', true), '');
begin
  perform public.exiger_permission('invoices.edit');
  if v_montant is null or v_montant < 0 or v_montant > 100000 then
    perform public.erreur_metier('INVALID_AMOUNT', 'La balance est un montant en dollars, de 0 à 100 000.');
  end if;
  select * into f from public.factures where id = p_facture for update;
  if not found then
    perform public.erreur_metier('INVOICE_NOT_FOUND', 'Aucune facture avec cet identifiant.');
  end if;
  if f.balance_usd = v_montant then
    return jsonb_build_object('facture', public.facture_complete(f.id), 'deja', true);
  end if;
  if f.statut = 'annulee' then
    perform public.erreur_metier('INVOICE_CANCELLED',
      'La facture ' || f.numero || ' est annulée : sa balance ne change plus.');
  end if;
  if f.statut = 'payee' then
    perform public.erreur_metier('INVOICE_ALREADY_PAID',
      'La facture ' || f.numero || ' est déjà entièrement payée : inscrivez la balance sur une autre facture.');
  end if;
  if length(v_motif) < 5 then
    perform public.erreur_metier('REASON_REQUIRED',
      'Indiquez le motif de la balance (5 caractères au moins) : il est gardé au journal.');
  end if;

  v_nouveau := f.montant_usd - f.balance_usd + v_montant;
  select coalesce(sum(montant_usd), 0) into v_paye
    from public.paiements where facture_id = f.id and annule_le is null;
  if v_nouveau < v_paye then
    perform public.erreur_metier('INVALID_AMOUNT',
      'La facture ' || f.numero || ' a déjà reçu ' || to_char(v_paye, 'FM999999990.00') ||
      ' $ : avec cette balance, son total serait inférieur à ce qui est payé.');
  end if;

  perform set_config('goship.finances', 'on', true);
  perform set_config('goship.motif', v_motif, true);
  update public.factures set balance_usd = v_montant, montant_usd = v_nouveau where id = f.id;
  perform set_config('goship.finances', v_finances, true);
  perform public.recalculer_facture(f.id);
  perform public.auditer('facture.balance', 'facture', f.id::text,
                         jsonb_build_object('numero', f.numero, 'balance_usd', f.balance_usd,
                                            'montant_usd', f.montant_usd),
                         jsonb_build_object('balance_usd', v_montant, 'montant_usd', v_nouveau));
  perform set_config('goship.motif', v_motif_avant, true);
  return jsonb_build_object('facture', public.facture_complete(f.id), 'deja', false);
end;
$$;


-- 6. La devise de paiement d'une facture ----------------------------------------------------
-- p_devise : 'HTG' ou 'DOP' ; 'USD' ou vide = dollars seulement (la devise est retirée).
-- p_taux   : vide = le taux du jour de la comptabilité (refusé s'il n'y en a pas) ;
--            sinon le taux saisi à la main, en unités de la devise pour 1 USD.
-- p_motif  : facultatif, au journal.
-- Réponse : { facture, deja }.
create or replace function public.regler_devise_facture(p_facture uuid, p_devise text, p_taux numeric,
                                                        p_motif text default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  f public.factures;
  v_devise text := nullif(upper(trim(coalesce(p_devise, ''))), '');
  v_auto jsonb;
  v_taux numeric;
  v_source text;
  v_le timestamptz;
  v_devise_avant text := coalesce(current_setting('goship.devise', true), '');
  v_motif_avant text := coalesce(current_setting('goship.motif', true), '');
begin
  if v_devise = 'USD' then
    v_devise := null;
  end if;
  if v_devise is not null and v_devise not in ('HTG', 'DOP') then
    perform public.erreur_metier('INVALID_CURRENCY', 'Devise de paiement inconnue : USD, HTG ou DOP.');
  end if;
  select * into f from public.factures where id = p_facture for update;
  if not found then
    perform public.erreur_metier('INVOICE_NOT_FOUND', 'Aucune facture avec cet identifiant.');
  end if;
  -- L'employé qui enregistre le colis la choisit une fois ; la changer ensuite est
  -- une affaire de facturation.
  if not public.peut('invoices.edit') then
    if not (public.peut('shipments.create') and f.devise_paiement is null and f.statut = 'a_payer'
            and not exists (select 1 from public.paiements where facture_id = f.id and annule_le is null)) then
      perform public.exiger_permission('invoices.edit');
    end if;
  end if;
  if f.statut = 'annulee' then
    perform public.erreur_metier('INVOICE_CANCELLED',
      'La facture ' || f.numero || ' est annulée : sa devise ne change plus.');
  end if;
  if f.statut = 'payee' then
    perform public.erreur_metier('INVOICE_ALREADY_PAID',
      'La facture ' || f.numero || ' est déjà entièrement payée : sa devise ne change plus.');
  end if;

  if v_devise is not null then
    v_auto := public.taux_paiement_interne(v_devise);
    if p_taux is null then
      if v_auto is null then
        perform public.erreur_metier('RATE_MISSING',
          'Aucun taux vérifié pour ' || v_devise || ' dans Comptabilité > Taux : saisissez le taux à la main.');
      end if;
      v_taux := (v_auto ->> 'taux')::numeric;
      v_source := 'comptabilite';
      v_le := (v_auto ->> 'effectif_le')::timestamptz;
    else
      v_taux := round(p_taux, 4);
      if v_taux <= 0 or v_taux > 1000000 then
        perform public.erreur_metier('INVALID_RATE', 'Le taux est un nombre supérieur à zéro (unités pour 1 USD).');
      end if;
      if v_auto is not null and (v_taux < (v_auto ->> 'taux')::numeric / 2 or v_taux > (v_auto ->> 'taux')::numeric * 2) then
        perform public.erreur_metier('INVALID_RATE',
          'Ce taux s''écarte trop du taux vérifié (1 USD = ' ||
          to_char((v_auto ->> 'taux')::numeric, 'FM999999990.00') || ' ' || v_devise || ') : vérifiez la virgule.');
      end if;
      if v_auto is not null and v_taux = (v_auto ->> 'taux')::numeric then
        v_source := 'comptabilite';
        v_le := (v_auto ->> 'effectif_le')::timestamptz;
      else
        v_source := 'manuel';
        v_le := now();
      end if;
    end if;
  end if;

  if (f.devise_paiement, f.taux_paiement, f.taux_source) is not distinct from (v_devise, v_taux, v_source) then
    return jsonb_build_object('facture', public.facture_complete(f.id), 'deja', true);
  end if;

  perform set_config('goship.devise', 'on', true);
  perform set_config('goship.motif', left(trim(coalesce(p_motif, '')), 300), true);
  update public.factures
     set devise_paiement = v_devise, taux_paiement = v_taux, taux_source = v_source,
         taux_le = case when v_devise is null then null else v_le end,
         taux_par = case when v_devise is null then null else auth.uid() end
   where id = f.id;
  perform set_config('goship.devise', v_devise_avant, true);
  perform public.auditer('facture.devise', 'facture', f.id::text,
                         jsonb_build_object('numero', f.numero, 'devise', f.devise_paiement,
                                            'taux', f.taux_paiement, 'source', f.taux_source),
                         jsonb_build_object('devise', v_devise, 'taux', v_taux, 'source', v_source));
  perform set_config('goship.motif', v_motif_avant, true);
  return jsonb_build_object('facture', public.facture_complete(f.id), 'deja', false);
end;
$$;


-- 7. Une facture remplacée passe sa balance et sa devise ---------------------------------------
-- regrouper et sortir_du_regroupement posent remplacee_par sur l'ancienne facture une
-- fois la nouvelle créée (même transaction, aucun paiement d'un côté ni de l'autre).
-- La balance de l'ancienne s'ajoute à la nouvelle (et à son total). La devise et le
-- taux passent si toutes les factures que la nouvelle remplace ont les mêmes ; sinon
-- la nouvelle est laissée en dollars seulement. Les déclencheurs « après » d'une
-- même requête voient toutes ses lignes : le résultat ne dépend pas de l'ordre.
create or replace function public.heriter_balance_devise()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  n public.factures;
  v_nb integer;
  v_sans integer;
  v_choix integer;
  a public.factures;
  v_finances text := coalesce(current_setting('goship.finances', true), '');
  v_devise text := coalesce(current_setting('goship.devise', true), '');
begin
  if new.remplacee_par is null or old.remplacee_par is not distinct from new.remplacee_par then
    return null;
  end if;
  select * into n from public.factures where id = new.remplacee_par for update;
  if not found or n.statut <> 'a_payer' then
    return null;
  end if;
  if new.balance_usd > 0 then
    perform set_config('goship.finances', 'on', true);
    update public.factures set balance_usd = balance_usd + new.balance_usd,
                               montant_usd = montant_usd + new.balance_usd
     where id = n.id;
    perform set_config('goship.finances', v_finances, true);
    perform public.recalculer_facture(n.id);
    perform public.auditer('facture.balance', 'facture', n.id::text,
                           jsonb_build_object('numero', n.numero, 'balance_usd', n.balance_usd),
                           jsonb_build_object('balance_usd', n.balance_usd + new.balance_usd,
                                              'reprise_de', new.numero));
  end if;

  select count(*), count(*) filter (where devise_paiement is null),
         count(distinct (devise_paiement, taux_paiement, taux_source))
    into v_nb, v_sans, v_choix
    from public.factures where remplacee_par = n.id;
  perform set_config('goship.devise', 'on', true);
  if v_sans = 0 and v_choix = 1 then
    select * into a from public.factures where remplacee_par = n.id order by taux_le desc limit 1;
    update public.factures
       set devise_paiement = a.devise_paiement, taux_paiement = a.taux_paiement, taux_source = a.taux_source,
           taux_le = a.taux_le, taux_par = a.taux_par
     where id = n.id;
  else
    update public.factures
       set devise_paiement = null, taux_paiement = null, taux_source = null, taux_le = null, taux_par = null
     where id = n.id and devise_paiement is not null;
  end if;
  perform set_config('goship.devise', v_devise, true);
  return null;
end;
$$;

drop trigger if exists heriter_balance_devise on public.factures;
create trigger heriter_balance_devise
  after update of remplacee_par on public.factures
  for each row execute function public.heriter_balance_devise();


-- 8. Le rapport d'anomalies ---------------------------------------------------------------------
-- Celui de supabase-frais-service.sql, mot pour mot, à une différence : le total d'une
-- facture de colis est ses lignes + ses frais + sa BALANCE (« total_incoherent »).
create or replace function public.rapport_anomalies_facturation()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  r jsonb;
begin
  if auth.uid() is not null then
    perform public.exiger_permission('reports.view');
  end if;
  with lignes as (
    select l.facture_id, count(*) as nb, count(l.colis_id) as nb_colis, sum(l.montant_usd) as total
    from public.facture_lignes l group by l.facture_id
  ), payes as (
    select p.facture_id, sum(p.montant_usd) as paye
    from public.paiements p where p.annule_le is null group by p.facture_id
  ), a as (
    select 'colis_facture_deux_fois' as type, 'erreur' as gravite, f.id as facture_id, f.numero,
           'Le colis ' || co.numero || ' est aussi sur la facture ' ||
           (select string_agg(f2.numero, ', ') from public.facture_lignes l2
              join public.factures f2 on f2.id = l2.facture_id
             where l2.colis_id = l.colis_id and f2.id <> f.id and f2.statut <> 'annulee') || '.' as detail
    from public.facture_lignes l
    join public.factures f on f.id = l.facture_id and f.statut <> 'annulee'
    join public.colis co on co.id = l.colis_id
    where exists (select 1 from public.facture_lignes l2 join public.factures f2 on f2.id = l2.facture_id
                  where l2.colis_id = l.colis_id and f2.id <> f.id and f2.statut <> 'annulee')
    union all
    select 'client_different', 'erreur', f.id, f.numero,
           'Le colis ' || co.numero || ' appartient à un autre client.'
    from public.facture_lignes l
    join public.factures f on f.id = l.facture_id
    join public.colis co on co.id = l.colis_id
    where co.client_id is distinct from f.client_id
    union all
    select 'total_incoherent', 'erreur', f.id, f.numero,
           'Total ' || f.montant_usd || ' $ ; lignes ' || li.total || ' $ + frais ' || f.frais_service_usd ||
           ' $' || case when f.balance_usd > 0 then ' + balance ' || f.balance_usd || ' $' else '' end ||
           ' = ' || (li.total + f.frais_service_usd + f.balance_usd) || ' $.'
    from public.factures f join lignes li on li.facture_id = f.id
    where f.statut <> 'annulee' and li.nb_colis > 0
      and f.montant_usd <> li.total + f.frais_service_usd + f.balance_usd
    union all
    select 'paye_depasse_total', 'erreur', f.id, f.numero,
           'Payé ' || coalesce(pa.paye, 0) || ' $ pour un total de ' || f.montant_usd || ' $.'
    from public.factures f left join payes pa on pa.facture_id = f.id
    where coalesce(pa.paye, 0) > f.montant_usd or f.montant_paye_usd > f.montant_usd
    union all
    select 'paye_different_paiements', 'erreur', f.id, f.numero,
           'La facture indique ' || f.montant_paye_usd || ' $ payés, ses paiements font ' ||
           coalesce(pa.paye, 0) || ' $.'
    from public.factures f left join payes pa on pa.facture_id = f.id
    where f.montant_paye_usd <> coalesce(pa.paye, 0)
    union all
    select 'statut_incoherent', 'attention', f.id, f.numero,
           case when f.statut = 'payee' then 'Marquée payée, mais il reste ' ||
                     (f.montant_usd - coalesce(pa.paye, 0)) || ' $ à payer.'
                else 'Marquée à payer, mais entièrement payée.' end
    from public.factures f left join payes pa on pa.facture_id = f.id
    where (f.statut = 'payee' and coalesce(pa.paye, 0) < f.montant_usd)
       or (f.statut = 'a_payer' and f.montant_usd > 0 and coalesce(pa.paye, 0) >= f.montant_usd)
    union all
    select 'paiement_sur_facture_annulee', 'attention', f.id, f.numero,
           pa.paye || ' $ encaissés sur une facture annulée : à rembourser ou à reporter.'
    from public.factures f join payes pa on pa.facture_id = f.id
    where f.statut = 'annulee' and pa.paye > 0
    union all
    select 'frais_absents', 'info', f.id, f.numero,
           'Facture de colis du ' || to_char(f.cree_le, 'DD/MM/YYYY') || ' sans frais de service.'
    from public.factures f join lignes li on li.facture_id = f.id
    where f.statut <> 'annulee' and li.nb_colis > 0 and f.frais_service_usd = 0
      and f.cree_le >= timestamptz '2026-09-22 00:00:00-04'
      and f.cree_le < timestamptz '2026-09-30 00:00:00-04'
    union all
    select 'ligne_sans_colis', 'info', f.id, f.numero,
           'La ligne « ' || l.libelle || ' » (' || l.montant_usd || ' $) n''a plus de colis.'
    from public.facture_lignes l join public.factures f on f.id = l.facture_id
    where l.colis_id is null
    union all
    select 'prix_colis_change', 'info', f.id, f.numero,
           'Le colis ' || co.numero || ' vaut aujourd''hui ' || co.prix_usd || ' $ ; la facture garde ' ||
           l.montant_usd || ' $.'
    from public.facture_lignes l
    join public.factures f on f.id = l.facture_id and f.statut <> 'annulee'
    join public.colis co on co.id = l.colis_id
    where co.prix_usd is not null and co.prix_usd <> l.montant_usd
    union all
    select 'colis_sans_facture', 'info', null, co.numero,
           'Le colis ' || co.numero || ' n''est sur aucune facture active.'
    from public.colis co
    where co.client_id is not null
      and not exists (select 1 from public.facture_lignes l join public.factures f on f.id = l.facture_id
                      where l.colis_id = co.id and f.statut <> 'annulee')
  )
  select coalesce(jsonb_agg(jsonb_build_object('type', a.type, 'gravite', a.gravite, 'facture_id', a.facture_id,
                                               'numero', a.numero, 'detail', a.detail)
                            order by case a.gravite when 'erreur' then 0 when 'attention' then 1 else 2 end,
                                     a.type, a.numero), '[]'::jsonb)
    into r
    from a;
  return r;
end;
$$;


-- 9. L'espace client -----------------------------------------------------------------------------
-- mes_factures de supabase-finances.sql, mot pour mot, avec cinq clés de plus (balance et
-- devise) : l'application mobile déjà installée lit les mêmes clés qu'avant et ignore les
-- nouvelles. Toujours sans « security definer ». Relancer supabase-finances.sql impose de
-- relancer ce fichier.
create or replace function public.mes_factures()
returns jsonb
language sql
stable
set search_path = ''
as $$
  select coalesce(jsonb_agg(f.j order by f.cree_le desc), '[]'::jsonb)
  from (
    select jsonb_build_object(
             'id',                fa.id,
             'numero',            fa.numero,
             'montant_usd',       fa.montant_usd,
             'frais_service_usd', fa.frais_service_usd,
             'montant_paye_usd',  public.paye_usd(fa),
             'paye_usd',          public.paye_usd(fa),
             'solde_usd',         public.solde_usd(fa),
             'etat',              public.etat_paiement(fa),
             'statut',            fa.statut,
             'note',              fa.note,
             'lien_paiement',     fa.lien_paiement,
             'moyen',             fa.moyen,
             'echeance_le',       fa.echeance_le,
             'cree_le',           fa.cree_le,
             'payee_le',          fa.payee_le,
             'annulee_le',        fa.annulee_le,
             -- supabase-balance-devise.sql : la balance ajoutée et la devise du client
             'balance_usd',       fa.balance_usd,
             'devise_paiement',   fa.devise_paiement,
             'taux_paiement',     fa.taux_paiement,
             'taux_source',       fa.taux_source,
             'taux_le',           fa.taux_le,
             'lignes',            coalesce((
               select jsonb_agg(jsonb_build_object(
                        'libelle',      l.libelle,
                        'montant_usd',  l.montant_usd,
                        'quantite',     l.quantite,
                        'poids_lb',     l.poids_lb,
                        'tarif_lb_usd', l.tarif_lb_usd,
                        'colis',        co.numero) order by l.id)
               from public.facture_lignes l
               left join public.colis co on co.id = l.colis_id
               where l.facture_id = fa.id), '[]'::jsonb),
             'paiements',         coalesce((
               select jsonb_agg(jsonb_build_object(
                        'montant_usd', p.montant_usd,
                        'moyen',       p.moyen,
                        'paye_le',     p.paye_le) order by p.paye_le, p.cree_le)
               from public.paiements p
               where p.facture_id = fa.id and p.annule_le is null), '[]'::jsonb)) as j,
           fa.cree_le
    from public.factures fa
    where fa.client_id = (select auth.uid())
  ) f
$$;


-- 10. Droits ------------------------------------------------------------------------------------
-- Les aides ne sont ouvertes à personne ; les fonctions de l'équipe aux comptes connectés
-- seulement (chacune vérifie sa permission). Le rapport redéfini garde ses droits.
revoke execute on function public.contexte_devise() from public, anon, authenticated;
revoke execute on function public.verrou_balance_devise() from public, anon, authenticated;
revoke execute on function public.heriter_balance_devise() from public, anon, authenticated;
revoke execute on function public.taux_paiement_interne(text, timestamptz) from public, anon, authenticated;
revoke execute on function public.taux_du_jour() from public, anon;
revoke execute on function public.changer_balance_facture(uuid, numeric, text) from public, anon;
revoke execute on function public.regler_devise_facture(uuid, text, numeric, text) from public, anon;
grant execute on function public.taux_du_jour() to authenticated;
grant execute on function public.changer_balance_facture(uuid, numeric, text) to authenticated;
grant execute on function public.regler_devise_facture(uuid, text, numeric, text) to authenticated;


-- 11. Contrôle ---------------------------------------------------------------------------------
-- colonnes : 6 ; fonctions : 3 ; declencheurs : 2 ; ouvertes_aux_visiteurs : false ;
-- balances_posees : 0 et devises_posees : 0 juste après l'installation.
select (select count(*) from information_schema.columns
         where table_schema = 'public' and table_name = 'factures'
           and column_name in ('balance_usd', 'devise_paiement', 'taux_paiement', 'taux_source', 'taux_le',
                               'taux_par')) as colonnes,
       (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
         where n.nspname = 'public'
           and p.proname in ('taux_du_jour', 'changer_balance_facture', 'regler_devise_facture')) as fonctions,
       (select count(*) from pg_trigger
         where not tgisinternal and tgname in ('verrou_balance_devise', 'heriter_balance_devise')) as declencheurs,
       (has_function_privilege('anon', 'public.taux_du_jour()', 'execute')
        or has_function_privilege('anon', 'public.changer_balance_facture(uuid, numeric, text)', 'execute')
        or has_function_privilege('anon', 'public.regler_devise_facture(uuid, text, numeric, text)', 'execute'))
         as ouvertes_aux_visiteurs,
       (select count(*) from public.factures where balance_usd > 0) as balances_posees,
       (select count(*) from public.factures where devise_paiement is not null) as devises_posees;
