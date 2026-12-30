#!/usr/bin/env bash
######################################################################
# .what = read or move the budget a crew bills: its directive, or its org
#
# .why  = a grove's stow sweep bills each live brain to its crew's directive,
#         else to its org's directiveless bound. a crew's cost moves with it:
#         move the crew here and the sweep bills its new target from the next
#         tick. the sprout writes the first record (`git.tree.behavior --why`);
#         this verb reads and rewrites it.
#
# usage:
#   rhx git.crew.directive get --tree <tree>
#   rhx git.crew.directive set --tree <tree> --directive <slug>
#   rhx git.crew.directive set --tree <tree> --directive none     # bill the org
#   rhx git.crew.directive set --tree <tree> --directive <slug> --org <org>
#   rhx git.crew.directive set --tree <tree> --directive <slug> --grove cloud://<g>
#
# args:
#   --tree       the crew's tree (dotted or tmux form)                [required]
#   --directive  a directive slug, or `none` to bill the org          [required on set]
#   --org        the org it falls to; owed once for a crew sprouted
#                before directives were recorded, read after that
#   --grove      local | cloud://<g>; default: the ledger's grove for the tree
#
# .the record = <grove>:~/.crewwork/directives/<tree>.json: { tree, org, directive }
#
# guarantee:
#   - the record lands on the grove the tree is on, since the sweep runs there
#   - set is idempotent: the same directive reports `unchanged`
#   - touches no crew, tree, duct, or process
#   - exit 0 = ok, 1 = malfunction (grove unreachable), 2 = constraint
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

crew.directive "${ARGS[@]}"
