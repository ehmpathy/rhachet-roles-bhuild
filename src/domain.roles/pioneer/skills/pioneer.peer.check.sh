#!/usr/bin/env bash
######################################################################
# .what = check, at boot, that the pioneer's peer roles are linked here
#
# .why  = the pioneer composes with bhrain/navigator: the navigator walks
#         offroad, the pioneer paves the trail it found. a pioneer booted
#         alone has no briefs to lean on for that first duty
#
# usage:
#   pioneer.peer.check.sh --peer bhrain/navigator   # as the onBoot hook calls it
#   pioneer.peer.check.sh                           # by hand: the declared peers
#
# guarantee:
#   - the pioneer's half of `.shared/skills/role.peer.check.sh`, which holds
#     the read, the notice, and every guarantee; this file names the role
#     and its default peers
#   - the peers are declared once, `PEERS_OF_PIONEER` in getPioneerRole.ts;
#     the `--peer-default`s below are clamped to it by the suite's [case4]
######################################################################
set -euo pipefail

# the shared check, by its physical path: the skills dir is linked whole
exec bash "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)/../../.shared/skills/role.peer.check.sh" --for pioneer --peer-default bhrain/navigator "$@"
