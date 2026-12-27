# -*- coding: utf-8 -*-
"""L'atelier des modules de formation de GoShip AI (Phase 4, candidat de développement).

Les modules se rédigent dans le dépôt, un fichier JSON par module et par langue, et se relisent par
pull request comme le code :

    docs/goship-ai/formation/<code>.json            (français)
    docs/goship-ai/formation/<code>.<langue>.json   (traduction : en, es, ht)
    docs/goship-ai/formation/brouillons/<code>.<langue>.json
                                                    (brouillon de traduction, 24/12/2026 : jamais
                                                     importé ni copié en démo ; contrôlé seulement)

Un module porte : code, langue, onglet (l'onglet du tableau de bord), permission (celle qu'il faut
pour le suivre), titre, resume, seuil (note de réussite, %), source, et contenu = { lecons:
[{titre, texte}], etapes: [{texte, pourquoi}], scenario: {titre, texte}, questions: [{id, question,
choix, bonne, explication}] }. Un fichier ne déclare JAMAIS de statut : importé, un module est
BROUILLON ; seule l'administration le rend VERIFIE (goship-ai-formation.sql, formation_approuver).
Une valeur qui change (tarif, montant des frais) ne s'écrit pas dans un module.

    python3 outils/goship-ai/formation.py verifier     contrôle les modules et la copie démo (CI)
    python3 outils/goship-ai/formation.py lot          le lot JSON pour formation_importer
    python3 outils/goship-ai/formation.py demo         écrit la copie démo (outils/goship-ai/formation-demo.js)
                                                       et le lot publié (assets/js/formation-lot.js)

La copie démo est générée, jamais écrite à la main ; elle vit sous outils/, que la mise en ligne ne
publie pas (deploy.yml exclut outils/) : le mode démonstration la charge depuis le disque ou un
serveur local seulement. Aucune dépendance hors de la bibliothèque standard ; aucune requête
réseau ; ne lit jamais assets/js/config.js (il contient des clés).

Le lot publié (26/12/2026, décision du propriétaire) : assets/js/formation-lot.js, le même lot que
la commande « lot », généré lui aussi, sous window.GoshipFormationLot. Un script et non un .json : le
.htaccess de goshipexpress.net refuse tout fichier .json sauf version.json (règle de sécurité gardée). Il part en ligne avec le site : l'écran « Modules de formation »
du tableau de bord (assets/js/formation-modules.js) le lit et le transmet à formation_importer, au nom
de la personne connectée. Il ne contient que les modules français approuvables (aucun brouillon de
traduction), aucun statut, aucune donnée de client ni aucun montant. Ses bonnes réponses sont donc
lisibles en ligne, comme dans le dépôt public : la base corrige les questionnaires, mais n'en cache pas
le contenu.
"""
import glob
import json
import os
import re
import sys

RACINE = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DOSSIER = os.path.join(RACINE, 'docs', 'goship-ai', 'formation')
DEMO = os.path.join(RACINE, 'outils', 'goship-ai', 'formation-demo.js')
PUBLIE = os.path.join(RACINE, 'assets', 'js', 'formation-lot.js')
DEBUT_PUBLIE = 'window.GoshipFormationLot = '
BROUILLONS = os.path.join(DOSSIER, 'brouillons')
PERMISSIONS_SQL = os.path.join(RACINE, 'outils', 'supabase-compta.sql')

LANGUES = {'fr', 'en', 'es', 'ht'}
CLES = {'code', 'langue', 'onglet', 'permission', 'titre', 'resume', 'contenu', 'seuil', 'source'}
RE_CODE = re.compile(r'^[a-z][a-z0-9_]{1,30}(\.[a-z][a-z0-9_]{1,30}){1,3}$')
RE_ONGLET = re.compile(r'^[a-z][a-z0-9_-]{0,39}$')
RE_ID = re.compile(r'^[a-z0-9_]{1,30}$')
# Une valeur commerciale ne s'écrit pas dans un module : un montant en dollars ou en pesos
RE_MONTANT = re.compile(r'\d+(?:[.,]\d+)?\s*(?:\$|USD|DOP|HTG|RD\$)')


def permissions_connues():
    """Les permissions de l'administrateur, lues dans permissions_du_role (supabase-compta.sql fait foi
    dans la chaîne) : un module ne peut demander qu'une permission qui existe."""
    texte = open(PERMISSIONS_SQL, encoding='utf-8').read()
    debut = texte.index("when 'admin' then array[")
    fin = texte.index(']', debut)
    return set(re.findall(r"'([a-z_.]+)'", texte[debut + len("when 'admin' then array["):fin]))


def entre(texte, a, b):
    return isinstance(texte, str) and a <= len(texte) <= b


def erreurs_module(m, permissions):
    """Les mêmes contrôles que formation_verifier_contenu et formation_importer (la base les refait)."""
    e = []
    if not isinstance(m, dict) or set(m) - CLES:
        return ['clés permises : ' + ', '.join(sorted(CLES))]
    if not isinstance(m.get('code'), str) or not RE_CODE.match(m['code']):
        e.append('code invalide')
    if m.get('langue', 'fr') not in LANGUES:
        e.append('langue : fr, en, es ou ht')
    if not isinstance(m.get('onglet'), str) or not RE_ONGLET.match(m['onglet']):
        e.append('onglet invalide')
    if m.get('permission') not in permissions:
        e.append('permission inconnue : %s' % m.get('permission'))
    if not entre(m.get('titre'), 3, 120):
        e.append('titre : 3 à 120 signes')
    if not entre(m.get('resume'), 10, 400):
        e.append('resume : 10 à 400 signes')
    if not entre(m.get('source'), 3, 200):
        e.append('source : 3 à 200 signes')
    if not isinstance(m.get('seuil', 80), int) or not 50 <= m.get('seuil', 80) <= 100:
        e.append('seuil : 50 à 100')
    c = m.get('contenu')
    if not isinstance(c, dict) or set(c) - {'lecons', 'etapes', 'scenario', 'questions'}:
        return e + ['contenu : lecons, etapes, scenario, questions']
    lecons, etapes, questions = c.get('lecons'), c.get('etapes'), c.get('questions')
    if not isinstance(lecons, list) or not 1 <= len(lecons) <= 12:
        e.append('de 1 à 12 leçons')
    else:
        for l in lecons:
            if not isinstance(l, dict) or not entre(l.get('titre'), 3, 120) or not entre(l.get('texte'), 10, 2000):
                e.append('leçon : titre (3 à 120) et texte (10 à 2 000)')
    if not isinstance(etapes, list) or not 1 <= len(etapes) <= 20:
        e.append('de 1 à 20 étapes')
    else:
        for x in etapes:
            if not isinstance(x, dict) or not entre(x.get('texte'), 5, 400) or not entre(x.get('pourquoi'), 5, 600):
                e.append('étape : texte (5 à 400) et pourquoi (5 à 600)')
    s = c.get('scenario')
    if s is not None and (not isinstance(s, dict) or not isinstance(s.get('titre'), str)
                          or not entre(s.get('texte'), 10, 2000)):
        e.append('scénario : titre et texte (10 à 2 000)')
    if not isinstance(questions, list) or not 1 <= len(questions) <= 15:
        e.append('de 1 à 15 questions')
    else:
        vus = set()
        for q in questions:
            choix = q.get('choix') if isinstance(q, dict) else None
            ok = (isinstance(q, dict) and isinstance(q.get('id'), str) and RE_ID.match(q['id']) and q['id'] not in vus
                  and entre(q.get('question'), 5, 400) and isinstance(choix, list) and 2 <= len(choix) <= 5
                  and all(entre(x, 1, 200) for x in choix)
                  and isinstance(q.get('bonne'), int) and not isinstance(q.get('bonne'), bool)
                  and 0 <= q['bonne'] < len(choix) and entre(q.get('explication'), 5, 600))
            if not ok:
                e.append('question %s : id unique, question, 2 à 5 choix, bonne (indice), explication'
                         % (q.get('id') if isinstance(q, dict) else '?'))
            else:
                vus.add(q['id'])
    texte = json.dumps(c, ensure_ascii=False) + m.get('titre', '') + m.get('resume', '')
    if RE_MONTANT.search(texte):
        e.append('un montant est écrit dans le module (%s) : une valeur commerciale ne s\'écrit pas'
                 % RE_MONTANT.search(texte).group(0))
    return e


def charger():
    modules = []
    for chemin in sorted(glob.glob(os.path.join(DOSSIER, '*.json'))):
        with open(chemin, encoding='utf-8') as f:
            m = json.load(f)
        nom = os.path.basename(chemin)[:-5]
        attendu = m.get('code', '') + ('' if m.get('langue', 'fr') == 'fr' else '.' + m.get('langue'))
        modules.append((chemin, nom, attendu, m))
    return modules


def erreurs_brouillon(b, fr):
    """Un brouillon de traduction garde les règles du module français : même code, onglet, permission,
    seuil ; autant de leçons, d'étapes et de questions ; mêmes identifiants, même nombre de choix et
    MÊME bonne réponse. Seul le texte change."""
    e = []
    for cle in ('code', 'onglet', 'permission', 'seuil'):
        if b.get(cle) != fr.get(cle):
            e.append('%s différent du module français' % cle)
    cb, cf = b.get('contenu') or {}, fr.get('contenu') or {}
    for cle in ('lecons', 'etapes', 'questions'):
        if len(cb.get(cle) or []) != len(cf.get(cle) or []):
            e.append('nombre de %s différent du module français' % cle)
    if bool(cb.get('scenario')) != bool(cf.get('scenario')):
        e.append('scénario présent d\'un côté seulement')
    for qb, qf in zip(cb.get('questions') or [], cf.get('questions') or []):
        if (qb.get('id'), qb.get('bonne'), len(qb.get('choix') or [])) != (qf.get('id'), qf.get('bonne'), len(qf.get('choix') or [])):
            e.append('question %s : identifiant, bonne réponse ou nombre de choix différents du français' % qf.get('id'))
    if b.get('langue') == 'fr':
        e.append('un brouillon de traduction n\'est pas en français')
    if not str(b.get('source', '')).startswith('Brouillon de traduction'):
        e.append('source : « Brouillon de traduction (…), non relu, de … »')
    return e


def lot():
    return {'modules': [m for _, _, _, m in charger()]}


def texte_demo():
    """La copie démo : les mêmes modules, triés, sous window.GoshipFormationDemo."""
    corps = json.dumps(lot(), ensure_ascii=False, indent=1, sort_keys=True)
    return ('/* Généré par outils/goship-ai/formation.py demo depuis docs/goship-ai/formation/ : ne pas modifier.\n'
            '   Copie de démonstration seulement (mode démo d\'api.js) ; jamais publiée (outils/ n\'est pas mis en ligne).\n'
            '   Ces modules ne sont PAS validés par le propriétaire. */\n'
            'window.GoshipFormationDemo = ' + corps + ';\n')


def texte_publie():
    """Le lot publié : les mêmes modules que la copie démo, triés, sous window.GoshipFormationLot."""
    corps = json.dumps(lot(), ensure_ascii=False, indent=1, sort_keys=True)
    return ('/* Généré par outils/goship-ai/formation.py demo depuis docs/goship-ai/formation/ : ne pas modifier.\n'
            '   Le lot des modules de formation, publié avec le site : l\'écran « Modules de formation » du\n'
            '   tableau de bord (formation-modules.js) le charge et le transmet à formation_importer. Importés,\n'
            '   ces modules sont des BROUILLONS : rien n\'est servi à l\'équipe avant leur approbation. */\n'
            + DEBUT_PUBLIE + corps + ';\n')


def lire_publie():
    """Le lot tel qu'il est publié (pour les bancs) : le JSON qui suit DEBUT_PUBLIE."""
    texte = open(PUBLIE, encoding='utf-8').read()
    debut = texte.index(DEBUT_PUBLIE) + len(DEBUT_PUBLIE)
    return json.loads(texte[debut:texte.rindex(';')])


def verifier():
    permissions = permissions_connues()
    total, mauvais = 0, 0
    codes = {}
    for chemin, nom, attendu, m in charger():
        total += 1
        e = erreurs_module(m, permissions)
        if nom != attendu:
            e.append('le fichier doit s\'appeler %s.json' % attendu)
        cle = (m.get('code'), m.get('langue', 'fr'))
        if cle in codes:
            e.append('module en double : %s' % codes[cle])
        codes[cle] = nom
        if e:
            mauvais += 1
            print('ÉCHEC %s' % os.path.relpath(chemin, RACINE))
            for x in e:
                print('   - ' + x)
    for (code, langue) in codes:
        if langue != 'fr' and (code, 'fr') not in codes:
            mauvais += 1
            print('ÉCHEC %s.%s : traduction sans module français' % (code, langue))
    francais = {m.get('code'): m for _, _, _, m in charger() if m.get('langue', 'fr') == 'fr'}
    brouillons = sorted(glob.glob(os.path.join(BROUILLONS, '*.json')))
    for chemin in brouillons:
        with open(chemin, encoding='utf-8') as f:
            b = json.load(f)
        e = erreurs_module(b, permissions)
        if os.path.basename(chemin) != '%s.%s.json' % (b.get('code'), b.get('langue')):
            e.append('le fichier doit s\'appeler %s.%s.json' % (b.get('code'), b.get('langue')))
        if b.get('code') not in francais:
            e.append('brouillon sans module français')
        else:
            e += erreurs_brouillon(b, francais[b['code']])
        if e:
            mauvais += 1
            print('ÉCHEC %s' % os.path.relpath(chemin, RACINE))
            for x in e:
                print('   - ' + x)
    if any(m.get('source', '').startswith('Brouillon de traduction') for _, _, _, m in charger()):
        mauvais += 1
        print('ÉCHEC un brouillon de traduction est dans docs/goship-ai/formation/ : il serait importé')
    actuel = open(DEMO, encoding='utf-8').read() if os.path.exists(DEMO) else ''
    if actuel != texte_demo():
        mauvais += 1
        print('ÉCHEC la copie démo n\'est pas à jour : python3 outils/goship-ai/formation.py demo')
    publie = open(PUBLIE, encoding='utf-8').read() if os.path.exists(PUBLIE) else ''
    if publie != texte_publie():
        mauvais += 1
        print('ÉCHEC le lot publié n\'est pas à jour : python3 outils/goship-ai/formation.py demo')
    print('%d module(s), %d brouillon(s) de traduction (non importés), %d problème(s)'
          % (total, len(brouillons), mauvais))
    return 1 if mauvais or not total else 0


def main(arguments):
    commande = arguments[0] if arguments else 'verifier'
    if commande == 'verifier':
        return verifier()
    if commande == 'lot':
        sys.stdout.write(json.dumps(lot(), ensure_ascii=False) + '\n')
        return 0
    if commande == 'demo':
        with open(DEMO, 'w', encoding='utf-8') as f:
            f.write(texte_demo())
        print('écrit : ' + os.path.relpath(DEMO, RACINE))
        os.makedirs(os.path.dirname(PUBLIE), exist_ok=True)
        with open(PUBLIE, 'w', encoding='utf-8') as f:
            f.write(texte_publie())
        print('écrit : ' + os.path.relpath(PUBLIE, RACINE))
        return 0
    print(__doc__)
    return 2


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
