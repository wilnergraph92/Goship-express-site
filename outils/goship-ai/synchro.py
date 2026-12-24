# -*- coding: utf-8 -*-
"""Le moteur de synchronisation de GoShip AI — Phase 6, incréments 1 (la DÉTECTION), 2 (le lot des
propositions pour la base) et 3 (la non-régression de la recherche).

Plan : docs/goship-ai/GOSHIP-AI-LIVING-KNOWLEDGE-PLAN.md §9 ; ce qu'il fait et ne fait pas :
docs/goship-ai/GOSHIP-AI-CHANGE-DETECTION.md. Candidat de développement (autorisation du
16/12/2026 : « commencer la Phase 6 », sur la CI et des bases jetables seulement).

Entre deux états du dépôt (deux références Git, ou une référence et l'arbre de travail), il :

  1. relève ce qui a changé dans les sources surveillées (§9.1) : onglets, fenêtres, permissions
     affichées et textes du tableau de bord ; méthodes d'api.js ; fonctions, tables et colonnes du
     SQL de la chaîne ; permissions des rôles ; constantes et copies démo des règles ; fonctions
     Edge ; procédures, décisions et pages légales ; fiches et modules de formation ;
  2. trouve les fiches et les modules touchés, par leurs dépendances déclarées, leur source, leurs
     citations et leur sujet ;
  3. classe l'impact : aucun, technique, procédure, règle métier (toujours avec décision requise),
     suppression (une dépendance obligatoire disparaît) ;
  4. prépare une PROPOSITION par fiche touchée : statut DRAFT, jamais publiable, avec la cause
     (références, fichier, objet) et les passages à relire. Sans fournisseur d'IA, aucune phrase
     n'est rédigée à la place d'une personne.

Ce qu'il ne fait JAMAIS : écrire ailleurs que dans son rapport et son lot (aucune base, aucun fichier
du dépôt ; le lot de --lot est un fichier que seul le banc note, sur une base jetable),
poser VERIFIED, appeler le réseau, lire assets/js/config.js (il contient des clés), tenir un
changement de code pour une décision. Le catalogue PostgreSQL avant / après se relève sur une base
JETABLE (outils/essais-services/essai-goship-ai-synchro.py --catalogue) ; ce module ne fait que
comparer deux relevés. De même pour la recherche : le jeu de questions de référence se rejoue sur
les fiches d'avant et d'après dans deux bases jetables (--recherche du même banc) ; le moteur compare
les deux relevés (questions perdues, gagnées, fuites).

    python3 outils/goship-ai/synchro.py detecter --avant REF [--apres REF] [--catalogue-avant F
            --catalogue-apres F] [--rapport F.json] [--resume F.md] [--annotations]
            [--recherche-avant F --recherche-apres F]
            [--lot F.json --origine pull_request|push|manuel|essai --reference TEXTE]
        --lot écrit le lot de connaissances_noter_changement (goship-ai-synchro.sql) : il ne l'envoie
        à aucune base ; seul le banc le note, sur une base jetable.
    python3 outils/goship-ai/synchro.py carte              la carte des dépendances (JSON)
    python3 outils/goship-ai/synchro.py requete-catalogue  la requête du relevé de catalogue (SQL)

Bibliothèque standard seulement ; le seul programme lancé est git (lecture).
"""
import fnmatch
import hashlib
import importlib.util
import json
import os
import re
import subprocess
import sys

VERSION = '6.3'
RACINE = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.dont_write_bytecode = True

_spec = importlib.util.spec_from_file_location('connaissances', os.path.join(os.path.dirname(os.path.abspath(__file__)),
                                                                             'connaissances.py'))
C = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(C)

ADMIN = 'outils/generateur/pages/admin.html'
TEXTES = 'outils/traductions/tableau.txt'
API = 'assets/js/api.js'
MIGRATIONS = 'outils/migrations.txt'
FICHES = 'docs/goship-ai/connaissances/'
MODULES = 'docs/goship-ai/formation/'

# Les sources surveillées (§9.1), en motifs de chemin. config.js n'est jamais lu.
SURVEILLES = [ADMIN, TEXTES, MIGRATIONS, 'assets/js/*.js', 'outils/*.sql', 'outils/migrations-candidates/*.sql',
              'outils/goship-ai/sql/*.sql',
              'outils/goship-ai/supabase/functions/*', 'outils/goship-ai/supabase/functions/*/*',
              'outils/goship-ai/supabase/config.toml', 'docs/production/*', 'docs/*/*DECISION*',
              'legal-information*.html', 'outils/generateur/pages/legal-information*.html',
              'politique-*.html', 'conditions-*.html', 'outils/generateur/pages/*.guide.html',
              FICHES + '*', FICHES + '*/*', FICHES + '*/*/*', MODULES + '*']
INTERDITS = {'config.js'}

# Les règles métier (§9.3) : leur changement ne publie RIEN sans la décision écrite du propriétaire.
# nom de fonction SQL → sujet. Les recopies (même nom dans un autre fichier) comptent aussi.
REGLES = {
    'tarifs': 'tarifs', 'prix_transport': 'tarifs', 'regler_promotion': 'tarifs', 'arreter_promotion': 'tarifs',
    'promotion_en_vigueur': 'tarifs', 'frais_service_interne': 'tarifs', 'taux_du_jour': 'tarifs',
    'regles_colis': 'regles', 'regles_facture': 'regles', 'regles_facture_ligne': 'regles',
    'statuts_possibles': 'regles', 'executer_operation': 'regles', 'types_evenement': 'regles',
    'permissions_du_role': 'permissions', 'peut': 'permissions', 'exiger_permission': 'permissions',
    'changer_role': 'permissions', 'est_admin': 'permissions',
    'session_double_auth_ok': 'securite', 'regler_double_auth': 'securite',
    'supprimer_mon_compte': 'confidentialite',
}
PREFIXES_REGLES = {'fiscal_': 'fiscal'}
# Les constantes et copies démo d'api.js qui sont des règles
CONSTANTES = {'TARIF_LB_DEFAUT': 'tarifs', 'FRAIS_SERVICE': 'tarifs'}
COPIES = {'PERMISSIONS_DES_ROLES': 'permissions', 'TRANSITIONS': 'regles', 'TYPES_EVENEMENT': 'regles'}
# Les catégories de fiche qu'un sujet de règle touche toujours
SUJETS = {'tarifs': {'tarifs', 'facturation'}, 'permissions': {'permissions'}, 'securite': {'securite'},
          'fiscal': {'fiscal'}, 'legal': {'legal', 'politique'}, 'confidentialite': {'confidentialite'},
          'regles': set()}
REPERES_SUJET = {'tarifs': ('tarif_par_livre', 'tarif_normal', 'frais_service')}
# « atelier » : seule la fiche (ou le module) a changé, relue dans la même pull request
ORDRE = ['aucun', 'atelier', 'technique', 'procedure', 'suppression', 'regle_metier']


# ---------------------------------------------------------------------------------------------
# 1. Lire un état du dépôt
# ---------------------------------------------------------------------------------------------
class Lecteur:
    """Les fichiers d'une référence Git (ref) ou de l'arbre de travail (ref None)."""

    def __init__(self, ref=None, racine=RACINE):
        self.ref, self.racine = ref, racine
        if ref is not None:
            sortie = self._git('ls-tree', '-r', '--name-only', ref)
            if sortie is None:
                raise ValueError('référence Git inconnue : %s' % ref)
            self._liste = sortie.splitlines()
        else:
            self._liste = None

    def _git(self, *args):
        r = subprocess.run(['git', '-C', self.racine] + list(args), capture_output=True, timeout=60)
        return r.stdout.decode('utf-8', 'replace') if r.returncode == 0 else None

    def liste(self):
        if self._liste is None:
            r = subprocess.run(['git', '-C', self.racine, 'ls-files', '--cached', '--others', '--exclude-standard'],
                               capture_output=True, timeout=60)
            self._liste = [l for l in r.stdout.decode('utf-8', 'replace').splitlines()
                           if os.path.isfile(os.path.join(self.racine, l))]
        return self._liste

    def lire(self, chemin):
        if os.path.basename(chemin) in INTERDITS:
            raise PermissionError('le moteur ne lit jamais %s' % chemin)
        if self.ref is not None:
            return self._git('show', '%s:%s' % (self.ref, chemin))
        complet = os.path.join(self.racine, chemin)
        return open(complet, encoding='utf-8', errors='replace').read() if os.path.isfile(complet) else None

    def nom(self):
        return self.ref or 'arbre de travail'


class LecteurMemoire(Lecteur):
    """Un état fait à la main (bancs d'essai) : {chemin: texte}."""

    def __init__(self, fichiers, nom='mémoire'):
        self.fichiers, self._nom, self.ref = dict(fichiers), nom, nom

    def liste(self):
        return sorted(self.fichiers)

    def lire(self, chemin):
        if os.path.basename(chemin) in INTERDITS:
            raise PermissionError('le moteur ne lit jamais %s' % chemin)
        return self.fichiers.get(chemin)

    def nom(self):
        return self._nom


def surveille(chemin):
    return os.path.basename(chemin) not in INTERDITS and any(fnmatch.fnmatchcase(chemin, m) for m in SURVEILLES)


def empreinte(texte):
    return hashlib.sha256(texte.encode('utf-8')).hexdigest()


RE_FONCTION = re.compile(r'create\s+or\s+replace\s+function\s+public\.([a-z_][a-z0-9_]*)\s*\(', re.I)
RE_TABLE = re.compile(r'create\s+table\s+(?:if\s+not\s+exists\s+)?public\.([a-z_][a-z0-9_]*)\s*\(', re.I)
RE_COLONNE_AJOUT = re.compile(r'alter\s+table\s+(?:if\s+exists\s+)?(?:only\s+)?public\.([a-z_][a-z0-9_]*)\s+'
                              r'add\s+column\s+(?:if\s+not\s+exists\s+)?([a-z_][a-z0-9_]*)', re.I)
RE_COLONNE_RETRAIT = re.compile(r'alter\s+table\s+(?:if\s+exists\s+)?(?:only\s+)?public\.([a-z_][a-z0-9_]*)\s+'
                                r'drop\s+column\s+(?:if\s+exists\s+)?([a-z_][a-z0-9_]*)', re.I)
MOTS_NON_COLONNES = {'constraint', 'primary', 'unique', 'check', 'foreign', 'exclude', 'like'}


def _parentheses(texte, debut):
    """L'indice de la parenthèse fermante qui répond à celle de texte[debut]."""
    profondeur = 0
    for i in range(debut, len(texte)):
        if texte[i] == '(':
            profondeur += 1
        elif texte[i] == ')':
            profondeur -= 1
            if profondeur == 0:
                return i
    return len(texte) - 1


def _corps_fonction(texte, debut):
    """Le texte d'une définition de fonction : de « create » à la fin de son corps dollar-quoté."""
    m = re.compile(r'\bas\s+(\$[a-z_]*\$)', re.I).search(texte, debut)
    if not m:
        return texte[debut:debut + 400]
    fin = texte.find(m.group(1), m.end())
    fin = texte.find(';', fin) if fin >= 0 else -1
    return texte[debut:(fin + 1) if fin >= 0 else len(texte)]


def _normaliser(texte):
    """Sans commentaires ni espaces superflus : un commentaire changé n'est pas un changement."""
    texte = re.sub(r'--[^\n]*', '', texte)
    return re.sub(r'\s+', ' ', texte).strip().lower()


def _sql_chaine(lecteur):
    """Les fichiers SQL dans l'ordre d'installation : la chaîne de migrations.txt, puis GoShip AI.
    Les brouillons hors de la chaîne (Centre de communication 40–43…) ne sont PAS lus comme installés."""
    liste = lecteur.lire(MIGRATIONS) or ''
    noms = [l.strip() for l in liste.splitlines() if l.strip() and not l.strip().startswith('#')]
    chemins = ['outils/' + n for n in noms]
    ia = ['noyau', 'connaissances', 'donnees', 'formation', 'client']
    chemins += ['outils/goship-ai/sql/goship-ai-%s.sql' % n for n in ia]
    return [(c, lecteur.lire(c)) for c in chemins if lecteur.lire(c) is not None]


def _bloc_js(texte, nom):
    """Le texte de « var NOM = { … }; » dans api.js (copie démo d'une règle)."""
    m = re.search(r'var\s+%s\s*=\s*[\[{]' % nom, texte)
    if not m:
        return None
    ouvre = m.end() - 1
    fermant = {'{': '}', '[': ']'}[texte[ouvre]]
    profondeur = 0
    for i in range(ouvre, len(texte)):
        if texte[i] == texte[ouvre]:
            profondeur += 1
        elif texte[i] == fermant:
            profondeur -= 1
            if profondeur == 0:
                return texte[ouvre:i + 1]
    return None


def _permissions_des_roles(corps):
    """{rôle: [permissions]} lu dans le corps de permissions_du_role."""
    roles = {}
    for m in re.finditer(r"when\s+'([a-z_]+)'\s+then\s+array\s*\[(.*?)\]", corps, re.S | re.I):
        roles[m.group(1)] = sorted(set(re.findall(r"'([a-z_.:]+)'", m.group(2))))
    return roles


def etat(lecteur):
    """Ce que surveille le moteur, relevé dans un état du dépôt."""
    e = {'nom': lecteur.nom(), 'onglets': set(), 'dialogues': set(), 'permissions_affichees': set(),
         'textes': set(), 'methodes_api': set(), 'fonctions': {}, 'tables': {}, 'colonnes': {},
         'roles': {}, 'constantes': {}, 'copies': {}, 'fichiers': {}}
    for chemin in lecteur.liste():
        if surveille(chemin):
            texte = lecteur.lire(chemin)
            if texte is not None:
                # Un commentaire SQL changé n'est pas un changement de ce que fait la base
                e['fichiers'][chemin] = empreinte(_normaliser(texte) if chemin.endswith('.sql') else texte)
    admin = lecteur.lire(ADMIN) or ''
    e['onglets'] = set(re.findall(r'data-onglet-vue="([^"]+)"', admin))
    e['dialogues'] = set(re.findall(r'data-dialogue="([^"]+)"', admin))
    e['permissions_affichees'] = set(p for v in re.findall(r'data-permission="([^"]+)"', admin)
                                     for p in re.split(r'[\s,|]+', v) if p)
    e['textes'] = set(l.strip() for l in (lecteur.lire(TEXTES) or '').splitlines()
                      if l.strip() and not l.strip().startswith('#'))
    api = lecteur.lire(API) or ''
    e['methodes_api'] = set(re.findall(r'^\s{4,}([a-zA-Z][a-zA-Z0-9]*)\s*:\s*function\b', api, re.M))
    for nom in CONSTANTES:
        m = re.search(r'var\s+%s\s*=\s*([^;]+);' % nom, api)
        if m:
            e['constantes'][nom] = m.group(1).strip()
    for nom in COPIES:
        bloc = _bloc_js(api, nom)
        if bloc is not None:
            e['copies'][nom] = empreinte(re.sub(r'\s+', ' ', bloc))
    for chemin, texte in _sql_chaine(lecteur):
        for m in RE_FONCTION.finditer(texte):
            nom = m.group(1).lower()
            fin_args = _parentheses(texte, m.end() - 1)
            args = re.sub(r'\s+', ' ', texte[m.end():fin_args]).strip()
            corps = _corps_fonction(texte, m.start())
            # La dernière définition gagne, comme dans la base (relancer un fichier la remplace)
            e['fonctions'][nom] = {'args': _normaliser(args),
                                   'empreinte': empreinte(_normaliser(corps)), 'fichier': chemin}
            if nom == 'permissions_du_role':
                e['roles'] = _permissions_des_roles(corps)
        for m in RE_TABLE.finditer(texte):
            table = m.group(1).lower()
            e['tables'][table] = chemin
            fin = _parentheses(texte, m.end() - 1)
            for ligne in texte[m.end():fin].split('\n'):
                mot = re.match(r'\s*([a-z_][a-z0-9_]*)\s+[a-z]', ligne, re.I)
                if mot and mot.group(1).lower() not in MOTS_NON_COLONNES:
                    e['colonnes'][table + '.' + mot.group(1).lower()] = chemin
        for m in RE_COLONNE_AJOUT.finditer(texte):
            e['colonnes'][m.group(1).lower() + '.' + m.group(2).lower()] = chemin
        for m in RE_COLONNE_RETRAIT.finditer(texte):
            e['colonnes'].pop(m.group(1).lower() + '.' + m.group(2).lower(), None)
    return e


# ---------------------------------------------------------------------------------------------
# 2. Comparer deux états
# ---------------------------------------------------------------------------------------------
def sujet_regle(nom):
    if nom in REGLES:
        return REGLES[nom]
    for prefixe, sujet in PREFIXES_REGLES.items():
        if nom.startswith(prefixe):
            return sujet
    return None


def _ch(categorie, genre, reference, nature, fichier=None, detail=None, sujet=None):
    c = {'categorie': categorie, 'genre': genre, 'reference': reference, 'nature': nature}
    if fichier:
        c['fichier'] = fichier
    if detail:
        c['detail'] = detail
    if sujet:
        c['sujet'] = sujet
    return c


def _ensembles(avant, apres, categorie, genre, fichier):
    sortie = []
    for x in sorted(apres - avant):
        sortie.append(_ch(categorie, genre, x, 'ajout', fichier))
    for x in sorted(avant - apres):
        sortie.append(_ch(categorie, genre, x, 'retrait', fichier))
    return sortie


def comparer(a, b):
    """La liste des changements de l'état a à l'état b."""
    ch = []
    ch += _ensembles(a['onglets'], b['onglets'], 'tableau_de_bord', 'onglet', ADMIN)
    ch += _ensembles(a['dialogues'], b['dialogues'], 'tableau_de_bord', 'dialogue', ADMIN)
    ch += _ensembles(a['permissions_affichees'], b['permissions_affichees'], 'tableau_de_bord',
                     'permission_affichee', ADMIN)
    ch += _ensembles(a['textes'], b['textes'], 'tableau_de_bord', 'texte', TEXTES)
    ch += _ensembles(a['methodes_api'], b['methodes_api'], 'api', 'methode', API)
    for nom in sorted(set(a['fonctions']) | set(b['fonctions'])):
        fa, fb = a['fonctions'].get(nom), b['fonctions'].get(nom)
        sujet = sujet_regle(nom)
        categorie = 'regle_metier' if sujet else 'schema'
        if fa and not fb:
            ch.append(_ch(categorie, 'fonction', 'public.' + nom, 'retrait', fa['fichier'], sujet=sujet))
        elif fb and not fa:
            ch.append(_ch(categorie, 'fonction', 'public.' + nom, 'ajout', fb['fichier'], sujet=sujet))
        elif fa['args'] != fb['args']:
            ch.append(_ch(categorie, 'fonction', 'public.' + nom, 'modification', fb['fichier'],
                          'signature : (%s) → (%s)' % (fa['args'], fb['args']), sujet))
        elif fa['empreinte'] != fb['empreinte']:
            ch.append(_ch(categorie, 'fonction', 'public.' + nom, 'modification', fb['fichier'], 'corps', sujet))
    for genre in ('tables', 'colonnes'):
        for x in sorted(set(b[genre]) - set(a[genre])):
            ch.append(_ch('schema', genre[:-1], x, 'ajout', b[genre][x]))
        for x in sorted(set(a[genre]) - set(b[genre])):
            ch.append(_ch('schema', genre[:-1], x, 'retrait', a[genre][x]))
    for role in sorted(set(a['roles']) | set(b['roles'])):
        pa, pb = set(a['roles'].get(role, [])), set(b['roles'].get(role, []))
        for p in sorted(pb - pa):
            ch.append(_ch('regle_metier', 'permission', p, 'ajout', None, 'rôle %s' % role, 'permissions'))
        for p in sorted(pa - pb):
            ch.append(_ch('regle_metier', 'permission', p, 'retrait', None, 'rôle %s' % role, 'permissions'))
    for nom, sujet in sorted(CONSTANTES.items()):
        if a['constantes'].get(nom) != b['constantes'].get(nom):
            ch.append(_ch('regle_metier', 'constante', nom, 'modification', API,
                          '%s → %s' % (a['constantes'].get(nom), b['constantes'].get(nom)), sujet))
    for nom, sujet in sorted(COPIES.items()):
        if a['copies'].get(nom) != b['copies'].get(nom):
            ch.append(_ch('regle_metier', 'copie_demo', nom, 'modification', API, None, sujet))
    for chemin in sorted(set(a['fichiers']) | set(b['fichiers'])):
        ea, eb = a['fichiers'].get(chemin), b['fichiers'].get(chemin)
        if ea == eb:
            continue
        nature = 'ajout' if ea is None else 'retrait' if eb is None else 'modification'
        categorie, sujet = categorie_fichier(chemin)
        ch.append(_ch(categorie, 'fichier', chemin, nature, chemin, sujet=sujet))
    return ch


def categorie_fichier(chemin):
    nom = os.path.basename(chemin)
    if 'legal-information' in nom or nom.startswith(('politique-', 'conditions-')):
        return 'regle_metier', 'legal'
    if 'DECISION' in nom:
        return 'regle_metier', 'politique'
    if chemin.startswith('docs/production/'):
        return 'procedure', None
    if chemin.startswith((FICHES, MODULES)):
        return 'guide', None
    if chemin.startswith('outils/goship-ai/supabase/'):
        return 'api', None
    if chemin.endswith('.sql') or chemin == MIGRATIONS:
        return 'schema', None
    return 'tableau_de_bord', None


# ---------------------------------------------------------------------------------------------
# 3. La carte des dépendances : ce dont chaque fiche et chaque module parlent
# ---------------------------------------------------------------------------------------------
RE_FICHIER_CITE = re.compile(r'([A-Za-z0-9_./-]+\.(?:sql|html|js|mjs|md|txt))')


def _resoudre_fichier(nom, liste):
    """Un nom de fichier cité dans une source (« supabase-services.sql ») → son chemin dans le dépôt.
    Une page générée (admin.html) se lit dans sa source surveillée (outils/generateur/pages/)."""
    candidats = [c for c in liste if c == nom or c.endswith('/' + nom.lstrip('./'))]
    suivis = [c for c in candidats if surveille(c)]
    if len(suivis) == 1:
        return suivis[0]
    return nom if nom in liste else (candidats[0] if len(candidats) == 1 else None)


def carte(lecteur):
    """[{type, id, chemin, audience, sensibilite, categorie, permission, dependances, sources, corps}]."""
    liste = lecteur.liste()
    entrees = []
    for chemin in sorted(c for c in liste if c.startswith(FICHES) and c.endswith('.md')):
        if os.path.basename(chemin).upper().startswith(('LISEZ-MOI', 'README')):
            continue
        try:
            meta, corps = C.analyser_texte(lecteur.lire(chemin) or '')
        except ValueError:
            continue
        type_source, _, ref_source = (meta.get('source') or '').partition(':')
        entrees.append({
            'type': 'fiche', 'id': meta.get('id'), 'langue': meta.get('langue'), 'chemin': chemin,
            'audience': meta.get('audience'), 'sensibilite': meta.get('sensibilite'),
            'categorie': meta.get('categorie'), 'permission': meta.get('permission_requise') or None,
            'dependances': [dict(d) for d in meta.get('dependances') or []],
            'sources': [ref_source] if type_source in ('fichier_code', 'documentation', 'page_publique',
                                                       'decision_proprietaire', 'migration') else [],
            'fonction_source': ref_source if type_source == 'fonction_sql' else None,
            'corps': corps})
    # Les modules sont à la racine du dossier ; formation/brouillons/ (traductions non relues, jamais
    # importées, 24/12/2026) n'entre pas dans la carte
    for chemin in sorted(c for c in liste if c.startswith(MODULES) and c.endswith('.json')
                         and '/' not in c[len(MODULES):]):
        try:
            m = json.loads(lecteur.lire(chemin) or '')
        except ValueError:
            continue
        sources = []
        for nom in RE_FICHIER_CITE.findall(m.get('source') or ''):
            trouve = _resoudre_fichier(nom, liste)
            if trouve and trouve not in sources:
                sources.append(trouve)
        deps = [{'genre': 'onglet', 'reference': m['onglet'], 'obligatoire': True}] if m.get('onglet') else []
        if m.get('permission'):
            deps.append({'genre': 'permission', 'reference': m['permission'], 'obligatoire': True})
        entrees.append({
            'type': 'module', 'id': m.get('code'), 'langue': m.get('langue'), 'chemin': chemin,
            'audience': 'interne', 'sensibilite': 'procedure', 'categorie': 'formation',
            'permission': m.get('permission'), 'dependances': deps, 'sources': sources,
            'fonction_source': None, 'corps': json.dumps(m.get('contenu') or {}, ensure_ascii=False)})
    return entrees


def _nom_objet(reference):
    """« public.creer_prealerte(text) » → « creer_prealerte »."""
    nom = reference.split('(')[0].strip().lower()
    return nom.split('.', 1)[1] if nom.startswith('public.') and nom.count('.') >= 1 else nom


def _meme_objet(genre_dep, ref_dep, changement):
    g, r = changement['genre'], changement['reference']
    if genre_dep == 'fonction' and g == 'fonction':
        return _nom_objet(ref_dep) == _nom_objet(r)
    if genre_dep == 'table' and g == 'table':
        return _nom_objet(ref_dep) == _nom_objet(r)
    if genre_dep == 'colonne' and g == 'colonne':
        return _nom_objet(ref_dep) == _nom_objet(r)
    if genre_dep == 'colonne' and g == 'table':
        return _nom_objet(ref_dep).split('.')[0] == _nom_objet(r) and changement['nature'] == 'retrait'
    if genre_dep == 'permission' and g in ('permission', 'permission_affichee'):
        return ref_dep == r
    if genre_dep in ('onglet', 'texte') and g == genre_dep:
        return ref_dep == r
    if genre_dep == 'fichier':
        return changement.get('fichier') == ref_dep and g == 'fichier'
    if genre_dep == 'reglage':
        return False
    return False


RE_IDENTIFIANT = re.compile(r'^[a-z][a-z0-9_]{5,}$')


def touches(entree, changement):
    """Les raisons pour lesquelles un changement touche une fiche ou un module ([] : pas touchée)."""
    raisons = []
    for d in entree['dependances']:
        if _meme_objet(d['genre'], d['reference'], changement):
            raisons.append({'raison': 'dependance', 'genre': d['genre'], 'reference': d['reference'],
                            'obligatoire': d.get('obligatoire', True)})
    if changement['genre'] == 'fichier' and changement['reference'] in entree['sources']:
        raisons.append({'raison': 'source', 'reference': changement['reference']})
    if changement['genre'] == 'fichier' and changement['reference'] == entree['chemin']:
        raisons.append({'raison': 'elle_meme', 'reference': entree['chemin']})
    if (changement['genre'] == 'fonction' and entree.get('fonction_source')
            and _nom_objet(entree['fonction_source']) == _nom_objet(changement['reference'])):
        raisons.append({'raison': 'source', 'reference': changement['reference']})
    sujet = changement.get('sujet')
    if sujet:
        if entree['categorie'] in SUJETS.get(sujet, set()):
            raisons.append({'raison': 'sujet', 'reference': sujet})
        elif any('{{%s}}' % r in entree['corps'] or '{{ %s }}' % r in entree['corps']
                 for r in REPERES_SUJET.get(sujet, ())):
            raisons.append({'raison': 'sujet', 'reference': sujet})
    if not raisons and changement['genre'] in ('fonction', 'table', 'colonne', 'permission'):
        nom = _nom_objet(changement['reference']) if changement['genre'] != 'permission' else changement['reference']
        if (RE_IDENTIFIANT.match(nom.replace('.', '_')) and nom in entree['corps']) or \
                (changement['genre'] == 'permission' and entree.get('permission') == nom):
            raisons.append({'raison': 'citation', 'reference': nom})
    return raisons


# ---------------------------------------------------------------------------------------------
# 4. Classer l'impact et préparer les propositions
# ---------------------------------------------------------------------------------------------
def classe(changement, entree, raisons):
    if all(r['raison'] == 'elle_meme' for r in raisons):
        return 'atelier'
    if changement['categorie'] == 'regle_metier':
        return 'regle_metier'
    if changement['nature'] == 'retrait' and any(r['raison'] in ('dependance', 'source') and r.get('obligatoire', True)
                                                 for r in raisons):
        return 'suppression'
    if changement['categorie'] == 'procedure' or entree['sensibilite'] == 'procedure':
        return 'procedure'
    return 'technique'


def _passages(entree, causes):
    """Les lignes de la fiche qui parlent de ce qui a changé (au plus 5) : à relire d'abord."""
    mots = set()
    for c in causes:
        ref = c['changement']['reference']
        mots.add(_nom_objet(ref) if c['changement']['genre'] in ('fonction', 'table', 'colonne') else ref)
        for r in c['raisons']:
            if r['raison'] == 'sujet':
                mots.update(REPERES_SUJET.get(r['reference'], ()))
    lignes = []
    for ligne in entree['corps'].split('\n'):
        if any(m and m in ligne for m in mots) and ligne.strip() not in lignes:
            lignes.append(ligne.strip()[:300])
    return lignes[:5]


A_REVOIR = {
    'atelier': 'La fiche elle-même a changé : elle se relit dans la pull request ; son import créera une '
               'version à valider (jamais publiée sans approbation dans la base).',
    'regle_metier': 'Une règle métier a changé dans le code. Rien n\'est publié : relire la fiche, et ne la '
                    'soumettre qu\'avec la référence de la décision écrite du propriétaire.',
    'suppression': 'Ce dont la fiche dépend a disparu : elle sera suspendue dans tout environnement où le '
                   'changement est installé. La réécrire, ou la déprécier.',
    'procedure': 'Une procédure de l\'équipe a changé : relire les étapes de la fiche.',
    'technique': 'L\'interface ou le code que la fiche décrit a changé : vérifier que la fiche dit encore vrai.',
}


def analyser(changements, entrees, avant=None, apres=None):
    """Le rapport : changements, propositions DRAFT, décisions requises. Rien n'est publié."""
    par_entree = {}
    sans_impact = []
    for ch in changements:
        touchees = 0
        for e in entrees:
            raisons = touches(e, ch)
            if not raisons:
                continue
            touchees += 1
            cle = (e['type'], e['id'], e['langue'])
            p = par_entree.setdefault(cle, {'entree': e, 'causes': []})
            p['causes'].append({'changement': ch, 'raisons': raisons, 'classe': classe(ch, e, raisons)})
        ch['fiches_touchees'] = touchees
        ch['impact'] = 'regle_metier' if ch['categorie'] == 'regle_metier' else ('aucun' if not touchees else 'voir')
        if not touchees:
            sans_impact.append(ch)
    propositions = []
    for (_, ident, langue), p in sorted(par_entree.items(), key=lambda x: (x[0][0], x[0][1] or '', x[0][2] or '')):
        e = p['entree']
        pire = max((c['classe'] for c in p['causes']), key=ORDRE.index)
        propositions.append({
            'type': e['type'], 'id': ident, 'langue': langue, 'chemin': e['chemin'],
            'statut': 'DRAFT', 'publiable': False, 'origine': 'moteur', 'version_moteur': VERSION,
            'classe': pire, 'decision_requise': any(c['classe'] == 'regle_metier' for c in p['causes']),
            'a_revoir': A_REVOIR[pire],
            'causes': [{'categorie': c['changement']['categorie'], 'genre': c['changement']['genre'],
                        'reference': c['changement']['reference'], 'nature': c['changement']['nature'],
                        'fichier': c['changement'].get('fichier'), 'detail': c['changement'].get('detail'),
                        'sujet': c['changement'].get('sujet'), 'classe': c['classe'],
                        'raisons': c['raisons']} for c in p['causes']],
            'passages': _passages(e, p['causes']),
            'avant': avant, 'apres': apres})
    regles_sans_fiche = [c for c in changements if c['categorie'] == 'regle_metier' and not c['fiches_touchees']]
    return {
        'moteur': 'goship-ai synchro %s (détection, sans fournisseur d\'IA)' % VERSION,
        'avant': avant, 'apres': apres,
        'ecritures': 'aucune : ce rapport seulement (aucune base, aucun fichier du dépôt)',
        'changements': changements,
        'propositions': propositions,
        'resume': {
            'changements': len(changements),
            'sans_impact': len(sans_impact),
            'propositions': len(propositions),
            'decisions_requises': sum(1 for p in propositions if p['decision_requise']),
            'regles_sans_fiche': len(regles_sans_fiche),
            'par_classe': {k: sum(1 for p in propositions if p['classe'] == k) for k in ORDRE[1:]},
        },
    }


# ---------------------------------------------------------------------------------------------
# 5. Le catalogue PostgreSQL avant / après (relevé sur une base JETABLE par le banc)
# ---------------------------------------------------------------------------------------------
REQUETE_CATALOGUE = r"""
select jsonb_build_object(
  'fonctions', coalesce((select jsonb_object_agg(p.proname || '(' || pg_get_function_identity_arguments(p.oid) || ')',
      jsonb_build_object('resultat', pg_get_function_result(p.oid), 'definer', p.prosecdef,
                         'volatilite', p.provolatile::text, 'corps', md5(p.prosrc),
                         'droits', coalesce((select jsonb_agg(a order by a) from unnest(p.proacl::text[]) a), '[]'::jsonb)))
    from pg_proc p where p.pronamespace = 'public'::regnamespace and p.prokind = 'f'), '{}'::jsonb),
  'colonnes', coalesce((select jsonb_object_agg(c.relname || '.' || a.attname,
      format_type(a.atttypid, a.atttypmod) || case when a.attnotnull then ' not null' else '' end)
    from pg_attribute a join pg_class c on c.oid = a.attrelid
    where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'v', 'p') and a.attnum > 0
      and not a.attisdropped), '{}'::jsonb),
  'tables', coalesce((select jsonb_object_agg(c.relname, jsonb_build_object('genre', c.relkind::text,
      'rls', c.relrowsecurity,
      'droits', coalesce((select jsonb_agg(x order by x) from unnest(c.relacl::text[]) x), '[]'::jsonb)))
    from pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'v', 'p')), '{}'::jsonb),
  'sequences', coalesce((select jsonb_object_agg(c.relname, jsonb_build_object(
      'droits', coalesce((select jsonb_agg(x order by x) from unnest(c.relacl::text[]) x), '[]'::jsonb)))
    from pg_class c where c.relnamespace = 'public'::regnamespace and c.relkind = 'S'), '{}'::jsonb),
  'declencheurs', coalesce((select jsonb_object_agg(c.relname || '.' || t.tgname, md5(pg_get_triggerdef(t.oid)))
    from pg_trigger t join pg_class c on c.oid = t.tgrelid
    where c.relnamespace = 'public'::regnamespace and not t.tgisinternal), '{}'::jsonb),
  'regles_rls', coalesce((select jsonb_object_agg(tablename || '.' || policyname,
      md5(coalesce(qual, '') || '|' || coalesce(with_check, '') || '|' || array_to_string(roles, ',') || '|' || cmd))
    from pg_policies where schemaname = 'public'), '{}'::jsonb)
)::text;
"""


def comparer_catalogues(a, b):
    """Les changements entre deux relevés de catalogue (REQUETE_CATALOGUE), même forme que comparer()."""
    ch = []
    fa, fb = a.get('fonctions', {}), b.get('fonctions', {})
    noms_a = {k.split('(')[0]: k for k in fa}
    noms_b = {k.split('(')[0]: k for k in fb}
    for cle in sorted(set(fa) | set(fb)):
        nom = cle.split('(')[0]
        sujet = sujet_regle(nom)
        categorie = 'regle_metier' if sujet else 'schema'
        ref = 'public.' + cle
        if cle not in fb:
            if nom in noms_b and noms_b[nom] not in fa:
                ch.append(_ch(categorie, 'fonction', ref, 'modification', None,
                              'signature : %s → %s' % (cle, noms_b[nom]), sujet))
            else:
                ch.append(_ch(categorie, 'fonction', ref, 'retrait', None, None, sujet))
            continue
        if cle not in fa:
            if not (nom in noms_a and noms_a[nom] not in fb):
                ch.append(_ch(categorie, 'fonction', ref, 'ajout', None, None, sujet))
            continue
        for propriete in ('resultat', 'definer', 'volatilite', 'corps', 'droits'):
            if fa[cle].get(propriete) != fb[cle].get(propriete):
                detail = {'droits': 'droits d\'exécution', 'definer': 'security definer',
                          'corps': 'corps'}.get(propriete, propriete)
                securite = propriete in ('droits', 'definer')
                ch.append(_ch('regle_metier' if securite else categorie, 'fonction', ref, 'modification', None,
                              detail, sujet or ('securite' if securite else None)))
    for genre, cles in (('table', 'tables'), ('sequence', 'sequences'), ('colonne', 'colonnes'),
                        ('declencheur', 'declencheurs'), ('regle_rls', 'regles_rls')):
        xa, xb = a.get(cles, {}), b.get(cles, {})
        for x in sorted(set(xa) | set(xb)):
            if x not in xb:
                ch.append(_ch('schema', genre, x, 'retrait'))
            elif x not in xa:
                ch.append(_ch('schema', genre, x, 'ajout'))
            elif xa[x] != xb[x]:
                securite = genre == 'regle_rls' or (genre in ('table', 'sequence') and (
                    xa[x].get('droits') != xb[x].get('droits') or xa[x].get('rls') != xb[x].get('rls')))
                ch.append(_ch('regle_metier' if securite else 'schema', genre, x, 'modification', None,
                              'droits ou règles d\'accès' if securite else str(xb[x])[:120],
                              'securite' if securite else None))
    return ch


# ---------------------------------------------------------------------------------------------
# 6. Le rapport lisible (résumé du job) et les avis de la CI
# ---------------------------------------------------------------------------------------------
NOMS_CLASSES = {'regle_metier': 'règle métier — décision requise', 'suppression': 'suppression',
                'procedure': 'procédure', 'technique': 'technique', 'atelier': 'fiche modifiée (atelier)',
                'aucun': 'aucun impact'}


# ---------------------------------------------------------------------------------------------
# 5 bis. La non-régression de la recherche (incrément 3, plan §10.5) : le jeu de questions de
#        référence, rejoué sur les fiches d'avant et d'après dans deux bases jetables
#        (essai-goship-ai-synchro.py --recherche). Ce module ne fait que comparer deux relevés.
# ---------------------------------------------------------------------------------------------
def _erreur_releve(releve):
    if releve is None:
        return 'relevé absent'
    return (releve.get('_releve') or {}).get('erreur')


def comparer_recherche(avant, apres):
    """Ce que la recherche a perdu ou gagné entre deux relevés, et ses fuites après (une fiche interne
    rendue au client, une fiche non vérifiée, une fiche sensible). Une question perdue : juste avant,
    fausse après. Les questions sont celles de l'arbre de travail, les mêmes des deux côtés."""
    erreurs = [e for e in (_erreur_releve(avant), _erreur_releve(apres)) if e]
    if erreurs:
        return {'etat': 'non comparée : %s' % str(erreurs[0])[:200]}

    def cle(x):
        return (x['question'], x['compte'], x['contexte'], x.get('langue') or 'fr')

    a = {cle(x): x for x in avant.get('questions') or []}
    b = {cle(x): x for x in apres.get('questions') or []}
    garder = ('question', 'langue', 'compte', 'contexte', 'attendu', 'trouvees')
    return {
        'etat': 'comparée sur base jetable',
        'total': len(b),
        'justes_avant': sum(1 for x in a.values() if x['bonne']),
        'justes_apres': sum(1 for x in b.values() if x['bonne']),
        'perdues': [{k: x[k] for k in garder} for k, x in b.items() if not x['bonne'] and a.get(k, {}).get('bonne')],
        'gagnees': [{k: x[k] for k in garder} for k, x in b.items() if x['bonne'] and not a.get(k, {}).get('bonne')],
        'fuites': [{k: x[k] for k in garder} for x in b.values() if x['fuite']],
    }


def _ligne(texte, longueur=120):
    """Un texte du dépôt sur une seule ligne d'avis (ni retour à la ligne, ni « :: » de commande)."""
    return re.sub(r'\s+', ' ', str(texte)).replace('::', ': :')[:longueur]


def resume_markdown(rapport):
    r = rapport['resume']
    l = ['## GoShip AI — détection des changements de connaissance', '',
         '`%s` → `%s` · moteur %s · catalogue PostgreSQL : %s · **rien n\'est écrit ni publié** '
         '(propositions DRAFT seulement).' % (rapport['avant'], rapport['apres'], VERSION,
                                              rapport.get('catalogue', 'non demandé')), '',
         '| Changements | Sans fiche touchée | Propositions | Décisions requises | Règles sans fiche |',
         '|---|---|---|---|---|',
         '| %d | %d | %d | %d | %d |' % (r['changements'], r['sans_impact'], r['propositions'],
                                        r['decisions_requises'], r['regles_sans_fiche']), '']
    if rapport['propositions']:
        l += ['### Fiches et modules à revoir', '', '| Fiche / module | Classe | Causes |', '|---|---|---|']
        for p in rapport['propositions']:
            causes = '; '.join('%s %s (%s)' % (c['nature'], c['reference'], c['genre']) for c in p['causes'][:4])
            if len(p['causes']) > 4:
                causes += ' ; +%d' % (len(p['causes']) - 4)
            l.append('| `%s` (%s, %s) | %s | %s |' % (p['id'], p['type'], p['langue'], NOMS_CLASSES[p['classe']],
                                                      causes.replace('|', '\\|')))
        l.append('')
    rech = rapport.get('recherche')
    if rech:
        l += ['### Non-régression de la recherche (questions de référence)', '']
        if 'total' not in rech:
            l += ['Recherche %s.' % rech['etat'], '']
        else:
            l += ['Justes : **%d / %d** avant, **%d / %d** après · perdues : %d · gagnées : %d · fuites : %d.'
                  % (rech['justes_avant'], rech['total'], rech['justes_apres'], rech['total'], len(rech['perdues']),
                     len(rech['gagnees']), len(rech['fuites'])), '']
            for titre, cle in (('Perdues', 'perdues'), ('Fuites (à corriger avant toute fusion)', 'fuites')):
                if rech[cle]:
                    l += ['**%s**' % titre, '', '| Question | Compte | Attendue | Trouvées |', '|---|---|---|---|']
                    for x in rech[cle]:
                        l.append('| %s (%s) | %s | %s | %s |' % (_ligne(x['question'], 80).replace('|', '\\|'),
                                                                 x['langue'], x['compte'], x['attendu'] or '(aucune)',
                                                                 ', '.join(x['trouvees']) or '(aucune)'))
                    l.append('')
    regles = [c for c in rapport['changements'] if c['categorie'] == 'regle_metier']
    if regles:
        l += ['### Règles métier changées (aucune publication sans décision écrite)', '']
        for c in regles[:30]:
            l.append('- %s `%s` (%s%s)' % (c['nature'], c['reference'], c.get('sujet') or 'règle',
                                           ', ' + c['detail'] if c.get('detail') else ''))
        l.append('')
    return '\n'.join(l)


def annotations(rapport):
    lignes = []
    for p in rapport['propositions']:
        niveau = 'warning' if p['decision_requise'] or p['classe'] == 'suppression' else 'notice'
        lignes.append('::%s file=%s,title=Revue de connaissance requise::%s %s : %s' % (
            niveau, p['chemin'], p['type'], p['id'], NOMS_CLASSES[p['classe']]))
    for c in rapport['changements']:
        if c['categorie'] == 'regle_metier' and not c['fiches_touchees']:
            lignes.append('::notice title=Règle métier changée::%s %s — aucune fiche ne l\'explique encore'
                          % (c['nature'], c['reference']))
    rech = rapport.get('recherche') or {}
    for x in rech.get('perdues') or []:
        lignes.append('::warning title=Recherche en recul::« %s » (%s, %s) : %s n\'est plus trouvée' % (
            _ligne(x['question']), x['compte'], x['langue'], x['attendu'] or 'aucune fiche attendue'))
    for x in rech.get('fuites') or []:
        lignes.append('::warning title=Fuite dans la recherche::« %s » (%s) rend %s' % (
            _ligne(x['question']), x['contexte'], _ligne(', '.join(x['trouvees']))))
    return lignes


# ---------------------------------------------------------------------------------------------
# 6 bis. Le lot pour la base (incrément 2) : connaissances_noter_changement
# ---------------------------------------------------------------------------------------------
ORIGINES = ('pull_request', 'push', 'manuel', 'essai')


def lot_base(rapport, origine='manuel', reference=None):
    """Le lot que reçoit connaissances_noter_changement (goship-ai-synchro.sql, rôle technique
    goship_connaissances_synchro) : les clés des changements et des propositions, jamais un contenu
    de code. La base revérifie tout, ne baisse jamais une décision requise et n'écrit aucune version.
    Ce module n'envoie ce lot nulle part : il l'écrit dans un fichier (--lot)."""
    if origine not in ORIGINES:
        raise ValueError('origine : %s' % ', '.join(ORIGINES))
    note = rapport.get('catalogue') or 'non demandé'
    catalogue = ('compare' if note.startswith('comparé') else
                 'non_compare' if note.startswith('catalogue non comparé') else 'non_demande')

    def cle(c, *extra):
        d = {k: c[k] for k in ('categorie', 'genre', 'reference', 'nature') + extra if c.get(k) is not None}
        d['reference'] = str(d['reference'])[:200]
        return d

    lot = {
        'moteur': VERSION, 'origine': origine,
        'avant': str(rapport.get('avant') or 'inconnu')[:80], 'apres': str(rapport.get('apres') or 'inconnu')[:80],
        'catalogue': catalogue,
        'changements': [cle(c, 'sujet', 'fiches_touchees') for c in rapport['changements']],
        'propositions': [{'type': p['type'], 'id': p['id'], 'langue': p['langue'] or 'fr', 'classe': p['classe'],
                          'decision_requise': bool(p['decision_requise']),
                          'causes': [cle(c, 'classe') for c in p['causes']][:50],
                          'passages': [x[:300] for x in p['passages']][:5]}
                         for p in rapport['propositions']],
    }
    if reference:
        lot['reference'] = str(reference)[:120]
    return lot


# ---------------------------------------------------------------------------------------------
# 7. La ligne de commande
# ---------------------------------------------------------------------------------------------
def detecter(avant, apres=None, catalogue_avant=None, catalogue_apres=None):
    la, lb = Lecteur(avant), Lecteur(apres)
    changements = comparer(etat(la), etat(lb))
    if catalogue_avant and catalogue_apres:
        for c in comparer_catalogues(catalogue_avant, catalogue_apres):
            c['source'] = 'catalogue'
            changements.append(c)
    return analyser(changements, carte(lb), la.nom(), lb.nom())


def _option(args, nom):
    if nom in args:
        i = args.index(nom)
        if i + 1 < len(args):
            return args[i + 1]
    return None


def main(args):
    if not args or args[0] not in ('detecter', 'carte', 'requete-catalogue'):
        print(__doc__)
        return 2
    if args[0] == 'requete-catalogue':
        print(REQUETE_CATALOGUE.strip())
        return 0
    if args[0] == 'carte':
        print(json.dumps([{k: v for k, v in e.items() if k != 'corps'} for e in carte(Lecteur())],
                         ensure_ascii=False, indent=1))
        return 0
    avant = _option(args, '--avant')
    if not avant:
        print('--avant REF est obligatoire', file=sys.stderr)
        return 2
    cat = [_option(args, '--catalogue-avant'), _option(args, '--catalogue-apres')]
    cat = [json.load(open(c, encoding='utf-8')) if c and os.path.isfile(c) else None for c in cat]
    note = None
    if any(c is not None for c in cat):
        erreurs = [(c or {}).get('_releve', {}).get('erreur') for c in cat]
        if None in cat or any(erreurs):
            note = 'catalogue non comparé : %s' % ('relevé absent' if None in cat else
                                                   next(e for e in erreurs if e)[:200])
            cat = [None, None]
    rapport = detecter(avant, _option(args, '--apres'), *cat)
    rapport['catalogue'] = note or ('comparé sur base jetable' if cat[0] else 'non demandé')
    rech = [_option(args, '--recherche-avant'), _option(args, '--recherche-apres')]
    if any(rech):
        rech = [json.load(open(c, encoding='utf-8')) if c and os.path.isfile(c) else None for c in rech]
        rapport['recherche'] = comparer_recherche(*rech)
    if _option(args, '--rapport'):
        with open(_option(args, '--rapport'), 'w', encoding='utf-8') as f:
            json.dump(rapport, f, ensure_ascii=False, indent=1)
    texte = resume_markdown(rapport)
    if _option(args, '--resume'):
        with open(_option(args, '--resume'), 'a', encoding='utf-8') as f:
            f.write(texte + '\n')
    else:
        print(texte)
    if _option(args, '--lot'):
        with open(_option(args, '--lot'), 'w', encoding='utf-8') as f:
            json.dump(lot_base(rapport, _option(args, '--origine') or 'manuel', _option(args, '--reference')), f,
                      ensure_ascii=False, indent=1)
    if '--annotations' in args:
        for ligne in annotations(rapport):
            print(ligne)
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
