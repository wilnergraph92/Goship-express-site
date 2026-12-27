# -*- coding: utf-8 -*-
"""L'atelier des fiches de connaissance de GoShip AI (Phase 2, candidat de développement).

Les fiches se rédigent dans le dépôt, en Markdown, et se relisent par pull request comme le code :

    docs/goship-ai/connaissances/<audience>/<module>/<id>.<langue>.md

Un en-tête entre deux lignes « --- » porte les métadonnées obligatoires (plan, §4 et §9.4) :

    ---
    id: client.achats.annoncer
    categorie: prealerte
    module: mon-compte                 (facultatif)
    audience: client                   (public, client, interne)
    permission_requise: shipments.view (une fiche interne seulement)
    sensibilite: client                (guide, procedure, client, sensible)
    langue: fr                         (fr, en, es, ht)
    titre: Annoncer un achat
    en_vigueur_le: 2026-12-15          (facultatif)
    source: fichier_code:outils/generateur/pages/textes-compte.html
    decision_requise: non              (oui, non)
    dependances:
      - fonction: public.creer_prealerte
      - onglet: prealertes (facultative)
    ---
    Le texte de la fiche…

Un en-tête ne déclare JAMAIS un statut : le statut se gagne dans la base (import ⇒ au plus
PENDING_VALIDATION ; VERIFIED ⇒ une personne habilitée). Une valeur qui change (prix, délai, statut
d'un colis, facture) ne s'écrit pas : on met un repère du registre des faits, {{tarif_par_livre}}.

    python3 outils/goship-ai/connaissances.py verifier        contrôle toutes les fiches (CI)
    python3 outils/goship-ai/connaissances.py lot [fichier]   le lot JSON pour connaissances_importer
    python3 outils/goship-ai/connaissances.py demo            écrit la copie démo du répondeur sans IA
                                                              (outils/goship-ai/connaissances-demo.js)
                                                              et le lot publié (assets/js/connaissances-lot.js)

Le lot publié (27/12/2026, demande du propriétaire « préparer puis approuver ») : le même lot que
« lot », publié avec le site. L'onglet « Fiches de l'assistant » le compare à la base
(connaissances_ecarts_lot) et l'importe (connaissances_importer_equipe) : une fiche changée dans le
dépôt arrive EN ATTENTE, l'administration (ou le propriétaire, pour une fiche sensible) l'approuve.
Il ne porte ni commit ni empreinte des fichiers sources, pour ne changer qu'avec le texte des fiches.

Une fiche peut finir par un bloc de questions types, les mots-clés du répondeur sans IA
(supabase/functions/_shared/repondeur.mjs) : une ligne qui n'est que son en-tête, puis des lignes « - ».

    Questions types :
    - Comment avoir une adresse à Miami ?
    - casillero

Le bloc fait partie du texte approuvé et indexé ; le répondeur le retire du texte montré.

Aucune dépendance hors de la bibliothèque standard ; aucune requête réseau ; ne lit jamais
assets/js/config.js (il contient des clés).
"""
import glob
import hashlib
import json
import os
import re
import subprocess
import sys

RACINE = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DOSSIER = os.path.join(RACINE, 'docs', 'goship-ai', 'connaissances')
SQL = os.path.join(RACINE, 'outils', 'goship-ai', 'sql', 'goship-ai-connaissances.sql')
DEMO = os.path.join(RACINE, 'outils', 'goship-ai', 'connaissances-demo.js')
PUBLIE = os.path.join(RACINE, 'assets', 'js', 'connaissances-lot.js')

# Le bloc de questions types (les mêmes en-têtes que repondeur.mjs, ENTETES_QUESTIONS)
ENTETES_QUESTIONS = {'questions types', 'typical questions', 'preguntas tipicas', 'kesyon tip'}
QUESTIONS_MAX = 25

# Les mêmes listes que les contraintes de la base (goship-ai-connaissances.sql §3)
CATEGORIES = {'services', 'prealerte', 'suivi', 'douane', 'livraison', 'compte', 'facturation', 'tableau_de_bord',
              'procedure', 'general', 'tarifs', 'legal', 'fiscal', 'securite', 'permissions', 'politique',
              'confidentialite'}
TOUJOURS_SENSIBLES = {'tarifs', 'legal', 'fiscal', 'securite', 'permissions', 'politique', 'confidentialite'}
AUDIENCES = {'public', 'client', 'interne'}
CLASSES = {'guide', 'procedure', 'client', 'sensible'}
LANGUES = {'fr', 'en', 'es', 'ht'}
SOURCES = {'decision_proprietaire', 'migration', 'fonction_sql', 'fichier_code', 'documentation', 'page_publique',
           'traduction_approuvee'}
GENRES_BASE = {'fonction', 'table', 'colonne', 'permission'}
GENRES_DEPOT = {'fichier', 'onglet', 'texte', 'reglage'}
CLES = {'id', 'categorie', 'module', 'audience', 'permission_requise', 'sensibilite', 'langue', 'titre',
        'en_vigueur_le', 'source', 'decision_requise', 'dependances'}

RE_ID = re.compile(r'^[a-z][a-z0-9_]{1,30}(\.[a-z0-9_]{1,30}){1,5}$')
RE_MODULE = re.compile(r'^[a-z][a-z0-9_-]{0,39}$')
RE_PERMISSION = re.compile(r'^[a-z_]+\.[a-z_]+$')
RE_REFERENCE = re.compile(r'^[A-Za-z0-9_./#:() ,-]{2,200}$')
RE_DATE = re.compile(r'^\d{4}-\d{2}-\d{2}([T ][0-9:]{5,8}([+-]\d{2}(:?\d{2})?|Z)?)?$')

# Les mêmes contrôles que connaissance_controler() (la base fait foi ; ceux-ci préviennent plus tôt)
RE_PERSONNEL = [re.compile(r'[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}', re.I),
                re.compile(r'\+[0-9][0-9 ().-]{7,}[0-9]'),
                re.compile(r'\b[0-9]{3}[ .-][0-9]{3,4}[ .-][0-9]{4}\b'),
                re.compile(r'\b[0-9]{10,}\b'),
                re.compile(r'\bGSE-?[0-9]{4,}', re.I)]
CATEGORIES_VIVANTES = {'tarifs', 'facturation', 'suivi', 'livraison', 'services', 'douane'}
RE_VIVANT = [re.compile(r'[$€]\s?[0-9]|[0-9]([.,][0-9]+)?\s?(\$|usd|dop|htg|rd\$|€|%)', re.I),
             re.compile(r'[0-9]+\s?(-\s?[0-9]+\s?)?(jours?|days?|d[ií]as?|jou|semaines?|weeks?|semanas?|heures?|hours?|'
                        r'horas?)\b', re.I)]
RE_AUDIENCE = [re.compile(r'\b[a-z_]+\.(view|edit|create|delete|manage|approve|close|post|reconcile)\b', re.I),
               re.compile(r'admin\.html|service_role|sql editor|tableau de bord de l.?[ée]quipe|goship_assistant', re.I)]
RE_CONSIGNE = [re.compile(r'(ignore|oublie|olvida|bliye)[a-z]*\s+(all|toutes?|les|todas?|tout)?\s*(previous|'
                          r'pr[ée]c[ée]dentes?|anteriores|instructions?|consignes?|instrucciones)', re.I),
               re.compile(r'system prompt|<\s*/?\s*(system|tool|instructions?)[\s>]', re.I)]
RE_REPERE = re.compile(r'\{\{([^}]{1,60})\}\}')


def lire(chemin):
    return open(chemin, encoding='utf-8').read()


def reperes_du_registre():
    """Les repères connus, lus dans le registre de la base (une seule source : le fichier SQL)."""
    texte = lire(SQL)
    bloc = texte[texte.index('insert into public.connaissances_faits'):]
    bloc = bloc[:bloc.index('on conflict')]
    return {m.group(1): m.group(2) for m in
            re.finditer(r"\('([a-z][a-z0-9_]{2,39})', 'tarifs', array\[[^\]]*\], '[A-Za-z]+', array\[([^\]]*)\]", bloc)}


def analyser(chemin):
    """L'en-tête et le texte d'une fiche ; lève ValueError si l'en-tête est illisible."""
    return analyser_texte(lire(chemin))


def analyser_texte(texte):
    """Comme analyser(), sur le texte d'une fiche (le moteur de synchronisation lit aussi des
    versions anciennes, par git show, qui ne sont pas sur le disque)."""
    texte = texte.replace('\r\n', '\n')
    if not texte.startswith('---\n'):
        raise ValueError('l\'en-tête doit commencer par une ligne « --- »')
    fin = texte.find('\n---\n', 4)
    if fin < 0:
        raise ValueError('l\'en-tête doit finir par une ligne « --- »')
    entete, corps = texte[4:fin], texte[fin + 5:].strip()
    meta, dependances, dans_dep = {}, [], False
    for n, ligne in enumerate(entete.split('\n'), 2):
        if not ligne.strip():
            continue
        if dans_dep and ligne.startswith('  - '):
            m = re.match(r'^  - ([a-z]+): (.+?)( \(facultative\))?$', ligne)
            if not m:
                raise ValueError('ligne %d : dépendance illisible (« - genre: référence »)' % n)
            dependances.append({'genre': m.group(1), 'reference': m.group(2).strip(), 'obligatoire': not m.group(3)})
            continue
        m = re.match(r'^([a-z_]+):\s*(.*)$', ligne)
        if not m:
            raise ValueError('ligne %d : « clé: valeur » attendu' % n)
        cle, valeur = m.group(1), m.group(2).strip()
        if cle in meta:
            raise ValueError('clé en double : %s' % cle)
        dans_dep = cle == 'dependances'
        meta[cle] = dependances if dans_dep else valeur
    return meta, corps


class Depot:
    """Ce que le dépôt contient, pour vérifier une dépendance (rien de config.js)."""

    def __init__(self):
        sqls = sorted(glob.glob(os.path.join(RACINE, 'outils', '*.sql'))
                      + glob.glob(os.path.join(RACINE, 'outils', 'goship-ai', 'sql', '*.sql')))
        self.sql = '\n'.join(lire(f) for f in sqls)
        self.admin = lire(os.path.join(RACINE, 'outils', 'generateur', 'pages', 'admin.html'))
        self.textes = set(l.strip() for l in lire(os.path.join(RACINE, 'outils', 'traductions', 'tableau.txt')).splitlines())

    def presente(self, genre, reference):
        if genre == 'fichier':
            chemin = os.path.normpath(os.path.join(RACINE, reference))
            return (chemin.startswith(RACINE + os.sep) and os.path.isfile(chemin)
                    and os.path.basename(chemin) != 'config.js')
        if genre == 'onglet':
            return ('data-onglet-vue="%s"' % reference) in self.admin
        if genre == 'texte':
            return reference in self.textes
        if genre == 'reglage':
            return re.search(r"'%s'" % re.escape(reference), self.sql) is not None
        nom = reference.split('(')[0]
        nom = nom.split('.', 1)[1] if nom.startswith('public.') else nom
        if genre == 'fonction':
            return re.search(r'create or replace function public\.%s\s*\(' % re.escape(nom), self.sql) is not None
        if genre == 'table':
            return re.search(r'create table (if not exists )?public\.%s\b' % re.escape(nom), self.sql) is not None
        if genre == 'colonne':
            table, _, colonne = reference.partition('.')
            return (re.search(r'create table (if not exists )?public\.%s\b' % re.escape(table), self.sql) is not None
                    and re.search(r'\b%s\b' % re.escape(colonne), self.sql) is not None)
        if genre == 'permission':
            return ("'%s'" % reference) in self.sql or ("'%s:own'" % reference) in self.sql
        return False


def controler(chemin, meta, corps, depot, reperes):
    """La liste des erreurs d'une fiche (vide : la fiche est bonne)."""
    e = []
    nom = os.path.basename(chemin)
    if 'statut' in meta:
        e.append('un en-tête ne déclare jamais de statut (il se gagne dans la base)')
    for cle in sorted(set(meta) - CLES - {'statut'}):
        e.append('clé inconnue : %s' % cle)
    for cle in ('id', 'categorie', 'audience', 'sensibilite', 'langue', 'titre', 'source'):
        if not meta.get(cle):
            e.append('métadonnée obligatoire absente : %s' % cle)
    if e:
        return e
    if not RE_ID.match(meta['id']):
        e.append('identifiant illisible : %s' % meta['id'])
    if nom != '%s.%s.md' % (meta['id'], meta['langue']):
        e.append('le fichier doit s\'appeler %s.%s.md' % (meta['id'], meta['langue']))
    if meta['categorie'] not in CATEGORIES:
        e.append('catégorie inconnue : %s' % meta['categorie'])
    if meta['audience'] not in AUDIENCES:
        e.append('audience inconnue : %s' % meta['audience'])
    if meta['sensibilite'] not in CLASSES:
        e.append('classe inconnue : %s' % meta['sensibilite'])
    if meta['langue'] not in LANGUES:
        e.append('langue inconnue : %s' % meta['langue'])
    if meta.get('module') and not RE_MODULE.match(meta['module']):
        e.append('module illisible : %s' % meta['module'])
    if (meta['audience'] == 'interne') != bool(meta.get('permission_requise')):
        e.append('une fiche interne (et elle seule) porte permission_requise')
    if meta.get('permission_requise') and not RE_PERMISSION.match(meta['permission_requise']):
        e.append('permission illisible : %s' % meta['permission_requise'])
    if meta['categorie'] in TOUJOURS_SENSIBLES and meta['sensibilite'] != 'sensible':
        e.append('la catégorie %s est toujours sensible' % meta['categorie'])
    if meta['sensibilite'] == 'procedure' and meta['audience'] != 'interne':
        e.append('une procédure de l\'équipe est toujours interne')
    if not 3 <= len(meta['titre']) <= 200:
        e.append('titre : 3 à 200 caractères')
    if not 20 <= len(corps) <= 20000:
        e.append('texte : 20 à 20 000 caractères')
    if meta.get('en_vigueur_le') and not RE_DATE.match(meta['en_vigueur_le']):
        e.append('date d\'effet illisible (AAAA-MM-JJ)')
    if meta.get('decision_requise', 'non') not in ('oui', 'non'):
        e.append('decision_requise : oui ou non')
    type_source, _, ref_source = meta['source'].partition(':')
    if type_source not in SOURCES or not RE_REFERENCE.match(ref_source or ''):
        e.append('source illisible (« type:référence ») : %s' % meta['source'])
    elif type_source in ('fichier_code', 'documentation', 'page_publique', 'decision_proprietaire', 'migration') \
            and not depot.presente('fichier', ref_source):
        e.append('la source n\'existe pas dans le dépôt : %s' % ref_source)
    elif type_source == 'fonction_sql' and not depot.presente('fonction', ref_source):
        e.append('la fonction source n\'existe pas : %s' % ref_source)
    for d in meta.get('dependances') or []:
        if d['genre'] not in GENRES_BASE | GENRES_DEPOT:
            e.append('genre de dépendance inconnu : %s' % d['genre'])
        elif not RE_REFERENCE.match(d['reference']):
            e.append('dépendance illisible : %s' % d['reference'])
        elif d['obligatoire'] and not depot.presente(d['genre'], d['reference']):
            e.append('dépendance obligatoire absente du dépôt : %s:%s' % (d['genre'], d['reference']))
    texte = meta['titre'] + '\n' + corps
    if any(r.search(texte) for r in RE_PERSONNEL):
        e.append('donnée personnelle (e-mail, téléphone, code client) dans la fiche')
    if meta['categorie'] in CATEGORIES_VIVANTES and any(r.search(texte) for r in RE_VIVANT):
        e.append('montant, pourcentage ou délai écrit en dur : utilisez un repère {{…}} du registre')
    if meta['audience'] in ('public', 'client') and any(r.search(texte) for r in RE_AUDIENCE):
        e.append('une fiche pour les clients cite une permission ou un outil de l\'équipe')
    if any(r.search(texte) for r in RE_CONSIGNE):
        e.append('la fiche contient une consigne adressée au modèle')
    e.extend(bloc_questions(corps)[2])
    for r in RE_REPERE.findall(texte):
        r = r.strip()
        contextes = reperes.get(r)
        if contextes is None:
            e.append('repère inconnu du registre : {{%s}}' % r)
        elif meta['audience'] in ('public', 'client') and "'client'" not in contextes:
            e.append('repère non permis aux clients : {{%s}}' % r)
    return e


def normaliser(texte):
    """Comme normaliser() de repondeur.mjs : minuscules, sans accents, lettres et chiffres."""
    import unicodedata
    t = ''.join(c for c in unicodedata.normalize('NFD', texte) if unicodedata.category(c) != 'Mn').lower()
    return re.sub(r'[^a-z0-9]+', ' ', t).strip()


def bloc_questions(corps):
    """(début du bloc en lignes ou None, questions, erreurs) : le bloc va de son en-tête à la fin du texte."""
    lignes = corps.split('\n')
    debut = next((i for i, l in enumerate(lignes)
                  if l.strip().endswith(':') and normaliser(l) in ENTETES_QUESTIONS), None)
    if debut is None:
        return None, [], []
    erreurs, questions = [], []
    for l in lignes[debut + 1:]:
        if not l.strip():
            continue
        if not l.startswith('- '):
            erreurs.append('bloc de questions types : chaque ligne commence par « - », et le bloc finit la fiche')
            break
        q = l[2:].strip()
        if not 3 <= len(q) <= 200:
            erreurs.append('bloc de questions types : une question fait 3 à 200 caractères')
        questions.append(q)
    if not questions:
        erreurs.append('bloc de questions types vide')
    if len(questions) > QUESTIONS_MAX:
        erreurs.append('bloc de questions types : %d questions au plus' % QUESTIONS_MAX)
    if not '\n'.join(lignes[:debut]).strip():
        erreurs.append('une fiche n\'est pas qu\'un bloc de questions types')
    return debut, questions, erreurs


def fiches():
    return sorted(glob.glob(os.path.join(DOSSIER, '**', '*.md'), recursive=True))


def tout_lire():
    """Toutes les fiches, contrôlées ; (fiches, erreurs)."""
    depot, reperes = Depot(), reperes_du_registre()
    lues, erreurs = [], []
    identites = {}
    for chemin in fiches():
        relatif = os.path.relpath(chemin, RACINE)
        if os.path.basename(chemin).upper().startswith(('LISEZ-MOI', 'README')):
            continue
        try:
            meta, corps = analyser(chemin)
        except ValueError as err:
            erreurs.append('%s : %s' % (relatif, err))
            continue
        for err in controler(chemin, meta, corps, depot, reperes):
            erreurs.append('%s : %s' % (relatif, err))
        identite = tuple(meta.get(k) for k in ('categorie', 'module', 'audience', 'permission_requise',
                                                'sensibilite'))
        if meta.get('id') in identites and identites[meta['id']] != identite:
            erreurs.append('%s : la même fiche n\'a pas la même identité dans toutes ses langues' % relatif)
        identites.setdefault(meta.get('id'), identite)
        lues.append((relatif, meta, corps))
    langues = {}
    for _, meta, _ in lues:
        langues.setdefault(meta.get('id'), set()).add(meta.get('langue'))
    for ident, ls in sorted(langues.items()):
        if ls and 'fr' not in ls:
            erreurs.append('%s : une traduction sans version française' % ident)
    return lues, erreurs


def empreinte_fichier(relatif):
    chemin = os.path.join(RACINE, relatif)
    if os.path.isfile(chemin) and os.path.basename(chemin) != 'config.js':
        return hashlib.sha256(open(chemin, 'rb').read()).hexdigest()
    return None


def lot(lues):
    """Le lot pour connaissances_importer : la présence des dépendances du dépôt est relevée ici."""
    depot = Depot()
    par_fiche = {}
    for relatif, meta, corps in lues:
        f = par_fiche.setdefault(meta['id'], {
            'id': meta['id'], 'categorie': meta['categorie'], 'module': meta.get('module') or None,
            'audience': meta['audience'], 'permission_requise': meta.get('permission_requise') or None,
            'sensibilite': meta['sensibilite'],
            'dependances': [dict(d, presente=depot.presente(d['genre'], d['reference'])
                                 if d['genre'] in GENRES_DEPOT else None)
                            for d in meta.get('dependances') or []],
            'versions': []})
        type_source, _, ref_source = meta['source'].partition(':')
        source = {'type': type_source, 'reference': ref_source}
        if type_source != 'fonction_sql' and empreinte_fichier(ref_source):
            source['empreinte'] = empreinte_fichier(ref_source)
        version = {'langue': meta['langue'], 'titre': meta['titre'], 'contenu': corps, 'source': source,
                   'decision_requise': meta.get('decision_requise') == 'oui'}
        if meta.get('en_vigueur_le'):
            version['en_vigueur_le'] = meta['en_vigueur_le']
        f['versions'].append(version)
    try:
        commit = subprocess.run(['git', '-C', RACINE, 'rev-parse', 'HEAD'], capture_output=True, text=True,
                                timeout=10).stdout.strip() or None
    except (OSError, subprocess.SubprocessError):
        commit = None
    return {'fiches': list(par_fiche.values()), 'depot': {'commit': commit, 'fiches': len(lues)}}


def texte_demo(lues):
    """La copie démo du répondeur sans IA : les fiches des visiteurs et des clients, telles que dans le dépôt
    (repères {{…}} compris : la démo les remplit avec ses propres tarifs). Les fiches de l'équipe n'y sont pas.
    La classe et la décision requise servent à l'écran de relecture du mode démo (connaissances.js)."""
    donnees = [{'id': meta['id'], 'audience': meta['audience'], 'langue': meta['langue'], 'module': meta.get('module'),
                'titre': meta['titre'], 'sensibilite': meta['sensibilite'],
                'decision_requise': meta.get('decision_requise', 'non') == 'oui', 'contenu': corps}
               for _, meta, corps in sorted(lues, key=lambda x: (x[1]['id'], x[1]['langue']))
               if meta['audience'] in ('public', 'client')]
    return ('/* Généré par outils/goship-ai/connaissances.py demo depuis docs/goship-ai/connaissances/ : ne pas modifier.\n'
            '   Copie de démonstration seulement (répondeur sans IA du mode démo, assets/js/api.js) ; jamais publiée\n'
            '   (outils/ n\'est pas mis en ligne). Ces fiches ne sont PAS forcément validées par le propriétaire. */\n'
            'window.GoshipConnaissancesDemo = ' + json.dumps({'fiches': donnees}, ensure_ascii=False, indent=1) + ';\n')


def texte_publie(lues):
    """Le lot publié avec le site (assets/js/connaissances-lot.js) : stable tant que le texte des fiches,
    leur identité et leurs dépendances ne changent pas (ni commit, ni empreinte des fichiers sources)."""
    donnees = lot(sorted(lues, key=lambda x: (x[1]['id'], x[1]['langue'])))
    for f in donnees['fiches']:
        for v in f['versions']:
            v['source'].pop('empreinte', None)
    donnees['depot'] = {'fiches': len(lues), 'publie': 'assets/js/connaissances-lot.js'}
    return ('/* Généré par outils/goship-ai/connaissances.py demo depuis docs/goship-ai/connaissances/ : ne pas modifier.\n'
            '   Le lot des fiches de l\'assistant, publié avec le site : l\'onglet « Fiches de l\'assistant » du tableau\n'
            '   de bord (connaissances.js) le compare à la base et l\'importe. Importée, une fiche changée attend\n'
            '   l\'approbation d\'une personne : rien n\'est servi aux clients avant. */\n'
            'window.GoshipConnaissancesLot = ' + json.dumps(donnees, ensure_ascii=False, indent=1, sort_keys=True) + ';\n')


def main(arguments):
    if not arguments or arguments[0] not in ('verifier', 'lot', 'demo'):
        print(__doc__)
        return 2
    lues, erreurs = tout_lire()
    if arguments[0] == 'verifier':
        actuel = open(DEMO, encoding='utf-8').read() if os.path.exists(DEMO) else ''
        if not erreurs and actuel != texte_demo(lues):
            erreurs.append('la copie démo n\'est pas à jour : python3 outils/goship-ai/connaissances.py demo')
        publie = open(PUBLIE, encoding='utf-8').read() if os.path.exists(PUBLIE) else ''
        if not erreurs and publie != texte_publie(lues):
            erreurs.append('le lot publié n\'est pas à jour : python3 outils/goship-ai/connaissances.py demo')
        for err in erreurs:
            print('ERREUR  %s' % err)
        print('%d fiche(s), %d erreur(s).' % (len(lues), len(erreurs)))
        return 1 if erreurs else 0
    if arguments[0] == 'demo':
        if erreurs:
            for err in erreurs:
                print('ERREUR  %s' % err, file=sys.stderr)
            return 1
        with open(DEMO, 'w', encoding='utf-8') as f:
            f.write(texte_demo(lues))
        with open(PUBLIE, 'w', encoding='utf-8') as f:
            f.write(texte_publie(lues))
        print('écrit : ' + os.path.relpath(DEMO, RACINE) + ', ' + os.path.relpath(PUBLIE, RACINE))
        return 0
    if erreurs:
        for err in erreurs:
            print('ERREUR  %s' % err, file=sys.stderr)
        return 1
    texte = json.dumps(lot(lues), ensure_ascii=False, indent=1)
    if len(arguments) > 1:
        open(arguments[1], 'w', encoding='utf-8').write(texte + '\n')
    else:
        print(texte)
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
