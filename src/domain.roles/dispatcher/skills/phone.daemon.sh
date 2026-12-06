#!/usr/bin/env bash
######################################################################
# .what = check, start, or stop this grove's phone daemon
#
# .why  = one daemon per grove says each queued text to its clone over
#         `rhx clone say`, for every tree here; a sender's
#         `phone.text set` wakes it
#
# usage:
#   phone.daemon.sh get     # is a daemon live on this grove?
#   phone.daemon.sh set     # find the live daemon, or start one
#   phone.daemon.sh del     # stop it; no text is lost
#
# guarantee:
#   - one daemon per grove, kept to one by a lock; a second start is a no-op
#   - a newer release takes over an older daemon; an older one never stops a newer
#   - the files are the queue: a stop or a crash loses no text
######################################################################

set -euo pipefail

exec node -e "import('rhachet-roles-bhuild/cli').then(m => m.cli.phoneDaemon())" -- "$@"
