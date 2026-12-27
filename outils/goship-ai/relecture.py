# -*- coding: utf-8 -*-
"""Le document de relecture du propriétaire (GoShip AI, Phases 2 et 4).

Une fiche de connaissance ou un module de formation ne se valide qu'après que le propriétaire en a lu
le contenu : textes, étapes, scénario, questions ET bonnes réponses. Ce script met tout ce contenu,
tel qu'il est dans le dépôt, dans un seul document lisible, avec l'empreinte SHA-256 de chaque
fichier : une validation désigne ainsi la version exacte qui a été lue. Un fichier changé après la
relecture a une autre empreinte, et sa validation ne vaut plus.

    python3 outils/goship-ai/relecture.py             écrit docs/goship-ai/GOSHIP-AI-RELECTURE-PROPRIETAIRE.md
    python3 outils/goship-ai/relecture.py verifier    dit si le document est à jour (0 = oui)

Ce script ne valide rien, n'écrit dans aucune base et ne fait aucune requête réseau. Il ne lit jamais
assets/js/config.js.
"""
import hashlib
import os
import sys

ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, ICI)
import connaissances as C  # noqa: E402
import formation as F  # noqa: E402

RACINE = C.RACINE
SORTIE = os.path.join(RACINE, 'docs', 'goship-ai', 'GOSHIP-AI-RELECTURE-PROPRIETAIRE.md')

SENSIBILITES = {
    'guide': 'guide (approuvé par l\'administration)',
    'procedure': 'procédure (approuvée par l\'administration, pas par celui qui la soumet)',
    'client': 'client (approuvée par l\'administration)',
    'sensible': 'SENSIBLE (approuvée par le titulaire propriétaire seul, code de double '
                'authentification, motif et référence de décision)',
}
AUDIENCES = {'public': 'tout le monde', 'client': 'les clients connectés', 'interne': 'l\'équipe'}


def empreinte(chemin):
    return hashlib.sha256(open(chemin, 'rb').read()).hexdigest()


def citer(texte):
    """Un texte en citation Markdown, ligne par ligne (les lignes vides restent dans la citation)."""
    return '\n'.join('> ' + l if l else '>' for l in texte.strip().split('\n'))


def section_fiches():
    lues, erreurs = C.tout_lire()
    l = ['## 1. Les fiches de connaissance (%d)' % len(lues), '',
         'Une fiche est ce que l\'assistant a le droit de dire. Les mots entre doubles accolades '
         '(`{{tarif_par_livre}}`) ne sont pas des valeurs écrites : l\'assistant les lit dans la base au '
         'moment de répondre (le tarif en vigueur, promotion comprise). Le texte ne contient donc aucun '
         'prix ; c\'est la phrase autour que vous validez.', '']
    if erreurs:
        l += ['**Attention : l\'atelier signale des erreurs ; ne validez pas avant leur correction.**', '']
        l += ['- ' + e for e in erreurs] + ['']
    for n, (relatif, meta, corps) in enumerate(lues, 1):
        chemin = os.path.join(RACINE, relatif)
        l += ['### 1.%d %s' % (n, meta.get('titre')), '',
              '| | |', '|---|---|',
              '| Identifiant | `%s` (langue : %s) |' % (meta.get('id'), meta.get('langue')),
              '| Qui la lit | %s |' % AUDIENCES.get(meta.get('audience'), meta.get('audience')),
              '| Classe | %s |' % SENSIBILITES.get(meta.get('sensibilite'), meta.get('sensibilite')),
              '| Décision du propriétaire requise | %s |' % ('**oui**' if meta.get('decision_requise') == 'oui'
                                                             else 'non'),
              '| Fichier | `%s` |' % relatif,
              '| Empreinte SHA-256 | `%s` |' % empreinte(chemin), '',
              citer(corps), '']
    return l


def section_modules():
    modules = F.charger()
    l = ['## 2. Les modules de formation de l\'équipe (%d)' % len(modules), '',
         'Un module se suit dans le tableau de bord (Apprendre, Guider, S\'entraîner). La base corrige les '
         'réponses ; la bonne réponse de chaque question est marquée ci-dessous **(bonne réponse)**. '
         'Les employés ne voient jamais ces marques avant d\'avoir répondu.', '']
    for n, (chemin, _, _, m) in enumerate(modules, 1):
        c = m.get('contenu') or {}
        l += ['### 2.%d %s' % (n, m.get('titre')), '',
              '| | |', '|---|---|',
              '| Code | `%s` (langue : %s) |' % (m.get('code'), m.get('langue', 'fr')),
              '| Onglet du tableau de bord | %s |' % m.get('onglet'),
              '| Permission pour le suivre | `%s` |' % m.get('permission'),
              '| Note de réussite | %s %% |' % m.get('seuil'),
              '| Sources | %s |' % m.get('source'),
              '| Fichier | `%s` |' % os.path.relpath(chemin, RACINE),
              '| Empreinte SHA-256 | `%s` |' % empreinte(chemin), '',
              '*%s*' % m.get('resume'), '', '#### Leçons', '']
        for lecon in c.get('lecons') or []:
            l += ['**%s.** %s' % (lecon.get('titre'), lecon.get('texte')), '']
        l += ['#### Étapes guidées', '']
        for i, e in enumerate(c.get('etapes') or [], 1):
            l += ['%d. %s  ' % (i, e.get('texte')), '   *Pourquoi :* %s' % e.get('pourquoi')]
        l += ['']
        s = c.get('scenario') or {}
        if s:
            l += ['#### Scénario d\'entraînement', '', '**%s.** %s' % (s.get('titre'), s.get('texte')), '']
        l += ['#### Questions', '']
        for i, q in enumerate(c.get('questions') or [], 1):
            l += ['%d. %s' % (i, q.get('question'))]
            for j, choix in enumerate(q.get('choix') or []):
                l += ['   - %s%s' % (choix, ' **(bonne réponse)**' if j == q.get('bonne') else '')]
            l += ['   - *Explication donnée après la réponse :* %s' % q.get('explication')]
        l += ['']
    return l


def document():
    l = ['# GoShip AI — Relecture du propriétaire : fiches et modules', '',
         '> **Généré** par `python3 outils/goship-ai/relecture.py` à partir des fichiers du dépôt : ne pas '
         'modifier à la main. Ce document ne valide rien. Il rassemble tout ce que l\'assistant dirait '
         '(fiches) et tout ce que l\'équipe apprendrait (modules), pour que le propriétaire le lise avant de '
         'décider.', '',
         '## Comment valider', '',
         '1. Lisez chaque fiche et chaque module. Notez ce qui est faux, incomplet ou mal dit : il sera '
         'corrigé dans le dépôt, et ce document régénéré (les empreintes changent).',
         '2. Donnez votre décision par écrit, élément par élément ou en bloc : « validé », « à corriger : … » '
         'ou « refusé ». Une validation désigne l\'empreinte lue : un fichier modifié ensuite doit être relu.',
         '3. Nommez la base où la validation s\'enregistre. Une validation ne vaut que pour la base où elle '
         'est faite (projet d\'essai E, puis production quand elle sera autorisée). Sur le projet d\'essai E, '
         'App Intelligence n\'est pas installée : une fiche **sensible** n\'y peut pas être approuvée.',
         '4. Une fiche sensible avec « décision du propriétaire requise » demande en plus la référence d\'une '
         'décision écrite (par exemple la décision du 01/12/2026 sur la promotion du transport).', '']
    l += section_fiches() + section_modules()
    return '\n'.join(l).rstrip() + '\n'


def main(arguments):
    commande = arguments[0] if arguments else 'ecrire'
    texte = document()
    if commande == 'verifier':
        actuel = open(SORTIE, encoding='utf-8').read() if os.path.exists(SORTIE) else ''
        if actuel != texte:
            print('Le document de relecture n\'est pas à jour : python3 outils/goship-ai/relecture.py')
            return 1
        print('Document de relecture à jour.')
        return 0
    if commande == 'ecrire':
        with open(SORTIE, 'w', encoding='utf-8') as f:
            f.write(texte)
        print('écrit : ' + os.path.relpath(SORTIE, RACINE))
        return 0
    print(__doc__)
    return 2


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
