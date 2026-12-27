-- =============================================================================
-- Goship Express — centre comptable : le tableau de la vue d'ensemble (10/12/2026)
--
-- À exécuter une fois : Supabase > SQL Editor > New query > coller tout ce
-- fichier (bouton « Copy raw file » sur GitHub) > Run. Il AJOUTE une fonction de
-- LECTURE, compta_tableau(du, au). Il ne crée aucune table, ne touche à aucune donnée,
-- n'écrit aucune écriture comptable et se relance autant de fois qu'on veut.
--
-- Ordre d'installation : après supabase-app-intelligence.sql (outils/migrations.txt) ;
-- il n'a besoin que des fichiers du centre comptable (supabase-compta*.sql).
--
-- Pourquoi : la vue d'ensemble de l'onglet Comptabilité (assets/js/compta.js) montre des
-- courbes, des colonnes, un anneau et un calendrier. La page ne calcule rien : chaque
-- point vient d'ici, jour par jour, avec les MÊMES définitions que les états financiers
-- (supabase-compta-rapprochement.sql) — écritures PUBLIÉES seulement, en DOP :
--   * produits du jour  = crédit − débit des comptes de classe « produit » (compta_resultat) ;
--   * charges du jour   = débit − crédit des comptes de classe « charge » (compta_resultat) ;
--   * entrées / sorties = débits / crédits des comptes de trésorerie 11xx ce jour-là ;
--   * trésorerie        = solde des comptes 11xx à la fin du jour (compta_tresorerie) ;
--   * créances clients  = solde du compte « clients » (1200) à la fin du jour (compta_bilan) ;
--   * dettes fournisseurs = solde des comptes « fournisseurs » (2100) et « coûts du
--     transporteur à recevoir » (2110) à la fin du jour.
-- Les brouillons ne sont jamais additionnés : ils sont comptés à part (brouillons_en_attente).
-- La marge brute reste celle de compta_marge_brute (produit du transport − coût du
-- transporteur) : jamais le bénéfice net. Une variation contre zéro vaut null, jamais
-- l'infini. Les échéances des fournisseurs gardent leur devise : aucun taux n'est deviné.
--
-- Permission : accounting.view (administrateur, gérant). Ni employé, ni client, ni visiteur.
--
-- Contenu :
--    1. garde
--    2. compta_tableau
--    3. droits
--    4. contrôle
-- =============================================================================


-- 1. Garde ------------------------------------------------------------------------
do $garde$
begin
  if to_regprocedure('public.compta_resultat(date, date)') is null
     or to_regprocedure('public.compta_marge_brute(date, date)') is null then
    raise exception 'Installez d''abord les fichiers du centre comptable, jusqu''à supabase-compta-rapprochement.sql (outils/migrations.txt).';
  end if;
end;
$garde$;


-- 2. compta_tableau -----------------------------------------------------------------
-- Une période (au plus 366 jours) : chaque jour, ses chiffres ; les chiffres clés de la
-- période et de la période précédente de même longueur ; la répartition des produits et de
-- la trésorerie ; la marge ; les échéances des fournisseurs ; les dernières écritures.
create or replace function public.compta_tableau(p_du date, p_au date)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_jours     int;
  v_prec_du   date;
  v_prec_au   date;
  v_series    jsonb;
  v_cles      jsonb;
  v_prod      jsonb;
  v_treso     jsonb;
  v_marge     jsonb;
  v_ech       jsonb;
  v_dern      jsonb;
  v_demarre   date;
begin
  perform public.exiger_permission('accounting.view');
  if p_du is null or p_au is null or p_au < p_du then
    perform public.erreur_metier('DATE_INVALID', 'Une période : du … au …');
  end if;
  v_jours := p_au - p_du + 1;
  if v_jours > 366 then
    perform public.erreur_metier('DATE_INVALID', 'Le tableau couvre une année au plus.');
  end if;
  v_prec_au := p_du - 1;
  v_prec_du := p_du - v_jours;
  select demarre_le into v_demarre from public.compta_reglages limit 1;

  -- Les mouvements publiés, jour par jour, et les soldes de départ (tout ce qui précède « du »)
  with mouvements as (
    select e.date_comptable as jour, c.classe, c.code, c.systeme,
           l.debit_dop as d, l.credit_dop as k
      from public.compta_lignes l
      join public.compta_ecritures e on e.id = l.ecriture_id
      join public.compta_comptes c on c.id = l.compte_id
     where e.statut = 'publiee' and e.date_comptable <= p_au
  ),
  depart as (
    select coalesce(sum(d - k) filter (where classe = 'actif' and code like '11%'), 0) as treso,
           coalesce(sum(d - k) filter (where systeme = 'clients'), 0) as creances,
           coalesce(sum(k - d) filter (where systeme in ('fournisseurs', 'transporteur_a_recevoir')), 0) as dettes
      from mouvements where jour < p_du
  ),
  jours as (
    select g::date as jour from generate_series(p_du, p_au, interval '1 day') g
  ),
  par_jour as (
    select j.jour,
           coalesce(sum(m.k - m.d) filter (where m.classe = 'produit'), 0) as produits,
           coalesce(sum(m.d - m.k) filter (where m.classe = 'charge'), 0) as charges,
           coalesce(sum(m.d) filter (where m.classe = 'actif' and m.code like '11%'), 0) as entrees,
           coalesce(sum(m.k) filter (where m.classe = 'actif' and m.code like '11%'), 0) as sorties,
           coalesce(sum(m.d - m.k) filter (where m.classe = 'actif' and m.code like '11%'), 0) as net_treso,
           coalesce(sum(m.d - m.k) filter (where m.systeme = 'clients'), 0) as net_creances,
           coalesce(sum(m.k - m.d) filter (where m.systeme in ('fournisseurs', 'transporteur_a_recevoir')), 0) as net_dettes,
           (select count(*) from public.compta_ecritures e2 where e2.statut = 'publiee' and e2.date_comptable = j.jour) as ecritures
      from jours j left join mouvements m on m.jour = j.jour
     group by j.jour
  ),
  cumul as (
    select p.*,
           (select treso from depart) + sum(net_treso) over w as tresorerie,
           (select creances from depart) + sum(net_creances) over w as creances,
           (select dettes from depart) + sum(net_dettes) over w as dettes
      from par_jour p
    window w as (order by jour rows between unbounded preceding and current row)
  )
  select jsonb_agg(jsonb_build_object(
           'jour', jour, 'produits', produits, 'charges', charges, 'resultat', produits - charges,
           'entrees', entrees, 'sorties', sorties, 'tresorerie', tresorerie,
           'creances', creances, 'dettes', dettes, 'ecritures', ecritures) order by jour)
    into v_series from cumul;

  -- Les chiffres clés : la période, et la précédente de même longueur pour la variation
  with periode(nom, du, au) as (values ('courante', p_du, p_au), ('precedente', v_prec_du, v_prec_au)),
  chiffres as (
    select p.nom,
           coalesce(sum(l.credit_dop - l.debit_dop) filter (where c.classe = 'produit' and e.date_comptable between p.du and p.au), 0) as produits,
           coalesce(sum(l.debit_dop - l.credit_dop) filter (where c.classe = 'charge' and e.date_comptable between p.du and p.au), 0) as charges,
           coalesce(sum(l.debit_dop - l.credit_dop) filter (where c.classe = 'actif' and c.code like '11%' and e.date_comptable <= p.au), 0) as tresorerie,
           coalesce(sum(l.debit_dop - l.credit_dop) filter (where c.systeme = 'clients' and e.date_comptable <= p.au), 0) as creances,
           coalesce(sum(l.credit_dop - l.debit_dop) filter (where c.systeme in ('fournisseurs', 'transporteur_a_recevoir') and e.date_comptable <= p.au), 0) as dettes
      from periode p
      left join public.compta_ecritures e on e.statut = 'publiee' and e.date_comptable <= p.au
      left join public.compta_lignes l on l.ecriture_id = e.id
      left join public.compta_comptes c on c.id = l.compte_id
     group by p.nom
  ),
  avec_resultat as (
    select x.*, x.produits - x.charges as resultat from chiffres x
  ),
  deux as (
    select (select to_jsonb(x) - 'nom' from avec_resultat x where nom = 'courante') as cour,
           (select to_jsonb(x) - 'nom' from avec_resultat x where nom = 'precedente') as prec
  )
  select jsonb_object_agg(cle, jsonb_build_object(
           'valeur', (cour ->> cle)::numeric,
           'precedente', (prec ->> cle)::numeric,
           'variation', case when (prec ->> cle)::numeric = 0 then null
                             else round(((cour ->> cle)::numeric - (prec ->> cle)::numeric) / abs((prec ->> cle)::numeric), 4) end))
    into v_cles
    from deux, unnest(array['produits', 'charges', 'resultat', 'tresorerie', 'creances', 'dettes']) cle;

  -- Les produits de la période, compte par compte (transport, frais de service, autres)
  select coalesce(jsonb_agg(jsonb_build_object('code', code, 'nom', nom, 'systeme', systeme, 'montant', montant) order by code), '[]')
    into v_prod
    from (select c.code, c.nom, c.systeme, sum(l.credit_dop - l.debit_dop) as montant
            from public.compta_lignes l
            join public.compta_ecritures e on e.id = l.ecriture_id
            join public.compta_comptes c on c.id = l.compte_id
           where e.statut = 'publiee' and e.date_comptable between p_du and p_au and c.classe = 'produit'
           group by c.code, c.nom, c.systeme
          having sum(l.credit_dop - l.debit_dop) <> 0) x;

  -- La trésorerie à la fin de la période, compte par compte (caisse, banques, portefeuilles)
  select coalesce(jsonb_agg(jsonb_build_object('code', code, 'nom', nom, 'solde', solde) order by code), '[]')
    into v_treso
    from (select c.code, c.nom,
                 coalesce(sum(l.debit_dop - l.credit_dop) filter (where e.statut = 'publiee' and e.date_comptable <= p_au), 0) as solde
            from public.compta_comptes c
            left join public.compta_lignes l on l.compte_id = c.id
            left join public.compta_ecritures e on e.id = l.ecriture_id
           where c.classe = 'actif' and c.code like '11%'
           group by c.code, c.nom) x;

  -- La marge brute de la période : celle de compta_marge_brute, et sa part du produit du
  -- transport (null quand il n'y a pas de produit : jamais une division par zéro)
  select jsonb_build_object(
           'libelle', 'Marge brute (pas le bénéfice net)',
           'produits_transport', mb -> 'comptabilisee' -> 'produits_transport',
           'cout_transporteur', mb -> 'comptabilisee' -> 'cout_transporteur',
           'marge_brute', (mb -> 'comptabilisee' ->> 'produits_transport')::numeric - (mb -> 'comptabilisee' ->> 'cout_transporteur')::numeric,
           'taux', case when (mb -> 'comptabilisee' ->> 'produits_transport')::numeric > 0
                        then round(((mb -> 'comptabilisee' ->> 'produits_transport')::numeric - (mb -> 'comptabilisee' ->> 'cout_transporteur')::numeric)
                                   / (mb -> 'comptabilisee' ->> 'produits_transport')::numeric, 4) end)
    into v_marge
    from (select public.compta_marge_brute(p_du, p_au) as mb) x;

  -- Les échéances des factures des fournisseurs encore à payer : en retard, puis les
  -- 45 jours qui suivent la fin de la période ; le reste dû dans la devise de la facture
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', f.id, 'fournisseur', fo.nom, 'numero', f.numero, 'echeance', f.echeance,
           'devise', f.devise, 'reste', f.montant - f.paye, 'en_retard', f.echeance < public.compta_aujourdhui())
           order by f.echeance, fo.nom, f.numero), '[]')
    into v_ech
    from public.factures_fournisseurs f join public.fournisseurs fo on fo.id = f.fournisseur_id
   where f.statut = 'a_payer' and f.echeance is not null and f.echeance <= p_au + 45;

  -- Les six dernières écritures publiées de la période
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', id, 'numero', numero, 'date', date_comptable, 'libelle', libelle,
           'origine', origine, 'total_dop', total_dop) order by date_comptable desc, numero desc), '[]')
    into v_dern
    from (select e.id, e.numero, e.date_comptable, e.libelle, e.origine, e.total_dop
            from public.compta_ecritures e
           where e.statut = 'publiee' and e.date_comptable between p_du and p_au
           order by e.date_comptable desc, e.numero desc limit 6) x;

  return jsonb_build_object(
    'du', p_du, 'au', p_au, 'precedente', jsonb_build_object('du', v_prec_du, 'au', v_prec_au),
    'devise', public.compta_devise_fonctionnelle(), 'base', 'écritures publiées',
    'demarre_le', v_demarre,
    'brouillons_en_attente', public.compta_brouillons_entre(p_du, p_au),
    'cles', v_cles,
    'jours', coalesce(v_series, '[]'::jsonb),
    'produits_par_compte', v_prod,
    'tresorerie_par_compte', v_treso,
    'marge', v_marge,
    'echeances', v_ech,
    'dernieres_ecritures', v_dern);
end;
$$;


-- 3. Droits ------------------------------------------------------------------------
revoke execute on function public.compta_tableau(date, date) from public, anon;
grant execute on function public.compta_tableau(date, date) to authenticated;


-- 4. Contrôle ----------------------------------------------------------------------
-- Attendu : t | f | t  (la fonction existe ; un visiteur ne peut pas l'appeler ; un compte
-- connecté le peut, et la fonction vérifie elle-même accounting.view)
select to_regprocedure('public.compta_tableau(date, date)') is not null as fonction,
       has_function_privilege('anon', 'public.compta_tableau(date, date)', 'execute') as visiteur,
       has_function_privilege('authenticated', 'public.compta_tableau(date, date)', 'execute') as connecte;
