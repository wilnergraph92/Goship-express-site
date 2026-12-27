#!/usr/bin/env python3
# =============================================================================
# Goship Express — version.json : ce qui est en ligne, pour signaler les mises à jour
#
# Appelé par .github/workflows/deploy.yml sur la copie publiée (_site), jamais sur
# le dépôt. Écrit _site/version.json :
#
#   { "site":      empreinte du commit publié (12 signes),
#     "publie_le": date et heure de la mise en ligne (UTC),
#     "bureau":    la dernière version publiée de l'application de bureau, ou null :
#                  { "version": "1.0.2",
#                    "page":    la page de la publication GitHub (tous les fichiers),
#                    "fichiers": { "macos-x64": …, "macos-arm64": …, "windows-x64": … } } }
#
# Le tableau de bord (admin.js, « Les mises à jour ») le relit : un site changé depuis
# l'ouverture de la page → bandeau « Actualiser » ; dans l'application de bureau, une
# version plus récente que celle installée → bandeau « Télécharger ».
#
# La version de l'application vient des publications GitHub (« Releases ») dont
# l'étiquette est bureau-vX.Y.Z, posées par .github/workflows/bureau.yml : jamais
# une version annoncée avant que ses installateurs existent. Liste illisible ou vide :
# "bureau": null, et le tableau de bord ne propose rien.
#
#   python3 outils/production/version_publiee.py _site [publications.json]
#   python3 outils/production/version_publiee.py --essai      (vérifications)
# =============================================================================
import datetime
import json
import os
import re
import sys

ETIQUETTE = re.compile(r'^bureau-v(\d+)\.(\d+)\.(\d+)$')
# Le nom des installateurs (package.json, artifactName) : GoShip-Express-1.0.1-macos-x64.dmg,
# GoShip-Express-Setup-1.0.1-windows-x64.exe
FICHIERS = {
    'macos-x64': re.compile(r'-macos-x64\.dmg$'),
    'macos-arm64': re.compile(r'-macos-arm64\.dmg$'),
    'windows-x64': re.compile(r'-windows-x64\.exe$'),
}


def derniere_application(publications):
    """La publication bureau-vX.Y.Z la plus récente (par numéro, pas par date)."""
    meilleure, cle = None, None
    for p in publications if isinstance(publications, list) else []:
        if not isinstance(p, dict) or p.get('draft') or p.get('prerelease'):
            continue
        m = ETIQUETTE.match(str(p.get('tag_name', '')))
        if not m:
            continue
        numero = tuple(int(x) for x in m.groups())
        if cle is None or numero > cle:
            meilleure, cle = p, numero
    if meilleure is None:
        return None
    fichiers = {}
    for a in meilleure.get('assets') or []:
        adresse = str(a.get('browser_download_url', ''))
        if not adresse.startswith('https://github.com/'):
            continue
        for nom, motif in FICHIERS.items():
            if motif.search(str(a.get('name', ''))):
                fichiers[nom] = adresse
    page = str(meilleure.get('html_url', ''))
    return {
        'version': '%d.%d.%d' % cle,
        'page': page if page.startswith('https://github.com/') else None,
        'fichiers': fichiers,
    }


def contenu(sha, publications, maintenant):
    return {
        'site': (sha or 'inconnu')[:12],
        'publie_le': maintenant.strftime('%Y-%m-%dT%H:%M:%SZ'),
        'bureau': derniere_application(publications),
    }


def essai():
    pub = [
        {'tag_name': 'bureau-v1.0.1', 'html_url': 'https://github.com/o/r/releases/tag/bureau-v1.0.1',
         'assets': [{'name': 'GoShip-Express-1.0.1-macos-x64.dmg',
                     'browser_download_url': 'https://github.com/o/r/releases/download/bureau-v1.0.1/a.dmg'}]},
        {'tag_name': 'bureau-v1.0.10', 'html_url': 'https://github.com/o/r/releases/tag/bureau-v1.0.10',
         'assets': [{'name': 'GoShip-Express-1.0.10-macos-x64.dmg',
                     'browser_download_url': 'https://github.com/o/r/releases/download/bureau-v1.0.10/x.dmg'},
                    {'name': 'GoShip-Express-1.0.10-macos-arm64.dmg',
                     'browser_download_url': 'https://github.com/o/r/releases/download/bureau-v1.0.10/m.dmg'},
                    {'name': 'GoShip-Express-Setup-1.0.10-windows-x64.exe',
                     'browser_download_url': 'https://github.com/o/r/releases/download/bureau-v1.0.10/w.exe'},
                    {'name': 'piege-macos-x64.dmg', 'browser_download_url': 'http://ailleurs.example/p.dmg'}]},
        {'tag_name': 'bureau-v2.0.0', 'draft': True},
        {'tag_name': 'bureau-v3.0.0', 'prerelease': True},
        {'tag_name': 'autre-v9.9.9'},
    ]
    t = datetime.datetime(2026, 12, 2, 23, 5, 0)
    c = contenu('25f52f8638b2bba07ee09c1b6fa33f2d45a1ff79', pub, t)
    verifs = [
        ('empreinte du site, 12 signes', c['site'], '25f52f8638b2'),
        ('date de mise en ligne', c['publie_le'], '2026-12-02T23:05:00Z'),
        ('1.0.10 passe avant 1.0.1 ; brouillon et préversion ignorés', c['bureau']['version'], '1.0.10'),
        ('les trois installateurs, aucune adresse hors de GitHub', sorted(c['bureau']['fichiers']),
         ['macos-arm64', 'macos-x64', 'windows-x64']),
        ('le .dmg Intel', c['bureau']['fichiers']['macos-x64'],
         'https://github.com/o/r/releases/download/bureau-v1.0.10/x.dmg'),
        ('aucune publication : bureau null', contenu('abc', [], t)['bureau'], None),
        ('liste illisible : bureau null', contenu('abc', {'message': 'Not Found'}, t)['bureau'], None),
    ]
    rates = 0
    for titre, obtenu, attendu in verifs:
        bon = obtenu == attendu
        rates += not bon
        print('  %s %s' % ('OK  ' if bon else 'RATÉ', titre) + ('' if bon else ' : %r (attendu %r)' % (obtenu, attendu)))
    print('%d vérifications, %d ratée(s)' % (len(verifs), rates))
    return 1 if rates else 0


def main(arguments):
    if arguments[:1] == ['--essai']:
        return essai()
    if not arguments:
        print(__doc__ or 'usage : version_publiee.py _site [publications.json]')
        return 2
    site = arguments[0]
    publications = []
    if len(arguments) > 1:
        try:
            with open(arguments[1], encoding='utf-8') as f:
                publications = json.load(f)
        except (OSError, ValueError):
            publications = []
    c = contenu(os.environ.get('GITHUB_SHA', ''), publications, datetime.datetime.now(datetime.timezone.utc))
    with open(os.path.join(site, 'version.json'), 'w', encoding='utf-8') as f:
        json.dump(c, f, ensure_ascii=False, indent=1)
        f.write('\n')
    print('version.json : site %s, application %s' % (
        c['site'], c['bureau']['version'] if c['bureau'] else '(aucune publiée)'))
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
