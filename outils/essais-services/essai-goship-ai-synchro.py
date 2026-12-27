# -*- coding: utf-8 -*-
"""Éprouve la Phase 6 de GoShip AI, incréments 1 (la DÉTECTION des changements de connaissance), 2
(les changements et les propositions notés dans une base jetable), 3 (contrôles, recherche, envoi
éteint) et 4 (surveillance et retour arrière).

outils/goship-ai/synchro.py (candidat de développement ; autorisation du 16/12/2026 : « commencer la
Phase 6 », sur la CI et des bases jetables seulement). Le moteur compare deux états du dépôt, trouve
les fiches et les modules de formation touchés, classe l'impact et prépare des propositions DRAFT.
Il n'écrit rien ailleurs que dans son rapport.

  A. garde-fous : le moteur n'importe aucun module réseau, ne lit jamais config.js, ne lance que git ;
     le workflow connaissances.yml n'a aucun secret, aucune écriture, aucune adresse de projet ;
  B. le dépôt réel : un état comparé à lui-même ne change rien ; la carte des dépendances couvre
     toutes les fiches et tous les modules ;
  C. un changement simulé de chaque catégorie (critères P6-1 et P6-2 du plan) : onglet ajouté ou
     retiré, fonction renommée, tarif changé (SQL et copie démo), permission ajoutée à un rôle,
     colonne retirée, texte retiré, procédure, page légale, fonction Edge, fiche modifiée,
     commentaire seul ;
  D. le catalogue PostgreSQL avant / après, relevé sur une base JETABLE (toute la chaîne et
     GoShip AI) : fonction renommée, colonne supprimée, droit ouvert, règle d'accès changée ;
     les fiches touchées sont trouvées par le moteur ; le moteur n'a rien écrit dans la base ;
  E. incrément 2, sur une base JETABLE neuve (goship-ai-synchro.sql) : le rôle technique
     goship_connaissances_synchro note un changement et ses propositions, et rien d'autre ; la base
     ne baisse jamais une décision requise, refuse ce qui n'est pas du moteur, garde tout immuable ;
     l'équipe lit et traite (une règle métier ne se ferme qu'avec une version « décision requise » ou
     la référence d'une décision écrite) ; aucune version n'est jamais publiée. Incrément 3 : une
     version qui échoue aux contrôles automatiques ne ferme pas une proposition ; l'envoi
     (noter_changement.py) éprouvé contre cette base jetable : postgres refusé, environnements hors de
     la liste refusés, rôle sans connexion, noté une fois ;
  F. incrément 3 : la non-régression de la recherche (comparaison de deux relevés, avis, résumé, vrai
     relevé de l'arbre de travail et de HEAD sur des bases jetables) ;
  G. incrément 4, sur une base JETABLE neuve : la surveillance (fiche suspendue par une fonction
     renommée puis rétablie, fiche en conflit, proposition ancienne, fiche non revue, droits, aucune
     écriture) et le retour arrière d'une fiche (nouvelle version, autre approbateur, rien d'effacé).

    python3 outils/essais-services/essai-goship-ai-synchro.py
    python3 outils/essais-services/essai-goship-ai-synchro.py --catalogue REF SORTIE.json
        (pour la CI : le relevé du catalogue d'une référence Git, sur une base jetable)
    python3 outils/essais-services/essai-goship-ai-synchro.py --recherche REF SORTIE.json
        (pour la CI : le jeu de questions de référence rejoué sur les fiches d'une référence Git)
"""
import importlib.util
import io
import json
import os
import re
import shutil
import subprocess
import sys
import tarfile
import tempfile

ICI = os.path.dirname(os.path.abspath(__file__))
RACINE = os.path.dirname(os.path.dirname(ICI))
sys.dont_write_bytecode = True


def charger(nom, chemin):
    spec = importlib.util.spec_from_file_location(nom, chemin)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


MOTEUR = os.path.join(RACINE, 'outils', 'goship-ai', 'synchro.py')
QUESTIONS = os.path.join(RACINE, 'docs', 'goship-ai', 'connaissances', 'questions-reference.json')
WORKFLOW = os.path.join(RACINE, '.github', 'workflows', 'connaissances.yml')
WORKFLOW_ENVOI = os.path.join(RACINE, '.github', 'workflows', 'connaissances-envoi.yml')
ENVOI = os.path.join(RACINE, 'outils', 'goship-ai', 'noter_changement.py')
Y = charger('synchro', MOTEUR)
IA = ['noyau', 'connaissances', 'donnees', 'formation', 'client', 'synchro']
# Les lignes de chaque table publique (nombre et contenu), en une empreinte
LIGNES = r"""
create or replace function pg_temp.lignes() returns text language plpgsql as $f$
declare t record; v text; s text := '';
begin
  for t in select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r'
            order by relname loop
    execute format('select count(*) || $q$:$q$ || md5(coalesce(string_agg(x::text, $q$|$q$ order by x::text), $q$$q$)) '
                   'from public.%I x', t.relname) into v;
    s := s || t.relname || '=' || v || ';';
  end loop;
  return md5(s);
end $f$;
select pg_temp.lignes();"""

RESULTATS = []


def verifier(titre, obtenu, attendu):
    bon = obtenu == attendu
    texte = str(obtenu)
    print('  %s %-70s %s' % ('OK  ' if bon else 'RATÉ', titre, texte if len(texte) < 50 else texte[:47] + '…'))
    if not bon:
        print('       attendu : %s' % (attendu,))
    RESULTATS.append(bon)
    return bon


# ---------------------------------------------------------------------------------------------
# Les états simulés : une copie en mémoire du dépôt, modifiée à la main
# ---------------------------------------------------------------------------------------------
def depot_en_memoire():
    l = Y.Lecteur()
    return {c: l.lire(c) for c in l.liste() if Y.surveille(c)}


def modifie(base, chemin, avant, apres, compte=1):
    fichiers = dict(base)
    texte = fichiers[chemin]
    assert avant in texte, (chemin, avant)
    fichiers[chemin] = texte.replace(avant, apres, compte)
    return fichiers


def rapport(base, fichiers):
    a, b = Y.LecteurMemoire(base, 'avant'), Y.LecteurMemoire(fichiers, 'apres')
    return Y.analyser(Y.comparer(Y.etat(a), Y.etat(b)), Y.carte(b), 'avant', 'apres')


def cles(r):
    return sorted((c['categorie'], c['genre'], c['reference'], c['nature']) for c in r['changements'])


def props(r):
    return {(p['type'], p['id']): p for p in r['propositions']}


def bloc_fonction(texte, nom):
    """Le texte de la DERNIÈRE définition de public.<nom> dans un fichier."""
    debut = [m.start() for m in re.finditer(r'create\s+or\s+replace\s+function\s+public\.%s\s*\(' % nom, texte, re.I)][-1]
    return Y._corps_fonction(texte, debut)


# ---------------------------------------------------------------------------------------------
# La base jetable (section D et mode --catalogue)
# ---------------------------------------------------------------------------------------------
def base_jetable():
    G = charger('essai_goship_ai', os.path.join(ICI, 'essai-goship-ai.py'))
    S, D = G.S, G.D
    db = S.Base()
    db._psql(db.su, 'postgres', 'drop role if exists goship_assistant; drop role if exists goship_assistant_visiteur; '
                                'drop role if exists goship_connaissances_import; drop role if exists goship_connaissances_synchro; '
                                'drop role if exists faux_postgres;')
    db.sql(S.DOUBLURES)
    db.sql(D.DOUBLURE_MFA)
    return db, S


def installer(db, S, lire):
    """Toute la chaîne de migrations.txt puis GoShip AI, lus par lire(chemin) (une référence Git ou
    l'arbre de travail). Les brouillons hors de la chaîne ne sont jamais installés."""
    dossier = os.path.join(S.TRAVAIL, 'synchro-source')
    os.makedirs(dossier, exist_ok=True)
    liste = lire('outils/migrations.txt') or ''
    chemins = ['outils/' + l.strip() for l in liste.splitlines() if l.strip() and not l.strip().startswith('#')]
    chemins += ['outils/goship-ai/sql/goship-ai-%s.sql' % n for n in IA]
    installes = []
    for c in chemins:
        texte = lire(c)
        if texte is None:
            continue
        copie = os.path.join(dossier, os.path.basename(c))
        open(copie, 'w', encoding='utf-8').write(texte)
        db.fichier(copie)
        installes.append(c)
    return installes


def releve(db):
    return json.loads(db.sql(Y.REQUETE_CATALOGUE).splitlines()[-1])


def catalogue_de(ref, sortie):
    """Mode CI : le relevé du catalogue d'une référence Git sur une base jetable, écrit dans sortie.
    Si la chaîne de cette référence ne s'installe pas, le relevé porte l'erreur (le job continue)."""
    lecteur = Y.Lecteur(None if ref in ('.', 'travail') else ref)
    db, S = base_jetable()
    try:
        n = installer(db, S, lecteur.lire)
        donnees = releve(db)
        donnees['_releve'] = {'ref': lecteur.nom(), 'fichiers': len(n)}
    except SystemExit as e:
        donnees = {'_releve': {'ref': lecteur.nom(), 'erreur': str(e)[:500]}}
    json.dump(donnees, open(sortie, 'w', encoding='utf-8'), ensure_ascii=False)
    print('catalogue de %s : %s' % (lecteur.nom(), 'erreur' if 'erreur' in donnees['_releve'] else
                                    '%d fonctions, %d colonnes' % (len(donnees['fonctions']), len(donnees['colonnes']))))
    return 0


# Une référence Git : jamais une option déguisée (« --… »)
REF_LISIBLE = re.compile(r'[A-Za-z0-9][A-Za-z0-9._/~^-]{0,99}')


def arbre_de(ref, dossier):
    """L'arbre d'une référence Git, extrait dans dossier, SANS config.js (jamais copié, même en local)."""
    if not REF_LISIBLE.fullmatch(ref):
        raise SystemExit('référence illisible')
    archive = subprocess.run(['git', '-C', RACINE, 'archive', '--format=tar', ref, '--', '.',
                              ':(exclude,glob)**/config.js'], capture_output=True, timeout=300)
    if archive.returncode:
        raise SystemExit('référence Git inconnue : %s' % ref)
    subprocess.run(['tar', '-x', '-C', dossier], input=archive.stdout, check=True, timeout=300)
    return dossier


def _recherche(lecteur, ref):
    """Installe la chaîne et GoShip AI de la référence sur une base jetable, importe SES fiches (par SON
    atelier), approuve les non sensibles avec des comptes d'essai, puis rejoue le jeu de questions de
    l'arbre de travail. Rend (relevé, questions)."""
    db, S = base_jetable()
    G = charger('essai_goship_ai_r', os.path.join(ICI, 'essai-goship-ai.py'))
    D = G.D
    dossier = None
    try:
        if lecteur.ref is None:
            arbre = RACINE
        else:
            dossier = tempfile.mkdtemp(prefix='recherche-', dir=S.TRAVAIL)
            arbre = arbre_de(ref, dossier)
        atelier = os.path.join(arbre, 'outils', 'goship-ai', 'connaissances.py')
        if not os.path.isfile(atelier):
            raise SystemExit('atelier des fiches absent de cette référence')
        fichier_lot = os.path.join(S.TRAVAIL, 'recherche-lot.json')
        r = subprocess.run([sys.executable, '-B', atelier, 'lot', fichier_lot], capture_output=True, text=True,
                           timeout=300)
        if r.returncode:
            raise SystemExit('fiches de la référence illisibles : %s' % (r.stdout + r.stderr)[:300])
        lot = json.load(open(fichier_lot, encoding='utf-8'))
    finally:
        if dossier:
            shutil.rmtree(dossier, ignore_errors=True)
    installer(db, S, lecteur.lire)
    for uid, email, nom in ((G.ADMIN, 'equipe@goship.test', 'Ada Admin'), (G.ADMIN2, 'equipe2@goship.test', 'Alix'),
                            (G.EMPLOYE, 'employe@goship.test', 'Emma'), (G.MARIE, 'marie@exemple.com', 'Marie')):
        db.sql("""insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data)
                  values ('%s', '%s', now(), '{"nom_complet":"%s","pays":"HT","ville":"Jacmel",
                          "telephone":"+509 3000 0000","langue":"fr"}'::jsonb);""" % (uid, email, nom))
    db.sql("select public.definir_admin('equipe@goship.test');")
    S.jsonq(db, G.ADMIN, "select public.changer_role('equipe2@goship.test', 'admin');")
    S.jsonq(db, G.ADMIN, "select public.changer_role('employe@goship.test', 'employe');")
    db.sql('set role %s;\nselect public.connaissances_importer(%s);' % (IMPORT, J(lot)))
    sensibles = {f['id'] for f in lot['fiches'] if f['sensibilite'] == 'sensible'}
    # Une fiche qui demande une décision écrite du propriétaire (decision_requise) ne s'approuve pas sans
    # elle (DECISION_REQUIRED) : comme une fiche sensible, elle reste en attente dans le relevé
    a_decider = {f['id'] for f in lot['fiches'] if any(v.get('decision_requise') for v in f['versions'])}
    approuvees = 0
    for v in D.obj(db, G.ADMIN2, 'select public.connaissances_a_revoir();')['versions']:
        if v['statut'] == 'PENDING_VALIDATION' and v['origine'] == 'import_depot' \
                and v['fiche'] not in sensibles | a_decider:
            D.obj(db, G.ADMIN2, "select public.connaissance_approuver(%s, 'Relue pour la non-régression', null);"
                  % v['version'])
            approuvees += 1
    comptes = {'client': G.MARIE, 'employe': G.EMPLOYE, 'admin': G.ADMIN}
    resultats = []
    for qn in json.load(open(QUESTIONS, encoding='utf-8'))['questions']:
        rep = G.obj(db, comptes[qn['compte']], qn['contexte'],
                    'select public.assistant_rechercher_connaissances(%s, %s, %s, %s, 3);' % (
                        G.q(qn['contexte']), G.q(qn['question']), G.q(qn['langue']) if qn.get('langue') else 'null',
                        G.q(qn['module']) if qn.get('module') else 'null'))
        trouvees = [f['id'] for f in rep['fiches']]
        resultats.append({
            'question': qn['question'], 'langue': qn.get('langue') or 'fr', 'compte': qn['compte'],
            'contexte': qn['contexte'], 'attendu': qn['attendu'], 'trouvees': trouvees,
            'bonne': (not trouvees) if qn['attendu'] is None else qn['attendu'] in trouvees,
            # une fiche interne au client, une fiche non vérifiée, une fiche sensible : jamais
            'fuite': ((qn['contexte'] == 'client' and any(f['audience'] == 'interne' for f in rep['fiches']))
                      or any(f['statut'] != 'VERIFIED' for f in rep['fiches'])
                      or any(i in sensibles for i in trouvees))})
    return {'fiches': len(lot['fiches']), 'approuvees': approuvees}, resultats


def recherche_de(ref, sortie):
    """Mode CI : la non-régression de la recherche (incrément 3). Le jeu de questions de référence de
    l'arbre de travail, rejoué sur les fiches d'une référence Git dans une base jetable ; écrit les fiches
    trouvées par question (identifiants seulement). Une référence qui ne s'installe pas : le relevé porte
    l'erreur et le job continue."""
    try:
        if ref not in ('.', 'travail') and not REF_LISIBLE.fullmatch(ref):
            raise SystemExit('référence illisible')
        lecteur = Y.Lecteur(None if ref in ('.', 'travail') else ref)
        releve, questions = _recherche(lecteur, ref)
        donnees = {'_releve': dict(releve, ref=lecteur.nom()), 'questions': questions}
    except (SystemExit, ValueError, subprocess.SubprocessError, OSError) as e:
        donnees = {'_releve': {'ref': ref, 'erreur': str(e)[:500]}}
    json.dump(donnees, open(sortie, 'w', encoding='utf-8'), ensure_ascii=False)
    print('recherche de %s : %s' % (donnees['_releve']['ref'], 'erreur' if 'erreur' in donnees['_releve'] else
                                    '%d / %d questions justes' % (sum(x['bonne'] for x in donnees['questions']),
                                                                  len(donnees['questions']))))
    return 0


# ---------------------------------------------------------------------------------------------
def main():
    source = open(MOTEUR, encoding='utf-8').read()

    print('A. Garde-fous du moteur et du workflow')
    imports = set(re.findall(r'^(?:import|from)\s+([a-z_.]+)', source, re.M))
    verifier('le moteur n\'importe aucun module réseau', sorted(imports & {'urllib', 'urllib.request', 'http',
                                                                          'http.client', 'socket', 'ssl',
                                                                          'requests', 'ftplib', 'smtplib'}), [])
    verifier('… et ne lance aucun programme que git', sorted(set(re.findall(r"subprocess\.run\(\[\s*'([a-z]+)'", source))),
             ['git'])
    verifier('… n\'écrit aucun fichier que son rapport (--rapport, --resume) et son lot (--lot)',
             len(re.findall(r"open\(.*?, '[aw]'", source)), 3)
    verifier('… et le lot ne part vers aucune base (aucun pilote PostgreSQL, aucun psql)',
             (re.findall(r'^\s*import (psycopg\w*|asyncpg|pg8000)', source, re.M), 'psql' in source), ([], False))
    verifier('… ne pose jamais VERIFIED (propositions DRAFT, jamais publiables)',
             ("'VERIFIED'" not in source, "'statut': 'DRAFT', 'publiable': False" in source), (True, True))
    try:
        Y.Lecteur().lire('assets/js/config.js')
        refus = False
    except PermissionError:
        refus = True
    verifier('le lecteur refuse config.js (il contient des clés)', refus, True)
    verifier('… même en mémoire, et config.js n\'est jamais une source surveillée',
             (Y.surveille('assets/js/config.js'), Y.surveille('assets/js/admin.js')), (False, True))
    wf = open(WORKFLOW, encoding='utf-8').read() if os.path.isfile(WORKFLOW) else ''
    verifier('le workflow connaissances.yml existe, déclenché par les PR et main',
             (bool(wf), 'pull_request' in wf, 'branches: [main]' in wf), (True, True, True))
    verifier('… lecture seule (permissions: contents: read, rien d\'autre)',
             re.findall(r'^\s*(contents|pull-requests|issues|checks|statuses|actions|id-token|packages|'
                        r'deployments)\s*:\s*(\w+)', wf, re.M), [('contents', 'read')])
    verifier('… sans aucun secret, aucune adresse de projet, aucun appel de fournisseur',
             [x for x in ('secrets.', 'supabase.co', 'SUPABASE_', 'anthropic', 'openai', 'curl ', 'wget ')
              if x.lower() in wf.lower()], [])
    verifier('… et n\'installe rien de la chaîne ailleurs que sur une base jetable (pgserver)',
             ('pgserver' in wf, 'psql "postgres' in wf, 'db push' in wf), (True, False, False))
    verifier('… la non-régression de la recherche avant / après est dans le rapport (incrément 3)',
             ('--recherche "$AVANT"' in wf, '--recherche travail' in wf, '--recherche-avant' in wf,
              '--recherche-apres' in wf), (True, True, True, True))

    # L'envoi (incrément 3) : éteint par défaut, projet d'essai seulement, rôle technique seulement
    we = open(WORKFLOW_ENVOI, encoding='utf-8').read() if os.path.isfile(WORKFLOW_ENVOI) else ''
    envoi = open(ENVOI, encoding='utf-8').read()
    verifier('envoi : éteint tant que SYNCHRO_CONNAISSANCES ≠ « oui », même lancé à la main',
             re.findall(r'^\s+if: (.+)$', we, re.M), ["vars.SYNCHRO_CONNAISSANCES == 'oui'"])
    verifier('… jamais sur une pull request ; lecture seule du dépôt',
             ('pull_request' in we, re.findall(r'^\s*(contents|pull-requests|issues|id-token|actions)\s*:\s*(\w+)', we,
                                               re.M)), (False, [('contents', 'read')]))
    verifier('… environnement « goship-ai-essai », cible « essai », un seul secret (jamais postgres)',
             (re.findall(r'^\s+environment: (\S+)', we, re.M), re.findall(r'ENVIRONNEMENT_CIBLE: (\S+)', we),
              sorted(set(re.findall(r'secrets\.([A-Z_]+)', we))), 'SUPABASE_DB_URL' in we.replace(
                  'Jamais SUPABASE_DB_URL', '')),
             (['goship-ai-essai'], ['essai'], ['CONNAISSANCES_DB_URL'], False))
    verifier('… le script : aucun module réseau, seul psql est lancé, permis : « essai » seulement',
             (sorted(set(re.findall(r'^(?:import|from)\s+([a-z_.]+)', envoi, re.M)) & {'urllib.request', 'http',
                                                                                    'socket', 'requests', 'ssl'}),
              re.findall(r"subprocess\.run\(\[([^,]+),", envoi), re.findall(r"^ENVIRONNEMENTS_PERMIS = (.+)$", envoi, re.M),
              "'VERIFIED'" in envoi),
             ([], ["os.environ.get('PSQL'"], ["('essai',)"], False))

    # -----------------------------------------------------------------------------------------
    print('B. Le dépôt réel')
    reel = Y.detecter('HEAD', 'HEAD')
    verifier('HEAD comparé à HEAD : aucun changement, aucune proposition',
             (reel['resume']['changements'], reel['resume']['propositions']), (0, 0))
    entrees = Y.carte(Y.Lecteur())
    fiches = sorted(e['id'] for e in entrees if e['type'] == 'fiche')
    modules = sorted(e['id'] for e in entrees if e['type'] == 'module')
    sur_disque = sorted(os.path.basename(f)[:-6] for f in
                        subprocess.run(['git', '-C', RACINE, 'ls-files', 'docs/goship-ai/connaissances'],
                                       capture_output=True, text=True).stdout.split() if f.endswith('.fr.md'))
    verifier('la carte couvre toutes les fiches du dépôt', fiches, sur_disque)
    verifier('… et tous les modules de formation', modules,
             sorted(f[:-5] for f in os.listdir(os.path.join(RACINE, 'docs', 'goship-ai', 'formation'))
                    if f.endswith('.json')))
    verifier('chaque fiche et chaque module a au moins une dépendance ou une source',
             [e['id'] for e in entrees if not e['dependances'] and not e['sources'] and not e['fonction_source']], [])
    verifier('une page générée citée par un module se lit dans sa source surveillée',
             'outils/generateur/pages/admin.html' in next(e for e in entrees if e['id'] == 'colis.enregistrer')['sources'],
             True)

    # -----------------------------------------------------------------------------------------
    print('C. Un changement simulé de chaque catégorie')
    base = depot_en_memoire()
    e0 = Y.etat(Y.LecteurMemoire(base))
    admin, api, textes = Y.ADMIN, Y.API, Y.TEXTES

    # C1. Un onglet ajouté : aucune fiche n'en parle encore
    r = rapport(base, modifie(base, admin, 'data-onglet-vue="scanner"',
                              'data-onglet-vue="scanner"></section><section data-onglet-vue="douane"'))
    verifier('onglet ajouté : relevé, aucune fiche n\'en dépend',
             ([c for c in cles(r) if c[1] == 'onglet'],
              [x['id'] for x in r['propositions'] if any(c['genre'] == 'onglet' for c in x['causes'])]),
             ([('tableau_de_bord', 'onglet', 'douane', 'ajout')], []))
    verifier('… mais admin.html a changé : ses fiches et modules sont à revoir (technique ou procédure)',
             sorted({(x['type'], x['classe']) for x in r['propositions']}),
             [('fiche', 'technique'), ('module', 'procedure')])

    # C2. Un onglet retiré dont une fiche et un module dépendent
    sans_onglet = modifie(base, admin, 'data-onglet-vue="prealertes"', 'data-ancien-onglet="prealertes"', 99)
    r = rapport(base, sans_onglet)
    p = props(r)
    verifier('onglet retiré : la fiche interne.prealertes.traiter est en suppression',
             p.get(('fiche', 'interne.prealertes.traiter'), {}).get('classe'), 'suppression')
    verifier('… et le module prealertes.traiter aussi (dépendance d\'onglet)',
             p.get(('module', 'prealertes.traiter'), {}).get('classe'), 'suppression')
    verifier('… la cause est traçable (genre, référence, nature, fichier, raison)',
             [(c['genre'], c['reference'], c['nature'], c['fichier'], c['raisons'][0]['raison'])
              for c in p[('fiche', 'interne.prealertes.traiter')]['causes'] if c['genre'] == 'onglet'],
             [('onglet', 'prealertes', 'retrait', admin, 'dependance')])
    verifier('… statut DRAFT, jamais publiable, origine « moteur »',
             {(x['statut'], x['publiable'], x['origine']) for x in r['propositions']}, {('DRAFT', False, 'moteur')})

    # C3. Une fonction renommée (dépendance obligatoire d'une fiche)
    f_prealerte = e0['fonctions']['modifier_prealerte']['fichier']
    renomme = modifie(base, f_prealerte, 'function public.modifier_prealerte(', 'function public.changer_prealerte(', 99)
    r = rapport(base, renomme)
    verifier('fonction renommée : retrait de l\'ancienne, ajout de la nouvelle',
             sorted((c[2], c[3]) for c in cles(r) if c[1] == 'fonction'),
             [('public.changer_prealerte', 'ajout'), ('public.modifier_prealerte', 'retrait')])
    p = props(r)
    verifier('… la fiche qui en dépend passe en suppression',
             p.get(('fiche', 'interne.prealertes.traiter'), {}).get('classe'), 'suppression')

    # C4. Le tarif change dans la base (dernière définition de tarifs())
    f_tarifs = e0['fonctions']['tarifs']['fichier']
    corps = bloc_fonction(base[f_tarifs], 'tarifs')
    tarif = modifie(base, f_tarifs, corps, corps.replace("'frais_service', 10", "'frais_service', 12"))
    r = rapport(base, tarif)
    p = props(r)
    verifier('tarifs() changée : un changement de règle métier, sujet « tarifs »',
             [(c['categorie'], c['reference'], c.get('sujet')) for c in r['changements'] if c['genre'] == 'fonction'],
             [('regle_metier', 'public.tarifs', 'tarifs')])
    verifier('… la fiche des tarifs est touchée, classe règle métier, décision requise',
             (p.get(('fiche', 'client.tarifs.transport'), {}).get('classe'),
              p.get(('fiche', 'client.tarifs.transport'), {}).get('decision_requise')), ('regle_metier', True))
    verifier('… rien n\'est publiable (P6-2)', [x['publiable'] for x in r['propositions']], [False] * len(r['propositions']))
    verifier('… et le résumé compte la décision requise', r['resume']['decisions_requises'] >= 1, True)

    # C5. La copie démo du tarif change dans api.js
    r = rapport(base, modifie(base, api, 'var FRAIS_SERVICE = 10;', 'var FRAIS_SERVICE = 12;'))
    verifier('constante FRAIS_SERVICE changée dans api.js : règle métier, avec l\'ancienne et la nouvelle valeur',
             [(c['categorie'], c['genre'], c.get('detail')) for c in r['changements'] if c['genre'] == 'constante'],
             [('regle_metier', 'constante', '10 → 12')])
    verifier('… la fiche des tarifs en décision requise', props(r).get(('fiche', 'client.tarifs.transport'), {})
             .get('decision_requise'), True)

    # C6. Une permission ajoutée à un rôle (dernière définition de permissions_du_role)
    f_perm = e0['fonctions']['permissions_du_role']['fichier']
    corps = bloc_fonction(base[f_perm], 'permissions_du_role')
    debut_employe = corps.index("when 'employe' then array[")
    nouveau = corps[:debut_employe] + corps[debut_employe:].replace("array[", "array[\n      'shipments.delete',", 1)
    r = rapport(base, modifie(base, f_perm, corps, nouveau))
    verifier('permission ajoutée au rôle employé : règle métier, rôle nommé',
             [(c['categorie'], c['genre'], c['reference'], c['nature'], c.get('detail')) for c in r['changements']
              if c['genre'] == 'permission'],
             [('regle_metier', 'permission', 'shipments.delete', 'ajout', 'rôle employe')])
    p = props(r)
    verifier('… la fiche qui parle de shipments.delete est touchée, décision requise',
             (p.get(('fiche', 'interne.prealertes.traiter'), {}).get('classe'),
              p.get(('fiche', 'interne.prealertes.traiter'), {}).get('decision_requise')), ('regle_metier', True))
    verifier('… et la fonction elle-même est une règle (sujet permissions)',
             [(c['categorie'], c.get('sujet')) for c in r['changements'] if c['reference'] == 'public.permissions_du_role'],
             [('regle_metier', 'permissions')])

    # C7. Une colonne retirée par une migration
    derniere = [l for l in base['outils/migrations.txt'].splitlines() if l.strip() and not l.startswith('#')][-1]
    f_dernier = 'outils/' + derniere.strip()
    r = rapport(base, dict(base, **{f_dernier: base[f_dernier] + '\nalter table public.prealertes drop column if exists '
                                                                 'numero_commande;\n'}))
    verifier('colonne retirée par une migration : relevée en schéma',
             [c for c in cles(r) if c[1] == 'colonne'], [('schema', 'colonne', 'prealertes.numero_commande', 'retrait')])

    # C8. Un texte du tableau de bord retiré
    un_texte = sorted(e0['textes'])[0]
    r = rapport(base, modifie(base, textes, un_texte + '\n', ''))
    verifier('texte du tableau de bord retiré : relevé', [c for c in cles(r) if c[1] == 'texte'],
             [('tableau_de_bord', 'texte', un_texte, 'retrait')])

    # C9. Une procédure de production modifiée
    proc = sorted(c for c in base if c.startswith('docs/production/'))[0]
    r = rapport(base, dict(base, **{proc: base[proc] + '\nUne étape de plus.\n'}))
    verifier('procédure de production modifiée : catégorie procédure', [c[:2] for c in cles(r)],
             [('procedure', 'fichier')])

    # C10. Une page légale modifiée
    legal = sorted(c for c in base if 'legal-information' in c)[0]
    r = rapport(base, dict(base, **{legal: base[legal] + '\n<!-- -->\n'}))
    verifier('page légale modifiée : règle métier, sujet « legal »',
             [(c['categorie'], c.get('sujet')) for c in r['changements']], [('regle_metier', 'legal')])

    # C11. Une fonction Edge modifiée
    edge = 'outils/goship-ai/supabase/functions/_shared/consignes.mjs'
    r = rapport(base, dict(base, **{edge: base[edge] + '\n// essai\n'}))
    verifier('fonction Edge modifiée : catégorie api', [c[:3] for c in cles(r)], [('api', 'fichier', edge)])

    # C12. Une fiche modifiée elle-même
    fiche = 'docs/goship-ai/connaissances/client/mon-compte/client.achats.annoncer.fr.md'
    r = rapport(base, dict(base, **{fiche: base[fiche] + '\nUne phrase de plus.\n'}))
    verifier('fiche modifiée : proposition de classe « atelier » pour elle seule',
             [(x['id'], x['classe']) for x in r['propositions']], [('client.achats.annoncer', 'atelier')])

    # C13. Un commentaire SQL seul : rien
    f_srv = 'outils/supabase-services.sql'
    r = rapport(base, dict(base, **{f_srv: base[f_srv] + '\n-- Un commentaire de plus.\n'}))
    verifier('un commentaire SQL seul ne change rien', r['resume']['changements'], 0)

    # C14. Le rapport lisible et les avis de la CI
    r = rapport(base, tarif)
    md = Y.resume_markdown(r)
    verifier('le résumé dit que rien n\'est écrit ni publié, et liste la fiche en décision requise',
             ('rien n\'est écrit ni publié' in md, 'client.tarifs.transport' in md, 'décision requise' in md),
             (True, True, True))
    verifier('… un avis « Revue de connaissance requise » (warning) pour la décision requise',
             any(a.startswith('::warning') and 'client.tarifs.transport' in a for a in Y.annotations(r)), True)

    # -----------------------------------------------------------------------------------------
    print('D. Le catalogue PostgreSQL avant / après, sur une base jetable')
    db, S = base_jetable()
    n = installer(db, S, Y.Lecteur().lire)
    verifier('toute la chaîne et GoShip AI installés, rien d\'autre (brouillons 40–43 jamais lus)',
             (len(n), [c for c in n if 'brouillons-sql' in c or not c.startswith('outils/')]),
             (len([l for l in open(os.path.join(RACINE, 'outils', 'migrations.txt'), encoding='utf-8')
                   if l.strip() and not l.startswith('#')]) + len(IA), []))
    avant = releve(db)
    verifier('le relevé lit fonctions, colonnes, tables, compteurs, déclencheurs, règles d\'accès',
             all(len(avant[k]) > 0 for k in ('fonctions', 'colonnes', 'tables', 'sequences', 'declencheurs',
                                              'regles_rls')), True)
    verifier('deux relevés de la même base sont identiques', Y.comparer_catalogues(avant, releve(db)), [])
    db.sql("""
      do $m$ declare f regprocedure; begin
        select p.oid::regprocedure into f from pg_proc p where p.proname = 'creer_prealerte' and p.pronamespace = 'public'::regnamespace limit 1;
        execute format('alter function %s rename to annoncer_prealerte', f);
      end $m$;
      alter table public.prealertes drop column if exists numero_commande cascade;
      grant execute on function public.tarifs() to anon;
      grant usage on sequence public.formation_modules_id_seq to anon;
      alter policy prealertes_lecture on public.prealertes using (false);""")
    apres = releve(db)
    photo = db.sql(LIGNES)
    ch = Y.comparer_catalogues(avant, apres)
    noms = sorted((c['genre'], c['reference'].split('(')[0], c['nature']) for c in ch)
    verifier('fonction renommée : retrait de creer_prealerte, ajout d\'annoncer_prealerte',
             [x for x in noms if 'prealerte' in x[1] and x[0] == 'fonction' and x[1].endswith(('creer_prealerte', 'annoncer_prealerte'))],
             [('fonction', 'public.annoncer_prealerte', 'ajout'), ('fonction', 'public.creer_prealerte', 'retrait')])
    verifier('colonne supprimée : relevée', ('colonne', 'prealertes.numero_commande', 'retrait') in noms, True)
    verifier('droit ouvert sur tarifs() : règle métier (tarifs), droits d\'exécution',
             [(c['categorie'], c.get('sujet'), c.get('detail')) for c in ch if c['reference'].startswith('public.tarifs(')],
             [('regle_metier', 'tarifs', 'droits d\'exécution')])
    verifier('règle d\'accès (RLS) changée : règle métier, sujet sécurité',
             [(c['categorie'], c.get('sujet')) for c in ch if c['genre'] == 'regle_rls' and c['nature'] == 'modification'],
             [('regle_metier', 'securite')])
    verifier('compteur ouvert à anon (le défaut vu sur E le 16/12/2026) : règle métier, sécurité',
             [(c['categorie'], c.get('sujet')) for c in ch if c['genre'] == 'sequence'], [('regle_metier', 'securite')])
    r = Y.analyser(ch, Y.carte(Y.Lecteur()), 'avant', 'apres')
    p = props(r)
    verifier('la fiche client.achats.annoncer (dépend de creer_prealerte) passe en suppression',
             p.get(('fiche', 'client.achats.annoncer'), {}).get('classe'), 'suppression')
    verifier('la fiche des tarifs est en décision requise (droit changé sur tarifs())',
             p.get(('fiche', 'client.tarifs.transport'), {}).get('decision_requise'), True)
    verifier('le moteur n\'a rien écrit dans la base (lignes de toutes les tables inchangées)',
             db.sql(LIGNES), photo)

    section_e(base, tarif)
    section_f()
    section_g()

    print()
    print('%d vérifications, %d réussies.' % (len(RESULTATS), sum(RESULTATS)))
    return 0 if all(RESULTATS) else 1


# ---------------------------------------------------------------------------------------------
# E. Incrément 2 : le changement et ses propositions notés dans la base (goship-ai-synchro.sql),
#    sur une base JETABLE neuve. Le rôle technique ne note que ça ; rien n'est publié.
# ---------------------------------------------------------------------------------------------
SYNCHRO = 'goship_connaissances_synchro'
IMPORT = 'goship_connaissances_import'
FICHIER_SYNCHRO = os.path.join(RACINE, 'outils', 'goship-ai', 'sql', 'goship-ai-synchro.sql')
# Les lignes de chaque table publique, sauf ce que le moteur a le droit d'écrire (et le journal)
LIGNES_HORS_SYNCHRO = LIGNES.replace(
    "relkind = 'r'\n            order by relname",
    "relkind = 'r'\n              and relname not in ('connaissances_changements', 'connaissances_propositions', "
    "'journal_audit')\n            order by relname")


def J(valeur):
    return "'%s'::jsonb" % json.dumps(valeur, ensure_ascii=False).replace("'", "''")


def section_e(base, tarif):
    print('E. Incrément 2 : changements et propositions dans la base (base jetable neuve)')
    assert LIGNES_HORS_SYNCHRO != LIGNES
    db, S = base_jetable()
    G = charger('essai_goship_ai_e', os.path.join(ICI, 'essai-goship-ai.py'))
    D = G.D
    ADMIN, EMPLOYE, MARIE = G.ADMIN, G.EMPLOYE, G.MARIE
    C = charger('atelier_connaissances_e', os.path.join(RACINE, 'outils', 'goship-ai', 'connaissances.py'))
    F = charger('atelier_formation_e', os.path.join(RACINE, 'outils', 'goship-ai', 'formation.py'))
    n = installer(db, S, Y.Lecteur().lire)
    verifier('goship-ai-synchro.sql installé après les autres fichiers de GoShip AI', n[-1],
             'outils/goship-ai/sql/goship-ai-synchro.sql')
    texte = open(FICHIER_SYNCHRO, encoding='utf-8').read()
    controle = texte[texte.rindex('\nselect (select count(*)'):]
    verifier('contrôle du fichier : 2 tables fermées, aucun droit d\'API, une seule fonction au rôle',
             db.sql(controle).splitlines()[-1].strip(), '2|2|0|0|1|0|0')
    sortie = db.sql(texte, echec_permis=True)
    verifier('rejouable : relancé, aucune erreur et le même contrôle',
             ([l for l in sortie.splitlines() if l.startswith('ERROR')], db.sql(controle).splitlines()[-1].strip()),
             ([], '2|2|0|0|1|0|0'))
    verifier('le rôle technique est né sans connexion',
             db.sql("select rolcanlogin from pg_roles where rolname = '%s';" % SYNCHRO).splitlines()[-1].strip(), 'f')
    un = lambda requete: db.sql(requete).splitlines()[-1].strip()
    verifier('ni les visiteurs, ni les comptes, ni service_role, ni l\'assistant, ni l\'import ne notent un changement',
             un("select count(*) from (values ('anon'), ('authenticated'), ('service_role'), ('goship_assistant'), "
                "('goship_assistant_visiteur'), ('%s')) r(role) where has_function_privilege(r.role, "
                "'public.connaissances_noter_changement(jsonb)', 'execute');" % IMPORT), '0')
    verifier('… et le rôle technique n\'importe aucune fiche, ne lit aucune table de la connaissance',
             un("select has_function_privilege('%s', 'public.connaissances_importer(jsonb)', 'execute') "
                "or has_table_privilege('%s', 'public.connaissances_versions', 'select') "
                "or has_table_privilege('%s', 'public.connaissances_propositions', 'select');" % (SYNCHRO, SYNCHRO, SYNCHRO)),
             'f')

    # Les comptes, les fiches du dépôt (rôle d'import) et les modules (administration)
    for uid, email, nom in ((ADMIN, 'equipe@goship.test', 'Ada Admin'), (EMPLOYE, 'employe@goship.test', 'Emma'),
                            (MARIE, 'marie@exemple.com', 'Marie')):
        db.sql("""insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data)
                  values ('%s', '%s', now(), '{"nom_complet":"%s","pays":"HT","ville":"Jacmel",
                          "telephone":"+509 3000 0000","langue":"fr"}'::jsonb);""" % (uid, email, nom))
    db.sql("select public.definir_admin('equipe@goship.test');")
    S.jsonq(db, ADMIN, "select public.changer_role('employe@goship.test', 'employe');")
    lues, erreurs = C.tout_lire()
    imp = json.loads(db.sql('set role %s;\nselect public.connaissances_importer(%s);' % (IMPORT, J(C.lot(lues))))
                     .splitlines()[-1])
    imp_f = D.obj(db, ADMIN, "select public.formation_importer(%s, 'Essai du moteur');" % J(F.lot()))
    verifier('fiches du dépôt importées (au plus à valider) et modules en brouillon',
             (erreurs, imp['creees'], [x['resultat'] for x in imp_f['resultats']]),
             ([], len(lues), ['importe'] * len(F.lot()['modules'])))

    def noter(lot, role=SYNCHRO):
        return db.sql('set role %s;\nselect public.connaissances_noter_changement(%s);' % (role, J(lot)),
                      echec_permis=True)

    def resultat(sortie):
        for ligne in sortie.splitlines():
            if ligne.startswith('ERROR:'):
                return ligne.split(':', 1)[1].strip()
        return json.loads(sortie.splitlines()[-1])

    # Le changement de la section C4 : frais de service changés dans tarifs()
    r = rapport(base, tarif)
    lot = Y.lot_base(r, 'essai', 'banc incrément 2')
    verifier('le lot du moteur : clés connues seulement, aucun contenu de code',
             (sorted(lot), sorted({k for c in lot['changements'] for k in c}) <= ['categorie', 'fiches_touchees', 'genre',
                                                                                  'nature', 'reference', 'sujet']),
             (['apres', 'avant', 'catalogue', 'changements', 'moteur', 'origine', 'propositions', 'reference'], True))
    photo = db.sql(LIGNES_HORS_SYNCHRO)
    journal = un("select count(*) from journal_audit;")
    verifier('un compte connecté ne note pas de changement (droit refusé)',
             'permission denied' in noter(lot, 'authenticated'), True)
    res = resultat(noter(lot))
    attendues = [p for p in r['propositions'] if p['type'] == 'fiche' and p['id'] in {m['id'] for _, m, _ in lues}
                 or p['type'] == 'module']
    verifier('le rôle technique note le changement : une proposition par fiche ou module de cette base',
             (res['deja'], res['propositions'] >= len(attendues), res['decisions_requises'] >= 1),
             (False, True, True))
    pr = {(x[0], x[1]): x for x in [l.split('|') for l in db.sql(
        "select cible_type, cible, classe, decision_requise::text, etat, coalesce(version_au_moment::text, '') "
        "from connaissances_propositions;").splitlines() if l.count('|') == 5]}
    verifier('la fiche des tarifs : classe règle métier, décision requise, ouverte, liée à sa version du moment',
             (pr.get(('fiche', 'client.tarifs.transport'), [''] * 6)[2:5],
              pr.get(('fiche', 'client.tarifs.transport'), [''] * 6)[5] != ''),
             (['regle_metier', 'true', 'ouverte'], True))
    verifier('rien d\'autre n\'est écrit : versions, modules, tables opérationnelles inchangés',
             db.sql(LIGNES_HORS_SYNCHRO), photo)
    verifier('… aucune version VERIFIED, aucun module VERIFIE', un(
        "select (select count(*) from connaissances_versions where statut = 'VERIFIED') || '|' || "
        "(select count(*) from formation_modules where statut = 'VERIFIE');"), '0|0')
    verifier('… une ligne au journal, sans contenu', un(
        "select count(*) || '|' || bool_and(not (apres::text ~ 'frais_service')) from journal_audit "
        "where action = 'connaissance.changement';"), '1|true')
    res2 = resultat(noter(lot))
    verifier('le même lot noté deux fois rend le même changement (« deja »), rien de plus',
             (res2['deja'], res2['changement'] == res['changement'], un("select count(*) from connaissances_changements;"),
              int(un("select count(*) from journal_audit;")) - int(journal)), (True, True, '1', 1))

    # La base ne baisse jamais une décision requise, et refuse ce qui n'est pas du moteur
    baisse = json.loads(json.dumps(lot))
    baisse['reference'] = 'décision baissée'
    for p in baisse['propositions']:
        p['decision_requise'] = False
    resultat(noter(baisse))
    verifier('un lot qui « oublie » la décision requise : la base la pose quand même', un(
        "select decision_requise from connaissances_propositions p join connaissances_changements c "
        "on c.id = p.changement_id where c.reference = 'décision baissée' and p.cible = 'client.tarifs.transport';"),
        't')
    statut = json.loads(json.dumps(lot))
    statut['propositions'][0]['statut'] = 'VERIFIED'
    autre = dict(lot, publier=True)
    controle_car = json.loads(json.dumps(lot))
    controle_car['changements'][0]['reference'] = 'x\u0007y'
    prod = dict(lot, origine='production')
    verifier('refusés : un statut dans une proposition, une clé inconnue, un caractère de contrôle, une origine inconnue',
             [resultat(noter(x)) for x in (statut, autre, controle_car, prod)], ['INVALID_BATCH'] * 4)
    regle = {'moteur': Y.VERSION, 'origine': 'essai', 'avant': 'a', 'apres': 'b', 'catalogue': 'compare',
             'changements': [{'categorie': 'regle_metier', 'genre': 'regle_rls', 'reference': 'prealertes.lecture',
                              'nature': 'modification', 'sujet': 'securite', 'fiches_touchees': 0}],
             'propositions': []}
    res3 = resultat(noter(regle))
    verifier('une règle métier dont aucune fiche ne parle : une proposition « règle », décision requise',
             (res3['propositions'], un("select cible_type || '|' || cible || '|' || decision_requise::text || '|' || "
                                       "coalesce(langue, '-') from connaissances_propositions where changement_id = %s;"
                                       % res3['changement'])), (1, 'regle|securite|true|-'))
    hors = dict(regle, changements=[], propositions=[{'type': 'fiche', 'id': 'client.inexistante', 'langue': 'fr',
                                                      'classe': 'technique', 'decision_requise': False,
                                                      'causes': [{'categorie': 'api', 'genre': 'methode',
                                                                  'reference': 'x', 'nature': 'ajout',
                                                                  'classe': 'technique'}]}])
    res4 = resultat(noter(hors))
    verifier('une fiche que cette base ne connaît pas : rendue « hors_base », rien n\'est créé',
             (res4['propositions'], res4['hors_base']), (0, [{'type': 'fiche', 'id': 'client.inexistante'}]))

    # Immuabilité, même depuis le SQL Editor
    pid = un("select id from connaissances_propositions where cible = 'client.tarifs.transport' order by id limit 1;")
    verifier('un changement noté ne se modifie, ne s\'efface ni ne se vide (SQL Editor)',
             ['KNOWLEDGE_RECORD_LOCKED' in db.erreur('sql', x) for x in (
                 "update connaissances_changements set avant = 'z';", 'delete from connaissances_changements;',
                 'truncate connaissances_changements cascade;')], [True, True, True])
    verifier('une proposition ne s\'efface pas, ne change pas de contenu, ne se ferme pas hors de la fonction',
             ['KNOWLEDGE_RECORD_LOCKED' in db.erreur('sql', 'delete from connaissances_propositions where id = %s;' % pid),
              'KNOWLEDGE_RECORD_LOCKED' in db.erreur('sql', "update connaissances_propositions set classe = 'technique' "
                                                            "where id = %s;" % pid),
              'INVALID_TRANSITION' in db.erreur('sql', "update connaissances_propositions set etat = 'sans_suite', "
                                                       "traitee_le = now(), traitee_par = '%s', motif = 'motif long' "
                                                       "where id = %s;" % (ADMIN, pid))], [True, True, True])

    # L'équipe : lire et traiter (portes provisoires de connaissance_droit)
    lecture = D.obj(db, ADMIN, 'select public.connaissances_synchro();')
    verifier('l\'administration lit les propositions ouvertes, décisions requises d\'abord',
             (lecture['decisions_ouvertes'] >= 2, lecture['propositions'][0]['decision_requise'],
              len(lecture['changements'])), (True, True, 4))
    verifier('un employé, un client ne lisent rien ; un état inconnu est refusé',
             [D.erreur(db, c, 'select public.connaissances_synchro();') for c in (EMPLOYE, MARIE)]
             + [D.erreur(db, ADMIN, "select public.connaissances_synchro('tout');")],
             ['PERMISSION_DENIED', 'PERMISSION_DENIED', 'INVALID_FILTER'])
    trait = lambda compte, *args: D.erreur(db, compte, 'select public.connaissance_proposition_traiter(%s);'
                                           % ', '.join(args))
    verifier('« sans suite » sur une règle métier : motif, puis référence de décision obligatoires',
             [trait(ADMIN, pid, "'sans_suite'"), trait(ADMIN, pid, "'sans_suite'", 'null', "'Rien à changer'")],
             ['REASON_REQUIRED', 'DECISION_REQUIRED'])
    ancienne = un("select version_au_moment from connaissances_propositions where id = %s;" % pid)
    verifier('« traitee » par la version d\'avant le constat : refusé', trait(ADMIN, pid, "'traitee'", ancienne),
             'VERSION_MISMATCH')
    fiche_t = [m for _, m, _ in lues if m['id'] == 'client.tarifs.transport'][0]
    corps_t = [c for _, m, c in lues if m['id'] == 'client.tarifs.transport'][0]
    ident = {k: fiche_t.get(k) or None for k in ('categorie', 'module', 'audience', 'permission_requise', 'sensibilite')}
    ident['id'] = 'client.tarifs.transport'
    source = {'type': 'fonction_sql', 'reference': 'public.tarifs()'}
    sans = D.obj(db, ADMIN, 'select public.connaissance_rediger(%s, %s);' % (J(ident), J(
        {'langue': 'fr', 'titre': fiche_t['titre'], 'contenu': corps_t + '\n\nRelue après le changement.',
         'source': source})))
    verifier('une nouvelle version SANS « décision requise » ne ferme pas une règle métier',
             trait(ADMIN, pid, "'traitee'", str(sans['version'])), 'DECISION_REQUIRED')
    avec = D.obj(db, ADMIN, 'select public.connaissance_rediger(%s, %s);' % (J(ident), J(
        {'langue': 'fr', 'titre': fiche_t['titre'], 'contenu': corps_t + '\n\nRelue, décision à citer.',
         'source': source, 'decision_requise': True})))
    verifier('un employé ne traite pas une proposition', trait(EMPLOYE, pid, "'traitee'", str(avec['version'])),
             'PERMISSION_DENIED')
    fait = D.obj(db, ADMIN, "select public.connaissance_proposition_traiter(%s, 'traitee', %s, 'Fiche relue');"
                 % (pid, avec['version']))
    verifier('la version qui porte « décision requise » la ferme ; la version reste un brouillon',
             (fait['etat'], un("select statut from connaissances_versions where id = %s;" % avec['version'])),
             ('traitee', 'DRAFT'))
    verifier('… une proposition traitée ne se traite pas deux fois',
             trait(ADMIN, pid, "'sans_suite'", 'null', "'Encore une fois'", "'DECISION-2026-12-16'"),
             'INVALID_TRANSITION')
    technique = dict(regle, apres='c', changements=[], propositions=[{
        'type': 'fiche', 'id': 'interne.scanner.poste', 'langue': 'fr', 'classe': 'technique',
        'decision_requise': False, 'causes': [{'categorie': 'tableau_de_bord', 'genre': 'onglet',
                                               'reference': 'scanner', 'nature': 'modification',
                                               'classe': 'technique'}]}])
    res5 = resultat(noter(technique))
    autre_p = un("select id from connaissances_propositions where changement_id = %s;" % res5['changement'])
    verifier('une proposition technique (sans décision requise) : « sans suite » avec un motif suffit',
             D.obj(db, ADMIN, "select public.connaissance_proposition_traiter(%s, 'sans_suite', null, "
                              "'La fiche dit encore vrai');" % autre_p)['etat'], 'sans_suite')

    # Incrément 3 : la version qui répond doit passer les contrôles automatiques de la base
    res6 = resultat(noter(dict(technique, apres='d')))
    p6 = un("select id from connaissances_propositions where changement_id = %s;" % res6['changement'])
    fiche_s = [m for _, m, _ in lues if m['id'] == 'interne.scanner.poste'][0]
    corps_s = [c for _, m, c in lues if m['id'] == 'interne.scanner.poste'][0]
    ident_s = {k: fiche_s.get(k) or None for k in ('categorie', 'module', 'audience', 'permission_requise',
                                                   'sensibilite')}
    ident_s['id'] = 'interne.scanner.poste'
    source_s = {'type': 'fichier_code', 'reference': 'assets/js/scanner.js'}

    def version_s(ajout):
        return D.obj(db, ADMIN, 'select public.connaissance_rediger(%s, %s);' % (J(ident_s), J(
            {'langue': 'fr', 'titre': fiche_s['titre'], 'contenu': corps_s + '\n\n' + ajout, 'source': source_s})))

    sale = version_s('En cas de doute, écrire à poste.scanner@exemple.com.')
    validations = un("select count(*) from connaissances_validations;")
    detail = [l for l in D.session(db, ADMIN, "select public.connaissance_proposition_traiter(%s, 'traitee', %s, "
                                                "'Fiche relue');" % (p6, sale['version']), 'aal1', echec_permis=True)
              .splitlines() if l.startswith(('ERROR:', 'DETAIL:'))]
    verifier('incrément 3 : une version qui échoue aux contrôles (adresse e-mail) ne ferme pas la proposition',
             (detail[0].split(':', 1)[1].strip(), 'donnee_personnelle' in ' '.join(detail[1:]),
              un("select etat from connaissances_propositions where id = %s;" % p6)),
             ('VALIDATION_FAILED', True, 'ouverte'))
    verifier('… les verdicts de ce passage sont annulés avec l\'erreur (aucune trace partielle)',
             un("select count(*) from connaissances_validations;"), validations)
    propre = version_s('Relue après le changement de l\'onglet.')
    verifier('… la version corrigée la ferme ; elle reste un brouillon (rien n\'est publié)',
             (D.obj(db, ADMIN, "select public.connaissance_proposition_traiter(%s, 'traitee', %s, 'Fiche relue');"
                    % (p6, propre['version']))['etat'],
              un("select statut from connaissances_versions where id = %s;" % propre['version'])),
             ('traitee', 'DRAFT'))
    lue = {x['proposition']: x for x in D.obj(db, ADMIN, "select public.connaissances_synchro('traitee');")
           ['propositions']}
    verifier('… la lecture dit où en est la version qui répond et si la fiche est servie ici',
             (lue[int(p6)]['version_reponse_statut'], lue[int(p6)]['servable_ici']), ('DRAFT', True))

    rid = un("select id from connaissances_propositions where cible_type = 'regle' limit 1;")
    verifier('la règle sans fiche se ferme « sans suite » avec la référence d\'une décision écrite',
             D.obj(db, ADMIN, "select public.connaissance_proposition_traiter(%s, 'sans_suite', null, "
                              "'Aucune fiche à écrire', 'DECISION-PROPRIETAIRE-2026-12-16');" % rid)['etat'],
             'sans_suite')
    verifier('… chaque traitement est au journal ; toujours aucune version VERIFIED', un(
        "select (select count(*) from journal_audit where action = 'connaissance.proposition') || '|' || "
        "(select count(*) from connaissances_versions where statut = 'VERIFIED');"),
        '4|0')

    # Relancer les autres fichiers de GoShip AI ne retire ni n'ouvre rien ici
    avant_relance = un("select count(*) || '|' || count(*) filter (where etat = 'ouverte') from connaissances_propositions;")
    for nom in ('noyau', 'connaissances', 'donnees', 'formation', 'client'):
        db.fichier(os.path.join(RACINE, 'outils', 'goship-ai', 'sql', 'goship-ai-%s.sql' % nom))
    verifier('noyau, connaissances, données, formation, client relancés : même contrôle, propositions gardées',
             (db.sql(controle).splitlines()[-1].strip(),
              un("select count(*) || '|' || count(*) filter (where etat = 'ouverte') from connaissances_propositions;")),
             ('2|2|0|0|1|0|0', avant_relance))

    # La ligne de commande écrit le lot dans un fichier, sans base
    sortie = os.path.join(S.TRAVAIL, 'lot-synchro.json')
    subprocess.run([sys.executable, '-B', MOTEUR, 'detecter', '--avant', 'HEAD', '--lot', sortie, '--origine', 'essai',
                    '--resume', os.devnull], check=True, capture_output=True, timeout=300)
    ecrit = json.load(open(sortie, encoding='utf-8'))
    verifier('synchro.py detecter --lot : le lot dans un fichier (origine, moteur %s)' % Y.VERSION,
             (ecrit['origine'], ecrit['moteur'], ecrit['avant']), ('essai', Y.VERSION, 'HEAD'))
    try:
        Y.lot_base(r, 'production')
        refuse = False
    except ValueError:
        refuse = True
    verifier('… une origine inconnue est refusée avant même la base', refuse, True)

    # Incrément 3 : l'envoi (noter_changement.py), éprouvé contre CETTE base jetable seulement
    def envoyer(adresse, environnement='essai', lot_fichier=sortie):
        env = dict(os.environ, CONNAISSANCES_DB_URL=adresse, ENVIRONNEMENT_CIBLE=environnement, PSQL=str(S.PSQL))
        r = subprocess.run([sys.executable, '-B', ENVOI, lot_fichier], env=env, capture_output=True, text=True,
                           timeout=120)
        return r.returncode, (r.stdout + r.stderr).strip()

    bonne = 'postgresql://%s@/%s?host=%s' % (SYNCHRO, S.BASE, db.socket)
    code_p, texte_p = envoyer('postgresql://postgres:secret-de-test@/%s?host=%s' % (S.BASE, db.socket))
    verifier('envoi : une adresse avec postgres (le compte des sauvegardes) est refusée, sans l\'afficher',
             (code_p, 'MAUVAIS_ROLE' in texte_p, 'secret-de-test' in texte_p), (1, True, False))
    verifier('… un environnement hors de la liste (production, préproduction) est refusé avant toute connexion',
             [envoyer(bonne, e)[1].split('(')[1].split(')')[0] for e in ('production', 'preproduction', '')],
             ['ENVIRONNEMENT_REFUSE'] * 3)
    changements = un("select count(*) from connaissances_changements;")
    code_f, texte_f = envoyer(bonne)
    verifier('… le rôle né sans connexion : rien n\'est noté (BASE_CONNEXION_FERMEE), l\'adresse n\'est pas écrite',
             (code_f, 'BASE_CONNEXION_FERMEE' in texte_f, db.socket in texte_f,
              un("select count(*) from connaissances_changements;")), (1, True, False, changements))
    db.sql('alter role %s login;' % SYNCHRO)
    try:
        premier, second = envoyer(bonne), envoyer(bonne)
    finally:
        db.sql('alter role %s nologin;' % SYNCHRO)
    verifier('… connexion ouverte (base jetable) : le lot est noté une fois, le second envoi dit « déjà noté »',
             (premier[0], 'Lot noté' in premier[1], second[0], '(déjà noté)' in second[1],
              int(un("select count(*) from connaissances_changements;")) - int(changements)), (0, True, 0, True, 1))
    verifier('… et rien n\'est publié : aucune version VERIFIED, aucun module VERIFIE', un(
        "select (select count(*) from connaissances_versions where statut = 'VERIFIED') || '|' || "
        "(select count(*) from formation_modules where statut = 'VERIFIE');"), '0|0')
    faux = os.path.join(S.TRAVAIL, 'pas-un-lot.json')
    json.dump({'requete': 'drop table clients'}, open(faux, 'w', encoding='utf-8'))
    verifier('… un fichier qui n\'est pas un lot du moteur est refusé avant la base',
             'LOT_ILLISIBLE' in envoyer(bonne, lot_fichier=faux)[1], True)


def section_g():
    print('G. Incrément 4 : surveillance et retour arrière (base jetable neuve)')
    db, S = base_jetable()
    G = charger('essai_goship_ai_g', os.path.join(ICI, 'essai-goship-ai.py'))
    D = G.D
    ADMIN, ADMIN2, EMPLOYE, MARIE = G.ADMIN, G.ADMIN2, G.EMPLOYE, G.MARIE
    C = charger('atelier_connaissances_g', os.path.join(RACINE, 'outils', 'goship-ai', 'connaissances.py'))
    installer(db, S, Y.Lecteur().lire)
    un = lambda requete: db.sql(requete).splitlines()[-1].strip()
    for uid, email, nom in ((ADMIN, 'equipe@goship.test', 'Ada Admin'), (ADMIN2, 'equipe2@goship.test', 'Alix'),
                            (EMPLOYE, 'employe@goship.test', 'Emma'), (MARIE, 'marie@exemple.com', 'Marie')):
        db.sql("""insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data)
                  values ('%s', '%s', now(), '{"nom_complet":"%s","pays":"HT","ville":"Jacmel",
                          "telephone":"+509 3000 0000","langue":"fr"}'::jsonb);""" % (uid, email, nom))
    db.sql("select public.definir_admin('equipe@goship.test');")
    S.jsonq(db, ADMIN, "select public.changer_role('equipe2@goship.test', 'admin');")
    S.jsonq(db, ADMIN, "select public.changer_role('employe@goship.test', 'employe');")
    lues, _ = C.tout_lire()
    lot = C.lot(lues)
    db.sql('set role %s;\nselect public.connaissances_importer(%s);' % (IMPORT, J(lot)))
    sensibles = {f['id'] for f in lot['fiches'] if f['sensibilite'] == 'sensible'}
    a_decider = {f['id'] for f in lot['fiches'] if any(v.get('decision_requise') for v in f['versions'])}
    for v in D.obj(db, ADMIN2, 'select public.connaissances_a_revoir();')['versions']:
        if v['statut'] == 'PENDING_VALIDATION' and v['fiche'] not in sensibles | a_decider:
            D.obj(db, ADMIN2, "select public.connaissance_approuver(%s, 'Relue pour le banc', null);" % v['version'])
    surv = lambda *seuils: D.obj(db, ADMIN, 'select public.connaissances_surveillance(%s);'
                                 % ', '.join(str(s) for s in seuils))
    chercher = lambda question: [f['id'] for f in G.obj(db, MARIE if question[0] == 'c' else EMPLOYE,
                                                        'client' if question[0] == 'c' else 'equipe',
                                                        'select public.assistant_rechercher_connaissances(%s, %s, '
                                                        "'fr', null, 3);" % (G.q(question[0] == 'c' and 'client'
                                                                                or 'equipe'), G.q(question[1:])))
                                 ['fiches']]
    s0 = surv()
    verifier('surveillance d\'une base saine : rien à regarder (la fiche sensible attend sa décision, non publiée)',
             (s0['a_regarder'], s0['suspendues_ici'], s0['en_conflit'], s0['decisions_en_attente']), (0, [], [], 0))
    verifier('… lecture refusée à un employé, à un client ; seuils hors bornes refusés',
             [D.erreur(db, c, 'select public.connaissances_surveillance();') for c in (EMPLOYE, MARIE)]
             + [D.erreur(db, ADMIN, 'select public.connaissances_surveillance(%s);' % x) for x in ('0', '14, 0', 'null')],
             ['PERMISSION_DENIED', 'PERMISSION_DENIED', 'INVALID_FILTER', 'INVALID_FILTER', 'INVALID_FILTER'])
    verifier('… ni les visiteurs, ni l\'assistant, ni les rôles techniques ne l\'appellent',
             un("select count(*) from (values ('anon'), ('service_role'), ('goship_assistant'), "
                "('goship_assistant_visiteur'), ('%s'), ('%s')) r(role) where has_function_privilege(r.role, "
                "'public.connaissances_surveillance(integer, integer)', 'execute');" % (IMPORT, SYNCHRO)), '0')

    # Une dépendance disparaît (fonction renommée dans CETTE base jetable) : suspendue ici, signalée
    question = 'eComment supprimer une pré-alerte ?'
    avant_suspension = 'interne.prealertes.traiter' in chercher(question)
    db.sql('alter function public.supprimer_prealerte(uuid, text) rename to supprimer_prealerte_renommee;')
    s1 = surv()
    verifier('une fonction dont dépend une fiche vérifiée disparaît : la fiche est suspendue ici, ce qui manque est dit',
             (avant_suspension, sorted((x['fiche'], x['absentes']) for x in s1['suspendues_ici']),
              'interne.prealertes.traiter' in chercher(question)),
             # Deux fiches dépendent de cette fonction (la pré-alerte vue de l'onglet, et le pas à pas
             # « Gérer les pré-alertes » du 27/12/2026) : toutes deux sont suspendues, rien d'autre
             (True, [('interne.prealertes.gerer', ['fonction:public.supprimer_prealerte']),
                     ('interne.prealertes.traiter', ['fonction:public.supprimer_prealerte'])], False))
    verifier('… elle n\'est pas dépréciée pour autant (rien n\'est changé dans les versions)',
             un("select string_agg(statut, ',') from connaissances_versions where fiche = 'interne.prealertes.traiter';"),
             'VERIFIED')
    db.sql('alter function public.supprimer_prealerte_renommee(uuid, text) rename to supprimer_prealerte;')
    verifier('… retour arrière du code : la fonction revient, la fiche est servie de nouveau, plus rien à regarder',
             ('interne.prealertes.traiter' in chercher(question), surv()['a_regarder']), (True, 0))
    photo = db.sql(LIGNES)
    surv(), surv(1, 1)
    verifier('… et la surveillance n\'écrit rien (aucune ligne de la base changée)', db.sql(LIGNES), photo)

    # Le code change : une proposition s'ouvre sur une fiche vérifiée → en conflit
    lot_c = {'moteur': Y.VERSION, 'origine': 'essai', 'avant': 'a', 'apres': 'b', 'catalogue': 'non_demande',
             'changements': [{'categorie': 'fonction_sql', 'genre': 'fonction', 'reference': 'public.creer_prealerte',
                              'nature': 'modification', 'fiches_touchees': 1}],
             'propositions': [{'type': 'fiche', 'id': 'client.achats.annoncer', 'langue': 'fr', 'classe': 'technique',
                               'decision_requise': False,
                               'causes': [{'categorie': 'fonction_sql', 'genre': 'fonction',
                                           'reference': 'public.creer_prealerte', 'nature': 'modification',
                                           'classe': 'technique'}]}]}
    noter = json.loads(db.sql('set role %s;\nselect public.connaissances_noter_changement(%s);' % (SYNCHRO, J(lot_c)))
                       .splitlines()[-1])
    pid = un("select id from connaissances_propositions where changement_id = %s;" % noter['changement'])
    s2 = surv()
    verifier('le code d\'une fiche servie change : elle est signalée « en conflit » jusqu\'à la réponse',
             [(x['fiche'], x['propositions'], x['decision_requise']) for x in s2['en_conflit']],
             [('client.achats.annoncer', [int(pid)], False)])
    # Dater des lignes : le banc lève les déclencheurs le temps d'un update (comme essai-rapports.py)
    db.sql("set session_replication_role = replica; update connaissances_propositions set cree_le = now() - "
           "interval '20 days' where id = %s; update connaissances_versions set verifie_le = now() - "
           "interval '200 days' where fiche = 'interne.scanner.poste' and statut = 'VERIFIED';" % pid)
    s3 = surv()
    verifier('une proposition ouverte depuis 20 jours, une fiche vérifiée il y a 200 jours : signalées',
             ([(x['proposition'], x['ouverte_depuis_jours']) for x in s3['propositions_anciennes']],
              [(x['fiche'], x['verifiee_depuis_jours']) for x in s3['non_revues']]),
             ([(int(pid), 20)], [('interne.scanner.poste', 200)]))
    verifier('… avec des seuils plus larges (30 jours, un an), plus rien de cela',
             (surv(30, 365)['propositions_anciennes'], surv(30, 365)['non_revues']), ([], []))

    # Retour arrière d'une fiche : v2 répond au changement, puis se révèle fausse → on revient à v1
    v1 = un("select id || '|' || numero from connaissances_versions where fiche = 'client.achats.annoncer' "
            "and langue = 'fr' and statut = 'VERIFIED';").split('|')
    contenu_v1 = un("select md5(contenu) from connaissances_versions where id = %s;" % v1[0])
    meta = [m for _, m, _ in lues if m['id'] == 'client.achats.annoncer'][0]
    corps = [c for _, m, c in lues if m['id'] == 'client.achats.annoncer'][0]
    ident = {k: meta.get(k) or None for k in ('categorie', 'module', 'audience', 'permission_requise', 'sensibilite')}
    ident['id'] = 'client.achats.annoncer'
    v2 = D.obj(db, ADMIN, 'select public.connaissance_rediger(%s, %s);' % (J(ident), J(
        {'langue': 'fr', 'titre': meta['titre'], 'contenu': corps + '\n\nUne précision qui se révélera fausse.',
         'source': {'type': 'fonction_sql', 'reference': 'public.creer_prealerte'}})))['version']
    D.obj(db, ADMIN, "select public.connaissance_proposition_traiter(%s, 'traitee', %s, 'Fiche relue');" % (pid, v2))
    D.obj(db, ADMIN, 'select public.connaissance_soumettre(%s);' % v2)
    D.obj(db, ADMIN2, "select public.connaissance_approuver(%s, 'Relue', null);" % v2)
    verifier('la version 2 répond, est approuvée ; la 1 est dépréciée ; le conflit est levé',
             (un("select string_agg(numero || ':' || statut, ',' order by numero) from connaissances_versions "
                 "where fiche = 'client.achats.annoncer' and langue = 'fr';"), surv()['en_conflit']),
             ('1:DEPRECATED,2:VERIFIED', []))
    retour = D.obj(db, ADMIN, "select public.connaissance_revenir('client.achats.annoncer', 'fr', %s, "
                              "'La version 2 était fausse : retour à la 1');" % v1[1])
    verifier('retour arrière : une NOUVELLE version (3) reprend la 1, soumise ; la 2 reste servie en attendant',
             (retour['numero'], retour['statut'], un("select statut from connaissances_versions where id = %s;" % v2)),
             (3, 'PENDING_VALIDATION', 'VERIFIED'))
    verifier('… l\'auteur du retour ne l\'approuve pas lui-même',
             D.erreur(db, ADMIN, "select public.connaissance_approuver(%s, 'Retour', null);" % retour['version']),
             'SELF_APPROVAL')
    D.obj(db, ADMIN2, "select public.connaissance_approuver(%s, 'Retour vérifié', null);" % retour['version'])
    verifier('… approuvé par une autre personne : la 3 (contenu de la 1) est servie, la 2 dépréciée, rien d\'effacé',
             (un("select string_agg(numero || ':' || statut, ',' order by numero) from connaissances_versions "
                 "where fiche = 'client.achats.annoncer' and langue = 'fr';"),
              un("select md5(contenu) from connaissances_versions where id = %s;" % retour['version']) == contenu_v1,
              'client.achats.annoncer' in chercher('cComment annoncer un achat avant qu\'il arrive ?')),
             ('1:DEPRECATED,2:DEPRECATED,3:VERIFIED', True, True))
    verifier('… tout est au journal : proposition, approbations, retour (avec son motif)',
             un("select (select count(*) from journal_audit where action = 'connaissance.proposition') || '|' || "
                "(select count(*) from journal_audit where action = 'connaissance.retour' and motif ~ 'fausse') || '|' || "
                "(select count(*) from connaissances_propositions where id = %s and etat = 'traitee' "
                "and version_reponse = %s);" % (pid, v2)), '1|1|1')


def section_f():
    print('F. Incrément 3 : non-régression de la recherche')
    q1 = {'question': 'Comment annoncer un achat ?', 'langue': 'fr', 'compte': 'client', 'contexte': 'client',
          'attendu': 'client.achats.annoncer'}
    q2 = dict(q1, question='Comment utiliser le poste de scan ?', attendu=None)
    q3 = dict(q1, question='Le scanner :: demande-t-il\nune installation ?', compte='employe', contexte='equipe',
              attendu='interne.scanner.poste')
    avant = {'_releve': {'ref': 'a'}, 'questions': [
        dict(q1, trouvees=['client.achats.annoncer'], bonne=True, fuite=False),
        dict(q2, trouvees=[], bonne=True, fuite=False),
        dict(q3, trouvees=[], bonne=False, fuite=False)]}
    apres = {'_releve': {'ref': 'b'}, 'questions': [
        dict(q1, trouvees=['client.achats.statuts'], bonne=False, fuite=False),
        dict(q2, trouvees=['interne.scanner.poste'], bonne=False, fuite=True),
        dict(q3, trouvees=['interne.scanner.poste'], bonne=True, fuite=False)]}
    c = Y.comparer_recherche(avant, apres)
    verifier('perdues, gagnées, fuites (après seulement), justes avant / après',
             ([x['question'] for x in c['perdues']], [x['attendu'] for x in c['gagnees']],
              [x['trouvees'] for x in c['fuites']], c['justes_avant'], c['justes_apres'], c['total']),
             (['Comment annoncer un achat ?', 'Comment utiliser le poste de scan ?'], ['interne.scanner.poste'],
              [['interne.scanner.poste']], 2, 1, 3))
    verifier('un relevé en erreur ou absent : « non comparée », sans chiffre',
             [Y.comparer_recherche(avant, {'_releve': {'erreur': 'chaîne illisible'}})['etat'],
              Y.comparer_recherche(None, apres)['etat']],
             ['non comparée : chaîne illisible', 'non comparée : relevé absent'])
    rapport = {'avant': 'a', 'apres': 'b', 'propositions': [], 'changements': [], 'recherche': c,
               'resume': {'changements': 0, 'sans_impact': 0, 'propositions': 0, 'decisions_requises': 0,
                          'regles_sans_fiche': 0}}
    avis = Y.annotations(rapport)
    verifier('avis : une question perdue et une fuite deviennent des avertissements, sur une seule ligne',
             (sum(1 for a in avis if a.startswith('::warning title=Recherche en recul::')),
              sum(1 for a in avis if a.startswith('::warning title=Fuite dans la recherche::')),
              all('\n' not in a and a.count('::') == 2 for a in avis)), (2, 1, True))
    texte = Y.resume_markdown(rapport)
    verifier('résumé : la section de la recherche, avec les questions perdues et les fuites',
             ('Non-régression de la recherche' in texte, 'Justes : **2 / 3** avant, **1 / 3** après' in texte,
              'Fuites (à corriger' in texte), (True, True, True))
    # Le vrai relevé, sur une base jetable : l'arbre de travail et HEAD
    G = charger('essai_goship_ai_f', os.path.join(ICI, 'essai-goship-ai.py'))
    sortie = os.path.join(G.S.TRAVAIL, 'recherche-banc.json')
    recherche_de('travail', sortie)
    reel = json.load(open(sortie, encoding='utf-8'))
    francais = [x['bonne'] for x in reel.get('questions', []) if x['langue'] == 'fr']
    verifier('relevé réel (arbre de travail) : aucune fuite, en français la bonne fiche ≥ 80 %',
             ('erreur' in reel['_releve'], [x['question'] for x in reel['questions'] if x['fuite']],
              bool(francais) and sum(francais) / len(francais) >= 0.8), (False, [], True))
    verifier('… le relevé ne garde que des identifiants de fiches (aucun contenu de fiche)',
             sorted({k for x in reel['questions'] for k in x}),
             ['attendu', 'bonne', 'compte', 'contexte', 'fuite', 'langue', 'question', 'trouvees'])
    recherche_de('HEAD', os.path.join(G.S.TRAVAIL, 'recherche-head.json'))
    tete = json.load(open(os.path.join(G.S.TRAVAIL, 'recherche-head.json'), encoding='utf-8'))
    comp = Y.comparer_recherche(tete, reel)
    verifier('HEAD contre l\'arbre de travail : comparée, aucune question perdue, aucune fuite',
             (comp['etat'], comp['perdues'], comp['fuites']), ('comparée sur base jetable', [], []))
    verifier('… config.js n\'est jamais extrait d\'une référence (archive sans lui)',
             [n for n in tarfile.open(fileobj=io.BytesIO(subprocess.run(
                 ['git', '-C', RACINE, 'archive', '--format=tar', 'HEAD', '--', '.', ':(exclude,glob)**/config.js'],
                 capture_output=True, timeout=300).stdout)).getnames() if os.path.basename(n) == 'config.js'], [])
    verifier('… une référence illisible (option déguisée) est refusée',
             (recherche_de('--output=/x', sortie + '.refus'),
              json.load(open(sortie + '.refus', encoding='utf-8'))['_releve'].get('erreur')), (0, 'référence illisible'))


if __name__ == '__main__':
    if len(sys.argv) == 4 and sys.argv[1] == '--catalogue':
        sys.exit(catalogue_de(sys.argv[2], sys.argv[3]))
    if len(sys.argv) == 4 and sys.argv[1] == '--recherche':
        sys.exit(recherche_de(sys.argv[2], sys.argv[3]))
    sys.exit(main())
