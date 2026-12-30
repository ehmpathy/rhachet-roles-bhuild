#!/usr/bin/env bash
######################################################################
# .what = the systemd timer that runs the stow sweep on a grove, as text
#
# .why  = a grove's budget stays true only if the sweep runs on a clock. the
#         crew never installs a unit: it prints the unit, the timer, and the
#         one install command, and a human runs them on the grove.
#
# usage:
#   rhx git.crew.stow.timer get      # print the service, the timer, the install steps
#   rhx git.crew.stow.timer set      # the same, for a human at a terminal; refused otherwise
#
# guarantee:
#   - it only prints: no unit is installed, started, or changed
#   - set needs a terminal, or __I_AM_HUMAN=true; a clone is refused, exit 2
#   - exit 0 = printed, 2 = constraint
######################################################################

set -uo pipefail

VERB=""
while [[ $# -gt 0 ]]; do
  case "$1" in
    --skill|--repo|--role) shift 2 ;;
    --help|-h)
      awk 'NR<=2 { next } /^####/ { exit } { sub(/^# ?/, ""); print }' "$0"
      exit 0
      ;;
    get|set) VERB="$1"; shift ;;
    *)
      echo "✋ ConstraintError: git.crew.stow.timer: unknown argument '$1'" >&2
      echo "   └─ fix: rhx git.crew.stow.timer get" >&2
      exit 2
      ;;
  esac
done

if [[ -z "$VERB" ]]; then
  echo "✋ ConstraintError: git.crew.stow.timer: a verb is owed — get or set" >&2
  echo "   └─ fix: rhx git.crew.stow.timer get" >&2
  exit 2
fi

if [[ "$VERB" == "set" && ! -t 0 && "${__I_AM_HUMAN:-}" != "true" ]]; then
  echo "✋ ConstraintError: git.crew.stow.timer set: a human must run it at a terminal" >&2
  echo "   └─ fix: ask your human to run it on the grove, or read it with: rhx git.crew.stow.timer get" >&2
  exit 2
fi

echo "🦫 here's the lodge"
echo ""
echo "🥽 git.crew.stow.timer $VERB"
echo "   ├─ writes: no file; this prints the two unit files to paste"
echo "   ├─ the unit reads the shields from the repo clone, and a login shell puts rhx on its PATH"
echo "   └─ install, once, on the grove, by a human, after you name the clone in WorkingDirectory"
echo ""
cat <<'UNIT'
# ~/.config/systemd/user/crew.stow.service
[Service]
Type=oneshot
WorkingDirectory=/home/<user>/git/<org>/<repo-clone-with-.eco>
ExecStart=/bin/bash -lc 'rhx git.crew.stow --mode apply'

# ~/.config/systemd/user/crew.stow.timer
[Timer]
OnCalendar=*:0/5
Persistent=false

[Install]
WantedBy=timers.target

# then, once:
systemctl --user daemon-reload && systemctl --user enable --now crew.stow.timer
UNIT
