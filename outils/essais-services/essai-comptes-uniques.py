# -*- coding: utf-8 -*-
"""Comptes uniques : un téléphone et un e-mail par compte client (outils/supabase-comptes-uniques.sql).

Base jetable sur toute la chaîne des migrations, comme les autres bancs ; aucune requête
sortante, rien ne touche la base de production. Supabase Auth est joué par des écritures
dans la doublure d'auth.users : une inscription est un insert (comme GoTrue), un code SMS
vérifié est un update de phone et phone_confirmed_at (comme verifyOtp).

  A. installation par-dessus une base en service avec des doublons : ils sont marqués, rien
     d'autre ne change ; trois fois de suite ;
  B. le numéro normalisé (E.164), cas par cas ;
  C. l'inscription : même numéro écrit autrement, même adresse, numéro illisible, compte
     Google sans numéro ; deux inscriptions au même instant (une seule passe) ;
  D. le changement de numéro : refus, historique, avis au client, marques qui tombent, même
     depuis le SQL Editor (déclencheur, puis index) ;
  E. le code SMS : préparation (limites, numéro pris, reconnexion récente), recopie du numéro
     vérifié, changement par code obligatoire ;
  F. les pré-alertes quand la vérification est obligatoire ;
  G. bienvenue et parrainage : une fois par numéro, même après une suppression du compte ;
  H. la gestion des doublons et la fusion (refus, transaction, archivage, rien de l'historique
     ne bouge) ;
  I. les droits.

    python3 outils/essais-services/essai-comptes-uniques.py
"""
import importlib.util
import json
import os
import sys
import threading
import time

ICI = os.path.dirname(os.path.abspath(__file__))
sys.dont_write_bytecode = True
_spec = importlib.util.spec_from_file_location('essai_moteur', os.path.join(ICI, 'essai-moteur-suivi.py'))
M = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(M)
S = M.S

ADMIN, MARIE, JEAN, EMPLOYE, GERANT = S.ADMIN, M.MARIE, M.JEAN, M.EMPLOYE, M.GERANT
LUC = '11111111-0000-0000-0000-0000000000a1'
ROSE = '11111111-0000-0000-0000-0000000000a2'
TOM = '11111111-0000-0000-0000-0000000000a3'
verifier, jsonq, creer, un = S.verifier, S.jsonq, S.creer, S.un
CHAINE = M.CHAINE
NOUVEAU = 'supabase-comptes-uniques.sql'
NEUTRE = ('Ce numéro de téléphone ou cette adresse email est peut-être déjà associé à un compte GoShip Express. '
          'Veuillez vous connecter ou récupérer votre compte existant.')


def q(v):
    return "'" + str(v).replace("'", "''") + "'"


def js(d):
    return "%s::jsonb" % q(json.dumps(d))


def uid(n):
    return '22222222-0000-0000-0000-%012d' % n


def inscription(uid_, email, telephone='', pays='HT', nom='Client essai', extra=None):
    meta = {'nom_complet': nom, 'pays': pays, 'ville': 'Pétion-Ville', 'telephone': telephone, 'langue': 'fr'}
    meta.update(extra or {})
    return ("insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data) values (%s, %s, now(), %s);"
            % (q(uid_), q(email), js(meta)))


def erreur(db, compte, texte):
    e = db.erreur(compte, texte)
    return 'permission' if e.startswith('permission denied') else e


def jeton(db, compte, texte, il_y_a=None, echec_permis=False):
    """Comme le site, avec la date de connexion dans le jeton (amr), il y a « il_y_a » secondes."""
    claims = {'sub': compte}
    if il_y_a is not None:
        claims['amr'] = [{'method': 'password', 'timestamp': int(time.time()) - il_y_a}]
    entete = "set role authenticated;\nset request.jwt.claims = %s;\n" % q(json.dumps(claims))
    return db._psql('authenticator', S.BASE, entete + texte, echec_permis)


def jeton_json(db, compte, texte, il_y_a=None):
    lignes = [l for l in jeton(db, compte, texte, il_y_a).splitlines() if l.strip().startswith('{')]
    return json.loads(lignes[-1])


def jeton_erreur(db, compte, texte, il_y_a=None):
    for l in jeton(db, compte, texte, il_y_a, True).splitlines():
        if l.startswith('ERROR:'):
            return l.split(':', 1)[1].strip()
    return 'aucune'


def ligne(db, client, champs="telephone || '|' || coalesce(telephone_e164, '-') || '|' || doublon_a_revoir"):
    return un(db, "select %s from clients where id = %s;" % (champs, q(client)))


def verifier_sms(db, client, e164):
    """Ce que fait Supabase Auth après verifyOtp : le numéro sans « + », confirmé."""
    return "update auth.users set phone = %s, phone_confirmed_at = now() where id = %s;" % (q(e164.lstrip('+')), q(client))


def historique(db, client):
    return un(db, "select coalesce(string_agg(coalesce(ancien, '-') || '>' || coalesce(nouveau, '-') || ':' || source, ' ' "
                  "order by id), '') from telephones_historique where client_id = %s;" % q(client))


def avis(db, client):
    return un(db, "select count(*) || ':' || coalesce(max(donnees ->> 'fin'), '') from notifications "
                  "where client_id = %s and type = 'phone_changed';" % q(client))


def historiques(db):
    """Les tables que la fusion et le reste ne doivent jamais changer."""
    tables = ('colis', 'colis_historique', 'factures', 'facture_lignes', 'paiements', 'compta_ecritures', 'compta_lignes')
    return {t: un(db, "select count(*) || ':' || md5(coalesce(string_agg(to_jsonb(x)::text, '|' order by to_jsonb(x)::text), '')) "
                      "from public.%s x;" % t) for t in tables}


def colis(db, client, poids=3):
    return creer(db, ADMIN, {'client_id': client, 'description': 'Vêtements', 'poids_lb': poids, 'service': 'aerien',
                             'pays_destination': 'HT', 'destination': 'Pétion-Ville', 'lieu': 'Miami (Medley), FL'})


def livrer(db, colis_id):
    for e in ('embarque', 'distribution', 'succursale', 'disponible', 'livre'):
        S.statut(db, ADMIN, [colis_id], e, 'Pétion-Ville' if e == 'disponible' else 'Miami')


def main():
    db = S.Base()
    db.sql(S.DOUBLURES)

    print('A. Installation par-dessus une base en service, avec des doublons')
    verifier('ce fichier est le dernier de la chaîne officielle, après supabase-balance-devise.sql',
             (CHAINE[-1], CHAINE[CHAINE.index(NOUVEAU) - 1]) if NOUVEAU in CHAINE else None,
             (NOUVEAU, 'supabase-balance-devise.sql'))
    for f in CHAINE[:CHAINE.index(NOUVEAU)]:
        db.fichier(M.chemin(f))
    # L'équipe partage le numéro de l'agence : jamais un doublon
    for u, email, nom in ((ADMIN, 'equipe@goship.test', 'Ada Admin'), (EMPLOYE, 'employe@goship.test', 'Emma Employée'),
                          (GERANT, 'gerant@goship.test', 'Gaston Gérant')):
        db.sql(inscription(u, email, '+1 305 555 0100', 'US', nom))
    db.sql("select public.definir_admin('equipe@goship.test');")
    jsonq(db, ADMIN, "select public.changer_role('employe@goship.test', 'employe');")
    jsonq(db, ADMIN, "select public.changer_role('gerant@goship.test', 'gerant');")
    # Avant ce fichier, rien n'empêchait : le même numéro écrit de trois façons, la même adresse
    db.sql(inscription(MARIE, 'marie@exemple.com', '+509 3412 3456', nom='Marie-Ange Dorvil'))
    db.sql(inscription(JEAN, 'jean@exemple.com', '34123456', nom='Jean Pierre'))
    db.sql(inscription(ROSE, 'rose@exemple.com', '509-3412-3456', nom='Rose Pierre'))
    db.sql(inscription(TOM, 'TOM@exemple.com', '+1 809 555 0101', 'DO', 'Tom Ruiz'))
    db.sql(inscription(uid(90), 'tom@exemple.com', '+1 809 555 0199', 'DO', 'Tomas Ruiz'))
    db.sql(inscription(LUC, 'luc@exemple.com', '+509 3700 0001', nom='Luc Jean'))
    db.sql(inscription(uid(91), 'vieux@exemple.com', 'appelez le bureau', nom='Ancien profil'))
    c1 = colis(db, MARIE)
    avant = historiques(db)
    journal_avant = int(un(db, "select count(*) from journal_audit;"))
    for _ in range(3):
        sortie = db.fichier(M.chemin(NOUVEAU))
    verifier('le fichier s\'installe trois fois de suite', 'oui', 'oui')
    verifier('contrôle : 5 colonnes | 5 tables | 7 déclencheurs | 2 index | 5 à revoir | fermées | éteints',
             [l for l in sortie.splitlines() if '|' in l][-1].replace(' ', ''), '5|5|7|2|5|f|t')
    verifier('marqués : les trois du même numéro, les deux de la même adresse ; ni l\'équipe ni Luc',
             un(db, "select string_agg(nom_complet, ', ' order by nom_complet) from clients where doublon_a_revoir;"),
             'Jean Pierre, Marie-Ange Dorvil, Rose Pierre, Tom Ruiz, Tomas Ruiz')
    verifier('les trois écritures du même numéro donnent +50934123456',
             un(db, "select string_agg(distinct telephone_e164, ',') from clients where id in (%s, %s, %s);"
                    % (q(MARIE), q(JEAN), q(ROSE))), '+50934123456')
    verifier('un ancien numéro illisible reste tel quel (aucun numéro calculé, pas refusé)',
             ligne(db, uid(91)), 'appelez le bureau|-|false')
    verifier('colis, factures, paiements, comptabilité : inchangés', historiques(db), avant)
    verifier('le journal garde le marquage, avec son motif (5 lignes, une seule fois)',
             un(db, "select count(*) || '|' || min(motif) from journal_audit where motif like 'Doublon possible%%';"), '5|Doublon possible repéré à l\'installation (comptes uniques)')
    verifier('rejoué : aucune ligne de journal de plus', int(un(db, "select count(*) from journal_audit;")) - journal_avant, 5)
    verifier('réglages éteints : aucun code exigé',
             un(db, "select verification_obligatoire || '|' || changement_par_code from comptes_reglage;"), 'false|false')

    print('\nB. Le numéro normalisé')
    cas = [('+509 3412 3456', 'HT', '+50934123456'), ('3412-3456', 'HT', '+50934123456'), ('(509) 3412 3456', '', '+50934123456'),
           ('00509 34 12 34 56', 'US', '+50934123456'), ('809 555 0101', 'DO', '+18095550101'), ('1-809-555-0101', 'HT', '+18095550101'),
           ('+1 (305) 555-0100', 'HT', '+13055550100'), ('305 555 0100', 'HT', '-'), ('1234 5678', 'HT', '-'),
           ('+509 1234 5678', 'HT', '-'), ('+1 055 555 0100', 'US', '-'), ('+33 6 12 34 56 78', 'HT', '+33612345678'),
           ('abc', 'HT', '-'), ('', 'HT', '-'), ('+509 3412 345', 'HT', '-'), ('12345678', '', '-'), ('34123456', '', '+50934123456')]
    obtenus = [un(db, "select coalesce(public.normaliser_telephone(%s, %s), '-');" % (q(t), q(p))) for t, p, _ in cas]
    for (t, p, attendu), o in zip(cas, obtenus):
        verifier('« %s » (%s) → %s' % (t, p or 'sans pays', attendu), o, attendu)
    verifier('masqué pour l\'équipe : +509 ••• ••56', un(db, "select public.masquer_telephone('+50934123456');"), '+509 ••• ••56')
    verifier('adresse masquée : m•••@exemple.com', un(db, "select public.masquer_email('marie@exemple.com');"), 'm•••@exemple.com')

    print('\nC. L\'inscription')
    verifier('même numéro écrit autrement : refus neutre',
             erreur(db, 'sql', inscription(uid(1), 'nouveau1@exemple.com', '3412 3456')), 'ACCOUNT_MAYBE_EXISTS')
    verifier('la phrase est celle demandée, sans dire si c\'est le numéro ou l\'adresse',
             NEUTRE in db.sql(inscription(uid(1), 'nouveau1@exemple.com', '3412 3456'), True), True)
    verifier('même numéro que Luc (pas marqué) : refus neutre',
             erreur(db, 'sql', inscription(uid(2), 'nouveau2@exemple.com', '+50937000001')), 'ACCOUNT_MAYBE_EXISTS')
    verifier('même adresse en majuscules (Luc) : refus neutre',
             erreur(db, 'sql', inscription(uid(3), 'LUC@Exemple.com ', '+509 3700 0003')), 'ACCOUNT_MAYBE_EXISTS')
    verifier('numéro illisible : refusé (PHONE_INVALID)',
             erreur(db, 'sql', inscription(uid(4), 'nouveau4@exemple.com', '+509 12')), 'PHONE_INVALID')
    verifier('aucun de ces comptes n\'existe', un(db, "select count(*) from clients where id in (%s);"
                                                      % ','.join(q(uid(n)) for n in (1, 2, 3, 4))), '0')
    db.sql(inscription(uid(5), 'google@exemple.com', '', nom='Compte Google'))
    verifier('compte Google sans numéro : accepté', ligne(db, uid(5)), '|-|false')
    db.sql(inscription(uid(6), 'neuf@exemple.com', '+509 3700 0006', nom='Nouveau client'))
    verifier('nouveau numéro : accepté, au format international', ligne(db, uid(6)), '+509 3700 0006|+50937000006|false')
    # Deux inscriptions au même instant, même numéro : la première garde son verrou 2 secondes
    sorties = [None, None]

    def inscrire(i, texte, attente):
        time.sleep(attente)
        sorties[i] = db.sql(texte, True)
    fils = [threading.Thread(target=inscrire, args=(0, 'begin; ' + inscription(uid(7), 'a7@exemple.com', '+509 3700 0007')
                                                     + ' select pg_sleep(2); commit;', 0)),
            threading.Thread(target=inscrire, args=(1, inscription(uid(8), 'a8@exemple.com', '37000007'), 0.7))]
    for f in fils:
        f.start()
    for f in fils:
        f.join()
    verifier('deux inscriptions simultanées : une seule passe, la seconde a le refus neutre',
             (un(db, "select count(*) from clients where telephone_e164 = '+50937000007';"),
              'ACCOUNT_MAYBE_EXISTS' in (sorties[1] or ''), 'duplicate key' in (sorties[1] or '')), ('1', True, False))

    print('\nD. Le changement de numéro')
    verifier('Luc prend le numéro de Marie (marquée) : refusé',
             erreur(db, LUC, "update clients set telephone = '+509 3412 3456' where id = %s;" % q(LUC)), 'PHONE_ALREADY_USED')
    verifier('Luc écrit un numéro illisible : refusé',
             erreur(db, LUC, "update clients set telephone = '3412' where id = %s;" % q(LUC)), 'PHONE_INVALID')
    db.comme(LUC, "update clients set telephone = '3700-0001', nom_complet = 'Luc Jean' where id = %s;" % q(LUC))
    verifier('le même numéro réécrit autrement : ni historique ni avis', (historique(db, LUC), avis(db, LUC)), ('', '0:'))
    db.sql("update clients set telephone_verifie_le = now() where id = %s;" % q(LUC))
    db.comme(LUC, "update clients set telephone = '+509 3700 0011' where id = %s;" % q(LUC))
    verifier('Luc change de numéro : historique (source client), vérification retirée',
             (historique(db, LUC), ligne(db, LUC, "(telephone_verifie_le is null)::text")),
             ('+50937000001>+50937000011:client', 'true'))
    verifier('avis au client : un, avec les deux derniers chiffres seulement', avis(db, LUC), '1:11')
    verifier('l\'avis part par push et e-mail',
             un(db, "select string_agg(e.canal, ',' order by e.canal) from notification_envois e join notifications n "
                    "on n.id = e.notification_id where n.client_id = %s and n.type = 'phone_changed';" % q(LUC)), 'email,push')
    db.comme(ADMIN, "update clients set telephone = '+509 3700 0012' where id = %s;" % q(LUC))
    verifier('l\'équipe le change : historique (source équipe)', historique(db, LUC).split(' ')[-1], '+50937000011>+50937000012:equipe')
    verifier('depuis le SQL Editor (aucun compte) : refusé aussi',
             erreur(db, 'sql', "update clients set telephone = '+50937000006' where id = %s;" % q(LUC)), 'PHONE_ALREADY_USED')
    verifier('sans le déclencheur, l\'index unique refuse encore',
             'duplicate key' in db.sql("alter table clients disable trigger garder_compte_unique; "
                                       "update clients set telephone = '+50937000006' where id = %s;" % q(LUC), True), True)
    db.sql("alter table clients enable trigger garder_compte_unique;")
    # Les marques tombent d'elles-mêmes
    db.comme(JEAN, "update clients set telephone = '+509 3700 0020' where id = %s;" % q(JEAN))
    verifier('Jean quitte le groupe : sa marque tombe ; Marie et Rose restent marquées',
             un(db, "select string_agg(nom_complet || ':' || doublon_a_revoir, ' ' order by nom_complet) from clients "
                    "where id in (%s, %s, %s);" % (q(JEAN), q(MARIE), q(ROSE))),
             'Jean Pierre:false Marie-Ange Dorvil:true Rose Pierre:true')
    db.comme(ROSE, "update clients set telephone = '+509 3700 0021' where id = %s;" % q(ROSE))
    verifier('Rose aussi : Marie, seule, n\'est plus marquée',
             un(db, "select string_agg(doublon_a_revoir::text, ' ' order by nom_complet) from clients "
                    "where id in (%s, %s, %s);" % (q(JEAN), q(MARIE), q(ROSE))), 'false false false')
    verifier('le journal dit pourquoi la marque est tombée',
             un(db, "select count(*) from journal_audit where motif = 'Plus de doublon : marque retirée';"), '3')

    print('\nE. Le code SMS')
    TEL_LUC = '+50937000031'
    verifier('préparer un numéro illisible : refusé', jeton_erreur(db, LUC, "select public.preparer_telephone('12');", 30), 'PHONE_INVALID')
    verifier('changer de numéro sans connexion récente : reconnexion demandée',
             jeton_erreur(db, LUC, "select public.preparer_telephone('%s');" % TEL_LUC, 3600), 'REAUTH_REQUIRED')
    verifier('… ni sans date de connexion dans le jeton',
             jeton_erreur(db, LUC, "select public.preparer_telephone('%s');" % TEL_LUC), 'REAUTH_REQUIRED')
    r = jeton_json(db, LUC, "select public.preparer_telephone('3412 3456');", 60)
    verifier('un numéro déjà pris : « non » avec la phrase neutre (la demande est comptée)',
             (r['ok'], r['message'] == NEUTRE, 'telephone' in r), (False, True, False))
    r = jeton_json(db, LUC, "select public.preparer_telephone('%s');" % TEL_LUC, 60)
    verifier('un numéro libre, connexion récente : prêt, au format de Supabase Auth', (r['ok'], r['telephone']), (True, TEL_LUC))
    jeton_json(db, LUC, "select public.preparer_telephone('+50937000032');", 60)
    verifier('quatrième demande dans l\'heure : refusée',
             jeton_erreur(db, LUC, "select public.preparer_telephone('+50937000033');", 60), 'OTP_TOO_MANY')
    db.sql(verifier_sms(db, LUC, TEL_LUC))
    verifier('code vérifié : numéro recopié, marqué vérifié, historique (vérification)',
             (ligne(db, LUC, "telephone || '|' || (telephone_verifie_le is not null)::text"), historique(db, LUC).split(' ')[-1]),
             (TEL_LUC + '|true', '+50937000012>+50937000031:verification'))
    verifier('la demande est marquée utilisée',
             un(db, "select count(*) from telephones_demandes where client_id = %s and utilisee_le is not null;" % q(LUC)), '1')
    verifier('mon_telephone : vérifié, rien d\'exigé',
             (lambda m: (m['verifie'], m['verification_requise'], m['changement_par_code']))(
                 jsonq(db, LUC, "select public.mon_telephone();")), (True, False, False))
    verifier('un code vérifié pour un numéro pris entre-temps : la vérification échoue',
             erreur(db, 'sql', verifier_sms(db, uid(6), '+50934123456')), 'PHONE_ALREADY_USED')
    verifier('… et rien n\'a changé chez lui', ligne(db, uid(6)), '+509 3700 0006|+50937000006|false')
    # Le changement par code devient obligatoire
    verifier('régler les comptes : motif exigé',
             erreur(db, ADMIN, "select public.regler_comptes('{\"changement_par_code\":true}', '');"), 'REASON_REQUIRED')
    verifier('un gérant ne règle pas les comptes',
             erreur(db, GERANT, "select public.regler_comptes('{\"changement_par_code\":true}', 'Twilio prêt');"), 'PERMISSION_DENIED')
    jsonq(db, ADMIN, "select public.regler_comptes('{\"changement_par_code\":true}', 'Twilio Verify configuré');")
    verifier('le client ne change plus son numéro directement',
             erreur(db, uid(6), "update clients set telephone = '+50937000041' where id = %s;" % q(uid(6))), 'PHONE_CHANGE_NEEDS_CODE')
    verifier('… mais modifie le reste de son profil', erreur(db, uid(6), "update clients set ville = 'Jacmel' where id = %s;" % q(uid(6))),
             'aucune')
    verifier('un numéro vérifié sans demande préparée : refusé',
             erreur(db, 'sql', verifier_sms(db, uid(6), '+50937000041')), 'PHONE_CHANGE_NOT_PREPARED')
    jeton_json(db, uid(6), "select public.preparer_telephone('+50937000041');", 60)
    db.sql(verifier_sms(db, uid(6), '+50937000041'))
    verifier('préparé puis vérifié : accepté', ligne(db, uid(6), "telephone || '|' || (telephone_verifie_le is not null)::text"),
             '+50937000041|true')
    verifier('l\'équipe garde la main (journalisé)',
             erreur(db, ADMIN, "update clients set telephone = '+50937000042' where id = %s;" % q(uid(6))), 'aucune')
    verifier('réglage au journal', un(db, "select count(*) from journal_audit where action = 'comptes.reglage';"), '1')

    print('\nF. Les pré-alertes quand la vérification est obligatoire')
    prealerte = ("select public.creer_prealerte(gen_random_uuid(), 'SHEIN', 'Robe', '1Z999AA10123456784', 25, '');")
    jsonq(db, ADMIN, "select public.regler_comptes('{\"verification_obligatoire\":true}', 'Twilio Verify configuré');")
    verifier('un compte d\'avant l\'allumage n\'est pas bloqué', erreur(db, MARIE, prealerte), 'aucune')
    db.sql(inscription(uid(10), 'apres@exemple.com', '+509 3700 0010', nom='Compte récent'))
    verifier('un compte créé après : vérification demandée',
             jsonq(db, uid(10), "select public.mon_telephone();")['verification_requise'], True)
    verifier('… pré-alerte refusée tant que le numéro n\'est pas vérifié', erreur(db, uid(10), prealerte), 'PHONE_NOT_VERIFIED')
    verifier('… même par l\'écriture directe des anciennes versions de l\'application',
             erreur(db, uid(10), "insert into prealertes (magasin, description) values ('SHEIN', 'Robe');"), 'PHONE_NOT_VERIFIED')
    jeton_json(db, uid(10), "select public.preparer_telephone('+509 3700 0010');", 60)
    db.sql(verifier_sms(db, uid(10), '+50937000010'))
    verifier('… acceptée une fois le numéro vérifié', erreur(db, uid(10), prealerte), 'aucune')

    print('\nG. Bienvenue et parrainage : une fois par numéro')
    jsonq(db, ADMIN, "select public.points_reglages_modifier('{\"actif\":true,\"conditions\":\"Conditions essai\"}');")
    jsonq(db, ADMIN, "select public.points_regle_modifier('account_created', '{\"points\":50,\"actif\":true}');")
    jsonq(db, ADMIN, "select public.regler_comptes('{\"verification_obligatoire\":false}', 'Essai de la bienvenue');")

    def points(c):
        return un(db, "select coalesce((select solde from points_soldes where client_id = %s), 0);" % q(c))
    db.sql(inscription(uid(20), 'b20@exemple.com', '+509 3700 0050 ', nom='Bienvenue un'))
    verifier('un nouveau numéro : 50 points de bienvenue', points(uid(20)), '50')
    # Il supprime son compte : le numéro est libre, mais il a déjà eu sa bienvenue
    jsonq(db, uid(20), "select public.supprimer_mon_compte('SUPPRIMER');")
    db.sql(inscription(uid(21), 'b21@exemple.com', '37000050', nom='Bienvenue deux'))
    verifier('compte supprimé puis recréé avec le même numéro : inscription acceptée', ligne(db, uid(21), 'telephone_e164'),
             '+50937000050')
    verifier('… sans nouveaux points de bienvenue', points(uid(21)), '0')
    verifier('… l\'empreinte est gardée, jamais le numéro',
             un(db, "select count(*) || '|' || bool_and(length(empreinte) = 64 and empreinte !~ '3700') "
                    "from avantages_telephone where programme = 'bienvenue';"), '1|true')
    jsonq(db, ADMIN, "select public.regler_comptes('{\"verification_obligatoire\":true}', 'Bienvenue après vérification');")
    db.sql(inscription(uid(22), 'b22@exemple.com', '+509 3700 0052', nom='Bienvenue trois'))
    verifier('vérification obligatoire : la bienvenue attend le code', points(uid(22)), '0')
    jeton_json(db, uid(22), "select public.preparer_telephone('+50937000052');", 60)
    db.sql(verifier_sms(db, uid(22), '+50937000052'))
    verifier('… et arrive à la vérification', points(uid(22)), '50')
    db.sql("update auth.users set phone_confirmed_at = now() + interval '1 minute' where id = %s;" % q(uid(22)))
    verifier('… une seule fois', points(uid(22)), '50')
    jsonq(db, ADMIN, "select public.regler_comptes('{\"verification_obligatoire\":false, \"changement_par_code\":false}', "
                     "'Fin des essais de code');")

    print('\nH. La gestion des doublons et la fusion')
    db.sql(inscription(uid(30), 'double@exemple.com', '+509 3700 0030', nom='Paul Double'))
    db.sql("alter table clients disable trigger garder_compte_unique; "
           "update clients set doublon_a_revoir = true where id = %s; "
           "insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data) values (%s, 'double2@exemple.com', now(), "
           "%s); alter table clients enable trigger garder_compte_unique;"
           % (q(uid(30)), q(uid(31)), js({'nom_complet': 'Paul Double (2)', 'pays': 'HT', 'ville': 'Jacmel', 'telephone': '37000030'})))
    db.sql("update clients set doublon_a_revoir = true where id = %s;" % q(uid(31)))
    d = jsonq(db, ADMIN, "select public.doublons_comptes();")
    groupe = [g for g in d['groupes'] if any(c['id'] == uid(30) for c in g['comptes'])]
    verifier('les doublons de Paul : un groupe par numéro, deux comptes', [(g['cle'], len(g['comptes'])) for g in groupe],
             [('telephone', 2)])
    verifier('numéro et adresse masqués dans la réponse',
             ('37000030' in json.dumps(d), 'double@exemple.com' in json.dumps(d), groupe[0]['valeur']),
             (False, False, '+509 ••• ••30'))
    verifier('Tom et Tomas : le groupe de la même adresse',
             [len(g['comptes']) for g in d['groupes'] if g['cle'] == 'email'], [2])
    verifier('chercher par la fin du numéro', len([c for c in jsonq(db, ADMIN, "select public.chercher_comptes('0030');")
                                                   if c['id'] in (uid(30), uid(31))]), 2)
    verifier('un gérant n\'a pas accès aux doublons', erreur(db, GERANT, "select public.doublons_comptes();"), 'PERMISSION_DENIED')
    verifier('un client non plus', erreur(db, MARIE, "select public.doublons_comptes();"), 'PERMISSION_DENIED')
    PRINC, SEC = uid(30), uid(31)
    code_sec = un(db, "select code from clients where id = %s;" % q(SEC))
    # Le secondaire a un colis à payer, une pré-alerte, des points, un téléphone (push)
    c2 = colis(db, SEC)
    db.sql("insert into points_soldes (client_id) values (%s) on conflict do nothing;" % q(SEC))
    db.sql("select public.points_ecrire(%s, 'correction', 30, 'admin', 'essai', 'essai:sec', 'Points d''essai', null);" % q(SEC))
    db.sql("insert into prealertes (client_id, magasin, description) values (%s, 'Amazon', 'Chaussures');" % q(SEC))
    db.sql("insert into appareils (client_id, jeton, plateforme) values (%s, 'ExponentPushToken[essai]', 'ios');" % q(SEC))
    db.sql("insert into auth.sessions (user_id) values (%s);" % q(SEC))
    fusion = "select public.fusionner_comptes(%s, %s, %%s, %%s);" % (q(PRINC), q(SEC))
    cmp = jsonq(db, ADMIN, "select public.comparer_comptes(%s, %s);" % (q(PRINC), q(SEC)))
    verifier('comparer : ce qui empêche, ce qui bougera',
             (sorted(cmp['empechements']), cmp['deplacera']), (['colis_en_cours', 'solde'], {'prealertes': 1, 'points': 30, 'appareils': 1}))
    verifier('motif trop court : refusé', erreur(db, ADMIN, fusion % (q('Doublon'), q(code_sec))), 'REASON_REQUIRED')
    verifier('mauvais code de confirmation : refusé', erreur(db, ADMIN, fusion % (q('Même personne, vérifié par téléphone'), q('GSE-0000'))),
             'MERGE_CONFIRMATION')
    verifier('facture à payer : refusé', erreur(db, ADMIN, fusion % (q('Même personne, vérifié par téléphone'), q(code_sec))),
             'MERGE_BLOCKED')
    verifier('un gérant ne fusionne pas', erreur(db, GERANT, fusion % (q('Même personne, vérifié par téléphone'), q(code_sec))),
             'PERMISSION_DENIED')
    jsonq(db, ADMIN, "select public.enregistrer_paiement(%s, %s, null);" % (q(c2['facture']['id']), js({'montant_usd': 15, 'moyen': 'especes'})))
    verifier('payée, mais colis pas livré : refusé encore',
             erreur(db, ADMIN, fusion % (q('Même personne, vérifié par téléphone'), q(code_sec))), 'MERGE_BLOCKED')
    livrer(db, c2['colis']['id'])
    avant = historiques(db)
    journal = int(un(db, "select count(*) from journal_audit where action = 'client.fusion';"))
    r = jsonq(db, ADMIN, fusion % (q('Même personne, vérifié par téléphone'), q(code_sec.lower())))
    verifier('fusion faite : ce qui a bougé', r['deplace'], {'prealertes': 1, 'points': 30, 'appareils': 1})
    verifier('colis, factures, paiements, comptabilité : rien n\'a bougé', historiques(db), avant)
    verifier('le colis et la facture restent au compte où ils sont nés',
             un(db, "select (select client_id from colis where id = %s) = %s and (select client_id from factures where id = %s) = %s;"
                    % (q(c2['colis']['id']), q(SEC), q(c2['facture']['id']), q(SEC))), 't')
    verifier('points : 0 chez lui, 50 + 30 au principal, par deux mouvements du registre',
             (points(SEC), points(PRINC), un(db, "select count(*) from points_mouvements where source = 'fusion';")), ('0', '80', '2'))
    verifier('pré-alerte au principal, appareil effacé',
             un(db, "select (select count(*) from prealertes where client_id = %s) || '|' || (select count(*) from appareils where client_id = %s);"
                    % (q(PRINC), q(SEC))), '1|0')
    verifier('le secondaire : archivé, jamais effacé ; les deux ne sont plus marqués',
             un(db, "select (fusionne_dans = %s)::text || '|' || doublon_a_revoir || '|' || nom_complet || '|' || "
                    "(select doublon_a_revoir from clients where id = %s) from clients where id = %s;" % (q(PRINC), q(PRINC), q(SEC))),
             'true|false|Paul Double (2)|false')
    verifier('sa connexion : bloquée, sessions fermées',
             un(db, "select (banned_until > now() + interval '99 years')::text || '|' || email || '|' || "
                    "(select count(*) from auth.sessions where user_id = %s) from auth.users where id = %s;" % (q(SEC), q(SEC))),
             'true|fusionne-%s@goship.invalid|0' % SEC)
    verifier('trace : comptes_fusions et journal client.fusion avec le motif',
             (un(db, "select count(*) from comptes_fusions where secondaire_id = %s;" % q(SEC)),
              int(un(db, "select count(*) from journal_audit where action = 'client.fusion' and motif like 'Fusion dans %%';")) - journal),
             ('1', 1))
    verifier('la trace ne se modifie pas', erreur(db, 'sql', "update comptes_fusions set motif = 'x';"), 'RECORD_LOCKED')
    verifier('ni ne s\'efface', erreur(db, 'sql', "delete from comptes_fusions;"), 'RECORD_LOCKED')
    verifier('fusionner deux fois : refusé', erreur(db, ADMIN, fusion % (q('Même personne, vérifié par téléphone'), q(code_sec))),
             'MERGE_BLOCKED')
    verifier('la fiche du principal liste le compte fusionné',
             [x['code'] for x in jsonq(db, GERANT, "select public.comptes_lies(%s);" % q(PRINC))['fusionnes']], [code_sec])
    verifier('le gérant (clients.edit) voit l\'historique du numéro ; l\'employé non',
             (jsonq(db, GERANT, "select public.comptes_lies(%s);" % q(LUC))['historique_telephone'] is not None,
              jsonq(db, EMPLOYE, "select public.comptes_lies(%s);" % q(LUC))['historique_telephone']), (True, None))
    verifier('le numéro reste au principal : une nouvelle inscription avec lui est refusée',
             erreur(db, 'sql', inscription(uid(32), 'p3@exemple.com', '37000030')), 'ACCOUNT_MAYBE_EXISTS')

    print('\nI. Les droits')
    for f in ('preparer_telephone(\'+50937000099\')', 'mon_telephone()', 'doublons_comptes()', 'chercher_comptes(\'GSE\')',
              'comptes_reglages()'):
        verifier('visiteur → %s : refusé' % f.split('(')[0], erreur(db, None, "select public.%s;" % f), 'permission')
    for t in ('telephones_historique', 'telephones_demandes', 'comptes_fusions', 'avantages_telephone', 'comptes_reglage'):
        verifier('client → table %s : fermée' % t, erreur(db, MARIE, "select * from %s;" % t), 'permission')
    verifier('un client ne pose pas lui-même « vérifié »',
             erreur(db, MARIE, "update clients set telephone_verifie_le = now() where id = %s;" % q(MARIE)), 'permission')
    verifier('ni ne retire sa marque', erreur(db, MARIE, "update clients set doublon_a_revoir = false where id = %s;" % q(MARIE)),
             'permission')
    verifier('seul l\'administrateur a clients.merge',
             un(db, "select string_agg(r, ',') from unnest(array['admin','gerant','employe','client']) r "
                    "where 'clients.merge' = any (public.permissions_du_role(r));"), 'admin')

    def definition(fichier):
        texte = open(M.chemin(fichier), encoding='utf-8').read()
        debut = texte.rindex('create or replace function public.permissions_du_role(p_role text)')
        return texte[debut:texte.index('$$;', debut)]
    verifier('permissions_du_role : la copie de ce fichier est celle de supabase.sql',
             definition(NOUVEAU) == definition('supabase.sql'), True)

    n = sum(S.RESULTATS)
    print('\n%d vérifications, %d réussies.' % (len(S.RESULTATS), n))
    sys.exit(0 if n == len(S.RESULTATS) else 1)


if __name__ == '__main__':
    main()
