#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Goship Express — restauration d'essai dans un PROJET SUPABASE HÉBERGÉ (A3b), jamais la production.

    ESSAI_HEBERGE_DB_URL=… ESSAI_HEBERGE_REF=<référence du projet d'essai> \\
      python3 -I outils/essais-supabase-reel/restauration-hebergee.py

Autorisé par la CEO le 09/12/2026 (« Vider le projet d'essai ») ; lancé par le workflow
« Restauration hébergée » (.github/workflows/restauration-hebergee.yml), jamais en local avec
une vraie adresse : le mot de passe ne quitte pas les secrets de GitHub.

Ce que l'essai prouve : une sauvegarde faite par le vrai sauvegarder.sh se restaure, par le vrai
restaurer.sh corrigé le 09/12/2026, dans un vrai projet Supabase hébergé, puis la chaîne officielle
s'y rejoue, et la base obtenue est la même que celle qu'on a sauvegardée.

  1. SOURCE : un conteneur de l'image Supabase SANS RÉSEAU (celui de pannes-restauration.py),
     chaîne officielle et données synthétiques (deux comptes, un colis ; aucun appareil, donc
     aucun push possible), sauvegarde par sauvegarder.sh (clé age jetable).
     Aucune donnée de production n'est lue ni copiée.
  2. CIBLE : le projet d'essai. Refusé si l'adresse est celle de la production, si elle ne
     porte pas la référence attendue, ou si la base a des colis, des clients ou des comptes.
     Vidé : tâches pg_cron goship-* retirées, schéma communication_edge et objets du schéma
     public supprimés. Le schéma public lui-même reste : les privilèges par défaut de
     supabase_admin y sont attachés, comme dans un projet neuf (c'est ce que l'essai éprouve).
  3. restaurer.sh (RESTORE_TARGET=staging), puis appliquer-chaine.sh (chaîne officielle, sans
     les candidates), tâches pg_cron mises en pause le temps de comparer.
  4. Empreinte du projet = empreinte de la source (mêmes définitions que pannes-restauration.py,
     hors rôles du centre restés d'une répétition et hors deux écarts connus de la chaîne).
  5. Tâches pg_cron remises en marche, deux minutes d'attente : aucune requête sortante (pg_net)
     n'est créée. Le projet n'a aucune clé de fournisseur.

Les outils PostgreSQL 17 (psql, pg_restore) et age doivent être dans le PATH. Docker est exigé.
L'adresse n'est jamais affichée.
"""
import importlib.util
import os
import shutil
import subprocess
import sys
import tempfile
import time

ICI = os.path.dirname(os.path.abspath(__file__))
PRODUCTION_REF = 'gpfdyslysqjmojgzggib'

# Aucun fichier .pyc n'est laissé dans le dépôt par l'import de l'essai voisin
sys.dont_write_bytecode = True
_spec = importlib.util.spec_from_file_location('pannes', os.path.join(ICI, 'pannes-restauration.py'))
P = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(P)
verifier = P.verifier


class Heberge:
    """Le projet d'essai, vu par psql (mêmes méthodes que Conteneur pour l'empreinte)."""

    def __init__(self, url):
        self.url = url

    def _psql(self, args, entree=None):
        return subprocess.run([os.environ.get('PSQL', 'psql'), self.url, '-X', '-q', '-v', 'ON_ERROR_STOP=1'] + args,
                              input=entree, capture_output=True, text=True)

    def sql(self, texte):
        r = self._psql(['-t', '-A', '-c', texte])
        if r.returncode:
            raise SystemExit('ERREUR SQL (projet d’essai)\n%s\n--- requête ---\n%s' % (r.stderr.strip()[-800:], texte[:500]))
        return (r.stdout.strip().splitlines() or [''])[-1].strip()

    def lignes(self, texte):
        r = self._psql(['-t', '-A', '-c', texte])
        if r.returncode:
            raise SystemExit('ERREUR SQL (projet d’essai)\n%s\n%s' % (r.stderr.strip()[-800:], texte[:500]))
        return [l for l in r.stdout.splitlines() if l.strip()]

    def script(self, texte):
        r = self._psql([], entree=texte)
        if r.returncode:
            raise SystemExit('ERREUR SQL (projet d’essai)\n%s' % r.stderr.strip()[-800:])


def lancer(script, args, env_en_plus):
    """Un script de outils/production/, sur la machine, avec un environnement construit de zéro
    (outils PostgreSQL 17 de la machine, aucune autre adresse de base)."""
    env = {'PATH': os.environ.get('PATH', '/usr/bin:/bin'), 'HOME': os.environ.get('HOME', '/root'),
           'LANG': 'C.UTF-8'}
    env.update(env_en_plus)
    r = subprocess.run(['bash', os.path.join(P.PRODUCTION, script)] + args, env=env, stdin=subprocess.DEVNULL,
                       capture_output=True, text=True)
    return r.returncode, r.stdout + r.stderr


# Vider le projet d'essai sans toucher au schéma public lui-même ni à ce que les extensions y
# auraient posé : un objet membre d'une extension (pg_depend 'e') n'est jamais supprimé.
VIDER = r"""
set client_min_messages = warning;
select cron.unschedule(jobid) from cron.job where jobname like 'goship-%';
drop schema if exists communication_edge cascade;
do $$
declare r record;
begin
  for r in select c.oid, c.relkind from pg_class c
            where c.relnamespace = 'public'::regnamespace and c.relkind in ('v', 'm', 'r', 'p', 'f', 'S')
              and not exists (select 1 from pg_depend d where d.classid = 'pg_class'::regclass
                                 and d.objid = c.oid and d.deptype = 'e')
            order by case c.relkind when 'v' then 1 when 'm' then 2 when 'S' then 4 else 3 end loop
    if exists (select 1 from pg_class where oid = r.oid) then
      execute format('drop %s if exists %s cascade',
                     case r.relkind when 'v' then 'view' when 'm' then 'materialized view'
                                    when 'S' then 'sequence' when 'f' then 'foreign table' else 'table' end,
                     r.oid::regclass);
    end if;
  end loop;
  for r in select p.oid, p.prokind from pg_proc p
            where p.pronamespace = 'public'::regnamespace
              and not exists (select 1 from pg_depend d where d.classid = 'pg_proc'::regclass
                                 and d.objid = p.oid and d.deptype = 'e') loop
    if exists (select 1 from pg_proc where oid = r.oid) then
      execute format('drop %s if exists %s cascade',
                     case r.prokind when 'p' then 'procedure' when 'a' then 'aggregate' else 'function' end,
                     r.oid::regprocedure);
    end if;
  end loop;
  for r in select t.oid, t.typtype from pg_type t
            where t.typnamespace = 'public'::regnamespace and t.typtype in ('e', 'c', 'd', 'r', 'm')
              and (t.typrelid = 0 or (select relkind from pg_class where oid = t.typrelid) = 'c')
              and not exists (select 1 from pg_depend d where d.classid = 'pg_type'::regclass
                                 and d.objid = t.oid and d.deptype = 'e') loop
    if exists (select 1 from pg_type where oid = r.oid) then
      execute format('drop %s if exists %s cascade', case r.typtype when 'd' then 'domain' else 'type' end,
                     r.oid::regtype);
    end if;
  end loop;
end $$;
"""

RESTE = """
select (select count(*) from pg_class c where c.relnamespace = 'public'::regnamespace
          and not exists (select 1 from pg_depend d where d.classid = 'pg_class'::regclass and d.objid = c.oid
                             and d.deptype in ('e', 'i', 'a')))
     + (select count(*) from pg_proc p where p.pronamespace = 'public'::regnamespace
          and not exists (select 1 from pg_depend d where d.classid = 'pg_proc'::regclass and d.objid = p.oid
                             and d.deptype = 'e'))
     + (select count(*) from cron.job where jobname like 'goship-%');"""

PAUSE_CRON = "select count(cron.alter_job(jobid, active := %s)) from cron.job where jobname like 'goship-%%';"
SORTIES = ("select coalesce((select max(id) from net._http_response), 0) || ' '"
           " || (select count(*) from net.http_request_queue);")


def main():
    url = os.environ.get('ESSAI_HEBERGE_DB_URL', '')
    ref = os.environ.get('ESSAI_HEBERGE_REF', '')
    if not url or not ref:
        raise SystemExit('ESSAI_HEBERGE_DB_URL et ESSAI_HEBERGE_REF sont obligatoires.')
    if PRODUCTION_REF in url or PRODUCTION_REF in ref:
        raise SystemExit('REFUS : cette adresse est celle de la PRODUCTION.')
    if ref not in url:
        raise SystemExit('REFUS : l’adresse ne porte pas la référence du projet d’essai attendue.')

    print('Restauration d’essai dans le projet Supabase hébergé %s (jamais la production)' % ref)
    h = Heberge(url)
    def compter(table):
        return h.sql("select case when to_regclass('%s') is null then 0 else "
                     "(xpath('/row/n/text()', query_to_xml('select count(*) as n from %s', false, true, '')))[1]"
                     "::text::int end;" % (table, table))
    verifier('projet d’essai sans colis, sans client et sans compte (rien d’autre que des objets à vider)',
             [compter('public.colis'), compter('public.clients'), compter('auth.users')], ['0', '0', '0'])
    if not P.R[-1]:
        raise SystemExit('Arrêt : le projet n’est pas vide de données, il n’est pas vidé.')
    print('  privilèges par défaut de supabase_admin dans le projet : %s' % h.sql(
        "select string_agg(defaclobjtype::text, ',' order by defaclobjtype) from pg_default_acl "
        "where defaclrole = 'supabase_admin'::regrole and defaclnamespace = 'public'::regnamespace;"))
    sorties_avant = h.sql(SORTIES)

    dossier = tempfile.mkdtemp(prefix='goship-heberge-')
    try:
        print('\n1. Source : image Supabase sans réseau, chaîne officielle, données synthétiques')
        relais, cle, publique = P.preparer_relais(dossier)
        a = P.Conteneur('a')
        n = a.appliquer(P.chaine(False))
        print('  chaîne officielle appliquée (%d fichiers, sans les candidates)' % n)
        P.preparer_donnees(a)
        verifier('source : aucun appareil (aucun push ne peut partir du projet restauré)',
                 a.sql('select count(*) from public.appareils;'), '0')
        source, nom = P.sauvegarde_coherente(a, dossier, 'source', relais, publique)
        print('  sauvegarde faite par sauvegarder.sh : %s' % nom)
        subprocess.run(['docker', 'rm', '-f', a.nom], capture_output=True)

        print('\n2. Projet d’essai vidé (schéma public gardé, avec ses privilèges par défaut)')
        h.script(VIDER)
        verifier('projet vidé : aucune table, vue, séquence, fonction ni tâche goship-* dans public',
                 h.sql(RESTE), '0')
        verifier('les privilèges par défaut de supabase_admin sont toujours là (comme dans un projet neuf)',
                 h.sql("select count(*) from pg_default_acl where defaclrole = 'supabase_admin'::regrole "
                       "and defaclnamespace = 'public'::regnamespace;"), '3')

        print('\n3. restaurer.sh, puis la chaîne officielle')
        code, sortie = lancer('restaurer.sh', [os.path.join(dossier, 'source'), nom, cle],
                              {'RESTORE_TARGET': 'staging', 'CIBLE_DB_URL': url})
        for l in sortie.strip().splitlines():
            print('       restaurer.sh : %s' % l[:150].replace(url, '<adresse>'))
        verifier('restaurer.sh réussit dans le projet hébergé (lignes identiques au manifeste)',
                 (code, 'identiques au manifeste' in sortie), (0, True))
        verifier('restaurer.sh dit les privilèges par défaut de supabase_admin qu’il ne repose pas',
                 'non reposés : FUNCTIONS, SEQUENCES, TABLES' in sortie, True)
        if code:
            raise SystemExit('Arrêt : restauration en échec.')
        code, sortie = lancer('appliquer-chaine.sh', [], {'CIBLE_DB_URL': url})
        h.sql(PAUSE_CRON % 'false')
        print('       appliquer-chaine.sh : %s' % (sortie.strip().splitlines() or [''])[-1][:150].replace(url, '<adresse>'))
        verifier('chaîne officielle rejouée sur la base restaurée : sans erreur', code, 0)

        print('\n4. Comparaison')
        heberge = P.empreinte(h)
        parties = [k for k in source if k != 'roles']
        diff = P.ecarts(source, heberge, parties)
        P.montrer(diff)
        verifier('l’empreinte du projet est celle de la source (fonctions et droits, colonnes, index, '
                 'contraintes, déclencheurs, RLS, privilèges par défaut, tâches pg_cron, séquences, lignes, '
                 'données ; hors deux écarts connus de la chaîne)', P.ecarts_hors_chaine(diff), {})

        print('\n5. Tâches pg_cron remises en marche, deux minutes sans requête sortante')
        h.sql(PAUSE_CRON % 'true')
        time.sleep(130)
        verifier('tâches pg_cron goship-* actives', h.sql(
            "select count(*) filter (where not active) from cron.job where jobname like 'goship-%';"), '0')
        verifier('aucune requête sortante créée par pg_net pendant l’essai (aucune clé, aucun appareil)',
                 h.sql(SORTIES), sorties_avant)
    finally:
        for c in P.CONTENEURS:
            subprocess.run(['docker', 'rm', '-f', c], capture_output=True)
        shutil.rmtree(dossier, ignore_errors=True)
    print('\nRésultat : %d/%d vérifications réussies.' % (sum(P.R), len(P.R)))
    sys.exit(0 if P.R and all(P.R) else 1)


if __name__ == '__main__':
    main()
