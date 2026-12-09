#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Essais COMPLÉMENTAIRES du Communication Center (plan des candidates, §4 : E-02, E-05,
E-06, E-08 ; dossier de revue, §6 : T09 et T16).

Les deux bancs existants (essai-communication-center.py et
essai-communication-concurrence.py) font partie de la version figée pour le spécialiste :
ils ne changent pas. Ce banc-ci s'ajoute à côté, sur la même installation :

  E-06  empreinte des contrats : la chaîne officielle seule, puis les candidates.
        Aucune fonction existante ne disparaît ni ne change de signature ou de type de
        résultat ; aucun droit d'exécution ne s'élargit pour anon ou authenticated ; la
        liste des fonctions redéfinies est comparée à une liste figée ;
  E-05  inventaire des droits : chaque fonction créée ou redéfinie par les candidates
        (définisseur, search_path, exécution par rôle), chaque table du centre (RLS,
        privilèges par rôle), chaque fonction qui lit Vault ; règles invariantes, puis
        comparaison à un inventaire figé ;
  E-08  réception P-08 refusée par la base (déclencheur de banc) : rien n'est écrit à
        moitié, et le même événement est accepté une fois le refus levé ;
  T09   état de l'arrêt illisible (ligne absente, dans une transaction annulée) : la
        porte répond ARRET_INDISPONIBLE et rien ne part ;
  T16   purge des envois terminés et suppression d'un envoi pendant une transmission :
        ni interblocage, ni ligne en cours supprimée avant la fin de sa transmission ;
  E-02  le travailleur lit des retours de fournisseur (point L-1 : sorties puis retours
        dans la même transaction) pendant une confirmation d'arrêt et pendant qu'une
        autre session tient la ligne de l'envoi : ni interblocage, ni effet double.

Base PostgreSQL locale jetable (pgserver), données synthétiques, aucun réseau, aucun
fournisseur. Les douze migrations candidates sont appliquées telles quelles.

Usage : essai-communication-complements.py [--figer]
  --figer  réécrit les listes attendues (donnees/communication-*.txt) à partir de
           l'installation, au lieu de les comparer. À ne faire qu'après relecture.
"""
import importlib.util
import os
import subprocess
import sys
import threading
import time

ICI = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location('banc_cc', os.path.join(ICI, 'essai-communication-center.py'))
C = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(C)
S = C.S
verifier = C.verifier

DONNEES = os.path.join(ICI, 'donnees')
ATTENDU_E05 = os.path.join(DONNEES, 'communication-droits-e05.txt')
ATTENDU_E06 = os.path.join(DONNEES, 'communication-contrats-e06.txt')
FIGER = '--figer' in sys.argv[1:]

# Rôles dont on relève les droits. Les deux rôles du centre n'existent qu'après les
# candidates 005, 006 et 009 : l'instantané d'avant ne les interroge pas.
ROLES_BASE = ('anon', 'authenticated', 'service_role')
ROLES_CENTRE = ('communication_worker', 'communication_webhook')


# ---------------------------------------------------------------------------------
# Outils communs
# ---------------------------------------------------------------------------------

def valeur(db, texte):
    return db.sql(texte).splitlines()[-1].strip()


def session_parallele(db, sql):
    """Une vraie session psql indépendante, lancée en arrière-plan."""
    return subprocess.Popen([str(S.PSQL), '-U', db.su, '-h', db.socket, '-d', S.BASE,
                             '-X', '-q', '-t', '-A', '-v', 'ON_ERROR_STOP=1', '-c', sql],
                            stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)


def attendre(db, condition, delai=15):
    """Attend qu'une session (autre que celle de la requête) soit dans l'état décrit."""
    limite = time.time() + delai
    while time.time() < limite:
        n = int(valeur(db, "select count(*) from pg_catalog.pg_stat_activity "
                           "where datname = current_database() and pid <> pg_catalog.pg_backend_pid() "
                           "and (%s);" % condition))
        if n:
            return True
        time.sleep(0.05)
    return False


def fin_session(processus, delai=30):
    sortie, erreur = processus.communicate(timeout=delai)
    return processus.returncode, (sortie or '').strip(), (erreur or '').strip()


def interblocage(*textes):
    return any('deadlock' in (t or '').lower() or '40P01' in (t or '') for t in textes)


def instantane_fonctions(db, roles):
    """Une ligne par fonction : signature, résultat, définisseur, réglages, empreinte du
    texte complet (pg_get_functiondef) et droit d'exécution de chaque rôle."""
    colonnes = ' || '.join("'\t' || has_function_privilege('%s', p.oid, 'EXECUTE')::text" % r for r in roles)
    lignes = db.sql("""
      select n.nspname || '.' || p.proname || '(' || pg_get_function_identity_arguments(p.oid) || ')'
             || '\t' || pg_get_function_result(p.oid)
             || '\t' || p.prosecdef::text
             || '\t' || coalesce(array_to_string(p.proconfig, ','), '')
             || '\t' || md5(pg_get_functiondef(p.oid))
             || %s
        from pg_proc p join pg_namespace n on n.oid = p.pronamespace
       where n.nspname not in ('pg_catalog', 'information_schema', 'pg_toast')
         and p.prokind in ('f', 'p')
       order by 1;""" % colonnes).splitlines()
    resultat = {}
    for ligne in lignes:
        parties = ligne.split('\t')
        if len(parties) < 5 + len(roles):
            continue
        resultat[parties[0]] = {
            'resultat': parties[1], 'definisseur': parties[2] == 'true', 'reglages': parties[3],
            'empreinte': parties[4],
            'droits': dict(zip(roles, (v == 'true' for v in parties[5:5 + len(roles)]))),
        }
    return resultat


def lire_attendu(chemin):
    if not os.path.exists(chemin):
        return None
    return [l.rstrip('\n') for l in open(chemin, encoding='utf-8')
            if l.strip() and not l.startswith('#')]


def ecrire_attendu(chemin, entete, lignes):
    os.makedirs(os.path.dirname(chemin), exist_ok=True)
    with open(chemin, 'w', encoding='utf-8') as f:
        f.write(entete)
        for l in lignes:
            f.write(l + '\n')


def comparer_a_la_liste(titre, chemin, entete, obtenu):
    if FIGER:
        ecrire_attendu(chemin, entete, obtenu)
        print('  FIGÉ %s (%d lignes) → %s' % (titre, len(obtenu), os.path.relpath(chemin, ICI)))
        return
    attendu = lire_attendu(chemin)
    if attendu is None:
        verifier('%s : liste figée présente (%s)' % (titre, os.path.basename(chemin)), False, True)
        return
    manquants = sorted(set(attendu) - set(obtenu))
    nouveaux = sorted(set(obtenu) - set(attendu))
    for l in manquants[:20]:
        print('       attendu, absent : %s' % l)
    for l in nouveaux[:20]:
        print('       présent, non attendu : %s' % l)
    verifier('%s identique à la liste figée (%d lignes)' % (titre, len(attendu)),
             (manquants, nouveaux), ([], []))


# ---------------------------------------------------------------------------------
# Installation : la chaîne officielle, un instantané, puis les candidates
# ---------------------------------------------------------------------------------

def installer_avec_instantane():
    """Même installation que installer_base_neuve(inclure_s1=True) du banc principal,
    avec un instantané des fonctions entre la chaîne officielle et les candidates."""
    db = S.Base()
    db.sql(S.DOUBLURES)
    db.sql(C.DROITS_SUPABASE)
    for nom in C.CHAINE:
        db.fichier(os.path.join(C.OUTILS, nom))
    C.installer_doublures_crypto_test(db)
    avant = instantane_fonctions(db, ROLES_BASE)
    for chemin in C.FICHIERS_CANDIDATS:
        if os.path.basename(chemin) == '004-communication-transactionnelle.sql':
            db.sql("update public.notification_regles set canaux = array['email','push','whatsapp']::text[] "
                   "where type in ('shipment_received', 'shipment_shipped', 'action_required', "
                   "'action_resolved', 'shipment_available', 'shipment_delivered');")
        C.appliquer_candidate(db, chemin)
    C.appliquer_candidate(db, C.FICHIER_CANDIDATE_S1)
    apres = instantane_fonctions(db, ROLES_BASE + ROLES_CENTRE)
    return db, avant, apres


# ---------------------------------------------------------------------------------
# E-06 — empreinte des contrats
# ---------------------------------------------------------------------------------

def tester_e06_contrats(avant, apres):
    print('\nE-06 — contrats des fonctions existantes avant et après les candidates')
    disparues = sorted(f for f in avant if f not in apres)
    for f in disparues[:20]:
        print('       disparue : %s' % f)
    verifier('aucune fonction de la chaîne officielle ne disparaît', disparues, [])

    resultat_change = sorted('%s : %s → %s' % (f, avant[f]['resultat'], apres[f]['resultat'])
                             for f in avant if f in apres and avant[f]['resultat'] != apres[f]['resultat'])
    for l in resultat_change[:20]:
        print('       type changé : %s' % l)
    verifier('aucun type de résultat ne change', resultat_change, [])

    elargis = sorted('%s → %s' % (f, r) for f in avant if f in apres for r in ('anon', 'authenticated')
                     if not avant[f]['droits'][r] and apres[f]['droits'][r])
    for l in elargis[:20]:
        print('       droit élargi : %s' % l)
    verifier('aucun droit d’exécution ne s’élargit pour anon ou authenticated', elargis, [])

    service_elargi = sorted(f for f in avant if f in apres
                            and not avant[f]['droits']['service_role'] and apres[f]['droits']['service_role'])
    verifier('aucun droit d’exécution ne s’élargit pour service_role', service_elargi, [])

    # Changements voulus, relus et figés : texte redéfini, mode (SECURITY DEFINER /
    # INVOKER) changé, droit de service_role retiré.
    changements = []
    for f in sorted(avant):
        if f not in apres:
            continue
        if avant[f]['empreinte'] != apres[f]['empreinte']:
            changements.append('redefinie\t%s' % f)
        if avant[f]['definisseur'] != apres[f]['definisseur']:
            changements.append('mode\t%s\t%s → %s' % (
                f, *('definer' if v else 'invoker' for v in (avant[f]['definisseur'], apres[f]['definisseur']))))
        if avant[f]['droits']['service_role'] != apres[f]['droits']['service_role']:
            changements.append('service_role\t%s\texécution retirée' % f)
    for l in changements:
        print('       %s' % l.replace('\t', ' '))
    redefinies = [l.split('\t')[1] for l in changements if l.startswith('redefinie')]
    comparer_a_la_liste(
        'E-06 : changements des fonctions existantes', ATTENDU_E06,
        '# E-06 — fonctions de la chaîne officielle que les douze candidates changent :\n'
        '#   redefinie     texte (pg_get_functiondef) différent\n'
        '#   mode          SECURITY INVOKER / DEFINER changé\n'
        '#   service_role  droit d’exécution de service_role retiré\n'
        '# Invariants vérifiés à part : aucune fonction ne disparaît, aucun type de résultat ne\n'
        '# change, aucun droit ne s’élargit (anon, authenticated, service_role).\n'
        '# Généré par essai-communication-complements.py --figer, puis relu. Une ligne de plus\n'
        '# ou de moins fait échouer le banc : tout changement doit être voulu et relu.\n',
        changements)
    return redefinies


# ---------------------------------------------------------------------------------
# E-05 — inventaire des droits et des lectures de Vault
# ---------------------------------------------------------------------------------

def tester_e05_droits(db, avant, apres):
    print('\nE-05 — inventaire des droits et des lectures de Vault')
    touchees = sorted(f for f in apres if f not in avant or avant[f]['empreinte'] != apres[f]['empreinte'])
    # Les doublures du banc (net.*, vault.*, auth.*, extensions.*) n'appartiennent pas
    # au centre ; elles existent avant les candidates et ne sont donc pas « touchées ».
    verifier('fonctions créées ou redéfinies par les candidates relevées', len(touchees) > 50, True)

    sans_chemin = sorted(f for f in touchees if apres[f]['definisseur']
                         and 'search_path=' not in apres[f]['reglages'])
    for f in sans_chemin[:20]:
        print('       SECURITY DEFINER sans search_path : %s' % f)
    verifier('chaque fonction SECURITY DEFINER des candidates fixe son search_path', sans_chemin, [])

    # Seule exception voulue : le lien de désinscription des e-mails (012), ouvert sans
    # connexion ; il figure aussi dans la liste blanche de production/controle-securite.sql.
    ouvertes_anon = sorted(f for f in touchees if apres[f]['droits']['anon'])
    for f in ouvertes_anon[:20]:
        print('       ouverte à anon : %s' % f)
    verifier('seul le lien de désinscription est exécutable par anon (visiteur)', ouvertes_anon,
             ['public.communication_desabonner_courriel(p_destinataire bigint, p_jeton text)'])

    # Usage des secrets par fonction : « lit » = vault.decrypted_secrets (un secret en
    # clair) ; « ecrit » = création ou effacement d'un secret (codes de confirmation
    # WhatsApp) ; « reglage » = appel de lire_reglage, dont les noms de secrets sont relevés.
    lecteurs = db.sql(r"""
      select n.nspname || '.' || p.proname || '(' || pg_get_function_identity_arguments(p.oid) || ')'
             || E'\t' || concat_ws('+',
                  case when p.prosrc ~* 'vault\.decrypted_secrets' then 'lit' end,
                  case when p.prosrc ~* 'vault\.(create_secret|update_secret|secrets)' then 'ecrit' end,
                  case when p.prosrc ~* 'lire_reglage\(' then 'reglage' end)
             || E'\t' || coalesce((select string_agg(distinct m[1], ',' order by m[1])
                                     from regexp_matches(p.prosrc, 'lire_reglage\(''([a-z0-9_]+)''', 'g') m), '')
        from pg_proc p join pg_namespace n on n.oid = p.pronamespace
       where n.nspname not in ('pg_catalog', 'information_schema', 'vault')
         and p.prokind in ('f', 'p')
         and p.prosrc ~* '(vault\.(decrypted_secrets|create_secret|update_secret|secrets)|lire_reglage\()'
       order by 1;""").splitlines()
    lecteurs = [l for l in lecteurs if '\t' in l]
    # Les appelants de lire_reglage de la chaîne officielle restent hors de l'inventaire,
    # sauf s'ils sont redéfinis par les candidates.
    lecteurs = [l for l in lecteurs if l.split('\t')[0] in touchees
                or set(l.split('\t')[1].split('+')) & {'lit', 'ecrit'}]
    usage = {l.split('\t')[0]: (l.split('\t') + ['', ''])[:3] for l in lecteurs}
    vault_ouverts = sorted(f for f, u in usage.items() if 'lit' in u[1] and f in apres
                           and (apres[f]['droits']['anon'] or apres[f]['droits']['authenticated']))
    for f in vault_ouverts:
        print('       lit un secret en clair et ouverte à anon/authenticated : %s' % f)
    verifier('aucune fonction qui lit un secret en clair n’est exécutable par anon ou authenticated',
             vault_ouverts, [])
    ecrivains_invoker = sorted(f for f in usage if f in apres and apres[f]['droits']['authenticated']
                               and not apres[f]['definisseur'])
    verifier('les fonctions ouvertes qui touchent Vault sont toutes SECURITY DEFINER', ecrivains_invoker, [])
    # Les clés d'envoi (e-mail, WhatsApp) ne sont lues que par les adaptateurs, fermés à
    # tous les rôles de connexion ; la clé du webhook seulement par la réception signée
    # (rôle communication_webhook). Le « poivre » des empreintes est lu, à dessein, par les
    # fonctions de consentement en SECURITY DEFINER : il sert au calcul et n'est jamais rendu.
    def lue_par_ouverte(cles, roles):
        return sorted(f for f, u in usage.items() if f in apres
                      and any(k in u[2].split(',') for k in cles)
                      and any(apres[f]['droits'][r] for r in roles))
    cles_envoi = lue_par_ouverte(('email_cle_api', 'whatsapp_jeton', 'whatsapp_numero_id'),
                                 ROLES_BASE + ROLES_CENTRE)
    for f in cles_envoi:
        print('       clé d’envoi lue par une fonction ouverte : %s' % f)
    verifier('les clés d’envoi (e-mail, WhatsApp) ne sont lues par aucune fonction exécutable '
             'par un rôle de connexion', cles_envoi, [])
    cle_webhook = lue_par_ouverte(('communication_cle_webhook',), ('anon', 'authenticated', 'service_role'))
    verifier('la clé du webhook n’est lue par aucune fonction ouverte aux clients ou à service_role',
             cle_webhook, [])
    vault_candidats = [f for f in usage if f in touchees]
    verifier('les usages de Vault par les candidates sont relevés', len(vault_candidats) > 0, True)

    privileges = ("(case when has_table_privilege(r.rolname, c.oid, 'SELECT') then 'S' else '' end || "
                  "case when has_table_privilege(r.rolname, c.oid, 'INSERT') then 'I' else '' end || "
                  "case when has_table_privilege(r.rolname, c.oid, 'UPDATE') then 'U' else '' end || "
                  "case when has_table_privilege(r.rolname, c.oid, 'DELETE') then 'D' else '' end || "
                  "case when has_table_privilege(r.rolname, c.oid, 'TRUNCATE') then 'T' else '' end)")
    tables = db.sql("""
      select n.nspname || '.' || c.relname || E'\\t'
             || case when c.relkind = 'v' then 'vue' else 'rls=' || c.relrowsecurity::text end || E'\\t'
             || string_agg(r.rolname || '=' || coalesce(nullif(%s, ''), '-'), ' ' order by r.rolname)
        from pg_class c join pg_namespace n on n.oid = c.relnamespace
        cross join pg_roles r
       where c.relkind in ('r', 'p', 'v')
         and r.rolname in ('anon', 'authenticated', 'service_role', 'communication_worker', 'communication_webhook')
         and ((n.nspname = 'public' and c.relname like 'communication%%')
              or n.nspname = 'communication_edge'
              or (n.nspname in ('public', 'vault', 'net', 'auth') and exists (
                    select 1 from pg_roles x
                     where x.rolname in ('communication_worker', 'communication_webhook')
                       and (has_table_privilege(x.rolname, c.oid, 'SELECT')
                         or has_table_privilege(x.rolname, c.oid, 'INSERT')
                         or has_table_privilege(x.rolname, c.oid, 'UPDATE')
                         or has_table_privilege(x.rolname, c.oid, 'DELETE')))))
       group by n.nspname, c.relname, c.relrowsecurity, c.relkind
       order by 1;""" % privileges).splitlines()
    tables = [l for l in tables if '\t' in l]
    verifier('tables du centre relevées', len(tables) > 20, True)

    def droits(ligne):
        return dict(p.split('=') for p in ligne.split('\t')[2].split(' '))
    centre = [l for l in tables if l.split('\t')[0].split('.')[1].startswith('communication')
              and l.split('\t')[0].startswith('public.')]
    sans_rls = sorted(l.split('\t')[0] for l in centre if l.split('\t')[1] == 'rls=false')
    for t in sans_rls:
        print('       sans RLS : %s' % t)
    verifier('RLS activée sur chaque table du centre (schéma public ; une vue n’en a pas)', sans_rls, [])
    vues_lues = sorted(l.split('\t')[0] for l in centre if l.split('\t')[1] == 'vue'
                       and droits(l)['authenticated'] != '-')
    verifier('aucune vue du centre n’est lisible directement par authenticated', vues_lues, [])
    visiteurs = sorted('%s anon=%s' % (l.split('\t')[0], droits(l)['anon'])
                       for l in tables if droits(l)['anon'] != '-')
    for t in visiteurs:
        print('       privilège anon : %s' % t)
    verifier('anon n’a aucun privilège sur une table du centre', visiteurs, [])
    ecritures_auth = sorted('%s authenticated=%s' % (l.split('\t')[0], droits(l)['authenticated'])
                            for l in centre if set(droits(l)['authenticated']) & set('IUDT'))
    for t in ecritures_auth:
        print('       écriture directe authenticated : %s' % t)
    verifier('authenticated n’écrit directement dans aucune table du centre', ecritures_auth, [])

    inventaire = []
    for f in touchees:
        d = apres[f]
        chemin = [r for r in d['reglages'].split(',') if r.startswith('search_path=')]
        inventaire.append('fonction\t%s\t%s\t%s\t%s' % (
            f, 'definer' if d['definisseur'] else 'invoker', chemin[0] if chemin else 'search_path?',
            ' '.join('%s=%s' % (r, 'x' if d['droits'].get(r) else '-') for r in ROLES_BASE + ROLES_CENTRE)))
    for l in tables:
        inventaire.append('table\t' + l)
    for l in lecteurs:
        inventaire.append('vault\t' + l)
    comparer_a_la_liste(
        'E-05 : inventaire des droits', ATTENDU_E05,
        '# E-05 — inventaire figé des droits du Communication Center (12 candidates appliquées\n'
        '# sur la chaîne officielle). Trois sortes de lignes :\n'
        '#   fonction  signature  definer|invoker  search_path  exécution par rôle (x = oui)\n'
        '#   table     nom  rls=… ou vue  privilèges par rôle (S I U D T ; - = aucun)\n'
        '#   vault     fonction  lit (vault en clair) / ecrit (vault) / reglage (lire_reglage)\n'
        '#             puis les noms de secrets lus par lire_reglage\n'
        '# Généré par essai-communication-complements.py --figer, puis relu. Toute ligne\n'
        '# ajoutée, retirée ou changée fait échouer le banc.\n',
        inventaire)


# ---------------------------------------------------------------------------------
# Envois transactionnels synthétiques (comme le banc principal)
# ---------------------------------------------------------------------------------

ADAPTATEUR_LOCAL = """
  create or replace function public.communication_expedier_envoi_sans_porte(
    p_envoi public.notification_envois)
  returns bigint language plpgsql security definer set search_path = '' as $local$
  declare v_requete bigint;
  begin
    perform pg_catalog.pg_sleep(case
      when pg_catalog.current_setting('goship.test_p07_hold', true) = 'true' then 6
      else 0.05 end);
    insert into net.envois (url, headers, body)
    values ('local://goship-test-adapter', '{}'::jsonb,
            jsonb_build_object('notification_envoi_id', p_envoi.id, 'canal', p_envoi.canal))
    returning id into v_requete;
    return v_requete;
  end
  $local$;
"""


def preparer_envois(db, nombre):
    """Des colis synthétiques créés par le service métier : chacun donne une notification
    « colis reçu » et un envoi e-mail. Tous les envois sont mis de côté (annule) ; chaque
    essai remet en file ceux dont il a besoin."""
    db.sql("""
      insert into vault.decrypted_secrets (name, decrypted_secret) values
        ('email_cle_api', 'fixture-locale-sans-validite'),
        ('email_expediteur', 'no-reply@goship.test'),
        ('email_fournisseur', 'brevo')
      on conflict (name) do update set decrypted_secret = excluded.decrypted_secret;
      update public.notification_regles set canaux = array['email']::text[]
       where type in ('shipment_received', 'shipment_shipped', 'action_required',
                      'action_resolved', 'shipment_available', 'shipment_delivered');
    """)
    db.sql(ADAPTATEUR_LOCAL)
    ids = []
    for i in range(nombre):
        cree = S.creer(db, C.ADMIN, {
            'client_id': C.CLIENT7, 'description': 'Colis synthétique complémentaire %d' % i,
            'expediteur': 'Fixture locale', 'poids_lb': 1, 'service': 'aerien',
            'lieu': 'Miami (Medley), FL', 'pays_destination': 'DO', 'destination': 'Santo Domingo',
        }, cle='complements-%d' % i, facturer=False)
        colis_id = ((cree or {}).get('colis') or {}).get('id')
        if colis_id:
            v = valeur(db, "select coalesce(max(e.id)::text, '') from public.notification_envois e "
                           "join public.notifications n on n.id = e.notification_id "
                           "where n.colis_id = '%s' and e.canal = 'email';" % colis_id)
            if v.isdigit():
                ids.append(int(v))
    db.sql("update public.notification_envois set statut = 'annule', code_erreur = 'BANC_COMPLEMENTS' "
           "where statut = 'attente';")
    verifier('%d envois e-mail synthétiques préparés' % nombre, len(ids), nombre)
    return ids


def remettre_en_file(db, *ids):
    db.sql("update public.notification_envois set statut = 'attente', code_erreur = null, requete = null, "
           "verrouille_le = null, prochain_essai_le = now() where id in (%s);" % ','.join(map(str, ids)))


def etat_envoi(db, envoi):
    return valeur(db, "select statut || '|' || coalesce(code_erreur, '') from public.notification_envois "
                      "where id = %d;" % envoi)


def requetes_pour(db, envoi):
    return valeur(db, "select count(*) from net.envois where body ->> 'notification_envoi_id' = '%d';" % envoi)


# ---------------------------------------------------------------------------------
# E-08 — réception P-08 refusée par la base
# ---------------------------------------------------------------------------------

def recevoir_brut(db, identifiant, telephone, jti):
    """Le webhook P-08 tel que l'Edge l'appelle ; sortie brute (JSON ou erreur)."""
    charge = C.json.dumps({'id': identifiant, 'type': 'inbound', 'telephone': telephone, 'texte': 'STOP',
                           'bouton': None, 'survenu_le': '2026-11-22T12:00:00Z'}, separators=(',', ':'))
    signature = valeur(db, "select encode(extensions.hmac('meta:' || $c41$%s$c41$, "
                           "'synthetic-webhook-secret','sha256'),'hex');" % charge)
    sortie = C.communication_edge_role_sql(
        db, 'communication_webhook',
        "select communication_edge.communication_edge_webhook_recevoir_evenement("
        "'meta',$c41$%s$c41$,'%s');" % (charge, signature), jti)
    try:
        return C.rpc_json(sortie), sortie
    except ValueError:
        return None, sortie


def tester_e08_reception_refusee(db):
    print('\nE-08 — réception P-08 refusée par la base (déclencheur de banc)')
    C.configurer_consentement_test(db)  # poivre des empreintes, comme les autres bancs
    db.sql("insert into vault.decrypted_secrets(name,decrypted_secret) "
           "values ('communication_cle_webhook','synthetic-webhook-secret') "
           "on conflict(name) do update set decrypted_secret=excluded.decrypted_secret;")
    identifiant = 'meta:complements-e08'
    evenement = C.identifiant_evenement_p08(db, identifiant)

    def lignes():
        return (valeur(db, "select count(*) from public.communication_evenements_fournisseur "
                           "where evenement_id = '%s';" % evenement),
                valeur(db, "select count(*) from public.communication_evenements_traitement t "
                           "join public.communication_evenements_fournisseur f on f.id = t.evenement_id "
                           "where f.evenement_id = '%s';" % evenement))

    temoin, sortie = recevoir_brut(db, 'meta:complements-e08-temoin', '+17865550105', 'synthetic-webhook-jti-e08-temoin')
    if not verifier('E-08 : témoin — sans déclencheur, la réception aboutit', (temoin or {}).get('ok'), True):
        print('       sortie : %s' % sortie[-300:].replace('\n', ' | '))

    for numero, table in enumerate(('communication_evenements_traitement', 'communication_evenements_fournisseur')):
        db.sql("""
          create or replace function public.banc_e08_refus() returns trigger
          language plpgsql as $b$ begin raise exception 'BANC_E08_REFUS'; end $b$;
          create trigger banc_e08 before insert on public.%s
            for each row execute function public.banc_e08_refus();""" % table)
        reponse, sortie = recevoir_brut(db, identifiant, '+17865550105', 'synthetic-webhook-jti-e08-refus-%d' % numero)
        verifier('E-08 (%s refusée) : la réception échoue sur le refus de la base (BANC_E08_REFUS)' % table,
                 (reponse, 'BANC_E08_REFUS' in sortie), (None, True))
        verifier('E-08 (%s refusée) : rien n’est écrit à moitié (ni l’événement, ni sa file)' % table,
                 lignes(), ('0', '0'))
        db.sql('drop trigger banc_e08 on public.%s; drop function public.banc_e08_refus();' % table)

    reponse, sortie = recevoir_brut(db, identifiant, '+17865550105', 'synthetic-webhook-jti-e08-reprise')
    verifier('E-08 : le même événement, renvoyé après le refus, est accepté (pas un rejeu)',
             ((reponse or {}).get('ok'), bool((reponse or {}).get('rejeu'))), (True, False))
    verifier('E-08 : un seul événement et une seule entrée de file', lignes(), ('1', '1'))
    reponse, sortie = recevoir_brut(db, identifiant, '+17865550105', 'synthetic-webhook-jti-e08-rejeu')
    verifier('E-08 : un troisième envoi du fournisseur est reconnu comme rejeu',
             (bool((reponse or {}).get('rejeu')), lignes()), (True, ('1', '1')))


# ---------------------------------------------------------------------------------
# T09 — état de l'arrêt illisible
# ---------------------------------------------------------------------------------

def tester_t09_arret_illisible(db, envoi):
    print('\nT09 — état de l’arrêt illisible (ligne absente, transaction annulée)')
    avant = valeur(db, 'select count(*) from net.envois;')
    remettre_en_file(db, envoi)
    sortie = db.sql("""
      begin;
      alter table public.communication_arret disable trigger communication_arret_permanent;
      delete from public.communication_arret;
      select 'porte=' || coalesce(public.communication_autoriser_sortie('envoi', 'email'), 'ouverte');
      select 'travailleur=' || public.traiter_notifications(5)::text;
      select 'envoi=' || statut from public.notification_envois where id = %d;
      select 'requetes=' || count(*) from net.envois;
      rollback;""" % envoi)
    valeurs = dict(l.split('=', 1) for l in sortie.splitlines() if '=' in l)
    verifier('T09 : la porte répond ARRET_INDISPONIBLE quand l’état de l’arrêt est absent',
             valeurs.get('porte'), 'ARRET_INDISPONIBLE')
    verifier('T09 : le travailleur ne transmet rien (envoi resté en file, aucune requête)',
             (valeurs.get('envoi'), valeurs.get('requetes')), ('attente', avant))
    verifier('T09 : la confirmation d’arrêt refuse un état absent (ARRET_LIGNE_ABSENTE)',
             db.erreur('sql', """
               begin;
               alter table public.communication_arret disable trigger communication_arret_permanent;
               delete from public.communication_arret;
               select public.communication_confirmer_arret();
               rollback;"""), 'ARRET_LIGNE_ABSENTE')
    verifier('T09 : hors de la transaction annulée, l’état est intact et la porte s’ouvre',
             (valeur(db, 'select count(*) from public.communication_arret;'),
              valeur(db, "select coalesce(public.communication_autoriser_sortie('envoi','email'),'ouverte');")),
             ('1', 'ouverte'))
    verifier('T09 : protection de la ligne d’arrêt toujours active',
             db.erreur('sql', 'delete from public.communication_arret;') != 'aucune', True)
    db.sql("update public.notification_envois set statut = 'annule', code_erreur = 'BANC_COMPLEMENTS' "
           "where id = %d;" % envoi)


# ---------------------------------------------------------------------------------
# T16 — nettoyage des données pendant l'envoi
# ---------------------------------------------------------------------------------

def tester_t16_nettoyage_pendant_envoi(db, en_vol, anciens):
    print('\nT16 — purge et suppression pendant une transmission (clés étrangères comprises)')
    # Trois envois terminés de plus de 180 jours, avec leur historique (clé étrangère
    # « on delete cascade » de la candidate 004) : la purge officielle doit les emporter.
    db.sql("update public.notification_envois set statut = 'envoye', code_erreur = null, "
           "cree_le = now() - interval '200 days' where id in (%s);" % ','.join(map(str, anciens)))
    db.sql("insert into public.communication_transactionnelle_historique "
           "(notification_envoi_id, statut, tentative) select id, 'envoye', 1 "
           "from public.notification_envois where id in (%s);" % ','.join(map(str, anciens)))
    remettre_en_file(db, en_vol)
    avant = int(valeur(db, "select count(*) from public.communication_transactionnelle_historique "
                           "where notification_envoi_id in (%s);" % ','.join(map(str, anciens))))

    travailleur = session_parallele(db, "set goship.test_p07_hold = 'true'; "
                                        "select public.traiter_notifications(1);")
    verifier('T16 : le travailleur est en pleine transmission (adaptateur en pause)',
             attendre(db, "wait_event = 'PgSleep'"), True)

    debut = time.monotonic()
    purge = session_parallele(db, "set lock_timeout = '10s'; select public.notifications_quotidiennes();")
    code_p, sortie_p, erreur_p = fin_session(purge)
    duree_purge = time.monotonic() - debut
    verifier('T16 : la purge des envois terminés passe pendant la transmission, sans attendre',
             (code_p, duree_purge < 3), (0, True))
    verifier('T16 : la purge emporte les trois envois de plus de 180 jours et leur historique',
             (valeur(db, "select count(*) from public.notification_envois where id in (%s);"
                         % ','.join(map(str, anciens))),
              valeur(db, "select count(*) from public.communication_transactionnelle_historique "
                         "where notification_envoi_id in (%s);" % ','.join(map(str, anciens))), avant > 0),
             ('0', '0', True))

    # Suppression de la ligne en cours de transmission (le chemin d'une cascade depuis sa
    # notification ou son compte) : elle doit attendre la fin de la transmission.
    debut = time.monotonic()
    suppression = session_parallele(db, "set lock_timeout = '15s'; "
                                        "delete from public.notification_envois where id = %d;" % en_vol)
    verifier('T16 : la suppression de la ligne en vol attend le travailleur',
             attendre(db, "wait_event_type = 'Lock'"), True)
    verifier('T16 : pendant l’attente, la ligne existe encore (rien de supprimé avant l’heure)',
             valeur(db, "select count(*) from public.notification_envois where id = %d;" % en_vol), '1')
    code_t, sortie_t, erreur_t = fin_session(travailleur)
    code_s, sortie_s, erreur_s = fin_session(suppression)
    duree_suppression = time.monotonic() - debut
    verifier('T16 : ni le travailleur ni la suppression n’échouent (aucun interblocage)',
             (code_t, code_s, interblocage(erreur_t, erreur_s, erreur_p)), (0, 0, False))
    verifier('T16 : le travailleur a transmis une fois, la suppression est passée après lui',
             ('"envoyes": 1' in sortie_t, requetes_pour(db, en_vol), duree_suppression > 2),
             (True, '1', True))
    requete = valeur(db, "select max(id) from net.envois where body ->> 'notification_envoi_id' = '%d';" % en_vol)
    db.sql("insert into net._http_response (id, status_code, content, error_msg) "
           "values (%s, 200, '{\"id\":\"local-accepted\"}', null);" % requete)
    verifier('T16 : la réponse tardive d’un envoi supprimé est ignorée sans erreur',
             db.erreur('sql', 'select public.traiter_notifications(5);'), 'aucune')


# ---------------------------------------------------------------------------------
# E-02 — retours lus pendant une confirmation d'arrêt (point L-1)
# ---------------------------------------------------------------------------------

def preparer_retour(db, envoi, message):
    """Un envoi déjà transmis (statut envoi, réponse pg_net pas encore arrivée) et le
    retour « sent » du fournisseur qui le concerne, prêt à être lu par le travailleur."""
    db.sql("""
      update public.notification_envois
         set statut = 'envoi', fournisseur = 'brevo', message_id = '%(m)s', requete = -%(e)d,
             verrouille_le = now(), code_erreur = null
       where id = %(e)d;
      insert into public.communication_evenements_fournisseur
        (fournisseur, evenement_id, type, message_id, survenu_le)
      values ('brevo', 'complements-%(m)s', 'sent', '%(m)s', now());
      insert into public.communication_evenements_traitement (evenement_id, etat, priorite, classe)
      select id, 'a_traiter', 2, 'autre' from public.communication_evenements_fournisseur
       where evenement_id = 'complements-%(m)s';""" % {'m': message, 'e': envoi})


def resultat_retour(db, message):
    return valeur(db, "select t.etat || '|' || coalesce(t.resultat, '') "
                      "from public.communication_evenements_traitement t "
                      "join public.communication_evenements_fournisseur f on f.id = t.evenement_id "
                      "where f.evenement_id = 'complements-%s';" % message)


def tester_e02_retours_pendant_arret(db, retour, sortie, retour_long, sortie_long, autre):
    print('\nE-02 — retours lus par le travailleur pendant une confirmation d’arrêt (L-1)')
    db.sql("select public.traiter_notifications(50);")  # file vide avant l'essai

    # A. Ligne tenue plus longtemps que le lock_timeout (3 s) du lecteur de retours, avec
    #    un envoi en file dans le même passage. Le passage échoue en entier (55P03) : la
    #    sortie est annulée avec lui (aucune requête), rien n'est à moitié fait, et le
    #    passage suivant transmet l'envoi une fois et lit le retour une fois.
    preparer_retour(db, retour_long, 'e02-long')
    remettre_en_file(db, sortie_long)
    tenue = session_parallele(db, "begin; select id from public.notification_envois where id = %d for update; "
                                  "select pg_sleep(5); commit;" % retour_long)
    attendre(db, "wait_event = 'PgSleep'")
    sortie_tr = db.sql('select public.traiter_notifications(5);', echec_permis=True)
    fin_session(tenue)
    verifier('E-02 (ligne tenue 5 s) : le passage s’arrête sur le délai de verrou, sans interblocage',
             ('lock timeout' in sortie_tr.lower() or '55P03' in sortie_tr, interblocage(sortie_tr)),
             (True, False))
    verifier('E-02 (ligne tenue 5 s) : la sortie du même passage est annulée avec lui (rien ne part)',
             (etat_envoi(db, sortie_long), requetes_pour(db, sortie_long)), ('attente|', '0'))
    verifier('E-02 (ligne tenue 5 s) : rien n’est à moitié fait (retour en file, envoi inchangé)',
             (resultat_retour(db, 'e02-long'), etat_envoi(db, retour_long)), ('a_traiter|', 'envoi|'))
    db.sql('select public.traiter_notifications(5);')
    verifier('E-02 (ligne tenue 5 s) : le passage suivant transmet une fois et lit le retour une fois',
             (requetes_pour(db, sortie_long), resultat_retour(db, 'e02-long'), etat_envoi(db, retour_long)),
             ('1', 'traite|ACCEPTE_FOURNISSEUR', 'envoye|'))
    requete = valeur(db, 'select requete from public.notification_envois where id = %d;' % sortie_long)
    db.sql("insert into net._http_response (id, status_code, content, error_msg) "
           "values (%s, 200, '{\"id\":\"local-accepted\"}', null);" % requete)
    db.sql('select public.traiter_notifications(5);')

    # B. Ligne tenue 2 s (moins que le délai) pendant que le travailleur, porte ouverte
    #    (V0 partagé), attend V4 pour lire le retour ; demande puis confirmation d'arrêt.
    preparer_retour(db, retour, 'e02-court')
    remettre_en_file(db, sortie)
    tenue = session_parallele(db, "begin; select id from public.notification_envois where id = %d for update; "
                                  "select pg_sleep(2); commit;" % retour)
    verifier('E-02 : une session tient la ligne de l’envoi (V4)', attendre(db, "wait_event = 'PgSleep'"), True)
    travailleur = session_parallele(db, 'select public.traiter_notifications(5);')
    verifier('E-02 : le travailleur, porte ouverte, attend la ligne pour lire le retour',
             attendre(db, "wait_event_type = 'Lock' and query like '%traiter_notifications%'"), True)
    demande = C.service_json(db, "select public.communication_demander_arret('arrêt pendant retours (E-02)');")
    debut = time.monotonic()
    confirmation = C.service_json(db, 'select public.communication_confirmer_arret();')
    duree = time.monotonic() - debut
    code_t, sortie_t, erreur_t = fin_session(travailleur)
    code_h, sortie_h, erreur_h = fin_session(tenue)
    verifier('E-02 : demande enregistrée sans attendre', demande.get('etat'), 'STOP_REQUESTED')
    verifier('E-02 : aucun interblocage ni échec (travailleur, session tenue)',
             (code_t, code_h, interblocage(erreur_t, erreur_h)), (0, 0, False))
    verifier('E-02 : la confirmation attend la fin du travailleur, puis répond (moins de 3 s)',
             (duree < 3, confirmation.get('etat') in ('STOP_PENDING', 'STOP_CONFIRMED')), (True, True))
    verifier('E-02 : la confirmation voit la transmission en cours (STOP_PENDING)',
             (confirmation.get('etat'), confirmation.get('raison')), ('STOP_PENDING', 'TRANSMISSIONS_EN_COURS'))
    verifier('E-02 : le retour est appliqué une seule fois (envoi accepté par le fournisseur)',
             (etat_envoi(db, retour), resultat_retour(db, 'e02-court')),
             ('envoye|', 'traite|ACCEPTE_FOURNISSEUR'))
    verifier('E-02 : l’envoi en file, autorisé avant la demande, est parti une seule fois',
             (etat_envoi(db, sortie).split('|')[0], requetes_pour(db, sortie)), ('envoi', '1'))

    # C. Après la demande, la porte est fermée : rien ne part ; la réponse du dernier envoi
    #    arrive, le travailleur la lit (sans porte), et l'arrêt se confirme.
    remettre_en_file(db, autre)
    db.sql('select public.traiter_notifications(5);')
    verifier('E-02 : après la demande, la porte reste fermée (aucune nouvelle transmission)',
             (etat_envoi(db, autre).split('|')[0], requetes_pour(db, autre)), ('attente', '0'))
    requete = valeur(db, 'select requete from public.notification_envois where id = %d;' % sortie)
    db.sql("insert into net._http_response (id, status_code, content, error_msg) "
           "values (%s, 200, '{\"id\":\"local-accepted\"}', null);" % requete)
    db.sql('select public.traiter_notifications(5);')
    confirmation = C.service_json(db, 'select public.communication_confirmer_arret();')
    verifier('E-02 : la réponse lue, l’arrêt est confirmé (STOP_CONFIRMED)',
             (etat_envoi(db, sortie).split('|')[0], confirmation.get('etat')), ('envoye', 'STOP_CONFIRMED'))


def main():
    print('Communication Center — essais complémentaires, PostgreSQL local jetable, données synthétiques')
    S.BASE = 'goship_communication_complements'
    db = None
    try:
        db, avant, apres = installer_avec_instantane()
        tester_e06_contrats(avant, apres)
        tester_e05_droits(db, avant, apres)
        if not FIGER:
            C.preparer_comptes(db)
            envois = preparer_envois(db, 9)
            if len(envois) == 9:
                tester_e08_reception_refusee(db)
                tester_t09_arret_illisible(db, envois[0])
                tester_t16_nettoyage_pendant_envoi(db, envois[1], envois[2:5])
                tester_e02_retours_pendant_arret(db, envois[5], envois[6], envois[7], envois[8], envois[0])
    finally:
        if db is not None:
            db._psql(db.su, 'postgres', 'drop database if exists %s with (force);' % S.BASE, echec_permis=True)
        for serveur in reversed(C.SERVEURS):
            try:
                serveur.cleanup()
            except Exception:
                pass
        C.shutil.rmtree(S.TRAVAIL, ignore_errors=True)
        C.shutil.rmtree(C.RUNTIME_PG, ignore_errors=True)
    total, reussis = len(S.RESULTATS), sum(S.RESULTATS)
    print('\nRésultat : %d/%d vérifications réussies.' % (reussis, total))
    sys.exit(0 if total and reussis == total else 1)


if __name__ == '__main__':
    main()
