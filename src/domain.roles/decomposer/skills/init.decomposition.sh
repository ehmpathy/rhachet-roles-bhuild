#!/usr/bin/env bash
######################################################################
# .what = an alias of decomposition.init
#
# .why  = a skill is named noun first, so decomposition.init is the skill.
#         this name puts the verb first, as init.behavior does, and still
#         reaches it for whoever types it that way
#
# usage:
#   init.decomposition --via shepherd --name <name>    # same as decomposition.init
#
# guarantee:
#   - every arg goes to decomposition.init, unchanged; its exit code comes back
######################################################################
set -euo pipefail
exec "$(dirname "${BASH_SOURCE[0]}")/decomposition.init.sh" "$@"
