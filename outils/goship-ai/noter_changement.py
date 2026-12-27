# -*- coding: utf-8 -*-
"""Remet le lot du moteur de synchronisation à UNE base : public.connaissances_noter_changement
(outils/goship-ai/sql/goship-ai-synchro.sql), connecté avec le rôle technique
goship_connaissances_synchro, qui n'a que ce droit. GoShip AI, Phase 6, incrément 3.

    CONNAISSANCES_DB_URL=postgresql://goship_connaissances_synchro…  ENVIRONNEMENT_CIBLE=essai \\
        python3 outils/goship-ai/noter_changement.py LOT.json

⚠ ÉTEINT PAR DÉFAUT. Rien ne lance ce script tant que le propriétaire ne l'a pas allumé :
  - le workflow .github/workflows/connaissances-envoi.yml ne part que si la variable
    SYNCHRO_CONNAISSANCES vaut « oui » ;
  - le rôle goship_connaissances_synchro naît SANS connexion : l'ouvrir (alter role … login
    password …) est un geste du propriétaire, dans l'environnement qu'il a nommé ;
  - ENVIRONNEMENTS_PERMIS ne contient que « essai » (le projet d'essai E). La préproduction et la
    production n'y entrent que par une pull request, après une autorisation ÉCRITE qui nomme
    l'environnement (plan §10.4 ; « l'autorisation d'une étape ne vaut pas pour les suivantes »).

Ce que fait la base de ce lot : une trace et des propositions OUVERTES ; jamais une version, jamais
VERIFIED, aucune table opérationnelle (voir le fichier SQL). Ce script :
  - refuse toute adresse dont l'utilisateur n'est pas le rôle technique (jamais postgres, celui
    des sauvegardes) et tout environnement hors de la liste ;
  - ne passe jamais l'adresse en argument (variables PG* de libpq) et ne l'écrit jamais : une
    erreur de psql est masquée (hôte, utilisateur, mot de passe, référence du projet, adresses) ;
  - ne lit aucun autre fichier que le lot, n'appelle que psql, ne contacte aucun fournisseur.
Même patron que outils/stores/google_play.py (Phase D d'App Intelligence).

Code de sortie : 0 noté (ou déjà noté), 1 refusé ou en échec, 2 usage.
"""
import json
import os
import re
import subprocess
import sys
from urllib.parse import parse_qs, unquote, urlsplit

ROLE = 'goship_connaissances_synchro'
# L'environnement que le propriétaire a autorisé. Un de plus : une pull request, après sa décision écrite.
ENVIRONNEMENTS_PERMIS = ('essai',)
DELIMITEUR = '$lot_goship_synchro$'
CLES_LOT = {'moteur', 'origine', 'avant', 'apres', 'catalogue', 'changements', 'propositions', 'reference'}


class Echec(Exception):
    def __init__(self, code, phrase):
        Exception.__init__(self, phrase)
        self.code, self.phrase = code, phrase


def environnement_psql(adresse):
    """Les variables PG* de libpq, tirées de l'adresse ; refuse tout autre utilisateur que le rôle."""
    try:
        s = urlsplit((adresse or '').strip())
        utilisateur = unquote(s.username or '')
        options = parse_qs(s.query)
    except Exception:
        raise Echec('ADRESSE_ILLISIBLE', 'CONNAISSANCES_DB_URL illisible.')
    if s.scheme not in ('postgres', 'postgresql'):
        raise Echec('ADRESSE_ILLISIBLE', 'CONNAISSANCES_DB_URL doit commencer par postgresql://.')
    if utilisateur != ROLE and not re.fullmatch(re.escape(ROLE) + r'\.[a-z0-9]+', utilisateur):
        raise Echec('MAUVAIS_ROLE', 'CONNAISSANCES_DB_URL doit se connecter avec le rôle %s '
                                    '(Session pooler : %s.<ref>), jamais avec postgres.' % (ROLE, ROLE))
    env = {k: v for k, v in os.environ.items() if not k.startswith('PG')}
    hote = options.get('host', [s.hostname or ''])[0]
    env.update({'PGHOST': hote, 'PGUSER': utilisateur, 'PGDATABASE': unquote(s.path.lstrip('/')) or 'postgres',
                'PGAPPNAME': 'goship-connaissances-synchro', 'PGCONNECT_TIMEOUT': '20'})
    if s.port:
        env['PGPORT'] = str(s.port)
    if s.password:
        env['PGPASSWORD'] = unquote(s.password)
    if options.get('sslmode'):
        env['PGSSLMODE'] = options['sslmode'][0]
    elif hote.endswith('.supabase.com'):
        env['PGSSLMODE'] = 'require'
    return env


def masquer(texte, env):
    """Le texte d'une erreur sans rien de l'adresse : les journaux d'un dépôt public se lisent par tous."""
    utilisateur = env.get('PGUSER', '')
    secrets = [env.get('PGPASSWORD', ''), env.get('PGHOST', ''), utilisateur]
    if '.' in utilisateur:
        secrets.append(utilisateur.split('.', 1)[1])
    for s in sorted({x for x in secrets if len(x) >= 3}, key=len, reverse=True):
        texte = texte.replace(s, '<masqué>')
    texte = re.sub(r'\b\d{1,3}(\.\d{1,3}){3}\b', '<ip>', texte)
    texte = re.sub(r'\(([0-9a-fA-F]{0,4}:){2,}[0-9a-fA-F:]*\)', '(<ip>)', texte)
    return re.sub(r'[A-Za-z0-9._-]+\.(supabase\.(com|co)|amazonaws\.com|internal)\b', '<serveur>', texte)


CAUSES = (
    ('BASE_CONNEXION_FERMEE', ('not permitted to log in',),
     'La connexion du rôle %s est fermée (il naît ainsi) : seul le propriétaire l\'ouvre.' % ROLE),
    ('BASE_REFUSE', ('password authentication failed', 'authentication failed'),
     'La base refuse le mot de passe du rôle %s.' % ROLE),
    ('BASE_UTILISATEUR_INCONNU', ('tenant or user not found', 'tenant/user', 'does not exist'),
     'Utilisateur ou projet inconnu : le fichier goship-ai-synchro.sql est-il installé, l\'adresse est-elle '
     'celle du Session pooler ?'),
    ('BASE_HOTE_INCONNU', ('could not translate host name', 'name or service not known'),
     'Le nom du serveur de CONNAISSANCES_DB_URL est introuvable.'),
    ('BASE_DROIT', ('permission denied',), 'Le rôle %s n\'a pas le droit de noter un changement.' % ROLE),
    ('BASE_ERREUR', ('error:  ', 'erreur :  '), 'La base a refusé le lot.'),
)


def classer(stderr, env):
    bas = (stderr or '').lower()
    for code, motifs, phrase in CAUSES:
        if any(m in bas for m in motifs):
            if code == 'BASE_ERREUR':
                m = re.search(r'(?i:error|erreur) ?:  ([A-Z][A-Z0-9_]{2,59})\s*$', stderr or '', re.M)
                if m:
                    return m.group(1), phrase
            return code, phrase
    lignes = [l.strip() for l in (stderr or '').splitlines() if l.strip()]
    return 'BASE_INJOIGNABLE', 'Appel à la base impossible : %s' % masquer(lignes[0] if lignes else '?', env)[:200]


def lire_lot(chemin):
    try:
        lot = json.load(open(chemin, encoding='utf-8'))
    except (OSError, ValueError):
        raise Echec('LOT_ILLISIBLE', 'Le lot est introuvable ou n\'est pas du JSON.')
    if not isinstance(lot, dict) or not set(lot) <= CLES_LOT or not {'moteur', 'origine', 'changements'} <= set(lot):
        raise Echec('LOT_ILLISIBLE', 'Ce fichier n\'est pas un lot du moteur (synchro.py detecter --lot).')
    texte = json.dumps(lot, ensure_ascii=False)
    if DELIMITEUR in texte:
        raise Echec('LOT_ILLISIBLE', 'Texte inattendu dans le lot.')
    return texte


def remettre(lot_texte, adresse, environnement):
    if environnement not in ENVIRONNEMENTS_PERMIS:
        raise Echec('ENVIRONNEMENT_REFUSE', 'Environnement « %s » non autorisé (permis : %s). La préproduction et la '
                                            'production demandent une autorisation écrite, puis une pull request.'
                    % (re.sub(r'[^a-z0-9_-]', '?', (environnement or '')[:20]), ', '.join(ENVIRONNEMENTS_PERMIS)))
    env = environnement_psql(adresse)
    requete = 'select public.connaissances_noter_changement(%s%s%s::jsonb);\n' % (DELIMITEUR, lot_texte, DELIMITEUR)
    r = subprocess.run([os.environ.get('PSQL', 'psql'), '-X', '-q', '-t', '-A', '-v', 'ON_ERROR_STOP=1'],
                       input=requete, env=env, capture_output=True, text=True, timeout=120)
    if r.returncode:
        raise Echec(*classer(r.stderr, env))
    return json.loads(r.stdout.strip().splitlines()[-1])


def main(args):
    if len(args) != 1 or args[0].startswith('-'):
        print(__doc__)
        return 2
    try:
        reponse = remettre(lire_lot(args[0]), os.environ.get('CONNAISSANCES_DB_URL', ''),
                           os.environ.get('ENVIRONNEMENT_CIBLE', ''))
    except Echec as e:
        print('::error title=Lot non noté (%s)::%s' % (e.code, e.phrase))
        return 1
    print('Lot noté dans l\'environnement « %s » : changement %s%s, %d proposition(s), %d décision(s) requise(s), '
          '%d hors de cette base. Rien n\'est publié.' % (
              os.environ.get('ENVIRONNEMENT_CIBLE'), reponse.get('changement'),
              ' (déjà noté)' if reponse.get('deja') else '', reponse.get('propositions', 0),
              reponse.get('decisions_requises', 0), len(reponse.get('hors_base') or [])))
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
