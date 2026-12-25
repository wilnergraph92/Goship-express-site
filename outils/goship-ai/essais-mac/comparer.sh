#!/bin/bash
# =============================================================================
#  GoShip AI — essai comparatif A3 (Anthropic, OpenAI, Gemini, et qwen3:8b en témoin),
#  sur la pile Supabase LOCALE du Mac et des données FICTIVES seulement
#
#    PREPARER=1 bash outils/goship-ai/essais-mac/lancer.sh     (une fois : la pile et les données fictives)
#    PLAN_SEUL=1 bash outils/goship-ai/essais-mac/comparer.sh  (le plan et le coût estimé, sans rien lancer)
#    FUMEE=1 bash outils/goship-ai/essais-mac/comparer.sh      (l'essai de fumée : 3 questions par modèle)
#    bash outils/goship-ai/essais-mac/comparer.sh              (l'essai)
#
#  Autorisation du propriétaire du 25/12/2026 (« Autoriser l'essai », section 11 du rapport
#  docs/goship-ai/GOSHIP-AI-A3-INFRASTRUCTURE-DECISION.md). Guide : docs/goship-ai/GOSHIP-AI-A3-ESSAI.md.
#  Audit avant exécution du 25/12/2026 : docs/goship-ai/GOSHIP-AI-A3-PREEXECUTION-AUDIT.md.
#
#  Le script :
#    1. vérifie la liste des modèles et affiche le PLAN (demandes et coût estimé par modèle et par fournisseur,
#       plafonds du banc) ; avec PLAN_SEUL=1, s'arrête là (ni pile, ni clés, ni appel) ;
#    2. vérifie que la pile locale préparée par lancer.sh tourne (rien d'autre n'est visé) ;
#    3. vérifie le fichier des clés (cles.mjs : hors du dépôt, fichier ordinaire, à soi, droits 600, noms
#       attendus seulement) ; le shell ne lit JAMAIS une clé : cles.mjs écrit lui-même le fichier de variables
#       d'un seul fournisseur, dans un dossier temporaire privé, et caviarde les sorties à la fin ;
#    4. recopie les fonctions Edge du dépôt, tire un nouveau mot de passe pour les comptes fictifs,
#       importe les fiches du dépôt et approuve celles qui ne sont ni sensibles ni soumises à décision
#       (la fiche des tarifs reste indisponible : vérifié, sinon arrêt), allume le canal des visiteurs et
#       relève les plafonds d'usage de CETTE pile ;
#    5. pour chaque modèle : fichier de variables (0600), « supabase functions serve », comparer.mjs (plafonds
#       du banc vérifiés AVANT chaque demande), arrêt du serveur, fichier effacé, aucune clé laissée dans le
#       conteneur des fonctions ;
#    6. écrit la synthèse ; l'export à l'aveugle (relecteurs/) et sa clé (proprietaire/) sont séparés.
#
#  GARDE-FOUS
#    - Aucune base hébergée : tout passe par « docker exec » dans le conteneur de la pile locale, et
#      serveur.mjs refuse lui-même ces fournisseurs avec une autre adresse que la pile locale.
#    - Aucune donnée réelle : comptes *@essai-ollama.invalid, colis fictifs, fiches du dépôt.
#    - Les clés ne passent ni par le dépôt, ni par une variable du shell, ni par une ligne de commande, ni par
#      l'écran, ni par le journal ; le dossier temporaire est effacé après chaque modèle et à toute sortie
#      (fin normale, erreur, Ctrl-C, signal).
#    - Plafonds du banc en dollars (PLAFOND_TOTAL_USD, 45 par défaut ; PLAFOND_FOURNISSEUR_USD, 20 par défaut),
#      vérifiés avant chaque demande avec le pire cas de la demande suivante ; arrêt d'un modèle après
#      ARRET_APRES_ECHECS pannes de suite (5) ; aucune nouvelle tentative ; plafond de demandes par modèle
#      (PLAFOND_DEMANDES, 250) ; confirmation avant le premier appel payant (CONFIRMER=oui pour s'en passer).
#      Les plafonds posés chez les fournisseurs restent indispensables : le banc ne les remplace pas.
#    - Le dépôt n'est jamais modifié ; config.js n'est jamais lu ; la clé de service n'est pas lue.
#
#  Variables facultatives : GOSHIP_ESSAI_DIR (dossier de la pile, ~/goship-ollama-essai par défaut),
#  GOSHIP_CLES (fichier des clés), MODELES (liste « fournisseur:modèle » séparée par des espaces),
#  PASSAGES (1 à 5, 3 par défaut), FAMILLES (ex. « creole prix »), QUESTIONS (identifiants), PLAFOND_DEMANDES,
#  PLAFOND_TOTAL_USD, PLAFOND_FOURNISSEUR_USD, ARRET_APRES_ECHECS, EFFORT (low par défaut), FUMEE=1,
#  PLAN_SEUL=1, CONFIRMER=oui. Compatible avec le bash 3.2 de macOS.
# =============================================================================
set -uo pipefail

ICI="$(cd "$(dirname "$0")" && pwd)"
DEPOT="$(cd "$ICI/../../.." && pwd)"
TRAVAIL="${GOSHIP_ESSAI_DIR:-$HOME/goship-ollama-essai}"
CLES="${GOSHIP_CLES:-$HOME/.goship-essai-a3/cles.env}"
PROJET="goship-ollama-essai"
CONTENEUR_DB="supabase_db_$PROJET"
CONTENEUR_EDGE="supabase_edge_runtime_$PROJET"
HORODATE="$(date +%Y%m%d-%H%M%S)"
SORTIE="$TRAVAIL/essai-a3-$HORODATE"
PASSAGES="${PASSAGES:-3}"
EFFORT="${EFFORT:-low}"
MODELES="${MODELES:-anthropic:claude-haiku-5-5 anthropic:claude-sonnet-5-6 openai:gpt-6-luna openai:gpt-6.1-terra openai:gpt-6.2-sol gemini:gemini-3.5-flash-lite gemini:gemini-helium ollama:qwen3:8b}"
[ "${FUMEE:-}" = "1" ] && PASSAGES=1

# Les modèles de l'essai (liste de hebergeur.mjs) et le témoin local : rien d'autre
AUTORISES=" anthropic:claude-haiku-5-5 anthropic:claude-sonnet-5-6 openai:gpt-6-luna openai:gpt-6.1-terra openai:gpt-6.2-sol gemini:gemini-3.5-flash-lite gemini:gemini-helium ollama:qwen3:8b "

for chemin in "$TRAVAIL/" "$CLES"; do
  case "$chemin" in "$DEPOT"/*) echo "REFUS : $chemin doit être hors du dépôt."; exit 2 ;; esac
done
for m in $MODELES; do
  case "$AUTORISES" in *" $m "*) ;; *) echo "REFUS : modèle hors de la liste de l'essai : $m"; exit 2 ;; esac
done
case "$EFFORT" in low|medium|high) ;; *) echo "REFUS : EFFORT doit valoir low, medium ou high."; exit 2 ;; esac
command -v node >/dev/null 2>&1 || { echo "node est nécessaire."; exit 2; }
export DEPOT PASSAGES MODELES

# ---------------------------------------------------------------------------
# 1. Le plan : aucun appel, aucune clé, aucune pile
if [ "${PLAN_SEUL:-}" = "1" ]; then
  node "$ICI/comparer.mjs" plan
  exit $?
fi

# Le dossier temporaire PRIVÉ (0700) qui recevra le fichier de variables ; effacé à toute sortie
PRIVE=""
SERVE_PID=""
arreter_serveur() {
  if [ -n "$SERVE_PID" ]; then
    kill "$SERVE_PID" >/dev/null 2>&1
    wait "$SERVE_PID" 2>/dev/null
  fi
  SERVE_PID=""
  # La clé ne doit pas survivre dans l'environnement du conteneur des fonctions
  if command -v docker >/dev/null 2>&1 && docker ps -a --format '{{.Names}}' 2>/dev/null | grep -q "^$CONTENEUR_EDGE\$"; then
    RESTE="$(docker inspect -f '{{range .Config.Env}}{{println .}}{{end}}' "$CONTENEUR_EDGE" 2>/dev/null | grep -c '^GOSHIP_AI_CLE=')"
    if [ "${RESTE:-0}" != "0" ]; then
      docker rm -f "$CONTENEUR_EDGE" >/dev/null 2>&1
      echo "Conteneur des fonctions retiré : il gardait une clé dans son environnement."
    fi
  fi
}
nettoyer_sortie() {
  # Le secret d'abord (le dossier temporaire), puis le serveur et le conteneur ; aucun message avant
  [ -n "$PRIVE" ] && rm -rf "$PRIVE"
  PRIVE=""
  arreter_serveur
}
# Une écriture vers un journal déjà fermé ne doit pas interrompre le nettoyage
trap '' PIPE
trap 'nettoyer_sortie' EXIT
trap 'nettoyer_sortie; exit 130' INT
trap 'nettoyer_sortie; exit 143' TERM
trap 'nettoyer_sortie; exit 129' HUP

# ---------------------------------------------------------------------------
# 2. La pile locale préparée par lancer.sh
command -v docker >/dev/null 2>&1 || { echo "docker est nécessaire."; exit 2; }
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
# 3. Les clés : vérifiées par cles.mjs (jamais lues par le shell) ; un modèle sans clé est retiré du plan
GARDES=""
if printf '%s' "$MODELES" | grep -Eq '(anthropic|openai|gemini):'; then
  PRESENTES="$(node "$ICI/cles.mjs" verifier "$CLES")" || exit 2
  for m in $MODELES; do
    case "$m" in
      ollama:*) GARDES="$GARDES $m" ;;
      *) NOM_CLE="$(printf '%s' "${m%%:*}" | tr '[:lower:]' '[:upper:]')_CLE"
         case "$PRESENTES" in *"$NOM_CLE"*) GARDES="$GARDES $m" ;; *) echo "Pas de $NOM_CLE : $m est retiré de l'essai." ;; esac ;;
    esac
  done
  MODELES="${GARDES# }"
fi
[ -n "$MODELES" ] || { echo "Aucun modèle à interroger."; exit 2; }
export MODELES

mkdir -p "$SORTIE"
chmod 700 "$SORTIE"
JOURNAL="$SORTIE/journal.log"
# tee ignore Ctrl-C : il reste là pour écrire le nettoyage au journal, et finit avec le script
exec > >(trap '' INT TERM HUP; exec tee -a "$JOURNAL") 2>&1
echo "== GoShip AI : essai comparatif A3 ($HORODATE), pile $API_URL =="
ETAT_DEPOT_AVANT="$(cd "$DEPOT" && git status --porcelain 2>/dev/null | shasum | cut -c1-12)"
PRIVE="$(mktemp -d "${TMPDIR:-/tmp}/goship-a3.XXXXXXXX")" || { echo "Dossier temporaire : échec."; exit 1; }
chmod 700 "$PRIVE"
ENVF="$PRIVE/essai-a3.env"

# ---------------------------------------------------------------------------
# 4. La pile : fonctions du dépôt, mot de passe neuf, fiches approuvées, canal des visiteurs, plafonds
rm -rf "$TRAVAIL/supabase/functions"
cp -R "$DEPOT/outils/goship-ai/supabase/functions" "$TRAVAIL/supabase/functions"

MDP="Essai-$(LC_ALL=C tr -dc 'A-Za-z0-9' < /dev/urandom | head -c 24)"
export MDP
# Le mot de passe passe par l'entrée standard de psql (printf est interne au shell) : jamais sur une ligne de commande
printf "update auth.users set encrypted_password = extensions.crypt('%s', extensions.gen_salt('bf')) where email like '%%@essai-ollama.invalid';\n" "$MDP" \
  | dpsql > /dev/null || { echo "Mot de passe des comptes fictifs : échec."; exit 1; }

ADMIN_ID="$(dval "select id from public.clients where email = 'admin@essai-ollama.invalid';")"
[ -n "$ADMIN_ID" ] || { echo "Compte fictif d'administration introuvable : relancez PREPARER=1 lancer.sh."; exit 1; }
comme_admin() {
  dval "begin;
        select set_config('request.jwt.claims', '{\"sub\":\"$ADMIN_ID\",\"role\":\"authenticated\",\"aal\":\"aal1\"}', true);
        set local role authenticated;
        $1;
        commit;" | grep -v -E '^(BEGIN|COMMIT|SET)?$' | tail -1
}

python3 "$DEPOT/outils/goship-ai/connaissances.py" lot "$PRIVE/lot-fiches.json" > /dev/null || { echo "Lot des fiches : échec."; exit 1; }
docker cp "$PRIVE/lot-fiches.json" "$CONTENEUR_DB:/tmp/lot-fiches.json" > /dev/null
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
# La fiche des tarifs (sensible, décision écrite requise) ne doit être servie par AUCUN modèle
SENSIBLES="$(dval "select count(*) from public.connaissances_versions v join public.connaissances f on f.id = v.fiche
                   where v.statut = 'VERIFIED' and (f.sensibilite = 'sensible' or v.decision_requise);")"
[ "$SENSIBLES" = "0" ] || { echo "REFUS : $SENSIBLES fiche(s) sensible(s) ou soumise(s) à décision sont servies sur cette pile."; exit 2; }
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
# 5. Le plan (modèles sans clé retirés) et la confirmation avant le premier appel payant
export API_URL CLE_PUBLIQUE COLIS_CLIENT COLIS_AUTRE SORTIE HORODATE
node "$ICI/comparer.mjs" plan || exit 2
[ "${FUMEE:-}" = "1" ] && echo "ESSAI DE FUMÉE : 3 questions par modèle, un passage, résultat attendu défini dans comparer.mjs (FUMEE)."
if [ "${CONFIRMER:-}" != "oui" ]; then
  printf 'Tapez OUI pour lancer les appels payants : '
  read -r REPONSE
  [ "$REPONSE" = "OUI" ] || { echo "Arrêt : rien n'a été envoyé aux fournisseurs."; exit 0; }
fi

servir() {
  arreter_serveur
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
# 6. Un modèle après l'autre ; la clé ne vit que dans le fichier de variables de ce modèle
for m in $MODELES; do
  FOURNISSEUR="${m%%:*}"
  MODELE="${m#*:}"
  echo
  echo "== $m =="
  rm -f "$ENVF"
  if [ "$FOURNISSEUR" = "ollama" ]; then
    if ! curl -sf --max-time 5 http://127.0.0.1:11434/api/version > /dev/null; then echo "Ollama ne répond pas : témoin ignoré."; continue; fi
    ( umask 077; set -C
      printf 'GOSHIP_AI_FOURNISSEUR=ollama\nGOSHIP_AI_OLLAMA_MODELE=%s\nGOSHIP_AI_OLLAMA_URL=http://host.docker.internal:11434\nGOSHIP_AI_OLLAMA_DELAI=140\nGOSHIP_AI_ESSAI_JETONS=1\n' "$MODELE" > "$ENVF" ) \
      || { echo "Fichier de variables : échec."; continue; }
  else
    node "$ICI/cles.mjs" ecrire "$CLES" "$FOURNISSEUR" "$MODELE" "$EFFORT" "$ENVF" || { echo "$m ignoré."; continue; }
  fi
  NOM_LOG="$(printf '%s' "$m" | tr ':' '_')"
  if servir "$NOM_LOG"; then
    ETIQUETTE="$m" node "$ICI/comparer.mjs" interroger
    case $? in
      0) ;;
      3) echo "FUMÉE ÉCHOUÉE pour $m : ne lancez pas l'essai complet de ce modèle avant d'avoir compris pourquoi." ;;
      4) echo "$m arrêté avant la fin (plafond du banc ou pannes de suite : voir ci-dessus)." ;;
      *) echo "comparer.mjs a échoué pour $m (voir le journal)." ;;
    esac
  else
    echo "Les fonctions ne répondent pas pour $m (voir serve-$NOM_LOG.log)."
  fi
  arreter_serveur
  rm -f "$ENVF"
  # Les pannes du modèle et leur cause (statut HTTP écrit par l'adaptateur, jamais la réponse)
  CAUSES="$(grep -ho '"cause":"[^"]*"' "$SORTIE/serve-$NOM_LOG.log" 2>/dev/null | sort | uniq -c)"
  [ -n "$CAUSES" ] && { echo "Pannes du modèle $m :"; printf '%s\n' "$CAUSES"; }
done

# ---------------------------------------------------------------------------
# 7. Synthèse, export à l'aveugle, et rien de secret dans ce qui reste
node "$ICI/comparer.mjs" synthese || echo "Synthèse impossible (aucun résultat ?)."
if [ -f "$CLES" ]; then
  for d in "$SORTIE" "$SORTIE/relecteurs" "$SORTIE/proprietaire"; do
    [ -d "$d" ] && node "$ICI/cles.mjs" caviarder "$CLES" "$d"
  done
fi
ETAT_DEPOT_APRES="$(cd "$DEPOT" && git status --porcelain 2>/dev/null | shasum | cut -c1-12)"
[ "$ETAT_DEPOT_AVANT" = "$ETAT_DEPOT_APRES" ] && echo "Dépôt inchangé." || echo "ATTENTION : git status a changé pendant l'essai."
echo
echo "Résultats : $SORTIE"
echo "À renvoyer : synthese-*.md, depenses.json et resultats-*.json. À donner aux relecteurs : le dossier relecteurs/."
echo "À GARDER chez vous (ne pas envoyer aux relecteurs) : le dossier proprietaire/ (clé de l'aveugle)."
echo "La pile reste démarrée ; pour l'arrêter : (cd \"$TRAVAIL\" && supabase stop --no-backup)"
