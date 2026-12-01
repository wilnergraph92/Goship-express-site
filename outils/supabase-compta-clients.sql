-- =============================================================================
-- Goship Express — centre comptable, Phase 3a : les clients — factures, encaissements,
-- créances (01/12/2026)
--
-- À exécuter une fois : Supabase > SQL Editor > New query > coller tout ce
-- fichier (bouton « Copy raw file » sur GitHub) > Run. Il AJOUTE deux comptes, deux
-- tables de réglages, des fonctions et des déclencheurs. Tant que la comptabilité
-- n'est pas DÉMARRÉE (compta_demarrer), ces déclencheurs ne font rien : rien ne change
-- pour les factures et les paiements. Il se relance autant de fois qu'on veut.
--
-- Ordre d'installation : après supabase-compta-tarifs.sql (outils/migrations.txt).
-- supabase-compta-fournisseurs.sql redéfinit compta_rattraper_interne : relancer ce fichier
-- impose de relancer celui-là ensuite.
-- supabase-compta-devises.sql redéfinit compta_ecrire_auto et compta_comptabiliser_paiement :
-- même règle.
--
-- Décisions du propriétaire (01/12/2026) :
--   * Le revenu se compte À L'ENCAISSEMENT ; la créance du client est suivie dès la
--     facture. Donc :
--       - facture émise (ou augmentée)  : débit 1200 Clients / crédit 2160 Revenus
--         facturés à encaisser — aucun revenu ;
--       - paiement reçu                 : débit trésorerie (selon le moyen) / crédit
--         1200 Clients, et débit 2160 / crédit produits (transport 4100, frais de
--         service 4200, autres 4900, au prorata de la facture) — le revenu ;
--       - facture annulée ou réduite    : l'écriture inverse de l'écart ;
--       - paiement annulé               : extourne de son écriture (mêmes taux).
--   * Périodes : les mois civils, clôturés vers le 30 de chaque mois (compta_changer_periode).
--   * La comptabilité DÉMARRE à une date choisie par l'administrateur (compta_demarrer).
--     Avant cette date, rien n'est repris un par un : les factures encore dues à cette
--     date entrent pour leur reste dû, datées du démarrage ; les paiements d'avant n'y
--     sont pas.
--
-- Les règles, toutes ici :
--   * Une écriture automatique est d'abord un brouillon, puis publiée. Sans taux USD
--     vérifié pour son jour, elle reste en brouillon (« en attente de taux ») et se
--     publie toute seule dès qu'un taux vérifié arrive (déclencheur sur
--     compta_taux_change), ou par compta_publier_en_attente.
--   * Rien ne fait jamais échouer une facture ni un paiement : les déclencheurs sont
--     différés à la fin de la transaction et toute erreur va dans compta_anomalies.
--   * La créance d'une facture se calcule toujours par ÉCART : ce qui doit être en
--     1200 (le montant, ou 0 si annulée, moins les paiements d'avant le démarrage) moins
--     ce qui y est déjà. Rejouer ne crée donc jamais de doublon ; un paiement a sa clé
--     (paiement:<id>).
--   * Une écriture datée d'un mois clôturé est passée au jour même (période ouverte).
--   * Aucune table opérationnelle (factures, paiements, colis) n'est modifiée.
--
-- Contenu :
--    1. garde
--    2. comptes ajoutés au plan de départ
--    3. réglages : démarrage, moyens de paiement → comptes
--    4. aides : jour ouvert, écriture automatique, publier ce qui attend
--    5. la créance d'une facture (synchroniser par écart)
--    6. le revenu d'un paiement ; son annulation
--    7. déclencheurs (différés)
--    8. démarrer, rattraper
--    9. lectures : compte d'un client, créances par ancienneté, état
--   10. droits
--   11. contrôle
-- =============================================================================


-- 1. Garde ------------------------------------------------------------------------
do $garde$
begin
  if to_regprocedure('public.regler_promotion(numeric, date, text)') is null then
    raise exception 'Installez d''abord supabase-compta-tarifs.sql (outils/migrations.txt).';
  end if;
end
$garde$;


-- 2. Comptes ajoutés au plan de départ (à valider par le comptable) -------------------
insert into public.compta_comptes (code, nom, classe, systeme) values
  ('1190', 'Encaissements à classer', 'actif', 'encaissements_a_classer'),
  ('2160', 'Revenus facturés à encaisser', 'passif', 'revenus_a_encaisser')
on conflict (code) do nothing;

-- Le numéro d'un compte système, par son rôle
create or replace function public.compta_code(p_systeme text)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select code from public.compta_comptes where systeme = p_systeme
$$;


-- 3. Réglages ---------------------------------------------------------------------------
create table if not exists public.compta_reglages (
  id             boolean primary key default true check (id),
  demarre_le     date,
  demarre_par    uuid,
  demarre_motif  text not null default '',
  maj_le         timestamptz
);
insert into public.compta_reglages (id) values (true) on conflict (id) do nothing;

-- Chaque moyen de paiement de public.moyens_paiement() a son compte de trésorerie
create table if not exists public.compta_moyens (
  moyen        text primary key,
  compte_code  text not null references public.compta_comptes (code),
  maj_le       timestamptz not null default now()
);
insert into public.compta_moyens (moyen, compte_code) values
  ('especes', '1100'), ('banque', '1110'), ('azul', '1110'), ('transfert', '1110'),
  ('paypal', '1120'), ('moncash', '1120'), ('natcash', '1120'), ('autre', '1190')
on conflict (moyen) do nothing;

alter table public.compta_reglages enable row level security;
alter table public.compta_moyens enable row level security;
revoke all on public.compta_reglages, public.compta_moyens from public, anon, authenticated;

create or replace function public.compta_debut()
returns date
language sql
stable
security definer
set search_path = ''
as $$
  select demarre_le from public.compta_reglages where id
$$;


-- 4. Aides ------------------------------------------------------------------------------
-- Le jour d'une écriture : celui de l'événement, sauf s'il est à venir ou dans un mois
-- clôturé — alors aujourd'hui (une période ouverte).
create or replace function public.compta_jour_ouvert(p_jour date)
returns date
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when p_jour is null or p_jour > public.compta_aujourdhui() then public.compta_aujourdhui()
    when exists (select 1 from public.compta_periodes
                  where mois = date_trunc('month', p_jour)::date and statut = 'cloturee') then public.compta_aujourdhui()
    else p_jour end
$$;

-- Une écriture automatique : brouillon, puis publication tentée. Un refus (taux
-- manquant…) laisse le brouillon et note l'anomalie ; jamais d'erreur.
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
  r := public.compta_creer_interne(p_ecriture, 'automatique', p_cle, false);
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

-- Publier les écritures automatiques qui attendaient (un taux, une période) : chacune
-- à part, les autres continuent si l'une est encore refusée.
create or replace function public.compta_publier_en_attente_interne()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_ok integer := 0;
  v_ko integer := 0;
begin
  for v_id in select id from public.compta_ecritures
               where statut = 'brouillon' and origine = 'automatique'
               order by date_comptable, cree_le loop
    begin
      perform public.compta_publier_interne(v_id);
      v_ok := v_ok + 1;
    exception when others then
      v_ko := v_ko + 1;
    end;
  end loop;
  return jsonb_build_object('publiees', v_ok, 'en_attente', v_ko);
end;
$$;

create or replace function public.compta_publier_en_attente()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.exiger_permission('accounting.post');
  return public.compta_publier_en_attente_interne();
end;
$$;


-- 5. La créance d'une facture ------------------------------------------------------------
-- Un paiement entre en comptabilité s'il date du démarrage ou après, ou si sa facture
-- est née après le démarrage.
create or replace function public.compta_paiement_compte(p public.paiements, f public.factures)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.compta_debut() is not null
     and ((p.paye_le at time zone 'America/Santo_Domingo')::date >= public.compta_debut()
          or (f.cree_le at time zone 'America/Santo_Domingo')::date >= public.compta_debut())
$$;

create or replace function public.compta_synchroniser_facture(p_facture uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  f         public.factures;
  v_debut   date := public.compta_debut();
  v_cible   numeric;
  v_dans    numeric;
  v_delta   numeric;
  v_jour    date;
  v_n       integer;
  v_clients text := public.compta_code('clients');
  v_attente text := public.compta_code('revenus_a_encaisser');
begin
  if v_debut is null or p_facture is null then
    return;
  end if;
  perform pg_advisory_xact_lock(hashtextextended('goship-compta-facture:' || p_facture, 0));
  select * into f from public.factures where id = p_facture;
  if f.id is null then
    return;
  end if;
  -- Ce qui doit être en créance : le montant (0 si annulée), moins les paiements qui
  -- n'entrent pas en comptabilité (d'avant le démarrage)
  v_cible := case when f.statut = 'annulee' then 0 else f.montant_usd end
             - coalesce((select sum(p.montant_usd) from public.paiements p
                          where p.facture_id = f.id and p.annule_le is null
                            and not public.compta_paiement_compte(p, f)), 0);
  if f.statut = 'annulee' then
    v_cible := 0;
  end if;
  v_cible := greatest(v_cible, 0);
  -- Ce qui y est déjà (écritures de cette facture, brouillons compris)
  select coalesce(sum(l.debit - l.credit), 0) into v_dans
    from public.compta_lignes l
    join public.compta_ecritures e on e.id = l.ecriture_id
    join public.compta_comptes c on c.id = l.compte_id
   where e.source_type = 'facture' and e.source_id = f.id::text and c.systeme = 'clients';
  v_delta := v_cible - v_dans;
  if v_delta = 0 then
    return;
  end if;
  v_jour := public.compta_jour_ouvert(case
              when v_dans = 0 then greatest((f.cree_le at time zone 'America/Santo_Domingo')::date, v_debut)
              else public.compta_aujourdhui() end);
  -- Le numéro suivant parmi les clés de cette facture (un brouillon effacé ne libère
  -- jamais une clé encore prise)
  select coalesce(max(nullif(split_part(cle_source, ':', 3), '')::integer), 0) + 1 into v_n
    from public.compta_ecritures where cle_source like 'facture:' || f.id || ':%';
  perform public.compta_ecrire_auto(jsonb_build_object(
    'date', v_jour,
    'libelle', left('Facture ' || coalesce(f.numero, '') || case
                 when v_dans = 0 and (f.cree_le at time zone 'America/Santo_Domingo')::date < v_debut
                   then ' — reste dû au démarrage'
                 when v_dans = 0 then ' — émise'
                 when v_delta > 0 then ' — augmentée'
                 when v_cible = 0 then ' — annulée'
                 else ' — réduite' end, 300),
    'source_type', 'facture', 'source_id', f.id::text,
    'lignes', jsonb_build_array(
      jsonb_build_object('compte', case when v_delta > 0 then v_clients else v_attente end,
                         'debit', abs(v_delta)::text, 'devise', 'USD',
                         'facture_id', f.id, 'client_id', f.client_id),
      jsonb_build_object('compte', case when v_delta > 0 then v_attente else v_clients end,
                         'credit', abs(v_delta)::text, 'devise', 'USD',
                         'facture_id', f.id, 'client_id', f.client_id))),
    'facture:' || f.id || ':' || v_n);
end;
$$;


-- 6. Le revenu d'un paiement ; son annulation ---------------------------------------------
create or replace function public.compta_comptabiliser_paiement(p_paiement uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  p          public.paiements;
  f          public.factures;
  e          public.compta_ecritures;
  v_cle      text := 'paiement:' || p_paiement;
  v_tresor   text;
  v_parts    numeric[];
  v_comptes  text[] := array[public.compta_code('produit_transport'), public.compta_code('produit_frais_service'),
                             public.compta_code('autres_produits')];
  v_libelles text[] := array['Transport', 'Frais de service', 'Autres'];
  v_total    numeric;
  v_reste    numeric;
  v_part     numeric;
  v_dernier  integer;
  v_lignes   jsonb;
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
  -- La créance d'abord : une facture d'avant le démarrage y entre pour son reste dû
  perform public.compta_synchroniser_facture(f.id);
  select * into e from public.compta_ecritures where cle_source = v_cle;

  if p.annule_le is not null then
    if e.id is not null and e.statut = 'publiee'
       and not exists (select 1 from public.compta_ecritures where extourne_de = e.id) then
      perform public.compta_extourner_interne(e.id,
        left('Paiement annulé : ' || coalesce(nullif(p.motif_annulation, ''), 'sans motif'), 300),
        public.compta_jour_ouvert(public.compta_aujourdhui()));
    elsif e.id is not null and e.statut = 'brouillon' then
      perform public.auditer('compta.ecriture.suppression', 'ecriture', e.id::text,
                             public.compta_ecriture_json(e.id), null);
      delete from public.compta_ecritures where id = e.id;
    end if;
    -- et la créance, au cas où ce paiement n'était pas compté (d'avant le démarrage)
    perform public.compta_synchroniser_facture(f.id);
    return;
  end if;

  if e.id is not null or not public.compta_paiement_compte(p, f) then
    return;
  end if;
  v_tresor := coalesce((select compte_code from public.compta_moyens where moyen = p.moyen),
                       public.compta_code('encaissements_a_classer'));
  -- La part de chaque produit dans la facture : les colis, le frais de service, le reste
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
  v_lignes := jsonb_build_array(
    jsonb_build_object('compte', v_tresor, 'debit', p.montant_usd::text, 'devise', 'USD',
                       'libelle', 'Encaissement ' || p.moyen || case when p.reference <> '' then ' · ' || p.reference else '' end,
                       'paiement_id', p.id, 'facture_id', f.id, 'client_id', p.client_id),
    jsonb_build_object('compte', public.compta_code('clients'), 'credit', p.montant_usd::text, 'devise', 'USD',
                       'paiement_id', p.id, 'facture_id', f.id, 'client_id', p.client_id),
    jsonb_build_object('compte', public.compta_code('revenus_a_encaisser'), 'debit', p.montant_usd::text, 'devise', 'USD',
                       'libelle', 'Revenu encaissé', 'paiement_id', p.id, 'facture_id', f.id, 'client_id', p.client_id));
  -- Le revenu, au prorata, au centime ; le dernier produit prend le reste (aucun centime perdu)
  for i in 1 .. 3 loop
    if v_parts[i] > 0 then
      v_part := case when i = v_dernier then v_reste else round(p.montant_usd * v_parts[i] / v_total, 2) end;
      v_reste := v_reste - v_part;
      if v_part > 0 then
        v_lignes := v_lignes || jsonb_build_array(jsonb_build_object(
          'compte', v_comptes[i], 'credit', v_part::text, 'devise', 'USD', 'libelle', v_libelles[i],
          'paiement_id', p.id, 'facture_id', f.id, 'client_id', p.client_id));
      end if;
    end if;
  end loop;
  perform public.compta_ecrire_auto(jsonb_build_object(
    'date', public.compta_jour_ouvert((p.paye_le at time zone 'America/Santo_Domingo')::date),
    'libelle', left('Paiement de la facture ' || coalesce(f.numero, ''), 300),
    'source_type', 'paiement', 'source_id', p.id::text, 'lignes', v_lignes), v_cle);
end;
$$;


-- 7. Déclencheurs (différés : ils voient l'état final de la transaction) -----------------
create or replace function public.compta_suivre_facture()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if public.compta_debut() is not null then
    perform public.compta_synchroniser_facture(new.id);
  end if;
  return null;
exception when others then
  insert into public.compta_anomalies (source, source_id, code, message)
  values ('compta_facture', new.id::text, left(sqlerrm, 60), 'Créance non notée');
  return null;
end;
$$;

drop trigger if exists compta_suivre_facture on public.factures;
create constraint trigger compta_suivre_facture
  after insert or update of montant_usd, statut on public.factures
  deferrable initially deferred
  for each row execute function public.compta_suivre_facture();

create or replace function public.compta_suivre_paiement()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if public.compta_debut() is not null then
    perform public.compta_comptabiliser_paiement(new.id);
  end if;
  return null;
exception when others then
  insert into public.compta_anomalies (source, source_id, code, message)
  values ('compta_paiement', new.id::text, left(sqlerrm, 60), 'Paiement non comptabilisé');
  return null;
end;
$$;

drop trigger if exists compta_suivre_paiement on public.paiements;
create constraint trigger compta_suivre_paiement
  after insert or update of annule_le on public.paiements
  deferrable initially deferred
  for each row execute function public.compta_suivre_paiement();

-- Un taux vérifié arrive : les écritures automatiques qui l'attendaient se publient
create or replace function public.compta_taux_verifie()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.statut = 'verifie' and (tg_op = 'INSERT' or old.statut is distinct from 'verifie') then
    perform public.compta_publier_en_attente_interne();
  end if;
  return null;
exception when others then
  return null;
end;
$$;

drop trigger if exists compta_taux_verifie on public.compta_taux_change;
create trigger compta_taux_verifie
  after insert or update of statut on public.compta_taux_change
  for each row execute function public.compta_taux_verifie();


-- 8. Démarrer, rattraper -------------------------------------------------------------------
-- Reprendre tout ce qui entre en comptabilité depuis le démarrage : les créances des
-- factures (reste dû de celles d'avant, montant de celles d'après) et les paiements.
-- Sans doublon (écarts et clés). Sert au démarrage et à réparer après une anomalie.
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
  return jsonb_build_object('ecritures_creees',
                            (select count(*) from public.compta_ecritures where origine = 'automatique') - v_avant)
         || public.compta_publier_en_attente_interne();
end;
$$;

create or replace function public.compta_rattraper()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.exiger_permission('accounting.manage');
  return public.compta_rattraper_interne();
end;
$$;

-- Démarrer la comptabilité à une date (aujourd'hui ou avant). Changeable tant qu'aucune
-- écriture automatique n'existe ; ensuite, elle est fixée.
create or replace function public.compta_demarrer(p_date date, p_motif text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_avant public.compta_reglages;
begin
  perform public.exiger_permission('accounting.manage');
  if p_date is null or p_date > public.compta_aujourdhui() or p_date < date '2000-01-01' then
    perform public.erreur_metier('INVALID_DATE', 'Une date de démarrage d''aujourd''hui ou d''avant.');
  end if;
  if length(trim(coalesce(p_motif, ''))) < 5 then
    perform public.erreur_metier('REASON_REQUIRED', 'Un motif d''au moins 5 caractères.');
  end if;
  select * into v_avant from public.compta_reglages where id for update;
  if v_avant.demarre_le is not null
     and exists (select 1 from public.compta_ecritures where origine = 'automatique') then
    perform public.erreur_metier('ACCOUNTING_STARTED',
      'La comptabilité a démarré le ' || to_char(v_avant.demarre_le, 'DD/MM/YYYY') || ' : la date est fixée.');
  end if;
  perform set_config('goship.motif', left(trim(p_motif), 300), true);
  update public.compta_reglages
     set demarre_le = p_date, demarre_par = auth.uid(), demarre_motif = left(trim(p_motif), 300), maj_le = now()
   where id;
  perform public.auditer('compta.demarrage', 'reglage', 'compta', to_jsonb(v_avant),
                         (select to_jsonb(r) from public.compta_reglages r where id));
  return jsonb_build_object('demarre_le', p_date) || public.compta_rattraper_interne();
end;
$$;

-- Un moyen de paiement → son compte de trésorerie (accounting.manage)
create or replace function public.compta_regler_moyen(p_moyen text, p_compte text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.compta_comptes;
begin
  perform public.exiger_permission('accounting.manage');
  if not (p_moyen = any (public.moyens_paiement())) then
    perform public.erreur_metier('INVALID_METHOD', 'Moyen de paiement inconnu.');
  end if;
  select * into c from public.compta_comptes where code = trim(coalesce(p_compte, ''));
  if c.id is null or not c.actif or c.classe <> 'actif' then
    perform public.erreur_metier('ACCOUNT_INVALID', 'Un compte d''actif (caisse, banque…) actif.');
  end if;
  insert into public.compta_moyens (moyen, compte_code, maj_le) values (p_moyen, c.code, now())
  on conflict (moyen) do update set compte_code = excluded.compte_code, maj_le = now();
  perform public.auditer('compta.moyen', 'reglage', p_moyen, null, jsonb_build_object('compte', c.code));
  return jsonb_build_object('moyen', p_moyen, 'compte', c.code, 'nom', c.nom);
end;
$$;


-- 9. Lectures (accounting.view) -------------------------------------------------------------
-- L'état de la comptabilité : démarrage, brouillons en attente, anomalies, moyens
create or replace function public.compta_etat()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.exiger_permission('accounting.view');
  return jsonb_build_object(
    'demarre_le', public.compta_debut(),
    'devise', public.compta_devise_fonctionnelle(),
    'en_attente', (select count(*) from public.compta_ecritures where statut = 'brouillon' and origine = 'automatique'),
    'anomalies', (select count(*) from public.compta_anomalies),
    'moyens', coalesce((select jsonb_object_agg(m.moyen, m.compte_code) from public.compta_moyens m), '{}'::jsonb));
end;
$$;

-- Le compte d'un client : ses factures (montant, payé, reste dû), ses paiements, et le
-- solde de son compte 1200 en comptabilité (en USD) — les deux doivent concorder.
create or replace function public.compta_compte_client(p_client uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_ops   numeric;
  v_compta numeric;
begin
  perform public.exiger_permission('accounting.view');
  select coalesce(sum(f.montant_usd - f.montant_paye_usd), 0) into v_ops
    from public.factures f where f.client_id = p_client and f.statut <> 'annulee';
  select coalesce(sum(l.debit - l.credit), 0) into v_compta
    from public.compta_lignes l join public.compta_comptes c on c.id = l.compte_id
   where l.client_id = p_client and c.systeme = 'clients' and l.devise = 'USD';
  return jsonb_build_object(
    'client', (select jsonb_build_object('id', c.id, 'code', c.code, 'nom', c.nom_complet)
                 from public.clients c where c.id = p_client),
    'demarre_le', public.compta_debut(),
    'factures', coalesce((select jsonb_agg(jsonb_build_object(
                  'id', f.id, 'numero', f.numero, 'date', (f.cree_le at time zone 'America/Santo_Domingo')::date,
                  'montant_usd', f.montant_usd, 'paye_usd', f.montant_paye_usd,
                  'reste_usd', case when f.statut = 'annulee' then 0 else f.montant_usd - f.montant_paye_usd end,
                  'statut', f.statut) order by f.cree_le desc)
                  from public.factures f where f.client_id = p_client), '[]'::jsonb),
    'paiements', coalesce((select jsonb_agg(jsonb_build_object(
                  'id', p.id, 'facture_id', p.facture_id, 'montant_usd', p.montant_usd, 'moyen', p.moyen,
                  'date', (p.paye_le at time zone 'America/Santo_Domingo')::date, 'annule', p.annule_le is not null)
                  order by p.paye_le desc)
                  from public.paiements p where p.client_id = p_client), '[]'::jsonb),
    'reste_du_usd', v_ops,
    'solde_comptable_usd', v_compta,
    'concorde', public.compta_debut() is null or v_ops = v_compta);
end;
$$;

-- Les créances par ancienneté (jours depuis la facture) : 0–30, 31–60, 61–90, plus de 90,
-- par client, en USD ; le total doit égaler le compte 1200.
create or replace function public.compta_creances_agees()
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
  with dues as (
    select f.client_id, f.montant_usd - f.montant_paye_usd as reste,
           public.compta_aujourdhui() - (f.cree_le at time zone 'America/Santo_Domingo')::date as age
      from public.factures f
     where f.statut <> 'annulee' and f.montant_usd > f.montant_paye_usd
  ), par_client as (
    select d.client_id,
           sum(d.reste) filter (where d.age <= 30) as j0_30,
           sum(d.reste) filter (where d.age between 31 and 60) as j31_60,
           sum(d.reste) filter (where d.age between 61 and 90) as j61_90,
           sum(d.reste) filter (where d.age > 90) as j90_plus,
           sum(d.reste) as total
      from dues d group by d.client_id
  )
  select jsonb_build_object(
    'au', public.compta_aujourdhui(), 'devise', 'USD', 'base', 'factures',
    'clients', coalesce(jsonb_agg(jsonb_build_object(
                 'client_id', pc.client_id, 'code', c.code, 'nom', c.nom_complet,
                 'j0_30', coalesce(pc.j0_30, 0), 'j31_60', coalesce(pc.j31_60, 0),
                 'j61_90', coalesce(pc.j61_90, 0), 'j90_plus', coalesce(pc.j90_plus, 0), 'total', pc.total)
               order by pc.total desc), '[]'::jsonb),
    'total', coalesce(sum(pc.total), 0),
    'compte_clients_usd', (select coalesce(sum(l.debit - l.credit), 0) from public.compta_lignes l
                             join public.compta_comptes k on k.id = l.compte_id
                            where k.systeme = 'clients' and l.devise = 'USD'))
  into v_res
  from par_client pc left join public.clients c on c.id = pc.client_id;
  return v_res || jsonb_build_object('concorde', public.compta_debut() is null
                                                 or (v_res ->> 'total')::numeric = (v_res ->> 'compte_clients_usd')::numeric);
end;
$$;

-- Les anomalies notées par les déclencheurs comptables (les plus récentes d'abord)
create or replace function public.compta_anomalies_liste(p_limite integer default 50)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.exiger_permission('accounting.view');
  return coalesce((select jsonb_agg(to_jsonb(a) order by a.id desc)
                     from (select * from public.compta_anomalies order by id desc
                            limit least(greatest(coalesce(p_limite, 50), 1), 500)) a), '[]'::jsonb);
end;
$$;


-- 10. Droits -----------------------------------------------------------------------------
revoke execute on function public.compta_code(text) from public, anon, authenticated;
revoke execute on function public.compta_debut() from public, anon, authenticated;
revoke execute on function public.compta_jour_ouvert(date) from public, anon, authenticated;
revoke execute on function public.compta_ecrire_auto(jsonb, text) from public, anon, authenticated;
revoke execute on function public.compta_publier_en_attente_interne() from public, anon, authenticated;
revoke execute on function public.compta_paiement_compte(public.paiements, public.factures) from public, anon, authenticated;
revoke execute on function public.compta_synchroniser_facture(uuid) from public, anon, authenticated;
revoke execute on function public.compta_comptabiliser_paiement(uuid) from public, anon, authenticated;
revoke execute on function public.compta_suivre_facture() from public, anon, authenticated;
revoke execute on function public.compta_suivre_paiement() from public, anon, authenticated;
revoke execute on function public.compta_taux_verifie() from public, anon, authenticated;
revoke execute on function public.compta_rattraper_interne() from public, anon, authenticated;

revoke execute on function public.compta_publier_en_attente() from public, anon;
revoke execute on function public.compta_rattraper() from public, anon;
revoke execute on function public.compta_demarrer(date, text) from public, anon;
revoke execute on function public.compta_regler_moyen(text, text) from public, anon;
revoke execute on function public.compta_etat() from public, anon;
revoke execute on function public.compta_compte_client(uuid) from public, anon;
revoke execute on function public.compta_creances_agees() from public, anon;
revoke execute on function public.compta_anomalies_liste(integer) from public, anon;
grant execute on function public.compta_publier_en_attente() to authenticated;
grant execute on function public.compta_rattraper() to authenticated;
grant execute on function public.compta_demarrer(date, text) to authenticated;
grant execute on function public.compta_regler_moyen(text, text) to authenticated;
grant execute on function public.compta_etat() to authenticated;
grant execute on function public.compta_compte_client(uuid) to authenticated;
grant execute on function public.compta_creances_agees() to authenticated;
grant execute on function public.compta_anomalies_liste(integer) to authenticated;


-- 11. Contrôle ---------------------------------------------------------------------------
-- comptes : 2 ; moyens : 8 ; demarree : false (rien ne se passe avant compta_demarrer) ;
-- declencheurs : 3 ; ouvertes_aux_visiteurs : false
select (select count(*) from public.compta_comptes where systeme in ('encaissements_a_classer', 'revenus_a_encaisser')) as comptes,
       (select count(*) from public.compta_moyens) as moyens,
       public.compta_debut() is not null as demarree,
       (select count(*) from pg_trigger where tgname in ('compta_suivre_facture', 'compta_suivre_paiement', 'compta_taux_verifie')) as declencheurs,
       (has_function_privilege('anon', 'public.compta_demarrer(date, text)', 'execute')
        or has_function_privilege('anon', 'public.compta_compte_client(uuid)', 'execute')) as ouvertes_aux_visiteurs;
