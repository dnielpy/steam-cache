#!/bin/sh
# Installs the nightly prefill (systemd/steam-prefill.timer, 03:00) as systemd units of this user, like the dashboard's
# agent, so it needs no sudo. Run it on the server, as the user that owns the project and can use docker:
# ./scripts/install-timer.sh
set -eu

cd "$(dirname "$0")/.."
REPO="$(pwd)"
UNIT_DIR="${XDG_CONFIG_HOME:-$HOME/.config}/systemd/user"

mkdir -p "$UNIT_DIR"
# The service runs scripts/prefill.sh from wherever this repo was cloned
sed "s#@REPO@#$REPO#g" systemd/steam-prefill.service >"$UNIT_DIR/steam-prefill.service"
ln -sf "$REPO/systemd/steam-prefill.timer" "$UNIT_DIR/steam-prefill.timer"

systemctl --user daemon-reload
systemctl --user enable --now steam-prefill.timer
systemctl --user list-timers --no-pager | grep -E 'NEXT|steam-prefill'

if [ "$(loginctl show-user "$(id -un)" -p Linger --value 2>/dev/null)" != "yes" ]; then
    echo
    echo "Linger is off: the timer only runs while $(id -un) is logged in. Run once: sudo loginctl enable-linger $(id -un)"
fi
