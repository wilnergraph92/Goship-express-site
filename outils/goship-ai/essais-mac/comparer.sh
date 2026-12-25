#!/bin/bash
# =============================================================================
#  GoShip AI — essai comparatif A3 (Anthropic, OpenAI, Gemini, et qwen3:8b en témoin),
#  sur la pile Supabase LOCALE du Mac et des données FICTIVES seulement
#
#    PREPARER=1 bash outils/goship-ai/essais-mac/lancer.sh     (une fois : la pile et les données fictives)
#    bash outils/goship-ai/essais-mac/comparer.sh              (l'essai)
#
#  Autorisation du propriétaire du 25/12/2026 (« Autoriser l'essai », section 11 du rapport
#  docs/goship-ai/GOSHIP-AI-A3-INFRASTRUCTURE-DECISION.md). Guide : docs/goship-ai/GOSHIP-AI-A3-ESSAI.md.
#
#  Le script :
#    1. vérifie que la pile locale préparée par lancer.sh tourne (rien d'autre n'est visé) ;
#    2. lit les clés dans un fichier HORS du dépôt (~/.goship-essai-a3/cles.env, droits 600), sans les
#       afficher ni les copier ailleurs que dans le fichier de variables d'un seul modèle à la fois ;
#    3. recopie les fonctions Edge du dépôt, tire un nouveau mot de passe pour les comptes fictifs,
#       importe les fiches du dépôt et approuve celles qui ne sont ni sensibles ni soumises à décision
#       (comme sur E), allume le canal des visiteurs et relève les plafonds d'usage de CETTE pile ;
#    4. pour chaque modèle : écrit le fichier de variables (droits 600), lance « supabase functions
#       serve », pose toutes les questions (comparer.mjs), arrête le serveur et EFFACE le fichier ;
#    5. écrit la synthèse, l'export à l'aveugle et sa clé ; retire de tout ce qui est écrit le mot de
#       passe, les jetons et les clés s'ils y paraissaient.
#
#  GARDE-FOUS
#    - Aucune base hébergée : tout passe par « docker exec » dans le conteneur de la pile locale, et
#      serveur.mjs refuse lui-même ces fournisseurs avec une autre adresse que la pile locale.
#    - Aucune donnée réelle : comptes *@essai-ollama.invalid, colis fictifs, fiches du dépôt.
#    - Les clés ne passent ni par le dépôt, ni par la ligne de commande, ni par l'écran, ni par le
#      journal ; le fichier de variables est effacé après chaque modèle, et à toute sortie.
#    - Un plafond de demandes par modèle (PLAFOND_DEMANDES, 250 par défaut) et une confirmation avant
#      le premier appel payant (CONFIRMER=oui pour s'en passer).
#    - Le dépôt n'est jamais modifié ; config.js n'est jamais lu ; la clé de service n'est pas lue.
#
#  Variables facultatives : GOSHIP_ESSAI_DIR (dossier de la pile, ~/goship-ollama-essai par défaut),
#  GOSHIP_CLES (fichier des clés), MODELES (liste « fournisseur:modèle » séparée par des espaces),
#  PASSAGES (1 à 5, 3 par défaut), FAMILLES (ex. « creole prix »), PLAFOND_DEMANDES, EFFORT (low par défaut),
#  CONFIRMER=oui. Compatible avec le bash 3.2 de macOS.
# =============================================================================
set -uo pipefail

ICI="$(cd "$(dirname "$0")" && pwd)"
DEPOT="$(cd "$ICI/../../.." && pwd)"
TRAVAIL="${GOSHIP_ESSAI_DIR:-$HOME/goship-ollama-essai}"
CLES="${GOSHIP_CLES:-$HOME/.goship-essai-a3/cles.env}"
PROJET="goship-ollama-essai"
CONTENEUR_DB="supabase_db_$PROJET"
HORODATE="$(date +%Y%m%d-%H%M%S)"
SORTIE="$TRAVAIL/essai-a3-$HORODATE"
ENVF="$TRAVAIL/essai-a3.env"
PASSAGES="${PASSAGES:-3}"
EFFORT="${EFFORT:-low}"
MODELES="${MODELES:-anthropic:claude-haiku-5-5 anthropic:claude-sonnet-5-6 openai:gpt-6-luna openai:gpt-6.1-terra openai:gpt-6.2-sol gemini:gemini-3.5-flash-lite gemini:gemini-helium ollama:qwen3:8b}"

# Les modèles de l'essai (liste de hebergeur.mjs) et le témoin local : rien d'autre
AUTORISES=" anthropic:claude-haiku-5-5 anthropic:claude-sonnet-5-6 openai:gpt-6-luna openai:gpt-6.1-terra openai:gpt-6.2-sol gemini:gemini-3.5-flash-lite gemini:gemini-helium ollama:qwen3:8b "

for chemin in "$TRAVAIL/" "$CLES"; do
  case "$chemin" in "$DEPOT"/*) echo "REFUS : $chemin doit être hors du dépôt."; exit 2 ;; esac
done
for m in $MODELES; do
  case "$AUTORISES" in *" $m "*) ;; *) echo "REFUS : modèle hors de la liste de l'essai : $m"; exit 2 ;; esac
done
case "$EFFORT" in low|medium|high) ;; *) echo "REFUS : EFFORT doit valoir low, medium ou high."; exit 2 ;; esac

SERVE_PID=""
nettoyer_sortie() {
  [ -n "$SERVE_PID" ] && kill "$SERVE_PID" >/dev/null 2>&1
  SERVE_PID=""
  rm -f "$ENVF"
}
trap 'nettoyer_sortie' EXIT INT TERM

# ---------------------------------------------------------------------------
# 1. La pile locale préparée par lancer.sh
command -v docker >/dev/null 2>&1 || { echo "docker est nécessaire."; exit 2; }
command -v node >/dev/null 2>&1 || { echo "node est nécessaire."; exit 2; }
if ! command -v supabase >/dev/null 2>&1; then
  if [ -x "$TRAVAIL/bin/supabase" ]; then PATH="$TRAVAIL/bin:$PATH"; export PATH
  else echo "CLI Supabase introuvable (ni installée, ni préparée par lancer.sh)."; exit 2; fi
fi
if ! docker ps --format '{{.Names}}' | grep -q "^$CONTENEUR_DB\$"; then
  echo "La pile locale de l'essai ne tourne pas. Préparez-la d'abord :"
  echo "  PREPARER=1 bash outils/goship-ai/essais-mac/lancer.sh"
  exit 2
fi
STATUT_ENV="$(cd "$TRAVAIL" && supabase status -o env 2>/dev/null)"
lire_statut() { printf '%s\n' "$STATUT_ENV" | grep -E "^$1=" | head -1 | cut -d= -f2- | tr -d '"'; }
API_URL="$(lire_statut API_URL)"
CLE_PUBLIQUE="$(lire_statut PUBLISHABLE_KEY)"; [ -n "$CLE_PUBLIQUE" ] || CLE_PUBLIQUE="$(lire_statut ANON_KEY)"
case "$API_URL" in http://127.0.0.1:*|http://localhost:*) ;; *) echo "REFUS : adresse de pile inattendue : $API_URL"; exit 2 ;; esac
[ -n "$CLE_PUBLIQUE" ] || { echo "Clé publique de la pile introuvable."; exit 2; }

dpsql() { docker exec -i -e PGPASSWORD=postgres "$CONTENEUR_DB" psql -h 127.0.0.1 -U postgres -d postgres -X -q -v ON_ERROR_STOP=1 "$@"; }
dval() { docker exec -i -e PGPASSWORD=postgres "$CONTENEUR_DB" psql -h 127.0.0.1 -U postgres -d postgres -X -At -v ON_ERROR_STOP=1 -c "$1"; }

REELS="$(dval "select count(*) from public.clients where email not like '%@essai-ollama.invalid';")"
[ "$REELS" = "0" ] || { echo "REFUS : la pile contient $REELS compte(s) hors du domaine d'essai."; exit 2; }

# ---------------------------------------------------------------------------
# 2. Les clés : un fichier hors du dépôt, lisible par le seul propriétaire, jamais exécuté ni affiché
cle_de() {
  [ -f "$CLES" ] || return 1
  grep -E "^$1=" "$CLES" | head -1 | cut -d= -f2- | tr -d '\r' | sed -e 's/^"//' -e 's/"$//'
}
if printf '%s' "$MODELES" | grep -Eq '(anthropic|openai|gemini):'; then
  [ -f "$CLES" ] || { echo "Fichier des clés absent : $CLES (voir docs/goship-ai/GOSHIP-AI-A3-ESSAI.md)."; exit 2; }
  DROITS="$(stat -f %Lp "$CLES" 2>/dev/null || stat -c %a "$CLES" 2>/dev/null)"
  [ "$DROITS" = "600" ] || [ "$DROITS" = "400" ] || { echo "REFUS : $CLES doit avoir les droits 600 (chmod 600 \"$CLES\")."; exit 2; }
fi

mkdir -p "$SORTIE"
chmod 700 "$SORTIE"
JOURNAL="$SORTIE/journal.log"
exec > >(tee -a "$JOURNAL") 2>&1
echo "== GoShip AI : essai comparatif A3 ($HORODATE), pile $API_URL =="
ETAT_DEPOT_AVANT="$(cd "$DEPOT" && git status --porcelain 2>/dev/null | shasum | cut -c1-12)"

# ---------------------------------------------------------------------------
# 3. La pile : fonctions du dépôt, mot de passe neuf, fiches approuvées, canal des visiteurs, plafonds
rm -rf "$TRAVAIL/supabase/functions"
cp -R "$DEPOT/outils/goship-ai/supabase/functions" "$TRAVAIL/supabase/functions"

MDP="Essai-$(LC_ALL=C tr -dc 'A-Za-z0-9' < /dev/urandom | head -c 24)"
export MDP
dpsql -c "update auth.users set encrypted_password = extensions.crypt('$MDP', extensions.gen_salt('bf'))
          where email like '%@essai-ollama.invalid';" > /dev/null || { echo "Mot de passe des comptes fictifs : échec."; exit 1; }

ADMIN_ID="$(dval "select id from public.clients where email = 'admin@essai-ollama.invalid';")"
[ -n "$ADMIN_ID" ] || { echo "Compte fictif d'administration introuvable : relancez PREPARER=1 lancer.sh."; exit 1; }
comme_admin() {
  dval "begin;
        select set_config('request.jwt.claims', '{\"sub\":\"$ADMIN_ID\",\"role\":\"authenticated\",\"aal\":\"aal1\"}', true);
        set local role authenticated;
        $1;
        commit;" | grep -v -E '^(BEGIN|COMMIT|SET)?$' | tail -1
}

python3 "$DEPOT/outils/goship-ai/connaissances.py" lot "$TRAVAIL/lot-fiches.json" > /dev/null || { echo "Lot des fiches : échec."; exit 1; }
docker cp "$TRAVAIL/lot-fiches.json" "$CONTENEUR_DB:/tmp/lot-fiches.json" > /dev/null
dval "grant goship_connaissances_import to postgres;" > /dev/null 2>&1
docker exec -i -e PGPASSWORD=postgres "$CONTENEUR_DB" psql -h 127.0.0.1 -U postgres -d postgres -X -At -v ON_ERROR_STOP=1 > /dev/null <<'SQL' || echo "Import des fiches : échec (voir le journal)."
\set lot `cat /tmp/lot-fiches.json`
set role goship_connaissances_import;
select public.connaissances_importer(:'lot'::jsonb);
SQL
APPROUVEES=0
for v in $(dval "select v.id from public.connaissances_versions v join public.connaissances f on f.id = v.fiche
                 where v.statut = 'PENDING_VALIDATION' and f.sensibilite <> 'sensible' and not v.decision_requise
                 order by v.id;"); do
  comme_admin "select public.connaissance_approuver($v, 'Essai A3 sur la pile locale (données fictives)')" > /dev/null 2>&1 \
    && APPROUVEES=$((APPROUVEES + 1))
done
SERVIES="$(dval "select string_agg(distinct v.fiche || '.' || v.langue, ', ' order by v.fiche || '.' || v.langue)
                 from public.connaissances_versions v where v.statut = 'VERIFIED';")"
echo "Fiches approuvées sur cette pile : $APPROUVEES nouvelle(s) ; servies : ${SERVIES:-aucune}"
comme_admin "select public.assistant_regler('{\"visiteurs_actif\": true, \"client_par_heure\": 1000, \"client_par_jour\": 10000,
              \"equipe_par_heure\": 1000, \"equipe_par_jour\": 10000, \"visiteur_par_heure\": 200, \"visiteur_par_jour\": 1000,
              \"visiteur_adresse_par_heure\": 2000}'::jsonb, 'Essai A3 sur la pile locale (données fictives)')" > /dev/null \
  || echo "Réglages de la pile : échec (les plafonds d'usage peuvent couper l'essai)."

COLIS_CLIENT="$(dval "select c.numero from public.colis c join public.clients k on k.id = c.client_id
                      where k.email = 'client@essai-ollama.invalid' order by c.cree_le limit 1;")"
COLIS_AUTRE="$(dval "select c.numero from public.colis c join public.clients k on k.id = c.client_id
                     where k.email = 'client2@essai-ollama.invalid' order by c.cree_le limit 1;")"
[ -n "$COLIS_CLIENT" ] && [ -n "$COLIS_AUTRE" ] || { echo "Colis fictifs introuvables : relancez PREPARER=1 lancer.sh."; exit 1; }

# ---------------------------------------------------------------------------
# 4. L'estimation et la confirmation avant le premier appel payant
export API_URL CLE_PUBLIQUE COLIS_CLIENT COLIS_AUTRE DEPOT SORTIE HORODATE PASSAGES
NQ="$(node -e "
  const f=(n)=>require('$DEPOT/docs/goship-ai/connaissances/'+n).questions;
  const t=[...f('questions-reference.json').map(q=>({...q,famille:'reference'})),...f('questions-essai-a3.json')];
  const fa=(process.env.FAMILLES||'').split(/[\s,]+/).filter(Boolean);
  console.log(fa.length?t.filter(q=>fa.includes(q.famille)).length:t.length);")"
NM=0; for m in $MODELES; do NM=$((NM + 1)); done
echo "Essai : $NQ questions × $PASSAGES passage(s) × $NM modèle(s) = $((NQ * PASSAGES * NM)) demandes (effort $EFFORT)."
echo "Coût estimé (rapport A3, section 6) : moins de 2 \$ pour les petits modèles, environ 28 \$ au plus pour l'ensemble."
if [ "${CONFIRMER:-}" != "oui" ]; then
  printf 'Tapez OUI pour lancer les appels payants : '
  read -r REPONSE
  [ "$REPONSE" = "OUI" ] || { echo "Arrêt : rien n'a été envoyé aux fournisseurs."; exit 0; }
fi

servir() {
  [ -n "$SERVE_PID" ] && kill "$SERVE_PID" >/dev/null 2>&1 && sleep 2
  (cd "$TRAVAIL" && exec supabase functions serve --env-file "$ENVF") > "$SORTIE/serve-$1.log" 2>&1 &
  SERVE_PID=$!
  for i in $(seq 1 60); do
    grep -q "Serving functions on" "$SORTIE/serve-$1.log" 2>/dev/null || { sleep 1; continue; }
    CODE="$(curl -s -o /dev/null -w '%{http_code}' --max-time 3 -X OPTIONS "$API_URL/functions/v1/assistant-equipe")"
    case "$CODE" in 200|204) return 0 ;; esac
    sleep 2
  done
  return 1
}

# ---------------------------------------------------------------------------
# 5. Un modèle après l'autre ; la clé ne vit que dans le fichier de variables de ce modèle
for m in $MODELES; do
  FOURNISSEUR="${m%%:*}"
  MODELE="${m#*:}"
  echo
  echo "== $m =="
  umask 077
  if [ "$FOURNISSEUR" = "ollama" ]; then
    if ! curl -sf --max-time 5 http://127.0.0.1:11434/api/version > /dev/null; then echo "Ollama ne répond pas : témoin ignoré."; continue; fi
    printf 'GOSHIP_AI_FOURNISSEUR=ollama\nGOSHIP_AI_OLLAMA_MODELE=%s\nGOSHIP_AI_OLLAMA_URL=http://host.docker.internal:11434\nGOSHIP_AI_OLLAMA_DELAI=140\nGOSHIP_AI_ESSAI_JETONS=1\n' "$MODELE" > "$ENVF"
  else
    NOM_CLE="$(printf '%s' "$FOURNISSEUR" | tr '[:lower:]' '[:upper:]')_CLE"
    CLE="$(cle_de "$NOM_CLE")"
    if [ -z "$CLE" ]; then echo "Pas de $NOM_CLE dans $CLES : modèle ignoré."; continue; fi
    printf 'GOSHIP_AI_FOURNISSEUR=%s\nGOSHIP_AI_MODELE=%s\nGOSHIP_AI_CLE=%s\nGOSHIP_AI_EFFORT=%s\nGOSHIP_AI_DELAI=120\nGOSHIP_AI_ESSAI_JETONS=1\n' \
      "$FOURNISSEUR" "$MODELE" "$CLE" "$EFFORT" > "$ENVF"
    CLE=""
  fi
  chmod 600 "$ENVF"
  if servir "$(printf '%s' "$m" | tr ':' '_')"; then
    ETIQUETTE="$m" node "$ICI/comparer.mjs" interroger || echo "comparer.mjs a échoué pour $m (voir le journal)."
  else
    echo "Les fonctions ne répondent pas pour $m (voir serve-*.log)."
  fi
  kill "$SERVE_PID" >/dev/null 2>&1; SERVE_PID=""
  rm -f "$ENVF"
  # Les pannes du modèle et leur cause (statut HTTP écrit par l'adaptateur, jamais la réponse)
  CAUSES="$(grep -ho '"cause":"[^"]*"' "$SORTIE"/serve-"$(printf '%s' "$m" | tr ':' '_')".log 2>/dev/null | sort | uniq -c)"
  [ -n "$CAUSES" ] && { echo "Pannes du modèle $m :"; printf '%s\n' "$CAUSES"; }
done

# ---------------------------------------------------------------------------
# 6. Synthèse, export à l'aveugle, et rien de secret dans ce qui reste
node "$ICI/comparer.mjs" synthese || echo "Synthèse impossible (aucun résultat ?)."
for nom in ANTHROPIC_CLE OPENAI_CLE GEMINI_CLE; do
  VALEUR="$(cle_de "$nom" 2>/dev/null)"
  [ -n "$VALEUR" ] || continue
  for f in "$SORTIE"/*; do
    [ -f "$f" ] || continue
    if grep -qF "$VALEUR" "$f"; then
      echo "ATTENTION : une clé paraissait dans $(basename "$f") : retirée."
      python3 -c 'import sys;p,v=sys.argv[1],sys.argv[2];t=open(p,encoding="utf-8",errors="replace").read();open(p,"w",encoding="utf-8").write(t.replace(v,"[cle]"))' "$f" "$VALEUR"
    fi
  done
done
VALEUR=""
for f in "$SORTIE"/*; do
  [ -f "$f" ] || continue
  grep -qF "$MDP" "$f" && python3 -c 'import sys;p,v=sys.argv[1],sys.argv[2];t=open(p,encoding="utf-8",errors="replace").read();open(p,"w",encoding="utf-8").write(t.replace(v,"[mot-de-passe]"))' "$f" "$MDP"
done
ETAT_DEPOT_APRES="$(cd "$DEPOT" && git status --porcelain 2>/dev/null | shasum | cut -c1-12)"
[ "$ETAT_DEPOT_AVANT" = "$ETAT_DEPOT_APRES" ] && echo "Dépôt inchangé." || echo "ATTENTION : git status a changé pendant l'essai."
echo
echo "Résultats : $SORTIE"
echo "À renvoyer : synthese-*.md et resultats-*.json. À donner aux relecteurs : aveugle-*.csv."
echo "À GARDER chez vous (ne pas envoyer aux relecteurs) : cle-aveugle-*.json."
echo "La pile reste démarrée ; pour l'arrêter : (cd \"$TRAVAIL\" && supabase stop --no-backup)"
