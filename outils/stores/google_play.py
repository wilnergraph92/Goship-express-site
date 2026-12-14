# -*- coding: utf-8 -*-
"""App Intelligence, Phase D : les rapports d'installations de Google Play → la base.

Lancé chaque jour par .github/workflows/stores.yml (décision D6 du propriétaire, 14/12/2026 :
GitHub Actions). Trois temps, sans rien deviner :

  1. TÉLÉCHARGER les rapports mensuels du bucket Cloud Storage de la Play Console
     (gs://pubsite_prod_rev_…/stats/installs/installs_<paquet>_<AAAAMM>[_<dimension>].csv),
     avec un compte de service Google invité dans la Play Console, en LECTURE SEULE
     (portée devstorage.read_only). Aide Google : « Download and export monthly reports »,
     https://support.google.com/googleplay/android-developer/answer/6135870
  2. LIRE chaque fichier (UTF-16, une ligne par jour, colonnes « Date », « Package Name »,
     puis les métriques). Chaque colonne de métrique devient une ligne
     { jour, metrique (nom natif de la colonne), dimension, valeur, rapport, empreinte } :
     aucun nom n'est traduit ni deviné ici. Ce que l'écran appelle « Installations » se
     décide ensuite, d'après les vrais fichiers, dans store_correspondances (CONCEPTION.md §4.7).
  3. REMETTRE le tout à la base par public.importer_metriques_store, en se connectant avec le
     rôle goship_import_stores (outils/supabase-import-stores.sql), qui n'a que ce droit.
     Un échec est aussi remis à la base (statut « echec » et un code) : l'onglet Stores le
     montre, et le workflow devient rouge.

Rien d'autre ne sort : ni les clés, ni l'adresse de la base, ni une ligne brute de rapport
n'est affichée. Les rapports de Google ne contiennent que des nombres agrégés par jour (aucune
donnée personnelle).

Réglages, lus dans l'environnement (jamais en argument : les arguments se voient dans la liste
des processus) :
  STORES_DB_URL      postgresql://goship_import_stores.<ref>:<mot de passe>@…pooler.supabase.com:5432/postgres
  GOOGLE_PLAY_CLE    le fichier JSON de la clé du compte de service (son texte entier)
  PSQL               chemin de psql (« psql » par défaut)

Usage :
  python3 outils/stores/google_play.py --bucket pubsite_prod_rev_… --paquet com.goshipexpress.app [--mois derniers|tous]
  python3 outils/stores/google_play.py --dossier rapports/ --paquet …   (fichiers déjà téléchargés)
  python3 outils/stores/google_play.py --dossier rapports/ --paquet … --essai   (lit, n'écrit rien)
  python3 outils/stores/google_play.py --echec CODE                      (note un échec dans le journal)

Code de sortie : 0 import fait (ou essai lu), 1 échec (noté dans le journal si la base répond),
2 réglage manquant ou refusé (rien n'est tenté).
"""
import argparse
import csv
import datetime as dt
import hashlib
import io
import json
import os
import re
import subprocess
import sys
import tempfile
from urllib.parse import parse_qs, quote, unquote, urlsplit

ROLE = 'goship_import_stores'
SOURCE = 'google_play'
PORTEE = 'https://www.googleapis.com/auth/devstorage.read_only'
# Au-delà, quelque chose ne va pas (un rapport par pays sur des années ?) : on n'encombre pas la
# base gratuite. Deux mois de totaux font environ 60 jours × 12 colonnes ≈ 720 lignes.
LIGNES_MAX = 50000
DELIMITEUR = '$goship_import$'


class Echec(Exception):
    """Un échec qui a un code (^[A-Z0-9_]{1,60}$), seul texte remis à la base."""

    def __init__(self, code, phrase):
        super().__init__(phrase)
        self.code = code
        self.phrase = phrase


# -----------------------------------------------------------------------------
# 1. Télécharger (Cloud Storage, API JSON, lecture seule)
# -----------------------------------------------------------------------------
def session_google(cle_json):
    """Une session HTTP authentifiée par le compte de service, portée lecture seule."""
    try:
        from google.oauth2 import service_account
        from google.auth.transport.requests import AuthorizedSession
    except ImportError:
        raise Echec('DEPENDANCE_ABSENTE', 'Le paquet google-auth n\'est pas installé (pip install google-auth requests).')
    try:
        info = json.loads(cle_json)
        if info.get('type') != 'service_account':
            raise ValueError
        cred = service_account.Credentials.from_service_account_info(info, scopes=[PORTEE])
    except Exception:
        raise Echec('CLE_GOOGLE_ILLISIBLE', 'GOOGLE_PLAY_CLE n\'est pas la clé JSON d\'un compte de service.')
    return AuthorizedSession(cred)


def _verifier_reponse(r, quoi):
    if r.status_code == 200:
        return
    if r.status_code == 401:
        raise Echec('AUTH_GOOGLE', 'Google refuse la clé du compte de service (%s).' % quoi)
    if r.status_code == 403:
        raise Echec('ACCES_REFUSE', 'Le compte de service n\'a pas accès aux rapports : invitez-le dans la Play '
                                    'Console (« Voir les informations de l\'application », niveau global), '
                                    'puis réessayez plus tard (%s).' % quoi)
    if r.status_code == 404:
        raise Echec('BUCKET_INCONNU', 'Bucket introuvable : vérifiez GOOGLE_PLAY_BUCKET (%s).' % quoi)
    raise Echec('TELECHARGEMENT', 'Réponse %d de Cloud Storage (%s).' % (r.status_code, quoi))


def mois_voulus(mois, aujourd_hui):
    """« derniers » : le mois en cours et le précédent (Google publie avec 3 à 7 jours de retard,
    le mois passé peut encore changer). « tous » : None (tout ce qui existe)."""
    if mois == 'tous':
        return None
    premier = aujourd_hui.replace(day=1)
    avant = (premier - dt.timedelta(days=1)).replace(day=1)
    return {avant.strftime('%Y%m'), premier.strftime('%Y%m')}


def telecharger(session, bucket, paquet, voulus, dossier):
    """Liste stats/installs/installs_<paquet>_… et télécharge les fichiers des mois voulus.
    Rend la liste des noms écrits dans dossier."""
    prefixe = 'stats/installs/installs_%s_' % paquet
    base = 'https://storage.googleapis.com/storage/v1/b/%s/o' % quote(bucket, safe='')
    noms, jeton = [], None
    while True:
        params = {'prefix': prefixe, 'fields': 'items(name),nextPageToken'}
        if jeton:
            params['pageToken'] = jeton
        r = session.get(base, params=params, timeout=60)
        _verifier_reponse(r, 'liste des rapports')
        corps = r.json()
        noms += [o['name'] for o in corps.get('items', [])]
        jeton = corps.get('nextPageToken')
        if not jeton:
            break
    ecrits = []
    for nom in sorted(noms):
        fichier = nom.rsplit('/', 1)[-1]
        m = MOTIF_FICHIER(paquet).match(fichier)
        if not m or (voulus is not None and m.group(1) not in voulus):
            continue
        r = session.get('%s/%s' % (base, quote(nom, safe='')), params={'alt': 'media'}, timeout=120)
        _verifier_reponse(r, fichier)
        with open(os.path.join(dossier, fichier), 'wb') as f:
            f.write(r.content)
        ecrits.append(fichier)
    return ecrits


# -----------------------------------------------------------------------------
# 2. Lire
# -----------------------------------------------------------------------------
def MOTIF_FICHIER(paquet):
    # installs_<paquet>_<AAAAMM>.csv ou installs_<paquet>_<AAAAMM>_<dimension>.csv
    return re.compile(r'^installs_%s_(\d{6})(?:_([a-z_]+))?\.csv$' % re.escape(paquet))


# Le fichier des totaux n'a pas de dimension ; selon les comptes il porte le suffixe « overview »
TOTAUX = (None, 'overview')
NOMBRE = re.compile(r'^-?\d+(?:\.\d+)?$')
JOUR = re.compile(r'^\d{4}-\d{2}-\d{2}$')


def decoder(octets):
    """Google écrit ces rapports en UTF-16 (avec marque d'ordre) ; on accepte aussi l'UTF-8."""
    if octets[:2] in (b'\xff\xfe', b'\xfe\xff'):
        return octets.decode('utf-16')
    if b'\x00' in octets[:200]:
        return octets.decode('utf-16-le')
    return octets.decode('utf-8-sig')


def lire_fichier(chemin, paquet, dimensions):
    """Rend (lignes, ignorees) d'un rapport, ou None s'il n'est pas à importer.
    Lève Echec('FORMAT_INCONNU', …) si le fichier ne ressemble pas à ce que Google documente :
    on s'arrête plutôt que d'importer de travers."""
    fichier = os.path.basename(chemin)
    m = MOTIF_FICHIER(paquet).match(fichier)
    if not m:
        return None
    suffixe = m.group(2)
    if suffixe not in TOTAUX and suffixe not in dimensions:
        return None
    rapport = 'installs' + ('_' + suffixe if suffixe else '')
    try:
        with open(chemin, 'rb') as f:
            texte = decoder(f.read())
    except (OSError, UnicodeDecodeError):
        raise Echec('FORMAT_INCONNU', '%s : encodage illisible.' % fichier)
    lignes_csv = list(csv.reader(io.StringIO(texte)))
    if not lignes_csv:
        return [], 0
    entete = [c.strip() for c in lignes_csv[0]]
    bas = [c.lower() for c in entete]
    if 'date' not in bas or 'package name' not in bas:
        raise Echec('FORMAT_INCONNU', '%s : colonnes « Date » et « Package Name » attendues.' % fichier)
    i_jour, i_paquet = bas.index('date'), bas.index('package name')
    donnees = [l for l in lignes_csv[1:] if any(c.strip() for c in l)]
    autres = [i for i in range(len(entete)) if i not in (i_jour, i_paquet)]
    # Une colonne est une métrique si toutes ses cases remplies sont des nombres ; sinon c'est la
    # dimension du rapport (« Country », « Device »…). Le fichier des totaux n'en a aucune.
    texte_col = [i for i in autres if any(i < len(l) and l[i].strip() and not NOMBRE.match(l[i].strip())
                                          for l in donnees)]
    if suffixe in TOTAUX and texte_col:
        raise Echec('FORMAT_INCONNU', '%s : colonne non numérique dans le rapport des totaux.' % fichier)
    if suffixe not in TOTAUX and len(texte_col) != 1:
        raise Echec('FORMAT_INCONNU', '%s : une seule colonne de dimension attendue.' % fichier)
    i_dim = texte_col[0] if texte_col else None
    metriques = [i for i in autres if i != i_dim]
    lignes, ignorees = [], 0
    for l in donnees:
        l = l + [''] * (len(entete) - len(l))
        jour, pq = l[i_jour].strip(), l[i_paquet].strip()
        if not JOUR.match(jour) or pq != paquet:
            ignorees += 1
            continue
        dimension = '' if i_dim is None else '%s=%s' % (entete[i_dim], l[i_dim].strip())
        # L'empreinte suit une seule valeur (fichier, jour, dimension, colonne, valeur) :
        # quand Google corrige un chiffre, seule sa ligne change en base.
        for i in metriques:
            v = l[i].strip()
            if not v:
                continue
            lignes.append({
                'jour': jour, 'metrique': entete[i][:120], 'dimension': dimension[:200], 'valeur': v,
                'rapport': rapport,
                'empreinte': hashlib.sha256('\x1f'.join((fichier, jour, dimension, entete[i], v)).encode('utf-8')).hexdigest(),
            })
    return lignes, ignorees


def lire_dossier(dossier, paquet, dimensions):
    lignes, ignorees, lus = [], 0, []
    for nom in sorted(os.listdir(dossier)):
        r = lire_fichier(os.path.join(dossier, nom), paquet, dimensions)
        if r is None:
            continue
        lus.append(nom)
        lignes += r[0]
        ignorees += r[1]
    return lus, lignes, ignorees


# -----------------------------------------------------------------------------
# 3. Remettre à la base (psql, rôle goship_import_stores)
# -----------------------------------------------------------------------------
def environnement_psql(adresse):
    """Les variables PG* de libpq, tirées de l'adresse : elle ne passe jamais en argument.
    Refuse toute adresse dont l'utilisateur n'est pas le rôle d'import : ce script ne doit
    jamais tourner avec le compte postgres (celui des sauvegardes)."""
    try:
        s = urlsplit(adresse.strip())
        utilisateur = unquote(s.username or '')
        options = parse_qs(s.query)
    except Exception:
        raise Echec('ADRESSE_ILLISIBLE', 'STORES_DB_URL illisible.')
    if s.scheme not in ('postgres', 'postgresql'):
        raise Echec('ADRESSE_ILLISIBLE', 'STORES_DB_URL doit commencer par postgresql://.')
    if utilisateur != ROLE and not re.fullmatch(re.escape(ROLE) + r'\.[a-z0-9]+', utilisateur):
        raise Echec('MAUVAIS_ROLE', 'STORES_DB_URL doit se connecter avec le rôle %s '
                                    '(Session pooler : %s.<ref>), jamais avec postgres.' % (ROLE, ROLE))
    env = dict(os.environ)
    for cle in list(env):
        if cle.startswith('PG'):
            del env[cle]
    hote = options.get('host', [s.hostname or ''])[0]
    env.update({'PGHOST': hote, 'PGUSER': utilisateur,
                'PGDATABASE': unquote(s.path.lstrip('/')) or 'postgres',
                'PGAPPNAME': 'goship-import-stores', 'PGCONNECT_TIMEOUT': '20'})
    if s.port:
        env['PGPORT'] = str(s.port)
    if s.password:
        env['PGPASSWORD'] = unquote(s.password)
    if options.get('sslmode'):
        env['PGSSLMODE'] = options['sslmode'][0]
    elif hote.endswith('.supabase.com'):
        env['PGSSLMODE'] = 'require'
    return env


def remettre(adresse, lignes, synchro):
    """Appelle importer_metriques_store ; rend sa réponse ({synchronisation, lignes, ignorees})."""
    env = environnement_psql(adresse)
    lj, sj = json.dumps(lignes, ensure_ascii=False), json.dumps(synchro)
    if DELIMITEUR in lj or DELIMITEUR in sj:
        raise Echec('FORMAT_INCONNU', 'Texte inattendu dans un rapport.')
    requete = "select public.importer_metriques_store('%s', %s%s%s::jsonb, %s%s%s::jsonb);\n" % (
        SOURCE, DELIMITEUR, lj, DELIMITEUR, DELIMITEUR, sj, DELIMITEUR)
    r = subprocess.run([os.environ.get('PSQL', 'psql'), '-X', '-q', '-t', '-A', '-v', 'ON_ERROR_STOP=1'],
                       input=requete, env=env, capture_output=True, text=True, timeout=120)
    if r.returncode:
        code, phrase = classer_erreur_base(r.stderr, env)
        raise Echec(code, phrase)
    return json.loads(r.stdout.strip().splitlines()[-1])


# Ce que psql (ou le pooler de Supabase) répond, et ce qu'il faut regarder. L'ordre compte :
# un refus de connexion se lit avant une erreur SQL, un droit refusé avant l'erreur SQL générale.
CAUSES_BASE = (
    # Supavisor l'écrit de deux façons : « Tenant or user not found » et, plus récent,
    # « (ENOTFOUND) tenant/user <utilisateur> not found » (vu en production le 14/12/2026).
    ('BASE_UTILISATEUR_INCONNU', ('tenant or user not found', 'tenant/user'),
     'Le pooler de Supabase ne reconnaît ni cet utilisateur ni ce projet : l\'utilisateur s\'écrit '
     '%s.<ref du projet> (20 signes) et l\'hôte se copie depuis Connect > Session pooler '
     '(PRODUCTION.md, D3).' % ROLE),
    ('BASE_CONNEXION_FERMEE', ('not permitted to log in',),
     'La connexion du rôle %s est fermée : refaire D2 (alter role … with login password …).' % ROLE),
    ('BASE_REFUSE', ('password authentication failed', 'authentication failed', 'authentification par mot de passe'),
     'La base refuse le mot de passe du rôle %s : celui de STORES_DB_URL n\'est pas celui de D2.' % ROLE),
    ('BASE_TROP_DE_CONNEXIONS', ('too many connections', 'max client connections', 'remaining connection slots'),
     'Trop de connexions ouvertes (le rôle %s en a deux au plus) : réessayer plus tard.' % ROLE),
    ('BASE_HOTE_INCONNU', ('could not translate host name', 'name or service not known', 'nodename nor servname'),
     'Le nom du serveur de STORES_DB_URL est introuvable : reprendre l\'adresse du Session pooler (D3).'),
    ('BASE_DROIT', ('permission denied',),
     'Le rôle %s n\'a pas le droit d\'importer (outils/supabase-import-stores.sql passé ?).' % ROLE),
    ('BASE_ERREUR', ('error:  ', 'erreur :  '),
     'La base a refusé l\'import (erreur de la fonction importer_metriques_store).'),
)


def masquer(texte, env):
    """Le texte d'une erreur de psql sans rien de l'adresse : hôte, utilisateur, mot de passe, référence
    du projet, adresses IP et noms de serveurs. Les journaux d'un dépôt public se lisent par tous."""
    utilisateur = env.get('PGUSER', '')
    secrets = [env.get('PGPASSWORD', ''), env.get('PGHOST', ''), utilisateur]
    if '.' in utilisateur:
        secrets.append(utilisateur.split('.', 1)[1])
    for s in sorted({x for x in secrets if len(x) >= 3}, key=len, reverse=True):
        texte = texte.replace(s, '<masqué>')
    texte = re.sub(r'\b\d{1,3}(\.\d{1,3}){3}\b', '<ip>', texte)
    texte = re.sub(r'\(([0-9a-fA-F]{0,4}:){2,}[0-9a-fA-F:]*\)', '(<ip>)', texte)
    texte = re.sub(r'[A-Za-z0-9._-]+\.(supabase\.(com|co)|amazonaws\.com|internal)\b', '<serveur>', texte)
    return texte


def classer_erreur_base(stderr, env):
    """(code, phrase) d'un échec de psql. La phrase reprend la ligne d'erreur, masquée : c'est elle
    qui dit la cause quand aucun code ne la reconnaît. Seul le code va dans la base."""
    lignes = [l.strip() for l in (stderr or '').splitlines() if l.strip()]
    utiles = [l for l in lignes if re.search(r'fatal|error|erreur|failed|could not|timeout', l, re.I)] or lignes
    extrait = masquer(utiles[0] if utiles else '', env)[:240]
    bas = (stderr or '').lower()
    code, phrase = 'BASE_INJOIGNABLE', 'Appel à la base impossible (réseau, délai ou serveur).'
    for c, motifs, p in CAUSES_BASE:
        if any(m in bas for m in motifs):
            code, phrase = c, p
            break
    if code == 'BASE_ERREUR':
        # Les erreurs de la fonction ont la forme « ERROR:  CODE » : le code suffit.
        m = re.search(r'(?i:error|erreur) ?:  ([A-Z][A-Z0-9_]{2,59})\s*$', stderr or '', re.M)
        if m:
            phrase += ' Code : %s.' % m.group(1)
    if extrait:
        phrase += ' Message (adresse masquée) : « %s »' % extrait
    return code, phrase


def noter_echec(adresse, code, debut):
    """Best effort : l'échec dans le journal de la base (onglet Stores). Ne lève jamais."""
    if not adresse:
        return
    try:
        remettre(adresse, [], {'demarree_le': debut, 'code_erreur': code,
                               'prochain_essai_le': prochain_essai()})
        print('Échec noté dans le journal de la base : %s' % code)
    except Echec as e:
        print('Échec non noté dans la base (%s) : %s' % (e.code, e.phrase))


def prochain_essai():
    return (dt.datetime.now(dt.timezone.utc) + dt.timedelta(days=1)).isoformat(timespec='seconds')


# -----------------------------------------------------------------------------
def main(argv=None):
    p = argparse.ArgumentParser(description='Rapports d\'installations de Google Play → App Intelligence.')
    p.add_argument('--paquet', default='com.goshipexpress.app')
    p.add_argument('--bucket', help='pubsite_prod_rev_… (Play Console > Télécharger des rapports)')
    p.add_argument('--dossier', help='lire des fichiers déjà téléchargés au lieu de Cloud Storage')
    p.add_argument('--mois', choices=('derniers', 'tous'), default='derniers')
    p.add_argument('--dimensions', default='', help='rapports par dimension à importer aussi (ex. country)')
    p.add_argument('--essai', action='store_true', help='lire et résumer, ne rien écrire')
    p.add_argument('--echec', metavar='CODE', help='noter seulement cet échec dans le journal')
    a = p.parse_args(argv)

    debut = dt.datetime.now(dt.timezone.utc).isoformat(timespec='seconds')
    adresse = os.environ.get('STORES_DB_URL', '')
    if not re.fullmatch(r'[a-z][a-z0-9_]*(\.[a-z0-9_]+)+', a.paquet):
        print('Nom de paquet invalide.', file=sys.stderr)
        return 2
    if not a.essai and not adresse:
        print('STORES_DB_URL absente : rien n\'est tenté.', file=sys.stderr)
        return 2
    if not a.essai:
        try:
            environnement_psql(adresse)
        except Echec as e:
            print('%s : %s' % (e.code, e.phrase), file=sys.stderr)
            return 2

    if a.echec:
        if not re.fullmatch(r'[A-Z0-9_]{1,60}', a.echec):
            print('Code d\'échec invalide.', file=sys.stderr)
            return 2
        noter_echec(adresse, a.echec, debut)
        return 1

    dimensions = {d for d in a.dimensions.split(',') if d}
    try:
        if a.dossier:
            dossier = a.dossier
        else:
            if not a.bucket or not re.fullmatch(r'pubsite_prod(_rev)?_[0-9]+', a.bucket):
                raise Echec('BUCKET_INVALIDE', 'GOOGLE_PLAY_BUCKET doit ressembler à pubsite_prod_rev_0123456789.')
            dossier = tempfile.mkdtemp(prefix='goship-google-play-')
            session = session_google(os.environ.get('GOOGLE_PLAY_CLE', ''))
            recus = telecharger(session, a.bucket, a.paquet,
                                mois_voulus(a.mois, dt.datetime.now(dt.timezone.utc).date()), dossier)
            print('Rapports téléchargés : %d' % len(recus))
        lus, lignes, ignorees = lire_dossier(dossier, a.paquet, dimensions)
        if not lus:
            raise Echec('AUCUN_RAPPORT', 'Aucun rapport d\'installations pour %s sur ces mois. Google publie '
                                         'avec quelques jours de retard ; une application toute neuve n\'en a '
                                         'pas encore.' % a.paquet)
        if len(lignes) > LIGNES_MAX:
            raise Echec('TROP_DE_LIGNES', '%d lignes : au-delà de %d, rien n\'est importé.' % (len(lignes), LIGNES_MAX))
        jours = sorted({l['jour'] for l in lignes})
        print('Rapports lus : %d (%s)' % (len(lus), ', '.join(sorted({re.sub(r'^installs_.*?_\d{6}', 'installs', n)
                                                                       for n in lus}))))
        print('Lignes : %d, du %s au %s ; lignes de rapport écartées : %d'
              % (len(lignes), jours[0] if jours else '—', jours[-1] if jours else '—', ignorees))
        print('Métriques (noms natifs) : %s' % ', '.join(sorted({l['metrique'] for l in lignes})))
        if a.essai:
            return 0
        r = remettre(adresse, lignes, {'demarree_le': debut, 'prochain_essai_le': prochain_essai()})
        print('Base : synchronisation n° %s, %s lignes prises, %s ignorées'
              % (r.get('synchronisation'), r.get('lignes'), r.get('ignorees')))
        return 0
    except Echec as e:
        print('ÉCHEC %s : %s' % (e.code, e.phrase), file=sys.stderr)
        if not a.essai:
            noter_echec(adresse, e.code, debut)
        return 1


if __name__ == '__main__':
    sys.exit(main())
