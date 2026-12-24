-- =============================================================================
-- Goship Express — les permissions de la file des demandes d'aide (24/12/2026)
--
-- Décision P7-D1 du propriétaire du 24/12/2026 (GoShip AI, Phase 7) : deux
-- permissions pour la file où l'équipe traite les demandes d'aide des clients
-- (outils/goship-ai/sql/goship-ai-support.sql) :
--   support.view    voir la file et une fiche, prendre une demande pour soi, la
--                   noter, résoudre la sienne : employé, gérant, administration ;
--   support.manage  fermer, rouvrir, changer la priorité, affecter à un collègue :
--                   gérant, administration.
-- Les mêmes rôles que les portes provisoires d'avant (clients.view, clients.edit).
--
-- POURQUOI UN FICHIER DE PLUS : permissions_du_role est recopiée dans plusieurs
-- fichiers de la chaîne, et la dernière recopie exécutée fait foi. Les candidates
-- 007, 008 et 010 du Centre de communication en portent une, et leurs empreintes
-- sont figées pour la revue PostgreSQL (docs/communication-center/
-- COMMUNICATION_CENTER_DOSSIER_REVUE_CANDIDATES.md) : on n'y touche pas
-- (décision du propriétaire du 24/12/2026). Ce fichier passe donc en DERNIER et
-- répète la fonction de supabase.sql, qui fait foi, mot pour mot.
-- Relancer supabase.sql, supabase-naissance.sql, supabase-suivi-externe.sql,
-- supabase-compta.sql ou les candidates 007, 008, 010 impose de relancer ce
-- fichier ensuite.
--
-- Sans les candidates (outils/production/appliquer-chaine.sh s'arrête avant elles
-- par défaut), la dernière recopie exécutée est celle de supabase-compta.sql, qui
-- porte déjà support.* : ce fichier ne change alors rien. Il sert quand les
-- candidates sont appliquées (rejeu local, CI, APPLIQUER_CANDIDATES=oui).
--
-- Ces permissions n'ouvrent rien tant que goship-ai-support.sql n'est pas
-- installé (candidat de développement, hors de la chaîne). Aucune table, aucune
-- donnée, aucun droit d'API n'est changé ; seul le contenu de la liste change.
--
-- ⚠ Comme toute la fin de la chaîne : rejeu local et CI seulement ; ni le projet
-- d'essai, ni la préproduction, ni la production sans une autorisation écrite qui
-- nomme l'environnement. Rejouable sans risque (create or replace).
--
-- Contrôle attendu à la fin : t | t | t | f | f
-- =============================================================================

do $garde$
begin
  if to_regprocedure('public.permissions_du_role(text)') is null
     or to_regprocedure('public.peut(text, uuid)') is null then
    raise exception 'Installez d''abord toute la chaîne (outils/migrations.txt).';
  end if;
end
$garde$;

-- La fonction de supabase.sql, mot pour mot (essai-goship-ai-support.py le vérifie).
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

revoke execute on function public.permissions_du_role(text) from public, anon;
grant execute on function public.permissions_du_role(text) to authenticated;

-- Contrôle : support.view à l'employé, support.manage au gérant et à
-- l'administration, pas à l'employé, rien au client.
select 'support.view' = any (public.permissions_du_role('employe')) as employe_voit,
       'support.manage' = any (public.permissions_du_role('gerant')) as gerant_gere,
       'support.manage' = any (public.permissions_du_role('admin')) as admin_gere,
       'support.manage' = any (public.permissions_du_role('employe')) as employe_gere,
       'support.view' = any (public.permissions_du_role('client')) as client_voit;
