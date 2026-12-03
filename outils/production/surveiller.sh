#!/bin/bash
# =============================================================================
# Goship Express — le service répond-il ? (Phase 12)
#
#   bash outils/production/surveiller.sh [adresse du site]
#
# Sans argument : la production. Lecture seule : quelques GET sur le site, un
# appel à la santé de l'authentification, sante() et suivre_colis() avec la clé
# publique du site (celle de assets/js/config.js, faite pour être publique).
# Aucune écriture, aucun compte, aucun secret.
#
# Lancé par .github/workflows/surveillance.yml (toutes les 30 minutes) et par
# deploy.yml juste après chaque mise en ligne. Sortie : une ligne par contrôle,
# code 1 dès qu'un contrôle échoue — GitHub prévient alors le propriétaire du
# dépôt (voir docs/production/monitoring.md).
#
# Variables facultatives :
#   SUPABASE_URL, SUPABASE_CLE   sinon lues dans assets/js/config.js
#   SANS_SUPABASE=1              contrôler le site seul
#   SANS_SITE=1                  contrôler la base seule (essais, préproduction)
#   SURVEILLANCE_TOLERANTE=1     avant une mise en ligne (pull request) : ce qui
#                                dépend d'une version pas encore publiée (fichiers
#                                retirés, sante() pas encore installée) n'est
#                                qu'un avertissement
# =============================================================================
set -uo pipefail

SITE="${1:-https://goshipexpress.net/}"
SITE="${SITE%/}/"
ICI="$(cd "$(dirname "$0")" && pwd)"
RACINE="$(cd "$ICI/../.." && pwd)"
echecs=0
avertissements=0

# Deux niveaux : CRITIQUE (le service est cassé ou exposé : le workflow échoue et
# l'alerte part) et ATTENTION (à traiter, mais le service tient : écrit au journal)
ok()     { echo "OK        $1"; }
echec()  { echo "CRITIQUE  $1"; echecs=$((echecs + 1)); }
averti() { echo "ATTENTION $1"; avertissements=$((avertissements + 1)); }
tolerant() { if [ "${SURVEILLANCE_TOLERANTE:-}" = 1 ]; then averti "$1 (toléré avant publication)"; else echec "$1"; fi; }

# Une page lente ou un CDN qui se met à jour : trois essais, 20 s d'écart. Les
# redirections sont suivies (www.goshipexpress.net, barre finale en trop).
recuperer() {
  local url="$1" sortie="$2" code
  for essai in 1 2 3; do
    code="$(curl -sSL -o "$sortie" -w '%{http_code}' --max-time 20 "$url" 2>/dev/null || echo 000)"
    [ "$code" = 200 ] && { echo 200; return; }
    [ "$essai" -lt 3 ] && sleep 20
  done
  echo "$code"
}

tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

if [ "${SANS_SITE:-}" = 1 ]; then
  echo "== Site : non contrôlé (SANS_SITE=1)"
else
echo "== Site : $SITE"
# Pages publiques, espace client, tableau de bord, une traduction : chacune complète
for page in index.html connexion.html mon-compte.html admin.html en/index.html ht/index.html; do
  code="$(recuperer "$SITE$page" "$tmp/page")"
  if [ "$code" = 200 ] && grep -qi '</html>' "$tmp/page"; then ok "$page ($code)"
  else echec "$page : code $code"; fi
done
# L'adresse propre, sans « .html » : celle que montrent les pages de goshipexpress.net
code="$(recuperer "${SITE}nos-services" "$tmp/propre")"
if [ "$code" = 200 ] && grep -qi '</html>' "$tmp/propre"; then ok "nos-services, sans .html ($code)"
else echec "nos-services (adresse sans .html) : code $code"; fi
code="$(recuperer "${SITE}assets/js/api.js" "$tmp/api")"
if [ "$code" = 200 ] && grep -q 'GoshipAPI' "$tmp/api"; then ok "assets/js/api.js"; else echec "assets/js/api.js : code $code"; fi
# Le tableau de bord : chacun de ses scripts est publié (un fichier oublié le casserait
# sans qu'aucune page ne réponde en erreur)
code="$(recuperer "${SITE}admin.html" "$tmp/admin")"
if [ "$code" = 200 ]; then
  absents=""
  # Publiés, les liens portent l'empreinte du fichier (?v=…, outils/production/versionner.py) :
  # on demande l'adresse exacte que la page demande.
  for js in $(grep -oE 'src="assets/js/[^"]*\.js(\?v=[0-9a-f]{10})?"' "$tmp/admin" | cut -d'"' -f2); do
    c="$(curl -sS -o /dev/null -w '%{http_code}' --max-time 20 "$SITE$js" 2>/dev/null || echo 000)"
    [ "$c" = 200 ] || absents="$absents $js ($c)"
  done
  if [ -z "$absents" ]; then ok "admin.html : ses $(grep -c 'src="assets/js/' "$tmp/admin") scripts sont publiés"
  else echec "admin.html : scripts absents :$absents"; fi
fi
# config.js publié avec l'adresse de la base : sinon le site passe en mode « hors service »
code="$(recuperer "${SITE}assets/js/config.js" "$tmp/config")"
if [ "$code" = 200 ] && grep -q 'supabase.co' "$tmp/config"; then ok "assets/js/config.js (base configurée)"
else echec "assets/js/config.js : code $code ou base non configurée"; fi
# Une vraie clé secrète : préfixe sb_secret_, ou jeton JWT dont le rôle est service_role
# (le mot « service_role » seul, dans un commentaire, n'est pas une clé)
if python3 - "$tmp/config" "$tmp/api" <<'PY'
import base64, json, re, sys
for f in sys.argv[1:]:
    t = open(f, encoding='utf-8', errors='ignore').read()
    if re.search(r'sb_secret_[A-Za-z0-9_-]{8,}', t):
        sys.exit(0)
    for j in re.findall(r'eyJ[A-Za-z0-9_-]{8,}\.(eyJ[A-Za-z0-9_-]{8,})\.[A-Za-z0-9_-]{8,}', t):
        try:
            if json.loads(base64.urlsafe_b64decode(j + '=' * (-len(j) % 4))).get('role') == 'service_role':
                sys.exit(0)
        except Exception:
            pass
sys.exit(1)
PY
then echec "une clé secrète (service_role ou sb_secret_) apparaît dans un fichier publié"
else ok "aucune clé secrète dans config.js et api.js"; fi

case "$SITE" in
  https://*)
    # Les fichiers de travail ne sont pas servis (deploy.yml les retire). 404 ou
    # 403 : le fichier n'est pas servi dans les deux cas. Le CDN de Hostinger
    # refuse parfois (403) de lui-même une adresse en .sql, avant le serveur, qui
    # répond 404 ; ce n'est pas une fuite.
    for f in CLAUDE.md README.md outils/supabase.sql outils/migrations.txt bureau/package.json docs/notifications.md; do
      code="$(curl -sS -o /dev/null -w '%{http_code}' --max-time 20 "$SITE$f" 2>/dev/null || echo 000)"
      case "$code" in
        404|403) ok "$f non servi ($code)" ;;
        *) tolerant "$f servi publiquement (code $code)" ;;
      esac
    done
    # La seule exception aux .json refusés : version.json (deploy.yml), que le
    # tableau de bord relit pour signaler une mise en ligne ou une nouvelle
    # version de l'application de bureau. Absent : aucun bandeau, sans erreur.
    code="$(curl -sS -o "$tmp/version" -w '%{http_code}' --max-time 20 "${SITE}version.json" 2>/dev/null || echo 000)"
    if [ "$code" = 200 ] && python3 -c "import json,sys;d=json.load(open(sys.argv[1]));sys.exit(0 if d.get('site') else 1)" "$tmp/version" 2>/dev/null; then
      ok "version.json servi (mises à jour signalées)"
    else averti "version.json non servi (code $code) : le tableau de bord ne signale plus les mises à jour"; fi
    # HTTP redirige vers HTTPS
    http="http://${SITE#https://}"
    entete="$(curl -sS -o /dev/null -D - --max-time 20 "$http" 2>/dev/null | tr -d '\r')"
    if echo "$entete" | grep -Eiq '^HTTP/[0-9.]+ 30[18]' && echo "$entete" | grep -iq '^location: https://'; then
      ok "HTTP redirige vers HTTPS"
    else averti "HTTP ne redirige pas vers HTTPS (à activer : Settings > Pages > Enforce HTTPS)"; fi
    ;;
esac
fi

if [ "${SANS_SUPABASE:-}" = 1 ]; then
  echo "== Base : non contrôlée (SANS_SUPABASE=1)"
else
  URL="${SUPABASE_URL:-$(grep -Eo "supabaseUrl: *'[^']+'" "$RACINE/assets/js/config.js" | cut -d"'" -f2)}"
  CLE="${SUPABASE_CLE:-$(grep -Eo "supabaseKey: *'[^']+'" "$RACINE/assets/js/config.js" | cut -d"'" -f2)}"
  echo "== Base : ${URL%%.*}…"
  if [ -z "$URL" ] || [ -z "$CLE" ]; then
    echec "adresse ou clé publique de la base introuvable"
  else
    code="$(curl -sS -o "$tmp/auth" -w '%{http_code}' --max-time 20 -H "apikey: $CLE" "$URL/auth/v1/health" 2>/dev/null || echo 000)"
    if [ "$code" = 200 ]; then ok "authentification (auth/v1/health)"; else echec "authentification : code $code"; fi

    code="$(curl -sS -o "$tmp/sante" -w '%{http_code}' --max-time 20 -X POST -H "apikey: $CLE" \
            -H 'Content-Type: application/json' -d '{}' \
            "$URL/rest/v1/rpc/sante" 2>/dev/null || echo 000)"
    if [ "$code" = 200 ]; then
      etat="$(python3 -c "import json,sys;d=json.load(open(sys.argv[1]));print(d.get('status'),d.get('pret'),d.get('notifications'))" "$tmp/sante" 2>/dev/null)"
      case "$etat" in
        "ok True "*) ok "base : ${etat}" ;;
        "ok False en_retard") echec "file des notifications bloquée depuis plus de 15 min (pg_cron ?)" ;;
        *) echec "sante() inattendue : $etat" ;;
      esac
    elif [ "$code" = 404 ]; then
      # Avertissement seulement : tant que la migration n'est pas passée en production,
      # l'authentification et le suivi public (plus bas) disent déjà si la base répond
      averti "sante() absente : exécuter outils/supabase-production.sql (docs/production/go-no-go.md)"
    else
      echec "base : sante() répond $code"
    fi

    # (apikey seule, sans « Authorization » : la passerelle joue alors le visiteur,
    # avec une clé publishable comme avec l'ancienne clé anon JWT)
    # Le suivi public (ce que voit un visiteur) : un numéro qui n'existe pas → null
    code="$(curl -sS -o "$tmp/suivi" -w '%{http_code}' --max-time 20 -X POST -H "apikey: $CLE" \
            -H 'Content-Type: application/json' \
            -d '{"p_numero":"GSE-0000-ZZ"}' "$URL/rest/v1/rpc/suivre_colis" 2>/dev/null || echo 000)"
    if [ "$code" = 200 ]; then ok "suivi public (suivre_colis)"; else echec "suivi public : code $code"; fi

    # Les fonctions dont dépendent le site en ligne et l'application déjà installée
    # (migrations 1 à 9). GET, clé publique : PostgREST les exécute en lecture seule
    # et refuse le visiteur (401) — la fonction existe. 404 PGRST202 : elle n'existe
    # plus, une page ou l'application est cassée. 200 : elle répond à un visiteur,
    # elle ne devrait pas. Aucune réponse n'est affichée.
    absentes=""; exposees=""
    for temoin in mes_permissions mon_resume mes_factures vue_generale types_evenement \
                  operations_du_scanner moyens_paiement analytics_synthese \
                  "creer_prealerte?p_cle=00000000-0000-0000-0000-000000000000&p_magasin=sonde&p_description=sonde"; do
      code="$(curl -sS -o "$tmp/f" -w '%{http_code}' --max-time 20 -H "apikey: $CLE" "$URL/rest/v1/rpc/$temoin" 2>/dev/null || echo 000)"
      nom="${temoin%%\?*}"
      if [ "$code" = 404 ] && grep -q PGRST202 "$tmp/f"; then absentes="$absentes $nom"
      elif [ "$code" = 200 ]; then exposees="$exposees $nom"; fi
    done
    [ -z "$absentes" ] && ok "fonctions du site et de l'application : présentes" || echec "fonctions absentes :$absentes"
    [ -z "$exposees" ] && ok "aucune de ces fonctions ne répond à un visiteur" || echec "fonctions ouvertes aux visiteurs :$exposees"

    # L'authentification : confirmation des adresses e-mail (réglage public)
    code="$(curl -sS -o "$tmp/auth" -w '%{http_code}' --max-time 20 -H "apikey: $CLE" "$URL/auth/v1/settings" 2>/dev/null || echo 000)"
    if [ "$code" = 200 ]; then
      case "$(python3 -c "import json,sys;print(json.load(open(sys.argv[1])).get('mailer_autoconfirm'))" "$tmp/auth" 2>/dev/null)" in
        False) ok "Auth : confirmation des adresses e-mail active" ;;
        True)  averti "Auth : confirmation des adresses e-mail DÉSACTIVÉE (docs/production/go-no-go.md, B4)" ;;
        *)     averti "Auth : réglage de confirmation illisible" ;;
      esac
    else
      averti "Auth : réglages publics illisibles (code $code)"
    fi
  fi
fi

echo "== $echecs échec(s), $avertissements avertissement(s)"
[ "$echecs" -eq 0 ]
