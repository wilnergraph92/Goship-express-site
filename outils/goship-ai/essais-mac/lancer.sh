#!/bin/bash
# =============================================================================
#  GoShip AI — essais RÉELS de l'adaptateur Ollama local, sur le Mac du propriétaire
#
#    bash outils/goship-ai/essais-mac/lancer.sh
#
#  Demande du propriétaire du 23/12/2026 (essais de GOSHIP-AI-OLLAMA-LOCAL.md avec
#  son Ollama et le modèle exact « qwen3:8b »). Le script :
#    1. vérifie l'API d'Ollama sur le Mac et la présence de qwen3:8b ;
#    2. vérifie Docker Desktop et la CLI Supabase ;
#    3. démarre une pile Supabase LOCALE et JETABLE dans un dossier de travail HORS du
#       dépôt (~/goship-ollama-essai par défaut), y installe la chaîne de migrations
#       et GoShip AI, crée trois comptes SYNTHÉTIQUES et deux colis synthétiques ;
#    4. écrit le fichier de variables local (host.docker.internal:11434) dans ce dossier ;
#    5. lance « supabase functions serve --env-file » et interroge les deux assistants
#       (essais.mjs) : outils permis, outil inconnu refusé, droits, pannes, langues,
#       refus d'Ollama par un projet hébergé ;
#    6. écrit un rapport (réussi / échec / non testé) et arrête la pile, volumes compris.
#
#  GARDE-FOUS
#    - Aucune base hébergée : tout passe par « docker exec » dans le conteneur de la pile
#      locale ; aucune variable ne permet de viser une autre base.
#    - Aucune sauvegarde chargée, aucune donnée réelle : comptes *@essai-ollama.invalid,
#      mot de passe tiré au hasard à chaque lancement, jamais écrit sur le disque.
#    - Les tâches pg_cron de la chaîne (envois d'e-mails, de push…) sont toutes
#      désactivées dès l'installation, et le coffre (Vault) de la pile ne contient aucune clé.
#    - Le dépôt n'est jamais modifié (comparé avant / après) ; config.js n'est jamais lu.
#    - Aucun fournisseur d'IA en ligne : la seule adresse d'IA est celle d'Ollama sur le Mac.
#    - La clé de service de la pile locale n'est ni lue ni utilisée.
#
#  Variables facultatives : GOSHIP_ESSAI_DIR (dossier de travail, hors du dépôt),
#  GARDER=1 (laisser la pile démarrée à la fin), MODELE (qwen3:8b par défaut),
#  DELAI (secondes d'attente d'une réponse d'Ollama, 10 à 600 ; 240 par défaut, sous les 290 s de la passerelle).
#  PREPARER=1 (essai comparatif A3, 25/12/2026) : prépare seulement la pile, la chaîne, GoShip AI et les
#  données fictives, sans Ollama, puis s'arrête en laissant la pile démarrée pour comparer.sh.
#  Exige : docker (Docker Desktop), supabase (CLI ; à défaut « npx supabase »), node 18 ou plus, curl.
#  Compatible avec le bash 3.2 de macOS.
# =============================================================================
set -uo pipefail

ICI="$(cd "$(dirname "$0")" && pwd)"
DEPOT="$(cd "$ICI/../../.." && pwd)"
OUTILS="$DEPOT/outils"
MODELE="${MODELE:-qwen3:8b}"
DELAI="${DELAI:-240}"
TRAVAIL="${GOSHIP_ESSAI_DIR:-$HOME/goship-ollama-essai}"
PROJET="goship-ollama-essai"
CONTENEUR_DB="supabase_db_$PROJET"
OLLAMA_HOTE="http://127.0.0.1:11434"
HORODATE="$(date +%Y%m%d-%H%M%S)"

case "$TRAVAIL/" in
  "$DEPOT"/*) echo "REFUS : le dossier de travail doit être hors du dépôt ($TRAVAIL)."; exit 2 ;;
esac
mkdir -p "$TRAVAIL"
# Un seul lancement à la fois : deux lancements partagent la même pile et s'effacent l'un l'autre (24/12/2026)
VERROU="$TRAVAIL/.lancement-en-cours"
if ! mkdir "$VERROU" 2>/dev/null; then
  AUTRE="$(cat "$VERROU/pid" 2>/dev/null)"
  if [ -z "$AUTRE" ] || ps -p "$AUTRE" -o command= 2>/dev/null | grep -q 'lancer\.sh'; then
    echo "REFUS : un autre lancement est en cours (processus ${AUTRE:-inconnu}). Attendez sa fin."
    echo "Si aucun n'est en cours, supprimez le dossier $VERROU puis relancez."
    exit 2
  fi
fi
echo "$$" > "$VERROU/pid"
trap 'rm -f "$VERROU/pid"; rmdir "$VERROU" 2>/dev/null' EXIT
RESULTATS="$TRAVAIL/resultats-$HORODATE.tsv"
PREUVES="$TRAVAIL/preuves-$HORODATE.json"
RAPPORT="$TRAVAIL/rapport-$HORODATE.md"
JOURNAL="$TRAVAIL/journal-$HORODATE.log"
: > "$RESULTATS"
exec > >(tee -a "$JOURNAL") 2>&1

# Une ligne de résultat : identifiant, statut (RÉUSSI, ÉCHEC, NON TESTÉ), titre, détail
noter() { printf '%s\t%s\t%s\t%s\n' "$1" "$2" "$3" "$(printf '%s' "$4" | tr '\t\n' '  ' | cut -c1-400)" >> "$RESULTATS"; echo "[$2] $1 $3 — $4"; }
arret() { echo; echo "ARRÊT : $1"; finir; exit 1; }

SERVE_PID=""
finir() {
  [ -n "$SERVE_PID" ] && kill "$SERVE_PID" >/dev/null 2>&1
  SERVE_PID=""
  if [ -f "$TRAVAIL/supabase/config.toml" ] && [ "${GARDER:-0}" != "1" ] && [ "${PILE_DEMARREE:-0}" = "1" ]; then
    (cd "$TRAVAIL" && supabase stop --no-backup >/dev/null 2>&1) && echo "Pile locale arrêtée, volumes supprimés."
  fi
  ecrire_rapport
}

# Tous les essais prévus : ceux qu'un arrêt a empêchés figurent au rapport comme « NON TESTÉ »
PREVUS="T1-api T1-modele T1-chat C-choix C-appel T2-docker T2-pile T2-adresse T3-docker-ollama T4-chaine T4-goship-ai
T4-garde T4-pre-request T4-comptes T4-synthetique T5-env T5-passerelle T5-serve T7-duree A-droit-1 A-droit-2 A-droit-3 A-outil-1 A-outil-1m
A-outil-1p A-outil-2 A-outil-2m A-outil-2p A-outil-3 A-outil-3p A-outil-4 A-outil-4m A-outil-4p A-inconnu A-client-1
A-client-1m A-client-1p A-client-2 A-client-3 A-visiteur A-langue-ht A-langue-htm A-langue-es A-langue-esm A-langue-en
A-langue-enm A-langue-fr A-langue-frm A-clangue-fr A-clangue-frm A-clangue-ht A-clangue-htm A-clangue-es A-clangue-esm
A-clangue-en A-clangue-enm A-ecriture A-think A-support-1 A-support-2 A-support-3 A-support-4 A-support-5
T5-serve-relais B-inconnu B-inconnu-retour B-inconnu-colis B-panne B-invalide B-vide B-think B-lent B-arret B-relais B-secrets
B-modele T8-refus-journal T9-journal T10-depot"
# Préparation seule (PREPARER=1) : ni Ollama, ni essais des assistants ; la pile reste démarrée
if [ "${PREPARER:-0}" = "1" ]; then
  GARDER=1
  PREVUS="T2-docker T2-pile T2-adresse T4-chaine T4-goship-ai T4-garde T4-pre-request T4-comptes T4-synthetique"
fi

ecrire_rapport() {
  [ -f "$RAPPORT" ] && return
  for id in $PREVUS; do
    grep -q "^$id	" "$RESULTATS" || printf '%s\tNON TESTÉ\t%s\t%s\n' "$id" "essai prévu" "non lancé (arrêt plus tôt)" >> "$RESULTATS"
  done
  {
    echo "# Essais réels de l'adaptateur Ollama local — $HORODATE"
    echo
    echo "Machine : $(uname -sm) · modèle : \`$MODELE\` · dossier de travail : \`$TRAVAIL\` (hors du dépôt)"
    echo "Dépôt : \`$(cd "$DEPOT" && git rev-parse --short HEAD 2>/dev/null)\` sur \`$(cd "$DEPOT" && git branch --show-current 2>/dev/null)\`"
    echo
    echo "| Statut | Essai | Détail |"
    echo "|---|---|---|"
    while IFS="$(printf '\t')" read -r id statut titre detail; do
      echo "| $statut | $id — $titre | $(printf '%s' "$detail" | sed 's/|/\\|/g') |"
    done < "$RESULTATS"
    echo
    printf 'Totaux : %s réussi(s), %s échec(s), %s non testé(s).\n' \
      "$(grep -c "	RÉUSSI	" "$RESULTATS")" "$(grep -c "	ÉCHEC	" "$RESULTATS")" "$(grep -c "	NON TESTÉ	" "$RESULTATS")"
    echo
    echo "Preuves détaillées (statut HTTP, code, langue, outils, durée, début de chaque réponse) : \`$(basename "$PREUVES")\`."
    echo "Journal complet : \`$(basename "$JOURNAL")\`."
  } > "$RAPPORT"
  # Aucun secret dans ce qui sera renvoyé : ni mot de passe, ni jeton
  for f in "$RAPPORT" "$PREUVES" "$RESULTATS"; do
    [ -f "$f" ] || continue
    if [ -n "${MDP:-}" ] && grep -q "$MDP" "$f"; then sed -i '' "s/$MDP/[mot-de-passe]/g" "$f" 2>/dev/null || sed -i "s/$MDP/[mot-de-passe]/g" "$f"; fi
    if grep -Eq 'eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.' "$f"; then
      sed -E -i '' 's/eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]*/[jeton]/g' "$f" 2>/dev/null \
        || sed -E -i 's/eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]*/[jeton]/g' "$f"
    fi
  done
  echo
  echo "RAPPORT : $RAPPORT"
  echo "Renvoyez ce fichier (et $(basename "$PREUVES")) à Claude."
}
trap 'finir' INT TERM

echo "== GoShip AI : essais réels d'Ollama local ($HORODATE) =="
ETAT_DEPOT_AVANT="$(cd "$DEPOT" && git status --porcelain 2>/dev/null | shasum | cut -c1-12)"

# ---------------------------------------------------------------------------
# 0. Outils nécessaires
# Sans CLI Supabase installée (ni Homebrew), on passe par « npx supabase » (paquet npm officiel,
# téléchargé une fois dans le cache de npm, rien d'installé ailleurs). Une petite commande
# « supabase » dans le dossier de travail l'appelle, pour que « exec supabase … » marche aussi.
if ! command -v supabase >/dev/null 2>&1 && command -v npx >/dev/null 2>&1; then
  mkdir -p "$TRAVAIL/bin"
  printf '#!/bin/sh\nexec npx --yes supabase "$@"\n' > "$TRAVAIL/bin/supabase"
  chmod +x "$TRAVAIL/bin/supabase"
  PATH="$TRAVAIL/bin:$PATH"; export PATH
  echo "CLI Supabase absente : passage par npx supabase (premier appel : téléchargement)."
  npx --yes supabase --version >/dev/null 2>&1 || { rm -f "$TRAVAIL/bin/supabase"; echo "npx supabase n'a pas pu être téléchargé."; }
fi
for c in docker supabase node curl; do
  if command -v "$c" >/dev/null 2>&1; then noter "P0-$c" "RÉUSSI" "outil présent : $c" "$(command -v "$c")"
  else noter "P0-$c" "ÉCHEC" "outil présent : $c" "introuvable"; arret "$c est nécessaire."; fi
done
NODE_MAJEUR="$(node -p 'process.versions.node.split(".")[0]')"
[ "$NODE_MAJEUR" -ge 18 ] || arret "node 18 ou plus est nécessaire (trouvé $NODE_MAJEUR)."
noter "P0-versions" "RÉUSSI" "versions" "node $(node -v) · supabase $(supabase --version 2>/dev/null | head -1) · $(docker --version)"

# ---------------------------------------------------------------------------
# 1. Ollama sur le Mac (sauf en préparation seule)
if [ "${PREPARER:-0}" != "1" ]; then
if V="$(curl -sf --max-time 5 "$OLLAMA_HOTE/api/version")"; then
  noter "T1-api" "RÉUSSI" "API d'Ollama joignable sur 127.0.0.1:11434" "$V"
else
  noter "T1-api" "ÉCHEC" "API d'Ollama joignable sur 127.0.0.1:11434" "pas de réponse : Ollama est-il lancé ?"
  arret "Ollama ne répond pas."
fi
TAGS="$(curl -sf --max-time 5 "$OLLAMA_HOTE/api/tags")"
if printf '%s' "$TAGS" | grep -q "\"name\":\"$MODELE\""; then
  noter "T1-modele" "RÉUSSI" "modèle $MODELE installé" "présent dans /api/tags"
else
  noter "T1-modele" "ÉCHEC" "modèle $MODELE installé" "absent de /api/tags (ollama pull $MODELE ?)"
  arret "Le modèle $MODELE est absent."
fi
echo "Chargement du modèle (la première réponse peut prendre une minute)…"
DEBUT=$(date +%s)
CHAUFFE="$(curl -sf --max-time 300 "$OLLAMA_HOTE/api/chat" -H 'Content-Type: application/json' \
  -d "{\"model\":\"$MODELE\",\"stream\":false,\"think\":false,\"messages\":[{\"role\":\"user\",\"content\":\"Réponds seulement : prêt\"}]}")"
if printf '%s' "$CHAUFFE" | grep -q '"message"'; then
  noter "T1-chat" "RÉUSSI" "/api/chat répond directement (sans GoShip)" "$(( $(date +%s) - DEBUT )) s"
else
  noter "T1-chat" "ÉCHEC" "/api/chat répond directement (sans GoShip)" "réponse inattendue"
  arret "Ollama ne répond pas à /api/chat."
fi

# Le refus d'un projet hébergé ne dépend pas de la pile : vérifié tout de suite
export RESULTATS PREUVES MODELE DEPOT
API_URL=http://127.0.0.1:54321 CLE_PUBLIQUE=- MDP=- COLIS_CLIENT=- COLIS_AUTRE=- CONTENEUR_DB=- \
  node "$ICI/essais.mjs" phase-c || noter "C-choix" "ÉCHEC" "refus d'un projet hébergé" "essais.mjs phase-c a échoué"
fi

# ---------------------------------------------------------------------------
# 2. Docker Desktop et la pile Supabase locale
docker info >/dev/null 2>&1 && noter "T2-docker" "RÉUSSI" "Docker Desktop démarré" "docker info répond" \
  || { noter "T2-docker" "ÉCHEC" "Docker Desktop démarré" "docker info ne répond pas"; arret "Docker Desktop n'est pas démarré."; }

if curl -s --max-time 2 -o /dev/null http://127.0.0.1:54321 && ! docker ps --format '{{.Names}}' | grep -q "^$CONTENEUR_DB\$"; then
  noter "T2-ports" "ÉCHEC" "port 54321 libre" "une autre pile Supabase locale tourne déjà"
  arret "Arrêtez d'abord l'autre pile locale (supabase stop dans son dossier), puis relancez."
fi

mkdir -p "$TRAVAIL/supabase"
rm -rf "$TRAVAIL/supabase/functions"
cp -R "$OUTILS/goship-ai/supabase/functions" "$TRAVAIL/supabase/functions"
cat > "$TRAVAIL/supabase/config.toml" <<EOF
# Pile locale JETABLE des essais Ollama (écrite par lancer.sh, hors du dépôt)
project_id = "$PROJET"

[db]
major_version = 17

[auth]
site_url = "http://127.0.0.1:3000"
enable_signup = true

[auth.email]
enable_signup = true
enable_confirmations = false

[functions.assistant-client]
verify_jwt = true

[functions.assistant-equipe]
verify_jwt = true
EOF
echo "Démarrage de la pile locale (plusieurs minutes la première fois)…"
if (cd "$TRAVAIL" && supabase start); then
  PILE_DEMARREE=1
  noter "T2-pile" "RÉUSSI" "pile Supabase locale démarrée" "projet $PROJET"
else
  PILE_DEMARREE=1
  noter "T2-pile" "ÉCHEC" "pile Supabase locale démarrée" "supabase start a échoué (voir le journal)"
  arret "La pile locale n'a pas démarré."
fi
STATUT_ENV="$(cd "$TRAVAIL" && supabase status -o env 2>/dev/null)"
lire_statut() { printf '%s\n' "$STATUT_ENV" | grep -E "^$1=" | head -1 | cut -d= -f2- | tr -d '"'; }
API_URL="$(lire_statut API_URL)"
CLE_PUBLIQUE="$(lire_statut PUBLISHABLE_KEY)"; [ -n "$CLE_PUBLIQUE" ] || CLE_PUBLIQUE="$(lire_statut ANON_KEY)"
case "$API_URL" in http://127.0.0.1:*|http://localhost:*) ;; *) arret "API_URL inattendue : $API_URL";; esac
[ -n "$CLE_PUBLIQUE" ] || arret "clé publique de la pile introuvable"
noter "T2-adresse" "RÉUSSI" "la pile est locale" "$API_URL"

dpsql() { docker exec -i -e PGPASSWORD=postgres "$CONTENEUR_DB" psql -h 127.0.0.1 -U postgres -d postgres -X -q -v ON_ERROR_STOP=1 "$@"; }
dval() { docker exec -i -e PGPASSWORD=postgres "$CONTENEUR_DB" psql -h 127.0.0.1 -U postgres -d postgres -X -At -v ON_ERROR_STOP=1 -c "$1"; }

# Le conteneur de la pile joint-il Ollama par host.docker.internal ? (sans objet en préparation seule)
if [ "${PREPARER:-0}" = "1" ]; then
  :
elif docker exec "$CONTENEUR_DB" bash -c 'exec 3<>/dev/tcp/host.docker.internal/11434 && printf "GET /api/version HTTP/1.0\r\nHost: localhost\r\n\r\n" >&3 && timeout 5 cat <&3' 2>/dev/null | grep -q '"version"'; then
  noter "T3-docker-ollama" "RÉUSSI" "un conteneur de la pile joint host.docker.internal:11434" "/api/version lu depuis le conteneur"
else
  noter "T3-docker-ollama" "ÉCHEC" "un conteneur de la pile joint host.docker.internal:11434" "connexion impossible depuis Docker"
fi

# ---------------------------------------------------------------------------
# 3. La base jetable : chaîne, GoShip AI, garde-fous, comptes synthétiques
echo "Installation de la chaîne de migrations…"
N=0
while read -r f; do
  case "$f" in ''|\#*) continue ;; esac
  if ! dpsql --single-transaction -f - < "$OUTILS/$f" > /dev/null 2> "$TRAVAIL/erreur-sql.txt"; then
    noter "T4-chaine" "ÉCHEC" "chaîne de migrations installée" "$f : $(grep -v NOTICE "$TRAVAIL/erreur-sql.txt" | head -3)"
    arret "La chaîne ne s'installe pas ($f)."
  fi
  N=$((N + 1))
done < "$OUTILS/migrations.txt"
noter "T4-chaine" "RÉUSSI" "chaîne de migrations installée" "$N fichiers"
for f in noyau connaissances donnees formation client synchro support; do
  if ! dpsql --single-transaction -f - < "$OUTILS/goship-ai/sql/goship-ai-$f.sql" > /dev/null 2> "$TRAVAIL/erreur-sql.txt"; then
    noter "T4-goship-ai" "ÉCHEC" "GoShip AI installé" "goship-ai-$f.sql : $(grep -v NOTICE "$TRAVAIL/erreur-sql.txt" | head -3)"
    arret "GoShip AI ne s'installe pas ($f)."
  fi
done
noter "T4-goship-ai" "RÉUSSI" "GoShip AI installé" "noyau, connaissances, données, formation, client, synchro, support"
# Garde-fou : aucune tâche planifiée ne tourne dans la pile d'essai (aucun envoi possible).
# La chaîne pose elle-même deux liens publics dans le coffre (pied des courriels) : ils sont
# attendus ; tout autre réglage (une clé de fournisseur, par exemple) fait échouer l'essai.
dval "select count(cron.unschedule(jobid)) from cron.job;" >/dev/null 2>&1
TACHES="$(dval "select count(*) from cron.job;" 2>/dev/null || echo '?')"
COFFRE="$(dval "select count(*) from vault.secrets where name is null or name not in ('store_android_url', 'courriel_icones_url');" 2>/dev/null || echo '?')"
[ "$TACHES" = "0" ] && [ "$COFFRE" = "0" ] \
  && noter "T4-garde" "RÉUSSI" "aucune tâche planifiée, aucune clé dans le coffre" "pg_cron : $TACHES · Vault hors liens publics : $COFFRE" \
  || noter "T4-garde" "ÉCHEC" "aucune tâche planifiée, aucune clé dans le coffre" "pg_cron : $TACHES · Vault hors liens publics : $COFFRE"
dpsql -c "alter role authenticator set pgrst.db_pre_request = 'public.assistant_avant_requete'; notify pgrst, 'reload config';" >/dev/null
noter "T4-pre-request" "RÉUSSI" "db-pre-request déclaré (comme sur E)" "$(dval "select array_to_string(rolconfig, ',') from pg_roles where rolname = 'authenticator';" | grep -o 'pgrst.db_pre_request=[^,]*')"

# Comptes synthétiques : mot de passe tiré au hasard, gardé en mémoire seulement
MDP="Essai-$(LC_ALL=C tr -dc 'A-Za-z0-9' < /dev/urandom | head -c 24)"
export MDP
# L'inscription exige une date de naissance valide (supabase-naissance.sql) : une date fictive suffit
inscrire() {
  curl -sf --max-time 20 "$API_URL/auth/v1/signup" -H "apikey: $CLE_PUBLIQUE" -H 'Content-Type: application/json' \
    -d "{\"email\":\"$1\",\"password\":\"$MDP\",\"data\":{\"nom_complet\":\"$2\",\"langue\":\"fr\",\"date_naissance\":\"1990-01-01\"}}" > /dev/null
}
for compte in "employe@essai-ollama.invalid|Employé synthétique" "admin@essai-ollama.invalid|Administration synthétique" \
              "client@essai-ollama.invalid|Client synthétique" "client2@essai-ollama.invalid|Autre client synthétique"; do
  inscrire "${compte%%|*}" "${compte#*|}" || { noter "T4-comptes" "ÉCHEC" "comptes synthétiques" "inscription refusée : ${compte%%|*}"; arret "Inscription impossible."; }
done
dpsql -c "update public.clients set role = 'employe' where email = 'employe@essai-ollama.invalid';
          update public.clients set role = 'admin' where email = 'admin@essai-ollama.invalid';" > /dev/null
ADMIN_ID="$(dval "select id from public.clients where email = 'admin@essai-ollama.invalid';")"
CLIENT_ID="$(dval "select id from public.clients where email = 'client@essai-ollama.invalid';")"
CLIENT2_ID="$(dval "select id from public.clients where email = 'client2@essai-ollama.invalid';")"
creer_colis() {
  dval "begin; select set_config('request.jwt.claims', '{\"sub\":\"$ADMIN_ID\",\"role\":\"authenticated\"}', true);
        select coalesce(r ->> 'numero', r -> 'colis' ->> 'numero') from (select public.creer_colis(
          jsonb_build_object('client_id', '$1', 'description', '$2', 'poids_lb', 3, 'service', 'aerien',
                             'expediteur', 'AMAZON', 'pays_destination', 'HT', 'destination', 'Jacmel',
                             'lieu', 'Miami (Medley), FL'), null, true) r) s; commit;" | grep -v -E '^(BEGIN|COMMIT)?$' | tail -1
}
COLIS_CLIENT="$(creer_colis "$CLIENT_ID" 'Tablette synthétique')"
COLIS_AUTRE="$(creer_colis "$CLIENT2_ID" 'Casque synthétique')"
if [ -n "$COLIS_CLIENT" ] && [ -n "$COLIS_AUTRE" ]; then
  noter "T4-comptes" "RÉUSSI" "comptes et colis synthétiques" "employé, administration, deux clients ; colis $COLIS_CLIENT et $COLIS_AUTRE"
else
  noter "T4-comptes" "ÉCHEC" "comptes et colis synthétiques" "colis non créés"
  arret "Données synthétiques incomplètes."
fi
REELS="$(dval "select count(*) from public.clients where email not like '%@essai-ollama.invalid';")"
[ "$REELS" = "0" ] && noter "T4-synthetique" "RÉUSSI" "aucun compte réel dans la base" "0 compte hors du domaine d'essai" \
  || noter "T4-synthetique" "ÉCHEC" "aucun compte réel dans la base" "$REELS compte(s) inattendu(s)"

if [ "${PREPARER:-0}" = "1" ]; then
  echo
  echo "Pile prête et laissée démarrée (préparation seule). Suite : bash outils/goship-ai/essais-mac/comparer.sh"
  echo "Pour l'arrêter plus tard : (cd \"$TRAVAIL\" && supabase stop --no-backup)"
  finir
  exit 0
fi

# ---------------------------------------------------------------------------
# 4. Le fichier de variables local (hors du dépôt) et les fonctions
cat > "$TRAVAIL/ollama.env" <<EOF
GOSHIP_AI_FOURNISSEUR=ollama
GOSHIP_AI_OLLAMA_MODELE=$MODELE
GOSHIP_AI_OLLAMA_URL=http://host.docker.internal:11434
GOSHIP_AI_OLLAMA_DELAI=$DELAI
EOF
# Le même, par le relais d'essai (127.0.0.1:11435) qui force un outil inconnu ou une panne
sed 's/11434/11435/' "$TRAVAIL/ollama.env" > "$TRAVAIL/ollama-relais.env"
chmod 600 "$TRAVAIL/ollama.env" "$TRAVAIL/ollama-relais.env"
noter "T5-env" "RÉUSSI" "fichier de variables local hors du dépôt" "$TRAVAIL/ollama.env (host.docker.internal:11434, délai $DELAI s), aucune clé"

servir() {
  [ -n "$SERVE_PID" ] && kill "$SERVE_PID" >/dev/null 2>&1 && sleep 2
  (cd "$TRAVAIL" && exec supabase functions serve --env-file "$1") > "$TRAVAIL/serve-$2-$HORODATE.log" 2>&1 &
  SERVE_PID=$!
  for i in $(seq 1 60); do
    # Le moteur démarré par « supabase start » répond aussi : on attend que le NOUVEAU soit annoncé
    grep -q "Serving functions on" "$TRAVAIL/serve-$2-$HORODATE.log" 2>/dev/null || { sleep 1; continue; }
    CODE="$(curl -s -o /dev/null -w '%{http_code}' --max-time 3 -X OPTIONS "$API_URL/functions/v1/assistant-equipe")"
    case "$CODE" in 200|204) return 0 ;; esac
    sleep 2
  done
  return 1
}

# La passerelle locale coupe à 150 s, comme un projet hébergé. Sur un Mac sans carte graphique utilisable,
# qwen3:8b peut dépasser : on laisse 290 s à CETTE pile jetable pour juger le code, et T7-duree dit
# honnêtement quelles réponses auraient été coupées à 150 s.
PASSERELLE="supabase_kong_$PROJET"
if docker exec -u root "$PASSERELLE" sh -c 'sed -i "s/read_timeout: 150000/read_timeout: 290000/" /home/kong/kong.yml && grep -q "read_timeout: 290000" /home/kong/kong.yml' >/dev/null 2>&1 \
   && docker restart "$PASSERELLE" >/dev/null 2>&1 \
   && curl -sf -o /dev/null --retry 30 --retry-delay 1 --retry-all-errors "$API_URL/auth/v1/health"; then
  noter "T5-passerelle" "RÉUSSI" "délai de la passerelle locale porté à 290 s (pile jetable seulement)" "150 s par défaut"
else
  noter "T5-passerelle" "ÉCHEC" "délai de la passerelle locale porté à 290 s (pile jetable seulement)" "réglage impossible : coupure à 150 s"
fi

export API_URL CLE_PUBLIQUE COLIS_CLIENT COLIS_AUTRE RESULTATS PREUVES MODELE CONTENEUR_DB DEPOT DELAI
if servir "$TRAVAIL/ollama.env" ollama; then
  noter "T5-serve" "RÉUSSI" "supabase functions serve --env-file (Ollama 11434)" "fonctions prêtes"
  node "$ICI/essais.mjs" phase-a || true
else
  noter "T5-serve" "ÉCHEC" "supabase functions serve --env-file (Ollama 11434)" "les fonctions ne répondent pas (voir serve-ollama-*.log)"
fi
if servir "$TRAVAIL/ollama-relais.env" relais; then
  noter "T5-serve-relais" "RÉUSSI" "supabase functions serve (relais d'essai 11435)" "fonctions prêtes"
  node "$ICI/essais.mjs" phase-b || true
else
  noter "T5-serve-relais" "ÉCHEC" "supabase functions serve (relais d'essai 11435)" "les fonctions ne répondent pas"
fi

# ---------------------------------------------------------------------------
# 5. Traces dans la base jetable, et le dépôt inchangé
TEXTE="$(dval "select count(*) from public.assistant_journal j where to_jsonb(j)::text like '%ESSAI-OUTIL-INCONNU%' or to_jsonb(j)::text like '%Tablette%';")"
LIGNES="$(dval "select count(*) from public.assistant_journal;")"
[ "$TEXTE" = "0" ] && [ "${LIGNES:-0}" -ge 1 ] && noter "T9-journal" "RÉUSSI" "le journal de l'assistant ne garde aucun texte" "0 ligne avec le texte des questions, sur $LIGNES" \
  || noter "T9-journal" "ÉCHEC" "le journal de l'assistant ne garde aucun texte" "$TEXTE ligne(s) avec le texte, sur $LIGNES"
REFUS="$(dval "select count(*) from public.assistant_journal where evenement = 'refus' and outil = 'supprimer_colis';")"
[ "${REFUS:-0}" -ge 1 ] 2>/dev/null && noter "T8-refus-journal" "RÉUSSI" "l'outil inconnu est journalisé comme refusé" "$REFUS refus de supprimer_colis" \
  || noter "T8-refus-journal" "ÉCHEC" "l'outil inconnu est journalisé comme refusé" "aucun refus journalisé"
ETAT_DEPOT_APRES="$(cd "$DEPOT" && git status --porcelain 2>/dev/null | shasum | cut -c1-12)"
[ "$ETAT_DEPOT_AVANT" = "$ETAT_DEPOT_APRES" ] && noter "T10-depot" "RÉUSSI" "le dépôt n'a pas été modifié" "git status identique avant / après" \
  || noter "T10-depot" "ÉCHEC" "le dépôt n'a pas été modifié" "git status a changé"

finir
