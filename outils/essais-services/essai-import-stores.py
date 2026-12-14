# -*- coding: utf-8 -*-
"""Éprouve la Phase D d'App Intelligence (rapports de Google Play), sur une base jetable.

outils/supabase-import-stores.sql (le rôle goship_import_stores, qui n'a que le droit
d'appeler importer_metriques_store), outils/stores/google_play.py (lecture des rapports et
remise à la base) et .github/workflows/stores.yml (éteint tant que le propriétaire ne l'allume
pas). Même base jetable que essai-app-intelligence.py (pgserver), toute la chaîne de
outils/migrations.txt jusqu'à ce fichier. AUCUNE requête ne sort : ni Google, ni Supabase ; le
téléchargement est éprouvé avec une doublure de Cloud Storage.
  A. place dans la chaîne, garde d'une base incomplète, deux passages, contrôle ; le fichier
     passe aussi avec un compte qui n'est pas super-utilisateur (comme « postgres » chez Supabase) ;
  B. le rôle : né sans connexion, ne lit et n'écrit aucune table, n'appelle rien de plus qu'un
     visiteur, sauf l'import ; relancer le fichier ne referme pas la connexion ouverte ;
     controle-securite.sql (section 14) le dit, et voit un droit de trop ;
  C. le script : rapports UTF-16 comme ceux de Google, noms natifs gardés, rejouable, valeur
     corrigée, jour futur, dimension, mauvais rôle, aucun rapport, format inconnu, essai à blanc ;
     une connexion refusée dit sa cause (pooler, mot de passe, connexion fermée…), adresse masquée ;
  D. le téléchargement (doublure de Cloud Storage) : pages, mois voulus, refus de Google ;
  E. le workflow : éteint par défaut, environnement production, jamais SUPABASE_DB_URL ;
  F. une sauvegarde qui porte le droit du rôle se restaure dans une base qui ne l'a jamais vu
     (restaurer.sh le recrée sans connexion).

    python3 outils/essais-services/essai-import-stores.py
"""
import contextlib
import datetime as dt
import importlib.util
import io
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile

ICI = os.path.dirname(os.path.abspath(__file__))
RACINE = os.path.dirname(os.path.dirname(ICI))
# Pas de dossier __pycache__ à côté des essais : il partirait en ligne avec le site.
sys.dont_write_bytecode = True
_spec = importlib.util.spec_from_file_location('essai_app_intelligence', os.path.join(ICI, 'essai-app-intelligence.py'))
A = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(A)
D, S, M = A.D, A.S, A.M
_spec = importlib.util.spec_from_file_location('google_play', os.path.join(RACINE, 'outils', 'stores', 'google_play.py'))
G = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(G)

verifier, un, une, lire = S.verifier, S.un, A.une, A.lire
ADMIN = A.ADMIN
CHAINE = M.CHAINE
NOUVEAU = 'supabase-import-stores.sql'
ROLE = 'goship_import_stores'
PAQUET = 'com.goshipexpress.app'
# Les colonnes que documente l'aide de Google (« Download and export monthly reports », 14/12/2026)
COLONNES = ['Current Device Installs', 'Installs on active devices', 'Daily Device Installs',
            'Daily Device Uninstalls', 'Daily Device Upgrades', 'Current User Installs',
            'Total User Installs', 'Daily User Installs', 'Daily User Uninstalls']


def rapport(dossier, nom, entete, lignes):
    """Un rapport comme ceux de Google : CSV en UTF-16 avec marque d'ordre."""
    texte = '\n'.join(','.join(str(c) for c in l) for l in [entete] + lignes) + '\n'
    with open(os.path.join(dossier, nom), 'wb') as f:
        f.write(texte.encode('utf-16'))


def totaux(jours, base=10):
    return [[j, PAQUET] + [base + n + k for k in range(len(COLONNES))] for n, j in enumerate(jours)]


def lancer(argv, env):
    """google_play.main dans ce processus, avec un environnement donné ; rend (code, sortie)."""
    ancien = dict(os.environ)
    os.environ.clear()
    os.environ.update(env)
    sortie = io.StringIO()
    try:
        with contextlib.redirect_stdout(sortie), contextlib.redirect_stderr(sortie):
            code = G.main(argv)
    finally:
        os.environ.clear()
        os.environ.update(ancien)
    return code, sortie.getvalue()


def securite(db):
    """Verdict et début du détail de la ligne « Rôle d'import des stores » de controle-securite.sql."""
    r = subprocess.run([str(S.PSQL), '-U', db.su, '-h', db.socket, '-d', S.BASE, '-v', 'ON_ERROR_STOP=1', '-X', '-q',
                        '-A', '-t', '-F', '\t', '-f', os.path.join(RACINE, 'outils', 'production', 'controle-securite.sql')],
                       capture_output=True, text=True)
    if r.returncode:
        raise SystemExit('ERREUR dans controle-securite.sql\n' + r.stderr.strip())
    l = [x.split('\t') for x in r.stdout.splitlines() if x.startswith("Rôle d'import des stores\t")]
    return (l[0][1], l[0][3].split(' :')[0].split(' ;')[0]) if len(l) == 1 else l


def ligne_controle(sortie):
    return A.ligne_controle(sortie)


class Reponse:
    def __init__(self, code, corps=None, contenu=b''):
        self.status_code, self._corps, self.content = code, corps, contenu

    def json(self):
        return self._corps


class FauxStockage:
    """Doublure de l'API JSON de Cloud Storage : une liste paginée, puis les fichiers."""

    def __init__(self, objets, code=200, par_page=2):
        self.objets, self.code, self.par_page, self.appels = objets, code, par_page, []

    def get(self, url, params=None, timeout=None):
        self.appels.append((url, dict(params or {})))
        if self.code != 200:
            return Reponse(self.code)
        if (params or {}).get('alt') == 'media':
            nom = url.rsplit('/o/', 1)[1].replace('%2F', '/')
            return Reponse(200, contenu=self.objets[nom])
        noms = sorted(n for n in self.objets if n.startswith(params['prefix']))
        debut = int(params.get('pageToken', 0))
        corps = {'items': [{'name': n} for n in noms[debut:debut + self.par_page]]}
        if debut + self.par_page < len(noms):
            corps['nextPageToken'] = str(debut + self.par_page)
        return Reponse(200, corps)


def main():
    db = S.Base()
    # Un rôle vaut pour tout le serveur d'essai : celui d'un passage précédent (connexion
    # ouverte) fausserait le premier contrôle. Sa base a été effacée, il ne possède rien.
    db.sql('drop role if exists %s;' % ROLE)
    db.sql(S.DOUBLURES)
    db.sql(D.DOUBLURE_MFA)
    travail = tempfile.mkdtemp(prefix='goship-import-stores-')

    # -------------------------------------------------------------------------
    print('A. Place dans la chaîne, installation')
    verifier('ce fichier est dans outils/migrations.txt', NOUVEAU in CHAINE, True)
    i = CHAINE.index(NOUVEAU)
    j = CHAINE.index('supabase-app-intelligence.sql')
    premier = next((k for k, f in enumerate(CHAINE) if f.startswith('migrations-candidates/')), len(CHAINE))
    verifier('après supabase-app-intelligence.sql, avant les candidats du Communication Center',
             j < i < premier, True)
    for f in CHAINE[:j]:
        db.fichier(M.chemin(f))
    sortie = db.erreur('sql', open(M.chemin(NOUVEAU), encoding='utf-8').read())
    verifier('sans App Intelligence : le fichier refuse de s\'installer', 'Base incomplète' in sortie, True)
    verifier('… et ne crée pas le rôle', un(db, "select count(*) from pg_roles where rolname = '%s';" % ROLE), '0')
    for f in CHAINE[j:i]:
        db.fichier(M.chemin(f))
    A.compte(db, ADMIN, 'equipe@goship.test', 'Ada Admin')
    db.sql("select public.definir_admin('equipe@goship.test');")
    # Chez Supabase, « postgres » (SQL Editor) n'est pas super-utilisateur : il a CREATEROLE et
    # possède les fonctions. Le fichier doit passer sous un tel compte (create/alter/comment role).
    db.sql("""create role faux_postgres createrole nologin;
              alter function public.importer_metriques_store(text, jsonb, jsonb) owner to faux_postgres;
              grant usage, create on schema public to faux_postgres;""")
    texte = open(M.chemin(NOUVEAU), encoding='utf-8').read()
    sortie = db.sql('set role faux_postgres;\n' + texte, echec_permis=True)
    verifier('passe sous un compte CREATEROLE non super-utilisateur, comme postgres chez Supabase',
             [l for l in sortie.splitlines() if l.startswith('ERROR')], [])
    # Le propriétaire d'une fonction security definer est celui qui écrit : on rend l'importeur
    # à son propriétaire d'origine avant de continuer
    db.sql('''alter function public.importer_metriques_store(text, jsonb, jsonb) owner to %s;
              revoke usage, create on schema public from faux_postgres;
              drop owned by faux_postgres; drop role faux_postgres;''' % db.su)
    controle = ligne_controle(db.fichier(M.chemin(NOUVEAU)))
    controle2 = ligne_controle(db.fichier(M.chemin(NOUVEAU)))
    verifier('contrôle : rôle, sans connexion, peut importer, 0 table, 0 fonction de plus, 0 pouvoir',
             controle, 't|f|t|0|0|0')
    verifier('deuxième passage : même contrôle', controle2, controle)
    verifier('aucune table, aucune donnée créée par ce fichier',
             un(db, "select count(*) from pg_class c join pg_namespace n on n.oid = c.relnamespace "
                    "where n.nspname = 'public' and c.relname like '%stores%' and c.relkind = 'r';"), '0')

    # -------------------------------------------------------------------------
    print('\nB. Le rôle goship_import_stores')
    comme = lambda texte: db.sql('set role %s;\n%s' % (ROLE, texte), echec_permis=True)
    refus = lambda texte: next((l for l in comme(texte).splitlines() if l.startswith('ERROR')), 'aucune')
    verifier('né sans connexion : psql le refuse',
             'not permitted to log in' in db._psql(ROLE, S.BASE, 'select 1;', echec_permis=True), True)
    for table in ('store_metriques_jour', 'store_synchronisations', 'store_correspondances', 'clients',
                  'colis', 'app_evenements', 'app_proprietaires', 'journal_audit'):
        verifier('ne lit pas %s' % table, refus('select count(*) from public.%s;' % table)[:25], 'ERROR:  permission denied')
    verifier('n\'écrit pas directement dans store_metriques_jour',
             refus("insert into public.store_metriques_jour (source, jour, metrique, valeur, empreinte) "
                   "values ('google_play', current_date - 1, 'x', 1, 'x');")[:25], 'ERROR:  permission denied')
    verifier('n\'efface pas le journal des synchronisations',
             refus('delete from public.store_synchronisations;')[:25], 'ERROR:  permission denied')
    for f in ('ai_synthese()', 'ai_store()', 'agreger_activite_app(current_date, current_date)',
              "regler_alerte_ai('baisse_actifs', '{}'::jsonb, 'motif assez long')"):
        verifier('n\'appelle pas %s' % f.split('(')[0], refus('select public.%s;' % f)[:25], 'ERROR:  permission denied')
    r = json.loads([l for l in comme("select public.importer_metriques_store('google_play', "
                                     "'[{\"jour\":\"2026-11-01\",\"metrique\":\"Essai\",\"valeur\":\"1\",\"empreinte\":\"e\"}]'::jsonb, "
                                     "'{}'::jsonb);").splitlines() if l.startswith('{')][-1])
    verifier('appelle importer_metriques_store : une ligne prise', (r['lignes'], r['ignorees']), (1, 0))
    db.sql("delete from public.store_metriques_jour where metrique = 'Essai';")
    verifier('controle-securite.sql (section 14) : rôle présent, connexion fermée', securite(db), ('INFO', 'connexion fermée'))
    db.sql('grant select on public.clients to %s; grant execute on function public.ai_store(jsonb) to %s;' % (ROLE, ROLE))
    verifier('… un droit de trop : ALERTE', securite(db)[0], 'ALERTE')
    db.fichier(M.chemin(NOUVEAU))
    verifier('… relancer le fichier le reprend (table et fonction)', securite(db), ('INFO', 'connexion fermée'))
    db.sql("alter role %s with login password 'essai-seulement';" % ROLE)
    verifier('… connexion ouverte : OK', securite(db), ('OK', 'connexion ouverte'))
    verifier('ouvert par le propriétaire : il se connecte', db._psql(ROLE, S.BASE, 'select current_user;'), ROLE)
    verifier('relancer le fichier ne referme pas la connexion',
             ligne_controle(db.fichier(M.chemin(NOUVEAU))), 't|t|t|0|0|0')

    # -------------------------------------------------------------------------
    print('\nC. Le script : lire les rapports, les remettre à la base')
    adresse = 'postgresql://%s@/%s?host=%s' % (ROLE, S.BASE, db.socket)
    env = {'PATH': os.environ.get('PATH', ''), 'PSQL': str(S.PSQL), 'STORES_DB_URL': adresse}
    aujourd_hui = dt.date.fromisoformat(A.jour_sd(db))
    mois = aujourd_hui.strftime('%Y%m')
    jours = [(aujourd_hui - dt.timedelta(days=n)).isoformat() for n in (6, 5, 4)]
    dossier = os.path.join(travail, 'rapports')
    os.makedirs(dossier)
    entete = ['Date', 'Package Name'] + COLONNES
    rapport(dossier, 'installs_%s_%s_overview.csv' % (PAQUET, mois), entete, totaux(jours))
    rapport(dossier, 'installs_%s_%s_country.csv' % (PAQUET, mois), ['Date', 'Package Name', 'Country'] + COLONNES[:2],
            [[jours[0], PAQUET, 'US', 4, 5], [jours[0], PAQUET, 'HT', 2, 3]])
    rapport(dossier, 'installs_com.autre.app_%s_overview.csv' % mois, entete, totaux(jours))
    with open(os.path.join(dossier, 'LISEZ-MOI.txt'), 'w') as f:
        f.write('ignoré')

    lus, lignes, ecartees = G.lire_dossier(dossier, PAQUET, set())
    verifier('seul le rapport des totaux de notre paquet est lu', lus, ['installs_%s_%s_overview.csv' % (PAQUET, mois)])
    verifier('une ligne par jour et par colonne, UTF-16 lu', (len(lignes), ecartees), (3 * len(COLONNES), 0))
    verifier('les noms de colonnes de Google gardés tels quels (rien de deviné)',
             sorted({l['metrique'] for l in lignes}), sorted(COLONNES))
    verifier('rapport « installs_overview », sans dimension', ({l['rapport'] for l in lignes}, {l['dimension'] for l in lignes}),
             ({'installs_overview'}, {''}))
    verifier('une empreinte SHA-256 par ligne, toutes différentes',
             len({l['empreinte'] for l in lignes}) == len(lignes) and all(re.fullmatch('[0-9a-f]{64}', l['empreinte'])
                                                                          for l in lignes), True)

    n0 = un(db, 'select count(*) from public.store_synchronisations;')
    code, sortie = lancer(['--dossier', dossier, '--paquet', PAQUET, '--essai'], {'PATH': env['PATH']})
    verifier('essai à blanc : lu, rien écrit, sans adresse de base',
             (code, un(db, 'select count(*) from public.store_synchronisations;')), (0, n0))
    code, sortie = lancer(['--dossier', dossier, '--paquet', PAQUET], env)
    verifier('import : code 0', code, 0)
    verifier('… %d lignes en base, une synchronisation réussie de plus' % len(lignes),
             (un(db, 'select count(*) from public.store_metriques_jour;'),
              un(db, "select statut || ':' || lignes from public.store_synchronisations order by id desc limit 1;"),
              un(db, 'select count(*) from public.store_synchronisations;')),
             (str(len(lignes)), 'reussie:%d' % len(lignes), str(int(n0) + 1)))
    verifier('aucune adresse ni mot de passe dans ce que le script affiche',
             any(x in sortie for x in (db.socket, 'postgresql://', 'essai-seulement')), False)
    verifier('valeur exacte : Daily Device Installs du premier jour',
             un(db, "select valeur from public.store_metriques_jour where jour = '%s' and metrique = 'Daily Device Installs';"
                % jours[0]), '12')
    db.sql("insert into public.app_proprietaires (user_id, motif) values ('%s', 'Titulaire App Intelligence');" % ADMIN)
    st = lire(db, 'ai_store', {'plateforme': 'android'})['sources']['google_play']
    verifier('l\'onglet Stores : Google Play suivi, dernier jour couvert', (st['suivi'], st['dernier_jour_couvert']),
             (True, jours[-1]))
    verifier('… avec les noms natifs des colonnes', sorted({m['metrique'] for m in st['metriques']}), sorted(COLONNES))

    instant = "select md5(string_agg(jour || metrique || valeur || importe_le, ',' order by jour, metrique)) from public.store_metriques_jour;"
    avant = un(db, instant)
    lancer(['--dossier', dossier, '--paquet', PAQUET], env)
    verifier('rejoué tel quel : aucune ligne réécrite', un(db, instant), avant)
    corrige = totaux(jours)
    corrige[1][4] = 99                                     # Google corrige un jour (Daily Device Installs)
    rapport(dossier, 'installs_%s_%s_overview.csv' % (PAQUET, mois), entete, corrige)
    lancer(['--dossier', dossier, '--paquet', PAQUET], env)
    verifier('un jour corrigé par Google : sa seule ligne mise à jour',
             un(db, "select count(*) from public.store_metriques_jour where importe_le > (select min(importe_le) "
                    "from public.store_metriques_jour) + interval '1 millisecond';"), '1')
    verifier('… à la nouvelle valeur',
             un(db, "select valeur from public.store_metriques_jour where jour = '%s' and metrique = 'Daily Device Installs';"
                % jours[1]), '99')

    lancer(['--dossier', dossier, '--paquet', PAQUET, '--dimensions', 'country'], env)
    verifier('avec --dimensions country : le pays devient la dimension « Country=… »',
             un(db, "select string_agg(dimension, ',' order by dimension) from public.store_metriques_jour "
                    "where dimension <> '' and metrique = 'Current Device Installs';"), 'Country=HT,Country=US')

    futur = os.path.join(travail, 'futur')
    os.makedirs(futur)
    rapport(futur, 'installs_%s_%s_overview.csv' % (PAQUET, mois), entete,
            totaux([jours[0], (aujourd_hui + dt.timedelta(days=2)).isoformat()]))
    lancer(['--dossier', futur, '--paquet', PAQUET], env)
    verifier('un jour futur : ignoré par la base, synchronisation « partielle »',
             un(db, 'select statut from public.store_synchronisations order by id desc limit 1;'), 'partielle')

    nb = un(db, 'select count(*) from public.store_metriques_jour;')
    code, sortie = lancer(['--dossier', dossier, '--paquet', PAQUET],
                          dict(env, STORES_DB_URL='postgresql://postgres@/%s?host=%s' % (S.BASE, db.socket)))
    verifier('adresse du compte postgres refusée : rien n\'est tenté (code 2)', (code, 'MAUVAIS_ROLE' in sortie), (2, True))
    verifier('… rien écrit', un(db, 'select count(*) from public.store_metriques_jour;'), nb)
    code, sortie = lancer(['--dossier', dossier, '--paquet', PAQUET], dict(env, STORES_DB_URL=''))
    verifier('sans STORES_DB_URL : code 2', code, 2)

    vide = os.path.join(travail, 'vide')
    os.makedirs(vide)
    code, sortie = lancer(['--dossier', vide, '--paquet', PAQUET], env)
    verifier('aucun rapport : code 1, échec noté « AUCUN_RAPPORT »',
             (code, un(db, "select statut || ':' || code_erreur from public.store_synchronisations order by id desc limit 1;")),
             (1, 'echec:AUCUN_RAPPORT'))
    bizarre = os.path.join(travail, 'bizarre')
    os.makedirs(bizarre)
    rapport(bizarre, 'installs_%s_%s_overview.csv' % (PAQUET, mois), ['Jour', 'Paquet', 'Installs'],
            [[jours[0], PAQUET, 3]])
    code, sortie = lancer(['--dossier', bizarre, '--paquet', PAQUET], env)
    verifier('format inconnu : on s\'arrête (code 1, « FORMAT_INCONNU »), rien importé',
             (code, un(db, "select code_erreur from public.store_synchronisations order by id desc limit 1;"),
              un(db, 'select count(*) from public.store_metriques_jour;')), (1, 'FORMAT_INCONNU', nb))
    rapport(bizarre, 'installs_%s_%s_overview.csv' % (PAQUET, mois), entete + ['Note'],
            [r + ['texte'] for r in totaux(jours[:1])])
    code, sortie = lancer(['--dossier', bizarre, '--paquet', PAQUET], env)
    verifier('une colonne de texte dans les totaux : « FORMAT_INCONNU »', (code, 'FORMAT_INCONNU' in sortie), (1, True))
    code, sortie = lancer(['--echec', 'TELECHARGEMENT'], env)
    verifier('--echec : l\'échec du téléchargement noté dans le journal',
             (code, un(db, "select statut || ':' || code_erreur from public.store_synchronisations order by id desc limit 1;")),
             (1, 'echec:TELECHARGEMENT'))
    code, sortie = lancer(['--echec', 'pas un code'], env)
    verifier('--echec refuse un texte qui n\'est pas un code', code, 2)

    # La base refuse la connexion : le script dit pourquoi, sans rien montrer de l'adresse
    db.sql('alter role %s nologin;' % ROLE)
    code, sortie = lancer(['--echec', 'TELECHARGEMENT'], env)
    verifier('connexion du rôle fermée : la cause est dite (« BASE_CONNEXION_FERMEE »)',
             (code, 'BASE_CONNEXION_FERMEE' in sortie, 'not permitted to log in' in sortie), (1, True, True))
    verifier('… sans le chemin du serveur ni l\'adresse', any(x in sortie for x in (db.socket, 'postgresql://')), False)
    db.sql("alter role %s with login password 'essai-seulement';" % ROLE)
    env_pooler = {'PGHOST': 'aws-1-us-east-2.pooler.supabase.com', 'PGPASSWORD': 'f' * 64,
                  'PGUSER': ROLE + '.abcdefghijklmnopqrst'}
    debut_ligne = 'psql: error: connection to server at "aws-1-us-east-2.pooler.supabase.com" (3.14.15.92), port 5432 failed: '
    for message, attendu in (
            (debut_ligne + 'FATAL:  Tenant or user not found', 'BASE_UTILISATEUR_INCONNU'),
            (debut_ligne + 'FATAL:  (ENOTFOUND) tenant/user %s.abcdefghijklmnopqrst not found' % ROLE,
             'BASE_UTILISATEUR_INCONNU'),
            (debut_ligne + 'FATAL:  password authentication failed for user "%s.abcdefghijklmnopqrst"' % ROLE, 'BASE_REFUSE'),
            (debut_ligne.replace('3.14.15.92', '2600:1f18::1') + 'FATAL:  role "%s" is not permitted to log in' % ROLE,
             'BASE_CONNEXION_FERMEE'),
            (debut_ligne + 'FATAL:  too many connections for role "%s"' % ROLE, 'BASE_TROP_DE_CONNEXIONS'),
            ('psql: error: could not translate host name "aws-1-us-east-2.pooler.supabase.com" to address: '
             'Name or service not known', 'BASE_HOTE_INCONNU'),
            ('psql:<stdin>:1: ERROR:  permission denied for function importer_metriques_store', 'BASE_DROIT'),
            ('psql:<stdin>:1: ERROR:  INVALID_INPUT\nDETAIL:  lignes', 'BASE_ERREUR'),
            (debut_ligne + 'timeout expired', 'BASE_INJOIGNABLE')):
        obtenu, phrase = G.classer_erreur_base(message, env_pooler)
        verifier('réponse du pooler : %s, rien de l\'adresse dans la phrase' % attendu,
                 (obtenu, any(x in phrase for x in ('abcdefghij', 'f' * 16, 'aws-1-us-east-2', '3.14.15', '2600:'))),
                 (attendu, False))
    verifier('… une erreur de la fonction garde son code',
             'Code : INVALID_INPUT' in G.classer_erreur_base('psql:<stdin>:1: ERROR:  INVALID_INPUT', env_pooler)[1], True)
    verifier('le journal garde chaque passage (immuable)',
             db.erreur('sql', 'delete from public.store_synchronisations;'), 'RECORD_LOCKED')

    # -------------------------------------------------------------------------
    print('\nD. Le téléchargement (doublure de Cloud Storage)')
    verifier('« derniers » le 05/01/2026 : décembre et janvier',
             sorted(G.mois_voulus('derniers', dt.date(2026, 1, 5))), ['202512', '202601'])
    verifier('« tous » : aucun filtre', G.mois_voulus('tous', dt.date(2026, 1, 5)), None)
    objets = {
        'stats/installs/installs_%s_202511_overview.csv' % PAQUET: b'vieux',
        'stats/installs/installs_%s_202512_overview.csv' % PAQUET: b'dec',
        'stats/installs/installs_%s_202601_overview.csv' % PAQUET: b'jan',
        'stats/installs/installs_%s_202601_country.csv' % PAQUET: b'pays',
        'stats/installs/installs_%s_202601_overview.csv' % 'com.autre.app': b'autre',
    }
    faux = FauxStockage(objets)
    sortie_dl = os.path.join(travail, 'dl')
    os.makedirs(sortie_dl)
    recus = G.telecharger(faux, 'pubsite_prod_rev_0123456789', PAQUET, {'202512', '202601'}, sortie_dl)
    verifier('liste paginée, puis les mois voulus seulement (dimensions comprises)', recus,
             ['installs_%s_202512_overview.csv' % PAQUET, 'installs_%s_202601_country.csv' % PAQUET,
              'installs_%s_202601_overview.csv' % PAQUET])
    verifier('le préfixe demandé : stats/installs/installs_<paquet>_',
             faux.appels[0][1]['prefix'], 'stats/installs/installs_%s_' % PAQUET)
    verifier('aucune requête hors storage.googleapis.com',
             {a[0].split('/')[2] for a in faux.appels}, {'storage.googleapis.com'})
    verifier('fichiers écrits tels que reçus', open(os.path.join(sortie_dl, recus[0]), 'rb').read(), b'dec')
    for code_http, attendu in ((401, 'AUTH_GOOGLE'), (403, 'ACCES_REFUSE'), (404, 'BUCKET_INCONNU'), (500, 'TELECHARGEMENT')):
        try:
            G.telecharger(FauxStockage(objets, code=code_http), 'pubsite_prod_rev_1', PAQUET, None, sortie_dl)
            obtenu = 'aucune'
        except G.Echec as e:
            obtenu = e.code
        verifier('réponse %d de Google : %s' % (code_http, attendu), obtenu, attendu)
    try:
        G.session_google('{"type": "authorized_user"}')
        obtenu = 'aucune'
    except G.Echec as e:
        obtenu = e.code
    verifier('une clé qui n\'est pas celle d\'un compte de service est refusée',
             obtenu in ('CLE_GOOGLE_ILLISIBLE', 'DEPENDANCE_ABSENTE'), True)
    code, sortie = lancer(['--bucket', 'pas-un-bucket', '--paquet', PAQUET], env)
    verifier('un nom de bucket qui n\'est pas celui de la Play Console : « BUCKET_INVALIDE »',
             (code, 'BUCKET_INVALIDE' in sortie), (1, True))

    # -------------------------------------------------------------------------
    print('\nE. Le workflow .github/workflows/stores.yml')
    wf = open(os.path.join(RACINE, '.github', 'workflows', 'stores.yml'), encoding='utf-8').read()
    verifier('la tâche du jour ne part que si SYNCHRO_STORES vaut « oui »',
             "if: github.event_name == 'workflow_dispatch' || vars.SYNCHRO_STORES == 'oui'" in wf, True)
    verifier('secrets de l\'environnement production', 'environment: production' in wf, True)
    verifier('jamais l\'adresse des sauvegardes (SUPABASE_DB_URL)', 'secrets.SUPABASE_DB_URL' in wf, False)
    verifier('droits du jeton GitHub : lecture seule', 'permissions:\n  contents: read' in wf, True)
    verifier('actions épinglées à leur empreinte',
             all(re.search(r'@[0-9a-f]{40}', l) for l in wf.splitlines() if 'uses:' in l), True)
    verifier('adresse vérifiée sans être affichée (verifier-adresse.sh)', 'verifier-adresse.sh STORES_DB_URL' in wf, True)
    verifier('aucune expression GitHub dans les commandes (injection)',
             any('${{' in l for l in re.findall(r'run: \|\n((?:          .*\n)+)', wf)), False)

    # -------------------------------------------------------------------------
    print('\nF. Une sauvegarde de la production se restaure dans une base qui n\'a jamais vu le rôle')
    # Un rôle vaut pour tout le serveur : pg_dump ne le garde pas, mais garde son droit
    # (« grant execute … to goship_import_stores »). restaurer.sh le recrée sans connexion.
    binaires = os.path.dirname(str(S.PSQL))
    dump = os.path.join(travail, 'public.dump')
    subprocess.run([os.path.join(binaires, 'pg_dump'), '-U', db.su, '-h', db.socket, '-d', S.BASE, '-Fc', '-n', 'public',
                    '-f', dump], check=True, capture_output=True)
    texte = subprocess.run([os.path.join(binaires, 'pg_restore'), '-f', '-', dump], capture_output=True, text=True).stdout
    verifier('la sauvegarde porte le droit du rôle', 'TO goship_import_stores;' in texte, True)
    db._psql(db.su, 'postgres', 'drop database %s with (force);' % S.BASE)
    db._psql(db.su, 'postgres', 'drop role %s;' % ROLE)
    script = open(os.path.join(RACINE, 'outils', 'production', 'restaurer.sh'), encoding='utf-8').read()
    roles_sql = [b for b in re.findall(r"<<'SQL'\n(.*?)\nSQL\n", script, re.S) if ROLE in b]
    verifier('restaurer.sh recrée le rôle avant le schéma public', len(roles_sql), 1)

    def restaurer(base, avec_role):
        db._psql(db.su, 'postgres', 'drop database if exists %s with (force);' % base)
        db._psql(db.su, 'postgres', 'create database %s;' % base)
        if avec_role:
            db._psql(db.su, base, roles_sql[0])
        r = subprocess.run([os.path.join(binaires, 'pg_restore'), '--no-owner', '-U', db.su, '-h', db.socket,
                            '-d', base, dump], capture_output=True, text=True)
        return 'role "%s" does not exist' % ROLE in r.stderr

    verifier('sans lui, la restauration s\'arrêterait sur « role does not exist »', restaurer('goship_reprise_a', False), True)
    verifier('avec restaurer.sh : plus d\'erreur de rôle', restaurer('goship_reprise_b', True), False)
    verifier('… rôle recréé sans connexion, son seul droit reposé',
             db._psql(db.su, 'goship_reprise_b', "select r.rolcanlogin, has_function_privilege(r.oid, "
                      "'public.importer_metriques_store(text, jsonb, jsonb)', 'execute') from pg_roles r "
                      "where r.rolname = '%s';" % ROLE), 'f|t')
    for base in ('goship_reprise_a', 'goship_reprise_b'):
        db._psql(db.su, 'postgres', 'drop database %s with (force);' % base)
    db._psql(db.su, 'postgres', 'drop role %s;' % ROLE)

    shutil.rmtree(travail, ignore_errors=True)
    print()
    print('%d vérifications, %d réussies.' % (len(S.RESULTATS), sum(S.RESULTATS)))
    sys.exit(0 if all(S.RESULTATS) else 1)


if __name__ == '__main__':
    main()
