#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Goship Express — pannes et retour arrière du Communication Center sur l'IMAGE SUPABASE RÉELLE.

    python3 -I outils/essais-supabase-reel/pannes-restauration.py

Dossier de revue, §6 : T08 (arrêt d'urgence puis redémarrage brutal) et T14 (crash avec des
requêtes pg_net en attente) ; plan d'essais, §4 : E-04 (retour arrière par restauration de
sauvegarde, décision de la CEO du 09/12/2026 : pas de script de désinstallation).

Conteneurs jetables ghcr.io/supabase/postgres (PostgreSQL 17, vrais pg_net, pg_cron, Vault,
pgcrypto ; postgres non superutilisateur), lancés SANS AUCUN RÉSEAU (--network none) et
supprimés à la fin, réussite ou échec. Tout passe par « docker exec » : aucune variable ne
permet de viser une autre base. Données synthétiques. Aucun fournisseur n'est appelé (les
requêtes pg_net ne peuvent pas sortir du conteneur).

Déroulé :
  A  chaîne officielle seule + données → empreinte et sauvegarde « avant », faite par le VRAI
     outils/production/sauvegarder.sh (chiffrée par age, manifeste, empreintes) ;
     les douze candidates + données du centre ;
     T08 / T14 : un envoi transmis à pg_net (travailleur de pg_net suspendu : la requête
     reste dans sa file), demande d'arrêt, un second envoi en file, puis docker kill
     (SIGKILL) et redémarrage ; après : arrêt toujours demandé, porte fermée, tâche pg_cron
     du travailleur passée sans rien transmettre ; la requête pg_net est perdue (tables
     UNLOGGED), l'envoi reste traçable, est résolu par le délai de 10 min (décision K) et
     l'arrêt se confirme ;
     sauvegarde « après » ;
  T  témoin, conteneur neuf : l'ancienne commande de restaurer.sh (pg_restore sans liste)
     s'arrête sur les privilèges par défaut de supabase_admin (constat m2) et sur le rôle
     goship_import_stores absent (n° 52 : pg_dump garde ses droits, pas le rôle) ;
  B  conteneur neuf : restauration de « avant » par le VRAI restaurer.sh, chaîne officielle
     rejouée sans candidates (appliquer-chaine.sh, par défaut) → empreinte identique à
     « avant », aucun objet du centre ;
  C  conteneur neuf : restauration de « après » par le vrai restaurer.sh, chaîne rejouée avec
     les candidates → mêmes
     objets, mêmes données du centre, tâches pg_cron, rôles ; poivre de Vault à reposer.

Les deux scripts de production tournent sur la machine de l'essai, comme dans GitHub Actions ;
seuls pg_dump, pg_restore et psql (PG_DUMP, PG_RESTORE, PSQL, que les scripts acceptent) sont
des relais vers les outils PostgreSQL 17 du conteneur, par « docker exec » : le conteneur reste
sans réseau. Exige docker, age et age-keygen. La clé age est jetable, créée pour l'essai.
"""
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import time

ICI = os.path.dirname(os.path.abspath(__file__))
OUTILS = os.path.normpath(os.path.join(ICI, '..'))
IMAGE = os.environ.get('IMAGE_SUPABASE', 'ghcr.io/supabase/postgres:17.4.1.054')
MDP = 'essai-jetable'
PID = os.getpid()
PRODUCTION = os.path.join(OUTILS, 'production')
R = []
CONTENEURS = []

ADMIN = 'aaaaaaaa-0000-0000-0000-0000000000a1'
CLIENT = 'dddddddd-0000-0000-0000-0000000000d1'
POIVRE = 'poivre-synthetique-jetable-0123456789abcdef'


def verifier(titre, obtenu, attendu):
    ok = obtenu == attendu
    R.append(ok)
    print('  %s %s' % ('OK  ' if ok else 'RATÉ', titre))
    if not ok:
        print('       obtenu : %r ; attendu : %r' % (obtenu, attendu))
    return ok


def chaine(avec_candidates):
    lignes = [l.strip() for l in open(os.path.join(OUTILS, 'migrations.txt'), encoding='utf-8')
              if l.strip() and not l.startswith('#')]
    if avec_candidates:
        return lignes
    # Comme appliquer-chaine.sh par défaut : arrêt à la première candidate. Les fichiers officiels
    # qui les suivent (supabase-permissions-support.sql, 24/12/2026) passent avec elles.
    premiere = next((i for i, l in enumerate(lignes) if l.startswith('migrations-candidates/')), len(lignes))
    return lignes[:premiere]


class Conteneur:
    def __init__(self, lettre):
        self.nom = 'goship-pannes-%s-%d' % (lettre, PID)
        subprocess.run(['docker', 'run', '-d', '--name', self.nom, '--network', 'none',
                        '-e', 'POSTGRES_PASSWORD=' + MDP, IMAGE], check=True, capture_output=True)
        CONTENEURS.append(self.nom)
        self.attendre()
        self.fichier('supabase_admin', os.path.join(ICI, 'plateforme.sql'), une_transaction=False)
        interfaces = subprocess.run(['docker', 'exec', self.nom, 'sh', '-c', 'ls /sys/class/net'],
                                    capture_output=True, text=True).stdout.split()
        if interfaces != ['lo']:
            raise SystemExit('REFUS : le conteneur %s a une interface réseau autre que lo.' % self.nom)

    def attendre(self, delai=180):
        limite = time.time() + delai
        while time.time() < limite:
            r = subprocess.run(['docker', 'exec', '-e', 'PGPASSWORD=' + MDP, self.nom, 'psql', '-h', '127.0.0.1',
                                '-U', 'postgres', '-d', 'postgres', '-X', '-At', '-c', 'select 1'],
                               capture_output=True, text=True)
            if r.returncode == 0 and r.stdout.strip() == '1':
                return
            time.sleep(2)
        raise SystemExit('La base du conteneur %s ne répond pas.' % self.nom)

    def psql(self, role, args, entree=None):
        return subprocess.run(['docker', 'exec', '-i', '-e', 'PGPASSWORD=' + MDP, self.nom, 'psql', '-h', '127.0.0.1',
                               '-U', role, '-d', 'postgres', '-X', '-q', '-v', 'ON_ERROR_STOP=1'] + args,
                              input=entree, capture_output=True, text=True)

    def sql(self, texte, role='postgres', echec=False):
        r = self.psql(role, ['-t', '-A', '-c', texte])
        if r.returncode and not echec:
            raise SystemExit('ERREUR SQL (%s, %s)\n%s\n--- requête ---\n%s' %
                             (self.nom, role, r.stderr.strip()[-800:], texte.strip()[:500]))
        if r.returncode:
            return 'ERREUR:' + (r.stderr.strip().splitlines() or [''])[-1]
        return (r.stdout.strip().splitlines() or [''])[-1].strip()

    def lignes(self, texte):
        r = self.psql('postgres', ['-t', '-A', '-c', texte])
        if r.returncode:
            raise SystemExit('ERREUR SQL (%s)\n%s\n%s' % (self.nom, r.stderr.strip()[-800:], texte[:500]))
        return [l for l in r.stdout.splitlines() if l.strip()]

    def service(self, texte):
        """Comme l'Edge ou l'écran d'administration : rôle service_role par authenticator."""
        r = self.psql('authenticator', ['-t', '-A', '-c', 'set role service_role;\n' + texte])
        if r.returncode:
            raise SystemExit('ERREUR service_role (%s)\n%s' % (self.nom, r.stderr.strip()[-800:]))
        return json.loads(r.stdout.strip().splitlines()[-1])

    def fichier(self, role, chemin, une_transaction=True):
        args = ['-f', '-'] + (['--single-transaction'] if une_transaction else [])
        r = self.psql(role, args, entree=open(chemin, encoding='utf-8').read())
        if r.returncode:
            erreurs = [l for l in r.stderr.splitlines() if 'NOTICE' not in l and 'already a transaction' not in l]
            raise SystemExit('ÉCHEC (%s) %s\n%s' % (self.nom, os.path.relpath(chemin, OUTILS), '\n'.join(erreurs[:8])))

    def appliquer(self, fichiers):
        for f in fichiers:
            self.fichier('postgres', os.path.join(OUTILS, f))
        return len(fichiers)

    def executer(self, *commande, utilisateur=None):
        prefixe = ['docker', 'exec'] + (['-u', utilisateur] if utilisateur else []) + [self.nom]
        return subprocess.run(prefixe + list(commande), capture_output=True, text=True)

    def adresse(self):
        """L'adresse de la base telle que la voit un outil lancé DANS le conteneur."""
        return 'postgresql://postgres:%s@127.0.0.1:5432/postgres' % MDP

    def lancer_script(self, script, args, relais, env_en_plus):
        """Lance un script de outils/production/ sur la machine de l'essai. L'environnement est
        construit de zéro : aucune variable de la session (ni SUPABASE_DB_URL d'une autre base)
        n'est transmise."""
        env = {'PATH': os.environ.get('PATH', '/usr/bin:/bin'), 'HOME': os.environ.get('HOME', '/root'),
               'LANG': 'C.UTF-8', 'CONTENEUR_ESSAI': self.nom,
               'PG_DUMP': os.path.join(relais, 'pg_dump'), 'PG_RESTORE': os.path.join(relais, 'pg_restore'),
               'PSQL': os.path.join(relais, 'psql')}
        env.update(env_en_plus)
        return subprocess.run(['bash', os.path.join(PRODUCTION, script)] + args, env=env, cwd=relais,
                              stdin=subprocess.DEVNULL, capture_output=True, text=True)

    def sauvegarder(self, dossier, etiquette, relais, publique):
        """Le vrai sauvegarder.sh. Rend le nom de la sauvegarde (goship-AAAA-MM-JJTHHMMSSZ)."""
        sortie = os.path.join(dossier, etiquette)
        r = self.lancer_script('sauvegarder.sh', [sortie], relais,
                               {'SUPABASE_DB_URL': self.adresse(), 'SAUVEGARDE_DESTINATAIRE': publique,
                                'SAUVEGARDE_PAUSE': '5'})
        if r.returncode:
            raise SystemExit('sauvegarder.sh (%s) a échoué :\n%s\n%s' % (etiquette, r.stdout[-600:], r.stderr[-600:]))
        noms = sorted(f[:-len('.manifeste.json.age')] for f in os.listdir(sortie) if f.endswith('.manifeste.json.age'))
        return noms[-1]

    def restaurer(self, dossier, etiquette, nom, relais, cle):
        """Le vrai restaurer.sh, cible « essai », dans ce conteneur neuf. Rend (code, sortie)."""
        r = self.lancer_script('restaurer.sh', [os.path.join(dossier, etiquette), nom, cle], relais,
                               {'RESTORE_TARGET': 'essai', 'CIBLE_DB_URL': self.adresse()})
        return r.returncode, (r.stdout + r.stderr)

    def restaurer_ancienne_commande(self, dossier, etiquette, nom, cle):
        """Témoin : les deux commandes de restaurer.sh avant le 09/12/2026, dans le même ordre
        (comptes en données seules, puis schéma public par pg_restore --no-owner, sans liste).
        Rend les erreurs du schéma public autres que « schema public already exists », chacune
        avec la commande refusée."""
        for partie in ('comptes', 'public'):
            clair = os.path.join(dossier, 'temoin.%s.dump' % partie)
            subprocess.run(['age', '-d', '-i', cle, '-o', clair,
                            os.path.join(dossier, etiquette, '%s.%s.dump.age' % (nom, partie))],
                           check=True, capture_output=True)
            subprocess.run(['docker', 'cp', clair, '%s:/tmp/temoin.%s.dump' % (self.nom, partie)],
                           check=True, capture_output=True)
            os.remove(clair)
            self.executer('chmod', '644', '/tmp/temoin.%s.dump' % partie)
        r = self.executer('pg_restore', '--no-owner', '--no-privileges', '--data-only', '--single-transaction',
                          '--dbname', self.adresse(), '/tmp/temoin.comptes.dump')
        if r.returncode:
            raise SystemExit('Témoin, comptes : %s' % r.stderr.strip()[-400:])
        r = self.executer('pg_restore', '--no-owner', '--dbname', self.adresse(), '/tmp/temoin.public.dump')
        erreurs, lignes = [], r.stderr.splitlines()
        for i, l in enumerate(lignes):
            if l.startswith('pg_restore: error:') and 'schema "public" already exists' not in l:
                commande = next((x.split('Command was:', 1)[1].strip() for x in lignes[i + 1:i + 4]
                                 if 'Command was:' in x), '')
                erreurs.append((l.split('ERROR:', 1)[-1].strip(), commande))
        return erreurs


# ---------------------------------------------------------------------------------
# Empreinte d'une base : objets (fonctions, tables, index, contraintes, déclencheurs,
# règles RLS, droits), tâches pg_cron, schémas, rôles du centre, et données.
# ---------------------------------------------------------------------------------

# Les relais : pg_dump, pg_restore et psql de PostgreSQL 17, ceux du conteneur. Un argument qui
# est un fichier de la machine (archive, liste) est d'abord copié au même chemin dans le
# conteneur ; le fichier écrit par pg_dump (--file) est recopié sur la machine ensuite.
RELAIS = r"""#!/bin/bash
set -euo pipefail
c="${CONTENEUR_ESSAI:?}"
args=(); sortie=""; suivant=""
for a in "$@"; do
  if [ "$suivant" = sortie ]; then sortie="$a"; suivant=""; fi
  case "$a" in --file) suivant=sortie ;; --file=*) sortie="${a#--file=}" ;; esac
  if [ -f "$a" ]; then
    docker exec "$c" mkdir -p "$(dirname "$a")"
    docker cp "$a" "$c:$a" > /dev/null
    docker exec "$c" chmod 644 "$a"
  fi
  args+=("$a")
done
[ -n "$sortie" ] && docker exec "$c" mkdir -p "$(dirname "$sortie")"
set +e
docker exec -i "$c" OUTIL "${args[@]}"
code=$?
set -e
if [ "$code" = 0 ] && [ -n "$sortie" ]; then docker cp "$c:$sortie" "$sortie" > /dev/null; fi
exit "$code"
"""


def preparer_relais(dossier):
    relais = os.path.join(dossier, 'relais')
    os.mkdir(relais)
    for outil in ('pg_dump', 'pg_restore', 'psql'):
        chemin = os.path.join(relais, outil)
        with open(chemin, 'w') as f:
            f.write(RELAIS.replace('OUTIL', outil))
        os.chmod(chemin, 0o755)
    cle = os.path.join(dossier, 'cle-jetable.txt')
    subprocess.run(['age-keygen', '-o', cle], check=True, capture_output=True)
    publique = re.search(r'age1[0-9a-z]+', open(cle).read()).group(0)
    return relais, cle, publique


# Les seules erreurs qu'un projet neuf oppose à la sauvegarde : les privilèges par défaut que
# supabase_admin pose sur le schéma public. postgres n'est pas supabase_admin et ne peut pas les
# reposer ; le projet neuf les a déjà. L'ancien restaurer.sh ne tolérait pas ces erreurs (constat
# du 09/12/2026) ; depuis, il saute ces entrées quand la cible les porte déjà.
def privileges_par_defaut(erreurs):
    return bool(erreurs) and all(e == 'permission denied to change default privileges'
                                 and c.startswith('ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin')
                                 for e, c in erreurs)


def sans_role_import(erreurs):
    """Sépare les refus dus au rôle goship_import_stores (n° 52, supabase-import-stores.sql) :
    pg_dump garde ses droits mais pas le rôle, absent d'un projet neuf. Le vrai restaurer.sh le
    recrée avant le schéma public (sections B et C) ; l'ancienne commande ne le faisait pas.
    Rend (les autres erreurs, nombre de refus dus au rôle)."""
    role = [x for x in erreurs if x[0] == 'role "goship_import_stores" does not exist']
    return [x for x in erreurs if x not in role], len(role)


def ecarts_hors_chaine(diff):
    """Retire deux écarts qui viennent de la chaîne officielle, pas du centre, et rend ce qui reste :
    - une contrainte relue par pg_dump revient avec d'autres parenthèses (même règle) ;
    - rejouer la chaîne sur une base existante recrée la vue colis_details (« c.* ») avec la colonne
      numero_commande, ajoutée à colis après la création d'origine de la vue (suivis associés)."""
    reste = dict(diff)
    if 'contraintes' in reste:
        sans = lambda l: sorted(x.replace('(', '').replace(')', '').replace(' ', '') for x in l)
        if sans(reste['contraintes'][0]) == sans(reste['contraintes'][1]):
            del reste['contraintes']
    if reste.get('colonnes') == ([], ['public.colis_details.numero_commande text YES ']):
        del reste['colonnes']
    return reste


TABLES_STABLES = ('clients', 'colis', 'colis_historique', 'notifications', 'factures', 'facture_lignes',
                  'communication_arret', 'communication_consentements_clients',
                  'communication_consentement_textes', 'communication_evenements_fournisseur')


def empreinte(c):
    e = {}
    e['fonctions'] = c.lignes("""
      select n.nspname || '.' || p.proname || '(' || pg_get_function_identity_arguments(p.oid) || ') '
             || md5(pg_get_functiondef(p.oid)) || ' anon=' || has_function_privilege('anon', p.oid, 'execute')
             || ' auth=' || has_function_privilege('authenticated', p.oid, 'execute')
             || ' service=' || has_function_privilege('service_role', p.oid, 'execute')
        from pg_proc p join pg_namespace n on n.oid = p.pronamespace
       where n.nspname in ('public', 'communication_edge') and p.prokind in ('f', 'p') order by 1;""")
    e['colonnes'] = c.lignes("""
      select table_schema || '.' || table_name || '.' || column_name || ' ' || data_type || ' '
             || is_nullable || ' ' || coalesce(column_default, '')
        from information_schema.columns where table_schema in ('public', 'communication_edge') order by 1;""")
    e['index'] = c.lignes("select indexdef from pg_indexes where schemaname in ('public', 'communication_edge') "
                          "order by 1;")
    e['contraintes'] = c.lignes("""
      select conrelid::regclass::text || ' ' || conname || ' ' || pg_get_constraintdef(oid)
        from pg_constraint where connamespace in ('public'::regnamespace) order by 1;""")
    e['declencheurs'] = c.lignes("""
      select tgrelid::regclass::text || ' ' || pg_get_triggerdef(oid)
        from pg_trigger where not tgisinternal
         and tgrelid in (select oid from pg_class where relnamespace in
                         ('public'::regnamespace, 'auth'::regnamespace)) order by 1;""")
    e['regles_rls'] = c.lignes("""
      select schemaname || '.' || tablename || ' ' || policyname || ' ' || cmd || ' ' || roles::text || ' '
             || coalesce(qual, '') || ' ' || coalesce(with_check, '')
        from pg_policies where schemaname in ('public', 'communication_edge') order by 1;""")
    e['droits_tables'] = c.lignes("""
      select c.oid::regclass::text || ' anon=' || has_table_privilege('anon', c.oid, 'select')
             || ' auth=' || has_table_privilege('authenticated', c.oid, 'select')
             || has_table_privilege('authenticated', c.oid, 'insert')
             || ' rls=' || c.relrowsecurity
        from pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'v') order by 1;""")
    e['privileges_defaut'] = c.lignes(
        "select defaclrole::regrole::text || ' ' || defaclobjtype::text || ' ' || defaclacl::text from pg_default_acl "
        "where defaclnamespace = 'public'::regnamespace order by 1;")
    e['cron'] = c.lignes("select jobname || ' | ' || schedule || ' | ' || command from cron.job order by 1;")
    e['schemas'] = c.lignes("select nspname from pg_namespace where nspname in ('communication_edge') order by 1;")
    e['roles'] = c.lignes("select rolname from pg_roles where rolname like 'communication%' order by 1;")
    e['sequences'] = c.lignes("select sequencename || '=' || coalesce(last_value::text, 'null') "
                              "from pg_sequences where schemaname = 'public' order by 1;")
    e['lignes'] = c.lignes("""
      select format('%s=%s', c.relname,
                    (xpath('/row/n/text()', query_to_xml(format('select count(*) as n from public.%I', c.relname),
                                                       false, true, '')))[1]::text)
        from pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind = 'r' order by 1;""")
    e['donnees'] = []
    for t in TABLES_STABLES:
        if c.sql("select to_regclass('public.%s') is not null;" % t) == 't':
            e['donnees'].append('%s %s' % (t, c.sql("select md5(coalesce(string_agg(x::text, '|' order by x::text), '')) "
                                                    "from public.%s x;" % t)))
    return e


def ecarts(a, b, parties=None):
    resultat = {}
    for k in parties or a:
        moins, plus = sorted(set(a[k]) - set(b[k])), sorted(set(b[k]) - set(a[k]))
        if moins or plus:
            resultat[k] = (moins[:6], plus[:6])
    return resultat


def montrer(diff):
    for k, (moins, plus) in diff.items():
        for l in moins:
            print('       %s, seulement avant : %s' % (k, l[:160]))
        for l in plus:
            print('       %s, seulement après : %s' % (k, l[:160]))


def sauvegarde_coherente(c, dossier, etiquette, relais, publique):
    """sauvegarder.sh vérifie lui-même que les lignes n'ont pas bougé pendant ses copies ;
    l'essai vérifie en plus que son empreinte complète est la même avant et après (les tâches
    pg_cron tournent pendant ce temps). Sinon on recommence. Rend (empreinte, nom)."""
    for essai in range(6):
        avant = empreinte(c)
        nom = c.sauvegarder(dossier, etiquette, relais, publique)
        apres = empreinte(c)
        if not ecarts(avant, apres):
            return avant, nom
        for f in os.listdir(os.path.join(dossier, etiquette)):
            os.remove(os.path.join(dossier, etiquette, f))
        time.sleep(5)
    raise SystemExit('La base a changé pendant chaque copie « %s ».' % etiquette)


# ---------------------------------------------------------------------------------
# Données synthétiques
# ---------------------------------------------------------------------------------

def preparer_donnees(c):
    c.sql("""
      insert into auth.users (instance_id, id, aud, role, email, email_confirmed_at, raw_user_meta_data,
                              created_at, updated_at)
      values ('00000000-0000-0000-0000-000000000000', '%s', 'authenticated', 'authenticated',
              'admin@goship.test', now(), '{"nom_complet":"Administrateur synthétique","date_naissance":"1990-01-01"}', now(), now()),
             ('00000000-0000-0000-0000-000000000000', '%s', 'authenticated', 'authenticated',
              'client@goship.test', now(), '{"nom_complet":"Client synthétique","date_naissance":"1990-01-01"}', now(), now());
    """ % (ADMIN, CLIENT))
    c.sql("select public.definir_admin('admin@goship.test');")
    c.sql("update public.clients set telephone = '7865550101', pays = 'US', ville = 'Miami' where id = '%s';" % CLIENT)
    # Clés factices, dans le vrai Vault : elles ne valent rien chez aucun fournisseur, et
    # aucune requête ne peut sortir du conteneur.
    for nom, valeur in (('email_cle_api', 'fixture-locale-sans-validite'), ('email_expediteur', 'no-reply@goship.test'),
                        ('email_fournisseur', 'brevo')):
        c.sql("select vault.create_secret('%s', '%s') where not exists "
              "(select 1 from vault.secrets where name = '%s');" % (valeur, nom, nom))
    c.sql("update public.notification_regles set canaux = array['email']::text[] where type = 'shipment_received';")
    return creer_colis(c, 'pannes-1')


def creer_colis(c, cle):
    # L'auth.uid() de l'image lit encore « request.jwt.claim.sub » (ancienne forme de
    # PostgREST) : on pose les deux formes, comme le ferait une vraie requête.
    champs = json.dumps({'client_id': CLIENT, 'description': 'Colis synthétique ' + cle, 'expediteur': 'Fixture',
                         'poids_lb': 1, 'service': 'aerien', 'lieu': 'Miami (Medley), FL',
                         'pays_destination': 'DO', 'destination': 'Santo Domingo'})
    r = c.psql('authenticator', ['-t', '-A', '-c',
                                 "set role authenticated; set request.jwt.claims = '{\"sub\":\"%s\",\"role\":"
                                 "\"authenticated\"}'; set request.jwt.claim.sub = '%s'; "
                                 "select public.creer_colis('%s'::jsonb, '%s', false);"
                                 % (ADMIN, ADMIN, champs.replace("'", "''"), cle)])
    if r.returncode:
        raise SystemExit('creer_colis : %s' % r.stderr.strip()[-400:])
    colis = json.loads(r.stdout.strip().splitlines()[-1])['colis']['id']
    return int(c.sql("select e.id from public.notification_envois e join public.notifications n "
                     "on n.id = e.notification_id where n.colis_id = '%s' and e.canal = 'email';" % colis))


def preparer_donnees_centre(c):
    c.sql("select vault.create_secret('%s', 'communication_poivre') where not exists "
          "(select 1 from vault.secrets where name = 'communication_poivre');" % POIVRE)
    c.sql("""
      insert into public.communication_consentement_textes
        (version, canal, langue, texte, empreinte, statut, atteste_le, reference_attestation)
      values ('fixture-synthetique-v1', 'whatsapp', 'fr', 'Texte synthétique réservé aux essais',
              encode(extensions.digest('Texte synthétique réservé aux essais', 'sha256'), 'hex'),
              'atteste_juridique', clock_timestamp(), 'fixture-locale-sans-validite-juridique')
      on conflict (version, canal, langue) do nothing;
      insert into public.communication_consentements_clients
        (client_id, canal, finalite, etat, cible_empreinte, texte_version, texte_empreinte, langue, source,
         demande_le, confirme_le)
      values ('%s', 'whatsapp', 'marketing', 'confirme',
              public.communication_consentement_empreinte(public.communication_consentement_cible('%s'::uuid)),
              'fixture-synthetique-v1', repeat('a', 64), 'fr', 'compte_web', now(), now());
    """ % (CLIENT, CLIENT))


def etat_envoi(c, envoi):
    return c.sql("select statut || '|' || coalesce(code_erreur, '') || '|' || (requete is not null)::text "
                 "from public.notification_envois where id = %d;" % envoi)


def traiter(c, envoi, passages):
    """Fait passer le travailleur jusqu'à ce que l'envoi quitte la file, au plus « passages » fois.
    Un passage qui trouve des réponses de pg_net à lire (celle d'un envoi précédent, arrivée
    avant que la tâche pg_cron ne la lise) ne fait QUE les lire et s'arrête sans rien envoyer :
    c'est voulu (moteur officiel, candidate 004). Un seul appel ne suffit donc pas à prouver
    qu'un envoi part ou ne part pas ; plusieurs passages, si."""
    for _ in range(passages):
        c.sql('select public.traiter_notifications(5);')
        if not etat_envoi(c, envoi).startswith('attente|'):
            break


def pid_pg_net(c):
    return c.sql("select coalesce(max(pid)::text, '') from pg_stat_activity where backend_type ilike '%pg_net%';")


# ---------------------------------------------------------------------------------
# Les essais
# ---------------------------------------------------------------------------------

def tester_t08_t14(a):
    print('\nT08 / T14 — arrêt d’urgence et requête pg_net en attente, puis arrêt brutal du serveur')
    pid = pid_pg_net(a)
    verifier('le travailleur de pg_net tourne', pid.isdigit(), True)
    # Le travailleur de pg_net est suspendu (SIGSTOP) : la requête que le travailleur GoShip
    # lui confie reste dans net.http_request_queue, comme un appel en cours au moment d'une panne.
    a.executer('kill', '-STOP', pid)
    envoi = creer_colis(a, 'pannes-2')
    a.sql("update public.notification_envois set prochain_essai_le = now() where id = %d;" % envoi)
    traiter(a, envoi, 4)
    file_pg_net = a.sql('select count(*) from net.http_request_queue;')
    verifier('T14 : l’envoi est confié à pg_net (statut envoi, requête en file)',
             (etat_envoi(a, envoi), file_pg_net != '0'), ('envoi||true', True))

    demande = a.service("select public.communication_demander_arret('panne de test T08');")
    confirmation = a.service('select public.communication_confirmer_arret();')
    verifier('T08 : arrêt demandé ; la confirmation attend la transmission en cours',
             (demande.get('etat'), confirmation.get('etat'), confirmation.get('raison')),
             ('STOP_REQUESTED', 'STOP_PENDING', 'TRANSMISSIONS_EN_COURS'))
    second = creer_colis(a, 'pannes-3')
    a.sql("update public.notification_envois set prochain_essai_le = now() where id = %d;" % second)
    traiter(a, second, 4)
    verifier('T08 : après la demande, un nouvel envoi reste en file (porte fermée), quatre passages du '
             'travailleur plus tard',
             etat_envoi(a, second).split('|')[0], 'attente')

    debut = a.sql('select now();')
    subprocess.run(['docker', 'kill', '-s', 'KILL', a.nom], check=True, capture_output=True)
    subprocess.run(['docker', 'start', a.nom], check=True, capture_output=True)
    a.attendre()
    verifier('le serveur a vraiment redémarré (nouvelle heure de démarrage)',
             a.sql("select pg_postmaster_start_time() > '%s'::timestamptz;" % debut), 't')

    print('  — après le redémarrage')
    verifier('T08 : l’arrêt est toujours demandé (état durable)',
             a.sql('select etat from public.communication_arret;'), 'arret_demande')
    verifier('T08 : la porte refuse toute sortie (ARRET_URGENCE)',
             a.sql("select public.communication_autoriser_sortie('envoi', 'email');"), 'ARRET_URGENCE')
    verifier('T14 : la file de pg_net est vide (tables UNLOGGED, perdues au redémarrage)',
             (a.sql('select count(*) from net.http_request_queue;'),
              a.sql("select count(*) from net._http_response r join public.notification_envois e "
                    "on e.requete = r.id where e.id = %d;" % envoi)), ('0', '0'))
    verifier('T14 : l’envoi reste traçable (statut envoi, numéro de requête, heure de verrou)',
             (etat_envoi(a, envoi), a.sql("select verrouille_le is not null from public.notification_envois "
                                          "where id = %d;" % envoi)), ('envoi||true', 't'))

    # Les « workers » redémarrent avec la base : la tâche pg_cron du travailleur repasse.
    tache = a.sql("select jobid from cron.job where jobname = 'goship-notifications';")
    limite = time.time() + 150
    passe = ''
    while time.time() < limite:
        passe = a.sql("select coalesce(max(status), '') from cron.job_run_details where jobid = %s "
                      "and start_time > pg_postmaster_start_time() and status in ('succeeded', 'failed');" % tache)
        if passe:
            break
        time.sleep(5)
    verifier('T08 : la tâche pg_cron du travailleur repasse après le redémarrage, sans erreur', passe, 'succeeded')
    verifier('T08 : elle ne transmet rien (le second envoi reste en file, aucune requête e-mail)',
             (etat_envoi(a, second), a.sql("select count(*) from net.http_request_queue where url ilike '%brevo%';")),
             ('attente||false', '0'))
    confirmation = a.service('select public.communication_confirmer_arret();')
    verifier('T14 : tant que l’envoi perdu n’est pas résolu, l’arrêt reste en attente (pas de faux succès)',
             (confirmation.get('etat'), confirmation.get('raison')), ('STOP_PENDING', 'TRANSMISSIONS_EN_COURS'))

    # Dix minutes sans réponse : décision K (transactionnel) — l'envoi redevient dû, il n'est
    # ni perdu, ni compté comme envoyé ; l'arrêt d'urgence l'empêche de repartir.
    # Toutes les transmissions perdues au redémarrage (dont celle du premier colis, partie par le moteur
    # officiel avant l'installation) ont une heure de verrou : sans elle, aucune ne serait jamais reprise
    # et l'arrêt resterait en attente pour toujours.
    verifier('T14 : chaque transmission perdue a une heure de verrou (elle sera reprise au bout de 10 min)',
             a.sql("select count(*) filter (where verrouille_le is null) || '/' || count(*) "
                   "from public.notification_envois where statut = 'envoi';").split('/')[0], '0')
    a.sql("update public.notification_envois set verrouille_le = now() - interval '11 minutes' "
          "where statut = 'envoi';")
    a.sql('select public.traiter_notifications(5);')
    # Décision K (005, lire_reponse_envoi) : le numéro de l'ancienne requête reste sur la ligne,
    # comme trace ; il sera remplacé au prochain départ.
    verifier('T14 : après 10 min sans réponse, l’envoi redevient dû (attente, RESEAU ; décision K)',
             etat_envoi(a, envoi), 'attente|RESEAU|true')
    a.sql("update public.notification_envois set prochain_essai_le = now() where id = %d;" % envoi)
    traiter(a, envoi, 4)
    verifier('T14 : arrêt toujours en place, l’envoi dû ne repart pas (quatre passages du travailleur)',
             (etat_envoi(a, envoi).split('|')[0], a.sql('select count(*) from net.http_request_queue '
                                                        "where url ilike '%brevo%';")), ('attente', '0'))
    confirmation = a.service('select public.communication_confirmer_arret();')
    if not verifier('T08 / T14 : l’arrêt se confirme une fois la transmission résolue (STOP_CONFIRMED)',
                    confirmation.get('etat'), 'STOP_CONFIRMED'):
        print('       réponse : %r' % confirmation)
        for l in a.lignes("select id || ' ' || canal || ' ' || statut || ' ' || coalesce(code_erreur, '') || ' ' "
                          "|| tentative from public.notification_envois where statut in ('envoi', 'incertain') "
                          "order by id;"):
            print('       en cours : %s' % l)
    return envoi, second


def main():
    print('Communication Center — pannes et restauration sur l’image Supabase réelle (%s), sans réseau' % IMAGE)
    dossier = tempfile.mkdtemp(prefix='goship-pannes-')
    try:
        relais, cle, publique = preparer_relais(dossier)
        a = Conteneur('a')
        n = a.appliquer(chaine(False))
        print('  A : chaîne officielle appliquée (%d fichiers, sans les candidates)' % n)
        preparer_donnees(a)
        avant, nom_avant = sauvegarde_coherente(a, dossier, 'avant', relais, publique)
        verifier('A : sauvegarde « avant » faite, aucun objet du centre dans la base',
                 (avant['schemas'], avant['roles'],
                  [f for f in avant['fonctions'] if f.startswith('public.communication_')]), ([], [], []))

        n = a.appliquer(chaine(True)[len(chaine(False)):])
        print('  A : %d fichiers de fin de chaîne (candidates comprises) appliqués par postgres (non superutilisateur)' % n)
        preparer_donnees_centre(a)
        installe = empreinte(a)
        verifier('A : l’empreinte voit l’installation (fonctions, tables, rôles, schéma, tâches pg_cron)',
                 all(k in ecarts(avant, installe) for k in ('fonctions', 'colonnes', 'roles', 'schemas', 'cron')), True)

        tester_t08_t14(a)
        apres, nom_apres = sauvegarde_coherente(a, dossier, 'apres', relais, publique)
        subprocess.run(['docker', 'rm', '-f', a.nom], capture_output=True)

        print('\nTémoin — l’ancienne commande de restaurer.sh dans un projet neuf (constat m2)')
        t = Conteneur('t')
        erreurs = t.restaurer_ancienne_commande(dossier, 'avant', nom_avant, cle)
        for e, cmd in erreurs:
            print('       pg_restore : %s — %s' % (e, cmd[:110]))
        autres, refus_role = sans_role_import(erreurs)
        verifier('l’ancienne commande s’arrête sur les trois privilèges par défaut de supabase_admin, et '
                 'sur rien d’autre que le rôle d’import des stores', (privileges_par_defaut(autres), len(autres)),
                 (True, 3))
        verifier('l’ancienne commande bute aussi sur le rôle d’import des stores absent (n° 52, recréé par '
                 'restaurer.sh)', refus_role > 0, True)
        subprocess.run(['docker', 'rm', '-f', t.nom], capture_output=True)

        print('\nE-04 — retour arrière : la sauvegarde « avant » restaurée dans un projet neuf')
        b = Conteneur('b')
        code, sortie = b.restaurer(dossier, 'avant', nom_avant, relais, cle)
        for l in sortie.strip().splitlines():
            print('       restaurer.sh : %s' % l[:150])
        verifier('restaurer.sh réussit dans un projet neuf (lignes identiques au manifeste)',
                 (code, 'identiques au manifeste' in sortie), (0, True))
        verifier('restaurer.sh dit les privilèges par défaut de supabase_admin qu’il ne repose pas '
                 '(la cible les porte déjà)',
                 'non reposés : FUNCTIONS, SEQUENCES, TABLES' in sortie, True)
        b.appliquer(chaine(False))  # appliquer-chaine.sh s'arrête par défaut avant les candidates
        restaure = empreinte(b)
        diff = ecarts(avant, restaure)
        montrer(diff)
        verifier('l’empreinte restaurée est identique à celle d’avant l’installation '
                 '(objets, droits, tâches pg_cron, séquences, lignes, données ; hors deux écarts '
                 'de la chaîne officielle)', ecarts_hors_chaine(diff), {})
        verifier('aucun objet du centre ne revient (schéma, rôles, fonctions, tables)',
                 (restaure['schemas'], restaure['roles'],
                  [f for f in restaure['fonctions'] if f.startswith('public.communication_')],
                  [l for l in restaure['lignes'] if l.startswith('communication_')]), ([], [], [], []))
        subprocess.run(['docker', 'rm', '-f', b.nom], capture_output=True)

        print('\nE-04 — la sauvegarde « après » (centre installé, arrêt confirmé) restaurée dans un projet neuf')
        c = Conteneur('c')
        code, sortie = c.restaurer(dossier, 'apres', nom_apres, relais, cle)
        for l in sortie.strip().splitlines():
            print('       restaurer.sh : %s' % l[:150])
        verifier('restaurer.sh réussit avec le centre installé (lignes identiques au manifeste ; '
                 'les droits du centre sont sur communication_edge, hors sauvegarde)',
                 (code, 'identiques au manifeste' in sortie), (0, True))
        c.appliquer(chaine(True))  # base jetable : APPLIQUER_CANDIDATES=oui
        verifier('chaîne rejouée avec les candidates sur la base restaurée : sans erreur', True, True)
        verifier('sans le poivre dans Vault, aucune empreinte de contact (aucune correspondance devinée)',
                 c.sql("select public.communication_consentement_empreinte('17865550101') is null;"), 't')
        c.sql("select vault.create_secret('%s', 'communication_poivre');" % POIVRE)
        restaure = empreinte(c)
        diff = ecarts(apres, restaure)
        montrer(diff)
        verifier('l’empreinte restaurée est identique à celle d’après l’installation '
                 '(objets, droits, rôles, schéma communication_edge, tâches pg_cron, lignes, données ; '
                 'hors deux écarts de la chaîne officielle)', ecarts_hors_chaine(diff), {})
        verifier('l’arrêt confirmé est restauré tel quel : la porte reste fermée',
                 (c.sql('select etat from public.communication_arret;'),
                  c.sql("select public.communication_autoriser_sortie('envoi', 'email');")),
                 ('arret_confirme', 'ARRET_URGENCE'))
        verifier('le même poivre reposé : l’empreinte du contact retrouve le consentement restauré',
                 c.sql("select count(*) from public.communication_consentements_clients where client_id = '%s' "
                       "and cible_empreinte = public.communication_consentement_empreinte("
                       "public.communication_consentement_cible('%s'::uuid));" % (CLIENT, CLIENT)), '1')
        verifier('tâches pg_cron du centre et du travailleur actives après la restauration',
                 c.sql("select count(*) from cron.job where active and jobname in "
                       "('goship-notifications', 'goship-campagnes-marketing');"), '2')
        verifier('aucune réponse HTTP reçue par pg_net dans les trois conteneurs (aucun réseau)',
                 c.sql("select count(*) filter (where status_code is not null) from net._http_response;"), '0')
    finally:
        for nom in CONTENEURS:
            subprocess.run(['docker', 'rm', '-f', nom], capture_output=True)
        shutil.rmtree(dossier, ignore_errors=True)
    print('\nRésultat : %d/%d vérifications réussies.' % (sum(R), len(R)))
    sys.exit(0 if R and all(R) else 1)


if __name__ == '__main__':
    main()
