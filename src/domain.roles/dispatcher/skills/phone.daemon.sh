#!/usr/bin/env bash
######################################################################
# .what = check, start, or stop this tree's phone daemon
#
# .why  = one daemon per tree says each text held for its clones over
#         `rhx clone say`; a sender's `phone.text set` wakes it
#
# usage:
#   phone.daemon.sh get     # is a daemon live here?
#   phone.daemon.sh set     # find the live daemon, or start one
#   phone.daemon.sh del     # stop it; no text is lost
#   phone.daemon.sh del --exchange  # stop this laptop's exchange; each grove keeps its spool
#
# guarantee:
#   - one daemon per tree, owned by a lock; a second start is a no-op
#   - a tree's daemon reads no grove; it exits after a long idle, and `del` stops it at once
#   - where this grove's forest names other groves, `set` also starts or reconciles the one
#     phone.exchange per laptop: one outbound ssh tether per grove, no inbound port; it takes each
#     text a grove spooled for this laptop and wakes the daemon of the tree it is for
#   - the files are the queue: a stop or a crash loses no text
######################################################################

set -euo pipefail

exec node -e "import('rhachet-roles-bhuild/cli').then(m => m.cli.phoneDaemon())" -- "$@"
