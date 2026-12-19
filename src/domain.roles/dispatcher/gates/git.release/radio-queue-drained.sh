#!/usr/bin/env bash
######################################################################
# .what = the release gate `radio-queue-drained`: refuse while any radio task is undelivered
#
# .why  = a release that ships with a task still in the radio queue leaves that task unsent;
#         the stop hook reminds, and the fell gate catches it after the ship. this asks the
#         question before automerge: has every task left this tree?
#
# usage (the git.release seam calls it; a human may call it direct):
#   radio-queue-drained.sh --into main|prod --from <branch> --mode plan|apply
#
# guarantee:
#   - exit 0 = no radio task is undelivered
#   - exit 2 = one or more are; stdout names each task and the fixes (drain, set, del)
#   - exit 1 = malfunction: a record cannot be read, the call is mis-wired, or the cwd is below
#              the worktree root; stderr names the fix
#   - read only: local records and radio.uses meters, no network, no write
#   - the three seam flags are read and checked, never required; the verdict depends on none
#   - one read, shared with `rhx radio.task.queue get --when gate.release`
######################################################################

set -euo pipefail

exec node -e "import('rhachet-roles-bhuild/cli').then(m => m.cli.radioTaskQueue())" -- get --when gate.release "$@"
