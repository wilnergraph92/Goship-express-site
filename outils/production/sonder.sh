#!/bin/bash
# =============================================================================
# Goship Express — sonde anonyme de la base de production (Phase 12, finalisation)
#
#   bash outils/production/sonder.sh
#   (adresse et clé publique lues dans assets/js/config.js, ou SUPABASE_URL /
#    SUPABASE_CLE)
#
# Dit, SANS aucun secret, quelles migrations de la chaîne officielle sont passées
# en production : pour chaque fichier de outils/migrations.txt, une fonction témoin
# est appelée comme le ferait un visiteur, avec la seule clé publique.
#   401 + 42501 « permission denied »  → la fonction EXISTE (fermée aux visiteurs)
#   404 + PGRST202                      → la fonction N'EXISTE PAS
#   200                                 → elle existe et répond aux visiteurs
# Éprouvé contre PostgREST 12 (essai-production.py, section H).
#
# Rien ne peut être écrit : chaque appel est un GET, que PostgREST exécute dans une
# transaction EN LECTURE SEULE, et un visiteur n'a de toute façon le droit
# d'exécuter aucune de ces fonctions (sauf sante et suivre_colis, qui ne font que
# lire). Aucune réponse n'est affichée : seulement son code. Le journal d'un
# dépôt public ne contient donc aucune donnée.
#
# Lit aussi les réglages publics de l'authentification (auth/v1/settings) :
# confirmation des adresses e-mail, inscriptions ouvertes, fournisseurs.
#
# Ce que la sonde NE voit PAS (il faut controle-securite.sql, avec l'accès à la
# base) : les tables, la RLS, les verrous, les comptes, le Vault, pg_cron.
# =============================================================================
set -uo pipefail

RACINE="$(cd "$(dirname "$0")/../.." && pwd)"
URL="${SUPABASE_URL:-$(grep -Eo "supabaseUrl: *'[^']+'" "$RACINE/assets/js/config.js" | cut -d"'" -f2)}"
CLE="${SUPABASE_CLE:-$(grep -Eo "supabaseKey: *'[^']+'" "$RACINE/assets/js/config.js" | cut -d"'" -f2)}"
[ -n "$URL" ] && [ -n "$CLE" ] || { echo "Adresse ou clé publique introuvable."; exit 2; }
tmp="$(mktemp -d)"; trap 'rm -rf "$tmp"' EXIT

# fichier | fonction témoin | paramètres (noms exacts : PostgREST choisit la fonction par eux)
# | ouverte aux visiteurs ? (oui = 200 attendu)
TEMOINS='supabase.sql|mes_permissions||non
supabase.sql|suivre_colis|p_numero=GSE-0000-ZZ|oui
supabase-facturation.sql|mes_factures||non
supabase-services.sql|tarifs||non
supabase-services.sql|equipe||non
supabase-evenements.sql|types_evenement||non
supabase-evenements.sql|statuts_possibles|p_colis=00000000-0000-0000-0000-000000000000|non
supabase-scanner.sql|operations_du_scanner||non
supabase-finances.sql|moyens_paiement||non
supabase-finances.sql|resume_facturation||non
supabase-tableau-de-bord.sql|mon_resume||non
supabase-tableau-de-bord.sql|vue_generale||non
supabase-analytics.sql|analytics_synthese||non
supabase-analytics.sql|analytics_qualite||non
supabase-mobile.sql|creer_prealerte|p_cle=00000000-0000-0000-0000-000000000000&p_magasin=sonde&p_description=sonde|non
supabase-notifications.sql|regles_notifications||non
supabase-notifications.sql|notifications_non_lues||non
supabase-notifications.sql|mes_notifications||non
supabase-production.sql|sante||oui
supabase-rapports.sql|liste_rapports||non
supabase-compte.sql|supprimer_mon_compte|p_confirmation=sonde|non
supabase-regroupement.sql|sortir_du_regroupement|p_facture=00000000-0000-0000-0000-000000000000&p_colis=%7B%7D|non
supabase-connexion.sql|nom_depuis_metadonnees|p_meta=%7B%7D|non
supabase-profil-complet.sql|profil_complet|p_client=00000000-0000-0000-0000-000000000000|non
supabase-frais-service.sql|colis_a_regrouper|p_client=00000000-0000-0000-0000-000000000000|non
supabase-corrections.sql|historique_modifications||non
supabase-naissance.sql|ma_naissance||non
supabase-fidelite.sql|mon_portefeuille||non
supabase-anniversaires.sql|mes_preferences_programmes||non
supabase-campagnes.sql|mon_parrainage||non
supabase-courriel-colis.sql|courriel_colis|p_type=x&p_langue=fr&p_colis=00000000-0000-0000-0000-000000000000&p_code_client=x|non
supabase-courriel-pied.sql|courriel_boutiques|p_langue=fr|non
supabase-lieu-reception.sql|lieu_reception_phrase|p_lieu=Miami&p_langue=fr|non
supabase-courriel-reseaux.sql|courriel_reseaux|p_langue=fr|non
supabase-identite.sql|lire_sexe|p_valeur=M|non
supabase-accuses.sql|lire_accuses_push||non
supabase-suivi-courriels.sql|lire_suivi_courriels||non
supabase-suivi-externe.sql|etat_fournisseurs_suivi||non
supabase-moteur-suivi.sql|liste_suivis_externes||non
supabase-synchro-suivi.sql|sante_suivi_externe||non
supabase-mes-suivis.sql|mes_suivis_externes||non
supabase-alertes-suivi.sql|etat_alertes_suivi||non
supabase-supervision-suivi.sql|supervision_suivi||non
supabase-double-auth.sql|ma_double_auth||non
supabase-battement.sql|battement||non
supabase-prealertes-equipe.sql|supprimer_prealerte|p_prealerte=00000000-0000-0000-0000-000000000000&p_motif=sonde|non
supabase-compta.sql|compta_plan_comptable||non
supabase-compta-tarifs.sql|historique_tarifs||non
supabase-compta-clients.sql|compta_etat||non
supabase-compta-fournisseurs.sql|fournisseurs_liste||non
supabase-compta-devises.sql|compta_marge_brute|p_du=2026-01-01&p_au=2026-01-31|non
supabase-compta-fiscal.sql|fiscal_etat||non
supabase-compta-rapprochement.sql|compta_controles||non
supabase-suivis-associes.sql|controler_suivi|p_numero=SONDE0000|non
supabase-balance-devise.sql|taux_du_jour||non
supabase-courriels-bloques.sql|lire_causes_blocages||non
supabase-app-intelligence.sql|ai_est_proprietaire||non
supabase-compta-tableau.sql|compta_tableau|p_du=2026-01-01&p_au=2026-01-31|non
migrations-candidates/001-communication-foundation.sql|communication_sortie_autorisee|p_nature=envoi&p_canal=email|non
migrations-candidates/002-communication-supervision.sql|sante_communications||non
migrations-candidates/003-communication-consentements.sql|communication_consentement_etat_whatsapp||non
migrations-candidates/004-communication-transactionnelle.sql|communication_lister_outbox_transactionnel||non
migrations-candidates/005-communication-adaptateurs-canaux.sql|communication_adresse_courriel_valide|p_email=sonde|non
migrations-candidates/006-communication-p08-worker.sql|communication_expo_recus_a_reconcilier||non
migrations-candidates/007-communication-interface-operations.sql|communication_c5_sante||non
migrations-candidates/008-communication-campagnes-marketing.sql|communication_campagne_segments_lister||non
migrations-candidates/010-communication-arret-administration.sql|communication_c10_arret_etat||non
migrations-candidates/012-communication-envoi-campagnes.sql|communication_marketing_reglages_lire||non'

echo "== Base : ${URL%%.*}… (clé publique seulement, appels GET en lecture seule)"
printf '%-30s %-26s %-6s %s\n' "MIGRATION" "FONCTION TÉMOIN" "CODE" "ÉTAT"
presentes=0; absentes=0; ouvertes=0; inattendus=0
declare -A fichier_ok fichier_ko
while IFS='|' read -r fichier fonction params ouverte; do
  lien="$URL/rest/v1/rpc/$fonction"; [ -n "$params" ] && lien="$lien?$params"
  code="$(curl -sS -o "$tmp/r" -w '%{http_code}' --max-time 20 -H "apikey: $CLE" "$lien" 2>/dev/null || echo 000)"
  pg="$(python3 -c "import json,sys
try: d=json.load(open(sys.argv[1])); print(d.get('code','') if isinstance(d,dict) else '')
except Exception: print('')" "$tmp/r")"
  if [ "$code" = 404 ] && [ "$pg" = PGRST202 ]; then
    etat="ABSENTE"; absentes=$((absentes + 1)); fichier_ko[$fichier]=1
  elif [ "$code" = 401 ] || [ "$code" = 403 ] || [ "$pg" = 42501 ]; then
    if [ "$ouverte" = oui ]; then etat="présente, FERMÉE aux visiteurs (inattendu)"; inattendus=$((inattendus + 1))
    else etat="présente"; fi
    presentes=$((presentes + 1)); fichier_ok[$fichier]=1
  elif [ "$code" = 200 ]; then
    if [ "$ouverte" = oui ]; then etat="présente, ouverte aux visiteurs (voulu)"
    else etat="présente, OUVERTE AUX VISITEURS"; ouvertes=$((ouvertes + 1)); fi
    presentes=$((presentes + 1)); fichier_ok[$fichier]=1
  else
    etat="réponse inattendue ($pg)"; inattendus=$((inattendus + 1))
  fi
  printf '%-30s %-26s %-6s %s\n' "$fichier" "$fonction" "$code" "$etat"
done <<< "$TEMOINS"

echo
echo "== Chaîne des migrations (outils/migrations.txt)"
# Les migrations dont rien n'est visible avec la clé publique sont dites « sans témoin » et
# comptées à part : supabase-index-cles.sql n'ajoute que des index (controle-securite.sql,
# section 1, lu avec SUPABASE_DB_URL, les vérifie vraiment) ; la candidate 009 place ses
# fonctions dans le schéma communication_edge, que l'API n'expose pas ; la 011 ne pose que
# des réglages par défaut ; supabase-import-stores.sql ne crée qu'un rôle de base de données ;
# supabase-permissions-support.sql ne change que la liste des permissions (fermée aux visiteurs).
SANS_TEMOIN=" supabase-index-cles.sql supabase-import-stores.sql migrations-candidates/009-communication-identite-edge.sql migrations-candidates/011-communication-reglages-decides.sql supabase-permissions-support.sql "
passe=0; manque=0; invisibles=0; reservees=0
while read -r f; do
  case "$f" in ''|\#*) continue ;; esac
  case "$SANS_TEMOIN" in *" $f "*) echo "  sans témoin $f (rien de visible avec la clé publique : voir controle-securite.sql)"; invisibles=$((invisibles + 1)); continue ;; esac
  case "$f" in
    migrations-candidates/*)
      # Communication Center : réservé aux essais tant que la garde de l'étape C11 tient
      # (appliquer-chaine.sh) ; son absence n'est pas un manque.
      if [ -n "${fichier_ko[$f]:-}" ] && [ -z "${fichier_ok[$f]:-}" ]; then
        echo "  réservée  $f (Communication Center : essais seulement, garde C11)"; reservees=$((reservees + 1)); continue
      fi ;;
  esac
  if [ -n "${fichier_ko[$f]:-}" ] && [ -z "${fichier_ok[$f]:-}" ]; then echo "  ABSENTE   $f"; manque=$((manque + 1))
  elif [ -n "${fichier_ko[$f]:-}" ]; then echo "  PARTIELLE $f (une fonction témoin manque)"; manque=$((manque + 1))
  elif [ -n "${fichier_ok[$f]:-}" ]; then echo "  présente  $f"; passe=$((passe + 1))
  else echo "  ?         $f (aucune réponse exploitable)"; manque=$((manque + 1)); fi
done < "$RACINE/outils/migrations.txt"

echo
echo "== Authentification (réglages publics)"
code="$(curl -sS -o "$tmp/auth" -w '%{http_code}' --max-time 20 -H "apikey: $CLE" "$URL/auth/v1/settings" 2>/dev/null || echo 000)"
if [ "$code" = 200 ]; then
  python3 - "$tmp/auth" <<'PY'
import json, sys
d = json.load(open(sys.argv[1]))
ext = d.get('external') or {}
actifs = sorted(k for k, v in ext.items() if v is True)
auto = d.get('mailer_autoconfirm')
print('  confirmation des adresses e-mail : %s' % ('ACTIVE' if auto is False else ('DÉSACTIVÉE — un compte est utilisable sans prouver son adresse' if auto is True else 'inconnue')))
print('  inscriptions : %s' % ('fermées' if d.get('disable_signup') else 'ouvertes'))
print('  fournisseurs de connexion actifs : %s' % (', '.join(actifs) or 'aucun'))
print('  confirmation par téléphone automatique : %s' % d.get('phone_autoconfirm'))
PY
else
  echo "  auth/v1/settings : code $code"
fi

echo
echo "== Résumé : $passe migration(s) présente(s), $invisibles sans témoin, $reservees réservée(s) aux essais (Communication Center), $manque absente(s) ou partielle(s) ; $ouvertes fonction(s) ouverte(s) aux visiteurs sans raison ; $inattendus réponse(s) inattendue(s)"
# Code de sortie : 0 = chaîne complète et aucune exposition ; 1 = écart (le journal dit
# lequel). SONDE_RAPPORT_SEUL=1 (pull request : la PR n'est pas responsable de l'état
# de la production) : le rapport, toujours code 0.
[ "${SONDE_RAPPORT_SEUL:-}" = 1 ] && exit 0
[ "$manque" = 0 ] && [ "$ouvertes" = 0 ] && [ "$inattendus" = 0 ]
