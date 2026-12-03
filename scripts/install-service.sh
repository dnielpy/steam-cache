#!/bin/sh
# Installs the prefill (systemd/steam-prefill.service) as a systemd unit of this user, like the dashboard's agent, so
# the dashboard's "Download now" button can start it (systemctl --user start steam-prefill) without sudo. It only runs
# when started: there is no timer. Run it on the server, as the user that owns the project and can use docker:
# ./scripts/install-service.sh
set -eu

cd "$(dirname "$0")/.."
REPO="$(pwd)"
UNIT_DIR="${XDG_CONFIG_HOME:-$HOME/.config}/systemd/user"

mkdir -p "$UNIT_DIR"
# The service runs scripts/prefill.sh from wherever this repo was cloned
sed "s#@REPO@#$REPO#g" systemd/steam-prefill.service >"$UNIT_DIR/steam-prefill.service"

# An earlier version ran it every night with a timer: remove it
if [ -e "$UNIT_DIR/steam-prefill.timer" ] || [ -L "$UNIT_DIR/steam-prefill.timer" ]; then
    systemctl --user disable --now steam-prefill.timer 2>/dev/null || true
    rm -f "$UNIT_DIR/steam-prefill.timer"
fi

systemctl --user daemon-reload
systemctl --user reset-failed steam-prefill.timer 2>/dev/null || true
systemctl --user --no-pager status steam-prefill.service | head -3 || true
