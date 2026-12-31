#!/usr/bin/env bash
######################################################################
# .what = init a behavior as a decomposition: findsert its route via
#         init.behavior, then upgrade it for the way its tasks ship
#
# .why  = "make this a decomposition" should find its skill by the words
#         a human says. a decomposition's objective is its blueprint and
#         roadmap; --via names who ships each task:
#         - shepherd: other crews ship each task; this route's actor is
#                     the shepherd, and guides them via the coordinator
#                     see define.shepherd-behavior
#         - marathon: this route's own crew ships each task: it stacks a
#                     subbehavior per task and drives each, in series
#                     (behavior.upgrade.for.marathon, not yet paved)
#
#         shepherd drives many crews in parallel; marathon drives one crew
#         through many routes in series. when to pick which, and what each
#         costs: define.decomposition-via (role decomposer)
#
# usage:
#   decomposition.init --via shepherd --name <name>       # findsert the route, upgrade it
#   decomposition.init --via shepherd --name @branch      # the route of this branch
#   decomposition.init --via shepherd --name <name> --size mini --wish @stdin
#
# options:
#   --via     shepherd | marathon (required)
#   every other arg is proxied to init.behavior, unchanged (rhx init.behavior --help)
#
# guarantee:
#   - find: a route bound to this branch, or named --name, is upgraded as
#     it stands; init.behavior never runs on it, so no stone is added
#   - insert: else init.behavior creates the route, then it is upgraded
#   - --via shepherd: behavior.upgrade.for.shepherd (role shepherd) --mode apply
#   - --via marathon: refused until behavior.upgrade.for.marathon is paved
#   - idempotent: an upgraded route is left as it was
#   - exit 0 = done, 1 = malfunction, 2 = constraint
######################################################################

set -euo pipefail

# show help
for arg in "$@"; do
  if [[ "$arg" == "--help" || "$arg" == "-h" || "$arg" == "help" ]]; then
    awk 'NR > 2 && /^#####/ { exit } NR > 2 { sub(/^# ?/, ""); print }' "$0"
    exit 0
  fi
done

# take --via out; find where init.behavior puts the route, and the name asked for
VIA=""
DIR="."
NAME=""
ARGS=()
IN=( "$@" )
for (( i = 0; i < ${#IN[@]}; i++ )); do
  if [[ "${IN[$i]}" == "--via" ]]; then VIA="${IN[$((i + 1))]:-}"; i=$((i + 1)); continue; fi
  # drop the args rhachet passes to every skill: proxied on, --skill would name this skill
  # to the init.behavior run, which would then call this one again
  case "${IN[$i]}" in --skill|-s|--repo|--role) i=$((i + 1)); continue ;; esac
  if [[ "${IN[$i]}" == "--dir" ]]; then DIR="${IN[$((i + 1))]:-.}"; fi
  if [[ "${IN[$i]}" == "--name" ]]; then NAME="${IN[$((i + 1))]:-}"; fi
  ARGS+=( "${IN[$i]}" )
done

# reject an absent or unknown --via
if [[ "$VIA" != "shepherd" && "$VIA" != "marathon" ]]; then
  echo "✋ ConstraintError: --via must be shepherd or marathon, got '${VIA}'" >&2
  echo "   ├─ shepherd: many crews ship the tasks in parallel; this actor guides them" >&2
  echo "   ├─ marathon: this crew stacks a subbehavior per task and drives each in series (not yet paved)" >&2
  echo "   └─ fix: decomposition.init --via shepherd --name <name>" >&2
  exit 2
fi

# refuse marathon before any route is made: its upgrade is not yet paved
if [[ "$VIA" == "marathon" ]]; then
  echo "✋ ConstraintError: --via marathon needs behavior.upgrade.for.marathon, which is not yet paved" >&2
  echo "   └─ fix: use --via shepherd, or pave behavior.upgrade.for.marathon (role=shepherd skills)" >&2
  exit 2
fi

# refuse an absent --dir by name, before a raw cd error would
if [[ ! -d "$DIR" ]]; then
  echo "✋ ConstraintError: --dir not found: $DIR" >&2
  echo "   └─ fix: pass --dir of an extant directory in this repo, or omit it to use this one" >&2
  exit 2
fi

# .what = upgrade one route for its --via
upgradeRoute() {
  local route="$1"
  # the upgrade lives in role shepherd, since it writes the shepherd's seat into the route
  if [[ -n "$route" ]]; then
    exec npx rhachet run --skill behavior.upgrade.for.shepherd --route "$route" --mode apply
  fi
  exec npx rhachet run --skill behavior.upgrade.for.shepherd --mode apply
}

cd "$DIR"

# find: a route already bound to this branch, or one by this name, is upgraded as it stands.
# init.behavior must never run on a prior route: its findsert adds every stone of
# its --size that the route lacks, which reopens stones the route already passed
BRANCH="$(git rev-parse --abbrev-ref HEAD)"
shopt -s nullglob dotglob
FOUND=( .behavior/*/.route/".bind.${BRANCH//\//.}.flag" )
if [[ -n "$NAME" && "$NAME" != "@branch" ]]; then FOUND+=( .behavior/v*."$NAME"/.route ); fi
shopt -u nullglob dotglob
if [[ ${#FOUND[@]} -gt 0 ]]; then
  ROUTE="$(dirname "$(dirname "${FOUND[0]}")")"
  if [[ "${FOUND[0]}" == */.route ]]; then ROUTE="$(dirname "${FOUND[0]}")"; fi
  echo "🍄 found prior route $ROUTE; init.behavior skipped, so no stone is added"
  echo ""
  upgradeRoute "$ROUTE"
  exit 0
fi

# insert: a new route
cd - > /dev/null
npx rhachet run --repo bhuild --skill init.behavior "${ARGS[@]}"

# upgrade the route it bound
cd "$DIR"
upgradeRoute ""
