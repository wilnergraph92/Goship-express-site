# -*- coding: utf-8 -*-
"""Éprouve la Phase 6 de GoShip AI, incrément 1 : la DÉTECTION des changements de connaissance.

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
     les fiches touchées sont trouvées par le moteur ; le moteur n'a rien écrit dans la base.

    python3 outils/essais-services/essai-goship-ai-synchro.py
    python3 outils/essais-services/essai-goship-ai-synchro.py --catalogue REF SORTIE.json
        (pour la CI : le relevé du catalogue d'une référence Git, sur une base jetable)
"""
import importlib.util
import json
import os
import re
import subprocess
import sys

ICI = os.path.dirname(os.path.abspath(__file__))
RACINE = os.path.dirname(os.path.dirname(ICI))
sys.dont_write_bytecode = True


def charger(nom, chemin):
    spec = importlib.util.spec_from_file_location(nom, chemin)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


MOTEUR = os.path.join(RACINE, 'outils', 'goship-ai', 'synchro.py')
WORKFLOW = os.path.join(RACINE, '.github', 'workflows', 'connaissances.yml')
Y = charger('synchro', MOTEUR)
IA = ['noyau', 'connaissances', 'donnees', 'formation', 'client']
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
                                'drop role if exists goship_connaissances_import; drop role if exists faux_postgres;')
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
    verifier('… n\'écrit aucun fichier que son rapport (--rapport, --resume)',
             len(re.findall(r"open\(.*?, '[aw]'", source)), 2)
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

    print()
    print('%d vérifications, %d réussies.' % (len(RESULTATS), sum(RESULTATS)))
    return 0 if all(RESULTATS) else 1


if __name__ == '__main__':
    if len(sys.argv) == 4 and sys.argv[1] == '--catalogue':
        sys.exit(catalogue_de(sys.argv[2], sys.argv[3]))
    sys.exit(main())
