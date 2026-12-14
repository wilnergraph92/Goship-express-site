#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Goship Express — restaurer UNE FOIS la vraie sauvegarde de production dans le PROJET D'ESSAI.

    Lancé seulement par le workflow « Restauration de la production (essai) »
    (.github/workflows/restauration-production-essai.yml), jamais en local.

Autorisé par la CEO le 14/12/2026 (« restaurer une fois la vraie sauvegarde de production dans
un projet Supabase temporaire » ; « j'accepte d'utiliser le projet d'essai goship-repetition-essai,
et de le vider avant et après »). Ce que l'essai mesure : la durée réelle de restauration (RTO
de la base) d'une vraie sauvegarde de production dans un vrai projet Supabase hébergé.

La base de production n'est JAMAIS jointe : on relit seulement la dernière sauvegarde chiffrée de
la destination A (Backblaze), comme la restauration d'épreuve de chaque nuit.

  1. Garde-fous : l'adresse est celle du projet d'essai (référence attendue, jamais celle de la
     production), l'adresse de production n'est pas dans l'environnement, et le projet ne porte
     que des données d'essai (20 comptes au plus, 20 colis au plus).
  2. Projet VIDÉ (mêmes instructions que restauration-hebergee.py : tâches pg_cron goship-*,
     schéma communication_edge, objets du schéma public), puis comptes d'essai effacés.
  3. verifier-sauvegarde.sh avec la clé, puis restaurer.sh (RESTORE_TARGET=staging), puis
     verifier-restauration.sh (lecture seule) avec le manifeste. Chaque durée est mesurée.
  4. Pendant tout ce temps : aucune tâche pg_cron, et aucune requête sortante (pg_net).
     La chaîne de migrations n'est PAS rejouée : elle recréerait les tâches pg_cron, qui
     pourraient, avec des données réelles, interroger un fournisseur (accusés de réception
     des push, par exemple). Sa durée est connue par la répétition générale.
  5. TOUJOURS, même après un échec : projet vidé de nouveau, comptes effacés, et la preuve
     qu'il ne reste aucune donnée de client (aucune table dans public, aucun compte).

Rien n'est affiché qui vienne des données : des nombres, des durées, des messages des scripts
(les lignes d'erreur de PostgreSQL sont épurées de leurs valeurs). Le dépôt est public, et
ses journaux aussi.
"""
import importlib.util
import os
import re
import subprocess
import sys
import tempfile
import time

ICI = os.path.dirname(os.path.abspath(__file__))
sys.dont_write_bytecode = True
_spec = importlib.util.spec_from_file_location('heberge', os.path.join(ICI, 'restauration-hebergee.py'))
H = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(H)
P = H.P
verifier = P.verifier

PRODUCTION_REF = H.PRODUCTION_REF
MAX_ESSAI = 20

# Effacer les comptes d'essai (cascade : identités, sessions, facteurs) ; le schéma auth reste
EFFACER_COMPTES = 'delete from auth.users;'
COMPTES = 'select (select count(*) from auth.users) || \' \' || (select count(*) from auth.identities);'
TACHES = 'select count(*) from cron.job;'


def epurer(texte, url):
    """Une sortie de script, sans l'adresse ni aucune valeur venue des données."""
    propres = []
    for l in texte.splitlines():
        l = l.replace(url, '<adresse>')
        if re.match(r'\s*(DETAIL|CONTEXT|LINE \d+|HINT|QUERY)\b', l) or 'DETAIL:' in l:
            propres.append('       (ligne de détail de PostgreSQL masquée)')
            continue
        l = re.sub(r'postgres(ql)?://\S+', '<adresse>', l)
        l = re.sub(r'[\w.+-]+@[\w-]+\.[\w.-]+', '<adresse e-mail>', l)
        l = re.sub(r"'[^']*'", "'…'", l)
        l = re.sub(r'=\([^)]*\)', '=(…)', l)
        propres.append(l[:200])
    return '\n'.join(propres)


def montrer(nom, texte, url):
    for l in epurer(texte.strip(), url).splitlines():
        print('       %s : %s' % (nom, l))


class Epure(H.Heberge):
    """Le projet d'essai, dont les messages d'erreur sont épurés avant d'être affichés."""

    def _psql(self, args, entree=None):
        r = super()._psql(args, entree)
        r.stderr = epurer(r.stderr, self.url)
        return r


def main():
    url = os.environ.get('ESSAI_HEBERGE_DB_URL', '')
    ref = os.environ.get('ESSAI_HEBERGE_REF', '')
    dossier = os.environ.get('SAUVEGARDE_DOSSIER', '')
    nom = os.environ.get('SAUVEGARDE_NOM', '')
    cle = os.environ.get('RESTAURATION_CLE_FICHIER', '')
    telechargement = int(os.environ.get('TELECHARGEMENT', '0') or 0)
    if not (url and ref and dossier and nom and cle):
        raise SystemExit('ESSAI_HEBERGE_DB_URL, ESSAI_HEBERGE_REF, SAUVEGARDE_DOSSIER, SAUVEGARDE_NOM et '
                         'RESTAURATION_CLE_FICHIER sont obligatoires.')
    if PRODUCTION_REF in url or PRODUCTION_REF in ref:
        raise SystemExit('REFUS : cette adresse est celle de la PRODUCTION.')
    if ref not in url:
        raise SystemExit('REFUS : l’adresse ne porte pas la référence du projet d’essai attendue.')
    if os.environ.get('SUPABASE_DB_URL'):
        raise SystemExit('REFUS : l’adresse de la production est dans l’environnement ; elle n’a rien à y faire.')
    if not re.match(r'^goship-\d{4}-\d{2}-\d{2}T(\d{4}|\d{6})Z$', nom):
        raise SystemExit('Nom de sauvegarde invalide.')

    print('Restauration de la vraie sauvegarde %s dans le projet d’essai %s (jamais la production)' % (nom, ref))
    h = Epure(url)

    def compter(table):
        return int(h.sql("select case when to_regclass('%s') is null then 0 else "
                         "(xpath('/row/n/text()', query_to_xml('select count(*) as n from %s', false, true, '')))[1]"
                         "::text::int end;" % (table, table)))

    avant = [compter('public.colis'), compter('public.clients'), compter('auth.users')]
    print('  avant : %d colis, %d clients, %d comptes (données d’essai de la répétition)' % tuple(avant))
    verifier('le projet ne porte que des données d’essai (%d au plus de chaque)' % MAX_ESSAI,
             all(n <= MAX_ESSAI for n in avant), True)
    if not P.R[-1]:
        raise SystemExit('Arrêt : trop de données pour un projet d’essai ; rien n’est vidé ni restauré.')
    sorties_avant = h.sql(H.SORTIES)

    def vider(moment):
        h.script(H.VIDER)
        h.sql(EFFACER_COMPTES)
        verifier('%s : aucune table, vue, séquence, fonction ni tâche goship-* dans public' % moment,
                 h.sql(H.RESTE), '0')
        verifier('%s : aucun compte, aucune identité' % moment, h.sql(COMPTES), '0 0')
        verifier('%s : aucune tâche pg_cron' % moment, h.sql(TACHES), '0')

    travail = tempfile.mkdtemp(prefix='goship-prod-essai-')
    os.chmod(travail, 0o700)
    durees = {}
    try:
        print('\n1. Projet d’essai vidé avant la restauration')
        vider('avant')
        if not all(P.R):
            raise SystemExit('Arrêt : le projet n’est pas vide.')

        print('\n2. Vérification de la sauvegarde (empreintes, déchiffrement, relecture)')
        t0 = time.time()
        code, sortie = H.lancer('verifier-sauvegarde.sh', [dossier, nom, cle], {})
        durees['verification'] = time.time() - t0
        montrer('verifier-sauvegarde.sh', sortie, url)
        verifier('la sauvegarde est intacte et se déchiffre', code, 0)
        if code:
            raise SystemExit('Arrêt : sauvegarde non vérifiée.')

        print('\n3. restaurer.sh dans le projet d’essai')
        t1 = time.time()
        code, sortie = H.lancer('restaurer.sh', [dossier, nom, cle],
                                {'RESTORE_TARGET': 'staging', 'CIBLE_DB_URL': url})
        durees['restauration'] = time.time() - t1
        montrer('restaurer.sh', sortie, url)
        verifier('restaurer.sh réussit (lignes identiques au manifeste)',
                 (code, 'identiques au manifeste' in sortie), (0, True))
        if code:
            raise SystemExit('Arrêt : restauration en échec.')

        print('\n4. verifier-restauration.sh (lecture seule) avec le manifeste')
        manifeste = os.path.join(travail, 'manifeste.json')
        subprocess.run(['age', '-d', '-i', cle, '-o', manifeste, os.path.join(dossier, nom + '.manifeste.json.age')],
                       check=True, capture_output=True)
        t2 = time.time()
        code, sortie = H.lancer('verifier-restauration.sh', [manifeste], {'CIBLE_DB_URL': url})
        durees['validation'] = time.time() - t2
        montrer('verifier-restauration.sh', sortie, url)
        verifier('la base restaurée passe la vérification (tables, fonctions, contraintes, verrous, '
                 'données, séquences, comptes)', code, 0)

        print('\n5. Rien n’est parti du projet')
        verifier('aucune tâche pg_cron pendant l’essai', h.sql(TACHES), '0')
        verifier('aucune requête sortante créée par pg_net pendant l’essai', h.sql(H.SORTIES), sorties_avant)
    finally:
        print('\n6. Projet d’essai vidé après la restauration (toujours, même après un échec)')
        try:
            vider('après')
            verifier('après : plus aucune table colis ni clients', (compter('public.colis'), compter('public.clients'),
                                                                   h.sql("select to_regclass('public.colis') is null;")),
                     (0, 0, 't'))
        finally:
            for f in os.listdir(travail):
                os.remove(os.path.join(travail, f))
            os.rmdir(travail)

    total = telechargement + sum(durees.values())
    rapport = [
        'RESTORE:           %s   vraie sauvegarde %s, projet d’essai %s, RESTORE_TARGET=staging'
        % ('OK' if all(P.R) else 'FAIL', nom, ref),
        'RESTORE DURATION:  %d s (téléchargement %d s + vérification/déchiffrement %d s + restauration %d s '
        '+ validation %d s ; chaîne non rejouée)'
        % (total, telechargement, durees.get('verification', 0), durees.get('restauration', 0),
           durees.get('validation', 0)),
        'BACKUP AGE (RPO):  %d min au moment de la vérification' % ((time.time() - P_prise(nom)) / 60),
        'PROJET APRÈS:      vidé (aucune table dans public, aucun compte, aucune tâche pg_cron)',
        'FINAL RESULT:      %s (%d/%d vérifications)' % ('PASS' if all(P.R) else 'FAIL', sum(P.R), len(P.R)),
    ]
    print('\n' + '\n'.join(rapport))
    resume = os.environ.get('GITHUB_STEP_SUMMARY')
    if resume:
        with open(resume, 'a', encoding='utf-8') as f:
            f.write('### Restauration de la vraie sauvegarde `%s` dans le projet d’essai\n```\n%s\n```\n'
                    % (nom, '\n'.join(rapport)))
    sys.exit(0 if P.R and all(P.R) else 1)


def P_prise(nom):
    """L'heure de la sauvegarde, lue dans son nom (UTC)."""
    import datetime
    m = re.match(r'goship-(\d{4}-\d\d-\d\d)T(\d\d)(\d\d)(\d\d)?Z$', nom)
    d = datetime.datetime.strptime(m.group(1) + m.group(2) + m.group(3) + (m.group(4) or '00'), '%Y-%m-%d%H%M%S')
    return d.replace(tzinfo=datetime.timezone.utc).timestamp()


if __name__ == '__main__':
    main()
