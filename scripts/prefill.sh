#!/bin/sh
# Downloads the chosen games through the cache (Steam Lancache Prefill), so the PCs install them from the cache.
# Started by hand: from the dashboard's "Download now" button (systemd/steam-prefill.service) or with ./scripts/prefill.sh
# Saves its output to $CACHE_ROOT/prefill-logs/YYYY-MM-DD_HHMM.log and writes $CACHE_ROOT/prefill-status.json, which the
# dashboard reads: {"started_at", "finished_at", "exit_code", "log_file"} (finished_at and exit_code are null while it runs).
set -eu

cd "$(dirname "$0")/.."

CACHE_ROOT=$(sed -n 's/^CACHE_ROOT=//p' .env.production)
if [ -z "$CACHE_ROOT" ] || [ ! -d "$CACHE_ROOT/prefill-logs" ]; then
    echo "CACHE_ROOT ($CACHE_ROOT) has no prefill-logs folder: run scripts/update.sh first" >&2
    exit 1
fi

# Only one at a time: the dashboard's button and a run from the terminal may overlap
exec 9>"$CACHE_ROOT/prefill.lock"
if ! flock -n 9; then
    echo "A prefill is already running" >&2
    exit 0
fi

STATUS="$CACHE_ROOT/prefill-status.json"
LOG="$CACHE_ROOT/prefill-logs/$(date +%Y-%m-%d_%H%M).log"
STARTED=$(date -Iseconds)

write_status() {
    # $1: finished_at or null, $2: exit_code or null
    printf '{"started_at": "%s", "finished_at": %s, "exit_code": %s, "log_file": "%s"}\n' \
        "$STARTED" "$1" "$2" "$LOG" >"$STATUS.tmp"
    mv "$STATUS.tmp" "$STATUS"
}

write_status null null

# Old logs
find "$CACHE_ROOT/prefill-logs" -name '*.log' -type f -mtime +30 -delete

set +e
docker compose -f docker-compose.prod.yml --env-file .env.production \
    run --rm -T prefill prefill --no-ansi >"$LOG" 2>&1
CODE=$?
set -e

write_status "\"$(date -Iseconds)\"" "$CODE"
exit "$CODE"
