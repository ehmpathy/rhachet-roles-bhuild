#!/usr/bin/env bash
######################################################################
# .what = reopen a stowed seat on its recorded session
#
# .why  = a stow records the claude session id before it ends the brain, so a
#         seat is never lost: this reopens its duct in the tree's own worktree
#         and resumes that exact conversation. a seat already live is reported
#         `live` and left alone, so a second resume is harmless.
#
# usage:
#   rhx git.crew.resume --tree <tree> --who <role>                 # resume
#   rhx git.crew.resume --tree <tree> --who <role> --mode plan     # read what it would do
#
# args:
#   --tree  the crew's tree     [required]
#   --who   the seat's role     [required]
#   --mode  plan | apply        default apply (a resume is idempotent)
#
# guarantee:
#   - runs on the grove the seat was stowed on
#   - waits up to 60s for the grove's stow lock, so it never races a sweep
#   - no session id recorded, or the worktree gone: refuses, exit 2, names the fix
#   - exit 0 = ok or live, 1 = malfunction, 2 = constraint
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

crew.resume "${ARGS[@]}"
