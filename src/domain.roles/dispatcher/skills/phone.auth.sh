#!/usr/bin/env bash
######################################################################
# .what = a human sets up, reads, rotates, or removes a slack workspace's keys
#
# .why  = a seat texts a human on slack only once a human sets it up;
#         each secret goes into the keyrack, never a file or a log
#
# usage:
#   phone.auth.sh get --reach phone://slack=<workspace>
#   phone.auth.sh gen --reach phone://slack=<workspace> --vault <vault>
#   phone.auth.sh set --reach phone://slack=<workspace> --key <key>
#   phone.auth.sh del --reach phone://slack=<workspace>
#
# guarantee:
#   - gen, set, del need a human at a terminal; gen and set prove the keys
######################################################################

set -euo pipefail

exec node -e "import('rhachet-roles-bhuild/cli').then(m => m.cli.phoneAuth())" -- "$@"
