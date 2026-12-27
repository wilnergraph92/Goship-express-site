-- =============================================================================
-- Goship Express — centre comptable, Phase 4 : le multi-devise (01/12/2026)
--
-- À exécuter une fois : Supabase > SQL Editor > New query > coller tout ce
-- fichier (bouton « Copy raw file » sur GitHub) > Run. Il AJOUTE deux colonnes aux
-- tables comptables (valeurs par défaut neutres), une table fermée et des fonctions,
-- et REDÉFINIT sept fonctions comptables des fichiers précédents (liste plus bas). Il
-- ne touche à aucune facture, aucun paiement, aucune donnée existante, et se relance
-- autant de fois qu'on veut.
--
-- Ordre d'installation : après supabase-compta-fournisseurs.sql (outils/migrations.txt).
-- Relancer supabase-compta.sql, supabase-compta-clients.sql ou
-- supabase-compta-fournisseurs.sql impose de relancer celui-ci ensuite.
--
-- Pourquoi : la comptabilité tient en pesos (DOP), les factures sont en dollars, et
-- l'argent arrive aussi en gourdes (MonCash, NatCash) ou en pesos (Azul). Phase 4 du
-- cahier des charges : garder chaque montant dans sa devise d'origine, convertir avec un
-- taux vérifié figé, ne jamais soustraire deux devises, et calculer la marge brute en DOP.
--
-- Les règles (à faire valider par le comptable) :
--   * Une créance (ou une dette) en devise garde sa VALEUR HISTORIQUE en DOP : celle du
--     taux du jour de la facture. Quand on la solde, la ligne qui la solde porte cette
--     valeur historique (« dop_fixe »), au prorata, le dernier paiement prenant tout le
--     reste : la créance d'une facture payée retombe à 0 en dollars ET en pesos.
--   * L'argent reçu (ou versé) se convertit au taux vérifié du jour du paiement, dans la
--     devise réellement reçue. La différence en DOP est un gain ou une perte de change
--     RÉALISÉ, sur le compte 6900 (« solde_change » d'une écriture de règlement).
--   * Le revenu (et, pour les fournisseurs, la charge) est compté à la valeur historique
--     de la facture : le change n'est jamais mêlé au chiffre d'affaires.
--   * La devise réellement reçue se note sur un paiement (noter_devise_recue) : l'écriture
--     du paiement est alors refaite (extourne de l'ancienne, nouvelle écriture), jamais
--     modifiée.
--   * Change LATENT (réévaluer en fin de mois une créance encore due) : NON fait, la
--     politique n'est pas définie (cahier des charges : ne pas l'inventer).
--   * Un montant DOP fixé n'est accepté que des écritures de la base elle-même
--     (compta_ecrire_auto) : une écriture saisie à la main passe toujours par un taux
--     vérifié.
--
-- Redéfinies ici (copies des précédentes, plus les règles ci-dessus) :
--   supabase-compta.sql             compta_ecrire_lignes, compta_creer_interne,
--                                   compta_publier_interne, compta_extourner_interne
--   supabase-compta-clients.sql     compta_ecrire_auto, compta_comptabiliser_paiement
--   supabase-compta-fournisseurs.sql compta_ecrire_paiement_fournisseur
--
-- Contenu :
--    1. garde
--    2. colonnes ajoutées
--    3. fonctions de la Phase 1 redéfinies
--    4. écriture automatique (drapeau interne)
--    5. la devise réellement reçue sur un paiement
--    6. le paiement d'un client : valeur historique, devise reçue, change réalisé
--    7. le paiement d'un fournisseur : idem
--    8. lectures : conversion, change réalisé, marge brute
--    9. droits
--   10. contrôle
-- =============================================================================


-- 1. Garde ------------------------------------------------------------------------
do $garde$
begin
  if to_regprocedure('public.soumettre_depense(jsonb, text)') is null then
    raise exception 'Installez d''abord supabase-compta-fournisseurs.sql (outils/migrations.txt).';
  end if;
end
$garde$;


-- 2. Colonnes ajoutées (valeurs par défaut neutres : rien ne change pour l'existant) ------
-- dop_fixe : le montant en DOP de la ligne est sa valeur historique, posée à l'écriture.
alter table public.compta_lignes add column if not exists dop_fixe boolean not null default false;
-- solde_change : écriture de règlement ; son écart en DOP va au compte des écarts de change.
alter table public.compta_ecritures add column if not exists solde_change boolean not null default false;


-- 3. Fonctions de la Phase 1, redéfinies ------------------------------------------------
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
  v_dop      numeric;
  v_interne  boolean := coalesce(current_setting('goship.compta_interne', true), '') = 'oui';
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
    -- Un montant en DOP déjà fixé (la valeur historique d'une créance ou d'une dette que
    -- l'on solde) : seulement pour les écritures de la base elle-même (compta_ecrire_auto),
    -- jamais pour une écriture saisie, et jamais pour une ligne déjà en DOP.
    v_dop := null;
    if v_interne and l ? 'dop' and v_devise <> public.compta_devise_fonctionnelle() then
      v_dop := public.compta_montant(l ->> 'dop');
      if v_dop is null or v_dop < 0 or round(v_dop, 2) <> v_dop then
        perform public.erreur_metier('AMOUNT_INVALID', 'Ligne ' || v_rang || ' : montant en DOP illisible.');
      end if;
    end if;
    insert into public.compta_lignes (ecriture_id, rang, compte_id, libelle, devise, debit, credit, taux_id,
                                      client_id, colis_id, facture_id, paiement_id, dop_fixe, debit_dop, credit_dop)
    values (p_ecriture, v_rang, v_compte.id, left(trim(coalesce(l ->> 'libelle', '')), 300), v_devise,
            v_debit, v_credit, v_taux.id,
            nullif(l ->> 'client_id', '')::uuid, nullif(l ->> 'colis_id', '')::uuid,
            nullif(l ->> 'facture_id', '')::uuid, nullif(l ->> 'paiement_id', '')::uuid,
            v_dop is not null,
            case when v_dop is not null then case when v_debit > 0 then v_dop else 0 end end,
            case when v_dop is not null then case when v_credit > 0 then v_dop else 0 end end);
  end loop;
end;
$$;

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
                                       cle_source, cree_par, solde_change)
  values (v_date, v_taux_au, v_libelle, p_origine,
          nullif(trim(coalesce(p_ecriture ->> 'source_type', '')), ''),
          nullif(left(trim(coalesce(p_ecriture ->> 'source_id', '')), 100), ''),
          v_cle, auth.uid(),
          coalesce(current_setting('goship.compta_interne', true), '') = 'oui'
            and coalesce(p_ecriture ->> 'solde_change', '') = 'true')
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
    if l.dop_fixe then
      -- La valeur historique est gardée telle quelle ; le taux affiché en découle
      update public.compta_lignes
         set taux_id = null, debit_dop = coalesce(l.debit_dop, 0), credit_dop = coalesce(l.credit_dop, 0),
             dop_par_unite = round((coalesce(l.debit_dop, 0) + coalesce(l.credit_dop, 0)) / (l.debit + l.credit), 6)
       where id = l.id;
    elsif l.devise = v_fonct then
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
  if v_ecart <> 0 and v.solde_change then
    -- Un règlement (paiement d'une créance ou d'une dette en devise) : l'écart en DOP entre
    -- la valeur historique et la valeur du jour est un gain ou une perte de change RÉALISÉ.
    select id into v_arrondi from public.compta_comptes where systeme = 'ecarts_change' and actif;
    if v_arrondi is null then
      perform public.erreur_metier('ACCOUNT_UNKNOWN', 'Le compte des écarts de change manque.');
    end if;
    insert into public.compta_lignes (ecriture_id, rang, compte_id, libelle, devise, debit, credit,
                                      dop_par_unite, debit_dop, credit_dop)
    values (p_ecriture, (select max(rang) + 1 from public.compta_lignes where ecriture_id = p_ecriture),
            v_arrondi, case when v_ecart > 0 then 'Gain de change réalisé' else 'Perte de change réalisée' end, v_fonct,
            greatest(-v_ecart, 0), greatest(v_ecart, 0), 1, greatest(-v_ecart, 0), greatest(v_ecart, 0));
  elsif v_ecart <> 0 then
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
                                       extourne_de, motif, cree_par, solde_change)
  values (v_date, left('Extourne n° ' || v.numero || ' — ' || v.libelle, 300), 'extourne',
          v.source_type, v.source_id, 'extourne:' || v.id, v.id, left(trim(p_motif), 300), auth.uid(), v.solde_change)
  returning id into v_id;
  insert into public.compta_lignes (ecriture_id, rang, compte_id, libelle, devise, debit, credit, taux_id,
                                    client_id, colis_id, facture_id, paiement_id, dop_fixe, debit_dop, credit_dop)
  select v_id, l.rang, l.compte_id, l.libelle, l.devise, l.credit, l.debit, l.taux_id,
         l.client_id, l.colis_id, l.facture_id, l.paiement_id,
         l.dop_fixe, case when l.dop_fixe then l.credit_dop end, case when l.dop_fixe then l.debit_dop end
    from public.compta_lignes l where l.ecriture_id = p_ecriture;
  perform public.auditer('compta.ecriture.extourne', 'ecriture', p_ecriture::text, null,
                         jsonb_build_object('extourne', v_id, 'motif', left(trim(p_motif), 300)));
  return public.compta_publier_interne(v_id);
end;
$$;


-- 4. Écriture automatique : seule porte des montants DOP fixés et du solde de change -----
create or replace function public.compta_ecrire_auto(p_ecriture jsonb, p_cle text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  r    jsonb;
  v_id uuid;
begin
  perform set_config('goship.compta_interne', 'oui', true);
  r := public.compta_creer_interne(p_ecriture, 'automatique', p_cle, false);
  perform set_config('goship.compta_interne', '', true);
  v_id := (r ->> 'id')::uuid;
  if (r ->> 'deja')::boolean then
    return v_id;
  end if;
  begin
    perform public.compta_publier_interne(v_id);
  exception when others then
    insert into public.compta_anomalies (source, source_id, code, message)
    values ('compta_publication', v_id::text, left(sqlerrm, 60), 'Écriture automatique laissée en brouillon');
  end;
  return v_id;
end;
$$;


-- 5. La devise réellement reçue sur un paiement -----------------------------------------
-- Le paiement reste en dollars (il solde une facture en dollars) ; on note à côté ce qui
-- est vraiment entré dans la caisse : 6 600 HTG par MonCash, 3 100 DOP par Azul.
create table if not exists public.compta_paiements_devises (
  paiement_id uuid primary key,          -- référence stable, sans clé étrangère
  devise      text not null references public.compta_devises (code),
  montant     numeric(14, 2) not null check (montant > 0),
  note        text not null default '' check (length(note) <= 300),
  saisi_par   uuid,
  saisi_le    timestamptz not null default now()
);
alter table public.compta_paiements_devises enable row level security;
revoke all on public.compta_paiements_devises from public, anon, authenticated;
drop trigger if exists compta_sans_effacement on public.compta_paiements_devises;
create trigger compta_sans_effacement before delete on public.compta_paiements_devises
  for each row execute function public.compta_sans_effacement();

create or replace function public.compta_devise_recue_fige()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  perform public.erreur_metier('RECORD_LOCKED',
    'La devise reçue d''un paiement ne se modifie pas : annulez le paiement et enregistrez-le de nouveau.');
  return null;
end;
$$;
drop trigger if exists compta_devise_recue_fige on public.compta_paiements_devises;
create trigger compta_devise_recue_fige before update on public.compta_paiements_devises
  for each row execute function public.compta_devise_recue_fige();

-- Noter la devise reçue (payments.create : qui encaisse). Une seule fois par paiement ;
-- jamais pour un paiement annulé ; une autre devise que le dollar.
create or replace function public.noter_devise_recue(p_paiement uuid, p_devise text, p_montant numeric, p_note text default '')
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  p        public.paiements;
  v_devise text := upper(trim(coalesce(p_devise, '')));
  v_mt     numeric;
begin
  perform public.exiger_permission('payments.create');
  select * into p from public.paiements where id = p_paiement for update;
  if p.id is null then
    perform public.erreur_metier('PAYMENT_NOT_FOUND', 'Paiement introuvable.');
  end if;
  if p.annule_le is not null then
    perform public.erreur_metier('PAYMENT_CANCELLED', 'Ce paiement est annulé.');
  end if;
  if v_devise = 'USD' then
    perform public.erreur_metier('CURRENCY_SAME', 'Le paiement est déjà en dollars : rien à noter.');
  end if;
  v_mt := public.compta_lire_montant(p_montant::text, v_devise);
  if exists (select 1 from public.compta_paiements_devises where paiement_id = p.id) then
    perform public.erreur_metier('ALREADY_NOTED', 'La devise reçue de ce paiement est déjà notée.');
  end if;
  insert into public.compta_paiements_devises (paiement_id, devise, montant, note, saisi_par)
  values (p.id, v_devise, v_mt, left(trim(coalesce(p_note, '')), 300), auth.uid());
  perform public.auditer('compta.paiement.devise_recue', 'paiement', p.id::text, null,
                         jsonb_build_object('devise', v_devise, 'montant', v_mt, 'montant_usd', p.montant_usd));
  -- L'écriture du paiement, refaite dans la devise reçue (sans effet avant le démarrage)
  perform public.compta_comptabiliser_paiement(p.id);
  return jsonb_build_object('paiement_id', p.id, 'devise', v_devise, 'montant', v_mt, 'montant_usd', p.montant_usd);
end;
$$;

-- La valeur historique (en DOP) de ce qui reste d'un compte pour un ensemble d'écritures :
-- reste en devise, reste en DOP, et « incomplet » si l'une d'elles attend encore (brouillon)
create or replace function public.compta_reste_historique(p_systeme text, p_cles text[], p_facture uuid default null)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'devise', coalesce(sum(l.debit - l.credit), 0),
    'dop', coalesce(sum(coalesce(l.debit_dop, 0) - coalesce(l.credit_dop, 0)), 0),
    'incomplet', coalesce(bool_or(e.statut = 'brouillon'), false))
    from public.compta_lignes l
    join public.compta_ecritures e on e.id = l.ecriture_id
    join public.compta_comptes c on c.id = l.compte_id
   where c.systeme = p_systeme
     and ((p_facture is not null and l.facture_id = p_facture) or e.cle_source = any (p_cles))
$$;

-- La part historique d'un montant : au prorata, ou tout le reste s'il solde le compte
create or replace function public.compta_part_historique(p_montant numeric, p_reste jsonb)
returns numeric
language sql
immutable
set search_path = ''
as $$
  select case
    when (p_reste ->> 'incomplet')::boolean or (p_reste ->> 'devise')::numeric = 0 then null
    when abs(p_montant) >= abs((p_reste ->> 'devise')::numeric) then abs((p_reste ->> 'dop')::numeric)
    else abs(round(p_montant * (p_reste ->> 'dop')::numeric / (p_reste ->> 'devise')::numeric, 2)) end
$$;


-- 6. Le paiement d'un client ---------------------------------------------------------------
create or replace function public.compta_comptabiliser_paiement(p_paiement uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  p          public.paiements;
  f          public.factures;
  d          public.compta_paiements_devises;
  v_cle      text;
  v_ancienne text := 'paiement:' || p_paiement;
  v_tresor   text;
  v_parts    numeric[];
  v_comptes  text[] := array[public.compta_code('produit_transport'), public.compta_code('produit_frais_service'),
                             public.compta_code('autres_produits')];
  v_libelles text[] := array['Transport', 'Frais de service', 'Autres'];
  v_total    numeric;
  v_reste    numeric;
  v_reste_dop numeric;
  v_part     numeric;
  v_part_dop numeric;
  v_dernier  integer;
  v_lignes   jsonb;
  v_hist     numeric;     -- valeur historique (DOP) de la part de créance soldée
  i          integer;
begin
  if public.compta_debut() is null or p_paiement is null then
    return;
  end if;
  select * into p from public.paiements where id = p_paiement;
  select * into f from public.factures where id = p.facture_id;
  if p.id is null or f.id is null then
    return;
  end if;
  select * into d from public.compta_paiements_devises where paiement_id = p.id;
  v_cle := case when d.paiement_id is null then v_ancienne else v_ancienne || ':devise' end;
  -- La créance d'abord : une facture d'avant le démarrage y entre pour son reste dû
  perform public.compta_synchroniser_facture(f.id);

  if p.annule_le is not null then
    perform public.compta_defaire(v_ancienne,
      left('Paiement annulé : ' || coalesce(nullif(p.motif_annulation, ''), 'sans motif'), 300));
    perform public.compta_defaire(v_ancienne || ':devise',
      left('Paiement annulé : ' || coalesce(nullif(p.motif_annulation, ''), 'sans motif'), 300));
    perform public.compta_synchroniser_facture(f.id);
    return;
  end if;

  if exists (select 1 from public.compta_ecritures where cle_source = v_cle)
     or not public.compta_paiement_compte(p, f) then
    return;
  end if;
  -- La devise reçue arrive après l'écriture en dollars : l'ancienne est extournée
  if v_cle <> v_ancienne then
    perform public.compta_defaire(v_ancienne, 'Devise reçue notée : écriture refaite en ' || d.devise);
  end if;

  v_tresor := coalesce((select compte_code from public.compta_moyens where moyen = p.moyen),
                       public.compta_code('encaissements_a_classer'));
  -- La valeur historique de la part de créance que ce paiement solde (null : la créance
  -- attend encore un taux, on garde alors le taux du jour partout)
  v_hist := public.compta_part_historique(p.montant_usd,
              public.compta_reste_historique('clients', array[]::text[], f.id));
  v_parts := array[
    coalesce((select sum(montant_usd) from public.facture_lignes where facture_id = f.id and colis_id is not null), 0),
    coalesce(f.frais_service_usd, 0), 0];
  v_parts[3] := greatest(f.montant_usd - v_parts[1] - v_parts[2], 0);
  v_total := v_parts[1] + v_parts[2] + v_parts[3];
  if v_total <= 0 then
    v_parts := array[0, 0, 1];
    v_total := 1;
  end if;
  v_dernier := case when v_parts[3] > 0 then 3 when v_parts[2] > 0 then 2 else 1 end;
  v_reste := p.montant_usd;
  v_reste_dop := v_hist;
  v_lignes := jsonb_build_array(
    -- La trésorerie : ce qui est vraiment entré, dans sa devise, au taux du jour
    jsonb_build_object('compte', v_tresor, 'debit', coalesce(d.montant, p.montant_usd)::text,
                       'devise', coalesce(d.devise, 'USD'),
                       'libelle', 'Encaissement ' || p.moyen || case when p.reference <> '' then ' · ' || p.reference else '' end,
                       'paiement_id', p.id, 'facture_id', f.id, 'client_id', p.client_id),
    -- La créance soldée et le revenu à encaisser : à leur valeur historique
    jsonb_strip_nulls(jsonb_build_object('compte', public.compta_code('clients'), 'credit', p.montant_usd::text,
                       'devise', 'USD', 'dop', v_hist::text,
                       'paiement_id', p.id, 'facture_id', f.id, 'client_id', p.client_id)),
    jsonb_strip_nulls(jsonb_build_object('compte', public.compta_code('revenus_a_encaisser'), 'debit', p.montant_usd::text,
                       'devise', 'USD', 'dop', v_hist::text, 'libelle', 'Revenu encaissé',
                       'paiement_id', p.id, 'facture_id', f.id, 'client_id', p.client_id)));
  for i in 1 .. 3 loop
    if v_parts[i] > 0 then
      v_part := case when i = v_dernier then v_reste else round(p.montant_usd * v_parts[i] / v_total, 2) end;
      v_part_dop := case when v_hist is null then null
                         when i = v_dernier then v_reste_dop
                         else round(v_hist * v_parts[i] / v_total, 2) end;
      v_reste := v_reste - v_part;
      v_reste_dop := v_reste_dop - coalesce(v_part_dop, 0);
      if v_part > 0 then
        v_lignes := v_lignes || jsonb_build_array(jsonb_strip_nulls(jsonb_build_object(
          'compte', v_comptes[i], 'credit', v_part::text, 'devise', 'USD', 'dop', v_part_dop::text,
          'libelle', v_libelles[i], 'paiement_id', p.id, 'facture_id', f.id, 'client_id', p.client_id)));
      end if;
    end if;
  end loop;
  perform public.compta_ecrire_auto(jsonb_build_object(
    'date', public.compta_jour_ouvert((p.paye_le at time zone 'America/Santo_Domingo')::date),
    'libelle', left('Paiement de la facture ' || coalesce(f.numero, '')
                    || case when d.paiement_id is not null then ' (reçu en ' || d.devise || ')' else '' end, 300),
    'source_type', 'paiement', 'source_id', p.id::text, 'solde_change', true, 'lignes', v_lignes), v_cle);
end;
$$;


-- 7. Le paiement d'un fournisseur ----------------------------------------------------------
create or replace function public.compta_ecrire_paiement_fournisseur(p_paiement uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  p      public.paiements_fournisseurs;
  f      public.factures_fournisseurs;
  s      public.fournisseurs;
  v_cles text[];
  v_hist numeric;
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
    -- La valeur historique de la dette (facture et paiements déjà passés), si la facture
    -- est dans une autre devise que le DOP
    if f.devise <> public.compta_devise_fonctionnelle() then
      select array_agg(c) into v_cles
        from (select 'facture_fournisseur:' || f.id as c
              union all select 'paiement_fournisseur:' || x.id from public.paiements_fournisseurs x
                         where x.facture_fournisseur_id = f.id and x.id <> p.id
              union all select 'extourne:' || e.id from public.compta_ecritures e
                         where e.cle_source in (select 'paiement_fournisseur:' || x.id from public.paiements_fournisseurs x
                                                 where x.facture_fournisseur_id = f.id)) k;
      v_hist := public.compta_part_historique(-p.montant, public.compta_reste_historique('fournisseurs', v_cles));
    end if;
    perform public.compta_ecrire_auto(jsonb_build_object(
      'date', public.compta_jour_ouvert(p.paye_le),
      'libelle', left('Paiement de la facture ' || f.numero || ' — ' || s.nom, 300),
      'source_type', 'paiement_fournisseur', 'source_id', p.id::text, 'solde_change', true,
      'lignes', jsonb_build_array(
        jsonb_strip_nulls(jsonb_build_object('compte', public.compta_code('fournisseurs'), 'debit', p.montant::text,
                           'devise', p.devise, 'dop', v_hist::text, 'libelle', s.nom)),
        jsonb_build_object('compte', p.compte_tresorerie, 'credit', p.montant::text, 'devise', p.devise,
                           'libelle', case when p.reference <> '' then 'Réf. ' || p.reference else '' end),
        jsonb_strip_nulls(jsonb_build_object('compte', f.compte_charge, 'debit', p.montant::text, 'devise', p.devise,
                           'dop', v_hist::text, 'libelle', s.nom)),
        jsonb_strip_nulls(jsonb_build_object('compte', public.compta_code('charges_a_decaisser'), 'credit', p.montant::text,
                           'devise', p.devise, 'dop', v_hist::text)))),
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


-- 8. Lectures --------------------------------------------------------------------------------
-- Convertir un montant d'une devise à une autre, à un instant, avec les taux VÉRIFIÉS
-- (passage par le DOP). Le sens et les taux employés sont rendus ; sans taux : refus.
create or replace function public.compta_convertir(p_montant numeric, p_de text, p_vers text,
                                                   p_moment timestamptz default now())
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_fonct text := public.compta_devise_fonctionnelle();
  v_de    text := upper(trim(coalesce(p_de, '')));
  v_vers  text := upper(trim(coalesce(p_vers, '')));
  t_de    public.compta_taux_change;
  t_vers  public.compta_taux_change;
  r_de    numeric := 1;
  r_vers  numeric := 1;
  v_dop   numeric;
  v_dec   smallint;
begin
  perform public.exiger_permission('accounting.view');
  select decimales into v_dec from public.compta_devises where code = v_vers;
  if v_dec is null or not exists (select 1 from public.compta_devises where code = v_de) then
    perform public.erreur_metier('CURRENCY_UNKNOWN', 'Devise inconnue.');
  end if;
  if p_montant is null then
    perform public.erreur_metier('AMOUNT_INVALID', 'Un montant.');
  end if;
  if v_de <> v_fonct then
    t_de := public.compta_taux_applicable(v_de, p_moment);
    if t_de.id is null then
      perform public.erreur_metier('RATE_MISSING', 'Aucun taux vérifié pour ' || v_de || ' à cette date.');
    end if;
    r_de := t_de.dop_par_unite;
  end if;
  if v_vers <> v_fonct then
    t_vers := public.compta_taux_applicable(v_vers, p_moment);
    if t_vers.id is null then
      perform public.erreur_metier('RATE_MISSING', 'Aucun taux vérifié pour ' || v_vers || ' à cette date.');
    end if;
    r_vers := t_vers.dop_par_unite;
  end if;
  v_dop := p_montant * r_de;
  return jsonb_build_object(
    'montant', p_montant, 'de', v_de, 'vers', v_vers, 'moment', p_moment,
    'resultat', round(v_dop / r_vers, v_dec),
    'equivalent_dop', round(v_dop, 2),
    'sens', 'DOP pour 1 unité',
    'taux', jsonb_build_object(v_de, r_de, v_vers, r_vers),
    'taux_ids', jsonb_strip_nulls(jsonb_build_object(v_de, t_de.id, v_vers, t_vers.id)));
end;
$$;

-- Le change réalisé d'une période : chaque gain ou perte (compte 6900), publiés
create or replace function public.compta_change_realise(p_du date, p_au date)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.exiger_permission('accounting.view');
  if p_du is null or p_au is null or p_au < p_du then
    perform public.erreur_metier('DATE_INVALID', 'Une période : du … au …');
  end if;
  return (
    select jsonb_build_object('du', p_du, 'au', p_au, 'devise', 'DOP', 'base', 'publiees',
      'gains', coalesce(sum(l.credit_dop), 0), 'pertes', coalesce(sum(l.debit_dop), 0),
      'net', coalesce(sum(l.credit_dop - l.debit_dop), 0),
      'lignes', coalesce(jsonb_agg(jsonb_build_object('ecriture', e.numero, 'date', e.date_comptable,
                  'libelle', e.libelle, 'gain', l.credit_dop, 'perte', l.debit_dop) order by e.date_comptable, e.numero), '[]'::jsonb))
      from public.compta_lignes l
      join public.compta_ecritures e on e.id = l.ecriture_id
      join public.compta_comptes c on c.id = l.compte_id
     where c.systeme = 'ecarts_change' and e.statut = 'publiee' and e.date_comptable between p_du and p_au);
end;
$$;

-- La marge brute d'une période, EN DOP : produits (transport, frais de service, autres)
-- moins coût du transporteur, tous deux convertis par leurs instantanés. Ce n'est PAS le
-- bénéfice net (ni loyers, ni salaires, ni taxes, ni change). Deux lectures :
--   « comptabilisee » : les écritures publiées (revenu à l'encaissement, coût au paiement) ;
--   « envois »        : estimation par colis facturés (produit au taux du jour de la
--                       facture, coût calculé à 169 DOP/lb…) — une estimation, dite comme telle.
create or replace function public.compta_marge_brute(p_du date, p_au date)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_prod_tr  numeric;
  v_prod_fr  numeric;
  v_prod_au  numeric;
  v_cout     numeric;
  v_env      jsonb;
begin
  perform public.exiger_permission('accounting.view');
  if p_du is null or p_au is null or p_au < p_du then
    perform public.erreur_metier('DATE_INVALID', 'Une période : du … au …');
  end if;
  select coalesce(sum(l.credit_dop - l.debit_dop) filter (where c.systeme = 'produit_transport'), 0),
         coalesce(sum(l.credit_dop - l.debit_dop) filter (where c.systeme = 'produit_frais_service'), 0),
         coalesce(sum(l.credit_dop - l.debit_dop) filter (where c.systeme = 'autres_produits'), 0),
         coalesce(sum(l.debit_dop - l.credit_dop) filter (where c.systeme = 'cout_transporteur'), 0)
    into v_prod_tr, v_prod_fr, v_prod_au, v_cout
    from public.compta_lignes l
    join public.compta_ecritures e on e.id = l.ecriture_id
    join public.compta_comptes c on c.id = l.compte_id
   where e.statut = 'publiee' and e.date_comptable between p_du and p_au;
  with envois as (
    select e.produit_usd, e.cout_transporteur, e.devise_cout,
           (public.compta_taux_applicable('USD', e.facture_le)).dop_par_unite as taux_usd
      from public.compta_envois e
     where (e.facture_le at time zone 'America/Santo_Domingo')::date between p_du and p_au
  )
  select jsonb_build_object(
    'colis', count(*),
    'produit_usd', coalesce(sum(produit_usd), 0),
    'produit_dop', coalesce(sum(round(produit_usd * taux_usd, 2)) filter (where taux_usd is not null), 0),
    'sans_taux', count(*) filter (where taux_usd is null),
    'cout_dop', coalesce(sum(cout_transporteur) filter (where devise_cout = 'DOP'), 0),
    'cout_a_saisir', count(*) filter (where cout_transporteur is null),
    'marge_brute_estimee_dop', coalesce(sum(round(produit_usd * taux_usd, 2)) filter (where taux_usd is not null), 0)
                               - coalesce(sum(cout_transporteur) filter (where devise_cout = 'DOP' and taux_usd is not null), 0),
    'base', 'estimation')
    into v_env from envois;
  return jsonb_build_object(
    'du', p_du, 'au', p_au, 'devise', 'DOP',
    'libelle', 'Marge brute (pas le bénéfice net)',
    'comptabilisee', jsonb_build_object(
      'base', 'publiees',
      'produits_transport', v_prod_tr, 'produits_frais_service', v_prod_fr, 'autres_produits', v_prod_au,
      'produits', v_prod_tr + v_prod_fr + v_prod_au,
      'cout_transporteur', v_cout,
      'marge_brute', v_prod_tr + v_prod_fr + v_prod_au - v_cout,
      'marge_pct', case when v_prod_tr + v_prod_fr + v_prod_au > 0
                        then round(100 * (v_prod_tr + v_prod_fr + v_prod_au - v_cout) / (v_prod_tr + v_prod_fr + v_prod_au), 1) end),
    'envois', v_env);
end;
$$;


-- 9. Droits -----------------------------------------------------------------------------------
revoke execute on function public.compta_devise_recue_fige() from public, anon, authenticated;
revoke execute on function public.compta_reste_historique(text, text[], uuid) from public, anon, authenticated;
revoke execute on function public.compta_part_historique(numeric, jsonb) from public, anon, authenticated;
revoke execute on function public.compta_ecrire_auto(jsonb, text) from public, anon, authenticated;
revoke execute on function public.compta_comptabiliser_paiement(uuid) from public, anon, authenticated;
revoke execute on function public.compta_ecrire_paiement_fournisseur(uuid) from public, anon, authenticated;
revoke execute on function public.compta_ecrire_lignes(uuid, jsonb) from public, anon, authenticated;
revoke execute on function public.compta_creer_interne(jsonb, text, text, boolean) from public, anon, authenticated;
revoke execute on function public.compta_publier_interne(uuid) from public, anon, authenticated;
revoke execute on function public.compta_extourner_interne(uuid, text, date) from public, anon, authenticated;
revoke execute on function public.noter_devise_recue(uuid, text, numeric, text) from public, anon;
revoke execute on function public.compta_convertir(numeric, text, text, timestamptz) from public, anon;
revoke execute on function public.compta_change_realise(date, date) from public, anon;
revoke execute on function public.compta_marge_brute(date, date) from public, anon;
grant execute on function public.noter_devise_recue(uuid, text, numeric, text) to authenticated;
grant execute on function public.compta_convertir(numeric, text, text, timestamptz) to authenticated;
grant execute on function public.compta_change_realise(date, date) to authenticated;
grant execute on function public.compta_marge_brute(date, date) to authenticated;


-- 10. Contrôle ---------------------------------------------------------------------------
-- colonnes : 2 ; table : 1 ; ouvertes_aux_visiteurs : false ; lignes_fixees : 0 (rien de
-- changé dans l'existant)
select (select count(*) from information_schema.columns where table_schema = 'public'
         and ((table_name = 'compta_lignes' and column_name = 'dop_fixe')
           or (table_name = 'compta_ecritures' and column_name = 'solde_change'))) as colonnes,
       (select count(*) from pg_tables where schemaname = 'public' and tablename = 'compta_paiements_devises') as "table",
       (has_function_privilege('anon', 'public.noter_devise_recue(uuid, text, numeric, text)', 'execute')
        or has_function_privilege('anon', 'public.compta_marge_brute(date, date)', 'execute')) as ouvertes_aux_visiteurs,
       (select count(*) from public.compta_lignes l join public.compta_ecritures e on e.id = l.ecriture_id
         where l.dop_fixe and e.cree_le < now() - interval '1 minute') as lignes_fixees_avant;
