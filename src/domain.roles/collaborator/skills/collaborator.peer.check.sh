#!/usr/bin/env bash
######################################################################
# .what = check, at boot, that the collaborator's peer roles are linked here
#
# .why  = the collaborator's track-every-ask cue grades an ask held only in
#         context as a blocker, and names bhrain/achiever's goal store as
#         the home it gives. a collaborator booted with no store is told to use
#         a home it does not have
#
# usage:
#   collaborator.peer.check.sh --peer bhrain/achiever   # as the onBoot hook calls it
#   collaborator.peer.check.sh                          # by hand: the declared peers
#
# guarantee:
#   - the collaborator's half of `.shared/skills/role.peer.check.sh`, which holds
#     the read, the notice, and every guarantee; this file names the role
#     and its default peers
#   - the peers are declared once, `PEERS_OF_COLLABORATOR` in getCollaboratorRole.ts;
#     the `--peer-default`s below are clamped to it by the suite's [case1]
######################################################################
set -euo pipefail

# the shared check, by its physical path: the skills dir is linked whole
exec bash "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)/../../.shared/skills/role.peer.check.sh" --for collaborator --peer-default bhrain/achiever "$@"
