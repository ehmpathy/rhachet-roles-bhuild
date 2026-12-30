#!/usr/bin/env bash
######################################################################
# .what = set aside the live brains a directive's budget cannot carry
#
# .why  = a grove may run only so many claude brains per directive (or per
#         org, for a crew that names no directive). this reads which brains
#         are live on THIS grove, weighs each against its budget, and stows
#         the coldest idle ones. it keeps any brain a human watches, a fire
#         needs, or an urgent bet leans on, and any brain mid-turn. a stowed
#         seat is recorded first, so `git.crew.resume` brings it back.
#
# usage:
#   rhx git.crew.stow                          # plan: what would be stowed
#   rhx git.crew.stow --mode apply             # stow it
#   rhx git.crew.stow --tree <tree> --who <role> --mode apply   # by hand, one seat
#
# args:
#   --mode  plan | apply        default plan
#   --tree  the crew's tree     with --who: stow that one seat, under every shield
#   --who   the seat's role     with --tree
#
# shields (a shielded brain is kept, whatever the budget):
#   👀 eyes · 🔥 fire · ⚡ urgent · a turn in flight
#   a star alone does not shield
#
# guarantee:
#   - runs on the grove it is run on, never across ssh: every brain it weighs is a
#     process on this grove, so each grove's own timer runs it (git.crew.stow.timer)
#   - plan changes no file; apply records the session id first, then TERM,
#     proof the process is gone, then KILL, then closes the seat's duct
#   - a shield read, a budget read, or a session cross-check that fails or
#     disagrees stows no one (exit 1); never "0 brains"
#   - every brain of an over-budget target shielded: exit 2, both fixes named
#   - one lock per grove: an overlapped tick skips with exit 0
#   - exit 0 = ok, 1 = malfunction, 2 = constraint
######################################################################

set -uo pipefail

# source crewwork from the REPO's own lib (it loads ductwork + termwork)
source "$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/work/crewwork.sh"

ARGS=()
while [[ $# -gt 0 ]]; do
  case "$1" in
    --skill|--repo|--role) shift 2 ;;
    --help|-h)
      awk 'NR<=2 { next } /^####/ { exit } { sub(/^# ?/, ""); print }' "$0"
      exit 0
      ;;
    *) ARGS+=("$1"); shift ;;
  esac
done

crew.stow "${ARGS[@]}"
