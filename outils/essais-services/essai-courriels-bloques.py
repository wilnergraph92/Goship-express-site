# -*- coding: utf-8 -*-
"""Éprouve la lecture de la cause d'un blocage Brevo (outils/supabase-courriels-bloques.sql).

Même base jetable, même fausse pg_net et mêmes aides que essai-suivi-courriels.py, avec toute la
chaîne de outils/migrations.txt. On installe la chaîne SANS ce fichier, des e-mails sont refusés
par Brevo (« blocked ») et lus par lire_suivi_courriels, puis on installe le fichier DEUX fois.
Brevo n'est jamais appelé : l'essai écrit lui-même ses réponses dans net._http_response.
  A. installation : contrôle, envois_colis rend deux clés de plus, aucune donnée changée ;
  B. un e-mail « ADRESSE_BLOQUEE » des 30 derniers jours fait UNE demande à Brevo : les
     événements de l'adresse du client (pas du message), sur 90 jours ; sans clé, rien ; un
     autre code d'échec, un e-mail trop ancien ou déjà expliqué : rien ;
  C. les réponses : rejet définitif → « inexistante », adresse invalide, plainte,
     désinscription, avec la date de l'événement ; le plus récent d'avant le blocage compte ;
     rien de tel → « inconnue » ; le statut et le code ne changent pas, le texte de Brevo
     n'est pas recopié ;
  D. Brevo indisponible, réponse illisible, pas de réponse : redemandé plus tard ;
  E. client sans adresse ou supprimé : « inconnue », sans demande ;
  F. envois_colis (équipe) rend la cause ; droits ; relancer le fichier ne change rien.

Depuis la racine du site :

    python3 outils/essais-services/essai-courriels-bloques.py
"""
import importlib.util
import json
import os
import sys

ICI = os.path.dirname(os.path.abspath(__file__))
# Pas de dossier __pycache__ à côté des essais : il partirait en ligne avec le site.
sys.dont_write_bytecode = True
_spec = importlib.util.spec_from_file_location('essai_suivi_courriels', os.path.join(ICI, 'essai-suivi-courriels.py'))
SC = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(SC)
N, S = SC.N, SC.S

OUTILS = SC.OUTILS
ADMIN, MARIE, JEAN = N.ADMIN, N.MARIE, N.JEAN
verifier = S.verifier
NOUVEAU = 'supabase-courriels-bloques.sql'
CHAINE = list(N.FICHIERS)
EVENEMENTS = SC.EVENEMENTS
un = SC.un


def installer_sans_nouveau():
    db = S.Base()
    db.sql(S.DOUBLURES)
    db.sql(SC.HTTP_GET)
    assert NOUVEAU in CHAINE, "%s n'est pas dans outils/migrations.txt" % NOUVEAU
    for f in CHAINE[:CHAINE.index(NOUVEAU)]:
        db.fichier(os.path.join(OUTILS, f))
    for uid, email, nom, langue, tel in N.COMPTES:
        db.sql("""insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data)
                  values ('%s', '%s', now(), '{"nom_complet":"%s","pays":"HT","ville":"Pétion-Ville"}'::jsonb);"""
               % (uid, email, nom))
        db.sql("update public.clients set langue = '%s', telephone = '%s' where id = '%s';" % (langue, tel, uid))
    db.sql("select public.definir_admin('equipe@goship.test');")
    db.sql("select public.definir_reglage('email_cle_api', 'xkeysib-essai-cle-secrete');"
           "select public.definir_reglage('email_expediteur', 'infos@goship.test');")
    db.sql("update notification_moteur set suivi_courriels_depuis = now() - interval '40 days';")
    return db


def courriel_refuse(db, client, evenement='blocked', il_y_a='10 minutes'):
    """Un e-mail accepté par Brevo puis refusé (« blocked » par défaut), lu par le suivi."""
    envoi, message = SC.courriel_accepte(db, client, il_y_a)
    SC.lire(db)
    SC.repondre_brevo(db, envoi, 200, SC.evenements(message, 'requests', evenement))
    SC.lire(db)
    # La lecture vient de poser maj_le : l'e-mail a été refusé « il y a » le même temps
    db.sql("update notification_envois set maj_le = now() - interval '%s' where id = %s;" % (il_y_a, envoi))
    return envoi


def etat(db, envoi):
    return un(db, "select statut || '|' || coalesce(code_erreur, '') || '|' || coalesce(blocage_cause, '') || '|' "
                  "|| coalesce(to_char(blocage_le at time zone 'UTC', 'YYYY-MM-DD HH24:MI'), '') || '|' "
                  "|| (blocage_requete is not null)::text from notification_envois where id = %s;" % envoi)


def lire(db):
    return S.jsonq(db, 'sql', 'select public.lire_causes_blocages();')


def demandes(db, depuis):
    """[(url, email, jours, clé)] des requêtes parties après net.envois.id = depuis."""
    lignes = db.sql("select url || '|' || coalesce(body ->> 'email', '') || '|' || coalesce(body ->> 'days', '') || '|' "
                    "|| coalesce(body ->> 'messageId', '') || '|' || coalesce(headers ->> 'api-key', '') "
                    "from net.envois where id > %s order by id;" % depuis).splitlines()
    return [tuple(l.split('|')) for l in lignes if l.strip()]


def repondre(db, envoi, code, contenu, erreur=None):
    """La réponse de Brevo à la demande de cause en cours pour cet e-mail."""
    db.sql("insert into net._http_response (id, status_code, content, error_msg) "
           "select blocage_requete, %s, %s, %s from notification_envois where id = %s;"
           % ('null' if code is None else code, N.q(contenu), N.q(erreur), envoi))


def historique(email, *evenements):
    """Les événements d'une adresse chez Brevo : (type, date ISO de Brevo), plus récents d'abord."""
    lignes = []
    for t, d in evenements:
        ev = {'email': email, 'date': d, 'messageId': '<%s@smtp-relay.sendinblue.com>' % abs(hash((t, d))),
              'event': t, 'subject': 'Confirm your email address', 'from': 'infos@goship.test'}
        if t in ('hardBounces', 'softBounces'):
            ev['reason'] = '550-5.1.1 The email account %s that you tried to reach does not exist.' % email
        lignes.append(ev)
    return json.dumps({'events': lignes})


def attendre(db, envoi, intervalle):
    db.sql("update notification_envois set maj_le = now() - interval '%s' where id = %s;" % (intervalle, envoi))


def main():
    db = installer_sans_nouveau()

    print("A0. Installation : la chaîne, des e-mails refusés par Brevo, puis le fichier deux fois")
    bloques = [courriel_refuse(db, MARIE) for _ in range(5)]
    sans_cause = courriel_refuse(db, JEAN)
    inexistant = courriel_refuse(db, MARIE, 'hardBounces')
    ancien = courriel_refuse(db, JEAN)
    # Refusé il y a 31 jours (le suivi ne lit que les e-mails de moins de 72 heures : on le vieillit après)
    db.sql("update notification_envois set envoye_le = now() - interval '31 days' where id = %s;" % ancien)
    verifier("avant le fichier : six e-mails « ADRESSE_BLOQUEE », un « ADRESSE_INEXISTANTE »",
             un(db, "select count(*) filter (where code_erreur = 'ADRESSE_BLOQUEE') || '|' "
                    "|| count(*) filter (where code_erreur = 'ADRESSE_INEXISTANTE') from notification_envois "
                    "where statut = 'echec';"), '7|1')
    colis_bloque = un(db, "select n.colis_id from notifications n join notification_envois e on e.notification_id = n.id "
                          "where e.id = %s;" % bloques[0])
    avant_cles = sorted(S.jsonq(db, ADMIN, "select public.envois_colis('%s');" % colis_bloque)[0].keys())
    empreinte = "select md5(string_agg(id || statut || coalesce(code_erreur, '') || coalesce(accuse_le::text, ''), ',' order by id)) " \
                "from notification_envois;"
    avant = db.sql(empreinte).splitlines()[-1]
    for _ in range(2):
        db.fichier(os.path.join(OUTILS, NOUVEAU))
    controle = open(os.path.join(OUTILS, NOUVEAU), encoding='utf-8').read().split('-- 7. Contrôle')[1]
    requete = controle[controle.index('select '):].strip().rstrip(';')
    verifier("installé deux fois ; contrôle : 3 colonnes, 1 fonction, fermée, envois_colis à jour, pas de tâche sans pg_cron",
             db.sql('select colonnes, fonction, ouverte_aux_visiteurs, envois_colis_a_jour, tache from (' + requete + ') x;')
             .splitlines()[-1], '3|1|f|t|0')
    verifier("aucun statut ni code d'erreur n'a changé", db.sql(empreinte).splitlines()[-1], avant)
    apres_cles = sorted(S.jsonq(db, ADMIN, "select public.envois_colis('%s');" % colis_bloque)[0].keys())
    verifier("envois_colis rend les mêmes clés, plus blocage_cause et blocage_le",
             apres_cles, sorted(avant_cles + ['blocage_cause', 'blocage_le']))

    print("\nB. Une demande par e-mail bloqué : les événements de l'ADRESSE, sur 90 jours")
    db.sql("select public.definir_reglage('email_cle_api', '');")
    depart = SC.dernier_envoi_net(db)
    verifier("sans clé Brevo : rien n'est demandé", (lire(db)['demandes'], demandes(db, depart)), (0, []))
    db.sql("select public.definir_reglage('email_cle_api', 'xkeysib-essai-cle-secrete');")
    r = lire(db)
    parties = demandes(db, depart)
    verifier("six demandes (les six bloqués des 30 derniers jours), vers les événements de Brevo, avec la clé",
             (r['demandes'], sorted(set((u, j, m, c) for u, _, j, m, c in parties))),
             (6, [(EVENEMENTS, '90', '', 'xkeysib-essai-cle-secrete')]))
    verifier("chacune pour l'adresse de la fiche du client (5 Marie, 1 Jean), pas pour un message",
             sorted(e for _, e, _, _, _ in parties), ['jean@exemple.com'] + ['marie@exemple.com'] * 5)
    verifier("l'adresse inexistante (son code dit déjà pourquoi) et l'e-mail de plus de 30 jours : pas demandés",
             (etat(db, inexistant), etat(db, ancien)), ('echec|ADRESSE_INEXISTANTE|||false', 'echec|ADRESSE_BLOQUEE|||false'))
    verifier("en attendant la réponse : demande en cours, statut et code inchangés",
             etat(db, bloques[0]), 'echec|ADRESSE_BLOQUEE|||true')
    verifier("un second passage ne redemande pas les mêmes", lire(db)['demandes'], 0)

    print("\nC. Les réponses : la cause et sa date, ou « inconnue »")
    m = 'marie@exemple.com'
    # Le refus de l'e-mail de confirmation, cinq jours avant (heure de Santo Domingo, comme Brevo l'écrit)
    repondre(db, bloques[0], 200, historique(m, ('blocked', '2026-12-07T11:39:00.859-04:00'),
                                             ('requests', '2026-12-07T11:39:00.859-04:00'),
                                             ('hardBounces', '2026-12-02T09:24:59.000-04:00'),
                                             ('requests', '2026-12-02T09:24:58.548-04:00')))
    repondre(db, bloques[1], 200, historique(m, ('blocked', '2026-12-07T11:39:00-04:00'), ('invalid', '2026-11-30T08:00:00-04:00')))
    repondre(db, bloques[2], 200, historique(m, ('blocked', '2026-12-07T11:39:00-04:00'), ('spam', '2026-11-20T10:15:00-04:00'),
                                             ('delivered', '2026-11-20T10:00:00-04:00')))
    # Plusieurs causes : la plus récente compte (il s'était désinscrit après un ancien rejet)
    repondre(db, bloques[3], 200, historique(m, ('blocked', '2026-12-07T11:39:00-04:00'),
                                             ('unsubscribed', '2026-11-25T12:00:00-04:00'),
                                             ('hardBounces', '2026-10-01T12:00:00-04:00')))
    # Rien de définitif chez Brevo (blocage de plus de 90 jours, ou posé à la main) ; un rejet
    # survenu APRÈS le blocage ne l'explique pas
    repondre(db, bloques[4], 200, json.dumps({}))
    # Tous refusés le 07/12 à 15 h 40 UTC, comme l'avis du client de la capture
    db.sql("update notification_envois set envoye_le = '2026-12-07 15:40:00+00' where id in (%s);"
           % ', '.join(map(str, bloques + [sans_cause])))
    repondre(db, sans_cause, 200, historique('jean@exemple.com', ('hardBounces', '2026-12-07T15:00:00-04:00'),
                                             ('blocked', '2026-12-07T11:39:00-04:00'), ('delivered', '2026-11-01T09:00:00-04:00')))
    r = lire(db)
    verifier("le passage compte : 6 réponses, 4 causes trouvées, 2 inconnues",
             (r['reponses_lues'], r['causes_trouvees'], r['causes_inconnues']), (6, 4, 2))
    verifier("rejet définitif (« la boîte n'existe pas ») → inexistante, daté du rejet (02/12, 13 h 24 UTC)",
             etat(db, bloques[0]), 'echec|ADRESSE_BLOQUEE|inexistante|2026-12-02 13:24|false')
    verifier("adresse jugée invalide → invalide", etat(db, bloques[1]), 'echec|ADRESSE_BLOQUEE|invalide|2026-11-30 12:00|false')
    verifier("plainte pour courrier indésirable → plainte", etat(db, bloques[2]),
             'echec|ADRESSE_BLOQUEE|plainte|2026-11-20 14:15|false')
    verifier("plusieurs causes : la plus récente (désinscription)", etat(db, bloques[3]),
             'echec|ADRESSE_BLOQUEE|desinscription|2026-11-25 16:00|false')
    verifier("rien chez Brevo (réponse {}) → inconnue, sans date", etat(db, bloques[4]), 'echec|ADRESSE_BLOQUEE|inconnue||false')
    verifier("un rejet survenu après le blocage ne l'explique pas → inconnue", etat(db, sans_cause),
             'echec|ADRESSE_BLOQUEE|inconnue||false')
    verifier("le texte « erreur » dit la cause en français",
             un(db, "select erreur from notification_envois where id = %s;" % bloques[0]),
             "Adresse e-mail bloquée par Brevo : elle n'existe pas (rejet définitif)")
    verifier("… sans recopier le texte de Brevo ni l'adresse du client",
             un(db, "select (count(*) filter (where position('exemple.com' in coalesce(erreur, '')) > 0 "
                    "or position('550' in coalesce(erreur, '')) > 0))::text from notification_envois;"), '0')
    verifier("une cause inconnue garde la phrase d'avant",
             un(db, "select erreur from notification_envois where id = %s;" % bloques[4]), 'Adresse e-mail bloquée par Brevo')
    for e in bloques:
        attendre(db, e, '1 hour')
    depart = SC.dernier_envoi_net(db)
    verifier("une cause lue ne se redemande jamais", (lire(db)['demandes'], demandes(db, depart)), (0, []))

    print("\nD. Brevo indisponible, réponse illisible, pas de réponse : redemandé plus tard")
    autre = courriel_refuse(db, JEAN)
    lire(db)
    for titre, code, contenu, erreur in (("Brevo en panne (503)", 503, 'Service Unavailable', None),
                                         ("clé refusée (401)", 401, '{"code":"unauthorized"}', None),
                                         ("réponse illisible", 200, 'pas du json', None),
                                         ("réseau coupé", None, None, 'Timeout of 5000 ms reached')):
        repondre(db, autre, code, contenu, erreur)
        lire(db)
        verifier(titre + " : rien de lu, demande close", etat(db, autre), 'echec|ADRESSE_BLOQUEE|||false')
        verifier(titre + " : pas redemandé dans les 5 minutes", lire(db)['demandes'], 0)
        attendre(db, autre, '6 minutes')
        lire(db)
        verifier(titre + " : redemandé ensuite", etat(db, autre), 'echec|ADRESSE_BLOQUEE|||true')
    requete = un(db, "select blocage_requete from notification_envois where id = %s;" % autre)
    db.sql("delete from net._http_response where id = %s;" % requete)
    attendre(db, autre, '11 minutes')
    lire(db)
    verifier("aucune réponse depuis 10 minutes : la demande est abandonnée", etat(db, autre), 'echec|ADRESSE_BLOQUEE|||false')

    print("\nE. Client sans adresse ou supprimé : « inconnue », sans demande")
    sans_adresse = courriel_refuse(db, JEAN)
    db.sql("update notification_envois set blocage_cause = 'inconnue' where id = %s;" % autre)
    db.sql("update public.clients set email = '' where id = '%s';" % JEAN)
    depart = SC.dernier_envoi_net(db)
    lire(db)
    verifier("fiche sans adresse : inconnue, aucune demande à Brevo",
             (etat(db, sans_adresse), demandes(db, depart)), ('echec|ADRESSE_BLOQUEE|inconnue||false', []))
    db.sql("update public.clients set email = 'jean@exemple.com' where id = '%s';" % JEAN)
    supprime = courriel_refuse(db, JEAN)
    db.sql("update public.clients set supprime_le = now() where id = '%s';" % JEAN)
    depart = SC.dernier_envoi_net(db)
    lire(db)
    verifier("compte supprimé : inconnue, aucune demande à Brevo",
             (etat(db, supprime), demandes(db, depart)), ('echec|ADRESSE_BLOQUEE|inconnue||false', []))
    db.sql("update public.clients set supprime_le = null where id = '%s';" % JEAN)

    print("\nF. Ce que voit l'équipe ; droits ; relance")
    vus = S.jsonq(db, ADMIN, "select public.envois_colis('%s');" % colis_bloque)
    courriel = [e for e in vus if e['canal'] == 'email'][0]
    verifier("envois_colis (équipe) : la cause et sa date",
             (courriel['code_erreur'], courriel['blocage_cause'], courriel['blocage_le'][:16]),
             ('ADRESSE_BLOQUEE', 'inexistante', '2026-12-02T13:24'))
    verifier("un client ne lit pas envois_colis",
             'permission' in db.erreur(MARIE, "select public.envois_colis('%s');" % colis_bloque).lower()
             or 'refus' in db.erreur(MARIE, "select public.envois_colis('%s');" % colis_bloque).lower(), True)
    verifier("un visiteur ne peut pas appeler lire_causes_blocages",
             db.erreur(None, 'select public.lire_causes_blocages();')[:17], 'permission denied')
    verifier("un client non plus", db.erreur(MARIE, 'select public.lire_causes_blocages();')[:17], 'permission denied')
    verifier("un administrateur non plus (seule la tâche planifiée l'appelle)",
             db.erreur(ADMIN, 'select public.lire_causes_blocages();')[:17], 'permission denied')
    tout = "select md5(string_agg(id || statut || coalesce(code_erreur, '') || coalesce(blocage_cause, '') " \
           "|| coalesce(blocage_le::text, '') || coalesce(erreur, ''), ',' order by id)) from notification_envois;"
    avant = db.sql(tout).splitlines()[-1]
    db.fichier(os.path.join(OUTILS, NOUVEAU))
    verifier("relancer le fichier ne change aucun envoi", db.sql(tout).splitlines()[-1], avant)
    suivi = SC.courriel_accepte(db, MARIE, '3 minutes')
    SC.lire(db)
    SC.repondre_brevo(db, suivi[0], 200, SC.evenements(suivi[1], 'requests', 'delivered'))
    SC.lire(db)
    verifier("le suivi des e-mails marche toujours : un e-mail remis passe à « livre »",
             SC.statut(db, suivi[0]), 'livre||false|true')

    print()
    print('%d vérifications, %d réussies.' % (len(S.RESULTATS), sum(S.RESULTATS)))
    sys.exit(0 if all(S.RESULTATS) else 1)


if __name__ == '__main__':
    main()
